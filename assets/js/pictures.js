/*
 * Phase 19 contract header (plan 19-05). Body built by plan 19-08.
 * The lines below are 19-05-PLAN.md's interfaces block, word for word; the plan named builds the body under them.
 *
 * Module contract:
 * pictures.js (19-08): NS.pictures = { accept(file, slot) -> Promise<record>, remove(id), list(), get(id), usedIn(id) -> [{ where, label }], img(id, o) -> HTML,
 *   hydrate(root), url(id, size), quality(record, slot) -> { low, rec } | null, SLOTS, LIMITS }
 *
 * Data contract and markup contract:
 * tenant.pictures [{ id: 'pic-<16 hex>', small: 'pic-<16 hex>' (the 800 px rendition) | '', w, h, bytes, type: 'image/jpeg'|'image/png', kind: 'photo'|'logo',
 *                alt (<=150), decorative: bool, focal: { x, y } (0-100), added: ISO date }]   (bytes live in the file store, never in this JSON)
 * The reserved picture id 'hero' means tenant.home.hero (today's data URL), so firms with a hero keep it without stored data being rewritten.
 * Each sponsor block: `<section class="ip-block" data-block="<type>" data-id="<id>">`. Pictures: `<img data-pic="<id>" ...>` (pictures.js).
 */
(function (NS) {
  'use strict';
  if (!NS) return;

  /* 19-UI-SPEC §10.1 (the 19-08 plan's interfaces): min = the least width accepted (sign-in: the long edge; email: also
     400 high), warn = below this width the Lower resolution warning, long = the stored long edge. */
  const SLOTS = {
    cover: { min: 1200, warn: 2400, long: 2400 },
    signin: { min: 1200, warn: 2000, long: 2400, edge: 'long' },
    banner: { min: 1600, warn: 2400, long: 2400 },
    offering: { min: 1200, warn: 1600, long: 1600 },
    gallery: { min: 1000, warn: 1600, long: 1600 },
    team: { min: 600, warn: 800, long: 1600 },
    picture: { min: 800, warn: 1600, long: 1600 },
    update: { min: 800, warn: 1600, long: 1600 },
    email: { min: 1200, minH: 400, long: 2400 },
    logos: { min: 300, kind: 'logo', long: 1600 }
  };
  const MB = 1024 * 1024;
  const LIMITS = { input: 20 * MB, firm: 100 * MB, page: 24, gallery: 12, offering: 12, team: 24 };
  const SMALL = 800; // the phone and thumbnail rendition's long edge
  const QUALITY = 0.82;
  const SIZES = '(max-width: 900px) 100vw, 1160px';
  // 19-UI-SPEC §14, word for word
  const SAY = {
    big: 'This picture is larger than 20 MB. Choose a smaller file or export it at a smaller size.',
    type: 'This file is not a picture the portal can use. Choose a JPG, PNG, WebP or HEIC file.',
    heic: 'This browser cannot open HEIC pictures. Export the picture as JPG and upload that.',
    small: (w, min) => `This picture is ${w} pixels wide. Choose one at least ${min} pixels wide.`,
    full: (used) => `Your pictures use ${Math.round((used / MB) * 10) / 10} MB of 100 MB. Remove pictures you no longer use to add more.`
  };
  const refusal = (msg, code) => Object.assign(new Error(msg), { code });

  const W = () => (NS.state && NS.state.ws) || null;
  const T = () => (W() && W().tenant) || {};
  const served = () => !!(NS.session && NS.session.on);
  const esc = (s) =>
    String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const PIC = /^pic-[0-9a-f]{16}$/;

  /* ---------- the file's kind, from its first bytes ---------- */
  const HEIC_BRANDS = ['heic', 'heix', 'hevc', 'hevx', 'heim', 'heis', 'hevm', 'hevs', 'mif1', 'msf1'];
  function sniff(b) {
    if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpeg';
    if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a) return 'png';
    const at = (i, n) => String.fromCharCode.apply(null, b.subarray(i, i + n));
    if (b.length >= 12 && at(0, 4) === 'RIFF' && at(8, 4) === 'WEBP') return 'webp';
    if (b.length >= 16 && at(4, 4) === 'ftyp') {
      const size = Math.min(b.length, ((b[0] << 24) | (b[1] << 16) | (b[2] << 8) | b[3]) >>> 0 || 16);
      const brands = [at(8, 4)];
      for (let i = 16; i + 4 <= size; i += 4) brands.push(at(i, 4));
      if (brands.some((x) => HEIC_BRANDS.indexOf(x) >= 0)) return 'heic';
    }
    return '';
  }

  /* ---------- decode, redraw, encode ---------- */
  function decode(blob) {
    return new Promise((ok, no) => {
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        if (img.naturalWidth && img.naturalHeight) ok(img);
        else no(new Error('empty'));
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        no(new Error('decode'));
      };
      img.src = url;
    });
  }
  const encode = (cv, type) => new Promise((ok) => cv.toBlob((b) => ok(b && b.size ? b : null), type, type === 'image/jpeg' ? QUALITY : undefined));
  /**
   * The picture redrawn with its long edge at most `long` (never enlarged), as JPEG on white or PNG (logos). A canvas the
   * browser cannot make at that size (older iPhones limit canvas memory) is tried again at half the size until it draws.
   */
  async function redraw(src, long, type) {
    const w0 = src.naturalWidth || src.width;
    const h0 = src.naturalHeight || src.height;
    let k = Math.min(1, long / Math.max(w0, h0));
    for (let i = 0; i < 6; i++, k /= 2) {
      const cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.round(w0 * k));
      cv.height = Math.max(1, Math.round(h0 * k));
      const ctx = cv.getContext('2d');
      if (!ctx) continue;
      try {
        if (type === 'image/jpeg') {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, cv.width, cv.height);
        }
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(src, 0, 0, cv.width, cv.height);
      } catch (e) {
        continue;
      }
      const blob = await encode(cv, type);
      if (blob) return { blob, w: cv.width, h: cv.height };
    }
    throw refusal(SAY.type, 'type');
  }
  async function hex16(bytes) {
    const d = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
    let s = '';
    for (let i = 0; i < 8; i++) s += d[i].toString(16).padStart(2, '0');
    return s;
  }
  /** A rendition kept in the file store under its content id: the bytes in a fresh Blob (no name, no file of the person's). */
  async function keep(blob, type) {
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const id = 'pic-' + (await hex16(bytes));
    await NS.ops.files.put(id, new Blob([bytes], { type }));
    return { id, bytes: bytes.length };
  }
  const used = () => (T().pictures || []).reduce((a, p) => a + (Number(p && p.bytes) || 0) + (Number(p && p.smallBytes) || 0), 0);

  /** BR-07: a person's file as a stored picture of the slot; rejects with the §14 sentence (err.message). */
  async function accept(file, slot) {
    const S = SLOTS[slot] || SLOTS.picture;
    if (!file || typeof file.size !== 'number') throw refusal(SAY.type, 'type');
    if (file.size > LIMITS.input) throw refusal(SAY.big, 'big');
    const head = new Uint8Array(await file.slice(0, 64).arrayBuffer());
    const kind = sniff(head);
    if (!kind) throw refusal(SAY.type, 'type');
    let img;
    try {
      img = await decode(file);
    } catch (e) {
      throw refusal(kind === 'heic' ? SAY.heic : SAY.type, kind === 'heic' ? 'heic' : 'type');
    }
    const w0 = img.naturalWidth;
    const h0 = img.naturalHeight;
    const measured = S.edge === 'long' ? Math.max(w0, h0) : w0;
    if (measured < S.min || (S.minH && h0 < S.minH)) throw refusal(SAY.small(measured, S.min), 'small');
    const logo = S.kind === 'logo';
    const type = logo ? 'image/png' : 'image/jpeg';
    const big = await redraw(img, S.long, type);
    const small = Math.max(big.w, big.h) > SMALL ? await redraw(img, SMALL, type) : null;
    const before = used();
    if (before + big.blob.size + (small ? small.blob.size : 0) > LIMITS.firm) throw refusal(SAY.full(before), 'full');
    const a = await keep(big.blob, type);
    const b = small ? await keep(small.blob, type) : { id: '', bytes: 0 };
    const t = T();
    t.pictures = Array.isArray(t.pictures) ? t.pictures : [];
    const had = t.pictures.find((p) => p && p.id === a.id);
    if (had) return had;
    const rec = {
      id: a.id,
      small: b.id,
      w: big.w,
      h: big.h,
      bytes: a.bytes,
      smallBytes: b.bytes,
      type,
      kind: logo ? 'logo' : 'photo',
      alt: '',
      decorative: false,
      focal: { x: 50, y: 50 },
      added: new Date().toISOString().slice(0, 10)
    };
    t.pictures.push(rec);
    if (NS.app && NS.app.save) NS.app.save(true);
    return rec;
  }

  const list = () => (Array.isArray(T().pictures) ? T().pictures : []);
  const get = (id) => list().find((p) => p && p.id === id) || null;

  /** BR-08: the Lower resolution values (§14) when the picture is narrower than the slot's warning width, else null. */
  function quality(rec, slot) {
    const S = SLOTS[slot] || SLOTS.picture;
    if (!rec || !S.warn) return null;
    const w = Number(rec.w) || 0;
    return w < S.warn ? { low: w, rec: S.warn } : null;
  }

  /** BR-08: every place the picture is used: [{ where, label }] (a page, an offering, the team, sign-in, email, a notice). */
  function usedIn(id) {
    if (!id) return [];
    const holds = (v) => {
      if (v === id) return true;
      if (Array.isArray(v)) return v.some(holds);
      if (v && typeof v === 'object') return Object.keys(v).some((k) => holds(v[k]));
      return false;
    };
    const ws = W() || {};
    const t = T();
    const out = [];
    const add = (where, label) => {
      if (!out.some((x) => x.where === where)) out.push({ where, label: String(label || where) });
    };
    const pages = (docs, pre) =>
      Object.keys(docs || {}).forEach((k) => {
        if (holds(docs[k] && docs[k].blocks)) add(pre + k, k);
      });
    const pg = t.pages || {};
    pages(pg.published, 'page:');
    const d = t.draft || {};
    pages(d.pages, 'draft:');
    const offerings = Array.isArray(ws.offerings) ? ws.offerings : [];
    offerings.forEach((o) => {
      const drafted = d.offerings && d.offerings[o.id];
      if (holds(o.pictures) || holds(drafted)) add('offering:' + o.id, o.name);
    });
    const fields = d.fields || {};
    const field = (path) => holds(fields[path]);
    if (holds(t.team) || field('team')) add('team', ((t.team || []).find((m) => holds(m)) || {}).name || 'team');
    if (holds(t.signin && t.signin.picture) || field('signin.picture') || field('signin')) add('signin', 'signin');
    if (holds(t.email && t.email.header) || field('email.header') || field('email')) add('email', 'email');
    (Array.isArray(ws.notices) ? ws.notices : []).forEach((n) => {
      if (n && holds(n.picture)) add('notice:' + n.id, n.subject);
    });
    return out;
  }

  /** Deletes both stored files and the record (the places that use it are the caller's, 19-UI-SPEC §14). */
  async function remove(id) {
    const rec = get(id);
    const ids = [id].concat(rec && rec.small ? [rec.small] : []);
    for (const f of ids) if (PIC.test(f)) await NS.ops.files.del(f);
    const t = T();
    if (Array.isArray(t.pictures)) t.pictures = t.pictures.filter((p) => !(p && p.id === id));
    if (NS.app && NS.app.save) NS.app.save(true);
  }

  /* ---------- markup ---------- */
  const serverUrl = (id) => `/v1/workspace/pictures/${encodeURIComponent(id)}`;
  const blobs = {}; // id -> blob: URL, kept while the page lives
  const waits = {};
  function blobUrl(id) {
    if (blobs[id]) return Promise.resolve(blobs[id]);
    if (!waits[id])
      waits[id] = Promise.resolve()
        .then(() => NS.ops.files.get(id))
        .then(
          (b) => (b ? (blobs[id] = URL.createObjectURL(b)) : ''),
          () => ''
        )
        .then((u) => {
          if (!u) delete waits[id];
          return u;
        });
    return waits[id];
  }
  /** The picture's address: on a served page its URL, in the preview the blob: URL hydrate made ('' until then). */
  function url(id, size) {
    const rec = get(id);
    const f = rec && rec.small && (size === 'small' || (Number(size) > 0 && Number(size) <= SMALL)) ? rec.small : id;
    if (!PIC.test(f)) return '';
    return served() ? serverUrl(f) : blobs[f] || '';
  }
  /** §10.2: `<img data-pic>` with alt, size, focal crop, the two renditions and lazy loading unless o.eager. */
  function img(id, o) {
    o = o || {};
    const lazy = o.eager ? '' : ' loading="lazy"';
    if (id === 'hero') {
      const src = NS.brand && NS.brand.safeImage ? NS.brand.safeImage((T().home || {}).hero) : '';
      return src ? `<img data-pic="hero" src="${src}" alt=""${lazy}>` : '';
    }
    const rec = get(id);
    if (!rec || !PIC.test(rec.id)) return '';
    const alt = rec.decorative ? '' : String(rec.alt || '').slice(0, 150);
    const f = rec.focal || {};
    const fx = Math.max(0, Math.min(100, Number(f.x) >= 0 ? Number(f.x) : 50));
    const fy = Math.max(0, Math.min(100, Number(f.y) >= 0 ? Number(f.y) : 50));
    const sizes = o.sizes || SIZES;
    let src = '';
    if (served()) {
      src = ` src="${serverUrl(rec.id)}"` + (rec.small ? ` srcset="${serverUrl(rec.small)} ${SMALL}w, ${serverUrl(rec.id)} ${Number(rec.w) || 0}w"` : '');
    }
    return `<img data-pic="${esc(rec.id)}"${src} sizes="${esc(sizes)}" alt="${esc(alt)}" width="${Number(rec.w) || 0}" height="${Number(rec.h) || 0}" style="object-position: ${fx}% ${fy}%"${lazy}>`;
  }
  /**
   * Gives every `img[data-pic]` in root its source: on a served page the picture's URL where the markup has none, in the
   * preview blob: URLs read from the browser's file store. Resolves once each has been tried; a missing or unreadable
   * picture leaves its img without a src, and the Promise never rejects for it.
   */
  function hydrate(root) {
    if (!root || !root.querySelectorAll) return Promise.resolve();
    const imgs = Array.from(root.querySelectorAll('img[data-pic]'));
    if (root.matches && root.matches('img[data-pic]')) imgs.unshift(root);
    return Promise.all(
      imgs.map((el) => {
        const id = el.getAttribute('data-pic');
        if (!id || id === 'hero' || el.getAttribute('src')) return null;
        const rec = get(id);
        if (served()) {
          if (rec && PIC.test(rec.id)) {
            if (rec.small) el.setAttribute('srcset', `${serverUrl(rec.small)} ${SMALL}w, ${serverUrl(rec.id)} ${Number(rec.w) || 0}w`);
            el.setAttribute('src', serverUrl(rec.id));
          }
          return null;
        }
        if (!PIC.test(id)) return null;
        return Promise.all([blobUrl(id), rec && rec.small ? blobUrl(rec.small) : '']).then(
          ([big, small]) => {
            if (!big) return;
            if (small) el.setAttribute('srcset', `${small} ${SMALL}w, ${big} ${Number(rec.w) || 0}w`);
            el.setAttribute('src', big);
          },
          () => {}
        );
      })
    ).then(() => undefined);
  }

  NS.pictures = Object.assign(NS.pictures || {}, { accept, remove, list, get, usedIn, img, hydrate, url, quality, SLOTS, LIMITS });
})(window.CVPortal);
