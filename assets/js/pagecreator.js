/*
 * Phase 19 contract header (plan 19-05). Body built by plan 19-17.
 * The lines below are 19-05-PLAN.md's interfaces block, word for word; the plan named builds the body under them.
 *
 * Module contract:
 * pagecreator.js (19-17): NS.views['console-page']; NS.pageCreator = { state(), select(id), add(type), move(id, delta), remove(id), undo(), redo(), settings: (registered by 19-21) }
 */
/*
 * The page creator (plan 19-17; BR-12, BR-13, BR-14, BR-11, BR-24, BR-28; 19-UI-SPEC §11.3, §11.4, §14).
 *
 * #console-page-<key> (OWNER_ONLY in app.js; roles.js: Owner and Admin): the sponsor arranges one investor page from
 * blocks around the page's required areas. key: home | investment | investment-<offeringId> | investments | distributions
 * | documents | updates | messages | account | signin | invitation | custom-<slug> (pageKey 'investment:<id>', 'custom:<slug>').
 *
 * The canvas is the real investor page: this same page in a same-origin iframe in 19-15's preview mode
 * (?preview19=1&editor=1&as=<investor>#<route>: the sponsor's workspace with the draft applied, every save refused), at 1280
 * scaled to fit (Desktop) or 390 (Phone), so every media query, the layout and the frame are the investor's own. The frame
 * itself takes no pointer and no focus; an overlay over it holds one box per entry of the page's document (each sponsor
 * block, each required area), which carries the name, the selection, the floating toolbar, the drag and the keyboard.
 * Under the ten layouts the layout sets the order of the required areas; the sponsor's blocks sit in the slots between
 * them (layouts.js blockSlots), so moving an entry past a required area moves it into another slot.
 *
 * Every change: NS.pageSchema.validate, then NS.studio.draft.set('pages.<pageKey>') (autosave), then the history (50 steps
 * per page per session), then the canvas. Publish is NS.studio.draft.publish (every page with changes). The managed
 * edition never loads this file (BR-01).
 */
(function (NS) {
  'use strict';
  /** "1 change", "{n} changes" (fix-gate19a: one change is singular). */
  const changesN = (n) => `${n} ${n === 1 ? 'change' : 'changes'}`;
  if (!NS) return;
  NS.pageCreator = NS.pageCreator || {};
  const E = NS.EDITION || {};
  if (!E.diy || !NS.consoleKit || !NS.ui) return;
  let inPreview = false;
  try {
    inPreview = new URLSearchParams(location.search).get('preview19') === '1';
  } catch (e) {
    inPreview = false;
  }
  if (inPreview) return; // the canvas itself: the investor page, not the page creator

  const U = NS.ui;
  const { h, icon } = U;
  const S = () => NS.state;
  const W = () => (NS.state && NS.state.ws) || null;
  const T = () => W().tenant;
  const PS = () => NS.pageSchema;
  const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
  const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);

  /* ---------- words: 19-UI-SPEC §14 (and §11.1, §11.2 names), exactly ---------- */
  const SAY = {
    back: 'Brand Studio',
    page: 'Page',
    desktop: 'Desktop',
    phone: 'Phone',
    undo: 'Undo',
    redo: 'Redo',
    previewAs: 'Preview as an investor',
    preview: 'Preview',
    save: 'Save draft',
    publish: 'Publish',
    addABlock: 'Add a block',
    addHint: 'Drag a block onto the page, or choose it to add it after the selected block.',
    required: 'Required on this page',
    requiredHint: 'Move them and restyle them; they cannot be removed or changed.',
    requiredName: (n) => `${n} (required)`,
    blockOf: (i, n) => `Block ${i} of ${n}`,
    duplicate: 'Duplicate',
    deleteBlock: 'Delete block',
    moveUp: 'Move up',
    moveDown: 'Move down',
    addBlock: 'Add block',
    saved: (n) => `Draft saved. ${changesN(n)} not published.`,
    release: (b) => `${b}: release to place it here`,
    moved: (b, i, n) => `${b} moved to position ${i} of ${n}.`,
    added: (b, a) => `${b} added after ${a}.`,
    removed: (b) => `${b} removed.`,
    blocked: (n) => `${n === 1 ? '1 block needs' : `${n} blocks need`} attention before you can publish.`,
    limit: 'This page has 30 blocks, the most a page can hold. Remove one to add another.',
    failed: 'Your changes could not be saved. Check your connection and try again.',
    refused: (f) => `This page could not be saved: ${f} is not valid. Undo the last change and try again.`,
    revert: 'Revert to published',
    revertAsk: (p) => `Revert ${p} to the published version? Your draft changes to ${p} are removed.`,
    revertYes: (p) => `Revert ${p}`,
    revertNo: 'Keep draft',
    leaveAsk: 'Your last change is not saved yet.',
    leaveYes: 'Leave without saving',
    leaveNo: 'Stay',
    addPage: 'Add a page',
    creator: 'Page creator'
  };
  const LIBRARY = [
    ['Pictures', ['hero', 'gallery', 'picture', 'picture-text', 'map', 'logos']],
    ['Text', ['text', 'quote', 'facts']],
    ['People', ['team']],
    ['Layout', ['divider', 'spacer']],
    ['Actions', ['cta']]
  ];
  const BLOCK_NAMES = {
    hero: 'Hero',
    gallery: 'Picture gallery',
    picture: 'Single picture with caption',
    'picture-text': 'Picture and text',
    map: 'Property map picture',
    logos: 'Logo strip',
    text: 'Text section',
    quote: 'Quote from the sponsor',
    facts: 'Key facts strip',
    team: 'Team grid with photos',
    divider: 'Divider',
    spacer: 'Spacer',
    cta: 'Call to action'
  };
  const PAGE_NAMES = {
    home: 'Home',
    investment: 'Offering pages',
    investments: 'Investments',
    distributions: 'Distributions',
    documents: 'Documents',
    updates: 'Updates',
    messages: 'Messages',
    account: 'Account and security',
    signin: 'Sign-in',
    invitation: 'Invitations and activation'
  };
  const AREA_NAMES = {
    'account-notices': 'Account and notices',
    portfolio: 'Portfolio',
    investments: 'Investments',
    'latest-updates': 'Latest updates',
    'latest-offerings': 'Latest offerings',
    'company-overview': 'Company overview',
    'recent-documents': 'Recent documents',
    heading: 'Heading and meta',
    'your-investment': 'Your investment figures and timeline',
    'capital-account': 'Your capital account',
    'key-terms': 'Key terms',
    'latest-update': 'Latest update',
    distributions: 'Distributions from this investment',
    documents: 'Documents',
    subscribe: 'Review and subscribe',
    form: 'Sign-in',
    steps: 'Invitations and activation'
  };
  const GLYPH = {
    drag: '<circle cx="9" cy="6" r="1.4"/><circle cx="15" cy="6" r="1.4"/><circle cx="9" cy="12" r="1.4"/><circle cx="15" cy="12" r="1.4"/><circle cx="9" cy="18" r="1.4"/><circle cx="15" cy="18" r="1.4"/>',
    undo: '<path d="M8 6 4 10l4 4"/><path d="M4 10h10a5 5 0 0 1 0 10h-3"/>',
    redo: '<path d="m16 6 4 4-4 4"/><path d="M20 10H10a5 5 0 0 0 0 10h3"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="1"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
    trash: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10 11v5M14 11v5"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    desktop: '<rect x="3" y="4.5" width="18" height="12" rx="1"/><path d="M8.5 20h7M12 16.5V20"/>',
    phone: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 17.5h2"/>',
    block: '<rect x="4" y="5" width="16" height="14" rx="1"/><path d="M4 10h16"/>'
  };
  const glyph = (k) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${GLYPH[k]}</svg>`;

  /* ---------- pages ---------- */
  /** The investor the canvas shows: the studio's Preview as choice, else the first activated investor, else the first. */
  function viewer() {
    const ws = W();
    const list = (ws && ws.investors) || [];
    const id = S().ui && S().ui.previewAs;
    if (id && id !== 'new' && list.some((i) => i.id === id)) return id;
    const i = list.find((x) => x && x.onboarding && x.onboarding.status === 'complete') || list[0];
    return i ? i.id : 'new';
  }
  function customPages() {
    const c = NS.studio && NS.studio.draft ? NS.studio.draft.get('pages.custom') : (T().pages || {}).custom;
    return (Array.isArray(c) ? c : []).filter((x) => x && typeof x.slug === 'string' && typeof x.name === 'string');
  }
  /** Every page the creator builds: { key (route param), pageKey, label, route (the investor route), as }. */
  function pages() {
    const ws = W();
    const as = viewer();
    const v = as !== 'new' && NS.investorView ? NS.investorView(ws, as) : null;
    const held = ((v && v.positions) || []).map((p) => p.offering.id);
    const firstOff = held[0] || ((ws.offerings || [])[0] || {}).id || '';
    const out = [{ key: 'home', pageKey: 'home', label: PAGE_NAMES.home, route: 'overview', as }];
    if (firstOff) out.push({ key: 'investment', pageKey: 'investment', label: PAGE_NAMES.investment, route: 'investment-' + firstOff, as, off: firstOff });
    (ws.offerings || []).forEach((o) => {
      if (o && o.id && typeof o.name === 'string') out.push({ key: 'investment-' + o.id, pageKey: 'investment:' + o.id, label: o.name, route: 'investment-' + o.id, as });
    });
    ['investments', 'distributions', 'documents', 'updates', 'messages', 'account'].forEach((k) => {
      if (k === 'messages' && !NS.views.messages) return;
      if (k === 'updates' && !NS.views.updates) return;
      out.push({ key: k, pageKey: k, label: PAGE_NAMES[k], route: k, as });
    });
    out.push({ key: 'signin', pageKey: 'signin', label: PAGE_NAMES.signin, route: 'sign-in', as: 'new' });
    const pending = (ws.investors || []).find((i) => i && i.onboarding && i.onboarding.status !== 'complete');
    out.push({ key: 'invitation', pageKey: 'invitation', label: PAGE_NAMES.invitation, route: '', as: pending ? pending.id : as, go: pending ? 'activate' : '' });
    customPages().forEach((c) => out.push({ key: 'custom-' + c.slug, pageKey: 'custom:' + c.slug, label: c.name.trim(), route: 'p-' + c.slug, as }));
    return out;
  }

  /* ---------- the document ---------- */
  const lists = () => {
    const t = NS.studio && NS.studio.draft && NS.studio.draft.applied ? NS.studio.draft.applied() : T();
    return { pictures: (Array.isArray(t.pictures) ? t.pictures : []).map((p) => p && p.id).filter(Boolean), offerings: (W().offerings || []).filter((o) => o && o.status === 'Raising').map((o) => o.id) };
  };
  function storedHas(pageKey) {
    const t = T() || {};
    const keys = String(pageKey).indexOf('investment:') === 0 ? [pageKey, 'investment'] : [pageKey];
    const ok = (st) => isObj(st) && keys.some((k) => isObj(st[k]) && Array.isArray(st[k].blocks));
    return ok(t.draft && t.draft.pages) || ok(t.pages && t.pages.published);
  }
  function docFor(pageKey) {
    let d = null;
    if (NS.blocks && typeof NS.blocks.doc === 'function') d = NS.blocks.doc(pageKey, { t: T(), preview: true });
    else d = PS().defaultsFor('', pageKey, {});
    d = isObj(d) && Array.isArray(d.blocks) ? clone(d) : PS().defaultsFor('', pageKey, {});
    // 19-48: a page with no stored document starts from the template without its fixed areas' variants: the layout draws
    // each area as today until the sponsor chooses one
    if (!storedHas(pageKey)) d.blocks.forEach((b) => b && b.type === 'fixed' && delete b.variant);
    d.version = 1;
    d.page = pageKey;
    return d;
  }
  const nameOfBlock = (b) => (!b ? '' : b.type === 'fixed' ? AREA_NAMES[b.area] || (cur && cur.label) || b.area : BLOCK_NAMES[b.type] || b.type);
  const tagOf = (b) => (b && b.type === 'fixed' ? SAY.requiredName(nameOfBlock(b)) : nameOfBlock(b));
  let seq = 0;
  function newId(doc) {
    const used = new Set(doc.blocks.map((b) => b.id));
    let id = '';
    do id = `b-${(++seq).toString(36)}${Math.random().toString(36).slice(2, 7)}`;
    while (used.has(id));
    return id;
  }
  function newBlock(type, doc) {
    const spec = PS().BLOCKS[type];
    const b = { id: newId(doc), type, variant: spec.variants[0] };
    if (type === 'cta') b.action = 'investments';
    return b;
  }

  /* ---------- state ---------- */
  let cur = null; // { client, key, pageKey, label, route, as, go, doc, selected, width, lifted, unsaved, status, err }
  const HIST = {}; // client|pageKey -> { past: [doc], future: [doc] }
  const STEPS = 50;
  const histOf = () => HIST[`${cur.client}|${cur.pageKey}`] || (HIST[`${cur.client}|${cur.pageKey}`] = { past: [], future: [] });
  const phoneView = () => typeof matchMedia === 'function' && matchMedia('(max-width: 56.25rem)').matches;
  function open(key) {
    const list = pages();
    const p = list.find((x) => x.key === key);
    if (!p) return null;
    const client = T().id;
    if (cur && cur.client === client && cur.key === key) return cur;
    const keep = cur && cur.client === client ? cur.width : 'desktop';
    cur = Object.assign({ client, doc: docFor(p.pageKey), selected: '', width: keep, lifted: null, unsaved: false, status: '', err: false }, p);
    if (!phoneView() && cur.doc.blocks[0]) cur.selected = cur.doc.blocks[0].id;
    const n = NS.studio && NS.studio.draft ? NS.studio.draft.count() : 0;
    cur.status = n ? SAY.saved(n) : '';
    return cur;
  }
  const indexOf = (id) => (cur ? cur.doc.blocks.findIndex((b) => b.id === id) : -1);
  const blockOf = (id) => (cur ? cur.doc.blocks.find((b) => b.id === id) || null : null);

  /* ---------- saving ---------- */
  function setStatus(text, err) {
    if (!cur) return;
    cur.status = text;
    cur.err = !!err;
    const el = document.getElementById('pc-status');
    if (el) {
      el.textContent = text;
      el.classList.toggle('err', !!err);
    }
  }
  function save() {
    try {
      NS.studio.draft.set('pages.' + cur.pageKey, cur.doc);
      cur.unsaved = false;
      setStatus(SAY.saved(NS.studio.draft.count()), false);
      return true;
    } catch (e) {
      cur.unsaved = true;
      const path = e && (e.path || (e.body && e.body.path));
      setStatus(path ? SAY.refused(path) : SAY.failed, true);
      return false;
    }
  }
  /** Validates next, then saves it to the draft, keeps the step and redraws. false: refused (the status says why). */
  function commit(next, o) {
    o = o || {};
    if (next.blocks.length > PS().LIMITS.blocks) {
      setStatus(SAY.limit, true);
      return false;
    }
    const r = PS().validate(next, lists());
    if (!r || r.ok !== true) {
      setStatus(SAY.refused((r && r.path) || 'blocks'), true);
      return false;
    }
    if (!o.noHistory) {
      const hs = histOf();
      hs.past.push(clone(cur.doc));
      while (hs.past.length > STEPS) hs.past.shift();
      hs.future = [];
    }
    cur.doc = next;
    if (cur.selected && indexOf(cur.selected) < 0) cur.selected = '';
    save();
    refresh();
    return true;
  }

  /* ---------- the live region ---------- */
  let liveTimer = 0;
  function announce(text, undo) {
    const el = document.getElementById('pc-live');
    if (!el) return;
    clearTimeout(liveTimer);
    el.textContent = '';
    el.append(document.createTextNode(text));
    if (undo) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'cs-btn pc-live-undo';
      b.setAttribute('data-action', 'pc-undo');
      b.textContent = SAY.undo;
      el.append(document.createTextNode(' '), b);
    }
    // Delete's Undo stays 10 seconds (UI UX Pro Max "Undo for Reversible Actions"); every message leaves then
    liveTimer = setTimeout(() => {
      const x = document.getElementById('pc-live');
      if (x) x.textContent = '';
    }, 10000);
  }

  /* ---------- the operations (NS.pageCreator) ---------- */
  function select(id) {
    if (!cur || (id && indexOf(id) < 0)) return;
    cur.selected = id || '';
    paint();
  }
  function insertAt(type, at) {
    if (!cur || !PS().BLOCKS[type]) return null;
    if (cur.doc.blocks.length >= PS().LIMITS.blocks) {
      setStatus(SAY.limit, true);
      return null;
    }
    const next = clone(cur.doc);
    const b = newBlock(type, next);
    at = Math.max(0, Math.min(at, next.blocks.length));
    next.blocks.splice(at, 0, b);
    if (!commit(next)) return null;
    cur.selected = b.id;
    paint();
    const n = cur.doc.blocks.length;
    announce(at > 0 ? SAY.added(BLOCK_NAMES[type], nameOfBlock(cur.doc.blocks[at - 1])) : SAY.moved(BLOCK_NAMES[type], 1, n));
    return b.id;
  }
  /** Adds a block after the selected one, else at the end. */
  function add(type) {
    if (!cur) return null;
    const i = indexOf(cur.selected);
    return insertAt(type, i >= 0 ? i + 1 : cur.doc.blocks.length);
  }
  function moveTo(id, to, quiet) {
    const from = indexOf(id);
    if (from < 0) return false;
    const n = cur.doc.blocks.length;
    to = Math.max(0, Math.min(to, n - 1));
    if (to === from) return false;
    const next = clone(cur.doc);
    const [b] = next.blocks.splice(from, 1);
    next.blocks.splice(to, 0, b);
    if (!commit(next)) return false;
    if (!quiet) announce(SAY.moved(nameOfBlock(b), to + 1, n));
    return true;
  }
  const move = (id, delta) => moveTo(id, indexOf(id) + (Number(delta) || 0));
  function duplicate(id) {
    const i = indexOf(id);
    const b = blockOf(id);
    if (!b || b.type === 'fixed') return null;
    if (cur.doc.blocks.length >= PS().LIMITS.blocks) {
      setStatus(SAY.limit, true);
      return null;
    }
    const next = clone(cur.doc);
    const c = clone(b);
    c.id = newId(next);
    next.blocks.splice(i + 1, 0, c);
    if (!commit(next)) return null;
    cur.selected = c.id;
    paint();
    announce(SAY.added(nameOfBlock(c), nameOfBlock(b)));
    return c.id;
  }
  function remove(id) {
    const i = indexOf(id);
    const b = blockOf(id);
    if (!b || b.type === 'fixed') return false; // a required area is never removed (T-19-42)
    const next = clone(cur.doc);
    next.blocks.splice(i, 1);
    if (!commit(next)) return false;
    const nb = cur.doc.blocks[Math.min(i, cur.doc.blocks.length - 1)];
    cur.selected = nb ? nb.id : '';
    paint();
    announce(SAY.removed(nameOfBlock(b)), true);
    return true;
  }
  function stepTo(doc) {
    cur.doc = doc;
    if (cur.selected && indexOf(cur.selected) < 0) cur.selected = '';
    save();
    refresh();
  }
  function undo() {
    if (!cur) return false;
    const hs = histOf();
    if (!hs.past.length) return false;
    hs.future.push(clone(cur.doc));
    stepTo(hs.past.pop());
    return true;
  }
  function redo() {
    if (!cur) return false;
    const hs = histOf();
    if (!hs.future.length) return false;
    hs.past.push(clone(cur.doc));
    while (hs.past.length > STEPS) hs.past.shift();
    stepTo(hs.future.pop());
    return true;
  }
  function state() {
    if (!cur) return { page: '', doc: { version: 1, page: '', blocks: [] }, selected: '', width: 'desktop', history: [], future: [] };
    const hs = histOf();
    return { page: cur.pageKey, doc: clone(cur.doc), selected: cur.selected, width: cur.width, history: hs.past.map(clone), future: hs.future.map(clone) };
  }
  const nameOf = (id) => nameOfBlock(blockOf(id));
  /**
   * One setting of a sponsor block changed in the settings column (19-21): NS.pageCreator.settings.apply, then validated,
   * saved and kept as a step like every change. false: unchanged or refused (the status says why). The column is drawn
   * again even while one of its controls has focus, and that control keeps it.
   */
  function update(id, field, value) {
    const b = blockOf(id);
    const st = NS.pageCreator.settings;
    // 19-50: a fixed area takes only its released variant (pagesettings.js RELEASED decides; anything else comes back unchanged)
    if (!b || (b.type === 'fixed' && field !== 'variant') || !st || typeof st.apply !== 'function') return false;
    const nb = st.apply(clone(b), field, value, cur.pageKey);
    if (b.type === 'fixed' && isObj(nb) && Object.keys(nb).some((k) => k !== 'variant' && JSON.stringify(nb[k]) !== JSON.stringify(b[k]))) return false;
    if (!isObj(nb) || JSON.stringify(nb) === JSON.stringify(b)) return false;
    const next = clone(cur.doc);
    next.blocks[indexOf(id)] = nb;
    if (!commit(next)) return false;
    const set = root() && root().querySelector('.pc-set');
    const had = document.activeElement;
    if (set && had && set.contains(had)) {
      const f = had.getAttribute('data-field');
      const v = had.getAttribute('data-value');
      set.innerHTML = setHTML();
      showPics(set);
      const again = f && (set.querySelector(`[data-field="${CSS.escape(f)}"]${v == null ? '' : `[data-value="${CSS.escape(v)}"]`}`) || set.querySelector(`[data-field="${CSS.escape(f)}"]`));
      if (again) again.focus({ preventScroll: true });
    }
    return true;
  }
  NS.pageCreator = Object.assign(NS.pageCreator, { state, select, add, move, remove, undo, redo, duplicate, nameOf, update });

  /* ---------- keyboard lift (Space, arrows, Space; Escape cancels) ---------- */
  function lift(id) {
    cur.lifted = { id, doc: clone(cur.doc), n: histOf().past.length };
    paintBoxes();
  }
  function drop() {
    const l = cur.lifted;
    cur.lifted = null;
    const i = indexOf(l.id);
    if (JSON.stringify(cur.doc) !== JSON.stringify(l.doc)) announce(SAY.moved(nameOf(l.id), i + 1, cur.doc.blocks.length));
    paintBoxes();
  }
  function cancelLift() {
    const l = cur.lifted;
    cur.lifted = null;
    if (JSON.stringify(cur.doc) !== JSON.stringify(l.doc)) {
      const hs = histOf();
      hs.past.length = Math.min(hs.past.length, l.n);
      stepTo(l.doc);
      announce(SAY.moved(nameOf(l.id), indexOf(l.id) + 1, cur.doc.blocks.length));
    }
    paintBoxes();
  }

  /* ---------- drawing ---------- */
  const optionsHTML = () =>
    pages()
      .map((p) => `<option value="${h(p.key)}"${cur && p.key === cur.key ? ' selected' : ''}>${h(p.label)}</option>`)
      .join('') + `<option value="add">${SAY.addPage}</option>`;
  function topHTML() {
    const hs = histOf();
    return `<header class="pc-top">
      <a class="pc-back" href="#console-brand" data-action="pc-back" aria-label="${SAY.back}">${icon('back')}<span>${SAY.back}</span></a>
      <label class="sr-only" for="pc-page">${SAY.page}</label>
      <select id="pc-page" data-change="pc-page">${optionsHTML()}</select>
      <div class="pc-width" role="group" aria-label="${SAY.page}"><button type="button" data-action="pc-width" data-width="desktop" aria-pressed="${cur.width === 'desktop'}">${glyph('desktop')}${SAY.desktop}</button><button type="button" data-action="pc-width" data-width="phone" aria-pressed="${cur.width === 'phone'}">${glyph('phone')}${SAY.phone}</button></div>
      <button class="pc-icon" type="button" id="pc-undo" data-action="pc-undo" aria-label="${SAY.undo}" title="${SAY.undo} (Ctrl+Z)"${hs.past.length ? '' : ' disabled'}>${glyph('undo')}</button>
      <button class="pc-icon" type="button" id="pc-redo" data-action="pc-redo" aria-label="${SAY.redo}" title="${SAY.redo} (Shift+Ctrl+Z)"${hs.future.length ? '' : ' disabled'}>${glyph('redo')}</button>
      <span class="pc-sp"></span>
      <p class="pc-status${cur.err ? ' err' : ''}" id="pc-status" role="status">${h(cur.status)}</p>
      <button class="cs-btn pc-tb" type="button" id="pc-preview" data-action="pc-preview">${glyph('eye')}${SAY.previewAs}</button>
      <button class="cs-btn pc-tb" type="button" id="pc-save" data-action="pc-save">${SAY.save}</button>
      <button class="cs-btn cs-btn-primary pc-tb" type="button" id="pc-publish" data-action="pc-publish">${SAY.publish}</button>
    </header>`;
  }
  function libHTML() {
    const areas = PS().fixedAreas(cur.pageKey);
    const draftHas = !!(T().draft && T().draft.pages && Object.prototype.hasOwnProperty.call(T().draft.pages, cur.pageKey));
    return `<span class="pc-handle" aria-hidden="true"></span>
      <h2 id="pc-lib-h">${SAY.addABlock}</h2>
      <p class="pc-hint">${SAY.addHint}</p>
      ${LIBRARY.map(([g, types]) => `<div class="pc-group"><h3>${g}</h3><ul>${types.map((t) => `<li><button class="pc-lb" type="button" data-action="pc-add" data-type="${t}">${glyph('block')}<span>${BLOCK_NAMES[t]}</span>${glyph('drag')}</button></li>`).join('')}</ul></div>`).join('')}
      ${areas.length ? `<div class="pc-reqbox"><h3>${SAY.required}</h3><p class="pc-hint">${SAY.requiredHint}</p><ul class="pc-req">${areas.map((a) => `<li>${icon('lock')}${h(AREA_NAMES[a] || cur.label)}</li>`).join('')}</ul></div>` : ''}
      <button class="cs-btn pc-revert" type="button" id="pc-revert" data-action="pc-revert"${draftHas ? '' : ' disabled'}>${SAY.revert}</button>`;
  }
  function setHTML() {
    const b = blockOf(cur.selected);
    if (!b) return '<span class="pc-handle" aria-hidden="true"></span>';
    const i = indexOf(b.id);
    const n = cur.doc.blocks.length;
    const nm = nameOfBlock(b);
    const fixed = b.type === 'fixed';
    const st = NS.pageCreator.settings;
    let more = '';
    if (st && typeof st.render === 'function') {
      try {
        more = String(st.render(clone(b), { page: cur.pageKey, doc: clone(cur.doc), t: T() }) || '');
      } catch (e) {
        more = '';
      }
    }
    return `<span class="pc-handle" aria-hidden="true"></span>
      <div class="pc-set-h"><h2 id="pc-set-h">${h(tagOf(b))}</h2><span class="pc-of">${SAY.blockOf(i + 1, n)}</span></div>
      <div class="pc-acts" role="group" aria-labelledby="pc-set-h">
        <button class="cs-btn" type="button" data-action="pc-move-up"${i > 0 ? '' : ' disabled'}>${icon('up')}${SAY.moveUp}</button>
        <button class="cs-btn" type="button" data-action="pc-move-down"${i < n - 1 ? '' : ' disabled'}>${icon('down')}${SAY.moveDown}</button>
        ${fixed ? '' : `<button class="cs-btn pc-sq" type="button" data-action="pc-duplicate" aria-label="${SAY.duplicate} ${h(nm)}">${glyph('copy')}</button><button class="cs-btn cs-btn-danger pc-sq" type="button" data-action="pc-delete" aria-label="Delete ${h(nm)}">${glyph('trash')}</button>`}
      </div>
      ${more}
      ${fixed ? '' : `<div class="pc-set-acts"><button class="cs-btn" type="button" data-action="pc-duplicate">${glyph('copy')}${SAY.duplicate}</button><button class="cs-btn cs-btn-danger" type="button" data-action="pc-delete">${glyph('trash')}${SAY.deleteBlock}</button></div>`}`;
  }
  function frameSrc() {
    const q = `preview19=1&editor=1&as=${encodeURIComponent(cur.as || 'new')}${cur.go ? `&go=${encodeURIComponent(cur.go)}` : ''}`;
    return `${location.pathname}?${q}#${encodeURIComponent(cur.route || '').replace(/%2D/gi, '-')}`;
  }
  function viewHTML(param) {
    if (!W()) return '';
    const c = open(param);
    if (!c) return '<div class="pc"></div>';
    return `<div class="pc${cur.selected ? ' has-sel' : ''}" data-page="${h(cur.key)}">
      ${topHTML()}
      <aside class="pc-lib" aria-labelledby="pc-lib-h">${libHTML()}</aside>
      <main class="pc-cv" id="main" tabindex="-1" aria-label="${h(cur.label)}">
        <div class="pc-frame"><iframe class="pc-canvas" title="${h(cur.label)}" tabindex="-1" inert src="${h(frameSrc())}"></iframe><div class="pc-ov" role="listbox" aria-label="${h(cur.label)}"></div></div>
        <div class="pc-live" id="pc-live" role="status" aria-live="polite"></div>
      </main>
      <aside class="pc-set" aria-labelledby="pc-set-h">${setHTML()}</aside>
      <nav class="pc-bot" aria-label="${SAY.creator}"><button class="cs-btn" type="button" data-action="pc-library">${icon('plus')}${SAY.addBlock}</button><button class="cs-btn" type="button" data-action="pc-preview">${glyph('eye')}${SAY.preview}</button><button class="cs-btn cs-btn-primary" type="button" id="pc-publish-2" data-action="pc-publish">${SAY.publish}</button></nav>
    </div>`;
  }
  const root = () => document.querySelector('#view .pc');
  /** The settings column's picture thumbnails: in the preview (no server) an img gets its blob: source only from hydrate. */
  const showPics = (el) => {
    if (el && NS.pictures && NS.pictures.hydrate) NS.pictures.hydrate(el);
  };
  /** Redraws the columns from the state (the canvas and its frame stay). */
  function paint() {
    const r = root();
    if (!r || !cur) return;
    const had = document.activeElement;
    r.classList.toggle('has-sel', !!cur.selected);
    const set = r.querySelector('.pc-set');
    const typing = had && set && set.contains(had) && had.matches('input, textarea, select');
    if (set && !typing) {
      const fk = had && set.contains(had) ? had.getAttribute('data-action') : '';
      set.innerHTML = setHTML();
      showPics(set);
      if (fk) {
        const again = set.querySelector(`[data-action="${fk}"]:not([disabled])`);
        if (again) again.focus({ preventScroll: true });
      }
    }
    const hs = histOf();
    const u = document.getElementById('pc-undo');
    const d = document.getElementById('pc-redo');
    if (u) u.disabled = !hs.past.length;
    if (d) d.disabled = !hs.future.length;
    const rv = document.getElementById('pc-revert');
    if (rv) rv.disabled = !(T().draft && T().draft.pages && Object.prototype.hasOwnProperty.call(T().draft.pages, cur.pageKey));
    setStatus(cur.status, cur.err);
    paintBoxes();
  }

  /* ---------- the canvas ---------- */
  const frameEl = () => document.querySelector('#view .pc-canvas');
  const win = () => {
    const f = frameEl();
    try {
      return f && f.contentWindow && f.contentWindow.CVPortal ? f.contentWindow : null;
    } catch (e) {
      return null;
    }
  };
  /** The draft document drawn in the canvas: the frame's own workspace copy takes it, then the frame draws again. */
  function refresh() {
    paint();
    const w = win();
    const NSf = w && w.CVPortal;
    if (!NSf || !NSf.state || !NSf.state.ws || !NSf.app) return;
    const t = NSf.state.ws.tenant;
    t.pages = isObj(t.pages) ? t.pages : {};
    t.pages.published = isObj(t.pages.published) ? t.pages.published : {};
    t.pages.published[cur.pageKey] = clone(cur.doc);
    if (cur.pageKey === 'investment' && cur.off) delete t.pages.published['investment:' + cur.off];
    try {
      NSf.app.render();
    } catch (e) {
      /* the frame draws on its next event */
    }
    schedule();
  }
  let raf = 0;
  function schedule() {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      layout();
    });
  }
  let hooked = null;
  /** Watches the frame: every redraw or resize there places the overlay again. */
  function hook() {
    const f = frameEl();
    const w = win();
    if (!f || !w || !w.document || !w.document.body) return;
    if (hooked && hooked.f === f && hooked.d === w.document) return;
    if (hooked) hooked.off();
    const d = w.document;
    const mo = new MutationObserver(schedule);
    mo.observe(d.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden'] });
    let ro = null;
    if (typeof ResizeObserver === 'function') {
      ro = new ResizeObserver(schedule);
      ro.observe(d.documentElement);
    }
    d.addEventListener('load', schedule, true);
    hooked = { f, d, off: () => (mo.disconnect(), ro && ro.disconnect()) };
    // the frame's copy of the workspace was taken from the draft; the page's own document is what the creator holds
    refresh();
  }
  /** The entry's place in the frame's page: { top, left, width, height } in frame pixels, or null when it is not drawn. */
  function placeOf(d, b, i) {
    const view = d.getElementById('view') || d.body;
    if (!view) return null;
    let els = [];
    if (b.type === 'fixed') {
      els = Array.from(view.querySelectorAll(`[data-area="${b.area}"]`)).filter((e) => !e.closest('.ip-block') && !(e.parentElement && e.parentElement.closest(`[data-area="${b.area}"]`)));
    } else {
      const el = view.querySelector(`[data-id="${CSS.escape(b.id)}"]`);
      if (el) els = [el];
      else if (b.type === 'hero' && cur.pageKey === 'home' && cur.doc.blocks.findIndex((x) => x.type === 'hero') === i) {
        const cover = view.querySelector('[data-slot="home-cover"], [data-part="cover"]');
        if (cover) els = [cover];
      }
    }
    // the first drawn piece, with the pieces that follow it without a gap (a layout may draw one area in two places:
    // the box covers the first place only, never the page between them)
    const rects = els
      .map((e) => e.getBoundingClientRect())
      .filter((q) => q.width > 0 && q.height > 0)
      .sort((a, c) => a.top - c.top);
    let r = null;
    rects.forEach((q) => {
      if (!r) r = { top: q.top, left: q.left, right: q.right, bottom: q.bottom };
      else if (q.top <= r.bottom + 40) r = { top: r.top, left: Math.min(r.left, q.left), right: Math.max(r.right, q.right), bottom: Math.max(r.bottom, q.bottom) };
    });
    return r ? { top: r.top, left: r.left, width: r.right - r.left, height: r.bottom - r.top } : null;
  }
  let scale = 1;
  let places = []; // [{ id, top, left, width, height }] in overlay pixels, doc order
  function layout() {
    const r = root();
    const f = frameEl();
    if (!r || !f || !cur) return;
    const box = f.parentElement;
    const cv = r.querySelector('.pc-cv');
    const phone = phoneView();
    const cs = getComputedStyle(cv);
    const avail = cv.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const fw = phone ? Math.max(320, Math.round(avail)) : cur.width === 'phone' ? 390 : 1280;
    scale = Math.min(1, avail / fw) || 1;
    if (f.style.width !== fw + 'px') f.style.width = fw + 'px';
    f.style.transform = scale === 1 ? 'none' : `scale(${scale})`;
    const w = win();
    const d = w && w.document && w.document.body ? w.document : null;
    let fh = parseFloat(f.style.height) || 900;
    if (d && d.documentElement) {
      // measured at a fixed height first: a page drawn in viewport units grows with its frame, and a page that got shorter
      // only shows it below the frame's own height
      f.style.height = '900px';
      fh = Math.max(900, d.documentElement.scrollHeight);
      f.style.height = fh + 'px';
    }
    box.style.width = fw * scale + 'px';
    box.style.height = fh * scale + 'px';
    places = [];
    if (d) {
      let prev = 0;
      cur.doc.blocks.forEach((b, i) => {
        const p = placeOf(d, b, i);
        const q = p ? { top: p.top * scale, left: p.left * scale, width: p.width * scale, height: p.height * scale, drawn: true } : { top: prev, left: 0, width: fw * scale, height: 24, drawn: false };
        q.id = b.id;
        q.i = i;
        places.push(q);
        prev = p ? q.top + q.height : prev + 24;
      });
      // an area drawn inside another one (a layout may set the account inside the Portfolio): its name goes to its foot
      places.forEach((q) => (q.inner = places.some((o) => o !== q && o.drawn && q.drawn && o.top <= q.top + 1 && o.left <= q.left + 1 && o.top + o.height >= q.top + q.height - 1 && o.left + o.width >= q.left + q.width - 1 && o.width * o.height > q.width * q.height)));
    }
    paintBoxes();
  }
  function paintBoxes() {
    const r = root();
    if (!r || !cur) return;
    const ov = r.querySelector('.pc-ov');
    if (!ov) return;
    const had = document.activeElement;
    const focusId = had && had.classList && had.classList.contains('pc-blk') ? had.getAttribute('data-block-id') : '';
    const old = {};
    ov.querySelectorAll('.pc-blk').forEach((e) => (old[e.getAttribute('data-block-id')] = e));
    const n = cur.doc.blocks.length;
    let at = null;
    let prevEl = null;
    cur.doc.blocks.forEach((b, i) => {
      const p = places.find((x) => x.id === b.id);
      let el = old[b.id];
      delete old[b.id];
      if (!el) {
        el = document.createElement('div');
        el.className = 'pc-blk';
        el.setAttribute('role', 'option');
        el.setAttribute('tabindex', '0');
        el.setAttribute('data-block-id', b.id);
        el.setAttribute('data-action', 'pc-select');
        const tag = document.createElement('span');
        tag.className = 'pc-tag';
        el.appendChild(tag);
      }
      const fixed = b.type === 'fixed';
      el.classList.toggle('fixed', fixed);
      el.classList.toggle('sel', b.id === cur.selected);
      el.classList.toggle('lifted', !!cur.lifted && cur.lifted.id === b.id);
      el.classList.toggle('undrawn', !!p && !p.drawn);
      el.classList.toggle('inner', !!p && !!p.inner);
      el.setAttribute('aria-selected', String(b.id === cur.selected));
      el.setAttribute('aria-label', `${tagOf(b)}, ${SAY.blockOf(i + 1, n)}`);
      const tag = el.querySelector('.pc-tag');
      const want = (fixed ? icon('lock') : '') + h(tagOf(b));
      if (tag.innerHTML !== want) tag.innerHTML = want;
      if (p) {
        el.style.top = p.top + 'px';
        el.style.left = p.left + 'px';
        el.style.width = p.width + 'px';
        el.style.height = p.height + 'px';
        el.hidden = false;
      } else el.hidden = true;
      const want2 = prevEl ? prevEl.nextElementSibling : ov.firstElementChild;
      if (want2 !== el) {
        if (prevEl) prevEl.after(el);
        else ov.prepend(el);
      }
      prevEl = el;
      if (b.id === cur.selected) at = { b, i, p };
    });
    Object.keys(old).forEach((k) => old[k].remove());
    // the floating toolbar of the selected entry: above it, below when there is no room above
    let bar = ov.querySelector('.pc-bar');
    if (!at || !at.p) {
      if (bar) bar.remove();
    } else {
      const fixed = at.b.type === 'fixed';
      const nm = nameOfBlock(at.b);
      const html = `<button class="pc-grip" type="button" data-action="pc-grip" aria-label="Drag ${h(nm)} to move it; or use ${SAY.moveUp} and ${SAY.moveDown}">${glyph('drag')}</button><span class="pc-nm">${h(nm)}</span><button type="button" data-action="pc-move-up" aria-label="${SAY.moveUp}"${at.i > 0 ? '' : ' disabled'}>${icon('up')}</button><button type="button" data-action="pc-move-down" aria-label="${SAY.moveDown}"${at.i < n - 1 ? '' : ' disabled'}>${icon('down')}</button>${fixed ? '' : `<button type="button" data-action="pc-duplicate" aria-label="${SAY.duplicate} ${h(nm)}">${glyph('copy')}</button><button type="button" data-action="pc-delete" aria-label="Delete ${h(nm)}">${glyph('trash')}</button>`}`;
      if (!bar) {
        bar = document.createElement('div');
        bar.className = 'pc-bar';
        bar.setAttribute('role', 'toolbar');
      }
      bar.setAttribute('aria-label', tagOf(at.b));
      if (bar.getAttribute('data-for') !== `${at.b.id}|${at.i}|${n}`) {
        const fk = bar.contains(document.activeElement) ? document.activeElement.getAttribute('data-action') : '';
        bar.innerHTML = html;
        bar.setAttribute('data-for', `${at.b.id}|${at.i}|${n}`);
        if (fk) {
          const again = bar.querySelector(`[data-action="${fk}"]:not([disabled])`);
          if (again) again.focus({ preventScroll: true });
        }
      }
      if (bar.parentElement !== ov) ov.appendChild(bar);
      const bw = bar.offsetWidth || 300;
      const bh = bar.offsetHeight || 48;
      const ow = ov.clientWidth;
      const gap = 6;
      let top = at.p.top - bh - gap;
      if (top < 0) top = at.p.top + at.p.height + gap;
      bar.style.top = top + 'px';
      bar.style.left = Math.max(0, Math.min(at.p.left + at.p.width - bw, ow - bw)) + 'px';
    }
    if (focusId && document.activeElement !== had) {
      const f = ov.querySelector(`.pc-blk[data-block-id="${CSS.escape(focusId)}"]`);
      if (f) f.focus({ preventScroll: true });
    }
  }

  /* ---------- dragging (pointer; Move up / Move down and choosing a library block are the single-pointer ways) ---------- */
  let drag = null; // { kind: 'lib' | 'block', type, id, x, y, on, el }
  let swallow = false;
  /**
   * The place a drop at (clientX, clientY) goes to: { index, y, left, width } (overlay pixels). A sponsor block is drawn
   * right after the block before it in the page's order (layouts.js blockSlots), while a layout draws its fixed areas
   * where it sets them (side by side in some), so the only places offered are those a block is drawn at: at the foot of
   * any drawn block (after it) and at the top of a drawn sponsor block (before it). The nearest to the pointer wins,
   * the column under the pointer first.
   */
  function gapAt(clientX, clientY) {
    const r = root();
    const ov = r && r.querySelector('.pc-ov');
    if (!ov) return null;
    const o = ov.getBoundingClientRect();
    const x = clientX - o.left;
    const y = clientY - o.top;
    const gaps = [];
    places.forEach((p) => {
      if (!p.drawn || (drag && p.id === drag.id)) return;
      const b = cur.doc.blocks[p.i];
      if (b && b.type !== 'fixed') gaps.push({ index: p.i, y: p.top, left: p.left, width: p.width });
      gaps.push({ index: p.i + 1, y: p.top + p.height, left: p.left, width: p.width });
    });
    if (!gaps.length) return { index: cur.doc.blocks.length, y: 0, left: 0, width: ov.clientWidth };
    const away = (g) => Math.abs(y - g.y) + Math.max(0, g.left - x, x - (g.left + g.width)) * 4;
    return gaps.reduce((best, g) => (away(g) < away(best) ? g : best));
  }
  function showDrop(g, label) {
    const r = root();
    const ov = r && r.querySelector('.pc-ov');
    if (!ov) return;
    let el = ov.querySelector('.pc-drop');
    if (!g) {
      if (el) el.remove();
      return;
    }
    if (!el) {
      el = document.createElement('p');
      el.className = 'pc-drop';
      el.setAttribute('role', 'status');
      ov.appendChild(el);
    }
    if (el.textContent !== label) el.textContent = label;
    el.style.top = Math.max(0, g.y) + 'px';
    el.style.left = g.left + 'px';
    el.style.width = g.width + 'px';
  }
  function overCanvas(x, y) {
    const cv = root() && root().querySelector('.pc-cv');
    if (!cv) return false;
    const r = cv.getBoundingClientRect();
    return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  }
  function onDown(e) {
    if (!cur || e.button !== 0 || !e.isPrimary) return;
    const t = e.target;
    if (!t || !t.closest || !t.closest('#view .pc')) return;
    const lb = t.closest('.pc-lb');
    const grip = t.closest('.pc-grip');
    const blk = t.closest('.pc-blk');
    if (lb) drag = { kind: 'lib', type: lb.getAttribute('data-type'), x: e.clientX, y: e.clientY, on: false, el: lb };
    else if (grip && cur.selected) drag = { kind: 'block', id: cur.selected, x: e.clientX, y: e.clientY, on: false, el: grip };
    else if (blk) drag = { kind: 'block', id: blk.getAttribute('data-block-id'), x: e.clientX, y: e.clientY, on: false, el: blk };
    else return;
    try {
      drag.el.setPointerCapture(e.pointerId);
    } catch (x) {
      /* capture is a help, not a need */
    }
  }
  function onMove(e) {
    if (!drag) return;
    if (!drag.on) {
      if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) < 6) return;
      drag.on = true;
      if (drag.kind === 'block') {
        cur.selected = drag.id;
        cur.lifted = { id: drag.id, doc: clone(cur.doc), n: histOf().past.length, pointer: true };
        paint();
      }
      drag.el.setAttribute('aria-grabbed', 'true');
    }
    e.preventDefault();
    const cv = root().querySelector('.pc-cv');
    const cr = cv.getBoundingClientRect();
    if (e.clientY < cr.top + 40) cv.scrollTop -= 12;
    else if (e.clientY > cr.bottom - 40) cv.scrollTop += 12;
    if (!overCanvas(e.clientX, e.clientY)) return showDrop(null);
    const name = drag.kind === 'lib' ? BLOCK_NAMES[drag.type] : nameOf(drag.id);
    showDrop(gapAt(e.clientX, e.clientY), SAY.release(name));
  }
  function onUp(e) {
    if (!drag) return;
    const d = drag;
    drag = null;
    if (d.el) d.el.removeAttribute('aria-grabbed');
    if (!d.on) return;
    swallow = true;
    setTimeout(() => (swallow = false), 0);
    showDrop(null);
    const g = overCanvas(e.clientX, e.clientY) ? gapAt(e.clientX, e.clientY) : null;
    if (d.kind === 'block') cur.lifted = null;
    if (!g) return paintBoxes();
    if (d.kind === 'lib') {
      insertAt(d.type, g.index);
      return;
    }
    const from = indexOf(d.id);
    let to = g.index;
    if (to > from) to -= 1;
    if (!moveTo(d.id, to)) paintBoxes();
  }

  /* ---------- the keyboard ---------- */
  function boxes() {
    const r = root();
    return r ? Array.from(r.querySelectorAll('.pc-ov .pc-blk:not([hidden])')) : [];
  }
  function onKey(e) {
    if (!cur || !root()) return;
    const dlg = document.getElementById('dlg');
    if (dlg && dlg.open) return;
    if (NS.preview19 && NS.preview19.active && NS.preview19.active()) return;
    const t = e.target;
    const mod = e.ctrlKey || e.metaKey;
    if (mod && !e.altKey && (e.key === 'z' || e.key === 'Z')) {
      if (t && t.closest && t.closest('input, textarea, select, [contenteditable="true"]')) return;
      e.preventDefault();
      if (e.shiftKey) redo();
      else undo();
      return;
    }
    const blk = t && t.closest && t.closest('#view .pc-blk');
    if (!blk) return;
    const id = blk.getAttribute('data-block-id');
    if (e.key === 'Enter') {
      e.preventDefault();
      select(id);
    } else if (e.key === ' ' || e.key === 'Spacebar') {
      e.preventDefault();
      if (cur.lifted) return drop();
      if (cur.selected !== id) select(id);
      lift(id);
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const delta = e.key === 'ArrowDown' ? 1 : -1;
      if (cur.lifted && cur.lifted.id === id) {
        moveTo(id, indexOf(id) + delta);
        return;
      }
      const list = boxes();
      const k = list.indexOf(blk);
      const next = list[k + delta];
      if (next) next.focus();
    } else if (e.key === 'Escape' && cur.lifted) {
      e.preventDefault();
      cancelLift();
    }
  }
  function onUnload(e) {
    if (cur && cur.unsaved && root()) {
      e.preventDefault();
      e.returnValue = '';
    }
  }
  document.addEventListener('pointerdown', onDown);
  document.addEventListener('pointermove', onMove);
  document.addEventListener('pointerup', onUp);
  document.addEventListener('pointercancel', () => {
    if (drag && drag.kind === 'block') cur.lifted = null;
    drag = null;
    showDrop(null);
  });
  document.addEventListener(
    'click',
    (e) => {
      if (swallow && e.target && e.target.closest && e.target.closest('#view .pc')) {
        e.stopPropagation();
        e.preventDefault();
        swallow = false;
      }
    },
    true
  );
  document.addEventListener('keydown', onKey);
  // a block taking focus shows its top (its name) below the top bar and above the sheet, never hidden by them
  document.addEventListener('focusin', (e) => {
    const b = e.target && e.target.closest && e.target.closest('#view .pc-blk');
    const cv = b && b.closest('.pc-cv');
    if (!cv) return;
    const c = cv.getBoundingClientRect();
    const r = b.getBoundingClientRect();
    const sheet = phoneView() ? root().querySelector('.pc-set') : null;
    const sr = sheet && sheet.getClientRects().length ? sheet.getBoundingClientRect() : null;
    const bottom = Math.min(c.bottom, sr ? sr.top : c.bottom);
    if (r.top >= c.top + 8 && r.top + Math.min(r.height, 48) <= bottom - 8) return;
    cv.scrollTop += r.top - c.top - 48;
  });
  window.addEventListener('beforeunload', onUnload);
  window.addEventListener('resize', () => root() && schedule());

  /* ---------- leaving ---------- */
  let leaveTo = '';
  function leave(to) {
    if (cur && cur.unsaved) {
      leaveTo = to;
      U.dialog(`<div class="dlg-head"><div><h2>${SAY.leaveAsk}</h2></div><button class="icon-btn" type="button" data-action="close-dialog" aria-label="Close">${U.icon('close')}</button></div>
        <div class="dlg-body"><div class="cs-row cs-row-end"><button class="cs-btn cs-btn-danger" type="button" data-action="pc-leave-yes">${SAY.leaveYes}</button><button class="cs-btn" type="button" data-action="close-dialog" autofocus>${SAY.leaveNo}</button></div></div>`, 'dlg-es');
      return false;
    }
    go(to);
    return true;
  }
  function go(to) {
    if (to === 'console-brand' && NS.studio) S().studioSection = 'pages';
    location.hash = to;
  }

  /* ---------- the view ---------- */
  NS.views['console-page'] = {
    mode: 'console',
    render: (param) => viewHTML(String(param || '')),
    after: (param) => {
      if (!cur || cur.key !== String(param || '')) {
        if (W()) NS.app.go('console-page-home');
        return;
      }
      const f = frameEl();
      if (f && !f.__pc) {
        f.__pc = true;
        f.addEventListener('load', () => {
          hooked = null;
          let n = 0;
          const wait = () => {
            const w = win();
            if (w && w.CVPortal.state && w.CVPortal.state.ws && w.document.getElementById('view') && w.document.getElementById('view').children.length) return hook();
            if (++n < 200) setTimeout(wait, 50);
          };
          wait();
        });
      }
      if (win() && win().document.readyState === 'complete') hook();
      paint();
      schedule();
    }
  };

  /* ---------- actions ---------- */
  const A = NS.actions;
  const C = NS.changes;
  A['pc-select'] = (el) => select(el.getAttribute('data-block-id'));
  A['pc-grip'] = () => {};
  A['pc-add'] = (el) => {
    add(el.getAttribute('data-type'));
    const r = root();
    if (r) r.classList.remove('lib-open');
  };
  A['pc-move-up'] = () => cur && cur.selected && move(cur.selected, -1);
  A['pc-move-down'] = () => cur && cur.selected && move(cur.selected, 1);
  A['pc-duplicate'] = () => cur && cur.selected && duplicate(cur.selected);
  A['pc-delete'] = () => cur && cur.selected && remove(cur.selected);
  A['pc-undo'] = (el, e) => {
    if (e && e.preventDefault) e.preventDefault();
    undo();
  };
  A['pc-redo'] = () => redo();
  A['pc-width'] = (el) => {
    if (!cur) return;
    cur.width = el.getAttribute('data-width') === 'phone' ? 'phone' : 'desktop';
    document.querySelectorAll('#view .pc-width button').forEach((b) => b.setAttribute('aria-pressed', String(b.getAttribute('data-width') === cur.width)));
    schedule();
  };
  A['pc-library'] = () => {
    const r = root();
    if (r) r.classList.toggle('lib-open');
  };
  A['pc-save'] = () => {
    if (!cur) return;
    if (save()) NS.app.save(true);
  };
  A['pc-publish'] = () => {
    if (!cur) return;
    if (cur.unsaved && !save()) return;
    const r = NS.studio.draft.publish();
    if (!r || r.ok !== true) return setStatus(SAY.blocked(r ? r.n : 1), true);
    setStatus(SAY.saved(NS.studio.draft.count()), false);
    paint();
  };
  A['pc-preview'] = () => {
    if (!cur || !NS.preview19 || !NS.preview19.open) return;
    NS.preview19.open({ investorId: cur.as, route: cur.go ? 'activate' : cur.route || 'overview', from: 'editor' });
  };
  A['pc-revert'] = () => {
    if (!cur) return;
    U.dialog(`<div class="dlg-head"><div><h2>${h(SAY.revertAsk(cur.label))}</h2></div><button class="icon-btn" type="button" data-action="close-dialog" aria-label="Close">${U.icon('close')}</button></div>
      <div class="dlg-body"><div class="cs-row cs-row-end"><button class="cs-btn cs-btn-danger" type="button" data-action="pc-revert-yes">${h(SAY.revertYes(cur.label))}</button><button class="cs-btn" type="button" data-action="close-dialog" autofocus>${SAY.revertNo}</button></div></div>`, 'dlg-es');
  };
  A['pc-revert-yes'] = () => {
    U.closeDialog();
    if (!cur) return;
    const t = T();
    const hs = histOf();
    hs.past.push(clone(cur.doc));
    while (hs.past.length > STEPS) hs.past.shift();
    hs.future = [];
    if (t.draft && t.draft.pages) {
      delete t.draft.pages[cur.pageKey];
      if (!Object.keys(t.draft.pages).length) delete t.draft.pages;
      if (!NS.studio.draft.count()) delete t.draft;
    }
    try {
      NS.app.save(true);
      cur.unsaved = false;
      const n = NS.studio.draft.count();
      setStatus(n ? SAY.saved(n) : '', false);
    } catch (e) {
      cur.unsaved = true;
      setStatus(SAY.failed, true);
    }
    cur.doc = docFor(cur.pageKey);
    if (cur.selected && indexOf(cur.selected) < 0) cur.selected = cur.doc.blocks[0] ? cur.doc.blocks[0].id : '';
    refresh();
  };
  A['pc-back'] = (el, e) => {
    if (e && e.preventDefault) e.preventDefault();
    leave('console-brand');
  };
  A['pc-leave-yes'] = () => {
    U.closeDialog();
    if (cur) cur.unsaved = false;
    go(leaveTo || 'console-brand');
  };
  C['pc-page'] = (el) => {
    const v = el.value;
    if (cur) el.value = cur.key;
    if (v === 'add') return leave('console-brand');
    leave('console-page-' + v);
  };
})(window.CVPortal);
