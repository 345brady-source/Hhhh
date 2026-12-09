/*
 * Phase 19 contract header (plan 19-05). Body built by plan 19-21.
 * The lines below are 19-05-PLAN.md's interfaces block, word for word; the plan named builds the body under them.
 *
 * Module contract:
 * pagesettings.js (19-21): NS.pageCreator.settings = { render(block, ctx) -> HTML, apply(block, field, value) -> block }
 */
/*
 * The settings of a sponsor block in the page creator's right column and phone sheet (plan 19-21; BR-10, BR-08, BR-24,
 * BR-25, BR-28; 19-UI-SPEC §11.2, §14, §15). Amended 2026-12-08 (19-26): no offering pictures panel (19-30 owns Investment
 * photos); the Team people editor and the fixed areas' variants are held for the owner's answer to 19-42's question 3, so a
 * fixed area shows only the page creator's own name, position and moves; 19-50 releases Documents' and Distributions'
 * content variants (RELEASED).
 *
 *   render(block, ctx)   the panel: Layout (BLOCKS[type].variants), the pictures (Choose from your pictures, Focal point and
 *                        description, Remove; a caption per gallery picture, a required company name per logo), the
 *                        block's content fields with BLOCKS' limits as maxlength, Background (None / Color / Picture /
 *                        Tint; colours from the theme roles only), Spacing, Width, Alignment, Show on, and the contrast
 *                        line from NS.blocks.guard run in the canvas (the investor page under the tenant's layout; the
 *                        console's guard with Publish's context until the canvas has loaded). Every string the sponsor
 *                        typed is escaped.
 *   apply(block, field, value)  the block with one setting changed (a copy); a value out of range leaves the block as it
 *                        was. The page creator validates (pageSchema.validate), saves and keeps the step
 *                        (NS.pageCreator.update).
 * Every control carries the configure key pc-set (data-action or data-change), so Staff is refused (BR-28).
 */
(function (NS) {
  'use strict';
  if (!NS) return;
  NS.pageCreator = NS.pageCreator || {};
  const E = NS.EDITION || {};
  if (!E.diy) return;

  const PS = () => NS.pageSchema;
  const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
  const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const icon = (n) => (NS.ui && NS.ui.icon ? NS.ui.icon(n) : '');

  /* ---------- words: 19-UI-SPEC §14 and the §11.2 names ---------- */
  const SAY = {
    layout: 'Layout',
    background: 'Background',
    spacing: 'Spacing',
    width: 'Width',
    alignment: 'Alignment',
    showOn: 'Show on',
    phones: 'Phones',
    desktops: 'Desktops',
    choose: 'Choose from your pictures',
    focal: 'Focal point and description',
    heading: 'Heading (optional)',
    textOn: 'Text on this background',
    pass: 'Pass',
    contrastErr: (r) => `Text on this background is ${r}:1; it needs 4.5:1. Choose a darker tint or another color.`,
    stand: 'No picture yet. Choose one from your pictures.',
    pictures: (n, max) => (max > 1 ? `Pictures, ${n} of ${max}` : 'Picture'),
    pictureN: (i) => `Picture ${i}`,
    remove: 'Remove',
    caption: 'Caption',
    company: 'Company name',
    companyErr: "Enter the logo's company name.",
    color: 'Color',
    bgPicture: 'Background picture',
    columns: 'Columns',
    mosaic: 'Mosaic with a large first picture',
    on: 'Figures on',
    figure: (i) => `Figure ${i}`,
    figures: 'Figures',
    value: 'Value',
    label: 'Label',
    addFigure: 'Add a figure',
    action: 'Action',
    galleryMin: 'A gallery shows 2 to 12 pictures.',
    // the Team grid's people (19-46; tenant.team through the draft path 'team', 19-UI-SPEC O28)
    people: 'People',
    peopleHint: (n) => `Up to ${n} people. Shown in every Team block of your pages.`,
    personN: (i) => `Person ${i}`,
    name: 'Name',
    title: 'Title',
    bio: 'Short bio',
    addPerson: 'Add a person',
    portrait: 'Portrait'
  };
  const FIELD_LABEL = { heading: SAY.heading, text: 'Text', caption: 'Caption', quote: 'Quote', who: 'Who said it', line: 'Line of text' };
  const VARIANT = {
    hero: { 'picture-only': 'Picture only', 'picture-text-left': 'Picture with text left', 'picture-text-right': 'Picture with text right', 'picture-behind': 'Picture behind text', banner: 'Banner' },
    gallery: { grid: 'Grid', slideshow: 'Slideshow', masonry: 'Masonry' },
    picture: { page: 'Page width', wide: 'Wide', full: 'Full' },
    'picture-text': { 'picture-left': 'Picture left', 'picture-right': 'Picture right' },
    team: { 2: '2 columns', 3: '3 columns', 4: '4 columns' },
    quote: { rule: 'Rule at left', centered: 'Centered' },
    text: { 'one-column': 'One column', 'heading-beside': 'Heading beside text' },
    facts: { 3: '3 figures', 4: '4 figures', 6: '6 figures' },
    map: { page: 'Page width', beside: 'Beside text' },
    divider: { hairline: 'Hairline', double: 'Double rule' },
    spacer: { 24: '24 px', 48: '48 px', 96: '96 px' },
    logos: { 4: '4 logos', 6: '6 logos', 8: '8 logos' },
    cta: { button: 'Button', 'button-text': 'Button with a line of text' }
  };
  /*
   * Plan 19-50: the fixed areas whose layout variants are released (the owner asked for the rest of 19-22), keyed by page
   * and area; every other fixed area stays held (name, position and moves only). '' is today's arrangement with no variant
   * stored: Distributions' first choice, so a sponsor can return to it (pageSchema takes only chart-above and chart-beside).
   */
  const RELEASED = {
    documents: { content: { values: ['table', 'by-year'], unset: 'table', words: { table: 'Table', 'by-year': 'Grouped by year' } } },
    distributions: { content: { values: ['', 'chart-above', 'chart-beside'], unset: '', words: { '': 'Chart below the figures', 'chart-above': 'Chart above the figures', 'chart-beside': 'Chart beside the figures' } } }
  };
  const releasedOf = (b, page) => {
    const base = String(page || '').split(':')[0];
    return isObj(b) && b.type === 'fixed' && RELEASED[base] && RELEASED[base][b.area] ? RELEASED[base][b.area] : null;
  };
  // 19-48: the fixed areas' variants released for Home and one investment (19-UI-SPEC §11.1 words); other pages' stay held
  const FIXED_PAGES = ['home', 'investment', 'signin'];
  const FIXED_VARIANT = {
    'account-notices': { beside: 'Side by side', stacked: 'Stacked' },
    portfolio: { 'with-ladder': 'With the ladder', 'without-ladder': 'Without the ladder' },
    investments: { rows: 'Rows', plates: 'Plates', cards: 'Cards' },
    'latest-updates': { beside: 'Side by side', stacked: 'Stacked' },
    'recent-documents': { beside: 'Side by side', stacked: 'Stacked' },
    heading: { 'gallery-above': 'Gallery above the figures', 'gallery-below': 'Gallery below the figures' },
    // 19-49: the Sign-in page's form area (FIXED_VARIANTS.signin.form)
    form: {
      'left-paper': 'Picture left, form on paper',
      'left-plate': 'Picture left, form on a plate',
      'right-paper': 'Picture right, form on paper',
      'right-plate': 'Picture right, form on a plate',
      'above-paper': 'Picture above, form on paper',
      'above-plate': 'Picture above, form on a plate'
    }
  };
  /** The variants a fixed block of page may take here ([]: none released). */
  function fixedValues(b, page) {
    const base = String(page || '').split(':')[0];
    if (!PS() || FIXED_PAGES.indexOf(base) < 0 || !FIXED_VARIANT[b.area]) return [];
    const list = (PS().FIXED_VARIANTS[base] || {})[b.area];
    return Array.isArray(list) ? list : [];
  }
  const BG = { none: 'None', color: 'Color', picture: 'Picture', tint: 'Tint' };
  const ROLE = { paper: 'Paper', plate: 'Plate', rail: 'Rail', tint: 'Tint', band: 'Band', brand: 'Brand' };
  const SPACING = { compact: 'Compact', standard: 'Standard', generous: 'Generous' };
  const ALIGN = { left: 'Left', center: 'Center' };
  const WIDTH = { page: 'Page', wide: 'Wide', full: 'Full' };
  const ON = { paper: 'Paper', tint: 'Tint', band: 'Band' };
  // the picture slot each block's pictures are chosen for (19-08 SLOTS: the least width and the warning)
  const SLOT = { hero: 'cover', gallery: 'gallery', picture: 'picture', 'picture-text': 'picture', quote: 'team', map: 'picture', logos: 'logos' };
  const slotOf = (b) => (b.type === 'hero' && b.variant === 'banner' ? 'banner' : SLOT[b.type] || 'picture');

  /* ---------- the context Publish judges with (studio.js publish) ---------- */
  function judgeCtx() {
    const D = NS.studio && NS.studio.draft;
    const after = D && D.applied ? D.applied() : NS.state.ws.tenant;
    const ws = NS.state.ws;
    const lists = { pictures: (Array.isArray(after.pictures) ? after.pictures : []).map((p) => p && p.id).filter(Boolean), offerings: (ws.offerings || []).filter((o) => o && o.status === 'Raising').map((o) => o.id) };
    return Object.assign({}, NS.blocks && typeof NS.blocks.ctx === 'function' ? NS.blocks.ctx(after) : { t: after, ws }, lists);
  }
  /** The ratio as the panel shows it: floored to one decimal (4.47 reads 4.4, never a rounded-up pass). */
  const oneDecimal = (r) => (Math.floor(Number(r) * 10) / 10).toFixed(1);
  /** The canvas frame's window (the investor page under the tenant's layout), or null before it has loaded. */
  function canvasWin() {
    const f = document.querySelector('#view iframe.pc-canvas');
    try {
      const w = f && f.contentWindow;
      return w && w.CVPortal && w.CVPortal.state && w.CVPortal.state.ws && w.document.body && w.document.body.classList.contains('edition-diy') ? w : null;
    } catch (e) {
      return null;
    }
  }
  /**
   * The block's contrast: NS.blocks.guard run in the canvas, where the investor page's own tokens (the layout's, light or
   * dark as shown) are in force; before the canvas has loaded, the console's guard with the context Publish judges with.
   */
  function contrastOf(b) {
    const w = canvasWin();
    const G = w && w.CVPortal.blocks && typeof w.CVPortal.blocks.guard === 'function' ? w.CVPortal.blocks.guard : null;
    try {
      if (G) return G(clone(b), {});
      if (NS.blocks && typeof NS.blocks.guard === 'function') return NS.blocks.guard(b, judgeCtx());
    } catch (e) {
      return null;
    }
    return null;
  }
  const library = () => {
    const D = NS.studio && NS.studio.draft;
    const t = D && D.applied ? D.applied() : NS.state.ws.tenant;
    return Array.isArray(t.pictures) ? t.pictures : [];
  };
  const picOf = (id) => library().find((p) => p && p.id === id) || null;

  /* ---------- drawing ---------- */
  let seq = 0;
  const uid = (k) => `ps-${k}-${++seq}`;
  const attrs = (b, field) => `data-block="${esc(b.id)}" data-field="${esc(field)}"`;
  function seg(b, field, legend, map, values, current, o) {
    o = o || {};
    return `<fieldset class="ps-group${o.cls ? ' ' + o.cls : ''}"><legend>${esc(legend)}</legend><div class="ps-seg${values.length > 3 ? ' ps-seg-wrap' : ''}" role="group">${values
      .map((v) => `<button type="button" data-action="pc-set" ${attrs(b, field)} data-value="${esc(v)}" aria-pressed="${String(v) === String(current)}">${esc(map[v] != null ? map[v] : v)}</button>`)
      .join('')}</div></fieldset>`;
  }
  function textField(b, k, spec, label) {
    const id = uid(k);
    const v = typeof b[k] === 'string' ? b[k] : '';
    const long = spec.max > 120;
    const ctl = long
      ? `<textarea id="${id}" rows="4" maxlength="${spec.max}" data-change="pc-set" ${attrs(b, k)}>${esc(v)}</textarea>`
      : `<input id="${id}" type="text" maxlength="${spec.max}" value="${esc(v)}" data-change="pc-set" ${attrs(b, k)}>`;
    return `<div class="cs-field ps-field"><label for="${id}">${esc(label || FIELD_LABEL[k] || k)}</label>${ctl}</div>`;
  }
  function thumb(id) {
    const P = NS.pictures;
    const html = P && P.img ? P.img(id, { eager: true }) : '';
    return html ? `<span class="ps-thumb">${html}</span>` : '<span class="ps-thumb ps-thumb-none" aria-hidden="true"></span>';
  }
  function picturesHTML(b, spec) {
    const list = Array.isArray(b.pictures) ? b.pictures : [];
    const max = spec.pictures;
    const full = list.length >= max;
    const many = max > 1;
    const items = list
      .map((id, i) => {
        const rec = picOf(id);
        const alt = rec && typeof rec.alt === 'string' && rec.alt ? rec.alt : SAY.pictureN(i + 1);
        let extra = '';
        if (b.type === 'gallery') {
          const fid = uid('cap');
          const v = Array.isArray(b.captions) && typeof b.captions[i] === 'string' ? b.captions[i] : '';
          extra = `<div class="cs-field ps-field"><label for="${fid}">${SAY.caption}</label><input id="${fid}" type="text" maxlength="${spec.fields.captions.max}" value="${esc(v)}" data-change="pc-set" ${attrs(b, 'captions.' + i)}></div>`;
        } else if (b.type === 'logos') {
          const fid = uid('name');
          const v = Array.isArray(b.names) && typeof b.names[i] === 'string' ? b.names[i] : '';
          const empty = !v.trim();
          extra = `<div class="cs-field ps-field"><label for="${fid}">${SAY.company}</label><input id="${fid}" type="text" maxlength="${spec.fields.names.max}" required aria-required="true" aria-invalid="${empty}"${empty ? ` aria-describedby="${fid}-err"` : ''} value="${esc(v)}" data-change="pc-set" ${attrs(b, 'names.' + i)}>${empty ? `<span class="cs-error" id="${fid}-err">${SAY.companyErr}</span>` : ''}</div>`;
        }
        return `<li class="ps-pic">${thumb(id)}<span class="ps-pic-name">${esc(alt)}</span>
          <div class="ps-row"><button class="cs-btn" type="button" data-action="pc-set" ${attrs(b, 'focal')} data-value="${esc(id)}">${SAY.focal}</button><button class="cs-btn" type="button" data-action="pc-set" ${attrs(b, 'pictures.remove')} data-value="${i}" aria-label="${SAY.remove} ${esc(alt)}">${SAY.remove}</button></div>${extra}</li>`;
      })
      .join('');
    const hint = b.type === 'gallery' && list.length < 2 ? `<p class="cs-hint">${SAY.galleryMin}</p>` : '';
    const stand = list.length ? '' : `<p class="cs-hint ps-stand">${SAY.stand}</p>`;
    return `<fieldset class="ps-group ps-pics"><legend>${esc(SAY.pictures(list.length, max))}</legend>${stand}${list.length ? `<ul class="ps-piclist">${items}</ul>` : ''}${hint}
      <button class="cs-btn" type="button" data-action="pc-set" ${attrs(b, 'pictures.add')} data-value=""${full && many ? ' disabled' : ''}>${icon('image')}${SAY.choose}</button></fieldset>`;
  }
  function factsHTML(b, spec) {
    const f = spec.fields.items;
    const n = Math.min(f.items, Number(b.variant) || f.items);
    const items = Array.isArray(b.items) ? b.items : [];
    const rows = items
      .map((it, i) => {
        const a = uid('fv');
        const c = uid('fl');
        return `<li class="ps-fact"><span class="ps-fact-h">${SAY.figure(i + 1)}</span>
          <div class="cs-field ps-field"><label for="${a}">${SAY.value}</label><input id="${a}" type="text" maxlength="${f.value}" value="${esc(it && it.value)}" data-change="pc-set" ${attrs(b, `items.${i}.value`)}></div>
          <div class="cs-field ps-field"><label for="${c}">${SAY.label}</label><input id="${c}" type="text" maxlength="${f.label}" value="${esc(it && it.label)}" data-change="pc-set" ${attrs(b, `items.${i}.label`)}></div>
          <button class="cs-btn" type="button" data-action="pc-set" ${attrs(b, 'items.remove')} data-value="${i}" aria-label="${SAY.remove} ${SAY.figure(i + 1)}">${SAY.remove}</button></li>`;
      })
      .join('');
    return `<fieldset class="ps-group"><legend>${SAY.figures}</legend>${rows ? `<ul class="ps-facts">${rows}</ul>` : ''}
      <button class="cs-btn" type="button" data-action="pc-set" ${attrs(b, 'items.add')} data-value=""${items.length >= n ? ' disabled' : ''}>${icon('plus')}${SAY.addFigure}</button></fieldset>`;
  }
  function actionHTML(b) {
    const ws = NS.state.ws;
    const id = uid('act');
    const opts = [];
    PS().CTA_ACTIONS.forEach((a) => {
      if (!a.offering) opts.push([a.key, a.label]);
      else (ws.offerings || []).filter((o) => o && o.status === 'Raising' && typeof o.id === 'string').forEach((o) => opts.push(['subscribe:' + o.id, `${a.label}: ${o.name}`]));
    });
    return `<div class="cs-field ps-field"><label for="${id}">${SAY.action}</label><select id="${id}" data-change="pc-set" ${attrs(b, 'action')}>${opts.map(([v, t]) => `<option value="${esc(v)}"${v === b.action ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></div>`;
  }
  function contentHTML(b, spec) {
    const out = [];
    Object.keys(spec.fields).forEach((k) => {
      const f = spec.fields[k];
      if (f.kind === 'text') out.push(textField(b, k, f));
      else if (f.kind === 'action') out.push(actionHTML(b));
      else if (k === 'columns' && (b.variant === 'grid' || b.variant === 'masonry')) {
        const vals = f.byVariant && f.byVariant[b.variant] ? f.byVariant[b.variant] : f.values;
        out.push(seg(b, 'columns', SAY.columns, {}, vals, b.columns != null ? b.columns : vals[vals.length - 1]));
      } else if (k === 'mosaic' && b.variant === 'grid') {
        const id = uid('mos');
        out.push(`<label class="ps-check" for="${id}"><input id="${id}" type="checkbox" data-change="pc-set" ${attrs(b, 'mosaic')}${b.mosaic === true ? ' checked' : ''}><span>${SAY.mosaic}</span></label>`);
      } else if (k === 'on') out.push(seg(b, 'on', SAY.on, ON, f.values, b.on || 'paper'));
      else if (f.kind === 'facts') out.push(factsHTML(b, spec));
    });
    return out.join('');
  }
  function backgroundHTML(b) {
    const bg = isObj(b.background) ? b.background : { kind: 'none' };
    const kind = PS().SETTINGS.background.indexOf(bg.kind) >= 0 ? bg.kind : 'none';
    let more = '';
    if (kind === 'color') more = seg(b, 'background.role', SAY.color, ROLE, PS().SETTINGS.role, bg.role, { cls: 'ps-sub' });
    if (kind === 'picture' && bg.picture)
      more = `<div class="ps-bgpic">${thumb(bg.picture)}<div class="ps-row"><button class="cs-btn" type="button" data-action="pc-set" ${attrs(b, 'background.picture')} data-value="">${SAY.choose}</button><button class="cs-btn" type="button" data-action="pc-set" ${attrs(b, 'focal')} data-value="${esc(bg.picture)}">${SAY.focal}</button></div></div>`;
    return seg(b, 'background.kind', SAY.background, BG, PS().SETTINGS.background, kind) + more;
  }
  function contrastHTML(b) {
    const g = contrastOf(b);
    if (!g) return '';
    const r = oneDecimal(g.ratio);
    return g.ok
      ? `<div class="ps-contrast" data-ok="true"><span>${SAY.textOn}</span> <span class="ps-num">${r}:1</span> <span class="ps-pass">${icon('check')}${SAY.pass}</span></div>`
      : `<div class="ps-contrast" data-ok="false"><p class="cs-error" role="alert">${SAY.contrastErr(r)}</p></div>`;
  }
  /* ---------- the Team grid's people (19-46): tenant.team through the draft, shared by every Team block ---------- */
  const TEAM_MAX = { name: 60, title: 60, bio: 300 };
  const teamMax = () => (PS() && PS().LIMITS && PS().LIMITS.team) || 24;
  function peopleNow() {
    const D = NS.studio && NS.studio.draft;
    const v = D && D.get ? D.get('team') : NS.state.ws.tenant.team;
    return Array.isArray(v) ? v.filter(isObj) : [];
  }
  function teamHTML(b) {
    const people = peopleNow();
    const max = teamMax();
    const tf = (i, k, label, p) => {
      const id = uid('tm' + k);
      const v = typeof p[k] === 'string' ? p[k] : '';
      const ctl =
        k === 'bio'
          ? `<textarea id="${id}" rows="3" maxlength="${TEAM_MAX[k]}" data-change="pc-set" ${attrs(b, `team.${i}.${k}`)}>${esc(v)}</textarea>`
          : `<input id="${id}" type="text" maxlength="${TEAM_MAX[k]}" value="${esc(v)}" data-change="pc-set" ${attrs(b, `team.${i}.${k}`)}>`;
      return `<div class="cs-field ps-field"><label for="${id}">${esc(label)}</label>${ctl}</div>`;
    };
    const rows = people
      .map((p, i) => {
        const who = SAY.personN(i + 1);
        const pic = typeof p.photo === 'string' && p.photo ? thumb(p.photo) : '';
        return `<li class="ps-person"><span class="ps-fact-h">${who}</span>
          <div class="ps-person-pic">${pic || '<span class="ps-thumb ps-thumb-none" aria-hidden="true"></span>'}<div class="ps-row"><button class="cs-btn" type="button" data-action="pc-set" ${attrs(b, 'team.photo')} data-value="${i}" aria-label="${SAY.choose}, ${SAY.portrait}, ${who}">${icon('image')}${SAY.choose}</button>${pic ? `<button class="cs-btn" type="button" data-action="pc-set" ${attrs(b, 'team.photo-remove')} data-value="${i}" aria-label="${SAY.remove}, ${SAY.portrait}, ${who}">${SAY.remove}</button>` : ''}</div></div>
          ${tf(i, 'name', SAY.name, p)}${tf(i, 'title', SAY.title, p)}${tf(i, 'bio', SAY.bio, p)}
          <div class="ps-row"><button class="cs-btn" type="button" data-action="tm-del" ${attrs(b, 'team.remove')} data-value="${i}" aria-label="${SAY.remove}, ${who}">${SAY.remove}</button></div></li>`;
      })
      .join('');
    return `<fieldset class="ps-group ps-team"><legend>${SAY.people}</legend><p class="cs-hint">${esc(SAY.peopleHint(max))}</p>${rows ? `<ul class="ps-people">${rows}</ul>` : ''}
      <button class="cs-btn" type="button" data-action="tm-add" ${attrs(b, 'team.add')} data-value=""${people.length >= max ? ' disabled' : ''}>${icon('plus')}${SAY.addPerson}</button></fieldset>`;
  }

  function render(block, ctx) {
    const b = isObj(block) ? block : null;
    if (b && b.type === 'fixed') {
      const rel = releasedOf(b, ctx && ctx.page);
      if (rel) return `<div class="ps" data-block="${esc(b.id)}" data-attention="false">${seg(b, 'variant', SAY.layout, rel.words, rel.values, typeof b.variant === 'string' ? b.variant : rel.unset)}</div>`;
      const vals = fixedValues(b, ctx && ctx.page);
      return vals.length ? `<div class="ps" data-block="${esc(b.id)}" data-attention="false">${seg(b, 'variant', SAY.layout, FIXED_VARIANT[b.area], vals, b.variant || '')}</div>` : '';
    }
    if (!b || !PS() || !PS().BLOCKS[b.type]) return '';
    const spec = PS().BLOCKS[b.type];
    const show = isObj(b.show) ? b.show : { phone: true, desktop: true };
    const p = uid('ph');
    const d = uid('dk');
    const parts = [
      seg(b, 'variant', SAY.layout, VARIANT[b.type] || {}, spec.variants, b.variant),
      spec.pictures > 0 ? picturesHTML(b, spec) : '',
      contentHTML(b, spec),
      b.type === 'team' ? teamHTML(b) : '',
      backgroundHTML(b),
      seg(b, 'spacing', SAY.spacing, SPACING, PS().SETTINGS.spacing, b.spacing || 'standard'),
      seg(b, 'width', SAY.width, WIDTH, PS().SETTINGS.width, b.width || 'page'),
      seg(b, 'align', SAY.alignment, ALIGN, PS().SETTINGS.align, b.align || 'left'),
      `<fieldset class="ps-group"><legend>${SAY.showOn}</legend><div class="ps-vis"><label class="ps-check" for="${p}"><input id="${p}" type="checkbox" data-change="pc-set" ${attrs(b, 'show.phone')}${show.phone !== false ? ' checked' : ''}><span>${SAY.phones}</span></label><label class="ps-check" for="${d}"><input id="${d}" type="checkbox" data-change="pc-set" ${attrs(b, 'show.desktop')}${show.desktop !== false ? ' checked' : ''}><span>${SAY.desktops}</span></label></div></fieldset>`,
      contrastHTML(b)
    ];
    const g = contrastOf(b);
    return `<div class="ps" data-block="${esc(b.id)}" data-attention="${g && !g.ok ? 'true' : 'false'}">${parts.join('')}</div>`;
  }

  /* ---------- apply: one setting changed, as a copy ---------- */
  function apply(block, field, value, page) {
    const rel = releasedOf(block, page);
    if (rel) {
      const v = String(value == null ? '' : value);
      if (field !== 'variant' || rel.values.indexOf(v) < 0) return block;
      const nb = clone(block);
      if (v === '') delete nb.variant;
      else nb.variant = v;
      return nb;
    }
    const b = clone(block);
    if (isObj(b) && b.type === 'fixed') {
      // a fixed area takes only its layout variant, one of the released values
      if (field !== 'variant' || fixedValues(b, page).indexOf(String(value)) < 0) return block;
      b.variant = String(value);
      return b;
    }
    if (!isObj(b) || !PS() || !PS().BLOCKS[b.type]) return block;
    const spec = PS().BLOCKS[b.type];
    const S = PS().SETTINGS;
    const f = String(field || '');
    const parts = f.split('.');
    const text = (v, max) => String(v == null ? '' : v).replace(/\r\n|\r/g, '\n').slice(0, max);
    if (f === 'variant') {
      if (spec.variants.indexOf(String(value)) < 0) return block;
      b.variant = String(value);
      if (b.type === 'facts' && Array.isArray(b.items)) b.items = b.items.slice(0, Math.min(spec.fields.items.items, Number(b.variant)));
      if (b.type === 'gallery' && b.columns != null) {
        const ok = spec.fields.columns.byVariant && spec.fields.columns.byVariant[b.variant] ? spec.fields.columns.byVariant[b.variant] : spec.fields.columns.values;
        if (ok.indexOf(b.columns) < 0) b.columns = ok[ok.length - 1];
      }
      return b;
    }
    if (f === 'spacing' || f === 'width' || f === 'align') {
      if (S[f].indexOf(String(value)) < 0) return block;
      b[f] = String(value);
      return b;
    }
    if (f === 'show.phone' || f === 'show.desktop') {
      const s = isObj(b.show) ? b.show : { phone: true, desktop: true };
      s[parts[1]] = !!value;
      if (!s.phone && !s.desktop) return block; // at least one stays on
      b.show = { phone: s.phone !== false, desktop: s.desktop !== false };
      return b;
    }
    if (f === 'background.kind') {
      const k = String(value);
      if (S.background.indexOf(k) < 0 || k === 'picture') return block; // a picture background is set by choosing the picture
      const prev = isObj(b.background) ? b.background : {};
      b.background = k === 'color' ? { kind: 'color', role: S.role.indexOf(prev.role) >= 0 ? prev.role : 'plate' } : { kind: k };
      return b;
    }
    if (f === 'background.role') {
      if (S.role.indexOf(String(value)) < 0) return block;
      b.background = { kind: 'color', role: String(value) };
      return b;
    }
    if (f === 'background.picture') {
      if (typeof value !== 'string' || !value) return block;
      b.background = { kind: 'picture', picture: value };
      return b;
    }
    if (f === 'pictures.add') {
      if (typeof value !== 'string' || !value || spec.pictures < 1) return block;
      const list = Array.isArray(b.pictures) ? b.pictures.slice() : [];
      if (spec.pictures === 1) b.pictures = [value];
      else {
        if (list.length >= spec.pictures) return block;
        list.push(value);
        b.pictures = list;
      }
      return b;
    }
    if (f === 'pictures.remove') {
      const i = Number(value);
      if (!Array.isArray(b.pictures) || !(i >= 0 && i < b.pictures.length)) return block;
      b.pictures.splice(i, 1);
      ['captions', 'names'].forEach((k) => Array.isArray(b[k]) && b[k].length > i && b[k].splice(i, 1));
      return b;
    }
    if ((parts[0] === 'captions' || parts[0] === 'names') && parts.length === 2 && spec.fields[parts[0]]) {
      const i = Number(parts[1]);
      const n = Array.isArray(b.pictures) ? b.pictures.length : 0;
      if (!(i >= 0 && i < n)) return block;
      const list = Array.isArray(b[parts[0]]) ? b[parts[0]].slice(0, n) : [];
      while (list.length < n) list.push('');
      list[i] = text(value, spec.fields[parts[0]].max);
      b[parts[0]] = list;
      return b;
    }
    if (parts[0] === 'items' && spec.fields.items) {
      const fs = spec.fields.items;
      const n = Math.min(fs.items, Number(b.variant) || fs.items);
      const list = Array.isArray(b.items) ? b.items.slice() : [];
      if (f === 'items.add') {
        if (list.length >= n) return block;
        list.push({ value: '', label: '' });
      } else if (f === 'items.remove') {
        const i = Number(value);
        if (!(i >= 0 && i < list.length)) return block;
        list.splice(i, 1);
      } else if (parts.length === 3 && (parts[2] === 'value' || parts[2] === 'label')) {
        const i = Number(parts[1]);
        if (!(i >= 0 && i < list.length)) return block;
        list[i] = Object.assign({ value: '', label: '' }, list[i], { [parts[2]]: text(value, fs[parts[2]]) });
      } else return block;
      b.items = list;
      return b;
    }
    const fs = spec.fields[f];
    if (!fs) return block;
    if (fs.kind === 'text') {
      b[f] = text(value, fs.max);
      return b;
    }
    if (fs.kind === 'enum') {
      const vals = fs.byVariant && fs.byVariant[b.variant] ? fs.byVariant[b.variant] : fs.values;
      const v = vals.find((x) => String(x) === String(value));
      if (v === undefined) return block;
      b[f] = v;
      return b;
    }
    if (fs.kind === 'action') {
      const v = String(value || '');
      const open = (NS.state.ws.offerings || []).filter((o) => o && o.status === 'Raising').map((o) => o.id);
      const ok = v.indexOf('subscribe:') === 0 ? open.indexOf(v.slice(10)) >= 0 : PS().CTA_ACTIONS.some((a) => !a.offering && a.key === v);
      if (!ok) return block;
      b.action = v;
      return b;
    }
    return block;
  }

  NS.pageCreator.settings = { render, apply };

  /* ---------- the controls (configure key pc-set) ---------- */
  const update = (id, field, value) => (NS.pageCreator.update ? NS.pageCreator.update(id, field, value) : false);
  /** Focus back on the control that changed, after the page creator drew the column again. */
  function refocus(field, value) {
    const set = document.querySelector('#view .pc-set');
    if (!set) return;
    const sel = value == null ? `[data-field="${CSS.escape(field)}"]` : `[data-field="${CSS.escape(field)}"][data-value="${CSS.escape(String(value))}"]`;
    const el = set.querySelector(sel) || set.querySelector(`[data-field="${CSS.escape(field)}"]`);
    if (el && el !== document.activeElement && !el.disabled) el.focus({ preventScroll: true });
  }
  /**
   * The canvas frame took its copy of the workspace when it loaded: a picture uploaded since (in the chooser) or described
   * since (in the focal editor) is copied into it, so the canvas draws the block with it.
   */
  function syncCanvas(redraw) {
    const w = canvasWin();
    const ws = w && w.CVPortal.state.ws;
    if (!ws || !ws.tenant) return;
    ws.tenant.pictures = clone(library());
    ws.tenant.team = clone(peopleNow());
    if (redraw && w.CVPortal.app && w.CVPortal.app.render) {
      try {
        w.CVPortal.app.render();
      } catch (e) {
        /* the frame draws on its next event */
      }
    }
  }
  async function choose(id, field) {
    const st = NS.pageCreator.state ? NS.pageCreator.state() : null;
    const b = st && st.doc.blocks.find((x) => x.id === id);
    if (!b || !NS.studio || !NS.studio.choosePicture) return;
    const pic = await NS.studio.choosePicture({ slot: field === 'background.picture' ? 'picture' : slotOf(b) });
    if (pic) {
      syncCanvas(false);
      update(id, field, pic);
    }
    refocus(field);
  }
  /** The people written to the draft (path 'team'); the canvas takes them and the People fieldset is drawn again. */
  function writeTeam(people, id, focus) {
    const D = NS.studio && NS.studio.draft;
    if (!D || !D.set) return;
    D.set('team', people);
    syncCanvas(true);
    const st = NS.pageCreator.state ? NS.pageCreator.state() : null;
    const b = st && st.doc.blocks.find((x) => x.id === id);
    const box = document.querySelector('#view .pc-set .ps-team');
    if (!b || !box || !focus) return;
    box.outerHTML = teamHTML(b);
    const again = document.querySelector(`#view .pc-set .ps-team ${focus}`);
    const el = again && !again.disabled ? again : document.querySelector('#view .pc-set .ps-team [data-action="tm-add"]');
    if (el && !el.disabled) el.focus({ preventScroll: true });
  }
  const teamText = (v, max) => String(v == null ? '' : v).replace(/\r\n|\r/g, '\n').slice(0, max);
  function nextTeamId(people) {
    let n = people.length + 1;
    while (people.some((p) => p.id === 'tm-' + n)) n++;
    return 'tm-' + n;
  }
  async function teamAction(id, field, value) {
    const people = peopleNow();
    const i = Number(value);
    const ok = Number.isInteger(i) && i >= 0 && i < people.length;
    if (field === 'team.add') {
      if (people.length >= teamMax()) return;
      people.push({ id: nextTeamId(people), name: '', title: '', photo: '', bio: '' });
      return writeTeam(people, id, `[data-field="team.${people.length - 1}.name"]`);
    }
    if (!ok) return;
    if (field === 'team.remove') {
      people.splice(i, 1);
      return writeTeam(people, id, people.length ? `[data-field="team.remove"][data-value="${Math.min(i, people.length - 1)}"]` : '[data-action="tm-add"]');
    }
    if (field === 'team.photo-remove') {
      people[i].photo = '';
      return writeTeam(people, id, `[data-field="team.photo"][data-value="${i}"]`);
    }
    if (field === 'team.photo') {
      if (!NS.studio || !NS.studio.choosePicture) return;
      const pic = await NS.studio.choosePicture({ slot: 'team' });
      if (!pic) return;
      const now = peopleNow();
      if (!now[i]) return;
      now[i].photo = pic;
      return writeTeam(now, id, `[data-field="team.photo"][data-value="${i}"]`);
    }
  }
  NS.actions = NS.actions || {};
  NS.changes = NS.changes || {};
  NS.actions['tm-add'] = (el) => teamAction(el.getAttribute('data-block'), 'team.add', '');
  NS.actions['tm-del'] = (el) => teamAction(el.getAttribute('data-block'), 'team.remove', el.getAttribute('data-value'));
  NS.actions['pc-set'] = (el) => {
    const id = el.getAttribute('data-block');
    const field = el.getAttribute('data-field');
    const value = el.getAttribute('data-value');
    if (!id || !field) return;
    if (/^team\.(photo|photo-remove)$/.test(field)) return teamAction(id, field, value);
    if (field === 'pictures.add' || field === 'background.picture') return choose(id, field);
    if (field === 'background.kind' && value === 'picture') return choose(id, 'background.picture');
    if (field === 'focal') {
      if (NS.studio && NS.studio.focalEditor) {
        const st = NS.pageCreator.state ? NS.pageCreator.state() : null;
        const b = st && st.doc.blocks.find((x) => x.id === id);
        Promise.resolve(NS.studio.focalEditor(value, { slot: b ? slotOf(b) : 'picture' })).then(() => syncCanvas(true));
      }
      return;
    }
    update(id, field, value);
    refocus(field, field === 'pictures.remove' || field === 'items.remove' ? null : value);
  };
  NS.changes['pc-set'] = (el) => {
    const id = el.getAttribute('data-block');
    const field = el.getAttribute('data-field');
    if (!id || !field) return;
    const tm = /^team\.(\d+)\.(name|title|bio)$/.exec(field);
    if (tm) {
      const people = peopleNow();
      const p = people[Number(tm[1])];
      if (!p) return;
      p[tm[2]] = teamText(el.value, TEAM_MAX[tm[2]]);
      return writeTeam(people, id, '');
    }
    const value = el.type === 'checkbox' ? el.checked : el.value;
    const ok = update(id, field, value);
    if (!ok && el.type !== 'checkbox') {
      // refused or unchanged: the control shows the saved value again
      const st = NS.pageCreator.state ? NS.pageCreator.state() : null;
      const b = st && st.doc.blocks.find((x) => x.id === id);
      if (b && el.tagName !== 'SELECT' && !/^(captions|names|items)\./.test(field) && typeof b[field] === 'string') el.value = b[field];
    }
    if (el.type === 'checkbox') {
      // a refused change (both Phones and Desktops off) puts the box back
      const st = NS.pageCreator.state ? NS.pageCreator.state() : null;
      const b = st && st.doc.blocks.find((x) => x.id === id);
      const s = b && isObj(b.show) ? b.show : { phone: true, desktop: true };
      if (!ok && (field === 'show.phone' || field === 'show.desktop')) el.checked = s[field.slice(5)] !== false;
      refocus(field);
    }
  };
})(window.CVPortal);
