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
