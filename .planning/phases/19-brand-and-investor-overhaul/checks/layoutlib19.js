// gate: none
// Helpers every layout check uses (plan 19-29; 19-26 Layout rules L6, L8, L9). Built on lib19 (Y) and lib18 (X).
//   KEYS, LAYOUTS           this tree's brand.js LAYOUTS keys in order, and { key: { label, note, mock } } read from it
//   MOCK                    the mockups folder ($P19/mockups/layouts); mockPhotos(key) -> { cover, investments } read from
//                           MOCK/<letter>.html (each { file, alt }): the home-cover image and each investment's image in
//                           the investor's order (data-slot investment-N, the update entries, or for h the row images)
//   mockSlots(key, stub)    the photo slots the layout's mockup has: { cover: bool, investment: 'rows'|'chapters'|'updates'|'' };
//                           stub (the layout draws the default composition): the cover (when its mockup has one) and the rows
//   open(S, o)              diy.html in the sandboxed frame (lib18.framedAt), clock 2026-12-07, Kestrel Bay as Davis Family
//                           Trust, tenant.theme.layout = o.layout (lib19.look) before the page's scripts run; o.screen any L9
//                           name (shots19's openers), o.size 'desktop' | 'tablet' | 'phone' (1280x800, 1024x768, 390x844),
//                           o.appearance 'light' | 'dark' | 'system' (tenant.appearance), o.scheme 'light' | 'dark' (the
//                           device), o.photos 'mock' | 'none' | 'white' | 'black' | 'broken' | 'gallery' (seedPhotos), o.tenant merged
//                           into the tenant; resolves to { A, fr, what }
//   seedPhotos(fr, key, p)  'mock': the layout's mockup photos placed: each investment's through NS.pictures.accept (slot
//                           offering) as its offering.pictures[0], the cover as tenant.home.hero (a JPEG data URL, as
//                           console.js hero-file stores it); 'white' / 'black': solid 2400x1600 JPEGs (drawn on a canvas in the
//                           page) in every slot; 'broken': each investment a picture record whose file is absent; 'none':
//                           no cover and no investment picture; 'gallery' (19-45): the cover as 'mock' and every offering six
//                           described photos of the mockups' eight. Saves and draws the page again.
//   emptyBlocks(fr)         elements in main at least 160x96 with no visible text, img, svg, canvas or control inside
//   seedUpdatePicture(fr, o)  plan 19-47: a notice to the investor with a picture uploaded as the sponsor's (o.broken: no file)
//   tabular(fr)             .ip-num and td.num shown whose computed font-variant-numeric lacks tabular-nums
//   overflow(fr)            the page's scrollWidth minus innerWidth
//   textOverPhoto(fr, A)    every text box over a [data-slot] picture: the ratio of its colour to the screenshot's pixels under
//                           it, its text made transparent for the shot (min over the box); [{ text, ratio, need, px }]
//   baseText(S, screen, size)  the visible text of that screen on the base tree (P19_BASE_COMMIT, else the start commit in
//                           $O/base-commit.txt), opened the way managed-same19 opens its base; cached per run
//   visibleText(fr)         document.body.innerText of the open page
const fs = require('fs');
const path = require('path');
const Y = require('./lib19.js');

const X = Y.X;
const DAY = '2026-12-07';
const FIRM = 'kestrel-bay';
const INVESTOR = 'Davis Family Trust';
const MOCK = path.join(Y.P19, 'mockups/layouts');

/* ---------- this tree's layouts ---------- */
function readLayouts(root) {
  const src = fs.readFileSync(path.join(root || X.ROOT, 'assets/js/brand.js'), 'utf8');
  const at = src.indexOf('const LAYOUTS = Object.freeze({');
  if (at < 0) return {};
  const body = src.slice(at, src.indexOf('});', at));
  const out = {};
  const re = /^\s{4}([a-z]+): layout\(\{\s*label: (['"])(.*?)\2, note: (['"])(.*?)\4, mock: '([a-z])'/gm;
  let m;
  while ((m = re.exec(body))) out[m[1]] = { label: m[3], note: m[5], mock: m[6] };
  return out;
}
const LAYOUTS = readLayouts();
const KEYS = Object.keys(LAYOUTS);

/* ---------- the mockups' photos ---------- */
function mockPhotos(key) {
  const L = LAYOUTS[key];
  if (!L) throw new Error(`mockPhotos: no layout ${key} on this tree`);
  const html = fs.readFileSync(path.join(MOCK, `${L.mock}.html`), 'utf8');
  const img = (s) => {
    const m = /<img src="(img\/[^"]+)" alt="([^"]*)"/.exec(s);
    return m ? { file: path.join(MOCK, m[1]), alt: m[2] } : null;
  };
  const slot = (name) => {
    const re = new RegExp(`data-slot="${name}"[^>]*>\\s*(<img[^>]*>)`, 'g');
    const out = [];
    let m;
    while ((m = re.exec(html))) out.push(img(m[1]));
    return out.filter(Boolean);
  };
  const cover = slot('home-cover')[0] || null;
  let investments = [];
  for (let n = 1; n <= 12; n++) {
    const s = slot(`investment-${n}`)[0] || slot(`update-${n}`)[0];
    if (s) investments.push(s);
  }
  if (!investments.length) investments = slot('update');
  if (!investments.length && !cover) {
    // h: the row images (no data-slot)
    const re = /<img src="(img\/[^"]+)" alt="([^"]*)"/g;
    let m;
    while ((m = re.exec(html))) investments.push({ file: path.join(MOCK, m[1]), alt: m[2] });
  }
  // 19-51 (owner, 2026-12-08): l and m draw each investment's photo in their rows, but their mockups show none; their
  // investment photos are mockup h's row images (with h's alt text)
  if (!investments.length && ROWS_FROM[L.mock]) {
    const h = fs.readFileSync(path.join(MOCK, `${ROWS_FROM[L.mock]}.html`), 'utf8');
    const re = /<img src="(img\/[^"]+)" alt="([^"]*)"/g;
    let m;
    while ((m = re.exec(h))) investments.push({ file: path.join(MOCK, m[1]), alt: m[2] });
  }
  return { cover, investments };
}
const ROWS_FROM = { l: 'h', m: 'h' };
// The photo slots each mockup has (19-29 LAYOUTS19 'photos'): h investment rows; i, j, n investment-1..3 and the cover; k and q
// the cover and the investment photos inside update entries; l, m the cover and (19-51, owner 2026-12-08) each investment's
// photo in its row; p the cover only; o investment-1..3.
const SLOTS_BY_MOCK = {
  h: { cover: false, investment: 'rows' },
  i: { cover: true, investment: 'chapters' },
  j: { cover: true, investment: 'chapters' },
  n: { cover: true, investment: 'chapters' },
  k: { cover: true, investment: 'updates' },
  q: { cover: true, investment: 'updates' },
  l: { cover: true, investment: 'rows' },
  m: { cover: true, investment: 'rows' },
  p: { cover: true, investment: '' },
  o: { cover: false, investment: 'chapters' }
};
function mockSlots(key, stub) {
  const L = LAYOUTS[key];
  const s = Object.assign({}, SLOTS_BY_MOCK[L && L.mock] || { cover: false, investment: '' });
  // the default composition draws the cover (when the mockup placed one) and the photos in the table's rows
  if (stub) return { cover: s.cover, investment: mockPhotos(key).investments.length ? 'rows' : '' };
  return s;
}

/* ---------- placing the photos ---------- */
// Plan 19-45 ('gallery'): the mockups' eight stand-in photographs (README.txt credits), each with a description.
const GALLERY = [
  { file: 'arcade.jpg', alt: 'Arcaded shopfronts along a market street' },
  { file: 'barns.jpg', alt: 'Stone barns among walled fields' },
  { file: 'bluehour.jpg', alt: 'An office building lit at dusk' },
  { file: 'gothic.jpg', alt: 'A vaulted reading room with tall windows' },
  { file: 'night.jpg', alt: 'A city skyline across the river at night' },
  { file: 'reading.jpg', alt: 'A library reading room under iron arches' },
  { file: 'stairwell.jpg', alt: 'An outdoor stairwell of a two-storey motel' },
  { file: 'trees.jpg', alt: 'A line of trees across open farmland' }
];
async function seedPhotos(fr, key, photos) {
  const p = photos || 'none';
  if (['mock', 'none', 'white', 'black', 'broken', 'gallery'].indexOf(p) < 0) throw new Error(`seedPhotos: photos must be mock, none, white, black, broken or gallery, not ${p}`);
  let cover = null;
  let inv = [];
  let gal = [];
  if (p === 'gallery') gal = GALLERY.map((g) => ({ b64: fs.readFileSync(path.join(MOCK, 'img', g.file)).toString('base64'), alt: g.alt }));
  if (p === 'mock' || p === 'gallery') {
    const m = mockPhotos(key);
    const slots = mockSlots(key);
    const b64 = (f) => fs.readFileSync(f.file).toString('base64');
    cover = m.cover && slots.cover ? { b64: b64(m.cover), alt: m.cover.alt } : null;
    inv = slots.investment ? m.investments.map((x) => ({ b64: b64(x), alt: x.alt })) : [];
  }
  const r = await fr.evaluate(
    async ({ p, cover, inv, investor, gal }) => {
      const NS = window.CVPortal;
      const w = NS.state.ws;
      const t = w.tenant;
      const who = w.investors.find((i) => i.title === investor) || w.investors.find((i) => i.onboarding.status === 'complete' && i.positions.length);
      const ids = [];
      (who ? who.positions : []).forEach((x) => {
        const id = x.offeringId || (x.offering && x.offering.id);
        if (id && ids.indexOf(id) < 0) ids.push(id);
      });
      const offs = ids.map((id) => w.offerings.find((o) => o.id === id)).filter((o) => o && o.status !== 'Exited');
      const fromB64 = (b) => {
        const bin = atob(b);
        const u8 = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
        return new Blob([u8], { type: 'image/jpeg' });
      };
      const solid = (colour) =>
        new Promise((res) => {
          const c = document.createElement('canvas');
          c.width = 2400;
          c.height = 1600;
          const x = c.getContext('2d');
          x.fillStyle = colour;
          x.fillRect(0, 0, c.width, c.height);
          c.toBlob((b) => res(b), 'image/jpeg', 0.9);
        });
      const decode = (blob) =>
        new Promise((res, rej) => {
          const u = URL.createObjectURL(blob);
          const im = new Image();
          im.onload = () => res(im);
          im.onerror = rej;
          im.src = u;
        });
      // console.js fitHero: the longest edge at most 1920, a JPEG data URL of at most 520000 characters
      const heroOf = async (blob) => {
        const im = await decode(blob);
        for (const [max, q] of [[1920, 0.82], [1600, 0.78], [1280, 0.74], [1280, 0.6], [1024, 0.6]]) {
          const k = Math.min(1, max / im.naturalWidth);
          const c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(im.naturalWidth * k));
          c.height = Math.max(1, Math.round(im.naturalHeight * k));
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
          const u = c.toDataURL('image/jpeg', q);
          if (u.length <= 520000) return u;
        }
        return '';
      };
      const accept = async (blob, alt) => {
        const rec = await NS.pictures.accept(new File([blob], 'photo.jpg', { type: 'image/jpeg' }), 'offering');
        const own = t.pictures.find((x) => x.id === rec.id);
        if (own) {
          own.alt = alt || '';
          own.decorative = !alt;
        }
        return rec.id;
      };
      // start from no photos at all
      t.home = Object.assign({}, t.home, { hero: '' });
      offs.forEach((o) => (o.pictures = []));
      let placed = 0;
      if (p === 'gallery') {
        // plan 19-45: every offering (held or open) six described photos, the mockup's eight in turn
        const ids = [];
        for (const g of gal) ids.push(await accept(fromB64(g.b64), g.alt));
        w.offerings.forEach((o, k) => (o.pictures = [0, 1, 2, 3, 4, 5].map((j) => ids[(k + j) % ids.length])));
        placed = offs.length;
        if (cover) t.home.hero = await heroOf(fromB64(cover.b64));
      } else if (p === 'mock') {
        if (cover) t.home.hero = await heroOf(fromB64(cover.b64));
        for (let i = 0; i < offs.length && i < inv.length; i++) {
          offs[i].pictures = [await accept(fromB64(inv[i].b64), inv[i].alt)];
          placed++;
        }
      } else if (p === 'white' || p === 'black') {
        const blob = await solid(p === 'white' ? '#FFFFFF' : '#000000');
        t.home.hero = await heroOf(blob);
        const id = await accept(blob, '');
        offs.forEach((o) => (o.pictures = [id]));
        placed = offs.length;
      } else if (p === 'broken') {
        t.pictures = Array.isArray(t.pictures) ? t.pictures : [];
        offs.forEach((o, i) => {
          const id = 'pic-' + (0xb40c0000 + i).toString(16).padStart(8, '0') + 'deadbeef';
          if (!t.pictures.some((x) => x.id === id)) t.pictures.push({ id, small: '', w: 2400, h: 1600, bytes: 1000, smallBytes: 0, type: 'image/jpeg', kind: 'photo', alt: '', decorative: true, focal: { x: 50, y: 50 }, added: '2026-12-01' });
          o.pictures = [id];
        });
        placed = offs.length;
      }
      NS.app.save(true);
      NS.app.render();
      return { cover: !!t.home.hero, investments: placed, offerings: offs.length };
    },
    { p, cover, inv, investor: INVESTOR, gal }
  );
  await fr.waitForTimeout(400);
  return r;
}

/**
 * Plan 19-47: a notice to Davis Family Trust dated the clock's day carrying a picture: the mockups' stairwell photo uploaded
 * through NS.pictures.accept (slot update) as the sponsor's own upload, or with o.broken a listed record with no file; with
 * o.alt as its description and o.subject as its subject. Saves and draws the page again; resolves to the picture id.
 */
async function seedUpdatePicture(fr, o) {
  o = o || {};
  const b64 = fs.readFileSync(path.join(MOCK, 'img/stairwell.jpg')).toString('base64');
  return fr.evaluate(
    async ({ b64, broken, alt, subject, investor, day }) => {
      const NS = window.CVPortal;
      const w = NS.state.ws;
      const t = w.tenant;
      const inv = w.investors.find((i) => i.title === investor);
      let id;
      if (broken) {
        id = 'pic-' + 'b40c0f00' + 'deadbeef';
        t.pictures = Array.isArray(t.pictures) ? t.pictures : [];
        if (!t.pictures.some((x) => x.id === id)) t.pictures.push({ id, small: '', w: 1600, h: 1067, bytes: 1000, smallBytes: 0, type: 'image/jpeg', kind: 'photo', alt: '', decorative: false, focal: { x: 50, y: 50 }, added: '2026-12-01' });
      } else {
        const bin = atob(b64);
        const u8 = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
        const rec = await NS.pictures.accept(new File([u8], 'stairwell.jpg', { type: 'image/jpeg' }), 'update');
        id = rec.id;
      }
      w.notices = w.notices || [];
      w.notices.push({ id: 'n-p1947', date: day, kind: 'custom', audience: 'all', investors: [inv.id], includePending: true, quarter: '', docName: '', subject, body: 'The four stairwells were finished this week, ahead of the schedule we shared in October.', recipients: [inv.id], sentBy: 'sponsor', sentByName: 'Admin', picture: id, pictureAlt: alt });
      NS.app.save(true);
      NS.app.render();
      return id;
    },
    { b64, broken: !!o.broken, alt: o.alt || 'A motel stairwell painted in pale green, seen from the landing', subject: o.subject || 'Construction update: the stairwells are finished', investor: INVESTOR, day: DAY }
  );
}

/* ---------- opening a screen ---------- */
const SIZES = { desktop: { size: 'desktop', vp: null }, tablet: { size: 'desktop', vp: { width: 1024, height: 768 } }, phone: { size: 'phone', vp: null } };
let shotsMod = null;
const shots = () => {
  if (!shotsMod) shotsMod = require('./shots19.js');
  return shotsMod;
};
async function settle(fr, A, size) {
  await fr.waitForFunction(() => !document.querySelector('#view .rb-wait, #view [aria-busy="true"]'), null, { timeout: 15000 }).catch(() => {});
  await fr.waitForFunction(() => !document.querySelector('#toasts .toast'), null, { timeout: 8000 }).catch(() => {});
  await fr.evaluate(() => {
    const d = document.getElementById('demo');
    if (d) d.style.display = 'none';
  });
  await fr.evaluate(() => (document.fonts ? document.fonts.ready : null)).catch(() => {});
  if (size !== 'phone') await A.page.mouse.move(5, 700);
  await fr.waitForTimeout(300);
}
async function open(S, o) {
  o = o || {};
  const sz = SIZES[o.size || 'desktop'];
  if (!sz) throw new Error(`open: size must be desktop, tablet or phone, not ${o.size}`);
  const screen = o.screen || 'home';
  const sh = shots();
  if (!sh.OPEN[screen]) throw new Error(`open: no screen ${screen} (known: ${Object.keys(sh.OPEN).join(', ')})`);
  const { A } = await X.framedAt(S, sz.size, Object.assign({ page: 'diy.html', freeze: DAY }, o.origin ? { origin: o.origin, root: o.root } : {}));
  if (sz.vp) await A.page.setViewportSize(sz.vp);
  if (o.scheme) await A.page.emulateMedia({ colorScheme: o.scheme });
  const tenant = JSON.parse(JSON.stringify(o.tenant || {}));
  if (o.appearance) tenant.appearance = o.appearance;
  await Y.look(A.context, { firm: FIRM, layout: o.layout || '', tenant: Object.keys(tenant).length ? tenant : null });
  let fr = await A.reload();
  sh.use({ firm: FIRM, investor: INVESTOR });
  if (o.photos) {
    await sh.sample(fr, 'admin');
    await seedPhotos(fr, o.layout || 'office', o.photos);
  }
  const what = await sh.OPEN[screen](fr, A);
  if (o.photos && screen === 'home') await fr.evaluate(() => window.CVPortal.app.render());
  await settle(fr, A, o.size || 'desktop');
  return { A, fr, what };
}

/* ---------- measures ---------- */
const emptyBlocks = (fr) =>
  fr.evaluate(() => {
    const main = document.querySelector('main');
    if (!main) return [];
    const shown = (el) => {
      const s = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return s.display !== 'none' && s.visibility !== 'hidden' && Number(s.opacity) > 0 && r.width > 0 && r.height > 0;
    };
    const out = [];
    Array.from(main.querySelectorAll('*')).forEach((el) => {
      if (!shown(el)) return;
      const r = el.getBoundingClientRect();
      if (r.width < 160 || r.height < 96) return;
      if (/^(IMG|SVG|CANVAS|INPUT|SELECT|TEXTAREA|BUTTON|VIDEO|svg)$/.test(el.tagName)) return;
      if ((el.innerText || '').trim()) return;
      const inside = Array.from(el.querySelectorAll('img, svg, canvas, video, input, select, textarea, button, a[href]')).some(shown);
      if (inside) return;
      out.push(`${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).join('.') : ''} ${Math.round(r.width)}x${Math.round(r.height)}`);
    });
    return out;
  });
const tabular = (fr) =>
  fr.evaluate(() =>
    Array.from(document.querySelectorAll('.ip-num, td.num'))
      .filter((el) => {
        const s = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 0 && r.height > 0 && (el.textContent || '').trim();
      })
      .filter((el) => getComputedStyle(el).fontVariantNumeric.indexOf('tabular-nums') < 0)
      .map((el) => `${el.tagName.toLowerCase()}.${String(el.className).trim().split(/\s+/).join('.')} "${el.textContent.trim().slice(0, 30)}" (${getComputedStyle(el).fontVariantNumeric})`)
  );
const overflow = (fr) => fr.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body ? document.body.scrollWidth : 0) - innerWidth);
const visibleText = (fr) => fr.evaluate(() => (document.body ? document.body.innerText : ''));

/**
 * Every text box over a [data-slot] picture (its element's box overlaps the picture's box and the element is not inside
 * the picture): its colour against the screenshot pixels under its box with the text made transparent; the least ratio.
 * need: 3 at 24px and larger (or 18.66px bold), else 4.5.
 */
async function textOverPhoto(fr, A) {
  const boxes = await fr.evaluate(() => {
    const pics = Array.from(document.querySelectorAll('[data-slot] img'))
      .map((im) => im.getBoundingClientRect())
      .filter((r) => r.width > 0 && r.height > 0);
    if (!pics.length) return [];
    const over = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    const out = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n;
    let i = 0;
    while ((n = walker.nextNode())) {
      if (!n.nodeValue.trim()) continue;
      const el = n.parentElement;
      if (!el || el.closest('[data-slot] img, script, style, #demo')) continue;
      const s = getComputedStyle(el);
      if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0) continue;
      const rg = document.createRange();
      rg.selectNodeContents(n);
      Array.from(rg.getClientRects()).forEach((r) => {
        if (r.width < 2 || r.height < 2) return;
        const pic = pics.find((p) => over(r, p));
        if (!pic) return;
        if (!el.hasAttribute('data-p19-tp')) el.setAttribute('data-p19-tp', String(i++));
        const size = parseFloat(s.fontSize);
        const bold = parseInt(s.fontWeight, 10) >= 700;
        out.push({ id: el.getAttribute('data-p19-tp'), text: n.nodeValue.trim().slice(0, 40), color: s.color, need: size >= 24 || (bold && size >= 18.66) ? 3 : 4.5, x: Math.max(r.left, pic.left), y: Math.max(r.top, pic.top), r: Math.min(r.right, pic.right), b: Math.min(r.bottom, pic.bottom) });
      });
    }
    return out;
  });
  if (!boxes.length) return [];
  await fr.evaluate(() => {
    const st = document.createElement('style');
    st.id = 'p19-tp';
    st.textContent = '[data-p19-tp], [data-p19-tp] * { color: transparent !important; text-shadow: none !important; -webkit-text-stroke: 0 !important; caret-color: transparent !important; }';
    document.head.appendChild(st);
  });
  await fr.waitForTimeout(100);
  const png = await A.page.screenshot({ type: 'png' });
  await fr.evaluate(() => {
    const st = document.getElementById('p19-tp');
    if (st) st.remove();
    document.querySelectorAll('[data-p19-tp]').forEach((el) => el.removeAttribute('data-p19-tp'));
  });
  return fr.evaluate(
    async ({ b64, boxes }) => {
      const im = new Image();
      await new Promise((res, rej) => {
        im.onload = res;
        im.onerror = rej;
        im.src = 'data:image/png;base64,' + b64;
      });
      const c = document.createElement('canvas');
      c.width = im.naturalWidth;
      c.height = im.naturalHeight;
      const x = c.getContext('2d', { willReadFrequently: true });
      x.drawImage(im, 0, 0);
      const k = im.naturalWidth / innerWidth;
      const lin = (v) => {
        v /= 255;
        return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
      };
      const lum = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
      const rgb = (s) => (/rgba?\(([^)]+)\)/.exec(s) || [0, '0,0,0'])[1].split(/[ ,/]+/).filter(Boolean).map(Number);
      return boxes.map((bx) => {
        const [tr, tg, tb] = rgb(bx.color);
        const lt = lum(tr, tg, tb);
        const x0 = Math.max(0, Math.floor(bx.x * k));
        const y0 = Math.max(0, Math.floor(bx.y * k));
        const w = Math.max(1, Math.min(c.width - x0, Math.ceil((bx.r - bx.x) * k)));
        const h = Math.max(1, Math.min(c.height - y0, Math.ceil((bx.b - bx.y) * k)));
        const d = x.getImageData(x0, y0, w, h).data;
        let worst = 99;
        let px = '';
        for (let i = 0; i < d.length; i += 4) {
          const lg = lum(d[i], d[i + 1], d[i + 2]);
          const r = (Math.max(lt, lg) + 0.05) / (Math.min(lt, lg) + 0.05);
          if (r < worst) {
            worst = r;
            px = `rgb(${d[i]}, ${d[i + 1]}, ${d[i + 2]})`;
          }
        }
        return { text: bx.text, color: bx.color, ratio: Math.round(worst * 100) / 100, need: bx.need, px };
      });
    },
    { b64: png.toString('base64'), boxes }
  );
}

/* ---------- the base tree ---------- */
let baseP = null;
const baseCache = {};
function baseCommit() {
  if (process.env.P19_BASE_COMMIT) return process.env.P19_BASE_COMMIT;
  const O = process.env.P19_O || path.join('/tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad', 'exec-19-29');
  try {
    return fs.readFileSync(path.join(O, 'base-commit.txt'), 'utf8').trim();
  } catch (e) {
    return '';
  }
}
function baseTree() {
  if (!baseP)
    baseP = (async () => {
      const commit = baseCommit();
      if (!commit) throw new Error('no base: set P19_BASE_COMMIT to the plan\'s start commit (or write $O/base-commit.txt)');
      delete process.env.P18_BASE;
      process.env.P18_BASE_COMMIT = commit;
      const t = X.baseRoot();
      process.on('exit', () => X.removeTree(t));
      const srv = await X.serveDir(t.dir);
      return { commit, dir: t.dir, origin: srv.origin };
    })();
  return baseP;
}
async function baseText(S, screen, size) {
  const key = `${screen}|${size || 'desktop'}`;
  if (baseCache[key] !== undefined) return baseCache[key];
  const b = await baseTree();
  const { A, fr } = await open(S, { screen, size: size || 'desktop', origin: b.origin, root: b.dir });
  try {
    baseCache[key] = await visibleText(fr);
  } finally {
    await A.context.close().catch(() => {});
  }
  return baseCache[key];
}

module.exports = { Y, X, DAY, FIRM, INVESTOR, MOCK, LAYOUTS, KEYS, readLayouts, mockPhotos, mockSlots, seedPhotos, seedUpdatePicture, open, settle, emptyBlocks, tabular, overflow, textOverPhoto, baseText, baseTree, visibleText };
