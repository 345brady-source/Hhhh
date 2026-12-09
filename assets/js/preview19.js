/*
 * Phase 19 contract header (plan 19-05). Body built by plan 19-15.
 * The lines below are 19-05-PLAN.md's interfaces block, word for word; the plan named builds the body under them.
 *
 * Module contract:
 * preview19.js (19-15): NS.preview19 = { open({ investorId | 'new', route, from: 'studio' | 'editor' }), close(), active() -> bool }; Preview › Across the portal panel
 */
/*
 * "See it across the portal" and Preview as an investor (plan 19-15; BR-22, BR-14; 19-UI-SPEC §8, §13.2, §14).
 *
 * Two halves, one file:
 *  - The preview page. A page opened with ?preview19=1&as=<investorId | new>[&go=activate][&thumb=1]#<route> is a preview:
 *    before the app boots it takes the workspace of the page that framed it (same origin) as a copy, applies tenant.draft
 *    to the copy (fields by dot path, pages, custom pages, template, offering pictures), shows it as the chosen investor
 *    (or as a visitor not signed in, on the sign-in page) and refuses every write: the workspace save, browser storage,
 *    the file store and, on a served page, every call to the server that is not a read. Nothing done in a preview reaches
 *    the stored workspace or the published portal (T-19-38). thumb=1: a thumbnail; nothing in it takes focus or a pointer.
 *  - The Brand Studio. Preview › Across the portal (NS.studio.panel('preview', 'across')): a live thumbnail of every
 *    investor-facing surface with the draft applied, each with Open; NS.preview19.open shows one full size, under the bar
 *    "Preview of your unpublished changes" and a back link ("Brand Studio" from the studio, "Back to the page creator" from
 *    the page creator), in a layer over the console, which stays as it was underneath.
 * The managed edition never loads this file (BR-01). The studio and its Preview section are OWNER_ONLY (T-19-39).
 */
(function (NS) {
  'use strict';
  if (!NS) return;
  NS.preview19 = NS.preview19 || {};
  const E = NS.EDITION || {};
  if (!E.diy) return;

  const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
  const own = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);
  const esc = (s) => (NS.ui && NS.ui.h ? NS.ui.h(s) : String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]));
  // 19-UI-SPEC §14, word for word
  const SAY = {
    bar: 'Preview of your unpublished changes',
    backEditor: 'Back to the page creator',
    backStudio: 'Brand Studio',
    title: 'See it across the portal',
    sub: 'Your unpublished theme on every investor-facing page',
    open: 'Open'
  };

  /** The tenant of ws with its draft applied, as Publish would apply it (studio.js publish), and no draft left. */
  function applyDraft(ws) {
    const t = ws.tenant;
    const d = t && t.draft && typeof t.draft === 'object' ? t.draft : null;
    if (t) delete t.draft;
    if (!d) return ws;
    const setPath = NS.app && NS.app.setPath;
    Object.keys(d.fields || {}).forEach((p) => setPath(t, p, clone(d.fields[p])));
    if (d.pages || own(d, 'custom') || own(d, 'template')) {
      t.pages = t.pages && typeof t.pages === 'object' ? t.pages : {};
      if (d.pages) t.pages.published = Object.assign({}, t.pages.published && typeof t.pages.published === 'object' ? t.pages.published : {}, clone(d.pages));
      if (own(d, 'custom')) t.pages.custom = clone(d.custom);
      if (own(d, 'template')) t.pages.template = d.template;
    }
    Object.keys(d.offerings || {}).forEach((id) => {
      const o = (ws.offerings || []).find((x) => x && x.id === id);
      const v = d.offerings[id] || {};
      if (!o) return;
      if (own(v, 'pictures')) o.pictures = clone(v.pictures);
      if (own(v, 'gallery')) o.gallery = v.gallery;
    });
    return ws;
  }

  /* =====================================================================================================================
   * The preview page
   * ===================================================================================================================== */
  let Q = null;
  try {
    Q = new URLSearchParams(location.search);
  } catch (e) {
    Q = null;
  }
  const IN = !!Q && Q.get('preview19') === '1';

  if (IN) {
    const AS = Q.get('as') || 'new';
    const THUMB = Q.get('thumb') === '1';
    const GO = Q.get('go') || '';
    const app = NS.app;
    const state = app.state;
    const refuse = () => Promise.reject(Object.assign(new Error('This is a preview. Nothing is saved.'), { status: 0, code: 'preview' }));

    // The demo's own controls are the console's, not the investor's.
    app.config.demo = false;
    // The person seen: the chosen investor, or a visitor not signed in (the sign-in page).
    Object.defineProperty(state, 'role', { configurable: true, get: () => 'investor', set: () => {} });
    Object.defineProperty(state, 'viewer', { configurable: true, get: () => (AS === 'new' ? null : AS), set: () => {} });
    Object.defineProperty(state, 'co', { configurable: true, get: () => false, set: () => {} });

    // The workspace: a copy of the framing page's (the sponsor's, in memory, draft included), with the draft applied.
    let held = null;
    const load0 = NS.workspace.load;
    function previewWs(id) {
      if (held) return held;
      let src = null;
      try {
        const P = window.parent !== window ? window.parent.CVPortal : null;
        src = P && P.state && P.state.ws ? P.state.ws : null;
      } catch (e) {
        src = null;
      }
      const w = src ? clone(src) : clone(load0(id));
      if (!w) return null;
      held = NS.ops && NS.ops.ensure ? NS.ops.ensure(applyDraft(w)) : applyDraft(w);
      return held;
    }
    NS.workspace.load = (id) => previewWs(id);

    // Every write is refused, and changes nothing (scoped to this window, only in a preview).
    NS.workspace.save = () => {
      if (NS.clearCaches) NS.clearCaches();
    };
    NS.store.set = () => true;
    NS.store.del = () => {};
    if (NS.session) {
      NS.session.save = () => Promise.resolve();
      const api = NS.session.api;
      NS.session.api = (method, p, body) => (String(method || 'GET').toUpperCase() === 'GET' ? api(method, p, body) : refuse());
      if (NS.session.files) ['put', 'del'].forEach((k) => typeof NS.session.files[k] === 'function' && (NS.session.files[k] = refuse));
    }
    const guardFiles = () => {
      const f = NS.ops && NS.ops.files;
      if (f && !f.__pv19) {
        ['put', 'del'].forEach((k) => typeof f[k] === 'function' && (f[k] = refuse));
        f.__pv19 = true;
      }
    };
    guardFiles();
    // A served sign-in page ends a session still open (portal.js 'sign-in' after): a preview never does.
    const si = NS.views && NS.views['sign-in'];
    if (si && typeof si.after === 'function' && NS.session) {
      const after = si.after;
      si.after = function () {
        const person = NS.session.person;
        NS.session.person = () => null;
        try {
          return after.apply(this, arguments);
        } finally {
          NS.session.person = person;
        }
      };
    }

    const ready = () => {
      guardFiles();
      if (THUMB) {
        document.documentElement.style.overflow = 'hidden';
        if (document.body) document.body.inert = true;
      }
      if (GO !== 'activate' || AS === 'new') return;
      // Account activation: the chosen investor's activation, as their invitation opens it (onboarding.js).
      let n = 0;
      const tick = () => {
        if (state.ws && NS.startOnboarding) return NS.startOnboarding(AS);
        if (++n < 200) setTimeout(tick, 50);
      };
      tick();
    };
    // After app.js's boot (registered first), on the same event.
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(ready, 0));
    else setTimeout(ready, 0);

    NS.preview19 = Object.assign(NS.preview19, { open: () => {}, close: () => {}, active: () => true });
    return;
  }

  /* =====================================================================================================================
   * The Brand Studio: Preview as an investor and Preview › Across the portal
   * ===================================================================================================================== */
  const S = () => NS.state;
  const W = () => (NS.state && NS.state.ws) || null;
  const page = () => location.pathname;
  /** The address of a preview: this same page with the preview parameters. */
  function srcOf(as, route, o) {
    o = o || {};
    const q = `preview19=1&as=${encodeURIComponent(as || 'new')}${o.go ? `&go=${encodeURIComponent(o.go)}` : ''}${o.thumb ? '&thumb=1' : ''}`;
    return `${page()}?${q}#${encodeURIComponent(route || '').replace(/%2D/gi, '-')}`;
  }
  /** The investor Preview as names: the chosen one, else the first activated, else the first. */
  function chosen() {
    const ws = W();
    const list = (ws && ws.investors) || [];
    const id = S().ui && S().ui.previewAs;
    if (id === 'new') return 'new';
    if (id && list.some((i) => i.id === id)) return id;
    const i = list.find((x) => x && x.onboarding && x.onboarding.status === 'complete') || list[0];
    return i ? i.id : 'new';
  }

  /* ---------- the Invitation email, as the draft will send it ---------- */
  let mail = { key: '', url: '', html: '', busy: '' };
  function dataUrl(blob) {
    return new Promise((ok) => {
      const r = new FileReader();
      r.onload = () => ok(String(r.result || ''));
      r.onerror = () => ok('');
      r.readAsDataURL(blob);
    });
  }
  /** The picture's bytes as a data: URL (the file store in the browser preview; the firm's picture URL when served). */
  async function pictureData(id) {
    try {
      let blob = null;
      if (NS.session && NS.session.on) {
        const r = await fetch(`/v1/workspace/pictures/${encodeURIComponent(id)}`, { credentials: 'same-origin' });
        blob = r.ok ? await r.blob() : null;
      } else if (NS.ops && NS.ops.files && NS.ops.files.get) blob = await NS.ops.files.get(id);
      return blob ? await dataUrl(blob) : '';
    } catch (e) {
      return '';
    }
  }
  /** emails.js's invitation for the draft firm, to the investor chosen (opts.preview: no request, no inline part). */
  function mailData() {
    const EM = NS.emails;
    if (!EM || !EM.KINDS || !EM.KINDS.invitation || !NS.studio || !NS.studio.draft) return null;
    const firm = EM.firmFromTenant(NS.studio.draft.applied());
    const d = EM.KINDS.invitation.sample('new-account');
    d.firm = firm;
    const ws = W();
    const id = chosen();
    const inv = ws && ws.investors.find((i) => i.id === id);
    if (inv) d.investor = { id: inv.id, contact: inv.contact, title: inv.title, type: inv.type, email: inv.email };
    return d;
  }
  async function makeMail(key, d) {
    if (d.firm.header && d.firm.header.id) d.firm.header.src = await pictureData(d.firm.header.id);
    const html = NS.emails.render('invitation', d, { preview: true }).html;
    if (mail.busy !== key) return;
    if (mail.url) URL.revokeObjectURL(mail.url);
    mail = { key, url: URL.createObjectURL(new Blob([html], { type: 'text/html' })), html, busy: '' };
    fill();
  }
  /** Gives the email frames their address once the email is made (made again only when the draft firm or investor changes). */
  function fill() {
    const d = mailData();
    if (!d) return;
    const key = JSON.stringify(d);
    if (mail.key === key && mail.url) {
      document.querySelectorAll('iframe[data-pv19-mail]').forEach((f) => f.getAttribute('src') !== mail.url && f.setAttribute('src', mail.url));
      return;
    }
    if (mail.busy === key) return;
    mail.busy = key;
    makeMail(key, d);
  }

  /* ---------- the surfaces ---------- */
  /** Every investor-facing surface: { key, name, as, route, go, mail }. */
  function surfaces() {
    const ws = W();
    if (!ws) return [];
    const as = chosen();
    const t = NS.studio && NS.studio.draft ? NS.studio.draft.applied() : ws.tenant;
    const v = as !== 'new' && NS.investorView ? NS.investorView(ws, as) : null;
    const out = [{ key: 'sign-in', name: 'Sign-in', as: 'new', route: 'sign-in' }, { key: 'home', name: 'Home', as, route: 'overview' }];
    ((v && v.positions) || []).forEach((p) => out.push({ key: 'offering-' + p.offering.id, name: p.offering.name, as, route: 'investment-' + p.offering.id }));
    out.push({ key: 'documents', name: 'Documents', as, route: 'documents' }, { key: 'distributions', name: 'Distributions', as, route: 'distributions' });
    if (NS.views.messages) out.push({ key: 'messages', name: 'Messages', as, route: 'messages' });
    out.push({ key: 'account', name: 'Account and security', as, route: 'account' }, { key: 'email', name: 'Invitation email', mail: true });
    // the signer view of a signature waiting: the chosen investor's, else the first investor's with one
    const ids = [as].concat(ws.investors.map((i) => i.id).filter((id) => id !== as));
    for (const id of ids) {
      const due = id !== 'new' && NS.esign && NS.esign.pendingFor ? NS.esign.pendingFor(ws, id) : [];
      if (due && due.length) {
        out.push({ key: 'esign', name: 'E-sign signer view', as: id, route: 'sign-' + due[0].id });
        break;
      }
    }
    if (NS.views.updates) out.push({ key: 'updates', name: 'Updates', as, route: 'updates' });
    if (NS.views.room) out.push({ key: 'room', name: 'Data room', as: 'new', route: 'room' });
    const pending = ws.investors.find((i) => i && i.onboarding && i.onboarding.status !== 'complete');
    if (pending) out.push({ key: 'activation', name: 'Account activation', as: pending.id, route: '', go: 'activate' });
    const pg = t.pages && typeof t.pages === 'object' ? t.pages : {};
    const pub = pg.published && typeof pg.published === 'object' ? pg.published : {};
    (Array.isArray(pg.custom) ? pg.custom : []).forEach((c) => {
      if (c && typeof c.slug === 'string' && typeof c.name === 'string' && pub['custom:' + c.slug]) out.push({ key: 'custom-' + c.slug, name: c.name.trim(), as, route: 'p-' + c.slug });
    });
    return out;
  }
  const bySurface = (key) => surfaces().find((x) => x.key === key) || null;

  /*
   * A preview frame's address. The browser preview frames the page by its address (frame-src 'self'). A served page may
   * not be framed (frame-ancestors 'none', phase 15 SE-09): there the frame is an empty same-origin document into which the
   * page's own HTML is written (mount), so it runs under this page's own policy and the policy stays as it is.
   * The tiles of "See it across the portal" load a few at a time (TILE_LIMIT), served or not: each tile is a whole page
   * (about 100 scripts and 25 stylesheets), and a dozen loading at once pass the browser's limit on requests in flight
   * (Chromium refuses the rest with net::ERR_INSUFFICIENT_RESOURCES and those pages break). A tile starts once it is in
   * view, in the order the tiles are shown; the next starts when one has loaded or failed (or after TILE_WAIT, so one
   * frame that never answers cannot hold the rest). The full-size preview's frame loads at once.
   */
  const served = () => !!(NS.session && NS.session.on);
  const frameSrc = (url, tile) => (served() || tile ? ` data-pv19-src="${esc(url)}"` : ` src="${esc(url)}"`);
  let pageHTML = null;
  const htmlOf = () => pageHTML || (pageHTML = fetch(page(), { credentials: 'same-origin' }).then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status))))).catch((e) => ((pageHTML = null), Promise.reject(e))));
  /** Loads frame f (served: the page's HTML written into it; else its address set); done() once it has loaded or failed. */
  function mount(f, done) {
    done = done || (() => {});
    if (!f || f.__pv19 || !f.isConnected) return done();
    f.__pv19 = true;
    const url = f.getAttribute('data-pv19-src');
    let over = false;
    let wait = 0;
    const end = () => {
      if (over) return;
      over = true;
      clearTimeout(wait);
      f.removeEventListener('load', end);
      f.removeEventListener('error', end);
      done();
    };
    wait = setTimeout(end, TILE_WAIT);
    f.addEventListener('load', end);
    f.addEventListener('error', end);
    if (!served()) return f.setAttribute('src', url);
    htmlOf().then(
      (html) => {
        const w = f.contentWindow;
        if (!w || !f.isConnected) return end();
        const d = w.document;
        d.open();
        w.history.replaceState(null, '', url);
        d.write(html);
        d.close();
      },
      () => ((f.__pv19 = false), end())
    );
  }
  const TILE_LIMIT = 2;
  const TILE_WAIT = 20000;
  const loading = new Set(); // tile frames loading now
  const waiting = new Set(); // tile frames in view, waiting for their turn
  let io = null;
  /** Starts the waiting tiles, first shown first, while fewer than TILE_LIMIT are loading. */
  function pump() {
    loading.forEach((f) => !f.isConnected && loading.delete(f));
    waiting.forEach((f) => (!f.isConnected || f.__pv19) && waiting.delete(f));
    while (loading.size < TILE_LIMIT && waiting.size) {
      const f = Array.from(waiting).reduce((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_PRECEDING ? b : a));
      waiting.delete(f);
      if (io) io.unobserve(f);
      loading.add(f);
      mount(f, () => {
        loading.delete(f);
        pump();
      });
    }
  }
  /** Each tile frame starts loading once it is in view, a few at a time (pump); the layer's frame at once. */
  function mountAll() {
    const list = Array.from(document.querySelectorAll('iframe[data-pv19-src]')).filter((f) => !f.__pv19);
    if (!list.length) return;
    list.filter((f) => f.closest('.pv19-layer')).forEach((f) => mount(f));
    const tiles = list.filter((f) => !f.closest('.pv19-layer'));
    if (!tiles.length) return;
    if (typeof IntersectionObserver !== 'function') {
      tiles.forEach((f) => waiting.add(f));
      return pump();
    }
    if (!io)
      io = new IntersectionObserver((es) => {
        es.forEach((e) => (e.isIntersecting ? waiting.add(e.target) : waiting.delete(e.target)));
        pump();
      });
    tiles.forEach((f) => io.observe(f));
  }

  function tile(x) {
    const title = `${x.name}, with the unpublished theme`;
    const frame = x.mail
      ? `<iframe class="pv19-frame pv19-mail" data-pv19-mail title="${esc(title)}" tabindex="-1" sandbox="allow-same-origin"${mail.url ? ` src="${esc(mail.url)}"` : ''}></iframe>`
      : `<iframe class="pv19-frame" title="${esc(title)}" tabindex="-1"${frameSrc(srcOf(x.as, x.route, { go: x.go, thumb: true }), true)}></iframe>`;
    return `<li class="pv19-tile" data-surface="${esc(x.key)}"><div class="pv19-thumb">${frame}</div><div class="pv19-foot"><p class="pv19-name">${esc(x.name)}</p><button class="cs-btn cs-btn-small" type="button" data-action="preview-open" data-surface="${esc(x.key)}">${SAY.open}</button></div></li>`;
  }
  if (NS.studio && typeof NS.studio.panel === 'function') {
    NS.studio.panel('preview', 'across', {
      title: SAY.title,
      hint: SAY.sub,
      order: 10,
      render: () => `<ul class="pv19-grid">${surfaces().map(tile).join('')}</ul>`
    });
  }

  /* ---------- the thumbnails' scale ---------- */
  const FRAME_W = { page: 1280, mail: 800 };
  let ro = null;
  function fit() {
    const grid = document.querySelector('#view .pv19-grid');
    if (!grid) return;
    const th = grid.querySelector('.pv19-thumb');
    if (!th) return;
    const w = th.clientWidth;
    if (!w) return;
    grid.style.setProperty('--pv19-scale', String(w / FRAME_W.page));
    grid.style.setProperty('--pv19-mail-scale', String(w / FRAME_W.mail));
  }
  function watch() {
    const grid = document.querySelector('#view .pv19-grid');
    if (!grid) return;
    fit();
    fill();
    mountAll();
    if (typeof ResizeObserver === 'function') {
      if (ro) ro.disconnect();
      ro = new ResizeObserver(fit);
      ro.observe(grid);
    }
  }
  if (typeof MutationObserver === 'function') {
    const start = () => {
      const view = document.getElementById('view');
      if (!view) return setTimeout(start, 50);
      new MutationObserver(() => watch()).observe(view, { childList: true });
      watch();
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(start, 0));
    else setTimeout(start, 0);
  }

  /* ---------- the full-size preview ---------- */
  let opened = null; // { el, back: element focused before }
  function close() {
    if (!opened) return;
    const o = opened;
    opened = null;
    o.el.remove();
    const app = document.getElementById('app');
    if (app) app.inert = false;
    document.documentElement.style.overflow = o.overflow;
    if (o.back && o.back.isConnected && typeof o.back.focus === 'function') o.back.focus({ preventScroll: true });
  }
  /**
   * Shows the route as the investor (or 'new': a visitor not signed in, on the sign-in page) with the draft applied, read
   * only, full size, under the preview bar. route 'email': the Invitation email; route 'activate': the investor's activation.
   */
  function open(o) {
    o = o || {};
    if (!W()) return;
    close();
    let as = o.investorId || chosen();
    let route = String(o.route || '');
    if (as === 'new' && (!route || route === 'signin')) route = 'sign-in';
    if (!route) route = as === 'new' ? 'sign-in' : 'overview';
    const go = route === 'activate' ? 'activate' : '';
    if (go) route = '';
    const isMail = route === 'email';
    if (isMail) fill();
    const src = isMail ? mail.url : srcOf(as, route, { go });
    const back = o.from === 'editor' ? SAY.backEditor : SAY.backStudio;
    const el = document.createElement('div');
    el.className = 'pv19-layer';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-labelledby', 'pv19-bar-text');
    el.innerHTML = `<div class="pv19-bar"><p class="pv19-bar-text" id="pv19-bar-text">${SAY.bar}</p><a class="cs-btn pv19-back" href="#${esc(S().route || 'console-brand')}" data-action="preview-close">${back}</a></div><iframe class="pv19-full" title="${SAY.bar}"${isMail ? ` data-pv19-mail sandbox="allow-same-origin"${src ? ` src="${esc(src)}"` : ''}` : frameSrc(src, false)}></iframe>`;
    opened = { el, back: document.activeElement, overflow: document.documentElement.style.overflow };
    document.body.appendChild(el);
    const app = document.getElementById('app');
    if (app) app.inert = true;
    document.documentElement.style.overflow = 'hidden';
    mountAll();
    const b = el.querySelector('.pv19-back');
    if (b) b.focus({ preventScroll: true });
  }
  const active = () => !!opened;
  NS.preview19 = Object.assign(NS.preview19, { open, close, active });

  NS.actions['preview-open'] = (el, e) => {
    if (e && e.preventDefault) e.preventDefault();
    const x = bySurface(el.getAttribute('data-surface'));
    if (!x) return;
    if (x.mail) return open({ investorId: chosen(), route: 'email', from: 'studio' });
    open({ investorId: x.as, route: x.go ? 'activate' : x.route, from: 'studio' });
  };
  NS.actions['preview-close'] = (el, e) => {
    if (e && e.preventDefault) e.preventDefault();
    close();
  };
})(window.CVPortal);
