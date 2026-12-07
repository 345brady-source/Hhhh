// gate: tests 6
// The message and data room notices on the integration server (plan 14-08; MS-06, MS-16): each goes out through phase
// 13's renderer (assets/js/emails.js), mailer and sent log, holds no message text, file name, offering name from a
// message, NDA or amount, and comes once per unread thread per hour. Names here are invented (example.invalid); every
// key, password and token is made by the test.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { withServer } from './helpers.mjs';
import { fakeSmtp } from './smtp-fake.mjs';
import { openStore } from '../lib/store.mjs';
import { openVault } from '../lib/vault.mjs';
import { emailHash } from '../lib/maillog.mjs';

const require = createRequire(import.meta.url);
const emails = require(fileURLToPath(new URL('../../assets/js/emails.js', import.meta.url)));
const L = require(fileURLToPath(new URL('../../assets/vendor/pdfwrite/write.js', import.meta.url)));
const ORIGIN = 'http://127.0.0.1';
const KEY = randomBytes(32).toString('base64');
const ABC = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const letters = (n) => Array.from(randomBytes(n), (b) => ABC[b % 52]).join('');
const sha = (x) => createHash('sha256').update(x).digest('hex');
const T0 = Date.parse('2027-02-01T15:00:00Z');
const MIN = 6e4;
const FIRM = { name: 'Kestrel Bay Partners', notifyEmail: 'ir@kestrelbay.example.invalid', supportEmail: 'help@kestrelbay.example.invalid' };
const ADDRESS = '100 Example Street, Suite 0, Nowhere, ZZ 00000';
const OFFERING = 'Kestrel Bay Fund I';
const NDA_TEXT = 'The recipient keeps the documents in this room confidential and uses them only to consider the offering.';
const BASIS = { kind: 'investor', since: '2025-03-01', introducedBy: '', note: 'Invested with the firm in its first fund', enough: true };
const ONE = { name: 'Prospect Quill', email: 'prospect.quill@example.invalid' };
const PORTAL = 'https://portal.example.invalid/portal.html?tenant=kb';
const PDF = Buffer.from('%PDF-1.7\n% an invented statement\ntrailer << >>\n%%EOF\n');

async function call(base, method, path, { body, cookie, origin = ORIGIN, room } = {}) {
  const h = {};
  if (body !== undefined) h['Content-Type'] = 'application/json';
  if (origin) h.Origin = origin;
  if (cookie) h.Cookie = cookie;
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
  return { status: res.status, body: json, text: text.slice(0, 600), cookie: set.length ? set[0].split(';')[0] : '' };
}
const promote = (server, cookie, at) => server.store.put('sessions', { id: sha(cookie.split('=')[1]), stage: 'full', mfaAt: new Date(at).toISOString() });
async function owner(base, server, clock) {
  const f = { firm: 'Kestrel Bay Partners', name: 'Olive Owner', email: `olive.${letters(4).toLowerCase()}@kestrelbay.example.invalid`, password: letters(16) };
  const r = await call(base, 'POST', '/v1/auth/signup', { body: f });
  assert.equal(r.status, 201, r.text);
  promote(server, r.cookie, clock.t);
  server.store.put('workspaces', { id: r.body.workspace.id, confirmedAt: new Date(clock.t).toISOString() });
  return { ws: r.body.workspace.id, cookie: r.cookie };
}
async function staffOf(base, server, ws, clock) {
  const pw = letters(16);
  const email = `staff.${letters(6).toLowerCase()}@kestrelbay.example.invalid`;
  await server.signin.people.create({ workspace: ws, kind: 'team', role: 'team', email, name: 'Sam Staff', password: pw });
  const s = await call(base, 'POST', '/v1/auth/signin', { body: { email, password: pw } });
  assert.equal(s.status, 200, s.text);
  promote(server, s.cookie, clock.t);
  return { cookie: s.cookie };
}
async function investorOf(base, server, ws, investorId = 'KB-1001', name = 'Kim Bell') {
  const pw = letters(16);
  const email = `${investorId.toLowerCase()}.${letters(5).toLowerCase()}@example.invalid`;
  await server.signin.people.create({ workspace: ws, kind: 'investor', role: 'investor', investorId, email, name, password: pw });
  const s = await call(base, 'POST', '/v1/auth/signin', { body: { email, password: pw } });
  assert.equal(s.status, 200, s.text);
  return { investorId, name, email, cookie: s.cookie };
}
const recipient = (inv) => ({ party: { kind: 'investor', id: inv.investorId }, name: inv.name, email: inv.email, offeringId: 'off-kb-1', offerings: [{ id: 'off-kb-1', name: OFFERING }] });
const sendTo = (base, who, inv, body, over = {}) => call(base, 'POST', '/v1/inbox/messages', { cookie: who.cookie, body: Object.assign({ recipients: [recipient(inv)], body, firm: FIRM }, over) });

/** A signed-up firm, its Staff person and investor KB-1001 on a server with a clock and no SMTP host (outbox mode). */
async function firm(fn, { env = {} } = {}) {
  const clock = { t: T0 };
  await withServer({ env: Object.assign({ DATA_KEY: KEY, PUBLIC_URL: ORIGIN, RATE_LIMIT_PER_MIN: '0' }, env), now: () => clock.t, store: openStore(null) }, async (base, server) => {
    const o = await owner(base, server, clock);
    const staff = await staffOf(base, server, o.ws, clock);
    const kim = await investorOf(base, server, o.ws);
    const outbox = async (kind) => (await call(base, 'GET', '/v1/outbox', { cookie: staff.cookie })).body.messages.filter((m) => !kind || m.kind === kind);
    const sentLog = async (kind) => (await call(base, 'GET', '/v1/messages/log', { cookie: staff.cookie })).body.entries.filter((e) => !kind || e.kind === kind);
    await fn({ base, server, clock, o, staff, kim, outbox, sentLog });
  });
}

async function memo() {
  const doc = await L.PDFDocument.create();
  const font = await doc.embedFont(L.StandardFonts.Helvetica);
  doc.addPage([612, 792]).drawText('Private placement memorandum (sample)', { x: 56, y: 730, size: 14, font });
  return Buffer.from(await doc.save({ useObjectStreams: false }));
}
async function openRoom(base, who, firmOver = {}) {
  const r = await call(base, 'POST', '/v1/rooms', { cookie: who.cookie, body: { offering: { id: 'off-kb-2', name: 'Kestrel Bay Fund II', exemption: 'Rule 506(b)' }, firm: Object.assign({}, FIRM, { postalAddress: ADDRESS }, firmOver), nda: { title: 'Confidentiality agreement', text: NDA_TEXT }, download: 'off' } });
  assert.equal(r.status, 201, r.text);
  return r.body.id;
}
async function invited(base, who, roomId) {
  const r = await call(base, 'POST', `/v1/rooms/${roomId}/prospects`, { cookie: who.cookie, body: { name: ONE.name, email: ONE.email, basis: BASIS, portalUrl: PORTAL } });
  assert.equal(r.status, 201, r.text);
  return Object.assign({ token: r.body.link.split('#room-')[1] }, r.body);
}

test('notice', async () => {
  await firm(async ({ base, staff, kim, outbox, sentLog }) => {
    const wire = await sendTo(base, staff, kim, 'Wire to routing 190000017');
    assert.equal(wire.status, 422, wire.text);
    const named = await sendTo(base, staff, kim, 'Your statement is attached.', { attachments: [{ name: 'Statement 000-12-3456.pdf', base64: PDF.toString('base64') }] });
    assert.equal(named.status, 422, named.text);
    assert.equal((await outbox()).length, 0, 'nothing is sent for a refused message');

    const body = 'Your quarterly statement is attached.';
    const ok = await sendTo(base, staff, kim, body, { attachments: [{ name: 'Statement.pdf', base64: PDF.toString('base64') }] });
    assert.equal(ok.status, 201, ok.text);
    const notices = await outbox('message_notice');
    assert.equal(notices.length, 1);
    const n = notices[0];
    assert.equal(n.to, kim.email);
    const want = emails.render('message_notice', { variant: 'portal', firm: FIRM, investor: { id: kim.investorId, contact: kim.name }, link: `${ORIGIN}/portal.html#messages` });
    assert.deepEqual({ subject: n.subject, text: n.text, html: n.html }, { subject: want.subject, text: want.text, html: want.html }, 'the notice equals emails.js render for that investor');
    for (const part of [n.subject, n.text, n.html]) for (const secret of [body, 'Statement.pdf', OFFERING]) assert.ok(!part.includes(secret), `the notice holds ${secret}`);
    const log = await sentLog('message_notice');
    assert.equal(log.length, 1, 'the sent log has the entry');
    assert.equal(log[0].investorId, kim.investorId);
  });
});

test('coalesce', async () => {
  await firm(async ({ base, clock, staff, kim, outbox }) => {
    for (const n of [1, 2, 3]) {
      const r = await sendTo(base, staff, kim, `Update number ${n} is in the portal.`);
      assert.equal(r.status, 201, r.text);
      clock.t += 5 * MIN;
    }
    assert.equal((await outbox('message_notice')).length, 1, 'three messages in ten minutes to one unread thread: one notice');
    const mine = await call(base, 'GET', '/v1/my-inbox', { cookie: kim.cookie });
    assert.equal((await call(base, 'POST', '/v1/my-inbox/read', { cookie: kim.cookie, body: { threadId: mine.body.messages[0].threadId } })).status, 200);
    clock.t += MIN;
    assert.equal((await sendTo(base, staff, kim, 'Update number 4 is in the portal.')).status, 201);
    assert.equal((await outbox('message_notice')).length, 2, 'after the read, the next message is noticed');
  });
});

test('prefs', async () => {
  await firm(async ({ base, server, clock, o, staff, kim, outbox, sentLog }) => {
    // 13-04's offering-news choice is about possibly commercial mail; message notices do not depend on it.
    server.store.put('mailprefs', { id: `${o.ws}:${emailHash(kim.email)}`, workspace: o.ws, investorId: kim.investorId, offering: false, at: new Date(clock.t).toISOString(), how: 'link' });
    assert.equal((await sendTo(base, staff, kim, 'The first update is in the portal.')).status, 201);
    assert.equal((await outbox('message_notice')).length, 1, 'offering news off: message notices still come');
    const mine = await call(base, 'GET', '/v1/my-inbox', { cookie: kim.cookie });
    await call(base, 'POST', '/v1/my-inbox/read', { cookie: kim.cookie, body: { threadId: mine.body.messages[0].threadId } });

    const off = await call(base, 'POST', '/v1/my-inbox/prefs', { cookie: kim.cookie, body: { notices: false } });
    assert.equal(off.status, 200, off.text);
    assert.equal(off.body.prefs.notices, false);
    clock.t += MIN;
    const r = await sendTo(base, staff, kim, 'The second update is in the portal.');
    assert.equal(r.status, 201, r.text);
    assert.equal(r.body.messages[0].notice.status, 'off');
    assert.equal((await outbox('message_notice')).length, 1, 'no notice');
    assert.equal((await sentLog('message_notice')).length, 1, 'no sent-log entry');
  });
});

test('received', async () => {
  await firm(async ({ base, staff, kim, outbox }) => {
    assert.equal((await sendTo(base, staff, kim, 'Your statement is in the portal.')).status, 201);
    const mine = await call(base, 'GET', '/v1/my-inbox', { cookie: kim.cookie });
    const reply = 'Thank you, I have a question about the fees.';
    assert.equal((await call(base, 'POST', '/v1/my-inbox/messages', { cookie: kim.cookie, body: { threadId: mine.body.messages[0].threadId, body: reply } })).status, 201);
    let got = await outbox('message_received');
    assert.equal(got.length, 1);
    assert.equal(got[0].to, FIRM.notifyEmail);
    const want = emails.render('message_received', { variant: 'investor', firm: FIRM, from: { name: kim.name }, link: `${ORIGIN}/portal.html#console-messages` });
    assert.deepEqual({ subject: got[0].subject, text: got[0].text }, { subject: want.subject, text: want.text });
    for (const part of [got[0].subject, got[0].text, got[0].html]) assert.ok(!part.includes(reply), 'no message text');

    const roomId = await openRoom(base, staff);
    const p = await invited(base, staff, roomId);
    const page = await call(base, 'GET', '/v1/room', { room: p.token });
    assert.equal((await call(base, 'POST', '/v1/room/nda', { room: p.token, body: { name: ONE.name, ticked: true, version: page.body.nda.version } })).status, 200);
    const question = 'Is the minimum commitment negotiable?';
    const q = await call(base, 'POST', '/v1/room/messages', { room: p.token, body: { body: question } });
    assert.equal(q.status, 201, q.text);
    got = await outbox('message_received');
    assert.equal(got.length, 2);
    const pq = got.find((m) => m.text.includes('asked a question in the data room'));
    assert.ok(pq, 'the prospect variant');
    assert.equal(pq.to, FIRM.notifyEmail);
    assert.ok(pq.subject.includes(ONE.name));
    for (const part of [pq.subject, pq.text, pq.html]) assert.ok(!part.includes(question), 'no question text');
  });
});

test('invite', async () => {
  // A mail server is set and the firm's own sending domain is not ready, so the mailer keeps each message held (13-03):
  // the held record keeps the message and its headers sealed, and nothing reaches the mail server.
  const relay = await fakeSmtp({});
  try {
    await firm(
      async ({ base, server, staff }) => {
        const vault = openVault({ DATA_KEY: KEY });
        const roomId = await openRoom(base, staff);
        const p = await invited(base, staff, roomId);
        const held = server.store.list('outbox').filter((x) => x.kind === 'room_invite');
        assert.equal(held.length, 1, 'one room_invite');
        const box = vault.open(held[0].box, `outbox:${held[0].id}`);
        const rel = vault.open(held[0].rel, `outbox:${held[0].id}:rel`);
        assert.equal(box.to, ONE.email);
        assert.ok(box.text.includes(ADDRESS), 'the postal address');
        assert.ok(box.text.includes('To stop invitations to new offerings from Kestrel Bay Partners'), 'the unsubscribe line');
        assert.match(rel.headers['List-Unsubscribe'], /^<http:\/\/127\.0\.0\.1\/unsubscribe\/[^>]+>$/);
        assert.equal(rel.headers['List-Unsubscribe-Post'], 'List-Unsubscribe=One-Click');
        assert.equal(rel.commercial, true);
        assert.ok(box.text.includes(p.link), 'the personal link');
        for (const secret of [NDA_TEXT, BASIS.note]) assert.ok(!box.text.includes(secret) && !box.html.includes(secret), `the invitation holds ${secret}`);

        const bare = await call(base, 'POST', '/v1/rooms', { cookie: staff.cookie, body: { offering: { id: 'off-kb-3', name: 'Kestrel Bay Fund III', exemption: 'Rule 506(b)' }, firm: FIRM, nda: { title: 'Confidentiality agreement', text: NDA_TEXT } } });
        assert.equal(bare.status, 201, bare.text);
        const r = await call(base, 'POST', `/v1/rooms/${bare.body.id}/prospects`, { cookie: staff.cookie, body: { name: 'Prospect Rowe', email: 'prospect.rowe@example.invalid', basis: BASIS, portalUrl: PORTAL } });
        assert.equal(r.status, 201, r.text);
        assert.ok(r.body.prospectId && r.body.link.includes('#room-'), 'the prospect and the link are made');
        assert.equal(r.body.notice, 'held');
        assert.equal(server.store.list('outbox').filter((x) => x.kind === 'room_invite').length, 1, 'nothing sent without a postal address');
        for (const x of relay.messages) assert.ok(!JSON.stringify(x).includes('prospect.'), 'no invitation reached the mail server');
      },
      { env: { SMTP_HOST: '127.0.0.1', SMTP_PORT: String(relay.port), SMTP_ALLOW_PLAIN: '1', MAIL_FROM: 'notices@portal-mail.example.invalid' } }
    );
  } finally {
    await relay.close();
  }
});

test('activity', async () => {
  await firm(async ({ base, staff, outbox }) => {
    const roomId = await openRoom(base, staff);
    const doc = await call(base, 'POST', `/v1/rooms/${roomId}/documents`, { cookie: staff.cookie, body: { title: 'Private placement memorandum', fileName: 'KB_Fund_II_PPM.pdf', pdf: (await memo()).toString('base64') } });
    assert.equal(doc.status, 201, doc.text);
    const p = await invited(base, staff, roomId);
    const page = await call(base, 'GET', '/v1/room', { room: p.token });
    assert.equal((await call(base, 'POST', '/v1/room/nda', { room: p.token, body: { name: ONE.name, ticked: true, version: page.body.nda.version } })).status, 200);
    const ind = await call(base, 'POST', '/v1/room/interest', { room: p.token, body: { kind: 'indicated', cents: 25000000, cls: 'A' } });
    assert.equal(ind.status, 200, ind.text);
    const got = await outbox('room_activity');
    assert.equal(got.length, 2, 'the NDA and the indication');
    for (const m of got) {
      assert.equal(m.to, FIRM.notifyEmail);
      assert.ok(m.text.includes(ONE.name) && m.text.includes('Kestrel Bay Fund II'));
      for (const part of [m.subject, m.text, m.html]) for (const amount of ['25,000,000', '250,000', '25000000']) assert.ok(!part.includes(amount), `no amount (${amount})`);
      assert.ok(m.text.includes('#console-dataroom'));
    }
    assert.equal((await call(base, 'GET', `/v1/room/documents/${doc.body.id}`, { room: p.token })).status, 200);
    assert.equal((await outbox('room_activity')).length, 2, 'a view sends nothing');
  });
});
