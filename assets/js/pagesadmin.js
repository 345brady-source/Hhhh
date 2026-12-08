/*
 * Phase 19 contract header (plan 19-05). Body built by plan 19-18.
 * The lines below are 19-05-PLAN.md's interfaces block, word for word; the plan named builds the body under them.
 *
 * Module contract:
 * pagesadmin.js (19-18): Pages section panels: Start from a template, Every investor page (navigation), Custom pages, Sign-in and invitations, Emails, E-sign signer view
 */
(function (NS) {
  'use strict';
  if (!NS) return;
  NS.studio = NS.studio || {};
  const E = NS.EDITION || {};
  // The self-serve edition only (BR-01): diy.html and portal.html load this file; index.html never does.
  if (!E.diy || !NS.consoleKit || typeof NS.studio.panel !== 'function' || !NS.studio.draft) return;

  /*
   * The Pages section's own panels (19-UI-SPEC §8, §9 O17, O26, O30, O33, §12, §13.3, §14), registered through
   * NS.studio.panel; every change goes to the draft (NS.studio.draft) and reaches investors only on Publish.
   * 19-26 ("Supersedes and amends"): Start from a template is replaced by Brand Studio › Theme › Layout (19-30) and is not
   * drawn here.
   */
  const U = NS.ui;
  /** "1 change", "{n} changes" (fix-gate19a: one change is singular). */
  const changesN = (n) => `${n} ${n === 1 ? 'change' : 'changes'}`;
  const { h } = U;
  const D = NS.studio.draft;
  const S = () => NS.state;
  const W = () => NS.state.ws;
  const ROUTE = 'console-brand';
  const can = () => NS.app.can('configure');
  const PS = () => NS.pageSchema || {};
  const ui = () => (S().ui.pagesAdmin = S().ui.pagesAdmin || {});
  const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);

  // 19-UI-SPEC §14, word for word
  const SAY = {
    emptyPages: 'No custom pages yet. Add a page such as About us, Track record, Team or FAQ, built from blocks and shown in your investor menu.',
    refused: (field) => `This page could not be saved: ${field} is not valid. Undo the last change and try again.`,
    delAsk: (name) => `Delete the page ${name}? It is removed from the investor menu when you publish.`,
    delYes: 'Delete page',
    delNo: 'Keep page',
    arrange: 'Arrange this page',
    choose: 'Choose from your pictures',
    focal: 'Focal point and description',
    moveUp: 'Move up',
    moveDown: 'Move down',
    showsOn: 'Shows on',
    see: 'See it across the portal'
  };
  // The investor menu's fixed routes, today's labels and order (frame.js NAV, portal.js NAV).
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
  const SLUG = /^[a-z]+(-[a-z]+)*$/;
  const limit = (k, d) => (PS().LIMITS && typeof PS().LIMITS[k] === 'number' ? PS().LIMITS[k] : d);

  /* ---------- Shows on (studio.js's box, 19-UI-SPEC §8) ---------- */
  const showsOn = (list) => `<div class="st-shows"><p class="st-shows-h">${SAY.showsOn}</p><ul>${list.map((s) => `<li>${h(s)}</li>`).join('')}</ul><a class="st-see" href="#${ROUTE}" data-studio-go="preview">${SAY.see}</a></div>`;
  const ON = {
    type: ['Every investor page', 'Sign-in, invitation and activation', 'E-sign signer view', 'Data room'],
    header: ['Every investor page', 'Sign-in', 'Data room', 'E-sign signer view'],
    corners: ['Every investor page', 'Sign-in, invitation and activation', 'E-sign signer view', 'Data room'],
    color: ['Buttons', 'Links', 'Current page in the navigation', 'Charts', 'Email accent', 'E-sign signer view', 'Focus rings'],
    nav: ['Every investor page'],
    signin: ['Sign-in'],
    emails: ['Emails', 'Email accent']
  };

  /* ---------- custom pages (draft.custom) ---------- */
  function customList() {
    const c = D.get('pages.custom');
    return (Array.isArray(c) ? c : []).filter((x) => isObj(x) && typeof x.slug === 'string' && SLUG.test(x.slug) && typeof x.name === 'string' && x.name.trim());
  }

  /* ---------- the investor menu (theme.navItems: [{ route, label, shown }], 19-09) ---------- */
  /**
   * The menu as the draft holds it: [{ route, label, name, shown, fixed }]. Stored entries first in their order (labels cut
   * to 24), then the fixed routes not stored in today's order after the last fixed one, then the custom pages; Home first
   * and always shown (frame.js navItems reads the same list the same way).
   */
  function navList() {
    const fixed = NAV.filter(([k]) => NS.views && NS.views[k]).map(([route, name]) => ({ route, name, fixed: true }));
    const custom = customList().map((c) => ({ route: 'p-' + c.slug, name: c.name.trim().slice(0, LABEL_MAX).trim(), fixed: false }));
    const known = {};
    fixed.concat(custom).forEach((x) => (known[x.route] = x));
    const stored = D.get('theme.navItems');
    const order = [];
    const placed = {};
    (Array.isArray(stored) ? stored : []).forEach((x) => {
      if (!isObj(x) || typeof x.route !== 'string' || !known[x.route] || placed[x.route]) return;
      placed[x.route] = true;
      const own = typeof x.label === 'string' ? x.label.trim().slice(0, LABEL_MAX) : '';
      const k = known[x.route];
      order.push({ route: k.route, name: k.name, fixed: k.fixed, label: own || k.name, shown: x.route === 'overview' || x.shown !== false });
    });
    fixed.forEach((x) => {
      if (placed[x.route]) return;
      placed[x.route] = true;
      const lastFixed = order.reduce((n, y, i) => (y.fixed ? i + 1 : n), 0);
      order.splice(lastFixed, 0, Object.assign({}, x, { label: x.name, shown: true }));
    });
    custom.forEach((x) => {
      if (placed[x.route]) return;
      placed[x.route] = true;
      order.push(Object.assign({}, x, { label: x.name, shown: true }));
    });
    const home = order.findIndex((x) => x.route === 'overview');
    if (home > 0) order.unshift(order.splice(home, 1)[0]);
    return order;
  }
  const storeNav = (list) => D.set('theme.navItems', list.map((x) => ({ route: x.route, label: x.label, shown: x.route === 'overview' ? true : x.shown !== false })));

  function navPanel() {
    const list = navList();
    const err = ui().navErr || {};
    const rows = list
      .map((x, i) => {
        const id = `pa-nav-${i}`;
        const home = x.route === 'overview';
        const bad = err.route === x.route;
        const move = home
          ? ''
          : `<div class="pa-nav-move"><button class="cs-btn pa-move" type="button" data-action="nav-set" data-op="move" data-dir="up" data-route="${h(x.route)}" aria-describedby="${id}-name"${i <= 1 ? ' disabled' : ''}>${SAY.moveUp}</button><button class="cs-btn pa-move" type="button" data-action="nav-set" data-op="move" data-dir="down" data-route="${h(x.route)}" aria-describedby="${id}-name"${i >= list.length - 1 ? ' disabled' : ''}>${SAY.moveDown}</button></div>`;
        return `<li class="pa-nav-row" data-route="${h(x.route)}">
          <p class="pa-nav-name" id="${id}-name">${h(x.name)}</p>
          <label class="cs-field pa-nav-label" for="${id}"><span>Label</span><input id="${id}" type="text" maxlength="${LABEL_MAX}" value="${h(bad ? err.value : x.label)}" data-change="nav-set" data-op="label" data-route="${h(x.route)}"${bad ? ` aria-invalid="true" aria-describedby="${id}-err"` : ` aria-describedby="${id}-name"`}><span class="cs-error" id="${id}-err"${bad ? '' : ' hidden'}>${bad ? h(err.msg) : ''}</span></label>
          <label class="cs-check pa-nav-shown" for="${id}-shown"><input id="${id}-shown" type="checkbox" data-change="nav-set" data-op="shown" data-route="${h(x.route)}"${x.shown ? ' checked' : ''}${home ? ' disabled' : ''}><span>Shown</span></label>
          ${move}
        </li>`;
      })
      .join('');
    return `<ol class="pa-nav">${rows}</ol>`;
  }

  function customPanel() {
    const list = customList();
    const max = limit('custom', 8);
    const err = ui().addErr || '';
    const full = list.length >= max;
    const rows = list
      .map((c) => `<li class="pa-page"><p class="pa-page-name" id="pa-page-${h(c.slug)}">${h(c.name)}</p><div class="pa-page-acts"><a class="pa-link" href="#console-page-custom-${h(c.slug)}">${SAY.arrange}</a><button class="cs-btn cs-btn-danger" type="button" data-action="page-del" data-slug="${h(c.slug)}" aria-describedby="pa-page-${h(c.slug)}">${SAY.delYes}</button></div></li>`)
      .join('');
    return `${list.length ? `<ul class="pa-pages">${rows}</ul>` : `<p class="pa-empty">${SAY.emptyPages}</p>`}
      <div class="pa-add">
        <label class="cs-field pa-add-name" for="pa-page-name"><span>Page name</span><input id="pa-page-name" type="text" maxlength="${limit('pageName', 40)}" value="${h(ui().addName || '')}"${err ? ' aria-invalid="true" aria-describedby="pa-page-name-err"' : ''}${full ? ' disabled' : ''}><span class="cs-error" id="pa-page-name-err" role="alert"${err ? '' : ' hidden'}>${h(err)}</span></label>
        <button class="cs-btn" type="button" data-action="page-add"${full ? ' disabled' : ''}>Add a page</button>
      </div>`;
  }

  /* ---------- pictures (sign-in picture, email header) ---------- */
  const picImg = (id) => (id && NS.pictures && NS.pictures.img ? NS.pictures.img(id, { sizes: '240px' }) : '');
  /** The Home cover: the published home's first Hero picture, else today's home.hero (portal.js siPictureId's fallback). */
  function homeCover() {
    const t = D.applied();
    const home = t.pages && t.pages.published && t.pages.published.home;
    if (isObj(home)) {
      const hero = Array.isArray(home.blocks) ? home.blocks.find((b) => b && b.type === 'hero') : null;
      const p = hero && Array.isArray(hero.pictures) ? hero.pictures[0] : '';
      return typeof p === 'string' ? p : (p && p.id) || '';
    }
    return (t.home || {}).hero ? 'hero' : '';
  }
  function picField(key, label, id, fallback) {
    const img = picImg(id);
    const set = !!id && !!img;
    const fb = !set && fallback ? picImg(fallback) : '';
    return `<div class="cs-field cs-wide pa-pic"><span class="pa-pic-label">${label}</span>
      <div class="pa-pic-row">${set || fb ? `<div class="pa-thumb">${set ? img : fb}</div>` : ''}
        <div class="pa-pic-main">${set ? '' : `<p class="pa-pic-state">Not set</p>${fb ? '<p class="cs-hint">Home (cover block)</p>' : ''}`}
          <div class="cs-row"><button class="cs-btn" type="button" data-action="${key}" data-op="choose">${SAY.choose}</button>${set ? `<button class="cs-btn" type="button" data-action="${key}" data-op="focal">${SAY.focal}</button><button class="cs-btn" type="button" data-action="${key}" data-op="remove">Remove</button>` : ''}</div>
        </div>
      </div></div>`;
  }
  function signinPanel() {
    const id = D.get('signin.picture');
    return `${picField('signin-picture', 'Sign-in picture', typeof id === 'string' ? id : '', homeCover())}
      <ul class="pa-arrange"><li><span class="pa-arrange-name">Sign-in</span><a class="pa-link" href="#console-page-signin">${SAY.arrange}</a></li><li><span class="pa-arrange-name">Invitations and activation</span><a class="pa-link" href="#console-page-invitation">${SAY.arrange}</a></li></ul>`;
  }

  /* ---------- the invitation email thumbnail (emails.js, as preview19.js builds its email tile) ---------- */
  let mail = { key: '', url: '', html: '', busy: '' };
  function dataUrl(blob) {
    return new Promise((ok) => {
      const r = new FileReader();
      r.onload = () => ok(String(r.result || ''));
      r.onerror = () => ok('');
      r.readAsDataURL(blob);
    });
  }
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
  /** The invitation's data for the draft firm (the sample new-account invitation; opts.preview: no request). */
  function mailData() {
    const EM = NS.emails;
    if (!EM || !EM.KINDS || !EM.KINDS.invitation || typeof EM.firmFromTenant !== 'function') return null;
    const d = EM.KINDS.invitation.sample('new-account');
    d.firm = EM.firmFromTenant(D.applied());
    return d;
  }
  async function makeMail(key, d) {
    if (d.firm.header && d.firm.header.id) d.firm.header.src = await pictureData(d.firm.header.id);
    const html = NS.emails.render('invitation', d, { preview: true }).html;
    if (mail.busy !== key) return;
    if (mail.url) URL.revokeObjectURL(mail.url);
    mail = { key, url: URL.createObjectURL(new Blob([html], { type: 'text/html' })), html, busy: '' };
    fillMail();
  }
  function fillMail() {
    const f = document.getElementById('pa-mail');
    const d = f ? mailData() : null;
    if (!d) return;
    const key = JSON.stringify(d);
    if (mail.key === key && mail.url) {
      if (f.getAttribute('src') !== mail.url) f.setAttribute('src', mail.url);
      return;
    }
    if (mail.busy === key) return;
    mail.busy = key;
    makeMail(key, d);
  }
  function emailsPanel() {
    const id = D.get('email.header');
    const accent = D.get('email.accent') === true;
    return `${picField('email-header', 'Email header picture', typeof id === 'string' ? id : '', '')}
      <label class="cs-check cs-wide" for="pa-accent"><input id="pa-accent" type="checkbox" data-change="studio-set" data-path="email.accent"${accent ? ' checked' : ''}><span>Email accent</span></label>
      <div class="pa-mail-box"><iframe id="pa-mail" class="pa-mail" title="Invitation email" sandbox="allow-same-origin" tabindex="-1"></iframe></div>`;
  }

  /* ---------- E-sign signer view: the theme settings that reach it, nothing of its own ---------- */
  const ESIGN = [
    ['Typeface', 'theme', 'Theme', ON.type],
    ['Header color', 'theme', 'Theme', ON.header],
    ['Corners', 'theme', 'Theme', ON.corners],
    ['Color', 'assets', 'Brand assets', ON.color]
  ];
  const esignPanel = () => `<ul class="pa-esign">${ESIGN.map(([n, sec, secName, on]) => `<li><h3>${n}</h3><p class="pa-esign-in"><a class="pa-link" href="#${ROUTE}" data-studio-go="${sec}">${secName}</a></p>${showsOn(on)}</li>`).join('')}</ul>`;

  /* ---------- registration (§8 order with the page list first: list, nav, custom, signin, home, onboarding, esign, emails, support) ---------- */
  NS.studio.panel('pages', 'nav', { title: 'Every investor page', showsOn: ON.nav, order: 12, render: navPanel });
  NS.studio.panel('pages', 'custom', { title: 'Custom pages', order: 14, render: customPanel });
  NS.studio.panel('pages', 'signin', { title: 'Sign-in and invitations', showsOn: ON.signin, order: 16, render: signinPanel });
  NS.studio.panel('pages', 'esign', { title: 'E-sign signer view', order: 70, render: esignPanel });
  NS.studio.panel('pages', 'emails', { title: 'Emails', showsOn: ON.emails, order: 80, render: emailsPanel });

  // after each draw of the studio: the email thumbnail gets its address
  const prevView = NS.views[ROUTE] || {};
  const prevAfter = prevView.after;
  NS.views[ROUTE] = Object.assign({}, prevView, {
    after(param) {
      if (typeof prevAfter === 'function') prevAfter.call(this, param);
      fillMail();
    }
  });

  /* ---------- handlers (configure keys, app.js ROLES TABLE row) ---------- */
  const focusAfter = (sel) => {
    const el = document.querySelector(sel);
    if (el && !el.disabled) el.focus({ preventScroll: true });
  };
  /** The draft bar's count and its two buttons, updated in place (studio.js draws the bar; its words are §14's). */
  function barNow() {
    const n = D.count();
    const s = document.querySelector('#view .st-draft-text strong');
    if (s) s.textContent = `${changesN(n)} not yet published.`;
    document.querySelectorAll('#view .st-draft [data-action="studio-discard"], #view .st-draft [data-action="studio-publish"]').forEach((b) => (b.disabled = !n));
  }
  function navSet(el) {
    if (!can()) return;
    const op = el.getAttribute('data-op');
    const route = el.getAttribute('data-route');
    const list = navList();
    const i = list.findIndex((x) => x.route === route);
    if (i < 0) return;
    if (op === 'label') {
      // a text field changes on blur: the row is updated in place (a full draw would replace the field being left)
      const v = String(el.value || '').trim();
      const err = document.getElementById(el.id + '-err');
      const name = document.getElementById(el.id + '-name');
      if (v.length > LABEL_MAX) {
        ui().navErr = { route, value: String(el.value || ''), msg: `Enter a label of up to ${LABEL_MAX} characters.` };
        el.setAttribute('aria-invalid', 'true');
        el.setAttribute('aria-describedby', el.id + '-err');
        if (err) {
          err.textContent = ui().navErr.msg;
          err.hidden = false;
        }
        return;
      }
      ui().navErr = null;
      el.removeAttribute('aria-invalid');
      if (name) el.setAttribute('aria-describedby', name.id);
      if (err) {
        err.textContent = '';
        err.hidden = true;
      }
      list[i].label = v || list[i].name;
      if (!v) el.value = list[i].name;
      storeNav(list);
      barNow();
      return;
    }
    if (op === 'shown') {
      if (route === 'overview') return;
      list[i].shown = !!el.checked;
      storeNav(list);
      NS.app.render();
      focusAfter(`#view .pa-nav-row[data-route="${route}"] input[type="checkbox"]`);
      return;
    }
    if (op === 'move') {
      const dir = el.getAttribute('data-dir');
      const j = dir === 'up' ? i - 1 : i + 1;
      // Home stays first: nothing moves above it, and it does not move
      if (route === 'overview' || j < 1 || j >= list.length) return;
      list.splice(j, 0, list.splice(i, 1)[0]);
      storeNav(list);
      NS.app.render();
      // focus stays on the moved row: the same button, or the other one when this end is reached
      const row = `#view .pa-nav-row[data-route="${route}"]`;
      const same = document.querySelector(`${row} [data-dir="${dir}"]`);
      focusAfter(same && !same.disabled ? `${row} [data-dir="${dir}"]` : `${row} [data-dir="${dir === 'up' ? 'down' : 'up'}"]`);
    }
  }
  NS.actions['nav-set'] = navSet;
  NS.changes['nav-set'] = navSet;

  NS.actions['page-add'] = () => {
    if (!can()) return;
    const field = document.getElementById('pa-page-name');
    const name = String((field && field.value) || '').trim();
    const list = customList();
    if (list.length >= limit('custom', 8)) return;
    const slug = PS().slug ? PS().slug(name) : '';
    const fail = () => {
      ui().addName = field ? field.value : name;
      ui().addErr = SAY.refused('Page name');
      NS.app.render();
      focusAfter('#pa-page-name');
    };
    if (!name || name.length > limit('pageName', 40) || !slug || !SLUG.test(slug) || list.some((c) => c.slug === slug)) return fail();
    const next = list.concat([{ slug, name }]);
    if (PS().validate) {
      // the page list's own rules (19-07: at most 8, letters and hyphens, never repeated, plain names within 40)
      const doc = { version: 1, page: 'custom:' + slug, blocks: [] };
      const r = PS().validate(doc, { pictures: [], offerings: [] });
      if (!r || r.ok !== true) return fail();
    }
    ui().addName = '';
    ui().addErr = '';
    D.set('pages.custom', next);
    D.set('pages.custom:' + slug, { version: 1, page: 'custom:' + slug, blocks: [] });
    // its menu entry (navList places the new page after the others; the stored list now names it)
    storeNav(navList());
    location.hash = 'console-page-custom-' + slug;
  };
  NS.actions['page-del'] = (el) => {
    if (!can()) return;
    const slug = el.getAttribute('data-slug');
    const c = customList().find((x) => x.slug === slug);
    if (!c) return;
    ui().deleting = slug;
    U.dialog(
      `<div class="dlg-head"><div><h2>${h(SAY.delAsk(c.name.trim()))}</h2></div><button class="icon-btn" type="button" data-action="close-dialog" aria-label="Close">${U.icon('close')}</button></div>
      <div class="dlg-body"><div class="cs-row cs-row-end"><button class="cs-btn cs-btn-danger" type="button" data-action="page-del-yes" data-slug="${h(slug)}">${SAY.delYes}</button><button class="cs-btn" type="button" data-action="close-dialog" autofocus>${SAY.delNo}</button></div></div>`,
      'dlg-es'
    );
  };
  NS.actions['page-del-yes'] = (el) => {
    if (!can()) return;
    const slug = el.getAttribute('data-slug') || ui().deleting;
    ui().deleting = '';
    U.closeDialog();
    const list = customList();
    if (!list.some((c) => c.slug === slug)) return;
    // the page's draft document goes with it (a draft page is never written for a page that is not listed)
    const t = W().tenant;
    if (t.draft && isObj(t.draft.pages)) {
      delete t.draft.pages['custom:' + slug];
      if (!Object.keys(t.draft.pages).length) delete t.draft.pages;
    }
    D.set('pages.custom', list.filter((c) => c.slug !== slug));
    storeNav(navList().filter((x) => x.route !== 'p-' + slug));
    NS.app.render();
  };

  /** Sign-in picture and email header: choose (the picture chooser), focal (its editor), remove. */
  function pictureKey(path, slot) {
    return async (el) => {
      if (!can()) return;
      const op = el.getAttribute('data-op') || 'choose';
      const now = D.get(path);
      if (op === 'remove') {
        D.set(path, '');
        NS.app.render();
        return;
      }
      if (op === 'focal') {
        if (typeof now === 'string' && now && NS.studio.focalEditor) await NS.studio.focalEditor(now, { slot });
        return;
      }
      if (!NS.studio.choosePicture) return;
      const id = await NS.studio.choosePicture({ slot });
      // '' when the chooser is closed without a choice: the setting stays as it was
      if (!id) return;
      D.set(path, id);
      if (S().route === ROUTE) NS.app.render();
    };
  }
  NS.actions['signin-picture'] = pictureKey('signin.picture', 'signin');
  NS.actions['email-header'] = pictureKey('email.header', 'email');

  NS.pagesAdmin = { navList, customList, mail: () => ({ url: mail.url, html: mail.html }) };
})(window.CVPortal);
