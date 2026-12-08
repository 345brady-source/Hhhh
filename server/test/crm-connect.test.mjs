// gate: tests 7
// Connecting the firm's CRM (plan 17-01; CRM-01, CRM-02, CRM-03 server side; 17-RESEARCH 3.9, 3.10, 4.1, 4.2): an Owner or
// Admin with a sign-in in the last 10 minutes pastes an access key; the server checks the account and the scopes against
// the CRM, makes the two properties, seals the key and never returns it; pipelines and a suggested stage map are read;
// settings are saved; disconnecting deletes the key at once. Every call goes to the local stand-in (hubspot-fake.mjs):
// no real account or key exists here. Every password and key is made by the test; full sessions are made by writing the
// stage and mfaAt of the test's own session record. Fixtures use example addresses only. Nothing opened is printed.
// Plan 17-03 (C-04, PD-16): the firm's Owner is told by email when a CRM account is connected; the notice names no CRM,
// no account id and no key. Mail goes only to the local SMTP stand-in (smtp-fake.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, readdirSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { withServer, keysDeep } from './helpers.mjs';
import { fakeHubspot, withCrmServer as withCrm, SIX } from './hubspot-fake.mjs';
import { openStore } from '../lib/store.mjs';
import { REFUSALS } from '../lib/roles.mjs';
import { fakeSmtp, parts } from './smtp-fake.mjs';

const ORIGIN = 'http://127.0.0.1';
/** withCrmServer with this server's PUBLIC_URL set to the origin the calls send (as the other server tests do). */
const withCrmServer = (o, fn) => withCrm(Object.assign({}, o, { env: Object.assign({ PUBLIC_URL: ORIGIN }, o.env || {}) }), fn);
const ABC = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const letters = (n) => Array.from(randomBytes(n), (b) => ABC[b % 52]).join('');
const sha = (x) => createHash('sha256').update(x).digest('hex');
const MIN = 60 * 1000;
const SAY = {
  dataKey: 'Set DATA_KEY on this server (32 random bytes, base64): a CRM key is stored only sealed',
  format: 'Paste the access key exactly as your CRM shows it.',
  fresh: 'Enter your password again to do this.',
  unreachable: 'Your CRM could not be reached. Try again in a few minutes.',
  rejected: 'Your CRM did not accept this access key.',
  first: 'Connect your CRM first.',
  choose: 'Choose a pipeline and stages from your CRM.',
  deals: 'Your key is missing permission to change deals. Add it in HubSpot and paste the key again.'
};
const MAP = { invited: 'appointmentscheduled', started: 'qualifiedtobuy', signed: 'presentationscheduled', accredited: 'contractsent', funded: 'closedwon', cancelled: 'closedlost' };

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
/** Stand in for 15-04's code step: the session made full, its sign-in at the time given (fresh unless older than 10 minutes). */
const promote = (server, cookie, at = Date.now()) => server.store.put('sessions', { id: sha(cookie.split('=')[1]), stage: 'full', mfaAt: new Date(at).toISOString(), authAt: new Date(at).toISOString() });
async function signedUp(base, server, n = 'A') {
  const password = letters(16);
  const r = await call(base, 'POST', '/v1/auth/signup', { body: { firm: `Harbor Ridge Capital ${n}`, name: `Pat Owner ${n}`, email: `pat${n.toLowerCase()}@harborridge.example`, password } });
  assert.equal(r.status, 201, r.text);
  promote(server, r.cookie);
  server.store.put('workspaces', { id: r.body.workspace.id, confirmedAt: new Date().toISOString() }); // C-16: the Owner's email confirmed
  return { ws: r.body.workspace.id, cookie: r.cookie, id: r.body.person.id };
}
async function member(base, server, ws, role, extra = {}) {
  const password = letters(16);
  const email = `${role}.${letters(6).toLowerCase()}@harborridge.example`;
  const p = await server.signin.people.create(Object.assign({ workspace: ws, kind: 'team', role, email, name: `${role} Person`, password }, role === 'accountant' ? { endsOn: new Date(Date.now() + 90 * 24 * 60 * MIN).toISOString().slice(0, 10) } : {}, extra));
  const s = await call(base, 'POST', '/v1/auth/signin', { body: { email, password } });
  assert.equal(s.status, 200, s.text);
  promote(server, s.cookie);
  return { id: p.id, cookie: s.cookie };
}
const audit = async (base, cookie) => (await call(base, 'GET', '/v1/audit', { cookie })).body.entries;
const connect = (base, cookie, key) => call(base, 'PUT', '/v1/crm/connection', { cookie, body: { key } });

test('tracer: an Owner with a fresh sign-in connects a stand-in account; the key is checked, the two properties made, the key sealed and never returned', async () => {
  const hub = await fakeHubspot();
  try {
    await withCrmServer({ hub }, async (base, server) => {
      const owner = await signedUp(base, server);
      const key = hub.addKey();
      const r = await connect(base, owner.cookie, key);
      assert.equal(r.status, 200, r.text);
      assert.equal(r.body.connected, true);
      assert.equal(r.body.provider, 'hubspot');
      assert.equal(r.body.label, 'HubSpot');
      assert.deepEqual(r.body.account, { id: '990001', domain: 'crm-standin.example' });
      assert.equal(r.body.status, 'ok');
      assert.equal(r.body.live, false);
      assert.ok(!keysDeep(r.body).includes('key'), 'the view has no key field');
      assert.ok(!r.text.includes(key));
      const got = await call(base, 'GET', '/v1/crm', { cookie: owner.cookie });
      assert.equal(got.status, 200);
      assert.equal(got.body.connected, true);
      assert.ok(!keysDeep(got.body).includes('key') && !got.text.includes(key));
      // The two properties (D-03): the deal reference (unique) and the contact's offering-email choice.
      const ref = hub.properties.deals.get('portal_ref');
      assert.ok(ref && ref.hasUniqueValue === true, 'portal_ref is made unique');
      const opt = hub.properties.contacts.get('portal_offering_emails_off');
      assert.ok(opt && opt.fieldType === 'booleancheckbox', 'the opt-out is a checkbox');
      // Every request carried the key only in Authorization, only to the stand-in, and no path is a /v3/ path.
      const host = new URL(hub.base).host;
      assert.ok(hub.requests.length >= 5);
      for (const q of hub.requests) {
        assert.equal(q.headers.authorization, `Bearer …${key.slice(-4)}`);
        assert.equal(q.headers.host, host);
        assert.ok(!JSON.stringify(q).includes(key));
        assert.ok(!q.path.includes('/v3/'), q.path);
      }
      const log = await audit(base, owner.cookie);
      assert.ok(log.some((e) => e.action === 'CRM connected' && e.detail === 'account 990001'), 'CRM connected in the change log with the account id');
      assert.ok(!JSON.stringify(log).includes(key));
      const rec = server.store.get('crm', owner.ws);
      assert.ok(rec && rec.key);
      assert.equal(server.invitations.vault.open(rec.key, `crm:${owner.ws}:key`), key, 'the stored key opens with the vault');
      assert.ok(!JSON.stringify(rec).includes(key), 'the stored form does not hold the key');
      assert.equal(rec.workspace, undefined, 'PD-6: the record has no workspace field');
    });
  } finally {
    await hub.close();
  }
});

test('missing: a missing scope is named in one sentence; an unknown key, an unreachable CRM and (W15) the real host from a test are refused; nothing is stored', async () => {
  const hub = await fakeHubspot();
  try {
    await withCrmServer({ hub }, async (base, server) => {
      const owner = await signedUp(base, server);
      const lacking = hub.addKey({ scopes: SIX.filter((s) => s !== 'crm.objects.deals.write') });
      const r = await connect(base, owner.cookie, lacking);
      assert.equal(r.status, 400, r.text);
      assert.equal(r.body.error, SAY.deals);
      assert.equal((await call(base, 'GET', '/v1/crm', { cookie: owner.cookie })).body.connected, false);
      assert.equal(server.store.get('crm', owner.ws), null, 'nothing stored');
      const unknown = `standin-${randomBytes(16).toString('hex')}`;
      const u = await connect(base, owner.cookie, unknown);
      assert.equal(u.status, 400, u.text);
      assert.equal(u.body.error, SAY.rejected);
      hub.fail.push({ code: 'reset', path: '/account-info/' });
      const n = await connect(base, owner.cookie, hub.addKey());
      assert.equal(n.status, 502, n.text);
      assert.equal(n.body.error, SAY.unreachable);
      assert.equal(server.store.get('crm', owner.ws), null, 'nothing stored');
    });
  } finally {
    await hub.close();
  }
  // W15: a server made without the CRM option, in a test, never reaches the real host.
  await withServer({ env: { DATA_KEY: randomBytes(32).toString('base64'), PUBLIC_URL: ORIGIN } }, async (base, server) => {
    const owner = await signedUp(base, server);
    const r = await connect(base, owner.cookie, `standin-${randomBytes(16).toString('hex')}`);
    assert.equal(r.status, 502, r.text);
    assert.equal(r.body.error, SAY.unreachable);
  });
  const { transportFor } = await import('../crm/index.mjs');
  await assert.rejects(transportFor({ env: { NODE_ENV: 'test' } })('https://example.invalid/', { method: 'GET' }), (e) => e.code === 'CRM_TEST_HOST');
});

test('refusals: Staff, Read-only and the Accountant cannot connect; a stale sign-in, a server without DATA_KEY and a malformed key are refused', async () => {
  const hub = await fakeHubspot();
  try {
    await withCrmServer({ hub }, async (base, server) => {
      const owner = await signedUp(base, server);
      for (const role of ['team', 'readonly', 'accountant']) {
        const p = await member(base, server, owner.ws, role);
        const r = await connect(base, p.cookie, hub.addKey());
        assert.equal(r.status, 403, `${role}: ${r.text}`);
        assert.equal(r.body.error, REFUSALS.configure);
      }
      server.store.put('sessions', { id: sha(owner.cookie.split('=')[1]), authAt: new Date(Date.now() - 11 * MIN).toISOString() }); // a sign-in 11 minutes old
      const stale = await connect(base, owner.cookie, hub.addKey());
      assert.equal(stale.status, 401, stale.text);
      assert.equal(stale.body.code, 'fresh');
      assert.equal(stale.body.error, SAY.fresh);
      promote(server, owner.cookie);
      for (const bad of ['short', 'standin-0123456789 abcdef0123456789']) {
        const r = await connect(base, owner.cookie, bad);
        assert.equal(r.status, 400, r.text);
        assert.equal(r.body.error, SAY.format);
      }
      assert.equal(server.store.get('crm', owner.ws), null);
    });
    await withCrmServer({ hub, env: { DATA_KEY: '' } }, async (base, server) => {
      const owner = await signedUp(base, server);
      const r = await connect(base, owner.cookie, hub.addKey());
      assert.equal(r.status, 400, r.text);
      assert.equal(r.body.error, SAY.dataKey);
      assert.equal(server.store.get('crm', owner.ws), null, 'nothing stored');
    });
  } finally {
    await hub.close();
  }
});

test('leak: the key is in no reply, not in the store file or its blobs, not in the change log, console output or the stand-in requests; the investor sees no crm key', async () => {
  const hub = await fakeHubspot();
  const dir = mkdtempSync(join(tmpdir(), 'crm-leak-'));
  const file = join(dir, 'store.json');
  const said = [];
  const saved = {};
  for (const k of ['log', 'info', 'warn', 'error', 'debug']) {
    saved[k] = console[k];
    console[k] = (...a) => said.push(a.map(String).join(' '));
  }
  try {
    const store = openStore(file);
    const key = hub.addKey();
    const texts = [];
    await withCrmServer({ hub, store, env: { STORE_FILE: file } }, async (base, server) => {
      const owner = await signedUp(base, server);
      const ws = { v: 4, tenant: { id: 'harbor-ridge-capital-a', name: 'Harbor Ridge Capital A', shortName: 'Harbor Ridge' }, offerings: [{ id: 'HRC-F1', name: 'Harbor Ridge Fund I', type: 'Fund' }], investors: [{ id: 'HRC-1001', title: 'Quentin Example', contact: 'Quentin Example', type: 'individual', email: 'quentin@investor.example' }] };
      const put = await call(base, 'PUT', '/v1/workspace', { cookie: owner.cookie, body: { version: 0, ws } });
      assert.equal(put.status, 200, put.text);
      const steps = [
        await connect(base, owner.cookie, `${key.slice(0, -1)}${key.slice(-1) === '0' ? '1' : '0'}`), // a failed connect
        await connect(base, owner.cookie, key)
      ];
      hub.fail.push({ code: 500, path: '/crm/pipelines/' });
      steps.push(
        await call(base, 'GET', '/v1/crm/pipelines', { cookie: owner.cookie }), // the stand-in fails once (500)
        await call(base, 'GET', '/v1/crm/pipelines', { cookie: owner.cookie }),
        await call(base, 'PUT', '/v1/crm/settings', { cookie: owner.cookie, body: { pipelineId: 'default', stages: MAP, on: true } }),
        await call(base, 'GET', '/v1/crm', { cookie: owner.cookie }),
        await call(base, 'DELETE', '/v1/crm/connection', { cookie: owner.cookie, body: {} }),
        await call(base, 'GET', '/health')
      );
      assert.equal(steps[2].status, 502, steps[2].text);
      assert.equal(steps[1].status, 200, steps[1].text);
      for (const s of steps) texts.push(s.text);
      const log = await call(base, 'GET', '/v1/audit', { cookie: owner.cookie });
      texts.push(log.text);
      // The investor's own part of the workspace (15-15 projection) holds nothing of the CRM.
      const ipw = letters(16);
      await server.signin.people.create({ workspace: owner.ws, kind: 'investor', role: 'investor', investorId: 'HRC-1001', email: 'quentin.login@investor.example', name: 'Quentin Example', password: ipw });
      const inv = await call(base, 'POST', '/v1/auth/signin', { body: { email: 'quentin.login@investor.example', password: ipw } });
      assert.equal(inv.status, 200, inv.text);
      const mine = await call(base, 'GET', '/v1/workspace', { cookie: inv.cookie });
      assert.equal(mine.status, 200, mine.text);
      assert.ok(!keysDeep(mine.body).includes('crm'), 'no crm key in the investor’s workspace');
      texts.push(mine.text);
      server.store.flush();
    });
    for (const t of texts) assert.ok(!t.includes(key), 'a reply holds the key');
    assert.ok(existsSync(file));
    assert.ok(!readFileSync(file, 'utf8').includes(key), 'the store file holds the key');
    const blobs = `${file}.blobs`;
    if (existsSync(blobs)) for (const f of readdirSync(blobs)) assert.ok(!readFileSync(join(blobs, f)).toString('latin1').includes(key), `blob ${f} holds the key`);
    assert.ok(!said.join('\n').includes(key), 'console output holds the key');
    assert.ok(!JSON.stringify(hub.requests).includes(key), 'the stand-in recorded the key');
  } finally {
    Object.assign(console, saved);
    rmSync(dir, { recursive: true, force: true });
    await hub.close();
  }
});

test('pipelines: the account’s pipelines with a suggested map; settings saved only against them; nothing is sent to contacts or deals', async () => {
  const hub = await fakeHubspot();
  try {
    await withCrmServer({ hub }, async (base, server) => {
      const owner = await signedUp(base, server);
      assert.equal((await connect(base, owner.cookie, hub.addKey())).status, 200);
      const r = await call(base, 'GET', '/v1/crm/pipelines', { cookie: owner.cookie });
      assert.equal(r.status, 200, r.text);
      assert.equal(r.body.pipelines.length, 1);
      const p = r.body.pipelines[0];
      assert.equal(p.id, 'default');
      assert.deepEqual(
        p.stages.map((s) => [s.id, s.closed, s.won]),
        [['appointmentscheduled', false, false], ['qualifiedtobuy', false, false], ['presentationscheduled', false, false], ['decisionmakerboughtin', false, false], ['contractsent', false, false], ['closedwon', true, true], ['closedlost', true, false]]
      );
      assert.deepEqual(r.body.suggested, { default: MAP });
      const s = await call(base, 'PUT', '/v1/crm/settings', { cookie: owner.cookie, body: { pipelineId: 'default', stages: MAP, on: true } });
      assert.equal(s.status, 200, s.text);
      assert.deepEqual(s.body.settings, { pipelineId: 'default', stages: MAP, on: true });
      const bad = await call(base, 'PUT', '/v1/crm/settings', { cookie: owner.cookie, body: { pipelineId: 'default', stages: Object.assign({}, MAP, { signed: 'nosuchstage' }), on: true } });
      assert.equal(bad.status, 400, bad.text);
      assert.equal(bad.body.error, SAY.choose);
      const other = await call(base, 'PUT', '/v1/crm/settings', { cookie: owner.cookie, body: { pipelineId: 'nosuchpipeline', stages: MAP, on: true } });
      assert.equal(other.status, 400, other.text);
      assert.deepEqual((await call(base, 'GET', '/v1/crm', { cookie: owner.cookie })).body.settings, { pipelineId: 'default', stages: MAP, on: true });
      const log = await audit(base, owner.cookie);
      assert.ok(log.some((e) => e.action === 'CRM settings changed'), 'CRM settings changed in the change log');
      // Only the connect probes reached /crm/objects/ (a list of one, or a change of object 0 with no properties).
      for (const q of hub.requests.filter((x) => x.path.startsWith('/crm/objects/'))) {
        const probe = (q.method === 'GET' && /\?limit=1$/.test(q.path)) || (q.method === 'PATCH' && /\/0$/.test(q.path) && JSON.stringify(q.body) === '{"properties":{}}');
        assert.ok(probe, `${q.method} ${q.path} is not a probe`);
      }
      assert.equal(hub.contacts.size, 0);
      assert.equal(hub.deals.size, 0);
    });
  } finally {
    await hub.close();
  }
});

test('disconnect: the key is deleted at once; the account and settings stay, syncing is off; the pipelines need a connection again', async () => {
  const hub = await fakeHubspot();
  try {
    await withCrmServer({ hub }, async (base, server) => {
      const owner = await signedUp(base, server);
      assert.equal((await connect(base, owner.cookie, hub.addKey())).status, 200);
      assert.equal((await call(base, 'PUT', '/v1/crm/settings', { cookie: owner.cookie, body: { pipelineId: 'default', stages: MAP, on: true } })).status, 200);
      const d = await call(base, 'DELETE', '/v1/crm/connection', { cookie: owner.cookie, body: {} });
      assert.equal(d.status, 200, d.text);
      assert.equal(d.body.connected, false);
      assert.equal(d.body.status, 'not_connected');
      assert.equal(d.body.settings.on, false);
      assert.deepEqual(d.body.settings.stages, MAP);
      assert.deepEqual(d.body.account, { id: '990001', domain: 'crm-standin.example' });
      assert.equal(server.store.get('crm', owner.ws).key, null, 'the stored key is gone at once');
      assert.ok((await audit(base, owner.cookie)).some((e) => e.action === 'CRM disconnected'));
      const p = await call(base, 'GET', '/v1/crm/pipelines', { cookie: owner.cookie });
      assert.equal(p.status, 409, p.text);
      assert.equal(p.body.error, SAY.first);
    });
  } finally {
    await hub.close();
  }
});

test('notice: an accepted connect sends one notice to the Owner only, naming no CRM, account id or key; a refused connect sends nothing', async () => {
  const hub = await fakeHubspot();
  const relay = await fakeSmtp({});
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  try {
    await withCrmServer({ hub, env: { SMTP_HOST: '127.0.0.1', SMTP_PORT: String(relay.port), SMTP_ALLOW_PLAIN: '1', MAIL_FROM: 'notices@platform-mail.example' } }, async (base, server) => {
      const owner = await signedUp(base, server);
      const ownerEmail = 'pata@harborridge.example';
      const admin = await member(base, server, owner.ws, 'admin');
      await server.signin.settled();
      const from = relay.messages.length;
      const key = hub.addKey();
      const r = await connect(base, admin.cookie, key);
      assert.equal(r.status, 200, r.text);
      for (let i = 0; i < 100 && relay.messages.length === from; i++) await sleep(20);
      await sleep(300);
      const got = relay.messages.slice(from);
      assert.equal(got.length, 1, 'one notice');
      assert.deepEqual(got[0].to, [ownerEmail], 'to the Owner only, not the Admin who connected');
      const head = got[0].data.split('\r\n\r\n')[0].replace(/\r\n[ \t]+/g, ' ');
      assert.equal((/^Subject: (.*)$/m.exec(head) || [])[1], 'Harbor Ridge Capital A: a CRM account was connected to your console');
      const p = parts(got[0].data);
      for (const part of [p.text || '', p.html || '']) {
        assert.ok(part.length > 0);
        assert.ok(!/hubspot/i.test(part), 'no CRM name');
        assert.ok(!part.includes('990001'), 'no account id');
        assert.ok(!part.includes(key.slice(8, 20)) && !part.includes(key.slice(-8)), 'no part of the key');
      }
      assert.ok((p.text || '').includes('If you did not expect this, disconnect it on the Integrations page.'));
      const again = relay.messages.length;
      const bad = await connect(base, admin.cookie, `standin-${'0'.repeat(32)}`);
      assert.equal(bad.status, 400, bad.text);
      await sleep(400);
      assert.equal(relay.messages.length, again, 'a refused connect sends nothing');
    });
  } finally {
    await hub.close();
    await relay.close();
  }
});
