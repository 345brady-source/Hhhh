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
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { withServer } from './helpers.mjs';
import { openStore } from '../lib/store.mjs';
import { REFUSALS } from '../lib/roles.mjs';
import { createAccounts } from '../lib/accounts.mjs';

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
  const password = letters(16);
  const r = await call(base, 'POST', '/v1/auth/signup', { body: { firm: FIRM, name: 'Pat Owner', email: 'pat@harborridge.example', password } });
  assert.equal(r.status, 201, r.text);
  promote(server, r.cookie, clock.t);
  return { ws: r.body.workspace.id, cookie: r.cookie, id: r.body.person.id, email: 'pat@harborridge.example', password, name: 'Pat Owner' };
}
async function person(base, server, clock, ws, { kind = 'team', role = 'team', investorId = '', email, name }) {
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
  const staff = await person(base, server, clock, owner.ws, { role: 'team', email: 'sam.staff@harborridge.example', name: 'Sam Staff' });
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

const FILE_BYTES = Buffer.from('%PDF-1.4\n% an invented subscription agreement for Quentin Example\n%%EOF\n');
async function storeFile(base, cookie, fid = 'doc-sub-1') {
  const r = await call(base, 'PUT', `/v1/workspace/files/${fid}`, { cookie, body: { name: 'Subscription agreement.pdf', type: 'application/pdf', base64: FILE_BYTES.toString('base64') } });
  assert.equal(r.status, 200, r.text);
  return fid;
}

test('export', async () => {
  const clock = { t: Date.parse('2026-12-07T15:00:00Z') };
  await withServer({ env: { DATA_KEY: key(), PUBLIC_URL: ORIGIN }, now: () => clock.t }, async (base, server) => {
    const { owner } = await firm(base, server, clock);
    const fid = await storeFile(base, owner.cookie);
    const r = await call(base, 'GET', '/v1/workspace/export', { cookie: owner.cookie });
    assert.equal(r.status, 200, r.text);
    assert.equal(r.headers.get('content-disposition'), 'attachment; filename="Harbor Ridge data 2026-12-07.json"');
    assert.equal(r.headers.get('cache-control'), 'no-store');
    const out = JSON.parse(r.text);
    assert.equal(out.firm, FIRM);
    assert.equal(out.exportedAt, new Date(clock.t).toISOString());
    assert.equal(out.version, 1);
    assert.deepEqual(out.ws.investors, WORKSPACE().investors, 'the whole investors, full bank numbers');
    assert.equal(out.ws.investors[0].payment.bank.account, ACCOUNT);
    assert.ok(Array.isArray(out.ws.team) && out.ws.team.some((p) => p.name === 'Sam Staff'), 'the team as the Owner reads it');
    assert.equal(out.files.length, 1);
    const f = out.files[0];
    assert.deepEqual([f.id, f.name, f.type, f.size, f.sha256], [fid, 'Subscription agreement.pdf', 'application/pdf', FILE_BYTES.length, sha(FILE_BYTES)]);
    assert.ok(Buffer.from(f.base64, 'base64').equals(FILE_BYTES), 'the stored bytes');
    assert.ok(server.audit.list(owner.ws, { limit: 100 }).some((e) => e.action === 'Firm data exported'));

    // A sign-in more than 10 minutes old: refused until the password is entered again.
    clock.t += 11 * 60 * 1000;
    server.store.put('sessions', { id: sha(owner.cookie.split('=')[1]), seenAt: new Date(clock.t).toISOString() });
    const stale = await call(base, 'GET', '/v1/workspace/export', { cookie: owner.cookie });
    assert.equal(stale.status, 401, stale.text);
    assert.equal(stale.body.code, 'fresh');
    const closeStale = await call(base, 'POST', '/v1/workspace/close', { cookie: owner.cookie, body: { confirm: FIRM } });
    assert.equal(closeStale.status, 401, closeStale.text);
    assert.equal(closeStale.body.code, 'fresh');
  });
});

test('who may', async () => {
  const clock = { t: Date.parse('2026-12-07T15:00:00Z') };
  await withServer({ env: { DATA_KEY: key(), PUBLIC_URL: ORIGIN }, now: () => clock.t }, async (base, server) => {
    const { owner, staff } = await firm(base, server, clock);
    const others = [staff];
    for (const role of ['admin', 'readonly', 'accountant']) others.push(await person(base, server, clock, owner.ws, { role, email: `${role}@harborridge.example`, name: `${role} Person` }));
    const inv = await person(base, server, clock, owner.ws, { kind: 'investor', investorId: 'HRC-1001', email: 'quentin.login@investor.example', name: 'Quentin Example' });
    const acct = server.store.list('accounts').find((a) => a.workspace === owner.ws);
    const token = createAccounts({ store: server.store }).rotate(acct.id).token;
    const routes = [['GET', '/v1/workspace/export'], ['POST', '/v1/workspace/close'], ['POST', '/v1/workspace/reopen']];
    for (const [method, path] of routes) {
      const body = method === 'POST' ? { confirm: FIRM } : undefined;
      for (const p of others) {
        const r = await call(base, method, path, { cookie: p.cookie, body });
        assert.equal(r.status, 403, `${p.name} ${method} ${path}: ${r.text}`);
        assert.equal(r.body.error, REFUSALS.account);
      }
      const i = await call(base, method, path, { cookie: inv.cookie, body });
      assert.equal(i.status, 401, `investor ${method} ${path}: ${i.text}`);
      const h = { Origin: ORIGIN, Authorization: `Bearer ${token}` };
      if (body) h['Content-Type'] = 'application/json';
      const t = await fetch(base + path, { method, headers: h, body: body ? JSON.stringify(body) : undefined });
      assert.equal(t.status, 403, `token ${method} ${path}`);
      assert.equal((await t.json()).error, 'This needs a person signed in.');
    }
    assert.equal(server.store.get('workspaces', owner.ws).closing || null, null, 'nothing closed');
  });
});

test('reopen window', async () => {
  const clock = { t: Date.parse('2026-12-07T15:00:00Z') };
  await withServer({ env: { DATA_KEY: key(), PUBLIC_URL: ORIGIN }, now: () => clock.t }, async (base, server) => {
    const { owner } = await firm(base, server, clock);
    const start = clock.t;
    let r = await call(base, 'POST', '/v1/workspace/close', { cookie: owner.cookie, body: { confirm: FIRM } });
    assert.equal(r.status, 200, r.text);
    clock.t = start + 29 * DAY;
    owner.cookie = await signIn(base, server, clock, owner.email, owner.password);
    r = await call(base, 'POST', '/v1/workspace/reopen', { cookie: owner.cookie, body: {} });
    assert.equal(r.status, 200, r.text);
    r = await call(base, 'POST', '/v1/workspace/close', { cookie: owner.cookie, body: { confirm: FIRM } });
    assert.equal(r.status, 200, r.text);
    clock.t = start + 29 * DAY + 31 * DAY;
    owner.cookie = await signIn(base, server, clock, owner.email, owner.password);
    r = await call(base, 'POST', '/v1/workspace/reopen', { cookie: owner.cookie, body: {} });
    assert.equal(r.status, 404, r.text);
    assert.equal(r.body.error, 'This portal has been deleted.');
  });
});

/** Two firms with everything a firm keeps on this server; the first is closed. */
async function twoFirms(base, server, clock) {
  const a = await firm(base, server, clock);
  await storeFile(base, a.owner.cookie);
  const two = WORKSPACE();
  two.investors[0].payment.bank.account = '000123456780';
  const save = await call(base, 'PUT', '/v1/workspace', { cookie: a.owner.cookie, body: { version: 1, ws: two } });
  assert.equal(save.status, 200, save.text);
  const inv = await person(base, server, clock, a.owner.ws, { kind: 'investor', investorId: 'HRC-1001', email: 'quentin.login@investor.example', name: 'Quentin Example' });
  const st = server.store;
  const accountA = st.list('accounts').find((x) => x.workspace === a.owner.ws).id;
  st.put('invitations', { id: 'inv_closing_a', workspace: a.owner.ws, investorId: 'HRC-1001', blobs: ['inb-closing-a'], submissionBlobs: ['ins-closing-a'], status: 'completed' });
  st.putBlob('inb-closing-a', Buffer.from('sealed onboarding of HRC-1001'));
  st.putBlob('ins-closing-a', Buffer.from('sealed submission of HRC-1001'));
  st.put('taxdocs', { id: 'txd_closing_a', workspace: a.owner.ws, investorId: 'HRC-1001', blob: 'txd-closing-a', title: 'K-1 for Quentin Example' });
  st.putBlob('txd-closing-a', Buffer.from('sealed K-1 of HRC-1001'));
  st.put('billing', { id: accountA, creditCents: 4500 });
  st.put('ledger', { id: 'led_closing_a', account: accountA, type: 'credit', cents: 4500 });
  st.put('filings', { id: 'fil_closing_a', account: accountA, workspace: a.owner.ws, kind: 'formD', status: 'filed' });
  // The other firm.
  const b = await call(base, 'POST', '/v1/auth/signup', { body: { firm: 'Other Firm LLC', name: 'Olive Other', email: 'olive@otherfirm.example', password: letters(16) } });
  assert.equal(b.status, 201, b.text);
  promote(server, b.cookie, clock.t);
  const wb = b.body.workspace.id;
  const putB = await call(base, 'PUT', '/v1/workspace', { cookie: b.cookie, body: { version: 0, ws: { v: 4, tenant: { name: 'Other Firm LLC' }, investors: [investor('OTH-1', 'Olga Holder')] } } });
  assert.equal(putB.status, 200, putB.text);
  st.put('invitations', { id: 'inv_closing_b', workspace: wb, investorId: 'OTH-1', blobs: ['inb-closing-b'], status: 'sent' });
  st.putBlob('inb-closing-b', Buffer.from('sealed onboarding of OTH-1'));
  st.put('taxdocs', { id: 'txd_closing_b', workspace: wb, investorId: 'OTH-1', blob: 'txd-closing-b' });
  st.putBlob('txd-closing-b', Buffer.from('sealed K-1 of OTH-1'));
  const closed = await call(base, 'POST', '/v1/workspace/close', { cookie: a.owner.cookie, body: { confirm: FIRM } });
  assert.equal(closed.status, 200, closed.text);
  return { a, inv, accountA, wb };
}
const snapshotOf = (st, wb) => JSON.stringify(Object.fromEntries(Object.entries(st.data()).filter(([k]) => k !== 'events' && k !== 'seen').map(([k, v]) => [k, Object.values(v || {}).filter((r) => r && (r.workspace === wb || r.id === wb)).map((r) => Object.assign({}, r, { updatedAt: '' }))])));

test('purge', async () => {
  const clock = { t: Date.parse('2026-12-07T15:00:00Z') };
  await withServer({ env: { DATA_KEY: key(), PUBLIC_URL: ORIGIN }, now: () => clock.t }, async (base, server) => {
    const { a, accountA, wb } = await twoFirms(base, server, clock);
    const st = server.store;
    const ws = a.owner.ws;
    const rec = st.get('workspaces', ws);
    const versionBlobs = rec.versions.map((n) => `wsv-${ws}-${n}`);
    const fileBlobs = Object.keys(rec.files).map((fid) => `wsf-${ws}-${sha(fid).slice(0, 40)}`);
    for (const k of versionBlobs.concat(fileBlobs)) assert.ok(st.getBlob(k), `${k} stored before`);
    const otherBefore = snapshotOf(st, wb);
    const otherBlobs = ['inb-closing-b', 'txd-closing-b', `wsv-${wb}-1`];

    assert.deepEqual(server.closing.purge(clock.t + 29 * DAY), [], 'nothing deleted before the 30 days');
    assert.ok(st.get('workspaces', ws));
    assert.deepEqual(server.closing.purge(clock.t + 31 * DAY), [ws]);

    for (const k of versionBlobs.concat(fileBlobs, ['inb-closing-a', 'ins-closing-a', 'txd-closing-a'])) assert.equal(st.getBlob(k), null, `${k} deleted`);
    assert.equal(st.get('workspaces', ws), null, 'the workspace record');
    assert.equal(st.list('accounts').filter((x) => x.workspace === ws).length, 0, 'the accounts record');
    assert.equal(st.list('people').filter((p) => p.workspace === ws).length, 0, 'people');
    assert.equal(st.list('sessions').filter((s) => s.workspace === ws).length, 0, 'sessions');
    assert.equal(st.get('invitations', 'inv_closing_a'), null, 'invitations');
    assert.equal(st.get('taxdocs', 'txd_closing_a'), null, 'tax documents');
    assert.equal(st.list('auditlog').filter((e) => e.workspace === ws).length, 0, 'change log entries');
    assert.equal(st.get('auditheads', ws), null, 'change log head');
    assert.deepEqual(st.get('billing', accountA).creditCents, 4500, 'billing stays');
    assert.ok(st.get('ledger', 'led_closing_a'), 'the ledger stays');
    assert.ok(st.get('filings', 'fil_closing_a'), 'filing orders stay');
    assert.ok(st.data().events.some((e) => e.type === 'portal_deleted' && e.workspace === ws));
    assert.equal(snapshotOf(st, wb), otherBefore, 'the other firm’s records are untouched');
    for (const k of otherBlobs) assert.ok(st.getBlob(k), `${k} of the other firm stays`);
  });
});

test('nothing left', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'closing-'));
  const file = join(dir, 'store.json');
  const store = openStore(file);
  const clock = { t: Date.parse('2026-12-07T15:00:00Z') };
  try {
    await withServer({ env: { DATA_KEY: key(), PUBLIC_URL: ORIGIN }, now: () => clock.t, store }, async (base, server) => {
      const { a, inv } = await twoFirms(base, server, clock);
      const st = server.store;
      const keptBefore = JSON.stringify([st.list('billing'), st.list('ledger'), st.list('filings')]);
      server.closing.purge(clock.t + 31 * DAY);
      st.flush();
      const needles = [a.owner.id, a.staff.id, inv.id, 'Pat Owner', 'Sam Staff', 'pat@harborridge.example', 'sam.staff@harborridge.example', 'quentin.login@investor.example', 'HRC-1001', 'HRC-1002', 'Quentin Example', 'Rosalind Sample', 'quentin.example@investor.example', ACCOUNT];
      const bytes = [readFileSync(file)].concat(readdirSync(`${file}.blobs`).map((n) => readFileSync(join(`${file}.blobs`, n))));
      const kept = Buffer.from(JSON.stringify([st.list('billing'), st.list('ledger'), st.list('filings')]));
      for (const n of needles) {
        assert.ok(!kept.includes(Buffer.from(n)), `the kept records hold none of ${n}`);
        for (const b of bytes) assert.ok(!b.includes(Buffer.from(n)), `nothing of the closed firm left: ${n}`);
      }
      assert.equal(JSON.stringify([st.list('billing'), st.list('ledger'), st.list('filings')]), keptBefore, 'the kept records are unchanged');
    });
  } finally {
    store.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
