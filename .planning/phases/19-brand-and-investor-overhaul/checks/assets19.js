// gate: browser
// last "ASSETS19: PASS (parts run: 7)"
// Plan 19-14 (BR-05, BR-06, BR-07, BR-08, BR-23, BR-21, BR-24, BR-25): Brand assets › Logo, Color and Pictures of the
// self-serve Brand Studio (diy.html, Portal and brand, as the Owner of Ashwell Ridge; Kestrel Bay when tenants.js has no
// Ashwell Ridge), the picture chooser (NS.studio.choosePicture) and the picture editor (NS.studio.focalEditor), in
// lib18.framedAt (the sandboxed frame that refuses every connection). Words are read against 19-UI-SPEC §14 (lib19.copy).
// Picture files come from lib19.pictures; the logo files with metadata are made here from them (a PNG with a tEXt chunk,
// a WebP with EXIF and XMP chunks), and the plain logos (300 px, near-black, light, two-colour, grey-only) are drawn on a
// Chromium canvas. Nothing comes from the internet.
// Every part ends with no script error, nothing refused by the policy and zero requests leaving the origin, and runs
// lib18.noVendor and a file-name scan (no uploaded file's name on screen, BR-25) on what it opens.
// Parts:
//   logo      Full logo: a 600 px PNG carrying a tEXt chunk is stored in the draft as a PNG data URL of 400 KB or less
//             with no tEXt chunk and none of its text; an SVG is kept byte for byte; a WebP with EXIF and XMP chunks is
//             redrawn and stored as a data:image/webp URL with neither chunk; no logo.png field is written; a 300 px PNG
//             shows §14's Lower resolution sentence (300, 480); Mark only, Logo for dark backgrounds and Browser tab icon
//             stored (the icon as PNG); before a dark logo the tile reads §14's "Not set. ..."; a near-black dark logo shows
//             §14's Dark logo hint, a light one does not; the 24 marks under "No logo file yet? Use a mark", each name set
//             in the firm's body face (computed font-family equals the root's --font-body); after Publish the investor's
//             graphite header draws the dark logo, the compact (phone) lockup under a White header the mark, and
//             link[rel=icon] the icon
//   color     each of the 9 presets writes its pair to the draft; the panel reads "Checked for contrast as you type";
//             typing #FF00FF as Primary keeps today's five report rows and labels, each at 4.5:1 or more (Pass or
//             Adjusted, never Low); "Suggest colors from my logo" on a two-colour logo writes a pair the guard passes,
//             on a grey-only logo writes nothing
//   pictures  §14 Pictures words and the empty state; three pictures uploaded at once (gps.jpg, wide.png, soft.jpg) in the
//             grid; a 700 px picture refused with §14's too-small error; the editor: Describe this picture with its hint
//             and "{n} of 150"; the alt and Decorative picture go to the draft; the 44px focal handle set by a click to
//             25%/75%, then by arrows (Right +1, Shift+Down +10), its live text §14's, the three crops (Desktop, 21:9;
//             Phone, 4:3; Brand preview, 3:2) following it; soft.jpg shows Lower resolution (1300, 1600); Place it in Pages;
//             removing a picture used by a draft hero asks §14's "used in 1 place" dialog (Keep picture keeps it, Remove
//             picture removes it and the draft page no longer names it); an unused picture is removed at once
//   chooser   NS.studio.choosePicture({ slot: 'picture' }) opens "Choose from your pictures" as a dialog; a picture uploaded
//             inside it appears and choosing it resolves its id; closed without a choice it resolves ''; focalEditor(id)
//             opens that picture's editor as a dialog
//   hero-hint §14's corrected Hero hint is in Brand assets › Pictures; today's sentence ("Without one, the band is your
//             primary color.") and today's hero controls are on no section of Portal and brand
//   floors    390 (iPhone profile) and 1280: Brand assets with a picture open in the editor: lib19.floors (checkboxes as
//             §15's 24px boxes in 44px rows; the demo's own pickers hidden while it measures), noVendor, no file name
//   draft     letters, white tile, a mark, a preset, a typed colour, every logo file, a picture's alt, decorative and focal
//             point go to tenant.draft only (the live tenant unchanged); Discard changes restores everything
//   NODE_PATH=$(npm root -g) node assets19.js [--only logo,color,pictures,chooser,hero-hint,floors,draft]
// The last line is "ASSETS19: PASS (parts run: N)" or "ASSETS19: FAIL (parts run: N) - <failed parts>".
process.env.GATE_FRESH = '1';
const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');
const lib19 = require('./lib19.js');

const X = lib19.X;
const L = X.L;
const T = X.T;
const FIRM = lib19.FIRM;
const copy = lib19.copy;
const PRESETS = 9;
const REPORT_LABELS = ['Button text on primary', 'Primary as text on white', 'Accent as text on white', 'Header text', 'Primary in dark mode'];
const OLD_HERO = 'Without one, the band is your primary color.';
const sq = (s) => String(s || '').replace(/\s+/g, ' ').trim();

/* ---------- files ---------- */
let FILES = null;
async function files() {
  if (FILES) return FILES;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'assets19-'));
  const p = await lib19.pictures(dir);
  // plain logos drawn on a canvas
  const { chromium } = require('playwright');
  const browser = await chromium.launch();
  let made;
  try {
    const page = await browser.newPage();
    made = await page.evaluate(async () => {
      const draw = async (w, h, paint) => {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        paint(c.getContext('2d'), w, h);
        const b = await new Promise((r) => c.toBlob(r, 'image/png'));
        const u8 = new Uint8Array(await b.arrayBuffer());
        let s = '';
        for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
        return btoa(s);
      };
      const shapes = (fill) => (g, w, h) => {
        g.fillStyle = fill;
        g.beginPath();
        g.moveTo(10, h - 10);
        g.lineTo(h / 2, 10);
        g.lineTo(h - 10, h - 10);
        g.fill();
        g.fillRect(h + 10, h * 0.3, w - h - 20, h * 0.15);
        g.fillRect(h + 10, h * 0.6, (w - h) * 0.7, h * 0.15);
      };
      return {
        narrow: await draw(300, 100, shapes('#7A2E3A')),
        black: await draw(600, 200, shapes('#111111')),
        light: await draw(600, 200, shapes('#F4F1EA')),
        two: await draw(600, 200, (g, w, h) => {
          g.fillStyle = '#1F5FA8';
          g.fillRect(0, 0, w / 2, h);
          g.fillStyle = '#D9822B';
          g.fillRect(w / 2, 0, w / 2, h);
        }),
        grey: await draw(600, 200, (g, w, h) => {
          g.fillStyle = '#777777';
          g.fillRect(0, 0, w / 2, h);
          g.fillStyle = '#333333';
          g.fillRect(w / 2, 0, w / 2, h);
        })
      };
    });
  } finally {
    await browser.close();
  }
  const out = {};
  const put = (k, name, bytes) => {
    const f = path.join(dir, name);
    fs.writeFileSync(f, bytes);
    out[k] = f;
  };
  Object.keys(made).forEach((k) => put(k, `logo-${k}.png`, Buffer.from(made[k], 'base64')));
  put('textPng', 'logo-text.png', pngWithText(fs.readFileSync(p.logoPng)));
  put('svg', 'logo.svg', fs.readFileSync(p.logoSvg));
  put('meta', 'logo-meta.webp', webpWithMeta(fs.readFileSync(p.webp)));
  put('icon', 'icon.png', fs.readFileSync(p.icon));
  ['gps', 'wide', 'soft', 'small'].forEach((k) => (out[k] = p[k]));
  FILES = out;
  return out;
}
const SECRET = 'CameraKit 9 at 39.7392 N 104.9903 W';
/** The PNG with a tEXt chunk (Software, then a location) after IHDR. */
function pngWithText(png) {
  const data = Buffer.from('Comment\0' + SECRET, 'latin1');
  const type = Buffer.from('tEXt', 'ascii');
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(zlib.crc32(Buffer.concat([type, data])) >>> 0, 0);
  const ihdrEnd = 8 + 4 + 4 + 13 + 4;
  return Buffer.concat([png.subarray(0, ihdrEnd), len, type, data, crc, png.subarray(ihdrEnd)]);
}
/** A simple WebP (one VP8/VP8L chunk) rewritten as an extended WebP (VP8X) carrying EXIF and XMP chunks. */
function webpWithMeta(webp) {
  if (webp.toString('ascii', 0, 4) !== 'RIFF' || webp.toString('ascii', 8, 12) !== 'WEBP') throw new Error('webpWithMeta: not a WebP');
  const fourcc = webp.toString('ascii', 12, 16);
  const chunk = (tag, data) => {
    const head = Buffer.alloc(8);
    head.write(tag, 0, 'ascii');
    head.writeUInt32LE(data.length, 4);
    return Buffer.concat([head, data, data.length & 1 ? Buffer.alloc(1) : Buffer.alloc(0)]);
  };
  const exif = Buffer.concat([Buffer.from('MM\0*\0\0\0\x08', 'latin1'), Buffer.from(SECRET + '\0', 'latin1')]);
  const xmp = Buffer.from(`<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description>${SECRET}</rdf:Description></rdf:RDF></x:xmpmeta>`, 'utf8');
  const riff = (body) => {
    const head = Buffer.alloc(8);
    head.write('RIFF', 0, 'ascii');
    head.writeUInt32LE(body.length, 4);
    return Buffer.concat([head, body]);
  };
  if (fourcc === 'VP8X') {
    // already extended (Chromium writes VP8X with an ALPH chunk): set the EXIF and XMP flags and add both chunks at the end
    const out = Buffer.from(webp);
    out[20] = out[20] | 0x08 | 0x04;
    return riff(Buffer.concat([out.subarray(8), chunk('EXIF', exif), chunk('XMP ', xmp)]));
  }
  if (fourcc !== 'VP8 ' && fourcc !== 'VP8L') throw new Error(`webpWithMeta: the WebP is ${fourcc}`);
  const size = webp.readUInt32LE(16);
  const img = webp.subarray(12, 20 + size + (size & 1));
  let w;
  let h;
  if (fourcc === 'VP8 ') {
    const d = webp.subarray(20);
    w = d.readUInt16LE(6) & 0x3fff;
    h = d.readUInt16LE(8) & 0x3fff;
  } else {
    const d = webp.subarray(21);
    const b = d.readUInt32LE(0);
    w = (b & 0x3fff) + 1;
    h = ((b >> 14) & 0x3fff) + 1;
  }
  const x = Buffer.alloc(10);
  x[0] = 0x08 | 0x04; // EXIF and XMP present
  x.writeUIntLE(w - 1, 4, 3);
  x.writeUIntLE(h - 1, 7, 3);
  return riff(Buffer.concat([Buffer.from('WEBP', 'ascii'), chunk('VP8X', x), img, chunk('EXIF', exif), chunk('XMP ', xmp)]));
}
/** The chunk names of a WebP (RIFF) file. */
function webpChunks(b) {
  const out = [];
  for (let i = 12; i + 8 <= b.length; ) {
    const tag = b.toString('ascii', i, i + 4);
    const n = b.readUInt32LE(i + 4);
    out.push(tag);
    i += 8 + n + (n & 1);
  }
  return out;
}
const fromDataUrl = (u) => Buffer.from(String(u || '').replace(/^data:[^,]*;base64,/, ''), 'base64');
const NAMES = /\b(gps|wide|soft|small|logo-[a-z]+|logo|icon)\.(jpe?g|png|webp|svg)\b/i;

/* ---------- opening the studio ---------- */
async function openAs(fr, role) {
  await fr.evaluate((id) => window.CVPortal.app.setClient(id, 'console'), FIRM);
  await fr.waitForFunction((id) => !!(window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === id), FIRM);
  await fr.waitForSelector('#demo-role', { state: 'attached' });
  await fr.evaluate((role) => {
    const el = document.getElementById('demo-role');
    if (!Array.from(el.options).some((o) => o.value === role)) throw new Error(`this page has no role ${role}`);
    el.value = role;
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }, role);
  await fr.waitForFunction((role) => window.CVPortal.state.role === role, role);
  if (role === 'investor') return;
  await fr.evaluate(() => (location.hash = 'console-brand'));
  await fr.waitForTimeout(400);
}
async function studio(S, size) {
  const { A, fr } = await X.framedAt(S, size, { page: 'diy.html', freeze: '2026-12-07' });
  await openAs(fr, 'owner');
  await fr.waitForSelector('#view .st-tabs', { timeout: 8000 }).catch(() => {});
  return { A, fr };
}
const tab = async (fr, key) => {
  await T.press(fr, `#view [data-action="studio-tab"][data-section="${key}"]`);
  await fr.waitForTimeout(250);
};
const draftOf = (fr) => fr.evaluate(() => JSON.parse(JSON.stringify(window.CVPortal.state.ws.tenant.draft || null)));
const dget = (fr, p) => fr.evaluate((p) => window.CVPortal.studio.draft.get(p), p);
const live = (fr, p) => fr.evaluate((p) => JSON.parse(JSON.stringify(window.CVPortal.app.getPath(window.CVPortal.state.ws.tenant, p) === undefined ? null : window.CVPortal.app.getPath(window.CVPortal.state.ws.tenant, p))), p);
const textOf = (fr, sel) => fr.evaluate((s) => Array.from(document.querySelectorAll(s)).map((e) => e.innerText.replace(/\s+/g, ' ').trim()).join('\n'), sel);
const has = (fr, sel) => fr.locator(sel).count().then((n) => n > 0);
async function publish(fr) {
  await T.press(fr, '#view [data-action="studio-publish"]');
  await fr.waitForTimeout(300);
}
/** Sets a file on an input (hidden inputs included) and waits until test(draft) holds (or 6 s). */
async function upload(fr, sel, file, until) {
  const list = (Array.isArray(file) ? file : [file]).map((f) => ({ name: path.basename(f), mimeType: mime(f), buffer: fs.readFileSync(f) }));
  await fr.setInputFiles(sel, list);
  if (until) await fr.waitForFunction(until.fn, until.arg, { timeout: 8000 }).catch(() => {});
  await fr.waitForTimeout(250);
}
const mime = (f) => ({ '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' })[path.extname(f).toLowerCase()] || 'application/octet-stream';
const draftHas = (p, prev) => ({ fn: ([p, prev]) => { const v = window.CVPortal.studio.draft.get(p); return !!v && v !== prev; }, arg: [p, prev || null] });
async function common(check, A, fr, label) {
  const v = X.noVendor(await fr.evaluate(() => document.body.innerText));
  check(`${label}: no vendor, model or library name on screen`, v.ok, v.hits.slice(0, 5));
  const shown = await fr.evaluate(() => document.body.innerText + ' ' + Array.from(document.querySelectorAll('[aria-label], [alt], [title]')).map((e) => [e.getAttribute('aria-label'), e.getAttribute('alt'), e.getAttribute('title')].join(' ')).join(' '));
  const m = NAMES.exec(shown);
  check(`${label}: no uploaded file's name on screen (BR-25)`, !m, m && m[0]);
}
async function floorsOf(check, fr, label) {
  await fr.evaluate(() => document.getElementById('demo') && (document.getElementById('demo').style.display = 'none'));
  const fails = await lib19.floors(fr, { allow24: ['input[type="checkbox"]'] });
  await fr.evaluate(() => document.getElementById('demo') && (document.getElementById('demo').style.display = ''));
  check(`${label}: 19-UI-SPEC §15 floors`, fails.length === 0, fails.slice(0, 8));
}
const quiet = (check, A, fr) => T.quiet(check, A, fr);
async function uploadPictures(fr, list) {
  const before = await fr.evaluate(() => (window.CVPortal.state.ws.tenant.pictures || []).length);
  await upload(fr, '#view [data-change="pic-upload"]', list, { fn: (n) => (window.CVPortal.state.ws.tenant.pictures || []).length >= n, arg: before + list.length });
  await fr.waitForTimeout(400);
}

/* ---------- parts ---------- */
const parts = {
  async logo({ check, S }) {
    const F = await files();
    const { A, fr } = await studio(S, 'desktop');
    try {
      const liveLogo = await live(fr, 'logo');
      const panel = '#view #st-assets-logo';
      check('Brand assets has the Logo panel', await has(fr, panel));
      const words = await textOf(fr, panel);
      const want = ['logoFull', 'logoFullHint', 'logoMark', 'logoMarkHint', 'logoDark', 'logoDarkHint', 'logoIcon', 'logoIconHint', 'uploadDark', 'uploadIcon', 'useMark'];
      const miss = want.filter((k) => !copy.has(words, k));
      check("the Logo panel reads §14's Logo words (Full logo, Mark only, Logo for dark backgrounds with Not set..., Browser tab icon, Upload dark logo, Upload icon, No logo file yet? Use a mark)", miss.length === 0, miss);
      check("today's Logo file field, Monogram letters and the white tile stay", /Logo file/.test(words) && /PNG, SVG, JPG or WebP under 400 KB/.test(words) && (await has(fr, '#view #tb-logo[data-change="logo-file"]')) && (await has(fr, '#view [data-bind="tenant:logo.letters"]')) && (await has(fr, '#view [data-bind="tenant:logo.plate"]')));

      // a PNG with a tEXt chunk
      await upload(fr, '#view #tb-logo', F.textPng, draftHas('logo.image'));
      const png = await dget(fr, 'logo.image');
      const pb = fromDataUrl(png);
      check('a 600 px PNG with a tEXt chunk: stored in the draft as a PNG data URL', /^data:image\/png;base64,/.test(png || '') && pb[0] === 0x89 && pb.toString('ascii', 1, 4) === 'PNG', String(png).slice(0, 40));
      check('the stored PNG is 400 KB or less', pb.length > 0 && pb.length <= 400 * 1024, pb.length);
      check('the stored PNG carries no tEXt chunk and none of its text (redrawn on a canvas)', !lib19.hasExif(pb) && pb.indexOf('tEXt') < 0 && pb.indexOf(SECRET) < 0);
      check("the draft's logo.type is 'image'; the live tenant is unchanged", (await dget(fr, 'logo.type')) === 'image' && JSON.stringify(await live(fr, 'logo')) === JSON.stringify(liveLogo));
      check('no warning for a 600 px logo', !copy.has(await textOf(fr, panel), 'lowRes'));
      // SVG kept
      await upload(fr, '#view #tb-logo', F.svg, draftHas('logo.image', png));
      const svg = await dget(fr, 'logo.image');
      check('an SVG is kept as it is (data:image/svg+xml, the same bytes)', /^data:image\/svg\+xml;base64,/.test(svg || '') && fromDataUrl(svg).equals(fs.readFileSync(F.svg)), String(svg).slice(0, 40));
      check('the SVG is shown only through img (never inlined)', await fr.evaluate(() => !document.querySelector('#view #st-assets-logo .as-tile svg path[d^="M20 180"]') && !!document.querySelector('#view #st-assets-logo img[src^="data:image/svg+xml"]')));
      // WebP with EXIF and XMP
      check('the test WebP carries EXIF and XMP chunks', ['VP8X', 'EXIF', 'XMP '].every((c) => webpChunks(fs.readFileSync(F.meta)).indexOf(c) >= 0), webpChunks(fs.readFileSync(F.meta)));
      await upload(fr, '#view #tb-logo', F.meta, draftHas('logo.image', svg));
      const wp = await dget(fr, 'logo.image');
      const wb = fromDataUrl(wp);
      check('a WebP is redrawn and stored as data:image/webp', /^data:image\/webp;base64,/.test(wp || '') && wb.toString('ascii', 0, 4) === 'RIFF' && wb.toString('ascii', 8, 12) === 'WEBP', String(wp).slice(0, 40));
      check('the stored WebP carries no EXIF or XMP chunk and none of their text', webpChunks(wb).every((c) => c !== 'EXIF' && c !== 'XMP ') && wb.indexOf(SECRET) < 0, webpChunks(wb));
      const d1 = await draftOf(fr);
      check('no logo.png is written (O31 not built)', !Object.keys((d1 && d1.fields) || {}).some((k) => /^logo\.png$|^logo$/.test(k)) && !(await fr.evaluate(() => Object.prototype.hasOwnProperty.call(window.CVPortal.studio.draft.applied().logo || {}, 'png'))), Object.keys((d1 && d1.fields) || {}));
      // a 300 px PNG warns
      await upload(fr, '#view #tb-logo', F.narrow, draftHas('logo.image', wp));
      const warn = await textOf(fr, panel);
      check("a 300 px PNG shows §14's Lower resolution sentence (300, 480)", copy.has(warn, 'lowRes') && /This picture is 300 pixels wide/.test(warn) && /A picture 480 pixels wide or more/.test(warn));
      // the final full logo
      const nw = await dget(fr, 'logo.image');
      await upload(fr, '#view #tb-logo', F.textPng, draftHas('logo.image', nw));
      check('a 600 px logo again: the warning is gone', !copy.has(await textOf(fr, panel), 'lowRes'));
      // mark only, icon
      await upload(fr, '#view [data-change="logo-mark-file"]', F.icon, draftHas('logo.markImage'));
      const mk = await dget(fr, 'logo.markImage');
      check('Mark only: stored in the draft (logo.markImage, a PNG data URL)', /^data:image\/png;base64,/.test(mk || ''));
      await upload(fr, '#view [data-change="logo-icon-file"]', F.icon, draftHas('logo.icon'));
      const ic = await dget(fr, 'logo.icon');
      check('Browser tab icon: stored in the draft as a PNG (logo.icon)', /^data:image\/png;base64,/.test(ic || ''));
      // the dark logo
      check("before a dark logo the tile reads §14's \"Not set. Made from your mark until you upload one.\"", copy.has(await textOf(fr, panel), 'logoDarkHint'));
      await upload(fr, '#view [data-change="logo-dark-file"]', F.black, draftHas('logo.darkImage'));
      await fr.waitForFunction(() => /hard to see on a dark background/.test(document.querySelector('#view #st-assets-logo').innerText), null, { timeout: 5000 }).catch(() => {});
      const dk = await textOf(fr, panel);
      check("a near-black dark logo shows §14's Dark logo hint", copy.has(dk, 'darkLogoHint'), dk.slice(0, 600));
      check('the dark logo is in the draft and "Not set" is gone', /^data:image\/png;base64,/.test((await dget(fr, 'logo.darkImage')) || '') && !copy.has(dk, 'logoDarkHint'));
      const blackUrl = await dget(fr, 'logo.darkImage');
      await upload(fr, '#view [data-change="logo-dark-file"]', F.light, draftHas('logo.darkImage', blackUrl));
      await fr.waitForTimeout(500);
      check('a light dark logo shows no hint', !copy.has(await textOf(fr, panel), 'darkLogoHint'));
      const ratio = await fr.evaluate(
        (u) =>
          new Promise((ok) => {
            const im = new Image();
            im.onload = () => {
              const c = document.createElement('canvas');
              c.width = im.naturalWidth;
              c.height = im.naturalHeight;
              const g = c.getContext('2d');
              g.drawImage(im, 0, 0);
              const B = window.CVPortal.brand;
              ok(B.logoContrast(g.getImageData(0, 0, c.width, c.height).data, B.derive(window.CVPortal.studio.draft.applied(), { diy: true }).light.band));
            };
            im.src = u;
          }),
        blackUrl
      );
      check('(the near-black logo measures below 3:1 on the band through NS.brand.logoContrast)', typeof ratio === 'number' && ratio < 3, ratio);
      // the marks
      const marks = await fr.evaluate(() => {
        const root = getComputedStyle(document.documentElement).getPropertyValue('--font-body').trim();
        const fs = Array.from(document.querySelectorAll('#view #st-assets-logo [data-action="mark"]:not([data-mark="image"])'));
        const legend = Array.from(document.querySelectorAll('#view #st-assets-logo legend')).map((l) => l.textContent.trim());
        return { n: fs.length, root, legend, faces: fs.map((b) => getComputedStyle(b.querySelector('span')).fontFamily), names: fs.map((b) => b.textContent.trim()) };
      });
      const norm = (f) => f.replace(/["']/g, '').replace(/\s*,\s*/g, ',').trim();
      check('24 marks under "No logo file yet? Use a mark"', marks.n === 24 && marks.legend.indexOf(copy.useMark) >= 0, [marks.n, marks.legend]);
      check("each mark's name is set in the firm's body face (computed font-family equals --font-body)", marks.root && marks.faces.every((f) => norm(f) === norm(marks.root)), [marks.root, marks.faces[0]]);
      // Publish, then the investor
      await publish(fr);
      const pub = await live(fr, 'logo');
      check('after Publish the tenant holds every logo file', pub.image && pub.markImage && pub.darkImage && pub.icon && pub.type === 'image' && !Object.prototype.hasOwnProperty.call(pub, 'png'), Object.keys(pub || {}));
      await openAs(fr, 'investor');
      await fr.evaluate(() => (location.hash = 'overview'));
      await fr.waitForTimeout(500);
      const inv = await fr.evaluate(() => {
        const NS = window.CVPortal;
        const t = NS.state.ws.tenant;
        const look = NS.brand.lookOf(t);
        const full = document.querySelector('.ip-lock-full img');
        const icon = document.querySelector('link[rel="icon"]');
        return { nav: look.nav, full: full ? full.getAttribute('src') : '', dark: t.logo.darkImage, icon: icon ? icon.getAttribute('href') : '', want: t.logo.icon };
      });
      check('the investor header is graphite and draws the dark logo', inv.nav === 'graphite' && !!inv.full && inv.full === inv.dark, [inv.nav, String(inv.full).slice(0, 40)]);
      check('link[rel=icon] is the uploaded icon', !!inv.icon && inv.icon === inv.want, String(inv.icon).slice(0, 40));
      const phone = await fr.evaluate(() => {
        const NS = window.CVPortal;
        const t = NS.state.ws.tenant;
        t.theme = Object.assign({}, t.theme, { nav: 'light' });
        NS.app.applyTenant();
        NS.app.render();
        const c = document.querySelector('.ip-lock-compact img');
        return { src: c ? c.getAttribute('src') : '', mark: t.logo.markImage };
      });
      check('under a White header the compact (phone bar) lockup draws the mark', !!phone.src && phone.src === phone.mark, String(phone.src).slice(0, 40));
      await common(check, A, fr, 'logo');
      await quiet(check, A, fr);
    } finally {
      await A.context.close();
    }
  },

  async color({ check, S }) {
    const F = await files();
    const { A, fr } = await studio(S, 'desktop');
    try {
      const liveColors = await live(fr, 'colors');
      const words = await textOf(fr, '#view #st-assets-color');
      check('the Color panel reads "Checked for contrast as you type" and "Suggest colors from my logo"', copy.has(words, 'contrastAsYouType') && copy.has(words, 'suggestColors'));
      const presets = await fr.evaluate(() => Array.from(document.querySelectorAll('#view #st-assets-color [data-action="preset"]')).map((b) => [b.getAttribute('data-p'), b.getAttribute('data-a')]));
      check(`the ${PRESETS} presets`, presets.length === PRESETS, presets.length);
      const bad = [];
      for (let i = 0; i < presets.length; i++) {
        await T.press(fr, `#view #st-assets-color [data-action="preset"] >> nth=${i}`);
        await fr.waitForTimeout(120);
        const d = { p: await dget(fr, 'colors.primary'), a: await dget(fr, 'colors.accent') };
        const same = (x, y) => String(x || '').toUpperCase() === String(y || '').toUpperCase();
        if (!same(d.p, presets[i][0]) || !same(d.a, presets[i][1])) bad.push(`${presets[i].join('/')}: draft ${d.p}/${d.a}`);
      }
      check('each preset writes its pair to the draft', bad.length === 0, bad);
      check('the live colors are unchanged', JSON.stringify(await live(fr, 'colors')) === JSON.stringify(liveColors));
      // typing a garish primary
      await fr.fill('#view #tb-color-primary', '');
      await fr.type('#view #tb-color-primary', '#FF00FF', { delay: 30 });
      await fr.waitForTimeout(300);
      const rep = await fr.evaluate(() => Array.from(document.querySelectorAll('#view #tb-report li')).map((li) => Array.from(li.children).map((c) => c.textContent.trim())));
      check('typing #FF00FF: the draft holds it', String(await dget(fr, 'colors.primary')).toUpperCase() === '#FF00FF');
      check("the report keeps today's five rows and labels", JSON.stringify(rep.map((r) => r[0])) === JSON.stringify(REPORT_LABELS), rep.map((r) => r[0]));
      check('every row at 4.5:1 or more, Pass or Adjusted (the guard)', rep.length === 5 && rep.every((r) => parseFloat(r[1]) >= 4.5 && (r[2] === 'Pass' || r[2] === 'Adjusted')), rep);
      // suggestions
      const guard = () =>
        fr.evaluate(() => {
          const B = window.CVPortal.brand;
          const d = window.CVPortal.studio.draft;
          const p = d.get('colors.primary');
          const a = d.get('colors.accent');
          const x = B.derive({ colors: { primary: p, accent: a } }, { diy: true });
          return { p, a, ok: x.report.every((r) => (r.ratio != null ? r.ratio >= r.target : r.delta >= r.target)) && B.contrast('#FFFFFF', x.light['brand-fill']) >= 4.5 };
        });
      const prevImg = await dget(fr, 'logo.image');
      await upload(fr, '#view #tb-logo', F.two, draftHas('logo.image', prevImg));
      const before = await guard();
      await T.press(fr, '#view [data-action="logo-suggest"]');
      await fr.waitForFunction((b) => window.CVPortal.studio.draft.get('colors.primary') !== b, before.p, { timeout: 5000 }).catch(() => {});
      const two = await guard();
      check('Suggest colors from my logo (two colours): writes a new pair', two.p !== before.p || two.a !== before.a, [before, two]);
      check('the suggested pair passes the guard (every report row, white on the fill)', two.ok, two);
      const img2 = await dget(fr, 'logo.image');
      await upload(fr, '#view #tb-logo', F.grey, draftHas('logo.image', img2));
      const g0 = await guard();
      await T.press(fr, '#view [data-action="logo-suggest"]');
      await fr.waitForTimeout(800);
      const g1 = await guard();
      check('on a grey-only logo it writes nothing', g0.p === g1.p && g0.a === g1.a, [g0, g1]);
      await common(check, A, fr, 'color');
      await quiet(check, A, fr);
    } finally {
      await A.context.close();
    }
  },

  async pictures({ check, S }) {
    const F = await files();
    const { A, fr } = await studio(S, 'desktop');
    try {
      const panel = '#view #st-assets-pictures';
      const w0 = await textOf(fr, panel);
      check("the Pictures panel reads §14's Pictures line and upload rules", copy.has(w0, 'picturesSub') && copy.has(w0, 'picturesRules'));
      check("with no pictures, §14's empty state", copy.has(w0, 'emptyLibrary'));
      await uploadPictures(fr, [F.gps, F.wide, F.soft]);
      const grid = await fr.evaluate(() => ({ n: document.querySelectorAll('#view #st-assets-pictures [data-action="pic-edit"]').length, recs: (window.CVPortal.state.ws.tenant.pictures || []).map((p) => ({ id: p.id, w: p.w })) }));
      check('three pictures uploaded at once: in the library and the grid', grid.recs.length === 3 && grid.n === 3, grid);
      check('the empty state is gone', !copy.has(await textOf(fr, panel), 'emptyLibrary'));
      await upload(fr, '#view [data-change="pic-upload"]', F.small);
      await fr.waitForTimeout(500);
      const e1 = await textOf(fr, panel);
      check("a 700 px picture is refused with §14's too-small error (700, 800)", copy.has(e1, 'errTooSmall') && /This picture is 700 pixels wide\. Choose one at least 800 pixels wide\./.test(e1), e1.slice(0, 400));
      // the editor of the first picture (gps.jpg: 2600 wide, stored 1600)
      const ids = grid.recs.map((r) => r.id);
      await T.press(fr, `#view [data-action="pic-edit"][data-id="${ids[0]}"]`);
      await fr.waitForTimeout(300);
      const ed = await textOf(fr, panel);
      check("the editor: Describe this picture, its hint, '0 of 150'", copy.has(ed, 'describe') && copy.has(ed, 'describeHint') && /\b0 of 150\b/.test(ed));
      check('the editor: Decorative picture, the focal hint, Place it in Pages', copy.has(ed, 'decorative') && copy.has(ed, 'focalHint') && copy.has(ed, 'placeInPages'));
      check('the three crops: Desktop, 21:9; Phone, 4:3; Brand preview, 3:2', ['cropDesktop', 'cropPhone', 'cropBrand'].every((k) => copy.has(ed, k)));
      await fr.fill('#view [data-input="pic-alt"]', 'The Ashwell building in Denver');
      await fr.waitForTimeout(250);
      const alt = await fr.evaluate((id) => ({ d: (window.CVPortal.studio.draft.get('pictures') || []).find((p) => p.id === id), l: (window.CVPortal.state.ws.tenant.pictures || []).find((p) => p.id === id), n: document.querySelector('#view #st-assets-pictures .as-count').textContent.trim() }), ids[0]);
      check("the alt goes to the draft, the counter reads '30 of 150', the live record unchanged", alt.d && alt.d.alt === 'The Ashwell building in Denver' && alt.n === '30 of 150' && alt.l.alt === '', alt);
      check('the alt field holds 150 characters at most', (await fr.getAttribute('#view [data-input="pic-alt"]', 'maxlength')) === '150');
      await T.press(fr, '#view [data-change="pic-decorative"]');
      await fr.waitForTimeout(250);
      check('Decorative picture goes to the draft', await fr.evaluate((id) => (window.CVPortal.studio.draft.get('pictures') || []).find((p) => p.id === id).decorative === true, ids[0]));
      // the focal point
      const hb = await fr.locator('#view .as-focal').boundingBox();
      check('the focal handle is 44x44', hb && Math.round(hb.width) === 44 && Math.round(hb.height) === 44, hb);
      const st = await fr.locator('#view .as-stage').boundingBox();
      await A.page.mouse.click(0, 0).catch(() => {});
      const frameBox = await A.page.locator('#art').boundingBox();
      await A.page.mouse.click(frameBox.x + st.x + st.width * 0.25, frameBox.y + st.y + st.height * 0.75);
      await fr.waitForTimeout(300);
      const fo = () =>
        fr.evaluate((id) => {
          const p = (window.CVPortal.studio.draft.get('pictures') || []).find((x) => x.id === id) || {};
          const say = document.querySelector('#view .as-focal-say');
          const h = document.querySelector('#view .as-focal');
          return { f: p.focal, say: say ? say.textContent.trim() : '', label: h ? h.getAttribute('aria-label') : '', crops: Array.from(document.querySelectorAll('#view .as-crops img')).map((i) => i.style.objectPosition) };
        }, ids[0]);
      const f1 = await fo();
      check('a click at 25% across and 75% down sets the focal point there', f1.f && Math.abs(f1.f.x - 25) <= 1 && Math.abs(f1.f.y - 75) <= 1, f1.f);
      await fr.focus('#view .as-focal');
      await fr.press('#view .as-focal', 'ArrowRight');
      await fr.press('#view .as-focal', 'Shift+ArrowDown');
      await fr.waitForTimeout(300);
      const f2 = await fo();
      const want = { x: f1.f.x + 1, y: Math.min(100, f1.f.y + 10) };
      check('ArrowRight moves it 1% across, Shift+ArrowDown 10% down', f2.f && f2.f.x === want.x && f2.f.y === want.y, [f1.f, f2.f]);
      check("the live text reads §14's focal sentence with the values", f2.say === `Focal point, ${want.x}% across and ${want.y}% down. Arrow keys move it.` && copy.has(f2.say, 'focalValue') && f2.label === f2.say, [f2.say, f2.label]);
      check('the three crops follow the focal point', f2.crops.length === 3 && f2.crops.every((c) => c === `${want.x}% ${want.y}%`), f2.crops);
      check('the handle keeps focus after the keys', await fr.evaluate(() => document.activeElement && document.activeElement.classList.contains('as-focal')));
      // soft.jpg: lower resolution
      await T.press(fr, `#view [data-action="pic-edit"][data-id="${ids[2]}"]`);
      await fr.waitForTimeout(300);
      const lw = await textOf(fr, panel);
      check("soft.jpg (1300 px) shows §14's Lower resolution sentence (1300, 1600)", copy.has(lw, 'lowRes') && /This picture is 1300 pixels wide/.test(lw) && /A picture 1600 pixels wide or more/.test(lw));
      // remove a picture used in a draft hero
      await fr.evaluate((id) => {
        const NS = window.CVPortal;
        NS.studio.draft.set('pages.home', { page: 'home', blocks: [{ id: 'b-hero', type: 'hero', picture: id }] });
        NS.app.render();
      }, ids[1]);
      await T.press(fr, `#view [data-action="pic-edit"][data-id="${ids[1]}"]`);
      await fr.waitForTimeout(250);
      await T.press(fr, '#view [data-action="pic-remove"]');
      await fr.waitForSelector('#dlg[open]', { timeout: 3000 }).catch(() => {});
      const dlg = await fr.evaluate(() => ({ open: !!document.getElementById('dlg').open, text: document.getElementById('dlg').innerText.replace(/\s+/g, ' ').trim(), buttons: Array.from(document.querySelectorAll('#dlg button')).map((b) => b.textContent.trim()) }));
      check("removing a picture used in a draft hero asks §14's question with 1 place", dlg.open && /This picture is used in 1 place\. Removing it removes it from those places when you publish\./.test(dlg.text) && dlg.buttons.indexOf('Remove picture') >= 0 && dlg.buttons.indexOf('Keep picture') >= 0, dlg);
      await T.press(fr, '#dlg button:has-text("Keep picture")');
      await fr.waitForTimeout(250);
      check('Keep picture keeps it', await fr.evaluate((id) => !document.getElementById('dlg').open && (window.CVPortal.state.ws.tenant.pictures || []).some((p) => p.id === id), ids[1]));
      await T.press(fr, '#view [data-action="pic-remove"]');
      await fr.waitForSelector('#dlg[open]', { timeout: 3000 }).catch(() => {});
      await T.press(fr, '#dlg [data-action="pic-remove-yes"]');
      await fr.waitForTimeout(500);
      const gone = await fr.evaluate((id) => ({ lib: (window.CVPortal.state.ws.tenant.pictures || []).some((p) => p.id === id), draftLib: (window.CVPortal.studio.draft.get('pictures') || []).some((p) => p.id === id), page: JSON.stringify(window.CVPortal.studio.draft.get('pages.home')).indexOf(id) >= 0 }), ids[1]);
      check('Remove picture removes it from the library and the draft page no longer names it', !gone.lib && !gone.draftLib && !gone.page, gone);
      // an unused picture goes at once
      await T.press(fr, `#view [data-action="pic-edit"][data-id="${ids[2]}"]`);
      await fr.waitForTimeout(250);
      await T.press(fr, '#view [data-action="pic-remove"]');
      await fr.waitForTimeout(500);
      check('an unused picture is removed at once (no dialog)', await fr.evaluate((id) => !document.getElementById('dlg').open && !(window.CVPortal.state.ws.tenant.pictures || []).some((p) => p.id === id), ids[2]));
      await common(check, A, fr, 'pictures');
      await quiet(check, A, fr);
    } finally {
      await A.context.close();
    }
  },

  async chooser({ check, S }) {
    const F = await files();
    const { A, fr } = await studio(S, 'desktop');
    try {
      await fr.evaluate(() => {
        window.__pick = { done: false, v: null };
        window.CVPortal.studio.choosePicture({ slot: 'picture' }).then((v) => (window.__pick = { done: true, v }));
      });
      await fr.waitForSelector('#dlg[open]', { timeout: 3000 }).catch(() => {});
      const d0 = await fr.evaluate(() => ({ open: !!document.getElementById('dlg').open, text: document.getElementById('dlg').innerText.replace(/\s+/g, ' ').trim() }));
      check('choosePicture opens "Choose from your pictures" as a dialog, with the empty state', d0.open && d0.text.indexOf(copy.chooseFromPictures) >= 0 && copy.has(d0.text, 'emptyLibrary'), d0.text.slice(0, 300));
      await upload(fr, '#dlg [data-change="pic-upload"]', F.wide, { fn: () => (window.CVPortal.state.ws.tenant.pictures || []).length >= 1, arg: null });
      await fr.waitForTimeout(400);
      const id = await fr.evaluate(() => ((window.CVPortal.state.ws.tenant.pictures || [])[0] || {}).id);
      check('a picture uploaded inside the dialog appears in it', !!id && (await has(fr, `#dlg [data-action="pic-pick"][data-id="${id}"]`)) && (await fr.evaluate(() => !window.__pick.done)));
      await T.press(fr, `#dlg [data-action="pic-pick"][data-id="${id}"]`);
      await fr.waitForFunction(() => window.__pick.done, null, { timeout: 3000 }).catch(() => {});
      const r1 = await fr.evaluate(() => ({ pick: window.__pick, open: !!document.getElementById('dlg').open }));
      check('choosing it resolves its id and closes the dialog', r1.pick.done && r1.pick.v === id && !r1.open, r1);
      await fr.evaluate(() => {
        window.__pick = { done: false, v: null };
        window.CVPortal.studio.choosePicture({ slot: 'picture' }).then((v) => (window.__pick = { done: true, v }));
      });
      await fr.waitForSelector('#dlg[open]', { timeout: 3000 }).catch(() => {});
      await T.press(fr, '#dlg [data-action="close-dialog"]');
      await fr.waitForFunction(() => window.__pick.done, null, { timeout: 3000 }).catch(() => {});
      const r2 = await fr.evaluate(() => window.__pick);
      check("closed without a choice it resolves ''", r2.done && r2.v === '', r2);
      await fr.evaluate((id) => {
        window.__fe = false;
        window.CVPortal.studio.focalEditor(id).then(() => (window.__fe = true));
      }, id);
      await fr.waitForSelector('#dlg[open]', { timeout: 3000 }).catch(() => {});
      const fe = await fr.evaluate(() => ({ open: !!document.getElementById('dlg').open, handle: !!document.querySelector('#dlg .as-focal'), text: document.getElementById('dlg').innerText.replace(/\s+/g, ' ').trim() }));
      check("focalEditor(id) opens that picture's editor as a dialog (focal handle, Describe this picture)", fe.open && fe.handle && copy.has(fe.text, 'describe'), fe.text.slice(0, 200));
      await fr.focus('#dlg .as-focal');
      await fr.press('#dlg .as-focal', 'ArrowLeft');
      await fr.waitForTimeout(200);
      check('a change in the dialog editor goes to the draft', await fr.evaluate((id) => ((window.CVPortal.studio.draft.get('pictures') || []).find((p) => p.id === id) || {}).focal.x === 49, id));
      await T.press(fr, '#dlg [data-action="close-dialog"]');
      await fr.waitForFunction(() => window.__fe, null, { timeout: 3000 }).catch(() => {});
      check('focalEditor resolves when its dialog closes', await fr.evaluate(() => window.__fe === true && !document.getElementById('dlg').open));
      await common(check, A, fr, 'chooser');
      await quiet(check, A, fr);
    } finally {
      await A.context.close();
    }
  },

  async 'hero-hint'({ check, S }) {
    const { A, fr } = await studio(S, 'desktop');
    try {
      const all = [];
      for (const k of ['assets', 'theme', 'pages', 'preview']) {
        await tab(fr, k);
        all.push({ k, text: await fr.evaluate(() => document.getElementById('view').innerText), hero: await has(fr, '#view [data-change="hero-file"], #view [data-action="hero-remove"]') });
      }
      const pics = await textOf(fr, '#view #st-assets-pictures').catch(() => '');
      await tab(fr, 'assets');
      const inPics = await textOf(fr, '#view #st-assets-pictures');
      check("§14's corrected Hero hint is in Brand assets › Pictures", inPics.indexOf(copy.heroHint) >= 0, inPics.slice(0, 400) || pics);
      check("today's sentence is on no section of Portal and brand", all.every((s) => s.text.indexOf(OLD_HERO) < 0 && !/A wide photo across the top of each investor’s home page/.test(s.text)), all.filter((s) => s.text.indexOf(OLD_HERO) >= 0).map((s) => s.k));
      check("today's hero controls are on no section", all.every((s) => !s.hero), all.filter((s) => s.hero).map((s) => s.k));
      await common(check, A, fr, 'hero-hint');
      await quiet(check, A, fr);
    } finally {
      await A.context.close();
    }
  },

  async floors({ check, S }) {
    const F = await files();
    for (const size of ['phone', 'desktop']) {
      const { A, fr } = await studio(S, size);
      try {
        await floorsOf(check, fr, `${size} Brand assets, no pictures`);
        await uploadPictures(fr, [F.soft]);
        const id = await fr.evaluate(() => ((window.CVPortal.state.ws.tenant.pictures || [])[0] || {}).id);
        await T.press(fr, `#view [data-action="pic-edit"][data-id="${id}"]`);
        await fr.waitForTimeout(300);
        await floorsOf(check, fr, `${size} Brand assets, a picture in the editor`);
        await fr.evaluate(() => {
          window.CVPortal.studio.choosePicture({ slot: 'picture' });
        });
        await fr.waitForSelector('#dlg[open]', { timeout: 3000 }).catch(() => {});
        const dl = await fr.evaluate(() => Array.from(document.querySelectorAll('#dlg button, #dlg input, #dlg label.cs-upload')).filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && !e.classList.contains('sr-only')).map((e) => { const r = e.getBoundingClientRect(); return { t: (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 30), w: Math.round(r.width), h: Math.round(r.height) }; }));
        const small = size === 'phone' ? dl.filter((x) => x.w < 44 || x.h < 44) : [];
        check(`${size} the chooser dialog: every control 44px on the phone`, small.length === 0, small);
        await T.press(fr, '#dlg [data-action="close-dialog"]');
        await common(check, A, fr, `floors ${size}`);
        await quiet(check, A, fr);
      } finally {
        await A.context.close();
      }
    }
  },

  async draft({ check, S }) {
    const F = await files();
    const { A, fr } = await studio(S, 'desktop');
    try {
      const snap = () => fr.evaluate(() => { const t = window.CVPortal.state.ws.tenant; return JSON.stringify({ logo: t.logo, colors: t.colors, pictures: (t.pictures || []).map((p) => ({ id: p.id, alt: p.alt, decorative: p.decorative, focal: p.focal })) }); });
      await uploadPictures(fr, [F.wide]);
      const id = await fr.evaluate(() => ((window.CVPortal.state.ws.tenant.pictures || [])[0] || {}).id);
      const before = await snap();
      await fr.fill('#view #tb-logo-letters', 'QZ');
      await fr.waitForTimeout(150);
      await T.press(fr, '#view #tb-logo-plate');
      await T.press(fr, '#view [data-action="mark"][data-mark="tower"]');
      // a preset whose primary is not the firm's own (a value equal to the published one leaves the draft)
      const nth = await fr.evaluate(() => Array.from(document.querySelectorAll('#view [data-action="preset"]')).findIndex((b) => b.getAttribute('data-p').toUpperCase() !== String(window.CVPortal.state.ws.tenant.colors.primary).toUpperCase()));
      await T.press(fr, `#view [data-action="preset"] >> nth=${nth}`);
      await fr.fill('#view #tb-color-accent', '#2E5E8C');
      await fr.waitForTimeout(150);
      const img0 = await dget(fr, 'logo.image');
      await upload(fr, '#view #tb-logo', F.textPng, draftHas('logo.image', img0));
      await upload(fr, '#view [data-change="logo-mark-file"]', F.icon, draftHas('logo.markImage'));
      await upload(fr, '#view [data-change="logo-dark-file"]', F.light, draftHas('logo.darkImage'));
      await upload(fr, '#view [data-change="logo-icon-file"]', F.icon, draftHas('logo.icon'));
      await T.press(fr, `#view [data-action="pic-edit"][data-id="${id}"]`);
      await fr.waitForTimeout(250);
      await fr.fill('#view [data-input="pic-alt"]', 'Front of the building');
      await T.press(fr, '#view [data-change="pic-decorative"]');
      await fr.focus('#view .as-focal');
      await fr.press('#view .as-focal', 'ArrowUp');
      await fr.waitForTimeout(250);
      const d = await draftOf(fr);
      const keys = Object.keys((d && d.fields) || {}).sort();
      const wantKeys = ['colors.accent', 'colors.primary', 'logo.darkImage', 'logo.icon', 'logo.image', 'logo.letters', 'logo.markImage', 'logo.plate', 'logo.type', 'pictures'].sort();
      check('every change is in tenant.draft (letters, tile, mark, preset, typed colour, four logo files, the picture)', JSON.stringify(keys) === JSON.stringify(wantKeys), keys);
      const pic = ((d && d.fields && d.fields.pictures) || []).find((p) => p.id === id) || {};
      check("the picture's alt, decorative and focal point are in the draft", pic.alt === 'Front of the building' && pic.decorative === true && pic.focal && pic.focal.y === 49, pic);
      check('the live tenant is unchanged', (await snap()) === before);
      const bar = await fr.evaluate(() => document.querySelector('#view .st-draft-text').textContent.replace(/\s+/g, ' ').trim());
      check('the bar counts the changes', bar === `${keys.length} ${keys.length === 1 ? 'change' : 'changes'} not yet published. Investors see the published portal until you publish.`, bar);
      await T.press(fr, '#view [data-action="studio-discard"]');
      await fr.waitForSelector('#dlg[open]');
      await T.press(fr, '#dlg [data-action="studio-discard-yes"]');
      await fr.waitForTimeout(300);
      check('Discard changes: no draft, the tenant as before', !(await draftOf(fr)) && (await snap()) === before);
      await common(check, A, fr, 'draft');
      await quiet(check, A, fr);
    } finally {
      await A.context.close();
    }
  }
};

X.notePhone();
L.runParts(parts, { name: 'ASSETS19', unit: 'parts', flag: '--only', browser: true });
