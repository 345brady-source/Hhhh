/*
 * Phase 19 contract header (plan 19-05). Body built by plan 19-09.
 * The lines below are 19-05-PLAN.md's interfaces block, word for word; the plan named builds the body under them.
 *
 * Module contract:
 * frame.js (19-09): NS.frame = { shell(inner, active, opts) -> HTML, footer() -> HTML, navItems(t) -> [{ route, label }], applyBody(t) }
 *
 * Markup contract:
 * Investor frame root: `<div class="ip">` inside body.edition-diy with body classes
 * pnav-tabs|pnav-strip|pnav-menu, dens-compact|dens-standard|dens-generous, btn-filled|btn-outlined, foot-columns|foot-single.
 * Plan 19-31: looks A and B are retired; the direction and desktop header classes are gone (the layout sets the header).
 * Plan 19-29 (19-26 L6): applyBody also adds `lay lay-<key>` (NS.brand.layoutOf(t).layout) in the self-serve edition, on every
 * page that calls it (the investor frame, sign-in, the flows).
 * Plan 19-43 (19-26 L6): the layout sets the header's shape. applyBody adds
 * `lay-hc-<nav>` (lookOf(t).nav: the Header color) where LAYOUTS[layout].mastSurface is true, so investor19.css sets
 * --lay-mast-bg from it. The shell root is `ip pt`. The lockup is the dark variant where the layout's mast is dark
 * (LAYOUTS mast 'dark', unless the Header color White fills that mast) or the page is dark. Plan 19-31: also where the layout
 * lays its mast on Home's cover photo (MAST_ON_COVER) and Home draws its cover, whatever the Header color. The flows that call neither
 * applyBody nor the frame (join, coinvestor, the data room, the tax link) get the classes from a load and a hashchange
 * listener here, run after the route's own render. The header's order in the document: lockup, Menu (phones only), the
 * tabs, Ask me anything, the investor; the grid places them as before.
 * Plan 19-20: "the page is dark" is the dark appearance in effect on the page (data-theme dark, or prefers-color-scheme dark
 * with no data-theme light: the rule brand.js apply() writes its dark tokens under), and the investor pages are drawn again
 * when the system's scheme changes. headDark(t): whether the header row of a page outside the frame (the data room, the
 * co-investor page, the tax link) sits on a dark ground: the Header color Brand color or Graphite fills a layout's header
 * surface (lay-hc-<nav>), the layout's own scheme is dark, or the page is dark.
 */
/*
 * The self-serve investor frame (plan 19-09; 19-UI-SPEC §2, §4, §5, §7 Frame row, §13.1, §15). portal.js's shell() and
 * footer() hand over to it in the self-serve edition only (two guarded lines); the managed edition never loads this file.
 * Contract changes made here by the owning plan (plan check pass 4): the header colour is the string tenant.theme.nav read
 * through lookOf(t).nav; the
 * menu list is its own key, tenant.theme.navItems: [{ route, label (<= 24), shown }].
 * Kept hooks other checks select: #pt-nav and .pt-nav on the nav of the investor tabs (one element), .pt-nav-out on its Sign
 * out, .pt-menu on the Menu button where a Menu exists, .pt-foot on the footer.
 */
(function (NS) {
  'use strict';
  if (!NS) return;
  NS.frame = NS.frame || {};

  const diy = () => !!(NS.EDITION && NS.EDITION.diy);
  const esc = (s) => (NS.ui && NS.ui.h ? NS.ui.h(s) : String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]));
  const icon = (n) => (NS.ui && NS.ui.icon ? NS.ui.icon(n) : '');
  const W = () => NS.state && NS.state.ws;
  const T = () => (W() && W().tenant) || {};

  // Today's seven tabs, labels and order (portal.js NAV): the defaults of tenant.theme.navItems.
  const NAV = [
    ['overview', 'Home'],
    ['investments', 'Investments'],
    ['distributions', 'Distributions'],
    ['documents', 'Documents'],
    ['updates', 'Updates'],
    ['messages', 'Messages'],
    ['account', 'Account']
  ];
  const LABEL_MAX = 24;
  // The bottom tab bar's glyphs (the portal's own icon set).
  const GLYPH = { overview: 'building', investments: 'trend', distributions: 'bank', documents: 'file' };
  const BODY = ['pnav-tabs', 'pnav-strip', 'pnav-menu', 'dens-compact', 'dens-standard', 'dens-generous', 'btn-filled', 'btn-outlined', 'foot-columns', 'foot-single'];
  // plan 19-29 (19-26 L6): 'lay' and 'lay-<key>' of the tenant's layout (NS.brand.layoutOf), beside today's classes
  // plan 19-43: and 'lay-hc-<nav>' (the Header color) where the layout draws a header surface (LAYOUTS mastSurface)
  const layClasses = () => ['lay', 'lay-hc-light', 'lay-hc-brand', 'lay-hc-graphite'].concat(NS.brand && NS.brand.LAYOUTS ? Object.keys(NS.brand.LAYOUTS).map((k) => 'lay-' + k) : []);
  /** The tenant's layout entry of NS.brand.LAYOUTS ({ mastSurface, mast, ... }), or null. */
  const layoutOfT = (t) => (NS.brand && NS.brand.layoutOf && NS.brand.LAYOUTS ? NS.brand.LAYOUTS[NS.brand.layoutOf(t).layout] || null : null);
  // plan 19-31 (19-43 deviation 3, 19-33 deviation 3): the layouts whose Home lays the mast on its cover photo
  // (layout-cinematic.css: .ip:has(.ip-home[data-layout="cinematic"]:not(.ip-nocover)) .ip-head), so there the mast is dark
  // whatever the Header color, and an uploaded logo shows its dark-ground variant
  const MAST_ON_COVER = ['cinematic'];

  const lookOf = (t) => NS.brand.lookOf(t || {});

  /** The body classes of the markup contract for tenant t; removed when the edition is not self-serve. */
  let lastT = null;
  function applyBody(t) {
    if (typeof document === 'undefined' || !document.body) return;
    lastT = t || null;
    const cl = document.body.classList;
    BODY.concat(layClasses()).forEach((c) => cl.remove(c));
    if (!diy() || !t || !NS.brand || !NS.brand.lookOf) return;
    const k = lookOf(t);
    ['pnav-' + k.phoneNav, 'dens-' + k.density, 'btn-' + k.buttons, 'foot-' + k.footer.layout].forEach((c) => cl.add(c));
    if (NS.brand.layoutOf) ['lay', 'lay-' + NS.brand.layoutOf(t).layout].forEach((c) => cl.add(c));
    const L = layoutOfT(t);
    if (L && L.mastSurface) cl.add('lay-hc-' + k.nav);
  }

  // plan 19-43: the flows that call neither applyBody nor the frame (join, coinvestor, the data room, the tax link) take the
  // body classes after the route's own render (app.js renders in its own hashchange and DOMContentLoaded handlers); console
  // pages are left as the console draws them. Without a workspace (a signed-out page such as the served sign-in) the
  // tenant the page last applied itself is kept, so its own classes are not replaced by the defaults.
  const afterRoute = () =>
    setTimeout(() => {
      if (!diy() || !document.body || document.body.classList.contains('mode-console')) return;
      applyBody(W() && W().tenant ? W().tenant : lastT || {});
    }, 0);
  if (typeof window !== 'undefined' && window.addEventListener) {
    window.addEventListener('load', afterRoute);
    window.addEventListener('hashchange', afterRoute);
  }

  /** The published custom pages of tenant t, in the stored order: [{ route: 'p-<slug>', label }]. */
  function customPages(t) {
    const pages = t.pages && typeof t.pages === 'object' ? t.pages : {};
    const pub = pages.published && typeof pages.published === 'object' ? pages.published : {};
    const list = Array.isArray(pages.custom) ? pages.custom : [];
    const seen = {};
    return list
      .filter((c) => c && typeof c.slug === 'string' && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(c.slug) && typeof c.name === 'string' && c.name.trim() && pub['custom:' + c.slug])
      .filter((c) => (seen[c.slug] ? false : (seen[c.slug] = true)))
      .map((c) => ({ route: 'p-' + c.slug, label: c.name.trim() }));
  }

  /**
   * The investor tabs: [{ route, label, count }]. tenant.theme.navItems (read only when it is an array) gives labels (up to
   * 24 characters), order and shown; Home is always first and always shown; a fixed route renamed is never removed; routes
   * not stored keep today's order after the stored ones; only routes whose page exists are drawn; then the published custom
   * pages (a stored entry 'p-<slug>' places one, else they follow in their own order).
   */
  function navItems(t) {
    t = t || {};
    const th = t.theme && typeof t.theme === 'object' ? t.theme : {};
    const fixed = NAV.filter(([k]) => NS.views && NS.views[k]).map(([route, label]) => ({ route, label }));
    const custom = customPages(t);
    const all = fixed.concat(custom);
    const known = {};
    all.forEach((x) => (known[x.route] = x));
    const stored = Array.isArray(th.navItems) ? th.navItems : [];
    const order = [];
    const placed = {};
    stored.forEach((x) => {
      if (!x || typeof x !== 'object' || typeof x.route !== 'string' || !known[x.route] || placed[x.route]) return;
      placed[x.route] = true;
      const own = typeof x.label === 'string' ? x.label.trim().slice(0, LABEL_MAX) : '';
      order.push({ route: x.route, label: own || known[x.route].label, shown: x.route === 'overview' || x.shown !== false });
    });
    // routes not stored: the fixed ones in today's order after the stored fixed ones, the custom pages after everything
    fixed.forEach((x) => {
      if (placed[x.route]) return;
      placed[x.route] = true;
      const lastFixed = order.reduce((n, y, i) => (y.route.indexOf('p-') === 0 ? n : i + 1), 0);
      order.splice(lastFixed, 0, { route: x.route, label: x.label, shown: true });
    });
    custom.forEach((x) => {
      if (placed[x.route]) return;
      placed[x.route] = true;
      order.push({ route: x.route, label: x.label, shown: true });
    });
    const home = order.findIndex((x) => x.route === 'overview');
    if (home > 0) order.unshift(order.splice(home, 1)[0]);
    const count = (k) => {
      const f = NS.navCounts && NS.navCounts[k];
      const n = f && W() ? f(W()) || 0 : 0;
      return n > 0 ? n : 0;
    };
    return order.filter((x) => x.shown).map((x) => ({ route: x.route, label: x.label, count: count(x.route) }));
  }

  const countHTML = (n) => (n > 0 ? ` <span class="cs-nav-count" aria-label="${n} need attention">${n}</span>` : '');
  const tab = (x, active) => `<a href="#${esc(x.route)}"${active === x.route ? ' aria-current="page"' : ''}><span class="ip-tab-label">${esc(x.label)}</span>${countHTML(x.count)}</a>`;
  const ask = () => `<button class="help-entry" type="button" data-action="help-open" aria-haspopup="dialog">${icon('search')}<span>Ask me anything</span></button>`;
  const menuButton = (open, extra) => `<button class="pt-menu ${extra}" type="button" data-action="nav-toggle" aria-controls="pt-nav" aria-expanded="${open}">${icon('menu')}<span>Menu</span></button>`;
  /** The dark appearance in effect on the page: data-theme dark, or the system's dark scheme where data-theme is not light. */
  const darkScheme = () => {
    if (typeof document === 'undefined') return false;
    const a = document.documentElement.getAttribute('data-theme');
    if (a === 'dark' || a === 'light') return a === 'dark';
    try {
      return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    } catch (e) {
      return false;
    }
  };
  const darkPage = (t) => t.appearance === 'dark' || darkScheme();
  /** plan 19-20: the header row of a page outside the frame (.pt-auth > .pt-head) sits on a dark ground. */
  function headDark(t) {
    t = t || {};
    const L = layoutOfT(t);
    const nav = lookOf(t).nav;
    return (!!L && L.mastSurface && nav !== 'light') || (!!L && L.scheme === 'dark' && document.documentElement.getAttribute('data-theme') !== 'light') || darkPage(t);
  }

  /**
   * The frame of every signed-in investor page in the self-serve edition: `<div class="ip">`, the header of
   * lookOf(t).header in the colour lookOf(t).nav, the phone navigation of lookOf(t).phoneNav, main (opts.banner above the
   * page content) and the footer.
   */
  function shell(inner, active, opts) {
    const t = T();
    applyBody(t);
    const k = lookOf(t);
    const kit = NS.portalKit || {};
    const inv = kit.viewer ? kit.viewer() : null;
    const S = NS.state || {};
    const me = inv ? (S.co && inv.coInvestor ? inv.coInvestor.name : inv.contact) : '';
    const banner = (opts && opts.banner) || '';
    const open = !!S.navOpen;
    const items = navItems(t);
    // the dark lockup where the layout's mast is dark (L4 Logo: the dark variant on dark grounds); a White Header color fills
    // a header surface with the light ground, so there the light lockup stays
    const L = layoutOfT(t);
    const key = L ? NS.brand.layoutOf(t).layout : '';
    const onCover = MAST_ON_COVER.indexOf(key) >= 0 && String(inner).indexOf(`<div class="ip-home" data-layout="${key}"`) >= 0;
    const darkMast = !!L && L.mast === 'dark' && (onCover || !(L.mastSurface && k.nav === 'light'));
    const dark = darkMast || darkPage(t);
    const name = `${esc(t.name)} ${esc(t.portalName)}`;
    const logo = `<a class="ip-logo" href="#overview" aria-label="${name}"><span class="ip-lock-full">${NS.brand.lockup(t, { dark })}</span><span class="ip-lock-compact">${NS.brand.lockup(t, { dark, compact: true })}</span></a>`;
    const who = `<div class="ip-who">${inv ? `<span class="ip-who-id"><span class="ip-who-name">${esc(me)}</span>${inv.title && inv.title !== me ? `<span class="ip-who-acct">${esc(inv.title)}</span>` : ''}</span>` : ''}<a class="ip-out" href="#sign-in">Sign out</a></div>`;
    const nav = `<div class="ip-tabs"><nav class="pt-nav ip-nav" id="pt-nav" aria-label="${esc(t.portalName)}">${items.map((x) => tab(x, active)).join('')}<a class="pt-nav-out" href="#sign-in">Sign out</a></nav></div>`;
    // .pt kept on the root: BRAND MARKS and FOUNDATION LOOK find the investor page by it.
    // The rail is not a top header, so it does not carry pt-head (esign.js keeps its signing bar under a sticky .pt-head).
    // plan 19-43: the keyboard order of the layouts' header (lockup, the tabs, Ask me anything, the investor); the phone Menu
    // sits before the tabs it opens. Every layout header is a top header (pt-head: esign.js keeps its signing bar under it).
    const head = `<header class="ip-head pt-head"><div class="ip-bar" aria-hidden="true"></div>${logo}${k.phoneNav === 'menu' ? menuButton(open, 'ip-menu') : ''}${nav}${ask()}${who}</header>`;
    let bar = '';
    if (k.phoneNav === 'tabs') {
      const four = items.slice(0, 4);
      bar = `<nav class="ip-tabbar" aria-label="${esc(t.portalName)}">${four.map((x) => `<a href="#${esc(x.route)}"${active === x.route ? ' aria-current="page"' : ''}>${icon(GLYPH[x.route] || 'file')}<span>${esc(x.label)}</span></a>`).join('')}${menuButton(open, 'ip-tabbar-menu')}</nav>`;
    }
    return `<div class="ip pt${open ? ' nav-open' : ''}${dark ? ' ip-lock-dark' : ''}">
      ${head}
      <div class="ip-body">
        <main class="ip-main pt-main${banner ? ' pt-main-banner' : ''}" id="main" tabindex="-1">${banner}<div class="pt-wrap ip-wrap">${inner}</div></main>
        ${footer()}
      </div>
      ${bar}
    </div>`;
  }

  /** The footer links stored in tenant.theme.footer.links: https only, a label, at most 4; [{ url, label }]. */
  function footLinks(k) {
    return k.footer.links
      .map((l) => {
        if (!l || typeof l !== 'object' || typeof l.label !== 'string' || !l.label.trim() || typeof l.url !== 'string') return null;
        try {
          const u = new URL(l.url.trim());
          if (u.protocol !== 'https:' || u.username || u.password) return null;
          return { url: u.href, label: l.label.trim() };
        } catch (e) {
          return null;
        }
      })
      .filter(Boolean)
      .slice(0, 4);
  }

  /**
   * The self-serve footer (19-UI-SPEC §7, §13.1): the support line, the sponsor's links (https, same tab, label as text),
   * the disclosure and the legal line with Security; layout Columns or Single line (body class foot-*); no 'Powered by'.
   */
  function footer() {
    const t = T();
    applyBody(t);
    const k = lookOf(t);
    const s = t.support || {};
    const support = [s.team, s.phone, s.email, s.hours].filter(Boolean);
    const links = footLinks(k);
    return `<footer class="pt-foot ip-foot"><div class="ip-foot-in">
      ${support.length ? `<div class="pt-foot-row ip-foot-row ip-foot-support">${support.map((x) => `<span>${esc(x)}</span>`).join('')}</div>` : ''}
      ${links.length ? `<div class="ip-foot-row ip-foot-links">${links.map((l) => `<a href="${esc(l.url)}">${esc(l.label)}</a>`).join('')}</div>` : ''}
      ${t.disclaimer ? `<p class="ip-foot-disc">${esc(t.disclaimer)}</p>` : ''}
      <p class="pt-foot-legal ip-foot-legal">© ${new Date().getFullYear()} ${esc(t.legalName)} · <a href="#security">Security</a></p>
    </div></footer>`;
  }

  NS.frame.shell = shell;
  NS.frame.footer = footer;
  NS.frame.navItems = (t) => navItems(t).map((x) => ({ route: x.route, label: x.label, count: x.count }));
  NS.frame.applyBody = applyBody;
  NS.frame.headDark = headDark;
  // plan 19-20: the system's scheme changing redraws the investor page (its lockups follow the appearance)
  try {
    if (typeof window !== 'undefined' && window.matchMedia) {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      const redraw = () => {
        if (diy() && document.body && !document.body.classList.contains('mode-console') && NS.app && NS.app.render) NS.app.render();
      };
      if (mq.addEventListener) mq.addEventListener('change', redraw);
      else if (mq.addListener) mq.addListener(redraw);
    }
  } catch (e) {
    /* no matchMedia: nothing to follow */
  }
})(window.CVPortal);
