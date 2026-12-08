// gate: browser
// last "INVESTOR SIGNIN: PASS (parts run: 7)"
// Phase 19 (19-12), BR-27 / 19-UI-SPEC §17 white-label row: the 'no platform name' checks of the sign-in, code, request and
// new-password screens search the screen's text together with every img alt and aria-label on the page (the sign-in
// picture's alt is the sponsor's text), with Lib.VENDORS beside /Carrow/ (platformFree). No part added or removed.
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
/** Phase 19 (19-12): the screen's text with every img alt and aria-label on the page, for the platform-name checks. */
const screenText = (page) =>
  page.evaluate(() => [(document.querySelector('#view') || document.body).innerText].concat(Array.from(document.querySelectorAll('img[alt]')).map((i) => i.getAttribute('alt')), Array.from(document.querySelectorAll('[aria-label]')).map((n) => n.getAttribute('aria-label'))).join('\n'));
const platformFree = (t) => !/Carrow/.test(t) && !Lib.VENDORS.test(Lib.stripLinkTokens(t));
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
/** The Owner's console with a raising offering and its agreement; an invitation sent from the console to Dana Whitfield. */
async function serverInvite(S, srv, check) {
  if (!process.env.SIGN_OUT) process.env.SIGN_OUT = path.join(Lib.OUT, 'p4');
  const P4 = require(path.join(ROOT, '.planning/phases/04-signing-inside-onboarding/checks/lib.js'));
  const o = await ownerConsole(S, srv, { acceptDownloads: true });
  const A = o.A;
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
  return { o, A, inv, who };
}

async function loginStep({ check, S }) {
  const srv = await servedPortal();
  let A = null;
  let B = null;
  try {
    const got = await serverInvite(S, srv, check);
    const o = got.o;
    A = got.A;
    const inv = got.inv;
    const who = got.who;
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


/* ---------- shared for Task 2 ---------- */
const fs = require('fs');
const CODE_WRONG = 'That code is not right. Check the time on your phone and try the newest code.';
const OFFER = 'Protect your account with two-step sign-in.';
const DEMO_SIGNIN = 'Demo: sample investors sign in with any password here; a live portal checks it on its server.';
const RESET_SENT = 'If an account uses that address, we emailed a link to choose a new password. It works for 30 minutes.';
/** The code of the next 30-second step (an app's newest code once the current one was used). */
async function nextCode(key) {
  const step = Math.floor(Date.now() / 30000);
  await new Promise((r) => setTimeout(r, (step + 1) * 30000 - Date.now() + 300));
  return codeFor(key);
}
/** The Account page's 'Sign-in and delivery' rows as text, one per line. */
const signinRows = (page) =>
  page.evaluate(() => {
    const secs = Array.from(document.querySelectorAll('#view section.sec'));
    const s = secs.find((x) => /Sign-in and delivery/.test((x.querySelector('h2') || {}).textContent || ''));
    return s ? Array.from(s.querySelectorAll('dl.terms > div')).map((d) => d.innerText.replace(/\s+/g, ' ').trim()) : null;
  });
const accountOpen = (page) => until(page, () => location.hash === '#account' && /Account/.test((document.querySelector('.pt-title h1') || {}).textContent || ''), null, 15000);
const overviewOpen = (page) => until(page, () => location.hash === '#overview' && !!document.querySelector('#view .hm-head h1'), null, 20000);
/** Account -> Turn on -> the key -> the code -> ten codes -> I have saved them -> Account. Returns the key (or ''). */
async function turnOn(page, check, tag, startSel) {
  await page.click(startSel || '[data-action=ts-on]');
  const keyShown = await until(page, () => !!document.querySelector('#ts-key'), null, 15000);
  check(`${tag}: Turn on opens the set-up with the key to type`, keyShown, await textOf(page));
  if (!keyShown) return '';
  const key = await page.evaluate(() => document.getElementById('ts-key').innerText.trim());
  await page.fill('#ts-code', await codeFor(key, Date.now() + 600000));
  await page.click('form[data-form=ts-confirm] button[type=submit]');
  check(`${tag}: a wrong code is refused`, await until(page, (t) => ((document.getElementById('ts-error') || {}).innerText || '').trim() === t, CODE_WRONG, 10000));
  await page.fill('#ts-code', await codeFor(key));
  await page.click('form[data-form=ts-confirm] button[type=submit]');
  const codes = await until(page, () => document.querySelectorAll('#ts-codes li').length === 10, null, 15000);
  check(`${tag}: the right code shows ten recovery codes`, codes, await textOf(page));
  if (!codes) return '';
  await page.click('[data-action=ts-done]');
  return key;
}

/* ---------- two-step ---------- */
async function twoStep({ check, S }) {
  const srv = await servedPortal();
  let A = null;
  let B = null;
  let C = null;
  try {
    const o = await ownerConsole(S, srv);
    A = o.A;
    const [one, two] = await seedFirm(A.page, 2);
    await stored(srv, o.up.workspace, (ws) => (ws.investors || []).length >= 2);
    const me = await investorPerson(srv, o.up.workspace, one);
    const sp = await signInPage(S, srv, o.up.workspace);
    B = sp.B;
    const page = B.page;
    await typeSignIn(page, one.email, me.password);
    check('the investor’s overview opens', await overviewOpen(page));
    check(`the overview offers two-step once: '${OFFER}' with Turn on and Not now`, await until(page, (t) => (document.querySelector('.ts-offer') || {}).innerText && document.querySelector('.ts-offer').innerText.includes(t) && !!document.querySelector('.ts-offer [data-action=ts-on]') && !!document.querySelector('.ts-offer [data-action=ts-later]'), OFFER, 8000));
    await page.evaluate(() => (location.hash = 'account'));
    await accountOpen(page);
    await until(page, () => /Two-step sign-in/.test(document.getElementById('view').innerText), null, 8000);
    const rows0 = await signinRows(page);
    check('Account: Two-step sign-in Off with Turn on, and Password with Change password; no fixed Two-step verification', !!rows0 && rows0.includes('Two-step sign-in Off Turn on') && rows0.includes('Password Change password') && !rows0.some((r) => /Two-step verification/.test(r)), rows0);
    const key = await turnOn(page, check, 'account', '#view [data-action=ts-on]');
    check('back on Account the row says On with Turn off', !!key && (await accountOpen(page)) && (await until(page, () => /Two-step sign-in On Turn off/.test(document.getElementById('view').innerText.replace(/\s+/g, ' ')), null, 15000)), await signinRows(page));
    const p1 = srv.server.store.get('people', me.id);
    check('the server has two-step on for the investor', !!(p1 && p1.twoStep && p1.twoStep.key));
    const had = (await B.context.cookies()).map((c) => `${c.name}=${c.value}`).join('; ');
    await page.click(':is(.pt-signout, .ip-out, .pt-nav-out):visible'); // 19-09's frame draws Sign out as .ip-out (top bar) or .pt-nav-out (phone strip)
    const back = await until(page, () => location.hash === '#sign-in' && !!document.querySelector('#si-pass') && !window.CVPortal.state.ws && !document.querySelector('form[data-form="sign-in"] button[type=submit][disabled]'), null, 15000);
    check('Sign out leads to the firm’s sign-in page with nothing of the portal left in memory', back);
    const gone = await srv.call('GET', '/v1/auth/me', { cookie: had });
    check('the session it had has ended on the server', gone.status === 401, gone.status);
    await typeSignIn(page, one.email, me.password);
    const codeScreen = await until(page, () => !!document.querySelector('form[data-form=signin-code] #sg-code'), null, 15000);
    const cs = await screenText(page);
    check('the password leads to the code screen, in the firm’s brand (no platform name)', codeScreen && platformFree(cs) && (await page.evaluate(() => !!document.querySelector('.sg-investor .pt-logo'))), cs.slice(0, 200));
    if (codeScreen) {
      await page.fill('#sg-code', await nextCode(key));
      await page.click('form[data-form=signin-code] button[type=submit]');
      check('the code opens the investor’s overview', await overviewOpen(page), await page.evaluate(() => location.hash));
    }
    // The Owner requires two-step for every investor.
    const rule = await srv.call('POST', '/v1/auth/firm/investor-two-step', { body: { required: true }, cookie: o.cookie });
    check('the Owner requires two-step for investors', rule.status === 200, rule.status);
    const other = await investorPerson(srv, o.up.workspace, two);
    const sp2 = await signInPage(S, srv, o.up.workspace);
    C = sp2.B;
    const pg = C.page;
    await typeSignIn(pg, two.email, other.password);
    const setup = await until(pg, () => !!document.querySelector('#sg-key'), null, 15000);
    check('a second investor without two-step is sent to the set-up at sign-in', setup, await textOf(pg));
    if (setup) {
      const k2 = await pg.evaluate(() => document.getElementById('sg-key').innerText.trim());
      await pg.fill('#sg-code', await codeFor(k2));
      await pg.click('form[data-form=signin-setup] button[type=submit]');
      await until(pg, () => document.querySelectorAll('#sg-codes li').length === 10, null, 15000);
      await pg.click('[data-action=signin-codes-done]');
      check('after the codes the second investor’s overview opens', await overviewOpen(pg));
      await pg.evaluate(() => (location.hash = 'account'));
      await accountOpen(pg);
      await until(pg, () => /Two-step sign-in/.test(document.getElementById('view').innerText), null, 8000);
      const rows = await signinRows(pg);
      check(`Account says 'On, required by <firm>' and offers no Turn off`, !!rows && rows.some((r) => /^Two-step sign-in On, required by \S/.test(r)) && !(await pg.evaluate(() => !!document.querySelector('[data-action=ts-off]'))), rows);
    }
    check('no page error', !A.errors.length && !B.errors.length && !(C && C.errors.length), A.errors.concat(B.errors, C ? C.errors : []).slice(0, 5));
    check('no request left this machine', !A.net.external.length && !B.net.external.length && !(C && C.net.external.length));
  } finally {
    for (const X of [A, B, C]) if (X) await X.context.close().catch(() => {});
    await srv.close();
  }
}

/* ---------- forgot ---------- */
async function forgot({ check, S }) {
  const { fakeSmtp, parts } = await import(require('url').pathToFileURL(path.join(ROOT, 'server/test/smtp-fake.mjs')).href);
  const relay = await fakeSmtp();
  const srv = await servedPortal({ env: { SMTP_HOST: '127.0.0.1', SMTP_PORT: String(relay.port), SMTP_ALLOW_PLAIN: '1', MAIL_FROM: 'notices@platform-mail.example' } });
  let A = null;
  let B = null;
  try {
    const o = await ownerConsole(S, srv);
    A = o.A;
    const [one] = await seedFirm(A.page, 1);
    await stored(srv, o.up.workspace, (ws) => (ws.investors || []).length >= 1);
    srv.server.store.put('senders', { id: o.up.workspace, workspace: o.up.workspace, address: 'notices@harborridge.example', domain: 'harborridge.example', status: 'ready', records: [] });
    const me = await investorPerson(srv, o.up.workspace, one);
    const sp = await signInPage(S, srv, o.up.workspace);
    B = sp.B;
    const page = B.page;
    await page.click('[data-action=forgot]');
    const req = await until(page, () => !!document.querySelector('form[data-form=reset-request] #sg-email'), null, 15000);
    const rq = await screenText(page);
    check('Forgot your password? opens the request page in the firm’s look (no platform name)', req && platformFree(rq) && (await page.evaluate(() => !!document.querySelector('.sg-investor'))), rq.slice(0, 200));
    if (!req) return;
    const reqs = [];
    page.on('request', (r) => /\/v1\/auth\/reset\/request$/.test(r.url()) && reqs.push(r.postData() || ''));
    await page.fill('#sg-email', one.email);
    await page.click('form[data-form=reset-request] button[type=submit]');
    check('the server’s sentence is shown', await until(page, (t) => document.getElementById('view').innerText.includes(t), RESET_SENT, 10000), await textOf(page));
    check('the request names the firm', reqs.length === 1 && JSON.parse(reqs[0]).workspace === o.up.workspace);
    let tok = '';
    for (let i = 0; i < 60 && !tok; i++) {
      await srv.server.signin.settled();
      const re = /#reset-([A-Za-z0-9_-]{43})(?![A-Za-z0-9_-])/;
      const m = relay.messages.filter((x) => x.to.includes(one.email) && re.test(parts(x.data).text || '')).pop();
      if (m) tok = re.exec(parts(m.data).text)[1];
      else await new Promise((r) => setTimeout(r, 100));
    }
    check('the SMTP stand-in received the investor’s #reset- link', !!tok);
    if (!tok) return;
    const link = relay.messages.filter((x) => x.to.includes(one.email)).map((x) => parts(x.data).text).pop().match(/https?:\/\/\S*#reset-[A-Za-z0-9_-]{43}/);
    await page.goto(link ? link[0] : srv.base + '/#reset-' + tok);
    const form = await until(page, () => !!document.querySelector('form[data-form=reset-confirm] #sg-new'), null, 15000);
    const nt = await screenText(page);
    check('the link opens the new-password page in the firm’s brand (the firm named, no platform name)', form && nt.includes(FIRM) && platformFree(nt) && !(await page.evaluate(() => !!document.querySelector('.sd-brand'))), { text: nt.slice(0, 200), platformMark: await page.evaluate(() => !!document.querySelector('.sd-brand')) });
    if (!form) return;
    const fresh = letters(17);
    await page.fill('#sg-new', fresh);
    await page.fill('#sg-again', fresh);
    await page.click('form[data-form=reset-confirm] button[type=submit]');
    const si = await until(page, () => !!document.querySelector('form[data-form=sign-in] #si-pass, form[data-form=signin] #sg-password'), null, 15000);
    check('the new password is saved and the sign-in page follows', si, await textOf(page));
    const old = await srv.call('POST', '/v1/auth/signin', { body: { email: one.email, password: me.password, workspace: o.up.workspace } });
    check('the old password no longer works', old.status === 401);
    const sp2 = await signInPage(S, srv, o.up.workspace);
    await typeSignIn(sp2.B.page, one.email, fresh);
    check('the new password opens the investor’s overview', await overviewOpen(sp2.B.page));
    await sp2.B.context.close();
    check('no page error', !A.errors.length && !B.errors.length, A.errors.concat(B.errors).slice(0, 5));
    check('no request left this machine', !A.net.external.length && !B.net.external.length);
  } finally {
    for (const X of [A, B]) if (X) await X.context.close().catch(() => {});
    await srv.close();
    await relay.close();
  }
}

/* ---------- the preview (sandboxed frame, connections refused) ---------- */
const SANDBOX = 'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals allow-downloads';
const CSP = "connect-src 'none'; script-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com https://cdn.jsdelivr.net; img-src 'self' data: blob:";
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.pdf': 'application/pdf', '.wasm': 'application/wasm', '.txt': 'text/plain' };
async function previewFrame(S, ctx) {
  const A = await Lib.open(S, { context: Object.assign({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 }, ctx || {}) });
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
/** The Kestrel Bay sample open in the frame, as an investor. */
async function sampleAsInvestor(fr) {
  await fr.waitForSelector('[data-action=diy-sample]', { timeout: 20000 });
  await fr.click('[data-action=diy-sample]');
  await until(fr, () => !!(window.CVPortal.state.ws && document.querySelector('#demo-role')), null, 15000);
  await fr.selectOption('#demo-role', 'investor');
  await until(fr, () => window.CVPortal.state.role === 'investor', null, 8000);
}

async function preview({ check, S }) {
  const T = await previewFrame(S);
  const { A, fr } = T;
  try {
    await sampleAsInvestor(fr);
    await fr.evaluate(() => (location.hash = 'sign-in'));
    await until(fr, () => !!document.querySelector('#si-pass'), null, 10000);
    const pre = await fr.evaluate(() => ({ attr: document.getElementById('si-pass').hasAttribute('value'), value: document.getElementById('si-pass').value, text: document.getElementById('view').innerText }));
    check('the preview’s sign-in page prefills no password', !pre.attr && pre.value === '', pre.attr);
    check(`the sample line: '${DEMO_SIGNIN}'`, pre.text.includes(DEMO_SIGNIN), pre.text.slice(0, 300));
    // 13-08's sentence for a forgotten password
    const team = await fr.evaluate(() => window.CVPortal.state.ws.tenant.support.team || window.CVPortal.state.ws.tenant.name);
    await fr.click('[data-action=forgot]');
    const said = `Password reset email (simulated in this demo). If you cannot sign in, contact ${team}.`;
    check('Forgot your password? keeps 13-08’s sentence', await until(fr, (t) => Array.from(document.querySelectorAll('#toasts .toast')).some((n) => n.innerText.trim() === t), said, 5000), await fr.evaluate(() => Array.from(document.querySelectorAll('#toasts .toast')).map((n) => n.innerText)));
    const sample = await fr.evaluate(() => {
      const i = window.CVPortal.state.ws.investors.find((x) => x.onboarding.status === 'complete');
      return { email: i.email, id: i.id };
    });
    await typeSignIn(fr, sample.email, 'anything-' + letters(4));
    check('a sample investor signs in with any password', await overviewOpen(fr));
    check('a sample investor is offered nothing to turn on (no sign-in on this device)', !(await fr.evaluate(() => !!document.querySelector('.ts-offer'))));
    await fr.evaluate(() => (location.hash = 'account'));
    await accountOpen(fr);
    const sRows = await signinRows(fr);
    const sText = await textOf(fr);
    check('a sample investor’s Account: Two-step sign-in Off and Password, with no button, under the sample line', !!sRows && sRows.includes('Two-step sign-in Off') && sRows.includes('Password —') && !(await fr.evaluate(() => !!document.querySelector('#view [data-action=ts-on], #view [data-action=pw-open]'))) && sText.includes(DEMO_SIGNIN), { rows: sRows, line: sText.includes(DEMO_SIGNIN) });
    // An investor who activates: the login step keeps the password on this device.
    await fr.evaluate(() => (location.hash = 'sign-in'));
    await until(fr, () => !!document.querySelector('[data-action=activate]'), null, 10000);
    const pending = await fr.evaluate(() => {
      const b = document.querySelector('[data-action=activate]');
      const i = window.CVPortal.state.ws.investors.find((x) => x.id === b.getAttribute('data-id'));
      return { id: i.id, email: i.email };
    });
    await fr.click('[data-action=activate]');
    const w1 = await Lib.walk(fr, { until: /Create your login/ });
    check('Activate leads to the login step', w1.reached, w1.seen.slice(-3));
    const pw = letters(16);
    await fr.fill('#ob-password', pw);
    await fr.fill('#ob-password2', pw);
    await Lib.submit(fr);
    const moved = await until(fr, () => /Investor information/.test((document.querySelector('.ivf-form h1') || {}).textContent || ''), null, 15000);
    const log = await fr.evaluate((id) => {
      const ws = window.CVPortal.state.ws;
      const inv = ws.investors.find((x) => x.id === id);
      return { actions: (ws.audit || []).filter((a) => a.record === id).map((a) => a.action), demo: !!(inv.demoAuth && inv.demoAuth.hash) };
    }, pending.id);
    check(`the login step logs 'Investor sign-in set up on this device (demo)' and keeps the password as a hash on this device`, moved && log.demo && log.actions.includes('Investor sign-in set up on this device (demo)') && !log.actions.includes('Investor login created'), log);
    // Fixture: the rest of the activation is not this plan's; the account is marked active to open its portal.
    await fr.evaluate((id) => {
      const NS = window.CVPortal;
      const inv = NS.state.ws.investors.find((x) => x.id === id);
      inv.onboarding = Object.assign({}, inv.onboarding, { status: 'complete', completed: NS.dates.today() });
      NS.app.save(true);
      location.hash = 'sign-in';
    }, pending.id);
    await until(fr, () => !!document.querySelector('#si-pass'), null, 10000);
    await typeSignIn(fr, pending.email, letters(16));
    check('that investor’s wrong password is refused', await until(fr, (t) => ((document.getElementById('si-error') || {}).innerText || '').trim() === t, WRONG, 8000));
    await typeSignIn(fr, pending.email, pw);
    check('the right password opens the overview', await overviewOpen(fr));
    check(`the overview offers two-step once: '${OFFER}'`, await until(fr, (t) => ((document.querySelector('.ts-offer') || {}).innerText || '').includes(t), OFFER, 5000));
    await fr.click('.ts-offer [data-action=ts-later]');
    check('Not now removes it and is remembered on this device', !(await fr.evaluate(() => !!document.querySelector('.ts-offer'))) && (await fr.evaluate((id) => !!localStorage.length && Object.keys(localStorage).some((k) => k.includes('twostep-offer:' + id)), pending.id)));
    await fr.evaluate(() => window.CVPortal.app.render());
    check('the offer does not come back', !(await fr.evaluate(() => !!document.querySelector('.ts-offer'))));
    await fr.evaluate(() => (location.hash = 'account'));
    await accountOpen(fr);
    const rows = await signinRows(fr);
    check('Account: Two-step sign-in Off with Turn on, Password with Change password', !!rows && rows.includes('Two-step sign-in Off Turn on') && rows.includes('Password Change password') && !rows.some((r) => /Two-step verification/.test(r)), rows);
    const key = await turnOn(fr, check, 'preview', '#view [data-action=ts-on]');
    await accountOpen(fr);
    check('the row then says On with Turn off', !!key && (await until(fr, () => /Two-step sign-in On Turn off/.test(document.getElementById('view').innerText.replace(/\s+/g, ' ')), null, 8000)), await signinRows(fr));
    await fr.click(':is(.pt-signout, .ip-out, .pt-nav-out):visible'); // 19-09's frame draws Sign out as .ip-out (top bar) or .pt-nav-out (phone strip)
    await until(fr, () => !!document.querySelector('#si-pass'), null, 10000);
    await typeSignIn(fr, pending.email, pw);
    const codeAsk = await until(fr, () => !!document.querySelector('#si-code'), null, 10000);
    check('the password then asks for the code', codeAsk);
    if (codeAsk && key) {
      await fr.fill('#si-code', await nextCode(key));
      await fr.click('form[data-form=si-code] button[type=submit]');
      check('the code opens the overview', await overviewOpen(fr));
    }
    check('no request was made (none sent, none refused)', T.seen.length === 0 && (await fr.evaluate(() => window.__cspv.length)) === 0, { seen: T.seen.slice(0, 5), cspv: await fr.evaluate(() => window.__cspv.slice(0, 5)) });
    check('no page error', !A.errors.length, A.errors.slice(0, 5));
  } finally {
    await A.context.close().catch(() => {});
  }
}

/* ---------- the co-investor (D-03) ---------- */
const W9_DOC = 'doc-w9-signed-check';
/** In the page: the main investor gets a co-investor and a signed W-9 (a Tax document from a tax envelope), saved. */
const withSignedW9 = (page, id) =>
  page.evaluate(
    ({ id, docId }) => {
      const NS = window.CVPortal;
      const ws = NS.state.ws;
      const inv = ws.investors.find((x) => x.id === id);
      inv.coInvestor = { first: 'Sam', last: 'Rivers', name: 'Sam Rivers', email: 'sam.rivers@investor.example', added: NS.dates.today() };
      inv.taxForm = 'W-9';
      inv.taxCert = { form: 'W-9', signed: true, fileId: docId, at: new Date().toISOString() };
      ws.envelopes = ws.envelopes || [];
      ws.envelopes.push({ id: 'env-w9-check', kind: 'tax', title: 'Form W-9', status: 'completed', signers: [], fields: [], events: [], docId: null, signedDocId: docId, pages: 1, pageSizes: [], createdAt: new Date().toISOString(), completedAt: new Date().toISOString() });
      ws.docs = ws.docs || [];
      ws.docs.push({ id: docId, title: 'Form W-9 (signed)', date: NS.dates.today(), cat: 'Tax', envelopeId: 'env-w9-check', audience: 'investors', investors: [id], fileName: 'W-9.pdf', type: 'application/pdf', size: 1000 });
      NS.app.save(true);
      return true;
    },
    { id, docId: W9_DOC }
  );
async function coScreens(page, check, tag) {
  await page.evaluate(() => (location.hash = 'documents'));
  await until(page, () => location.hash === '#documents' && /Documents/.test((document.querySelector('.pt-title h1') || {}).textContent || ''), null, 10000);
  const d = await page.evaluate(() => ({ text: document.getElementById('view').innerText, rows: Array.from(document.querySelectorAll('.tbl-docs tbody tr')).filter((r) => /Tax form on file/.test(r.innerText)).map((r) => r.querySelectorAll('button, a').length) }));
  const dh = await htmlOf(page);
  check(`${tag}: Documents shows 'Tax form on file' with nothing to open or download`, d.rows.length === 1 && d.rows[0] === 0, d.rows);
  check(`${tag}: the Documents page holds no file id of that W-9`, !dh.includes(W9_DOC));
  await page.evaluate(() => (location.hash = 'account'));
  await accountOpen(page);
  const a = await page.evaluate(() => Array.from(document.querySelectorAll('#view dl.terms > div')).map((x) => x.innerText.replace(/\s+/g, ' ').trim()).find((x) => /^Tax form /.test(x)) || '');
  const ah = await htmlOf(page);
  check(`${tag}: Account's 'Tax and accreditation' says 'Tax form on file', no action`, a === 'Tax form Tax form on file' && !(await page.evaluate(() => !!Array.from(document.querySelectorAll('#view dl.terms > div')).find((x) => /^Tax form/.test(x.innerText) && x.querySelector('a, button')))), a);
  check(`${tag}: the Account page holds no file id of that W-9`, !ah.includes(W9_DOC));
}

async function coinvestor({ check, S }) {
  // The preview: the sample's co-investor choice.
  const T = await previewFrame(S);
  try {
    const fr = T.fr;
    await sampleAsInvestor(fr);
    const main = await fr.evaluate(() => {
      const NS = window.CVPortal;
      const i = NS.state.ws.investors.find((x) => x.onboarding.status === 'complete' && x.positions && x.positions.length);
      NS.state.viewer = i.id;
      return i.id;
    });
    await withSignedW9(fr, main);
    await fr.evaluate(() => window.CVPortal.app.go('overview'));
    await until(fr, () => !!document.querySelector('#demo-role option[value="co-investor"]'), null, 10000);
    await fr.selectOption('#demo-role', 'co-investor');
    await until(fr, () => window.CVPortal.state.co === true, null, 8000);
    await coScreens(fr, check, 'preview co-investor');
    await fr.selectOption('#demo-role', 'investor');
    await until(fr, () => window.CVPortal.state.co === false, null, 8000);
    await fr.evaluate(() => (location.hash = 'documents'));
    check('preview: the main investor can open the W-9', await until(fr, (id) => !!document.querySelector(`[data-action=open-doc][data-id="${id}"]`), W9_DOC, 10000));
    check('preview: no request was made', T.seen.length === 0);
    check('preview: no page error', !T.A.errors.length, T.A.errors.slice(0, 5));
  } finally {
    await T.A.context.close().catch(() => {});
  }
  // Served: the co-investor's own sign-in and the server's part.
  const srv = await servedPortal();
  let A = null;
  let B = null;
  let C = null;
  try {
    const o = await ownerConsole(S, srv);
    A = o.A;
    const [one] = await seedFirm(A.page, 1);
    await withSignedW9(A.page, one.id);
    await stored(srv, o.up.workspace, (ws) => (ws.docs || []).some((d) => d.id === W9_DOC));
    const coEmail = 'sam.rivers@investor.example';
    const co = await investorPerson(srv, o.up.workspace, { id: one.id, email: coEmail, contact: 'Sam Rivers' }, { co: true });
    const mainP = await investorPerson(srv, o.up.workspace, one);
    const sp = await signInPage(S, srv, o.up.workspace);
    B = sp.B;
    await typeSignIn(B.page, coEmail, co.password);
    check('served: the co-investor signs in', await overviewOpen(B.page));
    await coScreens(B.page, check, 'served co-investor');
    const cookie = (await B.context.cookies()).map((c) => `${c.name}=${c.value}`).join('; ');
    const f = await srv.call('GET', '/v1/workspace/files/' + W9_DOC, { cookie });
    check('served: the server refuses the W-9 file to the co-investor', f.status === 403 || f.status === 404, f.status);
    const sp2 = await signInPage(S, srv, o.up.workspace);
    C = sp2.B;
    await typeSignIn(C.page, one.email, mainP.password);
    await overviewOpen(C.page);
    await C.page.evaluate(() => (location.hash = 'documents'));
    check('served: the main investor can open the W-9', await until(C.page, (id) => !!document.querySelector(`[data-action=open-doc][data-id="${id}"]`), W9_DOC, 10000));
    check('served: no page error', !A.errors.length && !B.errors.length && !C.errors.length, A.errors.concat(B.errors, C.errors).slice(0, 5));
  } finally {
    for (const X of [A, B, C]) if (X) await X.context.close().catch(() => {});
    await srv.close();
  }
}


/* ---------- honest: no false sentence, a way out at 390 x 844 ---------- */
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148' };
const FALSE = [/sample-password/, /would be emailed/i, /text message/i, /Two-step verification/i];
/** One screen judged: no false sentence or platform name; a way out (a link or button other than the form's submit) on screen; no sideways scroll. */
async function judge(page, check, name, opts) {
  const o = opts || {};
  await page.waitForTimeout(300);
  const got = await page.evaluate(() => {
    const view = document.getElementById('view') || document.body;
    const vis = (n) => {
      const r = n.getBoundingClientRect();
      const st = getComputedStyle(n);
      return r.width > 0 && r.height > 0 && st.visibility !== 'hidden' && st.display !== 'none' && r.bottom > 0 && r.top < window.innerHeight && r.left >= 0 && r.right <= window.innerWidth + 1;
    };
    const outs = Array.from(document.querySelectorAll('a[href], button')).filter((n) => n.type !== 'submit' && vis(n)).map((n) => n.innerText.trim() || n.getAttribute('aria-label') || '');
    // Phase 19 (19-12): every img alt and aria-label joins the text searched for a platform name
    const named = Array.from(document.querySelectorAll('img[alt]')).map((i) => i.getAttribute('alt')).concat(Array.from(document.querySelectorAll('[aria-label]')).map((n) => n.getAttribute('aria-label')));
    return { text: view.innerText + '\n' + named.join('\n'), html: document.documentElement.outerHTML, outs, wide: document.documentElement.scrollWidth > window.innerWidth + 1 };
  });
  const said = FALSE.filter((re) => re.test(got.html) || re.test(got.text)).map(String);
  const vendor = Lib.stripLinkTokens(got.text);
  const named = (Lib.VENDORS.test(vendor) ? vendor.match(Lib.VENDORS)[0] : '') || (Lib.VENDOR_RE.test(vendor) ? vendor.match(Lib.VENDOR_RE)[0] : '');
  check(`${name}: no false sentence and no platform name`, !said.length && !named, { said, named });
  check(`${name}: a way out is on screen and the page fits the width`, got.outs.length > 0 && !got.wide, { outs: got.outs.slice(0, 4), wide: got.wide });
  if (o.shot) {
    try {
      await page.screenshot({ path: path.join(Lib.OWNER_SHOTS || Lib.OUT, `investor-signin-phone-${name.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.png`), fullPage: false });
    } catch (e) {
      /* a picture for the owner only */
    }
  }
}

async function honest({ check, S }) {
  console.log('NOTE WebKit is not installed here: the screens run in Chromium with the iPhone profile (390 x 844, touch); the owner’s iPhone check covers Safari');
  const srv = await servedPortal();
  const X = [];
  try {
    // The served onboarding's login step.
    const got = await serverInvite(S, srv, check);
    X.push(got.A);
    const o = got.o;
    const D = await srv.open(S, '', { context: PHONE });
    X.push(D);
    await D.page.goto(got.inv.link);
    const w = await Lib.walk(D.page, { until: /Create your login/ });
    if (w.reached) await judge(D.page, check, 'served login step', { shot: true });
    else check('served login step reached', false, w.seen.slice(-3));
    // An investor of the firm: sign-in, the offer, Account, set-up, codes, sign out, the code screen.
    const [one] = await seedFirm(got.A.page, 1);
    await stored(srv, o.up.workspace, (ws) => (ws.investors || []).some((i) => i.id === one.id));
    await withSignedW9(got.A.page, one.id);
    await stored(srv, o.up.workspace, (ws) => (ws.docs || []).some((d) => d.id === W9_DOC));
    const me = await investorPerson(srv, o.up.workspace, one);
    const sp = await signInPage(S, srv, o.up.workspace, PHONE);
    X.push(sp.B);
    const page = sp.B.page;
    await judge(page, check, 'served sign-in', { shot: true });
    await typeSignIn(page, one.email, me.password);
    await overviewOpen(page);
    await judge(page, check, 'served Home with the offer', { shot: true });
    await page.evaluate(() => (location.hash = 'account'));
    await accountOpen(page);
    await until(page, () => /Two-step sign-in/.test(document.getElementById('view').innerText), null, 8000);
    await judge(page, check, 'served Account', { shot: true });
    await page.click('#view [data-action=pw-open]');
    await until(page, () => !!document.querySelector('#pw-current'), null, 5000);
    await judge(page, check, 'served Change password');
    await page.click('#view [data-action=ts-on]');
    await until(page, () => !!document.querySelector('#ts-key'), null, 15000);
    await judge(page, check, 'served set-up', { shot: true });
    const key = await page.evaluate(() => document.getElementById('ts-key').innerText.trim());
    await page.fill('#ts-code', await codeFor(key));
    await page.click('form[data-form=ts-confirm] button[type=submit]');
    await until(page, () => document.querySelectorAll('#ts-codes li').length === 10, null, 15000);
    await judge(page, check, 'served recovery codes', { shot: true });
    await page.click('[data-action=ts-done]');
    await accountOpen(page);
    await page.evaluate(() => (location.hash = 'sign-in'));
    await until(page, () => !!document.querySelector('#si-pass') && !window.CVPortal.state.ws && !document.querySelector('form[data-form="sign-in"] button[type=submit][disabled]'), null, 15000);
    await typeSignIn(page, one.email, me.password);
    await until(page, () => !!document.querySelector('form[data-form=signin-code] #sg-code'), null, 15000);
    await judge(page, check, 'served code screen', { shot: true });
    await page.click('[data-action=forgot]').catch(() => {});
    // The co-investor's Documents.
    const co = await investorPerson(srv, o.up.workspace, { id: one.id, email: 'sam.rivers@investor.example', contact: 'Sam Rivers' }, { co: true });
    const sp2 = await signInPage(S, srv, o.up.workspace, PHONE);
    X.push(sp2.B);
    await typeSignIn(sp2.B.page, 'sam.rivers@investor.example', co.password);
    await overviewOpen(sp2.B.page);
    await sp2.B.page.evaluate(() => (location.hash = 'documents'));
    await until(sp2.B.page, () => /Tax form on file/.test(document.getElementById('view').innerText), null, 10000);
    await judge(sp2.B.page, check, 'served co-investor Documents', { shot: true });
    // The investor request page (Forgot your password?).
    const sp3 = await signInPage(S, srv, o.up.workspace, PHONE);
    X.push(sp3.B);
    await sp3.B.page.click('[data-action=forgot]');
    await until(sp3.B.page, () => !!document.querySelector('form[data-form=reset-request]'), null, 10000);
    await judge(sp3.B.page, check, 'served Forgot your password?', { shot: true });
    check('served: no page error', !X.some((x) => x.errors.length), [].concat(...X.map((x) => x.errors)).slice(0, 5));
  } finally {
    for (const x of X) await x.context.close().catch(() => {});
    await srv.close();
  }
  // The preview: sign-in, the login step, Account, the code screen.
  const T = await previewFrame(S, PHONE);
  try {
    const fr = T.fr;
    await sampleAsInvestor(fr);
    await fr.evaluate(() => (location.hash = 'sign-in'));
    await until(fr, () => !!document.querySelector('#si-pass'), null, 10000);
    await judge(fr, check, 'preview sign-in', { shot: true });
    const pending = await fr.evaluate(() => {
      const b = document.querySelector('[data-action=activate]');
      const i = window.CVPortal.state.ws.investors.find((x) => x.id === b.getAttribute('data-id'));
      return { id: i.id, email: i.email };
    });
    await fr.click('[data-action=activate]');
    const w = await Lib.walk(fr, { until: /Create your login/ });
    if (w.reached) await judge(fr, check, 'preview login step', { shot: true });
    const pw = letters(16);
    await fr.fill('#ob-password', pw);
    await fr.fill('#ob-password2', pw);
    await Lib.submit(fr);
    await fr.evaluate((id) => {
      const NS = window.CVPortal;
      const inv = NS.state.ws.investors.find((x) => x.id === id);
      inv.onboarding = Object.assign({}, inv.onboarding, { status: 'complete', completed: NS.dates.today() });
      NS.app.save(true);
      location.hash = 'sign-in';
    }, pending.id);
    await until(fr, () => !!document.querySelector('#si-pass'), null, 10000);
    await typeSignIn(fr, pending.email, pw);
    await overviewOpen(fr);
    await judge(fr, check, 'preview Home with the offer', { shot: true });
    await fr.evaluate(() => (location.hash = 'account'));
    await accountOpen(fr);
    await judge(fr, check, 'preview Account', { shot: true });
    await fr.click('#view [data-action=ts-on]');
    await until(fr, () => !!document.querySelector('#ts-key'), null, 10000);
    await judge(fr, check, 'preview set-up', { shot: true });
    const key = await fr.evaluate(() => document.getElementById('ts-key').innerText.trim());
    await fr.fill('#ts-code', await codeFor(key));
    await fr.click('form[data-form=ts-confirm] button[type=submit]');
    await until(fr, () => document.querySelectorAll('#ts-codes li').length === 10, null, 10000);
    await fr.click('[data-action=ts-done]');
    await accountOpen(fr);
    await fr.click('.pt-menu').catch(() => {});
    await fr.evaluate(() => (location.hash = 'sign-in'));
    await until(fr, () => !!document.querySelector('#si-pass'), null, 10000);
    await typeSignIn(fr, pending.email, pw);
    await until(fr, () => !!document.querySelector('#si-code'), null, 10000);
    await judge(fr, check, 'preview code screen', { shot: true });
    check('preview: no request was made', T.seen.length === 0, T.seen.slice(0, 5));
    check('preview: no page error', !T.A.errors.length, T.A.errors.slice(0, 5));
  } finally {
    await T.A.context.close().catch(() => {});
  }
}

module.exports = { until, textOf, htmlOf, ownerConsole, seedFirm, stored, investorPerson, signInPage, typeSignIn, codeFor, previewFrame, sampleAsInvestor };
if (require.main === module) Lib.runParts({ 'login-step': loginStep, 'served-signin': servedSignin, 'two-step': twoStep, forgot, preview, coinvestor, honest }, { name: 'INVESTOR SIGNIN', unit: 'parts', flag: '--part', browser: true });
