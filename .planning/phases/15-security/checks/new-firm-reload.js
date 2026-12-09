// gate: browser
// last "NEW FIRM RELOAD: PASS (parts run: 2)"
// Debug report .planning/debug/new-firm-placeholders.md (on wip/inv-placeholders): a firm that reloads between "Create my
// portal" and finishing two-step set-up must be saved as a sign-up without the reload saves it. Each part starts its own
// server (lib15.js servedPortal) with a DATA_KEY made here; passwords are made here; two-step codes are computed here from
// the key the screen shows; nothing typed is printed. The rule: "an investor of a firm that signed up itself sees only what
// the firm entered or published" (.planning/debug/owner-walk-real-firm.md).
// Parts:
//   reload           the same sign-up on the served sign-up form twice, on two servers: once straight through, once with a
//                    reload on the two-step screen. The stored workspace after the reload has the same support email, domain,
//                    phone, hours, disclosure, legal name, ws.setup (focus, edition) and "Portal created" audit entry as the
//                    one without, the email and domain derived from the Owner's sign-up email, and no 'newclient' anywhere;
//                    the firm then invites an investor: the outbox message (Reply-To, text) and the investor's first
//                    onboarding screen (paper-copy sentence, footer) carry the firm's derived address and no 'newclient'
//   stored-template  a firm whose workspace is already stored with the template's investors@newclient.com and
//                    investors.newclient.com (as the reload saved it before the fix): the Owner's console opens with the
//                    email and domain derived from the Owner's email, and the next save stores them
//   NODE_PATH=$(npm root -g) node new-firm-reload.js [--part reload,stored-template]
// The last line is "NEW FIRM RELOAD: PASS (parts run: N)" or "NEW FIRM RELOAD: FAIL (parts run: N) - <failed parts>".
process.env.GATE_FRESH = '1';
const path = require('path');
const crypto = require('crypto');
const Lib = require('../../06-onboarding-forms-w-9-and-w-8-collected-in-the-investor-onboa/checks/lib.js');
const { servedPortal, letters, ROOT } = require('./lib15.js');

const totp = require(path.join(ROOT, 'assets/js/totp.js'));
const hmac = (k, m) => crypto.createHmac('sha1', Buffer.from(k)).update(Buffer.from(m)).digest();

const FIRM = 'Harbor Pine Capital';
const OWNER = 'dana@harborpine.example';
const EMAIL = 'investors@harborpine.example';
const DOMAIN = 'investors.harborpine.example';
const T_EMAIL = 'investors@newclient.com';
const T_DOMAIN = 'investors.newclient.com';

async function until(page, fn, arg, ms) {
  try {
    await page.waitForFunction(fn, arg, { timeout: ms || 15000 });
    return true;
  } catch (e) {
    return false;
  }
}
const viewText = (page) => page.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').trim());
const codeFor = (key) => totp.totp({ key: totp.base32Decode(key), time: Date.now(), hmac });
const consoleOpen = (page, wid) => until(page, (id) => !!(window.CVPortal && window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === id && /^#console/.test(location.hash) && document.querySelector('.cs-main')), wid, 20000);
async function stored(srv, wid, fn, ms) {
  const end = Date.now() + (ms || 8000);
  for (;;) {
    const got = srv.opened(wid);
    if (got && got.ws && fn(got.ws)) return got;
    if (Date.now() > end) return got;
    await new Promise((r) => setTimeout(r, 200));
  }
}

/** The sign-up form on a served page, two-step set-up (with a reload on its screen when asked), recovery codes, console. */
async function signUpInBrowser(S, srv, check, tag, reload) {
  const A = await srv.open(S, null);
  const page = A.page;
  await page.goto(srv.base + '/#diy-start');
  await until(page, () => !!document.querySelector('form[data-form=diy-signup] #sd-firm'));
  await page.fill('#sd-firm', FIRM);
  await page.fill('#sd-name', 'Dana');
  await page.fill('#sd-last', 'Reyes');
  await page.fill('#sd-email', OWNER);
  await page.fill('#sd-password', letters(16));
  await page.click('form[data-form=diy-signup] button[type=submit]');
  let setup = await until(page, () => !!document.querySelector('#sg-key'), null, 20000);
  check(`${tag}: the sign-up leads to the two-step set-up`, setup, (await viewText(page)).slice(0, 200));
  if (reload && setup) {
    await page.reload();
    setup = await until(page, () => !!document.querySelector('#sg-key'), null, 20000);
    check(`${tag}: after the reload the two-step set-up is shown again`, setup, (await viewText(page)).slice(0, 200));
  }
  if (!setup) return { A, page, wid: '' };
  const key = await page.evaluate(() => document.getElementById('sg-key').innerText.trim());
  await page.fill('#sg-code', await codeFor(key));
  await page.click('form[data-form=signin-setup] button[type=submit]');
  await until(page, () => document.querySelectorAll('#sg-codes li').length === 10);
  await page.click('button[data-action=signin-codes-done]');
  const firm = srv.server.store.list('workspaces').find((w) => w.name === FIRM);
  const wid = firm ? firm.id : '';
  check(`${tag}: the console opens on the server's workspace`, !!wid && (await consoleOpen(page, wid)));
  return { A, page, wid };
}
/** What a sign-up decides about the firm's contact and history, from a stored workspace. */
const facts = (ws) => {
  const t = (ws && ws.tenant) || {};
  const s = t.support || {};
  const setup = ws && ws.setup;
  return {
    email: s.email,
    domain: t.domain,
    phone: s.phone,
    hours: s.hours,
    team: s.team,
    disclaimer: t.disclaimer,
    legalName: t.legalName,
    shortName: t.shortName,
    setup: setup ? { focus: setup.focus, edition: setup.edition, createdAt: !!setup.createdAt } : null,
    created: ((ws && ws.audit) || []).filter((e) => e.action === 'Portal created').length
  };
};

/* ---------- reload ---------- */
async function reloadPart({ check, S }) {
  // 1. The reference: the same sign-up with no reload.
  let ref = null;
  {
    const srv = await servedPortal();
    let r = null;
    try {
      r = await signUpInBrowser(S, srv, check, 'no reload', false);
      const got = r.wid ? await stored(srv, r.wid, (ws) => !!ws.tenant) : null;
      ref = got && got.ws ? facts(got.ws) : null;
      check('no reload: support email and domain are derived from the Owner’s email', !!ref && ref.email === EMAIL && ref.domain === DOMAIN, ref);
    } finally {
      if (r) await r.A.context.close().catch(() => {});
      await srv.close();
    }
  }
  // 2. The reload on the two-step screen.
  if (!process.env.SIGN_OUT) process.env.SIGN_OUT = path.join(Lib.OUT, 'p4');
  const P4 = require(path.join(ROOT, '.planning/phases/04-signing-inside-onboarding/checks/lib.js'));
  const srv = await servedPortal();
  let r = null;
  let B = null;
  try {
    r = await signUpInBrowser(S, srv, check, 'reload', true);
    if (!r.wid) return;
    const got = await stored(srv, r.wid, (ws) => !!ws.tenant);
    const mine = got && got.ws ? facts(got.ws) : null;
    check('reload: the stored workspace equals the no-reload sign-up (email, domain, phone, hours, team, disclosure, legal and short name, setup, "Portal created")', !!ref && !!mine && JSON.stringify(mine) === JSON.stringify(ref), { reload: mine, noReload: ref });
    check('reload: support email and domain are derived from the Owner’s email', !!mine && mine.email === EMAIL && mine.domain === DOMAIN, mine && { email: mine.email, domain: mine.domain });
    check('reload: ws.setup is kept (edition diy)', !!mine && !!mine.setup && mine.setup.edition === 'diy' && mine.setup.createdAt, mine && mine.setup);
    check('reload: the "Portal created" audit entry is kept', !!mine && mine.created === 1, mine && mine.created);
    check('reload: no "newclient" anywhere in the stored workspace', !!got && !/newclient/i.test(JSON.stringify(got.ws)));

    // The firm invites an investor (its email confirmed, an offering with its agreement).
    const cp = r.page;
    srv.confirmEmail(r.wid);
    const b64 = await P4.agreementPdf(r.A.context, 'Harbor Pine Fund I');
    const off = await cp.evaluate(
      async ({ b64, fields }) => {
        const NS = window.CVPortal;
        const ws = NS.state.ws;
        const seed = NS.seedWorkspace(NS.TENANTS.find((t) => t.id === 'kestrel-bay'));
        ws.offerings = JSON.parse(JSON.stringify(seed.offerings));
        ws.tenant.postalAddress = '1 Harbor Way, Boston, MA 02110';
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
        return { offeringId: of.id, ready: NS.esign.templateReady(ws, of.id) };
      },
      { b64, fields: P4.TEMPLATE_FIELDS }
    );
    check('reload: the offering’s agreement is ready', off.ready, off);
    const inv = await Lib.inviteFromConsole(cp, { first: 'Robin', last: 'Hale', email: 'robin.hale@investor.example', offeringId: off.offeringId });
    check('reload: the invitation went to the server', /^ivt_/.test(inv.serverId) && !!inv.link, { serverId: inv.serverId, status: inv.emailStatus, error: inv.emailError });
    const owner = (await r.A.context.cookies()).map((c) => `${c.name}=${c.value}`).join('; ');
    const out = await srv.call('GET', `/v1/outbox?invitation=${encodeURIComponent(inv.serverId)}`, { cookie: owner });
    const list = (out.body && out.body.messages) || [];
    const m = list[list.length - 1] || {};
    check('reload: the outbox holds the invitation', list.length >= 1, { status: out.status, n: list.length });
    check('reload: the invitation email’s Reply-To is the firm’s derived address', String(m.replyTo || '').includes(EMAIL) && !/newclient/i.test(String(m.replyTo || '')), m.replyTo);
    check('reload: the invitation email says "Questions? … ' + EMAIL + '" and holds no "newclient"', String(m.text || '').includes(EMAIL) && !/newclient/i.test(JSON.stringify(m)), String(m.text || '').split('\n').filter((l) => /Questions|newclient/.test(l)));
    if (!inv.link) return;
    B = await srv.open(S, '', {});
    await B.page.goto(inv.link);
    const shown = await until(B.page, () => /Paper copies/.test(document.body.innerText) && /©/.test(document.body.innerText), null, 30000);
    const text = await viewText(B.page);
    check('reload: the investor’s first onboarding screen shows the paper-copy sentence and the footer', shown, text.slice(0, 300));
    check('reload: the investor sees the firm’s derived address and no "newclient"', text.includes(EMAIL) && !/newclient/i.test(text), text.split(/(?<=\.)\s/).filter((l) => /newclient|Paper copies|Investor Relations/.test(l)).slice(0, 5));
    check('reload: no page error', !r.A.errors.length && !B.errors.length, r.A.errors.concat(B.errors).slice(0, 5));
  } finally {
    if (r) await r.A.context.close().catch(() => {});
    if (B) await B.context.close().catch(() => {});
    await srv.close();
  }
}

/* ---------- stored-template ---------- */
async function storedTemplatePart({ check, S }) {
  const srv = await servedPortal();
  let A = null;
  let P = null;
  try {
    const up = await srv.signUp(FIRM, OWNER, letters(16));
    const cookie = await srv.fullSession(up.cookie);
    // The workspace the reload stored before the fix: the template with the firm's name and id.
    P = await srv.open(S, null);
    await P.page.goto(srv.base + '/#diy-start');
    await until(P.page, () => !!(window.CVPortal && window.CVPortal.workspace));
    const ws = await P.page.evaluate(({ firm, id }) => window.CVPortal.workspace.blank(firm, id), { firm: FIRM, id: up.workspace });
    const put = await srv.call('PUT', '/v1/workspace', { body: { version: 0, ws }, cookie });
    const before = srv.opened(up.workspace);
    check('the template workspace is stored (investors@newclient.com, investors.newclient.com)', put.status >= 200 && put.status < 300 && !!before && before.ws.tenant.support.email === T_EMAIL && before.ws.tenant.domain === T_DOMAIN, { status: put.status });
    A = await srv.open(S, cookie);
    await A.page.goto(srv.base + '/#console');
    check('the Owner’s console opens', await consoleOpen(A.page, up.workspace));
    const t = await A.page.evaluate(() => ({ email: window.CVPortal.state.ws.tenant.support.email, domain: window.CVPortal.state.ws.tenant.domain }));
    check('the console’s workspace has the email and domain derived from the Owner’s email', t.email === EMAIL && t.domain === DOMAIN, t);
    await A.page.evaluate(() => window.CVPortal.app.save(true));
    const after = await stored(srv, up.workspace, (w) => w.tenant.support.email === EMAIL);
    check('the next save stores them, and no "newclient" is left', !!after && after.ws.tenant.support.email === EMAIL && after.ws.tenant.domain === DOMAIN && !/newclient/i.test(JSON.stringify(after.ws)), after && { email: after.ws.tenant.support.email, domain: after.ws.tenant.domain });
    check('no page error', !A.errors.length, A.errors.slice(0, 5));
  } finally {
    if (A) await A.context.close().catch(() => {});
    if (P) await P.context.close().catch(() => {});
    await srv.close();
  }
}

Lib.runParts({ reload: reloadPart, 'stored-template': storedTemplatePart }, { name: 'NEW FIRM RELOAD', unit: 'parts', flag: '--part', browser: true });
