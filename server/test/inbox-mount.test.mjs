// gate: tests 8
// Portal messages mounted on the integration server (plan 14-08; MS-07, MS-06): the investor's routes open only with a
// phase 15 investor session, the sponsor's only through phase 15's role guard with a team session, and every notice goes
// out through phase 13's renderer, mailer and sent log. Names here are invented (example.invalid); every key, password
// and token is made by the test.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, createHash } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { withServer } from './helpers.mjs';
import { openStore } from '../lib/store.mjs';

const ORIGIN = 'http://127.0.0.1';
const KEY = randomBytes(32).toString('base64');
const ABC = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const letters = (n) => Array.from(randomBytes(n), (b) => ABC[b % 52]).join('');
const sha = (x) => createHash('sha256').update(x).digest('hex');
const BODY = 'Your capital account statement is ready.';
const FIRM = { name: 'Kestrel Bay Partners', notifyEmail: 'ir@kestrelbay.example.invalid', supportEmail: 'help@kestrelbay.example.invalid' };

async function call(base, method, path, { body, cookie, origin = ORIGIN, bearer, room } = {}) {
  const h = {};
  if (body !== undefined) h['Content-Type'] = 'application/json';
  if (origin) h.Origin = origin;
  if (cookie) h.Cookie = cookie;
  if (bearer) h.Authorization = `Bearer ${bearer}`;
  if (room !== undefined) h['X-Room-Token'] = room;
  const res = await fetch(base + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* not JSON */
  }
  const set = res.headers.getSetCookie();
  return { status: res.status, body: json, text, headers: res.headers, cookie: set.length ? set[0].split(';')[0] : '' };
}
/** Stand in for 15-04's code step: the test writes its own session's stage and mfaAt. */
const promote = (server, cookie) => server.store.put('sessions', { id: sha(cookie.split('=')[1]), stage: 'full', mfaAt: new Date().toISOString() });

/** A firm signed up through the route (its Owner's session made full and email confirmed). */
async function owner(base, server, n = 'A') {
  const f = { firm: `Kestrel Bay Partners ${n}`, name: `Olive Owner ${n}`, email: `olive${n.toLowerCase()}@kestrelbay.example.invalid`, password: letters(16) };
  const r = await call(base, 'POST', '/v1/auth/signup', { body: f });
  assert.equal(r.status, 201, r.text);
  promote(server, r.cookie);
  server.store.put('workspaces', { id: r.body.workspace.id, confirmedAt: new Date().toISOString() });
  return { ws: r.body.workspace.id, cookie: r.cookie, person: r.body.person };
}
/** A team person of the role, signed in through the route and made full. */
async function member(base, server, ws, role) {
  const pw = letters(16);
  const email = `${role}.${letters(6).toLowerCase()}@kestrelbay.example.invalid`;
  const name = `${role[0].toUpperCase()}${role.slice(1)} Person`;
  const p = await server.signin.people.create({ workspace: ws, kind: 'team', role, email, name, password: pw });
  const s = await call(base, 'POST', '/v1/auth/signin', { body: { email, password: pw } });
  assert.equal(s.status, 200, s.text);
  promote(server, s.cookie);
  return { id: p.id, name, email, cookie: s.cookie };
}
/** An investor person for the investor id, signed in through the route (an investor's sign-in is full at once). */
async function investor(base, server, ws, investorId, name = 'Kim Bell') {
  const pw = letters(16);
  const email = `${investorId.toLowerCase()}.${letters(5).toLowerCase()}@example.invalid`;
  await server.signin.people.create({ workspace: ws, kind: 'investor', role: 'investor', investorId, email, name, password: pw });
  const s = await call(base, 'POST', '/v1/auth/signin', { body: { email, password: pw } });
  assert.equal(s.status, 200, s.text);
  assert.equal(s.body.stage, 'full', s.text);
  return { investorId, name, email, cookie: s.cookie };
}
/** What the console posts for one investor. */
const recipient = (inv, over = {}) => Object.assign({ party: { kind: 'investor', id: inv.investorId }, name: inv.name, email: inv.email, offeringId: 'off-kb-1', offerings: [{ id: 'off-kb-1', name: 'Kestrel Bay Fund I' }] }, over);

/** A server on a temporary store file, with a data key and no SMTP host (outbox mode). */
async function onServer(fn, { file } = {}) {
  const dir = file ? null : mkdtempSync(join(tmpdir(), 'inbox-mount-'));
  const path = file || join(dir, 'store.json');
  try {
    await withServer({ env: { DATA_KEY: KEY, PUBLIC_URL: ORIGIN }, store: openStore(path) }, (base, server) => fn(base, server, path));
  } finally {
    if (dir) rmSync(dir, { recursive: true, force: true });
  }
}

test('tracer', async () => {
  await onServer(async (base, server) => {
    const o = await owner(base, server);
    const staff = await member(base, server, o.ws, 'team');
    const kim = await investor(base, server, o.ws, 'KB-1001');

    const sent = await call(base, 'POST', '/v1/inbox/messages', { cookie: staff.cookie, body: { recipients: [recipient(kim)], body: BODY, firm: FIRM } });
    assert.equal(sent.status, 201, sent.text);
    assert.equal(sent.body.messages.length, 1);

    const mine = await call(base, 'GET', '/v1/my-inbox', { cookie: kim.cookie });
    assert.equal(mine.status, 200, mine.text);
    assert.equal(mine.body.messages.length, 1);
    assert.equal(mine.body.messages[0].body, BODY);
    assert.equal(mine.body.messages[0].from, 'firm');
    assert.equal(mine.body.firm.name, FIRM.name);

    const replied = await call(base, 'POST', '/v1/my-inbox/messages', { cookie: kim.cookie, body: { threadId: mine.body.messages[0].threadId, body: 'Thank you, I have it.' } });
    assert.equal(replied.status, 201, replied.text);

    const up = await call(base, 'GET', '/v1/inbox/updates', { cookie: staff.cookie });
    assert.equal(up.status, 200, up.text);
    const replies = up.body.items.filter((x) => x.type === 'message');
    assert.equal(replies.length, 1, 'the reply once');
    assert.equal(replies[0].body, 'Thank you, I have it.');
    assert.equal(replies[0].from, 'party');
    const again = await call(base, 'GET', `/v1/inbox/updates?since=${up.body.order}`, { cookie: staff.cookie });
    assert.equal(again.body.items.filter((x) => x.type === 'message').length, 0, 'not twice');

    const box = await call(base, 'GET', '/v1/outbox', { cookie: staff.cookie });
    assert.equal(box.status, 200, box.text);
    const notices = box.body.messages.filter((m) => m.kind === 'message_notice');
    assert.equal(notices.length, 1, 'one notice to the investor');
    const n = notices[0];
    assert.equal(n.to, kim.email);
    for (const part of [n.subject, n.text, n.html]) assert.ok(!part.includes(BODY) && !/capital account statement/i.test(part), 'no message text in the notice');
    const link = (n.text.match(/https?:\/\/\S+/g) || []).find((u) => u.includes('#'));
    assert.ok(link && link.endsWith('#messages'), `the link ends #messages: ${link}`);
  });
});
