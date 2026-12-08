// gate: tests 6
// Plan 19-12 (BR-19): the firm an invitation carries holds the sponsor's whole brand (type pair, corners, header colour,
// appearance, tagline, theme, the dark and mark-only logos, the invitation page's header picture and the offering cover),
// each kept only in its known shape and size; anything else is dropped (older consoles keep working) or refused by size.
// Test 6 holds cleanFirm on a firm without the new fields to the golden made by the start commit's cleanFirm.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { withServer } from './helpers.mjs';
import { cleanFirm } from '../lib/invitations.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const FIX = join(HERE, 'fixtures', 'invitations19');
const ROOT = join(HERE, '..', '..');
const API = 'sponsor-api-token-0123456789';
const KEY = randomBytes(32).toString('base64');
const FIRM = JSON.parse(readFileSync(join(FIX, 'firm.json'), 'utf8'));
const KB = 1024;

// A data URL of n characters in all (the limits count the data URL's length, as the logo's rule does).
const dataUrl = (type, n) => {
  const head = `data:${type};base64,`;
  return head + 'A'.repeat(Math.max(4, n - head.length - ((n - head.length) % 4)));
};
const JPEG = dataUrl('image/jpeg', 2000);
const PNG = dataUrl('image/png', 2000);
const SVG = dataUrl('image/svg+xml', 2000);
const firm = (over) => Object.assign({}, FIRM, over);
const thrown = (fn) => {
  try {
    fn();
  } catch (e) {
    return e;
  }
  return null;
};

/** brand.js FONTS keys, read from its source (the pairs a sponsor can choose, the self-serve pair included). */
function fontKeys() {
  const src = readFileSync(join(ROOT, 'assets', 'js', 'brand.js'), 'utf8');
  const start = src.indexOf('  const FONTS = {');
  const end = src.indexOf('\n  };', start);
  const keys = Array.from(src.slice(start, end).matchAll(/^ {4}(\w+): \{/gm)).map((m) => m[1]);
  const extra = Array.from(src.matchAll(/FONTS\.(\w+) = \{/g)).map((m) => m[1]);
  return keys.concat(extra);
}

function start(fn) {
  return withServer({ env: { API_TOKEN: API, DATA_KEY: KEY, PUBLIC_URL: 'https://verify.example' } }, fn);
}
function payload(f, offering) {
  return {
    workspace: 'ws-harbor',
    sendEmail: false,
    portalUrl: 'https://portal.example/diy.html?tenant=harbor',
    firm: f,
    investor: { id: 'HRC-0007', contact: 'Zelda Quixote', title: 'Zelda Quixote', type: 'individual', email: 'zelda@investor.example' },
    offering: Object.assign({ id: 'hr-fund-ii', name: 'Harbor Ridge Fund II', currency: 'USD', documents: [] }, offering || {}),
    invitation: { cents: 25000000, cls: 'A' }
  };
}
async function createInvite(base, body) {
  const r = await fetch(base + '/v1/invitations', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${API}` }, body: JSON.stringify(body) });
  return { status: r.status, body: await r.json() };
}

test('1 cleanFirm keeps the type pair, corners, header colour, appearance and tagline only in their known values', () => {
  const keys = fontKeys();
  assert.ok(keys.length >= 8 && keys.includes('bonanova') && keys.includes('brygada'), `brand.js FONTS read: ${keys}`);
  for (const k of keys) assert.equal(cleanFirm(firm({ font: k })).font, k, `font ${k} kept`);
  for (const v of ['sharp', 'soft', 'round']) assert.equal(cleanFirm(firm({ radius: v })).radius, v);
  for (const v of ['light', 'brand', 'graphite']) assert.equal(cleanFirm(firm({ nav: v })).nav, v);
  for (const v of ['light', 'dark', 'auto']) assert.equal(cleanFirm(firm({ appearance: v })).appearance, v);
  assert.equal(cleanFirm(firm({ tagline: 'Capital' })).tagline, 'Capital');
  assert.equal(cleanFirm(firm({ tagline: 'x'.repeat(120) })).tagline, 'x'.repeat(120));
  // Other values are dropped, never refused.
  const out = cleanFirm(firm({ font: 'comic', radius: 'pill', nav: 'red', appearance: 'night', tagline: 'x'.repeat(121) }));
  for (const k of ['font', 'radius', 'nav', 'appearance', 'tagline']) assert.ok(!(k in out), `${k} dropped`);
  const odd = cleanFirm(firm({ font: { x: 1 }, radius: ['soft'], nav: 7, appearance: null, tagline: 12 }));
  for (const k of ['font', 'radius', 'nav', 'appearance', 'tagline']) assert.ok(!(k in odd), `${k} of another type dropped`);
});

test('2 the theme is kept key by key with the enums of 19-05 as corrected by 19-09', () => {
  const theme = {
    direction: 'a',
    template: 'portfolio-first',
    header: 'centered',
    nav: 'graphite',
    phoneNav: 'strip',
    density: 'generous',
    buttons: 'outlined',
    gallery: 'slideshow',
    navItems: [
      { route: 'overview', label: 'Home', shown: true },
      { route: 'distributions', label: 'Payments', shown: true },
      { route: 'updates', label: 'Updates', shown: false },
      { route: 'documents', label: 'x'.repeat(30), shown: true },
      { route: 'messages', label: 'Messages', shown: 'yes' },
      'account',
      { route: '<script>', label: 'Bad', shown: true }
    ],
    footer: {
      layout: 'single',
      links: [
        { label: 'Privacy', url: 'https://harborridge.example/privacy' },
        { label: 'Plain', url: 'http://harborridge.example/terms' },
        { label: 'Script', url: 'javascript:alert(1)' },
        { label: 'y'.repeat(40), url: 'https://harborridge.example/a' },
        { label: 'B', url: 'https://harborridge.example/b' },
        { label: 'C', url: 'https://harborridge.example/c' },
        { label: 'D', url: 'https://harborridge.example/d' }
      ]
    },
    secret: 'dropped'
  };
  const t = cleanFirm(firm({ theme })).theme;
  assert.deepEqual(
    { direction: t.direction, template: t.template, header: t.header, nav: t.nav, phoneNav: t.phoneNav, density: t.density, buttons: t.buttons, gallery: t.gallery },
    { direction: 'a', template: 'portfolio-first', header: 'centered', nav: 'graphite', phoneNav: 'strip', density: 'generous', buttons: 'outlined', gallery: 'slideshow' }
  );
  assert.deepEqual(t.navItems, [
    { route: 'overview', label: 'Home', shown: true },
    { route: 'distributions', label: 'Payments', shown: true },
    { route: 'updates', label: 'Updates', shown: false },
    { route: 'documents', label: 'x'.repeat(24), shown: true }
  ]);
  assert.equal(t.footer.layout, 'single');
  assert.deepEqual(t.footer.links, [
    { label: 'Privacy', url: 'https://harborridge.example/privacy' },
    { label: 'y'.repeat(32), url: 'https://harborridge.example/a' },
    { label: 'B', url: 'https://harborridge.example/b' },
    { label: 'C', url: 'https://harborridge.example/c' }
  ]);
  assert.ok(!('secret' in t), 'an unknown theme key is dropped');
  // 'center' as header, an array as nav, and values off the lists are dropped.
  const bad = cleanFirm(firm({ theme: { direction: 'c', header: 'center', nav: ['light'], phoneNav: 'drawer', density: 'tiny', buttons: 'ghost', gallery: 'masonry', template: 'x', navItems: 'overview', footer: { layout: 'grid', links: 'https://x.example' } } })).theme;
  for (const k of ['direction', 'header', 'nav', 'phoneNav', 'density', 'buttons', 'gallery', 'template', 'navItems']) assert.ok(!(k in bad), `theme.${k} dropped`);
  assert.deepEqual(bad.footer || {}, {});
  assert.ok(!('theme' in cleanFirm(firm({ theme: 'b' }))), 'a theme that is not an object is dropped');
});

test('3 logoDark and logoMark follow the logo rule, at most 600 KB each', async () => {
  const kept = cleanFirm(firm({ logoDark: PNG, logoMark: SVG }));
  assert.equal(kept.logoDark, PNG);
  assert.equal(kept.logoMark, SVG);
  const edge = dataUrl('image/png', 600 * KB);
  assert.ok(edge.length <= 600 * KB && edge.length > 600 * KB - 4);
  assert.equal(cleanFirm(firm({ logoDark: edge })).logoDark, edge, 'up to 600 KB is kept');
  for (const k of ['logoDark', 'logoMark']) {
    const e = thrown(() => cleanFirm(firm({ [k]: 'data:text/html;base64,PHA+' })));
    assert.equal(e && e.status, 400, `${k} not an image`);
    assert.match(e.message, new RegExp(`firm\\.${k}`));
  }
  await start(async (base) => {
    for (const k of ['logoDark', 'logoMark']) {
      const r = await createInvite(base, payload(firm({ [k]: dataUrl('image/png', 600 * KB + 4) })));
      assert.equal(r.status, 413, `${k} too large`);
      assert.match(r.body.error, new RegExp(`firm\\.${k} is too large`));
    }
  });
});

test('4 the header picture and the offering cover: JPEG data URLs only, at most 600 KB', async () => {
  assert.equal(cleanFirm(firm({ headerPicture: JPEG })).headerPicture, JPEG);
  for (const bad of [PNG, SVG, 'data:image/jpeg;base64,<svg>']) {
    const e = thrown(() => cleanFirm(firm({ headerPicture: bad })));
    assert.equal(e && e.status, 400, `headerPicture ${bad.slice(0, 24)}`);
    assert.match(e.message, /firm\.headerPicture/);
  }
  await start(async (base) => {
    const big = dataUrl('image/jpeg', 600 * KB + 4);
    let r = await createInvite(base, payload(firm({ headerPicture: big })));
    assert.equal(r.status, 413);
    assert.match(r.body.error, /firm\.headerPicture is too large/);
    for (const bad of [PNG, SVG]) {
      r = await createInvite(base, payload(FIRM, { cover: bad }));
      assert.equal(r.status, 400, `cover ${bad.slice(0, 20)}`);
      assert.match(r.body.error, /offering\.cover/);
    }
    r = await createInvite(base, payload(FIRM, { cover: big }));
    assert.equal(r.status, 413);
    assert.match(r.body.error, /offering\.cover is too large/);
    r = await createInvite(base, payload(FIRM, { cover: JPEG }));
    assert.equal(r.status, 200, JSON.stringify(r.body));
  });
});

test('5 the stored invitation returns the kept fields to the token holder', () =>
  start(async (base) => {
    const theme = { direction: 'a', header: 'top', nav: 'brand', navItems: [{ route: 'overview', label: 'Home', shown: true }], footer: { layout: 'columns', links: [{ label: 'Privacy', url: 'https://harborridge.example/privacy' }] } };
    const sent = firm({ font: 'bonanova', radius: 'soft', nav: 'graphite', appearance: 'dark', tagline: 'Capital', theme, logoDark: PNG, logoMark: SVG, headerPicture: JPEG, junk: 'never' });
    const r = await createInvite(base, payload(sent, { cover: JPEG }));
    assert.equal(r.status, 200, JSON.stringify(r.body));
    const g = await fetch(base + '/v1/invite', { headers: { 'X-Invite-Token': r.body.token } });
    assert.equal(g.status, 200);
    const s = await g.json();
    for (const [k, v] of Object.entries({ font: 'bonanova', radius: 'soft', nav: 'graphite', appearance: 'dark', tagline: 'Capital', logoDark: PNG, logoMark: SVG, headerPicture: JPEG })) assert.equal(s.firm[k], v, k);
    assert.deepEqual(s.firm.theme, theme);
    assert.ok(!('junk' in s.firm), 'an unknown firm field is dropped');
    assert.equal(s.offering.cover, JPEG);
    assert.equal(s.firm.name, 'Harbor Ridge Capital');
  }));

test('6 a firm without the new fields cleans exactly as the start commit cleaned it', () => {
  const golden = JSON.parse(readFileSync(join(FIX, 'clean-firm.json'), 'utf8'));
  assert.deepEqual(JSON.parse(JSON.stringify(cleanFirm(FIRM))), golden);
  assert.deepEqual(Object.keys(cleanFirm(FIRM)), Object.keys(golden), 'the same keys in the same order');
});
