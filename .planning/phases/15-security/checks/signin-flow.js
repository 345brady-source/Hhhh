// gate: browser
// last "SIGNIN FLOW: PASS (parts run: 6)"
// Plan 15-07 (SE-01, SE-02, SE-04, SE-13, SE-14): the sign-in screens of a served console and of the no-server preview.
// Each served part starts its own server (lib15.js servedPortal) with a DATA_KEY made here; firms sign up through the
// server's own route and every screen is then used as a person would. Two-step codes are computed here from the key the
// screen shows (assets/js/totp.js, node:crypto); passwords are made here; nothing typed is printed.
// Parts:
//   first-sign-in  a new Owner (signed up through the API) opens '/#console' at 1280 x 800: the sign-in page; a wrong
//                  password and an unknown email get the server's one sentence; the right password leads to the set-up
//                  screen (the key in groups of four, three numbered steps); the console stays closed before the code; the
//                  code computed from the key on screen turns two-step on; the ten recovery codes are shown once with
//                  Download (a file holding the ten codes) and Copy; 'I have saved them' opens the console; the person bar
//                  names the Owner; Sign out leads to the sign-in page and the session has ended
//   code           sign-in again: the code screen, the next code, the console; a recovery code path; a wrong code shows
//                  the server's sentence; the same email in two firms is asked which firm
//   reset          Forgot your password? → the request page (the server's sentence, the same for an unknown address) →
//                  the link the SMTP stand-in received → the new password with the code → sign-in with it; the sign-up's
//                  '#confirm-<token>' says 'Your email address is confirmed.'
//   accept         a team invitation (15-05's route, the link the SMTP stand-in received) → the accept page (firm, name,
//                  role) → password → set-up → recovery codes → the console
//   phone          390 x 844 with touch (WebKit where installed, else Chromium with the iPhone profile and one NOTE line):
//                  first-sign-in's screens and the code screen each have a way out on screen and scroll
//   preview-demo   diy.html in the sandboxed frame with every connection refused: an Owner entry enrolled through
//                  NS.signin.demo.enroll, sign out, sign in with its password, set-up with the typed key and a code
//                  computed here, recovery codes, sign out, sign in with a code; the demo sentence on each of those
//                  screens; no request; the stored demoAuth holds no plain password; no sample portal shows a sign-in page
//   NODE_PATH=$(npm root -g) node signin-flow.js [--part first-sign-in,code,reset,accept,phone,preview-demo]
// The last line is "SIGNIN FLOW: PASS (parts run: N)" or "SIGNIN FLOW: FAIL (parts run: N) - <failed parts>".
process.env.GATE_FRESH = '1'; // every part runs each time
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const Lib = require('../../06-onboarding-forms-w-9-and-w-8-collected-in-the-investor-onboa/checks/lib.js');
const { servedPortal, letters, ROOT } = require('./lib15.js');

const totp = require(path.join(ROOT, 'assets/js/totp.js'));
const hmac = (k, m) => crypto.createHmac('sha1', Buffer.from(k)).update(Buffer.from(m)).digest();

const FIRM = 'Harbor Ridge Capital';
const OWNER = 'pat@harborridge.example';
const OWNER_NAME = 'Pat Owner';
const WRONG = 'The email or password is not right.';
const OUT = path.join(Lib.OUT, 'signin-flow');
fs.mkdirSync(OUT, { recursive: true });
Lib.describeShots([[/\.png$/, 'A sign-in screen as a person sees it (the file name names the screen).']]);

/** Wait for a condition in the page; false (not a throw) when it does not come. */
async function until(page, fn, arg, ms) {
  try {
    await page.waitForFunction(fn, arg, { timeout: ms || 15000 });
    return true;
  } catch (e) {
    return false;
  }
}
/** The visible text of the view. */
const viewText = (page) => page.evaluate(() => ((document.getElementById('view') || document.body).innerText || '').replace(/\s+/g, ' ').trim());
/** The code an authenticator app shows now (or at a time offset in seconds) for the key typed from the screen. */
const codeFor = (key, offset) => totp.totp({ key: totp.base32Decode(key), time: Date.now() + (offset || 0) * 1000, hmac });
/** The code of the next 30-second step (an app's newest code once the current one was used). */
async function nextCode(key) {
  const step = Math.floor(Date.now() / 30000);
  const wait = (step + 1) * 30000 - Date.now() + 300;
  await new Promise((r) => setTimeout(r, wait));
  return codeFor(key);
}
const shot = async (page, name) => {
  try {
    await page.screenshot({ path: path.join(Lib.OWNER_SHOTS || OUT, `signin-${name}.png`), fullPage: true });
  } catch (e) {
    /* a picture for the owner only */
  }
};
/** The console of the session's workspace is on screen. */
const consoleOpen = (page, wid) => until(page, (id) => !!(window.CVPortal && window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === id && /^#console/.test(location.hash) && document.querySelector('.cs-main')), wid);
/** The sign-in page is on screen. */
const signinShown = (page) => until(page, () => !!document.querySelector('form[data-form=signin] #sg-email'));
async function signIn(page, email, password) {
  await page.fill('#sg-email', email);
  await page.fill('#sg-password', password);
  await page.click('form[data-form=signin] button[type=submit]');
}
const errorText = (page) => page.evaluate(() => ((document.getElementById('sg-error') || {}).innerText || '').trim());
const hasError = (page, text) => until(page, (t) => ((document.getElementById('sg-error') || {}).innerText || '').trim() === t, text, 8000);

/** The first sign-in of a new Owner on the served console, from the sign-in page to the console. Returns what it saw. */
async function firstSignIn(page, srv, email, password, check, tag) {
  await signIn(page, email, password);
  const setup = await until(page, () => !!document.querySelector('#sg-key'));
  check(`${tag}: the right password leads to the set-up screen`, setup, await viewText(page));
  if (!setup) return null;
  const screen = await page.evaluate(() => ({ key: document.getElementById('sg-key').innerText.trim(), text: document.getElementById('view').innerText }));
  check(`${tag}: the key is shown in groups of four`, /^([A-Z2-7]{4} )+[A-Z2-7]{1,4}$/.test(screen.key), screen.key.replace(/[A-Z2-7]/g, 'X'));
  const steps = ['1. Open your authenticator app.', '2. Add an account and type this key:', '3. Enter the 6-digit code the app shows.', 'Copy key', 'Turn on two-step sign-in'];
  check(`${tag}: the set-up screen has the three numbered steps, Copy key and the button`, steps.every((s) => screen.text.includes(s)), steps.filter((s) => !screen.text.includes(s)));
  return screen.key;
}

async function firstSignInPart({ check, S }) {
  const srv = await servedPortal();
  let A = null;
  try {
    const password = letters(16);
    const up = await srv.signUp(FIRM, OWNER, password);
    A = await srv.open(S, null);
    const page = A.page;
    await page.goto(srv.base + '/#console');
    const shown = await signinShown(page);
    check('a console person with no session sees the sign-in page', shown, { hash: await page.evaluate(() => location.hash), text: (await viewText(page)).slice(0, 200) });
    if (!shown) return;
    const head = await viewText(page);
    check('the page says "Sign in to your console" and offers "Forgot your password?"', head.includes('Sign in to your console') && head.includes('Forgot your password?'), head.slice(0, 200));
    await shot(page, 'signin');
    await signIn(page, OWNER, letters(16));
    check('a wrong password gets the server’s sentence', await hasError(page, WRONG), await errorText(page));
    await signIn(page, 'nobody.' + letters(5).toLowerCase() + '@harborridge.example', letters(16));
    check('an unknown email gets the same sentence', await hasError(page, WRONG), await errorText(page));

    const key = await firstSignIn(page, srv, OWNER, password, check, 'first sign-in');
    if (!key) return;
    await shot(page, 'setup');
    // T-15-73: nothing opens the console before the code.
    await page.evaluate(() => (location.hash = 'console'));
    await page.waitForTimeout(800);
    const still = await page.evaluate(() => ({ key: !!document.querySelector('#sg-key'), console: !!document.querySelector('.cs-main') }));
    check('the console stays closed before the code (the set-up screen stays)', still.key && !still.console, still);
    await page.fill('#sg-code', await codeFor(key));
    await page.click('form[data-form=signin-setup] button[type=submit]');
    const codes = await until(page, () => document.querySelectorAll('#sg-codes li').length === 10);
    check('the ten recovery codes are shown after the code', codes, await viewText(page));
    if (!codes) return;
    await shot(page, 'codes');
    const list = await page.evaluate(() => Array.from(document.querySelectorAll('#sg-codes li')).map((n) => n.innerText.trim()));
    const text = await viewText(page);
    check('the codes screen says "Save your recovery codes" and offers Download, Copy and "I have saved them"', ['Save your recovery codes', 'Download', 'Copy', 'I have saved them'].every((s) => text.includes(s)), text.slice(0, 300));
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 10000 }).catch(() => null), page.click('button[data-action=signin-codes-download]')]);
    let file = '';
    if (dl) {
      const p = path.join(OUT, 'codes.txt');
      await dl.saveAs(p);
      file = fs.readFileSync(p, 'utf8');
      fs.rmSync(p, { force: true });
    }
    check('Download gives a text file named "<firm> recovery codes.txt" holding the ten codes', !!dl && /recovery codes\.txt$/.test(dl.suggestedFilename()) && dl.suggestedFilename().startsWith('Harbor Ridge') && list.every((c) => file.includes(c)), dl ? dl.suggestedFilename() : 'no download');
    await page.click('button[data-action=signin-codes-done]');
    const open = await consoleOpen(page, up.workspace);
    check('"I have saved them" opens the console', open, { hash: await page.evaluate(() => location.hash) });
    const gone = await page.evaluate((c) => !document.body.innerText.includes(c), list[0]);
    check('the recovery codes are no longer on the page', gone);
    const bar = await page.evaluate(() => ((document.querySelector('.sg-bar') || {}).innerText || '').replace(/\s+/g, ' ').trim());
    check('the person bar names the Owner and offers Sign out', bar.includes(OWNER_NAME) && bar.includes('Sign out'), bar);
    await shot(page, 'console');
    await page.click('.sg-bar [data-action=signin-out]');
    check('Sign out leads to the sign-in page', await signinShown(page), await page.evaluate(() => location.hash));
    const me = await page.evaluate(async () => (await fetch('/v1/auth/me', { credentials: 'same-origin' })).status);
    check('the session has ended (GET /v1/auth/me answers 401)', me === 401, me);
    check('no page error', !A.errors.length, A.errors.slice(0, 5));
    check('no request left this machine', !A.net.external.length, A.net.external.slice(0, 5));
  } finally {
    if (A) await A.context.close().catch(() => {});
    await srv.close();
  }
}

const CODE_WRONG = 'That code is not right. Check the time on your phone and try the newest code.';
const RESET_SENT = 'If an account uses that address, we emailed a link to choose a new password. It works for 30 minutes.';
const PLATFORM_FROM = 'notices@platform-mail.example';

/** A firm whose Owner set up two-step through the API (the key and the codes kept here, as the Owner's phone and paper would). */
async function ownerWithTwoStep(srv, firm, email, password) {
  const up = await srv.signUp(firm, email, password);
  const st = await srv.call('POST', '/v1/auth/two-step/start', { body: {}, cookie: up.cookie });
  const code = await codeFor(st.body.key);
  const cf = await srv.call('POST', '/v1/auth/two-step/confirm', { body: { code }, cookie: up.cookie });
  if (cf.status !== 200) throw new Error('two-step confirm: ' + cf.status);
  return { workspace: up.workspace, key: st.body.key, codes: cf.body.recoveryCodes, cookie: cf.cookie, password };
}
/** The code screen is on screen. */
const codeShown = (page) => until(page, () => !!document.querySelector('form[data-form=signin-code] #sg-code'));
async function enterCode(page, code) {
  await page.fill('#sg-code', code);
  await page.click('form[data-form=signin-code] button[type=submit]');
}

async function codePart({ check, S }) {
  const srv = await servedPortal();
  let A = null;
  try {
    const password = letters(16);
    const o = await ownerWithTwoStep(srv, FIRM, OWNER, password);
    A = await srv.open(S, null);
    const page = A.page;
    await page.goto(srv.base + '/#console');
    await signinShown(page);
    await signIn(page, OWNER, password);
    const cs = await codeShown(page);
    check('the right password of a person with two-step leads to the code screen', cs, await viewText(page));
    if (!cs) return;
    const text = await viewText(page);
    check('the code screen says "Enter the 6-digit code from your authenticator app." and offers "Use a recovery code"', text.includes('Enter the 6-digit code from your authenticator app.') && text.includes('Use a recovery code'), text.slice(0, 300));
    const field = await page.evaluate(() => {
      const i = document.getElementById('sg-code');
      return { inputmode: i.getAttribute('inputmode'), autocomplete: i.getAttribute('autocomplete') };
    });
    check('the code field is numeric with autocomplete one-time-code', field.inputmode === 'numeric' && field.autocomplete === 'one-time-code', field);
    await shot(page, 'code');
    await page.evaluate(() => (location.hash = 'console'));
    await page.waitForTimeout(800);
    check('the console stays closed before the code', await page.evaluate(() => !!document.querySelector('#sg-code') && !document.querySelector('.cs-main')));
    await enterCode(page, await codeFor(o.key, 300));
    check('a wrong code shows the server’s sentence', await hasError(page, CODE_WRONG), await errorText(page));
    await enterCode(page, await nextCode(o.key));
    check('the next code opens the console', await consoleOpen(page, o.workspace), await page.evaluate(() => location.hash));
    await page.click('.sg-bar [data-action=signin-out]');
    await signinShown(page);

    // A recovery code instead of the app.
    await signIn(page, OWNER, password);
    await codeShown(page);
    await page.click('[data-action=signin-code-mode]');
    const rec = await page.evaluate(() => ({ label: ((document.querySelector('label[for=sg-code] span') || {}).innerText || '').trim(), inputmode: document.getElementById('sg-code').getAttribute('inputmode') }));
    check('"Use a recovery code" switches the field', /recovery code/i.test(rec.label) && rec.inputmode !== 'numeric', rec);
    await enterCode(page, o.codes[0]);
    check('a recovery code opens the console', await consoleOpen(page, o.workspace), await page.evaluate(() => location.hash));
    await page.click('.sg-bar [data-action=signin-out]');
    await signinShown(page);

    // The same email and password in two firms: the sign-in asks which firm.
    const FIRM2 = 'Larkspur Point Partners';
    await srv.signUp(FIRM2, OWNER, password);
    await signIn(page, OWNER, password);
    const choose = await until(page, () => document.querySelectorAll('[data-action=signin-firm]').length === 2);
    const names = await page.evaluate(() => Array.from(document.querySelectorAll('[data-action=signin-firm]')).map((b) => b.innerText.trim()));
    check('an email and password of two firms is asked which firm', choose && names.includes(FIRM) && names.includes(FIRM2), names);
    await shot(page, 'choose');
    if (choose) {
      await page.click(`[data-action=signin-firm]:has-text("${FIRM}")`);
      check('choosing the firm leads to its code screen', await codeShown(page), await viewText(page));
    }
    check('no page error', !A.errors.length, A.errors.slice(0, 5));
    check('no request left this machine', !A.net.external.length, A.net.external.slice(0, 5));
  } finally {
    if (A) await A.context.close().catch(() => {});
    await srv.close();
  }
}

/** The served portal with the SMTP stand-in: the platform's address sends the team's links (13-03). */
async function servedWithMail() {
  const { fakeSmtp } = await import(require('url').pathToFileURL(path.join(ROOT, 'server/test/smtp-fake.mjs')).href);
  const relay = await fakeSmtp();
  const srv = await servedPortal({ env: { SMTP_HOST: '127.0.0.1', SMTP_PORT: String(relay.port), SMTP_ALLOW_PLAIN: '1', MAIL_FROM: PLATFORM_FROM } });
  const { parts } = await import(require('url').pathToFileURL(path.join(ROOT, 'server/test/smtp-fake.mjs')).href);
  /** The token of the newest message to an address holding '#<prefix>-<token>', after every message the server started went out. */
  async function token(email, prefix) {
    for (let i = 0; i < 50; i++) {
      await srv.server.signin.settled();
      const re = new RegExp('#' + prefix + '-([A-Za-z0-9_-]{43})(?![A-Za-z0-9_-])');
      const m = relay.messages.filter((x) => x.to.includes(email) && re.test(parts(x.data).text || '')).pop();
      if (m) return re.exec(parts(m.data).text)[1];
      await new Promise((r) => setTimeout(r, 100));
    }
    return '';
  }
  return { srv, relay, token, close: async () => { await srv.close(); await relay.close(); } };
}

async function resetPart({ check, S }) {
  const M = await servedWithMail();
  const srv = M.srv;
  let A = null;
  try {
    const password = letters(16);
    const o = await ownerWithTwoStep(srv, FIRM, OWNER, password);
    A = await srv.open(S, null);
    const page = A.page;

    // The sign-up's confirmation link.
    const ct = await M.token(OWNER, 'confirm');
    check('the sign-up’s message holds a #confirm- link', !!ct);
    await page.goto(srv.base + '/#confirm-' + ct);
    const confirmed = await until(page, () => /Your email address is confirmed\./.test(document.getElementById('view').innerText));
    check('#confirm-<token> says "Your email address is confirmed."', confirmed, await viewText(page));
    await shot(page, 'confirm');
    check('the confirmation has a way on', await page.evaluate(() => !!document.querySelector('#view a[href^="#"], #view [data-action]')));
    await page.goto(srv.base + '/?again=1#confirm-' + ct); // a fresh load, as a second click on the email's link
    check('the same link again shows the server’s sentence', await until(page, () => /This link is not valid or has expired\. Ask for a new one\./.test(document.getElementById('view').innerText)), await viewText(page));

    await page.goto(srv.base + '/#console');
    await signinShown(page);
    await page.click('#sg-forgot');
    const req = await until(page, () => !!document.querySelector('form[data-form=reset-request] #sg-email'));
    check('"Forgot your password?" opens the request page', req, await viewText(page));
    if (!req) return;
    await shot(page, 'reset-request');
    await page.fill('#sg-email', 'nobody.' + letters(5).toLowerCase() + '@harborridge.example');
    await page.click('form[data-form=reset-request] button[type=submit]');
    const unknown = await until(page, (t) => document.getElementById('view').innerText.includes(t), RESET_SENT);
    check('an unknown address gets the server’s sentence', unknown, await viewText(page));
    await page.goto(srv.base + '/?again=1#reset');
    await until(page, () => !!document.querySelector('form[data-form=reset-request] #sg-email'));
    await page.fill('#sg-email', OWNER);
    await page.click('form[data-form=reset-request] button[type=submit]');
    check('the Owner’s address gets the same sentence', await until(page, (t) => document.getElementById('view').innerText.includes(t), RESET_SENT), await viewText(page));

    const rt = await M.token(OWNER, 'reset');
    check('the SMTP stand-in received a #reset- link', !!rt);
    if (!rt) return;
    await page.goto(srv.base + '/#reset-' + rt);
    const form = await until(page, () => !!document.querySelector('form[data-form=reset-confirm] #sg-code'));
    const text = await viewText(page);
    check('the link opens the new-password page with the code (the Owner has two-step)', form && ['New password', 'Confirm password', 'Code from your authenticator app', 'Use a recovery code'].every((s) => text.includes(s)), text.slice(0, 300));
    if (!form) return;
    await shot(page, 'reset-new');
    const fresh = letters(18);
    await page.fill('#sg-new', 'password1234');
    await page.fill('#sg-again', 'password1234');
    await page.fill('#sg-code', await codeFor(o.key));
    await page.click('form[data-form=reset-confirm] button[type=submit]');
    check('a common password is refused with the server’s sentence', await hasError(page, 'That password is too common. Choose another.'), await errorText(page));
    await page.fill('#sg-new', fresh);
    await page.fill('#sg-again', fresh);
    await page.fill('#sg-code', await nextCode(o.key));
    await page.click('form[data-form=reset-confirm] button[type=submit]');
    check('the new password is saved and the sign-in page follows', await signinShown(page), await viewText(page));
    await signIn(page, OWNER, password);
    check('the old password no longer works', await hasError(page, WRONG), await errorText(page));
    await signIn(page, OWNER, fresh);
    check('the new password leads to the code screen', await codeShown(page), await viewText(page));
    await enterCode(page, await nextCode(o.key));
    check('the code opens the console', await consoleOpen(page, o.workspace), await page.evaluate(() => location.hash));
    check('no page error', !A.errors.length, A.errors.slice(0, 5));
    check('no request left this machine', !A.net.external.length, A.net.external.slice(0, 5));
  } finally {
    if (A) await A.context.close().catch(() => {});
    await M.close();
  }
}

async function acceptPart({ check, S }) {
  const M = await servedWithMail();
  const srv = M.srv;
  let A = null;
  try {
    const o = await ownerWithTwoStep(srv, FIRM, OWNER, letters(16));
    const email = 'sam.' + letters(5).toLowerCase() + '@harborridge.example';
    const inv = await srv.call('POST', '/v1/team/invite', { body: { name: 'Sam Admin', email, role: 'admin' }, cookie: o.cookie });
    check('the Owner invites an Admin (15-05’s route)', inv.status === 201, inv.status + ' ' + String(inv.text).slice(0, 200));
    const at = inv.body && inv.body.link ? inv.body.link.split('#accept-')[1] : await M.token(email, 'accept');
    check('the invitation link reached the SMTP stand-in', !!at);
    if (!at) return;
    A = await srv.open(S, null);
    const page = A.page;
    await page.goto(srv.base + '/#accept-' + at);
    const shown = await until(page, () => !!document.querySelector('form[data-form=accept] #sg-new'));
    const text = await viewText(page);
    check('the link opens the invitation page with the firm, the name and the role', shown && text.includes(FIRM) && text.includes('Sam Admin') && text.includes('Admin') && ['Password', 'Confirm password', 'Accept and continue'].every((s) => text.includes(s)), text.slice(0, 300));
    if (!shown) return;
    await shot(page, 'accept');
    const pw = letters(18);
    await page.fill('#sg-new', pw);
    await page.fill('#sg-again', pw);
    await page.click('form[data-form=accept] button[type=submit]');
    const setup = await until(page, () => !!document.querySelector('#sg-key'));
    check('"Accept and continue" leads to the two-step set-up', setup, await viewText(page));
    if (!setup) return;
    const key = await page.evaluate(() => document.getElementById('sg-key').innerText.trim());
    await page.fill('#sg-code', await codeFor(key));
    await page.click('form[data-form=signin-setup] button[type=submit]');
    const codes = await until(page, () => document.querySelectorAll('#sg-codes li').length === 10);
    check('the recovery codes follow', codes);
    if (codes) await page.click('button[data-action=signin-codes-done]');
    check('the console opens for the new Admin', await consoleOpen(page, o.workspace), await page.evaluate(() => location.hash));
    const bar = await page.evaluate(() => ((document.querySelector('.sg-bar') || {}).innerText || '').replace(/\s+/g, ' '));
    check('the person bar names the new Admin', bar.includes('Sam Admin'), bar);
    await page.goto(srv.base + '/?again=1#accept-' + at);
    check('the used link shows the server’s sentence', await until(page, () => /This invitation link is not valid or has expired\./.test(document.getElementById('view').innerText)), await viewText(page));
    check('no page error', !A.errors.length, A.errors.slice(0, 5));
    check('no request left this machine', !A.net.external.length, A.net.external.slice(0, 5));
  } finally {
    if (A) await A.context.close().catch(() => {});
    await M.close();
  }
}

// The owner's device as phase 6's checks stand in for it (safari-finish.js IPHONE): an iPhone in the Claude app.
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148' };
/** WebKit when it can start here; else null (Chromium with the iPhone profile stands in). */
async function webkitBrowser() {
  try {
    const { webkit } = require('playwright');
    return await webkit.launch();
  } catch (e) {
    if (/Executable doesn't exist/.test(String((e && e.message) || e))) return null;
    throw e;
  }
}
/**
 * One phone screen judged: no sideways scroll; the way out (a selector) visible and not covered at the top of the page; the
 * page scrolls to its end and the primary control (a selector) is then on screen and not covered.
 */
async function phoneScreen(check, page, name, out, primary) {
  const r = await page.evaluate(({ out, primary }) => {
    window.scrollTo(0, 0);
    const vis = (sel) => {
      const el = document.querySelector(sel);
      if (!el || !(el.offsetWidth || el.offsetHeight)) return false;
      const b = el.getBoundingClientRect();
      if (b.top < 0 || b.left < 0 || b.bottom > innerHeight || b.right > innerWidth) return false;
      const hit = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
      return !!hit && (hit === el || el.contains(hit));
    };
    const top = vis(out);
    window.scrollTo(0, document.documentElement.scrollHeight);
    const end = primary ? vis(primary) : true;
    window.scrollTo(0, 0);
    return { top, end, wide: document.documentElement.scrollWidth > innerWidth + 1 };
  }, { out, primary });
  check(`phone ${name}: the way out is on screen, the page fits the width and its button is reachable`, r.top && r.end && !r.wide, r);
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
    const password = letters(16);
    const up = await srv.signUp(FIRM, OWNER, password);
    ctx = await browser.newContext(PHONE);
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(srv.base + '/#console');
    await signinShown(page);
    await phoneScreen(check, page, 'signin', '#sg-forgot', 'form[data-form=signin] button[type=submit]');
    await page.locator('#sg-email').tap();
    await page.fill('#sg-email', OWNER);
    await page.locator('#sg-password').tap();
    await page.fill('#sg-password', password);
    await page.locator('form[data-form=signin] button[type=submit]').tap();
    await until(page, () => !!document.querySelector('#sg-key'));
    await phoneScreen(check, page, 'setup', '.sg-out', 'form[data-form=signin-setup] button[type=submit]');
    const key = await page.evaluate(() => document.getElementById('sg-key').innerText.trim());
    await page.locator('#sg-code').tap();
    await page.fill('#sg-code', await codeFor(key));
    await page.locator('form[data-form=signin-setup] button[type=submit]').tap();
    await until(page, () => document.querySelectorAll('#sg-codes li').length === 10);
    await phoneScreen(check, page, 'codes', '[data-action=signin-codes-download]', '[data-action=signin-codes-done]');
    await page.locator('[data-action=signin-codes-done]').tap();
    check('phone: the console opens after the codes', await consoleOpen(page, up.workspace));
    await page.locator('.sg-bar [data-action=signin-out]').tap();
    await signinShown(page);
    await page.fill('#sg-email', OWNER);
    await page.fill('#sg-password', password);
    await page.locator('form[data-form=signin] button[type=submit]').tap();
    await codeShown(page);
    await phoneScreen(check, page, 'code', '.sg-out', 'form[data-form=signin-code] button[type=submit]');
    await page.locator('#sg-code').tap();
    await page.fill('#sg-code', await nextCode(key));
    await page.locator('form[data-form=signin-code] button[type=submit]').tap();
    check('phone: the code opens the console', await consoleOpen(page, up.workspace));
    check('phone: no page error', !errors.length, errors.slice(0, 5));
  } finally {
    if (ctx) await ctx.close().catch(() => {});
    if (wk) await wk.close().catch(() => {});
    await srv.close();
  }
}

/* ---------- the no-server preview (SE-13) ---------- */
const DEMO_LINE = 'Demo: sign-in and two-step codes are checked on this device only.';
const SANDBOX = 'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals allow-downloads';
const CSP = "connect-src 'none'; script-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com https://cdn.jsdelivr.net; img-src 'self' data: blob:";
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.pdf': 'application/pdf', '.wasm': 'application/wasm', '.txt': 'text/plain' };
/** diy.html of this tree in the artifact host's sandboxed frame, every connection refused (as phase 6's no-network.js). */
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
/** The demo sentence appears exactly once on the screen. */
const demoOnce = (fr) => fr.evaluate((t) => document.getElementById('view').innerText.split(t).length - 1, DEMO_LINE);

async function previewDemo({ check, S }) {
  const T = await previewFrame(S);
  const { A, fr } = T;
  try {
    // A portal signed up in this browser (the preview's own sign-up form).
    await fr.waitForSelector('#sd-firm', { timeout: 20000 });
    await fr.fill('#sd-firm', FIRM);
    await fr.fill('#sd-name', 'Pat');
    await fr.fill('#sd-last', 'Owner');
    await fr.fill('#sd-email', OWNER);
    await fr.fill('#sd-password', letters(14));
    await fr.click('form[data-form=diy-signup] button[type=submit]');
    // Plan 15-16: the preview's sign-up now leads into the demo set-up (before, the console); this part then enrolls again.
    const up = await until(fr, () => !!(window.CVPortal.state.ws && ((/console/.test(location.hash) && document.querySelector('.cs-main')) || document.querySelector('#sg-key'))));
    check('the preview’s sign-up opens the console or (plan 15-16) the two-step set-up', up);
    if (!up) return;
    const password = letters(16);
    const enrolled = await fr.evaluate(async (pw) => {
      const NS = window.CVPortal;
      const o = NS.state.ws.team.find((m) => m.owner);
      await NS.signin.demo.enroll(o, { email: o.email, password: pw });
      NS.app.render();
      return !!(o.demoAuth && o.demoAuth.hash);
    }, password);
    check('the Owner entry is enrolled on this device through NS.signin.demo.enroll', enrolled);
    const bar = await until(fr, () => !!document.querySelector('.sg-bar [data-action=signin-out]'));
    check('the enrolled portal’s console shows the person bar with Sign out', bar, await fr.evaluate(() => ((document.querySelector('.sg-bar') || {}).innerText || '')));
    if (!bar) return;
    await fr.click('.sg-bar [data-action=signin-out]');
    const si = await signinShown(fr);
    check('Sign out leads to the sign-in page', si);
    if (!si) return;
    check('the sign-in page says the demo sentence once', (await demoOnce(fr)) === 1, await demoOnce(fr));
    await shot(A.page, 'preview-signin');
    await signIn(fr, OWNER, letters(16));
    check('a wrong password gets the same sentence as the server’s', await hasError(fr, WRONG), await errorText(fr));
    await signIn(fr, OWNER, password);
    const setup = await until(fr, () => !!document.querySelector('#sg-key'));
    check('the password leads to the set-up screen', setup, await viewText(fr));
    if (!setup) return;
    check('the set-up screen says the demo sentence once', (await demoOnce(fr)) === 1);
    await shot(A.page, 'preview-setup');
    const key = await fr.evaluate(() => document.getElementById('sg-key').innerText.trim());
    const issuer = await fr.evaluate(() => window.CVPortal.state.ws.tenant.name);
    check('the key is shown in groups of four', /^([A-Z2-7]{4} )+[A-Z2-7]{1,4}$/.test(key));
    await fr.fill('#sg-code', await codeFor(key, 300));
    await fr.click('form[data-form=signin-setup] button[type=submit]');
    check('a wrong code is refused on the device', await hasError(fr, CODE_WRONG), await errorText(fr));
    await fr.fill('#sg-code', await codeFor(key));
    await fr.click('form[data-form=signin-setup] button[type=submit]');
    const codes = await until(fr, () => document.querySelectorAll('#sg-codes li').length === 10);
    check('the code computed from the typed key turns two-step on and shows ten recovery codes', codes, await viewText(fr));
    if (!codes) return;
    check('the codes screen says the demo sentence once', (await demoOnce(fr)) === 1);
    await shot(A.page, 'preview-codes');
    const list = await fr.evaluate(() => Array.from(document.querySelectorAll('#sg-codes li')).map((n) => n.innerText.trim()));
    await fr.click('button[data-action=signin-codes-done]');
    check('"I have saved them" opens the console', await until(fr, () => !!document.querySelector('.cs-main') && !!document.querySelector('.sg-bar')));
    const stored = await fr.evaluate(() => {
      const out = [];
      for (let i = 0; i < localStorage.length; i++) out.push(localStorage.getItem(localStorage.key(i)));
      const o = window.CVPortal.state.ws.team.find((m) => m.owner);
      return { all: out.join('\n'), keys: Object.keys(o.demoAuth || {}).sort(), recovery: (o.demoAuth.recovery || []).length };
    });
    check('this device’s storage holds no plain password and no recovery code', !stored.all.includes(password) && list.every((c) => !stored.all.includes(c)));
    check('the stored demoAuth holds the salt, hash and iteration count, the two-step key and the recovery hashes only', stored.keys.every((k) => ['salt', 'hash', 'iter', 'kdf', 'key', 'lastStep', 'recovery'].includes(k)) && stored.recovery === 10, stored.keys);
    await fr.click('.sg-bar [data-action=signin-out]');
    await signinShown(fr);
    await signIn(fr, OWNER, password);
    const cs = await codeShown(fr);
    check('the next sign-in asks for the code', cs, await viewText(fr));
    if (!cs) return;
    check('the code screen says the demo sentence once', (await demoOnce(fr)) === 1);
    await shot(A.page, 'preview-code');
    await enterCode(fr, await nextCode(key));
    check('the app’s next code opens the console', await until(fr, () => !!document.querySelector('.cs-main') && !!document.querySelector('.sg-bar')));
    check('the authenticator app’s issuer is the firm’s name', !!issuer && !/carrow|vale/i.test(issuer), issuer);
    // No sample portal shows a sign-in page.
    const samples = [];
    for (const id of ['kestrel-bay', 'ashwell-ridge', 'pellbrook']) {
      await fr.evaluate((id) => window.CVPortal.app.setClient(id, 'console'), id);
      await fr.waitForTimeout(600);
      samples.push(await fr.evaluate(() => ({ signin: !!document.querySelector('#sg-email'), console: !!document.querySelector('.cs-main'), bar: !!document.querySelector('.sg-bar') })));
    }
    check('no sample portal shows a sign-in page or a person bar', samples.every((x) => !x.signin && x.console && !x.bar), samples);
    const refused = (await fr.evaluate(() => window.__cspv.slice())).filter((v) => /^connect-src/.test(v));
    check('no request was made (none sent, none refused)', T.seen.length === 0 && refused.length === 0, { sent: T.seen.slice(0, 5), refused: refused.slice(0, 5) });
    check('no page error', !A.errors.length, A.errors.slice(0, 5));
  } finally {
    await A.context.close().catch(() => {});
  }
}

Lib.runParts({ 'first-sign-in': firstSignInPart, code: codePart, reset: resetPart, accept: acceptPart, phone: phonePart, 'preview-demo': previewDemo }, { name: 'SIGNIN FLOW', unit: 'parts', flag: '--part', browser: true });
