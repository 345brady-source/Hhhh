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
//   NODE_PATH=$(npm root -g) node security-flow.js [--part signup-server]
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

Lib.runParts({ 'signup-server': signupServer }, { name: 'SECURITY FLOW', unit: 'parts', flag: '--part', browser: true });
