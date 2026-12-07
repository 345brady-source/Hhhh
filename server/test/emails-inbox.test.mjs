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
