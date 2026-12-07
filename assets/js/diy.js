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
  function signupState() {
    const u = S().ui;
    if (!u.signup) u.signup = { firm: '', name: '', email: '', password: '', focus: 'realestate', color: '#006C95', logo: '', logoName: '', errors: {} };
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
        <footer class="sd-foot">Your investors see only your firm’s brand. Prefer Carrow &amp; Vale to run your portal for you? Ask about the managed service.</footer>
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
  const joinUrl = (ws, o) => `${location.origin}${location.pathname}?tenant=${encodeURIComponent(ws.tenant.id)}#join-${o.id}`;
  NS.actions['join-link'] = (el) => {
    const ws = W();
    const o = ws.offerings.find((x) => x.id === el.getAttribute('data-id'));
    if (!o) return;
    const url = joinUrl(ws, o);
    U.dialog(
      `<div class="dlg-head"><div><h2>Investor sign-up link</h2><p>${h(o.name)}</p></div><div class="dlg-actions"><button class="icon-btn" type="button" data-action="close-dialog" aria-label="Close">${icon('close')}</button></div></div>
      <div class="dlg-body iv-dlg">
        <p class="hint">Share this link in your offering emails or on your website. Prospective investors create an account, are verified automatically (identity, sanctions screening${NS.integrations && NS.integrations.needsAccreditation(ws, null, o) ? ' and accreditation' : ''}), and can then review the documents and subscribe.</p>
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
      const head = `<header class="pt-head"><div class="pt-head-in"><span class="pt-logo">${NS.brand.lockup(t)}</span><span class="ob-note">Investor sign-up</span></div></header>`;
      if (!o || o.status !== 'Raising') return `<div class="pt pt-auth">${head}<main class="pt-main" id="main" tabindex="-1"><div class="pt-wrap"><p class="empty">This offering is not accepting new investors. Contact ${h(t.support.team)} at ${h(t.support.email)}.</p></div></main></div>`;
      const f = joinState(oid);
      const e = f.errors;
      const err = (k) => (e[k] ? `<span class="field-error" id="jn-err-${k}">${h(e[k])}</span>` : '');
      const terms = (o.terms || []).filter((r) => r.show && r.label).slice(0, 6);
      const needAcc = NS.integrations && NS.integrations.needsAccreditation(ws, null, o);
      return `<div class="pt pt-auth">${head}
        <main class="pt-main" id="main" tabindex="-1"><div class="pt-wrap ob">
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
        </div></main>${NS.portalFooter ? NS.portalFooter() : ''}</div>`;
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
  const ROLE_INFO = {
    admin: ['Admin', 'Everything: offerings, brand, integrations, team, plus all operations.'],
    team: ['Team member', 'Operations: investors, e-sign, capital calls, distributions, requests, documents, notices, reports, audit and AML/KYC review. Offerings, brand and integrations are read-only.']
  };
  function team(ws) {
    if (!ws.team || !ws.team.length) ws.team = [{ id: uid('tm'), name: `${ws.tenant.shortName} admin`, email: ws.tenant.support.email, role: 'admin', owner: true, status: 'active', current: true, added: today() }];
    return ws.team;
  }
  NS.diyTeam = team;
  function teamState() {
    const u = S().ui;
    if (!u.team) u.team = { name: '', email: '', role: 'team', err: '' };
    return u.team;
  }
  NS.views['console-team'] = {
    mode: 'console',
    edition: 'diy',
    render() {
      const K = NS.consoleKit;
      const w = W();
      const list = team(w);
      const f = teamState();
      const admins = list.filter((m) => m.role === 'admin' && m.status === 'active').length;
      const rows = list
        .map((m) => {
          const lastAdmin = m.role === 'admin' && admins <= 1 && m.status === 'active';
          return `<tr>
          <th scope="row">${h(m.name)}${m.owner ? ' <span class="cs-badge">Owner</span>' : ''}${m.current ? ' <span class="cs-muted">(you)</span>' : ''}<span class="sub">${h(m.email)}</span></th>
          <td><select aria-label="Role for ${h(m.name)}" data-change="team-role" data-id="${h(m.id)}"${lastAdmin ? ' disabled title="Every portal needs at least one admin"' : ''}>${Object.keys(ROLE_INFO).map((r) => `<option value="${r}"${m.role === r ? ' selected' : ''}>${ROLE_INFO[r][0]}</option>`).join('')}</select></td>
          <td>${m.status === 'invited' ? `Invited ${date(m.added)}` : `Active since ${date(m.added)}`}</td>
          <td class="num">${m.status === 'invited' ? `<button class="cs-btn cs-btn-small" type="button" data-action="team-resend" data-id="${h(m.id)}">Resend invite</button>` : ''}${m.owner || lastAdmin || m.current ? '' : ` <button class="cs-btn cs-btn-small" type="button" data-action="team-remove" data-id="${h(m.id)}">Remove</button>`}</td>
        </tr>`;
        })
        .join('');
      return K.shell(
        `${K.head('Team', 'Who can sign in to your console, and what each person can do.')}
        ${K.panel('', `<div class="tbl-scroll"><table class="cs-tbl"><thead><tr><th scope="col">Person</th><th scope="col">Role</th><th scope="col">Status</th><th scope="col"><span class="sr-only">Actions</span></th></tr></thead><tbody>${rows}</tbody></table></div>`)}
        ${K.panel(
          'Invite someone',
          `<form class="cs-grid cs-grid-3" data-form="team-invite" novalidate>
            ${nameInputs('cs-field', 'tm', 'team', f, '', '')}
            <label class="cs-field" for="tm-email"><span>Email</span><input id="tm-email" type="email" data-bind="team:email" value="${h(f.email)}"></label>
            <label class="cs-field" for="tm-role"><span>Role</span><select id="tm-role" data-bind="team:role">${Object.keys(ROLE_INFO).map((r) => `<option value="${r}"${f.role === r ? ' selected' : ''}>${ROLE_INFO[r][0]}</option>`).join('')}</select></label>
            ${f.err ? `<p class="cs-error cs-wide">${h(f.err)}</p>` : ''}
            <div class="cs-row cs-wide"><button class="cs-btn cs-btn-primary" type="submit">${icon('plus')}Send invitation</button><span class="cs-hint">${teamHint()}</span></div>
          </form>`
        )}
        ${K.panel('Roles', `<dl class="cs-kv ik-kv">${Object.keys(ROLE_INFO).map((r) => `<div><dt>${ROLE_INFO[r][0]}</dt><dd>${h(ROLE_INFO[r][1])}</dd></div>`).join('')}</dl>`)}`,
        'console-team'
      );
    }
  };
  NS.binders.team = (path, v) => {
    const f = teamState();
    f[path] = v;
    if (path === 'first' || path === 'last') f.name = personName(f);
  };
  /**
   * Plan 13-08 (EM-12, C-03): no team invitation is emailed yet (that comes with sign-in accounts on the server), so the
   * toast never says one was sent: with no server it is simulated; with one, the invitation is kept until then.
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
  /** The line under "Send invitation": only what happens in this mode (13-08). */
  function teamHint() {
    let server = '';
    try {
      server = NS.integrations && NS.integrations.serverUrl ? NS.integrations.serverUrl(W()) : '';
    } catch (e) {
      server = '';
    }
    return server ? 'The invitation is saved here; it is emailed once sign-in accounts are connected.' : `They get an email to set a password and turn on two-step sign-in ${NS.emails ? NS.emails.SIMULATED : '(simulated in this demo)'}.`;
  }
  NS.forms['team-invite'] = () => {
    const f = teamState();
    const w = W();
    const email = String(f.email).trim();
    f.name = personName(f) || String(f.name || '').trim();
    f.err = nameProblem(f, 'their') ? nameProblem(f, 'their') : !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ? 'Enter a valid email address.' : team(w).some((m) => m.email.toLowerCase() === email.toLowerCase()) ? 'That person is already on the team.' : '';
    if (f.err) return NS.app.render();
    const m = { id: uid('tm'), name: f.name.trim(), email, role: f.role === 'admin' ? 'admin' : 'team', status: 'invited', added: today() };
    team(w).push(m);
    NS.consoleKit.audit('Team member invited', `${m.name} (${m.email}) as ${ROLE_INFO[m.role][0].toLowerCase()}`, '', m.id);
    S().ui.team = null;
    NS.app.save(true);
    NS.app.render();
    U.toast(inviteToast(m.email));
  };
  NS.changes['team-role'] = (el) => {
    const w = W();
    const m = team(w).find((x) => x.id === el.getAttribute('data-id'));
    if (!m) return;
    const admins = team(w).filter((x) => x.role === 'admin' && x.status === 'active');
    if (m.role === 'admin' && el.value !== 'admin' && admins.length <= 1) {
      U.toast('Every portal needs at least one admin.');
      return NS.app.render();
    }
    const from = m.role;
    m.role = el.value === 'admin' ? 'admin' : 'team';
    NS.consoleKit.audit('Team role changed', `${m.name}: ${ROLE_INFO[from][0]} → ${ROLE_INFO[m.role][0]}`, '', m.id);
    NS.app.save(true);
    NS.app.render();
  };
  NS.actions['team-resend'] = (el) => {
    const m = team(W()).find((x) => x.id === el.getAttribute('data-id'));
    if (m) U.toast(inviteToast(m.email));
  };
  NS.actions['team-remove'] = (el) => {
    const w = W();
    const m = team(w).find((x) => x.id === el.getAttribute('data-id'));
    if (!m || m.owner || m.current) return;
    if (S().ui.teamDel !== m.id) {
      S().ui.teamDel = m.id;
      el.textContent = 'Click again to remove';
      return;
    }
    w.team = team(w).filter((x) => x !== m);
    S().ui.teamDel = null;
    NS.consoleKit.audit('Team member removed', `${m.name} (${m.email})`, '', m.id);
    NS.app.save(true);
    NS.app.render();
  };
})(window.CVPortal);
