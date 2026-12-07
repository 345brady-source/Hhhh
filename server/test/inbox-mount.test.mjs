// gate: tests 8
// Portal messages mounted on the integration server (plan 14-08; MS-07, MS-06): the investor's routes open only with a
// phase 15 investor session, the sponsor's only through phase 15's role guard with a team session, and every notice goes
// out through phase 13's renderer, mailer and sent log. Names here are invented (example.invalid); every key, password
// and token is made by the test.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, createHash } from 'node:crypto';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import vm from 'node:vm';
import { withServer } from './helpers.mjs';
import { openStore } from '../lib/store.mjs';
import { chainText, PATTERNS, fileKind } from '../lib/inbox.mjs';
import { REFUSALS } from '../lib/roles.mjs';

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
/** An Accountant whose access runs for another month. */
const accountant = (base, server, ws) => member(base, server, ws, 'accountant', { endsOn: new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10) });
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
async function onServer(fn, { file, env = {} } = {}) {
  const dir = file ? null : mkdtempSync(join(tmpdir(), 'inbox-mount-'));
  const path = file || join(dir, 'store.json');
  const store = openStore(path);
  try {
    await withServer({ env: Object.assign({ DATA_KEY: KEY, PUBLIC_URL: ORIGIN }, env), store }, (base, server) => fn(base, server, path));
  } finally {
    store.close();
    if (dir) rmSync(dir, { recursive: true, force: true });
  }
}
const PDF = Buffer.from('%PDF-1.7\n% an invented statement\ntrailer << >>\n%%EOF\n');
/** The firm's message to the investors, through the real route. */
const sendTo = (base, who, invs, body = BODY, over = {}) => call(base, 'POST', '/v1/inbox/messages', { cookie: who.cookie, body: Object.assign({ recipients: invs.map((i) => recipient(i)), body, firm: FIRM }, over) });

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

test('scope', async () => {
  await onServer(async (base, server) => {
    const o = await owner(base, server);
    const staff = await member(base, server, o.ws, 'team');
    const kim = await investor(base, server, o.ws, 'KB-1001');
    const lee = await investor(base, server, o.ws, 'KB-1002', 'Lee Moss');
    const sent = await sendTo(base, staff, [kim], BODY, { attachments: [{ name: 'Statement.pdf', base64: PDF.toString('base64') }] });
    assert.equal(sent.status, 201, sent.text);
    const att = sent.body.messages[0].attachments[0].id;
    const thread = sent.body.messages[0].threadId;
    assert.equal((await call(base, 'GET', `/v1/my-inbox/attachments/${att}`, { cookie: kim.cookie })).status, 200, 'the investor opens their own file');
    assert.equal((await call(base, 'GET', `/v1/my-inbox/attachments/${att}`, { cookie: lee.cookie })).status, 404);
    assert.equal((await call(base, 'POST', '/v1/my-inbox/read', { cookie: lee.cookie, body: { threadId: thread } })).status, 404);
    assert.equal((await call(base, 'POST', '/v1/my-inbox/messages', { cookie: lee.cookie, body: { threadId: thread, body: 'Hello.' } })).status, 404);
    assert.equal((await call(base, 'GET', '/v1/my-inbox', { cookie: lee.cookie })).body.messages.length, 0);

    // Another firm with an investor of the same id: naming the first workspace changes nothing.
    const b = await owner(base, server, 'B');
    const kimB = await investor(base, server, b.ws, 'KB-1001', 'Kim Bell');
    const theirs = await call(base, 'GET', `/v1/my-inbox?workspace=${encodeURIComponent(o.ws)}`, { cookie: kimB.cookie });
    assert.equal(theirs.status, 200, theirs.text);
    assert.equal(theirs.body.messages.length, 0, "another workspace's investor of the same id sees nothing");
    assert.equal((await call(base, 'POST', '/v1/my-inbox/messages', { cookie: kimB.cookie, body: { workspace: o.ws, threadId: thread, body: 'Hello.' } })).status, 404);
    assert.equal((await call(base, 'GET', `/v1/my-inbox/attachments/${att}?workspace=${encodeURIComponent(o.ws)}`, { cookie: kimB.cookie })).status, 404);
    const staffB = await member(base, server, b.ws, 'team');
    const upB = await call(base, 'GET', `/v1/inbox/updates?workspace=${encodeURIComponent(o.ws)}`, { cookie: staffB.cookie });
    assert.equal(upB.status, 200, upB.text);
    assert.equal(upB.body.items.length, 0, "the other firm's people read their own workspace only");
    const sentB = await sendTo(base, staffB, [kimB], 'Hello from the second firm.', { workspace: o.ws });
    assert.equal(sentB.status, 201, sentB.text);
    assert.equal((await call(base, 'GET', '/v1/my-inbox', { cookie: kim.cookie })).body.messages.length, 1, 'a workspace in the body changes nothing');
  });
});

test('roles', async () => {
  await onServer(async (base, server) => {
    const o = await owner(base, server);
    const staff = await member(base, server, o.ws, 'team');
    const ro = await member(base, server, o.ws, 'readonly');
    const acc = await accountant(base, server, o.ws);
    const kim = await investor(base, server, o.ws, 'KB-1001');
    const sent = await sendTo(base, staff, [kim], BODY, { attachments: [{ name: 'Statement.pdf', base64: PDF.toString('base64') }] });
    assert.equal(sent.status, 201, sent.text);
    const att = sent.body.messages[0].attachments[0].id;
    await call(base, 'POST', '/v1/my-inbox/read', { cookie: kim.cookie, body: { threadId: sent.body.messages[0].threadId } });

    const up = await call(base, 'GET', '/v1/inbox/updates', { cookie: ro.cookie });
    assert.equal(up.status, 200, up.text);
    assert.ok(up.body.items.some((x) => x.type === 'read'), 'Read-only reads the updates');
    assert.equal((await call(base, 'GET', `/v1/inbox/attachments/${att}`, { cookie: ro.cookie })).status, 200, 'Read-only opens attachments');
    const roSend = await sendTo(base, ro, [kim]);
    assert.deepEqual([roSend.status, roSend.body], [403, { error: REFUSALS.operate, code: 'role' }]);
    const roRead = await call(base, 'POST', '/v1/inbox/read', { cookie: ro.cookie, body: { threadId: sent.body.messages[0].threadId } });
    assert.equal(roRead.status, 403);
    const accUp = await call(base, 'GET', '/v1/inbox/updates', { cookie: acc.cookie });
    assert.deepEqual([accUp.status, accUp.body], [403, { error: REFUSALS.personal, code: 'role' }]);
    assert.equal((await call(base, 'GET', `/v1/inbox/attachments/${att}`, { cookie: acc.cookie })).status, 403);

    const log = await call(base, 'GET', '/v1/audit', { cookie: o.cookie });
    assert.equal(log.status, 200, log.text);
    const refused = log.body.entries.filter((e) => e.action === 'Refused').map((e) => [e.personName, e.detail]);
    assert.ok(refused.some(([who, d]) => who === ro.name && d === 'POST /v1/inbox/messages: operate'), JSON.stringify(refused));
    assert.ok(refused.some(([who, d]) => who === acc.name && d === 'GET /v1/inbox/updates: personal'), JSON.stringify(refused));
  });
});

test('no session', async () => {
  const ADMIN = letters(32);
  await onServer(
    async (base, server) => {
      const o = await owner(base, server);
      const list = await call(base, 'GET', '/v1/admin/accounts', { bearer: ADMIN, origin: '' });
      const acct = list.body.accounts.find((a) => a.workspace === o.ws);
      const rot = await call(base, 'POST', `/v1/admin/accounts/${acct.id}/token`, { bearer: ADMIN, origin: '', body: {} });
      assert.equal(rot.status, 200, rot.text);
      const token = rot.body.token;
      const staff = await member(base, server, o.ws, 'team');

      const none = await call(base, 'GET', '/v1/my-inbox');
      assert.deepEqual([none.status, none.body], [401, { error: 'Sign in to read your messages.' }]);
      assert.equal((await call(base, 'GET', '/v1/inbox/updates')).status, 401);
      assert.equal((await call(base, 'POST', '/v1/inbox/messages', { body: { recipients: [] } })).status, 401);

      for (const path of ['/v1/my-inbox', '/v1/inbox/updates']) {
        const r = await call(base, 'GET', path, { bearer: token, origin: '' });
        assert.equal(r.status, 403, `an account token on ${path}: ${r.text}`);
      }
      const team = await call(base, 'GET', '/v1/my-inbox', { cookie: staff.cookie });
      assert.equal(team.status, 403, `a team person on the investor's route: ${team.text}`);

      const room = 'A'.repeat(43);
      for (const path of ['/v1/my-inbox', '/v1/inbox/updates']) {
        const r = await call(base, 'GET', path, { room });
        assert.deepEqual([r.status, r.body], [401, { error: 'Not authorized' }], `a room token on ${path}`);
      }
    },
    { env: { ADMIN_TOKEN: ADMIN } }
  );
});

const GROW = 'Messages and data room records cannot be changed or removed.';
test('sections', async () => {
  await onServer(async (base, server) => {
    const o = await owner(base, server);
    const staff = await member(base, server, o.ws, 'team');
    const acc = await accountant(base, server, o.ws);
    const msg = (n, body) => ({ id: `m${n}`, seq: n, threadId: 't1', from: 'firm', author: 'Staff Person', body, at: `2027-01-2${n}T10:00:00Z`, attachments: [], prev: '', hash: `h${n}`, readAt: '', notice: null });
    const ws = {
      investors: [{ id: 'KB-1001', title: 'Kim Bell' }],
      inbox: { v: 1, threads: [{ id: 't1', party: { kind: 'investor', id: 'KB-1001' }, offeringId: '' }], messages: [msg(1, 'First note.'), msg(2, 'Second note.')] },
      rooms: [{ id: 'r1', offeringId: 'off-kb-1', events: [{ seq: 1, kind: 'opened' }, { seq: 2, kind: 'doc_added' }] }]
    };
    const first = await call(base, 'PUT', '/v1/workspace', { cookie: o.cookie, body: { version: 0, ws } });
    assert.equal(first.status, 200, first.text);
    let version = first.body.version;
    const save = (next) => call(base, 'PUT', '/v1/workspace', { cookie: staff.cookie, body: { version, ws: next } });
    const copy = () => JSON.parse(JSON.stringify(ws));

    const dropped = copy();
    dropped.inbox.messages.pop();
    const changed = copy();
    changed.inbox.messages[0].body = 'First note, edited.';
    const roomCut = copy();
    roomCut.rooms[0].events.pop();
    const roomGone = copy();
    roomGone.rooms = [];
    for (const [label, next] of [['a dropped message', dropped], ['a changed message', changed], ['a dropped room event', roomCut], ['a dropped room', roomGone]]) {
      const r = await save(next);
      assert.deepEqual([r.status, r.body && r.body.error], [403, GROW], `${label}: ${r.text}`);
    }
    const now = await call(base, 'GET', '/v1/workspace', { cookie: o.cookie });
    assert.equal(now.body.version, version, 'nothing is stored');
    assert.deepEqual(now.body.ws.inbox.messages.map((m) => m.body), ['First note.', 'Second note.']);

    const grown = copy();
    grown.inbox.messages[0].readAt = '2027-01-23T09:00:00Z';
    grown.inbox.messages[0].notice = { status: 'sent' };
    grown.inbox.messages.push(msg(3, 'Third note.'));
    grown.rooms[0].events.push({ seq: 3, kind: 'prospect_invited' });
    const ok = await save(grown);
    assert.equal(ok.status, 200, ok.text);
    version = ok.body.version;
    assert.equal(version, first.body.version + 1);

    const read = await call(base, 'GET', '/v1/workspace', { cookie: acc.cookie });
    assert.equal(read.status, 200, read.text);
    assert.ok(!('inbox' in read.body.ws) && !('rooms' in read.body.ws), 'an Accountant reads no inbox or rooms section');
    assert.ok('investors' in read.body.ws);
  });
});

test('recipe', async () => {
  const require = createRequire(import.meta.url);
  const src = readFileSync(fileURLToPath(new URL('../../assets/js/inbox.js', import.meta.url)), 'utf8');
  const hex = (x) => createHash('sha256').update(typeof x === 'string' ? Buffer.from(x, 'utf8') : Buffer.from(x)).digest('hex');
  const NS = { EDITION: { diy: true }, audit: { sha256: hex, log() {} }, views: {} };
  const document = { readyState: 'complete', currentScript: null, head: { appendChild() {} }, createElement: () => ({ remove() {} }), addEventListener() {} };
  const ctx = vm.createContext({ window: { CVPortal: NS }, document, TextDecoder, URL, Uint8Array, ArrayBuffer, Promise });
  vm.runInContext(src, ctx, { filename: 'inbox.js' });
  const I = NS.inbox;
  assert.ok(I && typeof I.chainText === 'function', 'the self-serve model loads');

  const samples = [
    { seq: 1, at: '2027-01-20T15:00:00Z', threadId: 'ixt_a', from: 'firm', author: 'Staff Person', body: 'Your capital account statement is ready.', attachments: [{ sha256: 'a'.repeat(64) }] },
    { seq: 2, at: '2027-01-20T15:05:00Z', threadId: 'ixt_a', from: 'party', author: 'Kim Bell', body: 'Thank you — received. Ünïcode too.', attachments: [] },
    { seq: 3, at: '2027-01-21T09:00:00Z', threadId: 'ixt_b', from: 'firm', author: 'Staff Person', body: 'A correction.', attachments: [{ sha256: 'b'.repeat(64) }, { sha256: 'c'.repeat(64) }], broadcastId: 'bc_1', correctionOf: 'ixm_1' }
  ];
  let prevB = '0'.repeat(64);
  let prevS = '0'.repeat(64);
  for (const m of samples) {
    const hb = NS.audit.sha256(I.chainText(prevB, m));
    const hs = hex(chainText(prevS, m));
    assert.equal(hb, hs, `message ${m.seq}: the same hash`);
    prevB = hb;
    prevS = hs;
  }

  const shape = (list) => Array.from(list).map((r) => `${r.source}/${r.flags}`);
  const emails = require(fileURLToPath(new URL('../../assets/js/emails.js', import.meta.url)));
  assert.deepEqual(shape(I.PATTERNS), shape(PATTERNS), 'inbox.js and inbox.mjs');
  assert.deepEqual(shape(emails.PATTERNS), shape(PATTERNS), 'emails.js and inbox.mjs');

  const zip = (...names) => Buffer.concat(names.map((n) => {
    const name = Buffer.from(n, 'utf8');
    const h = Buffer.alloc(30);
    h.writeUInt32LE(0x04034b50, 0);
    h.writeUInt16LE(name.length, 26);
    return Buffer.concat([h, name]);
  }));
  const files = [
    ['a.pdf', Buffer.from('%PDF-1.7\n% stand-in\n')],
    ['b.png', Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0])],
    ['c.jpg', Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0])],
    ['d.xlsx', zip('[Content_Types].xml', 'xl/workbook.xml')],
    ['e.docx', zip('[Content_Types].xml', 'word/document.xml')],
    ['f.csv', Buffer.from('name,amount\nKim Bell,100\n')],
    ['g.zip', zip('[Content_Types].xml', 'other.xml')],
    ['h.pdf', Buffer.from('not a pdf at all')],
    ['i.csv', Buffer.from('a,b\u0000c\n')],
    ['j.xlsx', zip('xl/workbook.xml')]
  ];
  const kinds = files.map(([n, b]) => fileKind(n, b));
  assert.deepEqual(kinds, ['pdf', 'png', 'jpeg', 'xlsx', 'docx', 'csv', '', '', '', '']);
  assert.deepEqual(files.map(([n, b]) => I.fileKind(n, new Uint8Array(b))), kinds, 'both fileKind functions agree');
});

test('store', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'inbox-mount-store-'));
  const file = join(dir, 'store.json');
  try {
    let people;
    let last;
    await onServer(
      async (base, server) => {
        const o = await owner(base, server);
        const staff = await member(base, server, o.ws, 'team');
        const kim = await investor(base, server, o.ws, 'KB-1001');
        people = { o, staff, kim };
        const sent = await sendTo(base, staff, [kim]);
        assert.equal(sent.status, 201, sent.text);
        const mine = await call(base, 'GET', '/v1/my-inbox', { cookie: kim.cookie });
        assert.equal((await call(base, 'POST', '/v1/my-inbox/messages', { cookie: kim.cookie, body: { threadId: mine.body.messages[0].threadId, body: 'Thank you, I have it.' } })).status, 201);
        const up = await call(base, 'GET', '/v1/inbox/updates', { cookie: staff.cookie });
        last = up.body.order;
        assert.ok(last > 0);
      },
      { file }
    );
    const text = readFileSync(file, 'utf8');
    const data = JSON.parse(text);
    assert.ok(data.inbox && Object.keys(data.inbox).length > 0, 'the store file holds the inbox collection');
    for (const secret of [BODY, 'Thank you, I have it.', people.kim.email, 'Kim Bell', FIRM.notifyEmail, 'Kestrel Bay Fund I']) assert.ok(!text.includes(secret), `the store file holds ${secret}`);

    await onServer(
      async (base) => {
        const { staff, kim } = people;
        const quiet = await call(base, 'GET', `/v1/inbox/updates?since=${last}`, { cookie: staff.cookie });
        assert.equal(quiet.status, 200, quiet.text);
        assert.deepEqual(quiet.body.items, [], 'nothing new after the restart');
        const mine = await call(base, 'GET', '/v1/my-inbox', { cookie: kim.cookie });
        assert.equal(mine.body.messages.length, 2, 'the messages are still there');
        const more = await call(base, 'POST', '/v1/my-inbox/messages', { cookie: kim.cookie, body: { threadId: mine.body.messages[0].threadId, body: 'One more question.' } });
        assert.equal(more.status, 201, more.text);
        assert.equal(more.body.message.seq, 3, 'the sequence continues');
        const next = await call(base, 'GET', `/v1/inbox/updates?since=${last}`, { cookie: staff.cookie });
        assert.equal(next.body.items.filter((x) => x.type === 'message').length, 1);
        assert.ok(next.body.order > last, 'the update order continues');
      },
      { file }
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('routes', () => {
  const env = Object.assign({}, process.env);
  delete env.NODE_TEST_CONTEXT;
  const r = spawnSync(process.execPath, ['--test', '--test-name-pattern=walk', 'test/roles.test.mjs'], { cwd: fileURLToPath(new URL('..', import.meta.url)), env, encoding: 'utf8' });
  assert.equal(r.status, 0, (r.stdout || '').slice(-2000) + (r.stderr || '').slice(-1000));
  assert.match(r.stdout, /^# pass 1$/m);
  assert.match(r.stdout, /^# fail 0$/m);
});
