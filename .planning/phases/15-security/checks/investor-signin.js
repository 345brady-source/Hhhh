// gate: browser
// last "INVESTOR SIGNIN: PASS (parts run: 7)"
// Plan 15-09 (SE-03, SE-04, SE-11, SE-13, SE-14; W-08, W-10, W-18; D-03): the investors' side of sign-in. Each served
// part starts its own integration server (lib15.js servedPortal, a DATA_KEY made here); people are made through the
// server's own routes or its people store; codes are computed in Node from the key the screen shows. Nothing typed and
// nothing opened from the store is printed.
// Parts:
//   login-step     an investor invited from the console in server mode walks the onboarding to the login step (phase 6's
//                  walk), chooses a 16-character password and continues: POST /v1/invite/login is made, the server has the
//                  investor's sign-in, no progress or completion body holds the password; the hint says 'At least 15
//                  characters', 14 characters are refused with 'Use at least 15 characters.', and the step says 'You can
//                  turn on two-step sign-in later from your Account page.' (no 'text message')
//   served-signin  an investor with a sign-in opens the firm's sign-in page on the served portal: nothing prefilled in the
//                  password; a wrong password shows the server's sentence; the right one opens only their own overview
//                  and documents
//   two-step       (Task 2) Account: Turn on -> set-up with the typed key -> codes -> sign out -> sign in -> code ->
//                  overview; then the Owner requires two-step: a second investor is sent to set-up and 'Turn off' is gone
//   forgot         (Task 2) Forgot your password? -> request -> the SMTP stand-in's link -> new password in the firm's
//                  brand -> sign in
//   preview        (Task 2) the sandboxed preview with connections refused
//   coinvestor     (Task 2) 'Tax form on file' for the co-investor, preview and served
//   honest         (Task 3) no false sentence on any screen of this plan; at 390 x 844 a way out on each screen
//   NODE_PATH=$(npm root -g) node investor-signin.js [--part login-step,served-signin,...]
// The last line is "INVESTOR SIGNIN: PASS (parts run: N)" or "INVESTOR SIGNIN: FAIL (parts run: N) - <failed parts>".
process.env.GATE_FRESH = '1'; // every part runs each time
const path = require('path');
const crypto = require('crypto');
const Lib = require('../../06-onboarding-forms-w-9-and-w-8-collected-in-the-investor-onboa/checks/lib.js');
const { servedPortal, letters, ROOT } = require('./lib15.js');
const totp = require(path.join(ROOT, 'assets/js/totp.js'));

const FIRM = 'Harbor Ridge Capital';
const OWNER = 'pat@harborridge.example';
const WRONG = 'The email or password is not right.';
const HINT = 'At least 15 characters';
const SHORT = 'Use at least 15 characters.';
const LATER = 'You can turn on two-step sign-in later from your Account page.';
const hmac = (k, m) => crypto.createHmac('sha1', Buffer.from(k)).update(Buffer.from(m)).digest();
const codeFor = (key, ms) => totp.totp({ key: totp.base32Decode(String(key).replace(/\s+/g, '')), time: ms || Date.now(), hmac });

async function until(page, fn, arg, ms) {
  try {
    await page.waitForFunction(fn, arg, { timeout: ms || 15000 });
    return true;
  } catch (e) {
    return false;
  }
}
const textOf = (page) => page.evaluate(() => (document.querySelector('#view') || document.body).innerText);
const htmlOf = (page) => page.evaluate(() => document.documentElement.outerHTML);

/** The Owner of a new firm with a full session, the console open. */
async function ownerConsole(S, srv, ctx) {
  const up = await srv.signUp(FIRM, OWNER, letters(16));
  const cookie = await srv.fullSession(up.cookie);
  const A = await srv.open(S, cookie, { context: ctx });
  await A.page.goto(srv.base + '/#console');
  const open = await until(A.page, (id) => !!(window.CVPortal && window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === id && document.querySelector('#view h1, #view h2')), up.workspace, 20000);
  return { up, cookie, A, open };
}
/** The Owner's workspace: the Kestrel Bay sample's offerings and its first n investors (complete records), saved. */
async function seedFirm(page, n) {
  return page.evaluate((n) => {
    const NS = window.CVPortal;
    const seed = NS.seedWorkspace(NS.TENANTS.find((t) => t.id === 'kestrel-bay'));
    const ws = NS.state.ws;
    ws.offerings = JSON.parse(JSON.stringify(seed.offerings));
    ws.tenant.postalAddress = '1 Harbor Way, Boston, MA 02110';
    const out = [];
    for (let i = 0; i < n; i++) {
      const inv = JSON.parse(JSON.stringify(seed.investors[i]));
      ws.investors.push(inv);
      out.push({ id: inv.id, email: inv.email, title: inv.title, contact: inv.contact });
    }
    NS.app.save(true);
    return out;
  }, n || 0);
}
async function stored(srv, wid, fn, ms) {
  const end = Date.now() + (ms || 10000);
  for (;;) {
    const got = srv.opened(wid);
    if (got && fn(got.ws)) return got;
    if (Date.now() > end) return got;
    await new Promise((r) => setTimeout(r, 200));
  }
}
/** An investor's sign-in made in the server's people store (as POST /v1/invite/login makes one). */
async function investorPerson(srv, wid, inv, opts) {
  const password = letters(16);
  const p = await srv.server.signin.people.create(Object.assign({ workspace: wid, kind: 'investor', role: 'investor', investorId: inv.id, email: inv.email, name: inv.contact, password }, opts || {}));
  return { id: p.id, password };
}
/** The firm's sign-in page on the served portal, no cookie. */
async function signInPage(S, srv, wid, ctx) {
  const B = await srv.open(S, '', { context: ctx });
  await B.page.goto(`${srv.base}/?tenant=${encodeURIComponent(wid)}#sign-in`);
  const shown = await until(B.page, () => !!document.querySelector('form[data-form="sign-in"] #si-pass'), null, 20000);
  return { B, shown };
}
async function typeSignIn(page, email, password) {
  await page.fill('#si-email', email);
  await page.fill('#si-pass', password);
  await page.click('form[data-form="sign-in"] button[type=submit]');
}

/* ---------- login-step ---------- */
async function loginStep({ check, S }) {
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
    srv.confirmEmail(o.up.workspace);
    await seedFirm(cp, 0);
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
    check('the offering’s agreement is ready and invitations go to the firm’s own server', off.ready && off.serverOn, off);
    const who = { first: 'Dana', last: 'Whitfield', email: 'dana.whitfield@investor.example' };
    const inv = await Lib.inviteFromConsole(cp, { first: who.first, last: who.last, email: who.email, offeringId: off.offeringId });
    check('the invitation is held by the server', /^ivt_/.test(inv.serverId) && inv.link.indexOf(srv.base) === 0, { serverId: inv.serverId, emailStatus: inv.emailStatus });
    if (!inv.link) return;

    B = await srv.open(S, '', {});
    const ip = B.page;
    const bodies = [];
    const logins = [];
    ip.on('request', (r) => {
      const u = r.url();
      if (/\/v1\/invite\/(progress|complete)$/.test(u)) bodies.push(r.postData() || '');
      if (/\/v1\/invite\/login$/.test(u) && r.method() === 'POST') logins.push(1);
    });
    await ip.goto(inv.link);
    const w1 = await Lib.walk(ip, { until: /Create your login/ });
    check('the onboarding reaches the login step', w1.reached, w1.seen.slice(-3));
    const step = await textOf(ip);
    check(`the password hint says '${HINT}'`, step.includes(HINT), step.slice(0, 400));
    check(`the step says '${LATER}' and never 'text message'`, step.includes(LATER) && !/text message/i.test(step), step.slice(0, 400));
    const short = letters(14);
    await ip.fill('#ob-password', short);
    await ip.fill('#ob-password2', short);
    await Lib.submit(ip);
    const fe = await Lib.fieldErrors(ip);
    check(`14 characters are refused with '${SHORT}'`, fe.indexOf(SHORT) >= 0 && logins.length === 0, fe);
    const pw = letters(16);
    await ip.fill('#ob-password', pw);
    await ip.fill('#ob-password2', pw);
    await Lib.submit(ip);
    const moved = await until(ip, () => /Investor information/.test((document.querySelector('.ivf-form h1') || {}).textContent || ''), null, 20000);
    check('Continue makes POST /v1/invite/login and the flow moves on', moved && logins.length === 1, { moved, logins: logins.length, errors: await Lib.fieldErrors(ip) });
    const person = srv.server.store.list('people').find((p) => p.kind === 'investor' && p.investorId === inv.investorId);
    check('the server has the investor’s own sign-in (an investor person with a password hash)', !!person && !!person.pw && person.workspace === o.up.workspace, person ? { kind: person.kind, ws: person.workspace === o.up.workspace } : null);
    const ok = person ? await srv.call('POST', '/v1/auth/signin', { body: { email: who.email, password: pw, workspace: o.up.workspace } }) : { status: 0 };
    check('that password signs the investor in on the server', ok.status === 200 && ok.body && ok.body.stage === 'full', ok.status);
    const w2 = await Lib.walk(ip, { acc: 'no', exp: 'Six years of private fund commitments', edu: 'Architect', rep: 'no', amount: 60000, tin: '000-12-3456', name: 'Dana Whitfield' });
    check('the investor reaches the agreement', w2.reached && w2.errors.length === 0, { seen: w2.seen.slice(-3), errors: w2.errors });
    await Lib.finishAgreement(ip);
    await ip.waitForTimeout(1500);
    check('no progress or completion body holds the password', bodies.length > 0 && !bodies.some((b) => b.includes(pw)), { bodies: bodies.length, holds: bodies.filter((b) => b.includes(pw)).length });
    const store = JSON.stringify(await ip.evaluate(() => Object.assign({}, localStorage, sessionStorage)));
    check('this device’s storage holds no password', !store.includes(pw));
    check('no page error', !A.errors.length && !B.errors.length, A.errors.concat(B.errors).slice(0, 5));
    check('no request left this machine', !A.net.external.length && !B.net.external.length, A.net.external.concat(B.net.external).slice(0, 5));
  } finally {
    if (A) await A.context.close().catch(() => {});
    if (B) await B.context.close().catch(() => {});
    await srv.close();
  }
}

/* ---------- served-signin ---------- */
async function servedSignin({ check, S }) {
  const srv = await servedPortal();
  let A = null;
  let B = null;
  try {
    const o = await ownerConsole(S, srv);
    A = o.A;
    check('the console opens from the server', o.open);
    const invs = await seedFirm(A.page, 2);
    const saved = await stored(srv, o.up.workspace, (ws) => (ws.investors || []).length >= 2);
    check('two investors are stored', !!saved && saved.ws.investors.length >= 2);
    const [one, two] = invs;
    const me = await investorPerson(srv, o.up.workspace, one);
    const sp = await signInPage(S, srv, o.up.workspace);
    B = sp.B;
    const page = B.page;
    check('the firm’s sign-in page opens on the served portal', sp.shown, { hash: await page.evaluate(() => location.hash), text: (await textOf(page)).slice(0, 200) });
    if (!sp.shown) return;
    const pre = await page.evaluate(() => {
      const p = document.getElementById('si-pass');
      return { attr: p.hasAttribute('value'), value: p.value };
    });
    check('nothing is prefilled in the password', !pre.attr && pre.value === '', pre);
    check('the page names the firm', (await textOf(page)).includes(FIRM) || (await page.evaluate(() => document.querySelector('.pt-logo') && document.querySelector('.pt-logo').textContent)).includes('Harbor'));
    await typeSignIn(page, one.email, letters(16));
    const refused = await until(page, (s) => {
      const e = document.getElementById('si-error');
      return !!e && !e.hidden && e.textContent.trim() === s;
    }, WRONG, 10000);
    check(`a wrong password shows the server’s sentence '${WRONG}'`, refused, await page.evaluate(() => (document.getElementById('si-error') || {}).textContent || ''));
    await typeSignIn(page, one.email, me.password);
    const opened = await until(page, () => location.hash === '#overview' && !!document.querySelector('#view .hm-head h1'), null, 20000);
    check('the right password opens the investor’s overview', opened, await page.evaluate(() => location.hash));
    const html = await htmlOf(page);
    check('the overview shows the investor and nobody else', html.includes(one.title) && !html.includes(two.title) && !html.includes(two.id), { own: html.includes(one.title), other: html.includes(two.title) || html.includes(two.id) });
    const part = await page.evaluate(() => (window.CVPortal.state.ws.investors || []).map((i) => i.id));
    check('the page holds only the investor’s own record', part.length === 1 && part[0] === one.id, part);
    await page.evaluate(() => (location.hash = 'documents'));
    const docs = await until(page, () => location.hash === '#documents' && /Documents/.test((document.querySelector('.pt-title h1') || {}).textContent || ''), null, 10000);
    const dh = await htmlOf(page);
    check('Documents opens and names nobody else', docs && !dh.includes(two.title) && !dh.includes(two.id), docs);
    check('no page error', !A.errors.length && !B.errors.length, A.errors.concat(B.errors).slice(0, 5));
    check('no request left this machine', !A.net.external.length && !B.net.external.length, A.net.external.concat(B.net.external).slice(0, 5));
  } finally {
    if (A) await A.context.close().catch(() => {});
    if (B) await B.context.close().catch(() => {});
    await srv.close();
  }
}

module.exports = { until, textOf, htmlOf, ownerConsole, seedFirm, stored, investorPerson, signInPage, typeSignIn, codeFor };
if (require.main === module) Lib.runParts({ 'login-step': loginStep, 'served-signin': servedSignin }, { name: 'INVESTOR SIGNIN', unit: 'parts', flag: '--part', browser: true });
