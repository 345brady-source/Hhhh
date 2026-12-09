// gate: tests 6
// Plan 19-10 (BR-20, BR-25; owner Q12): the sponsor's header picture and accent in every investor email, with the phase 13
// layout, the logo and every word unchanged. The golden files in fixtures/emails19 were rendered by the start commit's
// emails.js (fixtures/emails19/SOURCE.txt names the commit and the command); no git history is read here. Every picture
// is made by the test; nothing from the internet.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';
import { createMailer } from '../lib/mail.mjs';
import { openStore } from '../lib/store.mjs';
import { openVault } from '../lib/vault.mjs';
import { fakeSmtp, parts } from './smtp-fake.mjs';

const require = createRequire(import.meta.url);
const E = () => require('../../assets/js/emails.js');
const HERE = dirname(fileURLToPath(import.meta.url));
const DIR = join(HERE, 'fixtures/emails19');
const golden = (name) => readFileSync(join(DIR, name), 'utf8');
const LOGOS = JSON.parse(golden('logos.json'));

/** brand.js's own guard (the browser file, run in a context with a stand-in window). */
function brandGuard() {
  const ctx = { window: {} };
  vm.runInNewContext(readFileSync(join(HERE, '../../assets/js/brand.js'), 'utf8'), ctx);
  return ctx.window.CVPortal.brand;
}

const PIC = 'pic-0123456789abcdef';
const ALT = 'The Harbor Ridge office at dusk & "lights"';
const HEADER = { id: PIC, alt: ALT };
// A 2x2 baseline JPEG (the one server/test/pictures.test.mjs uses) and an 8-byte PNG signature with one IHDR: bytes only.
const JPEG = Buffer.from(
  '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAACAAIDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDgqKKK8Q/YD//Z',
  'base64'
);
const PNG = Buffer.from(LOGOS.png.split(',')[1], 'base64');
const DATA_URL = `data:image/jpeg;base64,${JPEG.toString('base64')}`;

/** Every kind and variant with its sample data and golden file. */
function cases() {
  const out = [];
  for (const [kind, k] of Object.entries(E().KINDS)) for (const variant of k.variants) out.push({ kind, variant, audience: k.audience, data: () => k.sample(variant), file: `${kind}.${variant}.html` });
  return out;
}
const withFirm = (data, over) => Object.assign(data, { firm: Object.assign({}, data.firm, over) });
/** The header row as the template draws it: one table row holding one img, removed with its line end. */
const HEADER_ROW = /<tr><td[^>]*><img src="(?:cid:header|data:[^"]*|blob:[^"]*)"[^>]*><\/td><\/tr>\n/g;
const ruleOf = (html) => (/border-bottom:3px solid (#[0-9A-Fa-f]{6})"/.exec(html) || [])[1];

test('1 header set: one cid:header picture row above the header, 600 wide, the picture’s alt; a preview draws only a data or blob src the caller put there', () => {
  let investor = 0;
  for (const c of cases()) {
    const m = E().render(c.kind, withFirm(c.data(), { header: HEADER }));
    const tag = `${c.kind} ${c.variant}`;
    if (c.audience !== 'investor') {
      assert.equal(m.html, golden(c.file), `${tag}: a ${c.audience} message has no header row`);
      continue;
    }
    investor++;
    const imgs = m.html.match(/<img src="cid:header"[^>]*>/g) || [];
    assert.equal(imgs.length, 1, tag);
    assert.ok(imgs[0].includes(` alt="${E().esc(ALT)}"`), `${tag}: alt`);
    assert.ok(/ width="600"/.test(imgs[0]) && / height="200"/.test(imgs[0]), `${tag}: 600 wide, 3:1`);
    const row = m.html.indexOf('<img src="cid:header"');
    const head = m.html.indexOf('border-bottom:3px solid');
    const card = m.html.indexOf('max-width:600px;background:#ffffff');
    assert.ok(card > 0 && card < row && row < head, `${tag}: inside the card, above the header`);
    assert.ok(!m.inline.some((x) => x.cid === 'header'), `${tag}: render carries no header bytes (the server adds them)`);
  }
  assert.ok(investor >= 40, `investor messages walked: ${investor}`);

  const preview = (src) => E().render('notice', withFirm(E().KINDS.notice.sample('quarterly'), { header: Object.assign({}, HEADER, src === undefined ? {} : { src }) }), { preview: true });
  const plain = E().render('notice', E().KINDS.notice.sample('quarterly'), { preview: true });
  const p = preview(DATA_URL);
  const imgs = p.html.match(/<img src="[^"]*"/g) || [];
  assert.deepEqual(imgs, [`<img src="${DATA_URL}"`], 'the preview row’s src is exactly the data URL');
  assert.ok(!p.html.includes('cid:header'));
  assert.deepEqual(p.inline, []);
  assert.ok(preview('blob:https://portal.example/7d3c').html.includes('<img src="blob:https://portal.example/7d3c"'));
  for (const bad of [undefined, '', 'https://pictures.example/a.jpg', 'data:image/svg+xml;base64,PHN2Zy8+', 'javascript:alert(1)', '/v1/workspace/pictures/pic-0123456789abcdef']) {
    assert.equal(preview(bad).html, plain.html, `preview src ${String(bad)}: no header row`);
  }
});

test('2 header unset: every message’s HTML equals the start commit’s golden file, byte for byte', () => {
  let n = 0;
  for (const c of cases()) {
    assert.equal(E().render(c.kind, c.data()).html, golden(c.file), `${c.kind} ${c.variant}`);
    n++;
  }
  for (const [name, logo] of Object.entries(LOGOS)) {
    assert.equal(E().render('notice', withFirm(E().KINDS.notice.sample('quarterly'), { logo })).html, golden(`logo-${name}.notice.quarterly.html`), name);
    n++;
  }
  assert.equal(n, 81); // 80 at 19-10's start commit, plus security_notice crmConnected (plan 17-03)
  // A tenant with no email settings gives the firm the server has always been sent: no header, no accent rule.
  const f = E().firmFromTenant({ name: 'Harbor Ridge Capital', colors: { primary: '#123456', accent: '#1F7A8C' }, pictures: [{ id: PIC, alt: ALT }] });
  assert.deepEqual(Object.keys(f), ['name', 'shortName', 'legalName', 'supportTeam', 'supportEmail', 'supportPhone', 'colors', 'logo', 'portalName', 'disclaimer', 'postalAddress']);
  const off = E().firmFromTenant({ name: 'Harbor Ridge Capital', colors: { primary: '#123456', accent: '#1F7A8C' }, pictures: [{ id: PIC, alt: ALT }], email: { accent: false } });
  assert.ok(!('header' in off) && !('accentRule' in off));
});

test('3 accent on: the header rule is the accent guarded to 3:1 on white (brand.js ensureContrast); off: as today', () => {
  const B = brandGuard();
  const tenant = (accent, on) => ({ name: 'Harbor Ridge Capital', colors: { primary: '#123456', accent }, email: { accent: on } });
  for (const accent of ['#F2C14E', '#1F7A8C', '#9be7ff', '#e11d48']) {
    const want = B.ensureContrast(accent, '#FFFFFF', 3);
    const f = E().firmFromTenant(tenant(accent, true));
    assert.equal(f.accentRule, want, accent);
    assert.ok(B.contrast(want, '#FFFFFF') >= 3, `${accent} -> ${want}`);
    const m = E().render('notice', withFirm(E().KINDS.notice.sample('quarterly'), { accentRule: f.accentRule }));
    assert.equal(ruleOf(m.html), want, `${accent}: the rule`);
    assert.ok(m.html.includes('bgcolor="#123456"'), `${accent}: the button keeps the primary`);
    assert.equal(m.html.replace(`border-bottom:3px solid ${want}"`, 'border-bottom:3px solid #123456"'), golden('notice.quarterly.html'), `${accent}: only the rule changes`);
  }
  assert.equal(E().firmFromTenant(tenant('#F2C14E', true)).accentRule === '#F2C14E', false, 'a light yellow is darkened');
  // A rule colour sent by a caller is guarded again at render; a value that is not a colour is ignored.
  const forged = E().render('notice', withFirm(E().KINDS.notice.sample('quarterly'), { accentRule: '#FFFF00' }));
  assert.equal(ruleOf(forged.html), B.ensureContrast('#FFFF00', '#FFFFFF', 3));
  const junk = E().render('notice', withFirm(E().KINDS.notice.sample('quarterly'), { accentRule: 'red;background:url(x)' }));
  assert.equal(junk.html, golden('notice.quarterly.html'));
  // Off (or no accent): no rule colour, the email as today.
  assert.ok(!('accentRule' in E().firmFromTenant(tenant('#F2C14E', false))));
  assert.ok(!('accentRule' in E().firmFromTenant(tenant('', true))));
  // The header picture only from the tenant's own pictures, with its alt text.
  const t = { name: 'Harbor Ridge Capital', pictures: [{ id: PIC, alt: ALT }, { id: 'pic-1111111111111111', alt: 'Other' }], email: { header: PIC } };
  assert.deepEqual(E().firmFromTenant(t).header, { id: PIC, alt: ALT });
  assert.ok(!('header' in E().firmFromTenant(Object.assign({}, t, { pictures: [] }))), 'not in tenant.pictures: no header');
});

test('4 header and accent set: with the header row taken out and the rule colour put back, every investor email equals its golden file (logo, layout, words)', () => {
  const rule = brandGuard().ensureContrast('#F2C14E', '#FFFFFF', 3);
  let n = 0;
  const check = (html, file, tag) => {
    const back = html.replace(HEADER_ROW, '').replace(`border-bottom:3px solid ${rule}"`, 'border-bottom:3px solid #123456"');
    assert.equal(back, golden(file), tag);
    n++;
  };
  for (const c of cases()) {
    if (c.audience !== 'investor') continue;
    const m = E().render(c.kind, withFirm(c.data(), { header: HEADER, accentRule: rule }));
    assert.equal(ruleOf(m.html), rule, `${c.kind} ${c.variant}`);
    check(m.html, c.file, `${c.kind} ${c.variant}`);
  }
  for (const [name, logo] of Object.entries(LOGOS)) {
    const m = E().render('notice', withFirm(E().KINDS.notice.sample('quarterly'), { logo, header: HEADER, accentRule: rule }));
    check(m.html, `logo-${name}.notice.quarterly.html`, name);
    if (name === 'webp') assert.ok(m.html.includes('<span style="font-size:19px;font-weight:700;color:#123456">Harbor Ridge Capital</span>'), 'a WebP logo is the firm’s name in text');
    if (name === 'png') assert.deepEqual(m.inline.map((x) => x.cid), ['logo@firm']);
  }
  assert.ok(n >= 42, `checked: ${n}`);
  assert.equal(E().withoutHeader(E().render('notice', withFirm(E().KINDS.notice.sample('quarterly'), { header: HEADER })).html), golden('notice.quarterly.html'));
});

/* --- the mailer --- */

/** A stand-in for lib/workspace.mjs: get(ws) → { ws }, pictureBytes(ws, id) → { bytes, type } | null. */
function pictureStore(tenant, files) {
  return {
    get: (w) => (w === 'ws-harbor' ? { ws: { tenant }, version: 1 } : null),
    pictureBytes: (w, id) => (w === 'ws-harbor' && files[id] ? files[id] : null)
  };
}
/** The inline parts of a built message: [{ headers, body }]. */
function inlineParts(raw) {
  const b = (/Content-Type: multipart\/related; boundary="([^"]+)"/.exec(raw) || [])[1];
  if (!b) return [];
  return raw
    .split(`--${b}`)
    .slice(2, -1)
    .map((p) => {
      const [h, ...rest] = p.replace(/^\r\n/, '').split('\r\n\r\n');
      return { headers: h, body: Buffer.from(rest.join('\r\n\r\n').replace(/\s+/g, ''), 'base64') };
    });
}
/** The HTML part as rendered (quoted-printable gives CRLF line ends). */
const htmlOf = (raw) => parts(raw).html.replace(/\r\n/g, '\n');
const headerValue = (h, name) => (new RegExp(`^${name}: (.*)$`, 'mi').exec(h) || [])[1];
async function sendOne(store, msgOver, sendOver = {}) {
  const srv = await fakeSmtp({});
  try {
    const mailer = createMailer({ env: { SMTP_HOST: '127.0.0.1', SMTP_PORT: String(srv.port), SMTP_ALLOW_PLAIN: '1', MAIL_FROM: 'notices@portal-mail.example' }, store: openStore(null), vault: openVault({ NODE_ENV: 'test' }) });
    if (store) mailer.usePictures(store);
    const r = E().render('notice', withFirm(E().KINDS.notice.sample('quarterly'), Object.assign({ logo: LOGOS.png }, msgOver)));
    const inline = r.inline.map((x) => ({ cid: x.cid, contentType: x.contentType, data: Buffer.from(x.base64, 'base64') })).concat(sendOver.extra || []);
    const out = await mailer.send({ kind: 'notice', workspace: 'ws-harbor', fromName: 'Harbor Ridge Capital', to: 'ann@investor.example', toName: 'Ann Lee', subject: r.subject, text: r.text, html: r.html, inline });
    return { out, raw: srv.messages[0] && srv.messages[0].data };
  } finally {
    await srv.close();
  }
}

test('5 MIME: the logo and the header picture as inline parts with Content-IDs, the header typed as pictureBytes says; any other part refused', async () => {
  for (const [bytes, type, ext] of [[JPEG, 'image/jpeg', 'jpg'], [PNG, 'image/png', 'png']]) {
    const store = pictureStore({ pictures: [{ id: PIC, alt: ALT }], email: { header: PIC } }, { [PIC]: { bytes, type } });
    const forged = { cid: 'header', contentType: 'image/png', data: Buffer.from('not the firm’s picture') };
    const third = { cid: 'x', contentType: 'image/png', data: PNG };
    const { out, raw } = await sendOne(store, { header: HEADER }, { extra: [forged, third] });
    assert.equal(out.emailStatus, 'sent', type);
    const ps = inlineParts(raw);
    assert.deepEqual(ps.map((p) => headerValue(p.headers, 'Content-ID')), ['<logo@firm>', '<header>'], type);
    const h = ps[1];
    assert.equal(headerValue(h.headers, 'Content-Type'), `${type}; name="header.${ext}"`);
    assert.equal(headerValue(h.headers, 'Content-Disposition'), `inline; filename="header.${ext}"`);
    assert.ok(h.body.equals(bytes), `${type}: the header bytes are the store’s`);
    assert.equal(headerValue(ps[0].headers, 'Content-Type'), 'image/png; name="logo.png"');
    assert.ok(ps[0].body.equals(PNG));
    const html = parts(raw).html;
    assert.equal((html.match(/src="cid:header"/g) || []).length, 1);
  }
});

test('6 header id missing from tenant.pictures or unreadable: no header part and no header row; header unset: the logo part as today', async () => {
  const plain = E().render('notice', withFirm(E().KINDS.notice.sample('quarterly'), { logo: LOGOS.png })).html;
  const stores = {
    'not listed': pictureStore({ pictures: [], email: { header: PIC } }, { [PIC]: { bytes: JPEG, type: 'image/jpeg' } }),
    unreadable: pictureStore({ pictures: [{ id: PIC, alt: ALT }], email: { header: PIC } }, {}),
    'another id': pictureStore({ pictures: [{ id: PIC, alt: ALT }], email: { header: 'pic-ffffffffffffffff' } }, { [PIC]: { bytes: JPEG, type: 'image/jpeg' } }),
    'no store': null
  };
  for (const [name, store] of Object.entries(stores)) {
    const { out, raw } = await sendOne(store, { header: HEADER });
    assert.equal(out.emailStatus, 'sent', name);
    assert.deepEqual(inlineParts(raw).map((p) => headerValue(p.headers, 'Content-ID')), ['<logo@firm>'], name);
    assert.equal(htmlOf(raw), plain, `${name}: the email as it is without a header picture`);
  }
  const { raw } = await sendOne(pictureStore({ pictures: [{ id: PIC, alt: ALT }], email: { header: PIC } }, { [PIC]: { bytes: JPEG, type: 'image/jpeg' } }), {});
  const ps = inlineParts(raw);
  assert.equal(ps.length, 1);
  assert.equal(ps[0].headers, 'Content-Type: image/png; name="logo.png"\r\nContent-Transfer-Encoding: base64\r\nContent-ID: <logo@firm>\r\nContent-Disposition: inline; filename="logo.png"');
  assert.equal(htmlOf(raw), plain);
});
