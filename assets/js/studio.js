/*
 * Phase 19 contract header (plan 19-05). Body built by plan 19-11.
 * The lines below are 19-05-PLAN.md's interfaces block, word for word; the plan named builds the body under them.
 *
 * Module contract:
 * studio.js (19-11): NS.studio = { panel(section, key, { title, render, showsOn }), draft: { get(path), set(path, value), count(), publish(), discard() }, open(section) }
 */
(function (NS) {
  'use strict';
  if (!NS) return;
  NS.studio = NS.studio || {};
  const E = NS.EDITION || {};
  // The self-serve edition only (BR-01): diy.html and portal.html load this file; index.html never does, and the managed
  // Portal and brand (console.js) is untouched.
  if (!E.diy || !NS.consoleKit) return;

  /*
   * The Brand Studio (19-UI-SPEC §8, §13.1, §14): Portal and brand as one customisation workspace in four sections, Brand
   * assets, Theme, Pages and Preview, each drawing the panels registered for it (NS.studio.panel), with a draft the
   * investors never see (tenant.draft, stripped from every investor part: investor-view.js CONSOLE_ONLY_TENANT) until
   * Publish changes copies it into the tenant.
   *
   * Today's controls keep their markup (ids, data-bind, labels) so every one of them is the same control in its new place
   * (SAME SCREENS P19-STUDIO); on this page the tenant binder writes their values to the draft instead of the live tenant.
   * Sequencing (until 19-14 merges): the Logo, Color and Hero controls are today's with today's handlers (console.js
   * logo-file, hero-file, mark, preset and the colors./logo. bindings), which apply at once as today.
   */
  const B = NS.brand;
  const U = NS.ui;
  const { h, icon } = U;
  const K = NS.consoleKit;
  const S = () => NS.state;
  const W = () => NS.state.ws;
  const T = () => NS.state.ws.tenant;
  const canConfigure = () => NS.app.can('configure');
  const ROUTE = 'console-brand';
  const own = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);
  const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  /* ---------- the registry ---------- */
  const SECTIONS = [
    ['assets', 'Brand assets', 'Logo files, colors, photos'],
    ['theme', 'Theme', 'Type, header, footer, corners'],
    ['pages', 'Pages', 'Arrange every investor page'],
    ['preview', 'Preview', 'See it across the portal']
  ];
  const REG = { assets: [], theme: [], pages: [], preview: [] };
  /** Registers (or replaces in place) the panel key of a section: { title, render(t) -> HTML, showsOn: [surface], order }. */
  function panel(section, key, o) {
    const list = REG[section];
    if (!list) throw new Error(`studio.panel: no section ${section}`);
    o = o || {};
    const i = list.findIndex((p) => p.key === key);
    const order = typeof o.order === 'number' ? o.order : i >= 0 ? list[i].order : (list.length + 1) * 10;
    const rec = Object.assign({}, o, { key, section, order });
    if (i >= 0) list[i] = rec;
    else list.push(rec);
  }
  const panelsOf = (section) => REG[section].map((p, i) => [p, i]).sort((a, b) => a[0].order - b[0].order || a[1] - b[1]).map((x) => x[0]);

  /* ---------- the draft (tenant.draft, 19-05's shape) ---------- */
  // pages.<pageKey> -> draft.pages; pages.custom -> draft.custom; pages.template -> draft.template; offerings.<id> ->
  // draft.offerings (applied to ws.offerings on Publish); any other dot path under the tenant -> draft.fields.
  function slot(path) {
    const p = String(path || '');
    if (p === 'pages.custom') return { kind: 'custom' };
    if (p === 'pages.template') return { kind: 'template' };
    let m = /^pages\.(.+)$/.exec(p);
    if (m && m[1] !== 'published') return { kind: 'page', key: m[1] };
    m = /^offerings\.(.+)$/.exec(p);
    if (m) return { kind: 'offering', key: m[1] };
    return { kind: 'field', key: p };
  }
  const pagesOf = (t) => (t.pages && typeof t.pages === 'object' ? t.pages : {});
  function liveOf(s) {
    const t = T();
    if (s.kind === 'field') return NS.app.getPath(t, s.key);
    if (s.kind === 'page') return (pagesOf(t).published || {})[s.key];
    if (s.kind === 'custom') return pagesOf(t).custom;
    if (s.kind === 'template') return pagesOf(t).template;
    const o = (W().offerings || []).find((x) => x.id === s.key);
    return o ? { pictures: o.pictures, gallery: o.gallery } : undefined;
  }
  function draftOf(s) {
    const d = T().draft;
    if (!d || typeof d !== 'object') return { has: false };
    if (s.kind === 'field') return own(d.fields, s.key) ? { has: true, v: d.fields[s.key] } : { has: false };
    if (s.kind === 'page') return own(d.pages, s.key) ? { has: true, v: d.pages[s.key] } : { has: false };
    if (s.kind === 'offering') return own(d.offerings, s.key) ? { has: true, v: d.offerings[s.key] } : { has: false };
    return own(d, s.kind) ? { has: true, v: d[s.kind] } : { has: false };
  }
  function count() {
    const d = T().draft;
    if (!d || typeof d !== 'object') return 0;
    const n = (o) => (o && typeof o === 'object' ? Object.keys(o).length : 0);
    return n(d.fields) + n(d.pages) + n(d.offerings) + (own(d, 'custom') ? 1 : 0) + (own(d, 'template') ? 1 : 0);
  }
  /** The draft value at path, else the published one. */
  function get(path) {
    const s = slot(path);
    const d = draftOf(s);
    return clone(d.has ? d.v : liveOf(s));
  }
  /** Writes path into the draft (a field set back to its published value leaves the draft) and saves the workspace. */
  function set(path, value) {
    const s = slot(path);
    const t = T();
    const d = t.draft && typeof t.draft === 'object' ? t.draft : (t.draft = { fields: {} });
    value = clone(value);
    if (s.kind === 'field') {
      d.fields = d.fields && typeof d.fields === 'object' ? d.fields : {};
      if (same(value, liveOf(s))) delete d.fields[s.key];
      else d.fields[s.key] = value;
    } else if (s.kind === 'page' || s.kind === 'offering') {
      const box = s.kind === 'page' ? 'pages' : 'offerings';
      d[box] = d[box] && typeof d[box] === 'object' ? d[box] : {};
      d[box][s.key] = value;
    } else d[s.kind] = value;
    if (!count()) delete t.draft;
    S().studioBlocked = 0;
    NS.app.save(true);
  }
  /** The tenant as it will be once the draft is published (a copy; the workspace is not changed). */
  function applied() {
    const t = clone(Object.assign({}, T(), { draft: undefined }));
    const d = T().draft || {};
    Object.keys(d.fields || {}).forEach((p) => NS.app.setPath(t, p, clone(d.fields[p])));
    if (d.pages || own(d, 'custom') || own(d, 'template')) {
      t.pages = t.pages && typeof t.pages === 'object' ? t.pages : {};
      if (d.pages) t.pages.published = Object.assign({}, t.pages.published || {}, clone(d.pages));
      if (own(d, 'custom')) t.pages.custom = clone(d.custom);
      if (own(d, 'template')) t.pages.template = d.template;
    }
    return t;
  }
  /**
   * O34: every draft page is validated (NS.pageSchema.validate) and, when NS.blocks.guard is there (19-13), every block of
   * it guarded; any failure blocks Publish ({ ok: false, n }). Otherwise the draft is copied into the tenant (fields by dot
   * path, pages, custom pages, template, offering pictures) and cleared.
   */
  function publish() {
    const t = T();
    const d = t.draft;
    if (!d || !count()) return { ok: true, n: 0 };
    const after = applied();
    // pageschema.js validate reads ctx.pictures (the library's ids, the draft's list when it has one) and ctx.offerings (the
    // offerings open for investment), as the server's check does (server/lib/pages-schema.mjs)
    const lists = { pictures: (Array.isArray(after.pictures) ? after.pictures : []).map((p) => p && p.id).filter(Boolean), offerings: (W().offerings || []).filter((o) => o && o.status === 'Raising').map((o) => o.id) };
    const ctxFor = (key) => Object.assign({}, NS.blocks && typeof NS.blocks.ctx === 'function' ? NS.blocks.ctx(after) : { t: after, ws: W(), page: key, editor: false, direction: B.lookOf(after).direction }, lists);
    let n = 0;
    Object.keys(d.pages || {}).forEach((key) => {
      const doc = d.pages[key];
      const ctx = ctxFor(key);
      if (NS.pageSchema && typeof NS.pageSchema.validate === 'function') {
        const r = NS.pageSchema.validate(doc, ctx);
        if (!r || r.ok !== true) n += 1;
      }
      if (NS.blocks && typeof NS.blocks.guard === 'function' && doc && Array.isArray(doc.blocks))
        doc.blocks.forEach((b) => {
          const r = NS.blocks.guard(b, ctx);
          if (!r || r.ok !== true) n += 1;
        });
    });
    if (n > 0) return { ok: false, n };
    const changed = Object.keys(d.fields || {});
    changed.forEach((p) => NS.app.setPath(t, p, clone(d.fields[p])));
    if (d.pages || own(d, 'custom') || own(d, 'template')) {
      t.pages = t.pages && typeof t.pages === 'object' ? t.pages : {};
      if (d.pages) {
        t.pages.published = t.pages.published && typeof t.pages.published === 'object' ? t.pages.published : {};
        Object.keys(d.pages).forEach((k) => (t.pages.published[k] = clone(d.pages[k])));
      }
      if (own(d, 'custom')) t.pages.custom = clone(d.custom);
      if (own(d, 'template')) t.pages.template = d.template;
    }
    Object.keys(d.offerings || {}).forEach((id) => {
      const o = (W().offerings || []).find((x) => x.id === id);
      const v = d.offerings[id] || {};
      if (!o) return;
      if (own(v, 'pictures')) o.pictures = clone(v.pictures);
      if (own(v, 'gallery')) o.gallery = v.gallery;
    });
    const what = changed.concat(Object.keys(d.pages || {}).map((k) => 'pages.' + k), own(d, 'custom') ? ['pages.custom'] : [], own(d, 'template') ? ['pages.template'] : [], Object.keys(d.offerings || {}).map((k) => 'offerings.' + k));
    delete t.draft;
    S().studioBlocked = 0;
    K.audit('Portal settings updated', `Published: ${what.join(', ')}`, '', 'portal');
    NS.app.applyTenant();
    NS.app.save(true);
    return { ok: true, n: 0 };
  }
  function discard() {
    delete T().draft;
    S().studioBlocked = 0;
    NS.app.save(true);
  }
  /** Opens a section of the studio (state.studioSection). */
  function open(section) {
    if (!REG[section]) return;
    S().studioSection = section;
    if (S().route === ROUTE) NS.app.render();
  }
  Object.assign(NS.studio, { panel, draft: { get, set, count, publish, discard, applied }, open });

  /* ---------- today's controls, read through the draft ---------- */
  const val = (path) => get(path);
  function tField(label, path, opts) {
    opts = opts || {};
    const v = val(path);
    const id = 'tb-' + path.replace(/\./g, '-');
    if (opts.textarea) return `<label class="cs-field cs-wide" for="${id}"><span>${label}</span><textarea id="${id}" rows="${opts.rows || 3}" data-bind="tenant:${path}" maxlength="${opts.max || 600}">${h(v)}</textarea></label>`;
    return `<label class="cs-field${opts.wide ? ' cs-wide' : ''}" for="${id}"><span>${label}</span><input id="${id}" type="text" data-bind="tenant:${path}" value="${h(v == null ? '' : v)}" maxlength="${opts.max || 80}"${opts.spell === false ? ' spellcheck="false"' : ''}${opts.upper ? ' data-upper' : ''}>${opts.hint ? `<span class="cs-hint">${opts.hint}</span>` : ''}</label>`;
  }
  /** Today's segmented radios; chosen: the option shown as chosen (default: the stored value at path). */
  function seg(label, path, options, chosen) {
    const v = chosen === undefined ? val(path) : chosen;
    return `<fieldset class="cs-field"><legend>${label}</legend><div class="cs-seg">${options.map(([x, l]) => `<label><input type="radio" name="tb-${path.replace(/\./g, '-')}" value="${x}" data-bind="tenant:${path}"${v === x ? ' checked' : ''}><span>${l}</span></label>`).join('')}</div></fieldset>`;
  }
  function tCheck(label, path, hint) {
    const v = val(path);
    return `<label class="cs-check cs-wide" for="tb-${path.replace(/\./g, '-')}"><input id="tb-${path.replace(/\./g, '-')}" type="checkbox" data-bind="tenant:${path}"${v ? ' checked' : ''}><span>${label}${hint ? `<span class="cs-hint">${hint}</span>` : ''}</span></label>`;
  }
  function colorField(label, key) {
    const v = B.normHex(T().colors[key]) || '#000000';
    return `<div class="cs-field"><label for="tb-color-${key}">${label}</label><div class="cs-color"><input type="color" id="tb-color-${key}-pick" aria-label="${label} picker" data-bind="tenant:colors.${key}" value="${v.toLowerCase()}"><input type="text" id="tb-color-${key}" data-bind="tenant:colors.${key}" data-hex value="${v}" maxlength="7" spellcheck="false"></div></div>`;
  }
  /** A new segmented group (19-UI-SPEC §13.1): buttons with aria-pressed, each writing its value to the draft. */
  function segBtns(label, path, options, chosen) {
    return `<fieldset class="cs-field st-field"><legend>${label}</legend><div class="st-seg" role="group">${options
      .map(([x, l]) => `<button type="button" data-action="studio-set" data-path="${path}" data-value="${x}" aria-pressed="${chosen === x}">${l}</button>`)
      .join('')}</div></fieldset>`;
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
  function reportHTML(t) {
    return B.derive(t)
      .report.filter((r) => r.key !== 'chart')
      .map((r) => `<li><span>${h(r.label)}</span><span class="cs-num">${r.ratio.toFixed(1)}:1</span>${r.adjusted ? '<span class="cs-badge cs-badge-adj">Adjusted</span>' : r.ratio >= r.target ? '<span class="cs-badge cs-badge-ok">Pass</span>' : '<span class="cs-badge cs-badge-bad">Low</span>'}</li>`)
      .join('');
  }
  /** Today's preview column (console.js brandPreview), drawn from the tenant with the draft applied. */
  function brandPreview() {
    const t = applied();
    const hm = t.home || {};
    const hero = B.safeImage(hm.hero);
    const about = String(hm.about || '').trim();
    const metrics = [[hm.m1v, hm.m1l], [hm.m2v, hm.m2l], [hm.m3v, hm.m3l]].filter((m) => String(m[0] || '').trim());
    return `<div class="pv">
      <p class="pv-label">Investor portal preview</p>
      <div class="pv-portal pv-shell">
        <div class="pv-head"><span class="pt-logo">${B.lockup(t)}</span><span class="pv-nav"><span class="is-on">Home</span><span>Investments</span></span></div>
        ${hero ? `<div class="pv-banner"><img src="${hero}" alt=""></div>` : ''}
        <div class="pv-in">
          <div class="pv-title"><strong>Davis Family Trust</strong><span>Account ${h(t.idPrefix || 'A')}-1001</span></div>
          <div class="pv-card"><h3>Portfolio</h3><span class="pv-bar"><span style="width:62%"></span></span><span class="pv-bar pv-bar-2"><span style="width:24%"></span></span>
            <div class="pv-row"><a>${h(t.shortName)} Sample Offering</a><span>$250,000</span></div>
            <div class="pv-hold">${NS.holdBar({ progress: 0.62, windowStart: 0.72, remaining: 'Exit window opens in 7 months' })}</div>
          </div>
          <div class="pv-card"><h3>${about || metrics.length ? 'Company overview' : 'Investor relations'}</h3>${about ? `<p class="pv-about">${h(about.length > 150 ? about.slice(0, 150).replace(/\s+\S*$/, '') + '…' : about)}</p>` : ''}${metrics.length ? `<dl class="pv-metrics">${metrics.map((m) => `<div><dd>${h(m[0])}</dd><dt>${h(m[1] || '')}</dt></div>`).join('')}</dl>` : ''}${about || metrics.length ? '' : `<p class="pv-about">${h(t.support.team)}<br>${h(t.support.phone)}</p>`}
            <span class="btn btn-primary pv-btn">Review and subscribe</span>
          </div>
        </div>
      </div>
      <p class="pv-label">Accessibility check</p>
      <ul class="cs-report" id="tb-report">${reportHTML(t)}</ul>
      <p class="cs-hint">If a brand color is too light or dark to read as text, the portal uses a deeper or brighter step of the same hue. Buttons keep the exact color.</p>
    </div>`;
  }

  /* ---------- Shows on (19-UI-SPEC §8, §13.1) ---------- */
  const showsOn = (list) =>
    `<div class="st-shows"><p class="st-shows-h">Shows on</p><ul>${list.map((s) => `<li>${h(s)}</li>`).join('')}</ul><a class="st-see" href="#${ROUTE}" data-studio-go="preview">See it across the portal</a></div>`;
  const ON = {
    identity: ['Sign-in', 'Every page header', 'Emails', 'Invitations and activation'],
    logo: ['Sign-in', 'Every page header', 'Emails', 'Invitations and activation', 'E-sign signer view', 'Data room', 'Browser tab'],
    color: ['Buttons', 'Links', 'Current page in the navigation', 'Charts', 'Email accent', 'E-sign signer view', 'Focus rings'],
    pictures: ['Home (cover block)', 'Sign-in, until a sign-in picture is set', 'Brand preview'],
    type: ['Every investor page', 'Sign-in, invitation and activation', 'E-sign signer view', 'Data room'],
    header: ['Every investor page', 'Sign-in', 'Data room', 'E-sign signer view'],
    footer: ['Every investor page', 'Sign-in'],
    buttons: ['Every investor page', 'Sign-in, invitation and activation', 'E-sign signer view', 'Data room']
  };

  /* ---------- Brand assets ---------- */
  panel('assets', 'identity', {
    title: 'Identity',
    showsOn: ON.identity,
    order: 10,
    render: () => `<div class="cs-grid">
      ${tField('Firm name', 'name')}
      ${tField('Short name', 'shortName', { max: 32 })}
      ${tField('Logo tagline', 'tagline', { max: 40, hint: 'Small line under the name. Leave blank to hide.' })}
      ${tField('Legal entity', 'legalName', { max: 120 })}
      ${tField('Portal name', 'portalName', { max: 40 })}
      ${tField('Custom domain', 'domain', { spell: false, hint: 'Requires a DNS record pointing to the platform.' })}
    </div>`
  });
  panel('assets', 'logo', {
    title: 'Logo',
    showsOn: ON.logo,
    order: 20,
    render: () => {
      const t = T();
      const marks = Object.keys(B.MARKS)
        .map((k) => `<button type="button" class="cs-mark" data-action="mark" data-mark="${k}" aria-pressed="${B.markKey(t.logo.type) === k}"><svg viewBox="0 0 40 40" aria-hidden="true">${B.markBody(k, t.logo.letters, { p: t.colors.primary, a: t.colors.accent, ink: B.onColor(t.colors.primary) }, 'Manrope, sans-serif')}</svg><span>${B.MARKS[k].label}</span></button>`)
        .join('');
      const img = B.safeImage(t.logo.image);
      return `<div class="cs-marks">${marks}${img ? `<button type="button" class="cs-mark" data-action="mark" data-mark="image" aria-pressed="${t.logo.type === 'image'}"><img src="${img}" alt=""><span>Uploaded</span></button>` : ''}</div>
        <div class="cs-grid">
          ${tField('Monogram letters', 'logo.letters', { max: 3, upper: true, spell: false })}
          <div class="cs-field"><span>Logo file</span><label class="cs-btn cs-upload" for="tb-logo">${icon('up')}Upload image<input type="file" id="tb-logo" class="sr-only" accept="image/png,image/jpeg,image/webp,image/svg+xml" data-change="logo-file"></label><span class="cs-hint">PNG, SVG, JPG or WebP under 400 KB</span><span class="cs-error" id="tb-logo-err" hidden></span></div>
          ${tCheck('Place the logo on a white tile', 'logo.plate', 'Use with a brand-colored header and a dark logo file.')}
        </div>`;
    }
  });
  panel('assets', 'color', {
    title: 'Color',
    showsOn: ON.color,
    order: 30,
    render: () => `<div class="cs-grid">${colorField('Primary', 'primary')}${colorField('Accent', 'accent')}</div>
      <div class="cs-presets">${PRESETS.map((p) => `<button type="button" class="cs-preset" data-action="preset" data-p="${p[0]}" data-a="${p[1]}" aria-label="${p[2]}" title="${p[2]}"><span style="background:${p[0]}"></span><span style="background:${p[1]}"></span></button>`).join('')}</div>`
  });
  panel('assets', 'pictures', {
    title: 'Pictures',
    showsOn: ON.pictures,
    order: 40,
    render: () => {
      const hero = B.safeImage((T().home || {}).hero);
      return `<div class="cs-grid"><div class="cs-field cs-wide"><span>Hero image</span>
        ${hero ? `<img class="cs-hero-thumb" src="${hero}" alt="Your hero image">` : ''}
        <div class="cs-row"><label class="cs-btn cs-upload" for="tb-hero">${icon('up')}${hero ? 'Replace image' : 'Upload image'}<input type="file" id="tb-hero" class="sr-only" accept="image/png,image/jpeg,image/webp" data-change="hero-file"></label>${hero ? '<button class="cs-btn" type="button" data-action="hero-remove">Remove</button>' : ''}</div>
        <span class="cs-hint">A wide photo across the top of each investor’s home page and beside the sign-in form. JPG, PNG or WebP. Without one, the band is your primary color.</span><span class="cs-error" id="tb-hero-err" hidden></span></div></div>`;
    }
  });

  /* ---------- Theme (19-UI-SPEC §13.1; storage paths of 19-11's interfaces block) ---------- */
  // Each pair's own faces, for the type list only (the portal itself links the chosen pair's, brand.js loadFont).
  function loadPairFaces() {
    const have = new Set(Array.from(document.querySelectorAll('link[data-st-font]')).map((l) => l.getAttribute('data-st-font')));
    Object.keys(B.FONTS).forEach((k) =>
      (B.FONTS[k].css || []).forEach((stem) => {
        if (have.has(stem)) return;
        have.add(stem);
        const l = document.createElement('link');
        l.rel = 'stylesheet';
        l.href = `assets/fonts/${stem}.css`;
        l.setAttribute('data-st-font', stem);
        document.head.appendChild(l);
      })
    );
  }
  panel('theme', 'type', {
    title: 'Type and layout',
    hint: 'Served from your portal, never from an outside font service',
    showsOn: ON.type,
    order: 10,
    render: () => {
      const after = applied();
      const font = B.lookOf(after).font;
      return `<div class="cs-grid">
        <fieldset class="cs-field cs-wide"><legend>Typeface</legend><div class="cs-fonts st-fonts">${Object.keys(B.FONTS)
          .map((k) => `<div class="st-font"><label class="cs-font"><input type="radio" name="tb-font" value="${k}" data-bind="tenant:font"${font === k ? ' checked' : ''}><span><span class="cs-font-aa" style="font-family:${h(B.FONTS[k].display)}">Aa</span><strong>${B.FONTS[k].label}</strong></span></label><p class="st-font-note">${h(B.FONTS[k].note || '')}</p></div>`)
          .join('')}</div></fieldset>
        ${seg('Appearance', 'appearance', [['system', 'Follow device'], ['light', 'Light'], ['dark', 'Dark']])}
      </div>`;
    }
  });
  const HEADERS = [
    ['rail', 'Side rail', 'Navigation down the left'],
    ['band', 'Band with tabs', 'Your color or graphite band'],
    ['top', 'Top bar', 'Logo and links in one line'],
    ['centered', 'Centered logo', 'Logo above the links']
  ];
  // A small drawing of each header (24px stroke set: 1.5px lines, round caps).
  const DIAGRAM = {
    rail: '<rect x="1" y="1" width="62" height="38" rx="3"/><path d="M15 1v38M4 8h8M4 13h8M4 18h8"/>',
    band: '<rect x="1" y="1" width="62" height="38" rx="3"/><path d="M1 13h62" /><rect x="1" y="1" width="62" height="12" rx="3" class="st-fill"/><path d="M6 18h10M20 18h10M34 18h10"/>',
    top: '<rect x="1" y="1" width="62" height="38" rx="3"/><path d="M1 9h62M5 5h10M30 5h6M40 5h6M50 5h6"/>',
    centered: '<rect x="1" y="1" width="62" height="38" rx="3"/><path d="M26 5h12M1 11h62M14 15h8M28 15h8M42 15h8M1 19h62"/>'
  };
  panel('theme', 'header', {
    title: 'Header and navigation',
    hint: 'One choice for every investor page',
    showsOn: ON.header,
    order: 20,
    render: () => {
      const look = B.lookOf(applied());
      return `<fieldset class="cs-field st-field"><legend>Header</legend><div class="st-opts">${HEADERS.map(
        ([x, l, n]) => `<label class="st-opt"><input type="radio" name="st-header" value="${x}" data-change="studio-set" data-path="theme.header" aria-label="${l}" aria-describedby="st-hdr-${x}"${look.header === x ? ' checked' : ''}><span><svg class="st-dia" viewBox="0 0 64 40" aria-hidden="true">${DIAGRAM[x]}</svg><strong>${l}</strong><br><span class="cs-hint" id="st-hdr-${x}">${n}</span></span></label>`
      ).join('')}</div></fieldset>
        <div class="cs-grid">
          ${seg('Header color', 'nav', [['light', 'White'], ['brand', 'Brand color'], ['graphite', 'Graphite']], look.nav)}
          ${segBtns('Navigation on phones', 'theme.phoneNav', [['tabs', 'Bottom tabs'], ['strip', 'Tab strip'], ['menu', 'Menu button']], look.phoneNav)}
        </div>`;
    }
  });
  const URL_MAX = 4;
  panel('theme', 'footer', {
    title: 'Footer and links',
    showsOn: ON.footer,
    order: 30,
    render: () => {
      const look = B.lookOf(applied());
      const links = look.footer.links;
      const ui = S().ui.studioFooter || {};
      const err = (f) => (ui.err && ui.err.field === f ? ui.err.msg : '');
      return `${segBtns('Footer layout', 'theme.footer.layout', [['columns', 'Columns'], ['single', 'Single line']], look.footer.layout)}
        <fieldset class="cs-field st-field"><legend>Footer links</legend>
          ${links.length ? `<ul class="st-links">${links.map((l, i) => `<li><span><strong>${h(l.label)}</strong><span class="cs-hint">${h(l.url)}</span></span><button class="cs-btn" type="button" data-action="footer-link-del" data-i="${i}" aria-label="Remove ${h(l.label)}">Remove</button></li>`).join('')}</ul>` : ''}
          <div class="cs-grid">
            <label class="cs-field" for="st-footer-label"><span>Label</span><input id="st-footer-label" type="text" maxlength="32" value="${h(ui.label || '')}"${err('label') ? ' aria-invalid="true" aria-describedby="st-footer-label-err"' : ''}><span class="cs-error" id="st-footer-label-err"${err('label') ? '' : ' hidden'}>${h(err('label'))}</span></label>
            <label class="cs-field" for="st-footer-url"><span>Address</span><input id="st-footer-url" type="url" inputmode="url" spellcheck="false" maxlength="300" placeholder="https://" value="${h(ui.url || '')}"${err('url') ? ' aria-invalid="true" aria-describedby="st-footer-url-err"' : ''}><span class="cs-error" id="st-footer-url-err"${err('url') ? '' : ' hidden'}>${h(err('url'))}</span></label>
          </div>
          <div class="cs-row"><button class="cs-btn" type="button" data-action="footer-link-add">Add link</button><span class="cs-hint">${links.length} of ${URL_MAX}</span></div>
        </fieldset>`;
    }
  });
  panel('theme', 'buttons', {
    title: 'Buttons, corners and density',
    showsOn: ON.buttons,
    order: 40,
    render: () => {
      const look = B.lookOf(applied());
      return `<div class="cs-grid">
        ${segBtns('Buttons', 'theme.buttons', [['filled', 'Filled'], ['outlined', 'Outlined']], look.buttons)}
        ${seg('Corners', 'radius', [['sharp', 'Square'], ['soft', 'Rounded'], ['round', 'Round']])}
        ${segBtns('Density', 'theme.density', [['compact', 'Compact'], ['standard', 'Standard'], ['generous', 'Generous']], look.density)}
      </div>`;
    }
  });

  /* ---------- Pages ---------- */
  // 19-UI-SPEC §8's nine entries; a page the page creator builds (19-17) is opened from here.
  const PAGE_LIST = [
    ['Investor home page', 'home'],
    ['Offering pages', 'investment'],
    ['Every investor page', ''],
    ['Custom pages', ''],
    ['Sign-in and invitations', 'signin'],
    ['Investor onboarding', ''],
    ['E-sign signer view', ''],
    ['Emails', ''],
    ['Support and disclosures', '']
  ];
  panel('pages', 'list', {
    title: '',
    order: 10,
    render: () => `<ul class="st-pagelist">${PAGE_LIST.map(([n, k]) => `<li><span class="st-pagelist-name">${n}</span>${k ? `<a href="#console-page-${k}">Arrange this page</a>` : ''}</li>`).join('')}</ul>`
  });
  panel('pages', 'home', {
    title: 'Investor home page',
    order: 20,
    render: () => `<div class="cs-grid">
      ${tField('About your firm', 'home.about', { textarea: true, rows: 4, max: 600 })}
      <p class="cs-hint cs-wide">A few sentences investors see under “Company overview”, with up to three headline figures. Leave any of them blank to hide it.</p>
      ${tField('Headline figure 1', 'home.m1v', { max: 12 })}${tField('What it measures', 'home.m1l', { max: 40 })}
      ${tField('Headline figure 2', 'home.m2v', { max: 12 })}${tField('What it measures', 'home.m2l', { max: 40 })}
      ${tField('Headline figure 3', 'home.m3v', { max: 12 })}${tField('What it measures', 'home.m3l', { max: 40 })}
    </div>`
  });
  panel('pages', 'onboarding', {
    title: 'Investor onboarding',
    order: 60,
    render: () => `<div class="cs-grid">
      ${tCheck('Ask for accreditation', 'onboarding.accreditation', 'Rule 506(b), Rule 506(c) and Regulation A Tier 2 offerings always ask: through a verification where your Integrations rules require one, otherwise as the investor’s own answer. Turn this on to ask in every other invitation too.')}
      ${tCheck('Require consent to electronic delivery', 'onboarding.esign')}
      ${seg('Direct deposit', 'onboarding.ach', [['required', 'Required'], ['optional', 'Optional (check allowed)']])}
    </div>`
  });
  panel('pages', 'support', {
    title: 'Support and disclosures',
    order: 90,
    render: () => `<div class="cs-grid">
      ${tField('Team name', 'support.team')}
      ${tField('Email', 'support.email', { spell: false })}
      ${tField('Phone', 'support.phone')}
      ${tField('Hours', 'support.hours')}
      ${tField('Sign-in heading', 'signin.headline', { max: 60 })}
      ${tField('Sign-in text', 'signin.sub', { max: 140 })}
      ${tField('Footer disclosure', 'disclaimer', { textarea: true, rows: 4 })}
      ${tField('Postal address', 'postalAddress', { max: 200, wide: true, hint: "Printed in your emails' footer." })}
      ${canConfigure() && E.poweredBy ? tCheck(`Show “Powered by ${E.poweredBy}”`, 'showPoweredBy', 'Off by default. Investors see only your firm.') : ''}
    </div>`
  });

  /* ---------- the page ---------- */
  function panelHTML(p) {
    let body = '';
    try {
      body = p.render(T());
    } catch (e) {
      body = '';
    }
    const head = p.title ? `<div class="cs-panel-head"><h2 id="st-h-${p.section}-${p.key}">${h(p.title)}</h2>${p.hint ? `<span class="cs-hint">${h(p.hint)}</span>` : ''}</div>` : '';
    return `<section class="cs-panel st-panel" id="st-${p.section}-${p.key}" data-panel="${p.key}"${p.title ? ` aria-labelledby="st-h-${p.section}-${p.key}"` : ''}>${head}${body}${Array.isArray(p.showsOn) && p.showsOn.length ? showsOn(p.showsOn) : ''}</section>`;
  }
  function draftBar() {
    const n = count();
    const blocked = S().studioBlocked || 0;
    const opts = (W().investors || []).map((i) => `<option value="${h(i.id)}"${S().ui.previewAs === i.id ? ' selected' : ''}>${h(i.title)}</option>`).join('') + `<option value="new"${S().ui.previewAs === 'new' ? ' selected' : ''}>a new investor, before sign-in</option>`;
    return `<div class="st-draft">
      <p class="st-draft-text" role="status"><strong>${n} changes not yet published.</strong> Investors see the published portal until you publish.</p>
      <label class="st-preview-as" for="st-preview-as"><span>Preview as an investor</span><select id="st-preview-as" data-change="preview-as">${opts}</select></label>
      <div class="cs-row"><button class="cs-btn" type="button" data-action="studio-discard"${n ? '' : ' disabled'}>Discard changes</button><button class="cs-btn cs-btn-primary" type="button" data-action="studio-publish"${n ? '' : ' disabled'}>Publish changes</button></div>
      <p class="cs-error st-publish-err" role="alert"${blocked ? '' : ' hidden'}>${blocked ? `${blocked} blocks need attention before you can publish.` : ''}</p>
    </div>`;
  }
  function configPanel() {
    if (!canConfigure()) return '';
    const builtin = NS.workspace.isBuiltin(T().id);
    return `<section class="cs-panel st-panel" id="st-configuration" aria-labelledby="st-h-configuration" tabindex="-1"><div class="cs-panel-head"><h2 id="st-h-configuration">Configuration</h2></div><p class="cs-hint">Your portal’s configuration as JSON, for backup or to move it.</p>
      <div class="cs-row"><button class="cs-btn" type="button" data-action="cfg-copy">Copy JSON</button><button class="cs-btn cs-btn-danger" type="button" data-action="cfg-reset">${S().ui.cfgReset ? 'Click again to confirm' : builtin ? 'Restore sample data' : 'Delete this client'}</button></div></section>`;
  }
  NS.views['console-brand'] = {
    ...NS.views['console-brand'],
    mode: 'console',
    render() {
      const sec = REG[S().studioSection] ? S().studioSection : (S().studioSection = 'assets');
      if (sec === 'theme') loadPairFaces();
      const panels = panelsOf(sec).map(panelHTML).join('');
      const tabs = SECTIONS.map(
        ([k, n, d]) => `<div class="st-tab"><button type="button" data-action="studio-tab" data-section="${k}" data-studio-tab="${k}" aria-describedby="st-tab-${k}"${k === sec ? ' aria-current="true"' : ''}>${n}</button><span id="st-tab-${k}">${d}</span></div>`
      ).join('');
      const body = sec === 'assets' ? `<div class="cs-split st-split"><div class="cs-split-main st-section" data-section="assets">${panels}</div><aside class="cs-split-side" id="tb-preview">${brandPreview()}</aside></div>` : `<div class="st-section" data-section="${sec}">${panels}</div>`;
      return K.shell(
        `<div class="cs-head st-head"><div><h1>Portal and brand</h1><p class="st-title">Your Brand Studio: customize every investor-facing page of your portal with your own logo, colors, type and photos.</p><p class="st-today">How your portal looks to investors, and what onboarding asks of them.</p></div></div>
        ${draftBar()}
        <div class="st-tabs" role="group" aria-label="Brand Studio sections">${tabs}</div>
        <div class="st-body">${body}${configPanel()}<p class="st-foot"><a href="#${ROUTE}" data-studio-go="configuration">Back up or move your portal's settings: Configuration</a></p></div>`,
        ROUTE
      );
    }
  };

  /* ---------- handlers ---------- */
  const redrawBar = () => {
    const el = document.querySelector('#view .st-draft');
    if (!el) return;
    const tmp = document.createElement('div');
    tmp.innerHTML = draftBar();
    el.replaceWith(tmp.firstElementChild);
  };
  // On this page today's tenant bindings write the draft (colors. and logo. stay live until 19-14, as today).
  const liveBinder = NS.binders.tenant;
  const LIVE = /^(colors|logo)\./;
  NS.binders.tenant = (path, v, el) => {
    if (S().route !== ROUTE || LIVE.test(path)) return liveBinder(path, v, el);
    if (!canConfigure()) return;
    // the console's Header color is stored as theme.nav (19-05 contract, as corrected by 19-09)
    set(path === 'nav' ? 'theme.nav' : path, v);
    if (el && (el.type === 'radio' || el.type === 'checkbox')) NS.app.render();
    else {
      redrawBar();
      const pv = document.getElementById('tb-preview');
      if (pv) pv.innerHTML = brandPreview();
    }
  };
  const valueOf = (el) => (el.tagName === 'INPUT' && el.type === 'checkbox' ? el.checked : el.hasAttribute('data-value') ? el.getAttribute('data-value') : el.value);
  NS.actions['studio-set'] = (el) => {
    if (!canConfigure()) return;
    set(el.getAttribute('data-path'), valueOf(el));
    NS.app.render();
  };
  NS.changes['studio-set'] = NS.actions['studio-set'];
  NS.actions['studio-tab'] = (el, e) => {
    if (e && e.preventDefault) e.preventDefault();
    const k = el.getAttribute('data-section') || el.getAttribute('data-studio-go');
    if (k === 'configuration') {
      const c = document.getElementById('st-configuration');
      if (c) {
        c.scrollIntoView({ block: 'start' });
        c.focus({ preventScroll: true });
      }
      return;
    }
    open(k);
  };
  // The links "See it across the portal" and "Configuration" open a section as its tab does (studio-tab, a read-only
  // key); they carry data-studio-go so the four tabs stay the page's only studio-tab controls (SAME SCREENS studioRec).
  document.addEventListener('click', (e) => {
    const a = e.target && e.target.closest ? e.target.closest('#view [data-studio-go]') : null;
    if (a && S().route === ROUTE) NS.actions['studio-tab'](a, e);
  });
  NS.changes['preview-as'] = (el) => {
    S().ui.previewAs = el.value;
    if (NS.preview19 && typeof NS.preview19.open === 'function') NS.preview19.open(el.value === 'new' ? { investorId: 'new', route: 'signin' } : { investorId: el.value, route: 'overview' });
  };
  NS.actions['studio-publish'] = () => {
    if (!canConfigure() || !count()) return;
    const r = publish();
    if (!r.ok) {
      S().studioBlocked = r.n;
      NS.app.render();
      return;
    }
    NS.app.render();
  };
  NS.actions['studio-discard'] = () => {
    const n = count();
    if (!n) return;
    U.dialog(
      `<div class="dlg-head"><div><h2>Discard ${n} changes?</h2></div></div>
      <div class="dlg-body"><p>Your published portal stays as it is.</p>
        <div class="cs-row cs-row-end"><button class="cs-btn cs-btn-danger" type="button" data-action="studio-discard-yes">Discard changes</button><button class="cs-btn" type="button" data-action="close-dialog" autofocus>Keep editing</button></div>
      </div>`
    );
  };
  NS.actions['studio-discard-yes'] = () => {
    U.closeDialog();
    discard();
    NS.app.applyTenant();
    NS.app.render();
  };
  /* Footer links (O21): up to four, label up to 32 characters, https addresses only. */
  NS.actions['footer-link-add'] = () => {
    const label = String((document.getElementById('st-footer-label') || {}).value || '').trim();
    const url = String((document.getElementById('st-footer-url') || {}).value || '').trim();
    const links = (get('theme.footer.links') || []).filter((l) => l && typeof l === 'object');
    const fail = (field, msg) => {
      S().ui.studioFooter = { label, url, err: { field, msg } };
      NS.app.render();
      const f = document.getElementById(field === 'label' ? 'st-footer-label' : 'st-footer-url');
      if (f) f.focus();
    };
    if (links.length >= URL_MAX) return fail('url', `Up to ${URL_MAX} links.`);
    if (!label || label.length > 32) return fail('label', 'Enter a label of up to 32 characters.');
    let ok = false;
    try {
      const u = new URL(url);
      ok = u.protocol === 'https:' && !!u.hostname && !u.username && !u.password;
    } catch (e) {
      ok = false;
    }
    if (!ok) return fail('url', 'Use an address that starts with https://.');
    S().ui.studioFooter = {};
    set('theme.footer.links', links.concat([{ label, url }]));
    NS.app.render();
  };
  NS.actions['footer-link-del'] = (el) => {
    const i = Number(el.getAttribute('data-i'));
    const links = (get('theme.footer.links') || []).slice();
    if (!(i >= 0 && i < links.length)) return;
    links.splice(i, 1);
    set('theme.footer.links', links);
    NS.app.render();
  };
})(window.CVPortal);
