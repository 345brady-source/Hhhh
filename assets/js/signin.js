/*
 * The sign-in screens (plan 15-07, SE-01, SE-02, SE-04, SE-13): sign-in, the two-step set-up with the typed key, the
 * recovery codes shown once, and the code at every later sign-in; the boot gate that keeps the console closed until the
 * person's session is full. Self-serve pages only (diy.html, portal.html); loaded after session.js and totp.js.
 *
 * On a page the integration server serves (NS.session.on) every password and code is checked by the server and its own
 * sentences are shown as sent. In the no-server preview the same screens check on this device only, for a portal whose
 * Owner was enrolled here (NS.signin.demo), and each such screen says so; nothing is sent anywhere.
 *
 *   NS.signin.gate(route)   the route to show instead, or '' when the person may go on
 *   NS.signin.bar()         the person bar of a console page ('' when there is no signed-in person)
 *   NS.signin.setup(aud), NS.signin.code(aud)   the set-up and code screens for an audience ('console' | 'investor')
 */
(function (NS) {
  'use strict';
  const E = NS.EDITION || {};
  if (!E.diy) return;
  const U = NS.ui;
  const h = U.h;

  /** The only sentences these screens add; every refusal is the server's own. */
  const SAY = {
    demo: 'Demo: sign-in and two-step codes are checked on this device only.',
    fields: 'Fill in every field.',
    wrong: 'The email or password is not right.',
    common: 'That password is too common. Choose another.',
    differ: 'The two passwords are not the same.',
    saved: 'Your new password is saved. Sign in with it.',
    confirmed: 'Your email address is confirmed.',
    changed: 'Your new password is saved.'
  };
  const SIGNIN_VIEWS = ['signin', 'signin-code', 'signin-setup', 'signin-codes'];
  const OPEN = ['reset', 'accept', 'confirm'];

  const served = () => !!(NS.session && NS.session.on);
  const api = (m, p, b) => NS.session.api(m, p, b);
  const go = (r) => NS.app.go(r);

  let stageNow = null; // served: the stage after this page's own calls (null: the session's as NS.session.start() read it)
  let shown = null; // the ten recovery codes, held only until 'I have saved them'
  let pending = null; // the set-up's { key, otpauth }
  let firms = null; // 'choose': the firms the email and password match
  let typed = null; // { email, password } while a firm is being chosen
  let audience = 'console';
  let firmName = ''; // the firm as the set-up names it (the authenticator app's issuer), for the codes file's name
  let rephone = false; // a full session setting up two-step again ('Set up on a new phone', plan 15-16)
  let returnTo = ''; // where 'I have saved them' leads when the codes were asked for from Sign-in and security

  /* ---------- where the person is ---------- */
  const me = () => (served() && NS.session.me ? NS.session.me() : null);
  function stage() {
    if (served()) return stageNow !== null ? stageNow : me() ? me().stage : '';
    const w = NS.app.ws ? NS.app.ws() : null;
    return w && demoSess.ws === w.tenant.id ? demoSess.stage : '';
  }
  function home() {
    if (served()) return NS.session.role() === 'investor' ? 'overview' : 'console';
    return 'console';
  }
  /** The route for a stage: the set-up, the code, or the sign-in page; '' once the session is full. */
  function want(st, key) {
    if (st === 'full') {
      if (key === 'signin-codes' && shown) return '';
      if (key === 'signin-setup' && rephone) return ''; // 'Set up on a new phone' (plan 15-16)
      return SIGNIN_VIEWS.indexOf(key) >= 0 || key === 'diy-start' ? home() : '';
    }
    const to = st === 'setup' ? 'signin-setup' : st === 'code' ? 'signin-code' : 'signin';
    return key === to ? '' : to;
  }
  function gate(key) {
    if (OPEN.indexOf(key) >= 0) return served() ? '' : home(); // their links come from a server's email
    const v = NS.views[key];
    const mine = SIGNIN_VIEWS.indexOf(key) >= 0;
    if (served()) {
      // Pages a link opens on its own (an investor's invitation, a signing link) keep their own checks.
      if (!mine && v && v.standalone && key !== 'diy-start') return '';
      // The sign-up form is open to a visitor with no session (plan 15-16: it signs up through the server).
      if (key === 'diy-start' && !stage()) return '';
      // A closed portal (plan 15-20): the closed page only. A full session whose workspace could not be read is asked why there.
      if (stage() === 'full' && (closed || (!shown && !rephone && (!mine || key === 'signin') && !heldWs()))) return key === 'console-closed' ? '' : 'console-closed';
      return want(stage(), key);
    }
    // The preview: only a portal whose Owner was enrolled on this device signs in; sample portals keep the demo bar.
    const w = NS.app.ws ? NS.app.ws() : null;
    if (!w || !demoHolder(w)) return mine ? home() : '';
    if (!mine && v && v.standalone) return '';
    return want(stage(), key);
  }

  /** After the session is full: the session and the firm's workspace, then the console (or the investor's portal). */
  function finish() {
    const back = returnTo; // Sign-in and security, when the codes or the new phone were asked for there
    returnTo = '';
    if (!served()) return go(back || home());
    NS.session.start().then(
      (s) => {
        stageNow = null;
        NS.app.state.role = NS.session.role();
        // home() only now: the person (console or investor) is known once the session is read
        if (s.ws) NS.app.setClient(NS.session.workspaceId(), back && NS.session.role() !== 'investor' ? back : home());
        else go(want(s.stage, ''));
      },
      (e) => {
        stageNow = null;
        if (e && e.code === 'closed') return showClosed(e); // a closed portal (plan 15-20)
        go('signin');
      }
    );
  }
  function toStage(st) {
    stageNow = st;
    if (st === 'full') return finish();
    go(st === 'setup' ? 'signin-setup' : st === 'code' ? 'signin-code' : 'signin');
  }

  /* ---------- the page around each screen ---------- */
  const wordmark = () => `<span class="sd-brand">${NS.CV_MARK}<span class="sd-word">Carrow &amp; Vale</span></span>`;
  const demoLine = () => (served() ? '' : `<p class="sg-demo">${SAY.demo}</p>`);
  const errLine = () => '<p class="sg-error" id="sg-error" role="alert" hidden></p>';
  function page(inner, out) {
    if (audience === 'investor') {
      const w = NS.app.ws ? NS.app.ws() : null;
      const t = w ? w.tenant : null;
      const firm = t || (NS.signinFirm ? NS.signinFirm() : null);
      // 19-49: a screen opened fresh with no name to show (no session yet) takes the firm's lockup from its brand
      const named = h((me() && me().workspace && me().workspace.name) || '');
      const logo = t && NS.brand ? NS.brand.lockup(t) : named || (firm && NS.brand ? NS.brand.lockup(firm) : '');
      // Plan 19-12: class tokens only, so investor19.css gives these screens its header row and type (plan 19-31: the header colour
      // comes from the body's lay-hc-<nav>, frame.js applyBody).
      const look = firm;
      // 19-49: a screen opened fresh (an emailed link) asks for the firm's brand; the screen is drawn again when it arrives
      if (!look && NS.signinBrand) NS.signinBrand();
      if (look && NS.frame && NS.frame.applyBody) NS.frame.applyBody(look);
      const hc = look && NS.brand && NS.brand.lookOf ? ' ip-si' : '';
      // 19-49: a published sign-in form variant (portal.js NS.signinVariant): the sign-in page's picture and form ground here too
      const v = hc && NS.signinVariant ? NS.signinVariant(look) : null;
      if (v) {
        const alt = /\salt="[^"]+"/.test(v.art);
        // the picture gets its source (or the engraved ground) once the screen is in place
        if (v.art && NS.signinArt) {
          let tries = 0;
          const place = () => {
            const a = document.querySelector('.sg-investor .auth-art');
            if (a && !a.hasAttribute('data-sg-art')) {
              a.setAttribute('data-sg-art', '');
              NS.signinArt(a);
            } else if (!a && ++tries < 20) setTimeout(place, 50);
          };
          setTimeout(place, 0);
        }
        return `<div class="pt pt-auth sg sg-investor${hc}${v.cls}"><header class="pt-head"><div class="pt-head-in"><span class="pt-logo">${logo}</span>${out || ''}</div></header><main class="pt-main" id="main" tabindex="-1"><div class="auth${v.art ? ' has-art' : ''}"><div class="auth-card"><div class="sg-card">${demoLine()}${inner}</div></div>${v.art ? `<div class="auth-art"${alt ? '' : ' aria-hidden="true"'}>${v.art}</div>` : ''}</div></main></div>`;
      }
      return `<div class="pt pt-auth sg sg-investor${hc}"><header class="pt-head"><div class="pt-head-in"><span class="pt-logo">${logo}</span>${out || ''}</div></header><main class="pt-main" id="main" tabindex="-1"><div class="sg-solo"><div class="sg-card">${demoLine()}${inner}</div></div></main></div>`;
    }
    return `<div class="sd sg"><header class="sd-head"><div class="sd-head-in">${wordmark()}${out || ''}</div></header><main class="sd-main" id="main" tabindex="-1"><div class="sd-solo"><div class="sd-card sg-card">${demoLine()}${inner}</div></div></main></div>`;
  }
  const outBtn = () => '<button class="sd-signin sg-out" type="button" data-action="signin-out">Sign out</button>';
  function showErr(msg) {
    const n = document.getElementById('sg-error');
    if (!n) return U.toast(msg);
    n.textContent = msg;
    n.hidden = false;
  }
  function busy(form, on) {
    const b = form && form.querySelector('button[type=submit]');
    if (b) b.disabled = !!on;
  }
  const val = (id) => {
    const n = document.getElementById(id);
    return n ? n.value : '';
  };

  /* ---------- sign-in ---------- */
  NS.views.signin = {
    standalone: true,
    edition: 'diy',
    title: 'Sign in',
    render() {
      resetSent = '';
      if (firms) {
        return page(`<h1 class="sd-h">Sign in to your console</h1>
          <p class="sg-lede">Which firm do you want to sign in to?</p>
          ${errLine()}
          <div class="sg-firms">${firms.map((f) => `<button class="btn sg-firm" type="button" data-action="signin-firm" data-id="${h(f.id)}">${h(f.name || f.id)}</button>`).join('')}</div>
          <p class="sg-links"><button class="link-btn" type="button" data-action="signin-restart">Back</button></p>`);
      }
      const sample = served() ? '' : '<a class="sd-signin" href="#" data-action="diy-sample" data-id="kestrel-bay">Explore a sample portal</a>';
      return page(`<form class="sd-form" data-form="signin" novalidate>
          <h1 class="sd-h">Sign in to your console</h1>
          <label class="field" for="sg-email"><span>Email</span><input id="sg-email" type="email" autocomplete="username" required></label>
          <label class="field" for="sg-password"><span>Password</span><input id="sg-password" type="password" autocomplete="current-password" required></label>
          ${errLine()}
          <button class="btn btn-primary sd-submit" type="submit">Sign in</button>
          ${served() ? '<p class="sg-links"><a class="sg-link" id="sg-forgot" href="#reset">Forgot your password?</a></p>' : ''}
        </form>`, sample);
    }
  };
  async function signInWith(form, email, password, workspace) {
    busy(form, true);
    try {
      const r = await api('POST', '/v1/auth/signin', workspace ? { email, password, workspace } : { email, password });
      if (r.stage === 'choose') {
        firms = r.firms || [];
        typed = { email, password };
        return NS.app.render();
      }
      firms = null;
      typed = null;
      toStage(r.stage);
    } catch (e) {
      showErr(e.message);
    } finally {
      busy(form, false);
    }
  }
  NS.forms.signin = (form) => {
    const email = val('sg-email').trim();
    const password = val('sg-password');
    if (!email || !password) return showErr(SAY.fields);
    if (served()) return signInWith(form, email, password);
    return demoSignIn(email, password);
  };
  NS.actions['signin-firm'] = (el) => {
    if (!typed) return;
    signInWith(null, typed.email, typed.password, el.getAttribute('data-id'));
  };
  NS.actions['signin-restart'] = () => {
    firms = null;
    typed = null;
    NS.app.render();
  };

  /* ---------- two-step set-up ---------- */
  NS.views['signin-setup'] = {
    standalone: true,
    edition: 'diy',
    title: 'Two-step sign-in',
    render() {
      if (!pending) return page('<p class="cs-loading">Loading…</p>', outBtn());
      return page(`<h1 class="sd-h">Two-step sign-in</h1>
        <ol class="sg-steps">
          <li>1. Open your authenticator app.</li>
          <li>2. Add an account and type this key:
            <span class="sg-keyrow"><code class="sg-key" id="sg-key">${h(pending.key)}</code><button class="btn btn-sm" type="button" data-action="signin-copy-key">Copy key</button></span>
            ${qrWanted() ? '' : `<span class="sg-keyrow"><button class="btn btn-sm" type="button" data-action="signin-show-qr">${QR_SHOW}</button></span>`}<span id="sg-qr"></span></li>
          <li>3. Enter the 6-digit code the app shows.</li>
        </ol>
        <form class="sd-form" data-form="signin-setup" novalidate>
          <label class="field" for="sg-code"><span>6-digit code</span><input id="sg-code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="7" required></label>
          ${errLine()}
          <button class="btn btn-primary sd-submit" type="submit">Turn on two-step sign-in</button>
        </form>`, outBtn());
    },
    after() {
      if (!pending) startSetup();
      else if (qrWanted()) drawQr();
    }
  };

  /* ---------- the set-up QR code (plan 15-19, SE-02) ---------- */
  // At a desk (641 px wide or more) the set-up address is also shown as a QR code next to the typed key, so the phone scans
  // it; on a phone the typed key stays first and the code is drawn only when asked. The encoder is shipped with the portal
  // (assets/vendor/qr, pinned by SHA-256) and loaded on first use by a script element; nothing is fetched. When it cannot
  // load, the typed key remains and the screen says nothing more.
  const QR_SCAN = 'Scan this code with your authenticator app, or type the key.';
  const QR_SHOW = 'Show a QR code instead';
  const QR_SRC = (() => {
    const here = (typeof document !== 'undefined' && document.currentScript && document.currentScript.src) || '';
    try {
      return here ? new URL('../vendor/qr/qr.js', here).href : 'assets/vendor/qr/qr.js';
    } catch (e) {
      return 'assets/vendor/qr/qr.js';
    }
  })();
  let qrAsked = false; // a phone's 'Show a QR code instead'
  let qrLoading = null;
  const qrWanted = () => qrAsked || !!(window.matchMedia && window.matchMedia('(min-width: 641px)').matches);
  function loadQr() {
    if (typeof window.qrcode === 'function') return Promise.resolve(window.qrcode);
    if (!qrLoading)
      qrLoading = new Promise((res, rej) => {
        const s = document.createElement('script');
        s.src = QR_SRC;
        s.async = true;
        s.onload = () => (typeof window.qrcode === 'function' ? res(window.qrcode) : rej(new Error('no encoder')));
        s.onerror = () => {
          s.remove();
          rej(new Error('load failed'));
        };
        document.head.appendChild(s);
      }).catch((e) => {
        qrLoading = null; // a later set-up screen tries again
        throw e;
      });
    return qrLoading;
  }
  /** The QR code of an address as an SVG: error correction M, type number automatic, a quiet zone of 4 modules. */
  function qrSvg(make, text) {
    const q = make(0, 'M');
    q.addData(text);
    q.make();
    const n = q.getModuleCount();
    const w = n + 8;
    let d = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + 4} ${r + 4}h1v1h-1z`;
    return `<svg viewBox="0 0 ${w} ${w}" width="168" height="168" role="img" aria-label="QR code of the set-up key" shape-rendering="crispEdges"><rect width="${w}" height="${w}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
  }
  let qrDrawn = { text: '', svg: '' };
  function drawQr() {
    const p = pending;
    if (!p || !p.otpauth) return;
    loadQr().then(
      (make) => {
        const box = document.getElementById('sg-qr');
        if (!box || pending !== p) return;
        if (qrDrawn.text !== p.otpauth) qrDrawn = { text: p.otpauth, svg: qrSvg(make, p.otpauth) };
        box.innerHTML = `<span class="sg-keyrow">${qrDrawn.svg}<span>${QR_SCAN}</span></span>`;
      },
      () => {}
    );
  }
  NS.actions['signin-show-qr'] = (el) => {
    qrAsked = true;
    const row = el.closest('.sg-keyrow');
    if (row) row.remove();
    drawQr();
  };
  let starting = false;
  async function startSetup() {
    if (starting) return;
    starting = true;
    try {
      pending = served() ? await api('POST', '/v1/auth/two-step/start', {}) : await demo.startSetup(demoHolder());
      NS.app.render();
    } catch (e) {
      if (e.status === 401) {
        stageNow = null;
        go('signin');
      } else showErr(e.message);
    } finally {
      starting = false;
    }
  }
  NS.actions['signin-copy-key'] = () => {
    const el = document.getElementById('sg-key');
    if (el) U.copy(el.textContent.replace(/\s+/g, ''), el);
  };
  NS.forms['signin-setup'] = async (form) => {
    const code = val('sg-code').replace(/\s+/g, '');
    if (!code) return showErr(SAY.fields);
    busy(form, true);
    try {
      const r = served() ? await api('POST', '/v1/auth/two-step/confirm', { code }) : await demo.confirm(demoHolder(), code);
      shown = r.recoveryCodes || [];
      firmName = issuerOf(pending);
      pending = null;
      qrAsked = false;
      qrDrawn = { text: '', svg: '' };
      rephone = false;
      stageNow = served() ? 'full' : stageNow;
      go('signin-codes');
    } catch (e) {
      if (e.code === 'start') pending = null;
      showErr(e.message);
      if (!pending) startSetup();
    } finally {
      busy(form, false);
    }
  };

  /* ---------- the recovery codes, shown once ---------- */
  /** The issuer of an otpauth address (the firm's name), or ''. */
  function issuerOf(p) {
    const m = p && /[?&]issuer=([^&]*)/.exec(String(p.otpauth || ''));
    try {
      return m ? decodeURIComponent(m[1]) : '';
    } catch (e) {
      return '';
    }
  }
  function firmShort() {
    const w = NS.app.ws ? NS.app.ws() : null;
    if (w && w.tenant) return w.tenant.shortName || w.tenant.name || '';
    return firmName || (me() && me().workspace && me().workspace.name) || 'Portal';
  }
  NS.views['signin-codes'] = {
    standalone: true,
    edition: 'diy',
    title: 'Save your recovery codes',
    render() {
      const list = shown || [];
      return page(`<h1 class="sd-h">Save your recovery codes</h1>
        <ul class="sg-codes" id="sg-codes">${list.map((c) => `<li>${h(c)}</li>`).join('')}</ul>
        <div class="sg-row"><button class="btn" type="button" data-action="signin-codes-download">Download</button><button class="btn" type="button" data-action="signin-codes-copy">Copy</button></div>
        <button class="btn btn-primary sd-submit" type="button" data-action="signin-codes-done">I have saved them</button>`);
    }
  };
  NS.actions['signin-codes-download'] = () => {
    if (shown) U.download(`${firmShort()} recovery codes.txt`, shown.join('\n') + '\n');
  };
  NS.actions['signin-codes-copy'] = () => {
    if (shown) U.copy(shown.join('\n'), document.getElementById('sg-codes'));
  };
  NS.actions['signin-codes-done'] = () => {
    shown = null;
    finish();
  };

  /* ---------- sign out and the person bar ---------- */
  NS.actions['signin-out'] = () => {
    stageNow = null;
    pending = null;
    shown = null;
    rephone = false;
    returnTo = '';
    closed = null;
    if (served()) return NS.session.signOut();
    demo.signOut();
  };
  function bar() {
    let name = '';
    if (served()) {
      const p = NS.session.person();
      if (!p || stage() !== 'full' || p.kind === 'investor') return '';
      name = p.name || p.email || '';
    } else {
      const holder = demoHolder();
      if (!holder || stage() !== 'full') return '';
      name = holder.name || holder.email || '';
    }
    const sec = NS.views['console-security'] ? '<a class="sg-bar-link" href="#console-security">Sign-in and security</a>' : '';
    return `<div class="sg-bar" role="region" aria-label="${h(name)}"><span class="sg-bar-name">${h(name)}</span>${sec}<button class="sg-bar-link" type="button" data-action="signin-out">Sign out</button></div>`;
  }

  /* ---------- the code at every later sign-in ---------- */
  let codeMode = 'app';
  /** The code field: the app's 6 digits, or a recovery code (letters and digits). */
  function codeField(label) {
    const rec = codeMode === 'recovery';
    return `<label class="field" for="sg-code"><span>${rec ? 'Recovery code' : label}</span><input id="sg-code" type="text" ${rec ? 'inputmode="text" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="16"' : 'inputmode="numeric" autocomplete="one-time-code" maxlength="7"'} required></label>
      <p class="sg-links"><button class="link-btn" type="button" data-action="signin-code-mode">${rec ? 'Use the authenticator app' : 'Use a recovery code'}</button></p>`;
  }
  NS.actions['signin-code-mode'] = () => {
    codeMode = codeMode === 'recovery' ? 'app' : 'recovery';
    NS.app.render();
    const i = document.getElementById('sg-code');
    if (i) i.focus();
  };
  NS.views['signin-code'] = {
    standalone: true,
    edition: 'diy',
    title: 'Two-step sign-in',
    render() {
      return page(`<form class="sd-form" data-form="signin-code" novalidate>
          <h1 class="sd-h">Two-step sign-in</h1>
          ${codeMode === 'recovery' ? '' : '<p class="sg-lede">Enter the 6-digit code from your authenticator app.</p>'}
          ${codeField('6-digit code')}
          ${errLine()}
          <button class="btn btn-primary sd-submit" type="submit">Sign in</button>
        </form>`, outBtn());
    }
  };
  NS.forms['signin-code'] = async (form) => {
    const code = val('sg-code').trim();
    if (!code) return showErr(SAY.fields);
    busy(form, true);
    try {
      if (!served()) {
        if (codeMode === 'recovery') await demo.useRecovery(demoHolder(), code);
        else await demo.check(demoHolder(), code);
        codeMode = 'app';
        return finish();
      }
      const r = await api('POST', '/v1/auth/code', { code });
      codeMode = 'app';
      toStage(r.stage);
    } catch (e) {
      // After too many wrong codes the server ends the sign-in: its sentence, then the sign-in page.
      let alive = !served();
      if (served()) alive = await api('GET', '/v1/auth/me').then(() => true, () => false);
      if (alive) return showErr(e.message);
      U.toast(e.message);
      stageNow = null;
      go('signin');
    } finally {
      busy(form, false);
    }
  };

  /* ---------- choosing a password (the reset and the invitation pages) ---------- */
  let commonSet = null;
  /** The common-password list, loaded by a script element when a password is being chosen (no request of its own). */
  function loadCommon() {
    if (window.CVPortalPwList || document.getElementById('sg-pwlist')) return;
    const s = document.createElement('script');
    s.id = 'sg-pwlist';
    s.src = 'assets/vendor/pwlist/list.js';
    document.head.appendChild(s);
  }
  function isCommon(pw) {
    const L = window.CVPortalPwList;
    if (!L) return false;
    if (!commonSet) commonSet = new Set(L);
    return commonSet.has(String(pw).normalize('NFKC').toLowerCase());
  }
  function passwordProblem(a, b) {
    if (!a || !b) return SAY.fields;
    if (a !== b) return SAY.differ;
    return isCommon(a) ? SAY.common : '';
  }
  const back = () => (audience === 'investor' ? '#sign-in' : '#signin');
  const backLink = () => `<p class="sg-links"><a class="sg-link" href="${back()}">Back to sign-in</a></p>`;
  const passwordFields = (first) => `<label class="field" for="sg-new"><span>${first}</span><input id="sg-new" type="password" autocomplete="new-password" required></label>
    <label class="field" for="sg-again"><span>Confirm password</span><input id="sg-again" type="password" autocomplete="new-password" required></label>`;

  /* ---------- a forgotten password ---------- */
  function tenantOfPage() {
    try {
      return new URLSearchParams(location.search).get('tenant') || '';
    } catch (e) {
      return '';
    }
  }
  let resetSent = '';
  let resetInfo = null; // { token, firm, twoStep } or { token, error }
  NS.views.reset = {
    standalone: true,
    edition: 'diy',
    title: 'Forgot your password?',
    render(token) {
      // Plan 15-09: an investor's emailed link names the firm's portal page (?tenant=); it opens in the firm's look.
      if (token && served() && tenantOfPage()) audience = 'investor';
      if (!token) {
        if (resetSent) return page(`<h1 class="sd-h">Forgot your password?</h1><p class="sg-lede" id="sg-sent">${h(resetSent)}</p>${backLink()}`);
        return page(`<form class="sd-form" data-form="reset-request" novalidate>
            <h1 class="sd-h">Forgot your password?</h1>
            <label class="field" for="sg-email"><span>Email</span><input id="sg-email" type="email" autocomplete="username" required></label>
            ${errLine()}
            <button class="btn btn-primary sd-submit" type="submit">Send link</button>
            ${backLink()}
          </form>`);
      }
      if (!resetInfo || resetInfo.token !== token) return page('<p class="cs-loading">Loading…</p>', '');
      if (resetInfo.error) return page(`<h1 class="sd-h">Choose a new password</h1><p class="sg-error" id="sg-error" role="alert">${h(resetInfo.error)}</p><p class="sg-links"><a class="sg-link" href="#reset">Forgot your password?</a><a class="sg-link" href="${back()}">Back to sign-in</a></p>`);
      return page(`<form class="sd-form" data-form="reset-confirm" novalidate>
          <h1 class="sd-h">Choose a new password</h1>
          ${resetInfo.firm ? `<p class="sg-lede">${h(resetInfo.firm)}</p>` : ''}
          ${passwordFields('New password')}
          ${resetInfo.twoStep ? codeField('Code from your authenticator app') : ''}
          ${errLine()}
          <button class="btn btn-primary sd-submit" type="submit">Save new password</button>
          ${backLink()}
        </form>`);
    },
    after(token) {
      if (!token) return;
      loadCommon();
      if (resetInfo && resetInfo.token === token) return;
      resetInfo = { token, pending: true };
      codeMode = 'app';
      api('POST', '/v1/auth/reset/check', { token }).then(
        (r) => (resetInfo = { token, firm: r.firm || '', twoStep: !!r.twoStep }),
        (e) => (resetInfo = { token, error: e.message })
      ).then(() => NS.app.state.route === 'reset' && NS.app.state.param === token && NS.app.render());
    }
  };
  NS.forms['reset-request'] = async (form) => {
    const email = val('sg-email').trim();
    if (!email) return showErr(SAY.fields);
    busy(form, true);
    try {
      const ws = audience === 'investor' && NS.app.state.clientId ? NS.app.state.clientId : '';
      const r = await api('POST', '/v1/auth/reset/request', ws ? { email, workspace: ws } : { email });
      resetSent = r.message || '';
      NS.app.render();
    } catch (e) {
      showErr(e.message);
    } finally {
      busy(form, false);
    }
  };
  NS.forms['reset-confirm'] = async (form) => {
    if (!resetInfo || resetInfo.error || resetInfo.pending) return;
    const pw = val('sg-new');
    const problem = passwordProblem(pw, val('sg-again'));
    if (problem) return showErr(problem);
    const body = { token: resetInfo.token, password: pw };
    if (resetInfo.twoStep) {
      body.code = val('sg-code').trim();
      if (!body.code) return showErr(SAY.fields);
    }
    busy(form, true);
    try {
      await api('POST', '/v1/auth/reset/confirm', body);
      resetInfo = null;
      codeMode = 'app';
      go(back().slice(1));
      U.toast(SAY.saved);
    } catch (e) {
      if (e.status === 404) {
        resetInfo = { token: body.token, error: e.message };
        return NS.app.render();
      }
      showErr(e.message);
    } finally {
      busy(form, false);
    }
  };

  /* ---------- a team invitation ---------- */
  let acceptInfo = null; // { token, firm, name, role, kind } or { token, error }
  NS.views.accept = {
    standalone: true,
    edition: 'diy',
    title: 'Accept your invitation',
    render(token) {
      if (!acceptInfo || acceptInfo.token !== token || acceptInfo.pending) return page('<p class="cs-loading">Loading…</p>', '');
      if (acceptInfo.error) return page(`<p class="sg-error" id="sg-error" role="alert">${h(acceptInfo.error)}</p>${backLink()}`);
      const labels = (NS.roles && NS.roles.LABELS) || {};
      const role = acceptInfo.kind === 'investor' ? '' : labels[acceptInfo.role] || '';
      return page(`<form class="sd-form" data-form="accept" novalidate>
          <h1 class="sd-h">${h(acceptInfo.firm)}</h1>
          <p class="sg-lede">${h(acceptInfo.name)}${role ? ` · ${h(role)}` : ''}</p>
          <input type="email" autocomplete="username" value="${h(acceptInfo.email || '')}" hidden>
          ${passwordFields('Password')}
          ${errLine()}
          <button class="btn btn-primary sd-submit" type="submit">Accept and continue</button>
          ${backLink()}
        </form>`);
    },
    after(token) {
      loadCommon();
      if (!token || (acceptInfo && acceptInfo.token === token)) return;
      acceptInfo = { token, pending: true };
      api('GET', '/v1/team/accept?token=' + encodeURIComponent(token)).then(
        (r) => (acceptInfo = { token, firm: r.firm || '', name: r.name || '', email: r.email || '', role: r.role || '', kind: r.kind || 'team' }),
        (e) => (acceptInfo = { token, error: e.message })
      ).then(() => NS.app.state.route === 'accept' && NS.app.state.param === token && NS.app.render());
    }
  };
  NS.forms.accept = async (form) => {
    if (!acceptInfo || acceptInfo.error || acceptInfo.pending) return;
    const pw = val('sg-new');
    const problem = passwordProblem(pw, val('sg-again'));
    if (problem) return showErr(problem);
    busy(form, true);
    try {
      const r = await api('POST', '/v1/team/accept', { token: acceptInfo.token, password: pw });
      audience = acceptInfo.kind === 'investor' ? 'investor' : 'console';
      acceptInfo = null;
      toStage(r.stage);
    } catch (e) {
      if (e.status === 404) {
        acceptInfo = { token: acceptInfo.token, error: e.message };
        return NS.app.render();
      }
      showErr(e.message);
    } finally {
      busy(form, false);
    }
  };

  /* ---------- an email confirmation ---------- */
  let confirmInfo = null; // { token, ok } or { token, error }
  NS.views.confirm = {
    standalone: true,
    edition: 'diy',
    title: 'Email confirmation',
    render(token) {
      if (!confirmInfo || confirmInfo.token !== token || confirmInfo.pending) return page('<p class="cs-loading">Loading…</p>', '');
      const msg = confirmInfo.error ? `<p class="sg-error" role="alert">${h(confirmInfo.error)}</p>` : `<h1 class="sd-h">${SAY.confirmed}</h1>`;
      return page(`${msg}<p class="sg-links"><a class="sg-link" href="#console">Continue</a></p>`);
    },
    after(token) {
      if (!token || (confirmInfo && confirmInfo.token === token)) return;
      confirmInfo = { token, pending: true };
      api('POST', '/v1/auth/confirm-email', { token }).then(
        () => (confirmInfo = { token, ok: true }),
        (e) => (confirmInfo = { token, error: e.message })
      ).then(() => NS.app.state.route === 'confirm' && NS.app.state.param === token && NS.app.render());
    }
  };

  /* ---------- the preview's on-device check (plan 15-07 Task 3) ---------- */
  // Everything here stays on this device: the password as a salted PBKDF2-SHA-256 hash (WebCrypto), or totp.js's own HMAC
  // in a loop where the frame has no WebCrypto; the two-step key and the recovery codes' hashes on the Owner's entry in this
  // browser's workspace. It protects nothing real, and every screen that uses it says so (SAY.demo).
  const CODE_WRONG = 'That code is not right. Check the time on your phone and try the newest code.';
  const TT = NS.totp;
  const enc = (t) => new TextEncoder().encode(String(t));
  const rand = (n) => {
    const b = new Uint8Array(n);
    window.crypto.getRandomValues(b);
    return b;
  };
  const b64 = (bytes) => btoa(Array.from(bytes, (c) => String.fromCharCode(c)).join(''));
  const unb64 = (t) => Uint8Array.from(atob(String(t || '')), (c) => c.charCodeAt(0));
  const subtle = () => (window.crypto && window.crypto.subtle && typeof window.crypto.subtle.deriveBits === 'function' ? window.crypto.subtle : null);
  async function derive(secret, salt, iter, kdf) {
    if (kdf === 'pbkdf2') {
      const k = await subtle().importKey('raw', enc(secret), 'PBKDF2', false, ['deriveBits']);
      return new Uint8Array(await subtle().deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, k, 256));
    }
    const key = enc(secret);
    let x = new Uint8Array([...salt, ...key]);
    for (let i = 0; i < iter; i++) x = new Uint8Array(await TT.browserHmac(key, x));
    return x;
  }
  const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
  let demoSess = { ws: '', stage: '' };
  let demoKey = ''; // the set-up's key until its first code is right
  const wsOf = () => (NS.app.ws ? NS.app.ws() : null);
  function demoHolder(w) {
    w = w || wsOf();
    return (w && (w.team || []).find((m) => m.owner && m.demoAuth && m.demoAuth.hash)) || null;
  }
  const saveWs = () => NS.app.save(true);
  const wrongCode = () => Object.assign(new Error(CODE_WRONG), { status: 401 });
  const demo = {
    /** The holder's password kept as a hash on this device; the person who chose it counts as signed in here. */
    async enroll(holder, opts) {
      opts = opts || {};
      const kdf = subtle() ? 'pbkdf2' : 'hmac';
      const iter = kdf === 'pbkdf2' ? 100000 : 2000;
      const salt = rand(16);
      const hash = await derive(String(opts.password || ''), salt, iter, kdf);
      if (opts.email) holder.email = opts.email;
      holder.demoAuth = { salt: b64(salt), hash: b64(hash), iter, kdf };
      saveWs();
      const w = wsOf();
      demoSess = { ws: w ? w.tenant.id : '', stage: 'full' };
      return true;
    },
    async signIn(holder, password) {
      const a = holder && holder.demoAuth;
      if (!a) throw new Error(SAY.wrong);
      const got = await derive(String(password || ''), unb64(a.salt), a.iter, a.kdf);
      if (!same(got, unb64(a.hash))) throw new Error(SAY.wrong);
      const w = wsOf();
      demoSess = { ws: w ? w.tenant.id : '', stage: a.key ? 'code' : 'setup' };
      return { stage: demoSess.stage };
    },
    async startSetup(holder) {
      demoKey = TT.base32Encode(TT.newKey(rand));
      const w = wsOf();
      const issuer = (w && (w.tenant.name || w.tenant.shortName)) || '';
      return { key: TT.formatKey(demoKey), otpauth: TT.otpauth({ issuer, label: (holder && holder.email) || '', key: demoKey }) };
    },
    async confirm(holder, code) {
      if (!holder || !demoKey) throw Object.assign(new Error(CODE_WRONG), { code: 'start' });
      const step = await TT.verify({ key: TT.base32Decode(demoKey), code: String(code).replace(/\s+/g, ''), time: Date.now(), hmac: TT.browserHmac });
      if (step === null) throw wrongCode();
      const codes = TT.newRecoveryCodes(rand);
      const a = holder.demoAuth;
      const recovery = [];
      for (const c of codes) recovery.push({ hash: b64(await derive(TT.normalRecovery(c), unb64(a.salt), 1, a.kdf)), used: '' });
      holder.demoAuth = Object.assign({}, a, { key: demoKey, lastStep: step, recovery });
      demoKey = '';
      saveWs();
      demoSess.stage = 'full';
      return { recoveryCodes: codes };
    },
    async check(holder, code) {
      const a = holder && holder.demoAuth;
      if (!a || !a.key) throw wrongCode();
      const last = Number.isInteger(a.lastStep) ? a.lastStep : -1;
      const step = await TT.verify({ key: TT.base32Decode(a.key), code: String(code).replace(/\s+/g, ''), time: Date.now(), lastStep: last, hmac: TT.browserHmac });
      if (step === null) throw wrongCode();
      holder.demoAuth = Object.assign({}, a, { lastStep: step });
      saveWs();
      demoSess.stage = 'full';
      return { stage: 'full' };
    },
    async useRecovery(holder, code) {
      const a = holder && holder.demoAuth;
      const normal = TT.normalRecovery(code);
      if (!a || !normal) throw wrongCode();
      const h1 = b64(await derive(normal, unb64(a.salt), 1, a.kdf));
      const i = (a.recovery || []).findIndex((r) => r.hash === h1 && !r.used);
      if (i < 0) throw wrongCode();
      holder.demoAuth = Object.assign({}, a, { recovery: a.recovery.map((r, j) => (j === i ? Object.assign({}, r, { used: new Date().toISOString() }) : r)) });
      saveWs();
      demoSess.stage = 'full';
      return { stage: 'full' };
    },
    /** Sign-in and security in the preview: the current password checked here, the new one kept as a hash. */
    async changePassword(holder, current, next) {
      const a = holder && holder.demoAuth;
      if (!a || !same(await derive(String(current || ''), unb64(a.salt), a.iter, a.kdf), unb64(a.hash))) throw new Error(SAY.wrong);
      // The same salt: the recovery codes' hashes are salted with it (the demo protects nothing real; SAY.demo says so).
      const hash = await derive(String(next || ''), unb64(a.salt), a.iter, a.kdf);
      holder.demoAuth = Object.assign({}, a, { hash: b64(hash) });
      saveWs();
      return true;
    },
    /** New recovery codes in the preview: a current code from the app first; the old codes stop working. */
    async newCodes(holder, code) {
      await demo.check(holder, code);
      const a = holder.demoAuth;
      const codes = TT.newRecoveryCodes(rand);
      const recovery = [];
      for (const c of codes) recovery.push({ hash: b64(await derive(TT.normalRecovery(c), unb64(a.salt), 1, a.kdf)), used: '' });
      holder.demoAuth = Object.assign({}, a, { recovery });
      saveWs();
      return { recoveryCodes: codes };
    },
    signOut() {
      demoSess = { ws: '', stage: '' };
      demoKey = '';
      go('signin');
    }
  };
  async function demoSignIn(email, password) {
    const holder = demoHolder();
    try {
      if (!holder || String(holder.email || '').trim().toLowerCase() !== email.toLowerCase()) throw new Error(SAY.wrong);
      const r = await demo.signIn(holder, password);
      go(r.stage === 'code' ? 'signin-code' : 'signin-setup');
    } catch (e) {
      showErr(e.message);
    }
  }


  /* ---------- Sign-in and security (plan 15-16, SE-02, SE-09, C-03) ---------- */
  // Every console person's own password, two-step and sign-ins; the Owner also sets the firm's rule for investors. On a
  // served page each change goes to the server (a change it asks the password again for opens 'Enter your password again'
  // first) and its sentences are shown as sent; in the preview the same page works on this device and says so.
  let sec = null; // served: { me, sessions } as the server last answered; preview: unused
  let secCode = false; // 'New recovery codes' is asking for a current code
  const owner = () => (served() ? !!(NS.session.person() && NS.session.person().role === 'owner') : !!demoHolder());
  /** A served call that needs a fresh sign-in: the password again, then the same call once more. */
  async function withFresh(fn) {
    try {
      return await fn();
    } catch (e) {
      if (e.status === 401 && e.code === 'fresh' && (await NS.session.confirmPassword())) return fn();
      throw e;
    }
  }
  function secErr(id, msg) {
    const n = document.getElementById(id);
    if (!n) return U.toast(msg);
    n.textContent = msg;
    n.hidden = false;
  }
  const clock = (iso) => {
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? '' : d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  };
  const day = (iso) => (iso ? U.date(String(iso).slice(0, 10)) : '');
  function secState() {
    if (served()) {
      const m = (sec && sec.me) || me() || {};
      return { twoStep: !!m.twoStep, left: m.recoveryLeft || 0, rule: !!(m.firm && m.firm.investorTwoStep), sessions: sec && sec.sessions ? sec.sessions : null };
    }
    const a = (demoHolder() || {}).demoAuth || {};
    const w = wsOf();
    return { twoStep: !!a.key, left: (a.recovery || []).filter((r) => !r.used).length, rule: !!(w && w.setup && w.setup.investorTwoStep), sessions: [{ device: '', current: true }] };
  }
  async function loadSec() {
    if (!served()) return;
    try {
      const [m, list] = await Promise.all([api('GET', '/v1/auth/me'), api('GET', '/v1/auth/sessions')]);
      sec = { me: m, sessions: list };
    } catch (e) {
      sec = sec || { me: null, sessions: [] };
      U.toast(e.message);
    }
    if (NS.app.state.route === 'console-security') NS.app.render();
  }
  NS.views['console-security'] = {
    mode: 'console',
    edition: 'diy',
    render() {
      const K = NS.consoleKit;
      const st = secState();
      const pw = `<form class="cs-grid cs-grid-3" data-form="sec-password" novalidate>
          <label class="cs-field" for="sec-current"><span>Current password</span><input id="sec-current" type="password" autocomplete="current-password"></label>
          <label class="cs-field" for="sec-new"><span>New password</span><input id="sec-new" type="password" autocomplete="new-password"></label>
          <label class="cs-field" for="sec-again"><span>Confirm new password</span><input id="sec-again" type="password" autocomplete="new-password"></label>
          <p class="cs-error cs-wide" id="sec-pw-error" role="alert" hidden></p>
          <div class="cs-row cs-wide"><button class="cs-btn cs-btn-primary" type="submit">Change password</button></div>
        </form>`;
      const ask = secCode
        ? `<form class="cs-grid cs-grid-3" data-form="sec-codes" novalidate>
            <label class="cs-field" for="sec-code"><span>6-digit code</span><input id="sec-code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="7"></label>
            <p class="cs-error cs-wide" id="sec-code-error" role="alert" hidden></p>
            <div class="cs-row cs-wide"><button class="cs-btn cs-btn-primary" type="submit">New recovery codes</button></div>
          </form>`
        : '';
      const two = `<p>${st.twoStep ? 'On' : 'Off'}${st.twoStep ? ` · ${st.left} recovery codes left` : ''}</p>
        <div class="cs-row"><button class="cs-btn" type="button" data-action="sec-phone">Set up on a new phone</button>${st.twoStep ? '<button class="cs-btn" type="button" data-action="sec-codes">New recovery codes</button>' : ''}</div>
        <p class="cs-error" id="sec-two-error" role="alert" hidden></p>${ask}`;
      const rows = st.sessions
        ? st.sessions
            .map((x) => `<li class="sec-session">${served() ? `${h(x.device || '')} · Signed in ${h(day(x.createdAt))} · Last seen ${h(clock(x.seenAt))}` : ''}${x.current ? `${served() ? ' · ' : ''}<strong>This device</strong>` : ''}</li>`)
            .join('')
        : '<li class="cs-loading">Loading…</li>';
      const others = st.sessions && st.sessions.length > 1 ? '<div class="cs-row"><button class="cs-btn" type="button" data-action="sec-end-others">Sign out everywhere else</button></div>' : '';
      const where = `<ul class="sec-sessions">${rows}</ul>${others}`;
      const rule = owner()
        ? K.panel(
            'Investors’ two-step sign-in',
            `<fieldset class="cs-field choice"><legend class="sr-only">Investors’ two-step sign-in</legend>
              <label class="choice-row"><input type="radio" name="sec-investor" value="offered" data-change="sec-investor"${st.rule ? '' : ' checked'}><span>Offered: each investor chooses</span></label>
              <label class="choice-row"><input type="radio" name="sec-investor" value="required" data-change="sec-investor"${st.rule ? ' checked' : ''}><span>Required for every investor</span></label>
            </fieldset><p class="cs-error" id="sec-rule-error" role="alert" hidden></p>`
          )
        : '';
      const portal = owner()
        ? K.panel(
            'Your portal',
            `${served() ? '' : `<p class="sg-demo">${CLOSE.demo}</p>`}<div class="cs-row"><button class="cs-btn" type="button" data-action="close-export">${CLOSE.export}</button><button class="cs-btn cs-btn-danger" type="button" data-action="close-open">${CLOSE.open}</button></div>`
          )
        : '';
      return K.shell(
        `${K.head('Sign-in and security')}${served() ? '' : `<p class="sg-demo">${SAY.demo}</p>`}
        ${K.panel('Password', pw)}
        ${K.panel('Two-step sign-in', two)}
        ${K.panel('Where you are signed in', where)}
        ${rule}
        ${portal}`,
        'console-security'
      );
    },
    after() {
      loadCommon();
      if (served() && !sec) loadSec();
    }
  };
  /** Leaving the page forgets what it loaded, so it is read again the next time it opens. */
  window.addEventListener('hashchange', () => {
    if (!/^#console-security/.test(location.hash)) {
      sec = null;
      secCode = false;
    }
  });
  NS.forms['sec-password'] = async (form) => {
    const cur = val('sec-current');
    const next = val('sec-new');
    if (!cur) return secErr('sec-pw-error', SAY.fields);
    const problem = passwordProblem(next, val('sec-again'));
    if (problem) return secErr('sec-pw-error', problem);
    busy(form, true);
    try {
      if (served()) await api('POST', '/v1/auth/password', { current: cur, next });
      else await demo.changePassword(demoHolder(), cur, next);
      form.reset();
      U.toast(SAY.changed);
      if (served()) loadSec();
    } catch (e) {
      secErr('sec-pw-error', e.message);
    } finally {
      busy(form, false);
    }
  };
  NS.actions['sec-codes'] = () => {
    secCode = true;
    NS.app.render();
    const i = document.getElementById('sec-code');
    if (i) i.focus();
  };
  NS.forms['sec-codes'] = async (form) => {
    const code = val('sec-code').replace(/\s+/g, '');
    if (!code) return secErr('sec-code-error', SAY.fields);
    busy(form, true);
    try {
      const r = served() ? await api('POST', '/v1/auth/recovery-codes', { code }) : await demo.newCodes(demoHolder(), code);
      shown = r.recoveryCodes || [];
      secCode = false;
      sec = null;
      returnTo = 'console-security';
      go('signin-codes');
    } catch (e) {
      secErr('sec-code-error', e.message);
    } finally {
      busy(form, false);
    }
  };
  NS.actions['sec-phone'] = async () => {
    try {
      pending = served() ? await withFresh(() => api('POST', '/v1/auth/two-step/start', {})) : await demo.startSetup(demoHolder());
    } catch (e) {
      return secErr('sec-two-error', e.message);
    }
    rephone = true;
    returnTo = 'console-security';
    sec = null;
    audience = 'console';
    go('signin-setup');
  };
  NS.actions['sec-end-others'] = async () => {
    if (!served()) return;
    try {
      await api('POST', '/v1/auth/sessions/end-others', {});
    } catch (e) {
      return U.toast(e.message);
    }
    loadSec();
  };
  NS.changes['sec-investor'] = async (el) => {
    const required = el.value === 'required';
    if (!served()) {
      const w = wsOf();
      w.setup = Object.assign({}, w.setup, { investorTwoStep: required });
      saveWs();
      return NS.app.render();
    }
    try {
      await withFresh(() => api('POST', '/v1/auth/firm/investor-two-step', { required }));
    } catch (e) {
      secErr('sec-rule-error', e.message);
    }
    loadSec();
  };

  /* ---------- the Owner's portal: all of the firm's data, closing and reopening (plan 15-20, SE-05, SE-11) ---------- */
  // On a served page the server makes the download and keeps the portal closed for 30 days (lib/closing.mjs); in the preview
  // the download is this browser's own copy and closing deletes the portal from this browser, and the section says so.
  const CLOSE = {
    section: 'Your portal',
    export: 'Download all of the firm’s data',
    open: 'Close this portal',
    yes: 'Close the portal',
    cancel: 'Cancel',
    reopen: 'Reopen the portal',
    demo: 'Demo: this works on the copy in this browser.',
    confirm: 'Type the firm’s name to confirm.', // the server's sentence
    type: (firm) => `Type ${firm} to confirm`,
    what: 'Everyone else is signed out at once and only you can open the portal. You can reopen it for 30 days. After that the firm’s data is deleted from the server; its billing records and filing orders stay.',
    whatDemo: 'This deletes the portal from this browser.',
    closed: (date) => `This portal is closed and will be deleted on ${date}.`,
    deleted: 'Portal deleted' // console.js's own toast for a portal deleted from this browser
  };
  let closed = null; // served: { deleteOn, error } once the server answered 'closed'; { error, other: true } for another refusal
  let probing = false;
  const heldWs = () => !!(NS.session && NS.session.load && NS.session.load(NS.session.workspaceId()));
  const longDate = (t) => new Date(t).toLocaleDateString('en-US', { timeZone: 'UTC', year: 'numeric', month: 'long', day: 'numeric' });
  const firmOfWs = () => {
    const w = wsOf();
    return w && w.tenant ? { name: String(w.tenant.name || '').trim(), shortName: String(w.tenant.shortName || w.tenant.name || '').trim() } : { name: '', shortName: '' };
  };
  function showClosed(e) {
    closed = { deleteOn: (e.body && e.body.deleteOn) || '', error: e.message };
    go('console-closed');
  }
  const exportName = (shortName) => `${String(shortName || 'Portal').replace(/[^\w.() -]+/g, '_')} data ${new Date().toISOString().slice(0, 10)}.json`;
  /** The served download: the server's file as it is sent (a sign-in older than 10 minutes asks the password again). */
  async function servedExport() {
    const get = () => fetch(location.origin + '/v1/workspace/export', { credentials: 'same-origin' });
    let res = await get();
    if (res.status === 401) {
      let b = null;
      try {
        b = await res.clone().json();
      } catch (x) {
        b = null;
      }
      if (b && b.code === 'fresh' && (await NS.session.confirmPassword())) res = await get();
    }
    if (!res.ok) {
      let b = null;
      try {
        b = await res.json();
      } catch (x) {
        b = null;
      }
      throw new Error((b && b.error) || 'Download failed');
    }
    const m = /filename="([^"]+)"/.exec(res.headers.get('content-disposition') || '');
    return { name: m ? m[1] : exportName(firmOfWs().shortName), data: await res.blob() };
  }
  /** The ids of the files this browser keeps (operations.js's store 'cvp-documents'). */
  function browserFileIds() {
    return new Promise((res) => {
      try {
        const r = indexedDB.open('cvp-documents', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('files');
        r.onerror = () => res([]);
        r.onsuccess = () => {
          const d = r.result;
          const done = (v) => {
            d.close();
            res(v);
          };
          try {
            const q = d.transaction('files', 'readonly').objectStore('files').getAllKeys();
            q.onsuccess = () => done((q.result || []).map(String));
            q.onerror = () => done([]);
          } catch (x) {
            done([]);
          }
        };
      } catch (x) {
        res([]);
      }
    });
  }
  const base64Of = (blob) =>
    new Promise((ok, no) => {
      const r = new FileReader();
      r.onload = () => ok(String(r.result).replace(/^data:[^,]*,/, ''));
      r.onerror = () => no(r.error);
      r.readAsDataURL(blob);
    });
  /** The preview's download: this browser's workspace and the files in this browser's store that the workspace names. */
  async function previewExport() {
    const w = wsOf();
    const text = JSON.stringify(w);
    const files = [];
    for (const id of await browserFileIds()) {
      if (text.indexOf(JSON.stringify(id)) < 0) continue;
      const blob = NS.ops && NS.ops.files ? await NS.ops.files.get(id) : null;
      if (!blob) continue;
      const bytes = new Uint8Array(await blob.arrayBuffer());
      const digest = crypto.subtle ? Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), (b) => b.toString(16).padStart(2, '0')).join('') : '';
      files.push({ id, name: id, type: blob.type || '', size: bytes.length, sha256: digest, base64: await base64Of(blob) });
    }
    const f = firmOfWs();
    const out = JSON.stringify({ firm: f.name, exportedAt: new Date().toISOString(), version: 0, ws: w, files });
    return { name: exportName(f.shortName), data: new Blob([out], { type: 'application/json' }) };
  }
  NS.actions['close-export'] = async () => {
    try {
      const d = served() ? await servedExport() : await previewExport();
      await U.download(d.name, d.data, { mime: 'application/json' });
    } catch (e) {
      U.toast(e.message);
    }
  };
  NS.actions['close-open'] = () => {
    const firm = firmOfWs().name;
    U.dialog(
      `<div class="dlg-head"><div><h2>${h(CLOSE.open)}</h2></div><div class="dlg-actions"><button class="icon-btn" type="button" data-action="close-dialog" aria-label="Close">${U.icon('close')}</button></div></div>
      <div class="dlg-body"><form data-form="close-portal" novalidate>
        ${served() ? '' : `<p class="sg-demo">${CLOSE.demo}</p>`}
        <p>${h(served() ? CLOSE.what : CLOSE.whatDemo)}</p>
        <label class="cs-field" for="close-confirm"><span>${h(CLOSE.type(firm))}</span><input id="close-confirm" type="text" autocomplete="off" spellcheck="false"></label>
        <p class="cs-error" id="close-error" role="alert" hidden></p>
        <div class="cs-row cs-row-end"><button class="cs-btn" type="button" data-action="close-dialog">${CLOSE.cancel}</button><button class="cs-btn cs-btn-danger" type="button" data-action="close-yes">${CLOSE.yes}</button></div>
      </form></div>`,
      'dlg-ntf'
    );
  };
  async function closePortal() {
    const typed = val('close-confirm').trim();
    const firm = firmOfWs();
    if (!served()) {
      if (!typed || typed !== firm.name) return secErr('close-error', CLOSE.confirm);
      const w = wsOf();
      U.closeDialog();
      NS.workspace.reset(w.tenant.id);
      NS.store.del('active');
      NS.app.setClient(null, 'diy-start');
      U.toast(CLOSE.deleted);
      return;
    }
    try {
      const r = await withFresh(() => api('POST', '/v1/workspace/close', { confirm: typed }));
      U.closeDialog();
      closed = { deleteOn: r.deleteOn, error: '' };
      go('console-closed');
    } catch (e) {
      secErr('close-error', e.message);
    }
  }
  NS.actions['close-yes'] = () => closePortal();
  NS.forms['close-portal'] = () => closePortal();
  NS.actions['close-reopen'] = async () => {
    try {
      await api('POST', '/v1/workspace/reopen', {});
    } catch (e) {
      return U.toast(e.message);
    }
    closed = null;
    finish();
  };
  /** A full session whose workspace was not read: the server says why (a closed portal), else the console after all. */
  function probe() {
    if (probing || closed) return;
    probing = true;
    api('GET', '/v1/workspace').then(
      () => {
        probing = false;
        finish();
      },
      (e) => {
        probing = false;
        if (e.code === 'closed') return showClosed(e);
        if (e.status === 404 && e.code === 'empty') return finish();
        closed = { error: e.message, other: true };
        NS.app.render();
      }
    );
  }
  NS.views['console-closed'] = {
    standalone: true,
    edition: 'diy',
    title: 'This portal is closed',
    render() {
      if (!closed) return page('<p class="cs-loading">Loading…</p>', outBtn());
      const p = NS.session.person();
      if (!closed.other && p && p.kind === 'team' && p.role === 'owner')
        return page(
          `<h1 class="sd-h">${h(CLOSE.closed(longDate(closed.deleteOn)))}</h1>
          <div class="cs-row"><button class="btn btn-primary" type="button" data-action="close-reopen">${CLOSE.reopen}</button><button class="btn" type="button" data-action="close-export">${CLOSE.export}</button></div>`,
          outBtn()
        );
      return page(`<p class="sg-lede">${h(closed.error)}</p>`, outBtn());
    },
    after() {
      if (served() && !closed) probe();
    }
  };

  /* ---------- the idle question (plan 15-16, SE-09, C-08) ---------- */
  // The server ends a session after its idle minutes with no call (GET /v1/auth/me gives them). Two minutes before, the
  // page asks; 'Stay signed in' is one call; at the limit the sign-in page.
  const IDLE_Q = 'You will be signed out in 2 minutes. Stay signed in?';
  let asking = false;
  function idleTick() {
    if (!served() || stage() !== 'full' || !NS.session.lastCall) return;
    const m = me();
    const limit = ((m && m.idleMinutes) || 60) * 60000;
    const quiet = Date.now() - NS.session.lastCall();
    if (quiet >= limit) {
      if (asking) U.closeDialog();
      asking = false;
      stageNow = null;
      return NS.session.signOut();
    }
    if (quiet >= limit - 2 * 60000) {
      if (asking) return;
      asking = true;
      U.dialog(
        `<div class="dlg-head"><div><h2>${IDLE_Q}</h2></div></div>
        <div class="dlg-body"><div class="cs-row cs-row-end"><button class="cs-btn" type="button" data-action="idle-out">Sign out</button><button class="cs-btn cs-btn-primary" type="button" data-action="idle-stay" autofocus>Stay signed in</button></div></div>`,
        'dlg-ntf dlg-session'
      );
      return;
    }
    if (asking) {
      asking = false;
      U.closeDialog();
    }
  }
  NS.actions['idle-stay'] = async () => {
    asking = false;
    U.closeDialog();
    try {
      await api('GET', '/v1/auth/me');
    } catch (e) {
      stageNow = null;
      go('signin');
    }
  };
  NS.actions['idle-out'] = () => {
    asking = false;
    U.closeDialog();
    stageNow = null;
    NS.session.signOut();
  };
  if (served()) setInterval(idleTick, 15000);

  NS.signin = {
    gate,
    bar,
    demo,
    /** The common-password list for the preview's sign-up (plan 15-16): load() it, then problem(pw) is the server's sentence or ''. */
    common: { load: loadCommon, problem: (pw) => (isCommon(pw) ? SAY.common : '') },
    setup(aud) {
      audience = aud === 'investor' ? 'investor' : 'console';
      go('signin-setup');
    },
    code(aud) {
      audience = aud === 'investor' ? 'investor' : 'console';
      go('signin-code');
    }
  };
})(window.CVPortal);
