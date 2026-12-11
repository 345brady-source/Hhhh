/*
 * White-label engine.
 * Turns one client brand config (two colors, a type pair, a corner style, a logo)
 * into a complete, contrast-checked token set for light and dark mode, then
 * writes it to the page as CSS custom properties.
 */
(function (global) {
  'use strict';
  const NS = (global.CVPortal = global.CVPortal || {});
  // This script's own address, read once at load: the font stylesheets are found beside it (no document in a test vm).
  const HERE = (typeof document !== 'undefined' && document.currentScript && document.currentScript.src) || '';

  /* ---------- Color math: sRGB <-> OKLab / OKLCH, WCAG contrast ---------- */

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  function normHex(hex) {
    let s = String(hex || '').trim().replace(/^#/, '');
    if (s.length === 3) s = s.split('').map((c) => c + c).join('');
    return /^[0-9a-f]{6}$/i.test(s) ? '#' + s.toUpperCase() : null;
  }
  function hexToRgb(hex) {
    const n = normHex(hex) || '#000000';
    return [1, 3, 5].map((i) => parseInt(n.slice(i, i + 2), 16) / 255);
  }
  function rgbToHex(rgb) {
    return '#' + rgb.map((v) => Math.round(clamp(v, 0, 1) * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
  }
  const toLin = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const toGam = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);

  function rgbToOklab(rgb) {
    const [r, g, b] = rgb.map(toLin);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [
      0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
      1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
      0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
    ];
  }
  function oklabToRgb(lab) {
    const [L, a, b] = lab;
    const l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3);
    const m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3);
    const s = Math.pow(L - 0.0894841775 * a - 1.291485548 * b, 3);
    return [
      toGam(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
      toGam(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
      toGam(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)
    ];
  }
  function toOklch(hex) {
    const [L, a, b] = rgbToOklab(hexToRgb(hex));
    return { l: L, c: Math.hypot(a, b), h: ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360 };
  }
  const inGamut = (rgb) => rgb.every((v) => v >= -0.0005 && v <= 1.0005);

  /** OKLCH -> hex, reducing chroma until the color fits in sRGB. */
  function oklch(l, c, h) {
    l = clamp(l, 0, 1);
    const hr = (h * Math.PI) / 180;
    const at = (cc) => oklabToRgb([l, cc * Math.cos(hr), cc * Math.sin(hr)]);
    let rgb = at(c);
    if (!inGamut(rgb)) {
      let lo = 0;
      let hi = c;
      for (let i = 0; i < 24; i++) {
        const mid = (lo + hi) / 2;
        if (inGamut(at(mid))) lo = mid;
        else hi = mid;
      }
      rgb = at(lo);
    }
    return rgbToHex(rgb);
  }
  function shiftL(hex, d) {
    const { l, c, h } = toOklch(hex);
    return oklch(l + d, c, h);
  }
  function luminance(hex) {
    const [r, g, b] = hexToRgb(hex).map(toLin);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  function contrast(a, b) {
    const la = luminance(a);
    const lb = luminance(b);
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
  }
  /** Step a color's OKLCH lightness away from the background until it meets the target ratio. */
  function ensureContrast(hex, bg, target) {
    if (contrast(hex, bg) >= target) return normHex(hex);
    const { l, c, h } = toOklch(hex);
    const darken = luminance(bg) > 0.18;
    for (let i = 1; i <= 100; i++) {
      const nl = darken ? l - i * 0.01 : l + i * 0.01;
      if (nl < 0 || nl > 1) break;
      const out = oklch(nl, c, h);
      if (contrast(out, bg) >= target) return out;
    }
    return darken ? '#000000' : '#FFFFFF';
  }
  function mix(a, b, t) {
    const A = rgbToOklab(hexToRgb(a));
    const B = rgbToOklab(hexToRgb(b));
    return rgbToHex(oklabToRgb(A.map((v, i) => v + (B[i] - v) * t)));
  }
  const INK_DARK = '#0B1622';
  function onColor(bg) {
    const w = contrast('#FFFFFF', bg);
    return w >= 4.5 || w >= contrast(INK_DARK, bg) ? '#FFFFFF' : INK_DARK;
  }
  /** Perceptual distance (OKLab x 100), the same scale the dataviz validator uses. */
  function deltaE(a, b) {
    const A = rgbToOklab(hexToRgb(a));
    const B = rgbToOklab(hexToRgb(b));
    return Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]) * 100;
  }

  /* ---------- Type pairs and corner styles a client can choose ---------- */

  // `weight` and `tracking` are how each display face is set in headings (the Refract theme sets its own light and tight).
  // `css` names the pair's stylesheets in assets/fonts (one per family): the faces come with the portal, from its own
  // address, and only the chosen pair's stylesheets are linked.
  const FONTS = {
    // The standard pair of the regal look (18-UI-SPEC C6, Q4): Ysabeau SC sets the labels.
    brygada: {
      label: 'Brygada & Ysabeau',
      note: 'Classic, institutional',
      display: "'Brygada 1918', Georgia, serif",
      body: "'Ysabeau Office', 'Segoe UI', system-ui, sans-serif",
      css: ['brygada-1918', 'ysabeau-office', 'ysabeau-sc'],
      weight: 500,
      tracking: '0'
    },
    funnel: {
      label: 'Funnel',
      note: 'Light, calm',
      display: "'Funnel Display', ui-sans-serif, system-ui, sans-serif",
      body: "'Funnel Sans', ui-sans-serif, system-ui, sans-serif",
      css: ['funnel-display', 'funnel-sans'],
      weight: 400,
      tracking: '-0.032em'
    },
    hanken: {
      label: 'Hanken Grotesk',
      note: 'Clean, neutral',
      display: "'Hanken Grotesk', system-ui, -apple-system, 'Segoe UI', sans-serif",
      body: "'Hanken Grotesk', system-ui, -apple-system, 'Segoe UI', sans-serif",
      css: ['hanken-grotesk']
    },
    serif: {
      label: 'Source Serif & Sans',
      note: 'Traditional, institutional',
      display: "'Source Serif 4', Georgia, 'Times New Roman', serif",
      body: "'Source Sans 3', system-ui, -apple-system, 'Segoe UI', sans-serif",
      css: ['source-serif-4', 'source-sans-3']
    },
    plex: {
      label: 'IBM Plex Sans',
      note: 'Technical, precise',
      display: "'IBM Plex Sans', system-ui, -apple-system, 'Segoe UI', sans-serif",
      body: "'IBM Plex Sans', system-ui, -apple-system, 'Segoe UI', sans-serif",
      css: ['ibm-plex-sans']
    },
    // Public Sans keeps the Franklin look and, unlike Libre Franklin, lines its figures up in columns.
    franklin: {
      label: 'Public Sans',
      note: 'Sturdy, official',
      display: "'Public Sans', system-ui, -apple-system, 'Segoe UI', sans-serif",
      body: "'Public Sans', system-ui, -apple-system, 'Segoe UI', sans-serif",
      css: ['public-sans']
    },
    manrope: {
      label: 'Manrope',
      note: 'Modern, geometric',
      display: "'Manrope', system-ui, -apple-system, 'Segoe UI', sans-serif",
      body: "'Manrope', system-ui, -apple-system, 'Segoe UI', sans-serif",
      css: ['manrope']
    }
  };
  // panel and control: the panel system's --radius-panel and --radius-inner (18-UI-SPEC "The panel system").
  const RADII = {
    sharp: { sm: 2, md: 3, lg: 4, card: 4, inner: 3, pill: '3px', label: 'Sharp', panel: 4, control: '2px' },
    // Refract: 22px on panels, 12px inside them, pills for controls.
    soft: { sm: 8, md: 12, lg: 12, card: 22, inner: 12, pill: '999px', label: 'Soft', panel: 22, control: '10px' },
    round: { sm: 8, md: 12, lg: 12, card: 22, inner: 12, pill: '999px', label: 'Round', panel: 22, control: '999px' }
  };

  /** The self-serve edition (edition.js loads first); the managed edition's output never depends on anything below it. */
  const DIY = () => !!(NS.EDITION && NS.EDITION.diy);
  // Phase 19 (19-UI-SPEC §3, OQ-5): the eighth pair, self-serve only, from assets/fonts (bona-nova.css, hanken-grotesk.css).
  if (DIY()) {
    FONTS.bonanova = {
      label: 'Bona Nova & Hanken',
      note: 'Engraved, private bank',
      display: "'Bona Nova', Georgia, serif",
      body: "'Hanken Grotesk', system-ui, sans-serif",
      css: ['bona-nova', 'hanken-grotesk'],
      weight: 400,
      tracking: '0'
    };
  }

  /* ---------- Phase 19: the theme a tenant resolves to ---------- */
  /*
   * Plan 19-31: looks A and B are retired; the ten layouts replace them (recorded decision, 19-CONTEXT.md 2026-12-08
   * 05:08 UTC). Every theme value a tenant has not stored (or stored as something not on the list) takes a fixed fallback,
   * the old standard's values; a stored theme.direction opens its layout through LEGACY_LAYOUT (layoutOf below).
   */
  const LOOK_FALLBACK = Object.freeze({ template: 'private-bank', font: 'bonanova', header: 'band', nav: 'graphite', phoneNav: 'strip', gallery: 'slideshow' });
  // 19-UI-SPEC §13.1 (Theme controls) and §11.6 (templates): the values each theme setting may hold.
  const THEME = {
    template: ['prospectus', 'private-bank', 'portfolio-first', 'statement'],
    header: ['rail', 'band', 'top', 'centered'],
    nav: ['light', 'brand', 'graphite'],
    phoneNav: ['tabs', 'strip', 'menu'],
    density: ['compact', 'standard', 'generous'],
    buttons: ['filled', 'outlined'],
    gallery: ['grid', 'slideshow'],
    footer: ['columns', 'single']
  };
  const has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
  /**
   * The look a tenant resolves to: { direction, layout, template, font, header, nav, phoneNav, density, buttons, footer,
   * gallery }. Stored values: tenant.theme.<key>; the template also from tenant.pages.template, the pair from tenant.font.
   * The header colour (nav): tenant.theme.nav, else the console's existing Header color when it is not the stored default
   * 'light' (tenant.nav 'brand'), else the fallback. layout is layoutOf(t)'s. phoneNav: the stored value, else the old
   * standard's 'strip' (plan 19-31 deviation: layoutOf's 'menu' would change every layout's phone navigation). direction is
   * the stored legacy value ('a' or 'b') or ''.
   */
  function lookOf(t) {
    t = t || {};
    const th = t.theme && typeof t.theme === 'object' ? t.theme : {};
    const pages = t.pages && typeof t.pages === 'object' ? t.pages : {};
    const on = (k, v) => THEME[k].indexOf(v) >= 0;
    const direction = th.direction === 'a' || th.direction === 'b' ? th.direction : '';
    const pick = (k) => (on(k, th[k]) ? th[k] : LOOK_FALLBACK[k]);
    const ft = th.footer && typeof th.footer === 'object' ? th.footer : {};
    const lay = layoutOf(t);
    return {
      direction,
      layout: lay.layout,
      template: on('template', th.template) ? th.template : on('template', pages.template) ? pages.template : LOOK_FALLBACK.template,
      font: has(FONTS, t.font) ? t.font : LOOK_FALLBACK.font,
      header: pick('header'),
      nav: on('nav', th.nav) ? th.nav : t.nav === 'brand' || t.nav === 'graphite' ? t.nav : LOOK_FALLBACK.nav,
      phoneNav: pick('phoneNav'),
      density: on('density', th.density) ? th.density : 'standard',
      buttons: on('buttons', th.buttons) ? th.buttons : 'filled',
      footer: { layout: on('footer', ft.layout) ? ft.layout : 'columns', links: Array.isArray(ft.links) ? ft.links.slice() : [] },
      gallery: pick('gallery')
    };
  }

  /* ---------- Phase 19: the ten investor layouts (19-26 Layout rules L2-L5) ---------- */
  /*
   * The owner's order (2026-12-08): ten layouts in the Brand Studio, replacing looks A and B. Each holds its Studio label
   * and note, its mockup letter (mockups/layouts), its own type pair (the mockup's @font-face families; css names the
   * stylesheets in assets/fonts), its scheme, its page ground and darkest ground (the mockup's :root), the other-scheme
   * variant's grounds (alt), whether it draws a header surface (mastSurface: the Header color control applies), the
   * lockup's ground (mast), its phone navigation and the Brand Studio controls it honours (L4).
   */
  const HONOURS = ['identity', 'logo', 'color', 'type', 'corners', 'buttons', 'density', 'phoneNav', 'navItems', 'footer', 'photos', 'appearance'];
  const layout = (o) => {
    const own = { ground: o.ground, dark: o.dark };
    const alt = o.scheme === 'dark' ? { ground: o.ink, dark: o.dark } : { ground: o.dark, dark: o.dark };
    return Object.freeze({
      label: o.label,
      note: o.note,
      mock: o.mock,
      display: o.display,
      body: o.body,
      figures: o.figures || '',
      css: Object.freeze(o.css),
      weight: o.weight,
      tracking: o.tracking,
      scheme: o.scheme || 'light',
      ground: own.ground,
      dark: own.dark,
      alt: Object.freeze(alt),
      mastSurface: !!o.mastSurface,
      mast: o.mast || 'light',
      phoneNav: 'menu',
      honours: Object.freeze(o.mastSurface ? HONOURS.concat('headerColor') : HONOURS.slice())
    });
  };
  const LAYOUTS = Object.freeze({
    office: layout({
      label: 'Private Office', note: 'A navy side rail, every figure aligned', mock: 'h',
      display: "'IBM Plex Sans', system-ui, sans-serif", body: "'IBM Plex Sans', system-ui, sans-serif", css: ['ibm-plex-sans'], weight: 600, tracking: '-0.025em',
      ground: '#F1F5F9', dark: '#0F172A', mastSurface: true, mast: 'dark'
    }),
    cinematic: layout({
      label: 'Cinematic', note: 'Your photo fills the screen; each investment is its own chapter', mock: 'i',
      display: "'Cormorant Garamond', Georgia, serif", body: "'Inter', system-ui, sans-serif", css: ['cormorant-garamond', 'inter'], weight: 500, tracking: '-0.01em',
      ground: '#FAFAF9', dark: '#1C1917', mastSurface: true, mast: 'dark'
    }),
    bento: layout({
      label: 'Bento', note: 'Tiles of different sizes on soft grey', mock: 'j',
      display: "'Playfair Display', Georgia, serif", body: "'Inter', system-ui, sans-serif", css: ['playfair-display', 'inter'], weight: 500, tracking: '0',
      ground: '#F5F5F7', dark: '#0F172A', mastSurface: true
    }),
    quarterly: layout({
      label: 'Quarterly', note: 'The front page of a private quarterly', mock: 'k',
      display: "'Cormorant Garamond', Georgia, serif", body: "'Libre Baskerville', Georgia, serif", css: ['cormorant-garamond', 'libre-baskerville'], weight: 600, tracking: '-0.01em',
      ground: '#F8F6F1', dark: '#1E3A5F'
    }),
    split: layout({
      label: 'Split Screen', note: 'Your photo holds the left half while the account scrolls', mock: 'l',
      display: "'Cormorant', Georgia, serif", body: "'Montserrat', system-ui, sans-serif", css: ['cormorant', 'montserrat'], weight: 600, tracking: '0',
      ground: '#FAF8F4', dark: '#172554'
    }),
    monolith: layout({
      label: 'Monolith', note: 'One very large total, the investments in large type', mock: 'm',
      display: "'Inter', system-ui, sans-serif", body: "'Inter', system-ui, sans-serif", css: ['inter'], weight: 700, tracking: '-0.01em',
      ground: '#FFFFFF', dark: '#000000'
    }),
    atrium: layout({
      label: 'Atrium', note: 'Centred and symmetrical, photos in arches', mock: 'n',
      display: "'Cinzel', Georgia, serif", body: "'Josefin Sans', system-ui, sans-serif", css: ['cinzel', 'josefin-sans', 'cormorant-garamond'], weight: 500, tracking: '0',
      // figures: neither Cinzel nor Josefin Sans has tabular figures (19-27); Atrium's figures are set in Cormorant Garamond (19-CONTEXT.md, 2026-12-08 06:09 UTC)
      figures: "'Cormorant Garamond', Georgia, serif",
      ground: '#F7F4EC', dark: '#134E4A'
    }),
    gallery: layout({
      label: 'Gallery', note: 'Investments as large photos to swipe through', mock: 'o',
      display: "'Bodoni Moda', Didot, serif", body: "'Geist', system-ui, sans-serif", css: ['bodoni-moda', 'geist'], weight: 500, tracking: '-0.02em',
      ground: '#FAFAFA', dark: '#09090B'
    }),
    nightdesk: layout({
      label: 'Night Desk', note: 'Dark, with a value ring and a ledger', mock: 'p',
      display: "'IBM Plex Sans', system-ui, sans-serif", body: "'IBM Plex Sans', system-ui, sans-serif", css: ['ibm-plex-sans'], weight: 600, tracking: '0',
      scheme: 'dark', ground: '#020617', dark: '#020617', ink: '#F1F5F9', mastSurface: true, mast: 'dark'
    }),
    timeline: layout({
      label: 'Timeline', note: "A summary beside the account's activity by date", mock: 'q',
      display: "'Source Serif 4', Georgia, serif", body: "'Public Sans', system-ui, sans-serif", css: ['source-serif-4', 'source-serif-4-400', 'public-sans'], weight: 600, tracking: '0',
      ground: '#FBFAF7', dark: '#09090B'
    })
  });
  // L3 (recorded decision 2, 19-CONTEXT.md 2026-12-08 05:08 UTC): a stored old look resolves to its nearest layout; no
  // stored data is rewritten.
  const LEGACY_LAYOUT = Object.freeze({ a: 'quarterly', b: 'office' });
  /** The layout's own type pair, in the shape of a FONTS entry. */
  const layoutPair = (k) => {
    const l = LAYOUTS[k];
    return Object.assign({ label: l.label, display: l.display, body: l.body, css: l.css.slice(), weight: l.weight, tracking: l.tracking }, l.figures ? { figures: l.figures } : {});
  };
  /** The layout key a tenant resolves to: theme.layout, else the old direction's layout, else NS.DEFAULT_LAYOUT (L3). */
  function layoutKey(t) {
    const th = t && typeof t === 'object' && t.theme && typeof t.theme === 'object' ? t.theme : {};
    if (has(LAYOUTS, th.layout)) return th.layout;
    if (has(LEGACY_LAYOUT, th.direction)) return LEGACY_LAYOUT[th.direction];
    return has(LAYOUTS, NS.DEFAULT_LAYOUT) ? NS.DEFAULT_LAYOUT : 'office';
  }
  /** The type pair a tenant shows: FONTS[t.font] when it is a FONTS key, else ('layout' or anything else) the layout's own. */
  function fontOf(t) {
    t = t && typeof t === 'object' ? t : {};
    return has(FONTS, t.font) ? FONTS[t.font] : layoutPair(layoutKey(t));
  }
  /** { layout, font, phoneNav, pair }: the layout a tenant resolves to, its type pair setting and its phone navigation. */
  function layoutOf(t) {
    t = t && typeof t === 'object' ? t : {};
    const th = t.theme && typeof t.theme === 'object' ? t.theme : {};
    const key = layoutKey(t);
    return {
      layout: key,
      font: has(FONTS, t.font) ? t.font : 'layout',
      phoneNav: THEME.phoneNav.indexOf(th.phoneNav) >= 0 ? th.phoneNav : LAYOUTS[key].phoneNav,
      pair: fontOf(t)
    };
  }

  /* ---------- Token derivation ---------- */
  /*
   * The portal is set in the Refract theme: sunlit white paper, deep pool-blue ink, clear surfaces whose shadows carry
   * a tint of the light. These are the theme's own values, as [lightness, chroma, hue] in OKLCH. A firm's two brand
   * colors sit in the theme's two colored roles: its primary is the accent (the main action, the current tab, focus),
   * and its second color is the shade (the second data tone, and the tint of every shadow). A firm on the standard
   * colors gets the theme's exact palette.
   */
  const RF = {
    paper: [0.982, 0.006, 95], paper2: [0.964, 0.006, 95], paper3: [0.936, 0.008, 95], light: [0.997, 0.004, 95],
    ink: [0.23, 0.035, 245], ink2: [0.36, 0.035, 245], muted: [0.5, 0.025, 240],
    rule: [0.895, 0.008, 230], rule2: [0.935, 0.006, 230],
    accent: [0.5, 0.12, 234], accentHi: [0.44, 0.12, 236], accentInk: [0.99, 0.003, 95], accentSoft: [0.94, 0.025, 220], focus: [0.56, 0.14, 234],
    shade: [0.86, 0.05, 212], shade2: [0.74, 0.07, 220]
  };
  const rf = (k) => oklch(RF[k][0], RF[k][1], RF[k][2]);
  const STANDARD = { primary: rf('accent'), accent: rf('shade2') };
  const same = (x, y) => String(x).toUpperCase() === String(y).toUpperCase();

  function derive(t, opts) {
    const diy = !!(opts && opts.diy);
    const P = normHex(t.colors && t.colors.primary) || STANDARD.primary;
    const A = normHex(t.colors && t.colors.accent) || STANDARD.accent;
    const ownP = !same(P, STANDARD.primary);
    const ownA = !same(A, STANDARD.accent);
    const brandNav = t.nav === 'brand';
    const p = toOklch(P);
    const a = toOklch(A);
    const PAPER = rf('paper');
    const LIGHT = rf('light');
    const INK = rf('ink');

    const L = {};
    L.bg = PAPER;
    L.page = PAPER;
    L.surface = LIGHT;
    L['surface-2'] = rf('paper2');
    L['surface-3'] = rf('paper3');
    L.line = rf('rule');
    L['line-2'] = rf('rule2');
    // A field's edge has to be seen: 3:1 against its ground, and the darkest ground a field stands on is the tinted
    // well of a dialog or a request form (surface-2).
    L['line-strong'] = ensureContrast(rf('rule'), L['surface-2'], 3.05);
    L.fg = INK;
    L['fg-2'] = rf('ink2');
    L['fg-3'] = rf('muted');

    // The accent: the firm's primary, or the theme's pool blue.
    const onP = contrast(rf('accentInk'), P) >= 4.5 || contrast(rf('accentInk'), P) >= contrast(INK, P) ? rf('accentInk') : INK;
    L.brand = P;
    L['brand-ink'] = onP;
    L['brand-hover'] = ownP ? oklch(Math.max(0, p.l + (p.l > 0.3 ? -0.06 : 0.07)), p.c, p.h + 2) : rf('accentHi');
    L['brand-soft'] = ownP ? oklch(0.94, Math.min(p.c, 0.025), p.h) : rf('accentSoft');
    L['brand-text'] = ensureContrast(P, LIGHT, 4.5);
    L.focus = ensureContrast(ownP ? oklch(Math.min(0.62, p.l + 0.06), p.c + 0.02, p.h) : rf('focus'), PAPER, 3);
    // The fill that keeps a garish primary regal (18-UI-SPEC "Keeping a garish colour regal", D-07): the primary itself
    // when its OKLCH chroma is at most 0.15 and its lightness at most 0.60; otherwise the same hue at lightness
    // min(L, 0.52) and chroma min(C, 0.13), so a dark colour is never lightened. Its ink is white or ink, whichever
    // contrasts more. The same values in dark mode.
    const tame = p.c > 0.15 || p.l > 0.6;
    L['brand-fill'] = tame ? oklch(Math.min(0.52, p.l), Math.min(p.c, 0.13), p.h) : P;
    // Q15 (19-UI-SPEC §5.4, §21 OQ-8), self-serve only: the fill darkens (same hue and chroma, OKLCH L down in 0.005
    // steps) until white ink reaches 4.5:1, so every primary gets a button white text can be read on.
    if (diy) {
      const fc = tame ? Math.min(p.c, 0.13) : p.c;
      let fl = tame ? Math.min(0.52, p.l) : p.l;
      while (contrast('#FFFFFF', L['brand-fill']) < 4.5 && fl > 0) {
        fl -= 0.005;
        L['brand-fill'] = oklch(fl, fc, p.h);
      }
    }
    L['brand-fill-ink'] = onColor(L['brand-fill']);

    // The shade: the firm's second color, or the theme's water tones.
    L.accent = A;
    L['accent-ink'] = contrast(INK, A) >= contrast(rf('accentInk'), A) ? INK : rf('accentInk');
    L['accent-soft'] = ownA ? oklch(0.86, Math.min(a.c, 0.05), a.h) : rf('shade');
    L['accent-text'] = ensureContrast(A, LIGHT, 4.5);

    L['chart-1'] = ensureContrast(P, LIGHT, 3);
    L['chart-muted'] = rf('muted');
    L['tint-1'] = L['brand-soft'];
    L['tint-2'] = L['accent-soft'];
    L['seg-1'] = L['chart-1'];
    L['seg-2'] = A;
    L['seg-3'] = rf('paper3');
    ['seg-1', 'seg-2', 'seg-3'].forEach((k) => (L[k + '-ink'] = contrast(INK, L[k]) >= contrast(rf('accentInk'), L[k]) ? INK : rf('accentInk')));

    // Every shadow falls down and right from one sun and carries the shade's hue; none is grey.
    const sh = Math.round(a.h);
    L['edge-light'] = 'inset 0 1px 0 oklch(100% 0 0 / 0.9), inset 0 0 0 1px oklch(100% 0 0 / 0.55)';
    L['shadow-card'] = `18px 28px 48px -26px oklch(52% 0.09 ${sh} / 0.38), 2px 3px 6px -2px oklch(40% 0.05 ${sh + 10} / 0.12)`;
    L['shadow-cast'] = `28px 40px 70px -30px oklch(60% 0.11 ${sh - 8} / 0.45)`;
    L['shadow-lift'] = `22px 34px 56px -26px oklch(52% 0.09 ${sh} / 0.42), 2px 4px 8px -2px oklch(40% 0.05 ${sh + 10} / 0.14)`;
    L.shadow = `0 24px 64px -24px oklch(30% 0.06 ${sh + 10} / 0.45), 0 2px 6px -2px oklch(30% 0.05 ${sh + 10} / 0.18)`;
    L.scrim = `oklch(23% 0.035 245 / 0.5)`;

    // The top bar: clear over the paper, or a solid bar in the firm's color.
    if (brandNav) {
      const ink = onP;
      L['nav-bg'] = P;
      L['nav-fg-strong'] = ink;
      L['nav-fg'] = ensureContrast(mix(P, ink, 0.8), P, 4.5);
      L['nav-muted'] = ensureContrast(mix(P, ink, 0.62), P, 4.5);
      L['nav-line'] = mix(P, ink, 0.16);
      L['nav-hover'] = mix(P, ink, 0.08);
      L['nav-active-bg'] = mix(P, ink, 0.15);
      L['nav-active-fg'] = ink;
      L['nav-marker'] = contrast(A, P) >= 3 ? A : ink;
      L['nav-mark-p'] = ink;
      L['nav-mark-a'] = contrast(A, P) >= 2.2 ? A : mix(ink, P, 0.45);
      L['nav-mark-ink'] = P;
    } else {
      L['nav-bg'] = LIGHT;
      L['nav-fg-strong'] = INK;
      L['nav-fg'] = rf('ink2');
      L['nav-muted'] = rf('muted');
      L['nav-line'] = rf('rule');
      L['nav-hover'] = rf('paper2');
      L['nav-active-bg'] = L['brand-soft'];
      L['nav-active-fg'] = INK;
      L['nav-marker'] = ensureContrast(P, LIGHT, 3);
      L['nav-mark-p'] = P;
      L['nav-mark-a'] = A;
      L['nav-mark-ink'] = onP;
    }

    L['hero-bg'] = P;
    L['hero-fg'] = onP;
    L['hero-fg-2'] = ensureContrast(mix(P, onP, 0.76), P, 4.5);
    L['hero-line'] = mix(P, onP, 0.22);
    L['hero-mark-p'] = onP;
    L['hero-mark-a'] = contrast(A, P) >= 2.2 ? A : mix(onP, P, 0.45);
    L['hero-mark-ink'] = P;
    L['mark-p'] = P;
    L['mark-a'] = A;
    L['mark-ink'] = onP;

    /*
     * Dark: the same system re-derived, never inverted. The paper goes deep in the ink's own hue, each surface a step
     * lighter than the one under it; ink and rules are re-spaced; the accent gives up some chroma and gains lightness;
     * shadows are off, and a surface is edged with an inset hairline instead.
     */
    const dk = (l, c, h) => oklch(l, c, h == null ? 245 : h);
    const D = {};
    D.bg = dk(0.155, 0.014);
    D.page = D.bg;
    D.surface = dk(0.19, 0.014);
    D['surface-2'] = dk(0.22, 0.014);
    D['surface-3'] = dk(0.25, 0.014);
    D.line = dk(0.3, 0.014, 235);
    D['line-2'] = dk(0.26, 0.012, 235);
    D['line-strong'] = ensureContrast(dk(0.42, 0.014, 235), D['surface-2'], 3.05);
    D.fg = dk(0.94, 0.012, 240);
    D['fg-2'] = dk(0.84, 0.014, 240);
    D['fg-3'] = ensureContrast(dk(0.7, 0.016, 240), D['surface-2'], 4.5);

    const pd = ensureContrast(oklch(Math.max(0.62, Math.min(0.74, p.l + 0.16)), Math.max(0.02, p.c - 0.03), p.h), D.surface, 4.5);
    const onPd = contrast(D.bg, pd) >= contrast(D.fg, pd) ? D.bg : D.fg;
    D.brand = pd;
    D['brand-ink'] = onPd;
    D['brand-hover'] = shiftL(pd, 0.05);
    D['brand-soft'] = mix(D.surface, pd, 0.2);
    D['brand-text'] = ensureContrast(pd, D['surface-2'], 4.6);
    D.focus = ensureContrast(shiftL(pd, 0.04), D.bg, 3.2);
    D['brand-fill'] = L['brand-fill'];
    D['brand-fill-ink'] = L['brand-fill-ink'];
    const ad = ensureContrast(oklch(Math.max(0.6, Math.min(0.76, a.l)), Math.max(0.02, a.c - 0.02), a.h), D.surface, 3.2);
    D.accent = ad;
    D['accent-ink'] = contrast(D.bg, ad) >= contrast(D.fg, ad) ? D.bg : D.fg;
    D['accent-soft'] = mix(D.surface, ad, 0.3);
    D['accent-text'] = ensureContrast(ad, D['surface-2'], 4.6);
    D['chart-1'] = pd;
    D['chart-muted'] = dk(0.6, 0.014, 240);
    D['tint-1'] = mix(D.surface, pd, 0.3);
    D['tint-2'] = mix(D.surface, ad, 0.3);
    D['seg-1'] = pd;
    D['seg-2'] = ad;
    D['seg-3'] = dk(0.42, 0.014, 240);
    ['seg-1', 'seg-2', 'seg-3'].forEach((k) => (D[k + '-ink'] = contrast(D.bg, D[k]) >= contrast(D.fg, D[k]) ? D.bg : D.fg));
    D['edge-light'] = `inset 0 0 0 1px ${D.line}`;
    D['shadow-card'] = 'none';
    D['shadow-cast'] = 'none';
    D['shadow-lift'] = 'none';
    D.shadow = `0 24px 64px -24px oklch(8% 0.02 245 / 0.8)`;
    D.scrim = 'oklch(8% 0.02 245 / 0.66)';

    // A solid header stays in the firm's hue, deepened; a clear one sits a step above the paper.
    const navDark = brandNav ? oklch(0.25, Math.min(p.c, 0.07), p.h) : D.surface;
    D['nav-bg'] = navDark;
    D['nav-fg-strong'] = D.fg;
    D['nav-fg'] = ensureContrast(mix(navDark, D.fg, 0.78), navDark, 4.5);
    D['nav-muted'] = ensureContrast(mix(navDark, D.fg, 0.62), navDark, 4.5);
    D['nav-line'] = brandNav ? mix(navDark, D.fg, 0.12) : D.line;
    D['nav-hover'] = mix(navDark, D.fg, 0.06);
    D['nav-active-bg'] = mix(navDark, pd, 0.3);
    D['nav-active-fg'] = D.fg;
    D['nav-marker'] = ensureContrast(pd, navDark, 3);
    D['nav-mark-p'] = D['brand-text'];
    D['nav-mark-a'] = ensureContrast(ad, navDark, 3);
    D['nav-mark-ink'] = navDark;

    const heroDark = D['surface-2'];
    D['hero-bg'] = heroDark;
    D['hero-fg'] = D.fg;
    D['hero-fg-2'] = ensureContrast(mix(heroDark, D.fg, 0.74), heroDark, 4.5);
    D['hero-line'] = mix(heroDark, D.fg, 0.16);
    D['hero-mark-p'] = D.fg;
    D['hero-mark-a'] = ensureContrast(ad, heroDark, 2.5);
    D['hero-mark-ink'] = heroDark;
    D['mark-p'] = D['brand-text'];
    D['mark-a'] = ad;
    D['mark-ink'] = D.surface;

    // Paper (statements and other documents) stays white in both modes, like a PDF, in the firm's own colors.
    const WHITE = '#FFFFFF';
    const paper = {
      'paper-bg': WHITE,
      'paper-fg': INK,
      'paper-fg-2': rf('ink2'),
      'paper-line': rf('rule'),
      'paper-soft': rf('paper2'),
      'paper-brand': ensureContrast(P, WHITE, 4.5),
      'paper-brand-fill': P,
      'paper-brand-ink': onP,
      'paper-mark-p': P,
      'paper-mark-a': A,
      'paper-mark-ink': onP
    };

    // What the Brand Studio reports back to the operator.
    const report = [
      { key: 'button', label: 'Button text on primary', ratio: contrast(L['brand-ink'], P), target: 4.5 },
      { key: 'link', label: 'Primary as text on white', ratio: contrast(L['brand-text'], LIGHT), target: 4.5, adjusted: L['brand-text'] !== P, original: contrast(P, LIGHT) },
      { key: 'accent', label: 'Accent as text on white', ratio: contrast(L['accent-text'], LIGHT), target: 4.5, adjusted: L['accent-text'] !== A, original: contrast(A, LIGHT) },
      { key: 'nav', label: 'Header text', ratio: contrast(L['nav-fg'], L['nav-bg']), target: 4.5 },
      { key: 'dark', label: 'Primary in dark mode', ratio: contrast(D['brand-text'], D.surface), target: 4.5, adjusted: D['brand-text'] !== P, original: contrast(P, D.surface) },
      { key: 'chart', label: 'Chart colors apart', delta: deltaE(L['seg-1'], L['seg-2']), target: 15 }
    ];

    if (diy) bandTokens(t, p, A, L, D);
    if (diy) layAccents(t, P, A, L, D);
    return { light: L, dark: D, paper, report, primary: P, accent: A };
  }

  /*
   * Phase 19 band and tint tokens (19-UI-SPEC §5.3, §5.4), self-serve only. The band is B's header and hero ground:
   * Graphite oklch(23% 0.01 60) (dark: 13%), or with Brand color the primary deepened to L 0.25, C up to 0.07 (both
   * appearances, as the brand header's dark step). With the White header the band tokens are graphite, for blocks set
   * on the band. On the band: on-band text (at least 10:1), on-band-2, and the primary's light step (brand-on-band,
   * at least 4.5:1; #7A2E3A gives 5.9:1 on graphite). --band-rule is the accent (the 1px rule closing the band).
   */
  function bandTokens(t, p, A, L, D) {
    const nav = lookOf(t).nav;
    const brand = nav === 'brand';
    const c = Math.min(p.c, 0.07);
    const set = (o, band, two, photo, rule) => {
      o['band'] = band;
      o['band-2'] = two;
      o['band-rule'] = rule;
      o['on-band'] = ensureContrast(oklch(0.96, 0.006, 80), band, 10);
      o['on-band-2'] = ensureContrast(oklch(0.83, 0.01, 80), band, 4.5);
      o['band-photo'] = photo;
      o['brand-on-band'] = ensureContrast(oklch(0.69, c, p.h), band, 4.5);
    };
    if (brand) set(L, oklch(0.25, c, p.h), oklch(0.3, c, p.h), oklch(0.34, c, p.h), A);
    else set(L, oklch(0.23, 0.01, 60), oklch(0.3, 0.01, 60), oklch(0.34, 0.01, 60), A);
    if (brand) set(D, oklch(0.25, c, p.h), oklch(0.3, c, p.h), oklch(0.34, c, p.h), D.accent);
    else set(D, oklch(0.13, 0.008, 60), oklch(0.2, 0.008, 60), oklch(0.24, 0.008, 60), D.accent);
    // the primary's quiet tint (selection, tinted panels): light oklch(92% 0.03 h), dark oklch(32% 0.04 h)
    L['brand-tint'] = oklch(0.92, Math.min(p.c, 0.03), p.h);
    D['brand-tint'] = oklch(0.32, Math.min(p.c, 0.04), p.h);
  }

  /*
   * 19-26 L5, self-serve only: the sponsor's colours as each layout's accents. --lay-accent and --lay-accent-2 are the
   * primary and second colour stepped to 4.5:1 on the variant's page ground; --lay-accent-on-dark and
   * --lay-accent-2-on-dark are each colour's light step oklch(0.72, min(C, 0.12), h) stepped to 4.5:1 on its darkest
   * ground. The light token object is measured against the light variant's grounds and the dark object against the dark
   * variant's (the layout's own grounds for its own scheme, alt for the other), as bandTokens sets L and D.
   */
  function layAccents(t, P, A, L, D) {
    const ly = LAYOUTS[layoutKey(t)];
    const own = { ground: ly.ground, dark: ly.dark };
    const light = ly.scheme === 'dark' ? ly.alt : own;
    const dark = ly.scheme === 'dark' ? own : ly.alt;
    const step = (hex) => {
      const c = toOklch(hex);
      return oklch(0.72, Math.min(c.c, 0.12), c.h);
    };
    const set = (o, g) => {
      o['lay-accent'] = ensureContrast(P, g.ground, 4.5);
      o['lay-accent-on-dark'] = ensureContrast(step(P), g.dark, 4.5);
      o['lay-accent-2'] = ensureContrast(A, g.ground, 4.5);
      o['lay-accent-2-on-dark'] = ensureContrast(step(A), g.dark, 4.5);
    };
    set(L, light);
    set(D, dark);
  }

  /* ---------- Phase 19 guard helpers ---------- */

  /**
   * Text over a picture (19-UI-SPEC §5.4): the least opacity (two decimals, rounded up) of the band colour under the
   * text at which the text keeps 4.5:1 over a pure white and a pure black pixel; null when even an opaque band fails.
   * The band is laid over the pixel in linear light, which asks for more opacity than a browser's own blending (in
   * encoded sRGB) needs, so the guard holds whichever way a device blends; it gives the spec's 0.86 for on-band text.
   */
  function scrim(textHex, bandHex) {
    const lt = luminance(textHex);
    const lb = luminance(bandHex);
    const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    for (let i = 0; i <= 100; i++) {
      const a = i / 100;
      if ([1, 0].every((px) => ratio(lt, a * lb + (1 - a) * px) >= 4.5)) return a;
    }
    return null;
  }
  /** The theme text colour that reads at 4.5:1 on a role's background in a token set (derive's light or dark), or null. */
  const ROLE_BG = { paper: 'page', plate: 'surface', rail: 'surface-2', tint: 'brand-tint', band: 'band', brand: 'brand-fill' };
  const ROLE_TEXT = { band: ['on-band', 'on-band-2'], brand: ['brand-fill-ink'] };
  function textOn(role, tokens) {
    const bg = tokens && has(ROLE_BG, role) ? normHex(tokens[ROLE_BG[role]]) : null;
    if (!bg) return null;
    const list = ROLE_TEXT[role] || ['fg', 'fg-2'];
    for (const k of list) {
      const c = normHex(tokens[k]);
      if (c && contrast(c, bg) >= 4.5) return c;
    }
    return null;
  }
  /** A logo's opaque pixels (alpha >= 128, RGBA) against the band: the contrast of their mean relative luminance. */
  function logoContrast(px, bandHex) {
    let sum = 0;
    let n = 0;
    for (let i = 0; i + 3 < (px ? px.length : 0); i += 4) {
      if (px[i + 3] < 128) continue;
      sum += 0.2126 * toLin(px[i] / 255) + 0.7152 * toLin(px[i + 1] / 255) + 0.0722 * toLin(px[i + 2] / 255);
      n++;
    }
    if (!n) return null;
    const a = sum / n;
    const b = luminance(bandHex);
    return Math.round(((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)) * 100) / 100;
  }
  /** A seeded generator (mulberry32): suggestFromImage gives the same answer for the same pixels. */
  function seeded(a) {
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let r = Math.imul(a ^ (a >>> 15), 1 | a);
      r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }
  /** derive's guard for a pair (self-serve): every Brand Studio report row at its target, white 4.5:1 on the fill. */
  function pairPasses(primary, accent) {
    const d = derive({ colors: { primary, accent } }, { diy: true });
    return d.report.every((r) => (r.ratio != null ? r.ratio >= r.target : r.delta >= r.target)) && contrast('#FFFFFF', d.light['brand-fill']) >= 4.5;
  }
  /**
   * Colours from a picture (RGBA pixels): k-means (k = 5, seed 19) in OKLab on the chromatic pixels (alpha >= 128,
   * OKLCH C >= 0.04). primary: the largest cluster with C >= 0.04, darkened until white text reads on it; accent: the
   * remaining cluster most different from it that passes the guard with it. { primary, accent }, or null when no pair
   * passes (never a failing pair).
   */
  function suggestFromImage(px) {
    const n = px ? Math.floor(px.length / 4) : 0;
    const step = Math.max(1, Math.floor(n / 6000));
    const pts = [];
    for (let i = 0; i < n; i += step) {
      const j = i * 4;
      if (px[j + 3] < 128) continue;
      const lab = rgbToOklab([px[j] / 255, px[j + 1] / 255, px[j + 2] / 255]);
      if (Math.hypot(lab[1], lab[2]) >= 0.04) pts.push(lab);
    }
    if (pts.length < 2) return null;
    const rnd = seeded(19);
    const k = Math.min(5, pts.length);
    let cents = [];
    for (let i = 0; i < k; i++) cents.push(pts[Math.floor(rnd() * pts.length)].slice());
    let sizes = [];
    for (let it = 0; it < 30; it++) {
      const sum = cents.map(() => [0, 0, 0]);
      sizes = cents.map(() => 0);
      for (const q of pts) {
        let best = 0;
        let bd = Infinity;
        cents.forEach((c, ci) => {
          const d = (q[0] - c[0]) ** 2 + (q[1] - c[1]) ** 2 + (q[2] - c[2]) ** 2;
          if (d < bd) {
            bd = d;
            best = ci;
          }
        });
        sizes[best]++;
        sum[best][0] += q[0];
        sum[best][1] += q[1];
        sum[best][2] += q[2];
      }
      cents = cents.map((c, ci) => (sizes[ci] ? sum[ci].map((v) => v / sizes[ci]) : c));
    }
    const clusters = cents
      .map((c, ci) => ({ hex: rgbToHex(oklabToRgb(c)), size: sizes[ci], c: Math.hypot(c[1], c[2]) }))
      .filter((x) => x.size > 0)
      .sort((a, b) => b.size - a.size);
    const first = clusters.find((x) => x.c >= 0.04);
    if (!first) return null;
    const primary = contrast('#FFFFFF', first.hex) >= 4.7 ? first.hex : ensureContrast(first.hex, '#FFFFFF', 4.7);
    const rest = clusters.filter((x) => x !== first).sort((a, b) => deltaE(b.hex, primary) - deltaE(a.hex, primary));
    for (const x of rest) if (pairPasses(primary, x.hex)) return { primary, accent: x.hex };
    return null;
  }

  /* ---------- Logo marks ---------- */

  /*
   * The 24 sponsor marks (18-UI-SPEC §8, D-10), hand-built for the regal frame, none reusing the five earlier designs.
   * Each is drawn in a 40x40 box in three colours: c.p (the firm's primary, contrast-guarded --mark-p), c.a (its second
   * colour, detail only) and c.ink (drawn on top of c.p). Every silhouette is in c.p, so the mark keeps at least 3:1
   * against paper and the dark frame whatever the second colour is. Letter marks take the firm's initials (1-3).
   */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const f = (c) => `style="fill:${c}"`;
  const s = (c, w) => `fill="none" style="stroke:${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;
  const txt = (L, c, font, y, size) => `<text x="20" y="${y}" text-anchor="middle" dominant-baseline="central" style="fill:${c};font-family:${font};font-weight:600;font-size:${size}px;letter-spacing:0.03em">${L}</text>`;
  const size = (L, two, three) => (L.length > 2 ? three : L.length === 2 ? two : two + 3);
  const leaves = (side) => {
    const k = side < 0 ? 1 : -1;
    return [[11, 31, -35], [8.6, 25.5, -18], [7.6, 19.5, 0], [8.4, 13.5, 18], [10.8, 8.4, 36]]
      .map(([x, y, r]) => `<ellipse cx="${side < 0 ? x : 40 - x}" cy="${y}" rx="2.1" ry="4" transform="rotate(${r * k} ${side < 0 ? x : 40 - x} ${y})"/>`).join('');
  };
  const rays = () => [180, 150, 120, 90, 60, 30, 0].map((d) => {
    const r = (d * Math.PI) / 180;
    const x1 = 20 + 14.5 * Math.cos(r), y1 = 28 - 14.5 * Math.sin(r), x2 = 20 + 18.5 * Math.cos(r), y2 = 28 - 18.5 * Math.sin(r);
    return `M${x1.toFixed(2)} ${y1.toFixed(2)} L${x2.toFixed(2)} ${y2.toFixed(2)}`;
  }).join(' ');
  const petals = () => [0, 45, 90, 135, 180, 225, 270, 315].map((d) => {
    const r = (d * Math.PI) / 180;
    return `<circle cx="${(20 + 10 * Math.cos(r)).toFixed(2)}" cy="${(20 + 10 * Math.sin(r)).toFixed(2)}" r="6"/>`;
  }).join('');

  const MARKS = {
    crest: { label: 'Crest' },
    escutcheon: { label: 'Escutcheon', letters: true },
    seal: { label: 'Seal', letters: true },
    cartouche: { label: 'Cartouche', letters: true },
    keystone: { label: 'Keystone' },
    portico: { label: 'Portico' },
    column: { label: 'Column' },
    tower: { label: 'Tower' },
    laurel: { label: 'Laurel', letters: true },
    crown: { label: 'Crown' },
    key: { label: 'Key' },
    compass: { label: 'Compass' },
    quatrefoil: { label: 'Quatrefoil' },
    lozenge: { label: 'Lozenge', letters: true },
    chevrons: { label: 'Chevrons' },
    sunburst: { label: 'Sunburst' },
    bastion: { label: 'Bastion' },
    rosette: { label: 'Rosette' },
    banner: { label: 'Banner', letters: true },
    obelisk: { label: 'Obelisk' },
    gate: { label: 'Gate' },
    balance: { label: 'Balance' },
    acorn: { label: 'Acorn' },
    ledger: { label: 'Ledger' }
  };
  const BODIES = {
    crest: (L, c) => `<path d="M6 4H34V18C34 28 27 34 20 37C13 34 6 28 6 18Z" ${f(c.p)}/><path d="M10 25L20 15L30 25V30L20 20L10 30Z" ${f(c.ink)}/><circle cx="20" cy="9.5" r="2.6" ${f(c.a)}/>`,
    escutcheon: (L, c, font) => `<path d="M5 5H35V17Q35 31 20 37Q5 31 5 17Z" ${f(c.p)}/><rect x="5" y="5" width="30" height="5" ${f(c.a)}/>${txt(L, c.ink, font, 21.5, size(L, 12.5, 10))}`,
    seal: (L, c, font) => `<circle cx="20" cy="20" r="18.5" ${f(c.p)}/><circle cx="20" cy="20" r="14.5" ${s(c.ink, 1.5)}/>${[[20, 3.6], [36.4, 20], [20, 36.4], [3.6, 20]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.3" ${f(c.a)}/>`).join('')}${txt(L, c.ink, font, 20.5, size(L, 12.5, 10))}`,
    cartouche: (L, c, font) => `<path d="M10 3H30A7 7 0 0 0 37 10V30A7 7 0 0 0 30 37H10A7 7 0 0 0 3 30V10A7 7 0 0 0 10 3Z" ${f(c.p)}/><rect x="12" y="28.5" width="16" height="1.8" ${f(c.a)}/>${txt(L, c.ink, font, 19, size(L, 13, 10.5))}`,
    keystone: (L, c) => `<path d="M3.5 12H11.5L15 35H5.5Z" ${f(c.a)}/><path d="M28.5 12H36.5L34.5 35H25Z" ${f(c.a)}/><path d="M13 5H27L23.5 35H16.5Z" ${f(c.p)}/><path d="M17 10H23" ${s(c.ink, 1.4)}/>`,
    portico: (L, c) => `<path d="M3 14L20 4L37 14Z" ${f(c.p)}/><rect x="5" y="15.5" width="30" height="3" ${f(c.p)}/>${[7.5, 14.5, 21.5, 28.5].map((x) => `<rect x="${x}" y="20" width="4" height="11" ${f(c.p)}/>`).join('')}<rect x="4" y="32" width="32" height="4" ${f(c.a)}/>`,
    column: (L, c) => `<rect x="8" y="4.5" width="24" height="4" ${f(c.a)}/><rect x="11" y="9" width="18" height="2.6" ${f(c.p)}/><rect x="13.5" y="11.6" width="13" height="19" ${f(c.p)}/><path d="M17 14V28.5M20 14V28.5M23 14V28.5" ${s(c.ink, 1.2)}/><rect x="11" y="30.6" width="18" height="2.6" ${f(c.p)}/><rect x="8" y="33.2" width="24" height="3.6" ${f(c.a)}/>`,
    tower: (L, c) => `<path d="M10 12H30V36H10Z" ${f(c.p)}/>${[10, 17.5, 25].map((x) => `<rect x="${x}" y="5" width="5" height="7.5" ${f(c.p)}/>`).join('')}<rect x="18.5" y="16.5" width="3" height="5.5" ${f(c.a)}/><path d="M16.5 36V29.5A3.5 3.5 0 0 1 23.5 29.5V36Z" ${f(c.ink)}/>`,
    laurel: (L, c, font) => `<g ${f(c.a)}>${leaves(-1)}${leaves(1)}</g><path d="M15 35.5Q20 33 25 35.5" ${s(c.p, 1.8)}/>${txt(L, c.p, font, 20, size(L, 12, 9.5))}`,
    crown: (L, c) => `<path d="M8 27L6 11L14 19L20 8L26 19L34 11L32 27Z" ${f(c.p)}/><rect x="8" y="27" width="24" height="6" ${f(c.p)}/><circle cx="6" cy="10" r="2.2" ${f(c.a)}/><circle cx="20" cy="7" r="2.4" ${f(c.a)}/><circle cx="34" cy="10" r="2.2" ${f(c.a)}/>${[14, 20, 26].map((x) => `<circle cx="${x}" cy="30" r="1.3" ${f(c.ink)}/>`).join('')}`,
    key: (L, c) => `<circle cx="20" cy="10.5" r="7.5" ${f(c.p)}/><circle cx="20" cy="10.5" r="3" ${f(c.ink)}/><rect x="17.8" y="17" width="4.4" height="20" ${f(c.p)}/><rect x="22.2" y="27" width="7" height="3.2" ${f(c.a)}/><rect x="22.2" y="32.4" width="4.5" height="3.2" ${f(c.a)}/>`,
    compass: (L, c) => `<path d="M29.2 10.8L20 16L10.8 10.8L16 20L10.8 29.2L20 24L29.2 29.2L24 20Z" ${f(c.a)}/><path d="M20 2L23.5 16.5L38 20L23.5 23.5L20 38L16.5 23.5L2 20L16.5 16.5Z" ${f(c.p)}/><circle cx="20" cy="20" r="2.4" ${f(c.ink)}/>`,
    quatrefoil: (L, c) => `<g ${f(c.p)}><circle cx="20" cy="11.5" r="8.3"/><circle cx="28.5" cy="20" r="8.3"/><circle cx="20" cy="28.5" r="8.3"/><circle cx="11.5" cy="20" r="8.3"/></g><path d="M20 14L26 20L20 26L14 20Z" ${f(c.a)}/><circle cx="20" cy="20" r="1.8" ${f(c.ink)}/>`,
    lozenge: (L, c, font) => `<path d="M20 1.5L38.5 20L20 38.5L1.5 20Z" ${f(c.p)}/><path d="M20 6.5L33.5 20L20 33.5L6.5 20Z" ${s(c.ink, 1.3)}/><circle cx="20" cy="4.6" r="1.1" ${f(c.a)}/><circle cx="20" cy="35.4" r="1.1" ${f(c.a)}/>${txt(L, c.ink, font, 20.5, size(L, 10.5, 8.5))}`,
    chevrons: (L, c) => `<path d="M4 16L20 5L36 16V22.5L20 11.5L4 22.5Z" ${f(c.p)}/><path d="M4 26L20 15L36 26V32.5L20 21.5L4 32.5Z" ${f(c.a)}/><rect x="4" y="33.5" width="32" height="3.5" ${f(c.p)}/>`,
    sunburst: (L, c) => `<path d="${rays()}" ${s(c.p, 2.2)}/><path d="M8 28A12 12 0 0 1 32 28Z" ${f(c.p)}/><rect x="3" y="29.5" width="34" height="3" ${f(c.a)}/><rect x="9" y="34.5" width="22" height="2" ${f(c.p)}/>`,
    bastion: (L, c) => `<path d="M20 3L26.47 12.1L37.12 15.44L30.46 24.4L30.58 35.56L20 32L9.42 35.56L9.54 24.4L2.88 15.44L13.53 12.1Z" ${f(c.p)}/><path d="M20 14L26.66 18.84L24.11 26.66H15.89L13.34 18.84Z" ${f(c.a)}/><circle cx="20" cy="21" r="2.2" ${f(c.ink)}/>`,
    rosette: (L, c) => `<g ${f(c.p)}>${petals()}</g><circle cx="20" cy="20" r="7" ${f(c.a)}/><circle cx="20" cy="20" r="2.6" ${f(c.p)}/>`,
    banner: (L, c, font) => `<path d="M1 17H7V31H1L4 24Z" ${f(c.a)}/><path d="M39 17H33V31H39L36 24Z" ${f(c.a)}/><rect x="5" y="11.5" width="30" height="16" ${f(c.p)}/><rect x="5" y="8" width="30" height="1.6" ${f(c.p)}/>${txt(L, c.ink, font, 19.8, size(L, 11.5, 9.5))}`,
    obelisk: (L, c) => `<path d="M16.6 8.5L20 3L23.4 8.5L25 31H15Z" ${f(c.p)}/><path d="M16.6 8.5L20 3L23.4 8.5Z" ${f(c.a)}/><rect x="11" y="31" width="18" height="3" ${f(c.a)}/><rect x="7.5" y="34.5" width="25" height="3" ${f(c.p)}/>`,
    gate: (L, c) => `<rect x="5" y="12" width="7.5" height="25" ${f(c.p)}/><rect x="27.5" y="12" width="7.5" height="25" ${f(c.p)}/><circle cx="8.75" cy="8" r="3.2" ${f(c.a)}/><circle cx="31.25" cy="8" r="3.2" ${f(c.a)}/><path d="M12.5 19.5Q20 12.5 27.5 19.5M16 18V37M20 16V37M24 18V37" ${s(c.p, 1.8)}/>`,
    balance: (L, c) => `<circle cx="20" cy="6" r="2.6" ${f(c.a)}/><rect x="18.9" y="8" width="2.2" height="25" ${f(c.p)}/><rect x="5" y="9.5" width="30" height="2.6" ${f(c.p)}/><path d="M8 12L4.5 22M8 12L11.5 22M32 12L28.5 22M32 12L35.5 22" ${s(c.p, 1.2)}/><path d="M2.5 22H13.5A5.5 4.5 0 0 1 2.5 22Z" ${f(c.a)}/><path d="M26.5 22H37.5A5.5 4.5 0 0 1 26.5 22Z" ${f(c.a)}/><path d="M11 37.5L20 31.5L29 37.5Z" ${f(c.p)}/>`,
    acorn: (L, c) => `<rect x="18.8" y="2.5" width="2.4" height="6.5" ${f(c.a)}/><path d="M12.5 19H27.5C27.5 28.5 24 34 20 36.8C16 34 12.5 28.5 12.5 19Z" ${f(c.p)}/><path d="M8.5 20C8.5 12.5 13.5 8 20 8C26.5 8 31.5 12.5 31.5 20Z" ${f(c.p)}/><path d="M12 15.5H28M10.5 18.5H29.5" ${s(c.ink, 1.1)}/>`,
    ledger: (L, c) => `<rect x="6.5" y="8" width="7.5" height="26" ${f(c.p)}/><rect x="16.25" y="4.5" width="7.5" height="29.5" ${f(c.a)}/><rect x="26" y="10" width="7.5" height="24" ${f(c.p)}/><path d="M7.5 13H13M7.5 29H13M27 15H32.5M27 29H32.5" ${s(c.ink, 1.3)}/><rect x="4" y="34.5" width="32" height="2.8" ${f(c.p)}/>`
  };
  /** Keys firms stored before the 24 marks, and the new mark each is drawn as. Stored data is never rewritten. */
  const OLD = Object.freeze({ monogram: 'cartouche', wing: 'chevrons', ridge: 'sunburst', wave: 'rosette', arch: 'portico' });
  /** The mark a stored key is drawn as: an old key's mapped mark, a current key itself, anything else monogram's mark. */
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const markKey = (type) => (own(OLD, type) ? OLD[type] : own(MARKS, type) ? type : 'cartouche');

  /** Mark artwork, 40x40. `c` gives the three colors as CSS values (vars or hex). */
  function markBody(type, letters, c, fontFamily) {
    const L = esc(String(letters || '').slice(0, 3).toUpperCase());
    return BODIES[markKey(type)](L, c, fontFamily || 'serif');
  }

  /** Inline mark that follows the surrounding context's --mark-* variables. */
  function markSVG(type, letters, cls) {
    const c = { p: 'var(--mark-p)', a: 'var(--mark-a)', ink: 'var(--mark-ink)' };
    return `<svg class="${cls || 'mark'}" viewBox="0 0 40 40" aria-hidden="true" focusable="false">${markBody(type, letters, c, 'var(--font-display)')}</svg>`;
  }

  function safeImage(src) {
    return typeof src === 'string' && /^data:image\/(png|jpeg|webp|gif|svg\+xml);base64,[A-Za-z0-9+/=\s]+$/.test(src) ? src : '';
  }

  /** Logo lockup: uploaded image, or generated mark + wordmark. */
  function lockup(t, opts) {
    opts = opts || {};
    const logo = t.logo || {};
    // Self-serve (19-UI-SPEC BR-05): the dark logo on dark headers, the mark where the full logo does not fit.
    if (DIY()) {
      const dark = opts.dark ? safeImage(logo.darkImage) : '';
      const mark = !dark && opts.compact ? safeImage(logo.markImage) : '';
      if (dark || mark) return `<span class="lockup lockup-image ${dark ? 'lockup-dark' : 'lockup-mark'}"><img class="logo-img" src="${dark || mark}" alt="${esc(t.name)}"></span>`;
    }
    const img = logo.type === 'image' ? safeImage(logo.image) : '';
    if (img) {
      return `<span class="lockup lockup-image${logo.plate ? ' has-plate' : ''}"><img class="logo-img" src="${img}" alt="${esc(t.name)}"></span>`;
    }
    const tag = t.tagline && !opts.compact ? `<span class="wm-tag">${esc(t.tagline)}</span>` : '';
    return `<span class="lockup">${markSVG(logo.type, logo.letters)}<span class="wm"><span class="wm-name">${esc(t.shortName || t.name)}</span>${tag}</span></span>`;
  }

  /* ---------- Applying a brand to the page ---------- */

  const block = (o) => Object.keys(o).map((k) => `--${k}:${o[k]};`).join('');
  let loadedFont = '';

  /** The address of a family stylesheet in assets/fonts, beside this script's own address (as the page has it). */
  function fontSheet(stem) {
    const rel = `../fonts/${stem}.css`;
    try {
      return HERE ? new URL(rel, HERE).href : `assets/fonts/${stem}.css`;
    } catch (e) {
      return `assets/fonts/${stem}.css`;
    }
  }
  /** Keeps one stylesheet link per family of the chosen pair (marked data-cv-tenant-font); the same choice twice does nothing. */
  function loadFont(list) {
    if (typeof document === 'undefined' || !Array.isArray(list) || !list.length) return;
    const key = list.join(' ');
    if (key === loadedFont) return;
    loadedFont = key;
    const want = list.map(fontSheet);
    const have = Array.from(document.querySelectorAll('link[data-cv-tenant-font]'));
    have.forEach((l) => {
      if (want.indexOf(l.href) < 0) l.remove();
    });
    want.forEach((href) => {
      if (have.some((l) => l.isConnected && l.href === href)) return;
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.setAttribute('data-cv-tenant-font', '');
      link.href = href;
      document.head.appendChild(link);
    });
  }

  function setFavicon(t, tk) {
    const logo = t.logo || {};
    let href;
    const img = logo.type === 'image' ? safeImage(logo.image) : '';
    // Self-serve: the sponsor's own square icon (a PNG) when uploaded.
    const icon = DIY() && /^data:image\/png;/.test(safeImage(logo.icon)) ? safeImage(logo.icon) : '';
    if (icon) href = icon;
    else if (img) href = img;
    else {
      const c = { p: tk.primary, a: tk.accent, ink: onColor(tk.primary) };
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40">${markBody(logo.type, logo.letters, c, 'Arial, sans-serif')}</svg>`;
      href = 'data:image/svg+xml,' + encodeURIComponent(svg);
    }
    let link = document.querySelector('link[rel="icon"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = href;
  }

  function apply(t) {
    // Phase 19 tokens (Q15 fill, band, tint) only in the self-serve edition.
    const tk = derive(t, { diy: DIY() });
    // 19-26: the self-serve edition shows the layout's own pair unless a FONTS pair is chosen; the managed edition as before.
    const f = DIY() ? fontOf(t) : FONTS[t.font] || FONTS.brygada;
    const r = RADII[t.radius] || RADII.soft;
    let el = document.getElementById('cv-brand-tokens');
    if (!el) {
      // Appended at the end of <body> so it comes after the stylesheet defaults in the cascade.
      el = document.createElement('style');
      el.id = 'cv-brand-tokens';
      document.body.appendChild(el);
    }
    const base = `--font-display:${f.display};--font-body:${f.body};--r-sm:${r.sm}px;--r-md:${r.md}px;--r-lg:${r.lg}px;--r-card:${r.card}px;--r-inner:${r.inner}px;--r-pill:${r.pill};--radius-panel:${r.panel}px;--radius-inner:${r.control};--display-weight:${f.weight || 500};--tracking-display:${f.tracking || '-0.02em'};${f.figures ? `--font-figures:${f.figures};` : ''}`;
    el.textContent =
      `:root{${block(tk.light)}${block(tk.paper)}${base}}\n` +
      `@media (prefers-color-scheme: dark){:root:not([data-theme="light"]){${block(tk.dark)}color-scheme:dark}}\n` +
      `:root[data-theme="dark"]{${block(tk.dark)}color-scheme:dark}`;
    loadFont(f.css);
    try {
      setFavicon(t, tk);
    } catch (e) {
      /* favicon is cosmetic */
    }
    return tk;
  }

  NS.brand = {
    normHex, contrast, ensureContrast, mix, onColor, deltaE, toOklch, oklch,
    FONTS, RADII, MARKS, OLD, markKey, STANDARD, derive, apply, markSVG, markBody, lockup, safeImage, esc,
    lookOf, scrim, textOn, logoContrast, suggestFromImage,
    LAYOUTS, LEGACY_LAYOUT, layoutOf, fontOf
  };
})(window);
