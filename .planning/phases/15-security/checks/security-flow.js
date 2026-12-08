// gate: browser
// last "SECURITY FLOW: PASS (parts run: 7)"
// Plan 15-16 (SE-01, SE-02, SE-05, SE-09, SE-13): what a console person manages after signing in, the firm's sign-up through
// the server and the Team page with five roles. Each served part starts its own server (lib15.js servedPortal) with a
// DATA_KEY made here; passwords are made here; two-step codes are computed here from the key the screen shows
// (assets/js/totp.js, node:crypto); nothing typed is printed.
// Parts:
//   signup-server  the served portal's sign-up form: a common password gets the server's sentence under Password; the form
//                  leads to the two-step set-up; the server holds the firm and its Owner; the code computed from the key
//                  on screen, the recovery codes, then the console of the server's workspace, saved there with the brand
//                  colour chosen at sign-up
//   signup-preview diy.html in the sandboxed frame with every connection refused: the sign-up form (its hint word for word as
//                  the base tree has it; a common password refused with the server's sentence) leads to the demo set-up
//                  (the demo sentence; the code computed here from the typed key), the recovery codes and the console;
//                  no request
//   security-page  a served Owner with two sessions: Sign-in and security shows the password, two-step and sessions
//                  sections; 'Sign out everywhere else' ends the other session; 'New recovery codes' with a current code
//                  shows ten new codes; the Owner's investor rule (after the password again) is saved on the server and
//                  shown; the password is changed and the new one signs in; 'Set up on a new phone' sets up a new key
//   idle           a served console with page.clock: at 58 minutes the idle question; 'Stay signed in' keeps the console;
//                  left alone, the sign-in page at 60 minutes
//   team-server    a served Owner with the SMTP stand-in: the Team page lists the five roles with their lines; Staff
//                  invited (the server sent it: the email holds '#accept-', the hint says an email); an address already on
//                  the team gets the server's sentence; a role changed; an Accountant invited, 'Until <date>' and Renew to a
//                  date; two-step reset after a confirm step; a person removed (two clicks); an Admin made Owner after a
//                  confirm step naming both and the password again. A server with no mail: the link shown once with Copy
//                  and the hint that says so
//   team-preview   the preview's Team page: five roles with their lines, the demo hint, a team saved in the base tree's
//                  format shows its first admin as the Owner (no select) and an unknown role as Staff; an Accountant
//                  invited shows 'Until <date>' and Renew; no request
//   phone          390 x 844 with touch (WebKit where installed, else Chromium with the iPhone profile and one NOTE line):
//                  Sign-in and security and the Team page fit the width with the person bar's ways out on screen; the
//                  Make Owner dialog scrolls to its buttons
//   NODE_PATH=$(npm root -g) node security-flow.js [--part signup-server,signup-preview,security-page,idle,team-server,team-preview,phone]
// The last line is "SECURITY FLOW: PASS (parts run: N)" or "SECURITY FLOW: FAIL (parts run: N) - <failed parts>".
process.env.GATE_FRESH = '1'; // every part runs each time
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const Lib = require('../../06-onboarding-forms-w-9-and-w-8-collected-in-the-investor-onboa/checks/lib.js');
const { servedPortal, letters, ROOT } = require('./lib15.js');

const totp = require(path.join(ROOT, 'assets/js/totp.js'));
const hmac = (k, m) => crypto.createHmac('sha1', Buffer.from(k)).update(Buffer.from(m)).digest();
const COMMON = require(path.join(ROOT, 'assets/vendor/pwlist/list.js')).find((p) => p.length >= 12 && /^[a-z0-9]+$/.test(p));

const FIRM = 'Harbor Ridge Capital';
const OWNER = 'pat@harborridge.example';
const OWNER_NAME = 'Pat Owner';
const COLOR = '#2a5d8f';
const HINT = 'At least 10 characters. You will add a second sign-in step after this.';
const TOO_COMMON = 'That password is too common. Choose another.';
const OUT = path.join(Lib.OUT, 'security-flow');
fs.mkdirSync(OUT, { recursive: true });
Lib.describeShots([[/\.png$/, 'A sign-in, security or team screen as a person sees it (the file name names the screen).']]);

/** Wait for a condition in the page; false (not a throw) when it does not come. */
async function until(page, fn, arg, ms) {
  try {
    await page.waitForFunction(fn, arg, { timeout: ms || 15000 });
    return true;
  } catch (e) {
    return false;
  }
}
const viewText = (page) => page.evaluate(() => ((document.getElementById('view') || document.body).innerText || '').replace(/\s+/g, ' ').trim());
const codeFor = (key, offset) => totp.totp({ key: totp.base32Decode(key), time: Date.now() + (offset || 0) * 1000, hmac });
const shot = async (page, name) => {
  try {
    await page.screenshot({ path: path.join(Lib.OWNER_SHOTS || OUT, `security-${name}.png`), fullPage: true });
  } catch (e) {
    /* a picture for the owner only */
  }
};
/** The console of the given workspace is on screen. */
const consoleOpen = (page, wid) => until(page, (id) => !!(window.CVPortal && window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === id && /^#console/.test(location.hash) && document.querySelector('.cs-main')), wid);
const fieldError = (page, id) => page.evaluate((id) => ((document.getElementById('sd-err-' + id) || {}).innerText || '').trim(), id);

/** Fill the sign-up form (firm, first and last name, email, password, brand colour). */
async function fillSignup(page, password) {
  await page.fill('#sd-firm', FIRM);
  await page.fill('#sd-name', 'Pat');
  await page.fill('#sd-last', 'Owner');
  await page.fill('#sd-email', OWNER);
  await page.fill('#sd-password', password);
  await page.fill('#sd-color', COLOR);
}
/** The set-up screen after a sign-up: the code from the key on screen, the ten codes, 'I have saved them'. */
async function finishSetup(page, check, tag) {
  const setup = await until(page, () => !!document.querySelector('#sg-key'));
  check(`${tag}: the sign-up leads to the two-step set-up`, setup, { hash: await page.evaluate(() => location.hash), text: (await viewText(page)).slice(0, 300) });
  if (!setup) return null;
  const key = await page.evaluate(() => document.getElementById('sg-key').innerText.trim());
  await page.fill('#sg-code', await codeFor(key));
  await page.click('form[data-form=signin-setup] button[type=submit]');
  const codes = await until(page, () => document.querySelectorAll('#sg-codes li').length === 10);
  check(`${tag}: the code from the key turns two-step on and shows ten recovery codes`, codes, (await viewText(page)).slice(0, 300));
  if (!codes) return null;
  const list = await page.evaluate(() => Array.from(document.querySelectorAll('#sg-codes li')).map((n) => n.innerText.trim()));
  await page.click('button[data-action=signin-codes-done]');
  return { key, codes: list };
}

/* ---------- signup-server ---------- */
async function signupServer({ check, S }) {
  const srv = await servedPortal();
  let A = null;
  try {
    A = await srv.open(S, null);
    const page = A.page;
    await page.goto(srv.base + '/#diy-start');
    const form = await until(page, () => !!document.querySelector('form[data-form=diy-signup] #sd-firm'));
    check('a visitor with no session sees the sign-up form on a served page', form, { hash: await page.evaluate(() => location.hash), text: (await viewText(page)).slice(0, 200) });
    if (!form) return;
    const hint = await page.evaluate(() => ((document.querySelector('label[for=sd-password] .hint') || {}).innerText || '').trim());
    check('the password hint is word for word', hint === HINT, hint);
    await shot(page, 'signup-server-form');

    await fillSignup(page, COMMON);
    await page.click('form[data-form=diy-signup] button[type=submit]');
    const refused = await until(page, (t) => ((document.getElementById('sd-err-password') || {}).innerText || '').trim() === t, TOO_COMMON, 10000);
    check('a common password gets the server’s sentence under Password', refused, await fieldError(page, 'password'));
    check('nobody was made for the common password', !srv.server.store.list('people').length, srv.server.store.list('people').length);

    const password = letters(16);
    await page.fill('#sd-password', password);
    await page.click('form[data-form=diy-signup] button[type=submit]');
    const done = await finishSetup(page, check, 'served');
    const firms = srv.server.store.list('workspaces').filter((w) => w.name === FIRM);
    const owners = srv.server.store.list('people').filter((p) => p.role === 'owner' && p.kind === 'team');
    check('the server holds the firm and its Owner', firms.length === 1 && owners.length === 1 && owners[0].workspace === firms[0].id && firms[0].ownerId === owners[0].id, { firms: firms.length, owners: owners.length });
    if (!done || !firms.length) return;
    const wid = firms[0].id;
    const open = await consoleOpen(page, wid);
    check('"I have saved them" opens the console of the server’s workspace', open, { hash: await page.evaluate(() => location.hash), id: await page.evaluate(() => window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id) });
    const bar = await page.evaluate(() => ((document.querySelector('.sg-bar') || {}).innerText || '').replace(/\s+/g, ' ').trim());
    check('the person bar names the Owner', bar.includes(OWNER_NAME), bar);
    await shot(page, 'signup-server-console');
    let stored = null;
    for (let i = 0; i < 30 && !(stored && stored.ws); i++) {
      stored = srv.opened(wid);
      if (!(stored && stored.ws)) await page.waitForTimeout(200);
    }
    const t = stored && stored.ws ? stored.ws.tenant : {};
    check('the server stored the firm’s first workspace under its id, with the sign-up’s name and brand colour', !!stored && t.id === wid && t.name === FIRM && String((t.colors || {}).primary).toLowerCase() === COLOR, { version: stored && stored.version, id: t.id === wid, name: t.name === FIRM, primary: (t.colors || {}).primary });
    const storage = await page.evaluate(() => {
      const out = [];
      for (let i = 0; i < localStorage.length; i++) out.push(localStorage.getItem(localStorage.key(i)));
      return out.join('\n');
    });
    check('this device’s storage holds no password and no recovery code', !storage.includes(password) && done.codes.every((c) => !storage.includes(c)));
    check('no page error', !A.errors.length, A.errors.slice(0, 5));
    check('no request left this machine', !A.net.external.length, A.net.external.slice(0, 5));
  } finally {
    if (A) await A.context.close().catch(() => {});
    await srv.close();
  }
}

/* ---------- the no-server preview (SE-13), as signin-flow.js frames it ---------- */
const DEMO_LINE = 'Demo: sign-in and two-step codes are checked on this device only.';
const SANDBOX = 'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals allow-downloads';
const CSP = "connect-src 'none'; script-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com https://cdn.jsdelivr.net; img-src 'self' data: blob:";
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.pdf': 'application/pdf', '.wasm': 'application/wasm', '.txt': 'text/plain' };
async function previewFrame(S) {
  const A = await Lib.open(S, { context: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 } });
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
const demoOnce = (fr) => fr.evaluate((t) => document.getElementById('view').innerText.split(t).length - 1, DEMO_LINE);
/** diy.js of the base tree: P15_BASE (the gate's base tree) or the plan's base commit (SCRATCH/exec-15-16/base-commit.txt). */
function baseDiy() {
  if (process.env.P15_BASE) return fs.readFileSync(path.join(process.env.P15_BASE, 'assets/js/diy.js'), 'utf8');
  const f = path.join(Lib.SCRATCH || path.join(ROOT, '..'), 'exec-15-16', 'base-commit.txt');
  const c = fs.existsSync(f) ? fs.readFileSync(f, 'utf8').trim() : '';
  if (!/^[0-9a-f]{40}$/.test(c)) return '';
  return require('child_process').execFileSync('git', ['-C', ROOT, 'show', `${c}:assets/js/diy.js`], { encoding: 'utf8', maxBuffer: 1 << 24 });
}

/* ---------- signup-preview ---------- */
async function signupPreview({ check, S }) {
  const T = await previewFrame(S);
  const { A, fr } = T;
  try {
    await fr.waitForSelector('#sd-firm', { timeout: 20000 });
    const hint = await fr.evaluate(() => ((document.querySelector('label[for=sd-password] .hint') || {}).innerText || '').trim());
    const base = /<span class="hint">(At least 10 characters[^<]*)<\/span>/.exec(baseDiy());
    check('the password hint is word for word the base tree’s', !!base && hint === base[1] && hint === HINT, { shown: hint, base: base && base[1] });
    await fr.waitForFunction(() => !!window.CVPortalPwList, null, { timeout: 10000 }).catch(() => {});
    await fillSignup(fr, COMMON);
    await fr.click('form[data-form=diy-signup] button[type=submit]');
    const refused = await until(fr, (t) => ((document.getElementById('sd-err-password') || {}).innerText || '').trim() === t, TOO_COMMON, 10000);
    check('a common password gets the server’s sentence under Password', refused, await fieldError(fr, 'password'));
    const password = letters(16);
    await fr.fill('#sd-password', password);
    await fr.click('form[data-form=diy-signup] button[type=submit]');
    const setup = await until(fr, () => !!document.querySelector('#sg-key'));
    check('the sign-up leads to the two-step set-up', setup, { hash: await fr.evaluate(() => location.hash), text: (await viewText(fr)).slice(0, 300) });
    if (!setup) return;
    check('the set-up screen says the demo sentence once', (await demoOnce(fr)) === 1, await demoOnce(fr));
    await shot(A.page, 'signup-preview-setup');
    const done = await finishSetup(fr, check, 'preview');
    if (!done) return;
    const open = await until(fr, () => !!(window.CVPortal.state.ws && /^#console/.test(location.hash) && document.querySelector('.cs-main') && document.querySelector('.sg-bar')));
    check('"I have saved them" opens the new portal’s console with the person bar', open, await fr.evaluate(() => location.hash));
    const ws = await fr.evaluate(() => {
      const w = window.CVPortal.state.ws;
      const o = (w.team || []).find((m) => m.owner) || {};
      return { name: w.tenant.name, primary: String(w.tenant.colors.primary).toLowerCase(), email: o.email, auth: !!(o.demoAuth && o.demoAuth.hash && o.demoAuth.key) };
    });
    check('the portal is the one signed up, its Owner enrolled with two-step on this device', ws.name === FIRM && ws.primary === COLOR && ws.email === OWNER && ws.auth, ws);
    const stored = await fr.evaluate(() => {
      const out = [];
      for (let i = 0; i < localStorage.length; i++) out.push(localStorage.getItem(localStorage.key(i)));
      return out.join('\n');
    });
    check('this device’s storage holds no plain password and no recovery code', !stored.includes(password) && done.codes.every((c) => !stored.includes(c)));
    const cspv = (await fr.evaluate(() => window.__cspv.slice())).filter((v) => /^connect-src/.test(v));
    check('no request was made (none sent, none refused)', T.seen.length === 0 && cspv.length === 0, { sent: T.seen.slice(0, 5), refused: cspv.slice(0, 5) });
    check('no page error', !A.errors.length, A.errors.slice(0, 5));
  } finally {
    await A.context.close().catch(() => {});
  }
}

/* ---------- a served Owner with two-step, through the API ---------- */
async function ownerFull(srv) {
  const password = letters(16);
  const up = await srv.signUp(FIRM, OWNER, password);
  const st = await srv.call('POST', '/v1/auth/two-step/start', { body: {}, cookie: up.cookie });
  const code = await codeFor(st.body.key);
  const cf = await srv.call('POST', '/v1/auth/two-step/confirm', { body: { code }, cookie: up.cookie });
  if (cf.status !== 200) throw new Error('two-step confirm: ' + cf.status);
  return { workspace: up.workspace, person: up.person, key: st.body.key, codes: cf.body.recoveryCodes, cookie: cf.cookie, password };
}
/** A second sign-in of the same person (password, then a recovery code): its cookie. */
async function secondSession(srv, o, codeIndex) {
  const si = await srv.call('POST', '/v1/auth/signin', { body: { email: OWNER, password: o.password } });
  const c = await srv.call('POST', '/v1/auth/code', { body: { code: o.codes[codeIndex] }, cookie: si.cookie });
  if (c.status !== 200) throw new Error('second sign-in: ' + c.status);
  return c.cookie || si.cookie;
}
async function nextCode(key) {
  const step = Math.floor(Date.now() / 30000);
  await new Promise((r) => setTimeout(r, (step + 1) * 30000 - Date.now() + 300));
  return codeFor(key);
}
const securityShown = (page) => until(page, () => /^#console-security/.test(location.hash) && !!document.querySelector('.cs-main [data-form=sec-password]'));

/* ---------- security-page ---------- */
async function securityPage({ check, S }) {
  const srv = await servedPortal();
  let A = null;
  try {
    const o = await ownerFull(srv);
    const other = await secondSession(srv, o, 0);
    A = await srv.open(S, o.cookie);
    const page = A.page;
    await page.goto(srv.base + '/#console');
    const bar = await until(page, () => !!document.querySelector('.sg-bar a[href="#console-security"]'));
    check('the person bar links to Sign-in and security', bar);
    if (bar) await page.click('.sg-bar a[href="#console-security"]');
    const shown = await securityShown(page);
    check('Sign-in and security opens', shown, { hash: await page.evaluate(() => location.hash), text: (await viewText(page)).slice(0, 200) });
    if (!shown) return;
    await until(page, () => document.querySelectorAll('.sec-session').length >= 1);
    const text = await viewText(page);
    const words = ['Sign-in and security', 'Password', 'Current password', 'New password', 'Confirm new password', 'Change password', 'Two-step sign-in', '9 recovery codes left', 'Set up on a new phone', 'New recovery codes', 'Where you are signed in', 'This device', 'Sign out everywhere else', 'Investors’ two-step sign-in', 'Offered: each investor chooses', 'Required for every investor'];
    check('the page shows its sections and words', words.every((w) => text.includes(w)), words.filter((w) => !text.includes(w)));
    const rows = await page.evaluate(() => Array.from(document.querySelectorAll('.sec-session')).map((n) => n.innerText.replace(/\s+/g, ' ').trim()));
    check('two sessions are listed with device type and times, one of them "This device"', rows.length === 2 && rows.filter((r) => r.includes('This device')).length === 1 && rows.every((r) => /^(Computer|Phone|Tablet)/.test(r) && /Signed in /.test(r) && /Last seen /.test(r)), rows);
    await shot(page, 'security-page');

    await page.click('[data-action=sec-end-others]');
    const one = await until(page, () => document.querySelectorAll('.sec-session').length === 1);
    const otherMe = await srv.call('GET', '/v1/auth/me', { cookie: other });
    check('"Sign out everywhere else" ends the other session and the list shows this device only', one && otherMe.status === 401, { one, other: otherMe.status });

    // New recovery codes with a current code.
    await page.click('[data-action=sec-codes]');
    const asked = await until(page, () => !!document.querySelector('form[data-form=sec-codes] #sec-code'));
    check('"New recovery codes" asks for a current code', asked);
    if (asked) {
      await page.fill('#sec-code', await nextCode(o.key));
      await page.click('form[data-form=sec-codes] button[type=submit]');
      const codes = await until(page, () => document.querySelectorAll('#sg-codes li').length === 10);
      const list = codes ? await page.evaluate(() => Array.from(document.querySelectorAll('#sg-codes li')).map((n) => n.innerText.trim())) : [];
      check('a current code gives ten new recovery codes, none of them the old ones', codes && list.every((c) => !o.codes.includes(c)), list.length);
      if (codes) await page.click('button[data-action=signin-codes-done]');
      check('"I have saved them" goes back to Sign-in and security, with 10 codes left', (await securityShown(page)) && (await until(page, () => document.getElementById('view').innerText.includes('10 recovery codes left'))), (await viewText(page)).slice(0, 300));
    }

    // The Owner's investor rule, after the password again.
    srv.stale(o.cookie);
    await page.check('input[name=sec-investor][value=required]');
    const pw = await until(page, () => !!document.querySelector('#session-pw'));
    check('the investor rule asks for the password again when the sign-in is not fresh', pw);
    if (pw) {
      await page.fill('#session-pw', o.password);
      await page.click('#session-confirm button[type=submit]');
    }
    let rule = false;
    for (let i = 0; i < 40 && !rule; i++) {
      rule = !!(srv.server.store.get('workspaces', o.workspace) || {}).investorTwoStep;
      if (!rule) await page.waitForTimeout(150);
    }
    check('"Required for every investor" is saved on the server', rule);
    await page.reload();
    await securityShown(page);
    const kept = await until(page, () => !!document.querySelector('input[name=sec-investor][value=required]:checked'));
    check('the rule is shown after a reload', kept);

    // Change the password.
    const next = letters(18);
    await page.fill('#sec-current', letters(16));
    await page.fill('#sec-new', next);
    await page.fill('#sec-again', next);
    await page.click('form[data-form=sec-password] button[type=submit]');
    check('a wrong current password gets the server’s sentence', await until(page, () => ((document.getElementById('sec-pw-error') || {}).innerText || '').trim() === 'The email or password is not right.', null, 8000), await page.evaluate(() => ((document.getElementById('sec-pw-error') || {}).innerText || '')));
    await page.fill('#sec-current', o.password);
    await page.fill('#sec-new', next);
    await page.fill('#sec-again', next);
    await page.click('form[data-form=sec-password] button[type=submit]');
    let changed = 0;
    for (let i = 0; i < 40 && changed !== 200; i++) {
      changed = (await srv.call('POST', '/v1/auth/signin', { body: { email: OWNER, password: next } })).status;
      if (changed !== 200) await page.waitForTimeout(200);
    }
    const oldOk = (await srv.call('POST', '/v1/auth/signin', { body: { email: OWNER, password: o.password } })).status;
    check('"Change password" changes it: the new one signs in, the old one does not', changed === 200 && oldOk === 401, { next: changed, old: oldOk });
    const stillIn = await srv.call('GET', '/v1/auth/me', { cookie: o.cookie });
    check('this device stays signed in', stillIn.status === 200 || (await page.evaluate(async () => (await fetch('/v1/auth/me', { credentials: 'same-origin' })).status)) === 200);

    // Set up on a new phone.
    await page.click('[data-action=sec-phone]');
    const setup = await until(page, () => !!document.querySelector('#sg-key'));
    check('"Set up on a new phone" opens the set-up screen with a new key', setup, (await viewText(page)).slice(0, 200));
    if (setup) {
      const key = await page.evaluate(() => document.getElementById('sg-key').innerText.trim());
      check('the new key is not the old one', key !== o.key);
      await page.fill('#sg-code', await codeFor(key));
      await page.click('form[data-form=signin-setup] button[type=submit]');
      const codes = await until(page, () => document.querySelectorAll('#sg-codes li').length === 10);
      check('the new phone’s code shows ten recovery codes', codes);
      if (codes) await page.click('button[data-action=signin-codes-done]');
      check('then Sign-in and security again', await securityShown(page), await page.evaluate(() => location.hash));
    }
    check('no page error', !A.errors.length, A.errors.slice(0, 5));
    check('no request left this machine', !A.net.external.length, A.net.external.slice(0, 5));
  } finally {
    if (A) await A.context.close().catch(() => {});
    await srv.close();
  }
}

/* ---------- idle ---------- */
const IDLE_Q = 'You will be signed out in 2 minutes. Stay signed in?';
async function idlePart({ check, S }) {
  const srv = await servedPortal();
  const runs = [];
  try {
    const o = await ownerFull(srv);
    for (const stay of [true, false]) {
      const A = await srv.open(S, o.cookie);
      runs.push(A);
      const page = A.page;
      await page.clock.install();
      await page.goto(srv.base + '/#console');
      const open = await consoleOpen(page, o.workspace);
      check(`${stay ? 'stay' : 'alone'}: the console opens`, open);
      if (!open) continue;
      await page.clock.runFor('57:00');
      const early = await page.evaluate((q) => document.body.innerText.includes(q), IDLE_Q);
      check(`${stay ? 'stay' : 'alone'}: no question before 58 minutes`, !early);
      await page.clock.runFor('01:10');
      const asked = await until(page, (q) => !!document.querySelector('#dlg[open]') && document.getElementById('dlg').innerText.includes(q), IDLE_Q, 8000);
      check(`${stay ? 'stay' : 'alone'}: at 58 minutes the page asks "${IDLE_Q}"`, asked, await page.evaluate(() => (document.getElementById('dlg') || {}).innerText || ''));
      if (stay) {
        await shot(page, 'idle-question');
        await page.click('[data-action=idle-stay]');
        await until(page, () => !document.querySelector('#dlg[open]'), null, 8000);
        await page.clock.runFor('03:00');
        const still = await page.evaluate(() => ({ console: !!document.querySelector('.cs-main'), hash: location.hash, dlg: !!document.querySelector('#dlg[open]') }));
        check('stay: "Stay signed in" keeps the console (no sign-in page, no question) past 60 minutes', still.console && /^#console/.test(still.hash) && !still.dlg, still);
      } else {
        await page.clock.runFor('02:10');
        const si = await until(page, () => !!document.querySelector('form[data-form=signin] #sg-email'), null, 8000);
        check('alone: at 60 minutes the sign-in page', si, await page.evaluate(() => location.hash));
      }
      check(`${stay ? 'stay' : 'alone'}: no page error`, !A.errors.length, A.errors.slice(0, 5));
    }
  } finally {
    for (const A of runs) await A.context.close().catch(() => {});
    await srv.close();
  }
}

/* ---------- the Team page ---------- */
const ROLE_LINES = {
  Owner: 'Everything, including billing, sign-in rules and closing the portal',
  Admin: 'Everything except billing and ownership',
  Staff: 'Day-to-day work; payments are released by an Admin or the Owner',
  'Read-only': 'Sees everything, changes nothing; bank numbers show the last four digits',
  Accountant: 'Reports, the audit file, capital accounts and tax documents only; access ends on a date'
};
const HINT_SENT = 'They get an email to set a password and turn on two-step sign-in.';
const HINT_LINK = 'You get a link to send them yourself. It works for 7 days.';
// 15-11: the hint takes phase 13's C-18 marker '(simulated in this demo)' (orchestrator decision, a deliberate change).
const HINT_DEMO = 'A live portal emails them a link to set a password and turn on two-step sign-in (simulated in this demo).';
const teamShown = (page) => until(page, () => /^#console-team/.test(location.hash) && !!document.querySelector('form[data-form=team-invite]') && !document.querySelector('.cs-main .cs-loading'));
/** The Team page's rows: name, the role shown (select value or text), and the row's text. */
const teamRows = (page) =>
  page.evaluate(() =>
    Array.from(document.querySelectorAll('.cs-main tbody tr')).map((tr) => {
      const sel = tr.querySelector('select');
      return { text: tr.innerText.replace(/\s+/g, ' ').trim(), select: sel ? sel.value : null, options: sel ? Array.from(sel.options).map((o) => o.text) : [], id: (tr.querySelector('[data-id]') || {}).getAttribute ? tr.querySelector('[data-id]').getAttribute('data-id') : '' };
    })
  );
const rolesPanel = (page) => page.evaluate(() => Array.from(document.querySelectorAll('.cs-main .team-roles div')).map((d) => [d.querySelector('dt').innerText.trim(), d.querySelector('dd').innerText.trim()]));
const hintText = (page) => page.evaluate(() => ((document.querySelector('form[data-form=team-invite] .cs-hint') || {}).innerText || '').trim());
async function invite(page, first, last, email, role) {
  await page.fill('#tm-name', first);
  await page.fill('#tm-last', last);
  await page.fill('#tm-email', email);
  await page.selectOption('#tm-role', role);
  await page.click('form[data-form=team-invite] button[type=submit]');
}
const rowOf = async (page, name) => (await teamRows(page)).find((r) => r.text.includes(name));
const plusDays = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

async function teamServer({ check, S }) {
  const { fakeSmtp, parts } = await import(require('url').pathToFileURL(path.join(ROOT, 'server/test/smtp-fake.mjs')).href);
  const relay = await fakeSmtp();
  const srv = await servedPortal({ env: { SMTP_HOST: '127.0.0.1', SMTP_PORT: String(relay.port), SMTP_ALLOW_PLAIN: '1', MAIL_FROM: 'notices@platform-mail.example' } });
  let A = null;
  const person = (id) => srv.server.store.get('people', id) || {};
  try {
    const o = await ownerFull(srv);
    const admin = await srv.person(o.workspace, 'admin');
    await srv.fullSession(admin.cookie);
    const staff2 = await srv.person(o.workspace, 'team');
    await srv.fullSession(staff2.cookie);
    A = await srv.open(S, o.cookie);
    const page = A.page;
    await page.goto(srv.base + '/#console-team');
    const shown = await teamShown(page);
    check('the Team page opens on a served console', shown, (await viewText(page)).slice(0, 200));
    if (!shown) return;
    await until(page, (n) => document.querySelectorAll('.cs-main tbody tr').length >= n, 3);
    const roles = await rolesPanel(page);
    check('the Team page shows the five roles with the table’s one-line descriptions', JSON.stringify(roles) === JSON.stringify(Object.entries(ROLE_LINES)), roles);
    const rows = await teamRows(page);
    const ownerRow = rows.find((r) => r.text.includes(OWNER_NAME));
    check('the Owner’s row shows "Owner" and no select; the others offer Admin, Staff, Read-only and Accountant', !!ownerRow && ownerRow.select === null && /Owner/.test(ownerRow.text) && rows.filter((r) => r !== ownerRow).every((r) => JSON.stringify(r.options) === JSON.stringify(['Admin', 'Staff', 'Read-only', 'Accountant'])), rows);
    await shot(page, 'team-server');

    // Staff invited: the server sends the email.
    const sam = 'sam.' + letters(5).toLowerCase() + '@harborridge.example';
    await invite(page, 'Sam', 'Staff', sam, 'team');
    const listed = await until(page, (n) => document.querySelector('.cs-main tbody') && document.querySelector('.cs-main tbody').innerText.includes(n), 'Sam Staff');
    const samRec = srv.server.store.list('people').find((p) => p.status === 'invited' && p.role === 'team');
    check('the invitation is made on the server as Staff and listed', listed && !!samRec, { listed, server: !!samRec });
    let mail = '';
    for (let i = 0; i < 50 && !mail; i++) {
      await srv.server.signin.settled();
      const m = relay.messages.filter((x) => x.to.includes(sam)).pop();
      mail = m ? parts(m.data).text || '' : '';
      if (!mail) await new Promise((r) => setTimeout(r, 100));
    }
    check('the email reached the SMTP stand-in and holds "#accept-"', /#accept-[A-Za-z0-9_-]{43}/.test(mail));
    check('the hint says what happened: an email', (await hintText(page)) === HINT_SENT, await hintText(page));
    check('no link is shown when the email was sent', !(await page.evaluate(() => !!document.querySelector('#tm-link'))));
    await invite(page, 'Sam', 'Again', sam, 'team');
    check('an address already on the team gets the server’s sentence', await until(page, () => /That person is already on the team\./.test(document.querySelector('form[data-form=team-invite]').innerText), null, 8000), await page.evaluate(() => document.querySelector('form[data-form=team-invite]').innerText.slice(0, 300)));

    // A role changed.
    await page.selectOption(`select[data-id="${staff2.id}"]`, 'readonly');
    let role = '';
    for (let i = 0; i < 40 && role !== 'readonly'; i++) {
      role = person(staff2.id).role;
      if (role !== 'readonly') await page.waitForTimeout(150);
    }
    check('a role change is saved on the server (Staff to Read-only)', role === 'readonly', role);

    // An Accountant: Until <date> and Renew.
    const acc = 'acc.' + letters(5).toLowerCase() + '@harborridge.example';
    await invite(page, 'Ada', 'Accountant', acc, 'accountant');
    await until(page, () => document.querySelector('.cs-main tbody').innerText.includes('Ada Accountant'));
    const accRec = srv.server.store.list('people').find((p) => p.role === 'accountant');
    const accRow = await rowOf(page, 'Ada Accountant');
    check('an Accountant’s row shows "Until <date>" and Renew', !!accRec && !!accRow && /Until [A-Z][a-z]{2} \d{1,2}, \d{4}/.test(accRow.text) && /Renew/.test(accRow.text), accRow && accRow.text);
    if (accRec) {
      await page.click(`[data-action=team-renew][data-id="${accRec.id}"]`);
      const field = await until(page, () => !!document.querySelector('#tm-renew-date'));
      const def = field ? await page.inputValue('#tm-renew-date') : '';
      const max = field ? await page.getAttribute('#tm-renew-date', 'max') : '';
      check('Renew offers a date field, today + 90 by default, at most a year', field && def === plusDays(90) && max === plusDays(365), { def, max });
      if (field) {
        await page.fill('#tm-renew-date', plusDays(30));
        await page.click('[data-action=team-renew-save]');
        let ends = '';
        for (let i = 0; i < 40 && ends !== plusDays(30); i++) {
          ends = person(accRec.id).endsOn;
          if (ends !== plusDays(30)) await page.waitForTimeout(150);
        }
        check('Renew saves the new end date on the server', ends === plusDays(30), ends);
      }
    }

    // Reset two-step with a confirm step.
    await page.click(`[data-action=team-reset][data-id="${staff2.id}"]`);
    const asked = await until(page, (n) => !!document.querySelector('#dlg[open]') && document.getElementById('dlg').innerText.includes(n), staff2.name, 8000);
    check('Reset two-step asks first, naming the person', asked, await page.evaluate(() => (document.getElementById('dlg') || {}).innerText || ''));
    if (asked) await page.click('#dlg [data-action=team-reset-yes]');
    let reset = false;
    for (let i = 0; i < 40 && !reset; i++) {
      reset = !person(staff2.id).twoStep;
      if (!reset) await page.waitForTimeout(150);
    }
    check('two-step is reset on the server', reset);

    // Remove (two clicks).
    const remBtn = `[data-action=team-remove][data-id="${staff2.id}"]`;
    await page.click(remBtn);
    const again = await page.evaluate((s) => (document.querySelector(s) || {}).innerText || '', remBtn);
    await page.click(remBtn);
    let removed = false;
    for (let i = 0; i < 40 && !removed; i++) {
      removed = person(staff2.id).status === 'removed';
      if (!removed) await page.waitForTimeout(150);
    }
    const gone = await until(page, (n) => !document.querySelector('.cs-main tbody').innerText.includes(n), staff2.name, 8000);
    check('Remove takes two clicks and removes the person on the server', /Click again to remove/.test(again) && removed && gone, { again, removed, gone });

    // Make Owner: a confirm step naming both, then the password again.
    srv.stale(o.cookie);
    await page.click(`[data-action=team-owner][data-id="${admin.id}"]`);
    const both = await until(page, (names) => !!document.querySelector('#dlg[open]') && names.every((n) => document.getElementById('dlg').innerText.includes(n)), [admin.name, OWNER_NAME], 8000);
    check('Make Owner asks first, naming both people', both, await page.evaluate(() => (document.getElementById('dlg') || {}).innerText || ''));
    await shot(page, 'team-make-owner');
    if (both) await page.click('#dlg [data-action=team-owner-yes]');
    const pw = await until(page, () => !!document.querySelector('#session-pw'), null, 8000);
    check('then the password again', pw);
    if (pw) {
      await page.fill('#session-pw', o.password);
      await page.click('#session-confirm button[type=submit]');
    }
    let moved = false;
    for (let i = 0; i < 40 && !moved; i++) {
      moved = person(admin.id).role === 'owner' && person(o.person).role === 'admin';
      if (!moved) await page.waitForTimeout(150);
    }
    check('the Admin is the Owner on the server and the old Owner an Admin', moved, { admin: person(admin.id).role, owner: person(o.person).role });
    const after = await until(page, (n) => {
      const tr = Array.from(document.querySelectorAll('.cs-main tbody tr')).find((r) => r.innerText.includes(n));
      return !!tr && !tr.querySelector('select') && /Owner/.test(tr.innerText);
    }, admin.name, 8000);
    check('the page shows the new Owner as the server answers', after, await teamRows(page));
    check('no page error', !A.errors.length, A.errors.slice(0, 5));
    check('no request left this machine', !A.net.external.length, A.net.external.slice(0, 5));
  } finally {
    if (A) await A.context.close().catch(() => {});
    await srv.close();
    await relay.close();
  }

  // A server with no mail: the link shown once with Copy.
  const bare = await servedPortal();
  let B = null;
  try {
    const o = await ownerFull(bare);
    B = await bare.open(S, o.cookie);
    const page = B.page;
    await page.goto(bare.base + '/#console-team');
    await teamShown(page);
    await invite(page, 'Lee', 'Staff', 'lee.' + letters(5).toLowerCase() + '@harborridge.example', 'team');
    const link = await until(page, () => !!document.querySelector('#tm-link'), null, 10000);
    const shownLink = link ? await page.evaluate(() => document.getElementById('tm-link').innerText.trim()) : '';
    check('with no mail the link is shown once, with Copy', link && /#accept-[A-Za-z0-9_-]{43}$/.test(shownLink) && (await page.evaluate(() => !!document.querySelector('[data-action=team-link-copy]'))), shownLink.replace(/accept-.*/, 'accept-…'));
    check('the hint says what happened: a link to send yourself', (await hintText(page)) === HINT_LINK, await hintText(page));
    await shot(page, 'team-link');
    await page.goto(bare.base + '/?again=1#console-team');
    await teamShown(page);
    await until(page, () => document.querySelectorAll('.cs-main tbody tr').length >= 2);
    check('the link is not shown again after a reload', !(await page.evaluate(() => !!document.querySelector('#tm-link'))));
    check('no link: no page error', !B.errors.length, B.errors.slice(0, 5));
  } finally {
    if (B) await B.context.close().catch(() => {});
    await bare.close();
  }
}

/* ---------- team-preview ---------- */
async function teamPreview({ check, S }) {
  const T = await previewFrame(S);
  const { A, fr } = T;
  try {
    await fr.waitForSelector('#sd-firm', { timeout: 20000 });
    // A team saved in the base tree's format (roles admin and team, the first admin marked owner), and one unknown role.
    await fr.evaluate(() => {
      const NS = window.CVPortal;
      NS.app.setClient('kestrel-bay');
      NS.state.ws.team = [
        { id: 'tm-a', name: 'Avery First', email: 'avery@kestrel.example', role: 'admin', owner: true, status: 'active', current: true, added: '2026-01-05' },
        { id: 'tm-b', name: 'Blake Second', email: 'blake@kestrel.example', role: 'admin', status: 'active', added: '2026-02-05' },
        { id: 'tm-c', name: 'Casey Third', email: 'casey@kestrel.example', role: 'team', status: 'active', added: '2026-03-05' },
        { id: 'tm-d', name: 'Drew Fourth', email: 'drew@kestrel.example', role: 'boss', status: 'invited', added: '2026-04-05' }
      ];
      NS.app.save(true);
    });
    await fr.evaluate(() => setTimeout(() => location.reload(), 50));
    await fr.waitForTimeout(800);
    await fr.waitForFunction(() => !!(window.CVPortal && window.CVPortal.state && window.CVPortal.state.ws), null, { timeout: 20000 });
    await fr.evaluate(() => window.CVPortal.app.go('console-team'));
    const shown = await teamShown(fr);
    check('the preview’s Team page opens', shown, (await viewText(fr)).slice(0, 200));
    if (!shown) return;
    const roles = await rolesPanel(fr);
    check('the five roles with the table’s one-line descriptions', JSON.stringify(roles) === JSON.stringify(Object.entries(ROLE_LINES)), roles);
    const rows = await teamRows(fr);
    const a = rows.find((r) => r.text.includes('Avery First'));
    const c = rows.find((r) => r.text.includes('Casey Third'));
    const d = rows.find((r) => r.text.includes('Drew Fourth'));
    check('the saved team’s first admin is the Owner (no select)', !!a && a.select === null && /Owner/.test(a.text), a);
    check('a saved "team" member shows as Staff and an unknown role as Staff', !!c && c.select === 'team' && !!d && d.select === 'team', { c: c && c.select, d: d && d.select });
    check('the hint says the invitation is simulated', (await hintText(fr)) === HINT_DEMO, await hintText(fr));
    await shot(A.page, 'team-preview');
    await invite(fr, 'Ada', 'Accountant', 'ada@kestrel.example', 'accountant');
    await until(fr, () => document.querySelector('.cs-main tbody').innerText.includes('Ada Accountant'));
    const acc = await rowOf(fr, 'Ada Accountant');
    check('an Accountant invited in the preview shows "Until <date>" and Renew', !!acc && /Until [A-Z][a-z]{2} \d{1,2}, \d{4}/.test(acc.text) && /Renew/.test(acc.text) && acc.select === 'accountant', acc);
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
/** One phone screen: no sideways scroll; each way out (selectors) visible and not covered at the top of the page. */
async function phoneScreen(check, page, name, outs) {
  const r = await page.evaluate((outs) => {
    window.scrollTo(0, 0);
    const vis = (sel) => {
      const el = document.querySelector(sel);
      if (!el || !(el.offsetWidth || el.offsetHeight)) return false;
      const b = el.getBoundingClientRect();
      if (b.top < 0 || b.left < 0 || b.bottom > innerHeight || b.right > innerWidth) return false;
      const hit = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
      return !!hit && (hit === el || el.contains(hit));
    };
    return { outs: outs.map((s) => [s, vis(s)]), wide: document.documentElement.scrollWidth > innerWidth + 1 };
  }, outs);
  check(`phone ${name}: the ways out are on screen and the page fits the width`, r.outs.every((x) => x[1]) && !r.wide, r);
  await shot(page, 'phone-' + name);
}
async function phonePart({ check, S }) {
  const srv = await servedPortal();
  let wk = null;
  let ctx = null;
  try {
    wk = await webkitBrowser();
    if (!wk) console.log('NOTE WebKit not installed here: Chromium with the iPhone profile stands in; the owner’s iPhone check covers WebKit');
    const browser = wk || S.browser;
    const o = await ownerFull(srv);
    const admin = await srv.person(o.workspace, 'admin');
    await srv.fullSession(admin.cookie);
    ctx = await srv.context(browser, o.cookie, PHONE);
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(srv.base + '/#console-security');
    await securityShown(page);
    await phoneScreen(check, page, 'security', ['.sg-bar [data-action=signin-out]', '.sg-bar a[href="#console-security"]']);
    await page.goto(srv.base + '/?t=1#console-team');
    await teamShown(page);
    await until(page, () => document.querySelectorAll('.cs-main tbody tr').length >= 2);
    await phoneScreen(check, page, 'team', ['.sg-bar [data-action=signin-out]', '.sg-bar a[href="#console-security"]']);
    const btn = page.locator(`[data-action=team-owner][data-id="${admin.id}"]`);
    await btn.scrollIntoViewIfNeeded();
    await btn.tap();
    const dlg = await until(page, () => !!document.querySelector('#dlg[open] [data-action=team-owner-yes]'), null, 8000);
    check('phone: Make Owner opens its dialog', dlg);
    if (dlg) {
      const r = await page.evaluate(() => {
        const d = document.getElementById('dlg');
        d.scrollTop = d.scrollHeight;
        const vis = (el) => {
          const b = el.getBoundingClientRect();
          if (b.top < 0 || b.bottom > innerHeight || b.left < 0 || b.right > innerWidth) return false;
          const hit = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
          return !!hit && (hit === el || el.contains(hit));
        };
        return { yes: vis(d.querySelector('[data-action=team-owner-yes]')), no: vis(d.querySelector('[data-action=close-dialog]')), fits: d.getBoundingClientRect().width <= innerWidth };
      });
      check('phone: the dialog scrolls to its buttons, both on screen and the dialog fits the width', r.yes && r.no && r.fits, r);
      await shot(page, 'phone-team-dialog');
      await page.locator('#dlg [data-action=close-dialog]').first().tap();
    }
    check('phone: no page error', !errors.length, errors.slice(0, 5));
  } finally {
    if (ctx) await ctx.close().catch(() => {});
    if (wk) await wk.close().catch(() => {});
    await srv.close();
  }
}

Lib.runParts({ 'signup-server': signupServer, 'signup-preview': signupPreview, 'security-page': securityPage, idle: idlePart, 'team-server': teamServer, 'team-preview': teamPreview, phone: phonePart }, { name: 'SECURITY FLOW', unit: 'parts', flag: '--part', browser: true });
