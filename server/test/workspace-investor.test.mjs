// gate: tests 10
// The signed-in investor's own part of the firm's workspace (plan 15-15, SE-03, SE-07, D-03, D-04): served and saved by
// the server through assets/js/investor-view.js, holding nobody else's data and accepting only the investor's own
// changes; an investor's (or an import's) new bank account stored 'unconfirmed' and held out of every payment file until
// a person with 'pay' confirms it with a fresh sign-in; the bank notices to the address stored before the save and to
// the Owner and every Admin. Mail goes only to the local SMTP stand-in (smtp-fake.mjs). Every password and key here is
// made by the test; full sessions are made by writing the stage and mfaAt of the test's own session record. Fixtures
// hold no real numbers: routing 190000005 in stored records, 131000021 where a check digit is checked, accounts
// 991234567 and 997654321. Investor ids 'inv-1', 'inv-12' and 'inv-3' are compared as exact values only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { withServer, keysDeep, stripLinkTokens } from './helpers.mjs';
import { fakeSmtp, parts } from './smtp-fake.mjs';
import { REFUSALS } from '../lib/roles.mjs';

const require = createRequire(import.meta.url);
const ORIGIN = 'http://127.0.0.1';
const T0 = Date.parse('2026-12-01T15:00:00Z');
const MIN = 60 * 1000;
const key = () => randomBytes(32).toString('base64');
const ABC = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const letters = (n) => Array.from(randomBytes(n), (b) => ABC[b % 52]).join('');
const sha = (x) => createHash('sha256').update(x).digest('hex');
const clone = (x) => JSON.parse(JSON.stringify(x));
const FIRM = 'Harbor Ridge Capital';
const OWNER = 'pat@harborridge.example';
const ROUTING = '190000005';
const ROUTING_CHECKED = '131000021';
const ACCOUNT_ONE = '991234567';
const ACCOUNT_NEW = '997654321';
const ACCOUNT_TWO = '990076543';
const NOT_FROM_PORTAL = 'This change cannot be made from your portal.';
const FRESH = 'Enter your password again to do this.';
const UNCONFIRMED = 'The investor changed this account: an admin confirms it before it is paid.';
const PRENOTE = 'A pre-note checks this account first: build it on the ACH origination page.';

function clock(t = T0) {
  const c = { t, now: () => c.t, add: (ms) => (c.t += ms), iso: () => new Date(c.t).toISOString() };
  return c;
}
const env = (relay, over = {}) => Object.assign({ NODE_ENV: 'test', DATA_KEY: key(), PUBLIC_URL: ORIGIN, AUTH_SIGNIN_PER_15MIN: '1000', MAIL_FROM: 'notices@platform-mail.example' }, relay ? { SMTP_HOST: '127.0.0.1', SMTP_PORT: String(relay.port), SMTP_ALLOW_PLAIN: '1' } : {}, over);

async function call(base, method, path, { body, cookie, origin = ORIGIN } = {}) {
  const h = {};
  if (body !== undefined) h['Content-Type'] = 'application/json';
  if (origin) h.Origin = origin;
  if (cookie) h.Cookie = cookie;
  const res = await fetch(base + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
  const buf = Buffer.from(await res.arrayBuffer());
  const text = buf.toString('utf8');
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* not JSON */
  }
  const set = res.headers.getSetCookie();
  return { status: res.status, body: json, text, buf, cookie: set.length ? set[0].split(';')[0] : '' };
}
const promote = (server, cookie, extra = {}) => server.store.put('sessions', Object.assign({ id: sha(cookie.split('=')[1]), stage: 'full', mfaAt: new Date().toISOString() }, extra));

/** The Owner's sign-up; returns { ws, cookie, id, password }. */
async function owner(base, server) {
  const password = letters(16);
  const r = await call(base, 'POST', '/v1/auth/signup', { body: { firm: FIRM, name: 'Pat Owner', email: OWNER, password } });
  assert.equal(r.status, 201, r.text);
  promote(server, r.cookie);
  return { ws: r.body.workspace.id, cookie: r.cookie, id: r.body.person.id, password, email: OWNER };
}
/** A person of the firm (kind team with a role, or kind investor with an investor id), signed in with a full session. */
async function person(base, server, ws, { kind = 'team', role = 'admin', investorId = '', co = false, email, name }) {
  const password = letters(16);
  const p = await server.signin.people.create(Object.assign({ workspace: ws, kind, role: kind === 'investor' ? 'investor' : role, email, name, password }, kind === 'investor' ? { investorId } : {}, co ? { co: true } : {}));
  const s = await call(base, 'POST', '/v1/auth/signin', { body: { email, password } });
  assert.equal(s.status, 200, s.text);
  promote(server, s.cookie);
  return { id: p.id, cookie: s.cookie, password, email, name };
}
const investorRecord = (id, name, account, extra = {}) =>
  Object.assign(
    {
      id,
      title: name,
      contact: name,
      type: 'individual',
      email: `${name.toLowerCase().replace(/\s+/g, '.')}@investor.example`,
      phone: '(212) 555-0100',
      address: '1 Example Street, New York, NY 10001',
      tinLast4: '3456',
      positions: [{ offeringId: 'HRC-F1', amount: 100000, date: '2025-01-15' }],
      payment: { method: 'ach', bank: { holder: name, routing: ROUTING, account, type: 'checking' } }
    },
    extra
  );
/** A workspace as the console holds one: the firm, an offering, two investors, a notice and a document for each. */
const WORKSPACE = () => ({
  v: 4,
  tenant: {
    id: 'harbor-ridge-capital',
    name: FIRM,
    shortName: 'Harbor Ridge',
    portalName: 'Harbor Ridge Investor Portal',
    colors: { primary: '#0f2742', accent: '#b08d57' },
    logo: '',
    signin: { headline: 'Welcome back', sub: 'Sign in to see your investments.' },
    support: { team: 'Investor Relations', email: 'ir@harborridge.example', phone: '(212) 555-0199', hours: 'Weekdays 9 to 5' },
    auditor: { name: 'Example Audit LLP' },
    ach: { odfiName: 'First Example Bank', odfiRouting: ROUTING, destinationRouting: ROUTING, companyName: 'HARBOR RIDGE', companyId: '1234567890', entryDescription: 'DISTRIB', prenotes: true, offset: { routing: ROUTING, account: '990055501234', type: 'checking' } }
  },
  offerings: [{ id: 'HRC-F1', name: 'Harbor Ridge Fund I', shortName: 'Fund I', type: 'Fund', status: 'Active' }],
  investors: [investorRecord('inv-1', 'Investor One', ACCOUNT_ONE), investorRecord('inv-12', 'Investor Two', ACCOUNT_TWO)],
  notices: [
    { id: 'n-1', date: '2026-11-02', kind: 'documents', audience: 'all', subject: 'A note for Investor One', body: 'Hello', recipients: ['inv-1'] },
    { id: 'n-12', date: '2026-11-03', kind: 'documents', audience: 'all', subject: 'A note for Investor Two', body: 'Hello', recipients: ['inv-12'] }
  ],
  docs: [
    { id: 'd-1', title: 'Statement for Investor One', cat: 'statement', date: '2026-11-01', offeringId: 'HRC-F1', audience: 'investors', investors: ['inv-1'] },
    { id: 'd-12', title: 'Statement for Investor Two', cat: 'statement', date: '2026-11-01', offeringId: 'HRC-F1', audience: 'investors', investors: ['inv-12'] }
  ],
  requests: [],
  runs: [],
  calls: []
});
const read = async (base, who) => {
  const r = await call(base, 'GET', '/v1/workspace', { cookie: who.cookie });
  assert.equal(r.status, 200, r.text);
  return r.body;
};
const save = (base, who, version, ws) => call(base, 'PUT', '/v1/workspace', { cookie: who.cookie, body: { version, ws } });
/** The firm with its stored workspace and Investor One signed in. */
async function firm(base, server, ws = WORKSPACE()) {
  const o = await owner(base, server);
  const put = await save(base, o, 0, ws);
  assert.equal(put.status, 200, put.text);
  const one = await person(base, server, o.ws, { kind: 'investor', investorId: 'inv-1', email: 'one.login@investor.example', name: 'Investor One' });
  return { o, one };
}

test('tracer', async () => {
  const c = clock();
  await withServer({ env: env(null), now: c.now }, async (base, server) => {
    const { o, one } = await firm(base, server);
    const got = await read(base, one);
    assert.deepEqual(got.ws.investors.map((i) => i.id), ['inv-1'], 'only Investor One');
    assert.deepEqual(got.ws.notices.map((n) => n.id), ['n-1']);
    assert.deepEqual(got.ws.docs.map((d) => d.id), ['d-1']);

    const part = clone(got.ws);
    part.investors[0].noticesRead = ['n-1'];
    const put = await save(base, one, got.version, part);
    assert.equal(put.status, 200, put.text);
    assert.equal(put.body.version, got.version + 1);

    const firmRead = await read(base, o);
    assert.deepEqual(firmRead.ws.investors.find((i) => i.id === 'inv-1').noticesRead, ['n-1'], 'the firm sees it');
    assert.equal(firmRead.ws.investors.find((i) => i.id === 'inv-12').noticesRead, undefined);
  });
});

/* ---------- tests 2-10 ---------- */

const ROUTING_TWO = '190000013';
const L11 = require('../../.planning/phases/11-fund-accounting-and-cpa-year-end-package/checks/load11.js');
const TODAY = '2026-12-01';
let portal = null;
/** 16-07's functions, from the portal's own scripts (load11.js loadPortal, edition 'diy', the test's today). */
const ach = () => (portal || (portal = L11.loadPortal(undefined, { today: TODAY, edition: 'diy' }))).achRecord;
/** fileEntries for one investor of a workspace the Owner read, with pre-notes on or off: { held, entries } of plain data. */
function payFile(ws, id, prenotes) {
  const w = clone(ws);
  w.tenant.ach.prenotes = prenotes;
  const inv = w.investors.find((i) => i.id === id);
  return clone(ach().fileEntries(w, [{ investor: inv, cents: 10000 }], { today: TODAY }));
}
/** The values at every id-holding key (id, investorId, any key ending in Id), at any depth. */
function idValues(v, out = []) {
  if (Array.isArray(v)) v.forEach((x) => idValues(x, out));
  else if (v && typeof v === 'object')
    for (const [k, x] of Object.entries(v)) {
      if ((k === 'id' || /Id$/.test(k)) && (typeof x === 'string' || typeof x === 'number')) out.push(String(x));
      idValues(x, out);
    }
  return out;
}
/** Every string value, at any depth. */
function strings(v, out = []) {
  if (Array.isArray(v)) v.forEach((x) => strings(x, out));
  else if (v && typeof v === 'object') Object.values(v).forEach((x) => strings(x, out));
  else if (typeof v === 'string') out.push(v);
  return out;
}
const inv = (ws, id) => ws.investors.find((i) => i.id === id);
const confirmPassword = (base, who) => call(base, 'POST', '/v1/auth/confirm-password', { cookie: who.cookie, body: { password: who.password } });
const auditOf = async (base, who) => {
  const r = await call(base, 'GET', '/v1/audit', { cookie: who.cookie });
  assert.equal(r.status, 200, r.text);
  return r.body.entries;
};
function mail(m) {
  const head = m.data.split('\r\n\r\n')[0].replace(/\r\n[ \t]+/g, ' ');
  const p = parts(m.data);
  return { to: m.to, subject: (/^Subject: (.*)$/m.exec(head) || [])[1], text: p.text || '' };
}
async function received(server, relay, from = 0) {
  await server.signin.settled();
  return relay.messages.slice(from).map(mail);
}
const SUBJECT_INVESTOR = `${FIRM}: your bank account was changed`;
const SUBJECT_FIRM = `${FIRM}: an investor's bank account was changed, confirm it before paying`;
/** The firm with an Admin, a Staff person and Investor One signed in. */
async function team(base, server, ws = WORKSPACE()) {
  const { o, one } = await firm(base, server, ws);
  const admin = await person(base, server, o.ws, { role: 'admin', email: 'sam.admin@harborridge.example', name: 'Sam Admin' });
  const staff = await person(base, server, o.ws, { role: 'team', email: 'sky.staff@harborridge.example', name: 'Sky Staff' });
  // The firm's own sending address is ready (13-03's senders record, as its check leaves it), so investors can be emailed.
  server.store.put('senders', { id: o.ws, workspace: o.ws, address: 'notices@harborridge.example', domain: 'harborridge.example', status: 'ready', records: [] });
  return { o, one, admin, staff };
}
const withRelay = async (fn) => {
  const relay = await fakeSmtp({});
  try {
    await fn(relay);
  } finally {
    await relay.close();
  }
};

test('nobody else', async () => {
  const c = clock();
  await withServer({ env: env(null), now: c.now }, async (base, server) => {
    const ws = WORKSPACE();
    inv(ws, 'inv-12').payment.bank.routing = ROUTING_TWO;
    ws.tenant.ach.odfiRouting = ROUTING_CHECKED; // the fund's bank differs from both investors', so the exact-value scan below tells them apart
    Object.assign(ws, { books: { v: 1 }, achLog: [{ id: 'f-1', investorId: 'inv-12' }], integrations: { serverUrl: '' }, filings: [{ id: 'fl-1' }], invitations: [{ id: 'iv-1', investorId: 'inv-12', importedAt: '' }] });
    const { o, one } = await firm(base, server, ws);
    const two = await person(base, server, o.ws, { kind: 'investor', investorId: 'inv-12', email: 'two.login@investor.example', name: 'Investor Two' });
    const stored = (await read(base, o)).ws;
    for (const [who, self, other] of [
      [one, 'inv-1', 'inv-12'],
      [two, 'inv-12', 'inv-1']
    ]) {
      const part = (await read(base, who)).ws;
      const ids = idValues(part);
      assert.ok(ids.includes(self), `${self}'s own part names them`);
      assert.ok(!ids.includes(other), `${self}'s part holds no id ${other} (exact values)`);
      const o2 = inv(stored, other);
      const vals = new Set(strings(part));
      for (const v of [o2.title, o2.email, o2.payment.bank.routing, o2.payment.bank.account]) assert.ok(!vals.has(v), `${self}'s part holds none of ${other}'s values`);
      for (const k of ['books', 'achLog', 'audit', 'team', 'integrations', 'filings', 'invitations']) assert.ok(!Object.keys(part).includes(k), `no ${k}`);
      // Owner decision (Dec 7, option A): only the wire box's fields and the company name; never the company ID or the rest
      assert.deepEqual(part.tenant.ach, { odfiName: stored.tenant.ach.odfiName, odfiRouting: stored.tenant.ach.odfiRouting, companyName: stored.tenant.ach.companyName, offset: { account: stored.tenant.ach.offset.account } }, 'only the wire box and company name of the ACH settings');
      assert.ok(!keysDeep(part).includes('auditor'));
    }
  });
});

test('writes', async () => {
  const c = clock();
  await withServer({ env: env(null), now: c.now }, async (base, server) => {
    const ws = WORKSPACE();
    ws.docs.push({ id: 'd-r1', title: 'Quarterly report', cat: 'quarterly', date: '2026-11-15', offeringId: 'HRC-F1', audience: 'investors', investors: ['inv-1', 'inv-12'], report: { run: 'rr-1', state: 'delivered', opens: {}, replaces: '', replacedBy: '', withdrawn: null, paper: {} } });
    const { o, one } = await firm(base, server, ws);
    const two = await person(base, server, o.ws, { kind: 'investor', investorId: 'inv-12', email: 'two.login@investor.example', name: 'Investor Two' });
    const request = (investorId, id) => ({ id, type: 'redemption', offeringId: 'HRC-F1', investorId, submitted: TODAY, dealing: '2026-12-31', full: false, cents: 50000, status: 'pending', signedBy: 'Investor One', signedAt: '2026-12-01T15:00:00Z' });

    let got = await read(base, one);
    let part = clone(got.ws);
    part.requests.push(request('inv-1', 'req-a1'));
    let r = await save(base, one, got.version, part);
    assert.equal(r.status, 200, r.text);
    assert.deepEqual(clone((await read(base, o)).ws.requests), [request('inv-1', 'req-a1')], 'the request reaches the firm');

    got = await read(base, one);
    const refused = async (change, why) => {
      const p = clone(got.ws);
      change(p);
      const x = await save(base, one, got.version, p);
      assert.deepEqual([x.status, x.body], [403, { error: NOT_FROM_PORTAL, code: 'investor' }], why);
    };
    await refused((p) => p.requests.push(request('inv-12', 'req-a2')), 'a request for Investor Two');
    await refused((p) => (p.offerings[0].name = 'Renamed'), "an offering's name");
    await refused((p) => p.docs.splice(0, 1), 'a document removed');
    await refused((p) => (p.investors[0].title = 'Someone Else'), "the investor's own name");
    await refused((p) => p.investors.push(investorRecord('inv-12', 'Investor Two', ACCOUNT_TWO)), 'another investor');
    await refused((p) => (p.docs.find((d) => d.id === 'd-r1').report.opens['inv-12'] = { first: c.iso(), last: c.iso(), count: 1 }), "another investor's open");

    part = clone(got.ws);
    const open = { first: c.iso(), last: c.iso(), count: 1 };
    part.docs.find((d) => d.id === 'd-r1').report.opens['inv-1'] = open;
    r = await save(base, one, got.version, part);
    assert.equal(r.status, 200, r.text);
    assert.deepEqual(clone((await read(base, o)).ws.docs.find((d) => d.id === 'd-r1').report.opens), { 'inv-1': open }, 'the open counts for Investor One only');
    assert.deepEqual((await read(base, two)).ws.docs.find((d) => d.id === 'd-r1').report.opens, {}, "Investor Two's part shows no one else's open");
  });
});

test('own bank', async () => {
  await withRelay(async (relay) => {
    const c = clock();
    await withServer({ env: env(relay), now: c.now }, async (base, server) => {
      const { o, one, admin, staff } = await team(base, server);
      c.add(11 * MIN);
      let got = await read(base, one);
      const changed = (g, bank) => {
        const p = clone(g.ws);
        p.investors[0].payment = { method: 'ach', bank };
        return p;
      };
      const newBank = { holder: 'Investor One', routing: ROUTING_CHECKED, account: ACCOUNT_NEW, type: 'checking', check: { state: 'new', by: 'x' } };
      let r = await save(base, one, got.version, changed(got, newBank));
      assert.deepEqual([r.status, r.body], [401, { error: FRESH, code: 'fresh' }]);
      assert.equal((await confirmPassword(base, one)).status, 200);
      await server.signin.settled();
      const from = relay.messages.length;
      r = await save(base, one, got.version, changed(got, newBank));
      assert.equal(r.status, 200, r.text);
      const at = c.iso();

      let firmWs = (await read(base, o)).ws;
      const bank = inv(firmWs, 'inv-1').payment.bank;
      assert.deepEqual([bank.routing, bank.account], [ROUTING_CHECKED, ACCOUNT_NEW]);
      assert.deepEqual(bank.check, { state: 'unconfirmed', at, by: 'investor' }, 'stored unconfirmed whatever the body said');

      got = await read(base, one);
      const again = changed(got, Object.assign({}, got.ws.investors[0].payment.bank, { check: { state: 'new', at: 'x', by: 'y' } }));
      r = await save(base, one, got.version, again);
      assert.deepEqual([r.status, r.body], [200, { version: got.version }], 'a change in check alone stores nothing');
      assert.deepEqual(inv((await read(base, o)).ws, 'inv-1').payment.bank.check, { state: 'unconfirmed', at, by: 'investor' });
      const wire = clone(got.ws);
      wire.investors[0].payment = { method: 'wire', wire: { bank: 'Example Bank', routing: ROUTING_CHECKED, account: ACCOUNT_NEW } };
      r = await save(base, one, got.version, wire);
      assert.deepEqual([r.status, r.body], [403, { error: NOT_FROM_PORTAL, code: 'investor' }]);

      const log = (await auditOf(base, o)).filter((e) => e.action === 'Bank account changed by the investor');
      assert.equal(log.length, 1);
      assert.deepEqual([log[0].record, log[0].detail], ['inv-1', 'inv-1']);

      const msgs = await received(server, relay, from);
      const to = (subject) => msgs.filter((m) => m.subject === subject).map((m) => m.to.join(','));
      assert.deepEqual(to(SUBJECT_INVESTOR), ['investor.one@investor.example'], 'the investor at the address stored before the save, once');
      assert.deepEqual(to(SUBJECT_FIRM).sort(), [OWNER, admin.email].sort(), 'the Owner and the Admin, once each');
      assert.ok(!msgs.some((m) => m.to.includes(staff.email)), 'nothing for Staff');
      for (const m of msgs) {
        const text = stripLinkTokens(`${m.subject}\n${m.text}`);
        for (const n of [ACCOUNT_ONE, ACCOUNT_NEW, ROUTING, ROUTING_CHECKED]) for (let i = 0; i + 5 <= n.length; i += 1) assert.ok(!text.includes(n.slice(i, i + 5)), 'no five digits of a bank number in a message');
      }

      firmWs = (await read(base, o)).ws;
      for (const prenotes of [true, false]) {
        const f = payFile(firmWs, 'inv-1', prenotes);
        assert.deepEqual(f.entries.map((e) => e.id), [], `not paid (pre-notes ${prenotes})`);
        assert.deepEqual(f.held.map((h) => [h.investor.id, h.reason]), [['inv-1', UNCONFIRMED]]);
      }
    });
  });
});

test('confirm', async () => {
  await withRelay(async (relay) => {
    const c = clock();
    await withServer({ env: env(relay), now: c.now }, async (base, server) => {
      const ws = WORKSPACE();
      const held = { state: 'unconfirmed', at: '2026-11-30T10:00:00.000Z', by: 'investor' };
      inv(ws, 'inv-1').payment.bank.check = clone(held);
      inv(ws, 'inv-12').payment.bank.check = clone(held);
      const { o, one, admin, staff } = await team(base, server, ws);
      const confirm = (who, investorId = 'inv-1') => call(base, 'POST', '/v1/workspace/bank/confirm', { cookie: who.cookie, body: { investorId } });

      let r = await confirm(staff);
      assert.equal(r.status, 403, r.text);
      c.add(11 * MIN);
      r = await confirm(admin);
      assert.deepEqual([r.status, r.body.code], [401, 'fresh']);
      assert.equal((await confirmPassword(base, admin)).status, 200);
      const before = await read(base, o);
      r = await confirm(admin);
      assert.deepEqual([r.status, r.body], [200, { version: before.version + 1 }]);
      const copy = clone(before.ws);
      const expected = clone(ach().confirmChange(copy, inv(copy, 'inv-1'), { by: admin.id, at: c.iso() }));
      let firmWs = (await read(base, o)).ws;
      assert.deepEqual(inv(firmWs, 'inv-1').payment.bank.check, expected, "as 16-07's confirmChange gives it");
      assert.deepEqual(inv(firmWs, 'inv-1').payment.bank.check, { state: 'new', at: c.iso(), by: admin.id });
      const log = (await auditOf(base, o)).filter((e) => e.action === 'Bank account confirmed');
      assert.deepEqual(log.map((e) => [e.record, e.detail]), [['inv-1', 'inv-1']]);
      r = await confirm(admin);
      assert.deepEqual([r.status, r.body], [409, { error: 'This bank account is not waiting for a confirmation.', code: 'state' }]);

      let f = payFile(firmWs, 'inv-1', true);
      assert.deepEqual(f.held.map((h) => [h.investor.id, h.reason]), [['inv-1', PRENOTE]]);
      const w = clone(firmWs);
      w.tenant.ach.prenotes = true;
      assert.deepEqual(clone(ach().prenoteEntries(w, TODAY)).map((e) => e.id), ['inv-1'], 'its pre-note is due');
      f = payFile(firmWs, 'inv-1', false);
      assert.deepEqual([f.entries.map((e) => e.id), f.held], [['inv-1'], []], 'pre-notes off: paid');

      // a team save moving Investor Two's check away from 'unconfirmed': 'pay' and a fresh sign-in; at and by the server's
      const moved = async (who) => {
        const g = await read(base, who);
        const p = clone(g.ws);
        inv(p, 'inv-12').payment.bank.check = { state: 'new', at: 'x', by: 'y' };
        return save(base, who, g.version, p);
      };
      r = await moved(staff);
      assert.deepEqual([r.status, r.body.error], [403, REFUSALS.pay]);
      c.add(11 * MIN);
      r = await moved(admin);
      assert.deepEqual([r.status, r.body.code], [401, 'fresh']);
      assert.equal((await confirmPassword(base, admin)).status, 200);
      await server.signin.settled();
      let from = relay.messages.length;
      r = await moved(admin);
      assert.equal(r.status, 200, r.text);
      assert.deepEqual(inv((await read(base, o)).ws, 'inv-12').payment.bank.check, { state: 'new', at: c.iso(), by: admin.id });
      assert.deepEqual(await received(server, relay, from), [], 'a confirmation alone tells nobody');

      // the Admin changes Investor Two's account and email in one save: bankChanged to the address stored before it
      from = relay.messages.length;
      const g = await read(base, admin);
      const p = clone(g.ws);
      const two = inv(p, 'inv-12');
      two.email = 'investor.two.new@investor.example';
      two.payment.bank = Object.assign({}, two.payment.bank, { account: ACCOUNT_NEW });
      ach().markNew(two, c.iso());
      r = await save(base, admin, g.version, clone(p));
      assert.equal(r.status, 200, r.text);
      const msgs = await received(server, relay, from);
      assert.deepEqual(msgs.map((m) => [m.subject, m.to.join(',')]), [[SUBJECT_INVESTOR, 'investor.two@investor.example']], 'once, to the address stored before the save; no sponsor variant');

      r = await confirm(one);
      assert.equal(r.status, 404, r.text);
    });
  });
});

test('import', async () => {
  await withRelay(async (relay) => {
    const c = clock();
    await withServer({ env: env(relay), now: c.now }, async (base, server) => {
      const ws = WORKSPACE();
      ws.investors.push(investorRecord('inv-3', 'Investor Three', ACCOUNT_NEW, { positions: [], payment: { method: 'check', bank: null } }));
      inv(ws, 'inv-12').payment = { method: 'check', bank: null };
      ws.invitations = [{ id: 'iv-3', investorId: 'inv-3', importedAt: '' }];
      const { o, admin, staff } = await team(base, server, ws);
      c.add(11 * MIN);
      await server.signin.settled();
      const from = relay.messages.length;
      let g = await read(base, staff);
      let p = clone(g.ws);
      p.invitations[0].importedAt = c.iso();
      inv(p, 'inv-3').payment = { method: 'ach', bank: { holder: 'Investor Three', routing: ROUTING, account: ACCOUNT_NEW, type: 'checking', check: { state: 'new' } } };
      let r = await save(base, staff, g.version, p);
      assert.equal(r.status, 200, r.text);
      let firmWs = (await read(base, o)).ws;
      assert.deepEqual(inv(firmWs, 'inv-3').payment.bank.check, { state: 'unconfirmed', at: c.iso(), by: 'import' });
      for (const prenotes of [true, false]) assert.deepEqual(payFile(firmWs, 'inv-3', prenotes).held.map((h) => [h.investor.id, h.reason]), [['inv-3', UNCONFIRMED]]);
      assert.deepEqual(await received(server, relay, from), [], 'an import sends no email');

      g = await read(base, staff);
      p = clone(g.ws);
      inv(p, 'inv-1').payment.bank.account = ACCOUNT_NEW;
      r = await save(base, staff, g.version, p);
      assert.deepEqual([r.status, r.body.error], [403, REFUSALS.pay], "Staff changing a stored ACH account");
      p = clone(g.ws);
      inv(p, 'inv-12').payment = { method: 'ach', bank: { holder: 'Investor Two', routing: ROUTING, account: ACCOUNT_TWO, type: 'checking' } };
      r = await save(base, staff, g.version, p);
      assert.deepEqual([r.status, r.body.error], [403, REFUSALS.pay], 'Staff giving a bank with no import in the save');

      assert.equal((await confirmPassword(base, admin)).status, 200);
      r = await call(base, 'POST', '/v1/workspace/bank/confirm', { cookie: admin.cookie, body: { investorId: 'inv-3' } });
      assert.equal(r.status, 200, r.text);
      firmWs = (await read(base, o)).ws;
      assert.equal(inv(firmWs, 'inv-3').payment.bank.check.state, 'new');
    });
  });
});

test('files', async () => {
  const c = clock();
  await withServer({ env: env(null), now: c.now }, async (base, server) => {
    const ws = WORKSPACE();
    ws.docs.push({ id: 'd-w9', title: 'Form W-9', cat: 'tax', date: '2026-10-01', envelopeId: 'env-w9', audience: 'investors', investors: ['inv-1'] });
    ws.envelopes = [{ id: 'env-w9', kind: 'tax', status: 'completed', signers: [{ investorId: 'inv-1', name: 'Investor One' }], signedDocId: 'd-w9' }];
    inv(ws, 'inv-1').taxCert = { form: 'W-9', fileId: 'd-w9', envelopeId: 'env-w9' };
    const { o, one } = await firm(base, server, ws);
    const bytes = {};
    for (const id of ['d-1', 'd-12', 'd-w9']) {
      bytes[id] = randomBytes(64);
      const r = await call(base, 'PUT', `/v1/workspace/files/${id}`, { cookie: o.cookie, body: { name: `${id}.pdf`, type: 'application/pdf', base64: bytes[id].toString('base64') } });
      assert.equal(r.status, 200, r.text);
    }
    const file = (who, id) => call(base, 'GET', `/v1/workspace/files/${id}`, { cookie: who.cookie });
    let r = await file(one, 'd-1');
    assert.equal(r.status, 200, r.text);
    assert.ok(r.buf.equals(bytes['d-1']));
    assert.equal((await file(one, 'd-12')).status, 404, "Investor Two's file");

    const co = await person(base, server, o.ws, { kind: 'investor', investorId: 'inv-1', co: true, email: 'co.one@investor.example', name: 'Casey Co' });
    const part = (await read(base, co)).ws;
    assert.ok(part.docs.some((d) => d.taxFormOnFile === true), 'the W-9 is on file');
    assert.ok(!idValues(part).includes('d-w9'), 'no file id of the W-9 in the part');
    assert.ok(!strings(part).includes('d-w9'));
    assert.equal((await file(co, 'd-w9')).status, 404, 'the co-investor never gets the W-9');
    assert.equal((await file(co, 'd-1')).status, 200);
    r = await file(one, 'd-w9');
    assert.equal(r.status, 200, r.text);
    assert.ok(r.buf.equals(bytes['d-w9']));
    assert.ok((await read(base, one)).ws.docs.some((d) => d.id === 'd-w9'), 'the main investor keeps the file');
  });
});

test('versions', async () => {
  const c = clock();
  await withServer({ env: env(null), now: c.now }, async (base, server) => {
    const { o, one } = await firm(base, server);
    const old = await read(base, one);
    let g = await read(base, o);
    let p = clone(g.ws);
    p.offerings[0].name = 'Harbor Ridge Fund One';
    assert.equal((await save(base, o, g.version, p)).status, 200);
    const part = clone(old.ws);
    part.investors[0].noticesRead = ['n-1'];
    const r = await save(base, one, old.version, part);
    assert.deepEqual([r.status, r.body], [409, { error: 'Someone else saved changes. Reload to see them.', code: 'version' }]);

    g = await read(base, o);
    p = clone(g.ws);
    p.notices.push({ id: 'n-12b', date: '2026-11-20', kind: 'documents', audience: 'all', subject: 'Another note', body: 'Hello', recipients: ['inv-12'] });
    inv(p, 'inv-12').phone = '(212) 555-0111';
    const s3 = await save(base, o, g.version, p);
    assert.deepEqual(s3.body, { version: 3 });
    const console3 = (await read(base, o)).ws;
    const now = await read(base, one);
    assert.equal(now.version, 3);
    const mine = clone(now.ws);
    mine.investors[0].noticesRead = ['n-1'];
    assert.equal((await save(base, one, now.version, mine)).status, 200);
    const after = (await read(base, o)).ws;
    const expected = clone(console3);
    inv(expected, 'inv-1').noticesRead = ['n-1'];
    assert.deepEqual(after, expected, "the console's version 3 changes are all still there");
  });
});

test('sessions', async () => {
  const c = clock();
  await withServer({ env: env(null), now: c.now }, async (base, server) => {
    const { o, one, staff } = await team(base, server);
    let g = await read(base, one);
    let p = clone(g.ws);
    p.offerings[0].name = 'Renamed by an investor';
    let r = await save(base, one, g.version, p);
    assert.deepEqual([r.status, r.body.code], [403, 'investor'], 'an investor is judged by the investor lines');
    g = await read(base, o);
    p = clone(g.ws);
    p.offerings[0].name = 'Renamed by the firm';
    r = await save(base, o, g.version, p);
    assert.equal(r.status, 200, 'a team session by the section rules');

    const t = await read(base, staff);
    assert.ok(Array.isArray(t.ws.team), 'the team answer');
    assert.equal(t.ws.investors.length, 2);
    assert.equal(inv(t.ws, 'inv-1').payment.bank.account, '****4567', 'masked by role');

    const both = await call(base, 'GET', '/v1/workspace', { cookie: `${o.cookie}; ${one.cookie}` });
    assert.equal(both.status, 401, both.text);
    assert.ok(!both.body || both.body.ws === undefined);

    // an investor of another firm
    const other = await call(base, 'POST', '/v1/auth/signup', { body: { firm: 'Other Firm Partners', name: 'Quinn Owner', email: 'quinn@otherfirm.example', password: letters(16) } });
    assert.equal(other.status, 201, other.text);
    promote(server, other.cookie);
    assert.equal((await save(base, { cookie: other.cookie }, 0, WORKSPACE())).status, 200);
    const stranger = await person(base, server, other.body.workspace.id, { kind: 'investor', investorId: 'inv-1', email: 'stranger@investor.example', name: 'Investor One Elsewhere' });
    const up = await call(base, 'PUT', '/v1/workspace/files/d-1', { cookie: o.cookie, body: { name: 'd-1.pdf', type: 'application/pdf', base64: randomBytes(16).toString('base64') } });
    assert.equal(up.status, 200, up.text);
    assert.equal((await call(base, 'GET', '/v1/workspace/files/d-1', { cookie: one.cookie })).status, 200);
    assert.equal((await call(base, 'GET', '/v1/workspace/files/d-1', { cookie: stranger.cookie })).status, 404, "another firm's investor");
  });
});

test('brand', async () => {
  const c = clock();
  await withServer({ env: env(null, { AUTH_SIGNIN_PER_15MIN: '20' }), now: c.now }, async (base, server) => {
    const { o } = await firm(base, server);
    const brand = (id) => call(base, 'GET', `/v1/workspace/brand?workspace=${encodeURIComponent(id)}`, { origin: '' });
    const r = await brand(o.ws);
    assert.equal(r.status, 200, r.text);
    // plan 19-04 (BR-19) adds the sign-in page's look: tagline, legalName, disclaimer, font, radius, nav, appearance, theme, pages
    assert.deepEqual(Object.keys(r.body).sort(), ['appearance', 'colors', 'disclaimer', 'font', 'legalName', 'logo', 'name', 'nav', 'pages', 'portalName', 'radius', 'shortName', 'signin', 'support', 'tagline', 'theme']);
    assert.deepEqual(r.body.signin, { headline: 'Welcome back', sub: 'Sign in to see your investments.', hasPicture: false, pictureAlt: '' });
    assert.deepEqual(Object.keys(r.body.support).sort(), ['email', 'hours', 'phone', 'team']);
    for (const k of ['investors', 'offerings', 'ach', 'integrations']) assert.ok(!keysDeep(r.body).includes(k), `no ${k}`);
    assert.equal((await brand('ws-nobody')).status, 404);
    for (let n = 3; n <= 20; n += 1) assert.notEqual((await brand(o.ws)).status, 429, `call ${n}`);
    assert.equal((await brand(o.ws)).status, 429, 'the 21st call in 15 minutes');
  });
});
