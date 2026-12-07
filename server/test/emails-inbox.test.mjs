// gate: tests 6
// Plan 14-13 (MS-06, MS-16, C-07): the four email notices of messaging and the data room in assets/js/emails.js, the one
// renderer phase 13 built: message_notice (to the investor), message_received (to the firm), room_invite (to a
// prospect, possibly commercial) and room_activity (to the firm). Fixed wording and names only: never a message's text,
// subject, attachment, author or an amount. The .txt goldens were written by hand from the plan's wording.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const E = () => require('../../assets/js/emails.js');
const GOLD = fileURLToPath(new URL('./fixtures/emails/', import.meta.url));
const goldText = (m) => `Subject: ${m.subject}\nPreheader: ${m.preheader}\n\n${m.text}\n`;
const VARIANTS = { message_notice: ['portal'], message_received: ['investor', 'prospect'], room_invite: ['personal', 'open'], room_activity: ['nda', 'interest'] };
function golden(kind, variant) {
  const k = E().KINDS[kind];
  assert.ok(k, `no kind ${kind}`);
  const m = E().render(kind, k.sample(variant));
  const name = `${kind}-${variant}`;
  assert.ok(existsSync(join(GOLD, `${name}.txt`)) && existsSync(join(GOLD, `${name}.html`)), `no golden for ${name}`);
  assert.equal(goldText(m), readFileSync(join(GOLD, `${name}.txt`), 'utf8'), `${name}.txt`);
  assert.equal(m.html, readFileSync(join(GOLD, `${name}.html`), 'utf8'), `${name}.html`);
  return m;
}

test('notice: the investor is told a message is waiting, with no part of the message', () => {
  assert.deepEqual(E().KINDS.message_notice && E().KINDS.message_notice.variants, VARIANTS.message_notice);
  assert.equal(E().KINDS.message_notice.audience, 'investor');
  const m = golden('message_notice', 'portal');
  assert.equal(m.subject, 'Harbor Ridge Capital: you have a new message');
  assert.ok(m.text.startsWith(`${E().greeting('Shah, Anita')}\n\n`), m.text.slice(0, 30));
  assert.equal(m.commercial, false);
});

test('goldens: message_received, room_invite and room_activity equal their hand-written goldens', () => {
  for (const kind of ['message_received', 'room_invite', 'room_activity']) {
    const k = E().KINDS[kind];
    assert.ok(k, `no kind ${kind}`);
    assert.deepEqual(k.variants, VARIANTS[kind], kind);
    for (const variant of VARIANTS[kind]) golden(kind, variant);
  }
  assert.equal(E().KINDS.message_received.audience, 'sponsor');
  assert.equal(E().KINDS.room_invite.audience, 'investor');
  assert.equal(E().KINDS.room_activity.audience, 'sponsor');
});

// Every private shape a message, its subject, an attachment or an amount could carry, put in fields the kinds must ignore.
const EXTRA = {
  body: 'Wire to routing 190000017 account 99001234567',
  subject: 'SSN 000-12-3456',
  attachments: [{ name: 'Smith 000-12-3456.pdf' }],
  cents: 2500000000,
  note: 'password: hunter-seven',
  employer: '00-1234567'
};
const NEVER = ['190000017', '99001234567', '000-12-3456', '00-1234567', 'hunter-seven', 'Smith', '25,000,000', 'Wire to routing'];
function every() {
  const out = [];
  for (const kind of Object.keys(VARIANTS)) {
    for (const variant of VARIANTS[kind]) {
      const d = Object.assign(E().KINDS[kind].sample(variant), JSON.parse(JSON.stringify(EXTRA)));
      out.push({ kind, variant, m: E().render(kind, d) });
    }
  }
  return out;
}

test('leak: no message text, subject, attachment name, amount or number reaches any output', () => {
  for (const { kind, variant, m } of every()) {
    for (const s of [m.subject, m.preheader, m.text, m.html]) {
      for (const v of NEVER) assert.ok(s.indexOf(v) < 0, `${kind} ${variant}: ${v}`);
      for (const re of E().PATTERNS) assert.ok(!re.test(s), `${kind} ${variant}: ${re} in ${(re.exec(s) || [])[0]}`);
    }
  }
});

test('words: no banned word in any output or golden', () => {
  const words = E().BANNED.concat([/anthropic/i, /claude/i]);
  const hit = (s) => words.find((w) => (w instanceof RegExp ? w.test(s) : s.toLowerCase().indexOf(String(w).toLowerCase()) >= 0));
  for (const { kind, variant, m } of every()) {
    for (const s of [m.subject, m.preheader, m.text, m.html]) assert.equal(hit(s), undefined, `${kind} ${variant}`);
    for (const e of ['txt', 'html']) assert.equal(hit(readFileSync(join(GOLD, `${kind}-${variant}.${e}`), 'utf8')), undefined, `${kind}-${variant}.${e}`);
  }
});

test('commercial: only the room invitation is commercial, with the address, the stop line and its headers', () => {
  const STOP = 'To stop invitations to new offerings from Harbor Ridge Capital';
  for (const variant of VARIANTS.room_invite) {
    const d = E().KINDS.room_invite.sample(variant);
    const m = E().render('room_invite', d);
    assert.equal(m.commercial, true);
    assert.ok(m.text.indexOf(d.firm.postalAddress) >= 0 && m.html.indexOf(d.firm.postalAddress) >= 0, 'address');
    assert.ok(m.text.indexOf(`${STOP}, use this link: ${d.unsubscribeUrl}`) >= 0, 'stop line');
    assert.equal(m.headers['List-Unsubscribe'], `<${d.unsubscribeUrl}>`);
    assert.equal(m.headers['List-Unsubscribe-Post'], 'List-Unsubscribe=One-Click');
    assert.deepEqual(m.needs, []);
    const bare = Object.assign(d, { firm: Object.assign({}, d.firm, { postalAddress: '' }) });
    assert.deepEqual(E().render('room_invite', bare).needs, ['postalAddress']);
  }
  for (const kind of ['message_notice', 'message_received', 'room_activity']) {
    for (const variant of VARIANTS[kind]) {
      const m = E().render(kind, Object.assign(E().KINDS[kind].sample(variant), { unsubscribeUrl: 'https://api.example/v1/messages/unsubscribe?t=sample' }));
      assert.equal(m.commercial, false, `${kind} ${variant}`);
      assert.ok(m.text.indexOf(STOP) < 0 && m.html.indexOf(STOP) < 0, `${kind} ${variant}: stop line`);
      assert.deepEqual(m.headers, {}, `${kind} ${variant}: headers`);
      assert.deepEqual(m.needs, [], `${kind} ${variant}: needs`);
    }
  }
});

test('prefs: an investor who turned message emails off gets no message notice, and nothing else changes', () => {
  const inv = (p) => ({ id: 'HRC-0101', emailPrefs: p });
  assert.equal(E().prefsAllow(inv({ messages: false }), 'message_notice', 'portal'), false);
  assert.equal(E().prefsAllow(inv({ messages: true }), 'message_notice', 'portal'), true);
  assert.equal(E().prefsAllow(inv({}), 'message_notice', 'portal'), true);
  assert.equal(E().prefsAllow({ id: 'HRC-0101' }, 'message_notice', 'portal'), true);
  assert.equal(E().prefsAllow(inv({ messages: false }), 'notice', 'documents'), true);
  assert.equal(E().prefsAllow(inv({ messages: false }), 'notice', 'quarterly'), true);
  assert.equal(E().prefsAllow(inv({ messages: false }), 'esign_request', 'portal'), true);
  assert.equal(E().prefsAllow(inv({ messages: false, documents: false }), 'notice', 'documents'), false);
});
