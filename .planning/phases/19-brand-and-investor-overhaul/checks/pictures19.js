// gate: browser
// last "PICTURES19: PASS (parts run: 6)"
// Plan 19-08 (BR-07, BR-08, BR-25, BR-24): the browser half of the sponsor's pictures, assets/js/pictures.js (NS.pictures).
// Pictures are the generated files of lib19.pictures (nothing from the internet). The preview parts open diy.html in
// lib18.framedAt (the sandboxed frame that refuses every connection), the Kestrel Bay sample as the Owner, at 1280; the
// served part runs portal.html behind the integration server (phase 15's lib15.servedPortal: server/index.mjs with
// SERVE_PORTAL=1, people signed up and signed in through the server's own routes). WebKit is not run (the NOTE line).
// Parts:
//   accept   gps.jpg (Exif with GPS and Software "CameraKit 9"), wide.png and webp.webp accepted as 'cover': each stored
//            through NS.ops.files in IndexedDB 'cvp-documents' as bytes (not a Blob), as JPEG with the long edge
//            min(2400, the original's) plus an 800 px rendition; both ids are 'pic-' + the first 16 hex of the stored
//            bytes' sha256; lib19.hasExif false on both and no 'CameraKit' bytes; the record holds exactly the contract's
//            fields (plus smallBytes, which the plan's firm total reads) and no file name or data URL; tenant JSON grows
//            by under 1 KB a picture; the records are still there after a reload (saved through the app's save); in the
//            preview img(id) has data-pic, the alt, width and height, object-position from the focal point, sizes,
//            loading=lazy (none with eager), and hydrate(root) gives it blob: src and a srcset of the two renditions;
//            img('hero') draws tenant.home.hero; no file name, Exif field or vendor word in any markup
//   refuse   huge.jpg (20 MB + 1 byte), notimage.jpg, logo.svg, heic.heic (Chromium cannot decode it) and small.jpg as
//            'cover' each refused with its 19-UI-SPEC §14 sentence exactly; a firm at 99.9 MB of pictures refuses the
//            next with 'Error, storage full'; no refused file adds a record or a stored file
//   quality  soft.jpg (1300 px) as 'cover' gives quality { low: 1300, rec: 2400 }, so the Lower resolution sentence with
//            1300 and 2400; as 'gallery' 1300 and 1600; a 2400 px picture as 'cover' and soft.jpg as 'team' give null
//   served   the Owner of a served firm uploads gps.jpg: the file reaches the server's store (same sha256 id, read back
//            through GET /v1/workspace/pictures/<id> as image/jpeg), IndexedDB holds no file and the upload carries no
//            file name; an investor of the firm signed in on the served portal loads img(id) by its URL
//            (/v1/workspace/pictures/<id>, srcset with the 800 px rendition; the file it serves is 2400 px wide); hydrate on a root
//            holding an img of the stored id and one of a missing id ('pic-' + 16 zeros) resolves, the stored one has
//            its src, the missing one none, with no script error; no request leaves the portal's origin
//   usedIn   a picture placed in a draft Home hero, an offering and the sign-in field: usedIn lists the three; another
//            placed on a published page, a team member, the email header and a notice: usedIn lists those four; an
//            unused picture: none
//   remove   remove(id) deletes both stored files and the record (saved), and the other pictures stay
//   NODE_PATH=$(npm root -g) node pictures19.js [--only accept,refuse,quality,served,usedIn,remove]
// The last line is "PICTURES19: PASS (parts run: N)" or "PICTURES19: FAIL (parts run: N) - <failed parts>".
process.env.GATE_FRESH = '1'; // every part runs each time
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const Y = require('./lib19.js');

const X = Y.X;
const L = X.L;
const T = X.T;
const ROOT = X.ROOT;
const MB = 1024 * 1024;
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const idOf = (b) => `pic-${sha(b).slice(0, 16)}`;
const FIELDS = ['added', 'alt', 'bytes', 'decorative', 'focal', 'h', 'id', 'kind', 'small', 'smallBytes', 'type', 'w'];
const SIZES = '(max-width: 900px) 100vw, 1160px';
const MISSING = 'pic-' + '0'.repeat(16);
const fill = (key, v) => Y.copy.TEMPLATES[key].replace(/\*\*/g, '').replace(/\{(\w+)\}/g, (m, k) => String(v[k]));

let files = null;
async function pics() {
  if (!files) files = await Y.pictures(fs.mkdtempSync(path.join(os.tmpdir(), 'p19-08-pics-')));
  return files;
}

/** The frame of the host page (again, after a reload), the portal started. */
async function frameAgain(A) {
  const fr = await (await A.page.waitForSelector('#art')).contentFrame();
  await fr.waitForSelector('#app');
  await fr.waitForFunction(() => !!(window.CVPortal && window.CVPortal.app && window.CVPortal.state));
  fr.p10 = { size: A.p10.size, A };
  return fr;
}
async function preview(S) {
  const { A, fr } = await X.framedAt(S, 'desktop', { page: 'diy.html' });
  await T.sample(fr, { role: 'owner' });
  return { A, fr };
}

/** NS.pictures.accept(file, slot) in the page with the file chosen through a file input. */
async function acceptIn(fr, file, slot) {
  await fr.evaluate(() => {
    let i = document.getElementById('p19-file');
    if (!i) {
      i = document.createElement('input');
      i.type = 'file';
      i.id = 'p19-file';
      i.hidden = true;
      document.body.appendChild(i);
    }
  });
  await fr.setInputFiles('#p19-file', file);
  return fr.evaluate(async (slot) => {
    const NS = window.CVPortal;
    const t = NS.state.ws.tenant;
    const f = document.getElementById('p19-file').files[0];
    const before = JSON.stringify(t).length;
    const n = (t.pictures || []).length;
    const keys = async () => {
      const d = await new Promise((ok) => {
        const r = indexedDB.open('cvp-documents', 1); // as operations.js opens it (a first open makes its store)
        r.onupgradeneeded = () => r.result.createObjectStore('files');
        r.onsuccess = () => ok(r.result);
        r.onerror = () => ok(null);
      });
      if (!d || !d.objectStoreNames.contains('files')) return 0;
      const c = await new Promise((ok) => {
        const q = d.transaction('files', 'readonly').objectStore('files').count();
        q.onsuccess = () => ok(q.result);
        q.onerror = () => ok(-1);
      });
      d.close();
      return c;
    };
    const k0 = await keys();
    const out = { ok: false, msg: '', rec: null };
    try {
      if (!NS.pictures || typeof NS.pictures.accept !== 'function') throw new Error('NS.pictures.accept is not there');
      out.rec = await NS.pictures.accept(f, slot);
      out.ok = true;
    } catch (e) {
      out.msg = String((e && e.message) || e);
    }
    const t2 = NS.state.ws.tenant;
    out.grow = JSON.stringify(t2).length - before;
    out.added = (t2.pictures || []).length - n;
    out.stored = (await keys()) - k0;
    return out;
  }, slot);
}

/** A file as IndexedDB 'cvp-documents' keeps it: { asBytes, type, b64, w, h } or null. */
const stored = (fr, id) =>
  fr.evaluate(async (id) => {
    const d = await new Promise((ok) => {
      const r = indexedDB.open('cvp-documents', 1); // as operations.js opens it (a first open makes its store)
      r.onupgradeneeded = () => r.result.createObjectStore('files');
      r.onsuccess = () => ok(r.result);
      r.onerror = () => ok(null);
    });
    if (!d || !d.objectStoreNames.contains('files')) return null;
    const v = await new Promise((ok) => {
      const q = d.transaction('files', 'readonly').objectStore('files').get(id);
      q.onsuccess = () => ok(q.result);
      q.onerror = () => ok(null);
    });
    d.close();
    if (!v) return null;
    const asBytes = !(v instanceof Blob) && v.bytes instanceof ArrayBuffer;
    const blob = v instanceof Blob ? v : new Blob([v.bytes], { type: v.type });
    const u = new Uint8Array(await blob.arrayBuffer());
    let s = '';
    for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
    const bm = await createImageBitmap(blob).catch(() => null);
    return { asBytes, type: blob.type, b64: btoa(s), w: bm ? bm.width : 0, h: bm ? bm.height : 0 };
  }, id);

/** Markup checks shared by the preview and the served parts (BR-25). */
function clean(check, label, html) {
  const hits = ['gps', 'wide.png', 'webp.webp', '.jpg', 'CameraKit', 'Exif', 'GPS'].filter((w) => html.indexOf(w) >= 0);
  const v = X.noVendor(html);
  check(`${label}: no file name, Exif field or vendor word in the markup`, hits.length === 0 && v.ok, hits.concat(v.hits));
}

const parts = {
  async accept({ check, S }) {
    const P = await pics();
    let { A, fr } = await preview(S);
    try {
      const want = [
        ['gps', P.gps, 2600, 1700],
        ['wide', P.wide, 2400, 1000],
        ['webp', P.webp, 1800, 1200]
      ];
      const recs = [];
      for (const [name, file, w0, h0] of want) {
        const r = await acceptIn(fr, file, 'cover');
        check(`${name}: accepted as cover`, r.ok && !!r.rec, r.msg);
        if (!r.ok || !r.rec) continue;
        const rec = r.rec;
        recs.push(rec);
        const long = Math.min(2400, Math.max(w0, h0));
        const big = await stored(fr, rec.id);
        const small = rec.small ? await stored(fr, rec.small) : null;
        check(`${name}: both renditions are kept in IndexedDB as bytes, not Blobs`, !!big && !!small && big.asBytes && small.asBytes, { big: !!big, small: !!small });
        if (!big || !small) continue;
        const bb = Buffer.from(big.b64, 'base64');
        const sb = Buffer.from(small.b64, 'base64');
        check(`${name}: stored as JPEG (image/jpeg, FF D8 FF)`, big.type === 'image/jpeg' && small.type === 'image/jpeg' && bb[0] === 0xff && bb[1] === 0xd8 && sb[0] === 0xff && sb[1] === 0xd8, [big.type, small.type]);
        check(`${name}: long edge ${long} (${big.w}x${big.h}, ${bb.length} bytes), the rendition 800 (${small.w}x${small.h}, ${sb.length} bytes)`, Math.max(big.w, big.h) === long && Math.max(small.w, small.h) === 800 && Math.abs(big.w / big.h - w0 / h0) < 0.01, { big: [big.w, big.h], small: [small.w, small.h] });
        check(`${name}: ids are pic- + 16 hex of the stored bytes' sha256`, rec.id === idOf(bb) && rec.small === idOf(sb), { id: rec.id, small: rec.small });
        check(`${name}: no Exif, GPS or Software tag in either file`, !Y.hasExif(bb) && !Y.hasExif(sb) && bb.indexOf('CameraKit') < 0 && sb.indexOf('CameraKit') < 0);
        const keys = Object.keys(rec).sort();
        const ok =
          keys.join() === FIELDS.join() &&
          rec.w === big.w && rec.h === big.h && rec.bytes === bb.length && rec.smallBytes === sb.length &&
          rec.type === 'image/jpeg' && rec.kind === 'photo' && rec.alt === '' && rec.decorative === false &&
          rec.focal && rec.focal.x === 50 && rec.focal.y === 50 && /^\d{4}-\d{2}-\d{2}/.test(rec.added);
        check(`${name}: the record holds the contract's fields (${keys.join(', ')})`, ok, rec);
        const js = JSON.stringify(rec);
        check(`${name}: no file name or picture bytes in the record`, js.indexOf(path.basename(file)) < 0 && js.indexOf('data:') < 0 && js.length < 400, js.length);
        check(`${name}: tenant.pictures gained one record and the tenant JSON grew by ${r.grow} bytes (under 1 KB)`, r.added === 1 && r.grow > 0 && r.grow < 1024 && r.stored === 2, { added: r.added, grow: r.grow, stored: r.stored });
      }
      // saved through the app's own save: a reload keeps them
      await A.page.reload();
      fr = await frameAgain(A);
      await T.sample(fr, { role: 'owner' });
      const kept = await fr.evaluate(() => (window.CVPortal.state.ws.tenant.pictures || []).map((p) => p.id));
      check('after a reload the records are still in tenant.pictures', recs.length === 3 && recs.every((r) => kept.indexOf(r.id) >= 0), kept);

      // img() and hydrate() in the preview
      if (recs.length) {
        const rec = recs[0];
        const m = await fr.evaluate(async (id) => {
          const NS = window.CVPortal;
          const t = NS.state.ws.tenant;
          const p = t.pictures.find((x) => x.id === id);
          p.alt = 'The Ashwell Ridge office on Main Street';
          p.focal = { x: 30, y: 70 };
          const box = document.createElement('div');
          box.id = 'p19-box';
          box.style.cssText = 'position:fixed;top:0;left:0;width:400px;z-index:9999';
          box.innerHTML = NS.pictures.img(id) + NS.pictures.img(id, { eager: true });
          document.body.appendChild(box);
          const before = box.innerHTML;
          await NS.pictures.hydrate(box);
          const imgs = Array.from(box.querySelectorAll('img'));
          await Promise.all(imgs.map((i) => (i.complete ? null : new Promise((ok) => i.addEventListener('load', ok, { once: true })))));
          p.decorative = true;
          const deco = NS.pictures.img(id);
          p.decorative = false;
          t.home = Object.assign({}, t.home, { hero: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==' });
          const hero = NS.pictures.img('hero');
          const one = imgs[0];
          // the width of the file the src names (naturalWidth is scaled by the srcset candidate's density)
          const real = await new Promise((ok) => {
            const i = new Image();
            i.onload = () => ok(i.naturalWidth);
            i.onerror = () => ok(0);
            i.src = one.getAttribute('src') || 'about:blank';
          });
          return {
            before,
            deco,
            hero,
            a: { pic: one.getAttribute('data-pic'), alt: one.getAttribute('alt'), w: one.getAttribute('width'), h: one.getAttribute('height'), pos: one.style.objectPosition, sizes: one.getAttribute('sizes'), loading: one.getAttribute('loading'), src: one.getAttribute('src') || '', srcset: one.getAttribute('srcset') || '', nw: real, shown: one.naturalWidth > 0 && !!one.currentSrc },
            b: { loading: imgs[1].getAttribute('loading'), src: imgs[1].getAttribute('src') || '' }
          };
        }, rec.id);
        check('img(): data-pic, the alt, width and height, object-position 30% 70%, sizes', m.a.pic === rec.id && m.a.alt === 'The Ashwell Ridge office on Main Street' && m.a.w === String(rec.w) && m.a.h === String(rec.h) && m.a.pos === '30% 70%' && m.a.sizes === SIZES, m.a);
        check("img(): loading='lazy', and none with { eager: true }", m.a.loading === 'lazy' && m.b.loading === null, [m.a.loading, m.b.loading]);
        check('hydrate(): blob: src (the picture loads) and a srcset of the two renditions', /^blob:/.test(m.a.src) && m.a.shown && m.a.nw === rec.w && /^blob:\S+ 800w, blob:\S+ \d+w$/.test(m.a.srcset) && /^blob:/.test(m.b.src), { src: m.a.src.slice(0, 12), srcset: m.a.srcset.replace(/blob:[^ ]+/g, 'blob:..'), nw: m.a.nw });
        check("img() of a decorative picture has alt=''", /\balt=""/.test(m.deco) && m.deco.indexOf('Main Street') < 0, m.deco);
        check("img('hero') draws tenant.home.hero", /data-pic="hero"/.test(m.hero) && /src="data:image\/png;base64,/.test(m.hero), m.hero.slice(0, 120));
        clean(check, 'preview', m.before + m.deco);
      }
      await T.quiet(check, A, fr);
    } finally {
      await A.context.close();
    }
  },

  async refuse({ check, S }) {
    const P = await pics();
    const { A, fr } = await preview(S);
    try {
      const cases = [
        ['huge.jpg (20 MB + 1 byte)', P.huge, 'errTooLarge', {}],
        ['notimage.jpg', P.notimage, 'errType', {}],
        ['logo.svg', P.logoSvg, 'errType', {}],
        ['heic.heic in Chromium', P.heic, 'errHeic', {}],
        ['small.jpg (700 px) as cover', P.small, 'errTooSmall', { w: 700, min: 1200 }]
      ];
      for (const [label, file, key, v] of cases) {
        const r = await acceptIn(fr, file, 'cover');
        const say = fill(key, v);
        check(`${label}: refused with "${say}"`, !r.ok && r.msg === say && Y.copy.has(r.msg, key), r.msg || r.rec);
        check(`${label}: no record and no stored file`, r.added === 0 && r.stored === 0, { added: r.added, stored: r.stored });
      }
      // a firm at 99.9 MB of pictures
      const used = Math.round(99.94 * MB);
      await fr.evaluate((used) => {
        const t = window.CVPortal.state.ws.tenant;
        t.pictures = [{ id: 'pic-1111111111111111', small: 'pic-2222222222222222', w: 2400, h: 1600, bytes: used - 200000, smallBytes: 200000, type: 'image/jpeg', kind: 'photo', alt: 'Stand-in', decorative: false, focal: { x: 50, y: 50 }, added: '2026-12-01' }];
      }, used);
      const r = await acceptIn(fr, P.gps, 'cover');
      const say = fill('errStorage', { used: '99.9 MB' });
      check(`a firm at 99.9 MB refuses the next with "${say}"`, !r.ok && r.msg === say && Y.copy.has(r.msg, 'errStorage'), r.msg || r.rec);
      check('the refused picture adds no record and no stored file', r.added === 0 && r.stored === 0, { added: r.added, stored: r.stored });
      await T.quiet(check, A, fr);
    } finally {
      await A.context.close();
    }
  },

  async quality({ check, S }) {
    const P = await pics();
    const { A, fr } = await preview(S);
    try {
      const soft = await acceptIn(fr, P.soft, 'cover');
      check('soft.jpg (1300 px) is accepted as cover', soft.ok && soft.rec && soft.rec.w === 1300, soft.msg || (soft.rec && soft.rec.w));
      const gps = await acceptIn(fr, P.gps, 'cover');
      check('gps.jpg is accepted as cover', gps.ok, gps.msg);
      if (soft.ok && gps.ok) {
        const q = await fr.evaluate(
          ({ s, g }) => {
            const NS = window.CVPortal;
            return { cover: NS.pictures.quality(s, 'cover'), gallery: NS.pictures.quality(s, 'gallery'), team: NS.pictures.quality(s, 'team'), sharp: NS.pictures.quality(g, 'cover') };
          },
          { s: soft.rec, g: gps.rec }
        );
        const sc = q.cover ? fill('lowRes', { w: q.cover.low, rec: q.cover.rec }) : '';
        check(`soft.jpg as cover: { low: 1300, rec: 2400 }, so "${sc}"`, !!q.cover && q.cover.low === 1300 && q.cover.rec === 2400 && Y.copy.has(sc, 'lowRes'), q.cover);
        check('soft.jpg as gallery: { low: 1300, rec: 1600 }', !!q.gallery && q.gallery.low === 1300 && q.gallery.rec === 1600, q.gallery);
        check('soft.jpg as team (warning below 800): null', q.team === null, q.team);
        check('a 2400 px picture as cover: null', q.sharp === null, q.sharp);
      }
      await T.quiet(check, A, fr);
    } finally {
      await A.context.close();
    }
  },

  async served({ check, S }) {
    const P = await pics();
    const { servedPortal, letters } = require(path.join(ROOT, '.planning/phases/15-security/checks/lib15.js'));
    const srv = await servedPortal();
    let A = null;
    let B = null;
    try {
      const up = await srv.signUp('Harbor Ridge Capital', 'pat@harborridge.example', letters(16));
      const cookie = await srv.fullSession(up.cookie);
      A = await srv.open(S, cookie);
      const page = A.page;
      const puts = [];
      page.on('request', (r) => r.method() === 'PUT' && /\/v1\/workspace\/files\/pic-/.test(r.url()) && puts.push(r.postData() || ''));
      await page.goto(srv.base + '/#console');
      await page.waitForFunction((id) => !!(window.CVPortal && window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === id && document.querySelector('#view h1, #view h2')), up.workspace, { timeout: 20000 });
      const inv = await page.evaluate(() => {
        const NS = window.CVPortal;
        const seed = NS.seedWorkspace(NS.TENANTS.find((t) => t.id === 'kestrel-bay'));
        const ws = NS.state.ws;
        ws.offerings = JSON.parse(JSON.stringify(seed.offerings));
        ws.tenant.postalAddress = '1 Harbor Way, Boston, MA 02110';
        const i = JSON.parse(JSON.stringify(seed.investors[0]));
        ws.investors.push(i);
        NS.app.save(true);
        return { id: i.id, email: i.email, contact: i.contact };
      });
      const r = await acceptIn(page.mainFrame(), P.gps, 'cover');
      check('the Owner uploads gps.jpg as cover on the served portal', r.ok && !!r.rec, r.msg);
      if (!r.ok) return;
      const rec = r.rec;
      await page.evaluate((id) => {
        const NS = window.CVPortal;
        NS.state.ws.tenant.pictures.find((p) => p.id === id).alt = 'The Harbor Ridge office on Main Street';
        NS.app.save(true);
      }, rec.id);
      let got = null;
      for (let i = 0; i < 50; i++) {
        got = srv.opened(up.workspace);
        if (got && (got.ws.tenant.pictures || []).some((p) => p.id === rec.id && p.alt)) break;
        await page.waitForTimeout(200);
      }
      check('the stored workspace lists the picture (saved by the console)', !!got && (got.ws.tenant.pictures || []).some((p) => p.id === rec.id && p.small === rec.small));
      for (const fid of [rec.id, rec.small]) {
        const res = await fetch(`${srv.base}/v1/workspace/pictures/${fid}`, { headers: { Cookie: cookie, Origin: srv.base } });
        const body = Buffer.from(await res.arrayBuffer());
        check(`the server holds ${fid === rec.id ? 'the picture' : 'the 800 px rendition'} (image/jpeg, its sha256 id, no Exif)`, res.status === 200 && res.headers.get('content-type') === 'image/jpeg' && idOf(body) === fid && !Y.hasExif(body), { status: res.status, type: res.headers.get('content-type') });
      }
      check('the uploads carry no file name', puts.length === 2 && puts.every((b) => b.indexOf('gps') < 0 && b.indexOf('.jpg') < 0), puts.map((b) => b.slice(0, 80)));
      const idb = await page.evaluate(async () => {
        const dbs = indexedDB.databases ? await indexedDB.databases() : [];
        if (!dbs.some((d) => d.name === 'cvp-documents')) return 0;
        return new Promise((ok) => {
          const q = indexedDB.open('cvp-documents');
          q.onsuccess = () => {
            const d = q.result;
            if (!d.objectStoreNames.contains('files')) return ok(0);
            const c = d.transaction('files', 'readonly').objectStore('files').count();
            c.onsuccess = () => ok(c.result);
          };
          q.onerror = () => ok(-1);
        });
      });
      check('IndexedDB holds no picture file on the served portal', idb === 0, idb);
      check('no page error (Owner)', !A.errors.length, A.errors.slice(0, 5));
      check("no request left the portal's origin (Owner)", !A.net.external.length, A.net.external.slice(0, 5));

      // the investor
      const password = letters(16);
      await srv.server.signin.people.create({ workspace: up.workspace, kind: 'investor', role: 'investor', investorId: inv.id, email: inv.email, name: inv.contact, password });
      const si = await srv.call('POST', '/v1/auth/signin', { body: { email: inv.email, password } });
      check('the investor signs in on the server', si.status === 200 && !!si.cookie, si.status);
      B = await srv.open(S, si.cookie);
      const ip = B.page;
      await ip.goto(srv.base + '/#overview');
      const opened = await ip
        .waitForFunction(() => !!(window.CVPortal && window.CVPortal.state.ws && window.CVPortal.state.role === 'investor' && document.querySelector('#view h1')), null, { timeout: 20000 })
        .then(() => true, () => false);
      check("the investor's overview opens on the served portal", opened, await ip.evaluate(() => location.hash));
      const m = await ip.evaluate(
        async ({ id, missing }) => {
          const NS = window.CVPortal;
          const box = document.createElement('div');
          box.style.cssText = 'position:fixed;top:0;left:0;width:400px;z-index:9999';
          box.innerHTML = NS.pictures.img(id);
          document.body.appendChild(box);
          const img = box.querySelector('img');
          if (img) await new Promise((ok) => (img.complete ? ok() : (img.addEventListener('load', ok, { once: true }), img.addEventListener('error', ok, { once: true }))));
          // the width of the file the URL serves (naturalWidth is scaled by the srcset candidate's density)
          const real = img ? await fetch(img.getAttribute('src'), { credentials: 'same-origin' }).then((x) => x.blob()).then((b) => createImageBitmap(b)).then((bm) => bm.width, () => 0) : 0;
          const small = img ? await fetch(img.getAttribute('srcset').split(' ')[0], { credentials: 'same-origin' }).then((x) => x.status, () => 0) : 0;
          const root = document.createElement('div');
          root.innerHTML = `<img data-pic="${id}" alt=""><img data-pic="${missing}" alt="">`;
          document.body.appendChild(root);
          let settled = 'no';
          await NS.pictures.hydrate(root).then(() => (settled = 'resolved'), () => (settled = 'rejected'));
          const two = root.querySelectorAll('img');
          return {
            html: box.innerHTML,
            src: img ? img.getAttribute('src') : '',
            srcset: img ? img.getAttribute('srcset') : '',
            nw: real,
            shown: img ? img.naturalWidth > 0 && !!img.currentSrc : false,
            alt: img ? img.getAttribute('alt') : '',
            small,
            settled,
            stored: two[0].getAttribute('src') || '',
            missing: two[1].hasAttribute('src')
          };
        },
        { id: rec.id, missing: MISSING }
      );
      check(`the investor's img(id) loads by URL /v1/workspace/pictures/${rec.id} (the file it serves is ${m.nw} px wide)`, m.src === `/v1/workspace/pictures/${rec.id}` && m.shown && m.nw === 2400 && m.alt === 'The Harbor Ridge office on Main Street', { src: m.src, nw: m.nw, alt: m.alt });
      check('its srcset names the 800 px rendition by URL and that loads', m.srcset === `/v1/workspace/pictures/${rec.small} 800w, /v1/workspace/pictures/${rec.id} 2400w` && m.small === 200, { srcset: m.srcset, small: m.small });
      check('hydrate resolves: the stored picture has its src, the missing one none', m.settled === 'resolved' && m.stored === `/v1/workspace/pictures/${rec.id}` && m.missing === false, { settled: m.settled, stored: m.stored, missing: m.missing });
      clean(check, 'served', m.html);
      check('no page error (investor)', !B.errors.length, B.errors.slice(0, 5));
      check("no request left the portal's origin (investor)", !B.net.external.length, B.net.external.slice(0, 5));
    } finally {
      if (A) await A.context.close().catch(() => {});
      if (B) await B.context.close().catch(() => {});
      await srv.close();
    }
  },

  async usedIn({ check, S }) {
    const P = await pics();
    const { A, fr } = await preview(S);
    try {
      const a = await acceptIn(fr, P.wide, 'cover');
      const b = await acceptIn(fr, P.gps, 'cover');
      const c = await acceptIn(fr, P.webp, 'cover');
      check('three pictures accepted', a.ok && b.ok && c.ok, [a.msg, b.msg, c.msg]);
      if (a.ok && b.ok && c.ok) {
        const u = await fr.evaluate(
          ({ a, b, c }) => {
            const NS = window.CVPortal;
            const ws = NS.state.ws;
            const t = ws.tenant;
            const hero = (id) => ({ version: 1, page: 'home', blocks: [{ id: 'b-hero', type: 'hero', variant: 'picture', pictures: [id] }] });
            t.draft = { fields: {}, pages: { home: hero(a) } };
            ws.offerings[0].pictures = [{ id: a, caption: '' }];
            t.signin = Object.assign({}, t.signin, { picture: a });
            t.pages = { published: { 'custom:about': Object.assign(hero(b), { page: 'custom:about' }) }, custom: [{ slug: 'about', name: 'About' }] };
            t.team = [{ id: 'tm-1', name: 'Morgan Lee', title: 'Principal', photo: b, bio: '' }];
            t.email = { header: b, accent: false };
            ws.notices = ws.notices || [];
            ws.notices.push({ id: 'n-p19', date: '2026-12-01', kind: 'update', audience: 'all', investors: [], subject: 'Construction update', body: 'Framing is complete.', picture: b });
            NS.app.save(true);
            return { a: NS.pictures.usedIn(a), b: NS.pictures.usedIn(b), c: NS.pictures.usedIn(c), oid: ws.offerings[0].id };
          },
          { a: a.rec.id, b: b.rec.id, c: c.rec.id }
        );
        const ok = (list) => Array.isArray(list) && list.every((x) => x && typeof x.where === 'string' && typeof x.label === 'string' && x.label);
        const wa = (u.a || []).map((x) => x.where).sort();
        check(`a draft hero, an offering and the sign-in field: usedIn lists the three (${wa.join(', ')})`, ok(u.a) && wa.join() === ['draft:home', `offering:${u.oid}`, 'signin'].sort().join(), u.a);
        const wb = (u.b || []).map((x) => x.where).sort();
        check(`a published page, a team member, the email header and a notice: usedIn lists the four (${wb.join(', ')})`, ok(u.b) && wb.join() === ['email', 'notice:n-p19', 'page:custom:about', 'team'].sort().join(), u.b);
        check('an unused picture: usedIn lists none', Array.isArray(u.c) && u.c.length === 0, u.c);
      }
      await T.quiet(check, A, fr);
    } finally {
      await A.context.close();
    }
  },

  async remove({ check, S }) {
    const P = await pics();
    const { A, fr } = await preview(S);
    try {
      const a = await acceptIn(fr, P.wide, 'cover');
      const b = await acceptIn(fr, P.gps, 'cover');
      check('two pictures accepted', a.ok && b.ok, [a.msg, b.msg]);
      if (a.ok && b.ok) {
        const res = await fr.evaluate(async (id) => {
          const NS = window.CVPortal;
          await NS.pictures.remove(id);
          return { ids: NS.state.ws.tenant.pictures.map((p) => p.id), saved: ((NS.workspace.load(NS.state.ws.tenant.id) || {}).tenant || {}).pictures };
        }, a.rec.id);
        const left = [await stored(fr, a.rec.id), await stored(fr, a.rec.small)];
        const gone = await fr.evaluate(async (ids) => Promise.all(ids.map((i) => window.CVPortal.ops.files.get(i).then((x) => !x, () => false))), [a.rec.id, a.rec.small]);
        check('remove(id) deletes both stored files', left[0] === null && left[1] === null && gone.every(Boolean), { idb: left.map((x) => !!x), files: gone });
        check('remove(id) deletes the record and the other picture stays', res.ids.indexOf(a.rec.id) < 0 && res.ids.indexOf(b.rec.id) >= 0, res.ids);
        check('the removal is saved', Array.isArray(res.saved) && !res.saved.some((p) => p.id === a.rec.id) && res.saved.some((p) => p.id === b.rec.id), (res.saved || []).map((p) => p.id));
        const other = await stored(fr, b.rec.id);
        check("the other picture's file stays", !!other);
      }
      await T.quiet(check, A, fr);
    } finally {
      await A.context.close();
    }
  }
};

L.runParts(parts, { name: 'PICTURES19', unit: 'parts', flag: '--only', browser: true });
