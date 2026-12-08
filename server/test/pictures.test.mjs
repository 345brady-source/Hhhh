// gate: tests 10
// The sponsor's pictures on the server (plan 19-04; BR-07, BR-09, BR-19, BR-25, BR-28; owner Q8): picture files are kept
// in the workspace's own sealed file store under the id 'pic-' + the first 16 hex of their sha256, uploaded only by a
// person with 'configure', JPEG or PNG only, with no camera or location data, at most 8 MB each and 100 MB per firm;
// served inline to the firm's people and to the firm's own investors (only pictures the tenant lists), and only the
// sign-in picture without a session. The brand endpoint carries what the served sign-in page needs and never the draft.
// Every picture here is made by the test: a 2x2 baseline JPEG (its bytes below, written once by an image library) and
// PNGs built with zlib; nothing from the internet. Every password is made by the test; full sessions are made by writing
// the stage and mfaAt of the test's own session record.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, createHash } from 'node:crypto';
import { deflateSync, crc32 } from 'node:zlib';
import { withServer } from './helpers.mjs';
import { REFUSALS } from '../lib/roles.mjs';

const ORIGIN = 'http://127.0.0.1';
const MB = 1024 * 1024;
const key = () => randomBytes(32).toString('base64');
const ABC = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const letters = (n) => Array.from(randomBytes(n), (b) => ABC[b % 52]).join('');
const sha = (x) => createHash('sha256').update(x).digest('hex');
const env = (over = {}) => Object.assign({ NODE_ENV: 'test', DATA_KEY: key(), PUBLIC_URL: ORIGIN, AUTH_SIGNIN_PER_15MIN: '1000' }, over);

/* --- pictures made by the test --- */

/** A 2x2 baseline JPEG (SOI, APP0 JFIF, DQT, SOF0, DHT, SOS, EOI): 633 bytes. */
const JPEG = Buffer.from(
  '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAACAAIDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDgqKKK8Q/YD//Z',
  'base64'
);
const segment = (marker, payload) => Buffer.concat([Buffer.from([0xff, marker, (payload.length + 2) >> 8, (payload.length + 2) & 255]), payload]);
/** The JPEG with segments spliced in after SOI. */
const withSegments = (...segs) => Buffer.concat([JPEG.subarray(0, 2), ...segs, JPEG.subarray(2)]);
/** A different JPEG of about `bytes` bytes: comment segments (COM) carrying the tag, then filler. */
function jpegOf(bytes, tag = '') {
  const segs = [segment(0xfe, Buffer.from(`n ${tag}`))];
  let left = bytes - JPEG.length - segs[0].length;
  while (left > 4) {
    const n = Math.min(65533, left - 4);
    segs.push(segment(0xfe, Buffer.alloc(n, 0x20)));
    left -= n + 4;
  }
  return withSegments(...segs);
}
/** An APP1 Exif segment holding a GPS IFD pointer and a Software tag (a camera's). */
function exifSegment() {
  const t = Buffer.alloc(68);
  t.write('MM', 0, 'latin1');
  t.writeUInt16BE(42, 2);
  t.writeUInt32BE(8, 4); // IFD0
  t.writeUInt16BE(2, 8);
  [0x0131, 2, 12, 38].forEach((v, i) => (i < 2 ? t.writeUInt16BE(v, 10 + i * 2) : t.writeUInt32BE(v, 14 + (i - 2) * 4))); // Software, ASCII
  [0x8825, 4, 1, 50].forEach((v, i) => (i < 2 ? t.writeUInt16BE(v, 22 + i * 2) : t.writeUInt32BE(v, 26 + (i - 2) * 4))); // GPS IFD pointer
  t.write('CameraKit 9\0', 38, 'latin1');
  t.writeUInt16BE(1, 50); // the GPS IFD: GPSVersionID 2.2.0.0
  t.writeUInt16BE(0, 52);
  t.writeUInt16BE(1, 54);
  t.writeUInt32BE(4, 56);
  Buffer.from([2, 2, 0, 0]).copy(t, 60);
  return segment(0xe1, Buffer.concat([Buffer.from('Exif\0\0', 'latin1'), t]));
}
const EXIF = exifSegment();
const chunk = (type, data) => {
  const td = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td) >>> 0);
  return Buffer.concat([len, td, crc]);
};
/** A 2x2 RGBA PNG, with extra chunks before IDAT. */
function png(extra = [], seed = 0) {
  const ihdr = Buffer.from([0, 0, 0, 2, 0, 0, 0, 2, 8, 6, 0, 0, 0]);
  const raw = Buffer.from([0, 10, 20, 30, 255, seed & 255, 50, 60, 128, 0, 70, 80, 90, 255, 100, 110, 120, 0]);
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), ...extra, chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
const idOf = (bytes) => `pic-${sha(bytes).slice(0, 16)}`;

/* --- the firm, its people and its investors --- */

async function call(base, method, path, { body, cookie, origin = ORIGIN } = {}) {
  const h = {};
  if (body !== undefined) h['Content-Type'] = 'application/json';
  if (origin) h.Origin = origin;
  if (cookie) h.Cookie = cookie;
  const res = await fetch(base + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
  const buf = Buffer.from(await res.arrayBuffer());
  const text = buf.toString('utf8');
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* not JSON */
  }
  const set = res.headers.getSetCookie();
  return { status: res.status, headers: res.headers, body: json, text, buf, cookie: set.length ? set[0].split(';')[0] : '' };
}
const promote = (server, cookie) => server.store.put('sessions', { id: sha(cookie.split('=')[1]), stage: 'full', mfaAt: new Date().toISOString() });

async function owner(base, server, firm = 'Harbor Ridge Capital', email = 'pat@harborridge.example') {
  const password = letters(16);
  const r = await call(base, 'POST', '/v1/auth/signup', { body: { firm, name: 'Pat Owner', email, password } });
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
const upload = (base, who, bytes, id = idOf(bytes), type = 'image/jpeg') => call(base, 'PUT', `/v1/workspace/files/${id}`, { cookie: who.cookie, body: { name: 'IMG_0412 at the lake house.jpg', type, base64: bytes.toString('base64') } });
const picture = (id, extra = {}) => Object.assign({ id, small: '', w: 2, h: 2, bytes: 633, type: 'image/jpeg', kind: 'photo', alt: 'The Harbor Ridge office on Main Street', decorative: false, focal: { x: 50, y: 50 }, added: '2026-12-01' }, extra);
const WORKSPACE = (tenant = {}) => ({
  v: 4,
  tenant: Object.assign(
    {
      id: 'harbor-ridge-capital',
      name: 'Harbor Ridge Capital',
      shortName: 'Harbor Ridge',
      portalName: 'Harbor Ridge Investor Portal',
      tagline: 'Capital',
      legalName: 'Harbor Ridge Capital Management, LLC',
      disclaimer: 'Information in this portal is for existing investors only.',
      font: 'bonanova',
      radius: 'soft',
      nav: 'brand',
      appearance: 'light',
      colors: { primary: '#0f2742', accent: '#b08d57' },
      logo: { type: 'letters', letters: 'HR', image: '', markImage: 'data:image/png;base64,AAAA', darkImage: '', icon: '', png: '', plate: 'none' },
      signin: { headline: 'Welcome back', sub: 'Sign in to see your investments.', picture: '' },
      support: { team: 'Investor Relations', email: 'ir@harborridge.example', phone: '(212) 555-0199', hours: 'Weekdays 9 to 5' },
      auditor: { name: 'Example Audit LLP' },
      ach: { odfiName: 'First Example Bank', companyName: 'HARBOR RIDGE' },
      theme: { direction: 'b', header: 'band', phoneNav: 'strip', density: 'standard', buttons: 'filled', footer: { layout: 'columns', links: [{ label: 'Privacy', url: 'https://harborridge.example/privacy' }] }, secret: { x: 1 } },
      home: { hero: '', about: 'About the firm' },
      pictures: [],
      team: [{ id: 't1', name: 'Pat Owner', title: 'Managing Partner', photo: '', bio: '' }],
      pages: { template: 'private-bank', published: {} },
      draft: { fields: { 'signin.headline': 'Not published yet' } }
    },
    tenant
  ),
  offerings: [{ id: 'HRC-F1', name: 'Harbor Ridge Fund I', shortName: 'Fund I', type: 'Fund', status: 'Active' }],
  investors: [{ id: 'inv-1', title: 'Investor One', contact: 'Investor One', type: 'individual', email: 'one@investor.example', positions: [{ offeringId: 'HRC-F1', amount: 100000, date: '2025-01-15' }] }],
  notices: [],
  docs: [],
  requests: [],
  runs: [],
  calls: []
});
async function saveWs(base, who, ws) {
  const cur = await call(base, 'GET', '/v1/workspace', { cookie: who.cookie });
  const version = cur.status === 200 ? cur.body.version : 0;
  const r = await call(base, 'PUT', '/v1/workspace', { cookie: who.cookie, body: { version, ws } });
  assert.equal(r.status, 200, r.text);
}
const investorOne = (base, server, ws, email = 'one.login@investor.example') => person(base, server, ws, { kind: 'investor', investorId: 'inv-1', email, name: 'Investor One' });
const brandPicture = (base, ws, extra = '') => call(base, 'GET', `/v1/workspace/brand/picture?workspace=${encodeURIComponent(ws)}${extra}`, { origin: '' });

/** Home's seven fixed areas (plan 19-07: the server refuses a home document without them). */
const HOME_FIXED = ['account-notices', 'portfolio', 'investments', 'latest-updates', 'latest-offerings', 'company-overview', 'recent-documents'].map((area) => ({ id: `f-${area}`, type: 'fixed', area }));

/* --- the ten tests --- */

test('1 the Owner uploads a JPEG and reads it inline', async () => {
  await withServer({ env: env() }, async (base, server) => {
    const o = await owner(base, server);
    const id = idOf(JPEG);
    const put = await upload(base, o, JPEG);
    assert.equal(put.status, 200, put.text);
    assert.equal(put.body.id, id);
    const got = await call(base, 'GET', `/v1/workspace/pictures/${id}`, { cookie: o.cookie });
    assert.equal(got.status, 200, got.text);
    assert.equal(got.headers.get('content-type'), 'image/jpeg');
    assert.equal(got.headers.get('x-content-type-options'), 'nosniff');
    assert.match(got.headers.get('content-security-policy'), /^default-src 'none'/);
    assert.equal(got.headers.get('cache-control'), 'private, max-age=31536000, immutable');
    assert.equal(got.headers.get('etag'), `"${id}"`);
    assert.ok(!/attachment/.test(got.headers.get('content-disposition') || ''), 'inline, never an attachment');
    assert.ok(got.buf.equals(JPEG), 'the bytes as uploaded');
    assert.ok(!(got.headers.get('content-disposition') || '').includes('IMG_0412'), "the upload's file name is not served");
    // a PNG too, served as image/png
    const p = png();
    assert.equal((await upload(base, o, p, idOf(p), 'image/png')).status, 200);
    const gp = await call(base, 'GET', `/v1/workspace/pictures/${idOf(p)}`, { cookie: o.cookie });
    assert.equal(gp.status, 200);
    assert.equal(gp.headers.get('content-type'), 'image/png');
    // a stored file that is not a picture is not read through the picture line
    const doc = await call(base, 'PUT', '/v1/workspace/files/doc-1', { cookie: o.cookie, body: { name: 'a.pdf', type: 'application/pdf', base64: Buffer.from('%PDF-1.4').toString('base64') } });
    assert.equal(doc.status, 200, doc.text);
    assert.equal((await call(base, 'GET', '/v1/workspace/pictures/doc-1', { cookie: o.cookie })).status, 404);
    assert.equal((await call(base, 'GET', `/v1/workspace/pictures/pic-${'0'.repeat(16)}`, { cookie: o.cookie })).status, 404);
  });
});

test('2 Staff cannot upload a picture', async () => {
  await withServer({ env: env() }, async (base, server) => {
    const o = await owner(base, server);
    const staff = await person(base, server, o.ws, { role: 'team', email: 'sam@harborridge.example', name: 'Sam Staff' });
    const r = await upload(base, staff, JPEG);
    assert.equal(r.status, 403, r.text);
    assert.equal(r.body.error, REFUSALS.configure);
    const admin = await person(base, server, o.ws, { role: 'admin', email: 'ada@harborridge.example', name: 'Ada Admin' });
    assert.equal((await upload(base, admin, JPEG)).status, 200, 'an Admin may');
    const ro = await person(base, server, o.ws, { role: 'readonly', email: 'rae@harborridge.example', name: 'Rae Reader' });
    assert.equal((await call(base, 'GET', `/v1/workspace/pictures/${idOf(JPEG)}`, { cookie: ro.cookie })).status, 200, "'view' reads it");
    // Staff still store other files as before
    assert.equal((await call(base, 'PUT', '/v1/workspace/files/doc-1', { cookie: staff.cookie, body: { name: 'a.pdf', type: 'application/pdf', base64: Buffer.from('%PDF-1.4').toString('base64') } })).status, 200);
  });
});

test('3 camera and location data are refused', async () => {
  await withServer({ env: env() }, async (base, server) => {
    const o = await owner(base, server);
    const gps = withSegments(EXIF);
    const r = await upload(base, o, gps);
    assert.equal(r.status, 400, r.text);
    assert.equal(r.body.code, 'exif');
    for (const type of ['tEXt', 'iTXt', 'zTXt', 'eXIf']) {
      const p = png([chunk(type, Buffer.from('Software\0CameraKit 9'))]);
      const t = await upload(base, o, p, idOf(p), 'image/png');
      assert.equal(t.status, 400, `${type}: ${t.text}`);
      assert.equal(t.body.code, 'exif');
    }
    assert.equal((await call(base, 'GET', `/v1/workspace/pictures/${idOf(gps)}`, { cookie: o.cookie })).status, 404, 'nothing stored');
  });
});

test('4 only JPEG or PNG bytes under their own content id', async () => {
  await withServer({ env: env() }, async (base, server) => {
    const o = await owner(base, server);
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
    const html = Buffer.from('<!doctype html><html><body><script>alert(1)</script></body></html>');
    for (const bytes of [svg, html]) {
      const r = await upload(base, o, bytes, idOf(bytes), 'image/jpeg');
      assert.equal(r.status, 400, r.text);
      assert.equal(r.body.code, 'type');
    }
    const wrong = await upload(base, o, JPEG, idOf(png()));
    assert.equal(wrong.status, 400, wrong.text);
    assert.equal(wrong.body.code, 'id');
    const upper = await upload(base, o, JPEG, idOf(JPEG).toUpperCase().replace('PIC-', 'pic-'));
    assert.equal(upper.status, 400, upper.text);
  });
});

test('5 at most 8 MB a picture and 100 MB a firm', async () => {
  await withServer({ env: env() }, async (base, server) => {
    const o = await owner(base, server);
    const big = jpegOf(8 * MB + 1, 'big');
    const r = await upload(base, o, big);
    assert.equal(r.status, 413, r.text);
    let used = 0;
    for (let n = 0; n < 12; n++) {
      const b = jpegOf(8 * MB, String(n));
      const u = await upload(base, o, b);
      assert.equal(u.status, 200, `${n}: ${u.text}`);
      used += b.length;
    }
    assert.equal((await upload(base, o, jpegOf(8 * MB, '0'))).status, 200, 'the same picture again uses no more room');
    const full = await upload(base, o, jpegOf(5 * MB, 'last'));
    assert.equal(full.status, 413, full.text);
    assert.equal(full.body.code, 'storage-full');
    assert.equal(full.body.used, used);
    assert.equal(full.body.error, 'Your pictures use 96 MB of 100 MB. Remove pictures you no longer use to add more.');
    // other files are not pictures and do not count
    assert.equal((await call(base, 'PUT', '/v1/workspace/files/doc-1', { cookie: o.cookie, body: { name: 'a.pdf', type: 'application/pdf', base64: Buffer.from('%PDF-1.4').toString('base64') } })).status, 200);
  });
});

test("6 an investor reads the firm's listed pictures only", async () => {
  await withServer({ env: env() }, async (base, server) => {
    const o = await owner(base, server);
    const big = png([], 1);
    const small = png([], 2);
    const loose = png([], 3);
    for (const b of [big, small, loose]) assert.equal((await upload(base, o, b, idOf(b), 'image/png')).status, 200);
    await saveWs(base, o, WORKSPACE({ pictures: [picture(idOf(big), { small: idOf(small), type: 'image/png' })] }));
    const one = await investorOne(base, server, o.ws);
    const a = await call(base, 'GET', `/v1/workspace/pictures/${idOf(big)}`, { cookie: one.cookie });
    assert.equal(a.status, 200, a.text);
    assert.equal(a.headers.get('content-type'), 'image/png');
    assert.equal(a.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(a.headers.get('cache-control'), 'private, max-age=31536000, immutable');
    assert.ok(a.buf.equals(big));
    assert.equal((await call(base, 'GET', `/v1/workspace/pictures/${idOf(small)}`, { cookie: one.cookie })).status, 200, 'the small rendition');
    assert.equal((await call(base, 'GET', `/v1/workspace/pictures/${idOf(loose)}`, { cookie: one.cookie })).status, 404, 'not listed');
    assert.equal((await call(base, 'GET', `/v1/workspace/pictures/${idOf(big)}`)).status, 401, 'no session');
  });
});

test("7 another firm's investor or person reads none of them", async () => {
  await withServer({ env: env() }, async (base, server) => {
    const o = await owner(base, server);
    assert.equal((await upload(base, o, JPEG)).status, 200);
    await saveWs(base, o, WORKSPACE({ pictures: [picture(idOf(JPEG))], signin: { headline: 'Welcome back', sub: '', picture: idOf(JPEG) } }));
    const other = await owner(base, server, 'Larkspur Partners', 'lee@larkspur.example');
    await saveWs(base, other, WORKSPACE({ id: 'larkspur', name: 'Larkspur Partners', pictures: [picture(idOf(JPEG))] }));
    const theirs = await investorOne(base, server, other.ws, 'one@larkspur.example');
    assert.equal((await call(base, 'GET', `/v1/workspace/pictures/${idOf(JPEG)}`, { cookie: theirs.cookie })).status, 404, 'listed there, stored here');
    assert.equal((await call(base, 'GET', `/v1/workspace/pictures/${idOf(JPEG)}`, { cookie: other.cookie })).status, 404, "the other firm's Owner");
  });
});

test('8 only the sign-in picture is public', async () => {
  await withServer({ env: env() }, async (base, server) => {
    const o = await owner(base, server);
    const sign = png([], 4);
    const hero = png([], 5);
    const other = png([], 6);
    for (const b of [sign, hero, other]) assert.equal((await upload(base, o, b, idOf(b), 'image/png')).status, 200);
    const pics = [sign, hero, other].map((b) => picture(idOf(b), { type: 'image/png' }));
    // plan 19-07: a stored home document holds its seven fixed areas and a Hero takes one picture (19-UI-SPEC §11.1, §11.2)
    const heroDoc = (first) => ({ home: { version: 1, page: 'home', blocks: HOME_FIXED.slice(0, 1).concat([{ id: 'b1', type: 'hero', variant: 'picture-only', pictures: [first] }, { id: 'b2', type: 'hero', variant: 'banner', pictures: [idOf(other)] }], HOME_FIXED.slice(1)) } });
    const dataUrl = `data:image/jpeg;base64,${JPEG.toString('base64')}`;

    await saveWs(base, o, WORKSPACE({ pictures: pics, signin: { headline: 'Welcome back', sub: '', picture: idOf(sign) }, pages: { template: 'private-bank', published: heroDoc(idOf(hero)) } }));
    let r = await brandPicture(base, o.ws, `&id=${idOf(other)}`);
    assert.equal(r.status, 200, r.text);
    assert.ok(r.buf.equals(sign), 'the sign-in picture; the id asked for is ignored');
    assert.equal(r.headers.get('content-type'), 'image/png');
    assert.equal(r.headers.get('cache-control'), 'public, max-age=3600');
    assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
    assert.match(r.headers.get('content-security-policy'), /^default-src 'none'/);
    assert.equal((await call(base, 'GET', `/v1/workspace/pictures/${idOf(sign)}`, { origin: '' })).status, 401, 'the picture line needs a session');

    await saveWs(base, o, WORKSPACE({ pictures: pics, pages: { template: 'private-bank', published: heroDoc(idOf(hero)) } }));
    r = await brandPicture(base, o.ws);
    assert.equal(r.status, 200, r.text);
    assert.ok(r.buf.equals(hero), "the published home page's first hero picture");

    await saveWs(base, o, WORKSPACE({ pictures: pics, home: { hero: dataUrl }, pages: { template: 'private-bank', published: heroDoc('hero') } }));
    r = await brandPicture(base, o.ws);
    assert.equal(r.status, 200, r.text);
    assert.equal(r.headers.get('content-type'), 'image/jpeg');
    assert.ok(r.buf.equals(JPEG), "the reserved 'hero': today's home hero");

    await saveWs(base, o, WORKSPACE({ pictures: pics, home: { hero: dataUrl }, pages: { template: 'private-bank', published: {} } }));
    r = await brandPicture(base, o.ws);
    assert.equal(r.status, 200, r.text);
    assert.ok(r.buf.equals(JPEG), 'no home page published: the home hero, as the sign-in art uses it today');

    await saveWs(base, o, WORKSPACE({ pictures: pics, home: { hero: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=' } }));
    assert.equal((await brandPicture(base, o.ws)).status, 404, 'an SVG hero is not served');
    await saveWs(base, o, WORKSPACE({ pictures: pics }));
    assert.equal((await brandPicture(base, o.ws)).status, 404, 'none set');
    assert.equal((await brandPicture(base, 'no-such-firm')).status, 404);
  });
});

test('9 the brand endpoint carries the sign-in look and nothing private', async () => {
  await withServer({ env: env() }, async (base, server) => {
    const o = await owner(base, server);
    assert.equal((await upload(base, o, JPEG)).status, 200);
    const signinDoc = { version: 1, page: 'signin', blocks: [{ id: 'f-form', type: 'fixed', area: 'form' }] };
    await saveWs(base, o, WORKSPACE({ pictures: [picture(idOf(JPEG))], signin: { headline: 'Welcome back', sub: 'Sign in.', picture: idOf(JPEG) }, pages: { template: 'private-bank', published: { signin: signinDoc, home: { version: 1, page: 'home', blocks: HOME_FIXED } } } }));
    const r = await call(base, 'GET', `/v1/workspace/brand?workspace=${encodeURIComponent(o.ws)}`, { origin: '' });
    assert.equal(r.status, 200, r.text);
    const b = r.body;
    assert.equal(b.tagline, 'Capital');
    assert.equal(b.legalName, 'Harbor Ridge Capital Management, LLC');
    assert.equal(b.disclaimer, 'Information in this portal is for existing investors only.');
    assert.equal(b.font, 'bonanova');
    assert.equal(b.radius, 'soft');
    assert.equal(b.nav, 'brand');
    assert.equal(b.appearance, 'light');
    assert.deepEqual(b.theme, { direction: 'b', header: 'band', phoneNav: 'strip', density: 'standard', buttons: 'filled', footer: { layout: 'columns', links: [{ label: 'Privacy', url: 'https://harborridge.example/privacy' }] } });
    assert.deepEqual(b.logo, { type: 'letters', letters: 'HR', image: '', markImage: 'data:image/png;base64,AAAA', darkImage: '', icon: '', png: '', plate: 'none' });
    assert.equal(b.signin.hasPicture, true);
    assert.equal(b.signin.pictureAlt, 'The Harbor Ridge office on Main Street');
    assert.equal(b.signin.picture, undefined, 'no picture id');
    assert.equal(b.signin.headline, 'Welcome back');
    assert.deepEqual(b.pages, { published: { signin: signinDoc } });
    for (const k of ['draft', 'ach', 'auditor', 'pictures', 'team', 'offerings', 'investors', 'home']) assert.equal(b[k], undefined, k);
    assert.ok(!r.text.includes('Not published yet'), 'nothing of the draft');
    assert.ok(!r.text.includes(idOf(JPEG)), 'no picture id');

    await saveWs(base, o, WORKSPACE({ pictures: [picture(idOf(JPEG), { decorative: true })], signin: { headline: 'Welcome back', sub: '', picture: idOf(JPEG) } }));
    const d = (await call(base, 'GET', `/v1/workspace/brand?workspace=${encodeURIComponent(o.ws)}`, { origin: '' })).body;
    assert.equal(d.signin.hasPicture, true);
    assert.equal(d.signin.pictureAlt, '', 'decorative');
    assert.deepEqual(d.pages, { published: {} });
    await saveWs(base, o, WORKSPACE());
    const n = (await call(base, 'GET', `/v1/workspace/brand?workspace=${encodeURIComponent(o.ws)}`, { origin: '' })).body;
    assert.equal(n.signin.hasPicture, false);
    assert.equal(n.signin.pictureAlt, '');
  });
});

test('10 the draft never reaches an investor', async () => {
  await withServer({ env: env() }, async (base, server) => {
    const o = await owner(base, server);
    await saveWs(base, o, WORKSPACE());
    const one = await investorOne(base, server, o.ws);
    const r = await call(base, 'GET', '/v1/workspace', { cookie: one.cookie });
    assert.equal(r.status, 200, r.text);
    assert.equal(r.body.ws.tenant.draft, undefined);
    assert.ok(!r.text.includes('Not published yet'));
    assert.equal(r.body.ws.tenant.name, 'Harbor Ridge Capital', 'the rest of the tenant still there');
    const firm = await call(base, 'GET', '/v1/workspace', { cookie: o.cookie });
    assert.deepEqual(firm.body.ws.tenant.draft, { fields: { 'signin.headline': 'Not published yet' } }, 'the console keeps it');
  });
});
