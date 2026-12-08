/*
 * Phase 19 contract header (plan 19-05). Body built by plan 19-13.
 * The lines below are 19-05-PLAN.md's interfaces block, word for word; the plan named builds the body under them.
 *
 * Module contract:
 * blocks.js (19-13): NS.blocks = { render(block, ctx) -> HTML, compose(pageKey, areas, ctx) -> HTML, doc(pageKey, ctx) -> PageDoc, ctx(t) -> { t, ws, page, layout, preview, editor }, guard(block, ctx) -> { ok, ratio, need }, offeringGallery(offering, ctx) -> HTML }; NS.views['custom-page']
 *
 * Markup contract:
 * Investor frame root: `<div class="ip">` inside body.edition-diy with body classes lay lay-<key> (plan 19-31: the layout; looks
 * A and B and their header classes are retired), pnav-tabs|pnav-strip|pnav-menu, dens-compact|dens-standard|dens-generous, btn-filled|btn-outlined, foot-columns|foot-single.
 * Each fixed area: `<section class="ip-area" data-area="<area>">` holding today's render function's output for that area unchanged.
 * Each sponsor block: `<section class="ip-block" data-block="<type>" data-id="<id>">`. Pictures: `<img data-pic="<id>" ...>` (pictures.js).
 */
/*
 * The page creator's blocks as investors see them (plan 19-13; 19-UI-SPEC §5.4, §7, §10, §11, §13.3, §14, §15).
 *   render(block, ctx)        one sponsor block: section.ip-block.ipb-<type>.ipb-<type>--<variant> with the common settings as
 *                             classes (ipb-sp-*, ipb-al-*, ipb-w-*, ipb-bg-*, ipb-no-phone, ipb-no-desk). Every sponsor string is
 *                             escaped; a line break is the only formatting (one br). Links exist only in Call to action, to the
 *                             fixed routes of pageSchema.CTA_ACTIONS (subscribe only to an offering open for investment). A
 *                             pictured block without a picture draws nothing for investors and, with ctx.editor, its stand-in
 *                             'No picture yet. Choose one from your pictures.' (§11.4, §14). An empty Hero is never filled.
 *   compose(pageKey, areas, ctx)  the page's document (doc) drawn: each fixed area as section.ip-area[data-area][data-variant]
 *                             holding areas[area] exactly as given, hidden hideable areas left out, the sponsor's blocks in order;
 *                             a fixed area missing from the document is drawn after the others (investor content is never lost).
 *   doc(pageKey, ctx)         the document compose draws: the draft in preview and editor, else the published one, else
 *                             pageSchema.defaultsFor(lookOf(t).template, pageKey, { hero: !!tenant.home.hero }).
 *   ctx(t)                    { t, ws, page, layout, preview, editor }: layout NS.brand.layoutOf(t).layout (plan 19-31); preview from ?preview19=1, editor from it with editor=1.
 *   guard(block, ctx)         the contrast guard: { ok, ratio, need: 4.5, role, text, ground, scrim? } for the block's ground in
 *                             the current appearance (ctx.tokens: a token set to judge instead; ctx.body: the investor page's
 *                             body whose computed tokens to read instead of this page's); over a picture, the band layer's
 *                             opacity from NS.brand.scrim and the text's worst ratio over a white and a black pixel.
 *   offeringGallery(o, ctx)   an offering's pictures in its mode (o.gallery, else the look's): grid (the mosaic with 'View all
 *                             {n} photos'; on phones a swipe strip) or slideshow (on phones without arrows).
 * Slideshows: gallery-prev, gallery-next, gallery-thumb (and Arrow keys on the focused slideshow) change the picture in place;
 * the position is kept per gallery in memory; nothing moves by itself; no transition.
 */
(function (NS) {
  'use strict';
  if (!NS) return;
  NS.blocks = NS.blocks || {};

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  /** A sponsor string as text: escaped, a line break the only formatting. */
  const plain = (s) => esc(typeof s === 'string' ? s : '').replace(/\r\n|\r|\n/g, '<br>');
  const filled = (s) => typeof s === 'string' && s.trim() !== '';
  const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
  const has = (o, k) => isObj(o) && Object.prototype.hasOwnProperty.call(o, k);
  const idOf = (s) => String(s == null ? '' : s).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 64) || 'x';
  const icon = (n) => (NS.ui && NS.ui.icon ? NS.ui.icon(n) : '');
  const PS = () => NS.pageSchema;
  const tenantNow = () => (NS.state && NS.state.ws && NS.state.ws.tenant) || {};

  // 19-UI-SPEC §14, word for word
  const SAY = {
    stand: 'No picture yet. Choose one from your pictures.',
    all: (n) => `View all ${n} photos`,
    of: (i, n) => `${i} of ${n}`,
    prev: 'Previous picture',
    next: 'Next picture',
    pic: (i) => `Picture ${i}`,
    swipe: 'Pictures, swipe for more',
    close: 'Close',
    team: 'Team'
  };
  const NEED = 4.5;

  /* ---------- ctx ---------- */
  function ctxOf(t) {
    t = isObj(t) ? t : tenantNow();
    let q = null;
    try {
      q = new URLSearchParams((typeof location !== 'undefined' && location.search) || '');
    } catch (e) {
      q = null;
    }
    const preview = !!q && q.get('preview19') === '1';
    const editor = preview && q.get('editor') === '1';
    const ws = (NS.state && NS.state.ws) || null;
    const layout = NS.brand && NS.brand.layoutOf ? NS.brand.layoutOf(t).layout : '';
    return { t, ws, page: '', layout, preview, editor };
  }
  /** A partial ctx completed from ctx(t): every key the caller did not give comes from the tenant and the URL. */
  function fill(ctx) {
    const c = isObj(ctx) ? ctx : {};
    const base = ctxOf(c.t);
    Object.keys(c).forEach((k) => {
      if (c[k] !== undefined) base[k] = c[k];
    });
    return base;
  }

  /* ---------- the document of a page ---------- */
  const baseOf = (pageKey) => String(pageKey == null ? '' : pageKey).split(':')[0];
  function docOf(pageKey, ctx) {
    const c = fill(ctx);
    const t = c.t || {};
    const key = String(pageKey == null ? '' : pageKey);
    const keys = key.indexOf('investment:') === 0 ? [key, 'investment'] : [key];
    const ok = (d) => isObj(d) && Array.isArray(d.blocks);
    const from = (store) => {
      if (!isObj(store)) return null;
      for (const k of keys) if (ok(store[k])) return store[k];
      return null;
    };
    const pages = isObj(t.pages) ? t.pages : {};
    const draft = isObj(t.draft) && isObj(t.draft.pages) ? t.draft.pages : null;
    const d = ((c.preview || c.editor) && from(draft)) || from(pages.published);
    if (d) return JSON.parse(JSON.stringify(d));
    const template = NS.brand && NS.brand.lookOf ? NS.brand.lookOf(t).template : '';
    return PS().defaultsFor(template, key, { hero: !!(t.home && t.home.hero) });
  }

  function areaHTML(area, variant, areas) {
    const v = typeof variant === 'string' && variant ? ` data-variant="${esc(variant)}"` : '';
    const inner = has(areas, area) && areas[area] != null ? String(areas[area]) : '';
    return `<section class="ip-area" data-area="${esc(area)}"${v}>${inner}</section>`;
  }
  function compose(pageKey, areas, ctx) {
    const c = fill(ctx);
    c.page = String(pageKey == null ? '' : pageKey);
    areas = isObj(areas) ? areas : {};
    const d = docOf(pageKey, c);
    const fixedAll = PS().fixedAreas(pageKey);
    const page = PS().PAGES[baseOf(pageKey)] || { hideable: [] };
    const seen = {};
    const out = [];
    let eager = true;
    d.blocks.forEach((b) => {
      if (!isObj(b)) return;
      if (b.type === 'fixed') {
        if (fixedAll.indexOf(b.area) < 0 || seen[b.area]) return;
        seen[b.area] = true;
        if (b.hidden === true && page.hideable.indexOf(b.area) >= 0) return;
        out.push(areaHTML(b.area, b.variant, areas));
        return;
      }
      const html = render(b, Object.assign({}, c, { eager }));
      if (html.indexOf('<img') >= 0) eager = false;
      out.push(html);
    });
    fixedAll.forEach((a) => {
      if (!seen[a]) out.push(areaHTML(a, undefined, areas));
    });
    return out.join('');
  }

  /* ---------- colours and the guard ---------- */
  const TOKENS = ['page', 'surface', 'surface-2', 'brand-tint', 'band', 'brand-fill', 'fg', 'fg-2', 'on-band', 'on-band-2', 'brand-fill-ink'];
  let canvas = null;
  const hexCache = {};
  /** A CSS colour as '#rrggbb' (the browser converts oklch and the rest); '' when it is not one. */
  function hexOf(css) {
    const s = String(css || '').trim();
    if (!s) return '';
    if (/^#[0-9a-f]{6}$/i.test(s)) return s.toUpperCase();
    if (has(hexCache, s)) return hexCache[s];
    let out = '';
    try {
      if (!canvas) canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
      canvas.canvas.width = canvas.canvas.height = 1;
      canvas.clearRect(0, 0, 1, 1);
      canvas.fillStyle = '#000';
      canvas.fillStyle = s;
      canvas.fillRect(0, 0, 1, 1);
      const p = canvas.getImageData(0, 0, 1, 1).data;
      out = '#' + [p[0], p[1], p[2]].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase();
    } catch (e) {
      out = NS.brand && NS.brand.normHex ? NS.brand.normHex(s) || '' : '';
    }
    hexCache[s] = out;
    return out;
  }
  /** The theme tokens in force on the investor page now (light or dark as shown; body: that page's body), else derive's light set. */
  function liveTokens(t, body) {
    const out = {};
    const el = body && body.ownerDocument ? body : typeof document !== 'undefined' ? document.body : null;
    if (el && el.classList.contains('edition-diy')) {
      const st = el.ownerDocument.defaultView.getComputedStyle(el);
      TOKENS.forEach((k) => (out[k] = hexOf(st.getPropertyValue('--' + k))));
      if (TOKENS.every((k) => out[k])) return out;
    }
    const d = NS.brand.derive(t || {}, { diy: true });
    TOKENS.forEach((k) => (out[k] = out[k] || hexOf(d.light[k])));
    return out;
  }
  const floor2 = (x) => Math.floor(x * 100) / 100;
  /** The ratio of text over a band layer of opacity a laid over a white and a black pixel (linear light, as brand.scrim). */
  function overPicture(text, band, a) {
    const B = NS.brand;
    const lum = (hex) => {
      const c = B.normHex(hex);
      const n = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
      return 0.2126 * n[0] + 0.7152 * n[1] + 0.0722 * n[2];
    };
    const lt = lum(text);
    const lb = lum(band);
    const r = (x, y) => (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
    return Math.min(r(lt, a * lb + (1 - a)), r(lt, a * lb));
  }
  const ROLES = ['paper', 'plate', 'rail', 'tint', 'band', 'brand'];
  /** The ground a block's text sits on: its background role ('paper' when none), or 'picture'. */
  function groundOf(b) {
    const bg = isObj(b && b.background) ? b.background : {};
    if (bg.kind === 'color' && ROLES.indexOf(bg.role) >= 0) return bg.role;
    if (bg.kind === 'tint') return 'tint';
    if (bg.kind === 'picture' && typeof bg.picture === 'string' && bg.picture) return 'picture';
    if (b && b.type === 'hero' && b.variant === 'picture-behind') return 'picture';
    return 'paper';
  }
  function guard(block, ctx) {
    const c = fill(ctx);
    const B = NS.brand;
    const tk = {};
    const base = liveTokens(c.t, c.body);
    const src = isObj(c.tokens) ? c.tokens : base;
    TOKENS.forEach((k) => (tk[k] = B.normHex(has(src, k) ? src[k] : base[k]) || base[k]));
    const role = groundOf(block);
    if (role === 'picture') {
      const text = tk['on-band'];
      const a = B.scrim(text, tk.band);
      const ratio = a == null ? overPicture(text, tk.band, 1) : overPicture(text, tk.band, a);
      return { ok: a != null && ratio >= NEED, ratio: floor2(ratio), need: NEED, role, text, ground: tk.band, scrim: a };
    }
    const judge = (r) => {
      const text = B.textOn(r, tk);
      const bg = tk[{ paper: 'page', plate: 'surface', rail: 'surface-2', tint: 'brand-tint', band: 'band', brand: 'brand-fill' }[r]];
      const first = r === 'band' ? tk['on-band'] : r === 'brand' ? tk['brand-fill-ink'] : tk.fg;
      const used = text || first;
      return { role: r, text: used, ground: bg, ratio: B.contrast(used, bg) };
    };
    let g = judge(role);
    // a facts strip on its own tint or band ground: the worse of the two
    if (block && block.type === 'facts' && (block.on === 'tint' || block.on === 'band')) {
      const s = judge(block.on);
      if (s.ratio < g.ratio) g = s;
    }
    return { ok: g.ratio >= NEED, ratio: floor2(g.ratio), need: NEED, role: g.role, text: g.text, ground: g.ground };
  }
  /** The band layer's opacity under text over a picture, light and dark (from the sponsor's derived tokens). */
  const scrimCache = { key: '', v: null };
  function scrims(t) {
    const key = JSON.stringify([t.colors, t.theme, t.nav]);
    if (scrimCache.key === key && scrimCache.v) return scrimCache.v;
    const d = NS.brand.derive(t || {}, { diy: true });
    const one = (set) => {
      const a = NS.brand.scrim(NS.brand.normHex(set['on-band']), NS.brand.normHex(set.band));
      return a == null ? 1 : a;
    };
    scrimCache.key = key;
    scrimCache.v = { light: one(d.light), dark: one(d.dark) };
    return scrimCache.v;
  }

  /* ---------- pictures ---------- */
  /** The block's pictures that draw: [{ id, html }] (an id the library does not hold draws nothing). */
  function picsOf(ids, c, o) {
    const P = NS.pictures;
    if (!P || !P.img || !Array.isArray(ids)) return [];
    let first = !!c.eager;
    const out = [];
    ids.forEach((id) => {
      if (typeof id !== 'string' || !id) return;
      const html = P.img(id, Object.assign({ eager: first }, o || {}));
      if (!html) return;
      first = false;
      out.push({ id, html });
    });
    return out;
  }
  const withAlt = (html, alt) => (filled(alt) ? html.replace(/ alt="[^"]*"/, ` alt="${esc(alt.slice(0, 150))}"`) : html);
  const standIn = () => `<div class="ipb-stand"><p>${SAY.stand}</p></div>`;

  /* ---------- the blocks ---------- */
  const heading = (b, c, tag) => (filled(b.heading) ? `<${tag || 'h2'} class="ipb-h" id="ipb-h-${idOf(b.id)}">${plain(b.heading)}</${tag || 'h2'}>` : '');
  const para = (s, cls) => (filled(s) ? `<p class="${cls || 'ipb-p'}">${plain(s)}</p>` : '');

  const DRAW = {
    hero(b, v, c) {
      const pics = picsOf(Array.isArray(b.pictures) ? b.pictures.slice(0, 1) : [], c, { sizes: '(max-width: 900px) 100vw, 1440px' });
      if (!pics.length) return null;
      const words = heading(b, c) + para(b.text);
      const pic = `<div class="ipb-hero-pic">${pics[0].html}</div>`;
      if (v === 'picture-behind') return { html: `${pic}${words ? onPicture(words, c) : ''}`, onpic: true };
      if (v === 'picture-text-left' || v === 'picture-text-right') return { html: `<div class="ipb-hero-split">${pic}${words ? `<div class="ipb-hero-text">${words}</div>` : ''}</div>` };
      return { html: `${pic}${words ? `<div class="ipb-hero-text">${words}</div>` : ''}` };
    },
    gallery(b, v, c) {
      const caps = Array.isArray(b.captions) ? b.captions : [];
      // each caption belongs to the picture at its own place in the list; a picture that does not draw takes its caption with it
      const list = [];
      let eager = !!c.eager;
      (Array.isArray(b.pictures) ? b.pictures.slice(0, PS().LIMITS.gallery) : []).forEach((id, i) => {
        const p = picsOf([id], Object.assign({}, c, { eager }))[0];
        if (!p) return;
        eager = false;
        list.push({ id: p.id, html: p.html, cap: typeof caps[i] === 'string' ? caps[i] : '' });
      });
      if (!list.length) return null;
      const cols = [2, 3, 4].indexOf(Number(b.columns)) >= 0 ? Number(b.columns) : 3;
      let body;
      if (v === 'slideshow') body = slideshow('b-' + idOf(b.id), list, b.heading, c);
      else if (v === 'masonry') body = `<div class="ipg-masonry ipg-cols-${cols === 2 ? 2 : 3}">${list.map(figure).join('')}</div>`;
      else if (b.mosaic === true) body = mosaic(list);
      else body = `<div class="ipg-grid ipg-cols-${cols}">${list.map(figure).join('')}</div>`;
      return { html: heading(b, c) + body };
    },
    picture(b, v, c) {
      const pics = picsOf(Array.isArray(b.pictures) ? b.pictures.slice(0, 1) : [], c);
      if (!pics.length) return null;
      return { html: `<figure class="ipb-fig">${pics[0].html}${filled(b.caption) ? `<figcaption class="ipb-cap">${plain(b.caption)}</figcaption>` : ''}</figure>`, width: v };
    },
    'picture-text'(b, v, c) {
      const pics = picsOf(Array.isArray(b.pictures) ? b.pictures.slice(0, 1) : [], c);
      if (!pics.length) return null;
      const words = heading(b, c) + para(b.text);
      return { html: `<div class="ipb-split"><div class="ipb-split-pic">${pics[0].html}</div><div class="ipb-split-text">${words}</div></div>` };
    },
    team(b, v, c) {
      const t = c.t || {};
      const people = (Array.isArray(t.team) ? t.team : []).filter((p) => isObj(p) && (filled(p.name) || filled(p.title))).slice(0, PS().LIMITS.team);
      if (!people.length && !c.editor) return null;
      const head = `<h2 class="ipb-h" id="ipb-h-${idOf(b.id)}">${filled(b.heading) ? plain(b.heading) : SAY.team}</h2>`;
      const li = people
        .map((p) => {
          const pic = filled(p.photo) ? picsOf([p.photo], c, { sizes: '(max-width: 900px) 50vw, 320px' })[0] : null;
          return `<li class="ipb-person">${pic ? `<div class="ipb-person-pic">${pic.html}</div>` : ''}<h3 class="ipb-name">${plain(p.name)}</h3>${para(p.title, 'ipb-role')}${para(p.bio, 'ipb-bio')}</li>`;
        })
        .join('');
      return { html: `${head}${li ? `<ul class="ipb-team-grid ipb-cols-${esc(v)}">${li}</ul>` : ''}`, labelled: true };
    },
    quote(b, v, c) {
      if (!filled(b.quote)) return null;
      const pic = picsOf(Array.isArray(b.pictures) ? b.pictures.slice(0, 1) : [], c, { sizes: '96px' })[0];
      return { html: `<figure class="ipb-quote-fig">${pic ? `<div class="ipb-quote-pic">${pic.html}</div>` : ''}<blockquote class="ipb-quote-text"><p>${plain(b.quote)}</p></blockquote>${filled(b.who) ? `<figcaption class="ipb-who">${plain(b.who)}</figcaption>` : ''}</figure>` };
    },
    text(b, v, c) {
      if (!filled(b.heading) && !filled(b.text)) return c.editor ? { html: '' } : null;
      return { html: v === 'heading-beside' ? `<div class="ipb-beside"><div>${heading(b, c)}</div><div>${para(b.text)}</div></div>` : heading(b, c) + para(b.text) };
    },
    facts(b, v, c) {
      const n = Number(v) || 3;
      let items = (Array.isArray(b.items) ? b.items : []).filter((f) => isObj(f) && (filled(f.value) || filled(f.label)));
      if (!items.length) {
        // the defaults: the firm's headline figures 1-3 (§11.2)
        const h = (c.t && c.t.home) || {};
        items = [1, 2, 3].map((i) => ({ value: h[`m${i}v`], label: h[`m${i}l`] })).filter((f) => filled(f.value) || filled(f.label));
      }
      items = items.slice(0, n);
      if (!items.length) return c.editor ? { html: '' } : null;
      const on = ['paper', 'tint', 'band'].indexOf(b.on) >= 0 ? b.on : 'paper';
      return { html: `<dl class="ipb-facts-dl ipb-facts-on-${on} ipb-cols-${esc(v)}">${items.map((f) => `<div><dt>${plain(f.label)}</dt><dd>${plain(f.value)}</dd></div>`).join('')}</dl>` };
    },
    map(b, v, c) {
      const pics = picsOf(Array.isArray(b.pictures) ? b.pictures.slice(0, 1) : [], c);
      if (!pics.length) return null;
      return { html: `<figure class="ipb-map-fig"><div class="ipb-map-pic">${pics[0].html}</div>${filled(b.caption) ? `<figcaption class="ipb-cap">${plain(b.caption)}</figcaption>` : ''}</figure>` };
    },
    divider() {
      return { html: '<hr class="ipb-rule">' };
    },
    spacer() {
      return { html: '<div class="ipb-space" aria-hidden="true"></div>' };
    },
    logos(b, v, c) {
      const names = Array.isArray(b.names) ? b.names : [];
      const ids = Array.isArray(b.pictures) ? b.pictures.slice(0, Number(v) || 8) : [];
      const li = [];
      ids.forEach((id, i) => {
        const p = picsOf([id], c, { sizes: '240px' })[0];
        if (p) li.push(`<li>${withAlt(p.html, names[i])}</li>`);
      });
      if (!li.length) return null;
      return { html: `<ul class="ipb-logos-grid ipb-cols-${esc(v)}">${li.join('')}</ul>` };
    },
    cta(b, v, c) {
      const a = ctaOf(b.action, c);
      if (!a) return null;
      return { html: `<div class="ipb-cta-in">${v === 'button-text' ? para(b.line, 'ipb-cta-line') : ''}<a class="btn btn-primary ipb-cta-btn" href="${esc(a.route)}">${esc(a.label)}</a></div>` };
    }
  };
  const PICTURED = ['hero', 'gallery', 'picture', 'picture-text', 'map', 'logos'];

  /** A Call to action's target from the fixed list: { route, label }, or null (an offering that is not open, any other value). */
  function ctaOf(action, c) {
    if (typeof action !== 'string') return null;
    const list = PS().CTA_ACTIONS;
    if (action.indexOf('subscribe:') === 0) {
      const id = action.slice(10);
      const ws = c.ws || {};
      const o = (Array.isArray(ws.offerings) ? ws.offerings : []).find((x) => x && x.id === id);
      if (!id || !o || o.status !== 'Raising') return null;
      const s = list.find((x) => x.offering);
      return { route: s.route + id, label: s.label };
    }
    const x = list.find((y) => !y.offering && y.key === action);
    return x ? { route: x.route, label: x.label } : null;
  }

  /** Text over a picture: the band layer at the guard's opacity (light and dark) under the words. */
  function onPicture(words, c) {
    const a = scrims(c.t || {});
    return `<div class="ipb-onpic"><div class="ipb-scrim" aria-hidden="true" style="--ipb-a: ${a.light}; --ipb-a-d: ${a.dark}"></div><div class="ipb-onpic-in">${words}</div></div>`;
  }

  function render(block, ctx) {
    if (!isObj(block) || block.type === 'fixed' || !PS()) return '';
    const spec = PS().BLOCKS[block.type];
    if (!spec || !DRAW[block.type]) return '';
    const c = fill(ctx);
    const v = spec.variants.indexOf(String(block.variant)) >= 0 ? String(block.variant) : spec.variants[0];
    let d = DRAW[block.type](block, v, c);
    if (!d) {
      if (!c.editor || PICTURED.indexOf(block.type) < 0) return '';
      d = { html: standIn(), stand: true };
    }
    const S = PS().SETTINGS;
    const spacing = S.spacing.indexOf(block.spacing) >= 0 ? block.spacing : 'standard';
    const align = S.align.indexOf(block.align) >= 0 ? block.align : 'left';
    const width = S.width.indexOf(block.width) >= 0 ? block.width : d.width || 'page';
    const show = isObj(block.show) && (block.show.phone !== false || block.show.desktop !== false) ? block.show : {};
    const bg = isObj(block.background) ? block.background : {};
    let ground = 'none';
    let picture = '';
    if (bg.kind === 'color' && ROLES.indexOf(bg.role) >= 0) ground = bg.role;
    else if (bg.kind === 'tint') ground = 'tint';
    else if (bg.kind === 'picture' && !d.onpic && !d.stand) {
      const p = picsOf([bg.picture], c, { sizes: '(max-width: 900px) 100vw, 1440px' })[0];
      if (p) {
        ground = 'picture';
        picture = p.html;
      }
    }
    const cls = ['ip-block', `ipb-${block.type}`, `ipb-${block.type}--${v}`, `ipb-sp-${spacing}`, `ipb-al-${align}`, `ipb-w-${width}`, `ipb-bg-${ground}`];
    if (show.phone === false) cls.push('ipb-no-phone');
    if (show.desktop === false) cls.push('ipb-no-desk');
    if (d.stand) cls.push('ipb-standing');
    const id = idOf(block.id);
    const labelled = d.labelled || /class="ipb-h" id="ipb-h-/.test(d.html) ? ` aria-labelledby="ipb-h-${id}"` : '';
    const inner = ground === 'picture' ? `<div class="ipb-bgpic">${picture}</div>${onPicture(d.html, c)}` : `<div class="ipb-in">${d.html}</div>`;
    return `<section class="${cls.join(' ')}" data-block="${esc(block.type)}" data-id="${esc(block.id)}" data-variant="${esc(v)}"${labelled}>${inner}</section>`;
  }

  /* ---------- galleries ---------- */
  /** A second drawing of a picture (the full grid behind 'View all', the phone strip) always waits until it is near. */
  const lazy = (html) => (/ loading="lazy"/.test(html) ? html : html.replace(/^<img /, '<img loading="lazy" '));
  const figure = (p) => `<figure class="ipg-fig">${p.html}${filled(p.cap) ? `<figcaption class="ipb-cap">${plain(p.cap)}</figcaption>` : ''}</figure>`;
  /**
   * The mosaic: the first picture large beside the next two (one picture alone fills the row); with more than three,
   * 'View all {n} photos' unfolds the full grid (the Picture gallery block) or, for an offering's gallery (gid given, plan
   * 19-45), opens the viewer: a modal dialog holding the same slideshow, one picture at a time shown whole, with Close; its
   * slideshow is 'v-' + gid.
   */
  function mosaic(list, gid, name, c) {
    const top = list.slice(0, 3).map((p) => `<figure class="ipg-fig">${p.html}</figure>`).join('');
    const cap = filled(list[0].cap) ? `<p class="ipb-cap ipg-cover-cap">${plain(list[0].cap)}</p>` : '';
    let all = '';
    // the sponsor's Picture gallery block (no gid) keeps its unfolding full grid
    if (list.length > 3 && !gid) all = `<details class="ipg-all"><summary class="btn">${SAY.all(list.length)}</summary><div class="ipg-grid ipg-cols-3">${list.map((p) => figure({ html: lazy(p.html), cap: p.cap })).join('')}</div></details>`;
    else if (list.length > 3) {
      const vid = 'v-' + gid;
      const label = filled(name) ? ` aria-label="${esc(name.slice(0, 120))}"` : '';
      all = `<div class="ipg-all"><button class="btn" type="button" data-action="gallery-view" data-gallery="${esc(vid)}" aria-haspopup="dialog">${SAY.all(list.length)}</button><dialog class="ipg-viewer" data-viewer="${esc(vid)}"${label}><div class="ipg-vhead"><button class="ipg-arrow ipg-close" type="button" data-action="gallery-close" aria-label="${SAY.close}">${icon('close')}</button></div>${slideshow(vid, list.map((p) => ({ id: p.id, html: lazy(p.html), cap: p.cap })), name, c)}</dialog></div>`;
    }
    return `<div class="ipg-grid ipg-mosaic ipg-n${Math.min(list.length, 3)}">${top}</div>${cap || all ? `<div class="ipg-foot">${cap}${all}</div>` : ''}`;
  }
  const STATE = {}; // gallery id -> the picture shown (index), for this page's life
  function slideshow(gid, list, name, c) {
    const n = list.length;
    const at = Math.max(0, Math.min(n - 1, Number(STATE[gid]) || 0));
    const slides = list
      .map((p, i) => `<figure class="ipg-slide" data-i="${i}" data-cap="${esc(p.cap)}"${i === at ? '' : ' hidden'}>${p.html}</figure>`)
      .join('');
    const thumbs = list
      .map((p, i) => {
        const small = NS.pictures.img(p.id, { sizes: '160px' });
        return `<button class="ipg-thumb" type="button" data-action="gallery-thumb" data-gallery="${esc(gid)}" data-i="${i}" aria-label="${SAY.pic(i + 1)}"${i === at ? ' aria-current="true"' : ''}>${small.replace(/ alt="[^"]*"/, ' alt=""')}</button>`;
      })
      .join('');
    const label = filled(name) ? ` aria-label="${esc(name.slice(0, 120))}"` : '';
    return `<div class="ipg-slides" role="group" aria-roledescription="slideshow"${label} tabindex="0" data-gallery="${esc(gid)}" data-n="${n}">
      <div class="ipg-stage">${slides}</div>
      <div class="ipg-capbar"><span class="ipb-cap ipg-cap">${plain(list[at].cap)}</span><span class="ipg-count" aria-live="polite">${SAY.of(at + 1, n)}</span></div>
      <div class="ipg-bar"><button class="ipg-arrow ipg-prev" type="button" data-action="gallery-prev" data-gallery="${esc(gid)}" aria-label="${SAY.prev}"${at === 0 ? ' disabled' : ''}>${icon('chev')}</button><div class="ipg-thumbs">${thumbs}</div><button class="ipg-arrow ipg-next" type="button" data-action="gallery-next" data-gallery="${esc(gid)}" aria-label="${SAY.next}"${at === n - 1 ? ' disabled' : ''}>${icon('chev')}</button></div>
    </div>`;
  }
  /** Shows picture i of the slideshow root in place. */
  function show(root, i) {
    if (!root) return;
    const n = Number(root.getAttribute('data-n')) || root.querySelectorAll('.ipg-slide').length;
    const at = Math.max(0, Math.min(n - 1, i));
    STATE[root.getAttribute('data-gallery')] = at;
    root.querySelectorAll('.ipg-slide').forEach((s) => (s.hidden = Number(s.getAttribute('data-i')) !== at));
    const cur = root.querySelector(`.ipg-slide[data-i="${at}"]`);
    const cap = root.querySelector('.ipg-cap');
    if (cap) cap.textContent = cur ? cur.getAttribute('data-cap') || '' : '';
    const count = root.querySelector('.ipg-count');
    if (count) count.textContent = SAY.of(at + 1, n);
    root.querySelectorAll('.ipg-thumb').forEach((b) => {
      if (Number(b.getAttribute('data-i')) === at) b.setAttribute('aria-current', 'true');
      else b.removeAttribute('aria-current');
    });
    const prev = root.querySelector('.ipg-prev');
    const next = root.querySelector('.ipg-next');
    if (prev) prev.disabled = at === 0;
    if (next) next.disabled = at === n - 1;
  }
  const rootOf = (el) => (el && el.closest ? el.closest('.ipg-slides') : null);
  const atOf = (root) => Number(STATE[root.getAttribute('data-gallery')]) || 0;
  if (NS.actions) {
    NS.actions['gallery-prev'] = (el) => {
      const r = rootOf(el);
      if (r) show(r, atOf(r) - 1);
    };
    NS.actions['gallery-next'] = (el) => {
      const r = rootOf(el);
      if (r) show(r, atOf(r) + 1);
    };
    NS.actions['gallery-thumb'] = (el) => {
      const r = rootOf(el);
      if (r) show(r, Number(el.getAttribute('data-i')) || 0);
    };
  }
  if (NS.actions) {
    // plan 19-45: the viewer behind 'View all {n} photos'; focus goes to its slideshow and comes back to the button on close
    NS.actions['gallery-view'] = (el) => {
      const d = el.parentNode && el.parentNode.querySelector('dialog.ipg-viewer');
      if (!d || typeof d.showModal !== 'function') return;
      d.showModal();
      const r = d.querySelector('.ipg-slides');
      if (r) {
        show(r, 0);
        r.focus();
      }
      d.addEventListener('close', () => el.focus(), { once: true });
    };
    NS.actions['gallery-close'] = (el) => {
      const d = el.closest('dialog');
      if (d) d.close();
    };
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('keydown', (e) => {
      // the open viewer keeps Tab inside it: past its last control to its first, and back
      if (e.key === 'Tab') {
        const d = document.querySelector('dialog.ipg-viewer[open]');
        if (!d) return;
        const f = Array.from(d.querySelectorAll('button:not([disabled]), [tabindex="0"]')).filter((x) => x.getClientRects().length);
        if (!f.length) return;
        const i = f.indexOf(document.activeElement);
        if (e.shiftKey ? i <= 0 : i === f.length - 1 || i < 0) {
          e.preventDefault();
          f[e.shiftKey ? f.length - 1 : 0].focus();
        }
        return;
      }
      if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].indexOf(e.key) < 0) return;
      const a = document.activeElement;
      // in the viewer, wherever focus is inside it (its Close button included)
      const dlg = a && a.closest ? a.closest('dialog.ipg-viewer') : null;
      const r = rootOf(a) || (dlg ? dlg.querySelector('.ipg-slides') : null);
      if (!r || (a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName))) return;
      e.preventDefault();
      const n = Number(r.getAttribute('data-n')) || 1;
      show(r, e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : atOf(r) + (e.key === 'ArrowRight' ? 1 : -1));
    });
    // plan 19-45: a sideways swipe on a slideshow's picture (pointer or touch, 40px or more, more across than down) moves it
    let swipe = null;
    document.addEventListener('pointerdown', (e) => {
      const st = e.target && e.target.closest ? e.target.closest('.ipg-stage') : null;
      swipe = st && rootOf(st) ? { r: rootOf(st), x: e.clientX, y: e.clientY } : null;
    });
    document.addEventListener('pointerup', (e) => {
      const s0 = swipe;
      swipe = null;
      if (!s0) return;
      const dx = e.clientX - s0.x;
      const dy = e.clientY - s0.y;
      if (Math.abs(dx) < 40 || Math.abs(dx) <= Math.abs(dy)) return;
      show(s0.r, atOf(s0.r) + (dx < 0 ? 1 : -1));
    });
    document.addEventListener('pointercancel', () => (swipe = null));
  }

  /** An offering's pictures ([{ id, caption }] or ids) in its mode: grid (mosaic, phone strip) or slideshow. */
  function offeringGallery(offering, ctx) {
    const c = fill(ctx);
    const o = isObj(offering) ? offering : {};
    const raw = (Array.isArray(o.pictures) ? o.pictures : []).slice(0, PS().LIMITS.offering).map((p) => (isObj(p) ? { id: p.id, cap: typeof p.caption === 'string' ? p.caption : '' } : { id: p, cap: '' }));
    const look = NS.brand.lookOf(c.t || {});
    const mode = o.gallery === 'grid' || o.gallery === 'slideshow' ? o.gallery : look.gallery === 'slideshow' ? 'slideshow' : 'grid';
    const list = [];
    let eager = c.eager !== false;
    // plan 19-45 (19-UI-SPEC §10 slot table): an offering's picture needs its description; one without it is not drawn
    const said = (id) => {
      const r = NS.pictures.get ? NS.pictures.get(id) : null;
      return !!r && !r.decorative && filled(r.alt);
    };
    raw.forEach((p) => {
      const html = typeof p.id === 'string' && p.id && said(p.id) ? NS.pictures.img(p.id, { eager }) : '';
      if (!html) return;
      eager = false;
      list.push({ id: p.id, html, cap: p.cap });
    });
    if (!list.length) return c.editor ? `<section class="ipg-offering ipb-standing">${standIn()}</section>` : '';
    const name = filled(o.name) ? ` aria-label="${esc(o.name)}"` : '';
    if (mode === 'slideshow') return `<section class="ipg-offering ipg-offering--slideshow"${name}>${slideshow('o-' + idOf(o.id), list, o.name, c)}</section>`;
    const strip = `<div class="ipg-strip" role="region" tabindex="0" aria-label="${SAY.swipe}">${list.map((p) => `<figure class="ipg-fig">${NS.pictures.img(p.id, { sizes: '86vw' })}</figure>`).join('')}</div>`;
    return `<section class="ipg-offering ipg-offering--grid"${name}>${mosaic(list, 'o-' + idOf(o.id), o.name, c)}${strip}</section>`;
  }
  /**
   * Plan 19-45: where one investment's page draws its offering's gallery: the fixed heading area's variant in the page's
   * document ('investment:<id>', else 'investment'; the draft in preview and the page creator): 'below' for gallery-below,
   * else 'above' (no variant = gallery-above).
   */
  function galleryPlace(offeringId, ctx) {
    const d = docOf('investment:' + String(offeringId == null ? '' : offeringId), ctx);
    const h = d && Array.isArray(d.blocks) ? d.blocks.find((b) => isObj(b) && b.type === 'fixed' && b.area === 'heading') : null;
    return h && h.variant === 'gallery-below' ? 'below' : 'above';
  }

  /* ---------- custom pages (#p-<slug>) ---------- */
  const SLUG = /^[a-z]+(-[a-z]+)*$/;
  function customEntry(t, slug, c) {
    if (!SLUG.test(slug)) return null;
    const pages = isObj(t.pages) ? t.pages : {};
    const key = 'custom:' + slug;
    const pub = isObj(pages.published) && isObj(pages.published[key]) && Array.isArray(pages.published[key].blocks);
    const draft = (c.preview || c.editor) && isObj(t.draft) && isObj(t.draft.pages) && isObj(t.draft.pages[key]) && Array.isArray(t.draft.pages[key].blocks);
    if (!pub && !draft) return null;
    const listed = (Array.isArray(pages.custom) ? pages.custom : []).find((x) => isObj(x) && x.slug === slug);
    // plan 19-18: a page deleted from the list (Pages › Custom pages) is gone once published, though its document stays
    if (!listed) return null;
    return { key, name: filled(listed.name) ? listed.name.trim() : '' };
  }
  NS.views = NS.views || {};
  NS.views['custom-page'] = {
    mode: 'portal',
    render(param) {
      const t = tenantNow();
      const slug = String(param == null ? '' : param);
      const c = ctxOf(t);
      const entry = customEntry(t, slug, c);
      if (!entry) {
        // an unknown or unpublished page: Home
        if (typeof location !== 'undefined') location.replace('#overview');
        return '';
      }
      const inner = `${entry.name ? `<h1 class="sr-only">${esc(entry.name)}</h1>` : ''}<div class="ipb-page">${compose(entry.key, {}, Object.assign(c, { page: entry.key }))}</div>`;
      const shell = NS.frame && NS.frame.shell ? NS.frame.shell : NS.portalKit && NS.portalKit.shell;
      return shell ? shell(inner, 'p-' + slug) : inner;
    },
    after() {
      if (NS.pictures && NS.pictures.hydrate && typeof document !== 'undefined') NS.pictures.hydrate(document.getElementById('view'));
    }
  };

  Object.assign(NS.blocks, { render, compose, doc: docOf, ctx: ctxOf, guard, offeringGallery, galleryPlace });
})(window.CVPortal);
