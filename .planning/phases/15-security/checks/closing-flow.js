// gate: browser
// last "CLOSING FLOW: PASS (parts run: 3)"
// Plan 15-20 (SE-05, SE-11): the Owner's section 'Your portal' on Sign-in and security: all of the firm's data in one
// download, and closing the portal with 30 days to reopen. Each served part starts its own server (lib15.js servedPortal)
// with a DATA_KEY made here; passwords are made here; two-step codes are computed here (assets/js/totp.js, node:crypto);
// the investors are invented (routing 500000005, account 000123456789); nothing typed or opened is printed.
// Parts:
//   served   a served Owner with two-step: the console saves two investors and one file on the server; 'Download all of
//            the firm's data' gives one file that opens as JSON holding the investors and the file's bytes; 'Close this
//            portal' opens a dialog (what happens, the 30 days, 'Type <firm> to confirm', 'Close the portal', 'Cancel');
//            the firm's name closes it and the console shows only 'This portal is closed and will be deleted on <date>.'
//            with 'Reopen the portal' and the download; Staff's next request answers 401 (session ended), and Staff signed
//            in again sees the server's closed sentence; 'Reopen the portal' opens the console and Staff's request works
//   preview  diy.html in the sandboxed frame with every connection refused: a portal signed up on this device, one file in
//            this browser's store; the section and the close dialog say 'Demo: this works on the copy in this browser.'; the download holds
//            the workspace and the file; closing with the firm's name deletes the portal from this browser (sign-up page);
//            no request
//   phone    390 x 844 with touch (WebKit where installed, else Chromium with the iPhone profile and one NOTE line): the
//            close dialog scrolls, its field, 'Close the portal' and 'Cancel' come on screen; Cancel closes it
//   NODE_PATH=$(npm root -g) node closing-flow.js [--part served,preview,phone]
// The last line is "CLOSING FLOW: PASS (parts run: N)" or "CLOSING FLOW: FAIL (parts run: N) - <failed parts>".
process.env.GATE_FRESH = '1'; // every part runs each time
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const Lib = require('../../06-onboarding-forms-w-9-and-w-8-collected-in-the-investor-onboa/checks/lib.js');
const { servedPortal, letters, ROOT } = require('./lib15.js');

const totp = require(path.join(ROOT, 'assets/js/totp.js'));
const hmac = (k, m) => crypto.createHmac('sha1', Buffer.from(k)).update(Buffer.from(m)).digest();
const codeFor = (key) => totp.totp({ key: totp.base32Decode(key), time: Date.now(), hmac });

const FIRM = 'Harbor Ridge Capital';
const OWNER = 'pat@harborridge.example';
const DEMO = 'Demo: this works on the copy in this browser.';
const SECTION = ['Your portal', 'Download all of the firm’s data', 'Close this portal'];
const DIALOG = [`Type ${FIRM} to confirm`, 'Close the portal', 'Cancel', '30 days'];
const DIALOG_DEMO = [`Type ${FIRM} to confirm`, 'Close the portal', 'Cancel', 'This deletes the portal from this browser.', DEMO];
const FILE_TEXT = '%PDF-1.4\n% an invented subscription agreement for Quentin Example\n%%EOF\n';
const INVESTORS = [
  { id: 'HRC-1001', title: 'Quentin Example', contact: 'Quentin Example', type: 'individual', email: 'quentin.example@investor.example', positions: [], onboarding: { status: 'complete' }, payment: { method: 'ach', bank: { holder: 'Quentin Example', routing: '500000005', account: '000123456789', type: 'checking' } } },
  { id: 'HRC-1002', title: 'Rosalind Sample', contact: 'Rosalind Sample', type: 'individual', email: 'rosalind.sample@investor.example', positions: [], onboarding: { status: 'complete' }, payment: { method: 'check' } }
];
const OUT = path.join(Lib.OUT, 'closing-flow');
fs.mkdirSync(OUT, { recursive: true });
Lib.describeShots([[/\.png$/, 'The Owner’s portal section, the close dialog or the closed portal as a person sees it (the file name names the screen).']]);

async function until(page, fn, arg, ms) {
  try {
    await page.waitForFunction(fn, arg, { timeout: ms || 15000 });
    return true;
  } catch (e) {
    return false;
  }
}
const viewText = (page) => page.evaluate(() => ((document.getElementById('view') || document.body).innerText || '').replace(/\s+/g, ' ').trim());
const dlgText = (page) => page.evaluate(() => ((document.getElementById('dlg') || {}).innerText || '').replace(/\s+/g, ' ').trim());
const shot = async (page, name) => {
  try {
    await page.screenshot({ path: path.join(Lib.OWNER_SHOTS || OUT, `closing-${name}.png`), fullPage: true });
  } catch (e) {
    /* a picture for the owner only */
  }
};
const plainDate = (t) => new Date(t).toLocaleDateString('en-US', { timeZone: 'UTC', year: 'numeric', month: 'long', day: 'numeric' });
const sectionShown = (page) => until(page, () => /^#console-security/.test(location.hash) && !!document.querySelector('.cs-main [data-action=close-open]') && !!document.querySelector('.cs-main [data-action=close-export]'));
/** The download a click starts: its file name and its text. */
async function downloadOf(page, click) {
  const [d] = await Promise.all([page.waitForEvent('download', { timeout: 20000 }), click()]);
  const file = path.join(OUT, `download-${Date.now()}.json`);
  await d.saveAs(file);
  const text = fs.readFileSync(file, 'utf8');
  fs.rmSync(file, { force: true });
  return { name: d.suggestedFilename(), text };
}
const parse = (t) => {
  try {
    return JSON.parse(t);
  } catch (e) {
    return null;
  }
};

/* ---------- a served Owner and a Staff person with two-step, through the API ---------- */
async function fullPerson(srv, cookie) {
  const st = await srv.call('POST', '/v1/auth/two-step/start', { body: {}, cookie });
  const cf = await srv.call('POST', '/v1/auth/two-step/confirm', { body: { code: await codeFor(st.body.key) }, cookie });
  if (cf.status !== 200) throw new Error('two-step confirm: ' + cf.status);
  return { key: st.body.key, codes: cf.body.recoveryCodes, cookie: cf.cookie };
}
/** A full sign-in with the password and a recovery code (the app code of this 30 seconds is spent). */
async function signInAgain(srv, email, password, codes, n) {
  const si = await srv.call('POST', '/v1/auth/signin', { body: { email, password } });
  const c = await srv.call('POST', '/v1/auth/code', { body: { code: codes[n] }, cookie: si.cookie });
  return c.cookie || si.cookie;
}

/** Open the close dialog, type the name and close (each step checked); true when the dialog's button was pressed. */
async function closeWithName(check, page, tag, tap, words) {
  words = words || DIALOG;
  const press = (sel) => (tap ? page.locator(sel).first().tap() : page.click(sel));
  await press('.cs-main [data-action=close-open]');
  const open = await until(page, () => !!document.querySelector('#dlg[open] #close-confirm'), null, 8000);
  check(`${tag}: 'Close this portal' opens its dialog`, open);
  if (!open) return false;
  const t = await dlgText(page);
  check(`${tag}: the dialog says what happens${words === DIALOG ? ', the 30 days' : ' and the demo line'}, the field, 'Close the portal' and 'Cancel'`, words.every((w) => t.includes(w)), words.filter((w) => !t.includes(w)));
  await page.fill('#close-confirm', 'Harbor Ridge');
  await press('#dlg [data-action=close-yes]');
  const wrong = await until(page, () => ((document.getElementById('close-error') || {}).innerText || '').trim().length > 0, null, 8000);
  check(`${tag}: a name that is not the firm's is refused in the dialog`, wrong, await dlgText(page));
  await page.fill('#close-confirm', FIRM);
  await press('#dlg [data-action=close-yes]');
  return true;
}

/* ---------- served ---------- */
async function served({ check, S }) {
  const srv = await servedPortal();
  let A = null;
  let B = null;
  try {
    const password = letters(16);
    const up = await srv.signUp(FIRM, OWNER, password);
    const o = await fullPerson(srv, up.cookie);
    const wid = up.workspace;
    A = await srv.open(S, o.cookie);
    const page = A.page;
    await page.goto(srv.base + '/#console');
    const open = await until(page, (id) => !!(window.CVPortal && window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === id && document.querySelector('.cs-main')), wid, 20000);
    check('the served console opens for the Owner', open, await page.evaluate(() => location.hash));
    if (!open) return;
    await page.evaluate(
      async ({ investors, text }) => {
        const NS = window.CVPortal;
        NS.state.ws.investors = investors;
        NS.app.save(true);
        await NS.session.files.put('doc-closing-1', new Blob([text], { type: 'application/pdf' }), { name: 'Subscription agreement.pdf', type: 'application/pdf' });
      },
      { investors: INVESTORS, text: FILE_TEXT }
    );
    let stored = null;
    for (let i = 0; i < 40 && !(stored && stored.ws.investors && stored.ws.investors.length === 2); i++) {
      stored = srv.opened(wid);
      if (!(stored && stored.ws.investors && stored.ws.investors.length === 2)) await page.waitForTimeout(200);
    }
    check('the console saved two investors and one file on the server', !!stored && stored.ws.investors.length === 2 && Object.keys(srv.server.store.get('workspaces', wid).files || {}).length === 1);

    const staffP = await srv.person(wid, 'team');
    const staff = await fullPerson(srv, staffP.cookie);

    await page.goto(srv.base + '/#console-security');
    const shown = await sectionShown(page);
    const text = await viewText(page);
    check('Sign-in and security shows the Owner’s section with its two buttons', shown && SECTION.every((w) => text.includes(w)), SECTION.filter((w) => !text.includes(w)));
    check('the served section has no demo line', !text.includes(DEMO));
    if (!shown) return;
    await shot(page, 'served-section');

    const d = await downloadOf(page, () => page.click('.cs-main [data-action=close-export]'));
    const data = parse(d.text);
    const today = new Date().toISOString().slice(0, 10);
    const f = data && Array.isArray(data.files) ? data.files[0] : null;
    // The name is '<firm short name> data <YYYY-MM-DD>.json' (15-20-PLAN.md line 79). Since 1c6b1d32 (fix(diy), debug
    // new-firm-placeholders) a served firm's first workspace is built as the sign-up builds it (diy.js firstWorkspace: a
    // name of 24 characters or fewer is its own short name; new-firm-reload.js requires reload == sign-up), so the short
    // name of 'Harbor Ridge Capital' is the whole name (was 'Harbor Ridge' from the template's first-two-words rule).
    check(`the download is "${FIRM} data <date>.json"`, d.name === `${FIRM} data ${today}.json`, d.name);
    check('the file opens as JSON holding the investors with their bank numbers', !!data && data.firm === FIRM && Array.isArray(data.ws.investors) && data.ws.investors.length === 2 && data.ws.investors[0].payment.bank.account === '000123456789');
    check('the file holds the stored file’s bytes', !!f && f.name === 'Subscription agreement.pdf' && Buffer.from(f.base64, 'base64').toString('utf8') === FILE_TEXT, f && { name: f.name, size: f.size });

    const closing = await closeWithName(check, page, 'served');
    if (!closing) return;
    const closedView = await until(page, () => /This portal is closed and will be deleted on [A-Z][a-z]+ \d{1,2}, \d{4}\./.test(document.getElementById('view').innerText), null, 15000);
    const rec = srv.server.store.get('workspaces', wid);
    const deleteOn = rec && rec.closing ? rec.closing.deleteOn : '';
    const ct = await viewText(page);
    check('closing with the firm’s name shows only the closed sentence with Reopen and the download', closedView && ct.includes(`This portal is closed and will be deleted on ${plainDate(deleteOn)}.`) && ct.includes('Reopen the portal') && ct.includes('Download all of the firm’s data') && !(await page.evaluate(() => !!document.querySelector('.cs-nav, .cs-side'))), ct.slice(0, 300));
    check('the server holds the closing, 30 days on', !!deleteOn && Date.parse(deleteOn) - Date.parse(rec.closing.at) === 30 * 24 * 3600 * 1000);
    await shot(page, 'served-closed');

    const dead = await srv.call('GET', '/v1/workspace', { cookie: staff.cookie });
    check('Staff’s next request is refused: the session ended', dead.status === 401, dead.status);
    const again = await signInAgain(srv, staffP.email, staffP.password, staff.codes, 0);
    const refused = await srv.call('GET', '/v1/workspace', { cookie: again });
    check('Staff signed in again gets the closed sentence', refused.status === 403 && refused.body.error === `This portal is closed. The Owner can reopen it until ${plainDate(deleteOn)}.`, refused.body);
    B = await srv.open(S, again);
    await B.page.goto(srv.base + '/#console');
    const staffSees = await until(B.page, (s) => document.getElementById('view').innerText.includes(s), `This portal is closed. The Owner can reopen it until ${plainDate(deleteOn)}.`, 15000);
    check('Staff’s console shows the closed sentence with Sign out', staffSees && (await B.page.evaluate(() => !!document.querySelector('[data-action=signin-out]'))), (await viewText(B.page)).slice(0, 200));
    await shot(B.page, 'served-staff-closed');

    await page.click('[data-action=close-reopen]');
    const reopened = await until(page, (id) => !!(window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === id && /^#console/.test(location.hash) && document.querySelector('.cs-main')), wid, 15000);
    check('"Reopen the portal" opens the console again', reopened, (await viewText(page)).slice(0, 200));
    const back = await srv.call('GET', '/v1/workspace', { cookie: again });
    check('Staff’s request works again', back.status === 200, back.status);
    check('the change log holds the export, the close and the reopen', ['Firm data exported', 'Portal closed', 'Portal reopened'].every((a) => srv.server.audit.list(wid, { limit: 200 }).some((e) => e.action === a)));
    check('no page error', !A.errors.length && !B.errors.length, A.errors.concat(B.errors).slice(0, 5));
    check('no request left this machine', !A.net.external.length && !B.net.external.length, A.net.external.concat(B.net.external).slice(0, 5));
  } finally {
    if (A) await A.context.close().catch(() => {});
    if (B) await B.context.close().catch(() => {});
    await srv.close();
  }
}

/* ---------- the no-server preview, as security-flow.js frames it ---------- */
const SANDBOX = 'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals allow-downloads';
const CSP = "connect-src 'none'; script-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com https://cdn.jsdelivr.net; img-src 'self' data: blob:";
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.pdf': 'application/pdf', '.wasm': 'application/wasm', '.txt': 'text/plain' };
async function previewFrame(S, context) {
  const A = await Lib.open(S, { context: Object.assign({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, acceptDownloads: true }, context || {}) });
  const seen = [];
  A.page.on('request', (r) => ['fetch', 'xhr', 'eventsource', 'websocket'].indexOf(r.resourceType()) >= 0 && seen.push(`${r.method()} ${r.url().replace(/[?#].*$/, '')}`));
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
      const file = path.join(ROOT, decodeURIComponent(u.pathname));
      if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: '' });
      const headers = { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' };
      if (u.pathname === '/diy.html') headers['content-security-policy'] = CSP;
      return route.fulfill({ status: 200, headers, body: fs.readFileSync(file) });
    }
  );
  await A.page.goto(`${S.origin}/__frame-host.html`);
  const fr = await (await A.page.waitForSelector('#art')).contentFrame();
  return { A, fr, seen };
}
/** A portal signed up in the preview and its Owner enrolled with two-step on this device: the console. */
async function previewPortal(fr) {
  await fr.waitForSelector('#sd-firm', { timeout: 20000 });
  await fr.fill('#sd-firm', FIRM);
  await fr.fill('#sd-name', 'Pat');
  await fr.fill('#sd-last', 'Owner');
  await fr.fill('#sd-email', OWNER);
  await fr.fill('#sd-password', letters(16));
  await fr.click('form[data-form=diy-signup] button[type=submit]');
  if (!(await until(fr, () => !!document.querySelector('#sg-key'), null, 20000))) return false;
  const key = await fr.evaluate(() => document.getElementById('sg-key').innerText.trim());
  await fr.fill('#sg-code', await codeFor(key));
  await fr.click('form[data-form=signin-setup] button[type=submit]');
  if (!(await until(fr, () => document.querySelectorAll('#sg-codes li').length === 10))) return false;
  await fr.click('button[data-action=signin-codes-done]');
  return until(fr, () => !!(window.CVPortal.state.ws && /^#console/.test(location.hash) && document.querySelector('.cs-main')));
}

/* ---------- preview ---------- */
async function preview({ check, S }) {
  const T = await previewFrame(S);
  const { A, fr } = T;
  try {
    const ok = await previewPortal(fr);
    check('a portal signed up in the preview opens its console', ok, await fr.evaluate(() => location.hash));
    if (!ok) return;
    const id = await fr.evaluate(
      async ({ investors, text }) => {
        const NS = window.CVPortal;
        const w = NS.state.ws;
        w.investors = investors;
        await NS.ops.files.put('fil-closing-1', new Blob([text], { type: 'application/pdf' }));
        w.docs = (w.docs || []).concat({ id: 'doc-closing-1', title: 'Subscription agreement', fileId: 'fil-closing-1', fileName: 'Subscription agreement.pdf' });
        NS.app.save(true);
        return w.tenant.id;
      },
      { investors: INVESTORS, text: FILE_TEXT }
    );
    await fr.evaluate(() => window.CVPortal.app.go('console-security'));
    const shown = await sectionShown(fr);
    const text = await viewText(fr);
    check('the preview’s Sign-in and security shows the Owner’s section', shown && SECTION.every((w) => text.includes(w)), SECTION.filter((w) => !text.includes(w)));
    check('the section says the demo line', text.includes(DEMO), text.slice(0, 400));
    if (!shown) return;
    await shot(A.page, 'preview-section');

    const d = await downloadOf(A.page, () => fr.click('.cs-main [data-action=close-export]'));
    const data = parse(d.text);
    const f = data && Array.isArray(data.files) ? data.files.find((x) => x.id === 'fil-closing-1') : null;
    check('the download holds this browser’s workspace', !!data && data.firm === FIRM && data.ws.tenant.id === id && data.ws.investors.length === 2, d.name);
    check('the download holds the file in this browser’s store', !!f && Buffer.from(f.base64, 'base64').toString('utf8') === FILE_TEXT, f && f.size);

    const closing = await closeWithName(check, fr, 'preview', false, DIALOG_DEMO);
    if (!closing) return;
    const gone = await until(fr, (wid) => /^#diy-start/.test(location.hash) && !window.CVPortal.workspace.load(wid), id, 15000);
    check('closing deletes the portal from this browser and shows the sign-up page', gone, await fr.evaluate(() => location.hash));
    await shot(A.page, 'preview-closed');
    const cspv = (await fr.evaluate(() => window.__cspv.slice())).filter((v) => /^connect-src/.test(v));
    check('no request was made (none sent, none refused)', T.seen.length === 0 && cspv.length === 0, { sent: T.seen.slice(0, 5), refused: cspv.slice(0, 5) });
    check('no page error', !A.errors.length, A.errors.slice(0, 5));
  } finally {
    await A.context.close().catch(() => {});
  }
}

/* ---------- phone ---------- */
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148' };
async function webkitBrowser() {
  try {
    const { webkit } = require('playwright');
    return await webkit.launch();
  } catch (e) {
    if (/Executable doesn't exist/.test(String((e && e.message) || e))) return null;
    throw e;
  }
}
async function phone({ check, S }) {
  const srv = await servedPortal();
  let wk = null;
  let ctx = null;
  try {
    wk = await webkitBrowser();
    if (!wk) console.log('NOTE WebKit not installed here: Chromium with the iPhone profile stands in; the owner’s iPhone check covers WebKit');
    const browser = wk || S.browser;
    const up = await srv.signUp(FIRM, OWNER, letters(16));
    const o = await fullPerson(srv, up.cookie);
    ctx = await srv.context(browser, o.cookie, PHONE);
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(srv.base + '/#console-security');
    const shown = await sectionShown(page);
    check('phone: the Owner’s section is on Sign-in and security', shown);
    if (!shown) return;
    const btn = page.locator('.cs-main [data-action=close-open]');
    await btn.scrollIntoViewIfNeeded();
    await btn.tap();
    const dlg = await until(page, () => !!document.querySelector('#dlg[open] #close-confirm'), null, 8000);
    check('phone: the close dialog opens', dlg);
    if (dlg) {
      const r = await page.evaluate(() => {
        const d = document.getElementById('dlg');
        d.scrollTop = d.scrollHeight;
        const vis = (el) => {
          if (!el) return false;
          el.scrollIntoView({ block: 'nearest' });
          const b = el.getBoundingClientRect();
          if (b.top < 0 || b.bottom > innerHeight || b.left < 0 || b.right > innerWidth) return false;
          const hit = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
          return !!hit && (hit === el || el.contains(hit));
        };
        return { field: vis(d.querySelector('#close-confirm')), yes: vis(d.querySelector('[data-action=close-yes]')), cancel: vis(d.querySelector('[data-action=close-dialog]')), fits: d.getBoundingClientRect().width <= innerWidth, wide: document.documentElement.scrollWidth > innerWidth + 1 };
      });
      check('phone: the dialog scrolls; its field, "Close the portal" and Cancel come on screen and it fits the width', r.field && r.yes && r.cancel && r.fits && !r.wide, r);
      await shot(page, 'phone-dialog');
      await page.locator('#dlg [data-action=close-dialog]').first().tap();
      const closed = await until(page, () => !document.querySelector('#dlg[open]'), null, 5000);
      check('phone: Cancel closes the dialog and nothing is closed', closed && !(srv.server.store.get('workspaces', up.workspace) || {}).closing);
    }
    check('phone: no page error', !errors.length, errors.slice(0, 5));
  } finally {
    if (ctx) await ctx.close().catch(() => {});
    if (wk) await wk.close().catch(() => {});
    await srv.close();
  }
}

Lib.runParts({ served, preview, phone }, { name: 'CLOSING FLOW', unit: 'parts', flag: '--part', browser: true });
