// gate: tests 3
// What the CRM may receive and what it may never change (plan 17-02; CRM-07, CRM-08, CRM-09, D-03; 17-RESEARCH 3.4,
// 3.6): only the allow-list leaves the portal; a field is written only when the portal's own value changed, so an edit
// made in the CRM stays until then and nothing from the CRM is written into the workspace; the offering-email choice goes
// to the CRM one way and the CRM's all-email unsubscribe is never called. Every call goes to the local stand-in
// (hubspot-fake.mjs). The planted investors hold the values .planning/phases/17-crm-connection/checks/lib17.js planted()
// uses, copied here as constants: never-issued values only. Nothing opened is printed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { fakeHubspot, withCrmServer as withCrm } from './hubspot-fake.mjs';

const { FIELDS } = createRequire(import.meta.url)('../../assets/js/crm-map.js');
const ORIGIN = 'http://127.0.0.1';
const withCrmServer = (o, fn) => withCrm(Object.assign({}, o, { env: Object.assign({ PUBLIC_URL: ORIGIN }, o.env || {}) }), fn);
const ABC = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const letters = (n) => Array.from(randomBytes(n), (b) => ABC[b % 52]).join('');
const sha = (x) => createHash('sha256').update(x).digest('hex');
const clone = (x) => JSON.parse(JSON.stringify(x));

async function call(base, method, path, { body, cookie, origin = ORIGIN } = {}) {
  const h = {};
  if (body !== undefined) h['Content-Type'] = 'application/json';
  if (origin) h.Origin = origin;
  if (cookie) h.Cookie = cookie;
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
/** An Owner signed up, the stand-in account connected, the default pipeline's suggested map saved with syncing on. */
async function connected(base, server, hub) {
  const r = await call(base, 'POST', '/v1/auth/signup', { body: { firm: 'Harbor Ridge Capital', name: 'Pat Owner', email: 'pat@harborridge.example', password: letters(16) } });
  assert.equal(r.status, 201, r.text);
  promote(server, r.cookie);
  server.store.put('workspaces', { id: r.body.workspace.id, confirmedAt: new Date().toISOString() });
  assert.equal((await call(base, 'PUT', '/v1/crm/connection', { cookie: r.cookie, body: { key: hub.addKey() } })).status, 200);
  const p = await call(base, 'GET', '/v1/crm/pipelines', { cookie: r.cookie });
  const s = await call(base, 'PUT', '/v1/crm/settings', { cookie: r.cookie, body: { pipelineId: 'default', stages: p.body.suggested.default, on: true } });
  assert.equal(s.status, 200, s.text);
  return { ws: r.body.workspace.id, cookie: r.cookie };
}
async function save(base, owner, version, ws) {
  const r = await call(base, 'PUT', '/v1/workspace', { cookie: owner.cookie, body: { version, ws } });
  assert.equal(r.status, 200, r.text);
  return r.body.version;
}
const OFFERING = { id: 'HRF-1', name: 'Harbor Ridge Fund I', shortName: 'Fund I', type: 'Fund', structure: { exemption: 'Rule 506(b)' } };
const workspace = (investors, more = {}) => Object.assign({ v: 4, tenant: { id: 'harbor-ridge-capital', name: 'Harbor Ridge Capital', shortName: 'Harbor Ridge' }, offerings: [clone(OFFERING)], investors, invitations: [], requests: [], envelopes: [] }, more);
const writes = (hub, from = 0) => hub.requests.slice(from).filter((q) => q.method !== 'GET');

/**
 * lib17.js planted(id, name), copied: an investor holding every never-sent field of 17-RESEARCH 3.4 with its own
 * never-issued value. The full taxpayer numbers (tin, ssn, ein, ftin, usTin, w8UsTin, ownerTin, e8UsTin, e8Owner1Tin) are
 * left out here: the server refuses to store a workspace holding one (lib/workspace.mjs, 400 code 'tin'), so they can never
 * reach the sync; checks/crm-map.js proves the mapping drops them. tinLast4 stays.
 */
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

test('allowlist: planted investors and their co-investors reach the CRM, and no request body holds any never-sent value or a field outside the allow-list', async () => {
  const hub = await fakeHubspot();
  try {
    await withCrmServer({ hub }, async (base, server) => {
      const owner = await connected(base, server, hub);
      const a = planted('HRC-1011', 'Ana Example');
      const b = planted('HRC-1012', 'Ben Sample');
      a.inv.coInvestor = { first: 'Cy', last: 'Example', name: 'Cy Example', email: 'cy.example@investor.example', added: '2026-11-01T00:00:00.000Z' };
      b.inv.coInvestor = { first: 'Di', last: 'Sample', name: 'Di Sample', email: 'di.sample@investor.example', added: '2026-11-01T00:00:00.000Z' };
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
          { id: 'env_b', status: 'completed', signers: [{ investorId: 'HRC-1012', status: 'signed' }, { co: true, status: 'signed' }] }
        ]
      });
      await save(base, owner, 0, ws);
      const from = hub.requests.length;
      await server.crm.run(owner.ws);
      // First: everything that should arrive did, so the absence test below cannot pass on an empty run.
      const emails = Array.from(hub.contacts.values()).map((c) => c.properties.email).sort();
      assert.deepEqual(emails, ['ana.example@investor.example', 'ben.sample@investor.example', 'cy.example@investor.example', 'di.sample@investor.example']);
      const w = writes(hub, from);
      const upserts = w.filter((q) => q.path === '/crm/objects/2026-03/deals/batch/upsert').flatMap((q) => q.body.inputs);
      assert.equal(upserts.length, 2, 'one deal upsert per investor');
      // Then: no planted value in any body (the opaque references are taken out first: hex made from ids, not data).
      const text = JSON.stringify(w.map((q) => q.body)).replace(/"portal_ref":"[0-9a-f]{24}"|"id":"[0-9a-f]{24}"/g, '"<ref>"');
      const leaked = a.secrets.concat(b.secrets).filter((s) => text.includes(s));
      assert.deepEqual(leaked.length, 0, `${leaked.length} planted values reached the CRM`);
      for (const q of w.filter((x) => /\/contacts(\/\d+)?$/.test(x.path))) {
        const names = Object.keys(q.body.properties);
        assert.ok(names.length && names.every((k) => FIELDS.contact.includes(k)), `${q.method} ${q.path}: ${names}`);
      }
      for (const inp of upserts) {
        const names = Object.keys(inp.properties);
        assert.ok(names.length && names.every((k) => FIELDS.deal.includes(k)), names.join(','));
      }
      assert.deepEqual(w.map((q) => q.path).filter((p) => !/^\/crm\/(objects\/2026-03\/(contacts(\/\d+)?|deals\/batch\/upsert)|associations\/2026-03\/deals\/contacts\/batch\/associate\/default)$/.test(p)), [], 'no other write');
    });
  } finally {
    await hub.close();
  }
});

test('truth: an edit made in the CRM survives a run with no portal change; a portal change writes that field only; nothing from the CRM is written into the workspace', async () => {
  const hub = await fakeHubspot();
  try {
    await withCrmServer({ hub }, async (base, server) => {
      const owner = await connected(base, server, hub);
      const ws = workspace([{ id: 'HRC-1001', contact: 'Ana Example', title: 'Ana Example', type: 'individual', email: 'ana@investor.example', phone: '', onboarding: { status: 'invited', offeringId: 'HRF-1' }, positions: [] }], {
        invitations: [{ id: 'ivt_c1', investorId: 'HRC-1001', offeringId: 'HRF-1', status: 'sent', cents: 2500000 }]
      });
      const v1 = await save(base, owner, 0, ws);
      await server.crm.run(owner.ws);
      const contact = Array.from(hub.contacts.values())[0];
      const deal = Array.from(hub.deals.values())[0];
      contact.properties.firstname = 'Edited';
      deal.properties.amount = '1.00';
      let from = hub.requests.length;
      await server.crm.run(owner.ws);
      assert.deepEqual(writes(hub, from), [], 'no portal change: nothing written');
      assert.equal(contact.properties.firstname, 'Edited');
      assert.equal(deal.properties.amount, '1.00');

      ws.investors[0].contact = 'Anna Example';
      await save(base, owner, v1, ws);
      from = hub.requests.length;
      await server.crm.run(owner.ws);
      const w = writes(hub, from);
      assert.equal(w.length, 1, w.map((q) => `${q.method} ${q.path}`).join('; '));
      assert.deepEqual([w[0].method, w[0].path, w[0].body], ['PATCH', `/crm/objects/2026-03/contacts/${contact.id}`, { properties: { firstname: 'Anna' } }]);
      assert.equal(contact.properties.firstname, 'Anna');
      assert.equal(deal.properties.amount, '1.00', "the CRM's amount edit stays");
      const back = await call(base, 'GET', '/v1/workspace', { cookie: owner.cookie });
      assert.equal(back.status, 200, back.text);
      const got = clone(back.body.ws);
      delete got.team; // the server's own people, added on every read
      assert.deepEqual(got, ws, 'the workspace is what the test last saved');
    });
  } finally {
    await hub.close();
  }
});

test('optout: offering emails turned off through the portal reach the CRM as the property; the CRM setting it back changes nothing in the portal; the all-email unsubscribe is never called', async () => {
  const hub = await fakeHubspot();
  try {
    await withCrmServer({ hub }, async (base, server) => {
      const owner = await connected(base, server, hub);
      const email = 'ana@investor.example';
      await save(
        base,
        owner,
        0,
        workspace([{ id: 'HRC-1001', contact: 'Ana Example', title: 'Ana Example', type: 'individual', email, phone: '', onboarding: { status: 'invited', offeringId: 'HRF-1' }, positions: [] }], {
          invitations: [{ id: 'ivt_c1', investorId: 'HRC-1001', offeringId: 'HRF-1', status: 'sent', cents: 2500000 }]
        })
      );
      await server.crm.run(owner.ws);
      const contact = Array.from(hub.contacts.values())[0];
      assert.equal(contact.properties.portal_offering_emails_off, 'false');
      // The investor's own click, through the portal's unsubscribe route.
      const stop = server.messages.unsubscribeUrl(owner.ws, 'HRC-1001', email, `${ORIGIN}/portal.html`, 'Harbor Ridge Capital');
      const r = await call(base, 'POST', stop.header.slice(ORIGIN.length), { body: {} });
      assert.equal(r.status, 200, r.text);
      assert.equal(server.messages.prefs.offeringOff(owner.ws, email), true);
      let from = hub.requests.length;
      await server.crm.run(owner.ws);
      let w = writes(hub, from);
      assert.equal(w.length, 1, w.map((q) => `${q.method} ${q.path}`).join('; '));
      assert.deepEqual([w[0].method, w[0].path, w[0].body], ['PATCH', `/crm/objects/2026-03/contacts/${contact.id}`, { properties: { portal_offering_emails_off: 'true' } }]);
      // The CRM sets it back: the portal's choice stands and nothing is written.
      contact.properties.portal_offering_emails_off = 'false';
      from = hub.requests.length;
      await server.crm.run(owner.ws);
      w = writes(hub, from);
      assert.deepEqual(w, [], 'nothing written');
      assert.equal(server.messages.prefs.offeringOff(owner.ws, email), true, "the portal's choice is unchanged");
      assert.deepEqual(hub.requests.filter((q) => q.path.includes('communication-preferences')), [], 'the all-email unsubscribe is never called');
    });
  } finally {
    await hub.close();
  }
});
