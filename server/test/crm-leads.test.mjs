// gate: tests 3
// Invite a lead from the firm's CRM (plan 17-06; CRM-12; 17-RESEARCH 3.8, C-02): GET /v1/crm/leads lists the CRM's
// contacts at lifecycle stage Lead that are not yet linked to an investor of this workspace, as { id, name, email, phone }
// only; an invitation carrying the chosen lead's id (crmContactId) links the new investor to that same contact on the next
// run (no second contact) with its deal at the Invited mapping; the id is never shown to the investor. Every call goes to
// the local stand-in (hubspot-fake.mjs): no real account or key exists here. Every password and key is made by the test;
// full sessions are made by writing the stage and mfaAt of the test's own session record. Fixtures use example addresses
// and never-issued values only (leads like 'Lena Lead', lena@lead.example, (212) 555-0150). Nothing opened is printed.
import test from 'node:test';
import assert from 'node:assert/strict';
import https from 'node:https';
import { randomBytes, createHash } from 'node:crypto';
import { keysDeep } from './helpers.mjs';
import { fakeHubspot, withCrmServer as withCrm } from './hubspot-fake.mjs';
import { REFUSALS } from '../lib/roles.mjs';

const ORIGIN = 'http://127.0.0.1';
const withCrmServer = (o, fn) => withCrm(Object.assign({}, o, { env: Object.assign({ PUBLIC_URL: ORIGIN }, o.env || {}) }), fn);
const ABC = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const letters = (n) => Array.from(randomBytes(n), (b) => ABC[b % 52]).join('');
const sha = (x) => createHash('sha256').update(x).digest('hex');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const NOTE = 'Not listed? Leads added in the last minute can take a moment to appear.';
const MARKUP = '<img src=x onerror=alert(1)>';
const SEARCH = '/crm/objects/2026-03/contacts/search';

async function call(base, method, path, { body, cookie, origin = ORIGIN, headers = {} } = {}) {
  const h = Object.assign({}, headers);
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

/** An Owner signed up; with `connect` the stand-in account connected and the default pipeline's suggested map saved with syncing on. */
async function owner(base, server, hub, connect = true) {
  const r = await call(base, 'POST', '/v1/auth/signup', { body: { firm: 'Harbor Ridge Capital', name: 'Pat Owner', email: 'pat@harborridge.example', password: letters(16) } });
  assert.equal(r.status, 201, r.text);
  promote(server, r.cookie);
  server.store.put('workspaces', { id: r.body.workspace.id, confirmedAt: new Date().toISOString() });
  const out = { ws: r.body.workspace.id, cookie: r.cookie, key: '', map: null };
  if (!connect) return out;
  out.key = hub.addKey();
  const c = await call(base, 'PUT', '/v1/crm/connection', { cookie: r.cookie, body: { key: out.key } });
  assert.equal(c.status, 200, c.text);
  const p = await call(base, 'GET', '/v1/crm/pipelines', { cookie: r.cookie });
  assert.equal(p.status, 200, p.text);
  out.map = p.body.suggested.default;
  const s = await call(base, 'PUT', '/v1/crm/settings', { cookie: r.cookie, body: { pipelineId: 'default', stages: out.map, on: true } });
  assert.equal(s.status, 200, s.text);
  return out;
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
/** A contact made in the stand-in through its own create call (so its creation time counts for the search lag). */
function addContact(hub, key, properties) {
  return new Promise((resolve, reject) => {
    const u = new URL(`${hub.base}/crm/objects/2026-03/contacts`);
    const body = JSON.stringify({ properties });
    const req = https.request({ hostname: u.hostname, port: u.port, path: u.pathname, method: 'POST', ca: hub.ca, headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) } }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        const out = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        if (res.statusCode !== 201) return reject(new Error(`stand-in create ${res.statusCode}`));
        resolve(out.id);
      });
    });
    req.on('error', reject);
    req.end(body);
  });
}
const lead = (hub, key, first, last, email, phone) => addContact(hub, key, Object.assign({ firstname: first, lastname: last, email, lifecyclestage: 'lead' }, phone ? { phone } : {}));

const OFFERINGS = () => [{ id: 'HRF-1', name: 'Harbor Ridge Fund I', shortName: 'Fund I', type: 'Fund', structure: { exemption: 'Rule 506(b)' } }];
const investor = (id, contact, email) => ({ id, contact, title: contact, type: 'individual', email, phone: '', onboarding: { status: 'invited', offeringId: 'HRF-1' }, positions: [] });
const workspace = (investors, invitations) => ({ v: 4, tenant: { id: 'harbor-ridge-capital', name: 'Harbor Ridge Capital', shortName: 'Harbor Ridge' }, offerings: OFFERINGS(), investors, invitations, requests: [], envelopes: [] });
async function save(base, who, version, ws) {
  const r = await call(base, 'PUT', '/v1/workspace', { cookie: who.cookie, body: { version, ws } });
  assert.equal(r.status, 200, r.text);
  return r.body.version;
}
const pdf = (marker) => Buffer.from(`%PDF-1.4\n% ${marker}\n1 0 obj << >> endobj\ntrailer << >>\n%%EOF\n`);
/** The console's POST /v1/invitations body for one investor and Fund I, with crmContactId when given. */
const inviteBody = (inv, crmContactId) =>
  Object.assign(
    {
      sendEmail: false,
      portalUrl: 'https://portal.example/diy.html?tenant=harbor',
      firm: { name: 'Harbor Ridge Capital', shortName: 'Harbor Ridge', legalName: 'Harbor Ridge Capital Management LLC', supportTeam: 'Investor Relations', supportEmail: 'ir@harborridge.example', colors: { primary: '#123456', accent: '#1F7A8C' }, portalName: 'Harbor Ridge Investor Portal', onboarding: { accreditation: false } },
      investor: { id: inv.id, contact: inv.contact, title: inv.title, type: 'individual', email: inv.email },
      offering: { id: 'HRF-1', name: 'Harbor Ridge Fund I', shortName: 'Fund I', type: 'Fund', minimum: 50000, exemption: 'Rule 506(b)', classes: [{ id: 'A', name: 'Class A Interests' }], currency: 'USD', documents: [] },
      invitation: { cents: 2500000, cls: '', note: '', expiresAt: new Date(Date.now() + 30 * 864e5).toISOString() },
      verification: { connections: [], use: {}, rules: { accreditationFor: '506c' } },
      esign: { template: { title: 'Subscription agreement', roles: ['investor', 'countersigner'], fields: [], pages: 1, pageSizes: [[612, 792]], sha256: 'abc' }, pdf: pdf('TEMPLATE').toString('base64') }
    },
    crmContactId === undefined ? {} : { crmContactId }
  );
const searches = (hub, from = 0) => hub.requests.slice(from).filter((q) => q.method === 'POST' && q.path === SEARCH);

test('list', async () => {
  const hub = await fakeHubspot();
  try {
    await withCrmServer({ hub }, async (base, server) => {
      // Not connected yet: 409.
      const o = await owner(base, server, hub, false);
      const none = await call(base, 'GET', '/v1/crm/leads', { cookie: o.cookie });
      assert.deepEqual([none.status, none.body && none.body.error], [409, 'Connect your CRM first.'], none.text);
      o.key = hub.addKey();
      assert.equal((await call(base, 'PUT', '/v1/crm/connection', { cookie: o.cookie, body: { key: o.key } })).status, 200);
      const p = await call(base, 'GET', '/v1/crm/pipelines', { cookie: o.cookie });
      assert.equal((await call(base, 'PUT', '/v1/crm/settings', { cookie: o.cookie, body: { pipelineId: 'default', stages: p.body.suggested.default, on: true } })).status, 200);

      const lena = await lead(hub, o.key, 'Lena', 'Lead', 'lena@lead.example', '(212) 555-0150');
      const milo = await lead(hub, o.key, 'Milo', 'Prospect', 'milo@lead.example');
      const nora = await lead(hub, o.key, 'Nora', 'Linked', 'nora@lead.example', '(212) 555-0152');
      await addContact(hub, o.key, { firstname: 'Cora', lastname: 'Customer', email: 'cora@customer.example', lifecyclestage: 'customer' });
      // Nora is already an investor of this workspace: a run links her contact.
      await save(base, o, 0, workspace([investor('HRC-2001', 'Nora Linked', 'nora@lead.example')], [{ id: 'ivt_n1', investorId: 'HRC-2001', offeringId: 'HRF-1', status: 'sent', cents: 1000000 }]));
      await server.crm.run(o.ws);
      assert.ok(server.store.list('crmlinks').some((l) => l.workspace === o.ws && l.kind === 'contact' && l.remoteId === nora), 'Nora linked');

      const staff = await member(base, server, o.ws, 'team');
      const ro = await member(base, server, o.ws, 'readonly');
      const acc = await member(base, server, o.ws, 'accountant');
      for (const [who, c] of [['owner', o.cookie], ['staff', staff.cookie], ['readonly', ro.cookie]]) {
        const from = hub.requests.length;
        const r = await call(base, 'GET', '/v1/crm/leads', { cookie: c });
        assert.equal(r.status, 200, `${who} ${r.text}`);
        assert.deepEqual(
          r.body.leads.map((x) => x.id).sort(),
          [lena, milo].sort(),
          `${who}: the two unlinked leads only`
        );
        assert.deepEqual(
          keysDeep(r.body.leads).sort(),
          ['email', 'email', 'id', 'id', 'name', 'name', 'phone', 'phone'],
          `${who}: id, name, email and phone only`
        );
        assert.deepEqual(r.body.leads.find((x) => x.id === lena), { id: lena, name: 'Lena Lead', email: 'lena@lead.example', phone: '(212) 555-0150' });
        assert.equal(r.body.leads.find((x) => x.id === milo).phone, '');
        assert.equal(r.body.note, NOTE);
        const s = searches(hub, from);
        assert.equal(s.length, 1, `${who}: one search`);
        assert.deepEqual(s[0].body.filterGroups, [{ filters: [{ propertyName: 'lifecyclestage', operator: 'EQ', value: 'lead' }] }]);
        assert.equal(s[0].body.limit, 50);
        assert.deepEqual(s[0].body.properties, ['firstname', 'lastname', 'email', 'phone']);
        assert.equal(s[0].body.query, undefined, 'no query when none is typed');
      }
      const q = await call(base, 'GET', '/v1/crm/leads?q=%20lena%20', { cookie: staff.cookie });
      assert.equal(q.status, 200, q.text);
      assert.deepEqual(q.body.leads.map((x) => x.name), ['Lena Lead']);
      assert.equal(searches(hub).at(-1).body.query, 'lena', 'the query is trimmed');

      // The Accountant has no 'personal': refused by the role guard, no search made.
      const before = searches(hub).length;
      const a = await call(base, 'GET', '/v1/crm/leads', { cookie: acc.cookie });
      assert.deepEqual([a.status, a.body], [403, { error: REFUSALS.personal, code: 'role' }], a.text);
      assert.equal(searches(hub).length, before);

      // 60 leads matching a query, none linked: 50, then the other 10 by `after` (with the same query).
      for (let i = 0; i < 60; i += 1) await lead(hub, o.key, `Page${i}`, 'Lead', `page${i}@lead.example`);
      const p1 = await call(base, 'GET', '/v1/crm/leads?q=page', { cookie: o.cookie });
      assert.equal(p1.status, 200, p1.text);
      assert.equal(p1.body.leads.length, 50);
      assert.ok(p1.body.after, 'an after for the next page');
      const p2 = await call(base, 'GET', `/v1/crm/leads?q=page&after=${encodeURIComponent(p1.body.after)}`, { cookie: o.cookie });
      assert.equal(p2.status, 200, p2.text);
      assert.equal(p2.body.leads.length, 10);
      assert.equal(p2.body.after, '');
      assert.equal(new Set(p1.body.leads.concat(p2.body.leads).map((x) => x.id)).size, 60);

      // A 503 on the search: 502 with the fixed sentence, never the CRM's own text.
      hub.fail = [{ code: 503, method: 'POST', path: SEARCH }];
      const f = await call(base, 'GET', '/v1/crm/leads', { cookie: o.cookie });
      assert.deepEqual([f.status, f.body], [502, { error: 'Your CRM had a problem. It is tried again.' }], f.text);
      assert.ok(!f.text.includes('stand-in'), 'no CRM text');

      // A revoked key (the run stops on a 401): 409 with the stored sentence.
      hub.fail = [{ code: 401, times: 50 }];
      await save(base, o, 1, workspace([investor('HRC-2001', 'Nora Linked', 'nora@lead.example'), investor('HRC-2002', 'Ola Example', 'ola@investor.example')], [{ id: 'ivt_n1', investorId: 'HRC-2001', offeringId: 'HRF-1', status: 'sent', cents: 1000000 }]));
      await server.crm.run(o.ws);
      hub.fail = [];
      const att = await call(base, 'GET', '/v1/crm/leads', { cookie: o.cookie });
      assert.deepEqual([att.status, att.body && att.body.error], [409, 'Your CRM no longer accepts this access key. Paste a new key.'], att.text);
    });
  } finally {
    await hub.close();
  }
});

test('invite', async () => {
  const hub = await fakeHubspot();
  try {
    await withCrmServer({ hub }, async (base, server) => {
      const o = await owner(base, server, hub);
      const lena = await lead(hub, o.key, 'Lena', 'Lead', 'lena@lead.example', '(212) 555-0150');
      const staff = await member(base, server, o.ws, 'team');
      const ro = await member(base, server, o.ws, 'readonly');
      const inv = investor('HRC-3001', 'Lena Lead', 'lena@lead.example');

      // Read-only cannot invite.
      const refused = await call(base, 'POST', '/v1/invitations', { cookie: ro.cookie, body: inviteBody(inv, lena) });
      assert.deepEqual([refused.status, refused.body && refused.body.error], [403, REFUSALS.operate], refused.text);

      // The console saves the investor, then Staff sends the invitation carrying the lead's id.
      await save(base, o, 0, workspace([inv], [{ id: 'ivt_l1', investorId: inv.id, offeringId: 'HRF-1', status: 'sent', cents: 2500000, crmContactId: lena }]));
      const sentRes = await call(base, 'POST', '/v1/invitations', { cookie: staff.cookie, body: inviteBody(inv, lena) });
      assert.equal(sentRes.status, 200, sentRes.text);
      const rec = server.store.get('invitations', sentRes.body.id);
      assert.equal(rec.crmContactId, lena, 'the lead id is stored on the invitation record');

      const from = hub.requests.length;
      await server.crm.run(o.ws);
      const mine = hub.requests.slice(from);
      assert.deepEqual(mine.filter((q) => q.method === 'POST' && q.path === '/crm/objects/2026-03/contacts'), [], 'no contact created');
      assert.deepEqual(mine.filter((q) => q.method === 'GET' && q.path.startsWith('/crm/objects/2026-03/contacts/')), [], 'not matched by email: linked by its id');
      assert.ok(mine.some((q) => q.method === 'PATCH' && q.path === `/crm/objects/2026-03/contacts/${lena}`), 'the lead is changed by its id');
      const upserts = mine.filter((q) => q.method === 'POST' && q.path === '/crm/objects/2026-03/deals/batch/upsert');
      assert.equal(upserts.length, 1, 'one deal upserted');
      assert.equal(upserts[0].body.inputs[0].properties.dealstage, o.map.invited, 'at the Invited mapping');
      assert.equal(hub.deals.size, 1);
      const deal = Array.from(hub.deals.values())[0];
      assert.ok(hub.associations.has(`${deal.id}:${lena}`), 'the deal is associated with the lead');
      const same = Array.from(hub.contacts.values()).filter((c) => String(c.properties.email).toLowerCase() === 'lena@lead.example');
      assert.deepEqual(same.map((c) => c.id), [lena], 'one contact for the address');
      const link = server.store.list('crmlinks').find((l) => l.workspace === o.ws && l.key === `c:${inv.id}`);
      assert.equal(link.remoteId, lena);

      // Any id that is not 1 to 20 digits is not stored.
      for (const bad of ['abc', '123456789012345678901']) {
        const r = await call(base, 'POST', '/v1/invitations', { cookie: staff.cookie, body: inviteBody(investor('HRC-3002', 'Milo Prospect', 'milo@lead.example'), bad) });
        assert.equal(r.status, 200, r.text);
        assert.equal(Object.prototype.hasOwnProperty.call(server.store.get('invitations', r.body.id), 'crmContactId'), false, `${bad} not stored`);
      }

      // Never shown: not in the list view, not in the investor's own view.
      const list = await call(base, 'GET', '/v1/invitations', { cookie: staff.cookie });
      assert.equal(list.status, 200, list.text);
      assert.ok(list.body.length >= 1);
      assert.ok(!keysDeep(list.body).includes('crmContactId'), 'not in the list view');
      const own = await call(base, 'GET', '/v1/invite', { origin: '', headers: { 'X-Invite-Token': sentRes.body.token } });
      assert.equal(own.status, 200, own.text);
      assert.ok(!keysDeep(own.body).includes('crmContactId'), "not in the investor's view");
      assert.ok(!own.text.includes(lena), "the lead's id is nowhere in the investor's view");
    });
  } finally {
    await hub.close();
  }
});

test('lag', async () => {
  const hub = await fakeHubspot();
  try {
    await withCrmServer({ hub }, async (base, server) => {
      const o = await owner(base, server, hub);
      hub.search.lagMs = 1500;
      const fresh = await lead(hub, o.key, 'Lena', 'Lead', 'lena@lead.example');
      const now = await call(base, 'GET', '/v1/crm/leads', { cookie: o.cookie });
      assert.equal(now.status, 200, now.text);
      assert.deepEqual(now.body.leads, [], 'not listed at once');
      assert.equal(now.body.note, NOTE);
      await sleep(2000);
      const later = await call(base, 'GET', '/v1/crm/leads', { cookie: o.cookie });
      assert.deepEqual(later.body.leads.map((x) => x.id), [fresh], 'listed 2 s later');
      assert.equal(later.body.note, NOTE);
      // A lead name holding markup comes back as the CRM holds it (the console draws it as text).
      hub.markup = true;
      const m = await call(base, 'GET', '/v1/crm/leads', { cookie: o.cookie });
      assert.equal(m.body.leads[0].name, `Lena ${MARKUP} Lead`);
    });
  } finally {
    await hub.close();
  }
});
