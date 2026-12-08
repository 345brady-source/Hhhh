/*
 * App shell: state, routing, roles and permissions for each edition
 * (edition.js), the Carrow & Vale operator bar (managed edition), shared UI
 * helpers and event delegation. Views live in portal.js, onboarding.js,
 * console.js and diy.js.
 */
(function () {
  'use strict';
  const NS = window.CVPortal;
  const B = NS.brand;
  const E = NS.EDITION;

  /* ---------- Formatting ---------- */
  const h = B.esc;
  const usd = (n) => (n < 0 ? '−$' : '$') + Math.abs(Math.round(n)).toLocaleString('en-US');
  const usdc = (c) => (c < 0 ? '−$' : '$') + (Math.abs(c) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  function date(iso, style) {
    if (!iso) return '';
    const d = NS.dates.parse(iso);
    const o =
      style === 'my' ? { month: 'short', year: 'numeric' } :
      style === 'long' ? { month: 'long', day: 'numeric', year: 'numeric' } :
      style === 'wd' ? { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' } :
      style === 'wdlong' ? { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' } :
      { month: 'short', day: 'numeric', year: 'numeric' };
    return d.toLocaleDateString('en-US', Object.assign({ timeZone: 'UTC' }, o));
  }
  const last4 = (s) => String(s || '').replace(/\s/g, '').slice(-4);
  const pct = (x, dp) => (x * 100).toFixed(dp == null ? 1 : dp) + '%';

  const ICONS = {
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    download: '<path d="M12 4v11m-5-5 5 5 5-5"/><path d="M5 20h14"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="1"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    x: '<path d="M7 7l10 10M17 7 7 17"/>',
    alert: '<path d="M12 3 2 20h20z"/><path d="M12 10v4.5M12 17.2v.3"/>',
    back: '<path d="M19 12H5m5-5-5 5 5 5"/>',
    arrow: '<path d="M5 12h14m-5-5 5 5-5 5"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="1"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    up: '<path d="M12 19V5m-6 6 6-6 6 6"/>',
    down: '<path d="M12 5v14m6-6-6 6-6-6"/>',
    file: '<path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z"/><path d="M14 3v5h5"/>',
    chev: '<path d="m9 6 6 6-6 6"/>',
    building: '<path d="M4 21V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v16"/><path d="M15 10h4a1 1 0 0 1 1 1v10"/><path d="M3 21h18"/><path d="M8 8h3M8 12h3M8 16h3"/>',
    bars: '<path d="M4 4v16h16"/><path d="M8.5 16v-4M12.5 16V8M16.5 16v-6"/>',
    trend: '<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    bank: '<path d="m3 10 9-6 9 6"/><path d="M5.5 10v8M10 10v8M14 10v8M18.5 10v8"/><path d="M3 20h18"/>',
    bolt: '<path d="M13 3 5 14h6l-1 7 8-11h-6z"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>'
  };
  const icon = (name, cls) => `<svg class="i${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[name] || ''}</svg>`;

  const CV_MARK = `<svg class="cv-mark" viewBox="0 0 100 100" aria-hidden="true"><path d="M0 0 L100 0 L0 100 Z" fill="#0F2742"/><path d="M100 0 L100 100 L0 100 Z" fill="#1F7A8C"/><line x1="-6" y1="106" x2="106" y2="-6" stroke="#FFFFFF" stroke-width="11"/></svg>`;
  NS.CV_MARK = CV_MARK;

  /* ---------- Toasts, dialogs, files ---------- */
  function toast(msg) {
    const box = document.getElementById('toasts');
    if (!box) return;
    const n = document.createElement('div');
    n.className = 'toast';
    n.textContent = msg;
    box.appendChild(n);
    setTimeout(() => n.classList.add('out'), 3800);
    setTimeout(() => n.remove(), 4200);
  }
  function dialog(html, cls) {
    const d = document.getElementById('dlg');
    d.className = 'dlg ' + (cls || '');
    d.innerHTML = html;
    if (!d.open && !d.hasAttribute('open')) markDialog();
    if (typeof d.showModal === 'function') {
      if (!d.open) d.showModal();
    } else d.setAttribute('open', '');
    const f = d.querySelector('[autofocus]') || d.querySelector('button');
    if (f) f.focus();
  }
  function closeDialog() {
    const d = document.getElementById('dlg');
    if (d.close) d.close();
    else d.removeAttribute('open');
  }
  /*
   * Browser back while a dialog is open closes the dialog instead of changing the page under it (plan 06-29). Opening one
   * adds a history entry with the same address, and marks the entry below it with the same id; back from it closes the
   * dialog. A dialog closed any other way (its X, Escape, an action) leaves that entry behind, spent: it shows the same page
   * as the entry below, so a later back or forward passes over it and one press still moves one page. History is traversed
   * here only in answer to the person's own back or forward, never after the portal's own navigation, so nothing races it.
   */
  let dlgMark = '';
  let skipping = false;
  let lastState = {};
  const histState = () => (history.state && typeof history.state === 'object' ? history.state : {});
  function markDialog() {
    try {
      const st = histState();
      // Opened again on a spent entry: that entry serves this dialog too.
      if (st.dlg) return (dlgMark = st.dlg);
      const id = 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
      history.replaceState(Object.assign({}, st, { dlgBase: id }), '');
      history.pushState({ dlg: id }, '');
      dlgMark = id;
      lastState = histState();
    } catch (e) {
      dlgMark = '';
    }
  }
  function onHistory() {
    const st = histState();
    const prev = lastState;
    lastState = st;
    if (skipping) {
      skipping = false;
      return;
    }
    const d = document.getElementById('dlg');
    const open = !!(d && d.open);
    const pass = (dir) => {
      skipping = true;
      setTimeout(() => (skipping = false), 1500);
      if (dir > 0) history.forward();
      else history.back();
    };
    // Back from the open dialog's entry: the dialog closes, the page stays.
    if (open && dlgMark && st.dlgBase === dlgMark) {
      dlgMark = '';
      closeDialog();
      return;
    }
    // A spent dialog entry: passed over in the direction of travel (forward when coming from the entry below it).
    if (st.dlg && !(open && st.dlg === dlgMark)) return pass(prev.dlgBase === st.dlg ? 1 : -1);
    // Back from a spent entry onto the same page below it: one more step, so the press leaves the page.
    if (!open && st.dlgBase && prev.dlg === st.dlgBase) pass(-1);
  }
  /** Offer a generated file: the viewer's save prompt when the page runs inside the host assistant, a normal download elsewhere. */
  async function download(filename, data, opts) {
    opts = opts || {};
    let dl = null;
    try {
      if (window.claude && typeof window.claude.use === 'function') dl = await window.claude.use('downloads');
    } catch (e) {
      dl = null;
    }
    if (dl) {
      const name = opts.hostName || filename;
      try {
        await dl.save({ filename: name, data });
        toast(`Saved ${name}`);
      } catch (err) {
        toast(err && err.code === 'declined' ? 'Download cancelled' : 'Downloads are not available here. Use Copy instead.');
      }
      return;
    }
    try {
      const blob = new Blob([data], { type: opts.mime || 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      toast(`Downloading ${filename}`);
    } catch (e) {
      toast('Downloads are not available here. Use Copy instead.');
    }
  }
  function copy(text, fallbackEl) {
    const fb = () => {
      if (fallbackEl) {
        const r = document.createRange();
        r.selectNodeContents(fallbackEl);
        const s = window.getSelection();
        s.removeAllRanges();
        s.addRange(r);
        toast('Copy is blocked here. The text is selected; press Ctrl+C or Cmd+C.');
      } else toast('Copy is blocked here.');
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => toast('Copied to clipboard'), fb);
    else fb();
  }

  NS.ui = { h, usd, usdc, date, last4, pct, icon, toast, dialog, closeDialog, download, copy };

  /* ---------- State ---------- */
  /** remote: set when an investor opens an invitation from the integration server (DIY), { server }. */
  const state = { clientId: null, ws: null, route: 'overview', param: null, viewer: null, navOpen: false, ui: {}, remote: null };
  NS.state = state;
  const ws = () => state.ws;

  NS.views = {};
  NS.actions = {};
  NS.changes = {};
  NS.forms = {};
  NS.binders = {};
  /**
   * Other modules add sections to shared pages without editing them:
   * NS.hooks.investmentsTop.push((inv) => html), documentsTop (inv),
   * consoleAttention (ws) → '<li>…</li>' items for the overview.
   */
  NS.hooks = { investmentsTop: [], documentsTop: [], consoleAttention: [] };
  NS.runHooks = (name, ...args) =>
    (NS.hooks[name] || [])
      .map((fn) => {
        try {
          return fn(...args) || '';
        } catch (e) {
          if (window.console) console.error(e);
          return '';
        }
      })
      .join('');

  function resolveClient() {
    const list = NS.workspace.list();
    let qs = null;
    try {
      qs = new URLSearchParams(location.search).get('tenant');
    } catch (e) {
      /* ignore */
    }
    if (qs && list.some((c) => c.id === qs)) return qs;
    for (const c of list) {
      const w = NS.workspace.load(c.id);
      if (w && w.tenant.domain === location.hostname) return c.id;
    }
    const saved = NS.store.get('active', null);
    if (saved && list.some((c) => c.id === saved)) return saved;
    // A DIY visitor with no portal yet starts at sign-up.
    return E.diy ? null : NS.DEFAULT_TENANT;
  }

  function setClient(id, route) {
    if (!id && E.diy) {
      state.clientId = null;
      state.ws = null;
      state.ui = {};
      state.viewer = null;
      B.apply(NS.TENANT_TEMPLATE);
      applyAppearance();
      // An investor's invitation link (or a co-investor's sign-in link, coinvestor.js) opened where its portal is not stored:
      // its page explains (never the sign-up page).
      if (!route && (state.route === 'invite' || state.route === 'co')) return render();
      go(route || 'diy-start');
      return;
    }
    const w = NS.workspace.load(id) || NS.workspace.load(NS.DEFAULT_TENANT);
    state.clientId = w.tenant.id;
    state.ws = w;
    state.ui = {};
    state.viewer = w.investors.length ? w.investors[0].id : null;
    NS.store.set('active', w.tenant.id);
    B.apply(w.tenant);
    applyAppearance();
    if (route) go(route);
    else render();
  }
  function save(now) {
    NS.workspace.save(ws(), now);
  }
  /**
   * Use a workspace that is not one of this browser's portals: the temporary one an invitation from the
   * integration server builds (onboarding.js). It is saved under its own id and never becomes the active portal.
   */
  function useWorkspace(w) {
    state.clientId = w.tenant.id;
    state.ws = w;
    B.apply(w.tenant);
    applyAppearance();
  }
  /** An integration server address as one comparable string (scheme, host, port and path; no trailing slash), or ''. */
  function serverKey(s) {
    try {
      const u = new URL(String(s || '').trim());
      if (!/^https?:$/.test(u.protocol) || u.username || u.password || u.search || u.hash) return '';
      // Plain http only for this computer (testing an integration server locally).
      if (u.protocol === 'http:' && !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(u.hostname)) return '';
      return `${u.protocol}//${u.host}${u.pathname.replace(/\/+$/, '')}`.toLowerCase();
    } catch (e) {
      return '';
    }
  }
  /**
   * The integration servers this portal page may load invitations from. Anything else in ?server= is refused,
   * so a link cannot make the firm's own portal page collect an investor's details for someone else's server:
   *   window.CVPortalConfig.integrationServers   the firm's own server(s), set where the portal is published
   *   the portal page's own origin                a server published on the same site
   *   a server set up on the Integrations page of a portal stored in this browser (the sponsor trying a link)
   */
  function trustedServers() {
    const out = [];
    const add = (x) => {
      const k = serverKey(x);
      if (k && out.indexOf(k) < 0) out.push(k);
    };
    const cfg = config.integrationServers || config.integrationServer || [];
    (Array.isArray(cfg) ? cfg : [cfg]).forEach(add);
    try {
      NS.workspace.list().forEach((c) => {
        const w = NS.store.get('ws:' + c.id, null);
        if (w && w.integrations && w.integrations.server) add(w.integrations.server.url);
      });
    } catch (e) {
      /* ignore */
    }
    return out;
  }
  /** Will this portal page, as published, open invitations from this server on any device (not only in this browser)? */
  function publishedServer(url) {
    const k = serverKey(url);
    if (!k) return false;
    const o = location.origin.toLowerCase();
    if (k === o || k.indexOf(o + '/') === 0) return true;
    const cfg = config.integrationServers || config.integrationServer || [];
    return (Array.isArray(cfg) ? cfg : [cfg]).some((x) => serverKey(x) === k);
  }
  /** ?server=<integration server> on an invitation link (DIY): { url, trusted }; the investor's browser loads the invitation from there. */
  function inviteServer() {
    if (!E.diy) return null;
    let s = '';
    try {
      s = new URLSearchParams(location.search).get('server') || '';
    } catch (e) {
      /* ignore */
    }
    if (!s) return null;
    const k = serverKey(s);
    const url = k ? String(s).trim().replace(/\/+$/, '') : '';
    return { url, trusted: !!k && (publishedServer(k) || trustedServers().indexOf(k) >= 0) };
  }
  function applyTenant() {
    B.apply(ws().tenant);
    applyAppearance();
    save();
  }

  /* ---------- Appearance ---------- */
  const rootEl = document.documentElement;
  // What a host frame asked for before the app loaded (the preview). The page's own static light default is not a host's choice.
  const hostTheme = rootEl.hasAttribute('data-theme-static') ? null : rootEl.hasAttribute('data-host-theme') ? rootEl.getAttribute('data-host-theme') || null : rootEl.getAttribute('data-theme');
  /** The viewer's own choice (Settings) wins; otherwise the client's default; otherwise light, the standard look. */
  function applyAppearance() {
    const mine = NS.store.get('appearance', null);
    const pref = mine || (ws() && ws().tenant.appearance) || 'light';
    if (pref === 'light' || pref === 'dark') rootEl.setAttribute('data-theme', pref);
    else if (!mine && hostTheme) rootEl.setAttribute('data-theme', hostTheme);
    else rootEl.removeAttribute('data-theme');
  }
  function setAppearance(pref) {
    NS.store.set('appearance', pref);
    applyAppearance();
  }

  /* ---------- Routing ---------- */
  const PREFIXED = [
    ['investment-', 'investment'],
    ['subscribe-', 'subscribe'],
    ['console-offering-', 'console-offering'],
    ['console-envelope-', 'console-envelope'],
    ['console-filings-', 'console-filings'],
    ['console-taxdocs-', 'console-taxdocs'],
    ['sign-', 'sign'],
    ['join-', 'join'],
    ['invite-', 'invite'],
    ['taxdoc-', 'taxdoc'],
    ['unsubscribe-', 'unsubscribe'],
    ['co-', 'co'],
    ['reset-', 'reset'],
    ['accept-', 'accept'],
    ['confirm-', 'confirm'],
    ['room-', 'room'], // plan 14-12: a prospect's personal link (#room-<token>); the preview's room page stays at #room
    // plan 19-05 (19-UI-SPEC §17, ROLES TABLE row): a sponsor's custom investor page (#p-<slug>) and the page creator (#console-page-<page>)
    ['p-', 'custom-page'],
    ['console-page-', 'console-page']
  ];
  // Plan 14-12: the data room's page loads after the page (inbox.js PARTS). Until it has, a prospect's link waits on this
  // line instead of falling back to another page, which would lose the link's token.
  if (E.diy && !NS.views.room) NS.views.room = { standalone: true, edition: 'diy', title: 'Documents', render: () => '<div class="pt pt-auth"><main class="pt-main" id="main" tabindex="-1"><div class="pt-wrap"><p class="lede" role="status">Opening the documents…</p></div></main></div>' };
  function parseHash() {
    const raw = (location.hash || '').replace(/^#/, '');
    // A page's own name wins over a prefix: "sign-in" is the sign-in page, not the signing page for a document called "in".
    if (NS.views[raw]) return { key: raw, param: null };
    // A prefix applies only where its page is registered: an edition without the page gets the default below.
    for (const [p, key] of PREFIXED) if (raw.indexOf(p) === 0 && NS.views[key]) return { key, param: raw.slice(p.length) };
    return { key: NS.views.overview ? 'overview' : 'investments', param: null };
  }
  function go(route) {
    if (location.hash.replace(/^#/, '') === route) onRoute();
    else location.hash = route;
  }
  function onRoute() {
    const prev = state.route + ':' + state.param;
    const r = parseHash();
    state.route = r.key;
    state.param = r.param;
    state.navOpen = false;
    const moved = prev !== state.route + ':' + state.param;
    press.afterHeld = null;
    // Held under a pending press (see "A press is never lost"): the new page's top and focus follow its drawing.
    if (render() === false) press.afterHeld = moved ? toTop : null;
    else if (moved) toTop();
  }
  function toTop() {
    window.scrollTo(0, 0);
    const m = document.getElementById('main');
    if (m) m.focus({ preventScroll: true });
  }
  const modeOf = (key) => (NS.views[key] && NS.views[key].mode) || 'portal';

  /* ---------- Roles ----------
   * Managed edition (Carrow & Vale):
   *   staff    Carrow & Vale: every client, the operator bar, client setup and offering configuration.
   *   sponsor  the client's own staff: its console and investor previews; offerings read-only.
   * Self-serve edition (internally "diy"):
   *   admin    the sponsor's admins: everything, including brand, offerings, integrations and team.
   *   team     the sponsor's team members: operations; offerings, brand and integrations read-only.
   * Both: investor, the client's branded portal only.
   * In production the role comes from sign-in. This build has no server, so in demo
   * mode a small control sets it. Set window.CVPortalConfig = { demo: false } before
   * the scripts load to remove that control.
   */
  const config = Object.assign({ demo: true }, window.CVPortalConfig || {});
  const ROLES = E.roles;
  function initialRole() {
    if (NS.session && NS.session.on) return NS.session.role(); // the person's session on a served page (plan 15-17)
    if (ROLES.indexOf(config.role) >= 0) return config.role;
    const saved = NS.store.get('role', null);
    if (config.demo && ROLES.indexOf(saved) >= 0) return saved;
    return config.demo ? E.owner : 'investor';
  }
  state.role = initialRole();
  /**
   * What the signed-in role may do: 'portal' (investor pages), 'console',
   * 'operate' (distributions, calls, requests, documents, notices), 'configure'
   * (offerings, brand, offering intake, integrations, team) and 'clients'
   * (switch between and add clients: Carrow & Vale only).
   */
  function can(what, role) {
    role = role || state.role;
    if (role === 'investor') return what === 'portal';
    // Self-serve (plan 15-08, SE-06): the five roles of roles.js; 'console' is its 'view', every other word its permission.
    if (E.diy && NS.roles) {
      if (what === 'clients') return false;
      if (what === 'portal') return true;
      return NS.roles.allows(role, what === 'console' ? 'view' : what);
    }
    if (what === 'configure') return role === E.owner;
    if (what === 'clients') return E.managed && role === E.owner;
    return what === 'portal' || what === 'console' || what === 'operate';
  }
  /** Pages only the owner role opens (Carrow & Vale staff, or a DIY admin). */
  // plan 19-05 (19-UI-SPEC §17, ROLES TABLE row): console-page, the page creator
  const OWNER_ONLY = ['console-brand', 'console-intake', 'console-integrations', 'console-team', 'console-page'];
  function allowed(key) {
    const v = NS.views[key];
    if (v && v.edition && v.edition !== E.id) return false;
    if (v && v.standalone) return true;
    if (state.role === 'investor') return modeOf(key) === 'portal';
    if (key === 'console-new-client') return can('clients');
    // Self-serve: a console page by roles.js's page table; the investor preview shows investors' details ('personal').
    if (E.diy && NS.roles) return modeOf(key) === 'console' ? NS.roles.pageAccess(state.role, key) !== 'hidden' : NS.roles.allows(state.role, 'personal');
    if (OWNER_ONLY.indexOf(key) >= 0) return can('configure');
    return true;
  }
  const homeFor = (role) => (role === 'investor' ? 'overview' : 'console');

  /* ---------- The self-serve console by role (plan 15-08, SE-06) ----------
   * Every action, form and change goes through the one dispatcher below (boot), so the rule is here and nowhere else: a
   * key on READ_ONLY_SAFE only looks (navigate, filter, open, view, download a document or report, close a dialog, the demo
   * controls, Help, sign-in and one's own security); a key in ACTION_PERMISSION needs that permission; any other key needs
   * 'operate', and on a page the role only reads it is refused (fail closed: a module added later is guarded by default).
   * A refused control is disabled with the table's sentence; reached anyway, it shows the sentence and does not run.
   * The managed edition never runs any of this. The server refuses the same (15-05).
   */
  const READ_ONLY_SAFE = Object.freeze([
    // actions
    'close-dialog', 'nav-toggle', 'diy-start-over', 'help-open',
    'signin-firm', 'signin-restart', 'signin-copy-key', 'signin-codes-download', 'signin-codes-copy', 'signin-codes-done', 'signin-out', 'signin-code-mode', 'session-reload',
    'open-doc', 'doc-download', 'up-download', 'toggle-pays', 'dist-all', 'inv-filter', 'invite-tab', 'hist-all', 'nacha-line', 'prenote-line',
    'rep-tab', 'rep-csv', 'call-back', 'call-open', 'req-tab', 'kyc-tab', 'kyc-open', 'aud-tab', 'aud-zip', 'aud-csv', 'bk-more', 'aml-export',
    'es-tab', 'es-preview', 'es-dl-signed', 'es-dl-cert', 'es-dl-orig', 'es-open-doc', 'es-open-mine', 'es-sign-exit',
    'sf-zoom', 'sf-doc-zoom', 'fe-zoom-in', 'fe-zoom-out', 'fe-prev', 'fe-next', 'fe-props-close',
    'eml-show', 'fl-open', 'fl-form-close', 'bs-form-close', 'ea-form-close', 'tx-view', 'tx-row-close',
    'rb-back', 'rb-pdf', 'rb-pdf-close', 'rb-dl-pdf', 'rb-dl-xlsx', 'ye-view', 'ye-dl', 'rd-open', 'rd-dl', 'wh-add-close',
    'msg-open', 'msg-open-bc', 'msg-back', 'msg-filter', 'msg-file-dl', 'inv8-filter', 'inv8-bell', 'inv8-ntf-filter',
    // changes
    'client', 'demo-sponsor', 'demo-role', 'viewer', 'dist-year', 'dist-off', 'doc-off', 'doc-cat', 'bk-fund', 'txw-fund', 'txw-year',
    't99-fund', 't99-year', 'eml-who', 'msg-q', 'fe-zoom', 'fe-page', 'appearance-pref',
    // plan 19-05 (19-UI-SPEC §17, ROLES TABLE row): Brand Studio and page creator navigation, preview and the investor gallery
    'studio-tab', 'pc-width', 'pc-select', 'pc-page', 'preview-as', 'preview-open', 'preview-close', 'gallery-prev', 'gallery-next', 'gallery-thumb',
    // bound controls that only choose what a report shows
    'bind:rep', 'bind:con', 'bind:aud', 'bind:ye',
    // forms
    'signin', 'signin-setup', 'signin-code', 'reset-request', 'reset-confirm', 'accept', 'help-ask'
  ]);
  /** Keys that need one permission of roles.js (data-bind controls as 'bind:<scope>' or 'bind:<scope>:<path>'). */
  const ACTION_PERMISSION = Object.freeze(
    Object.assign(
      {},
      // pay: build, download, copy or record a payment file; change or correct an investor's bank account (C-10)
      ...['nacha-build', 'nacha-download', 'nacha-copy', 'nacha-again', 'nacha-again-go', 'dist-record', 'prenote-build', 'prenote-download', 'prenote-copy',
        'ar-repay-check', 'ar-repay-wire', 'ar-repay-go', 'ar-repay-ach', 'ar-repay-download', 'ar-repay-copy', 'ar-noc-ok', 'update-bank'].map((k) => ({ [k]: 'pay' })),
      // spend: a filing order, a verification package on an invitation
      ...['bs-order', 'bs-renew', 'fd-signoff', 'flr-send', 'bind:inv8:package', 'bind:inv8b:package'].map((k) => ({ [k]: 'spend' })),
      // configure: offerings, intake, brand, integrations, ACH origination, email sending, e-sign templates, the AML program
      ...['off-add', 'off-del', 'term-add', 'term-defaults', 'term-del', 'term-move', 'struct-edit', 'setup-remove', 'setup-restore', 'mark', 'preset', 'hero-remove', 'cfg-copy', 'cfg-reset',
        'logo-file', 'hero-file', 'diy-logo', 'ms-setup', 'ms-from', 'aml-add', 'aml-remove', 'aml-save', 'wh-reporting',
        'es-save-tpl', 'es-tpl-del', 'es-tpl-del-yes', 'es-agreement', 'es-agreement-new', 'es-agreement-edit', 'es-agreement-save', 'es-agreement-remove', 'es-agreement-remove-yes',
        'bind:off', 'bind:tenant', 'bind:ach', 'bind:ik', 'bind:ikt', 'bind:ika'].map((k) => ({ [k]: 'configure' })),
      // plan 19-05 (19-UI-SPEC §17, ROLES TABLE row): configure: the Brand Studio draft, logos, pictures, footer and navigation,
      // the page creator, custom pages, the team, offering pictures, the email header, the sign-in picture and update pictures
      ...['studio-set', 'studio-publish', 'studio-discard', 'studio-discard-yes', 'logo-mark-file', 'logo-dark-file', 'logo-icon-file',
        'logo-suggest', 'pic-upload', 'pic-alt', 'pic-decorative', 'pic-focal', 'pic-remove', 'pic-remove-yes', 'footer-link-add', 'footer-link-del', 'nav-set',
        'pc-add', 'pc-move-up', 'pc-move-down', 'pc-duplicate', 'pc-delete', 'pc-undo', 'pc-redo', 'pc-set', 'pc-save', 'pc-publish', 'pc-revert', 'pc-revert-yes',
        'pc-template', 'page-add', 'page-del', 'page-del-yes', 'tm-add', 'tm-del', 'off-pic-add', 'off-pic-del', 'off-pic-move', 'email-header', 'signin-picture', 'post-picture'].map((k) => ({ [k]: 'configure' })),
      // team: invite, remove, change a role
      ...['team-invite', 'team-resend', 'team-remove', 'team-role', 'join-link', 'join-copy', 'bind:team'].map((k) => ({ [k]: 'team' })),
      // account: billing's card
      ...['pkg-card', 'pkg-card-remove', 'pkg-card-remove-confirm'].map((k) => ({ [k]: 'account' })),
      // personal (reads): an investor's record, contact list and evidence, and the investor's own portal
      ...['co-record', 'view-as', 'off-preview', 'kyc-evidence', 'con-csv', 'con-emails'].map((k) => ({ [k]: 'personal' }))
    )
  );
  /** Permissions that only read: a key needing one of these is allowed on a page the role only reads. */
  const READS = ['view', 'personal', 'audit', 'reports'];
  const READ_LINE = 'You can look at this page but not change it.';
  const roleGuarded = () => E.diy && !!NS.roles && state.role !== 'investor' && !(NS.views[state.route] && NS.views[state.route].standalone);
  /** 'act' | 'read': what the current role does on a page (the current one when no key is given). */
  function pageMode(key) {
    key = key || state.route;
    if (!E.diy || !NS.roles || state.role === 'investor' || (NS.views[key] && NS.views[key].standalone)) return 'act';
    if (modeOf(key) === 'console') return NS.roles.pageAccess(state.role, key) === 'read' ? 'read' : 'act';
    return NS.roles.allows(state.role, 'operate') ? 'act' : 'read';
  }
  /** The permission a key is refused for on the current page, or '' when the current role may use it. */
  function refusalOf(key, need) {
    if (!roleGuarded()) return '';
    const R = NS.roles;
    const role = state.role;
    const p = need || ACTION_PERMISSION[key] || '';
    if (p && READS.indexOf(p) >= 0) return R.allows(role, p) ? '' : p;
    if (READ_ONLY_SAFE.indexOf(key) >= 0) return '';
    if (!R.allows(role, 'operate')) return 'operate';
    if (pageMode() === 'read') return p && R.allows(role, p) ? '' : p || 'configure';
    return p && !R.allows(role, p) ? p : '';
  }
  /** Refuses the key with the table's sentence; true when refused (the handler must not run). */
  function refused(key, e, need) {
    const p = refusalOf(key, need);
    if (!p) return false;
    if (e && e.preventDefault) e.preventDefault();
    NS.ui.toast(NS.roles.REFUSALS[p]);
    return true;
  }
  /** A bound control's key and the permission named for its scope or path. */
  const bindKey = (el) => {
    const spec = el.getAttribute('data-bind') || '';
    const i = spec.indexOf(':');
    const scope = spec.slice(0, i);
    return { key: 'bind:' + scope, need: ACTION_PERMISSION['bind:' + spec] || ACTION_PERMISSION['bind:' + scope] || '' };
  };
  function offControl(el, p) {
    const say = NS.roles.REFUSALS[p];
    if (/^(BUTTON|INPUT|SELECT|TEXTAREA|FIELDSET)$/.test(el.tagName)) {
      if (!el.disabled) el.disabled = true;
    } else {
      if (el.getAttribute('aria-disabled') !== 'true') el.setAttribute('aria-disabled', 'true');
      if (el.getAttribute('tabindex') !== '-1') el.setAttribute('tabindex', '-1');
    }
    if (el.getAttribute('title') !== say) el.setAttribute('title', say);
  }
  /** Disables what the role may not use in the view and the dialog, and puts the read-only line in a read page's head. */
  function markRefused() {
    if (!roleGuarded()) return;
    ['view', 'dlg'].forEach((id) => {
      const root = document.getElementById(id);
      if (!root) return;
      root.querySelectorAll('[data-action],[data-change],[data-input],[data-bind],form[data-form]').forEach((el) => {
        if (el.tagName === 'FORM') {
          const p = refusalOf(el.getAttribute('data-form'));
          if (p) el.querySelectorAll('[type=submit],button:not([type])').forEach((b) => offControl(b, p));
          return;
        }
        const k = el.getAttribute('data-action') || el.getAttribute('data-change') || el.getAttribute('data-input');
        let p = '';
        if (k) p = refusalOf(k);
        else {
          const b = bindKey(el);
          p = refusalOf(b.key, b.need);
        }
        if (p) offControl(el, p);
      });
    });
    if (pageMode() !== 'read' || modeOf(state.route) !== 'console') return;
    const main = document.querySelector('#view .cs-main');
    if (!main || main.querySelector('.cs-read-line')) return;
    const hd = main.querySelector('.cs-head > div');
    const line = document.createElement('p');
    line.className = 'cs-read-line';
    line.textContent = READ_LINE;
    if (hd) hd.appendChild(line);
    else main.insertBefore(line, main.firstChild);
  }
  /** A console page the role does not open, reached by its address: the table's sentence in the console. */
  const NOT_ALLOWED = {
    mode: 'console',
    render: () => (NS.consoleKit ? NS.consoleKit.shell(`<section class="cs-panel"><p>${h(NS.roles.REFUSALS.view)}</p><p><a class="cs-btn" href="#console">Overview</a></p></section>`, '') : `<p>${h(NS.roles.REFUSALS.view)}</p>`)
  };

  /* ---------- Operator bar (Carrow & Vale only; investors never see it) ---------- */
  function viewerSelect(id) {
    const w = ws();
    if (!w.investors.length) return '';
    return `<label class="op-field op-viewer" for="${id}"><span>Viewing as</span><select id="${id}" data-change="viewer">${w.investors
      .map((inv) => `<option value="${h(inv.id)}"${inv.id === state.viewer ? ' selected' : ''}>${h(inv.title)}${inv.onboarding.status !== 'complete' ? ' (not activated)' : ''}</option>`)
      .join('')}</select></label>`;
  }
  /** Sponsor staff previewing their investors' view: plain bar, no Carrow & Vale branding. */
  function previewBarHTML() {
    return `<div class="pvbar" role="region" aria-label="Investor preview"><span class="pvbar-label">Investor preview</span>${viewerSelect('pv-viewer')}<a class="pvbar-back" href="#console">Back to console</a></div>`;
  }
  /** Sample sponsors the self-serve preview offers beside the visitor's own portal, so there is something to explore. */
  const DEMO_SPONSORS = ['kestrel-bay', 'ashwell-ridge', 'pellbrook'];
  function sponsorPickHTML(current) {
    if (!E.diy) return '';
    const all = NS.workspace.list();
    const mine = all.filter((c) => !c.sample);
    const samples = all.filter((c) => c.sample && (DEMO_SPONSORS.indexOf(c.id) >= 0 || c.id === current)).sort((a, b) => DEMO_SPONSORS.indexOf(a.id) - DEMO_SPONSORS.indexOf(b.id));
    if (!samples.length) return '';
    const opt = (c) => `<option value="${h(c.id)}"${c.id === current ? ' selected' : ''}>${h(c.name)}</option>`;
    return `<label class="demo-role" for="demo-sponsor"><span>Demo · sponsor</span><select id="demo-sponsor" data-change="demo-sponsor">${current ? '' : '<option value="">Choose a sample sponsor</option>'}${mine.length ? `<optgroup label="Your portal">${mine.map(opt).join('')}</optgroup>` : ''}<optgroup label="Sample sponsors">${samples.map(opt).join('')}</optgroup></select></label>`;
  }
  function demoHTML(standalone) {
    if (!config.demo) return '';
    const w = ws();
    // The sign-up page offers the sample sponsors. Other standalone pages (an investor's invitation, a signing link) show no demo controls.
    if (standalone || !w) return E.diy && state.route === 'diy-start' ? `<div class="demo-bar">${sponsorPickHTML('')}</div>` : '';
    const inv = w.investors.find((x) => x.id === state.viewer);
    // An account's co-investor signs in as themselves: offered beside the investor while the account has one.
    const co = inv && inv.coInvestor && inv.coInvestor.email ? inv.coInvestor : null;
    if (!co) state.co = false;
    const opt = (v, label) => `<option value="${v}"${state.role === v && !(v === 'investor' && state.co) ? ' selected' : ''}>${label}</option>${v === 'investor' && co ? `<option value="co-investor"${state.role === 'investor' && state.co ? ' selected' : ''}>Co-investor · ${h(co.name)}</option>` : ''}`;
    const labels = E.diy
      ? Object.assign(ROLES.filter((r) => r !== 'investor').reduce((o, r) => Object.assign(o, { [r]: `${h(E.roleLabel[r])} · ${h(w.tenant.shortName)}` }), {}), { investor: `Investor · ${inv ? h(inv.title) : 'none yet'}` })
      : { staff: 'Carrow &amp; Vale staff', sponsor: `Sponsor staff · ${h(w.tenant.shortName)}`, investor: `Investor · ${inv ? h(inv.title) : 'none yet'}` };
    return `<div class="demo-bar">${sponsorPickHTML(w.tenant.id)}<label class="demo-role" for="demo-role"><span>${E.diy ? 'Signed in as' : 'Demo · signed in as'}</span><select id="demo-role" data-change="demo-role" title="${state.role === 'investor' && state.co && co ? `Co-investor · ${h(co.name)}` : labels[state.role] || ''}">
      ${ROLES.map((r) => opt(r, labels[r])).join('')}
    </select></label>${E.diy ? '<button class="demo-start" type="button" data-action="diy-start-over">New sign-up</button>' : ''}</div>`;
  }
  function opbarHTML() {
    const mode = modeOf(state.route);
    const clients = NS.workspace.list();
    const viewer = mode === 'portal' ? viewerSelect('op-viewer') : '';
    return `<div class="op" role="region" aria-label="Carrow &amp; Vale operator controls">
      <div class="op-brand">${CV_MARK}<span class="op-word">CARROW <span>&amp;</span> VALE</span></div>
      <label class="op-field" for="op-client"><span>Client</span><select id="op-client" data-change="client">${clients
        .map((c) => `<option value="${h(c.id)}"${c.id === state.clientId ? ' selected' : ''}>${h(c.name)}</option>`)
        .join('')}<option value="__new">Add a client…</option></select></label>
      <nav class="op-modes" aria-label="View">
        <a href="#overview"${mode === 'portal' ? ' aria-current="page"' : ''}>Investor portal</a>
        <a href="#console"${mode === 'console' ? ' aria-current="page"' : ''}>Sponsor console</a>
      </nav>
      ${viewer}
    </div>`;
  }

  /**
   * Storage refused is never silent: when this browser will not keep the portal's records or files, the firm's people
   * are told once, at the top of the page, for as long as that is so. The work itself goes on in memory.
   */
  function storageNote() {
    const el = document.getElementById('notes');
    if (!el) return;
    const lost = NS.workspace.saveFailed() || NS.store.refused() || !!(NS.ops && NS.ops.files.refused());
    const html = lost && state.role !== 'investor' && !state.remote ? `<div class="pvbar pvbar-note" role="alert">${icon('alert')}<span><span class="pvbar-label">This browser is not letting the portal save.</span> Your work will be lost when you close this page.</span></div>` : '';
    // Written only when it appears or goes, so a screen reader announces it once and not at every redraw.
    if (!!el.firstChild !== !!html) el.innerHTML = html;
  }

  /* ---------- A press is never lost to a redraw (walkthrough-2 N4) ----------
   * render() rewrites the whole page. When something that finished in the background (page images drawn, a file stored, a
   * navigation queued by the press before) redraws between a finger or mouse button going down and its click, the pressed
   * control is replaced: with a mouse the click then reaches no control at all; with touch it lands on whatever the new page
   * has under the finger. So from a primary pointerdown until that press's click has been dispatched (or pointercancel, or
   * POINTER_UP_WAIT after pointerup with no click, or PRESS_MAX after pointerdown; at pointerup already when the pointer moved
   * more than TAP_SLOP, a drag, or the control pressed was redrawn by the person's own input: no click to keep then) a press
   * is pending, and a render asked for
   * outside a user input event is held. When the press ends the held render runs once, on the next task, unless a render ran
   * since (the click's own handler drew the current state). Renders inside user input events (typing, the field editor's
   * dragging, the signature pad, every data-action handler) run at once, as before. Only trusted events count: a click made
   * by code is not a person's press. */
  const PRESS_MAX = 1000;
  const POINTER_UP_WAIT = 500;
  const TAP_SLOP = 10;
  const USER_INPUT = /^(pointer|mouse|touch|click|dblclick|auxclick|contextmenu|key|input|beforeinput|change|submit|focus|blur)/;
  const press = { pending: false, held: false, heldAt: 0, renders: 0, timer: 0, upTimer: 0, afterHeld: null, x: 0, y: 0, target: null };
  const inUserInput = () => {
    const e = window.event;
    return !!e && USER_INPUT.test(e.type);
  };
  function pressEnd() {
    clearTimeout(press.timer);
    clearTimeout(press.upTimer);
    if (!press.pending) return;
    press.pending = false;
    if (!press.held) return;
    press.held = false;
    const at = press.heldAt;
    // After the click's own handlers (they run in this same dispatch, after these capture listeners).
    setTimeout(() => {
      const after = press.afterHeld;
      press.afterHeld = null;
      if (press.renders === at) {
        if (render() === false) {
          press.afterHeld = after;
          return;
        }
      }
      if (after && press.renders !== at + 1) return; // another navigation drew and placed its own page since
      if (after) after();
    }, 0);
  }
  function pressWatch() {
    document.addEventListener(
      'pointerdown',
      (e) => {
        if (!e.isTrusted || !e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
        clearTimeout(press.timer);
        clearTimeout(press.upTimer);
        press.pending = true;
        Object.assign(press, { x: e.clientX, y: e.clientY, target: e.target });
        press.timer = setTimeout(pressEnd, PRESS_MAX);
      },
      true
    );
    document.addEventListener(
      'pointerup',
      (e) => {
        if (!e.isTrusted || !e.isPrimary || !press.pending) return;
        clearTimeout(press.upTimer);
        const dragged = Math.hypot(e.clientX - press.x, e.clientY - press.y) > TAP_SLOP || !(press.target && press.target.isConnected);
        press.target = null;
        if (dragged) return pressEnd();
        press.upTimer = setTimeout(pressEnd, POINTER_UP_WAIT);
      },
      true
    );
    document.addEventListener('pointercancel', (e) => e.isTrusted && e.isPrimary && pressEnd(), true);
    document.addEventListener('click', (e) => e.isTrusted && pressEnd(), true);
  }

  /* ---------- Render ---------- */
  /** Draws the page; false when the drawing is held under a pending press (it runs when the press ends). */
  function render() {
    if (press.pending && !inUserInput()) {
      if (!press.held) {
        press.held = true;
        press.heldAt = press.renders;
      }
      return false;
    }
    press.renders++;
    const w = ws();
    const key = state.route;
    // The sign-in gate (signin.js, plan 15-07): a console route opens only once the person's session is full.
    const gated = NS.signin ? NS.signin.gate(key) : '';
    if (gated && gated !== key) {
      go(gated);
      return;
    }
    const standalone = NS.views[key] && NS.views[key].standalone;
    if (!w && !standalone) {
      // An investor using an invitation from the integration server goes back to it (never the sign-up page).
      if (state.remote) go('invite-' + (NS.store.get('invite-last', '') || ''));
      else if (E.diy) go('diy-start');
      return;
    }
    // Self-serve: a console page the role does not open shows the table's sentence (plan 15-08); otherwise home.
    const barred = !allowed(key) && E.diy && !!NS.roles && state.role !== 'investor' && !!NS.views[key] && modeOf(key) === 'console';
    if (!allowed(key) && !barred) {
      go(homeFor(state.role));
      return;
    }
    const view = barred ? NOT_ALLOWED : NS.views[key] || NS.views.investments;
    const mode = standalone ? 'standalone' : modeOf(key);
    ROLES.forEach((r) => document.body.classList.toggle('role-' + r, state.role === r));
    document.body.classList.toggle('edition-diy', E.diy);
    document.body.classList.toggle('has-demo', !!config.demo && !!w && !state.remote);
    document.body.classList.toggle('mode-console', mode === 'console');
    document.body.classList.toggle('mode-portal', mode === 'portal');
    document.body.classList.toggle('mode-standalone', mode === 'standalone');
    document.title = standalone ? view.title || (w ? w.tenant.portalName : 'Investor Portal') : mode === 'console' ? `${w.tenant.shortName} · ${E.diy ? 'Console' : 'Sponsor Console'}` : `${w.tenant.portalName} · ${w.tenant.shortName}`;
    // Carrow & Vale staff get the operator bar; a sponsor's own people get a plain preview bar in the investor view.
    document.getElementById('opbar').innerHTML = !w || standalone ? '' : E.managed && state.role === 'staff' ? opbarHTML() : state.role !== 'investor' && mode === 'portal' ? previewBarHTML() : mode === 'console' && NS.signin ? NS.signin.bar() : '';
    document.getElementById('demo').innerHTML = state.remote ? '' : demoHTML(standalone);
    storageNote();
    const el = document.getElementById('view');
    drawKeeping(el, view.render(state.param));
    if (view.after) view.after(state.param);
    markRefused();
  }
  /**
   * Walkthrough 3 failure 7 (N4 again): a redraw that comes just before a press (the W-8BEN's page drawn as its Finish
   * appears) replaced the control a finger, or a test, had already found. A control marked data-keep="<key>" (unique on the
   * page) keeps its node through a redraw that draws it again under the same key and tag: the node takes the new drawing's
   * attributes and content, and keeps focus if it had it. Handlers are delegated (data-action), so nothing else changes.
   */
  function drawKeeping(el, html) {
    const kept = {};
    el.querySelectorAll('[data-keep]').forEach((n) => (kept[n.getAttribute('data-keep')] = n));
    const had = document.activeElement;
    el.innerHTML = html;
    if (!Object.keys(kept).length) return;
    el.querySelectorAll('[data-keep]').forEach((n) => {
      const key = n.getAttribute('data-keep');
      const old = kept[key];
      delete kept[key]; // one node for one key, even if a drawing repeated it
      if (!old || old.tagName !== n.tagName) return;
      Array.from(old.attributes).forEach((a) => !n.hasAttribute(a.name) && old.removeAttribute(a.name));
      Array.from(n.attributes).forEach((a) => old.getAttribute(a.name) !== a.value && old.setAttribute(a.name, a.value));
      if (old.innerHTML !== n.innerHTML) old.innerHTML = n.innerHTML;
      n.replaceWith(old);
      if (old === had) old.focus({ preventScroll: true });
    });
  }

  /* ---------- Two-way binding for editors ---------- */
  function setPath(obj, path, v) {
    const ks = path.split('.');
    let o = obj;
    ks.slice(0, -1).forEach((k) => {
      if (o[k] == null || typeof o[k] !== 'object') o[k] = {};
      o = o[k];
    });
    o[ks[ks.length - 1]] = v;
  }
  function getPath(obj, path) {
    return path.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);
  }
  const isTextual = (el) => el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && ['checkbox', 'radio', 'file', 'date', 'color'].indexOf(el.type) < 0);
  function onBind(el, evtType) {
    const spec = el.getAttribute('data-bind');
    const i = spec.indexOf(':');
    const scope = spec.slice(0, i);
    const path = spec.slice(i + 1);
    if (el.type === 'color') {
      if (evtType !== 'input') return;
    } else if (isTextual(el) ? evtType !== 'input' : evtType !== 'change') return;
    const bk = bindKey(el);
    if (refusalOf(bk.key, bk.need)) {
      refused(bk.key, null, bk.need);
      render();
      return;
    }
    let v;
    if (el.type === 'checkbox') v = el.checked;
    else if (el.type === 'radio') {
      if (!el.checked) return;
      v = el.value;
    } else if (el.type === 'number') v = el.value === '' ? '' : Number(el.value);
    else v = el.value;
    if (el.hasAttribute('data-upper')) v = String(v).toUpperCase();
    const fn = NS.binders[scope];
    if (fn) fn(path, v, el);
  }

  /* ---------- Events ---------- */
  function boot() {
    const app = document.getElementById('app');
    pressWatch();
    app.innerHTML = `<div id="notes"></div><div id="opbar"></div><div id="view"></div><dialog id="dlg" class="dlg"></dialog><div id="toasts" class="toasts" role="status" aria-live="polite"></div><div id="demo"></div>`;
    // The one dispatcher: every handler runs only after the role rule above (refused: the sentence, nothing runs).
    document.addEventListener('click', (e) => {
      const a = e.target.closest('[data-action]');
      if (a && NS.actions[a.getAttribute('data-action')] && !refused(a.getAttribute('data-action'), e)) NS.actions[a.getAttribute('data-action')](a, e);
    });
    // The open menu closes when the page already shown is tapped in it: that link changes no hash, so onRoute does not run
    // and the menu would stay open over the page.
    document.addEventListener('click', (e) => {
      const a = state.navOpen && e.target.closest && e.target.closest('#pt-nav a[href^="#"]');
      if (a && a.getAttribute('href') === location.hash) {
        state.navOpen = false;
        render();
      }
    });
    document.addEventListener('input', (e) => {
      const el = e.target;
      if (el.hasAttribute && el.hasAttribute('data-bind')) onBind(el, 'input');
      const k = el.getAttribute && el.getAttribute('data-input');
      if (k && NS.changes[k] && !refused(k, e)) NS.changes[k](el, e);
    });
    document.addEventListener('change', (e) => {
      const el = e.target;
      if (el.hasAttribute && el.hasAttribute('data-bind')) onBind(el, 'change');
      const k = el.getAttribute && el.getAttribute('data-change');
      if (k && NS.changes[k] && !refused(k, e)) NS.changes[k](el, e);
    });
    document.addEventListener('submit', (e) => {
      const f = e.target;
      const k = f.getAttribute('data-form');
      if (k && NS.forms[k]) {
        e.preventDefault();
        if (!refused(k)) NS.forms[k](f, e);
      }
    });
    // Parts of a page some modules draw again without a full render, and dialogs, get the same marks.
    if (E.diy && typeof MutationObserver === 'function') {
      let queued = false;
      const mark = () => {
        if (queued) return;
        queued = true;
        Promise.resolve().then(() => {
          queued = false;
          markRefused();
        });
      };
      ['view', 'dlg'].forEach((id) => new MutationObserver(mark).observe(document.getElementById(id), { childList: true, subtree: true }));
    }
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && state.navOpen) {
        state.navOpen = false;
        render();
      }
    });
    const dlg = document.getElementById('dlg');
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) closeDialog();
    });
    window.addEventListener('hashchange', onRoute);
    window.addEventListener('popstate', onHistory);
    window.addEventListener('hashchange', () => (lastState = histState()));

    const r = parseHash();
    state.route = r.key;
    state.param = r.param;
    const remote = inviteServer();
    if (remote) {
      // The invitation page loads the firm's brand, the offering and the investor from the server (onboarding.js).
      // A server this portal is not set up to use is never contacted: the page says the link does not work here.
      state.remote = remote.trusted ? { server: remote.url } : { server: '', refused: true };
      state.role = 'investor';
      B.apply(NS.TENANT_TEMPLATE);
      applyAppearance();
      render();
      return;
    }
    if (NS.session && NS.session.on) {
      // A page the integration server serves: the session and the firm's workspace first (session.js); no session → sign-in.
      document.getElementById('view').innerHTML = '<p class="cs-loading">Loading…</p>';
      NS.session.start().then(
        (s) => {
          state.role = initialRole();
          // The sign-in gate (signin.js): the set-up, the code or the sign-in page until the session is full; a reset,
          // invitation or confirmation link keeps its own page.
          const gated = NS.signin ? NS.signin.gate(state.route) : 'signin';
          if (s.ws) setClient(NS.session.workspaceId(), gated || undefined);
          else setClient(null, gated || location.hash.replace(/^#/, '') || 'signin');
        },
        () => setClient(null, 'signin')
      );
      return;
    }
    setClient(resolveClient());
  }

  NS.actions['close-dialog'] = () => closeDialog();
  NS.actions['nav-toggle'] = () => {
    state.navOpen = !state.navOpen;
    render();
  };
  NS.changes.client = (el) => {
    if (el.value === '__new') {
      el.value = state.clientId;
      go('console-new-client');
      return;
    }
    setClient(el.value, modeOf(state.route) === 'console' ? 'console' : 'overview');
  };
  NS.changes['demo-sponsor'] = (el) => {
    if (!el.value) return;
    state.role = E.owner;
    NS.store.set('role', state.role);
    setClient(el.value, 'console');
  };
  NS.changes['demo-role'] = (el) => {
    state.co = el.value === 'co-investor';
    state.role = state.co ? 'investor' : el.value;
    NS.store.set('role', state.role);
    const inv = ws().investors.find((x) => x.id === state.viewer);
    if (state.co) {
      // The co-investor goes straight to what waits for their signature; with nothing waiting, to the account's documents.
      const due = NS.esign ? NS.esign.pendingFor(ws(), inv.id) : [];
      go(due.length ? 'sign-' + due[0].id : 'documents');
      return NS.ui.toast(`Signed in as ${inv.coInvestor.name}`);
    }
    if (state.role === 'investor' && inv && inv.onboarding.status !== 'complete') NS.startOnboarding(inv.id);
    else go(homeFor(state.role));
    NS.ui.toast(state.role === 'investor' ? `Signed in as ${inv ? inv.title : 'an investor'}` : state.role === 'staff' ? 'Signed in as Carrow & Vale staff' : `Signed in as ${E.roleLabel[state.role].toLowerCase()} of ${ws().tenant.shortName}`);
  };
  NS.changes.viewer = (el) => {
    state.co = false;
    state.viewer = el.value;
    const inv = ws().investors.find((x) => x.id === el.value);
    if (inv && inv.onboarding.status !== 'complete') NS.startOnboarding(inv.id);
    else go('overview');
  };

  /** The signed-in person as the change log names them. */
  function actor() {
    const w = ws();
    const firm = w ? w.tenant.shortName : '';
    if (state.role === 'investor') {
      const inv = w && w.investors.find((i) => i.id === state.viewer);
      if (inv && state.co && inv.coInvestor) return `${inv.coInvestor.name} (co-investor)`;
      return inv ? `${inv.title} (investor)` : 'Investor';
    }
    if (E.managed) return state.role === 'staff' ? 'Carrow & Vale staff' : `${firm || 'Sponsor'} staff`;
    // The person signed in with this role (in the demo, switching to "team" acts as a team member, not the admin flagged current).
    const team = (w && w.team) || [];
    // The Owner is the team's member marked owner (saved before plan 15-08 with the role 'admin'), named as an admin as before.
    const mine = (m) => (state.role === 'owner' ? m.owner || m.role === 'owner' : m.role === state.role);
    const me = team.find((m) => m.current && mine(m)) || team.find((m) => mine(m) && m.status !== 'invited') || null;
    const what = state.role === 'admin' || state.role === 'owner' ? 'admin' : 'team';
    return me ? `${me.name} (${firm} ${what})` : `${firm} ${what}`;
  }

  NS.actions['diy-start-over'] = () => {
    NS.store.del('active');
    state.role = E.owner;
    NS.store.set('role', state.role);
    setClient(null, 'diy-start');
  };

  NS.app = { state, config, allowed, can, pageMode, roleRule: Object.freeze({ READ_ONLY_SAFE, ACTION_PERMISSION, refusalOf }), actor, render, go, setClient, useWorkspace, publishedServer, save, applyTenant, applyAppearance, setAppearance, setPath, getPath, ws, modeOf, storageNote };

  // Views register after this file loads, so boot once every script has run.
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else setTimeout(boot, 0);
})();
