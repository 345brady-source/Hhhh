/*
 * Carrow & Vale self-serve edition (internally "diy"): sign-up and the team. Investors never see
 * this name: every page they see carries only their firm's brand.
 *
 * A sponsor creates its own portal here, with no Carrow & Vale staff
 * involved: firm, brand and the first admin account. The console overview
 * then walks through the rest (verification providers, ACH, first offering,
 * subscription agreement, team, investors). Admins invite team members and
 * choose each one's role on the Team page.
 *
 * In production, sign-up creates the account on the platform's identity
 * service (email verification and two-factor authentication) and the
 * workspace in the platform database. This build keeps it in the browser.
 */
(function (NS) {
  'use strict';
  const E = NS.EDITION;
  if (!E || !E.diy) return;
  const U = NS.ui;
  const { h, icon, date } = U;
  const S = () => NS.state;
  const W = () => NS.state.ws;
  const today = () => NS.dates.today();
  const uid = (p) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

  const FOCUS = [
    ['realestate', 'Real estate syndications or DSTs'],
    ['fund', 'Private equity, venture or credit funds'],
    ['open', 'Hedge, digital asset or other open-ended funds'],
    ['other', 'Something else']
  ];

  /* ---------- Sign-up ---------- */
  /* Person names are asked as first and last name; the rest of the portal keeps the name as one string (name). */
  const personName = (f) => [f.first, f.last].map((x) => String(x || '').trim()).filter(Boolean).join(' ');
  /** '' when both parts are there (a full name typed into the first field also counts, for pasted names). */
  const nameProblem = (f, who) => (!personName(f) ? `Enter ${who} first and last name.` : !String(f.last || '').trim() && !/\s/.test(personName(f)) ? `Enter ${who} last name.` : '');
  /** First name and last name inputs bound to f.first and f.last (cls: the form's field class). */
  const nameInputs = (cls, idp, bind, f, extra, errHtml) =>
    `<label class="${cls}" for="${idp}-name"><span>First name</span><input id="${idp}-name" type="text" autocomplete="given-name" maxlength="60" data-bind="${bind}:first" value="${h(f.first || '')}"${extra || ''}></label><label class="${cls}" for="${idp}-last"><span>Last name</span><input id="${idp}-last" type="text" autocomplete="family-name" maxlength="60" data-bind="${bind}:last" value="${h(f.last || '')}"${extra || ''}>${errHtml || ''}</label>`;
  /** The sign-up form as it opens (its choices before the visitor changes any). */
  const SIGNUP = () => ({ firm: '', name: '', email: '', password: '', focus: 'realestate', color: '#006C95', logo: '', logoName: '', errors: {} });
  function signupState() {
    const u = S().ui;
    if (!u.signup) u.signup = SIGNUP();
    return u.signup;
  }
  const wordmark = () => `<span class="sd-brand">${NS.CV_MARK}<span class="sd-word">Carrow &amp; Vale</span></span>`;

  NS.views['diy-start'] = {
    standalone: true,
    edition: 'diy',
    title: 'Carrow & Vale · Create your investor portal',
    render() {
      const f = signupState();
      const e = f.errors;
      const err = (k) => (e[k] ? `<span class="field-error" id="sd-err-${k}">${h(e[k])}</span>` : '');
      const inval = (k) => (e[k] ? ` aria-invalid="true" aria-describedby="sd-err-${k}"` : '');
      return `<div class="sd">
        <header class="sd-head"><div class="sd-head-in">${wordmark()}<a class="sd-signin" href="#" data-action="diy-sample" data-id="kestrel-bay">Explore a sample portal</a></div></header>
        <main class="sd-main" id="main" tabindex="-1">
          <div class="sd-solo">
            <form class="sd-card sd-form" data-form="diy-signup" novalidate>
              <h1 class="sd-h">Create your portal</h1>
              <label class="field" for="sd-firm"><span>Firm name</span><input id="sd-firm" type="text" autocomplete="organization" data-bind="signup:firm" value="${h(f.firm)}"${inval('firm')}>${err('firm')}</label>
              <div class="sd-row2">${nameInputs('field', 'sd', 'signup', f, inval('name'), err('name'))}</div>
              <label class="field" for="sd-email"><span>Work email</span><input id="sd-email" type="email" autocomplete="email" data-bind="signup:email" value="${h(f.email)}"${inval('email')}>${err('email')}</label>
              <label class="field" for="sd-password"><span>Password</span><input id="sd-password" type="password" autocomplete="new-password" data-bind="signup:password" value="${h(f.password)}"${inval('password')}><span class="hint">At least 10 characters. You will add a second sign-in step after this.</span>${err('password')}</label>
              <fieldset class="field choice"><legend>What do you raise?</legend>${FOCUS.map(([v, l]) => `<label class="choice-row"><input type="radio" name="sd-focus" value="${v}" data-bind="signup:focus"${f.focus === v ? ' checked' : ''}><span>${h(l)}</span></label>`).join('')}</fieldset>
              <div class="sd-brandrow">
                <label class="field" for="sd-color"><span>Brand color</span><input id="sd-color" type="color" data-bind="signup:color" value="${h(f.color)}"></label>
                <label class="field" for="sd-logo"><span>Logo <em>Optional</em></span><input id="sd-logo" type="file" accept="image/png,image/jpeg,image/svg+xml" data-change="diy-logo"><span class="hint">${f.logoName ? `Attached: ${h(f.logoName)}` : 'PNG, JPG or SVG. You can change it later.'}</span></label>
              </div>
              <button class="btn btn-primary sd-submit" type="submit">Create my portal</button>
              <p class="hint">By creating a portal you agree to the Carrow &amp; Vale terms of service. No card is needed to start.</p>
            </form>
          </div>
        </main>
        <footer class="sd-foot">Your investors see only your firm’s brand. Prefer Carrow &amp; Vale to run your portal for you? Ask about the managed service.<br><a href="security.html">Security</a> · <a href="disclosure.html">Report a security problem</a></footer>
      </div>`;
    },
    after() {
      // The preview refuses a common password on this device with the server's own sentence (signin.js loads the list).
      if (!(NS.session && NS.session.on) && NS.signin && NS.signin.common) NS.signin.common.load();
    }
  };
  NS.binders.signup = (path, v) => {
    const f = signupState();
    f[path] = v;
    if (path === 'first' || path === 'last') {
      f.name = personName(f);
      path = 'name';
    }
    if (f.errors[path]) {
      delete f.errors[path];
      const m = document.getElementById('sd-err-' + path);
      if (m) m.remove();
    }
  };
  NS.changes['diy-logo'] = (el) => {
    const f = signupState();
    const file = el.files && el.files[0];
    if (!file) return;
    if (file.size > 600 * 1024) return U.toast('Use a logo under 600 KB.');
    const r = new FileReader();
    r.onload = () => {
      f.logo = String(r.result);
      f.logoName = file.name;
      NS.app.render();
    };
    r.readAsDataURL(file);
  };
  /** The firm's first workspace as the sign-up form describes it: the brand, the support address and the Owner on the team. */
  function firstWorkspace(ws, f, ownerId) {
    const firm = f.firm.trim();
    const t = ws.tenant;
    const domain = String(f.email).trim().split('@')[1].toLowerCase();
    t.colors = Object.assign({}, t.colors, { primary: f.color || t.colors.primary });
    if (f.logo) t.logo = Object.assign({}, t.logo, { type: 'image', image: f.logo });
    t.domain = `investors.${domain}`;
    // Investors see only what the firm enters: no sample phone, hours or disclosure (Portal and brand fills them in).
    t.support = Object.assign({}, t.support, { email: `investors@${domain}`, phone: '', hours: '' });
    t.disclaimer = '';
    t.legalName = /\b(llc|lp|l\.p\.|inc|ltd)\b/i.test(firm) ? firm : `${firm}, LLC`;
    const plain = firm.replace(/,?\s*(LLC|L\.L\.C\.|LP|L\.P\.|Inc\.?|Ltd\.?)$/i, '').trim();
    t.shortName = plain.length <= 24 ? plain : plain.split(/\s+/).slice(0, 2).join(' ');
    t.onboarding = Object.assign({}, t.onboarding, { accreditation: true, ach: f.focus === 'open' ? 'optional' : 'required' });
    ws.team = [{ id: ownerId || uid('tm'), name: f.name.trim(), email: f.email.trim(), role: 'admin', owner: true, status: 'active', current: true, added: today() }];
    ws.setup = { createdAt: new Date().toISOString(), focus: f.focus, edition: 'diy' };
    if (NS.integrations) NS.integrations.ensure(ws);
    if (NS.audit) NS.audit.log(ws, { action: 'Portal created', record: t.id, detail: `${firm} signed up for Carrow & Vale; first admin ${f.name.trim()} (${f.email.trim()})` });
    return ws;
  }
  /**
   * The firm's first workspace for a served page that has none stored and no sign-up of its own in memory (a reload, or a
   * sign-in on another device, before two-step set-up was finished): built as the sign-up builds it, from the firm's name
   * and the Owner's name and email the server holds; the form's choices are its opening ones (session.js read).
   */
  NS.diy = Object.assign(NS.diy || {}, {
    firstWorkspace: (ws, owner) => firstWorkspace(ws, Object.assign(SIGNUP(), { firm: owner.firm, name: owner.name, email: owner.email }), owner.id)
  });
  /** A refusal of the sign-up shown in the field it concerns: a password sentence under Password, the rest under Work email. */
  function signupRefused(f, msg) {
    f.errors = /password|characters/i.test(msg) ? { password: msg } : { email: msg };
    NS.app.render();
    const first = document.querySelector('[aria-invalid="true"]');
    if (first) first.focus();
  }
  let signingUp = false;
  /**
   * Plan 15-16 (SE-01, W-09). A served page: POST /v1/auth/signup makes the firm and its Owner on the server; the first
   * workspace is built here under the server's workspace id and saved once two-step sign-in is on (session.js, version 0);
   * the Owner goes straight to the set-up. The preview: the portal is made in this browser as before, the password is kept
   * on this device only (signin.js demo) and the same set-up follows, saying it is a demo.
   */
  NS.forms['diy-signup'] = async (form) => {
    if (signingUp) return;
    const f = signupState();
    const e = {};
    if (!String(f.firm).trim()) e.firm = 'Enter your firm’s name.';
    f.name = personName(f) || String(f.name || '').trim();
    if (nameProblem(f, 'your')) e.name = nameProblem(f, 'your');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(f.email).trim())) e.email = 'Enter a valid email address.';
    if (String(f.password).length < 10) e.password = 'Use at least 10 characters.';
    else if (!(NS.session && NS.session.on) && NS.signin && NS.signin.common) e.password = NS.signin.common.problem(f.password);
    if (!e.password) delete e.password;
    f.errors = e;
    if (Object.keys(e).length) {
      NS.app.render();
      const first = document.querySelector('[aria-invalid="true"]');
      if (first) first.focus();
      return;
    }
    const firm = f.firm.trim();
    const name = f.name.trim();
    const email = String(f.email).trim();
    const password = String(f.password);
    const button = form && form.querySelector('button[type=submit]');
    signingUp = true;
    if (button) button.disabled = true;
    try {
      if (NS.session && NS.session.on) {
        let r;
        try {
          r = await NS.session.api('POST', '/v1/auth/signup', { firm, name, email, password });
        } catch (err) {
          return signupRefused(f, err.message);
        }
        NS.session.first(firstWorkspace(NS.workspace.blank(firm, r.workspace.id), f, r.person && r.person.id));
        S().ui.signup = null;
        await NS.session.start(); // the session the sign-up opened, at its set-up stage
        NS.app.go('signin-setup');
      } else {
        const ws = firstWorkspace(NS.workspace.create(firm), f);
        NS.workspace.save(ws, true);
        S().role = 'admin';
        NS.store.set('role', 'admin');
        S().ui.signup = null;
        NS.app.setClient(ws.tenant.id);
        const owner = (W().team || []).find((m) => m.owner);
        await NS.signin.demo.enroll(owner, { email, password });
        await NS.signin.demo.signIn(owner, password); // two-step is set up next, as on a served page
        NS.app.go('signin-setup');
      }
      U.toast(`Welcome, ${name.split(' ')[0]}. Your portal is ready.`);
    } finally {
      signingUp = false;
      if (button && button.isConnected) button.disabled = false;
    }
  };
  NS.actions['diy-sample'] = (el, e) => {
    if (e) e.preventDefault();
    S().role = 'admin';
    NS.store.set('role', 'admin');
    NS.app.setClient(el.getAttribute('data-id'), 'console');
  };

  /* ---------- Offering sign-up link: prospective investors join on their own ---------- */
  // Plan 14-07 (C-09): a Rule 506(b) offering's link goes only to people the firm already knows; never posted publicly.
  const S506B_LINK = 'Send this link only to people your firm already knows, by personal email. Do not post it publicly: for a Rule 506(b) offering that would be general solicitation. For prospects, a data room gives each person their own link. <span class="dr-tbc">To be confirmed</span>';
  const joinUrl = (ws, o) => `${location.origin}${location.pathname}?tenant=${encodeURIComponent(ws.tenant.id)}#join-${o.id}`;
  NS.actions['join-link'] = (el) => {
    const ws = W();
    const o = ws.offerings.find((x) => x.id === el.getAttribute('data-id'));
    if (!o) return;
    const url = joinUrl(ws, o);
    U.dialog(
      `<div class="dlg-head"><div><h2>Investor sign-up link</h2><p>${h(o.name)}</p></div><div class="dlg-actions"><button class="icon-btn" type="button" data-action="close-dialog" aria-label="Close">${icon('close')}</button></div></div>
      <div class="dlg-body iv-dlg">
        <p class="hint">${NS.eligibility && NS.eligibility.regime && NS.eligibility.regime(o) === '506b' ? S506B_LINK : 'Share this link in your offering emails or on your website.'} Prospective investors create an account, are verified automatically (identity, sanctions screening${NS.integrations && NS.integrations.needsAccreditation(ws, null, o) ? ' and accreditation' : ''}), and can then review the documents and subscribe.</p>
        <code class="sd-link" id="join-url">${h(url)}</code>
        <div class="ob-actions"><button class="btn" type="button" data-action="close-dialog">Close</button><button class="btn btn-primary" type="button" data-action="join-copy">Copy link</button></div>
      </div>`,
      'dlg-iv'
    );
  };
  NS.actions['join-copy'] = () => {
    const el = document.getElementById('join-url');
    if (el) U.copy(el.textContent, el);
  };
  function joinState(oid) {
    const u = S().ui;
    if (!u.join || u.join.oid !== oid) u.join = { oid, name: '', email: '', type: 'individual', consent: false, errors: {} };
    return u.join;
  }
  NS.views.join = {
    standalone: true,
    edition: 'diy',
    title: 'Create your investor account',
    render(oid) {
      const ws = W();
      const t = ws.tenant;
      const o = ws.offerings.find((x) => x.id === oid);
      // Plan 19-19: the header row in the theme's header colour and the sponsor's picture above the form (onboarding.js NS.flowKit).
      const FK = NS.flowKit;
      const headWith = (ask) => (FK ? FK.head(t, 'Investor sign-up', ask) : `<header class="pt-head"><div class="pt-head-in"><span class="pt-logo">${NS.brand.lockup(t)}</span><span class="ob-note">Investor sign-up</span>${ask}</div></header>`);
      const head = headWith('');
      if (!o || o.status !== 'Raising') return `<div class="pt pt-auth">${head}<main class="pt-main" id="main" tabindex="-1"><div class="pt-wrap"><p class="empty">This offering is not accepting new investors. Contact ${h(t.support.team)} at ${h(t.support.email)}.</p></div></main></div>`;
      const f = joinState(oid);
      const e = f.errors;
      const err = (k) => (e[k] ? `<span class="field-error" id="jn-err-${k}">${h(e[k])}</span>` : '');
      const terms = (o.terms || []).filter((r) => r.show && r.label).slice(0, 6);
      const needAcc = NS.integrations && NS.integrations.needsAccreditation(ws, null, o);
      return `<div class="pt pt-auth">${headWith(NS.portalKit ? NS.portalKit.askEntry(t) : '')}
        <main class="pt-main" id="main" tabindex="-1">${(FK ? FK.blocks : (x, html) => html)(t, `<div class="pt-wrap ob">
          <div class="ob-form">
            <h1>${h(o.name)}</h1>
            <p class="lede">${h(o.type)}${o.summary ? ` · ${h(o.summary)}` : ''}</p>
            ${terms.length ? `<dl class="terms">${terms.map((r) => `<div><dt>${h(r.label)}</dt><dd>${h(r.value)}</dd></div>`).join('')}</dl>` : ''}
            <p class="meta">Create an account to see the offering documents and subscribe. ${h(t.shortName)} verifies the identity of every investor${needAcc ? ' and, because this is a Rule 506(c) offering, confirms that each investor is accredited' : ''}. One guided page takes you from your account to your subscription documents in about 10–15 minutes.</p>
            <form class="form-grid" data-form="join" novalidate>
              ${nameInputs('field', 'jn', 'join', f, e.name ? ' aria-invalid="true"' : '', err('name'))}
              <label class="field" for="jn-email"><span>Email</span><input id="jn-email" type="email" autocomplete="email" data-bind="join:email" value="${h(f.email)}"${e.email ? ' aria-invalid="true"' : ''}>${err('email')}</label>
              <fieldset class="field field-wide choice"><legend>Investing as</legend>${Object.keys(NS.ENTITY_TYPES).map((k) => `<label class="choice-row"><input type="radio" name="jn-type" value="${k}" data-bind="join:type"${f.type === k ? ' checked' : ''}><span>${h(NS.ENTITY_TYPES[k].label)}</span></label>`).join('')}</fieldset>
              <label class="check field-wide" for="jn-consent"><input id="jn-consent" type="checkbox" data-bind="join:consent"${f.consent ? ' checked' : ''}><span>I agree to receive account notices and documents from ${h(t.shortName)} electronically.</span></label>${err('consent')}
              <div class="ob-actions field-wide"><button class="btn btn-primary" type="submit">Create my account</button></div>
            </form>
          </div>
        </div>`, o)}</main>${NS.portalFooter ? NS.portalFooter() : ''}</div>`;
    }
  };
  NS.binders.join = (path, v) => {
    const f = S().ui.join;
    if (!f) return;
    f[path] = v;
    if (path === 'first' || path === 'last') f.name = personName(f);
  };
  NS.forms.join = () => {
    const ws = W();
    const f = S().ui.join;
    const o = ws.offerings.find((x) => x.id === f.oid);
    const e = {};
    const email = String(f.email).trim();
    f.name = personName(f) || String(f.name || '').trim();
    if (nameProblem(f, 'your')) e.name = nameProblem(f, 'your');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) e.email = 'Enter a valid email address.';
    if (!f.consent) e.consent = 'Agree to electronic delivery to continue.';
    f.errors = e;
    if (Object.keys(e).length) return NS.app.render();
    let inv = ws.investors.find((x) => x.email.toLowerCase() === email.toLowerCase());
    if (!inv) {
      const nums = ws.investors.map((x) => Number(String(x.id).split('-').pop()) || 0);
      inv = {
        id: `${ws.tenant.idPrefix}-${Math.max(1000, ...nums) + 1}`,
        contact: f.name.trim(),
        title: f.name.trim(),
        type: f.type,
        email,
        phone: '',
        address: '',
        tinLast4: '',
        accreditation: { basis: '', date: '' },
        taxForm: '',
        edelivery: true,
        onboarding: { status: 'invited', step: 0, invited: today(), completed: '', source: 'offering link', offeringId: o ? o.id : '' },
        payment: { method: 'check', bank: null },
        positions: []
      };
      ws.investors.push(inv);
      if (NS.audit) NS.audit.log(ws, { action: 'Investor signed up from offering link', record: inv.id, fund: o ? o.id : '', detail: `${inv.title} (${inv.email}) for ${o ? o.name : 'an offering'}`, actor: `${inv.title} (investor)` });
    }
    S().role = 'investor';
    NS.store.set('role', 'investor');
    S().ui.join = null;
    NS.app.save(true);
    if (inv.onboarding.status === 'complete') {
      S().viewer = inv.id;
      // An account on file goes through the guided subscription of an investor on file (status step, subscription,
      // agreement), never the typed form with its accredited statement (plan 06-08, C-05, D-30).
      if (o && NS.inviteFlow) {
        const it = NS.inviteFlow.selfInvite(ws, inv, o, { existing: true });
        NS.app.save(true);
        return NS.app.go('invite-' + it.token);
      }
      return NS.app.go(o ? `subscribe-${o.id}` : 'overview');
    }
    // The same guided flow as an emailed invitation: an invitation record of their own, opened straight away.
    if (NS.inviteFlow) {
      const it = NS.inviteFlow.selfInvite(ws, inv, o);
      S().viewer = inv.id;
      NS.app.save(true);
      return NS.app.go('invite-' + it.token);
    }
    NS.startOnboarding(inv.id);
  };

  /* ---------- Team ---------- */
  // Plan 15-16 (SE-05, C-10, C-11, W-10): the five roles of roles.js. On a page the integration server serves the team is
  // the server's people (GET /v1/team and its routes, 15-05 and 15-14; two-step resets through 15-04's route) and every
  // refusal is the server's sentence; in the preview the team stays in this browser's workspace (ws.team).
  const RL = () => NS.roles || { ROLES: ['owner', 'admin', 'team', 'readonly', 'accountant'], LABELS: {}, LINES: {} };
  const CHOOSE = ['admin', 'team', 'readonly', 'accountant']; // the Owner's role changes only by Make Owner
  const label = (r) => RL().LABELS[r] || r;
  const served = () => !!(NS.session && NS.session.on);
  /** Today as the dates are judged: the server's day (UTC) on a served page, this device's in the preview. */
  const day0 = () => (served() ? new Date().toISOString().slice(0, 10) : today());
  const dayPlus = (n) => NS.dates.isoOf(new Date(NS.dates.parse(day0()).getTime() + n * 864e5));
  /** The role a saved member shows: the member marked owner is the Owner; a role outside the five is Staff. */
  const roleOf = (m) => (m.owner || m.role === 'owner' ? 'owner' : RL().ROLES.indexOf(m.role) >= 0 ? m.role : 'team');
  function team(ws) {
    if (!ws.team || !ws.team.length) ws.team = [{ id: uid('tm'), name: `${ws.tenant.shortName} admin`, email: ws.tenant.support.email, role: 'admin', owner: true, status: 'active', current: true, added: today() }];
    // A team saved before plan 15-16: its first admin is the Owner when none is marked; a role outside the five is Staff.
    // The Owner's saved role stays 'admin' (the change log's actor is found by it, app.js).
    if (!ws.team.some((m) => m.owner)) {
      const first = ws.team.find((m) => m.role === 'admin' && m.status !== 'invited') || ws.team.find((m) => m.role === 'admin');
      if (first) first.owner = true;
    }
    ws.team.forEach((m) => {
      if (!m.owner && CHOOSE.indexOf(m.role) < 0) m.role = 'team';
    });
    return ws.team;
  }
  NS.diyTeam = team;
  function teamState() {
    const u = S().ui;
    if (!u.team) u.team = { name: '', email: '', role: 'team', err: '' };
    return u.team;
  }
  // Served page: the people as the server last answered, the last invitation's answer and the link shown once.
  let tsv = { list: null, sent: null, link: '' };
  let renewing = ''; // the row whose Renew date is open
  window.addEventListener('hashchange', () => {
    if (!/^#console-team/.test(location.hash)) {
      tsv = { list: null, sent: null, link: '' };
      renewing = '';
    }
  });
  async function loadTeam() {
    try {
      tsv.list = await NS.session.api('GET', '/v1/team');
    } catch (e) {
      tsv.list = tsv.list || [];
      U.toast(e.message);
    }
    if (NS.app.state.route === 'console-team') NS.app.render();
  }
  /** One server call of the Team page; a refusal shows the server's sentence; the list is read again either way. */
  async function teamCall(method, path, body, fresh) {
    try {
      const run = () => NS.session.api(method, path, body);
      if (!fresh) return await run();
      try {
        return await run();
      } catch (e) {
        if (e.status === 401 && e.code === 'fresh' && (await NS.session.confirmPassword())) return await run();
        throw e;
      }
    } catch (e) {
      U.toast(e.message);
      return null;
    } finally {
      loadTeam();
    }
  }
  /** The rows as one shape for both modes. */
  function people() {
    if (served()) {
      const meId = (NS.session.person() || {}).id;
      return (tsv.list || []).filter((p) => p.status !== 'removed').map((p) => Object.assign({}, p, { role: p.owner ? 'owner' : p.role, current: p.id === meId, since: p.status === 'invited' ? String(p.invitedAt || '').slice(0, 10) : '' }));
    }
    return team(W()).map((m) => ({ id: m.id, name: m.name, email: m.email, role: roleOf(m), status: m.status, owner: roleOf(m) === 'owner', endsOn: m.endsOn || '', current: !!m.current, since: m.added }));
  }
  /** The viewer's own role on this page. */
  function myRole() {
    if (served()) return ((NS.session.person() || {}).role) || 'team';
    const me = team(W()).find((m) => m.current);
    return me ? roleOf(me) : 'admin';
  }
  function hint() {
    if (!served()) return 'A live portal emails them a link to set a password and turn on two-step sign-in (simulated in this demo).';
    if (tsv.sent === true) return 'They get an email to set a password and turn on two-step sign-in.';
    if (tsv.sent === false) return 'You get a link to send them yourself. It works for 7 days.';
    return '';
  }
  NS.views['console-team'] = {
    mode: 'console',
    edition: 'diy',
    render() {
      const K = NS.consoleKit;
      const f = teamState();
      const list = people();
      const mine = myRole();
      const lead = mine === 'owner' || mine === 'admin';
      const rows = list
        .map((m) => {
          const role = m.role === 'owner' ? `<span class="cs-badge">${h(label('owner'))}</span>` : `<select aria-label="Role for ${h(m.name)}" data-change="team-role" data-id="${h(m.id)}">${CHOOSE.map((r) => `<option value="${r}"${m.role === r ? ' selected' : ''}>${h(label(r))}</option>`).join('')}</select>`;
          const until = m.role === 'accountant' && m.endsOn ? `<span class="sub">Until ${date(m.endsOn)}</span>` : '';
          const renew =
            m.role === 'accountant'
              ? renewing === m.id
                ? `<label class="cs-field" for="tm-renew-date"><span>Until</span><input id="tm-renew-date" type="date" value="${h(dayPlus(90))}" min="${h(day0())}" max="${h(dayPlus(365))}"></label> <button class="cs-btn cs-btn-small cs-btn-primary" type="button" data-action="team-renew-save" data-id="${h(m.id)}">Renew</button>`
                : ` <button class="cs-btn cs-btn-small" type="button" data-action="team-renew" data-id="${h(m.id)}">Renew</button>`
              : '';
          const status = m.status === 'invited' ? `Invited ${date(m.since)}` : m.since ? `Active since ${date(m.since)}` : 'Active';
          const acts = [];
          if (m.status === 'invited') acts.push(`<button class="cs-btn cs-btn-small" type="button" data-action="team-resend" data-id="${h(m.id)}">Resend invite</button>`);
          if (served() && mine === 'owner' && m.role === 'admin' && m.status === 'active') acts.push(`<button class="cs-btn cs-btn-small" type="button" data-action="team-owner" data-id="${h(m.id)}">Make Owner</button>`);
          if (served() && lead && !m.current && m.status !== 'invited' && !(m.role === 'owner' && mine !== 'owner')) acts.push(`<button class="cs-btn cs-btn-small" type="button" data-action="team-reset" data-id="${h(m.id)}">Reset two-step</button>`);
          if (m.role !== 'owner' && !m.current) acts.push(`<button class="cs-btn cs-btn-small" type="button" data-action="team-remove" data-id="${h(m.id)}">Remove</button>`);
          return `<tr>
          <th scope="row">${h(m.name)}${m.current ? ' <span class="cs-muted">(you)</span>' : ''}<span class="sub">${h(m.email)}</span></th>
          <td>${role}${until}</td>
          <td>${status}</td>
          <td class="num">${acts.join(' ')}${renew}</td>
        </tr>`;
        })
        .join('');
      const table = served() && !tsv.list ? '<p class="cs-loading">Loading…</p>' : `<div class="tbl-scroll"><table class="cs-tbl"><thead><tr><th scope="col">Person</th><th scope="col">Role</th><th scope="col">Status</th><th scope="col"><span class="sr-only">Actions</span></th></tr></thead><tbody>${rows}</tbody></table></div>`;
      const link = served() && tsv.link ? `<p class="cs-wide"><code class="sd-link" id="tm-link">${h(tsv.link)}</code> <button class="cs-btn cs-btn-small" type="button" data-action="team-link-copy">Copy</button></p>` : '';
      return K.shell(
        `${K.head('Team', 'Who can sign in to your console, and what each person can do.')}
        ${K.panel('', table)}
        ${K.panel(
          'Invite someone',
          `<form class="cs-grid cs-grid-3" data-form="team-invite" novalidate>
            ${nameInputs('cs-field', 'tm', 'team', f, '', '')}
            <label class="cs-field" for="tm-email"><span>Email</span><input id="tm-email" type="email" data-bind="team:email" value="${h(f.email)}"></label>
            <label class="cs-field" for="tm-role"><span>Role</span><select id="tm-role" data-bind="team:role">${CHOOSE.map((r) => `<option value="${r}"${f.role === r ? ' selected' : ''}>${h(label(r))}</option>`).join('')}</select></label>
            ${f.err ? `<p class="cs-error cs-wide">${h(f.err)}</p>` : ''}
            <div class="cs-row cs-wide"><button class="cs-btn cs-btn-primary" type="submit">${icon('plus')}Send invitation</button><span class="cs-hint">${h(hint())}</span></div>
            ${link}
          </form>`
        )}
        ${K.panel('Roles', `<dl class="cs-kv ik-kv team-roles">${RL().ROLES.map((r) => `<div><dt>${h(label(r))}</dt><dd>${h(RL().LINES[r] || '')}</dd></div>`).join('')}</dl>`)}`,
        'console-team'
      );
    },
    after() {
      if (served() && !tsv.list) loadTeam();
    }
  };
  NS.binders.team = (path, v) => {
    const f = teamState();
    f[path] = v;
    if (path === 'first' || path === 'last') f.name = personName(f);
  };
  /**
   * Plan 13-08 (EM-12, C-03): the preview's toast never says an invitation was sent: with no server it is simulated; with
   * one, the invitation is kept until then. (A served page shows what the server did in the hint instead.)
   */
  function inviteToast(email) {
    let server = '';
    try {
      server = NS.integrations && NS.integrations.serverUrl ? NS.integrations.serverUrl(W()) : '';
    } catch (e) {
      server = '';
    }
    return server ? `Invitation to ${email} saved; it is emailed once sign-in accounts are connected.` : `Invitation to ${email} ${NS.emails ? NS.emails.SIMULATED : '(simulated in this demo)'}.`;
  }
  const findLocal = (id) => team(W()).find((x) => x.id === id);
  const nameOf = (id) => (people().find((p) => p.id === id) || {}).name || '';
  NS.forms['team-invite'] = async () => {
    const f = teamState();
    const email = String(f.email).trim();
    const role = CHOOSE.indexOf(f.role) >= 0 ? f.role : 'team';
    f.name = personName(f) || String(f.name || '').trim();
    f.err = nameProblem(f, 'their') ? nameProblem(f, 'their') : !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ? 'Enter a valid email address.' : !served() && team(W()).some((m) => m.email.toLowerCase() === email.toLowerCase()) ? 'That person is already on the team.' : '';
    if (f.err) return NS.app.render();
    if (served()) {
      try {
        const r = await NS.session.api('POST', '/v1/team/invite', { name: f.name.trim(), email, role });
        tsv.sent = !!r.sent;
        tsv.link = r.sent ? '' : r.link || '';
        S().ui.team = null;
      } catch (e) {
        f.err = e.message;
      }
      return loadTeam();
    }
    const m = { id: uid('tm'), name: f.name.trim(), email, role, status: 'invited', added: today() };
    if (role === 'accountant') m.endsOn = dayPlus(90);
    team(W()).push(m);
    NS.consoleKit.audit('Team member invited', `${m.name} (${m.email}) as ${label(role).toLowerCase()}`, '', m.id);
    S().ui.team = null;
    NS.app.save(true);
    NS.app.render();
    U.toast(inviteToast(m.email));
  };
  NS.changes['team-role'] = async (el) => {
    const id = el.getAttribute('data-id');
    const to = CHOOSE.indexOf(el.value) >= 0 ? el.value : 'team';
    if (served()) return teamCall('POST', `/v1/team/${encodeURIComponent(id)}/role`, { role: to });
    const m = findLocal(id);
    if (!m || m.owner) return NS.app.render();
    const from = roleOf(m);
    m.role = to;
    m.endsOn = to === 'accountant' ? m.endsOn || dayPlus(90) : '';
    NS.consoleKit.audit('Team role changed', `${m.name}: ${label(from)} → ${label(to)}`, '', m.id);
    NS.app.save(true);
    NS.app.render();
  };
  NS.actions['team-renew'] = (el) => {
    renewing = el.getAttribute('data-id');
    NS.app.render();
  };
  NS.actions['team-renew-save'] = async (el) => {
    const id = el.getAttribute('data-id');
    const input = document.getElementById('tm-renew-date');
    const endsOn = input ? input.value : '';
    renewing = '';
    if (served()) return teamCall('POST', `/v1/team/${encodeURIComponent(id)}/renew`, { endsOn });
    const m = findLocal(id);
    if (!m) return NS.app.render();
    if (!endsOn || endsOn < day0() || endsOn > dayPlus(365)) {
      U.toast('Choose an end date from today to 365 days from today.');
      return NS.app.render();
    }
    m.endsOn = endsOn;
    NS.consoleKit.audit('Access renewed', `${m.name} until ${date(endsOn)}`, '', m.id);
    NS.app.save(true);
    NS.app.render();
  };
  NS.actions['team-resend'] = async (el) => {
    const id = el.getAttribute('data-id');
    if (served()) {
      const r = await teamCall('POST', `/v1/team/${encodeURIComponent(id)}/resend`, {});
      if (r) {
        tsv.sent = !!r.sent;
        tsv.link = r.sent ? '' : r.link || '';
      }
      return;
    }
    const m = findLocal(id);
    if (m) U.toast(inviteToast(m.email));
  };
  /** A confirm step: the question, Cancel and the action's own button. */
  function confirmStep(title, text, yes, id, words) {
    U.dialog(
      `<div class="dlg-head"><div><h2>${h(title)}</h2></div><div class="dlg-actions"><button class="icon-btn" type="button" data-action="close-dialog" aria-label="Close">${icon('close')}</button></div></div>
      <div class="dlg-body"><p>${h(text)}</p><div class="cs-row cs-row-end"><button class="cs-btn" type="button" data-action="close-dialog">Cancel</button><button class="cs-btn cs-btn-primary" type="button" data-action="${yes}" data-id="${h(id)}">${h(words)}</button></div></div>`,
      'dlg-ntf'
    );
  }
  NS.actions['team-owner'] = (el) => {
    const id = el.getAttribute('data-id');
    const me = NS.session.person() || {};
    confirmStep('Make Owner', `${nameOf(id)} becomes the Owner. ${me.name || ''} becomes an Admin.`, 'team-owner-yes', id, 'Make Owner');
  };
  NS.actions['team-owner-yes'] = (el) => {
    U.closeDialog();
    teamCall('POST', '/v1/team/transfer', { to: el.getAttribute('data-id') }, true);
  };
  NS.actions['team-reset'] = (el) => {
    const id = el.getAttribute('data-id');
    confirmStep('Reset two-step', `${nameOf(id)}: Reset two-step`, 'team-reset-yes', id, 'Reset two-step');
  };
  NS.actions['team-reset-yes'] = (el) => {
    U.closeDialog();
    teamCall('POST', `/v1/auth/people/${encodeURIComponent(el.getAttribute('data-id'))}/two-step/reset`, {}, true);
  };
  NS.actions['team-link-copy'] = () => {
    const n = document.getElementById('tm-link');
    if (n) U.copy(n.textContent, n);
  };
  NS.actions['team-remove'] = (el) => {
    const id = el.getAttribute('data-id');
    if (S().ui.teamDel !== id) {
      S().ui.teamDel = id;
      el.textContent = 'Click again to remove';
      return;
    }
    S().ui.teamDel = null;
    if (served()) return teamCall('POST', `/v1/team/${encodeURIComponent(id)}/remove`, {});
    const w = W();
    const m = findLocal(id);
    if (!m || m.owner || m.current) return;
    w.team = team(w).filter((x) => x !== m);
    NS.consoleKit.audit('Team member removed', `${m.name} (${m.email})`, '', m.id);
    NS.app.save(true);
    NS.app.render();
  };
})(window.CVPortal);
