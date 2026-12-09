// gate: tests 4
// Plan 19-26 (BR-04, BR-02, BR-06, BR-29): the investor layout a sponsor chooses travels as tenant.theme.layout, one of the
// ten keys of assets/js/brand.js LAYOUTS (19-26 L2); the type pair 'layout' means the layout's own pair (brand.js fontOf).
// Anything else is dropped, never refused; the old looks' theme.direction 'a' and 'b' are still kept (brand.js layoutOf maps
// them to 'quarterly' and 'office'). The brand endpoint returns the stored layout as the sign-in page needs it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { withServer } from './helpers.mjs';
import { cleanFirm } from '../lib/invitations.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const FIRM = JSON.parse(readFileSync(join(HERE, 'fixtures', 'invitations19', 'firm.json'), 'utf8'));
const firm = (over) => Object.assign({}, FIRM, over);
const KEYS = ['office', 'cinematic', 'bento', 'quarterly', 'split', 'monolith', 'atrium', 'gallery', 'nightdesk', 'timeline'];
const ORIGIN = 'http://127.0.0.1';
const ABC = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const letters = (n) => Array.from(randomBytes(n), (b) => ABC[b % 52]).join('');
const sha = (x) => createHash('sha256').update(x).digest('hex');
const env = () => ({ NODE_ENV: 'test', DATA_KEY: randomBytes(32).toString('base64'), PUBLIC_URL: ORIGIN, AUTH_SIGNIN_PER_15MIN: '1000' });

async function call(base, method, path, { body, cookie, origin = ORIGIN } = {}) {
  const h = {};
  if (body !== undefined) h['Content-Type'] = 'application/json';
  if (origin) h.Origin = origin;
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

test('1 cleanFirm keeps theme.layout for each of the ten layouts and drops anything else', () => {
  for (const k of KEYS) assert.equal(cleanFirm(firm({ theme: { layout: k } })).theme.layout, k, `layout ${k} kept`);
  for (const v of ['statement', '', 7]) {
    const out = cleanFirm(firm({ theme: { layout: v, density: 'compact' } }));
    assert.ok(!('layout' in out.theme), `layout ${JSON.stringify(v)} dropped`);
    assert.equal(out.theme.density, 'compact', 'the rest of the theme is kept');
  }
});

test("2 the type pair 'layout' (the layout's own pair) is kept; an unknown pair is dropped", () => {
  assert.equal(cleanFirm(firm({ font: 'layout' })).font, 'layout');
  assert.ok(!('font' in cleanFirm(firm({ font: 'xyz' }))), 'xyz dropped');
});

test('3 the brand endpoint returns theme.layout and theme.nav as stored', async () => {
  await withServer({ env: env() }, async (base, server) => {
    const password = letters(16);
    const r = await call(base, 'POST', '/v1/auth/signup', { body: { firm: 'Harbor Ridge Capital', name: 'Pat Owner', email: 'pat@harborridge.example', password } });
    assert.equal(r.status, 201, r.text);
    server.store.put('sessions', { id: sha(r.cookie.split('=')[1]), stage: 'full', mfaAt: new Date().toISOString() });
    const ws = { v: 4, tenant: { id: 'harbor-ridge-capital', name: 'Harbor Ridge Capital', colors: { primary: '#0f2742', accent: '#b08d57' }, logo: '', theme: { layout: 'bento', density: 'compact', nav: 'graphite' } }, offerings: [], investors: [], notices: [], docs: [], requests: [], runs: [], calls: [] };
    const put = await call(base, 'PUT', '/v1/workspace', { cookie: r.cookie, body: { version: 0, ws } });
    assert.equal(put.status, 200, put.text);
    const b = await call(base, 'GET', `/v1/workspace/brand?workspace=${encodeURIComponent(r.body.workspace.id)}`, { origin: '' });
    assert.equal(b.status, 200, b.text);
    assert.equal(b.body.theme.layout, 'bento');
    assert.equal(b.body.theme.density, 'compact');
    assert.equal(b.body.theme.nav, 'graphite', "the Studio's Header color (theme.nav) reaches served pages");
  });
});

test("4 the old looks' theme.direction 'a' and 'b' are still kept", () => {
  for (const d of ['a', 'b']) assert.equal(cleanFirm(firm({ theme: { direction: d } })).theme.direction, d, `direction ${d} kept`);
  assert.deepEqual(cleanFirm(firm({ theme: { direction: 'b', layout: 'gallery' } })).theme, { direction: 'b', layout: 'gallery' });
});
