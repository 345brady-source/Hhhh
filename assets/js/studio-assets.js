/*
 * Phase 19 contract header (plan 19-05). Body built by plan 19-14.
 * The lines below are 19-05-PLAN.md's interfaces block, word for word; the plan named builds the body under them.
 *
 * Module contract:
 * studio-assets.js (19-14): panels Brand assets › Identity, Logo, Color, Pictures; NS.studio.choosePicture(o) -> Promise<id | ''>; NS.studio.focalEditor(id) -> Promise
 */
(function (NS) {
  'use strict';
  /** "1 change", "{n} changes" (fix-gate19a: one change is singular). */
  const changesN = (n) => `${n} ${n === 1 ? 'change' : 'changes'}`;
  if (!NS) return;
  NS.studio = NS.studio || {};
  const E = NS.EDITION || {};
  // The self-serve edition only (BR-01): diy.html and portal.html load this file; index.html never does.
  if (!E.diy || !NS.consoleKit || typeof NS.studio.panel !== 'function' || !NS.studio.draft) return;

  /*
   * Brand assets › Logo, Color and Pictures (19-UI-SPEC §8, §9 O3-O11, §10, §14; plan 19-14). Every control writes the
   * Brand Studio's draft (NS.studio.draft, 19-11); investors see nothing until Publish changes. Identity stays 19-11's.
   * Today's controls keep their markup (ids, data-bind, data-action, labels) so each is the same control in its place
   * (SAME SCREENS P19-STUDIO); the hero controls are replaced by the picture library and the corrected Hero hint (Q16).
   * Logo files: every raster is redrawn on a canvas, so no text chunk, EXIF or XMP survives (PNG and JPEG to PNG, WebP to
   * WebP; a browser that cannot write WebP gives PNG and that PNG is kept); SVG is kept as it is and shown only through
   * img. No PNG copy of the logo is made for emails (O31 not built).
   */
  const B = NS.brand;
  const U = NS.ui;
  const { h, icon } = U;
  const S = () => NS.state;
  const T = () => NS.state.ws.tenant;
  const D = NS.studio.draft;
  const ROUTE = 'console-brand';
  const onStudio = () => S().route === ROUTE;
  const can = () => NS.app.can('configure');
  const ui = () => (S().ui.assets19 = S().ui.assets19 || {});
  const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
  const P = () => NS.pictures;

  // 19-UI-SPEC §14, word for word
  const SAY = {
    full: 'Full logo',
    fullHint: 'SVG, or PNG 480 pixels wide or more',
    mark: 'Mark only',
    markHint: 'Used where the full logo does not fit',
    dark: 'Logo for dark backgrounds',
    darkNotSet: 'Not set. Made from your mark until you upload one.',
    icon: 'Browser tab icon',
    iconHint: 'Square, 512 pixels or more',
    uploadDark: 'Upload dark logo',
    uploadIcon: 'Upload icon',
    useMark: 'No logo file yet? Use a mark',
    suggest: 'Suggest colors from my logo',
    asYouType: 'Checked for contrast as you type',
    picsSub: 'Your own photos, placed by you in Pages',
    picsRules: 'Uploads are resized and saved as JPG, and camera and location details are removed. JPG, PNG, WebP or HEIC, up to 20 MB each.',
    describe: 'Describe this picture',
    describeHint: 'Read aloud to investors who use a screen reader. Say what it shows, such as the building and its city.',
    count: (n) => `${n} of 150`,
    decorative: 'Decorative picture: there is nothing to describe',
    focal: (x, y) => `Focal point, ${x}% across and ${y}% down. Arrow keys move it.`,
    focalHint: 'The point stays in view on every screen. Click, drag, or use the arrow keys.',
    crops: [['Desktop, 21:9', '21 / 9'], ['Phone, 4:3', '4 / 3'], ['Brand preview, 3:2', '3 / 2']],
    place: 'Place it in Pages',
    lowRes: (w, rec) => `<strong>Lower resolution.</strong> This picture is ${w} pixels wide, so it may look soft on large screens. A picture ${rec} pixels wide or more looks sharp everywhere.`,
    empty: 'No pictures yet. Upload your own photos of your properties, your team and your firm, then place them on any investor page in Pages.',
    darkHint: 'This logo is hard to see on a dark background. Upload a logo for dark backgrounds.',
    choose: 'Choose from your pictures',
    picN: (i) => `Picture ${i}`,
    removeAsk: (n) => `This picture is used in ${n === 1 ? '1 place' : `${n} places`}. Removing it removes it from those places when you publish.`,
    removeYes: 'Remove picture',
    removeNo: 'Keep picture',
    heroHint: "A wide photo across the top of each investor's home page and beside the sign-in form. JPG, PNG, WebP or HEIC."
  };
  // today's logo field words and errors (console.js logo-file), unchanged
  const TODAY = {
    big: (kb) => `That file is ${kb} KB. Use one under 400 KB.`,
    type: 'Use a PNG, SVG, JPG or WebP file.',
    unread: 'That image could not be read. Export it again as PNG.'
  };
  const KB400 = 400 * 1024;
  const LONG = 1600; // a logo file's long edge at most (19-UI-SPEC §10.1 logos)
  const WARN = { image: 480, markImage: 480, darkImage: 480, icon: 512 };

  /* ---------- the draft's tenant ---------- */
  const view = () => D.applied();
  const pics = () => {
    const v = D.get('pictures');
    return Array.isArray(v) ? v.filter((p) => p && typeof p === 'object') : [];
  };
  const picOf = (id) => pics().find((p) => p.id === id) || null;
  /** Writes a change to one picture record into the draft (the library itself, files and records, is NS.pictures'). */
  function setPic(id, patch) {
    D.set(
      'pictures',
      pics().map((p) => (p.id === id ? Object.assign({}, p, patch) : p))
    );
  }
  /** A picture just stored by NS.pictures joins a draft list of pictures when the draft has one (else Publish would drop it). */
  function joinDraft(rec) {
    const d = T().draft;
    if (d && d.fields && Array.isArray(d.fields.pictures) && !d.fields.pictures.some((p) => p && p.id === rec.id)) {
      d.fields.pictures.push(clone(rec));
      NS.app.save(true);
    }
  }

  /* ---------- the draft bar, redrawn in place ---------- */
  function bar() {
    const n = D.count();
    const s = document.querySelector('#view .st-draft-text strong');
    if (s) s.textContent = `${changesN(n)} not yet published.`;
    document.querySelectorAll('#view [data-action="studio-publish"], #view [data-action="studio-discard"]').forEach((b) => (b.disabled = !n));
  }

  /* ---------- reading files ---------- */
  const readDataURL = (blob) =>
    new Promise((ok, no) => {
      const r = new FileReader();
      r.onload = () => ok(String(r.result));
      r.onerror = () => no(new Error('read'));
      r.readAsDataURL(blob);
    });
  const decode = (src) =>
    new Promise((ok, no) => {
      const img = new Image();
      img.onload = () => (img.naturalWidth && img.naturalHeight ? ok(img) : no(new Error('empty')));
      img.onerror = () => no(new Error('decode'));
      img.src = src;
    });
  const bytesOf = (url) => {
    const i = url.indexOf(',');
    const b64 = url.slice(i + 1).replace(/\s+/g, '');
    return Math.floor((b64.length * 3) / 4) - (/==$/.test(b64) ? 2 : /=$/.test(b64) ? 1 : 0);
  };
  /**
   * A logo file as the data URL kept in the tenant: SVG as it is; a raster redrawn on a canvas (long edge 1600 at most,
   * smaller steps until it fits 400 KB): PNG and JPEG to PNG, WebP to WebP (the icon always PNG). { url, w, h } or an Error
   * whose message is today's sentence.
   */
  async function logoFile(file, slot) {
    if (!/^image\/(png|jpeg|webp|svg\+xml)$/.test(file.type) || file.size > KB400) throw new Error(file.size > KB400 ? TODAY.big(Math.round(file.size / 1024)) : TODAY.type);
    const src = await readDataURL(file).catch(() => '');
    if (!B.safeImage(src)) throw new Error(TODAY.unread);
    const svg = file.type === 'image/svg+xml';
    if (svg && slot !== 'icon') return { url: src, w: 0, h: 0, svg: true };
    let img;
    try {
      img = await decode(src);
    } catch (e) {
      throw new Error(TODAY.unread);
    }
    const w0 = img.naturalWidth;
    const h0 = img.naturalHeight;
    const type = slot !== 'icon' && file.type === 'image/webp' ? 'image/webp' : 'image/png';
    let k = Math.min(1, LONG / Math.max(w0, h0));
    for (let i = 0; i < 8; i++, k *= 0.8) {
      const cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.round(w0 * k));
      cv.height = Math.max(1, Math.round(h0 * k));
      const g = cv.getContext('2d');
      if (!g) break;
      g.imageSmoothingQuality = 'high';
      g.drawImage(img, 0, 0, cv.width, cv.height);
      let url = '';
      try {
        url = cv.toDataURL(type);
      } catch (e) {
        break;
      }
      if (!B.safeImage(url)) break;
      if (bytesOf(url) <= KB400) return { url, w: svg ? 0 : w0, h: svg ? 0 : h0 };
    }
    throw new Error(TODAY.big(Math.round(file.size / 1024)));
  }
  /** RGBA pixels of a data URL drawn at 256 px at most (null when it cannot be read). */
  async function pixels(url) {
    try {
      const img = await decode(url);
      const k = Math.min(1, 256 / Math.max(img.naturalWidth, img.naturalHeight));
      const cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.round(img.naturalWidth * k));
      cv.height = Math.max(1, Math.round(img.naturalHeight * k));
      const g = cv.getContext('2d');
      g.drawImage(img, 0, 0, cv.width, cv.height);
      return g.getImageData(0, 0, cv.width, cv.height).data;
    } catch (e) {
      return null;
    }
  }
  // the dark logo against the band (NS.brand.logoContrast), by data URL and band colour
  const RATIO = {};
  function darkRatio(url, band) {
    const key = band + ' ' + url.length + ' ' + url.slice(-64);
    if (Object.prototype.hasOwnProperty.call(RATIO, key)) return RATIO[key];
    RATIO[key] = undefined;
    pixels(url).then((px) => {
      RATIO[key] = px ? B.logoContrast(px, band) : null;
      if (onStudio() && S().studioSection === 'assets') redrawPanel('logo');
    });
    return undefined;
  }

  /* ---------- Brand assets › Logo ---------- */
  const SLOT_ID = { image: 'tb-logo', markImage: 'as-logo-mark', darkImage: 'as-logo-dark', icon: 'as-logo-icon' };
  const markColors = (t) => ({ p: t.colors.primary, a: t.colors.accent, ink: B.onColor(t.colors.primary) });
  const markArt = (t, k) => `<svg viewBox="0 0 40 40" aria-hidden="true">${B.markBody(k, t.logo.letters, markColors(t), 'var(--font-body)')}</svg>`;
  const warnLine = (slot) => {
    const w = (ui().warn || {})[slot];
    return w ? `<p class="as-warn" role="status">${SAY.lowRes(w.w, w.rec)}</p>` : '';
  };
  const errLine = (slot) => {
    const e = (ui().err || {})[slot];
    return `<span class="cs-error" id="${SLOT_ID[slot]}-err"${e ? '' : ' hidden'}>${e ? h(e) : ''}</span>`;
  };
  const fig = (cls, tile, name, hint, rest) =>
    `<figure class="as-file"><div class="as-tile${cls ? ' ' + cls : ''}">${tile}</div><figcaption><p class="as-name">${name}</p>${hint}</figcaption>${rest || ''}</figure>`;
  const upBtn = (slot, change, text, label, accept) =>
    `<label class="cs-btn cs-upload" for="${SLOT_ID[slot]}">${icon('up')}${text}<input type="file" id="${SLOT_ID[slot]}" class="sr-only" accept="${accept || 'image/png,image/jpeg,image/webp,image/svg+xml'}" data-change="${change}"${label ? ` aria-label="${label}"` : ''}></label>`;
  function logoPanel() {
    const t = view();
    const L = t.logo || {};
    const full = B.safeImage(L.image);
    const mark = B.safeImage(L.markImage);
    const dark = B.safeImage(L.darkImage);
    const ico = B.safeImage(L.icon);
    const img = (src) => `<img src="${src}" alt="">`;
    const k = B.markKey(L.type);
    const band = B.derive(t, { diy: true }).light.band;
    const r = dark ? darkRatio(dark, band) : undefined;
    // without a file, the firm's own lockup (the preview's markup), in the mark colours of each ground
    const tk = B.derive(t, { diy: true });
    const vars = (o) => `--mark-p:${h(o['mark-p'] || t.colors.primary)};--mark-a:${h(o['mark-a'] || t.colors.accent)};--mark-ink:${h(o['mark-ink'] || B.onColor(t.colors.primary))}`;
    const drawn = Object.assign({}, t, { logo: Object.assign({}, L, { type: L.type === 'image' ? k : L.type }) });
    // a picture of the logo: one image named by the firm's name (role img), as an uploaded file's img is
    const lock = (o) => `<span class="as-lock" role="img" aria-label="${h(t.name)}" style="${vars(o)}">${B.lockup(drawn)}</span>`;
    const darkTile = dark ? img(dark) : lock(tk.dark || {});
    // today's controls, markup unchanged (SAME SCREENS P19-STUDIO): Logo file, Monogram letters, the white tile, the marks
    const v = (p) => D.get(p);
    const letters = v('logo.letters');
    const todayField = `<div class="cs-field"><span>Logo file</span><label class="cs-btn cs-upload" for="tb-logo">${icon('up')}Upload image<input type="file" id="tb-logo" class="sr-only" accept="image/png,image/jpeg,image/webp,image/svg+xml" data-change="logo-file"></label><span class="cs-hint">PNG, SVG, JPG or WebP under 400 KB</span>${errLine('image')}</div>`;
    const marks = Object.keys(B.MARKS)
      .map((m) => `<button type="button" class="cs-mark" data-action="mark" data-mark="${m}" aria-pressed="${B.markKey(L.type) === m}">${markArt(t, m)}<span>${B.MARKS[m].label}</span></button>`)
      .join('');
    const uploaded = B.safeImage(L.image);
    return `<div class="as-files">
        ${fig('', full ? img(full) : lock(tk.light || {}), SAY.full, `<p class="cs-hint">${SAY.fullHint}</p>`, `${todayField}${warnLine('image')}`)}
        ${fig('', mark ? img(mark) : markArt(t, k), SAY.mark, `<p class="cs-hint">${SAY.markHint}</p>`, `<div class="cs-field">${upBtn('markImage', 'logo-mark-file', 'Upload image', SAY.mark)}${errLine('markImage')}</div>${warnLine('markImage')}`)}
        ${fig('as-tile-dark', darkTile, SAY.dark, dark ? '' : `<p class="cs-hint">${SAY.darkNotSet}</p>`, `${typeof r === 'number' && r < 3 ? `<p class="as-warn" role="status">${SAY.darkHint}</p>` : ''}<div class="cs-field">${upBtn('darkImage', 'logo-dark-file', SAY.uploadDark)}${errLine('darkImage')}</div>${warnLine('darkImage')}`)}
        ${fig('', ico ? img(ico) : `<span class="as-fav">${markArt(t, k)}${markArt(t, k)}</span>`, SAY.icon, `<p class="cs-hint">${SAY.iconHint}</p>`, `<div class="cs-field">${upBtn('icon', 'logo-icon-file', SAY.uploadIcon)}${errLine('icon')}</div>${warnLine('icon')}`)}
      </div>
      <div class="cs-grid">
        <label class="cs-field" for="tb-logo-letters"><span>Monogram letters</span><input id="tb-logo-letters" type="text" data-bind="tenant:logo.letters" value="${h(letters == null ? '' : letters)}" maxlength="3" spellcheck="false" data-upper></label>
        <label class="cs-check cs-wide" for="tb-logo-plate"><input id="tb-logo-plate" type="checkbox" data-bind="tenant:logo.plate"${v('logo.plate') ? ' checked' : ''}><span>Place the logo on a white tile<span class="cs-hint">Use with a brand-colored header and a dark logo file.</span></span></label>
      </div>
      <fieldset class="cs-field as-marks-set"><legend>${SAY.useMark}</legend><div class="cs-marks as-marks">${marks}${uploaded ? `<button type="button" class="cs-mark" data-action="mark" data-mark="image" aria-pressed="${L.type === 'image'}"><img src="${uploaded}" alt=""><span>Uploaded</span></button>` : ''}</div></fieldset>`;
  }

  /* ---------- Brand assets › Color ---------- */
  function colorField(label, key) {
    const v = B.normHex(D.get('colors.' + key)) || '#000000';
    return `<div class="cs-field"><label for="tb-color-${key}">${label}</label><div class="cs-color"><input type="color" id="tb-color-${key}-pick" aria-label="${label} picker" data-bind="tenant:colors.${key}" value="${v.toLowerCase()}"><input type="text" id="tb-color-${key}" data-bind="tenant:colors.${key}" data-hex value="${v}" maxlength="7" spellcheck="false"></div></div>`;
  }
  const PRESETS = [
    ['#006C95', '#77B6CA', 'Pool blue and water (standard)'],
    ['#0F2742', '#1F7A8C', 'Navy and teal'],
    ['#14304F', '#B4873F', 'Navy and brass'],
    ['#7A2E3A', '#B38B59', 'Burgundy and sand'],
    ['#2F5D3A', '#A8622A', 'Forest and copper'],
    ['#1D1D1F', '#9A7B3F', 'Charcoal and gold'],
    ['#3B2F63', '#B0703F', 'Plum and copper'],
    ['#0B5563', '#5C7A8A', 'Deep teal and slate'],
    ['#4A5A6A', '#2E5E8C', 'Slate and blue']
  ];
  function colorPanel() {
    const img = B.safeImage(D.get('logo.image'));
    return `<div class="cs-grid">${colorField('Primary', 'primary')}${colorField('Accent', 'accent')}</div>
      <div class="cs-presets">${PRESETS.map((p) => `<button type="button" class="cs-preset" data-action="preset" data-p="${p[0]}" data-a="${p[1]}" aria-label="${p[2]}" title="${p[2]}"><span style="background:${p[0]}"></span><span style="background:${p[1]}"></span></button>`).join('')}</div>
      <div class="cs-row"><button class="cs-btn" type="button" data-action="logo-suggest"${img ? '' : ' disabled'}>${SAY.suggest}</button></div>`;
  }
  /** Today's report rows (brand.js report), read from the tenant with the draft applied. */
  function reportHTML(t) {
    return B.derive(t)
      .report.filter((r) => r.key !== 'chart')
      .map((r) => `<li><span>${h(r.label)}</span><span class="cs-num">${r.ratio.toFixed(1)}:1</span>${r.adjusted ? '<span class="cs-badge cs-badge-adj">Adjusted</span>' : r.ratio >= r.target ? '<span class="cs-badge cs-badge-ok">Pass</span>' : '<span class="cs-badge cs-badge-bad">Low</span>'}</li>`)
      .join('');
  }
  /** The preview column redrawn from the studio's own page (studio.js brandPreview), focus kept where it is. */
  function redrawPreview() {
    const pv = document.getElementById('tb-preview');
    const v = NS.views[ROUTE];
    if (!pv || !v) return;
    const tmp = document.createElement('div');
    tmp.innerHTML = v.render();
    const fresh = tmp.querySelector('#tb-preview');
    if (fresh) pv.innerHTML = fresh.innerHTML;
    else {
      const rep = document.getElementById('tb-report');
      if (rep) rep.innerHTML = reportHTML(view());
    }
  }

  /* ---------- Brand assets › Pictures ---------- */
  const thumb = (rec, i, action) =>
    `<li><button type="button" class="as-pic" data-action="${action}" data-id="${h(rec.id)}" aria-label="${h(rec.decorative || !rec.alt ? SAY.picN(i + 1) : rec.alt)}"${ui().editing === rec.id && action === 'pic-edit' ? ' aria-current="true"' : ''}><img data-pic="${h(rec.id)}" alt="" style="object-position:${fx(rec)}% ${fy(rec)}%"></button></li>`;
  const clamp = (n) => Math.max(0, Math.min(100, Math.round(Number(n))));
  const fx = (r) => clamp(r && r.focal && Number(r.focal.x) >= 0 ? r.focal.x : 50);
  const fy = (r) => clamp(r && r.focal && Number(r.focal.y) >= 0 ? r.focal.y : 50);
  const uploadField = (id, slot) =>
    `<div class="cs-field cs-wide as-up"><label class="cs-btn cs-upload" for="${id}">${icon('up')}Upload image<input type="file" id="${id}" class="sr-only" multiple accept="image/jpeg,image/png,image/webp,image/heic,image/heif" data-change="pic-upload" data-slot="${slot}" aria-label="Pictures" aria-describedby="${id}-rules"></label><span class="cs-hint" id="${id}-rules">${SAY.picsRules}</span><span class="cs-error" id="${id}-err" role="alert"${ui().picErr ? '' : ' hidden'}>${h(ui().picErr || '')}</span></div>`;
  function libraryHTML(action) {
    const list = pics();
    return list.length ? `<ul class="as-lib">${list.map((r, i) => thumb(r, i, action)).join('')}</ul>` : `<p class="as-empty">${SAY.empty}</p>`;
  }
  /** One picture's editor (ids prefixed by pre: 'as-ed' in the panel, 'as-dl' in the dialog). */
  function editorHTML(id, pre, slot) {
    const r = picOf(id);
    if (!r) return '';
    const x = fx(r);
    const y = fy(r);
    const q = P() && P().quality ? P().quality(r, slot || 'picture') : null;
    const alt = String(r.alt || '').slice(0, 150);
    const say = SAY.focal(x, y);
    const ratio = r.w && r.h ? `${r.w} / ${r.h}` : '3 / 2';
    return `<div class="as-editor" data-editor="${h(id)}" data-pre="${pre}">
      <div class="as-stage" style="aspect-ratio:${ratio}"><img data-pic="${h(r.id)}" alt="" draggable="false"><button type="button" class="as-focal" data-action="pic-focal" data-id="${h(id)}" style="left:${x}%;top:${y}%" aria-label="${say}" aria-describedby="${pre}-focal-hint"></button></div>
      <p class="as-focal-say" aria-live="polite">${say}</p>
      <p class="cs-hint" id="${pre}-focal-hint">${SAY.focalHint}</p>
      <div class="as-crops">${SAY.crops.map(([cap, ar]) => `<figure><div class="as-crop" style="aspect-ratio:${ar}"><img data-pic="${h(r.id)}" alt="" style="object-position:${x}% ${y}%"></div><figcaption>${cap}</figcaption></figure>`).join('')}</div>
      ${q ? `<p class="as-warn" role="status">${SAY.lowRes(q.low, q.rec)}</p>` : ''}
      <div class="cs-field cs-wide as-alt"><label for="${pre}-alt">${SAY.describe}</label><textarea id="${pre}-alt" rows="2" maxlength="150" data-input="pic-alt" data-id="${h(id)}" aria-describedby="${pre}-alt-hint ${pre}-alt-count">${h(alt)}</textarea><span class="cs-hint" id="${pre}-alt-hint">${SAY.describeHint}</span><span class="as-count cs-num" id="${pre}-alt-count">${SAY.count(alt.length)}</span></div>
      <label class="cs-check cs-wide" for="${pre}-deco"><input id="${pre}-deco" type="checkbox" data-change="pic-decorative" data-id="${h(id)}"${r.decorative ? ' checked' : ''}><span>${SAY.decorative}</span></label>
      <div class="cs-row"><a class="as-place" href="#${ROUTE}" data-studio-go="pages">${SAY.place}</a><button class="cs-btn cs-btn-danger" type="button" data-action="pic-remove" data-id="${h(id)}">Remove</button></div>
    </div>`;
  }
  function picturesPanel() {
    const editing = ui().editing && picOf(ui().editing) ? ui().editing : '';
    return `${uploadField('as-pic-file', 'picture')}
      ${libraryHTML('pic-edit')}
      <p class="cs-hint as-hero-hint">${SAY.heroHint}</p>
      ${editing ? editorHTML(editing, 'as-ed', ui().editSlot) : ''}`;
  }

  /* ---------- the panels (replacing 19-11's relocated Logo, Color and Hero controls) ---------- */
  const ON = {
    logo: ['Sign-in', 'Every page header', 'Emails', 'Invitations and activation', 'E-sign signer view', 'Data room', 'Browser tab'],
    color: ['Buttons', 'Links', 'Current page in the navigation', 'Charts', 'Email accent', 'E-sign signer view', 'Focus rings'],
    pictures: ['Home (cover block)', 'Sign-in, until a sign-in picture is set', 'Brand preview']
  };
  NS.studio.panel('assets', 'logo', { title: 'Logo', showsOn: ON.logo, order: 20, render: logoPanel });
  NS.studio.panel('assets', 'color', { title: 'Color', hint: SAY.asYouType, showsOn: ON.color, order: 30, render: colorPanel });
  NS.studio.panel('assets', 'pictures', { title: 'Pictures', hint: SAY.picsSub, showsOn: ON.pictures, order: 40, render: picturesPanel });

  /** Redraws one panel's body in place (keeps the rest of the page and its focus). */
  function redrawPanel(key) {
    const sec = document.getElementById('st-assets-' + key);
    const fn = { logo: logoPanel, color: colorPanel, pictures: picturesPanel }[key];
    if (!sec || !fn) return NS.app.render();
    const head = sec.querySelector(':scope > .cs-panel-head');
    const shows = sec.querySelector(':scope > .st-shows');
    const tmp = document.createElement('div');
    tmp.innerHTML = fn();
    Array.from(sec.children).forEach((c) => {
      if (c !== head && c !== shows) c.remove();
    });
    const nodes = Array.from(tmp.childNodes);
    nodes.forEach((n) => sec.insertBefore(n, shows || null));
    hydrate(sec);
    wire(sec);
  }
  const hydrate = (root) => {
    if (P() && P().hydrate) P().hydrate(root || document.getElementById('view'));
  };
  // after each draw of the studio: pictures get their sources and the focal handles their pointer and keys
  const prevView = NS.views[ROUTE] || {};
  const prevAfter = prevView.after;
  NS.views[ROUTE] = Object.assign({}, prevView, {
    after(param) {
      if (typeof prevAfter === 'function') prevAfter.call(this, param);
      const v = document.getElementById('view');
      hydrate(v);
      wire(v);
    }
  });

  /* ---------- handlers ---------- */
  // Today's bindings of colors. and logo. on this page write the draft (19-11 kept them live until this plan).
  const prevBinder = NS.binders.tenant;
  NS.binders.tenant = (path, v, el) => {
    if (!onStudio() || !/^(colors|logo)\./.test(path)) return prevBinder(path, v, el);
    if (!can()) return;
    if (path.indexOf('colors.') === 0) {
      const hex = B.normHex(v);
      if (el) el.classList.toggle('is-invalid', !hex);
      if (!hex) return;
      v = hex;
      const key = path.split('.')[1];
      const other = el && el.type === 'color' ? document.getElementById(`tb-color-${key}`) : document.getElementById(`tb-color-${key}-pick`);
      if (other && document.activeElement !== other) other.value = el && el.type === 'color' ? hex : hex.toLowerCase();
    }
    D.set(path, v);
    bar();
    if (el && el.type === 'checkbox') return NS.app.render();
    redrawPreview();
    if (path === 'logo.letters') {
      // the marks and tiles show the letters; redraw the panel but keep the caret in the field
      const f = document.getElementById('tb-logo-letters');
      const at = f ? f.selectionStart : 0;
      redrawPanel('logo');
      const g = document.getElementById('tb-logo-letters');
      if (g) {
        g.focus();
        try {
          g.setSelectionRange(at, at);
        } catch (e) {
          /* not a text field */
        }
      }
    }
  };
  const wrap = (box, key, fn) => {
    const prev = box[key];
    box[key] = (el, e) => (onStudio() ? fn(el, e) : prev ? prev(el, e) : undefined);
  };
  wrap(NS.actions, 'mark', (el) => {
    if (!can()) return;
    D.set('logo.type', el.getAttribute('data-mark'));
    NS.app.render();
  });
  wrap(NS.actions, 'preset', (el) => {
    if (!can()) return;
    D.set('colors.primary', el.getAttribute('data-p'));
    D.set('colors.accent', el.getAttribute('data-a'));
    NS.app.render();
  });
  /** A logo file into the draft at logo.<slot>; the full logo also sets logo.type 'image'. */
  async function takeLogo(el, slot) {
    if (!can()) return;
    const file = el.files && el.files[0];
    if (!file) return;
    const st = ui();
    st.err = Object.assign({}, st.err, { [slot]: '' });
    st.warn = Object.assign({}, st.warn, { [slot]: null });
    let out;
    try {
      out = await logoFile(file, slot);
    } catch (e) {
      st.err[slot] = e.message || TODAY.unread;
      redrawPanel('logo');
      return;
    }
    if (!out.svg) {
      const need = WARN[slot];
      const w = slot === 'icon' ? Math.min(out.w, out.h) : out.w;
      if (need && w < need) st.warn[slot] = { w, rec: need };
    }
    D.set('logo.' + slot, out.url);
    if (slot === 'image') D.set('logo.type', 'image');
    NS.app.render();
  }
  wrap(NS.changes, 'logo-file', (el) => takeLogo(el, 'image'));
  NS.changes['logo-mark-file'] = (el) => takeLogo(el, 'markImage');
  NS.changes['logo-dark-file'] = (el) => takeLogo(el, 'darkImage');
  NS.changes['logo-icon-file'] = (el) => takeLogo(el, 'icon');
  // BR-06 O10: colours from the logo; only a pair brand.suggestFromImage returns (it never returns a failing pair)
  NS.actions['logo-suggest'] = async () => {
    if (!can()) return;
    const src = B.safeImage(D.get('logo.image'));
    if (!src) return;
    const px = await pixels(src);
    const pair = px ? B.suggestFromImage(px) : null;
    if (!pair || !B.normHex(pair.primary) || !B.normHex(pair.accent)) return;
    D.set('colors.primary', B.normHex(pair.primary));
    D.set('colors.accent', B.normHex(pair.accent));
    NS.app.render();
  };

  /* ---------- pictures: upload, edit, remove ---------- */
  /** Every chosen file through NS.pictures.accept for the slot; the first refusal's §14 sentence is shown. */
  async function takePictures(el) {
    if (!can()) return [];
    const list = Array.from(el.files || []);
    const slot = el.getAttribute('data-slot') || 'picture';
    const st = ui();
    st.picErr = '';
    const done = [];
    for (const f of list) {
      try {
        const rec = await P().accept(f, slot);
        joinDraft(rec);
        done.push(rec.id);
      } catch (e) {
        if (!st.picErr) st.picErr = e && e.message ? e.message : '';
      }
    }
    el.value = '';
    return done;
  }
  NS.changes['pic-upload'] = async (el) => {
    const inDialog = !!el.closest('#dlg');
    await takePictures(el);
    if (inDialog) return drawChooser();
    if (onStudio()) NS.app.render();
  };
  NS.actions['pic-edit'] = (el) => {
    ui().editing = el.getAttribute('data-id');
    ui().editSlot = 'picture';
    NS.app.render();
    const f = document.querySelector('#view .as-editor .as-focal');
    if (f) f.scrollIntoView({ block: 'nearest' });
  };
  NS.changes['pic-alt'] = (el) => {
    if (!can()) return;
    const id = el.getAttribute('data-id');
    const v = String(el.value || '').slice(0, 150);
    setPic(id, { alt: v });
    const c = document.getElementById(el.getAttribute('aria-describedby').split(' ')[1]);
    if (c) c.textContent = SAY.count(v.length);
    bar();
  };
  NS.changes['pic-decorative'] = (el) => {
    if (!can()) return;
    setPic(el.getAttribute('data-id'), { decorative: !!el.checked });
    bar();
  };
  NS.actions['pic-focal'] = () => {}; // the handle is moved by pointer and keys (wire)
  /** Puts the focal point at (x, y) on screen in the editor ed; commit writes it to the draft. */
  function placeFocal(ed, x, y, commit) {
    x = clamp(x);
    y = clamp(y);
    const id = ed.getAttribute('data-editor');
    const say = SAY.focal(x, y);
    const hd = ed.querySelector('.as-focal');
    if (hd) {
      hd.style.left = x + '%';
      hd.style.top = y + '%';
      hd.setAttribute('aria-label', say);
    }
    const live = ed.querySelector('.as-focal-say');
    if (live) live.textContent = say;
    ed.querySelectorAll('.as-crop img').forEach((i) => (i.style.objectPosition = `${x}% ${y}%`));
    if (commit && can()) {
      const r = picOf(id);
      if (!r || fx(r) !== x || fy(r) !== y) setPic(id, { focal: { x, y } });
      bar();
      const t = document.querySelector(`#view .as-pic[data-id="${CSS.escape(id)}"] img`);
      if (t) t.style.objectPosition = `${x}% ${y}%`;
    }
  }
  /** Pointer (click and drag) and keys (arrows 1%, Shift+arrows 10%) on each focal handle under root. */
  function wire(root) {
    if (!root) return;
    root.querySelectorAll('.as-editor').forEach((ed) => {
      if (ed.__wired) return;
      ed.__wired = true;
      const stage = ed.querySelector('.as-stage');
      const hd = ed.querySelector('.as-focal');
      if (!stage || !hd) return;
      const at = (e) => {
        const r = stage.getBoundingClientRect();
        return [((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100];
      };
      let drag = false;
      stage.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        drag = true;
        try {
          stage.setPointerCapture(e.pointerId);
        } catch (x) {
          /* not capturable */
        }
        const [x, y] = at(e);
        placeFocal(ed, x, y, false);
        e.preventDefault();
        hd.focus({ preventScroll: true });
      });
      stage.addEventListener('pointermove', (e) => {
        if (!drag) return;
        const [x, y] = at(e);
        placeFocal(ed, x, y, false);
      });
      const end = (e) => {
        if (!drag) return;
        drag = false;
        const [x, y] = at(e);
        placeFocal(ed, x, y, true);
      };
      stage.addEventListener('pointerup', end);
      stage.addEventListener('pointercancel', end);
      hd.addEventListener('keydown', (e) => {
        const step = e.shiftKey ? 10 : 1;
        const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
        if (!d) return;
        e.preventDefault();
        const x = parseFloat(hd.style.left) || 0;
        const y = parseFloat(hd.style.top) || 0;
        placeFocal(ed, x + d[0], y + d[1], true);
      });
    });
  }
  /** Every place in the draft-to-be that names the picture, with the picture taken out (BR-08: removed when published). */
  function clearUses(id) {
    const strip = (v) => {
      if (v === id) return '';
      if (Array.isArray(v)) return v.filter((x) => x !== id).map(strip);
      if (v && typeof v === 'object') {
        const o = {};
        Object.keys(v).forEach((k) => (o[k] = strip(v[k])));
        return o;
      }
      return v;
    };
    const names = (v) => JSON.stringify(v === undefined ? null : v).indexOf(JSON.stringify(id)) >= 0;
    const t = T();
    const pages = Object.assign({}, ((t.pages || {}).published) || {}, ((t.draft || {}).pages) || {});
    Object.keys(pages).forEach((k) => {
      const doc = D.get('pages.' + k);
      if (names(doc)) D.set('pages.' + k, strip(doc));
    });
    const custom = D.get('pages.custom');
    if (names(custom)) D.set('pages.custom', strip(custom));
    (NS.state.ws.offerings || []).forEach((o) => {
      const cur = D.get('offerings.' + o.id);
      if (names(cur)) D.set('offerings.' + o.id, strip(cur));
    });
    ['team', 'signin.picture', 'email.header'].forEach((p) => {
      const cur = D.get(p);
      if (names(cur)) D.set(p, strip(cur));
    });
  }
  async function removePicture(id) {
    clearUses(id);
    const d = T().draft;
    if (d && d.fields && Array.isArray(d.fields.pictures)) {
      d.fields.pictures = d.fields.pictures.filter((p) => !(p && p.id === id));
      if (!D.count()) delete T().draft;
    }
    await P().remove(id);
    if (ui().editing === id) ui().editing = '';
    if (document.querySelector(`#dlg[open] .as-editor[data-editor="${CSS.escape(id)}"]`)) U.closeDialog();
    NS.app.render();
  }
  NS.actions['pic-remove'] = (el) => {
    if (!can()) return;
    const id = el.getAttribute('data-id');
    const n = (P().usedIn(id) || []).length;
    if (!n) return removePicture(id);
    ui().removing = id;
    U.dialog(
      `<div class="dlg-head"><div><h2>${SAY.removeYes}</h2></div></div>
      <div class="dlg-body"><p>${SAY.removeAsk(n)}</p>
        <div class="cs-row cs-row-end"><button class="cs-btn cs-btn-danger" type="button" data-action="pic-remove-yes">${SAY.removeYes}</button><button class="cs-btn" type="button" data-action="close-dialog" autofocus>${SAY.removeNo}</button></div>
      </div>`
    );
  };
  NS.actions['pic-remove-yes'] = () => {
    const id = ui().removing;
    ui().removing = '';
    U.closeDialog();
    if (id) removePicture(id);
  };

  /* ---------- NS.studio.choosePicture and NS.studio.focalEditor (dialogs) ---------- */
  let choosing = null; // { slot, resolve }
  function drawChooser() {
    if (!choosing) return;
    U.dialog(
      `<div class="dlg-head"><div><h2>${SAY.choose}</h2></div><div class="dlg-actions"><button class="icon-btn" type="button" data-action="close-dialog" aria-label="Close">${icon('close')}</button></div></div>
      <div class="dlg-body as-chooser">${uploadField('as-dl-file', choosing.slot)}${libraryHTML('pic-pick')}</div>`,
      'dlg-wide'
    );
    hydrate(document.getElementById('dlg'));
  }
  const onClose = (fn) => {
    const d = document.getElementById('dlg');
    if (!d) return;
    const h1 = () => {
      d.removeEventListener('close', h1);
      fn();
    };
    d.addEventListener('close', h1);
  };
  /** Opens the picture library as a dialog (choose, or upload then choose); resolves the chosen id, or '' when closed. */
  function choosePicture(o) {
    o = o || {};
    if (choosing) choosing.resolve('');
    return new Promise((resolve) => {
      const me = { slot: P() && P().SLOTS && P().SLOTS[o.slot] ? o.slot : 'picture', resolve, done: false };
      me.resolve = (v) => {
        if (me.done) return;
        me.done = true;
        if (choosing === me) choosing = null;
        resolve(v);
      };
      choosing = me;
      drawChooser();
      onClose(() => me.resolve(''));
    });
  }
  NS.actions['pic-pick'] = (el) => {
    const c = choosing;
    const id = el.getAttribute('data-id');
    if (!c) return;
    c.resolve(id);
    U.closeDialog();
  };
  /** Opens one picture's editor as a dialog; resolves when it closes. Every change goes to the draft. */
  function focalEditor(id, o) {
    o = o || {};
    return new Promise((resolve) => {
      if (!picOf(id)) return resolve();
      U.dialog(
        `<div class="dlg-head"><div><h2>${h(SAY.picN(pics().findIndex((p) => p.id === id) + 1))}</h2></div><div class="dlg-actions"><button class="icon-btn" type="button" data-action="close-dialog" aria-label="Close">${icon('close')}</button></div></div>
        <div class="dlg-body">${editorHTML(id, 'as-dl', o.slot)}</div>`,
        'dlg-wide'
      );
      const d = document.getElementById('dlg');
      hydrate(d);
      wire(d);
      onClose(() => {
        if (onStudio()) NS.app.render();
        resolve();
      });
    });
  }
  /**
   * Plan 19-45: the picture editor's description field on its own, for Brand assets › Investment photos (one field, one
   * change handler: 'pic-alt' writes the description into the draft's pictures). pre: a unique id prefix; o.invalid marks it.
   */
  function altField(id, pre, o) {
    o = o || {};
    const r = pics().find((p) => p && p.id === id) || {};
    const alt = String(r.alt || '').slice(0, 150);
    return `<div class="cs-field cs-wide as-alt"><label for="${pre}-alt">${SAY.describe}</label><textarea id="${pre}-alt" rows="2" maxlength="150" data-input="pic-alt" data-id="${h(id)}" aria-describedby="${pre}-alt-hint ${pre}-alt-count${o.invalid ? ` ${pre}-alt-err` : ''}"${o.invalid ? ' aria-invalid="true"' : ''}>${h(alt)}</textarea><span class="cs-hint" id="${pre}-alt-hint">${SAY.describeHint}</span><span class="as-count cs-num" id="${pre}-alt-count">${SAY.count(alt.length)}</span></div>`;
  }
  Object.assign(NS.studio, { choosePicture, focalEditor, altField });
})(window.CVPortal);
