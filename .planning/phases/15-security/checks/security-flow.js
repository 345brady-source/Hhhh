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
//   NODE_PATH=$(npm root -g) node security-flow.js [--part signup-server,signup-preview,security-page,idle]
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

Lib.runParts({ 'signup-server': signupServer, 'signup-preview': signupPreview, 'security-page': securityPage, idle: idlePart }, { name: 'SECURITY FLOW', unit: 'parts', flag: '--part', browser: true });
