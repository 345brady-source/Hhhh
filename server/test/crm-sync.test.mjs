// gate: tests 15
// The sync itself, run by hand (plan 17-02; CRM-04, CRM-05, D-05; 17-RESEARCH 1.8, 3.1-3.5): each investor becomes or
// matches one contact by email, each investor's commitment to an offering becomes one deal upserted by its portal
// reference at the mapped stage and associated with the investor's contacts (the co-investor's too), and a second run
// sends nothing. Every call goes to the local stand-in (hubspot-fake.mjs): no real account or key exists here. Every
// password and key is made by the test; full sessions are made by writing the stage and mfaAt of the test's own session
// record. Fixtures use example addresses and never-issued values only. Nothing opened is printed.
// Plan 17-03 (CRM-03, CRM-06, CRM-10, CRM-11; 17-RESEARCH 3.1, 3.5, 3.7): the runs start on their own (a console save, a
// server invitation's change, the hourly timer, POST /v1/crm/sync) only after syncing is started; stages never move
// backwards except to the Cancelled mapping; retry-class failures wait with backoff, a revoked key or a missing scope
// stops the runs with a sentence; every write attempt leaves one sync log entry with its person part sealed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, createHash } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fakeHubspot, withCrmServer as withCrm } from './hubspot-fake.mjs';
import { openStore } from '../lib/store.mjs';
import { REFUSALS } from '../lib/roles.mjs';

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
 * given in `over` replace the suggested ones; `on` false saves it with syncing off; `who` { firm, email, account } for
 * another firm): { ws, cookie, map, key }.
 */
async function connected(base, server, hub, over = {}, on = true, who = {}) {
  const r = await call(base, 'POST', '/v1/auth/signup', { body: { firm: who.firm || 'Harbor Ridge Capital', name: 'Pat Owner', email: who.email || 'pat@harborridge.example', password: letters(16) } });
  assert.equal(r.status, 201, r.text);
  promote(server, r.cookie);
  server.store.put('workspaces', { id: r.body.workspace.id, confirmedAt: new Date().toISOString() });
  const key = hub.addKey(who.account ? { account: who.account } : {});
  const c = await call(base, 'PUT', '/v1/crm/connection', { cookie: r.cookie, body: { key } });
  assert.equal(c.status, 200, c.text);
  const p = await call(base, 'GET', '/v1/crm/pipelines', { cookie: r.cookie });
  assert.equal(p.status, 200, p.text);
  const map = Object.assign({}, p.body.suggested.default, over);
  const s = await call(base, 'PUT', '/v1/crm/settings', { cookie: r.cookie, body: { pipelineId: 'default', stages: map, on } });
  assert.equal(s.status, 200, s.text);
  return { ws: r.body.workspace.id, cookie: r.cookie, map, key };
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
      // Plan 17-03: a linked deal is changed by its CRM id (a deal deleted in the CRM answers 404 and is not made again).
      assert.deepEqual([w[0].method, w[0].path], ['PATCH', `/crm/objects/2026-03/deals/${one.id}`]);
      assert.deepEqual(w[0].body.properties, { amount: '30000.00', dealstage: 'closedwon' }, 'the stage and the new amount only');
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

/* ---------- Plan 17-03: the runs on their own, backoff, the stop, the sync log ---------- */
const API = `api-token-${randomBytes(12).toString('hex')}`;
const FAST = { touchMs: 50, timeoutMs: 300 };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** Polls fn every 20 ms until it is true; fails with `what` after `ms`. */
async function waitFor(fn, what, ms = 2000) {
  const until = Date.now() + ms;
  while (Date.now() < until) {
    if (fn()) return;
    await sleep(20);
  }
  assert.fail(`not within ${ms} ms: ${what}`);
}
/** The stand-in's requests to its contacts and deals (anything under /crm/objects/) from index `from` on. */
const objects = (hub, from = 0) => hub.requests.slice(from).filter((q) => q.path.startsWith('/crm/objects/'));
const dealWrites = (hub, from = 0) => writes(hub, from).filter((q) => q.path.startsWith('/crm/objects/2026-03/deals'));
const pdf = (marker) => Buffer.from(`%PDF-1.4\n% ${marker}\n1 0 obj << >> endobj\ntrailer << >>\n%%EOF\n`);
/** A server invitation for Ana and Fund I, made with the shared API token (as invitations-status.test.mjs does). */
async function serverInvite(base, ws) {
  const res = await fetch(`${base}/v1/invitations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${API}` },
    body: JSON.stringify({
      workspace: ws,
      sendEmail: false,
      portalUrl: 'https://portal.example/diy.html?tenant=harbor',
      firm: { name: 'Harbor Ridge Capital', shortName: 'Harbor Ridge', legalName: 'Harbor Ridge Capital Management LLC', supportTeam: 'Investor Relations', supportEmail: 'ir@harborridge.example', colors: { primary: '#123456', accent: '#1F7A8C' }, portalName: 'Harbor Ridge Investor Portal', onboarding: { accreditation: false } },
      investor: { id: 'HRC-1001', contact: 'Ana Example', title: 'Ana Example', type: 'individual', email: 'ana@investor.example' },
      offering: { id: 'HRF-1', name: 'Harbor Ridge Fund I', shortName: 'Fund I', type: 'Fund', minimum: 50000, exemption: 'Rule 506(b)', classes: [{ id: 'A', name: 'Class A Interests' }], currency: 'USD', documents: [] },
      invitation: { cents: 2500000, cls: '', note: '', expiresAt: new Date(Date.now() + 30 * 864e5).toISOString() },
      verification: { connections: [], use: {}, rules: { accreditationFor: '506c' } },
      esign: { template: { title: 'Subscription agreement', roles: ['investor', 'countersigner'], fields: [], pages: 1, pageSizes: [[612, 792]], sha256: 'abc' }, pdf: pdf('TEMPLATE').toString('base64') }
    })
  });
  const text = await res.text();
  assert.equal(res.status, 200, text);
  return JSON.parse(text);
}
/** The investor's page reports a step: the invitation's status becomes in_progress. */
async function progress(base, token) {
  const res = await fetch(`${base}/v1/invite/progress`, { method: 'PUT', headers: { 'Content-Type': 'application/json', 'X-Invite-Token': token }, body: JSON.stringify({ stepKey: 'identity', stepLabel: 'Identity', stepIndex: 1, stepCount: 5 }) });
  assert.equal(res.status, 200, await res.text());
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
const crmlog = (server, ws) => server.store.list('crmlog').filter((e) => e.workspace === ws);
const ANA = () => investor('HRC-1001', 'Ana Example', 'ana@investor.example');
const CAL = (extra = {}) => investor('HRC-1002', 'Cal Example', 'cal@investor.example', extra);

test('start: with syncing off, a save, a server invitation change and POST /v1/crm/sync send nothing; once started, a save makes the contact and the deal on its own', async () => {
  const hub = await fakeHubspot();
  try {
    await withCrmServer({ hub, crm: FAST, env: { API_TOKEN: API } }, async (base, server) => {
      const owner = await connected(base, server, hub, {}, false);
      const from = hub.requests.length;
      const ws = workspace([ANA()], [sent('ivt_c1', 'HRC-1001', 'HRF-1', 2500000)]);
      const v1 = await save(base, owner, 0, ws);
      const inv = await serverInvite(base, owner.ws);
      await progress(base, inv.token);
      const s = await call(base, 'POST', '/v1/crm/sync', { cookie: owner.cookie, body: {} });
      assert.equal(s.status, 202, s.text);
      assert.deepEqual(s.body, { queued: true });
      await sleep(400);
      assert.deepEqual(objects(hub, from), [], 'nothing reaches contacts or deals before Start syncing');
      const on = await call(base, 'PUT', '/v1/crm/settings', { cookie: owner.cookie, body: { pipelineId: 'default', stages: owner.map, on: true } });
      assert.equal(on.status, 200, on.text);
      ws.invitations[0].cents = 2600000; // a save that changes the workspace (an unchanged one is not stored again)
      await save(base, owner, v1, ws);
      await waitFor(() => hub.contacts.size === 1 && hub.deals.size === 1, 'the contact and the deal');
    });
  } finally {
    await hub.close();
  }
});

test('triggers: a save makes the deal within 2 s with no direct run; three quick saves make one run; a server invitation change moves the deal to started; the hourly function touches every connected workspace', async () => {
  const hub = await fakeHubspot();
  try {
    await withCrmServer({ hub, crm: { touchMs: 250, timeoutMs: 300 }, env: { API_TOKEN: API } }, async (base, server) => {
      const owner = await connected(base, server, hub);
      const ws = workspace([ANA()], [sent('ivt_c1', 'HRC-1001', 'HRF-1', 2500000)]);
      let v = await save(base, owner, 0, ws);
      await waitFor(() => dealByName(hub, 'Fund I · Ana Example').length === 1, 'the deal from a save');
      const deal = dealByName(hub, 'Fund I · Ana Example')[0];
      assert.equal(deal.properties.dealstage, owner.map.invited);
      await sleep(400);
      const from = hub.requests.length;
      for (const cents of [2600000, 2700000, 2800000]) {
        ws.invitations[0].cents = cents;
        v = await save(base, owner, v, ws);
      }
      await waitFor(() => hub.deals.get(deal.id).properties.amount === '28000.00', 'the last amount');
      await sleep(500);
      assert.equal(dealWrites(hub, from).length, 1, 'three saves inside touchMs make one run');
      const inv = await serverInvite(base, owner.ws);
      await progress(base, inv.token);
      await waitFor(() => hub.deals.get(deal.id).properties.dealstage === owner.map.started, 'the server invitation moves the deal to started');
      // The hourly function: syncing turned off and on again (settings make no run); the hourly touch sends Cal.
      await call(base, 'PUT', '/v1/crm/settings', { cookie: owner.cookie, body: { pipelineId: 'default', stages: owner.map, on: false } });
      ws.investors.push(CAL());
      ws.invitations.push(sent('ivt_c2', 'HRC-1002', 'HRF-1', 1000000));
      await save(base, owner, v, ws);
      await sleep(400); // the save's run (syncing off) has passed
      await call(base, 'PUT', '/v1/crm/settings', { cookie: owner.cookie, body: { pipelineId: 'default', stages: owner.map, on: true } });
      await sleep(400);
      assert.equal(byEmail(hub, 'cal@investor.example').length, 0, 'not sent before the hourly touch');
      server.crm.hourly();
      await waitFor(() => byEmail(hub, 'cal@investor.example').length === 1 && dealByName(hub, 'Fund I · Cal Example').length === 1, 'the hourly touch sends Cal');
    });
  } finally {
    await hub.close();
  }
});

test('backwards: a deal at signed is not moved back to started; an unmapped stage writes no dealstage; a removed investor moves the deal to the Cancelled mapping once; nothing is ever deleted', async () => {
  const hub = await fakeHubspot();
  try {
    await withCrmServer({ hub }, async (base, server) => {
      const owner = await connected(base, server, hub);
      // Fund I under Rule 506(c): a signed agreement without verified accreditation reads 'signed'.
      const offerings = OFFERINGS();
      offerings[0].structure.exemption = 'Rule 506(c)';
      const ws = workspace([ANA()], [sent('ivt_c1', 'HRC-1001', 'HRF-1', 2500000)], {
        offerings,
        requests: [{ id: 'req_1', type: 'subscription', investorId: 'HRC-1001', offeringId: 'HRF-1', cents: 2500000, status: 'pending', envelopeId: 'env_1' }],
        envelopes: [{ id: 'env_1', status: 'completed', signers: [] }]
      });
      let v = await save(base, owner, 0, ws);
      await server.crm.run(owner.ws);
      const deal = dealByName(hub, 'Fund I · Ana Example')[0];
      assert.equal(deal.properties.dealstage, owner.map.signed);
      // The console data changed so the computed stage reads 'started': no dealstage write.
      ws.envelopes[0].status = 'sent';
      ws.invitations[0].status = 'in_progress';
      v = await save(base, owner, v, ws);
      let from = hub.requests.length;
      await server.crm.run(owner.ws);
      assert.ok(!dealWrites(hub, from).some((q) => JSON.stringify(q.body).includes('dealstage')), 'no dealstage write backwards');
      assert.equal(hub.deals.get(deal.id).properties.dealstage, owner.map.signed);
      // 'started' unmapped, then reached by another investor: no dealstage.
      const s = await call(base, 'PUT', '/v1/crm/settings', { cookie: owner.cookie, body: { pipelineId: 'default', stages: Object.assign({}, owner.map, { started: '' }), on: true } });
      assert.equal(s.status, 200, s.text);
      ws.investors.push(CAL());
      ws.invitations.push(sent('ivt_c2', 'HRC-1002', 'HRF-1', 1000000, 'in_progress'));
      v = await save(base, owner, v, ws);
      await server.crm.run(owner.ws);
      const cal = dealByName(hub, 'Fund I · Cal Example')[0];
      assert.ok(cal && !('dealstage' in cal.properties), 'the unmapped started stage writes no dealstage');
      // Ana removed from the workspace: one write with the cancelled mapping.
      ws.investors = ws.investors.filter((i) => i.id !== 'HRC-1001');
      ws.invitations = ws.invitations.filter((i) => i.investorId !== 'HRC-1001');
      ws.requests = [];
      ws.envelopes = [];
      v = await save(base, owner, v, ws);
      from = hub.requests.length;
      await server.crm.run(owner.ws);
      const w = dealWrites(hub, from);
      assert.equal(w.length, 1, w.map((q) => `${q.method} ${q.path}`).join('; '));
      assert.deepEqual(w[0].body.properties || w[0].body.inputs[0].properties, { dealstage: owner.map.cancelled });
      assert.equal(hub.deals.get(deal.id).properties.dealstage, owner.map.cancelled);
      from = hub.requests.length;
      await server.crm.run(owner.ws);
      assert.deepEqual(dealWrites(hub, from), [], 'the cancelled move is made once');
      assert.ok(!hub.requests.some((q) => q.method === 'DELETE'), 'no DELETE ever reaches the CRM');
      assert.equal(hub.deals.size, 2);
    });
  } finally {
    await hub.close();
  }
});

test('retry: 429 waits at least Retry-After and logs one waiting entry; 503 backs off 30 s, 2 min, 10 min; a reset and a hang wait; a contact stored before a timeout is linked, not made twice', async () => {
  const hub = await fakeHubspot();
  try {
    await withCrmServer({ hub, crm: FAST }, async (base, server) => {
      const owner = await connected(base, server, hub);
      const ws = workspace([ANA()], [sent('ivt_c1', 'HRC-1001', 'HRF-1', 2500000)]);
      let v = await save(base, owner, 0, ws);
      hub.fail = [{ code: 429, method: 'POST', path: '/crm/objects/2026-03/deals/batch/upsert', retryAfter: 2 }];
      let out = await server.crm.run(owner.ws);
      assert.equal(out.waiting, 1, JSON.stringify(out));
      assert.ok(out.retryInMs >= 2000, JSON.stringify(out));
      const waiting = crmlog(server, owner.ws).filter((e) => e.status === 'waiting');
      assert.equal(waiting.length, 1);
      assert.equal(waiting[0].httpStatus, 429);
      out = await server.crm.run(owner.ws);
      assert.equal(out.waiting, 0, JSON.stringify(out));
      assert.equal(hub.deals.size, 1, 'the next run sends it');
      // 503 three times, then success.
      ws.invitations[0].cents = 2600000;
      v = await save(base, owner, v, ws);
      hub.fail = [{ code: 503, path: '/crm/objects/2026-03/deals', times: 3 }];
      const steps = [];
      for (let i = 0; i < 3; i++) steps.push((await server.crm.run(owner.ws)).retryInMs);
      assert.deepEqual(steps, [30000, 120000, 600000]);
      out = await server.crm.run(owner.ws);
      assert.deepEqual([out.waiting, out.failed], [0, 0], JSON.stringify(out));
      assert.equal(Array.from(hub.deals.values())[0].properties.amount, '26000.00');
      // A reset and a hang end as waiting.
      for (const code of ['reset', 'hang']) {
        ws.invitations[0].cents += 100000;
        v = await save(base, owner, v, ws);
        hub.fail = [{ code, path: '/crm/objects/2026-03/deals' }];
        out = await server.crm.run(owner.ws);
        assert.equal(out.waiting, 1, `${code}: ${JSON.stringify(out)}`);
        out = await server.crm.run(owner.ws);
        assert.equal(out.waiting, 0, `${code} then: ${JSON.stringify(out)}`);
      }
      // The contact is stored, then the reply hangs past the timeout: the next run links it.
      ws.investors.push(CAL());
      ws.invitations.push(sent('ivt_c2', 'HRC-1002', 'HRF-1', 1000000));
      v = await save(base, owner, v, ws);
      hub.fail = [{ code: 'hang', afterStore: true, method: 'POST', path: '/crm/objects/2026-03/contacts' }];
      out = await server.crm.run(owner.ws);
      assert.equal(out.waiting, 1, JSON.stringify(out));
      out = await server.crm.run(owner.ws);
      assert.deepEqual([out.waiting, out.failed], [0, 0], JSON.stringify(out));
      assert.equal(byEmail(hub, 'cal@investor.example').length, 1, 'one contact for his address');
      const cal = byEmail(hub, 'cal@investor.example')[0];
      const deal = dealByName(hub, 'Fund I · Cal Example')[0];
      assert.ok(deal && hub.associations.has(`${deal.id}:${cal.id}`));
    });
  } finally {
    await hub.close();
  }
});

test('stop: a revoked key sets needs attention with a sentence and stops the runs, the key kept sealed; a new key starts them again; a missing deals scope stops them the same way', async () => {
  const hub = await fakeHubspot();
  try {
    await withCrmServer({ hub, crm: FAST }, async (base, server) => {
      const owner = await connected(base, server, hub);
      await save(base, owner, 0, workspace([ANA()], [sent('ivt_c1', 'HRC-1001', 'HRF-1', 2500000)]));
      hub.keys.delete(owner.key);
      let out = await server.crm.run(owner.ws);
      let view = (await call(base, 'GET', '/v1/crm', { cookie: owner.cookie })).body;
      assert.equal(view.status, 'needs_attention');
      assert.equal(view.detail, 'Your CRM no longer accepts this access key. Paste a new key.');
      const from = hub.requests.length;
      out = await server.crm.run(owner.ws);
      assert.equal(out.skipped, 'attention', JSON.stringify(out));
      assert.equal(hub.requests.length, from, 'no request while it needs attention');
      const rec = server.store.get('crm', owner.ws);
      assert.ok(rec.key, 'the key is kept');
      assert.ok(!JSON.stringify(rec).includes(owner.key.slice(-12)), 'the key is kept sealed');
      const key2 = hub.addKey();
      const c = await call(base, 'PUT', '/v1/crm/connection', { cookie: owner.cookie, body: { key: key2 } });
      assert.equal(c.status, 200, c.text);
      assert.deepEqual([c.body.status, c.body.detail], ['ok', '']);
      out = await server.crm.run(owner.ws);
      assert.equal(out.sent, 2, JSON.stringify(out));
      assert.equal(hub.deals.size, 1);
      // The deals write scope taken away: the next deal write stops the runs with the scope's sentence.
      const s = await call(base, 'PUT', '/v1/workspace', { cookie: owner.cookie, body: { version: 1, ws: workspace([ANA(), CAL()], [sent('ivt_c1', 'HRC-1001', 'HRF-1', 2500000), sent('ivt_c2', 'HRC-1002', 'HRF-1', 1000000)]) } });
      assert.equal(s.status, 200, s.text);
      hub.keys.get(key2).scopes = hub.keys.get(key2).scopes.filter((x) => x !== 'crm.objects.deals.write');
      await server.crm.run(owner.ws);
      view = (await call(base, 'GET', '/v1/crm', { cookie: owner.cookie })).body;
      assert.equal(view.status, 'needs_attention');
      assert.equal(view.detail, 'Your key is missing permission to change deals. Add it in HubSpot and paste the key again.');
      const again = hub.requests.length;
      assert.equal((await server.crm.run(owner.ws)).skipped, 'attention');
      assert.equal(hub.requests.length, again);
    });
  } finally {
    await hub.close();
  }
});

test('log: one sealed entry per write with field names only; the Owner and Staff read it, the Accountant cannot; old entries go after CRM_LOG_DAYS; a validation refusal logs its sentence and never the CRM text', async () => {
  const hub = await fakeHubspot();
  try {
    await withCrmServer({ hub, crm: FAST, env: { CRM_LOG_DAYS: '1' } }, async (base, server) => {
      const owner = await connected(base, server, hub);
      const ws = workspace([ANA()], [sent('ivt_c1', 'HRC-1001', 'HRF-1', 2500000)]);
      let v = await save(base, owner, 0, ws);
      await server.crm.run(owner.ws);
      const entries = crmlog(server, owner.ws);
      assert.equal(entries.length, 2, JSON.stringify(entries.map((e) => [e.kind, e.action])));
      assert.deepEqual(entries.map((e) => [e.kind, e.action, e.status]).sort(), [['contact', 'create', 'sent'], ['deal', 'create', 'sent']]);
      for (const e of entries) {
        assert.match(e.id, /^cl_[0-9a-f]{16}$/);
        assert.ok(Array.isArray(e.fields) && e.fields.length && e.fields.every((f) => /^[a-z_]+$/.test(f)), JSON.stringify(e.fields));
        assert.ok(Number.isInteger(e.httpStatus) && e.httpStatus >= 200 && e.httpStatus < 300, String(e.httpStatus));
      }
      const text = JSON.stringify(server.store.data());
      assert.ok(!text.includes('ana@investor.example'), 'the email is stored only sealed');
      assert.ok(!text.includes(owner.key.slice(8, 20)) && !text.includes(owner.key.slice(-8)), 'no part of the key');
      const read = await call(base, 'GET', '/v1/crm/log', { cookie: owner.cookie });
      assert.equal(read.status, 200, read.text);
      assert.equal(read.body.entries.length, 2);
      const c = read.body.entries.find((e) => e.kind === 'contact');
      assert.deepEqual(c.person, { name: 'Ana Example', email: 'ana@investor.example' });
      const staff = await member(base, server, owner.ws, 'team');
      assert.equal((await call(base, 'GET', '/v1/crm/log', { cookie: staff.cookie })).status, 200);
      const acct = await member(base, server, owner.ws, 'accountant');
      const no = await call(base, 'GET', '/v1/crm/log', { cookie: acct.cookie });
      assert.equal(no.status, 403, no.text);
      assert.equal(no.body.error, REFUSALS.personal);
      // Retention: an entry dated two days earlier is gone after the hourly run.
      server.store.put('crmlog', { id: entries[0].id, at: new Date(Date.now() - 2 * 864e5).toISOString() });
      server.crm.hourly();
      assert.equal(server.store.get('crmlog', entries[0].id), null);
      assert.ok(server.store.get('crmlog', entries[1].id), 'a newer entry stays');
      // A validation refusal on a deal create.
      hub.validation.deals = ['region'];
      ws.investors.push(CAL());
      ws.invitations.push(sent('ivt_c2', 'HRC-1002', 'HRF-1', 1000000));
      v = await save(base, owner, v, ws);
      const out = await server.crm.run(owner.ws);
      assert.equal(out.failed, 1, JSON.stringify(out));
      const failed = crmlog(server, owner.ws).filter((e) => e.status === 'failed');
      assert.equal(failed.length, 1);
      assert.equal(failed[0].sentence, 'Your CRM requires a field this connection does not send: region.');
      assert.equal(failed[0].httpStatus, 400);
      assert.ok(!JSON.stringify(server.store.data()).includes('Property values were not valid'), 'no reply text of the CRM is stored');
    });
  } finally {
    await hub.close();
  }
});

test('emailchange: an email changed to one another CRM contact holds is refused once with a sentence; the link, the snapshot and both contacts stay; no second PATCH until the email changes again', async () => {
  const hub = await fakeHubspot();
  try {
    await withCrmServer({ hub, crm: FAST }, async (base, server) => {
      const owner = await connected(base, server, hub);
      const ws = workspace([ANA()], [sent('ivt_c1', 'HRC-1001', 'HRF-1', 2500000)]);
      let v = await save(base, owner, 0, ws);
      await server.crm.run(owner.ws);
      const ana = byEmail(hub, 'ana@investor.example')[0];
      hub.contacts.set('990000099003', { id: '990000099003', properties: { email: 'other@investor.example', firstname: 'Other' } });
      const linkBefore = server.store.list('crmlinks').find((l) => l.workspace === owner.ws && l.key === 'c:HRC-1001');
      ws.investors[0].email = 'other@investor.example';
      v = await save(base, owner, v, ws);
      hub.fail = [{ code: 409, method: 'PATCH', path: `/crm/objects/2026-03/contacts/${ana.id}` }];
      let from = hub.requests.length;
      await server.crm.run(owner.ws);
      assert.equal(writes(hub, from).filter((q) => q.method === 'PATCH').length, 1);
      const failed = crmlog(server, owner.ws).filter((e) => e.status === 'failed');
      assert.equal(failed.length, 1);
      assert.equal(failed[0].sentence, 'Another contact in your CRM already has this address.');
      const linkAfter = server.store.list('crmlinks').find((l) => l.workspace === owner.ws && l.key === 'c:HRC-1001');
      assert.deepEqual([linkAfter.remoteId, linkAfter.sent], [linkBefore.remoteId, linkBefore.sent], 'the link and its snapshot stay');
      assert.equal(hub.contacts.get(ana.id).properties.email, 'ana@investor.example');
      assert.equal(hub.contacts.get('990000099003').properties.email, 'other@investor.example');
      assert.equal(hub.contacts.size, 2);
      from = hub.requests.length;
      await server.crm.run(owner.ws);
      assert.deepEqual(writes(hub, from), [], 'no merge, re-link or second PATCH');
      ws.investors[0].email = 'ana.new@investor.example';
      v = await save(base, owner, v, ws);
      from = hub.requests.length;
      await server.crm.run(owner.ws);
      assert.equal(writes(hub, from).filter((q) => q.method === 'PATCH' && q.path === `/crm/objects/2026-03/contacts/${ana.id}`).length, 1, 'a new email is sent again');
      assert.equal(hub.contacts.get(ana.id).properties.email, 'ana.new@investor.example');
    });
  } finally {
    await hub.close();
  }
});

test('removed: a contact and a deal deleted in the CRM are marked removed on the next change and never made again; the Owner links the deal again; Staff, an unknown key and another firm cannot', async () => {
  const hub = await fakeHubspot();
  try {
    await withCrmServer({ hub, crm: FAST }, async (base, server) => {
      const owner = await connected(base, server, hub);
      const ws = workspace([ANA()], [sent('ivt_c1', 'HRC-1001', 'HRF-1', 2500000)]);
      let v = await save(base, owner, 0, ws);
      await server.crm.run(owner.ws);
      const contact = byEmail(hub, 'ana@investor.example')[0];
      const deal = dealByName(hub, 'Fund I · Ana Example')[0];
      hub.deals.delete(deal.id);
      hub.contacts.delete(contact.id);
      ws.investors[0].contact = 'Ana Sample';
      ws.investors[0].title = 'Ana Sample';
      v = await save(base, owner, v, ws);
      const out = await server.crm.run(owner.ws);
      assert.equal(out.removed, 2, JSON.stringify(out));
      const links = server.store.list('crmlinks').filter((l) => l.workspace === owner.ws);
      assert.deepEqual(links.map((l) => [l.key, l.removed]).sort(), [['c:HRC-1001', true], ['d:HRC-1001:HRF-1', true]]);
      assert.equal(crmlog(server, owner.ws).filter((e) => e.status === 'removed').length, 2);
      ws.investors[0].phone = '(212) 555-0101';
      v = await save(base, owner, v, ws);
      const from = hub.requests.length;
      await server.crm.run(owner.ws);
      assert.deepEqual(objects(hub, from), [], 'no request for a removed record');
      assert.deepEqual([hub.contacts.size, hub.deals.size], [0, 0], 'nothing made again');
      // Staff cannot link again; an unknown key is refused; another firm cannot name this firm's record.
      const staff = await member(base, server, owner.ws, 'team');
      const st = await call(base, 'POST', '/v1/crm/sync', { cookie: staff.cookie, body: { relink: 'd:HRC-1001:HRF-1' } });
      assert.equal(st.status, 403, st.text);
      assert.equal(st.body.error, REFUSALS.configure);
      const nope = await call(base, 'POST', '/v1/crm/sync', { cookie: owner.cookie, body: { relink: 'nope' } });
      assert.equal(nope.status, 400, nope.text);
      assert.equal(nope.body.error, 'Choose a record from the sync log.');
      const before = server.store.list('crmlinks').find((l) => l.workspace === owner.ws && l.key === 'd:HRC-1001:HRF-1');
      const other = await connected(base, server, hub, {}, true, { firm: 'Cedar Point Partners', email: 'lee@cedarpoint.example', account: { id: '990002' } });
      const w3 = await call(base, 'POST', '/v1/crm/sync', { cookie: other.cookie, body: { relink: 'd:HRC-1001:HRF-1' } });
      assert.equal(w3.status, 400, w3.text);
      assert.equal(w3.body.error, 'Choose a record from the sync log.');
      const after = server.store.list('crmlinks').find((l) => l.workspace === owner.ws && l.key === 'd:HRC-1001:HRF-1');
      assert.deepEqual([after.removed, after.remoteId], [true, before.remoteId], "firm A's link is unchanged");
      // The Owner links the deal again: the next run upserts a new deal.
      const ok = await call(base, 'POST', '/v1/crm/sync', { cookie: owner.cookie, body: { relink: 'd:HRC-1001:HRF-1' } });
      assert.equal(ok.status, 202, ok.text);
      await server.crm.run(owner.ws);
      assert.equal(dealByName(hub, 'Fund I · Ana Sample').length, 1, 'a new deal');
      assert.equal(hub.contacts.size, 0, 'the removed contact stays removed');
      const changes = (await call(base, 'GET', '/v1/audit', { cookie: owner.cookie })).body.entries;
      assert.ok(changes.some((e) => e.action === 'CRM record linked again' && e.detail === 'd:HRC-1001:HRF-1'), 'the change log');
    });
  } finally {
    await hub.close();
  }
});

test('forget: refused while connected; the same account reconnected reuses its links, another account starts fresh; disconnect then forget deletes every CRM record of the firm; closing and purging a portal deletes them too, another firm’s stay', async () => {
  const hub = await fakeHubspot();
  try {
    await withCrmServer({ hub, crm: FAST }, async (base, server) => {
      const owner = await connected(base, server, hub);
      const ws = workspace([ANA()], [sent('ivt_c1', 'HRC-1001', 'HRF-1', 2500000)]);
      await save(base, owner, 0, ws);
      await server.crm.run(owner.ws);
      const no = await call(base, 'POST', '/v1/crm/forget', { cookie: owner.cookie, body: {} });
      assert.equal(no.status, 409, no.text);
      assert.equal(no.body.error, 'Disconnect your CRM first.');
      const on = (cookie) => call(base, 'PUT', '/v1/crm/settings', { cookie, body: { pipelineId: 'default', stages: owner.map, on: true } });
      // The same account again: the links are reused, nothing is made.
      assert.equal((await call(base, 'DELETE', '/v1/crm/connection', { cookie: owner.cookie, body: {} })).status, 200);
      assert.equal((await call(base, 'PUT', '/v1/crm/connection', { cookie: owner.cookie, body: { key: hub.addKey() } })).status, 200);
      assert.equal((await on(owner.cookie)).status, 200);
      let from = hub.requests.length;
      let out = await server.crm.run(owner.ws);
      assert.deepEqual(writes(hub, from), [], 'the same account: no create');
      assert.equal(out.sent, 0, JSON.stringify(out));
      // Another account starts fresh.
      assert.equal((await call(base, 'DELETE', '/v1/crm/connection', { cookie: owner.cookie, body: {} })).status, 200);
      assert.equal((await call(base, 'PUT', '/v1/crm/connection', { cookie: owner.cookie, body: { key: hub.addKey({ account: { id: '990002' } }) } })).status, 200);
      assert.equal((await on(owner.cookie)).status, 200);
      from = hub.requests.length;
      out = await server.crm.run(owner.ws);
      assert.equal(out.sent, 2, JSON.stringify(out));
      assert.equal(writes(hub, from).filter((q) => q.path === '/crm/objects/2026-03/deals/batch/upsert').length, 1, 'the deal written as new');
      assert.equal(server.store.list('crmlinks').filter((l) => l.workspace === owner.ws && l.account === '990002').length, 2);
      // Disconnect, then forget.
      assert.equal((await call(base, 'DELETE', '/v1/crm/connection', { cookie: owner.cookie, body: {} })).status, 200);
      const f = await call(base, 'POST', '/v1/crm/forget', { cookie: owner.cookie, body: {} });
      assert.equal(f.status, 200, f.text);
      assert.equal(server.store.list('crmlinks').filter((l) => l.workspace === owner.ws).length, 0);
      assert.equal(crmlog(server, owner.ws).length, 0);
      assert.equal(server.store.get('crm', owner.ws), null);
      const changes = (await call(base, 'GET', '/v1/audit', { cookie: owner.cookie })).body.entries;
      assert.ok(changes.some((e) => e.action === 'CRM records forgotten'), 'the change log');
      // C-06: a second firm closed and purged leaves no CRM record; a third firm's stay.
      const firmB = await connected(base, server, hub, {}, true, { firm: 'Cedar Point Partners', email: 'lee@cedarpoint.example' });
      await save(base, firmB, 0, workspace([ANA()], [sent('ivt_c1', 'HRC-1001', 'HRF-1', 2500000)]));
      await server.crm.run(firmB.ws);
      const firmC = await connected(base, server, hub, {}, true, { firm: 'Elm Street Holdings', email: 'kim@elmstreet.example' });
      await save(base, firmC, 0, workspace([CAL()], [sent('ivt_c2', 'HRC-1002', 'HRF-1', 1000000)]));
      await server.crm.run(firmC.ws);
      const three = (w) => [server.store.get('crm', w) ? 1 : 0, server.store.list('crmlinks').filter((l) => l.workspace === w).length, crmlog(server, w).length];
      assert.ok(three(firmB.ws).every((n) => n > 0) && three(firmC.ws).every((n) => n > 0), JSON.stringify([three(firmB.ws), three(firmC.ws)]));
      const cBefore = three(firmC.ws);
      const closed = await call(base, 'POST', '/v1/workspace/close', { cookie: firmB.cookie, body: { confirm: 'Harbor Ridge Capital' } }); // the name in the firm's saved workspace
      assert.equal(closed.status, 200, closed.text);
      assert.deepEqual(server.closing.purge(Date.now() + 31 * 864e5), [firmB.ws]);
      assert.deepEqual(three(firmB.ws), [0, 0, 0], 'no crm, crmlinks or crmlog record of the purged firm');
      assert.deepEqual(three(firmC.ws), cBefore, "the third firm's stay");
    });
  } finally {
    await hub.close();
  }
});
