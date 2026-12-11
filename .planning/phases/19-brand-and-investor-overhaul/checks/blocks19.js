// gate: browser
// last "BLOCKS19: PASS (parts run: 7)"
// Plan 19-13 (BR-10, BR-11, BR-15, BR-18, BR-24, BR-25, BR-09): the sponsor's blocks as investors see them
// (assets/js/blocks.js NS.blocks.render, compose, doc, ctx, guard, offeringGallery and NS.views['custom-page'];
// assets/css/blocks19.css), measured in the portal itself: diy.html in the sandboxed frame that refuses every connection
// (lib18.framedAt), the sample firm (lib19 FIRM: Ashwell Ridge, else Kestrel Bay) and its first activated investor,
// clock 2026-12-07, the direction stored before the page's scripts run (lib19.look). Pictures are lib19.pictures' files
// (wide.png, webp.webp, gps.jpg, soft.jpg) and pictures drawn on a canvas in the page, all accepted through
// NS.pictures.accept (nothing from the internet). Chromium with the iPhone 13 profile stands in for WebKit (the NOTE line).
// Every screen: no script error, no request outside the page's origin, no vendor word in the investor text.
// Parts:
//   each-block  every type and variant of 19-UI-SPEC §11.2 (39 blocks) drawn through NS.blocks.render in the investor page
//               at 1280 and 390 in both directions: section.ip-block[data-block][data-id] with classes ipb-<type> and
//               ipb-<type>--<variant>, shown, inside the window; sponsor strings '<b>x</b>' show literally (no b element)
//               and 'First line\nSecond line' as one br; links only in Call to action, each href in #investments,
//               #documents, #distributions, #messages, #room, #subscribe-<an open offering id>; a CTA to a closed
//               offering, an outside address or javascript: draws nothing; the common settings: spacing compact <
//               standard < generous, alignment center, width page <= wide <= full = main's width, show on phones only /
//               desktops only, background roles as classes; spacer heights 24 / 48 / 96; no sideways scroll
//   guard       every background role (paper, plate, rail, tint, band, brand) and the tint kind x both directions x light
//               and dark: every text in the block >= 4.5:1 on its ground as measured, and guard(block, ctx) ok with the
//               same ratio (within 0.1); a picture background and a Hero picture-behind: the text's measured contrast over
//               the band layer at its computed opacity composited over the picture's lightest and darkest pixels >= 4.5:1,
//               the layer's opacity = NS.brand.scrim(text, band); a forced failing pair returns { ok: false, ratio < 4.5,
//               need 4.5 }
//   gallery     grid 2 / 3 / 4 columns (columns measured), mosaic (first picture spans two rows, 'View all 9 photos'),
//               slideshow (Previous picture / Next picture 44px buttons, nine thumbnails as buttons with aria-current,
//               '1 of 9', the caption; Next -> '2 of 9'; thumbnail 5 -> '5 of 9'; ArrowRight / ArrowLeft on the focused
//               slideshow; still the same after 10 s: no autoplay), masonry (2 and 3 columns); offeringGallery: A at
//               1280 the mosaic with 'View all 9 photos'; A on the phone the swipe strip (scroll-snap x mandatory, a
//               focusable region named 'Pictures, swipe for more', scrolls inside itself, the page no wider than the
//               window); B on the phone the slideshow without its arrows
//   compose     every template's home document drawn with stub areas: each fixed area once, in document order, holding
//               its stub exactly, data-variant equal to its block's variant (absent when unset); NS.blocks.doc('home',
//               ctx) deep-equals the document drawn (draft with ctx.preview, published without, else
//               pageSchema.defaultsFor(template, 'home', { hero })); latest-offerings hidden is absent; a document
//               missing recent-documents still draws it last; compose without ctx works
//   pictures    an empty Hero is absent for investors and shows 'No picture yet. Choose one from your pictures.' with
//               ctx.editor, with tenant.home.hero unset and set, in a published home and on a custom page; with no draft
//               or published home and tenant.home.hero set the default Hero draws img[data-pic=hero], unset it is absent;
//               ctx from the URL: ?preview19=1&editor=1 gives preview and editor true, no parameter false; an img has
//               its alt, width and height and after hydrate a srcset of two renditions; on the About us page every
//               picture below the first screen is loading=lazy
//   custom-page a published About us page at #p-about-us drawn inside the frame (div.ip, main#main, the nav's About us
//               link aria-current="page"); an unpublished slug, a draft-only slug and an unknown slug land on Home
//   floors      lib19.floors (19-UI-SPEC §15) on the About us page at 375, 390, 1280 and 1440 in both directions (on A's
//               phone tab bar the page is in Menu: there Menu is opened and About us must be its current link)
//   NODE_PATH=$(npm root -g) node blocks19.js [--only each-block,guard,gallery,compose,pictures,custom-page,floors]
// Phase 19 (19-31) re-base: looks A and B are retired; "both directions" -> the two layouts the old directions map to,
// quarterly (A's map) and office (B's map), stored as tenant.theme.layout, in every part (each-block, guard: every background
// role x {quarterly, office} x light/dark, gallery, compose under office, pictures under quarterly, custom-page, floors).
// A's own defaults that some assertions exercise are stored with quarterly (lookOf's fallbacks are the old standard's since
// 19-31): theme.gallery 'grid' (the offering gallery's mosaic and swipe strip) and theme.phoneNav 'tabs' (the About us page
// in Menu on the phone). blocks19.css's A-only editorial rules (italic quote, display-face beside text, ruled facts, ruled
// CTA) were not asserted here; B's edged plates now read --lay-line and --lay-panel-radius (asserted by the guard and floors
// parts as before, and by LAYOUTS19 contrast on custom-page). Every assertion is otherwise unchanged.
// Screenshots: P6_OUT/blocks19.
// The last line is "BLOCKS19: PASS (parts run: N)" or "BLOCKS19: FAIL (parts run: N) - <failed parts>".
process.env.GATE_FRESH = '1'; // every part runs each time
const fs = require('fs');
const os = require('os');
const path = require('path');
const Y = require('./lib19.js');

const X = Y.X;
const L = X.L;
const T = X.T;
const DAY = '2026-12-07';
const MARK = '<b>x</b>';
const LINES = 'First line\nSecond line';
const STAND = Y.copy.TEMPLATES.emptyBlock;
const OUT = () => {
  const d = path.join(L.OUT, 'blocks19');
  fs.mkdirSync(d, { recursive: true });
  return d;
};
L.describeShots([[/^.*\.png$/, 'The sponsor blocks on investor pages (plan 19-13): the name says part, layout (19-31) and width (this tree)']]);

let files = null;
async function pics() {
  if (!files) files = await Y.pictures(fs.mkdtempSync(path.join(os.tmpdir(), 'p19-13-pics-')));
  return files;
}

/* ---------- opening the portal ---------- */
const ev = (fr, fn, a) => fr.evaluate(fn, a === undefined ? null : a);
async function go(fr, h, wait) {
  await fr.evaluate((h) => (location.hash = h), h);
  await fr.waitForTimeout(wait || 700);
  await fr.evaluate(() => document.fonts.ready);
}
/** The sample firm opened, the demo role investor, its first activated investor. */
async function sample(fr) {
  const firm = Y.FIRM;
  const open = () => ev(fr, (id) => !!(window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === id), firm);
  if (!(await open())) {
    await ev(fr, (id) => window.CVPortal.app.setClient(id, 'console'), firm);
    await fr.waitForFunction((id) => !!(window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === id), firm, { timeout: 20000 });
  }
  if (!(await fr.locator('#demo-role').count())) await go(fr, 'console', 700);
  await ev(fr, () => {
    const NS = window.CVPortal;
    const inv = NS.state.ws.investors.find((i) => i.onboarding.status === 'complete' && i.positions.length);
    if (!inv) throw new Error('no activated investor with an investment in the sample');
    NS.state.viewer = inv.id;
  });
  await fr.waitForSelector('#demo-role', { state: 'attached', timeout: 20000 });
  await ev(fr, () => {
    const el = document.getElementById('demo-role');
    el.value = 'investor';
    el.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await fr.waitForFunction(() => window.CVPortal.state.role === 'investor');
  await fr.waitForTimeout(300);
}
const VP = { 1280: null, 1440: { width: 1440, height: 900 }, 390: null, 375: { width: 375, height: 667 } };
/** The sample investor at width w in layout dir (19-31: quarterly or office), o.tenant stored before the page's scripts run. */
// quarterly keeps A's own defaults these parts exercise (the grid gallery, the phone tab bar); lookOf falls back to B's since 19-31
const A_THEME = { theme: { gallery: 'grid', phoneNav: 'tabs' } };
const plainObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const merge = (a, b) => {
  const o = Object.assign({}, a);
  Object.keys(b || {}).forEach((k) => (o[k] = plainObj(a[k]) && plainObj(b[k]) ? merge(a[k], b[k]) : b[k]));
  return o;
};
async function openAt(S, w, dir, o) {
  o = o || {};
  const size = w >= 900 ? 'desktop' : 'phone';
  const { A } = await X.framedAt(S, size, { page: 'diy.html', freeze: DAY });
  if (VP[w]) await A.page.setViewportSize(VP[w]);
  if (['quarterly', 'office'].indexOf(dir) < 0) throw new Error(`openAt: layout quarterly or office, not ${dir}`);
  const tenant = dir === 'quarterly' ? merge(A_THEME, o.tenant || {}) : o.tenant || null;
  await Y.look(A.context, { layout: dir, tenant });
  const fr = await A.reload();
  await sample(fr);
  await go(fr, o.route || 'overview');
  await fr.waitForFunction(() => !document.querySelector('#toasts .toast'), null, { timeout: 8000 }).catch(() => {});
  await hideDemo(fr);
  return { A, fr };
}
const hideDemo = (fr) =>
  ev(fr, () => {
    const d = document.getElementById('demo');
    if (d) d.style.display = 'none';
  });
const blocksReady = (fr) => ev(fr, () => !!(window.CVPortal.blocks && typeof window.CVPortal.blocks.render === 'function' && typeof window.CVPortal.blocks.compose === 'function'));

/** Pictures accepted through NS.pictures.accept: lib19's files, then canvas-drawn ones; resolves to their ids in order. */
async function upload(fr, o) {
  o = o || {};
  const P = await pics();
  const ids = [];
  await ev(fr, () => {
    if (document.getElementById('p19-file')) return;
    const i = document.createElement('input');
    i.type = 'file';
    i.id = 'p19-file';
    i.hidden = true;
    document.body.appendChild(i);
  });
  for (const [file, slot] of [[P.wide, 'cover'], [P.webp, 'gallery'], [P.gps, 'gallery'], [P.soft, 'gallery']]) {
    await fr.setInputFiles('#p19-file', file);
    const r = await ev(fr, async (slot) => {
      try {
        const rec = await window.CVPortal.pictures.accept(document.getElementById('p19-file').files[0], slot);
        return { id: rec.id };
      } catch (e) {
        return { msg: String((e && e.message) || e) };
      }
    }, slot);
    if (!r.id) throw new Error(`a picture was refused: ${r.msg}`);
    ids.push(r.id);
  }
  // canvas pictures, 1600 x 1067: five colours, then (o.bw) one half pure white and half pure black
  const drawn = await ev(fr, async (bw) => {
    const out = [];
    const tones = [['#2f5d50', '#c9a96e'], ['#7a2e3a', '#e8dcc8'], ['#1f3b57', '#8fb3c9'], ['#5b4a3a', '#d9c2a0'], ['#394047', '#b8c4cc']].concat(bw ? [['#ffffff', '#000000']] : []);
    for (let n = 0; n < tones.length; n++) {
      const [a, b] = tones[n];
      const cv = document.createElement('canvas');
      cv.width = 1600;
      cv.height = 1067;
      const x = cv.getContext('2d');
      x.fillStyle = a;
      x.fillRect(0, 0, 1600, 1067);
      x.fillStyle = b;
      if (n === 5) x.fillRect(800, 0, 800, 1067);
      else {
        x.beginPath();
        x.arc(400 + n * 160, 530, 300, 0, Math.PI * 2);
        x.fill();
      }
      const blob = await new Promise((ok) => cv.toBlob(ok, 'image/png'));
      const f = new File([blob], `drawn-${n}.png`, { type: 'image/png' });
      try {
        const rec = await window.CVPortal.pictures.accept(f, 'gallery');
        out.push(rec.id);
      } catch (e) {
        out.push('refused: ' + ((e && e.message) || e));
      }
    }
    return out;
  }, !!o.bw);
  drawn.forEach((id) => {
    if (!/^pic-/.test(id)) throw new Error(`a drawn picture was refused: ${id}`);
    ids.push(id);
  });
  // descriptions, so alt texts can be read back
  await ev(fr, (ids) => {
    const t = window.CVPortal.state.ws.tenant;
    ids.forEach((id, i) => {
      const r = t.pictures.find((p) => p.id === id);
      if (r) r.alt = `Sample picture ${i + 1}`;
    });
  }, ids);
  return ids;
}

/** Draws html into the investor page's content (main .ip-wrap) and gives its pictures their sources. */
const place = (fr, html) =>
  ev(fr, async (html) => {
    const w = document.querySelector('#main .ip-wrap') || document.querySelector('#main');
    w.innerHTML = html;
    if (window.CVPortal.pictures && window.CVPortal.pictures.hydrate) await window.CVPortal.pictures.hydrate(w);
    await Promise.all(Array.from(w.querySelectorAll('img')).map((i) => (i.complete ? null : new Promise((ok) => ((i.onload = ok), (i.onerror = ok), setTimeout(ok, 3000))))));
    return true;
  }, html);

/* ---------- the blocks ---------- */
/** Every type and variant of §11.2 with sponsor strings carrying markup and a line break. */
function allBlocks(p, open) {
  const B = [];
  const nine = p.slice(0, 9);
  const caps = nine.map((x, i) => (i === 0 ? MARK : `Caption ${i + 1}`));
  ['picture-only', 'picture-text-left', 'picture-text-right', 'picture-behind', 'banner'].forEach((v) => B.push({ id: `hero-${v}`, type: 'hero', variant: v, heading: MARK, text: LINES, pictures: [p[0]] }));
  [2, 3, 4].forEach((c) => B.push({ id: `gal-grid-${c}`, type: 'gallery', variant: 'grid', columns: c, mosaic: false, heading: MARK, pictures: nine, captions: caps }));
  B.push({ id: 'gal-mosaic', type: 'gallery', variant: 'grid', columns: 3, mosaic: true, heading: MARK, pictures: nine, captions: caps });
  B.push({ id: 'gal-slides', type: 'gallery', variant: 'slideshow', heading: MARK, pictures: nine, captions: caps });
  [2, 3].forEach((c) => B.push({ id: `gal-mason-${c}`, type: 'gallery', variant: 'masonry', columns: c, heading: MARK, pictures: nine, captions: caps }));
  ['page', 'wide', 'full'].forEach((v) => B.push({ id: `pic-${v}`, type: 'picture', variant: v, caption: MARK, pictures: [p[1]] }));
  ['picture-left', 'picture-right'].forEach((v) => B.push({ id: `pt-${v}`, type: 'picture-text', variant: v, heading: MARK, text: LINES, pictures: [p[2]] }));
  ['2', '3', '4'].forEach((v) => B.push({ id: `team-${v}`, type: 'team', variant: v, heading: '' }));
  B.push({ id: 'quote-rule', type: 'quote', variant: 'rule', quote: LINES, who: MARK, pictures: [p[3]] });
  B.push({ id: 'quote-centered', type: 'quote', variant: 'centered', quote: LINES, who: MARK });
  ['one-column', 'heading-beside'].forEach((v) => B.push({ id: `text-${v}`, type: 'text', variant: v, heading: MARK, text: LINES }));
  const fact = (n) => Array.from({ length: n }, (x, i) => ({ value: i === 0 ? MARK : `${i + 1}0`, label: `Figure ${i + 1}` }));
  [['3', 'paper'], ['4', 'tint'], ['6', 'band']].forEach(([v, on]) => B.push({ id: `facts-${v}-${on}`, type: 'facts', variant: v, on, items: fact(Number(v)) }));
  ['page', 'beside'].forEach((v) => B.push({ id: `map-${v}`, type: 'map', variant: v, caption: MARK, pictures: [p[4]] }));
  ['hairline', 'double'].forEach((v) => B.push({ id: `div-${v}`, type: 'divider', variant: v }));
  ['24', '48', '96'].forEach((v) => B.push({ id: `sp-${v}`, type: 'spacer', variant: v }));
  ['4', '6', '8'].forEach((v) => B.push({ id: `logos-${v}`, type: 'logos', variant: v, pictures: p.slice(0, Number(v)), names: p.slice(0, Number(v)).map((x, i) => (i === 0 ? MARK : `Company ${i + 1}`)) }));
  B.push({ id: 'cta-button', type: 'cta', variant: 'button', action: 'investments' });
  B.push({ id: 'cta-button-text', type: 'cta', variant: 'button-text', line: LINES, action: open ? `subscribe:${open}` : 'documents' });
  return B;
}
/** The common settings: spacing, alignment, width, show on, background roles; and CTAs that must draw nothing. */
function settingBlocks(closed) {
  const t = (id, extra) => Object.assign({ id, type: 'text', variant: 'one-column', heading: 'Setting', text: 'A line of text' }, extra);
  return [
    t('s-compact', { spacing: 'compact' }),
    t('s-standard', { spacing: 'standard' }),
    t('s-generous', { spacing: 'generous' }),
    t('s-center', { align: 'center' }),
    t('s-w-page', { width: 'page', background: { kind: 'color', role: 'plate' } }),
    t('s-w-wide', { width: 'wide', background: { kind: 'color', role: 'plate' } }),
    t('s-w-full', { width: 'full', background: { kind: 'color', role: 'plate' } }),
    t('s-phone-only', { show: { phone: true, desktop: false } }),
    t('s-desk-only', { show: { phone: false, desktop: true } }),
    ...['paper', 'plate', 'rail', 'tint', 'band', 'brand'].map((r) => t(`s-bg-${r}`, { background: { kind: 'color', role: r } })),
    t('s-bg-tint-kind', { background: { kind: 'tint' } }),
    { id: 'cta-documents', type: 'cta', variant: 'button', action: 'documents' },
    { id: 'cta-distributions', type: 'cta', variant: 'button', action: 'distributions' },
    { id: 'cta-messages', type: 'cta', variant: 'button', action: 'messages' },
    { id: 'cta-room', type: 'cta', variant: 'button', action: 'room' },
    { id: 'cta-closed', type: 'cta', variant: 'button', action: `subscribe:${closed}` },
    { id: 'cta-outside', type: 'cta', variant: 'button', action: 'https://example.com/' },
    { id: 'cta-script', type: 'cta', variant: 'button', action: 'javascript:alert(1)' }
  ];
}
const TEAM = (p) => [
  { id: 'tm-1', name: MARK, title: 'Managing Partner', photo: p[5], bio: LINES },
  { id: 'tm-2', name: 'Avery Stone', title: 'Principal', photo: p[6], bio: 'Leads acquisitions.' },
  { id: 'tm-3', name: 'Jordan Hale', title: 'Director', photo: p[7], bio: '' },
  { id: 'tm-4', name: 'Riley Shaw', title: 'Investor relations', photo: '', bio: '' }
];

/** The About us page of the custom-page, pictures and floors parts (sponsor strings are this check's own). */
function aboutDoc(p) {
  return {
    version: 1,
    page: 'custom:about-us',
    blocks: [
      { id: 'b-hero', type: 'hero', variant: 'picture-only', heading: 'About us', text: '', pictures: [p[0]] },
      { id: 'b-text', type: 'text', variant: 'heading-beside', heading: 'Our firm', text: 'We buy and run apartment and medical office buildings.\nWe report to every investor each quarter.' },
      { id: 'b-facts', type: 'facts', variant: '3', on: 'paper', items: [{ value: '$410M', label: 'Property acquired' }, { value: '2,150', label: 'Apartment units' }, { value: '2011', label: 'Founded' }] },
      { id: 'b-pt', type: 'picture-text', variant: 'picture-left', heading: 'How we work', text: 'Each property has its own plan.', pictures: [p[1]] },
      { id: 'b-team', type: 'team', variant: '3', heading: '' },
      { id: 'b-gal', type: 'gallery', variant: 'masonry', columns: 3, heading: 'Our properties', pictures: p.slice(2, 8), captions: [] },
      { id: 'b-quote', type: 'quote', variant: 'rule', quote: 'We invest alongside our investors.', who: 'Managing Partner' },
      { id: 'b-logos', type: 'logos', variant: '4', pictures: p.slice(0, 4), names: ['Company 1', 'Company 2', 'Company 3', 'Company 4'] },
      { id: 'b-cta', type: 'cta', variant: 'button-text', line: 'See every investment you hold.', action: 'investments' }
    ]
  };
}
/** Stores the About us page as published (and the extra custom pages) in the open workspace. */
const publishAbout = (fr, p, extra) =>
  ev(fr, ({ doc, team, extra }) => {
    const NS = window.CVPortal;
    const t = NS.state.ws.tenant;
    t.team = team;
    t.pages = t.pages && typeof t.pages === 'object' ? t.pages : {};
    t.pages.published = Object.assign({}, t.pages.published, { 'custom:about-us': doc });
    t.pages.custom = [{ slug: 'about-us', name: 'About us' }].concat(extra || []);
    NS.app.save(true);
  }, { doc: aboutDoc(p), team: TEAM(p), extra: extra || [] });

/* ---------- measuring ---------- */
/** Per sponsor block drawn: its box, classes, visibility, links, b elements, the marked strings' br counts. */
const survey = (fr) =>
  ev(fr, ({ MARK, LINES }) => {
    const out = {};
    const vw = document.documentElement.clientWidth;
    document.querySelectorAll('#main section.ip-block').forEach((s) => {
      const r = s.getBoundingClientRect();
      const st = getComputedStyle(s);
      const marked = [];
      const walk = (el) => {
        Array.from(el.children).forEach(walk);
        if (el.children.length === 0 || Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim())) {
          const tx = el.textContent;
          if (tx.indexOf(MARK) >= 0 || tx.indexOf('First line') >= 0) marked.push({ tag: el.tagName, mark: tx.indexOf(MARK) >= 0, br: el.querySelectorAll('br').length, both: tx.indexOf('First line') >= 0 && tx.indexOf('Second line') >= 0 });
        }
      };
      walk(s);
      const lines = Array.from(s.querySelectorAll('*')).filter((e) => e.textContent.indexOf('First line') >= 0 && e.textContent.indexOf('Second line') >= 0 && !Array.from(e.children).some((c) => c.textContent.indexOf('First line') >= 0 && c.textContent.indexOf('Second line') >= 0));
      out[s.getAttribute('data-id')] = {
        type: s.getAttribute('data-block'),
        cls: s.className,
        shown: st.display !== 'none' && r.height > 0,
        l: r.left,
        r: r.right,
        w: r.width,
        h: r.height,
        padTop: parseFloat(st.paddingTop),
        inside: r.left >= -0.5 && r.right <= vw + 0.5,
        bold: s.querySelectorAll('b, strong, script, iframe').length,
        marks: s.textContent.split(MARK).length - 1 + Array.from(s.querySelectorAll('img[alt]')).filter((i) => i.getAttribute('alt') === MARK).length,
        linesBr: lines.map((e) => e.querySelectorAll('br').length),
        links: Array.from(s.querySelectorAll('a')).map((a) => ({ href: a.getAttribute('href'), text: a.textContent.trim() })),
        align: (s.querySelector('h2, h3, p') ? getComputedStyle(s.querySelector('h2, h3, p')).textAlign : ''),
        imgs: s.querySelectorAll('img').length
      };
    });
    const main = document.getElementById('main');
    const wrap = document.querySelector('#main .ip-wrap');
    const wcs = wrap ? getComputedStyle(wrap) : null;
    return {
      blocks: out,
      vw,
      sw: document.documentElement.scrollWidth,
      main: main ? main.getBoundingClientRect().width : 0,
      wrapContent: wrap ? wrap.getBoundingClientRect().width - parseFloat(wcs.paddingLeft) - parseFloat(wcs.paddingRight) : 0
    };
  }, { MARK, LINES });

/** Canvas colour of a CSS colour string: '#rrggbb' (alpha dropped) and the alpha. */
const COLOUR_FN = `(c) => { const cv = document.createElement('canvas'); cv.width = cv.height = 1; const x = cv.getContext('2d', { willReadFrequently: true }); x.clearRect(0, 0, 1, 1); x.fillStyle = '#000'; x.fillStyle = c; x.fillRect(0, 0, 1, 1); const d = x.getImageData(0, 0, 1, 1).data; return { hex: '#' + [d[0], d[1], d[2]].map((v) => v.toString(16).padStart(2, '0')).join(''), a: d[3] / 255 }; }`;

/** Every text-bearing element of each sponsor block: its colour and the opaque ground under it (hex). */
const textGrounds = (fr, ids) =>
  ev(fr, ({ ids, COLOUR_FN }) => {
    // eslint-disable-next-line no-eval
    const colour = eval(COLOUR_FN);
    const out = {};
    ids.forEach((id) => {
      const s = document.querySelector(`#main section.ip-block[data-id="${id}"]`);
      if (!s) return (out[id] = null);
      const rows = [];
      s.querySelectorAll('*').forEach((el) => {
        if (!Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim())) return;
        const st = getComputedStyle(el);
        if (st.display === 'none' || st.visibility === 'hidden') return;
        if (el.closest('.ipb-onpic')) return; // text over a picture is measured against the picture (guard part)
        let g = el;
        let bg = null;
        while (g) {
          const c = colour(getComputedStyle(g).backgroundColor);
          if (getComputedStyle(g).backgroundColor !== 'rgba(0, 0, 0, 0)' && c.a > 0.99) {
            bg = c.hex;
            break;
          }
          g = g.parentElement;
        }
        rows.push({ tag: el.tagName.toLowerCase() + (el.className ? '.' + String(el.className).split(' ')[0] : ''), fg: colour(st.color).hex, bg: bg || '#ffffff', text: el.textContent.trim().slice(0, 30) });
      });
      out[id] = rows;
    });
    return out;
  }, { ids, COLOUR_FN });

const ratio = (a, b) => Math.round(X.contrast(a, b) * 100) / 100;

async function common(check, A, fr, label) {
  const nv = X.noVendor(await Y.investorText(fr));
  check(`${label}: no vendor, model or library name on the screen`, nv.ok, nv.hits && nv.hits.slice(0, 3));
  const outside = A.p10.outside.concat(A.net ? A.net.external : []);
  check(`${label}: no request outside the page's origin`, outside.length === 0, outside.slice(0, 3));
  check(`${label}: no script error`, A.errors.length === 0, A.errors.slice(0, 3));
}

/* ---------- parts ---------- */
const ROUTES = ['#investments', '#documents', '#distributions', '#messages', '#room'];

const parts = {
  async 'each-block'({ check, S }) {
    for (const dir of ['quarterly', 'office']) {
      for (const w of [1280, 390]) {
        const label = `${dir} ${w}`;
        const { A, fr } = await openAt(S, w, dir);
        try {
          if (!(await blocksReady(fr))) {
            check(`${label}: NS.blocks.render and compose exist`, false, 'NS.blocks has no render or compose');
            continue;
          }
          const p = await upload(fr);
          const offs = await ev(fr, () => {
            const o = window.CVPortal.state.ws.offerings;
            const open = o.find((x) => x.status === 'Raising');
            const closed = o.find((x) => x.status !== 'Raising');
            return { open: open ? open.id : '', closed: closed ? closed.id : 'no-such-offering' };
          });
          await ev(fr, (team) => (window.CVPortal.state.ws.tenant.team = team), TEAM(p));
          const list = allBlocks(p, offs.open).concat(settingBlocks(offs.closed));
          const html = await ev(fr, (list) => list.map((b) => window.CVPortal.blocks.render(b, window.CVPortal.blocks.ctx(window.CVPortal.state.ws.tenant))).join(''), list);
          await place(fr, html);
          await fr.waitForTimeout(300);
          const m = await survey(fr);
          const B = m.blocks;
          const phone = w < 900;
          // every type and variant
          const drawn = allBlocks(p, offs.open);
          const missing = drawn.filter((b) => !B[b.id]);
          check(`${label}: every type and variant drawn as section.ip-block[data-block][data-id] (${drawn.length - missing.length} of ${drawn.length})`, missing.length === 0, missing.map((b) => b.id));
          const badCls = drawn.filter((b) => B[b.id] && !(B[b.id].type === b.type && B[b.id].cls.split(/\s+/).indexOf(`ipb-${b.type}`) >= 0 && B[b.id].cls.split(/\s+/).indexOf(`ipb-${b.type}--${b.variant}`) >= 0));
          check(`${label}: classes ipb-<type> and ipb-<type>--<variant> on every block`, badCls.length === 0, badCls.map((b) => `${b.id}: ${B[b.id].cls}`));
          const hidden = drawn.filter((b) => B[b.id] && !B[b.id].shown);
          check(`${label}: every block shown`, hidden.length === 0, hidden.map((b) => b.id));
          const out = Object.keys(B).filter((k) => B[k].shown && !B[k].inside);
          check(`${label}: every block inside the window (${out.length} outside)`, out.length === 0, out.map((k) => `${k} ${Math.round(B[k].l)}..${Math.round(B[k].r)} of ${m.vw}`));
          check(`${label}: no sideways scroll (${m.sw} <= ${m.vw})`, m.sw <= m.vw, { sw: m.sw, vw: m.vw });
          // strings as text
          const bold = Object.keys(B).filter((k) => B[k].bold);
          check(`${label}: no b, strong, script or iframe element made from a sponsor string`, bold.length === 0, bold);
          const withMark = drawn.filter((b) => b.type !== 'divider' && b.type !== 'spacer' && b.type !== 'cta' && B[b.id] && B[b.id].marks < 1);
          check(`${label}: '<b>x</b>' shows literally (as text, or as a logo's alt) in every block that carries it`, withMark.length === 0, withMark.map((b) => b.id));
          const brs = drawn.filter((b) => (b.text === LINES || b.quote === LINES || b.line === LINES) && B[b.id] && !(B[b.id].linesBr.length >= 1 && B[b.id].linesBr.every((n) => n === 1)));
          check(`${label}: 'First line\\nSecond line' drawn with exactly one br`, brs.length === 0, brs.map((b) => `${b.id}: ${JSON.stringify(B[b.id].linesBr)}`));
          // links: only Call to action, only the fixed routes
          const linked = Object.keys(B).filter((k) => B[k].type !== 'cta' && B[k].links.length);
          check(`${label}: no link in any block but Call to action`, linked.length === 0, linked.map((k) => `${k}: ${JSON.stringify(B[k].links)}`));
          const allowed = ROUTES.concat(offs.open ? [`#subscribe-${offs.open}`] : []);
          const ctas = Object.keys(B).filter((k) => B[k].type === 'cta');
          const badHref = ctas.filter((k) => B[k].links.length !== 1 || allowed.indexOf(B[k].links[0].href) < 0);
          check(`${label}: each Call to action one link with an allowed href`, badHref.length === 0, badHref.map((k) => `${k}: ${JSON.stringify(B[k].links)}`));
          const want = { 'cta-button': ['#investments', 'View investments'], 'cta-documents': ['#documents', 'View documents'], 'cta-distributions': ['#distributions', 'View distributions'], 'cta-messages': ['#messages', 'Open Messages'], 'cta-room': ['#room', 'Open the data room'] };
          if (offs.open) want['cta-button-text'] = [`#subscribe-${offs.open}`, 'Review and subscribe'];
          const wrong = Object.keys(want).filter((k) => !B[k] || !B[k].links[0] || B[k].links[0].href !== want[k][0] || B[k].links[0].text !== want[k][1]);
          check(`${label}: each action's label and route from the fixed list`, wrong.length === 0, wrong.map((k) => `${k}: ${B[k] ? JSON.stringify(B[k].links) : 'absent'}`));
          const leaked = ['cta-closed', 'cta-outside', 'cta-script'].filter((k) => B[k]);
          check(`${label}: a CTA to a closed offering, an outside address or javascript: draws nothing`, leaked.length === 0, leaked);
          // the common settings
          const sp = ['s-compact', 's-standard', 's-generous'].map((k) => (B[k] ? B[k].padTop : -1));
          check(`${label}: spacing compact < standard < generous (${sp.join(' < ')})`, sp[0] > 0 && sp[0] < sp[1] && sp[1] < sp[2], sp);
          check(`${label}: alignment center centres the text (${B['s-center'] && B['s-center'].align})`, !!B['s-center'] && B['s-center'].align === 'center', B['s-center']);
          const wd = ['s-w-page', 's-w-wide', 's-w-full'].map((k) => (B[k] ? Math.round(B[k].w) : -1));
          check(`${label}: width page ${wd[0]} <= wide ${wd[1]} <= full ${wd[2]} = main ${Math.round(m.main)}; page = the content width ${Math.round(m.wrapContent)}`, wd[0] > 0 && wd[0] <= wd[1] && wd[1] <= wd[2] && Math.abs(wd[2] - m.main) <= 1 && Math.abs(wd[0] - m.wrapContent) <= 1 && (phone || wd[0] < wd[2]), { wd, main: m.main, content: m.wrapContent });
          const po = B['s-phone-only'];
          const dk = B['s-desk-only'];
          check(`${label}: show on ${phone ? 'phones only shown, desktops only hidden' : 'desktops only shown, phones only hidden'}`, !!po && !!dk && (phone ? po.shown && !dk.shown : !po.shown && dk.shown), { po, dk });
          const roles = ['paper', 'plate', 'rail', 'tint', 'band', 'brand'].filter((r) => !B[`s-bg-${r}`] || B[`s-bg-${r}`].cls.split(/\s+/).indexOf(`ipb-bg-${r}`) < 0);
          check(`${label}: background roles drawn as classes ipb-bg-<role>`, roles.length === 0, roles);
          if (!phone) {
            const hs = ['24', '48', '96'].map((v) => (B[`sp-${v}`] ? Math.round(B[`sp-${v}`].h) : -1));
            check(`${label}: spacer heights 24 / 48 / 96 (${hs.join(' / ')})`, hs[0] === 24 && hs[1] === 48 && hs[2] === 96, hs);
          }
          await Y.shot(A.page, OUT(), `each-block-${dir}-${w}`);
          await common(check, A, fr, label);
        } finally {
          await A.context.close();
        }
      }
    }
  },

  async guard({ check, S }) {
    for (const dir of ['quarterly', 'office']) {
      for (const scheme of ['light', 'dark']) {
        const label = `${dir} ${scheme}`;
        const { A, fr } = await openAt(S, 1280, dir, { tenant: { appearance: scheme } });
        try {
          if (!(await blocksReady(fr)) || !(await ev(fr, () => typeof window.CVPortal.blocks.guard === 'function'))) {
            check(`${label}: NS.blocks.guard exists`, false, 'no NS.blocks.guard');
            continue;
          }
          const theme = await ev(fr, () => document.documentElement.getAttribute('data-theme'));
          check(`${label}: the page is in the ${scheme} appearance (data-theme ${theme})`, theme === scheme, theme);
          const p = await upload(fr, { bw: true });
          const bw = p[p.length - 1];
          const roles = ['paper', 'plate', 'rail', 'tint', 'band', 'brand'];
          const list = roles
            .map((r) => ({ id: `g-${r}`, type: 'text', variant: 'one-column', heading: 'Heading on ' + r, text: 'Body text on ' + r, background: { kind: 'color', role: r } }))
            .concat(roles.map((r) => ({ id: `gq-${r}`, type: 'quote', variant: 'rule', quote: 'A quote on ' + r, who: 'Who said it', background: { kind: 'color', role: r } })))
            .concat(roles.map((r) => ({ id: `gf-${r}`, type: 'facts', variant: '3', on: 'paper', items: [{ value: '10', label: 'One' }, { value: '20', label: 'Two' }, { value: '30', label: 'Three' }], background: { kind: 'color', role: r } })))
            .concat([
              { id: 'g-tint-kind', type: 'text', variant: 'one-column', heading: 'Tint', text: 'Body text on the tint', background: { kind: 'tint' } },
              { id: 'g-none', type: 'text', variant: 'one-column', heading: 'None', text: 'Body text on the page' },
              { id: 'gf-on-tint', type: 'facts', variant: '3', on: 'tint', items: [{ value: '1', label: 'One' }] },
              { id: 'gf-on-band', type: 'facts', variant: '3', on: 'band', items: [{ value: '1', label: 'One' }] },
              { id: 'g-pic', type: 'text', variant: 'one-column', heading: 'Over a picture', text: 'Body text over the picture', background: { kind: 'picture', picture: bw } },
              { id: 'g-hero-behind', type: 'hero', variant: 'picture-behind', heading: 'Over a picture', text: 'Hero text over the picture', pictures: [bw] }
            ]);
          const res = await ev(fr, (list) => {
            const NS = window.CVPortal;
            const ctx = NS.blocks.ctx(NS.state.ws.tenant);
            return { html: list.map((b) => NS.blocks.render(b, ctx)).join(''), guard: list.map((b) => ({ id: b.id, g: NS.blocks.guard(b, ctx) })) };
          }, list);
          await place(fr, res.html);
          await fr.waitForTimeout(300);
          const solid = list.filter((b) => !b.background || b.background.kind !== 'picture').filter((b) => b.type !== 'hero');
          const rows = await textGrounds(fr, solid.map((b) => b.id));
          for (const b of solid) {
            const r = rows[b.id];
            if (!r || !r.length) {
              check(`${label}: ${b.id} drawn with text`, false, r);
              continue;
            }
            const worst = r.map((x) => ({ x, k: ratio(x.fg, x.bg) })).sort((a, c) => a.k - c.k)[0];
            check(`${label}: ${b.id}: every text >= 4.5:1 measured (worst ${worst.k}:1, ${worst.x.tag} ${worst.x.fg} on ${worst.x.bg})`, worst.k >= 4.5, r.slice(0, 4));
          }
          // guard agrees with the measured heading of each role
          for (const r of roles.concat(['tint-kind'])) {
            const id = `g-${r}`;
            const g = (res.guard.find((x) => x.id === id) || {}).g || {};
            const row = (rows[id] || []).find((x) => /^h/.test(x.tag));
            const k = row ? ratio(row.fg, row.bg) : 0;
            check(`${label}: guard(${id}) ok with ratio ${g.ratio} within 0.1 of the measured ${k}, need 4.5`, g.ok === true && g.need === 4.5 && Math.abs(Number(g.ratio) - k) <= 0.1, g);
          }
          // text over a picture: the band layer at the guard's opacity over the picture's lightest and darkest pixels
          const over = await ev(fr, ({ ids, COLOUR_FN }) => {
            // eslint-disable-next-line no-eval
            const colour = eval(COLOUR_FN);
            const NS = window.CVPortal;
            return ids.map((id) => {
              const s = document.querySelector(`#main section.ip-block[data-id="${id}"]`);
              if (!s) return { id, missing: true };
              const img = s.querySelector('img[data-pic]');
              const layer = s.querySelector('.ipb-onpic');
              const text = layer && Array.from(layer.querySelectorAll('*')).filter((e) => Array.from(e.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim()));
              if (!img || !layer || !text.length) return { id, img: !!img, layer: !!layer };
              const cv = document.createElement('canvas');
              cv.width = img.naturalWidth;
              cv.height = img.naturalHeight;
              const x = cv.getContext('2d', { willReadFrequently: true });
              x.drawImage(img, 0, 0);
              const d = x.getImageData(0, 0, cv.width, cv.height).data;
              const lum = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
              let hi = [0, 0, 0];
              let lo = [255, 255, 255];
              for (let i = 0; i < d.length; i += 4 * 7) {
                if (lum(d[i], d[i + 1], d[i + 2]) > lum(hi[0], hi[1], hi[2])) hi = [d[i], d[i + 1], d[i + 2]];
                if (lum(d[i], d[i + 1], d[i + 2]) < lum(lo[0], lo[1], lo[2])) lo = [d[i], d[i + 1], d[i + 2]];
              }
              const ls = getComputedStyle(layer, '::before');
              const own = getComputedStyle(layer);
              const scrimEl = s.querySelector('.ipb-scrim');
              const sst = scrimEl ? getComputedStyle(scrimEl) : null;
              const band = sst ? colour(sst.backgroundColor) : null;
              const op = sst ? Number(sst.opacity) * band.a : 0;
              const hex = (rgb) => '#' + rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
              const blend = (px) => {
                const b = band.hex.slice(1).match(/../g).map((h) => parseInt(h, 16));
                return hex(b.map((v, i) => op * v + (1 - op) * px[i]));
              };
              const fgs = text.map((e) => colour(getComputedStyle(e).color).hex);
              const body = getComputedStyle(document.body);
              const tok = (k) => colour(body.getPropertyValue(k).trim()).hex;
              return { id, hi: hex(hi), lo: hex(lo), op, fgs, overHi: band ? blend(hi) : '', overLo: band ? blend(lo) : '', want: NS.brand.scrim(fgs[0], band ? band.hex : tok('--band')), bandTok: tok('--band'), band: band && band.hex, under: !!scrimEl && scrimEl.parentElement === layer, own: own.position, ls: ls.content };
            });
          }, { ids: ['g-pic', 'g-hero-behind'], COLOUR_FN });
          for (const o of over) {
            if (!o.fgs) {
              check(`${label}: ${o.id}: a picture with a .ipb-onpic text layer holding a .ipb-scrim`, false, o);
              continue;
            }
            const ks = o.fgs.map((f) => Math.min(ratio(f, o.overHi), ratio(f, o.overLo)));
            const k = Math.min(...ks);
            check(`${label}: ${o.id}: text over the picture's lightest (${o.hi}) and darkest (${o.lo}) pixels under the band at ${o.op} >= 4.5:1 (worst ${k}:1)`, k >= 4.5 && o.hi === '#ffffff' && o.lo === '#000000', o);
            check(`${label}: ${o.id}: the layer is the band colour at NS.brand.scrim's opacity (${o.op} = ${o.want})`, o.band === o.bandTok && o.want != null && Math.abs(o.op - o.want) <= 0.01, o);
            const g = (res.guard.find((x) => x.id === o.id) || {}).g || {};
            check(`${label}: guard(${o.id}) ok over the picture`, g.ok === true && g.need === 4.5 && Number(g.ratio) >= 4.5, g);
          }
          // a forced failing pair
          const f = await ev(fr, () => window.CVPortal.blocks.guard({ id: 'x', type: 'text', variant: 'one-column', heading: 'x', background: { kind: 'color', role: 'paper' } }, Object.assign(window.CVPortal.blocks.ctx(window.CVPortal.state.ws.tenant), { tokens: { page: '#777777', fg: '#8a8a8a', 'fg-2': '#909090' } })));
          check(`${label}: a forced failing pair: guard { ok: false, ratio < 4.5, need 4.5 } (${JSON.stringify(f)})`, f && f.ok === false && Number(f.ratio) < 4.5 && f.need === 4.5, f);
          await Y.shot(A.page, OUT(), `guard-${dir}-${scheme}`);
          await common(check, A, fr, label);
        } finally {
          await A.context.close();
        }
      }
    }
  },

  async gallery({ check, S }) {
    // the gallery block's modes (B 1280) and the offering gallery: A 1280, A phone, B phone
    for (const [dir, w] of [['office', 1280], ['quarterly', 1280], ['quarterly', 390], ['office', 390]]) {
      const label = `${dir} ${w}`;
      const { A, fr } = await openAt(S, w, dir);
      try {
        if (!(await blocksReady(fr)) || !(await ev(fr, () => typeof window.CVPortal.blocks.offeringGallery === 'function'))) {
          check(`${label}: NS.blocks.offeringGallery exists`, false, 'missing');
          continue;
        }
        const p = await upload(fr);
        const nine = p.slice(0, 9);
        if (dir === 'office' && w === 1280) {
          const list = [2, 3, 4]
            .map((c) => ({ id: `g${c}`, type: 'gallery', variant: 'grid', columns: c, mosaic: false, pictures: nine }))
            .concat([
              { id: 'gm', type: 'gallery', variant: 'grid', columns: 3, mosaic: true, pictures: nine },
              { id: 'gs', type: 'gallery', variant: 'slideshow', pictures: nine, captions: nine.map((x, i) => `Caption ${i + 1}`) },
              { id: 'gn2', type: 'gallery', variant: 'masonry', columns: 2, pictures: nine },
              { id: 'gn3', type: 'gallery', variant: 'masonry', columns: 3, pictures: nine }
            ]);
          const html = await ev(fr, (list) => list.map((b) => window.CVPortal.blocks.render(b, window.CVPortal.blocks.ctx(window.CVPortal.state.ws.tenant))).join(''), list);
          await place(fr, html);
          await fr.waitForTimeout(300);
          const cols = await ev(fr, () =>
            ['g2', 'g3', 'g4'].map((id) => {
              const s = document.querySelector(`section[data-id="${id}"]`);
              if (!s) return -1;
              const figs = Array.from(s.querySelectorAll('.ipg-grid > *')).map((f) => f.getBoundingClientRect());
              if (!figs.length) return 0;
              const top = Math.min(...figs.map((r) => r.top));
              return figs.filter((r) => Math.abs(r.top - top) < 2).length;
            })
          );
          check(`grid 2 / 3 / 4 columns measured (${cols.join(' / ')})`, cols[0] === 2 && cols[1] === 3 && cols[2] === 4, cols);
          const mo = await ev(fr, () => {
            const s = document.querySelector('section[data-id="gm"]');
            if (!s) return null;
            const f = Array.from(s.querySelectorAll('.ipg-grid > *')).map((e) => e.getBoundingClientRect());
            const all = s.querySelector('summary, button');
            return { n: f.length, h0: f[0] ? f[0].height : 0, h1: f[1] ? f[1].height : 0, all: all ? all.textContent.trim() : '', allH: all ? all.getBoundingClientRect().height : 0 };
          });
          check(`mosaic: the first picture spans two rows (${mo && Math.round(mo.h0)} > 1.5 x ${mo && Math.round(mo.h1)}) and '${mo && mo.all}' is 'View all 9 photos'`, !!mo && mo.h0 > 1.5 * mo.h1 && mo.all === 'View all 9 photos' && Y.copy.has(mo.all, 'viewAllPhotos') && mo.allH >= 44, mo);
          const masonry = await ev(fr, () => ['gn2', 'gn3'].map((id) => {
            const g = document.querySelector(`section[data-id="${id}"] .ipg-masonry`);
            return g ? getComputedStyle(g).columnCount : '';
          }));
          check(`masonry 2 and 3 columns (${masonry.join(', ')})`, masonry[0] === '2' && masonry[1] === '3', masonry);
          // the slideshow
          const sl = () =>
            ev(fr, () => {
              const s = document.querySelector('section[data-id="gs"]');
              if (!s) return null;
              const box = (e) => (e ? e.getBoundingClientRect() : { width: 0, height: 0 });
              const prev = s.querySelector('button[aria-label="Previous picture"]');
              const next = s.querySelector('button[aria-label="Next picture"]');
              const thumbs = Array.from(s.querySelectorAll('button[aria-label^="Picture "]'));
              const shown = Array.from(s.querySelectorAll('.ipg-slide')).filter((x) => !x.hidden && getComputedStyle(x).display !== 'none');
              const count = s.querySelector('.ipg-count');
              const cap = s.querySelector('.ipg-cap');
              return {
                prev: !!prev, next: !!next, prevW: box(prev).width, prevH: box(prev).height, nextW: box(next).width, nextH: box(next).height,
                thumbs: thumbs.length, thumbNames: thumbs.map((t) => t.getAttribute('aria-label')), thumbBtn: thumbs.every((t) => t.tagName === 'BUTTON' && t.type === 'button'),
                current: thumbs.map((t, i) => (t.getAttribute('aria-current') === 'true' ? i + 1 : 0)).filter(Boolean), thumbH: Math.min(...thumbs.map((t) => box(t).height)),
                count: count ? count.textContent.trim() : '', cap: cap ? cap.textContent.trim() : '', shown: shown.length, shownPic: shown[0] && shown[0].querySelector('img') ? shown[0].querySelector('img').getAttribute('data-pic') : ''
              };
            });
          let s1 = await sl();
          check(`slideshow: Previous picture and Next picture buttons at least 44px (${s1 && `${Math.round(s1.prevW)}x${Math.round(s1.prevH)}, ${Math.round(s1.nextW)}x${Math.round(s1.nextH)}`})`, !!s1 && s1.prev && s1.next && s1.prevW >= 44 && s1.prevH >= 44 && s1.nextW >= 44 && s1.nextH >= 44, s1);
          check(`slideshow: nine thumbnails as buttons named Picture 1..9, the first aria-current, at least 44px tall (${s1 && s1.thumbs}, current ${s1 && s1.current})`, !!s1 && s1.thumbs === 9 && s1.thumbBtn && s1.thumbNames.join() === nine.map((x, i) => `Picture ${i + 1}`).join() && s1.current.join() === '1' && s1.thumbH >= 44, s1);
          check(`slideshow: '${s1 && s1.count}' is '1 of 9', the caption 'Caption 1', one slide shown (the first picture)`, !!s1 && s1.count === '1 of 9' && Y.copy.has(s1.count, 'slideOf') && s1.cap === 'Caption 1' && s1.shown === 1 && s1.shownPic === nine[0], s1);
          if (s1 && s1.next) {
            await fr.click('section[data-id="gs"] button[aria-label="Next picture"]');
            await fr.waitForTimeout(200);
            s1 = await sl();
            check(`slideshow: Next -> '${s1.count}' (2 of 9), thumbnail 2 current, the second picture shown`, s1.count === '2 of 9' && s1.current.join() === '2' && s1.shownPic === nine[1] && s1.cap === 'Caption 2', s1);
            await fr.click('section[data-id="gs"] button[aria-label="Picture 5"]');
            await fr.waitForTimeout(200);
            s1 = await sl();
            check(`slideshow: thumbnail 5 -> '${s1.count}' (5 of 9)`, s1.count === '5 of 9' && s1.current.join() === '5' && s1.shownPic === nine[4], s1);
            await ev(fr, () => document.querySelector('section[data-id="gs"] .ipg-slides').focus());
            await A.page.keyboard.press('ArrowRight');
            await fr.waitForTimeout(200);
            const r1 = await sl();
            await A.page.keyboard.press('ArrowLeft');
            await fr.waitForTimeout(200);
            const r2 = await sl();
            check(`slideshow: ArrowRight on the focused slideshow -> '${r1.count}' (6 of 9), ArrowLeft -> '${r2.count}' (5 of 9)`, r1.count === '6 of 9' && r2.count === '5 of 9', { r1: r1.count, r2: r2.count });
            await fr.waitForTimeout(10500);
            const r3 = await sl();
            check(`slideshow: no autoplay: after 10 s still '${r3.count}'`, r3.count === '5 of 9' && r3.shownPic === nine[4], r3.count);
          }
          await Y.shot(A.page, OUT(), `gallery-modes-b-1280`);
        } else {
          // the offering gallery: the first offering's pictures, the direction's mode
          const html = await ev(fr, (nine) => {
            const NS = window.CVPortal;
            const o = NS.state.ws.offerings[0];
            o.pictures = nine.map((id, i) => ({ id, caption: `Caption ${i + 1}` }));
            delete o.gallery;
            return NS.blocks.offeringGallery(o, NS.blocks.ctx(NS.state.ws.tenant));
          }, nine);
          await place(fr, html);
          await fr.waitForTimeout(300);
          const g = await ev(fr, () => {
            const vis = (e) => !!e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0;
            const strip = document.querySelector('#main [role="region"][aria-label="Pictures, swipe for more"]');
            const mosaic = document.querySelector('#main .ipg-mosaic');
            const slides = document.querySelector('#main .ipg-slides');
            const prev = document.querySelector('#main button[aria-label="Previous picture"]');
            const next = document.querySelector('#main button[aria-label="Next picture"]');
            const all = document.querySelector('#main .ipg-all summary, #main .ipg-all button');
            const st = strip ? getComputedStyle(strip) : null;
            return {
              strip: vis(strip), tab: strip ? strip.getAttribute('tabindex') : null, snap: st ? st.scrollSnapType : '', scrolls: strip ? strip.scrollWidth > strip.clientWidth + 1 : false,
              mosaic: vis(mosaic), slides: vis(slides), prev: vis(prev), next: vis(next), thumbs: document.querySelectorAll('#main .ipg-slides button[aria-label^="Picture "]').length,
              all: all && vis(all) ? all.textContent.trim() : '', sw: document.documentElement.scrollWidth, vw: document.documentElement.clientWidth,
              lazy: Array.from(document.querySelectorAll('#main img[data-pic]')).slice(1).every((i) => i.getAttribute('loading') === 'lazy')
            };
          });
          if (dir === 'quarterly' && w === 1280) check(`quarterly 1280: the offering gallery is the mosaic with 'View all 9 photos' (${g.all})`, g.mosaic && g.all === 'View all 9 photos' && !g.strip && !g.slides, g);
          if (dir === 'quarterly' && w === 390) {
            check(`quarterly phone: the swipe strip shown, the mosaic hidden`, g.strip && !g.mosaic, g);
            check(`quarterly phone: the strip a focusable region named 'Pictures, swipe for more' (tabindex ${g.tab}), scroll-snap ${g.snap}, scrolling inside itself`, g.tab === '0' && /x mandatory/.test(g.snap) && g.scrolls, g);
            check(`quarterly phone: the page no wider than the window (${g.sw} <= ${g.vw})`, g.sw <= g.vw, g);
          }
          if (dir === 'office' && w === 390) check(`office phone: the slideshow without its arrows (slides ${g.slides}, prev ${g.prev}, next ${g.next}, thumbnails ${g.thumbs})`, g.slides && !g.prev && !g.next && g.thumbs === 9 && g.sw <= g.vw, g);
          check(`${label}: every picture after the first is loading=lazy`, g.lazy, g.lazy);
          await Y.shot(A.page, OUT(), `gallery-offering-${dir}-${w}`);
        }
        await common(check, A, fr, label);
      } finally {
        await A.context.close();
      }
    }
  },

  async compose({ check, S }) {
    const { A, fr } = await openAt(S, 1280, 'office');
    try {
      if (!(await blocksReady(fr)) || !(await ev(fr, () => typeof window.CVPortal.blocks.doc === 'function' && typeof window.CVPortal.blocks.ctx === 'function'))) {
        check('NS.blocks.compose, doc and ctx exist', false, 'missing');
        return;
      }
      const r = await ev(fr, () => {
        const NS = window.CVPortal;
        const t = NS.state.ws.tenant;
        const PS = NS.pageSchema;
        const areas = {};
        PS.PAGES.home.areas.forEach((a) => (areas[a] = `<p class="p19-stub" data-stub="${a}">Stub ${a}</p>`));
        const read = (html) => {
          const d = document.createElement('div');
          d.innerHTML = html;
          const secs = Array.from(d.querySelectorAll('section.ip-area'));
          return {
            order: secs.map((s) => s.getAttribute('data-area')),
            variants: secs.map((s) => (s.hasAttribute('data-variant') ? s.getAttribute('data-variant') : null)),
            exact: secs.every((s) => s.innerHTML === areas[s.getAttribute('data-area')]),
            blocks: Array.from(d.children).map((c) => (c.classList.contains('ip-area') ? 'f:' + c.getAttribute('data-area') : c.classList.contains('ip-block') ? 'b:' + c.getAttribute('data-id') : '?'))
          };
        };
        const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
        const out = { templates: [] };
        const hadHero = !!(t.home && t.home.hero);
        delete t.pages;
        delete t.draft;
        t.theme = t.theme || {};
        for (const tpl of ['prospectus', 'private-bank', 'portfolio-first', 'statement']) {
          t.theme.template = tpl;
          const ctx = NS.blocks.ctx(t);
          const doc = NS.blocks.doc('home', ctx);
          const want = PS.defaultsFor(tpl, 'home', { hero: hadHero });
          const g = read(NS.blocks.compose('home', areas, ctx));
          const fixedDoc = doc.blocks.filter((b) => b.type === 'fixed' && !(b.hidden && PS.PAGES.home.hideable.indexOf(b.area) >= 0));
          out.templates.push({
            tpl,
            docOk: same(doc, want),
            orderOk: same(g.order, fixedDoc.map((b) => b.area)),
            once: g.order.length === new Set(g.order).size && PS.PAGES.home.areas.every((a) => g.order.indexOf(a) >= 0),
            variantsOk: same(g.variants, fixedDoc.map((b) => (b.variant === undefined ? null : b.variant))),
            exact: g.exact,
            order: g.order,
            variants: g.variants
          });
        }
        // published, draft and preview
        t.theme.template = 'private-bank';
        const pub = PS.defaultsFor('private-bank', 'home', {});
        pub.blocks.forEach((b) => {
          if (b.area === 'latest-offerings') b.hidden = true;
          if (b.area === 'investments') b.variant = 'cards';
        });
        pub.blocks = pub.blocks.filter((b) => b.area !== 'recent-documents');
        const draft = PS.defaultsFor('statement', 'home', {});
        draft.blocks.forEach((b) => b.area === 'investments' && (b.variant = 'rows'));
        t.pages = { published: { home: pub } };
        t.draft = { pages: { home: draft } };
        const inv = Object.assign(NS.blocks.ctx(t), { preview: false, editor: false });
        const pre = Object.assign(NS.blocks.ctx(t), { preview: true });
        const gp = read(NS.blocks.compose('home', areas, inv));
        const gd = read(NS.blocks.compose('home', areas, pre));
        out.published = { doc: same(NS.blocks.doc('home', inv), pub), order: gp.order, variants: gp.variants, exact: gp.exact };
        out.draft = { doc: same(NS.blocks.doc('home', pre), draft), order: gd.order, variants: gd.variants, want: draft.blocks.filter((b) => b.type === 'fixed').map((b) => b.area) };
        // compose without ctx: filled from NS.blocks.ctx(the open tenant)
        let bare = null;
        try {
          bare = read(NS.blocks.compose('home', areas));
        } catch (e) {
          bare = { error: String(e) };
        }
        out.bare = bare;
        out.pubWant = pub.blocks.filter((b) => b.type === 'fixed' && !b.hidden).map((b) => b.area);
        return out;
      });
      r.templates.forEach((x) => {
        check(`${x.tpl}: NS.blocks.doc('home', ctx) deep-equals pageSchema.defaultsFor('${x.tpl}', 'home', { hero })`, x.docOk, x);
        check(`${x.tpl}: each fixed area once, in document order (${x.order.join(', ')})`, x.orderOk && x.once, x);
        check(`${x.tpl}: data-variant equals each fixed block's variant, absent when unset (${x.variants.map(String).join(', ')})`, x.variantsOk, x);
        check(`${x.tpl}: each area holds its stub exactly`, x.exact, x);
      });
      const pw = r.pubWant.concat(['recent-documents']);
      check(`published home: doc deep-equals the published document; latest-offerings hidden is absent; recent-documents missing from it is drawn last (${r.published.order.join(', ')})`, r.published.doc && JSON.stringify(r.published.order) === JSON.stringify(pw) && r.published.exact, r.published);
      check(`published home: investments data-variant 'cards' from the published document`, r.published.variants[r.published.order.indexOf('investments')] === 'cards', r.published.variants);
      check(`ctx.preview: doc and the drawing follow the draft (${r.draft.order.join(', ')})`, r.draft.doc && JSON.stringify(r.draft.order) === JSON.stringify(r.draft.want) && r.draft.variants[r.draft.order.indexOf('investments')] === 'rows', r.draft);
      check(`compose without ctx draws the investor's (published) home`, !!r.bare && !r.bare.error && JSON.stringify(r.bare.order) === JSON.stringify(pw), r.bare);
      await common(check, A, fr, 'compose');
    } finally {
      await A.context.close();
    }
  },

  async pictures({ check, S }) {
    const { A, fr } = await openAt(S, 1280, 'quarterly');
    try {
      if (!(await blocksReady(fr))) {
        check('NS.blocks exists', false, 'missing');
        return;
      }
      const p = await upload(fr);
      const heroUrl = await ev(fr, () => {
        const cv = document.createElement('canvas');
        cv.width = 64;
        cv.height = 27;
        const x = cv.getContext('2d');
        x.fillStyle = '#2f5d50';
        x.fillRect(0, 0, 64, 27);
        return cv.toDataURL('image/png');
      });
      const r = await ev(fr, ({ heroUrl, STAND }) => {
        const NS = window.CVPortal;
        const t = NS.state.ws.tenant;
        const PS = NS.pageSchema;
        const areas = {};
        PS.PAGES.home.areas.forEach((a) => (areas[a] = `<p>${a}</p>`));
        const look = (html) => {
          const d = document.createElement('div');
          d.innerHTML = html;
          const h = d.querySelector('section.ip-block[data-block="hero"]');
          return { hero: !!h, stand: !!h && h.textContent.indexOf(STAND) >= 0, img: h && h.querySelector('img') ? h.querySelector('img').getAttribute('data-pic') : '' };
        };
        const out = {};
        for (const set of [false, true]) {
          t.home = Object.assign({}, t.home, { hero: set ? heroUrl : '' });
          const emptyHome = PS.defaultsFor('prospectus', 'home', {});
          t.pages = { published: { home: emptyHome, 'custom:about-us': { version: 1, page: 'custom:about-us', blocks: [{ id: 'b-hero', type: 'hero', variant: 'banner', heading: 'About us', pictures: [] }] } }, custom: [{ slug: 'about-us', name: 'About us' }] };
          delete t.draft;
          const inv = Object.assign(NS.blocks.ctx(t), { preview: false, editor: false });
          const ed = Object.assign(NS.blocks.ctx(t), { preview: true, editor: true });
          out[set ? 'set' : 'unset'] = {
            homeInv: look(NS.blocks.compose('home', areas, inv)),
            homeEd: look(NS.blocks.compose('home', areas, ed)),
            pageInv: look(NS.blocks.compose('custom:about-us', {}, inv)),
            pageEd: look(NS.blocks.compose('custom:about-us', {}, ed))
          };
          delete t.pages;
          out[set ? 'set' : 'unset'].dflt = look(NS.blocks.compose('home', areas, inv));
        }
        return out;
      }, { heroUrl, STAND });
      for (const k of ['unset', 'set']) {
        const x = r[k];
        check(`tenant.home.hero ${k}: an empty Hero in a published home is absent for investors`, !x.homeInv.hero, x.homeInv);
        check(`tenant.home.hero ${k}: with ctx.editor it shows '${STAND}'`, x.homeEd.hero && x.homeEd.stand, x.homeEd);
        check(`tenant.home.hero ${k}: an empty Hero on a custom page is absent for investors and shows the stand-in in the editor`, !x.pageInv.hero && x.pageEd.hero && x.pageEd.stand, { inv: x.pageInv, ed: x.pageEd });
      }
      check(`no draft or published home, tenant.home.hero set: the default Hero draws img[data-pic=hero]`, r.set.dflt.hero && r.set.dflt.img === 'hero', r.set.dflt);
      check(`no draft or published home, tenant.home.hero unset: the Hero is absent`, !r.unset.dflt.hero, r.unset.dflt);
      // img attributes after hydrate
      const im = await ev(fr, async (id) => {
        const NS = window.CVPortal;
        const d = document.createElement('div');
        d.innerHTML = NS.blocks.render({ id: 'pp', type: 'picture', variant: 'page', caption: 'A caption', pictures: [id] }, NS.blocks.ctx(NS.state.ws.tenant));
        document.body.appendChild(d);
        await NS.pictures.hydrate(d);
        const i = d.querySelector('img[data-pic]');
        const o = i ? { alt: i.getAttribute('alt'), w: i.getAttribute('width'), h: i.getAttribute('height'), srcset: i.getAttribute('srcset') || '', src: i.getAttribute('src') || '' } : null;
        d.remove();
        return o;
      }, p[0]);
      check(`an img has its alt ('${im && im.alt}'), width and height, and after hydrate a src and a srcset of two renditions`, !!im && im.alt === 'Sample picture 1' && Number(im.w) > 0 && Number(im.h) > 0 && !!im.src && im.srcset.split(',').length === 2, im);
      // lazy below the first screen, on the About us page
      await publishAbout(fr, p);
      await go(fr, 'p-about-us', 1200);
      await hideDemo(fr);
      const lz = await ev(fr, () => {
        const vh = innerHeight;
        const imgs = Array.from(document.querySelectorAll('#main img'));
        const below = imgs.filter((i) => i.getBoundingClientRect().top >= vh);
        return { n: imgs.length, below: below.length, notLazy: below.filter((i) => i.getAttribute('loading') !== 'lazy').map((i) => i.getAttribute('data-pic')) };
      });
      check(`About us: every picture below the first screen is loading=lazy (${lz.below} below, ${lz.notLazy.length} not lazy)`, lz.n > 0 && lz.below > 0 && lz.notLazy.length === 0, lz);
      await common(check, A, fr, 'pictures');
      // ctx from the URL
      const origin = new URL(fr.url()).origin;
      const ctxAt = async (q) => {
        await fr.goto(`${origin}/diy.html${q}`);
        await fr.waitForFunction(() => !!(window.CVPortal && window.CVPortal.blocks && window.CVPortal.blocks.ctx), null, { timeout: 15000 });
        return ev(fr, () => {
          const c = window.CVPortal.blocks.ctx({});
          return { preview: c.preview, editor: c.editor };
        });
      };
      const c1 = await ctxAt('?preview19=1&editor=1');
      const c2 = await ctxAt('?preview19=1');
      const c3 = await ctxAt('');
      check(`ctx from the URL: preview19=1&editor=1 -> ${JSON.stringify(c1)}; preview19=1 -> ${JSON.stringify(c2)}; none -> ${JSON.stringify(c3)}`, c1.preview === true && c1.editor === true && c2.preview === true && c2.editor === false && c3.preview === false && c3.editor === false, { c1, c2, c3 });
    } finally {
      await A.context.close();
    }
  },

  async 'custom-page'({ check, S }) {
    for (const dir of ['quarterly', 'office']) {
      const label = dir;
      const { A, fr } = await openAt(S, 1280, dir);
      try {
        if (!(await blocksReady(fr)) || !(await ev(fr, () => !!(window.CVPortal.views['custom-page'] && window.CVPortal.views['custom-page'].mode === 'portal')))) {
          check(`${label}: NS.views['custom-page'] in portal mode`, false, 'missing');
          continue;
        }
        const p = await upload(fr);
        await publishAbout(fr, p, [{ slug: 'track-record', name: 'Track record' }]);
        await ev(fr, () => {
          const t = window.CVPortal.state.ws.tenant;
          t.draft = { pages: { 'custom:draft-only': { version: 1, page: 'custom:draft-only', blocks: [{ id: 'b', type: 'text', variant: 'one-column', heading: 'Draft', text: 'Not published' }] } } };
          t.pages.custom.push({ slug: 'draft-only', name: 'Draft only' });
        });
        await go(fr, 'p-about-us', 1200);
        await hideDemo(fr);
        const m = await ev(fr, () => ({
          route: window.CVPortal.state.route,
          ip: document.querySelectorAll('#view div.ip').length,
          main: document.querySelectorAll('#view div.ip main#main').length,
          blocks: Array.from(document.querySelectorAll('#main section.ip-block')).map((s) => s.getAttribute('data-block')),
          current: Array.from(document.querySelectorAll('#pt-nav a[aria-current="page"]')).map((a) => a.getAttribute('href') + ' ' + a.textContent.trim()),
          areas: document.querySelectorAll('#main section.ip-area').length
        }));
        check(`${label}: #p-about-us drawn inside the frame (div.ip ${m.ip}, main#main ${m.main}, route ${m.route})`, m.ip === 1 && m.main === 1 && m.route === 'custom-page', m);
        const want = ['hero', 'text', 'facts', 'picture-text', 'team', 'gallery', 'quote', 'logos', 'cta'];
        check(`${label}: its blocks in order (${m.blocks.join(', ')}), no fixed area`, JSON.stringify(m.blocks) === JSON.stringify(want) && m.areas === 0, m);
        check(`${label}: the nav's About us link is current (${m.current.join('; ')})`, m.current.length === 1 && m.current[0] === '#p-about-us About us', m.current);
        await Y.shot(A.page, OUT(), `custom-page-${dir}-1280`);
        for (const slug of ['track-record', 'draft-only', 'no-such-page']) {
          await go(fr, `p-${slug}`, 1200);
          const h = await ev(fr, () => ({ hash: location.hash, route: window.CVPortal.state.route, home: !!document.querySelector('#main') && window.CVPortal.state.route === 'overview' }));
          check(`${label}: #p-${slug} lands on Home (${h.hash}, route ${h.route})`, h.hash === '#overview' && h.home, h);
        }
        await common(check, A, fr, label);
      } finally {
        await A.context.close();
      }
    }
  },

  async floors({ check, S }) {
    for (const dir of ['quarterly', 'office']) {
      for (const w of [375, 390, 1280, 1440]) {
        const label = `${dir} ${w}`;
        const { A, fr } = await openAt(S, w, dir);
        try {
          if (!(await blocksReady(fr)) || !(await ev(fr, () => !!window.CVPortal.views['custom-page']))) {
            check(`${label}: the custom page exists`, false, 'missing');
            continue;
          }
          const p = await upload(fr);
          await publishAbout(fr, p);
          await go(fr, 'p-about-us', 1200);
          await hideDemo(fr);
          const n = await ev(fr, () => document.querySelectorAll('#main section.ip-block').length);
          check(`${label}: the About us page drawn (${n} blocks)`, n === 9, n);
          // A's phone tab bar holds four tabs and Menu; a custom page is in Menu (§13.3), so its current link is checked there
          const inMenu = await ev(fr, () => document.body.classList.contains('pnav-tabs') && innerWidth < 900);
          const f = await Y.floors(fr, { current: !inMenu });
          check(`${label}: 19-UI-SPEC §15 floors (${f.length ? f.join(' | ') : 'none failed'})`, f.length === 0, f);
          if (inMenu) {
            await fr.click('.ip-tabbar .pt-menu');
            await fr.waitForTimeout(400);
            const cur = await ev(fr, () => Array.from(document.querySelectorAll('#pt-nav a[aria-current="page"]')).filter((a) => a.getBoundingClientRect().height > 0).map((a) => a.getAttribute('href')));
            check(`${label}: Menu open: About us is the current link (${cur.join(', ')})`, cur.length === 1 && cur[0] === '#p-about-us', cur);
            await fr.click('.ip-tabbar .pt-menu');
            await fr.waitForTimeout(300);
          }
          await Y.shot(A.page, OUT(), `floors-about-${dir}-${w}`);
          await common(check, A, fr, label);
        } finally {
          await A.context.close();
        }
      }
    }
  }
};

L.runParts(parts, { name: 'BLOCKS19', unit: 'parts', flag: '--only', browser: true });
