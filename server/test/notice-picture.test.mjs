// gate: tests 2
// An update's picture (plan 19-47; 19-22 BR-18, O29; 19-05 ROLES TABLE: post-picture is a configure key): a notice may
// carry picture (a picture id of tenant.pictures) and pictureAlt. Setting or changing a notice's picture needs 'configure'
// on the server, as the console's key does; a notice without one needs 'operate' as before. The investor reads the notice
// with its picture and description. Every password and picture is made by the test.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, createHash } from 'node:crypto';
import { withServer } from './helpers.mjs';
import { REFUSALS } from '../lib/roles.mjs';

const ORIGIN = 'http://127.0.0.1';
const key = () => randomBytes(32).toString('base64');
const ABC = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const letters = (n) => Array.from(randomBytes(n), (b) => ABC[b % 52]).join('');
const sha = (x) => createHash('sha256').update(x).digest('hex');
const env = () => ({ NODE_ENV: 'test', DATA_KEY: key(), PUBLIC_URL: ORIGIN, AUTH_SIGNIN_PER_15MIN: '1000' });

async function call(base, method, path, { body, cookie } = {}) {
  const h = { Origin: ORIGIN };
  if (body !== undefined) h['Content-Type'] = 'application/json';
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
const promote = (server, cookie) => server.store.put('sessions', { id: sha(cookie.split('=')[1]), stage: 'full', mfaAt: new Date().toISOString() });
async function owner(base, server) {
  const r = await call(base, 'POST', '/v1/auth/signup', { body: { firm: 'Harbor Ridge Capital', name: 'Pat Owner', email: 'pat@harborridge.example', password: letters(16) } });
  assert.equal(r.status, 201, r.text);
  promote(server, r.cookie);
  return { ws: r.body.workspace.id, cookie: r.cookie };
}
async function person(base, server, ws, { kind = 'team', role = 'admin', investorId = '', email, name }) {
  const password = letters(16);
  await server.signin.people.create(Object.assign({ workspace: ws, kind, role: kind === 'investor' ? 'investor' : role, email, name, password }, kind === 'investor' ? { investorId } : {}));
  const s = await call(base, 'POST', '/v1/auth/signin', { body: { email, password } });
  assert.equal(s.status, 200, s.text);
  promote(server, s.cookie);
  return { cookie: s.cookie };
}
const PIC = 'pic-0123456789abcdef';
const WORKSPACE = () => ({
  v: 4,
  tenant: { id: 'harbor-ridge-capital', name: 'Harbor Ridge Capital', shortName: 'Harbor Ridge', pictures: [{ id: PIC, small: '', w: 1600, h: 900, bytes: 633, type: 'image/jpeg', kind: 'photo', alt: '', decorative: false, focal: { x: 50, y: 50 }, added: '2026-12-01' }] },
  offerings: [{ id: 'HRC-F1', name: 'Harbor Ridge Fund I', shortName: 'Fund I', type: 'Fund', status: 'Active' }],
  investors: [{ id: 'inv-1', title: 'Investor One', contact: 'Investor One', type: 'individual', email: 'one@investor.example', positions: [{ offeringId: 'HRC-F1', amount: 100000, date: '2025-01-15' }] }],
  notices: [],
  docs: [],
  requests: [],
  runs: [],
  calls: []
});
const notice = (id, extra = {}) => Object.assign({ id, date: '2026-12-07', kind: 'custom', audience: 'all', investors: [], includePending: true, quarter: '', docName: '', subject: 'The stairwells are finished', body: 'Ahead of schedule.', recipients: ['inv-1'], sentBy: 'sponsor', sentByName: 'Sam' }, extra);
async function save(base, who, fn) {
  const cur = await call(base, 'GET', '/v1/workspace', { cookie: who.cookie });
  const version = cur.status === 200 ? cur.body.version : 0;
  const ws = cur.status === 200 && cur.body.ws && cur.body.ws.tenant ? cur.body.ws : WORKSPACE();
  fn(ws);
  return call(base, 'PUT', '/v1/workspace', { cookie: who.cookie, body: { version, ws } });
}

test('1 a notice with a picture needs configure; one without needs operate as before', async () => {
  await withServer({ env: env() }, async (base, server) => {
    const o = await owner(base, server);
    assert.equal((await save(base, o, () => {})).status, 200);
    const staff = await person(base, server, o.ws, { role: 'team', email: 'sam@harborridge.example', name: 'Sam Staff' });
    const refused = await save(base, staff, (ws) => ws.notices.push(notice('n-1', { picture: PIC, pictureAlt: 'A stairwell' })));
    assert.equal(refused.status, 403, refused.text);
    assert.equal(refused.body.error, REFUSALS.configure);
    const plain = await save(base, staff, (ws) => ws.notices.push(notice('n-1')));
    assert.equal(plain.status, 200, 'Staff still send a notice without a picture');
    const add = await save(base, staff, (ws) => Object.assign(ws.notices[0], { picture: PIC }));
    assert.equal(add.status, 403, 'nor add one to a stored notice');
    const admin = await person(base, server, o.ws, { role: 'admin', email: 'ada@harborridge.example', name: 'Ada Admin' });
    const ok = await save(base, admin, (ws) => ws.notices.push(notice('n-2', { picture: PIC, pictureAlt: 'A stairwell' })));
    assert.equal(ok.status, 200, ok.text);
    const later = await save(base, staff, (ws) => ws.notices.push(notice('n-3')));
    assert.equal(later.status, 200, "a stored notice's picture does not stop Staff sending the next one");
  });
});

test('2 the investor reads the notice with its picture and description', async () => {
  await withServer({ env: env() }, async (base, server) => {
    const o = await owner(base, server);
    assert.equal((await save(base, o, (ws) => ws.notices.push(notice('n-1', { picture: PIC, pictureAlt: 'A stairwell' })))).status, 200);
    const one = await person(base, server, o.ws, { kind: 'investor', investorId: 'inv-1', email: 'one.login@investor.example', name: 'Investor One' });
    const r = await call(base, 'GET', '/v1/workspace', { cookie: one.cookie });
    assert.equal(r.status, 200, r.text);
    const n = r.body.ws.notices.find((x) => x.id === 'n-1');
    assert.equal(n.picture, PIC);
    assert.equal(n.pictureAlt, 'A stairwell');
  });
});
