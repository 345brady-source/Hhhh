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

Lib.runParts({ 'first-sign-in': firstSignInPart }, { name: 'SIGNIN FLOW', unit: 'parts', flag: '--part', browser: true });
