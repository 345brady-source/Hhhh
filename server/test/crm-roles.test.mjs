// gate: tests 4
// The CRM routes and roles (plan 17-01, CRM-13; 17-RESEARCH 3.9, 4.4): every CRM route has a line in lib/roles.mjs ROUTES
// (people only: tokens false); a role without the line's permission is refused with the table's sentence and the refusal
// is on the change log; an account token or the shared API_TOKEN is refused; another workspace sees nothing of this
// workspace's CRM. Every call goes to the local stand-in (hubspot-fake.mjs). Every password, key and token is made by the
// test; full sessions are made by writing the stage and mfaAt of the test's own session record.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, createHash } from 'node:crypto';
import { fakeHubspot, withCrmServer as withCrm } from './hubspot-fake.mjs';
import { REFUSALS, ROUTES, ROLES, allows } from '../lib/roles.mjs';
import { createAccounts } from '../lib/accounts.mjs';

const ORIGIN = 'http://127.0.0.1';
/** withCrmServer with this server's PUBLIC_URL set to the origin the calls send (as the other server tests do). */
const withCrmServer = (o, fn) => withCrm(Object.assign({}, o, { env: Object.assign({ PUBLIC_URL: ORIGIN }, o.env || {}) }), fn);
const ABC = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const letters = (n) => Array.from(randomBytes(n), (b) => ABC[b % 52]).join('');
const sha = (x) => createHash('sha256').update(x).digest('hex');
const PERSON = 'This needs a person signed in.';
const MAP = { invited: 'appointmentscheduled', started: 'qualifiedtobuy', signed: 'presentationscheduled', accredited: 'contractsent', funded: 'closedwon', cancelled: 'closedlost' };
/** The ten CRM lines of the plan's interfaces block: method, path, permission. */
const CRM_LINES = [
  ['GET', '/v1/crm', 'view'],
  ['PUT', '/v1/crm/connection', 'configure'],
  ['DELETE', '/v1/crm/connection', 'configure'],
  ['GET', '/v1/crm/pipelines', 'configure'],
  ['PUT', '/v1/crm/settings', 'configure'],
  ['POST', '/v1/crm/sync', 'configure'],
  ['POST', '/v1/crm/forget', 'configure'],
  ['GET', '/v1/crm/log', 'personal'],
  ['GET', '/v1/crm/leads', 'personal'],
  ['GET', '/v1/crm/export', 'personal']
];
const isCrm = (l) => typeof l.path === 'string' && /^\/v1\/crm(\/|$)/.test(l.path);

async function call(base, method, path, { body, cookie, origin = ORIGIN, bearer } = {}) {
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
const promote = (server, cookie) => server.store.put('sessions', { id: sha(cookie.split('=')[1]), stage: 'full', mfaAt: new Date().toISOString() });
async function signedUp(base, server, n = 'A') {
  const password = letters(16);
  const r = await call(base, 'POST', '/v1/auth/signup', { body: { firm: `Harbor Ridge Capital ${n}`, name: `Pat Owner ${n}`, email: `pat${n.toLowerCase()}@harborridge.example`, password } });
  assert.equal(r.status, 201, r.text);
  promote(server, r.cookie);
  server.store.put('workspaces', { id: r.body.workspace.id, confirmedAt: new Date().toISOString() });
  return { ws: r.body.workspace.id, cookie: r.cookie, id: r.body.person.id };
}
async function member(base, server, ws, role) {
  const password = letters(16);
  const email = `${role}.${letters(6).toLowerCase()}@harborridge.example`;
  const extra = role === 'accountant' ? { endsOn: new Date(Date.now() + 90 * 24 * 3600e3).toISOString().slice(0, 10) } : {};
  const p = await server.signin.people.create(Object.assign({ workspace: ws, kind: 'team', role, email, name: `${role} Person`, password }, extra));
  const s = await call(base, 'POST', '/v1/auth/signin', { body: { email, password } });
  assert.equal(s.status, 200, s.text);
  promote(server, s.cookie);
  return { id: p.id, cookie: s.cookie };
}
const bodyFor = (method) => (method === 'GET' ? undefined : {}); // every write carries JSON (lib/auth.mjs's same-site rule)

test('lines: the CRM lines of ROUTES are exactly the ten of the plan, people only, in one block at the end of the array', () => {
  const crm = ROUTES.filter(isCrm);
  assert.deepEqual(
    crm.map((l) => [l.method, l.path, l.permission]),
    CRM_LINES
  );
  for (const l of crm) {
    assert.equal(l.who, 'team', JSON.stringify(l));
    assert.equal(l.tokens, false, JSON.stringify(l));
  }
  assert.deepEqual(ROUTES.slice(-CRM_LINES.length), crm, 'the CRM lines are the last block of the array');
  assert.ok(!ROUTES.some((l) => !isCrm(l) && typeof l.source === 'string' && /crm/.test(l.source)), 'no other line names the CRM');
});

test('walk: each role on each CRM line: refused with the table’s sentence without the permission, let through with it; every refusal is on the change log', async () => {
  const hub = await fakeHubspot();
  try {
    await withCrmServer({ hub }, async (base, server) => {
      const owner = await signedUp(base, server);
      const people = { owner: { id: owner.id, cookie: owner.cookie } };
      for (const role of ROLES.filter((r) => r !== 'owner')) people[role] = await member(base, server, owner.ws, role);
      assert.deepEqual(Object.keys(people).sort(), ['accountant', 'admin', 'owner', 'readonly', 'team']);
      const refused = [];
      for (const [role, p] of Object.entries(people)) {
        for (const [method, path, permission] of CRM_LINES) {
          const r = await call(base, method, path, { cookie: p.cookie, body: bodyFor(method) });
          if (allows(role, permission)) {
            assert.ok(r.status !== 401 && r.status !== 403, `${role} ${method} ${path}: ${r.status} ${r.text}`);
          } else {
            assert.equal(r.status, 403, `${role} ${method} ${path}: ${r.text}`);
            assert.equal(r.body.error, REFUSALS[permission]);
            assert.equal(r.body.code, 'role');
            refused.push({ person: p.id, detail: `${method} ${path}: ${permission}` });
          }
        }
      }
      assert.ok(refused.length >= 15, `refusals seen: ${refused.length}`);
      const log = (await call(base, 'GET', '/v1/audit?limit=1000', { cookie: owner.cookie })).body.entries;
      for (const x of refused) assert.ok(log.some((e) => e.action === 'Refused' && e.personId === x.person && e.detail === x.detail), `on the change log: ${x.detail}`);
    });
  } finally {
    await hub.close();
  }
});

test('tokens: an account token reaches the module only while the firm has no people and is refused there; once it has people the guard refuses it and the shared token', async () => {
  const hub = await fakeHubspot();
  const shared = letters(40);
  try {
    await withCrmServer({ hub, env: { API_TOKEN: shared } }, async (base, server) => {
      const acct = createAccounts({ store: server.store }).create({ workspace: 'firm-without-people', name: 'Firm' });
      const early = await call(base, 'GET', '/v1/crm', { bearer: acct.token });
      assert.equal(early.status, 403, early.text);
      assert.equal(early.body.error, PERSON);
      assert.equal(early.body.code, 'person');
      // The firm gets an active person: the guard now refuses the account token, and the shared token (someone signed up).
      await server.signin.people.create({ workspace: 'firm-without-people', kind: 'team', role: 'owner', email: `owner.${letters(6).toLowerCase()}@harborridge.example`, name: 'Owner Person', password: letters(16) });
      for (const bearer of [acct.token, shared]) {
        for (const [method, path] of CRM_LINES) {
          const r = await call(base, method, path, { bearer, body: bodyFor(method) });
          assert.equal(r.status, 403, `${method} ${path}: ${r.text}`);
          assert.equal(r.body.error, PERSON);
          assert.equal(r.body.code, 'person');
        }
      }
    });
  } finally {
    await hub.close();
  }
});

test('workspace: another firm’s Owner sees nothing of this firm’s CRM and cannot use its pipelines', async () => {
  const hub = await fakeHubspot();
  try {
    await withCrmServer({ hub }, async (base, server) => {
      const a = await signedUp(base, server, 'A');
      const key = hub.addKey({ account: { id: '990777', domain: 'firm-a-standin.example' } });
      const c = await call(base, 'PUT', '/v1/crm/connection', { cookie: a.cookie, body: { key } });
      assert.equal(c.status, 200, c.text);
      assert.equal(c.body.account.id, '990777');
      assert.equal((await call(base, 'PUT', '/v1/crm/settings', { cookie: a.cookie, body: { pipelineId: 'default', stages: MAP, on: true } })).status, 200);
      const b = await signedUp(base, server, 'B');
      const view = await call(base, 'GET', '/v1/crm', { cookie: b.cookie });
      assert.equal(view.status, 200, view.text);
      assert.equal(view.body.connected, false);
      const replies = [view];
      for (const [method, path] of CRM_LINES) replies.push(await call(base, method, path, { cookie: b.cookie, body: bodyFor(method) }));
      const s = await call(base, 'PUT', '/v1/crm/settings', { cookie: b.cookie, body: { pipelineId: 'default', stages: MAP, on: true } });
      assert.equal(s.status, 409, s.text);
      assert.equal(s.body.error, 'Connect your CRM first.');
      replies.push(s);
      for (const r of replies) for (const v of ['990777', 'firm-a-standin.example', ...Object.values(MAP)]) assert.ok(!r.text.includes(v), `B's reply holds A's ${v}`);
      assert.equal(server.store.get('crm', b.ws), null);
    });
  } finally {
    await hub.close();
  }
});
