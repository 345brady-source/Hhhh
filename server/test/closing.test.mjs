// gate: tests 6
// Closing the portal (plan 15-20, SE-05, SE-11; 15-RESEARCH 4.2, 5.4): only the Owner, after a fresh sign-in, downloads
// all of the firm's data in one file and closes the portal; a closed portal is refused to everyone but its Owner; the
// Owner can reopen it for 30 days; after that the firm's workspace versions, files, people, sessions, invitations, tax
// documents and change log are deleted, and only its billing records and filing orders stay. Every password and key here
// is made by the test; full sessions are made by writing the stage and mfaAt of the test's own session record.
// Fixtures hold invented investors only: routing 500000005, account 000123456789. Nothing opened is printed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, createHash } from 'node:crypto';
import { withServer } from './helpers.mjs';

const ORIGIN = 'http://127.0.0.1';
const key = () => randomBytes(32).toString('base64');
const ABC = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const letters = (n) => Array.from(randomBytes(n), (b) => ABC[b % 52]).join('');
const sha = (x) => createHash('sha256').update(x).digest('hex');
const DAY = 24 * 60 * 60 * 1000;
const ROUTING = '500000005';
const ACCOUNT = '000123456789';
const FIRM = 'Harbor Ridge Capital';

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
  return { status: res.status, body: json, text, buf, headers: res.headers, cookie: set.length ? set[0].split(';')[0] : '' };
}
const promote = (server, cookie, at) => server.store.put('sessions', Object.assign({ id: sha(cookie.split('=')[1]), stage: 'full', mfaAt: new Date(at).toISOString() }));
async function signedUp(base, server, clock) {
  const r = await call(base, 'POST', '/v1/auth/signup', { body: { firm: FIRM, name: 'Pat Owner', email: 'pat@harborridge.example', password: letters(16) } });
  assert.equal(r.status, 201, r.text);
  promote(server, r.cookie, clock.t);
  return { ws: r.body.workspace.id, cookie: r.cookie, id: r.body.person.id };
}
async function person(base, server, clock, ws, { kind = 'team', role = 'staff', investorId = '', email, name }) {
  const password = letters(16);
  const extra = role === 'accountant' ? { endsOn: new Date(clock.t + 90 * DAY).toISOString().slice(0, 10) } : {};
  const p = await server.signin.people.create(Object.assign({ workspace: ws, kind, role: kind === 'investor' ? 'investor' : role, email, name, password }, kind === 'investor' ? { investorId } : {}, extra));
  return Object.assign({ id: p.id, email, password, name }, { cookie: await signIn(base, server, clock, email, password) });
}
async function signIn(base, server, clock, email, password) {
  const s = await call(base, 'POST', '/v1/auth/signin', { body: { email, password } });
  assert.equal(s.status, 200, s.text);
  promote(server, s.cookie, clock.t);
  return s.cookie;
}
const investor = (id, name) => ({
  id,
  title: name,
  contact: name,
  type: 'individual',
  email: `${name.toLowerCase().replace(/\s+/g, '.')}@investor.example`,
  tinLast4: '3456',
  payment: { method: 'ach', bank: { holder: name, routing: ROUTING, account: ACCOUNT, type: 'checking' } }
});
const WORKSPACE = () => ({
  v: 4,
  tenant: { id: 'harbor-ridge-capital', name: FIRM, shortName: 'Harbor Ridge' },
  offerings: [{ id: 'HRC-F1', name: 'Harbor Ridge Fund I', type: 'Fund' }],
  investors: [investor('HRC-1001', 'Quentin Example'), investor('HRC-1002', 'Rosalind Sample')]
});
/** A firm with a saved workspace, its Owner and one Staff person, all signed in with full sessions. */
async function firm(base, server, clock) {
  const owner = await signedUp(base, server, clock);
  const put = await call(base, 'PUT', '/v1/workspace', { cookie: owner.cookie, body: { version: 0, ws: WORKSPACE() } });
  assert.equal(put.status, 200, put.text);
  const staff = await person(base, server, clock, owner.ws, { role: 'staff', email: 'sam.staff@harborridge.example', name: 'Sam Staff' });
  return { owner, staff };
}
const closedSentence = (deleteOn) => {
  const d = new Date(deleteOn).toLocaleDateString('en-US', { timeZone: 'UTC', year: 'numeric', month: 'long', day: 'numeric' });
  return `This portal is closed. The Owner can reopen it until ${d}.`;
};

test('close and refuse', async () => {
  const clock = { t: Date.parse('2026-12-07T15:00:00Z') };
  await withServer({ env: { DATA_KEY: key(), PUBLIC_URL: ORIGIN }, now: () => clock.t }, async (base, server) => {
    const { owner, staff } = await firm(base, server, clock);
    const before = await call(base, 'GET', '/v1/workspace', { cookie: staff.cookie });
    assert.equal(before.status, 200, before.text);

    const wrong = await call(base, 'POST', '/v1/workspace/close', { cookie: owner.cookie, body: { confirm: 'Harbor Ridge' } });
    assert.equal(wrong.status, 400, wrong.text);
    assert.equal(wrong.body.error, 'Type the firm’s name to confirm.');

    const closed = await call(base, 'POST', '/v1/workspace/close', { cookie: owner.cookie, body: { confirm: FIRM } });
    assert.equal(closed.status, 200, closed.text);
    assert.equal(closed.body.closedAt, new Date(clock.t).toISOString());
    assert.equal(Date.parse(closed.body.deleteOn) - Date.parse(closed.body.closedAt), 30 * DAY, 'deleted 30 days on');

    const refused = await call(base, 'GET', '/v1/workspace', { cookie: staff.cookie });
    assert.equal(refused.status, 401, refused.text); // the cookie is dead
    const s = server.store.get('sessions', sha(staff.cookie.split('=')[1]));
    assert.ok(s.endedAt, 'Staff’s session has ended');

    // Staff signs in again while the portal is closed: every request is refused with the closed sentence.
    staff.cookie = await signIn(base, server, clock, staff.email, staff.password);
    const again = await call(base, 'GET', '/v1/workspace', { cookie: staff.cookie });
    assert.equal(again.status, 403, again.text);
    assert.equal(again.body.error, closedSentence(closed.body.deleteOn));
    assert.equal(again.body.code, 'closed');

    // The Owner reads me, but not the workspace.
    const me = await call(base, 'GET', '/v1/auth/me', { cookie: owner.cookie });
    assert.equal(me.status, 200, me.text);
    const ownerWs = await call(base, 'GET', '/v1/workspace', { cookie: owner.cookie });
    assert.equal(ownerWs.status, 403, ownerWs.text);
    assert.equal(ownerWs.body.code, 'closed');

    const reopened = await call(base, 'POST', '/v1/workspace/reopen', { cookie: owner.cookie, body: {} });
    assert.equal(reopened.status, 200, reopened.text);
    assert.deepEqual(reopened.body, { ok: true });

    staff.cookie = await signIn(base, server, clock, staff.email, staff.password);
    const after = await call(base, 'GET', '/v1/workspace', { cookie: staff.cookie });
    assert.equal(after.status, 200, after.text);

    const log = server.audit.list(owner.ws, { limit: 100 }).map((e) => e.action);
    assert.ok(log.includes('Portal closed') && log.includes('Portal reopened'), log.join(', '));
  });
});
