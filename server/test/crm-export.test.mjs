// gate: tests 3
// The CRM file (plan 17-04; D-04, CRM-18, CRM-07; PD-28..PD-33): GET /v1/crm/export gives one CSV of exactly the CRM
// connection's fixed field list, one row per contact and offering, made by assets/js/crm-map.js rows() and csv() (the
// same function the console uses without a server); people with 'personal' only; 'CRM file downloaded' with the row
// count on the change log; no CRM connection needed (no stand-in is even started here). The planted investors hold the
// values server/test/crm-fields.test.mjs planted() uses, copied here: never-issued values only. Nothing opened is printed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { withCrmServer as withCrm } from './hubspot-fake.mjs';
import { REFUSALS } from '../lib/roles.mjs';
import { createAccounts } from '../lib/accounts.mjs';

const crmMap = createRequire(import.meta.url)('../../assets/js/crm-map.js');
const ORIGIN = 'http://127.0.0.1';
const API = `api-token-${randomBytes(12).toString('hex')}`;
const withCrmServer = (o, fn) => withCrm(Object.assign({}, o, { env: Object.assign({ PUBLIC_URL: ORIGIN, API_TOKEN: API }, o.env || {}) }), fn);
const ABC = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const letters = (n) => Array.from(randomBytes(n), (b) => ABC[b % 52]).join('');
const sha = (x) => createHash('sha256').update(x).digest('hex');
const clone = (x) => JSON.parse(JSON.stringify(x));
const HEADER = 'First name,Last name,Email,Phone,Offering,Commitment amount,Stage,Offering emails off';
const PERSON = 'This needs a person signed in.';

async function call(base, method, path, { body, cookie, bearer, origin = ORIGIN } = {}) {
  const h = {};
  if (body !== undefined) h['Content-Type'] = 'application/json';
  if (origin) h.Origin = origin;
  if (cookie) h.Cookie = cookie;
  if (bearer) h.Authorization = `Bearer ${bearer}`;
  const res = await fetch(base + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* not JSON */
  }
  const set = res.headers.getSetCookie();
  return { status: res.status, body: json, text, cookie: set.length ? set[0].split(';')[0] : '' };
}
const promote = (server, cookie) => server.store.put('sessions', { id: sha(cookie.split('=')[1]), stage: 'full', mfaAt: new Date().toISOString(), authAt: new Date().toISOString() });
/** A firm's Owner signed up (no CRM connected). */
async function owner(base, server, firm = 'Harbor Ridge Capital', email = 'pat@harborridge.example') {
  const r = await call(base, 'POST', '/v1/auth/signup', { body: { firm, name: 'Pat Owner', email, password: letters(16) } });
  assert.equal(r.status, 201, r.text);
  promote(server, r.cookie);
  server.store.put('workspaces', { id: r.body.workspace.id, confirmedAt: new Date().toISOString() });
  return { ws: r.body.workspace.id, cookie: r.cookie };
}
async function member(base, server, ws, role) {
  const password = letters(16);
  const email = `${role}.${letters(6).toLowerCase()}@harborridge.example`;
  await server.signin.people.create(Object.assign({ workspace: ws, kind: 'team', role, email, name: `${role} Person`, password }, role === 'accountant' ? { endsOn: new Date(Date.now() + 90 * 864e5).toISOString().slice(0, 10) } : {}));
  const s = await call(base, 'POST', '/v1/auth/signin', { body: { email, password } });
  assert.equal(s.status, 200, s.text);
  promote(server, s.cookie);
  return { cookie: s.cookie };
}
async function save(base, who, version, ws) {
  const r = await call(base, 'PUT', '/v1/workspace', { cookie: who.cookie, body: { version, ws } });
  assert.equal(r.status, 200, r.text);
  return r.body.version;
}
const OFFERING = { id: 'HRF-1', name: 'Harbor Ridge Fund I', shortName: 'Fund I', type: 'Fund', structure: { exemption: 'Rule 506(b)' } };
const workspace = (investors, more = {}) => Object.assign({ v: 4, tenant: { id: 'harbor-ridge-capital', name: 'Harbor Ridge Capital', shortName: 'Harbor Ridge' }, offerings: [clone(OFFERING)], investors, invitations: [], requests: [], envelopes: [] }, more);

/** crm-fields.test.mjs planted(id, name), copied (the full taxpayer numbers left out: the server refuses to store them). */
function planted(id, name) {
  const n = (Number(String(id).replace(/\D/g, '')) || 0) % 100;
  const slug = String(name).toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, '');
  const inv = {
    id,
    contact: name,
    title: name,
    type: 'individual',
    email: `${slug}@investor.example`,
    phone: `(212) 555-01${String(n).padStart(2, '0')}`,
    tinLast4: String(7700 + n),
    payment: { method: 'ach', bank: { routing: '190000017', account: '99' + String(n).padStart(8, '0'), holder: `Holder Of Record ${slug}`, type: 'checking' } },
    address: `${100 + n} Never Issued Lane, Testville, ZZ 00000`,
    birthDate: `1901-02-${String(1 + (n % 28)).padStart(2, '0')}`,
    dob: `1902-03-${String(1 + (n % 28)).padStart(2, '0')}`,
    taxForm: 'W-9',
    taxCert: `certified-under-penalty-${slug}`,
    kyc: { result: `kyc-clear-${slug}`, hits: [`Listed Name Of ${slug}`] },
    accreditation: { basis: `income-basis-${slug}`, date: `1999-01-${String(1 + (n % 28)).padStart(2, '0')}`, letter: `accreditation-letter-${slug}.pdf`, verifier: `Verifier Of ${slug} CPA` },
    verify: { accreditation: { status: 'verified', method: `verify-method-${slug}`, verifier: `Verify Firm Of ${slug}` } },
    notes: `Private note about ${slug}`,
    documents: [{ name: `passport-scan-${slug}.pdf` }],
    messages: [{ text: `Private message for ${slug}` }],
    onboarding: { status: 'complete', offeringId: 'HRF-1' },
    positions: []
  };
  const b = inv.payment.bank;
  const a = inv.accreditation;
  const v = inv.verify.accreditation;
  const secrets = [inv.tinLast4, b.routing, b.account, b.holder, inv.address, inv.birthDate, inv.dob, inv.taxForm, inv.taxCert, inv.kyc.result, inv.kyc.hits[0], a.basis, a.date, a.letter, a.verifier, v.status, v.method, v.verifier, inv.notes, inv.documents[0].name, inv.messages[0].text];
  return { inv, secrets };
}
/** Two planted investors on Fund I, Ana with a co-investor; both funded. */
function plantedWorkspace() {
  const a = planted('HRC-1011', 'Ana Example');
  const b = planted('HRC-1012', 'Ben Sample');
  a.inv.coInvestor = { first: 'Cy', last: 'Example', name: 'Cy Example', email: 'cy.example@investor.example', added: '2026-11-01T00:00:00.000Z' };
  const ws = workspace([a.inv, b.inv], {
    invitations: [
      { id: 'ivt_a', investorId: 'HRC-1011', offeringId: 'HRF-1', status: 'completed', cents: 2500000 },
      { id: 'ivt_b', investorId: 'HRC-1012', offeringId: 'HRF-1', status: 'completed', cents: 5000000 }
    ],
    requests: [
      { id: 'req_a', type: 'subscription', investorId: 'HRC-1011', offeringId: 'HRF-1', cents: 2500000, status: 'funded', envelopeId: 'env_a' },
      { id: 'req_b', type: 'subscription', investorId: 'HRC-1012', offeringId: 'HRF-1', cents: 5000000, status: 'funded', envelopeId: 'env_b' }
    ],
    envelopes: [
      { id: 'env_a', status: 'completed', signers: [{ investorId: 'HRC-1011', status: 'signed' }, { co: true, status: 'signed' }] },
      { id: 'env_b', status: 'completed', signers: [{ investorId: 'HRC-1012', status: 'signed' }] }
    ]
  });
  return { ws, secrets: a.secrets.concat(b.secrets), emails: [a.inv.email, 'cy.example@investor.example', b.inv.email] };
}
/** The CSV's lines without the trailing empty one. */
const linesOf = (csv) => csv.split('\r\n').filter((l, i, all) => !(i === all.length - 1 && l === ''));

test('export: with no CRM connected, the Owner, Staff and Read-only get the file of the eight columns, one row per contact and offering, no planted value in it, and the change log records it; the Accountant is refused', async () => {
  await withCrmServer({}, async (base, server) => {
    const o = await owner(base, server);
    const p = plantedWorkspace();
    await save(base, o, 0, p.ws);
    const staff = await member(base, server, o.ws, 'team');
    const ro = await member(base, server, o.ws, 'readonly');
    const acc = await member(base, server, o.ws, 'accountant');
    for (const [who, c] of [['owner', o.cookie], ['staff', staff.cookie], ['readonly', ro.cookie]]) {
      const r = await call(base, 'GET', '/v1/crm/export', { cookie: c });
      assert.equal(r.status, 200, `${who}: ${r.text}`);
      assert.deepEqual(Object.keys(r.body).sort(), ['csv', 'filename', 'rows'], who);
      assert.match(r.body.filename, /^crm-contacts-\d{4}-\d{2}-\d{2}\.csv$/, who);
      const lines = linesOf(r.body.csv);
      assert.equal(lines[0], HEADER, `${who}: the header is exactly the eight columns`);
      assert.ok(r.body.csv.endsWith('\r\n'), who);
      // First: every row that should be there is, so the absence test below cannot pass on an empty file.
      assert.equal(r.body.rows, 3, who);
      assert.equal(lines.length, 4, who);
      for (const e of p.emails) assert.equal(lines.slice(1).filter((l) => l.split(',')[2] === e).length, 1, `${who}: ${e} is the Email cell of one row`);
      assert.deepEqual(lines.slice(1), ['Ana,Example,ana.example@investor.example,(212) 555-0111,Fund I,25000.00,Funded,no', 'Cy,Example,cy.example@investor.example,,Fund I,25000.00,Funded,no', 'Ben,Sample,ben.sample@investor.example,(212) 555-0112,Fund I,50000.00,Funded,no'], who);
      // Then: no planted value in any cell.
      const leaked = p.secrets.filter((s) => r.body.csv.includes(s));
      assert.equal(leaked.length, 0, `${who}: ${leaked.length} planted values are in the file`);
    }
    const a = await call(base, 'GET', '/v1/crm/export', { cookie: acc.cookie });
    assert.deepEqual([a.status, a.body], [403, { error: REFUSALS.personal, code: 'role' }], a.text);
    const log = (await call(base, 'GET', '/v1/audit?limit=1000', { cookie: o.cookie })).body.entries;
    const got = log.filter((e) => e.action === 'CRM file downloaded');
    assert.equal(got.length, 3, JSON.stringify(got.map((e) => e.detail)));
    assert.ok(got.every((e) => e.detail === '3 rows'), JSON.stringify(got.map((e) => e.detail)));
  });
});

test('tokens: an account token and the shared API_TOKEN are refused as not a person; another firm’s Owner gets a file without this firm’s rows', async () => {
  await withCrmServer({}, async (base, server) => {
    const o = await owner(base, server);
    const p = plantedWorkspace();
    await save(base, o, 0, p.ws);
    // An account token of a firm with an active person (crm-roles.test.mjs's way: signup already made this firm's account).
    const acct = createAccounts({ store: server.store }).create({ workspace: 'firm-with-a-token', name: 'Firm' });
    await server.signin.people.create({ workspace: 'firm-with-a-token', kind: 'team', role: 'owner', email: `owner.${letters(6).toLowerCase()}@harborridge.example`, name: 'Owner Person', password: letters(16) });
    for (const bearer of [acct.token, API]) {
      const r = await call(base, 'GET', '/v1/crm/export', { bearer, origin: '' });
      assert.equal(r.status, 403, r.text);
      assert.equal(r.body.error, PERSON);
      assert.equal(r.body.code, 'person');
      assert.ok(!r.text.includes('@investor.example'), 'no row in a refusal');
    }
    const b = await owner(base, server, 'Other Firm Partners', 'olive@otherfirm.example');
    assert.notEqual(b.ws, o.ws);
    const r = await call(base, 'GET', '/v1/crm/export', { cookie: b.cookie });
    assert.equal(r.status, 200, r.text);
    assert.equal(r.body.rows, 0);
    assert.equal(r.body.csv, HEADER + '\r\n');
    for (const e of p.emails) assert.ok(!r.text.includes(e), `the other firm's file holds ${e}`);
  });
});

test("flag: an investor who unsubscribed through the portal's link reads 'yes', and the file is crm-map csv(rows()) of the stored workspace", async () => {
  await withCrmServer({}, async (base, server) => {
    const o = await owner(base, server);
    const email = 'ana@investor.example';
    const ws = workspace(
      [
        { id: 'HRC-1001', contact: 'Ana Example', title: 'Ana Example', type: 'individual', email, phone: '', onboarding: { status: 'invited', offeringId: 'HRF-1' }, positions: [] },
        { id: 'HRC-1002', contact: '=1+2', title: 'Formula Example', type: 'individual', email: 'formula@investor.example', phone: '', onboarding: { status: 'invited', offeringId: 'HRF-1' }, positions: [] }
      ],
      {
        invitations: [
          { id: 'ivt_c1', investorId: 'HRC-1001', offeringId: 'HRF-1', status: 'sent', cents: 2500000 },
          { id: 'ivt_c2', investorId: 'HRC-1002', offeringId: 'HRF-1', status: 'sent', cents: 1000000 }
        ]
      }
    );
    await save(base, o, 0, ws);
    const stop = server.messages.unsubscribeUrl(o.ws, 'HRC-1001', email, `${ORIGIN}/portal.html`, 'Harbor Ridge Capital');
    const u = await call(base, 'POST', stop.header.slice(ORIGIN.length), { body: {} });
    assert.equal(u.status, 200, u.text);
    assert.equal(server.messages.prefs.offeringOff(o.ws, email), true);
    const r = await call(base, 'GET', '/v1/crm/export', { cookie: o.cookie });
    assert.equal(r.status, 200, r.text);
    assert.equal(r.body.rows, 2);
    const row = linesOf(r.body.csv).find((l) => l.split(',')[2] === email);
    assert.ok(row, 'Ana has a row');
    assert.equal(row.split(',')[7], 'yes', row);
    assert.ok(linesOf(r.body.csv).some((l) => l.startsWith("'=1+2,")), 'the formula-like name is neutralised');
    const back = await call(base, 'GET', '/v1/workspace', { cookie: o.cookie });
    assert.equal(back.status, 200, back.text);
    const stored = back.body.ws;
    const want = crmMap.csv(crmMap.rows(stored, [], (e) => server.messages.prefs.offeringOff(o.ws, e)));
    assert.equal(r.body.csv, want);
  });
});
