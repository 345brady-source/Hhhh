// gate: tests 6
// The sync itself, run by hand (plan 17-02; CRM-04, CRM-05, D-05; 17-RESEARCH 1.8, 3.1-3.5): each investor becomes or
// matches one contact by email, each investor's commitment to an offering becomes one deal upserted by its portal
// reference at the mapped stage and associated with the investor's contacts (the co-investor's too), and a second run
// sends nothing. Every call goes to the local stand-in (hubspot-fake.mjs): no real account or key exists here. Every
// password and key is made by the test; full sessions are made by writing the stage and mfaAt of the test's own session
// record. Fixtures use example addresses and never-issued values only. Nothing opened is printed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, createHash } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fakeHubspot, withCrmServer as withCrm } from './hubspot-fake.mjs';
import { openStore } from '../lib/store.mjs';

const ORIGIN = 'http://127.0.0.1';
/** withCrmServer with this server's PUBLIC_URL set to the origin the calls send (as the other server tests do). */
const withCrmServer = (o, fn) => withCrm(Object.assign({}, o, { env: Object.assign({ PUBLIC_URL: ORIGIN }, o.env || {}) }), fn);
const ABC = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const letters = (n) => Array.from(randomBytes(n), (b) => ABC[b % 52]).join('');
const sha = (x) => createHash('sha256').update(x).digest('hex');
const REF = /^[0-9a-f]{24}$/;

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
/** Stand in for 15-04's code step: the session made full and fresh. */
const promote = (server, cookie) => server.store.put('sessions', { id: sha(cookie.split('=')[1]), stage: 'full', mfaAt: new Date().toISOString(), authAt: new Date().toISOString() });
/**
 * An Owner signed up, the stand-in account connected, the default pipeline's suggested map saved with syncing on (stages
 * given in `over` replace the suggested ones): { ws, cookie, map }.
 */
async function connected(base, server, hub, over = {}) {
  const r = await call(base, 'POST', '/v1/auth/signup', { body: { firm: 'Harbor Ridge Capital', name: 'Pat Owner', email: 'pat@harborridge.example', password: letters(16) } });
  assert.equal(r.status, 201, r.text);
  promote(server, r.cookie);
  server.store.put('workspaces', { id: r.body.workspace.id, confirmedAt: new Date().toISOString() });
  const c = await call(base, 'PUT', '/v1/crm/connection', { cookie: r.cookie, body: { key: hub.addKey() } });
  assert.equal(c.status, 200, c.text);
  const p = await call(base, 'GET', '/v1/crm/pipelines', { cookie: r.cookie });
  assert.equal(p.status, 200, p.text);
  const map = Object.assign({}, p.body.suggested.default, over);
  const s = await call(base, 'PUT', '/v1/crm/settings', { cookie: r.cookie, body: { pipelineId: 'default', stages: map, on: true } });
  assert.equal(s.status, 200, s.text);
  return { ws: r.body.workspace.id, cookie: r.cookie, map };
}
/** The console's save (PUT /v1/workspace) as the Owner: the new version. */
async function save(base, owner, version, ws) {
  const r = await call(base, 'PUT', '/v1/workspace', { cookie: owner.cookie, body: { version, ws } });
  assert.equal(r.status, 200, r.text);
  return r.body.version;
}
const OFFERINGS = () => [
  { id: 'HRF-1', name: 'Harbor Ridge Fund I', shortName: 'Fund I', type: 'Fund', structure: { exemption: 'Rule 506(b)' } },
  { id: 'HRF-2', name: 'Harbor Ridge Fund II', shortName: 'Fund II', type: 'Fund', structure: { exemption: 'Rule 506(b)' } }
];
const investor = (id, contact, email, extra = {}) => Object.assign({ id, contact, title: contact, type: 'individual', email, phone: '', onboarding: { status: 'invited', offeringId: 'HRF-1' }, positions: [] }, extra);
const workspace = (investors, invitations, more = {}) => Object.assign({ v: 4, tenant: { id: 'harbor-ridge-capital', name: 'Harbor Ridge Capital', shortName: 'Harbor Ridge' }, offerings: OFFERINGS(), investors, invitations, requests: [], envelopes: [] }, more);
const sent = (id, investorId, offeringId, cents, status = 'sent') => ({ id, investorId, offeringId, status, cents });
/** The stand-in's write requests from index `from` on (anything but a GET). */
const writes = (hub, from = 0) => hub.requests.slice(from).filter((q) => q.method !== 'GET');
const byEmail = (hub, email) => Array.from(hub.contacts.values()).filter((c) => String(c.properties.email || '').trim().toLowerCase() === email);
const dealByName = (hub, name) => Array.from(hub.deals.values()).filter((d) => d.properties.dealname === name);

test('tracer: an invited investor reaches the stand-in as one contact and one deal at the mapped stage, associated; a second run sends nothing', async () => {
  const hub = await fakeHubspot();
  try {
    await withCrmServer({ hub }, async (base, server) => {
      const owner = await connected(base, server, hub);
      await save(base, owner, 0, workspace([investor('HRC-1001', 'Ana Example', 'ana@investor.example', { title: 'Ana Example IRA' })], [sent('ivt_c1', 'HRC-1001', 'HRF-1', 2500000)]));
      const from = hub.requests.length;
      const out = await server.crm.run(owner.ws);
      assert.deepEqual([out.sent, out.failed], [2, 0], JSON.stringify(out));
      assert.equal(hub.contacts.size, 1);
      const contact = Array.from(hub.contacts.values())[0];
      assert.deepEqual(contact.properties, { email: 'ana@investor.example', firstname: 'Ana', lastname: 'Example', portal_offering_emails_off: 'false' });
      assert.equal(hub.deals.size, 1);
      const deal = Array.from(hub.deals.values())[0];
      const { portal_ref: ref, ...rest } = deal.properties;
      assert.match(ref, REF);
      assert.deepEqual(rest, { dealname: 'Fund I · Ana Example IRA', amount: '25000.00', pipeline: 'default', dealstage: 'appointmentscheduled' });
      assert.ok(hub.associations.has(`${deal.id}:${contact.id}`), 'the deal is associated with the contact');
      assert.ok(writes(hub, from).length >= 3, 'a contact, a deal and an association were written');
      const again = hub.requests.length;
      const second = await server.crm.run(owner.ws);
      assert.deepEqual(writes(hub, again), [], 'the second run writes nothing');
      assert.deepEqual([second.sent, second.failed], [0, 0]);
      assert.deepEqual([hub.contacts.size, hub.deals.size, hub.associations.size], [1, 1, 1]);
    });
  } finally {
    await hub.close();
  }
});

test('match: a contact already in the CRM is matched by email (trimmed, any case), linked and only its empty fields filled; an empty phone is never sent', async () => {
  const hub = await fakeHubspot();
  try {
    await withCrmServer({ hub }, async (base, server) => {
      const owner = await connected(base, server, hub);
      hub.contacts.set('990000099001', { id: '990000099001', properties: { email: 'ANA@investor.example', phone: '(212) 555-0101', lastname: 'Kept' } });
      await save(
        base,
        owner,
        0,
        workspace(
          [investor('HRC-1001', 'Ana Example', ' ana@Investor.example '), investor('HRC-1002', 'Cal Example', 'cal@investor.example', { phone: '' })],
          [sent('ivt_c1', 'HRC-1001', 'HRF-1', 2500000), sent('ivt_c2', 'HRC-1002', 'HRF-1', 1000000)]
        )
      );
      const from = hub.requests.length;
      await server.crm.run(owner.ws);
      const posts = writes(hub, from).filter((q) => q.method === 'POST' && q.path === '/crm/objects/2026-03/contacts');
      assert.deepEqual(posts.map((q) => q.body.properties.email), ['cal@investor.example'], 'only the unmatched investor is created');
      assert.equal(byEmail(hub, 'ana@investor.example').length, 1, 'one contact for her address');
      const ana = hub.contacts.get('990000099001');
      assert.equal(ana.properties.firstname, 'Ana', 'the empty first name filled');
      assert.equal(ana.properties.lastname, 'Kept', "the CRM's last name kept");
      assert.equal(ana.properties.phone, '(212) 555-0101', "the CRM's phone kept");
      const patches = writes(hub, from).filter((q) => q.method === 'PATCH' && q.path === '/crm/objects/2026-03/contacts/990000099001');
      assert.equal(patches.length, 1);
      assert.ok(!('lastname' in patches[0].body.properties) && !('email' in patches[0].body.properties), JSON.stringify(Object.keys(patches[0].body.properties)));
      for (const q of writes(hub, from)) assert.ok(!JSON.stringify(q.body).includes('"phone"'), `${q.method} ${q.path} sent a phone`);
      const deal = dealByName(hub, 'Fund I · Ana Example')[0];
      assert.ok(deal && hub.associations.has(`${deal.id}:990000099001`), 'her deal is associated with the matched contact');
    });
  } finally {
    await hub.close();
  }
});

test('conflict: a contact the read missed answers the create with 409; the run links the existing id and the CRM still holds one contact for the address', async () => {
  const hub = await fakeHubspot();
  try {
    await withCrmServer({ hub }, async (base, server) => {
      const owner = await connected(base, server, hub);
      hub.contacts.set('990000099002', { id: '990000099002', properties: { email: 'ana@investor.example' } });
      hub.fail = [{ code: 404, method: 'GET', path: '/crm/objects/2026-03/contacts/' }];
      await save(base, owner, 0, workspace([investor('HRC-1001', 'Ana Example', 'ana@investor.example')], [sent('ivt_c1', 'HRC-1001', 'HRF-1', 2500000)]));
      const from = hub.requests.length;
      const out = await server.crm.run(owner.ws);
      assert.equal(out.failed, 0, JSON.stringify(out));
      const created = writes(hub, from).filter((q) => q.method === 'POST' && q.path === '/crm/objects/2026-03/contacts');
      assert.equal(created.length, 1, 'the create was tried once');
      assert.equal(byEmail(hub, 'ana@investor.example').length, 1, 'still one contact for the address');
      assert.equal(hub.contacts.size, 1);
      const deal = dealByName(hub, 'Fund I · Ana Example')[0];
      assert.ok(deal && hub.associations.has(`${deal.id}:990000099002`), 'the deal is associated with the existing contact');
      const again = hub.requests.length;
      await server.crm.run(owner.ws);
      assert.deepEqual(writes(hub, again), [], 'the link holds: the next run writes nothing');
    });
  } finally {
    await hub.close();
  }
});

test('concurrent: two runs at once and a run after a restart make one contact per email and one deal per reference; the restart run writes nothing', async () => {
  const hub = await fakeHubspot();
  const dir = mkdtempSync(join(tmpdir(), 'crm-sync-'));
  const file = join(dir, 'store.json');
  const env = { DATA_KEY: randomBytes(32).toString('base64') };
  const check = () => {
    const emails = Array.from(hub.contacts.values()).map((c) => c.properties.email).sort();
    assert.deepEqual(emails, ['ana@investor.example', 'cal@investor.example'], 'one contact per email');
    const refs = Array.from(hub.deals.values()).map((d) => d.properties.portal_ref);
    assert.equal(refs.length, 2);
    assert.equal(new Set(refs).size, 2, 'one deal per portal reference');
  };
  try {
    let ws = '';
    const first = openStore(file);
    await withCrmServer({ hub, store: first, env }, async (base, server) => {
      const owner = await connected(base, server, hub);
      ws = owner.ws;
      await save(
        base,
        owner,
        0,
        workspace([investor('HRC-1001', 'Ana Example', 'ana@investor.example'), investor('HRC-1002', 'Cal Example', 'cal@investor.example')], [sent('ivt_c1', 'HRC-1001', 'HRF-1', 2500000), sent('ivt_c2', 'HRC-1002', 'HRF-1', 1000000)])
      );
      const [a, b] = await Promise.all([server.crm.run(ws), server.crm.run(ws)]);
      assert.equal(a.failed + b.failed, 0);
      check();
    });
    first.close();
    const second = openStore(file);
    await withCrmServer({ hub, store: second, env }, async (base, server) => {
      const from = hub.requests.length;
      const out = await server.crm.run(ws);
      assert.deepEqual(writes(hub, from), [], 'the run after the restart writes nothing');
      assert.deepEqual([out.sent, out.failed], [0, 0]);
      check();
    });
    second.close();
  } finally {
    await hub.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test('deal: two offerings make two deals with their own references, both associated; an unmapped stage sends no dealstage; a funded request moves only the stage and the amount', async () => {
  const hub = await fakeHubspot();
  try {
    await withCrmServer({ hub }, async (base, server) => {
      const owner = await connected(base, server, hub, { started: '' });
      const inv = investor('HRC-1001', 'Ana Example', 'ana@investor.example');
      const ws = workspace([inv], [sent('ivt_c1', 'HRC-1001', 'HRF-1', 2500000), sent('ivt_c2', 'HRC-1001', 'HRF-2', 1000000, 'in_progress')]);
      const v1 = await save(base, owner, 0, ws);
      await server.crm.run(owner.ws);
      assert.equal(hub.contacts.size, 1);
      const contact = Array.from(hub.contacts.values())[0];
      const one = dealByName(hub, 'Fund I · Ana Example')[0];
      const two = dealByName(hub, 'Fund II · Ana Example')[0];
      assert.ok(one && two, 'two deals');
      assert.match(one.properties.portal_ref, REF);
      assert.match(two.properties.portal_ref, REF);
      assert.notEqual(one.properties.portal_ref, two.properties.portal_ref);
      assert.ok(hub.associations.has(`${one.id}:${contact.id}`) && hub.associations.has(`${two.id}:${contact.id}`), 'both associated with her contact');
      assert.equal(one.properties.dealstage, 'appointmentscheduled');
      assert.ok(!('dealstage' in two.properties), "the unmapped 'started' stage sends no dealstage");

      ws.requests = [{ id: 'req_1', type: 'subscription', investorId: 'HRC-1001', offeringId: 'HRF-1', cents: 3000000, status: 'funded' }];
      await save(base, owner, v1, ws);
      const from = hub.requests.length;
      await server.crm.run(owner.ws);
      const w = writes(hub, from);
      assert.equal(w.length, 1, w.map((q) => `${q.method} ${q.path}`).join('; '));
      assert.equal(w[0].path, '/crm/objects/2026-03/deals/batch/upsert');
      assert.equal(w[0].body.inputs.length, 1);
      assert.deepEqual([w[0].body.inputs[0].idProperty, w[0].body.inputs[0].id], ['portal_ref', one.properties.portal_ref]);
      assert.deepEqual(w[0].body.inputs[0].properties, { amount: '30000.00', dealstage: 'closedwon' }, 'the stage and the new amount only');
      assert.equal(hub.deals.get(one.id).properties.dealstage, 'closedwon');
      assert.equal(hub.deals.size, 2);
    });
  } finally {
    await hub.close();
  }
});

test('coinvestors: a co-investor with an email is a contact of its own on the same deal; a joint holder without an email is not sent; one address on two investor records is one contact', async () => {
  const hub = await fakeHubspot();
  try {
    await withCrmServer({ hub }, async (base, server) => {
      const owner = await connected(base, server, hub);
      const ana = investor('HRC-1001', 'Ana Example', 'ana@investor.example', {
        type: 'joint',
        coInvestor: { first: 'Ben', last: 'Example', name: 'Ben Example', email: 'ben@investor.example', added: '2026-11-01T00:00:00.000Z' },
        holders: [{ first: 'Jo', last: 'Holder' }]
      });
      const ben = investor('HRC-1002', 'Ben Example', 'ben@investor.example');
      await save(base, owner, 0, workspace([ana, ben], [sent('ivt_c1', 'HRC-1001', 'HRF-1', 2500000), sent('ivt_c2', 'HRC-1002', 'HRF-2', 1000000)]));
      const from = hub.requests.length;
      await server.crm.run(owner.ws);
      const emails = Array.from(hub.contacts.values()).map((c) => c.properties.email).sort();
      assert.deepEqual(emails, ['ana@investor.example', 'ben@investor.example'], 'two contacts: Ana and Ben, one for his address');
      const benContact = byEmail(hub, 'ben@investor.example')[0];
      assert.deepEqual([benContact.properties.firstname, benContact.properties.lastname], ['Ben', 'Example']);
      for (const q of writes(hub, from)) assert.ok(!/Jo|Holder/.test(JSON.stringify(q.body)), 'the joint holder is not sent');
      const anaContact = byEmail(hub, 'ana@investor.example')[0];
      const anaDeal = dealByName(hub, 'Fund I · Ana Example')[0];
      assert.ok(hub.associations.has(`${anaDeal.id}:${anaContact.id}`) && hub.associations.has(`${anaDeal.id}:${benContact.id}`), "Ana's deal is associated with both");
      const benDeal = dealByName(hub, 'Fund II · Ben Example')[0];
      assert.ok(benDeal && hub.associations.has(`${benDeal.id}:${benContact.id}`), "the second record's deal is on the same contact");
      assert.equal(hub.contacts.size, 2);
    });
  } finally {
    await hub.close();
  }
});
