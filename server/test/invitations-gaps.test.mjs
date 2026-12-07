// Plan 06-14 (phase 6, server-mode logo, white label): the firm's drawn mark travels in the snapshot as firm.mark
// ({ type, letters, plate }) so the investor's own device draws the same mark with the firm's name, not letters alone.
// The server keeps only a known-shape mark (T-06-32): a lower-case type of at most 20 letters, one to three letters or
// digits, a boolean plate. Anything else is dropped, never refused: an older console or server keeps working.
// The committed-amount half of this plan (existing.committedCents) was dropped by the owner's decision D-07 (06-CONTEXT).
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { withServer } from './helpers.mjs';
import { cleanFirm } from '../lib/invitations.mjs';

const DAY = 864e5;
const T0 = Date.parse('2026-11-10T12:00:00Z');
const API = 'sponsor-api-token-gaps-0123456789abc';
const KEY = randomBytes(32).toString('base64');
const PORTAL = 'https://portal.example/diy.html?tenant=kestrel';
const pdf = (marker) => Buffer.from(`%PDF-1.4\n% ${marker}\n1 0 obj << >> endobj\ntrailer << >>\n%%EOF\n`);
const FIRM = { name: 'Kestrel Bay Capital', shortName: 'Kestrel Bay', supportTeam: 'Investor Relations', supportEmail: 'ir@kestrelbay.example', colors: { primary: '#123456', accent: '#1F7A8C' }, portalName: 'Kestrel Bay Investor Portal' };
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

function payload(firm) {
  return {
    workspace: 'ws-kestrel',
    sendEmail: false,
    portalUrl: PORTAL,
    firm,
    investor: { id: 'KBC-0042', contact: 'Dana Whitfield', title: 'Dana Whitfield', type: 'individual', email: 'dana@investor.example' },
    offering: { id: 'kb-fund-ii', name: 'Kestrel Bay Fund II', shortName: 'Fund II', type: 'Real estate', minimum: 50000, exemption: 'Rule 506(b)', classes: [{ id: 'A', name: 'Class A Interests' }], currency: 'USD', documents: [] },
    invitation: { cents: 0, cls: '', note: '', expiresAt: new Date(T0 + 30 * DAY).toISOString() },
    verification: { connections: [], use: {}, rules: { accreditationFor: '506c' } },
    esign: { template: { title: 'Subscription agreement', roles: ['investor', 'countersigner'], fields: [], pages: 1, pageSizes: [[612, 792]], sha256: 'abc' }, pdf: pdf('TEMPLATE').toString('base64') }
  };
}
const start = (fn) => withServer({ env: { API_TOKEN: API, DATA_KEY: KEY, PUBLIC_URL: 'https://verify.example' }, now: () => T0 }, (base) => fn(base));
async function j(base, method, path, { body, token, auth = true } = {}) {
  const h = Object.assign({}, body !== undefined ? { 'Content-Type': 'application/json' } : {}, auth ? { Authorization: `Bearer ${API}` } : {}, token !== undefined ? { 'X-Invite-Token': token } : {});
  const res = await fetch(base + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await res.text();
  try {
    return { status: res.status, body: JSON.parse(text) };
  } catch {
    return { status: res.status, body: text };
  }
}

test('firm.mark { type wing, letters KB, plate false } is kept and reaches the investor’s snapshot', () =>
  start(async (base) => {
    const mark = { type: 'wing', letters: 'KB', plate: false };
    const r = await j(base, 'POST', '/v1/invitations', { body: payload(Object.assign({}, FIRM, { mark })) });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    const snap = (await j(base, 'GET', '/v1/invite', { token: r.body.token, auth: false })).body;
    assert.deepEqual(snap.firm.mark, mark);
    assert.equal(snap.firm.logo, '');
  }));

test('a known-shape mark is kept exactly; current mark names and plate true too', () => {
  assert.deepEqual(cleanFirm(Object.assign({}, FIRM, { mark: { type: 'wing', letters: 'KB', plate: false } })).mark, { type: 'wing', letters: 'KB', plate: false });
  assert.deepEqual(cleanFirm(Object.assign({}, FIRM, { mark: { type: 'chevrons', letters: 'K', plate: true } })).mark, { type: 'chevrons', letters: 'K', plate: true });
  assert.deepEqual(cleanFirm(Object.assign({}, FIRM, { mark: { type: 'monogram', letters: 'A1B', plate: false } })).mark, { type: 'monogram', letters: 'A1B', plate: false });
  assert.deepEqual(cleanFirm(Object.assign({}, FIRM, { mark: { type: 'abcdefghijklmnopqrst', letters: 'KB', plate: false } })).mark, { type: 'abcdefghijklmnopqrst', letters: 'KB', plate: false });
});

test('a bad mark is dropped without failing the invitation', async () => {
  const bad = [
    { type: 'Wing', letters: 'KB', plate: false },
    { type: 'wing2', letters: 'KB', plate: false },
    { type: 'abcdefghijklmnopqrstu', letters: 'KB', plate: false },
    { type: '', letters: 'KB', plate: false },
    { type: 'wing', letters: 'KBCD', plate: false },
    { type: 'wing', letters: '<b>', plate: false },
    { type: 'wing', letters: 'K"', plate: false },
    { type: 'wing', letters: '', plate: false },
    { type: 'wing', letters: 'KB', plate: 'yes' },
    { type: 'wing', letters: 'KB' },
    { type: ['wing'], letters: 'KB', plate: false },
    'wing',
    ['wing', 'KB'],
    42,
    true
  ];
  for (const mark of bad) {
    const f = cleanFirm(Object.assign({}, FIRM, { mark }));
    assert.ok(!('mark' in f), `dropped: ${JSON.stringify(mark)} -> ${JSON.stringify(f.mark)}`);
    assert.equal(f.name, 'Kestrel Bay Capital');
  }
  assert.ok(!('mark' in cleanFirm(FIRM)), 'no mark sent: none kept');
  await start(async (base) => {
    const r = await j(base, 'POST', '/v1/invitations', { body: payload(Object.assign({}, FIRM, { mark: { type: 'wing', letters: '<script>', plate: false } })) });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    const snap = (await j(base, 'GET', '/v1/invite', { token: r.body.token, auth: false })).body;
    assert.ok(!('mark' in snap.firm));
  });
});

test('an uploaded image logo travels as before (with or without a mark beside it)', () =>
  start(async (base) => {
    const r = await j(base, 'POST', '/v1/invitations', { body: payload(Object.assign({}, FIRM, { logo: PNG })) });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    const snap = (await j(base, 'GET', '/v1/invite', { token: r.body.token, auth: false })).body;
    assert.equal(snap.firm.logo, PNG);
    assert.ok(!('mark' in snap.firm));
  }));
