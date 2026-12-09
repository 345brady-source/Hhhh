/*
 * Phase 19 contract header (plan 19-05). Body built by plan 19-07.
 * The lines below are 19-05-PLAN.md's interfaces block, word for word; the plan named builds the body under them.
 *
 * Module contract:
 * pageschema.js (19-07, UMD, also loaded by server/lib/pages-schema.mjs; browser namespace NS.pageSchema): PAGES, BLOCKS, TEMPLATES, CTA_ACTIONS, FIXED_VARIANTS, LIMITS, validate(doc, ctx) -> { ok } | { ok: false, path, code },
 *   defaultsFor(template, pageKey, opts) -> PageDoc, slug(name) -> string, fixedAreas(pageKey) -> [area]
 *
 * Data contract:
 * PageDoc = { version: 1, page: <pageKey>, blocks: [Block] } (19-UI-SPEC §11.5)
 * pageKey: home | investment (every offering) | investment:<offeringId> | investments | distributions | documents | updates | messages | account |
 *          signin | invitation | custom:<slug>   (esign and dataroom take the theme only: no PageDoc)
 * Fixed areas (§11.1) by pageKey: home: account-notices, portfolio, investments, latest-updates, latest-offerings*, company-overview*, recent-documents
 *   (* hideable: { hidden: true } allowed); investment: heading, your-investment, capital-account, key-terms, latest-update, distributions, documents,
 *   subscribe; investments, distributions, documents, updates, messages, account: content; signin: form; invitation: steps; custom:*: none.
 * Block (fixed) = { id: 'f-<area>', type: 'fixed', area, variant?, hidden? }; Block (sponsor) = { id, type, variant, ...content, pictures?, background,
 *   spacing, width, align, show: { phone, desktop } } with type in: hero, gallery, picture, picture-text, team, quote, text, facts, map, divider, spacer, logos, cta.
 */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else {
    root.CVPortal = root.CVPortal || {};
    root.CVPortal.pageSchema = root.CVPortal.pageSchema || api;
  }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  /* --- constants (19-UI-SPEC §10.1, §11.1, §11.2, §11.5, §11.6) --- */

  const freeze = (o) => {
    if (o && typeof o === 'object' && !Object.isFrozen(o)) {
      Object.freeze(o);
      Object.keys(o).forEach((k) => freeze(o[k]));
    }
    return o;
  };
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);

  /** The limits: §10.1 (24 team, 12 per offering), §11.2 (gallery 12) and §11.5 (30 blocks, 24 pictures, 8 custom pages). */
  const LIMITS = freeze({ blocks: 30, pictures: 24, gallery: 12, custom: 8, team: 24, offering: 12, pageName: 40, id: 40 });

  /** Each page's fixed areas in today's order (§11.1) and the ones that can be hidden. */
  const PAGES = freeze({
    home: { areas: ['account-notices', 'portfolio', 'investments', 'latest-updates', 'latest-offerings', 'company-overview', 'recent-documents'], hideable: ['latest-offerings', 'company-overview'] },
    investment: { areas: ['heading', 'your-investment', 'capital-account', 'key-terms', 'latest-update', 'distributions', 'documents', 'subscribe'], hideable: [] },
    investments: { areas: ['content'], hideable: [] },
    distributions: { areas: ['content'], hideable: [] },
    documents: { areas: ['content'], hideable: [] },
    updates: { areas: ['content'], hideable: [] },
    messages: { areas: ['content'], hideable: [] },
    account: { areas: ['content'], hideable: [] },
    signin: { areas: ['form'], hideable: [] },
    invitation: { areas: ['steps'], hideable: [] },
    custom: { areas: [], hideable: [] }
  });

  /** The fixed areas' layout variants (§11.1); [] takes none. Home account-notices: ACCOUNT BESIDE THE COVER (no variant = 'stacked'). */
  const FIXED_VARIANTS = freeze({
    home: {
      'account-notices': ['beside', 'stacked'],
      investments: ['rows', 'plates', 'cards'],
      portfolio: ['with-ladder', 'without-ladder'],
      'latest-updates': ['beside', 'stacked'],
      'recent-documents': ['beside', 'stacked'],
      'latest-offerings': [],
      'company-overview': []
    },
    investment: { heading: ['gallery-above', 'gallery-below'], 'your-investment': [], 'capital-account': [], 'key-terms': [], 'latest-update': [], distributions: [], documents: [], subscribe: [] },
    documents: { content: ['table', 'by-year'] },
    distributions: { content: ['chart-above', 'chart-beside'] },
    signin: { form: ['left-paper', 'left-plate', 'right-paper', 'right-plate', 'above-paper', 'above-plate'] },
    investments: { content: [] },
    updates: { content: [] },
    messages: { content: [] },
    account: { content: [] },
    invitation: { steps: [] },
    custom: {}
  });

  /** The common settings on every sponsor block (§11.2). */
  const SETTINGS = freeze({
    background: ['none', 'color', 'picture', 'tint'],
    role: ['paper', 'plate', 'rail', 'tint', 'band', 'brand'],
    spacing: ['compact', 'standard', 'generous'],
    align: ['left', 'center'],
    width: ['page', 'wide', 'full']
  });

  /** Call to action: the fixed list of existing actions (§11.2); 'subscribe' is written 'subscribe:<open offering id>'. */
  const CTA_ACTIONS = freeze([
    { key: 'investments', label: 'View investments', route: '#investments' },
    { key: 'documents', label: 'View documents', route: '#documents' },
    { key: 'distributions', label: 'View distributions', route: '#distributions' },
    { key: 'messages', label: 'Open Messages', route: '#messages' },
    { key: 'room', label: 'Open the data room', route: '#room' },
    { key: 'subscribe', label: 'Review and subscribe', route: '#subscribe-', offering: true }
  ]);

  /**
   * The 13 sponsor blocks (§11.2): variants, content fields with their limits, and how many pictures each takes.
   * Field kinds: text { max }; texts { max, items } (one per picture); enum { values, byVariant? }; facts { items, value, label };
   * action (CTA_ACTIONS). Every field is optional in a saved document (an empty pictured block is not shown to investors, §11.4).
   */
  const BLOCKS = freeze({
    hero: { variants: ['picture-only', 'picture-text-left', 'picture-text-right', 'picture-behind', 'banner'], pictures: 1, fields: { heading: { kind: 'text', max: 80 }, text: { kind: 'text', max: 200 } } },
    gallery: {
      variants: ['grid', 'slideshow', 'masonry'],
      pictures: 12,
      fields: { heading: { kind: 'text', max: 80 }, columns: { kind: 'enum', values: [2, 3, 4], byVariant: { masonry: [2, 3] } }, mosaic: { kind: 'enum', values: [true, false] }, captions: { kind: 'texts', max: 120, items: 12 } }
    },
    picture: { variants: ['page', 'wide', 'full'], pictures: 1, fields: { caption: { kind: 'text', max: 120 } } },
    'picture-text': { variants: ['picture-left', 'picture-right'], pictures: 1, fields: { heading: { kind: 'text', max: 80 }, text: { kind: 'text', max: 1200 } } },
    team: { variants: ['2', '3', '4'], pictures: 0, fields: { heading: { kind: 'text', max: 80, empty: 'Team' } } },
    quote: { variants: ['rule', 'centered'], pictures: 1, fields: { quote: { kind: 'text', max: 400 }, who: { kind: 'text', max: 80 } } },
    text: { variants: ['one-column', 'heading-beside'], pictures: 0, fields: { heading: { kind: 'text', max: 80 }, text: { kind: 'text', max: 1200 } } },
    facts: { variants: ['3', '4', '6'], pictures: 0, fields: { on: { kind: 'enum', values: ['paper', 'tint', 'band'] }, items: { kind: 'facts', items: 6, value: 12, label: 40 } } },
    map: { variants: ['page', 'beside'], pictures: 1, fields: { caption: { kind: 'text', max: 120 } } },
    divider: { variants: ['hairline', 'double'], pictures: 0, fields: {} },
    spacer: { variants: ['24', '48', '96'], pictures: 0, fields: {} },
    logos: { variants: ['4', '6', '8'], pictures: 8, fields: { names: { kind: 'texts', max: 60, items: 8 } } },
    cta: { variants: ['button', 'button-text'], pictures: 0, fields: { line: { kind: 'text', max: 120 }, action: { kind: 'action' } } }
  });
  const COMMON = ['id', 'type', 'variant', 'pictures', 'background', 'spacing', 'width', 'align', 'show'];

  /* --- the templates (§11.6; home arrangements from the mockups' home pages) --- */

  const fixed = (area, variant) => (variant ? { id: `f-${area}`, type: 'fixed', area, variant } : { id: `f-${area}`, type: 'fixed', area });
  const HERO = { id: 'b-hero', type: 'hero', variant: 'picture-only', pictures: [] };
  const WELCOME = { id: 'b-welcome', type: 'text', variant: 'one-column', heading: '', text: '' };
  const FACTS = { id: 'b-facts', type: 'facts', variant: '3', items: [] };
  const HOMES = {
    // direction-a/home.html: cover across the page, welcome text, account and notices, Portfolio, Investments as rows, updates beside overview and documents
    prospectus: [HERO, WELCOME, fixed('account-notices'), fixed('portfolio'), fixed('investments', 'rows'), fixed('latest-updates', 'beside'), fixed('latest-offerings'), fixed('company-overview'), fixed('recent-documents')],
    // direction-b/home.html: the account beside the cover (4:3), the rest as plates
    'private-bank': [HERO, fixed('account-notices', 'beside'), fixed('portfolio'), fixed('investments', 'plates'), fixed('latest-updates', 'beside'), fixed('latest-offerings'), fixed('company-overview'), fixed('recent-documents')],
    // both home-alt.html: account and cover (3:2) side by side, welcome set large, Investments as cards, key facts, overview, updates beside documents
    'portfolio-first': [HERO, fixed('account-notices', 'beside'), WELCOME, fixed('portfolio'), fixed('investments', 'cards'), fixed('latest-offerings'), FACTS, fixed('company-overview'), fixed('latest-updates', 'beside'), fixed('recent-documents')],
    // no cover: account, Portfolio, Investments, documents first; text-led
    statement: [fixed('account-notices'), fixed('portfolio'), fixed('investments'), fixed('recent-documents'), fixed('latest-updates'), fixed('latest-offerings'), fixed('company-overview')]
  };
  /** TEMPLATES[t].pages[base]: each page's arrangement; every page but Home is its fixed area(s) alone in every template. */
  const TEMPLATES = freeze(
    Object.keys(HOMES).reduce((all, t) => {
      const pages = {};
      Object.keys(PAGES).forEach((k) => {
        pages[k] = k === 'home' ? clone(HOMES[t]) : PAGES[k].areas.map((a) => fixed(a));
      });
      all[t] = { pages };
      return all;
    }, {})
  );

  /* --- page keys --- */

  const SLUG = /^[a-z]+(-[a-z]+)*$/;
  const ID = /^[A-Za-z0-9_-]{1,40}$/;
  const OFFERING_ID = /^[A-Za-z0-9_-]{1,64}$/;
  /** The page a key names: 'investment:<id>' -> 'investment', 'custom:<slug>' -> 'custom'; '' when the key is not one. */
  function baseOf(pageKey) {
    const k = String(pageKey == null ? '' : pageKey);
    const i = k.indexOf(':');
    if (i < 0) return k !== 'custom' && has(PAGES, k) ? k : '';
    const head = k.slice(0, i);
    const tail = k.slice(i + 1);
    if (head === 'investment') return OFFERING_ID.test(tail) ? 'investment' : '';
    if (head === 'custom') return SLUG.test(tail) ? 'custom' : '';
    return '';
  }
  function fixedAreas(pageKey) {
    const b = baseOf(pageKey);
    return b ? PAGES[b].areas.slice() : [];
  }

  /** A page name's slug: lower-case letters and single hyphens only ('Track record 2024!' -> 'track-record'). */
  function slug(name) {
    return String(name == null ? '' : name)
      .normalize('NFKD')
      .toLowerCase()
      .replace(/[^a-z]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  /**
   * The default document of a page in a template. opts.hero (tenant.home.hero is set): only the HOME document's Hero
   * carries the reserved picture id 'hero'; every other Hero stays empty (§11.4). An unknown template gives the page's
   * fixed areas alone.
   */
  function defaultsFor(template, pageKey, opts) {
    const b = baseOf(pageKey);
    const t = has(TEMPLATES, template) ? TEMPLATES[template] : null;
    const blocks = b ? (t ? clone(t.pages[b]) : PAGES[b].areas.map((a) => fixed(a))) : [];
    if (b === 'home' && pageKey === 'home' && opts && opts.hero) blocks.forEach((x) => x.type === 'hero' && (x.pictures = ['hero']));
    return { version: 1, page: String(pageKey), blocks };
  }

  /* --- validation (§11.5) --- */

  const MARKUP = /<[A-Za-z/]|javascript:/i;
  const bad = (path, code) => ({ ok: false, path, code });
  /** A plain string within its limit: not a string or too long -> 'length'; '<' and a letter or '/', or 'javascript:' -> 'markup'. */
  function textProblem(v, max, path) {
    if (typeof v !== 'string') return bad(path, 'length');
    if (MARKUP.test(v)) return bad(path, 'markup');
    if (v.length > max) return bad(path, 'length');
    return null;
  }
  const listOf = (x) => (Array.isArray(x) ? x.map(String) : []);

  function backgroundProblem(bg, path, pic) {
    if (!isObj(bg)) return bad(path, 'enum');
    for (const k of Object.keys(bg)) if (k !== 'kind' && k !== 'role' && k !== 'picture') return bad(`${path}.${k}`, 'field');
    if (!SETTINGS.background.includes(bg.kind)) return bad(`${path}.kind`, 'enum');
    if (has(bg, 'role') || bg.kind === 'color') if (!SETTINGS.role.includes(bg.role)) return bad(`${path}.role`, 'enum');
    if (bg.kind === 'picture') return pic(bg.picture, `${path}.picture`);
    if (has(bg, 'picture')) return bad(`${path}.picture`, 'field');
    return null;
  }

  function fieldProblem(spec, v, path, block) {
    if (spec.kind === 'text') return textProblem(v, spec.max, path);
    if (spec.kind === 'texts') {
      if (!Array.isArray(v)) return bad(path, 'length');
      if (v.length > spec.items) return bad(path, 'length');
      for (let i = 0; i < v.length; i++) {
        const p = textProblem(v[i], spec.max, `${path}.${i}`);
        if (p) return p;
      }
      return null;
    }
    if (spec.kind === 'enum') {
      const allowed = spec.byVariant && has(spec.byVariant, block.variant) ? spec.byVariant[block.variant] : spec.values;
      return allowed.includes(v) ? null : bad(path, 'enum');
    }
    if (spec.kind === 'facts') {
      if (!Array.isArray(v) || v.length > Math.min(spec.items, Number(block.variant))) return bad(path, 'length');
      for (let i = 0; i < v.length; i++) {
        const f = v[i];
        if (!isObj(f)) return bad(`${path}.${i}`, 'field');
        for (const k of Object.keys(f)) if (k !== 'value' && k !== 'label') return bad(`${path}.${i}.${k}`, 'field');
        const p = textProblem(has(f, 'value') ? f.value : '', spec.value, `${path}.${i}.value`) || textProblem(has(f, 'label') ? f.label : '', spec.label, `${path}.${i}.label`);
        if (p) return p;
      }
      return null;
    }
    return null;
  }

  function ctaProblem(action, path, open) {
    if (typeof action !== 'string') return bad(path, 'cta');
    if (action.indexOf('subscribe:') === 0) return open.includes(action.slice(10)) && action.length > 10 ? null : bad(path, 'cta');
    return CTA_ACTIONS.some((a) => !a.offering && a.key === action) ? null : bad(path, 'cta');
  }

  /**
   * validate(doc, ctx) -> { ok: true } | { ok: false, path, code }: the first failing path. ctx.pictures: the picture ids of
   * the sponsor's library ('hero' is always accepted); ctx.offerings: the ids of the offerings open for investment.
   */
  function validate(doc, ctx) {
    const c = isObj(ctx) ? ctx : {};
    const library = new Set(listOf(c.pictures).concat(['hero']));
    const open = listOf(c.offerings);
    if (!isObj(doc)) return bad('', 'page');
    for (const k of Object.keys(doc)) if (k !== 'version' && k !== 'page' && k !== 'blocks') return bad(k, 'field');
    if (doc.version !== 1) return bad('version', 'version');
    const base = baseOf(doc.page);
    if (!base) return bad('page', 'page');
    if (!Array.isArray(doc.blocks)) return bad('blocks', 'blocks');
    if (doc.blocks.length > LIMITS.blocks) return bad('blocks', 'limit-blocks');
    const page = PAGES[base];
    const variants = FIXED_VARIANTS[base];
    const ids = new Set();
    const seen = new Set();
    let pictures = 0;
    const pic = (id, path) => {
      if (typeof id !== 'string' || !library.has(id)) return bad(path, 'picture');
      pictures++;
      return null;
    };
    for (let n = 0; n < doc.blocks.length; n++) {
      const b = doc.blocks[n];
      const at = `blocks.${n}`;
      if (!isObj(b)) return bad(at, 'type');
      if (typeof b.id !== 'string' || !ID.test(b.id)) return bad(`${at}.id`, 'id');
      if (ids.has(b.id)) return bad(`${at}.id`, 'id-repeat');
      ids.add(b.id);
      if (b.type === 'fixed') {
        for (const k of Object.keys(b)) if (!['id', 'type', 'area', 'variant', 'hidden'].includes(k)) return bad(`${at}.${k}`, 'field');
        if (!page.areas.includes(b.area)) return bad(`${at}.area`, 'area');
        if (seen.has(b.area)) return bad(at, 'fixed-repeat');
        seen.add(b.area);
        if (has(b, 'hidden')) {
          if (typeof b.hidden !== 'boolean') return bad(`${at}.hidden`, 'fixed-hidden');
          if (b.hidden && !page.hideable.includes(b.area)) return bad(`${at}.hidden`, 'fixed-hidden');
        }
        if (has(b, 'variant') && !variants[b.area].includes(b.variant)) return bad(`${at}.variant`, 'variant');
        continue;
      }
      if (typeof b.type !== 'string' || !has(BLOCKS, b.type)) return bad(`${at}.type`, 'type');
      if (base === 'invitation' && (b.type !== 'hero' || seen.has('steps'))) return bad(at, 'invitation-order');
      const spec = BLOCKS[b.type];
      for (const k of Object.keys(b)) if (!COMMON.includes(k) && !has(spec.fields, k)) return bad(`${at}.${k}`, 'field');
      if (!spec.variants.includes(b.variant)) return bad(`${at}.variant`, 'variant');
      for (const k of Object.keys(spec.fields)) {
        if (spec.fields[k].kind === 'action') {
          const p = ctaProblem(b[k], `${at}.${k}`, open);
          if (p) return p;
          continue;
        }
        if (!has(b, k)) continue;
        const p = fieldProblem(spec.fields[k], b[k], `${at}.${k}`, b);
        if (p) return p;
      }
      if (has(b, 'pictures')) {
        if (!Array.isArray(b.pictures)) return bad(`${at}.pictures`, 'picture');
        if (b.pictures.length > spec.pictures) return bad(`${at}.pictures`, b.type === 'gallery' ? 'limit-gallery' : 'limit-pictures');
        for (let i = 0; i < b.pictures.length; i++) {
          const p = pic(b.pictures[i], `${at}.pictures.${i}`);
          if (p) return p;
        }
      }
      if (has(b, 'background')) {
        const p = backgroundProblem(b.background, `${at}.background`, pic);
        if (p) return p;
      }
      for (const k of ['spacing', 'align', 'width']) if (has(b, k) && !SETTINGS[k].includes(b[k])) return bad(`${at}.${k}`, 'enum');
      if (has(b, 'show')) {
        const s = b.show;
        if (!isObj(s)) return bad(`${at}.show`, 'show');
        for (const k of Object.keys(s)) if (k !== 'phone' && k !== 'desktop') return bad(`${at}.show.${k}`, 'field');
        if (typeof s.phone !== 'boolean' || typeof s.desktop !== 'boolean' || (!s.phone && !s.desktop)) return bad(`${at}.show`, 'show');
      }
    }
    if (pictures > LIMITS.pictures) return bad('blocks', 'limit-pictures');
    for (const a of page.areas) if (!seen.has(a)) return bad('blocks', 'fixed-missing');
    return { ok: true };
  }

  /** The custom page list [{ slug, name }]: at most 8, slugs letters and hyphens and never repeated, names plain within 40. */
  function validateCustom(list) {
    if (!Array.isArray(list)) return bad('custom', 'field');
    if (list.length > LIMITS.custom) return bad('custom', 'limit-custom');
    const slugs = new Set();
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      const at = `custom.${i}`;
      if (!isObj(p)) return bad(at, 'field');
      for (const k of Object.keys(p)) if (k !== 'slug' && k !== 'name') return bad(`${at}.${k}`, 'field');
      if (typeof p.slug !== 'string' || !SLUG.test(p.slug) || p.slug.length > LIMITS.pageName) return bad(`${at}.slug`, 'slug');
      if (slugs.has(p.slug)) return bad(`${at}.slug`, 'slug-repeat');
      slugs.add(p.slug);
      const t = textProblem(p.name, LIMITS.pageName, `${at}.name`);
      if (t) return t;
    }
    return { ok: true };
  }

  return freeze({ PAGES, BLOCKS, TEMPLATES, CTA_ACTIONS, FIXED_VARIANTS, LIMITS, SETTINGS, validate, validateCustom, defaultsFor, slug, fixedAreas });
});
