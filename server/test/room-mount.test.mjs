// gate: tests 6
// The data room mounted on the integration server (plan 14-08; MS-15, MS-07): the firm's room routes open only through
// phase 15's role guard with a team session, a prospect's only with that prospect's room link (X-Room-Token), and that
// link opens nothing else. Names here are invented (example.invalid); fixture PDFs are drawn with the shipped writer
// with invented text only; every key, password and token is made by the test.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, createHash } from 'node:crypto';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { withServer } from './helpers.mjs';
import { openStore } from '../lib/store.mjs';
import { REFUSALS } from '../lib/roles.mjs';

const require = createRequire(import.meta.url);
const L = require(fileURLToPath(new URL('../../assets/vendor/pdfwrite/write.js', import.meta.url)));
const ORIGIN = 'http://127.0.0.1';
const KEY = randomBytes(32).toString('base64');
const ABC = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const letters = (n) => Array.from(randomBytes(n), (b) => ABC[b % 52]).join('');
const sha = (x) => createHash('sha256').update(x).digest('hex');
const FIRM = { name: 'Kestrel Bay Partners', notifyEmail: 'ir@kestrelbay.example.invalid', supportEmail: 'help@kestrelbay.example.invalid', postalAddress: '100 Example Street, Suite 0, Nowhere, ZZ 00000' };
const NDA_TEXT = 'The recipient keeps the documents in this room confidential and uses them only to consider the offering.';
const BASIS = { kind: 'investor', since: '2025-03-01', introducedBy: '', note: 'Invested with the firm in its first fund', enough: true };
const ONE = { name: 'Prospect Quill', email: 'prospect.quill@example.invalid' };
const PORTAL = 'https://portal.example.invalid/portal.html?tenant=kb';
const S506B = 'Record how you know this person before inviting them (Rule 506(b)).';

async function call(base, method, path, { body, cookie, origin = ORIGIN, bearer, room } = {}) {
  const h = {};
  if (body !== undefined) h['Content-Type'] = 'application/json';
  if (origin) h.Origin = origin;
  if (cookie) h.Cookie = cookie;
  if (bearer) h.Authorization = `Bearer ${bearer}`;
  if (room !== undefined) h['X-Room-Token'] = room;
  const res = await fetch(base + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
  const bytes = Buffer.from(await res.arrayBuffer());
  let json = null;
  try {
    json = JSON.parse(bytes.toString('utf8'));
  } catch {
    /* not JSON */
  }
  const set = res.headers.getSetCookie();
  return { status: res.status, body: json, bytes, text: bytes.toString('utf8').slice(0, 400), headers: res.headers, cookie: set.length ? set[0].split(';')[0] : '' };
}
const promote = (server, cookie) => server.store.put('sessions', { id: sha(cookie.split('=')[1]), stage: 'full', mfaAt: new Date().toISOString() });
async function owner(base, server, n = 'A') {
  const f = { firm: `Kestrel Bay Partners ${n}`, name: `Olive Owner ${n}`, email: `olive${n.toLowerCase()}@kestrelbay.example.invalid`, password: letters(16) };
  const r = await call(base, 'POST', '/v1/auth/signup', { body: f });
  assert.equal(r.status, 201, r.text);
  promote(server, r.cookie);
  server.store.put('workspaces', { id: r.body.workspace.id, confirmedAt: new Date().toISOString() });
  return { ws: r.body.workspace.id, cookie: r.cookie };
}
async function member(base, server, ws, role, extra = {}) {
  const pw = letters(16);
  const email = `${role}.${letters(6).toLowerCase()}@kestrelbay.example.invalid`;
  const name = `${role[0].toUpperCase()}${role.slice(1)} Person`;
  const p = await server.signin.people.create(Object.assign({ workspace: ws, kind: 'team', role, email, name, password: pw }, extra));
  const s = await call(base, 'POST', '/v1/auth/signin', { body: { email, password: pw } });
  assert.equal(s.status, 200, s.text);
  promote(server, s.cookie);
  return { id: p.id, name, email, cookie: s.cookie };
}
const accountant = (base, server, ws) => member(base, server, ws, 'accountant', { endsOn: new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10) });

/** A two-page invented memorandum drawn with the shipped writer. */
async function memo() {
  const doc = await L.PDFDocument.create();
  const font = await doc.embedFont(L.StandardFonts.Helvetica);
  for (let n = 1; n <= 2; n++) {
    const page = doc.addPage([612, 792]);
    page.drawText(`Private placement memorandum (sample), page ${n}`, { x: 56, y: 730, size: 14, font });
    page.drawText('An invented offering prepared only to test the data room.', { x: 56, y: 700, size: 11, font });
  }
  return Buffer.from(await doc.save({ useObjectStreams: false }));
}

async function onServer(fn, { env = {} } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'room-mount-'));
  const file = join(dir, 'store.json');
  const store = openStore(file);
  try {
    await withServer({ env: Object.assign({ DATA_KEY: KEY, PUBLIC_URL: ORIGIN }, env), store }, (base, server) => fn(base, server, file));
  } finally {
    store.close();
    rmSync(dir, { recursive: true, force: true });
  }
}
/** A 506(b) room opened by the person; returns its id. */
async function openRoom(base, who) {
  const r = await call(base, 'POST', '/v1/rooms', { cookie: who.cookie, body: { offering: { id: 'off-kb-2', name: 'Kestrel Bay Fund II', exemption: 'Rule 506(b)' }, firm: FIRM, nda: { title: 'Confidentiality agreement', text: NDA_TEXT }, download: 'off' } });
  assert.equal(r.status, 201, r.text);
  return r.body.id;
}
const invite = (base, who, roomId, over = {}) => call(base, 'POST', `/v1/rooms/${roomId}/prospects`, { cookie: who.cookie, body: Object.assign({ name: ONE.name, email: ONE.email, basis: BASIS, portalUrl: PORTAL }, over) });
async function invited(base, who, roomId) {
  const r = await invite(base, who, roomId);
  assert.equal(r.status, 201, r.text);
  return Object.assign({ token: r.body.link.split('#room-')[1] }, r.body);
}

test('tracer', async () => {
  await onServer(async (base, server) => {
    const o = await owner(base, server);
    const staff = await member(base, server, o.ws, 'team');
    const roomId = await openRoom(base, staff);
    const original = await memo();
    const d = await call(base, 'POST', `/v1/rooms/${roomId}/documents`, { cookie: staff.cookie, body: { title: 'Private placement memorandum', fileName: 'KB_Fund_II_PPM.pdf', pdf: original.toString('base64') } });
    assert.equal(d.status, 201, d.text);
    const p = await invited(base, staff, roomId);
    assert.match(p.token, /^[A-Za-z0-9_-]{43}$/);

    const page = await call(base, 'GET', '/v1/room', { room: p.token });
    assert.equal(page.status, 200, page.text);
    assert.equal(page.body.nda.text, NDA_TEXT);
    const agree = await call(base, 'POST', '/v1/room/nda', { room: p.token, body: { name: ONE.name, ticked: true, version: page.body.nda.version } });
    assert.equal(agree.status, 200, agree.text);
    const got = await call(base, 'GET', `/v1/room/documents/${d.body.id}`, { room: p.token });
    assert.equal(got.status, 200, got.text);
    assert.equal(got.headers.get('content-type'), 'application/pdf');
    assert.ok(got.headers.get('x-view-id'), 'a view id');
    assert.ok(got.bytes.subarray(0, 5).toString('latin1') === '%PDF-' && !got.bytes.equals(original), 'a stamped copy, not the clean file');

    const act = await call(base, 'GET', `/v1/rooms/${roomId}/activity`, { cookie: staff.cookie });
    assert.equal(act.status, 200, act.text);
    assert.ok(act.body.items.some((i) => i.kind === 'nda_agreed' || i.kind === 'assent' || /nda/.test(i.kind)), JSON.stringify(act.body.items.map((i) => i.kind)));
  });
});

test('token scope', async () => {
  await onServer(async (base, server) => {
    const o = await owner(base, server);
    const staff = await member(base, server, o.ws, 'team');
    const roomId = await openRoom(base, staff);
    const p = await invited(base, staff, roomId);
    for (const [method, path] of [['GET', '/v1/my-inbox'], ['GET', '/v1/inbox/updates'], ['GET', `/v1/rooms/${roomId}/activity`], ['GET', '/v1/workspace'], ['GET', '/v1/invitations'], ['POST', '/v1/rooms']]) {
      const r = await call(base, method, path, { room: p.token, body: method === 'POST' ? {} : undefined });
      assert.deepEqual([r.status, r.body], [401, { error: 'Not authorized' }], `the room link on ${method} ${path}`);
      const both = await call(base, method, path, { room: p.token, cookie: staff.cookie, body: method === 'POST' ? {} : undefined });
      assert.equal(both.status, 401, `the room link beside a session on ${method} ${path}`);
    }
    for (const path of ['/v1/room', '/v1/room/nda']) {
      const r = await call(base, path === '/v1/room' ? 'GET' : 'POST', path, { cookie: staff.cookie, body: path === '/v1/room' ? undefined : {} });
      assert.deepEqual([r.status, r.body], [401, { error: 'Not authorized' }], `a session without the room link on ${path}`);
    }
    assert.equal((await call(base, 'GET', '/v1/room', { room: p.token })).status, 200, 'the link itself still works');
  });
});

test('roles', async () => {
  const ADMIN = letters(32);
  await onServer(
    async (base, server) => {
      const o = await owner(base, server);
      const staff = await member(base, server, o.ws, 'team');
      const ro = await member(base, server, o.ws, 'readonly');
      const acc = await accountant(base, server, o.ws);
      const roomId = await openRoom(base, staff);
      assert.equal((await call(base, 'GET', `/v1/rooms/${roomId}/activity`, { cookie: ro.cookie })).status, 200, 'Read-only reads the activity');
      const roInvite = await invite(base, ro, roomId);
      assert.deepEqual([roInvite.status, roInvite.body], [403, { error: REFUSALS.operate, code: 'role' }]);
      const accAct = await call(base, 'GET', `/v1/rooms/${roomId}/activity`, { cookie: acc.cookie });
      assert.deepEqual([accAct.status, accAct.body], [403, { error: REFUSALS.personal, code: 'role' }]);
      const accts = await call(base, 'GET', '/v1/admin/accounts', { bearer: ADMIN, origin: '' });
      const acct = accts.body.accounts.find((a) => a.workspace === o.ws);
      const rot = await call(base, 'POST', `/v1/admin/accounts/${acct.id}/token`, { bearer: ADMIN, origin: '', body: {} });
      assert.equal(rot.status, 200, rot.text);
      for (const [method, path] of [['GET', `/v1/rooms/${roomId}/activity`], ['POST', '/v1/rooms']]) {
        const r = await call(base, method, path, { bearer: rot.body.token, origin: '', body: method === 'POST' ? {} : undefined });
        assert.equal(r.status, 403, `an account token on ${method} ${path}: ${r.text}`);
      }
    },
    { env: { ADMIN_TOKEN: ADMIN } }
  );
});

test('basis', async () => {
  await onServer(async (base, server) => {
    const o = await owner(base, server);
    const staff = await member(base, server, o.ws, 'team');
    const roomId = await openRoom(base, staff);
    for (const over of [{ basis: null }, { basis: null, regime: '506c', exemption: 'Rule 506(c)', offering: { exemption: 'Rule 506(c)' } }, { basis: { kind: 'investor', since: '2025-03-01' }, regime: 'other' }]) {
      const r = await invite(base, staff, roomId, over);
      assert.deepEqual([r.status, r.body && r.body.error], [422, S506B], JSON.stringify(over));
    }
    const act = await call(base, 'GET', `/v1/rooms/${roomId}/activity`, { cookie: staff.cookie });
    assert.ok(!act.body.items.some((i) => i.kind === 'prospect_invited'), 'nothing was stored');
  });
});

test('workspaces', async () => {
  await onServer(async (base, server) => {
    const a = await owner(base, server, 'A');
    const staff = await member(base, server, a.ws, 'team');
    const roomId = await openRoom(base, staff);
    const b = await owner(base, server, 'B');
    const other = await member(base, server, b.ws, 'team');
    assert.equal((await call(base, 'GET', `/v1/rooms/${roomId}/activity`, { cookie: other.cookie })).status, 404);
    assert.equal((await call(base, 'GET', `/v1/rooms/${roomId}/record`, { cookie: other.cookie })).status, 404);
    const doc = await call(base, 'POST', `/v1/rooms/${roomId}/documents`, { cookie: other.cookie, body: { title: 'x', fileName: 'x.pdf', pdf: (await memo()).toString('base64'), workspace: a.ws } });
    assert.equal(doc.status, 404, doc.text);
    assert.equal((await invite(base, other, roomId)).status, 404);
    assert.equal((await call(base, 'GET', `/v1/rooms/${roomId}/activity`, { cookie: staff.cookie })).status, 200, "the room's own firm still reads it");
  });
});

test('store', async () => {
  await onServer(async (base, server, file) => {
    const o = await owner(base, server);
    const staff = await member(base, server, o.ws, 'team');
    const roomId = await openRoom(base, staff);
    const p = await invited(base, staff, roomId);
    const page = await call(base, 'GET', '/v1/room', { room: p.token });
    assert.equal((await call(base, 'POST', '/v1/room/nda', { room: p.token, body: { name: ONE.name, ticked: true, version: page.body.nda.version } })).status, 200);
    assert.equal((await call(base, 'POST', '/v1/room/interest', { room: p.token, body: { kind: 'changed', cents: 25000000, cls: 'A', note: 'Prefers the A class' } })).status, 200);
    await new Promise((r) => setTimeout(r, 200)); // the store writes its file 50 ms after a change
    const text = readFileSync(file, 'utf8');
    const data = JSON.parse(text);
    assert.ok(data.rooms && Object.keys(data.rooms).length > 0, 'the store file holds the rooms collection');
    for (const secret of [ONE.name, ONE.email, NDA_TEXT, BASIS.note, 'Prefers the A class', p.token]) assert.ok(!text.includes(secret), `the store file holds ${secret}`);
  });
});
