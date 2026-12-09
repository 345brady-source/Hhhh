/*
 * Investor portal pages: Home, Investments, Investment detail, Distributions,
 * Documents, Updates, Account and Sign-in. Home leads with the investor's
 * portfolio and investments, with what is open for investment, the firm's own
 * overview and recent documents beside them.
 */
(function (NS) {
  'use strict';
  /** The period that ends a sentence after a name: none when the name already ends with one ("Fund II, L.P."). */
  const endDot = (s) => (/\.$/.test(String(s || '').trim()) ? '' : '.');
  const B = NS.brand;
  const U = NS.ui;
  const { h, usd, usdc, date, icon } = U;
  /* Offerings in other currencies show amounts in that currency (structures.js). */
  const curOf = (o) => (NS.structures ? NS.structures.curOf(o) : 'USD');
  const money = (amount, o) => (curOf(o) === 'USD' ? usd(amount) : NS.structures.fmtWhole(amount, curOf(o)));
  const moneyc = (cents, o) => (curOf(o) === 'USD' ? usdc(cents) : NS.structures.fmt(cents, curOf(o)));
  /** Share classes open to a new subscription (founders classes close on their date). */
  const openClasses = (o) => (o.classes || []).filter((c) => !c.subscribedBy || NS.dates.today() <= c.subscribedBy);
  const pctTxt = (v, d) => `${+((v === '' || v == null ? d : Number(v) / 100) * 100).toFixed(2)}%`;
  /** Class, feeder fund and side pocket lines for an investor's interest. */
  function structureTerms(inv, o) {
    if (!NS.structures || !NS.audit) return [];
    const X = NS.structures;
    const cfg = NS.audit.settings(o);
    const out = [];
    const cls = cfg.classes && X.classOf(o, inv, cfg.classes);
    if (cls) out.push(['Share class', `${h(cls.name)}: ${pctTxt(cls.mgmtFee, cfg.mgmtFee)} management fee, ${pctTxt(cls.carry, cfg.carry)} ${cfg.open ? 'incentive allocation' : 'carried interest'}`]);
    const f = cfg.feeders && X.feederOf(o, inv, cfg.feeders);
    if (f) out.push(['Invested through', `${h(f.name)}${f.domicile ? ` (${h(f.domicile)})` : ''}, a feeder into the master fund`]);
    if (curOf(o) !== 'USD') out.push(['Currency', `${h(curOf(o))} (${h(X.CURRENCIES[curOf(o)].name)})`]);
    if (cfg.sidePocket) {
      const L = NS.audit.ledger(W(), o);
      const F = L.months && L.months.length ? L.months[L.months.length - 1] : null;
      const a = F && F.rows ? F.rows[inv.id] : null;
      if (a && a.sp > 0) out.push(['Side pocket', `${h(cfg.sidePocket.holding)}: ${moneyc(a.sp, o)} of your capital, held until it is realized; it cannot be redeemed and is not charged incentive until then`]);
    }
    return out;
  }
  const S = () => NS.state;
  const W = () => NS.state.ws;
  const T = () => NS.state.ws.tenant;

  function viewer() {
    const w = W();
    return w.investors.find((x) => x.id === S().viewer) || w.investors[0] || null;
  }
  function vm() {
    const inv = viewer();
    return inv ? NS.investorView(W(), inv.id) : null;
  }

  /* ---------- Shell ---------- */
  const NAV = [
    ['overview', 'Home'],
    ['investments', 'Investments'],
    ['distributions', 'Distributions'],
    ['documents', 'Documents'],
    ['updates', 'Updates'],
    ['messages', 'Messages'], // the self-serve Messages page (inbox-ui.js, plan 14-04); drawn only where the page exists
    ['account', 'Account']
  ];
  /**
   * The help assistant's one entry (18-UI-SPEC §6.3, D-04, D-16): a button opening the same Help dialog (help.js), where the
   * footer's Help was. Self-serve only (the managed edition has no help); '' otherwise. On the brand header option (the
   * header in the firm's colour) it takes the header's own text colours (help-entry-brand). `t`: the firm (default the
   * workspace's), for pages drawn before a workspace exists (an invitation opened from the server).
   */
  function askEntry(t) {
    if (!NS.EDITION.diy) return '';
    const ws = W();
    const firm = t || (ws && ws.tenant) || {};
    return `<button class="help-entry${firm.nav === 'brand' ? ' help-entry-brand' : ''}" type="button" data-action="help-open" aria-haspopup="dialog">${icon('search')}<span>Ask me anything</span></button>`;
  }
  /**
   * The frame of every signed-in page (18-UI-SPEC §6.2). Wide: the sponsor's 4px rule, the top row (the person signed in,
   * Sign out), the masthead (the firm's lockup, centred) and the tab row (the six tabs, then Ask me anything at its right;
   * sticky, the rows above scroll away). At 900px and under one bar: the lockup, Ask me anything as an icon button and the
   * Menu button, the tabs in the Menu as before. `opts.banner` is a full-width band shown above the page content (Home).
   */
  /** Plan 19-44 (ruling B4): true in the self-serve edition, where a page's content is drawn by NS.layout.renderPage. */
  const paged = () => !!(NS.EDITION && NS.EDITION.diy && NS.layout && NS.layout.renderPage);
  /**
   * Plan 19-50: the content area's variant on pageKey (pageSchema FIXED_VARIANTS) from the document compose draws
   * (NS.blocks.doc: the draft in preview and the page creator, else the published one); '' with none, in the managed
   * edition, or for a value the page does not take.
   */
  function contentVariant(pageKey) {
    if (!paged() || !NS.blocks || !NS.blocks.doc || !NS.pageSchema) return '';
    try {
      const d = NS.blocks.doc(pageKey, NS.blocks.ctx ? NS.blocks.ctx(NS.state.ws.tenant) : undefined);
      const b = d && Array.isArray(d.blocks) ? d.blocks.find((x) => x && x.type === 'fixed' && x.area === 'content') : null;
      const ok = ((NS.pageSchema.FIXED_VARIANTS[pageKey] || {}).content || []);
      return b && typeof b.variant === 'string' && ok.indexOf(b.variant) >= 0 ? b.variant : '';
    } catch (e) {
      return '';
    }
  }
  function shell(inner, active, opts) {
    if (NS.EDITION.diy && NS.frame && NS.frame.shell) return NS.frame.shell(inner, active, opts);
    const t = T();
    const inv = viewer();
    // The person signed in: the investor, or the account's co-investor under their own name.
    const me = inv ? (S().co && inv.coInvestor ? inv.coInvestor.name : inv.contact) : '';
    const banner = (opts && opts.banner) || '';
    // An entry is drawn only when its page exists (the managed edition has no Messages page); a count from NS.navCounts[k] is
    // shown beside it with the console menu's markup.
    const count = (k) => {
      const f = NS.navCounts && NS.navCounts[k];
      const n = f ? f(W()) || 0 : 0;
      return n > 0 ? ` <span class="cs-nav-count" aria-label="${n} need attention">${n}</span>` : '';
    };
    const links = NAV.filter(([k]) => NS.views[k]).map(([k, label]) => `<a href="#${k}"${active === k ? ' aria-current="page"' : ''}>${label}${count(k)}</a>`).join('');
    return `<div class="pt${S().navOpen ? ' nav-open' : ''}">
      <header class="pt-head pt-mast${t.nav === 'brand' ? ' pt-mast-brand' : ''}">
        <div class="pt-top"><div class="pt-top-in">
          <div class="pt-user">${inv ? `<span class="pt-user-id"><span class="pt-user-name">${h(me)}</span>${inv.title && inv.title !== me ? `<span class="pt-user-acct">${h(inv.title)}</span>` : ''}</span>` : ''}<a class="pt-signout" href="#sign-in">Sign out</a></div>
        </div></div>
        <div class="pt-head-in">
          <a class="pt-logo" href="#overview" aria-label="${h(t.name)} ${h(t.portalName)}">${B.lockup(t)}</a>
        </div>
        <div class="pt-tabs"><div class="pt-tabs-in">
          <nav class="pt-nav" id="pt-nav" aria-label="${h(t.portalName)}">${links}<a class="pt-nav-out" href="#sign-in">Sign out</a></nav>
          ${askEntry(t)}
          <button class="pt-menu" type="button" data-action="nav-toggle" aria-controls="pt-nav" aria-expanded="${S().navOpen}">${icon('menu')}<span>Menu</span></button>
        </div></div>
      </header>
      <main class="pt-main${banner ? ' pt-main-banner' : ''}" id="main" tabindex="-1">${banner}<div class="pt-wrap">${inner}</div></main>
      ${footer()}
    </div>`;
  }
  function footer() {
    if (NS.EDITION.diy && NS.frame && NS.frame.footer) return NS.frame.footer();
    const t = T();
    return `<footer class="pt-foot"><div class="pt-wrap">
      <div class="pt-foot-row">${[t.support.team, t.support.phone, t.support.email, t.support.hours].filter(Boolean).map((x) => `<span>${h(x)}</span>`).join('')}</div>
      ${t.disclaimer ? `<p>${h(t.disclaimer)}</p>` : ''}
      <p class="pt-foot-legal">© ${new Date().getFullYear()} ${h(t.legalName)}${NS.EDITION.poweredBy && t.showPoweredBy ? ` · Powered by ${h(NS.EDITION.poweredBy)}` : ''}${NS.views.security ? ' · <a href="#security">Security</a>' : ''}</p>
    </div></footer>`;
  }
  NS.portalFooter = footer;
  const title = (t, sub) => `<div class="pt-title"><h1>${t}</h1>${sub ? `<p>${sub}</p>` : ''}</div>`;
  const fig = (label, value, note) => `<div class="fig"><dt>${label}</dt><dd>${value}</dd>${note ? `<span>${note}</span>` : ''}</div>`;
  const sec = (label, extra) => `<div class="sec-head"><h2>${label}</h2>${extra || ''}</div>`;
  /** Page parts for investor pages defined in other files (esign.js, integrations.js). */
  NS.portalKit = { shell, title, sec, fig, viewer: () => viewer(), footer, askEntry, openOfferingsHTML: (inv) => openOfferingsHTML(inv) };

  function holdBar(x) {
    if (x.progress == null) return `<span class="hold-text">${h(x.remaining)}</span>`;
    const win = x.windowStart != null ? `<span class="hold-win" style="left:${(x.windowStart * 100).toFixed(1)}%"></span>` : '';
    return `<div class="hold"><span class="hold-bar" role="img" aria-label="${Math.round(x.progress * 100)}% of the projected holding period has elapsed">${win}<span class="hold-fill" style="width:${(x.progress * 100).toFixed(1)}%"></span></span><span class="hold-text">${h(x.remaining)}</span></div>`;
  }
  NS.holdBar = holdBar;

  function noAccount() {
    // Investors who joined from an offering link have no investments yet: show verification status and what is open to them.
    const inv = viewer();
    const open = inv ? openOfferingsHTML(inv) : '';
    // A new subscriber (from an invitation or a sign-up link) sees the subscription they submitted, and can finish setting up.
    // (a tax-form request, plan 06-26, is not account setup: the investmentsTop hook offers it)
    const open1 = inv && NS.inviteFlow ? NS.inviteFlow.openFor(W(), inv) : null;
    const setup = open1 && !open1.taxRequest ? open1 : null;
    const reqs = inv && myRequests(inv).length ? `<section class="sec">${sec('Your requests')}${requestsHTML(inv, null, true)}</section>` : '';
    const resume = setup ? `<div class="done-box"><p class="lede">Finish setting up your account. Your progress so far is saved.</p><a class="btn btn-primary" href="#invite-${h(setup.token)}">Continue account setup</a></div>` : '';
    return shell(`${title('Investments')}${resume}${inv ? NS.runHooks('investmentsTop', inv) : ''}${reqs}${open}<p class="empty">${open ? 'You have no investments yet. Offerings open for investment are listed above.' : 'No investments are recorded for this account yet. Your investments will appear here once your subscription is accepted and funded.'}</p>`, 'portfolio');
  }

  /* ---------- Notices from the sponsor ---------- */
  function noticesHTML(inv) {
    const list = NS.noticesFor(W(), inv);
    if (!list.length) return '';
    const t = T();
    return `<section class="notices" aria-label="Notices">${list
      .map((n) => {
        const o = n.audience === 'all' ? null : W().offerings.find((x) => x.id === n.audience);
        const subj = NS.mergeNotice(n.subject, inv, t, n, NS.noticeInvestment(W(), inv, n));
        return `<div class="notice">
          <div class="notice-text"><time class="notice-date" datetime="${h(n.date)}">${date(n.date)}</time><strong>${h(subj)}</strong></div>
          <div class="notice-actions">${/^call/.test(n.kind || '') && o ? `<button class="link-btn" type="button" data-action="notice-call" data-id="${h(n.id)}" data-off="${h(o.id)}">View capital call</button>` : `<button class="link-btn" type="button" data-action="notice-open" data-id="${h(n.id)}" data-off="${o ? h(o.id) : 'all'}">View documents</button>`}<button class="link-btn notice-dismiss" type="button" data-action="notice-dismiss" data-id="${h(n.id)}">Dismiss</button></div>
        </div>`;
      })
      .join('')}</section>`;
  }
  function markRead(id) {
    const inv = viewer();
    inv.noticesRead = (inv.noticesRead || []).concat([id]);
    NS.app.save(true);
  }
  NS.actions['notice-dismiss'] = (el) => {
    markRead(el.getAttribute('data-id'));
    NS.app.render();
  };
  NS.actions['notice-call'] = (el) => {
    markRead(el.getAttribute('data-id'));
    NS.app.go('investment-' + el.getAttribute('data-off'));
  };
  NS.actions['notice-open'] = (el) => {
    markRead(el.getAttribute('data-id'));
    S().ui.docOff = el.getAttribute('data-off');
    S().ui.docCat = 'all';
    NS.app.go('documents');
  };

  /* ---------- Capital calls, requests, capital accounts and subscriptions (operations.js, audit.js) ---------- */
  const OPS = () => NS.ops;
  const todayIso = () => NS.dates.today();
  const sameName = (a, b) => String(a || '').trim().toLowerCase().replace(/\s+/g, ' ') === String(b || '').trim().toLowerCase().replace(/\s+/g, ' ');
  function callsDue(inv) {
    const w = W();
    const out = [];
    if (!OPS()) return out;
    (w.calls || []).forEach((c) =>
      c.items.forEach((it) => {
        const o = w.offerings.find((x) => x.id === c.offeringId);
        if (o && it.investorId === inv.id && !it.received) out.push({ c, it, o });
      })
    );
    return out.sort((a, b) => (a.c.due < b.c.due ? -1 : 1));
  }
  function wireBox(inv, o, c) {
    const wi = OPS().wire(W(), o, inv, c);
    const t = T();
    return `<dl class="wire"><div><dt>Bank</dt><dd>${h(wi.bank)}</dd></div><div><dt>ABA routing number</dt><dd>${h(wi.aba)}</dd></div><div><dt>Account number</dt><dd>${h(wi.accountFull || wi.account)}</dd></div><div><dt>Beneficiary</dt><dd>${h(wi.beneficiary)}</dd></div><div><dt>Reference</dt><dd>${h(wi.reference)}</dd></div></dl>
      <p class="wire-warn">${icon('alert')}<span>Before you send a wire, call ${h(t.support.team)}${t.support.phone ? ` at ${h(t.support.phone)}` : ''} to confirm these instructions. ${h(t.shortName)} will never change wire instructions by email.</span></p>`;
  }
  function callsDueHTML(inv) {
    const due = callsDue(inv);
    if (!due.length) return '';
    return `<section class="sec calls-due" aria-label="Capital calls due">${sec('Capital calls due')}${due
      .map(({ c, it, o }) => {
        const late = todayIso() > c.due;
        return `<div class="call-due">
          <div class="call-due-head"><div><strong>${h(o.name)} · Call ${c.number}</strong><span class="sub">${h(c.purpose)} · notice ${date(c.noticeDate)}</span></div><div class="call-due-amt"><span class="num strong">${usdc(it.cents)}</span><span class="status ${late ? 'status-late' : 'status-pending'}">${late ? 'Past due since' : 'Due'} ${date(c.due)}</span></div></div>
          <details><summary>Wire instructions</summary>${wireBox(inv, o, c)}</details>
        </div>`;
      })
      .join('')}</section>`;
  }
  const REQ_STATUS = { pending: 'Received, under review', approved: 'Approved', rejected: 'Declined', paid: 'Paid', funded: 'Funded', accepted: 'Accepted' };
  function myRequests(inv, oid) {
    return (W().requests || []).filter((r) => r.investorId === inv.id && (!oid || r.offeringId === oid)).sort((a, b) => (a.submitted < b.submitted ? 1 : -1));
  }
  function requestsHTML(inv, oid, showFund) {
    const list = myRequests(inv, oid);
    if (!list.length) return '';
    const w = W();
    return `<div class="tbl-scroll"><table class="tbl tbl-stack"><thead><tr><th scope="col">Submitted</th>${showFund ? '<th scope="col">Investment</th>' : ''}<th scope="col">Request</th><th scope="col">Date</th><th scope="col">Status</th></tr></thead><tbody>${list
      .map((r) => {
        const o = w.offerings.find((x) => x.id === r.offeringId);
        const amt = r.type === 'redemption' ? (r.paidCents != null ? usdc(r.paidCents) : r.full ? 'full balance' : usdc(r.cents)) : usdc(r.cents);
        const kind = r.type === 'redemption' ? 'Redemption' : r.additional ? 'Additional subscription' : o && OPS().isOpen(o) ? 'Subscription' : 'Commitment';
        const when = r.dealing ? `${r.type === 'redemption' ? 'Dealing date' : o && OPS().isOpen(o) ? 'Effective' : 'First close'} ${date(r.dealing)}` : '';
        return `<tr><td class="nowrap td-lead">${date(r.submitted)}</td>${showFund ? `<td data-label="Investment">${h(o ? o.name : '')}</td>` : ''}<td data-label="Request">${kind}: ${amt}</td><td data-label="Date">${when}</td><td data-label="Status">${r.type === 'redemption' && r.ach && r.ach.status === 'returned' ? '<span class="status status-pending">Returned by your bank</span>' : `<span class="status${r.status === 'pending' ? ' status-pending' : ''}">${REQ_STATUS[r.status] || h(r.status)}</span>`}</td></tr>`;
      })
      .join('')}</tbody></table></div>`;
  }
  /** Offerings this investor can subscribe to now. */
  function openOfferings(inv) {
    const w = W();
    // Self-serve edition: the guided subscription asks the status questions by exemption (D-01), so an investor on file who
    // is not accredited is offered the offering too (C-05, D-30). The managed edition keeps its accredited-only list (C-03).
    const diy = !!(NS.EDITION && NS.EDITION.diy && NS.inviteFlow);
    if (!OPS() || (!diy && !(inv.accreditation && inv.accreditation.basis)) || inv.onboarding.status !== 'complete') return [];
    return w.offerings.filter((o) => o.status === 'Raising' && !inv.positions.some((p) => p.offeringId === o.id) && !myRequests(inv, o.id).some((r) => r.status === 'pending' || r.status === 'approved'));
  }
  /** Plan 19-45: an open offering row's cover (self-serve edition): the offering's first described picture, 3:2; else ''. */
  function offerCover(o) {
    if (!(NS.EDITION && NS.EDITION.diy) || !NS.pictures || !NS.pictures.img || !Array.isArray(o.pictures)) return '';
    const p = o.pictures[0];
    const id = typeof p === 'string' ? p : p && typeof p.id === 'string' ? p.id : '';
    const r = id && NS.pictures.get ? NS.pictures.get(id) : null;
    if (!r || r.decorative || !String(r.alt || '').trim()) return '';
    const html = NS.pictures.img(id, { sizes: '(max-width: 640px) 100vw, 240px' });
    return html ? `<figure class="offer-pic" data-slot="offering">${html}</figure>` : '';
  }
  /** Plan 19-45: a holding's cover on Investments (self-serve edition), 56px square beside its name; '' without one. */
  function holdingCover(o) {
    const c = offerCover(o);
    if (!c) return '';
    return c.replace('<figure class="offer-pic" data-slot="offering">', '<span class="ip-pic inv-pic" data-slot="investment">').replace(/<\/figure>$/, '</span>').replace(/ alt="[^"]*"/, ' alt=""').replace(/ sizes="[^"]*"/, ' sizes="56px"');
  }
  function openOfferingsHTML(inv, label) {
    const list = openOfferings(inv);
    if (!list.length) return '';
    return `<section class="sec">${sec(label || 'Open for investment')}<div class="offers">${list
      .map((o) => `<div class="offer">${offerCover(o)}<div class="offer-main"><strong>${h(o.name)}</strong><span class="sub">${h(o.type)}${o.summary ? ' · ' + h(o.summary) : ''}</span><span class="sub">Minimum ${usd(o.minimum)} · first close targeted ${date(o.closeDate)}</span></div>${NS.EDITION && NS.EDITION.diy && NS.inviteFlow ? `<button class="btn btn-primary" type="button" data-action="sub-start" data-id="${h(o.id)}">Review and subscribe</button>` : `<a class="btn btn-primary" href="#subscribe-${h(o.id)}">Review and subscribe</a>`}</div>`)
      .join('')}</div></section>`;
  }
  function capitalHTML(inv, o) {
    if (!NS.audit || !OPS()) return '';
    const end = NS.audit.lastMonthEnd(todayIso());
    const cap = OPS().capital(W(), inv, o, '1990-01-01', end);
    if (!cap || (!cap.a.contribCum && !cap.a.end)) return '';
    const a = cap.a;
    const open = cap.P.S.open;
    const paid = a.contribCum;
    const total = a.end + a.distCum;
    const ret = open ? (paid ? (total - paid) / paid : null) : cap.irr;
    const pct = (x) => (x == null ? '—' : `${x < 0 ? '−' : ''}${Math.abs(x * 100).toFixed(1)}%`);
    return `<section class="sec">${sec('Your capital account', `<span class="sec-note">As of ${date(end)}</span>`)}
      <dl class="figs figs-tight">
        ${fig('Capital account', usdc(a.end), open ? 'Net asset value of your interest' : 'Your share of the fund’s net assets')}
        ${fig(open ? 'Net return' : 'Net IRR', pct(ret), open ? 'Since you invested, after fees' : 'Since you invested, after fees and carry')}
        ${fig('Total value', usdc(total), paid ? `${(total / paid).toFixed(2)}x your ${open ? 'subscriptions' : 'contributions'}` : '')}
      </dl>
      <div class="tbl-scroll"><table class="tbl capital-tbl"><tbody>
        <tr><th scope="row">${open ? 'Subscriptions' : 'Contributions'}</th><td class="num">${usdc(a.contrib)}</td></tr>
        <tr><th scope="row">${open ? 'Redemptions' : 'Distributions'}</th><td class="num">${usdc(-a.dist)}</td></tr>
        <tr><th scope="row">Investment income</th><td class="num">${usdc(a.income)}</td></tr>
        <tr><th scope="row">Realized and unrealized gains (losses)</th><td class="num">${usdc(a.gain)}</td></tr>
        <tr><th scope="row">Management fees</th><td class="num">${usdc(-a.fee)}</td></tr>
        ${a.carry ? `<tr><th scope="row">${open ? 'Incentive allocation' : 'Carried interest'}</th><td class="num">${usdc(-a.carry)}</td></tr>` : ''}
        <tr class="row-total"><th scope="row">Capital account</th><td class="num">${usdc(a.end)}</td></tr>
      </tbody></table></div>
      <p class="meta">Values are unaudited estimates based on the latest valuation. Your quarterly capital account statement is in Documents.</p>
    </section>`;
  }
  function callsHTML(inv, o) {
    if (!OPS()) return '';
    const mine = OPS()
      .callsFor(W(), o)
      .map((c) => ({ c, it: c.items.find((x) => x.investorId === inv.id) }))
      .filter((x) => x.it);
    if (!mine.length) return '';
    const commit = OPS().commitOf(inv, o);
    const paid = OPS().paidInOf(inv, o);
    const open = mine.filter((x) => !x.it.received);
    return `<section class="sec">${sec('Capital calls', `<span class="sec-note">${usdc(paid)} of your ${usdc(commit)} commitment contributed · ${usdc(Math.max(0, commit - paid))} unfunded</span>`)}
      <div class="tbl-scroll"><table class="tbl tbl-stack"><thead><tr><th scope="col">Call</th><th scope="col">Notice</th><th scope="col">Due</th><th scope="col" class="num">Amount</th><th scope="col">Status</th></tr></thead><tbody>${mine
        .slice()
        .reverse()
        .map(({ c, it }) => `<tr><td class="td-lead">Call ${c.number}<span class="sub">${h(c.purpose)}</span></td><td class="nowrap" data-label="Notice">${date(c.noticeDate)}</td><td class="nowrap" data-label="Due">${date(c.due)}</td><td class="num" data-label="Amount">${usdc(it.cents)}</td><td data-label="Status">${it.received ? `<span class="status">Received ${date(it.received)}</span>` : `<span class="status ${todayIso() > c.due ? 'status-late' : 'status-pending'}">${todayIso() > c.due ? 'Past due' : 'Due'}</span>`}</td></tr>`)
        .join('')}</tbody></table></div>
      ${open.length ? `<details class="wire-wrap"><summary>Wire instructions for call ${open[0].c.number}</summary>${wireBox(inv, o, open[0].c)}</details>` : ''}
    </section>`;
  }
  function reqForm() {
    return S().ui.reqForm || null;
  }
  function liquidityHTML(inv, o, p) {
    if (!OPS() || !OPS().isOpen(o)) {
      const reqs = requestsHTML(inv, o.id, false);
      return reqs ? `<section class="sec">${sec('Requests')}${reqs}</section>` : '';
    }
    const L = OPS().liquidity(o);
    const first = OPS().firstInvested(inv, o);
    const deal = OPS().dealingDate(o, todayIso(), first);
    const redeemed = p.exit.state === 'exited';
    const f = reqForm() && reqForm().offeringId === o.id ? reqForm() : null;
    const end = NS.audit.lastMonthEnd(todayIso());
    const cap = OPS().capital(W(), inv, o, '1990-01-01', end);
    const pendingRed = myRequests(inv, o.id).some((r) => r.type === 'redemption' && (r.status === 'pending' || r.status === 'approved'));
    const lockEnd = L.lockup && first ? NS.dates.addMonths(first, L.lockup) : '';
    let form = '';
    if (f && f.type === 'redemption') {
      form = `<form class="req-form" data-form="req-submit" novalidate>
        <h3>Request a redemption</h3>
        <fieldset class="field field-wide choice"><legend>Amount</legend>
          <label class="choice-row"><input type="radio" name="rq-full" value="full" data-bind="rq:full"${f.full ? ' checked' : ''}><span><strong>Full redemption</strong><span class="hint">Your entire capital account at the dealing date${cap ? `, about ${usdc(cap.a.end)} today` : ''}</span></span></label>
          <label class="choice-row"><input type="radio" name="rq-full" value="partial" data-bind="rq:full"${f.full ? '' : ' checked'}><span><strong>Partial redemption</strong><span class="hint">A dollar amount; at least $25,000 must remain invested</span></span></label>
        </fieldset>
        ${f.full ? '' : `<label class="field" for="rq-amount"><span>Amount ($)</span><input id="rq-amount" type="number" min="1" step="1000" data-bind="rq:amount" value="${h(f.amount)}"${f.err && f.err.amount ? ' aria-invalid="true"' : ''}>${f.err && f.err.amount ? `<span class="field-error">${h(f.err.amount)}</span>` : ''}</label>`}
        <p class="meta">Paid at net asset value on the ${date(deal)} dealing date (${h(L.frequency.toLowerCase())} dealing, ${L.notice} days’ notice${L.lockup ? `, ${L.lockup}-month lock-up` : ''}), usually within 10 business days after the valuation is final, to your account on file.</p>
        <label class="field field-wide" for="rq-sig"><span>Type your full name to sign</span><input id="rq-sig" type="text" data-bind="rq:signature" value="${h(f.signature)}" autocomplete="off"${f.err && f.err.signature ? ' aria-invalid="true"' : ''}><span class="hint">Signing as ${h(inv.contact)} for ${h(inv.title)} on ${date(todayIso(), 'long')}</span>${f.err && f.err.signature ? `<span class="field-error">${h(f.err.signature)}</span>` : ''}</label>
        <div class="ob-actions"><button class="btn" type="button" data-action="req-cancel">Cancel</button><button class="btn btn-primary" type="submit">Sign and submit request</button></div>
      </form>`;
    } else if (f && f.type === 'subscription') {
      form = `<form class="req-form" data-form="req-submit" novalidate>
        <h3>Add to this investment</h3>
        <label class="field" for="rq-amount"><span>Additional subscription ($)</span><input id="rq-amount" type="number" min="25000" step="5000" data-bind="rq:amount" value="${h(f.amount)}"${f.err && f.err.amount ? ' aria-invalid="true"' : ''}><span class="hint">Minimum $25,000</span>${f.err && f.err.amount ? `<span class="field-error">${h(f.err.amount)}</span>` : ''}</label>
        <p class="meta">Effective ${date(OPS().subscriptionDate(todayIso()))} at that day’s net asset value. After ${h(T().shortName)} approves the request, wire instructions appear here. Your representations in the original subscription agreement apply.</p>
        <label class="field field-wide" for="rq-sig"><span>Type your full name to sign</span><input id="rq-sig" type="text" data-bind="rq:signature" value="${h(f.signature)}" autocomplete="off"${f.err && f.err.signature ? ' aria-invalid="true"' : ''}><span class="hint">Signing as ${h(inv.contact)} for ${h(inv.title)} on ${date(todayIso(), 'long')}</span>${f.err && f.err.signature ? `<span class="field-error">${h(f.err.signature)}</span>` : ''}</label>
        <div class="ob-actions"><button class="btn" type="button" data-action="req-cancel">Cancel</button><button class="btn btn-primary" type="submit">Sign and submit request</button></div>
      </form>`;
    }
    const buttons = redeemed
      ? ''
      : `<div class="req-actions">${pendingRed ? '<span class="meta">You have a redemption request in progress.</span>' : lockEnd && lockEnd > todayIso() && !deal ? '' : `<button class="btn" type="button" data-action="req-form" data-type="redemption" data-off="${h(o.id)}">Request a redemption</button>`}<button class="btn" type="button" data-action="req-form" data-type="subscription" data-off="${h(o.id)}">Add to this investment</button></div>`;
    return `<section class="sec">${sec('Liquidity')}
      <dl class="terms"><div><dt>Dealing</dt><dd>${h(L.frequency)}, on ${L.notice} days’ notice</dd></div><div><dt>Lock-up</dt><dd>${L.lockup ? `${L.lockup} months from each subscription${lockEnd ? ` (yours ${lockEnd > todayIso() ? 'ends' : 'ended'} ${date(lockEnd)})` : ''}` : 'None'}</dd></div>${redeemed ? '' : `<div><dt>Next dealing date for a new request</dt><dd>${deal ? date(deal) : '—'}</dd></div>`}</dl>
      ${f ? form : buttons}
      ${requestsHTML(inv, o.id, false)}
    </section>`;
  }
  NS.actions['req-form'] = (el) => {
    S().ui.reqForm = { type: el.getAttribute('data-type'), offeringId: el.getAttribute('data-off'), full: el.getAttribute('data-type') === 'redemption', amount: '', signature: '', err: null };
    NS.app.render();
    const first = document.querySelector('.req-form input');
    if (first) first.focus();
  };
  NS.actions['req-cancel'] = () => {
    S().ui.reqForm = null;
    NS.app.render();
  };
  NS.binders.rq = (path, v) => {
    const f = reqForm();
    if (!f) return;
    if (path === 'full') {
      f.full = v === 'full';
      NS.app.render();
    } else f[path] = v;
  };
  NS.forms['req-submit'] = () => {
    const f = reqForm();
    const inv = viewer();
    const o = f && W().offerings.find((x) => x.id === f.offeringId);
    if (!f || !inv || !o) return;
    const err = {};
    const cents = Math.round((Number(f.amount) || 0) * 100);
    if (f.type === 'redemption' && !f.full) {
      const cap = OPS().capital(W(), inv, o, '1990-01-01', NS.audit.lastMonthEnd(todayIso()));
      if (!(cents > 0)) err.amount = 'Enter the amount to redeem.';
      else if (cap && cap.a.end - cents < 2500000) err.amount = `At least $25,000 must remain invested. For more, choose a full redemption.`;
    }
    if (f.type === 'subscription' && cents < 2500000) err.amount = 'The minimum additional subscription is $25,000.';
    if (!sameName(f.signature, inv.contact)) err.signature = `Type your name exactly as ${inv.contact}.`;
    f.err = Object.keys(err).length ? err : null;
    if (f.err) return NS.app.render();
    const r = f.type === 'redemption' ? OPS().submitRedemption(W(), inv, o, { full: f.full, cents, signature: f.signature.trim() }) : OPS().submitSubscription(W(), inv, o, { cents, signature: f.signature.trim() });
    S().ui.reqForm = null;
    NS.app.render();
    U.toast(r.type === 'redemption' ? `Redemption request received for the ${date(r.dealing)} dealing date.` : `Subscription request received, effective ${date(r.dealing)} once approved and funded.`);
  };

  /* ---------- Subscribe to an offering that is raising ---------- */
  function subForm(o) {
    const u = S().ui;
    if (!u.sub || u.sub.offeringId !== o.id) u.sub = { offeringId: o.id, amount: String(o.minimum || ''), accredited: false, docs: false, esign: false, signature: '', err: null, done: null };
    return u.sub;
  }
  /**
   * Plan 08-20 (the 08-09 warning): when an active investor's subscription is refused for the accreditation, the subscribe
   * screen (also the one saying the agreement cannot be signed online yet) offers the firm's open re-verification request
   * ("Verify your accreditation"); with none, a lapsed verification and no accreditation check the portal can run itself,
   * it says the firm will send a link. '' otherwise: a check the portal can run stays offered as today, in the subscription.
   */
  function reverifyOffer(inv, o) {
    const I = NS.integrations;
    const gate = I && NS.inviteFlow && NS.inviteFlow.reverifyAsk && inv.onboarding.status === 'complete' ? I.subscribeGate(W(), inv, o) : null;
    if (!gate || gate.action !== 'accreditation') return '';
    const banner = (more) => `<div class="iv-banner" role="status">${icon('alert')}<span>${h(gate.reason)}</span>${more}</div>`;
    const href = NS.inviteFlow.reverifyAsk(inv);
    if (href) return banner(`<a class="btn btn-primary" href="${h(href)}">Verify your accreditation</a>`);
    const a = I.peek(inv).accreditation;
    const own = (I.ensure(W()).use.accreditation || []).some((id) => {
      const x = I.conn(W(), id);
      return !!x && x.builtin !== 'self';
    });
    return a.status === 'verified' && !I.selfCertified(a) && !own ? banner(`<span>${h(T().shortName)} will send you a link to verify again.</span>`) : '';
  }
  /** Plan 19-45 (self-serve edition): the pictures a page draws get their files; a holding cover that fails is removed. */
  function picsAfter() {
    if (!(NS.EDITION && NS.EDITION.diy) || typeof document === 'undefined') return;
    const main = document.querySelector('main');
    if (!main || !main.querySelector('img[data-pic]')) return;
    if (NS.layout && NS.layout.after) NS.layout.after(main);
    else if (NS.pictures && NS.pictures.hydrate) NS.pictures.hydrate(main);
  }
  NS.views.subscribe = {
    mode: 'portal',
    after: picsAfter,
    render(id) {
      const inv = viewer();
      const o = W().offerings.find((x) => x.id === id);
      if (!inv || !o || o.status !== 'Raising') return shell(`${title('Not available')}<p class="empty">This offering is not accepting subscriptions. <a href="#investments">Return to your investments</a>.</p>`, 'investments');
      // DIY: an investor still setting up their account subscribes at the end of their invitation flow.
      const setup = NS.inviteFlow ? NS.inviteFlow.openFor(W(), inv) : null;
      // Plan 19-45: the self-serve subscribe page shows the offering's gallery under its title
      const gal = NS.EDITION && NS.EDITION.diy && NS.blocks && NS.blocks.offeringGallery ? NS.blocks.offeringGallery(o, NS.blocks.ctx(T())) : '';
      // An invitation to subscribe to another offering does not hold up this one.
      if (setup && !(setup.existing && setup.offeringId !== o.id)) return shell(`<a class="back" href="#investments">${icon('back')}Investments</a>${title(`Subscribe to ${h(o.name)}`)}${gal}<div class="done-box"><p class="lede">${setup.existing ? `${h(T().shortName)} invited you to subscribe. Your invitation takes you through the documents and the subscription agreement.` : 'Finish setting up your account first. Your subscription is the last step, and your progress so far is saved.'}</p><a class="btn btn-primary" href="#invite-${h(setup.token)}">${setup.existing ? 'Continue your subscription' : 'Continue account setup'}</a></div>`, 'investments');
      // Self-serve edition: the investor signs the offering's own subscription agreement, never a typed form in its place.
      const agr = NS.EDITION && NS.EDITION.diy && NS.esign && NS.esign.templateReady ? NS.esign.templateReady(W(), o.id) : null;
      if (agr === false) return shell(`<a class="back" href="#investments">${icon('back')}Investments</a>${title(`Subscribe to ${h(o.name)}`)}${gal}${reverifyOffer(inv, o)}<div class="done-box"><p class="lede">The subscription agreement for ${h(o.name)} is not available to sign online yet. Contact ${h(T().support.team)}${T().support.email ? ` at ${h(T().support.email)}` : ''}.</p></div>`, 'investments');
      // Self-serve edition, no invitation for this offering (a typed or bookmarked address): never the typed form with its
      // accredited statement (C-05, D-30). The button starts the same guided subscription as Investments (sub-start); a
      // render never creates records.
      if (NS.EDITION && NS.EDITION.diy && NS.inviteFlow) {
        const onFile = inv.onboarding.status === 'complete';
        return shell(`<a class="back" href="#investments">${icon('back')}Investments</a>${title(`Subscribe to ${h(o.name)}`)}${gal}${reverifyOffer(inv, o)}<div class="done-box"><p class="lede">${onFile ? 'Your subscription takes you through the documents and the subscription agreement.' : 'Finish setting up your account first. Your subscription is the last step.'}</p><button class="btn btn-primary" type="button" data-action="sub-start" data-id="${h(o.id)}">${onFile ? 'Continue your subscription' : 'Continue account setup'}</button></div>`, 'investments');
      }
      const f = subForm(o);
      const cfg = NS.audit ? NS.audit.settings(o) : null;
      if (f.done) {
        // Signed on this form (no agreement envelope): the firm's team reviews it and countersigns the commitment when it
        // accepts it (operations.js). An open-ended fund has no first close: it is funded once accepted.
        const team = h(T().support.team || T().shortName);
        const open = !!(OPS() && OPS().isOpen(o));
        return shell(
          `<a class="back" href="#investments">${icon('back')}Investments</a>
          ${title('Subscription documents signed', h(o.name))}
          <div class="done-box"><p class="lede">${h(T().shortName)} has your signed subscription ${open ? `of ${moneyc(f.done.cents, o)}` : `for a ${moneyc(f.done.cents, o)} commitment`}${f.done.cls && (o.classes || []).find((c) => c.id === f.done.cls) ? ` in ${h(o.classes.find((c) => c.id === f.done.cls).name)}` : ''}. ${open ? `${team} will review it and confirm when it is accepted.` : `${team} will review it and countersign it${o.closeDate ? ` before the first close, targeted for ${date(o.closeDate)}` : ''}.`}</p>
          <p class="lede">${open ? 'No money is due until it is accepted. You will then get wire instructions for funding it before the dealing date.' : 'No money is due now. When the fund calls capital, you will get a capital call notice here with the amount, due date and wire instructions.'}</p>
          <a class="btn btn-primary" href="#investments">Back to your investments</a></div>`,
          'investments'
        );
      }
      const terms = (o.terms || []).filter((r) => r.show && r.label);
      const e = f.err || {};
      const classes = openClasses(o);
      if (classes.length && !classes.some((c) => c.id === f.cls)) f.cls = classes[0].id;
      const feeder = NS.structures && cfg && cfg.feeders ? NS.structures.feederOf(o, inv, cfg.feeders) : null;
      const odocs = (W().docs || []).filter((d) => d.offeringDoc && !d.hidden && d.offeringId === o.id);
      // DIY edition: verified identity, and verified accreditation for Rule 506(c) offerings (integrations.js).
      const gate = NS.integrations ? NS.integrations.subscribeGate(W(), inv, o) : null;
      const cur = curOf(o);
      return shell(
        `<a class="back" href="#investments">${icon('back')}Investments</a>
        ${title(`Subscribe to ${h(o.name)}`, `${h(o.type)}${o.summary ? ' · ' + h(o.summary) : ''}`)}
        <div class="cols">
          <section class="sec">${sec('Offering terms')}<dl class="terms">
            <div><dt>Minimum commitment</dt><dd>${money(o.minimum, o)}</dd></div>
            ${cur !== 'USD' ? `<div><dt>Currency</dt><dd>${h(cur)} (${h(NS.structures.CURRENCIES[cur].name)})</dd></div>` : ''}
            ${feeder ? `<div><dt>You invest through</dt><dd>${h(feeder.name)}${feeder.for ? ` (${h(feeder.for)})` : ''}</dd></div>` : ''}
            <div><dt>First close</dt><dd>${date(o.closeDate)} (targeted)</dd></div>
            ${cfg && classes.length > 1 ? `<div><dt>Fees by share class</dt><dd>${classes.map((c) => `${h(c.name)}: ${pctTxt(c.mgmtFee, cfg.mgmtFee)} management fee, ${pctTxt(c.carry, cfg.carry)} ${cfg.open ? 'incentive' : 'carry'}`).join('<br>')}<br><span class="meta">Management fee on ${h(NS.audit.FEE_BASIS[cfg.feeBasis].split(' (')[0].toLowerCase())}${cfg.open ? ', incentive over a high-water mark' : ''}</span></dd></div>` : cfg ? `<div><dt>Management fee</dt><dd>${+(cfg.mgmtFee * 100).toFixed(2)}% a year on ${h(NS.audit.FEE_BASIS[cfg.feeBasis].split(' (')[0].toLowerCase())}</dd></div><div><dt>${cfg.open ? 'Incentive allocation' : 'Carried interest'}</dt><dd>${cfg.carry ? `${+(cfg.carry * 100).toFixed(2)}%${!cfg.open && cfg.pref ? ` over a ${+(cfg.pref * 100).toFixed(2)}% preferred return` : cfg.open ? ' over a high-water mark' : ''}` : 'None'}</dd></div>` : ''}
            ${terms.filter((r) => !cfg || !/^(minimum (commitment|investment)|management fee|incentive (allocation|fee)|carried interest)$/i.test(r.label.trim())).map((r) => `<div><dt>${h(r.label)}</dt><dd>${h(r.value)}</dd></div>`).join('')}
          </dl></section>
          <section class="sec">${sec('Subscription documents')}${
            odocs.length
              ? `<ul class="doc-list">${odocs.map((d) => `<li><button class="link-btn" type="button" data-action="sub-doc" data-id="${h(d.id)}">${h(d.title)}</button> <span class="meta">${(d.size / 1024).toFixed(0)} KB</span></li>`).join('')}<li>Subscription agreement and investor questionnaire</li></ul>`
              : '<ul class="doc-list"><li>Private placement memorandum</li><li>Limited partnership agreement</li><li>Subscription agreement and investor questionnaire</li></ul>'
          }<p class="meta">Your investor information, tax certification and accreditation from your account are carried into the subscription agreement.</p></section>
        </div>
        ${gate ? `<div class="iv-banner" role="status">${icon('alert')}<span>${h(gate.reason)}</span>${gate.action ? `<button class="btn btn-primary" type="button" data-action="iv-start" data-kind="${gate.action}">Verify my accreditation</button>` : ''}</div>` : ''}
        <form class="ob-form sub-form" data-form="sub-submit" novalidate>
          <div class="form-grid">
            <label class="field" for="sb-amount"><span>${cfg && cfg.open ? 'Subscription' : 'Commitment'} (${cur === 'USD' ? '$' : h(cur)})</span><input id="sb-amount" type="number" min="${o.minimum}" step="5000" data-bind="sb:amount" value="${h(f.amount)}"${e.amount ? ' aria-invalid="true"' : ''}><span class="hint">Minimum ${money(o.minimum, o)}.${cfg && cfg.open ? '' : ' Capital is called over time.'}</span>${e.amount ? `<span class="field-error">${h(e.amount)}</span>` : ''}</label>
            ${classes.length > 1 ? `<label class="field" for="sb-cls"><span>Share class</span><select id="sb-cls" data-bind="sb:cls">${classes.map((c) => `<option value="${h(c.id)}"${c.id === f.cls ? ' selected' : ''}>${h(c.name)}: ${pctTxt(c.mgmtFee, cfg.mgmtFee)} / ${pctTxt(c.carry, cfg.carry)}${c.currency ? ` (${h(c.currency)})` : ''}${c.minimum ? `, minimum ${c.currency && NS.structures.CURRENCIES[c.currency] ? NS.structures.fmtWhole(Number(c.minimum), c.currency) : money(c.minimum, o)}` : ''}</option>`).join('')}</select><span class="hint">Management fee / ${cfg.open ? 'incentive allocation' : 'carried interest'}</span></label>` : ''}
            <label class="field" for="sb-acct"><span>Investing as</span><input id="sb-acct" type="text" value="${h(inv.title)} (${h((NS.ENTITY_TYPES[inv.type] || {}).label || inv.type)})" readonly></label>
            <label class="check field-wide" for="sb-acc"><input id="sb-acc" type="checkbox" data-bind="sb:accredited"${f.accredited ? ' checked' : ''}><span>${h(inv.title)} is an accredited investor (${h(inv.accreditation.basis)}) and this remains accurate.</span></label>${e.accredited ? `<span class="field-error">${h(e.accredited)}</span>` : ''}
            <label class="check field-wide" for="sb-docs"><input id="sb-docs" type="checkbox" data-bind="sb:docs"${f.docs ? ' checked' : ''}><span>I have received and read the private placement memorandum, limited partnership agreement and subscription agreement, and I make the representations in the subscription agreement.</span></label>${e.docs ? `<span class="field-error">${h(e.docs)}</span>` : ''}
            <label class="check field-wide" for="sb-esign"><input id="sb-esign" type="checkbox" data-bind="sb:esign"${f.esign ? ' checked' : ''}><span>I agree to sign these documents electronically.</span></label>${e.esign ? `<span class="field-error">${h(e.esign)}</span>` : ''}
            ${agr ? '<p class="hint field-wide">Next you sign the subscription agreement itself.</p>' : ''}<label class="field field-wide" for="sb-sig"${agr ? ' hidden' : ''}><span>Type your full name to sign</span><input id="sb-sig" type="text" data-bind="sb:signature" value="${h(f.signature)}" autocomplete="off"${e.signature ? ' aria-invalid="true"' : ''}><span class="hint">Signing as ${h(inv.contact)} for ${h(inv.title)} on ${date(todayIso(), 'long')}</span>${e.signature ? `<span class="field-error">${h(e.signature)}</span>` : ''}</label>
          </div>
          <div class="ob-actions"><a class="btn" href="#investments">Cancel</a><button class="btn btn-primary" type="submit">${agr ? 'Continue to the agreement' : 'Sign subscription documents'}</button></div>
        </form>`,
        'investments'
      );
    }
  };
  NS.binders.sb = (path, v) => {
    const u = S().ui.sub;
    if (u) u[path] = v;
  };
  NS.forms['sub-submit'] = () => {
    const u = S().ui.sub;
    const inv = viewer();
    const o = u && W().offerings.find((x) => x.id === u.offeringId);
    if (!u || !inv || !o) return;
    const e = {};
    const gate = NS.integrations ? NS.integrations.subscribeGate(W(), inv, o) : null;
    if (gate) {
      U.toast(gate.reason);
      return;
    }
    const cents = Math.round((Number(u.amount) || 0) * 100);
    const cls = (o.classes || []).find((c) => c.id === u.cls);
    const min = Math.max(Number(o.minimum) || 0, (cls && Number(cls.minimum)) || 0);
    if (cents < Math.round(min * 100)) e.amount = `The minimum ${cls && cls.minimum ? `for ${cls.name} ` : ''}is ${money(min, o)}.`;
    if (!u.accredited) e.accredited = 'Confirm your accreditation to continue.';
    if (!u.docs) e.docs = 'Confirm you have read the offering documents.';
    if (!u.esign) e.esign = 'Agree to electronic signature to continue.';
    const onAgreement = !!(NS.EDITION && NS.EDITION.diy && NS.esign && NS.esign.templateReady && NS.esign.templateReady(W(), o.id));
    if (!onAgreement && !sameName(u.signature, inv.contact)) e.signature = `Type your name exactly as ${inv.contact}.`;
    u.err = Object.keys(e).length ? e : null;
    if (!u.err) u.done = OPS().submitSubscription(W(), inv, o, { cents, signature: onAgreement ? inv.contact : u.signature.trim(), cls: cls ? cls.id : '' });
    NS.app.render();
    window.scrollTo(0, 0);
  };

  /* ---------- Time to redemption ---------- */
  function redemption(o) {
    const now = NS.dates.today();
    const e = o.exit || {};
    const M = NS.dates.monthsBetween;
    const span = NS.dates.span;
    const yrs = (m) => Math.max(1, Math.round(m / 12));
    const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
    switch (e.basis) {
      case 'maturity':
        if (!e.date) return ['Not set', ''];
        return now >= e.date ? ['Matured', `Matured ${date(e.date)}`] : [span(M(now, e.date)), `Matures ${date(e.date)}`];
      case 'range': {
        if (!e.from || !e.to) return ['Not set', ''];
        const a = M(now, e.from);
        const b = M(now, e.to);
        const fy = e.from.slice(0, 4);
        const ty = e.to.slice(0, 4);
        const proj = `Projected ${fy === ty ? fy : fy + '–' + ty}`;
        if (b < 0) return ['Past projected window', proj];
        if (a <= 0) return [`Now through ${date(e.to, 'my')}`, proj];
        if (a >= 12 && yrs(a) === yrs(b)) return [`About ${plural(yrs(a), 'year')}`, proj];
        return [a < 12 ? `${plural(a, 'month')} to ${plural(yrs(b), 'year')}` : `${yrs(a)}–${yrs(b)} years`, proj];
      }
      case 'open':
        return ['No set term', 'Open-ended'];
      case 'exited':
        return ['Completed', e.date ? date(e.date) : ''];
      default:
        if (!e.date) return ['Not set', ''];
        return now >= e.date ? ['Past projected date', `Projected ${date(e.date, 'my')}`] : [span(M(now, e.date)), `Projected ${date(e.date, 'my')}`];
    }
  }

  /* ---------- Distributions by investment ---------- */
  /** One row per investment: its last payment and its next distribution date. */
  function byInvestmentTable(positions) {
    if (!positions.length) return '<p class="empty">No active investments.</p>';
    let moved = false;
    const rows = positions
      .map((p) => {
        const last = p.payments.find((x) => x.status === 'paid');
        const n = NS.nextDistribution(W(), p.offering);
        if (n && n.moved) moved = true;
        return `<tr>
          <th scope="row"><a href="#investment-${h(p.offering.id)}">${h(p.offering.name)}</a><span class="sub">${h((p.offering.distribution || {}).frequency || '')}</span></th>
          <td class="nowrap" data-label="Last distribution">${last ? date(last.date) : '—'}</td>
          <td class="num" data-label="Amount">${last ? usdc(last.cents) : '—'}</td>
          <td data-label="Next distribution">${n ? `<span class="strong">${date(n.date)}</span><span class="sub">${n.scheduled ? 'Scheduled payment' : h(n.schedule)}</span>` : '<span class="sub">No set schedule</span>'}</td>
        </tr>`;
      })
      .join('');
    return `<div class="tbl-scroll"><table class="tbl tbl-stack">
      <thead><tr><th scope="col">Investment</th><th scope="col">Last distribution</th><th scope="col" class="num">Amount</th><th scope="col">Next distribution</th></tr></thead>
      <tbody>${rows}</tbody></table></div>${moved ? '<p class="meta">Payments due on a weekend or bank holiday are made the next banking day.</p>' : ''}`;
  }

  /* ---------- Home ---------- */
  /** About the firm: its own words and up to three headline figures (Portal and brand), then who to contact. */
  function overviewHTML() {
    const t = T();
    const hm = t.home || {};
    const about = String(hm.about || '').trim();
    const metrics = [[hm.m1v, hm.m1l], [hm.m2v, hm.m2l], [hm.m3v, hm.m3l]].filter((m) => String(m[0] || '').trim());
    const s = t.support || {};
    const has = about || metrics.length;
    return `<section class="sec" aria-label="${has ? 'Company overview' : 'Investor relations'}">
      ${sec(has ? 'Company overview' : 'Investor relations')}
      ${about ? `<p class="ov-text">${h(about)}</p>` : ''}
      ${metrics.length ? `<dl class="ov-metrics">${metrics.map((m) => `<div><dt>${h(m[1] || '')}</dt><dd>${h(m[0])}</dd></div>`).join('')}</dl>` : ''}
      <div class="ov-contact"><strong>${h(has ? s.team : t.name)}</strong>${has ? '' : `<span>${h(s.team)}</span>`}${s.phone ? `<span>${h(s.phone)}</span>` : ''}${s.email ? `<a href="mailto:${h(s.email)}">${h(s.email)}</a>` : ''}${s.hours ? `<span>${h(s.hours)}</span>` : ''}</div>
    </section>`;
  }
  /**
   * The portfolio at a glance, in cents: what was committed and paid in, what has come back, and what the holdings are
   * worth now (the capital account where the fund keeps one, otherwise the amount invested). `byOffering` gives each
   * active investment's value and whether it is at cost.
   */
  function portfolioTotals(v) {
    const inv = v.investor;
    const ops = OPS();
    const end = NS.audit ? NS.audit.lastMonthEnd(todayIso()) : todayIso();
    const out = { commit: 0, paid: 0, dist: v.totals.received, value: 0, atCost: 0, valued: 0, end, byOffering: {} };
    v.positions.forEach((p) => {
      const paid = ops ? ops.paidInOf(inv, p.offering) : Math.round(p.invested * 100);
      out.commit += Math.max(paid, ops ? ops.commitOf(inv, p.offering) : paid);
      out.paid += paid;
      if (p.exit.state === 'exited') return;
      let cap = null;
      try {
        cap = ops && NS.audit ? ops.capital(W(), inv, p.offering, '1990-01-01', end) : null;
      } catch (e) {
        cap = null;
      }
      const valued = !!(cap && (cap.a.contribCum || cap.a.end));
      const value = valued ? cap.a.end : paid;
      out.value += value;
      out[valued ? 'valued' : 'atCost'] += 1;
      out.byOffering[p.offering.id] = { value, atCost: !valued };
    });
    return out;
  }
  /** Headline amounts are shown to the dollar; tables and statements keep the cents. */
  const amt = (c) => usd(Math.round(c / 100));
  function portfolioHTML(v, x) {
    const total = x.dist + x.value;
    const scale = Math.max(x.commit, total, 1);
    const w = (n, d) => `${Math.max(0, Math.min(100, d ? (n / d) * 100 : 0)).toFixed(1)}%`;
    const pct = (n, d) => (d ? `${Math.round((n / d) * 100)}%` : '0%');
    const year = todayIso().slice(0, 4);
    const kpi = (key, label, value, note) => `<div><dt><span class="key${key ? ' key-' + key : ''}"></span>${label}</dt><dd>${value}</dd><span class="kpi-note">${note}</span></div>`;
    return `<section class="sec" aria-label="Portfolio">
      ${sec('Portfolio', '<a class="sec-link" href="#investments">View investments</a>')}
      <div class="pf-bars" role="img" aria-label="${usdc(x.paid)} contributed of ${usdc(x.commit)} committed. ${usdc(x.dist)} distributed, and holdings valued at ${usdc(x.value)}.">
        <div class="lad-row">
          <div class="lad-lab"><span class="lad-key"><i class="lad-sw lad-sw-1"></i>Contributed <b>${amt(x.paid)}</b></span><span class="lad-key">Commitment <b>${amt(x.commit)}</b></span></div>
          <span class="lad-track"><span class="lad-fill lad-paid" style="width:${w(x.paid, scale)}"></span><span class="lad-mark" style="left:${w(x.commit, scale)}"></span></span>
        </div>
        <div class="lad-row">
          <div class="lad-lab"><span class="lad-key"><i class="lad-sw lad-sw-2"></i>Distributed <b>${amt(x.dist)}</b></span><span class="lad-key"><i class="lad-sw lad-sw-3"></i>Current value <b>${amt(x.value)}</b></span></div>
          <span class="lad-track"><span class="lad-fill lad-dist" style="width:${w(x.dist, scale)}"></span><span class="lad-fill lad-val" style="left:${w(x.dist, scale)};width:${w(x.value, scale)}"></span><span class="lad-mark" style="left:${w(x.paid, scale)}"></span></span>
        </div>
      </div>
      <dl class="kpis">
        ${kpi('', 'Contributed', amt(x.paid), `${pct(x.paid, x.commit)} of commitment`)}
        ${kpi('2', 'Commitment', amt(x.commit), `${v.active.length} active investment${v.active.length === 1 ? '' : 's'}`)}
        ${kpi('3', 'Distributed', amt(x.dist), `${usdc(v.totals.ytd)} in ${year}`)}
        ${kpi('4', 'Current value', amt(x.value), x.valued ? `Unaudited, ${date(x.end)}` : 'At the amount invested')}
      </dl>
      <p class="pf-foot">${x.paid ? `Total value <strong>${amt(total)}</strong>, <strong>${(total / x.paid).toFixed(2)}x</strong> the amount contributed. ` : ''}${x.valued && x.atCost ? 'Investments without a current valuation are shown at the amount invested.' : ''}</p>
    </section>`;
  }
  function investmentsHTML(v, x) {
    const valueCell = (p) => {
      const r = x.byOffering[p.offering.id];
      return r ? `${moneyc(r.value, p.offering)}${r.atCost ? '<span class="sub">At cost</span>' : ''}` : '—';
    };
    return `<section class="sec" aria-label="Your investments">
      ${sec('Investments', '<a class="sec-link" href="#investments">All investments</a>')}
      ${
        v.active.length
          ? `<div class="tbl-scroll"><table class="tbl tbl-stack">
            <thead><tr><th scope="col">Investment</th><th scope="col" class="num">Invested</th><th scope="col" class="num">Distributions</th><th scope="col" class="num">Value</th><th scope="col">Time to exit</th></tr></thead>
            <tbody>${v.active
              .map(
                (p) => `<tr>
                <th scope="row"><a href="#investment-${h(p.offering.id)}">${h(p.offering.name)}</a><span class="sub">${h(p.offering.type)}</span></th>
                <td class="num" data-label="Invested">${money(p.invested, p.offering)}</td>
                <td class="num" data-label="Distributions">${moneyc(p.received, p.offering)}</td>
                <td class="num" data-label="Value">${valueCell(p)}</td>
                <td class="col-hold" data-label="Time to exit">${holdBar(p.exit)}</td>
              </tr>`
              )
              .join('')}</tbody></table></div>`
          : '<p class="empty">No active investments.</p>'
      }
    </section>`;
  }
  function recentDocsHTML(v) {
    const docs = allDocs(v).slice(0, 4);
    const w = W();
    const name = (id) => (id ? (w.offerings.find((x) => x.id === id) || {}).name || '' : 'All investments');
    return `<section class="sec" aria-label="Recent documents">
      ${sec('Recent documents', '<a class="sec-link" href="#documents">All documents</a>')}
      ${docs.length ? `<ul class="list">${docs.map((d) => `<li><button class="link-btn list-title" type="button" data-action="open-doc" data-id="${h(d.id)}">${h(d.title)}</button><span class="list-meta">${date(d.date)} · ${h(d.cat)} · ${h(name(d.offeringId))}</span></li>`).join('')}</ul>` : '<p class="empty">No documents yet.</p>'}
    </section>`;
  }

  /* ---------- Updates ---------- */
  const TOPIC = { call: 'Capital call', documents: 'Documents', quarterly: 'Quarterly report' };
  /** News for one investor, newest first: every notice they were sent, and the latest update on each of their investments. */
  const postPicOk = (id) => !!(NS.EDITION && NS.EDITION.diy && typeof id === 'string' && id && NS.pictures && NS.pictures.get && NS.pictures.get(id));
  /**
   * Plan 19-47: a post's picture as `<figure class="<cls>" data-slot="update">` (NS.pictures.img, 16:9 by the stylesheet),
   * its alt the notice's own description when the sponsor wrote one, else the library's; '' for a post without one.
   */
  function postPic(x, cls, o) {
    if (!x.pic || !postPicOk(x.pic)) return '';
    let img = NS.pictures.img(x.pic, o);
    if (!img) return '';
    if (x.picAlt) img = img.replace(/ alt="[^"]*"/, ` alt="${h(String(x.picAlt).slice(0, 150))}"`);
    return `<figure class="${cls}" data-slot="update">${img}</figure>`;
  }
  function postsFor(inv, v) {
    const w = W();
    const t = T();
    const out = (w.notices || [])
      .filter((n) => n.recipients.indexOf(inv.id) >= 0)
      .map((n) => {
        const o = n.audience === 'all' ? null : w.offerings.find((x) => x.id === n.audience);
        const about = NS.noticeInvestment(w, inv, n);
        const call = /^call/.test(n.kind || '');
        const post = { id: n.id, date: n.date, topic: call ? TOPIC.call : TOPIC[n.kind] || (o ? 'Investment update' : 'Firm update'), title: NS.mergeNotice(n.subject, inv, t, n, about), body: NS.mergeNotice(n.body, inv, t, n, about), about: o ? o.name : '', notice: true, call: call && o ? o.id : '', off: o ? o.id : 'all' };
        // plan 19-47 (O29): the update's picture, self-serve only, when the firm's pictures list it
        if (postPicOk(n.picture)) Object.assign(post, { pic: n.picture, picAlt: typeof n.pictureAlt === 'string' ? n.pictureAlt : '' });
        return post;
      });
    (v ? v.positions : []).forEach((p) => {
      if (p.offering.update) out.push({ id: 'u-' + p.offering.id, date: '', topic: 'Investment update', title: p.offering.name, body: p.offering.update, about: '', link: p.offering.id });
    });
    return out.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  }
  function updatesHTML(inv, v) {
    const posts = postsFor(inv, v).slice(0, 4);
    return `<section class="sec" aria-label="Latest updates">
      ${sec('Latest updates', '<a class="sec-link" href="#updates">All updates</a>')}
      ${posts.length ? `<div class="list">${posts.map((x) => `<a href="#updates">${postPic(x, 'up-pic', { sizes: '(max-width: 900px) 40vw, 240px' })}<span class="list-title">${h(x.title)}</span><span class="list-meta">${[x.date ? date(x.date) : '', h(x.topic)].filter(Boolean).join(' · ')}</span></a>`).join('')}</div>` : `<p class="empty">No updates from ${h(T().shortName)} yet.</p>`}
    </section>`;
  }
  NS.views.updates = {
    mode: 'portal',
    render() {
      const inv = viewer();
      if (!inv) return noAccount();
      const t = T();
      const posts = postsFor(inv, vm());
      const body = `${title('Updates', `News, notices and reports from ${h(t.name)}`)}
        ${
          posts.length
            ? `<section class="sec feed" aria-label="Updates">${posts
                .map(
                  (x, i) => `<article class="post">
                    ${x.date ? `<time class="post-date" datetime="${h(x.date)}">${date(x.date, 'long')}</time>` : '<span class="post-date">Latest</span>'}
                    <div class="post-body">
                      ${postPic(x, 'post-pic', { sizes: '(max-width: 900px) 100vw, 640px', eager: i === 0 })}<h2>${h(x.title)}</h2>
                      <span class="post-topic">${h(x.topic)}${x.about ? ` · ${h(x.about)}` : ''}</span>
                      ${x.body ? `<p>${h(x.body)}</p>` : ''}
                      <div class="post-foot">${
                        x.notice
                          ? x.call
                            ? `<a href="#investment-${h(x.call)}">View capital call</a>`
                            : `<button class="link-btn" type="button" data-action="notice-open" data-id="${h(x.id)}" data-off="${h(x.off)}">View documents</button>`
                          : `<a href="#investment-${h(x.link)}">View investment</a>`
                      }</div>
                    </div>
                  </article>`
                )
                .join('')}</section>`
            : `<p class="empty">No updates yet. News and notices from ${h(t.shortName)} appear here.</p>`
        }`;
      return shell(paged() ? NS.layout.renderPage('updates', [{ area: 'content', html: body }]) : body, 'updates');
    },
    after() {
      // plan 19-47: the posts' pictures given their source; a missing or failed one removed (self-serve only)
      if (NS.EDITION && NS.EDITION.diy && NS.layout && NS.layout.after && typeof document !== 'undefined' && document.querySelector('main [data-slot="update"]')) NS.layout.after(document.querySelector('main'));
    }
  };

  /**
   * Plan 19-29: the self-serve Home is drawn by NS.layout (layouts.js) from one model built on these, portal.js's own
   * functions (references, not copies), so no layout formats a figure. newSubscriber gives the pieces of the new
   * subscriber's Home exactly as the branch below draws them.
   */
  NS.portalKit.homeParts = {
    totals: (v) => portfolioTotals(v),
    amt: (c) => amt(c),
    portfolio: (v, x) => portfolioHTML(v, x),
    investments: (v, x) => investmentsHTML(v, x),
    overview: () => overviewHTML(),
    recentDocs: (v) => recentDocsHTML(v),
    updates: (inv, v) => updatesHTML(inv, v),
    posts: (inv, v) => postsFor(inv, v),
    postPic: (x, cls, o) => postPic(x, cls, o),
    offer: (inv) => offerHTML(inv),
    callsDue: (inv) => callsDueHTML(inv),
    notices: (inv) => noticesHTML(inv),
    openOfferings: (inv, label) => openOfferingsHTML(inv, label),
    allDocs: (v) => allDocs(v),
    holdBar: (x) => holdBar(x),
    date: (d, f) => date(d, f),
    todayIso: () => todayIso(),
    viewer: () => viewer(),
    vm: () => vm(),
    newSubscriber: (inv) => {
      const setup = NS.inviteFlow ? NS.inviteFlow.openFor(W(), inv) : null;
      const open = openOfferingsHTML(inv, 'Latest offerings');
      return {
        resume: setup ? `<div class="done-box"><p class="lede">Finish setting up your account. Your progress so far is saved.</p><a class="btn btn-primary" href="#invite-${h(setup.token)}">Continue account setup</a></div>` : '',
        hooks: NS.runHooks('investmentsTop', inv),
        requests: myRequests(inv).length ? `<section class="sec">${sec('Your requests')}${requestsHTML(inv, null, true)}</section>` : '',
        open,
        emptyLine: `<p class="empty">${open ? 'You have no investments yet. Offerings open for investment are listed above.' : 'No investments are recorded for this account yet. Your investments will appear here once your subscription is accepted and funded.'}</p>`
      };
    }
  };

  NS.views.overview = {
    mode: 'portal',
    render() {
      const v = vm();
      const inv = viewer();
      if (!inv) return noAccount();
      // plan 19-29: the self-serve Home through the tenant's layout (NS.layout); the managed edition below is today's code
      if (NS.EDITION && NS.EDITION.diy && NS.layout && NS.layout.renderHome) {
        const r = NS.layout.renderHome(NS.layout.model(v, inv));
        return shell(r.html, 'overview', { banner: r.banner });
      }
      const t = T();
      const img = B.safeImage((t.home || {}).hero);
      const banner = img ? `<div class="hm-banner"><img src="${img}" alt=""></div>` : '';
      const typeLabel = (NS.ENTITY_TYPES[inv.type] || {}).label || '';
      const head = (asOf) => `<header class="hm-head"><div><h1>${h(inv.title)}</h1><p>Account ${h(inv.id)}${typeLabel ? ` · ${h(typeLabel)}` : ''}</p></div>${asOf ? `<p class="hm-asof">${asOf}</p>` : ''}</header>`;
      if (!v || !v.positions.length) {
        // A new subscriber: what they have in progress, what is open to them, and the firm.
        const setup = NS.inviteFlow ? NS.inviteFlow.openFor(W(), inv) : null;
        const open = openOfferingsHTML(inv, 'Latest offerings');
        const reqs = myRequests(inv).length ? `<section class="sec">${sec('Your requests')}${requestsHTML(inv, null, true)}</section>` : '';
        const resume = setup ? `<div class="done-box"><p class="lede">Finish setting up your account. Your progress so far is saved.</p><a class="btn btn-primary" href="#invite-${h(setup.token)}">Continue account setup</a></div>` : '';
        return shell(
          `${head('')}<div class="hm-grid"><div class="hm-main">${offerHTML(inv)}${resume}${NS.runHooks('investmentsTop', inv)}${reqs}${open}<p class="empty">${open ? 'You have no investments yet. Offerings open for investment are listed above.' : 'No investments are recorded for this account yet. Your investments will appear here once your subscription is accepted and funded.'}</p></div><aside class="hm-side">${overviewHTML()}</aside></div>`,
          'overview',
          { banner }
        );
      }
      const x = portfolioTotals(v);
      return shell(
        `${head(`As of ${date(todayIso(), 'long')}`)}
        <div class="hm-grid">
          <div class="hm-main">
            ${offerHTML(inv)}${callsDueHTML(inv)}${noticesHTML(inv)}${NS.runHooks('investmentsTop', inv)}
            ${portfolioHTML(v, x)}
            ${investmentsHTML(v, x)}
            ${updatesHTML(inv, v)}
          </div>
          <aside class="hm-side">
            ${openOfferingsHTML(inv, 'Latest offerings')}
            ${overviewHTML()}
            ${recentDocsHTML(v)}
          </aside>
        </div>`,
        'overview',
        { banner }
      );
    },
    after() {
      // plan 19-29: the self-serve Home's pictures given their source; a missing or failed one removed (ip-nopic, ip-nocover)
      if (NS.EDITION && NS.EDITION.diy && NS.layout && NS.layout.after && typeof document !== 'undefined') NS.layout.after(document.querySelector('main'));
    }
  };

  /* ---------- Investments ---------- */
  NS.views.investments = {
    mode: 'portal',
    after: picsAfter,
    render() {
      const v = vm();
      if (!v || !v.positions.length) return noAccount();
      const inv = v.investor;
      const today = NS.dates.today();
      const activeRows = v.active
        .map(
          (p) => `<tr>
          <th scope="row">${holdingCover(p.offering)}<a href="#investment-${h(p.offering.id)}">${h(p.offering.name)}</a><span class="sub">${h(p.offering.type)}</span></th>
          <td class="num" data-label="Invested">${usd(p.invested)}</td>
          <td class="num" data-label="Distributions received">${usdc(p.received)}</td>
          <td class="nowrap" data-label="Date invested">${date(p.date)}</td>
          ${(() => {
            const [time, when] = redemption(p.offering);
            return `<td data-label="Time to redemption"><span class="strong">${h(time)}</span><span class="sub">${h(when)}</span></td>`;
          })()}
        </tr>`
        )
        .join('');
      const activeTotal = v.active.reduce((a, p) => a + p.received, 0);
      const exitedRows = v.exited
        .map(
          (p) => `<tr>
          <th scope="row"><a href="#investment-${h(p.offering.id)}">${h(p.offering.name)}</a><span class="sub">${h(p.offering.type)}</span></th>
          <td class="num" data-label="Invested">${usd(p.invested)}<span class="sub">${date(p.date, 'my')}</span></td>
          <td class="num" data-label="Distributions received">${usdc(p.received)}</td>
          <td data-label="Completed">${h(p.exit.value)}<span class="sub">${h(p.exit.remaining)}</span></td>
        </tr>`
        )
        .join('');
      const scheduled = v.payments.filter((p) => p.status === 'scheduled');
      const body = `${title('Investments', `${h(inv.title)} · Account ${h(inv.id)} · As of ${date(today, 'long')}`)}
        ${noticesHTML(inv)}
        ${callsDueHTML(inv)}
        ${NS.runHooks('investmentsTop', inv)}
        <dl class="figs">
          ${fig('Invested', usd(v.totals.invested), `${v.active.length} active investment${v.active.length === 1 ? '' : 's'}`)}
          ${fig('Distributions received', usdc(v.totals.received), 'All investments, to date')}
          ${fig(`Received in ${today.slice(0, 4)}`, usdc(v.totals.ytd), 'Year to date')}
          ${scheduled.length ? fig('Scheduled', usdc(v.totals.scheduled), `Next payment ${date(scheduled[scheduled.length - 1].date)}`) : ''}
        </dl>

        <section class="sec">
          ${sec('Current investments')}
          <div class="tbl-scroll"><table class="tbl tbl-stack">
            <thead><tr><th scope="col">Investment</th><th scope="col" class="num">Invested</th><th scope="col" class="num">Distributions received</th><th scope="col">Date invested</th><th scope="col">Time to redemption</th></tr></thead>
            <tbody>${activeRows || '<tr><td colspan="5" class="empty-cell">No active investments.</td></tr>'}</tbody>
            ${v.active.length > 1 ? `<tfoot><tr><th scope="row">Total</th><td class="num" data-label="Invested">${usd(v.totals.invested)}</td><td class="num" data-label="Distributions received">${usdc(activeTotal)}</td><td class="empty-td"></td><td class="empty-td"></td></tr></tfoot>` : ''}
          </table></div>
        </section>

        ${
          v.exited.length
            ? `<section class="sec">${sec('Completed investments')}<div class="tbl-scroll"><table class="tbl tbl-stack">
            <thead><tr><th scope="col">Investment</th><th scope="col" class="num">Invested</th><th scope="col" class="num">Distributions received</th><th scope="col">Completed</th></tr></thead>
            <tbody>${exitedRows}</tbody></table></div></section>`
            : ''
        }

        ${myRequests(inv).length ? `<section class="sec">${sec('Your requests')}${requestsHTML(inv, null, true)}</section>` : ''}

        ${openOfferingsHTML(inv)}

        <section class="sec">
          ${sec('Recent distributions', '<a class="sec-link" href="#distributions">All distributions</a>')}
          ${byInvestmentTable(v.active)}
        </section>`;
      return shell(paged() ? NS.layout.renderPage('investments', [{ area: 'content', html: body }]) : body, 'investments');
    }
  };

  /** A payment's status cell: the bank's return and a second payment read from the one record (plan 16-10: AC-11, F-15). */
  function lineStatusHTML(p) {
    const v = viewer();
    const st = NS.achRecord && p.run && v && p.status !== 'scheduled' ? NS.achRecord.lineStatus(W(), p.run, v.id, NS.dates.today()) : null;
    if (st && st.status === 'returned') return `<span class="status status-pending">Returned by your bank</span><span class="sub">${date(st.date)}</span>`;
    if (st && st.status === 'repaid') return `<span class="status">Paid</span><span class="sub">${h(st.words)}</span>`;
    return p.status === 'scheduled' ? '<span class="status status-pending">Scheduled</span>' : '<span class="status">Paid</span>';
  }
  function paymentsTable(list, showOffering) {
    if (!list.length) return '<p class="empty">No distributions have been paid yet.</p>';
    const w = W();
    const name = (id) => {
      const o = w.offerings.find((x) => x.id === id);
      return o ? o.name : id;
    };
    return `<div class="tbl-scroll"><table class="tbl tbl-stack">
      <thead><tr><th scope="col">Payment date</th>${showOffering ? '<th scope="col">Investment</th>' : ''}<th scope="col">Type</th><th scope="col" class="num">Amount</th><th scope="col">Status</th></tr></thead>
      <tbody>${list
        .map(
          (p) => `<tr><td class="nowrap td-lead">${date(p.date)}</td>${showOffering ? `<td class="td-full" data-label="Investment">${h(name(p.offeringId))}</td>` : ''}<td data-label="Type">${h(p.type)}</td><td class="num" data-label="Amount">${usdc(p.cents)}${p.withheldCents > 0 ? `<span class="sub">Tax withheld ${usdc(p.withheldCents)}</span><span class="sub">Amount paid ${usdc(p.netCents)}</span>` : ''}</td><td data-label="Status">${lineStatusHTML(p)}</td></tr>`
        )
        .join('')}</tbody>
    </table></div>`;
  }

  /* ---------- Investment detail ---------- */
  NS.views.investment = {
    mode: 'portal',
    after: picsAfter,
    render(id) {
      const v = vm();
      const p = v && v.positions.find((x) => x.offering.id === id);
      if (!p) return shell(`${title('Investment not found')}<p class="empty">This investment is not on your account. <a href="#investments">Return to your investments</a>.</p>`, 'portfolio');
      const o = p.offering;
      const x = p.exit;
      const t = T();
      const terms = (o.terms || []).filter((r) => r.show && r.label);
      const docs = allDocs(v).filter((d) => d.offeringId === o.id);
      const pays = p.payments;
      const showAll = S().ui.allPays === o.id;
      const shown = showAll ? pays : pays.slice(0, 12);
      const e = o.exit || {};
      const timeline =
        x.progress == null
          ? `<p class="lede">${h(e.note || x.remaining)}</p>`
          : `<div class="tl">
              <div class="tl-bar"><span class="tl-fill" style="width:${(x.progress * 100).toFixed(1)}%"></span>${x.windowStart != null ? `<span class="tl-win" style="left:${(x.windowStart * 100).toFixed(1)}%"></span>` : ''}<span class="tl-now" style="left:${(x.progress * 100).toFixed(1)}%"></span></div>
              <div class="tl-labels"><span>Closed ${date(o.closeDate)}</span><span>${e.basis === 'range' ? `Exit window ${date(e.from, 'my')} – ${date(e.to, 'my')}` : `${h(x.label)} ${h(x.value)}`}</span></div>
              <p class="tl-note"><strong>${h(x.remaining)}.</strong> ${h(e.note || '')}</p>
            </div>`;
      const dist = o.distribution || {};
      const next = NS.nextDistribution(W(), o);
      // Plan 19-44: today's pieces in today's order, each in its pageSchema area (a piece with no area of its own joins the
      // area before it: the term or time-to-exit section joins your-investment, calls and liquidity join capital-account)
      // Plan 19-45: the offering's gallery (self-serve edition) in the offering's mode, above or below the figures by the
      // heading area's variant
      const gal = paged() && NS.blocks && NS.blocks.offeringGallery ? NS.blocks.offeringGallery(o, NS.blocks.ctx(t)) : '';
      const parts = [
        { area: 'heading', html: `<a class="back" href="#investments">${icon('back')}Investments</a>
        ${title(h(o.name), `${h(o.type)}${o.summary ? ' · ' + h(o.summary) : ''}`)}${gal || ''}` },
        { area: 'your-investment', html: `<dl class="figs">
          ${fig('Your investment', money(p.invested, o), `Funded ${date(p.date)}`)}
          ${fig('Distributions received', moneyc(p.received, o), `${pays.filter((q) => q.status === 'paid').length} payments`)}
          ${fig('Distributions', h(dist.frequency || '—'), [next ? `Next ${date(next.date)}` : '', h(dist.target || '')].filter(Boolean).join(' · '))}
          ${fig(h(x.label), h(x.value), h(x.state === 'exited' ? '' : NS.holdYear(o)))}
        </dl>

        ${x.progress == null && !(e.note || x.remaining) ? '' : `<section class="sec">${sec(x.state === 'exited' ? 'Holding period' : x.state === 'open' ? 'Term' : 'Time to exit')}${timeline}</section>`}` },
        { area: 'capital-account', html: `${capitalHTML(v.investor, o)}
        ${callsHTML(v.investor, o)}
        ${liquidityHTML(v.investor, o, p)}` },
        { area: 'key-terms', group: 'cols', html: `<section class="sec">${sec('Key terms')}${(() => {
            const st = structureTerms(v.investor, o);
            return terms.length || st.length ? `<dl class="terms">${st.map(([k, val]) => `<div><dt>${k}</dt><dd>${val}</dd></div>`).join('')}${terms.map((r) => `<div><dt>${h(r.label)}</dt><dd>${h(r.value)}</dd></div>`).join('')}</dl>` : '<p class="empty">No terms published.</p>';
          })()}</section>` },
        { area: 'latest-update', group: 'cols', html: `<section class="sec">${sec('Latest update')}${o.update ? `<p class="lede">${h(o.update)}</p><p class="meta">${h(t.shortName)}</p>` : '<p class="empty">No update published.</p>'}</section>` },
        { area: 'distributions', html: `<section class="sec">
          ${sec('Distributions from this investment', pays.length > 12 ? `<button class="sec-link link-btn" type="button" data-action="toggle-pays" data-id="${h(o.id)}">${showAll ? 'Show recent' : `Show all ${pays.length}`}</button>` : '')}
          ${paymentsTable(shown, false)}
        </section>` },
        { area: 'documents', html: `<section class="sec">${sec('Documents')}${docsTable(docs, false)}</section>` }
      ];
      if (paged()) return shell(NS.layout.renderPage('investment:' + o.id, parts), 'investments');
      return shell(
        `${parts[0].html}
        ${parts[1].html}

        ${parts[2].html}

        <div class="cols">
          ${parts[3].html}
          ${parts[4].html}
        </div>

        ${parts[5].html}

        ${parts[6].html}`,
        'investments'
      );
    }
  };
  NS.views.portfolio = NS.views.investments;
  NS.actions['toggle-pays'] = (el) => {
    S().ui.allPays = S().ui.allPays === el.getAttribute('data-id') ? null : el.getAttribute('data-id');
    NS.app.render();
  };

  /* ---------- Distributions ---------- */
  NS.views.distributions = {
    mode: 'portal',
    render() {
      const v = vm();
      if (!v || !v.positions.length) return noAccount();
      const ui = S().ui;
      const inv = v.investor;
      const years = Array.from(new Set(v.payments.map((p) => p.date.slice(0, 4)))).sort().reverse();
      const fy = ui.distYear || 'all';
      const fo = ui.distOff || 'all';
      const list = v.payments.filter((p) => (fy === 'all' || p.date.startsWith(fy)) && (fo === 'all' || p.offeringId === fo));
      const shown = ui.distAll ? list : list.slice(0, 40);
      const sum = list.filter((p) => p.status === 'paid').reduce((a, p) => a + p.cents, 0);
      const bank = inv.payment && inv.payment.method === 'ach' && inv.payment.bank;
      const wire = NS.achRecord && NS.achRecord.wireDetails(inv) ? NS.achRecord.wireMasked(inv) : null;
      const paidTo = wire ? `Paid by wire to the account ending ${wire.ending}` : bank ? `Paid by ACH to ${bank.type === 'savings' ? 'savings' : 'checking'} account ending ${U.last4(bank.account)}` : 'Paid by check to your mailing address';
      const variant = contentVariant('distributions');
      const figsHTML = `<dl class="figs">
          ${fig('Total received', usdc(v.totals.received), 'All investments, to date')}
          ${fig(`Received in ${NS.dates.today().slice(0, 4)}`, usdc(v.totals.ytd), 'Year to date')}
          ${fig('Scheduled', usdc(v.totals.scheduled), v.totals.scheduled ? 'Approved, not yet paid' : 'None scheduled')}
        </dl>`;
      const chartHTML = `<section class="sec">
          ${sec('Received by year')}
          <div class="chart" data-chart="annual"></div>
        </section>`;
      // 19-50: 'chart-above' draws the chart's section first; no variant and 'chart-beside' keep today's order (the beside
      // arrangement is the layout's CSS on section[data-variant])
      const body = `${title('Distributions', paidTo)}
        ${variant === 'chart-above' ? chartHTML + figsHTML : figsHTML + chartHTML}
        <section class="sec">
          ${sec('Payment history')}
          <div class="filters">
            <label for="f-year"><span>Year</span><select id="f-year" data-change="dist-year"><option value="all">All years</option>${years.map((y) => `<option${fy === y ? ' selected' : ''}>${y}</option>`).join('')}</select></label>
            <label for="f-off"><span>Investment</span><select id="f-off" data-change="dist-off"><option value="all">All investments</option>${v.positions.map((p) => `<option value="${h(p.offering.id)}"${fo === p.offering.id ? ' selected' : ''}>${h(p.offering.name)}</option>`).join('')}</select></label>
            <p class="filters-sum">${list.length} payments · ${usdc(sum)} paid</p>
          </div>
          ${paymentsTable(shown, true)}
          ${list.length > shown.length ? `<button class="link-btn more" type="button" data-action="dist-all">Show all ${list.length} payments</button>` : ''}
        </section>`;
      return shell(paged() ? NS.layout.renderPage('distributions', [{ area: 'content', html: body, variant }]) : body, 'distributions');
    },
    after() {
      const host = document.querySelector('[data-chart="annual"]');
      if (!host) return;
      const v = vm();
      const byYear = {};
      v.payments.filter((p) => p.status === 'paid').forEach((p) => {
        const y = p.date.slice(0, 4);
        byYear[y] = (byYear[y] || 0) + p.cents;
      });
      const ys = Object.keys(byYear).sort();
      const cur = NS.dates.today().slice(0, 4);
      if (!ys.length) {
        host.innerHTML = '<p class="empty">No distributions yet.</p>';
        return;
      }
      const draw = () =>
        NS.charts.columns(host, {
          labels: ys.map((y) => (y === cur ? `${y} YTD` : y)),
          values: ys.map((y) => byYear[y] / 100),
          color: 'var(--chart-1)',
          seriesName: 'Distributions received',
          height: 220,
          ariaLabel: `Distributions received by year. ${ys.map((y) => `${y}: ${usdc(byYear[y])}`).join('; ')}.`
        });
      draw();
      NS.charts.watch(host, draw);
    }
  };
  NS.changes['dist-year'] = (el) => {
    S().ui.distYear = el.value;
    S().ui.distAll = false;
    NS.app.render();
  };
  NS.changes['dist-off'] = (el) => {
    S().ui.distOff = el.value;
    S().ui.distAll = false;
    NS.app.render();
  };
  NS.actions['dist-all'] = () => {
    S().ui.distAll = true;
    NS.app.render();
  };

  /* ---------- Documents ---------- */
  function docsTable(docs, showOffering) {
    if (!docs.length) return '<p class="empty">No documents match.</p>';
    const w = W();
    const name = (id) => (id ? (w.offerings.find((x) => x.id === id) || {}).name || '' : 'All investments');
    return `<div class="tbl-scroll"><table class="tbl tbl-mid tbl-stack tbl-docs">
      <thead><tr><th scope="col">Date</th><th scope="col">Document</th>${showOffering ? '<th scope="col">Investment</th>' : ''}<th scope="col">Type</th><th scope="col"><span class="sr-only">Open</span></th></tr></thead>
      <tbody>${docs
        .map((d) =>
          d.taxFormOnFile
            ? `<tr><td class="nowrap td-meta">${d.date ? date(d.date) : '—'}</td><td class="td-lead">${h(d.title)}</td>${showOffering ? '<td class="td-meta td-sep"></td>' : ''}<td class="td-meta td-sep">${h(d.cat)}</td><td class="num td-action"></td></tr>`
            : `<tr><td class="nowrap td-meta">${date(d.date)}</td><td class="td-lead"><button class="link-btn doc-link" type="button" data-action="open-doc" data-id="${h(d.id)}">${h(d.title)}</button></td>${showOffering ? `<td class="td-meta td-sep">${h(name(d.offeringId))}</td>` : ''}<td class="td-meta td-sep">${h(d.cat)}</td><td class="num td-action"><button class="btn btn-small" type="button" data-action="open-doc" data-id="${h(d.id)}">View</button>${d.uploaded && NS.record ? NS.record.downloadButton(d) : ''}</td></tr>`
        )
        .join('')}</tbody>
    </table></div>`;
  }
  /**
   * Plan 19-50, Documents 'Grouped by year': the filtered list split by the year of each document's date, newest year
   * first, each year's rows in the list's order and drawn by docsTable exactly as Table draws them; a row with no date last
   * under 'Undated'. No document: docsTable's own empty line.
   */
  function docsByYear(docs) {
    if (!docs.length) return docsTable(docs, true);
    const groups = {};
    docs.forEach((d) => {
      const y = /^\d{4}/.test(String(d.date || '')) ? String(d.date).slice(0, 4) : 'Undated';
      (groups[y] = groups[y] || []).push(d);
    });
    const years = Object.keys(groups).filter((y) => y !== 'Undated').sort().reverse();
    if (groups.Undated) years.push('Undated');
    return `<div class="doc-years">${years.map((y) => `<section class="doc-year" aria-label="${h(y)}">${sec(h(y))}${docsTable(groups[y], true)}</section>`).join('')}</div>`;
  }
  /** Documents for an investor with no investments yet (a new subscriber): what they signed, and the offering documents they were given. */
  function earlyDocuments() {
    const inv = viewer();
    if (!inv || !NS.EDITION.diy) return noAccount();
    const signing = NS.esign && NS.esign.investorDocsHTML ? NS.esign.investorDocsHTML(inv) : '';
    const offs = myRequests(inv).filter((r) => r.type === 'subscription' && r.status !== 'rejected').map((r) => r.offeringId);
    const docs = (W().docs || []).filter((d) => d.offeringDoc && !d.hidden && offs.indexOf(d.offeringId) >= 0);
    const offered = docs.length
      ? `<section class="sec">${sec('Offering documents', `<span class="hint">${docs.length} document${docs.length === 1 ? '' : 's'}</span>`)}<ul class="doc-list">${docs.map((d) => `<li><button class="link-btn" type="button" data-action="sub-doc" data-id="${h(d.id)}">${h(d.title)}</button> <span class="meta">${h((W().offerings.find((o) => o.id === d.offeringId) || {}).name || '')}</span></li>`).join('')}</ul></section>`
      : '';
    const body = `${title('Documents', 'Agreements you signed and the documents for your subscription')}${signing}${offered}${signing || offered ? '' : '<p class="empty">No documents yet. Statements, tax documents and agreements appear here once your subscription is accepted.</p>'}`;
    return shell(paged() ? NS.layout.renderPage('documents', [{ area: 'content', html: body }]) : body, 'documents');
  }
  NS.views.documents = {
    mode: 'portal',
    render() {
      const v = vm();
      if (!v || !v.positions.length) return earlyDocuments();
      const ui = S().ui;
      const all = allDocs(v);
      const fo = ui.docOff || 'all';
      const fc = ui.docCat || 'all';
      const cats = Array.from(new Set(all.map((d) => d.cat)));
      const list = all.filter((d) => (fo === 'all' || d.offeringId === fo) && (fc === 'all' || d.cat === fc));
      const variant = contentVariant('documents');
      const body = `${title('Documents', 'Reports, tax documents, statements and agreements for your account')}
        ${NS.runHooks('documentsTop', v.investor)}
        <section class="sec" aria-label="Documents">
        <div class="filters">
          <label for="d-off"><span>Investment</span><select id="d-off" data-change="doc-off"><option value="all">All investments</option>${v.positions.map((p) => `<option value="${h(p.offering.id)}"${fo === p.offering.id ? ' selected' : ''}>${h(p.offering.name)}</option>`).join('')}</select></label>
          <label for="d-cat"><span>Type</span><select id="d-cat" data-change="doc-cat"><option value="all">All types</option>${cats.map((c) => `<option${fc === c ? ' selected' : ''}>${c}</option>`).join('')}</select></label>
          <p class="filters-sum">${list.length} of ${all.length} documents</p>
        </div>
        ${variant === 'by-year' ? docsByYear(list) : docsTable(list, true)}
        </section>`;
      return shell(paged() ? NS.layout.renderPage('documents', [{ area: 'content', html: body, variant }]) : body, 'documents');
    }
  };
  NS.changes['doc-off'] = (el) => {
    S().ui.docOff = el.value;
    NS.app.render();
  };
  NS.changes['doc-cat'] = (el) => {
    S().ui.docCat = el.value;
    NS.app.render();
  };
  /** Generated statements and reports plus files the manager published (operations.js). */
  function allDocs(v) {
    // Plan 15-09 (D-03, C-14, W-18): the co-investor sees the main investor's signed tax form only as on file.
    const co = coViewer();
    const up = NS.ops
      ? NS.ops.docsFor(W(), v.investor).map((d) => (d.taxFormOnFile || (co && signedTaxDoc(d)) ? { taxFormOnFile: true, title: 'Tax form on file', date: d.taxFormOnFile ? '' : d.date, cat: 'Tax', offeringId: '' } : { id: d.id, title: d.title, date: d.date, cat: d.cat, offeringId: d.offeringId, uploaded: true, fileName: d.fileName, type: d.type, size: d.size }))
      : [];
    return NS.investorDocs(W(), v)
      .concat(up)
      .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  }
  // reports-run.js's not-kept sentence (CHANGED), its first clause: said when the kept bytes are not the report on record
  // and this page cannot remake it, so whether the figures changed is not known here
  const NOT_KEPT = 'The original file is not kept on this device.';
  /**
   * The file of an uploaded document as the investor is given it: { blob } | { error } | null (nothing kept).
   * A report (a document with a report block) is given only when the SHA-256 of its bytes equals the document's record.
   * Kept bytes that are not that file (another firm's, kept under an id made before ids named the firm, or a changed byte)
   * are never given: the file is remade through NS.reportsRun.fileBytes where this page has it, and given only when the
   * remade file's SHA-256 equals the record; otherwise the sentence the sponsor's archive says. Other documents: as kept.
   * Rejects when the browser refuses its file store.
   */
  async function fileOf(doc) {
    const blob = await NS.ops.files.get(doc.id);
    const rec = (W().docs || []).find((d) => d.id === doc.id);
    if (!rec || !rec.report || typeof rec.report !== 'object') return blob ? { blob } : null;
    if (!blob) return null;
    const sum = (bytes) => (NS.audit && NS.audit.sha256 ? NS.audit.sha256(bytes) : '');
    const want = String(rec.sha256 || '');
    if (/^[0-9a-f]{64}$/.test(want) && sum(new Uint8Array(await blob.arrayBuffer())) === want) return { blob };
    if (!(NS.reportsRun && NS.reportsRun.fileBytes) || !rec.report.run) return { error: NOT_KEPT };
    let r = null;
    try {
      r = await NS.reportsRun.fileBytes(W(), rec.report.run, rec.id);
    } catch (e) {
      r = null;
    }
    if (r && r.bytes && /^[0-9a-f]{64}$/.test(want) && sum(r.bytes) === want) return { blob: new Blob([r.bytes], { type: 'application/pdf' }) };
    return { error: (r && r.error) || NOT_KEPT };
  }
  function openUploaded(doc) {
    U.dialog(
      `<div class="dlg-head"><div><h2>${h(doc.title)}</h2><p>${date(doc.date)} · ${h(doc.fileName)} · ${(doc.size / 1024).toFixed(0)} KB</p>${NS.runHooks('documentOpened', doc)}</div>
        <div class="dlg-actions"><button class="btn btn-small" type="button" data-action="up-download" data-id="${h(doc.id)}">${icon('download')}Download</button><button class="icon-btn" type="button" data-action="close-dialog" aria-label="Close">${icon('close')}</button></div></div>
      <div class="dlg-body"><p class="empty">Loading…</p></div>`,
      'dlg-doc'
    );
    fileOf(doc)
      .then((got) => {
        const body = document.querySelector('#dlg .dlg-body');
        if (!body) return;
        if (!got) {
          body.innerHTML = `<p class="empty">${h(NS.esign.lostText('this document’s file'))}</p>`;
          return;
        }
        if (got.error) {
          body.innerHTML = `<p class="empty">${h(got.error)}</p>`;
          return;
        }
        const blob = got.blob;
        if (/^text\//.test(blob.type) || /\.(txt|md)$/i.test(doc.fileName)) return blob.text().then((t) => (body.innerHTML = `<pre class="doc-text">${h(t)}</pre>`));
        // A PDF is drawn in the page (esign.js viewPdf): the browser's own PDF viewer is refused inside a sandboxed frame.
        if (/pdf/i.test(blob.type) || /\.pdf$/i.test(doc.fileName)) return NS.esign.viewPdf(body, blob, doc.title, true);
        body.innerHTML = '<p class="empty">Preview is not available for this file type. Use Download.</p>';
      })
      .catch(() => {
        const body = document.querySelector('#dlg .dlg-body');
        if (body) body.innerHTML = '<p class="empty">This browser blocked document storage, so the file cannot be opened here.</p>';
      });
  }
  /**
   * Self-serve edition (plan 06-08): an investor subscribing from the portal goes through the guided subscription an
   * invitation gives (status step by exemption, subscription, agreement), for this offering only.
   */
  NS.actions['sub-start'] = (el) => {
    const inv = viewer();
    const o = W().offerings.find((x) => x.id === el.getAttribute('data-id'));
    if (!inv || !o || o.status !== 'Raising' || !NS.inviteFlow) return;
    const it = NS.inviteFlow.selfInvite(W(), inv, o, inv.onboarding.status === 'complete' ? { existing: true } : undefined);
    NS.app.save(true);
    NS.app.go('invite-' + it.token);
  };
  NS.actions['sub-doc'] = (el) => {
    const d = (W().docs || []).find((x) => x.id === el.getAttribute('data-id') && x.offeringDoc && !x.hidden);
    if (d) openUploaded(d);
  };
  NS.actions['up-download'] = (el) => {
    const doc = (W().docs || []).find((d) => d.id === el.getAttribute('data-id'));
    if (!doc) return;
    fileOf(doc).then(
      (got) => (got && got.blob ? U.download(doc.fileName, got.blob, { mime: doc.type || 'application/octet-stream' }) : U.toast(got && got.error ? got.error : NS.esign.lostText('this document’s file'))),
      () => U.toast('This browser blocked document storage, so the file cannot be opened here.')
    );
  };
  NS.actions['open-doc'] = (el) => {
    const v = vm();
    const doc = allDocs(v).find((d) => d.id === el.getAttribute('data-id'));
    if (!doc) return;
    if (doc.uploaded) return openUploaded(doc);
    U.dialog(
      `<div class="dlg-head"><div><h2>${h(doc.title)}</h2><p>${date(doc.date)} · ${doc.pages} page${doc.pages === 1 ? '' : 's'} · PDF</p></div>
        <div class="dlg-actions"><button class="btn btn-small" type="button" data-action="doc-download">${icon('download')}Download</button><button class="icon-btn" type="button" data-action="close-dialog" aria-label="Close">${icon('close')}</button></div></div>
      <div class="dlg-body">${NS.paper(doc, T(), v, W())}</div>`,
      'dlg-doc'
    );
  };
  NS.actions['doc-download'] = () => U.toast('Sample document. No file is attached in this demo portal.');

  /* ---------- Account ---------- */
  /**
   * The owners of a joint account, each by first and last name: as they gave them during onboarding (onboarding.js keeps
   * them on the record), or else as on the account's KYC record. The account title alone may shorten them ("Robert and
   * Ellen Marsh, JTWROS").
   */
  function jointOwners(inv) {
    if (inv.type !== 'joint') return [];
    const given = NS.names ? NS.names.holders(inv) : [];
    const kyc = ((inv.kyc && inv.kyc.owners) || []).map((o) => String((o && o.name) || '').trim()).filter(Boolean);
    return given.length > 1 ? given : kyc.length > 1 ? kyc : [];
  }
  /* ---------- The bank's returns, as the investor reads them (plan 16-10: AC-11, F-15) ---------- */
  const AR = () => NS.achRecord;
  /** While the bank has returned a payment to the account on file: the sentence that says so (the section's button fixes it). */
  function returnedHTML(inv) {
    if (!AR()) return '';
    const c = AR().checkOf(W(), inv, NS.dates.today());
    if (c.state !== 'returned') return '';
    return `<div class="iv-banner" role="status">${icon('alert')}<span>Your bank returned a payment on ${date(c.date)}. Update your bank account so it can be sent again.</span></div>`;
  }
  /* ---------- Two-step sign-in and the password, as the investor sets them (plan 15-09: SE-03, D-30, C-03, W-10) ---------- */
  // Served: the server's own state (GET /v1/auth/me) and routes; a change it asks the password again for opens 'Enter your
  // password again' first. The preview: an investor who chose a password at the login step, on this device only
  // (NS.signin.demo); a sample investor has no sign-in here, so nothing is offered. Never required in the preview.
  const AC = { me: null, loading: false, pw: false, busy: false };
  /** The co-investor of the account: the preview's choice, or a served part that carries the main investor's tax form as on file. */
  function coViewer() {
    if (!SELF()) return false; // the managed edition stays as it was
    if (S().co) return true;
    return SERVED() && (W().docs || []).some((d) => d && d.taxFormOnFile);
  }
  /** A document that is a signed tax form (a Tax document from a tax envelope), as investor-view.js names it. */
  function signedTaxDoc(d) {
    if (!d || !/^tax$/i.test(String(d.cat || '')) || !d.envelopeId) return false;
    const e = (W().envelopes || []).find((x) => x && x.id === d.envelopeId);
    return !e || e.kind === 'tax';
  }
  const demoOf = (inv) => (!SERVED() && NS.signin && inv && inv.demoAuth && inv.demoAuth.hash ? inv.demoAuth : null);
  /** { can, on, required } for the viewer: can is false where the investor has no sign-in to protect. */
  function twoStepOf(inv) {
    if (SERVED()) {
      const m = AC.me || (NS.session.me && NS.session.me()) || null;
      const p = m && m.person;
      if (!p || p.kind !== 'investor') return { can: false, on: false, required: false };
      return { can: true, on: !!m.twoStep, required: !!(m.firm && m.firm.investorTwoStep) };
    }
    const a = demoOf(inv);
    return a ? { can: true, on: !!a.key, required: false } : { can: false, on: false, required: false };
  }
  function signInRows(inv, row) {
    if (coViewer() && !SERVED()) return '';
    const st = twoStepOf(inv);
    // A sample investor in the preview has no sign-in on this device: the rows say so, with nothing to press (orchestrator, 15-09).
    if (!st.can && !SERVED() && NS.signin) return `${row('Two-step sign-in', 'Off')}${row('Password', '—')}`;
    if (!st.can) return '';
    const two = st.on
      ? st.required
        ? `On, required by ${h(T().shortName || T().name)}`
        : 'On <button class="link-btn" type="button" data-action="ts-off">Turn off</button>'
      : 'Off <button class="link-btn" type="button" data-action="ts-on">Turn on</button>';
    return `${row('Two-step sign-in', two)}${row('Password', '<button class="link-btn" type="button" data-action="pw-open" aria-expanded="' + (AC.pw ? 'true' : 'false') + '">Change password</button>')}`;
  }
  /** A sample investor in the self-serve preview: no sign-in on this device (and not the co-investor's view). */
  const sampleNoSignin = (inv) => !SERVED() && !!NS.signin && !coViewer() && !twoStepOf(inv).can;
  function passwordForm(inv) {
    if (!AC.pw || !twoStepOf(inv).can) return '';
    return `<form class="auth-form pw-form" data-form="pw-change" novalidate>
      <label class="field" for="pw-current"><span>Current password</span><input id="pw-current" type="password" autocomplete="current-password"></label>
      <label class="field" for="pw-new"><span>New password</span><input id="pw-new" type="password" autocomplete="new-password" aria-describedby="pw-hint"><span class="hint" id="pw-hint">At least 15 characters</span></label>
      <label class="field" for="pw-again"><span>Confirm new password</span><input id="pw-again" type="password" autocomplete="new-password"></label>
      <p class="field-error" id="pw-error" role="alert" hidden></p>
      <div class="ob-actions"><button class="btn" type="button" data-action="pw-cancel">Cancel</button><button class="btn btn-primary" type="submit"${AC.busy ? ' disabled' : ''}>Change password</button></div>
    </form>`;
  }
  /** Served: the person's sign-in state again (after a change). */
  function loadMe() {
    if (!SERVED() || AC.loading) return Promise.resolve();
    AC.loading = true;
    return NS.session.api('GET', '/v1/auth/me').then(
      (m) => {
        AC.loading = false;
        AC.me = m;
        if (NS.app.state.route === 'account' || NS.app.state.route === 'overview') NS.app.render();
      },
      () => {
        AC.loading = false;
      }
    );
  }
  /** A served call the server may ask the password again for: the password, then the same call once more. */
  async function withFresh(fn) {
    try {
      return await fn();
    } catch (e) {
      if (e.status === 401 && e.code === 'fresh' && (await NS.session.confirmPassword())) return fn();
      throw e;
    }
  }
  NS.actions['pw-open'] = () => {
    AC.pw = !AC.pw;
    NS.app.render();
    const f = document.getElementById('pw-current');
    if (f) f.focus();
  };
  NS.actions['pw-cancel'] = () => {
    AC.pw = false;
    NS.app.render();
  };
  NS.forms['pw-change'] = async (form) => {
    const inv = viewer();
    const err = (m) => {
      const n = document.getElementById('pw-error');
      if (!n) return U.toast(m);
      n.textContent = m;
      n.hidden = false;
    };
    const cur = form.querySelector('#pw-current').value;
    const next = form.querySelector('#pw-new').value;
    const again = form.querySelector('#pw-again').value;
    if (!cur || !next || !again) return err('Fill in every field.');
    if (next !== again) return err('The two passwords are not the same.');
    if (Array.from(String(next).normalize('NFKC')).length < 15) return err('Use at least 15 characters.');
    const common = NS.signin && NS.signin.common ? NS.signin.common.problem(next) : '';
    if (common) return err(common);
    AC.busy = true;
    try {
      if (SERVED()) await NS.session.api('POST', '/v1/auth/password', { current: cur, next });
      else await NS.signin.demo.changePassword(inv, cur, next);
    } catch (e) {
      AC.busy = false;
      return err(e.message);
    } finally {
      AC.busy = false;
    }
    AC.pw = false;
    NS.app.render();
    U.toast('Your new password is saved.');
  };
  NS.actions['ts-on'] = () => NS.investorTwoStep.start('account');
  NS.actions['ts-off'] = async () => {
    const inv = viewer();
    if (SERVED()) {
      try {
        await withFresh(() => NS.session.api('POST', '/v1/auth/two-step/off', {}));
      } catch (e) {
        return U.toast(e.message);
      }
      AC.me = null;
      return loadMe();
    }
    const a = demoOf(inv);
    if (!a) return;
    inv.demoAuth = Object.assign({}, a, { key: '', lastStep: -1, recovery: [] });
    NS.app.save(true);
    NS.app.render();
  };

  /* The set-up screen: the key to type into the authenticator app, the code, then the recovery codes shown once. */
  const TS = { back: '', key: '', codes: null, busy: false, loading: false, err: '' };
  NS.views['two-step'] = {
    standalone: true,
    title: 'Two-step sign-in',
    render() {
      const t = siFirm();
      const head = `<header class="pt-head"><div class="pt-head-in"><span class="pt-logo">${t ? B.lockup(t) : ''}</span></div></header>`;
      const out = `<p class="auth-links"><a class="link-btn" href="#${h(TS.back || 'account')}">Cancel</a></p>`;
      const demo = SERVED() ? '' : '<p class="meta">Demo: sign-in and two-step codes are checked on this device only.</p>';
      let inner;
      if (TS.codes) {
        inner = `<h1>Save your recovery codes</h1>${demo}
          <ul class="sg-codes" id="ts-codes">${TS.codes.map((c) => `<li>${h(c)}</li>`).join('')}</ul>
          <div class="ob-actions"><button class="btn" type="button" data-action="ts-copy">Copy</button><button class="btn btn-primary" type="button" data-action="ts-done">I have saved them</button></div>`;
      } else if (!TS.key) {
        inner = `<h1>Two-step sign-in</h1>${demo}${TS.err ? `<p class="field-error" role="alert">${h(TS.err)}</p>` : '<p class="cs-loading">Loading…</p>'}${out}`;
      } else {
        inner = `<form class="auth-form" data-form="ts-confirm" novalidate>
          <h1>Two-step sign-in</h1>${demo}
          <ol class="sg-steps">
            <li>1. Open your authenticator app.</li>
            <li>2. Add an account and type this key: <code class="sg-key" id="ts-key">${h(TS.key)}</code></li>
            <li>3. Enter the 6-digit code the app shows.</li>
          </ol>
          <label class="field" for="ts-code"><span>6-digit code</span><input id="ts-code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="7"></label>
          <p class="field-error" id="ts-error" role="alert" hidden></p>
          <button class="btn btn-primary btn-block" type="submit"${TS.busy ? ' disabled' : ''}>Turn on two-step sign-in</button>
          ${out}
        </form>`;
      }
      return `<div class="pt pt-auth">${head}<main class="pt-main" id="main" tabindex="-1"><div class="auth"><div class="auth-card">${inner}</div></div></main></div>`;
    },
    after() {
      if (TS.key || TS.codes || TS.loading || TS.err) return;
      TS.loading = true;
      const inv = W() ? viewer() : null;
      const go = SERVED() ? withFresh(() => NS.session.api('POST', '/v1/auth/two-step/start', {})) : NS.signin.demo.startSetup(inv);
      go.then(
        (r) => {
          TS.loading = false;
          TS.key = r.key;
          NS.app.render();
        },
        (e) => {
          TS.loading = false;
          TS.err = e.message;
          NS.app.render();
        }
      );
    }
  };
  NS.forms['ts-confirm'] = async () => {
    const code = String((document.getElementById('ts-code') || {}).value || '').replace(/\s+/g, '');
    const err = (m) => {
      const n = document.getElementById('ts-error');
      if (!n) return U.toast(m);
      n.textContent = m;
      n.hidden = false;
    };
    if (!code) return err('Fill in every field.');
    TS.busy = true;
    try {
      const r = SERVED() ? await NS.session.api('POST', '/v1/auth/two-step/confirm', { code }) : await NS.signin.demo.confirm(viewer(), code);
      TS.codes = r.recoveryCodes || [];
      TS.key = '';
    } catch (e) {
      TS.busy = false;
      if (e.code === 'start') {
        TS.key = '';
        TS.loading = false;
      }
      return err(e.message);
    }
    TS.busy = false;
    NS.app.render();
  };
  NS.actions['ts-copy'] = () => {
    const el = document.getElementById('ts-codes');
    if (el && TS.codes) U.copy(TS.codes.join('\n'), el);
  };
  NS.actions['ts-done'] = () => {
    const back = TS.back || 'account';
    Object.assign(TS, { back: '', key: '', codes: null, busy: false, loading: false, err: '' });
    AC.me = null;
    // Served with the workspace open: the session again (the server gave this page a new one), then the page it came from.
    if (SERVED() && W()) {
      NS.session.start().then(
        () => NS.app.setClient(NS.session.workspaceId(), back),
        () => NS.app.go('sign-in')
      );
      return;
    }
    NS.app.go(back);
  };
  NS.investorTwoStep = {
    /** Opens the set-up; back is the route to return to after the recovery codes. */
    start(back) {
      Object.assign(TS, { back: back || 'account', key: '', codes: null, busy: false, loading: false, err: '' });
      NS.app.go('two-step');
    }
  };

  /** The once-only offer on Home: after a sign-in without two-step, until the investor turns it on or says not now (this device). */
  const offerKey = (inv) => 'twostep-offer:' + inv.id;
  function offerHTML(inv) {
    if (!inv || coViewer()) return '';
    const st = twoStepOf(inv);
    if (!st.can || st.on) return '';
    if (!SERVED() && !signedHere[inv.id]) return '';
    let said = null;
    try {
      said = NS.store.get(offerKey(inv), null);
    } catch (e) {
      said = null;
    }
    if (said) return '';
    return `<div class="done-box ts-offer" role="region" aria-label="Two-step sign-in"><p class="lede">Protect your account with two-step sign-in.</p><div class="ob-actions"><button class="btn" type="button" data-action="ts-later">Not now</button><button class="btn btn-primary" type="button" data-action="ts-on">Turn on</button></div></div>`;
  }
  NS.actions['ts-later'] = () => {
    const inv = viewer();
    try {
      if (inv) NS.store.set(offerKey(inv), 'not-now');
    } catch (e) {
      /* a preference only */
    }
    NS.app.render();
  };
  NS.portalSignin = { offerHTML, loadMe };

  NS.views.account = {
    mode: 'portal',
    render() {
      const inv = viewer();
      if (!inv) return noAccount();
      const t = T();
      const bank = inv.payment && inv.payment.method === 'ach' ? inv.payment.bank : null;
      const wire = AR() && AR().wireDetails(inv) ? AR().wireMasked(inv) : null;
      const typeLabel = (NS.ENTITY_TYPES[inv.type] || {}).label || inv.type;
      const row = (k, v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`;
      const owners = jointOwners(inv);
      const heldAs = NS.names ? NS.names.tenancyLabel(inv) : '';
      // Plan 06-26: a tax-form request the firm sent, offered here as on Home
      const taxAsk = NS.inviteFlow.taxAsk ? NS.inviteFlow.taxAsk(inv) : '';
      const body = `${title('Account', `${h(inv.title)} · Account ${h(inv.id)}`)}
        <div class="cols">
          <section class="sec">${sec('Investor')}<dl class="terms">
            ${row('Account title', h(inv.title))}
            ${row('Investing as', h(typeLabel))}
            ${owners.length ? row('Account owners', owners.map((n) => h(n)).join('<br>')) : ''}
            ${heldAs ? row('Held as', h(heldAs)) : ''}
            ${row('Primary contact', h(inv.contact))}
            ${row('Email', h(inv.email))}
            ${row('Phone', h(inv.phone || '—'))}
            ${row('Mailing address', h(inv.address || '—'))}
          </dl><p class="meta">To change these details, contact ${h(t.support.team)} at ${h(t.support.phone || t.support.email)}.</p></section>

          <section class="sec">${sec('Distribution payments', '<button class="sec-link link-btn" type="button" data-action="update-bank">Update bank account</button>')}${returnedHTML(inv)}<dl class="terms">
            ${
              wire
                ? `${row('Method', 'International wire')}${row('Account', `ending ${h(wire.ending)}`)}${row('Bank', h([wire.bankName, wire.country].filter(Boolean).join(', ')))}${row('Account holder', h((inv.payment.wire && inv.payment.wire.beneficiary) || inv.title))}`
                : `${row('Method', bank ? 'Direct deposit (ACH)' : 'Check by mail')}
            ${bank ? row('Account', `${bank.type === 'savings' ? 'Savings' : 'Checking'} ending ${h(U.last4(bank.account))}`) : ''}
            ${bank ? row('Routing number', `ending ${h(U.last4(bank.routing))}`) : ''}
            ${bank ? row('Account holder', h(bank.holder || inv.title)) : row('Mailed to', h(inv.address || '—'))}`
            }
          </dl></section>
        </div>
        <div class="cols">
          <section class="sec">${sec('Tax and accreditation')}<dl class="terms">
            ${row('Tax form', coViewer() ? (NS.inviteFlow.taxOnFile(inv) ? 'Tax form on file' : 'Not provided') : `${!inv.taxForm ? 'Not provided' : NS.inviteFlow.taxOnFile(inv) ? `${h(inv.taxForm)} on file` : `${h(inv.taxForm)} not signed`}${taxAsk ? ` <a class="link-btn" href="${h(taxAsk)}">Complete your tax form</a>` : ''}`)}
            ${row('Taxpayer ID', inv.tinLast4 ? `ending ${h(inv.tinLast4)}` : 'Not provided')}
            ${row('Accreditation', (() => {
              const IVN = NS.integrations;
              if (IVN && IVN.active(W()) && (inv.verify || IVN.peek)) {
                const a = (IVN.peek ? IVN.peek(inv) : IVN.vOf(inv)).accreditation;
                if (a.status === 'verified' && IVN.selfCertified && IVN.selfCertified(a)) return `Self-certified on ${date(a.verifiedAt)} (accepted for Rule 506(b) offerings; Rule 506(c) offerings need a verification)`;
                if (a.status === 'verified') return `Verified by ${h(IVN.via(W(), a, 'accreditation') || 'a third party')} on ${date(a.verifiedAt)}${a.expiresAt ? `, ${a.expiresAt < NS.dates.today() ? 'expired' : 'valid until'} ${date(a.expiresAt)}` : ''}${a.expiresAt && a.expiresAt < NS.dates.today() ? ' <button class="link-btn" type="button" data-action="iv-start" data-kind="accreditation">Verify again</button>' : ''}`;
                return a.status === 'pending' || a.status === 'review' ? 'Verification under review' : 'Not verified <button class="link-btn" type="button" data-action="iv-start" data-kind="accreditation">Verify now</button>';
              }
              return inv.accreditation && inv.accreditation.basis ? 'Verified accredited investor' : 'Not provided';
            })())}
            ${inv.accreditation && inv.accreditation.date ? row('Verified', date(inv.accreditation.date)) : ''}
          </dl></section>
          <section class="sec">${sec('Sign-in and delivery')}<dl class="terms">
            ${row('Electronic delivery', inv.edelivery ? 'Consented. Documents are delivered to this portal.' : 'Paper delivery')}
            ${SELF() ? signInRows(inv, row) : row('Two-step verification', 'On')}
            ${row('Activated', inv.onboarding.completed ? date(inv.onboarding.completed) : '—')}
          </dl>${SELF() ? passwordForm(inv) : ''}${SELF() && sampleNoSignin(inv) ? `<p class="meta">${DEMO_SIGNIN}</p>` : ''}</section>
        </div>
        ${SELF() ? emailPrefsHTML(inv) : ''}
        ${appearanceHTML()}`;
      return shell(paged() ? NS.layout.renderPage('account', [{ area: 'content', html: body }]) : body, 'account');
    }
  };
  NS.views.account.after = () => {
    if (SERVED() && !AC.me) loadMe();
    if (AC.pw && NS.signin && NS.signin.common) NS.signin.common.load();
  };
  NS.actions['update-bank'] = () => NS.startOnboarding(viewer().id, 'bank');

  /* ---------- The investor's email choices (plan 13-08, EM-11, D-30) ---------- */
  // Self-serve only. Three optional kinds, each on until the investor turns it off (absent means on, so there is nothing to
  // set); the choice is kept on the investor (inv.emailPrefs) and the console's sends honour it (emails.js prefsAllow).
  const SELF = () => !!(NS.EDITION && NS.EDITION.diy);
  const EMAIL_PREFS = [
    ['documents', 'New documents'],
    ['quarterly', 'Quarterly reports'],
    ['offering', 'Invitations to new offerings']
  ];
  /*
   * With an integration server (decision during 13-08): the server keeps its own record of who stopped offering news and
   * this page cannot change it yet (no investor sign-in on the server until 15-17), so no switch is offered for it; the
   * email's own link is what the server honours. The other two are honoured by the console's own sends.
   */
  const OFFER_LINE = 'To stop invitations to new offerings, use the link at the bottom of any such email.';
  function serverOn() {
    try {
      return !!(NS.integrations && NS.integrations.serverUrl && NS.integrations.serverUrl(W()));
    } catch (e) {
      return false;
    }
  }
  function emailPrefsHTML(inv) {
    const p = inv.emailPrefs && typeof inv.emailPrefs === 'object' ? inv.emailPrefs : {};
    const server = serverOn();
    return `<section class="sec settings-sec">
          ${sec('Email')}
          <fieldset class="choice settings-choice">
            <legend class="sr-only">Email</legend>
            ${EMAIL_PREFS.filter(([k]) => !(server && k === 'offering')).map(([k, label]) => `<label class="choice-row" for="ep-${k}" style="min-height:44px;align-items:center"><input id="ep-${k}" type="checkbox" role="switch" data-change="email-pref" data-k="${k}"${p[k] === false ? '' : ' checked'}><span><strong>${label}</strong></span></label>`).join('')}
          </fieldset>
          ${server ? `<p class="meta">${OFFER_LINE}</p>` : ''}
          <p class="meta">Notices you must receive, such as capital calls and tax documents, are always emailed.</p>
        </section>`;
  }
  NS.changes['email-pref'] = (el) => {
    const inv = viewer();
    const k = el.getAttribute('data-k');
    if (!inv || !EMAIL_PREFS.some((x) => x[0] === k) || (k === 'offering' && serverOn())) return;
    if (!inv.emailPrefs || typeof inv.emailPrefs !== 'object') inv.emailPrefs = {};
    inv.emailPrefs[k] = !!el.checked;
    NS.app.save(true);
    NS.app.render();
    const again = document.getElementById(`ep-${k}`);
    if (again) again.focus();
  };

  /* ---------- Settings ---------- */
  // Route is #preferences: the bare name "settings" is reserved by the host's artifact viewer.
  const THEMES = [
    ['light', 'Light', 'White background'],
    ['dark', 'Dark', 'Dark background, easier on the eyes in low light'],
    ['system', 'Match this device', 'Switches automatically with your device’s light or dark setting']
  ];
  function appearanceHTML() {
    const current = NS.store.get('appearance', null) || T().appearance || 'light';
    return `<section class="sec settings-sec">
          ${sec('Appearance')}
          <fieldset class="choice settings-choice">
            <legend class="sr-only">Appearance</legend>
            ${THEMES.map(([v, label, sub]) => `<label class="choice-row"><input type="radio" name="appearance" value="${v}" data-change="appearance-pref"${current === v ? ' checked' : ''}><span><strong>${label}</strong><span class="hint">${sub}</span></span></label>`).join('')}
          </fieldset>
          <p class="meta">Saved in this browser.</p>
        </section>`;
  }
  /* ---------- Security (plan 15-10, SE-12, C-12, SE-14) ---------- */
  // The investors' page, built from assets/js/security-facts.js (loaded by diy.html and portal.html only, so the managed
  // edition has neither the page nor its footer link): the firm's name only, the claims for both audiences, the records
  // investors care about, and the firm's own support address for reports. No platform name.
  if (NS.securityFacts) {
    NS.views.security = {
      mode: 'portal',
      render() {
        const F = NS.securityFacts;
        const t = T();
        const short = t.shortName || t.name;
        const email = (t.support || {}).email || '';
        const claims = F.CLAIMS.filter((c) => c.audience === 'both')
          .map((c) => `<li>${h(c.text)}</li>`)
          .join('');
        const row = (k, v) => `<div><dt>${h(k)}</dt><dd>${h(v)}</dd></div>`;
        const kept = F.RETENTION.filter((r) => r.investor)
          .map((r) => row(r.record, `${r.kept}. ${r.then.replace(/\.$/, '')}.`))
          .join('');
        const report = email ? `To report a security problem, contact <a href="mailto:${h(email)}">${h(email)}</a>.` : `To report a security problem, contact ${h(t.name)}${endDot(t.name)}`;
        return shell(
          `${title(`How ${h(short)} protects your account`)}
          <div class="sec-page">
            <section class="sec">${sec('What we do')}<ul class="sec-claims">${claims}</ul></section>
            <section class="sec">${sec('How long records are kept')}<dl class="terms">${kept}</dl></section>
            <section class="sec">${sec('Report a security problem')}<p>${report}</p></section>
          </div>`,
          ''
        );
      }
    };
  }

  NS.views.preferences = {
    mode: 'portal',
    render() {
      return shell(`${title('Settings', 'Preferences for this device')}${appearanceHTML()}`, 'account');
    }
  };
  NS.changes['appearance-pref'] = (el) => {
    if (!el.checked) return;
    NS.app.setAppearance(el.value);
    NS.app.render();
    const again = document.querySelector(`input[name="appearance"][value="${el.value}"]`);
    if (again) again.focus();
    U.toast(`Appearance set to ${el.value === 'system' ? 'match this device' : el.value}`);
  };

  /* ---------- Sign-in (plan 15-09: SE-03, SE-04, SE-13, W-08) ---------- */
  // On a page the integration server serves the password (and the code, or the set-up the firm requires) is checked by the
  // server, through signin.js's investor screens; the page shows the firm from GET /v1/workspace/brand before anyone signs
  // in. In the preview an investor who chose a password at the login step is checked on this device (NS.signin.demo); a
  // sample investor signs in with any password, and the page says so. Nothing is ever prefilled in the password.
  const SERVED = () => !!(NS.session && NS.session.on);
  const DEMO_SIGNIN = 'Demo: sample investors sign in with any password here; a live portal checks it on its server.';
  // An investor who chose a password on this device: the sign-in and code screens say where it is checked (plan 15-11).
  const DEMO_DEVICE = 'Demo: sign-in and two-step codes are checked on this device only.';
  const SI = { tenant: '', brand: null, brandFor: '', loading: false, code: '', busy: false, leaving: false };
  /** The firm this sign-in page is for: the page's ?tenant=, else the workspace last shown. */
  function siTenant() {
    let q = '';
    try {
      q = new URLSearchParams(location.search).get('tenant') || '';
    } catch (e) {
      q = '';
    }
    return q || SI.tenant || (W() ? W().tenant.id : '') || '';
  }
  /** The firm as the sign-in page shows it: the workspace in memory, else the brand the server gave. */
  function siFirm() {
    if (W()) return W().tenant;
    if (!SI.brand) return null;
    // Plan 19-12 (BR-19): every key the brand endpoint returns (type pair, corners, header colour, appearance, tagline,
    // disclosure, theme, the published sign-in page) over the template; home is the template's (the sign-in picture comes
    // from the public picture line, never from home.hero).
    const b = SI.brand;
    const T0 = NS.TENANT_TEMPLATE;
    const pub = b.pages && b.pages.published && typeof b.pages.published === 'object' ? b.pages.published : {};
    return Object.assign({}, T0, b, {
      signin: Object.assign({}, T0.signin, b.signin),
      support: Object.assign({}, b.support),
      pages: Object.assign({}, T0.pages, { published: Object.assign({}, pub) }),
      home: Object.assign({}, T0.home)
    });
  }
  NS.signinFirm = siFirm; // plan 19-12: signin.js's investor screens take the same firm's look before anyone signs in
  /**
   * Plan 19-12 (BR-02, BR-19, 19-UI-SPEC §7 sign-in row), self-serve: the sign-in look of firm t. place: the picture left,
   * right or above (the published signin page's form variant, else left); surface: the form on paper or a plate (else A
   * paper, B plate); nav: the header colour (lookOf). The picture: tenant.signin.picture, else the Home cover (the
   * published home's first Hero picture, else today's home.hero); served, the public picture line names it.
   */
  function siLook(t) {
    const k = B.lookOf ? B.lookOf(t || {}) : { direction: 'b', nav: 'graphite' };
    // 19-49: the document blocks.js draws (the draft in the page creator's preview and canvas, else the published one)
    const pub = t && NS.blocks && typeof NS.blocks.doc === 'function' ? NS.blocks.doc('signin', { t }) : t && t.pages && t.pages.published && t.pages.published.signin;
    const area = pub && Array.isArray(pub.blocks) ? pub.blocks.find((b) => b && b.type === 'fixed' && b.area === 'form') : null;
    const v = area && typeof area.variant === 'string' ? area.variant.split('-') : [];
    const place = ['left', 'right', 'above'].indexOf(v[0]) >= 0 ? v[0] : 'left';
    // 19-44: the published sign-in page's form variant, else 'paper' for every layout (no longer the direction's)
    const surface = ['paper', 'plate'].indexOf(v[1]) >= 0 ? v[1] : 'paper';
    // 19-49: set when the sponsor published one of FIXED_VARIANTS' values (the root then takes si-v, which the ten layouts
    // draw); none published leaves each layout's own sign-in as it was
    const list = (NS.pageSchema && NS.pageSchema.FIXED_VARIANTS && NS.pageSchema.FIXED_VARIANTS.signin && NS.pageSchema.FIXED_VARIANTS.signin.form) || [];
    const set = !!area && list.indexOf(area.variant) >= 0;
    return { k, place, surface, set };
  }
  /**
   * 19-49: the published sign-in form variant for signin.js's investor screens (reset, choose a new password, two-step,
   * invitation): { cls: the root's classes, art: the sign-in picture's HTML or '' }; null when no variant is published.
   */
  NS.signinVariant = function (t) {
    const L = t ? siLook(t) : null;
    if (!L || !L.set) return null;
    const served = SERVED();
    const none = served && SI.brand && SI.brand.signin && SI.brand.signin.hasPicture === false;
    return { cls: ` si-v si-${L.place} si-on-${L.surface}`, art: none ? '' : siPicture(t, served) };
  };
  /** The sign-in picture's id in the workspace in memory (see siLook), '' when none. */
  function siPictureId(t) {
    const si = t.signin || {};
    if (typeof si.picture === 'string' && si.picture) return si.picture;
    const home = t.pages && t.pages.published && t.pages.published.home;
    if (home && typeof home === 'object') {
      const hero = Array.isArray(home.blocks) ? home.blocks.find((b) => b && b.type === 'hero') : null;
      const p = hero && Array.isArray(hero.pictures) ? hero.pictures[0] : '';
      return typeof p === 'string' ? p : (p && p.id) || '';
    }
    return (t.home || {}).hero ? 'hero' : '';
  }
  /** The picture's HTML: served, the public line (alt from the brand endpoint); in the workspace, NS.pictures.img. */
  function siPicture(t, served) {
    if (served) {
      const id = siTenant();
      const alt = (SI.brand && SI.brand.signin && SI.brand.signin.pictureAlt) || '';
      return id ? `<img class="si-img" src="/v1/workspace/brand/picture?workspace=${encodeURIComponent(id)}" alt="${h(alt)}">` : '';
    }
    const id = siPictureId(t);
    if (!id) return '';
    if (id === 'hero') {
      const art = B.safeImage((t.home || {}).hero);
      return art ? `<img class="si-img" data-pic="hero" src="${art}" alt="">` : '';
    }
    return NS.pictures && NS.pictures.img ? NS.pictures.img(id, { eager: true, sizes: '(max-width: 900px) 100vw, 60vw' }).replace('<img ', '<img class="si-img" ') : '';
  }
  /** Served, no workspace: the disclosure and the legal line of the firm the server named (the signed-in footer's lines). */
  function siFoot(t) {
    return `<footer class="pt-foot ip-foot si-foot"><div class="ip-foot-in">
      ${t.disclaimer ? `<p class="ip-foot-disc">${h(t.disclaimer)}</p>` : ''}
      ${t.legalName ? `<p class="pt-foot-legal ip-foot-legal">© ${new Date().getFullYear()} ${h(t.legalName)}</p>` : ''}
    </div></footer>`;
  }
  function siError(msg) {
    const n = document.getElementById('si-error');
    if (!n) return U.toast(msg);
    n.textContent = msg;
    n.hidden = false;
  }
  /** Signed in here (the preview's demo, this tab only): the once-only two-step offer reads it. */
  const signedHere = {};
  /** The managed edition's sign-in page, as it was (plan 15-09 changes the self-serve edition only; index.html stays the same). */
  function managedSignIn() {
    const t = T();
    const inv = viewer();
    const pending = W().investors.find((x) => x.onboarding.status !== 'complete');
    const art = B.safeImage((t.home || {}).hero);
    return `<div class="pt pt-auth">
        <header class="pt-head"><div class="pt-head-in"><span class="pt-logo">${B.lockup(t)}</span>${askEntry(t)}</div></header>
        <main class="pt-main" id="main" tabindex="-1"><div class="auth has-art">
          <div class="auth-card">
          <form class="auth-form" data-form="sign-in" novalidate>
            <h1>${h(t.signin.headline || t.portalName)}</h1>
            <p class="lede">${h(t.signin.sub)}</p>
            <label class="field" for="si-email"><span>Email</span><input id="si-email" name="email" type="email" autocomplete="username" value="${inv ? h(inv.email) : ''}"></label>
            <label class="field" for="si-pass"><span>Password</span><input id="si-pass" name="password" type="password" autocomplete="current-password" value="sample-password"></label>
            <p class="field-error" id="si-error" hidden>Enter your email address and password.</p>
            <button class="btn btn-primary btn-block" type="submit">Sign in</button>
            <div class="auth-links"><button class="link-btn" type="button" data-action="forgot">Forgot your password?</button>${
              pending ? `<button class="link-btn" type="button" data-action="activate" data-id="${h(pending.id)}">First time here? Activate your account</button>` : ''
            }</div>
          </form>
          <aside class="auth-help"><h2>Need help signing in?</h2>${[t.support.team, t.support.phone, t.support.email, t.support.hours].filter(Boolean).map((x) => `<p>${h(x)}</p>`).join('')}</aside>
          </div>
          <div class="auth-art" aria-hidden="true">${art ? `<img src="${art}" alt="">` : '<canvas class="auth-engrave" aria-hidden="true"></canvas>'}</div>
        </div></main>
        ${footer()}
      </div>`;
  }
  NS.views['sign-in'] = {
    mode: 'portal',
    // Served: the page opens before any session (signin.js lets a standalone page through), with no workspace in memory.
    standalone: SERVED(),
    title: 'Sign in',
    render() {
      if (!SELF()) return managedSignIn();
      const t = siFirm();
      const served = SERVED();
      const inv = !served && W() ? viewer() : null;
      const pending = !served && W() ? W().investors.find((x) => x.onboarding.status !== 'complete') : null;
      const demo = served ? '' : `<p class="meta si-demo">${inv && inv.demoAuth && inv.demoAuth.hash ? DEMO_DEVICE : DEMO_SIGNIN}</p>`;
      const sup = t ? t.support || {} : {};
      // Plan 19-12: the firm's look (body classes, header colour, picture place and form surface).
      if (t && NS.frame && NS.frame.applyBody) NS.frame.applyBody(t);
      const L = t ? siLook(t) : null;
      const root = L ? ` ip-si si-${L.place} si-on-${L.surface}${L.set ? ' si-v' : ''}` : '';
      const logo = t ? B.lockup(t, { dark: !!L && L.k.nav !== 'light' }) : '';
      const foot = W() ? footer() : t ? siFoot(t) : '';
      if (SI.code && !served) {
        // 19-49: a published variant draws the picture here as on the sign-in page
        const cpic = L && L.set ? siPicture(t, served) : '';
        const calt = /\salt="[^"]+"/.test(cpic);
        return `<div class="pt pt-auth${root}">
        <header class="pt-head"><div class="pt-head-in"><span class="pt-logo">${logo}</span></div></header>
        <main class="pt-main" id="main" tabindex="-1"><div class="auth${cpic ? ' has-art' : ''}"><div class="auth-card">
          <form class="auth-form" data-form="si-code" novalidate>
            <h1>Two-step sign-in</h1>
            <p class="lede">Enter the 6-digit code from your authenticator app.</p>
            <p class="meta si-demo">${DEMO_DEVICE}</p>
            <label class="field" for="si-code"><span>6-digit code</span><input id="si-code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="7"></label>
            <p class="field-error" id="si-error" role="alert" hidden></p>
            <button class="btn btn-primary btn-block" type="submit">Sign in</button>
            <div class="auth-links"><button class="link-btn" type="button" data-action="si-restart">Back to sign-in</button></div>
          </form></div>${cpic ? `<div class="auth-art"${calt ? '' : ' aria-hidden="true"'}>${cpic}</div>` : ''}</div></main>
        ${W() ? footer() : ''}
      </div>`;
      }
      const pic = t ? siPicture(t, served) : '';
      const alt = /\salt="[^"]+"/.test(pic);
      const help = [sup.team, sup.phone, sup.email, sup.hours].filter(Boolean).map((x) => `<p${x === sup.email ? ' class="si-mail"' : ''}>${h(x)}</p>`).join('');
      return `<div class="pt pt-auth${root}">
        <header class="pt-head"><div class="pt-head-in"><span class="pt-logo">${logo}</span>${t ? askEntry(t) : ''}</div></header>
        <main class="pt-main" id="main" tabindex="-1"><div class="auth has-art">
          <div class="auth-card">
          <form class="auth-form" data-form="sign-in" novalidate>
            <h1>${t ? h(t.signin.headline || t.portalName) : ''}</h1>
            ${t && t.signin.sub ? `<p class="lede">${h(t.signin.sub)}</p>` : ''}
            ${demo}
            <label class="field" for="si-email"><span>Email</span><input id="si-email" name="email" type="email" autocomplete="username" value="${inv ? h(inv.email) : ''}"></label>
            <label class="field" for="si-pass"><span>Password</span><input id="si-pass" name="password" type="password" autocomplete="current-password"></label>
            <p class="field-error" id="si-error" role="alert" hidden>Enter your email address and password.</p>
            <button class="btn btn-primary btn-block" type="submit"${SI.busy || SI.leaving ? ' disabled' : ''}>Sign in</button>
            <div class="auth-links"><button class="link-btn" type="button" data-action="forgot">Forgot your password?</button>${
              pending ? `<button class="link-btn" type="button" data-action="activate" data-id="${h(pending.id)}">First time here? Activate your account</button>` : ''
            }</div>
          </form>
          <aside class="auth-help"><h2>Need help signing in?</h2>${help}</aside>
          </div>
          <div class="auth-art"${alt ? '' : ' aria-hidden="true"'}>${pic || '<canvas class="auth-engrave" aria-hidden="true"></canvas>'}</div>
        </div></main>
        ${foot}
      </div>`;
    },
    after() {
      // Decoration only: the engraved ground is drawn once the page is in place (engrave.js).
      const c = document.querySelector('.auth-engrave');
      const t = siFirm();
      if (c && NS.engrave && t) NS.engrave(c, t.id || t.name);
      // Plan 19-12: the workspace's picture gets its source (pictures.js); a picture that cannot be read leaves the ground.
      if (SELF()) siArt(document.querySelector('.pt-auth .auth-art'), t);
      if (!SERVED()) return;
      // 'Sign out' links here: a session still open ends first, and the workspace leaves memory.
      if (NS.session.person() && !SI.leaving) {
        SI.tenant = siTenant();
        SI.leaving = true; // the form waits until the session has ended
        const btn = document.querySelector('form[data-form="sign-in"] button[type=submit]');
        if (btn) btn.disabled = true;
        NS.session
          .api('POST', '/v1/auth/signout', {})
          .catch(() => {})
          .then(() => NS.session.start())
          .catch(() => {})
          .then(() => {
            SI.leaving = false;
            AC.me = null;
            NS.app.setClient(null, 'sign-in');
          });
        return;
      }
      const id = siTenant();
      if (!W() && SI.brand && SI.brandFor === id) B.apply(siFirm());
      siBrand('sign-in');
    }
  };
  /**
   * Served, no workspace: the firm's brand (GET /v1/workspace/brand), asked once per firm; the page is drawn again when it
   * arrives if the route is still `route` (19-49: signin.js's screens ask too, so an emailed link opened fresh, such as
   * "Choose a new password", takes the firm's look and its published sign-in variant).
   */
  function siBrand(route) {
    const id = siTenant();
    if (!id || SI.loading || SI.brandFor === id) return; // asked once per firm (an answer or a refusal)
    SI.loading = true;
    NS.session.api('GET', '/v1/workspace/brand?workspace=' + encodeURIComponent(id)).then(
      (b) => {
        SI.loading = false;
        SI.brand = b;
        SI.brandFor = id;
        SI.tenant = id;
        const t = siFirm();
        if (t && !W()) B.apply(t);
        if (NS.app.state.route === route) NS.app.render();
      },
      () => {
        SI.loading = false;
        SI.brandFor = id;
      }
    );
  }
  /**
   * The sign-in picture in place (art: its .auth-art): the preview's picture gets its source (pictures.js); a picture that
   * cannot be read leaves the engraved ground. 19-49: also run by signin.js's screens drawing a published variant
   * (NS.signinArt), where a picture with no source left is the ground too.
   */
  function siArt(art, t) {
    const img = art ? art.querySelector('img.si-img') : null;
    if (!img) return;
    const ground = () => {
      art.innerHTML = '<canvas class="auth-engrave" aria-hidden="true"></canvas>';
      art.setAttribute('aria-hidden', 'true');
      const cv = art.querySelector('canvas');
      if (cv && NS.engrave && t) NS.engrave(cv, t.id || t.name);
    };
    img.addEventListener('error', ground);
    if (img.hasAttribute('data-pic') && !img.getAttribute('src') && NS.pictures && NS.pictures.hydrate)
      NS.pictures.hydrate(art).then(() => {
        if (art.isConnected && !img.getAttribute('src') && img.getAttribute('data-pic') !== 'hero') ground();
      });
  }
  NS.signinArt = (art) => siArt(art, siFirm());
  NS.signinBrand = () => {
    if (SERVED() && !W()) siBrand(NS.app.state.route);
  };
  /** Served: the server checks the password; then the code, the set-up the firm requires, or the investor's own portal. */
  async function servedSignIn(email, password) {
    const ws = siTenant();
    SI.busy = true;
    let r = null;
    try {
      r = await NS.session.api('POST', '/v1/auth/signin', ws ? { email, password, workspace: ws } : { email, password });
    } catch (e) {
      SI.busy = false;
      const b = document.querySelector('form[data-form="sign-in"] button[type=submit]');
      if (b) b.disabled = false;
      return siError(e.message);
    }
    SI.busy = false;
    const s = await NS.session.start();
    NS.app.state.role = NS.session.role();
    const stage = s.stage || r.stage;
    if (stage === 'code') return NS.signin.code('investor');
    if (stage === 'setup') return NS.signin.setup('investor');
    if (s.ws) NS.app.setClient(NS.session.workspaceId(), 'overview');
    else NS.app.render();
  }
  /** The preview: an investor with a sign-in on this device is checked here; a sample investor gets in with any password. */
  async function previewSignIn(email, password) {
    const inv = W().investors.find((x) => String(x.email || '').toLowerCase() === email.toLowerCase());
    if (inv && inv.demoAuth && inv.demoAuth.hash && NS.signin) {
      try {
        await NS.signin.demo.signIn(inv, password);
      } catch (e) {
        return siError(e.message);
      }
      if (inv.demoAuth.key) {
        SI.code = inv.id;
        NS.app.render();
        const c = document.getElementById('si-code');
        if (c) c.focus();
        return;
      }
    }
    enterPortal(inv);
  }
  function enterPortal(inv) {
    S().co = false;
    if (inv) {
      S().viewer = inv.id;
      signedHere[inv.id] = true;
    }
    if (inv && inv.onboarding.status !== 'complete') NS.startOnboarding(inv.id);
    else NS.app.go('overview');
  }
  NS.forms['sign-in'] = (f) => {
    if (!SELF()) {
      const ok = f.email.value.trim() && f.password.value;
      document.getElementById('si-error').hidden = !!ok;
      if (!ok) return;
      const inv = W().investors.find((x) => x.email.toLowerCase() === f.email.value.trim().toLowerCase());
      if (inv) S().viewer = inv.id;
      if (inv && inv.onboarding.status !== 'complete') NS.startOnboarding(inv.id);
      else NS.app.go('overview');
      return;
    }
    const email = f.email.value.trim();
    const password = f.password.value;
    const ok = email && password;
    document.getElementById('si-error').hidden = !!ok;
    if (!ok) return siError('Enter your email address and password.');
    if (SERVED()) return SI.leaving ? null : servedSignIn(email, password);
    return previewSignIn(email, password);
  };
  NS.forms['si-code'] = async () => {
    const inv = W() && W().investors.find((x) => x.id === SI.code);
    const code = String((document.getElementById('si-code') || {}).value || '').replace(/\s+/g, '');
    if (!inv || !code) return siError('Fill in every field.');
    try {
      await NS.signin.demo.check(inv, code);
    } catch (e) {
      return siError(e.message);
    }
    SI.code = '';
    enterPortal(inv);
  };
  NS.actions['si-restart'] = () => {
    SI.code = '';
    NS.app.render();
  };
  // Served: the firm's own request page (signin.js, investor audience). The preview keeps 13-08's sentence (no email is sent).
  NS.actions.forgot = () => {
    if (SERVED() && NS.signin) {
      SI.tenant = siTenant();
      if (SI.tenant) NS.app.state.clientId = SI.tenant; // the request names the firm (signin.js reset-request)
      NS.signin.code('investor'); // sets the investor audience; the next line replaces the route at once
      NS.app.go('reset');
      return;
    }
    U.toast(SELF() ? `Password reset email ${NS.emails ? NS.emails.SIMULATED : '(simulated in this demo)'}. If you cannot sign in, contact ${T().support.team || T().name}${endDot(T().support.team || T().name)}` : 'A password reset link would be emailed to the address on file.');
  };
  NS.actions.activate = (el) => NS.startOnboarding(el.getAttribute('data-id'));

  /* ---------- Stop invitations to new offerings (plan 13-08, EM-11, C-02 "To be confirmed with counsel") ---------- */
  /*
   * The page an unsubscribe link opens: <the firm's portal page>?server=<its integration server>#unsubscribe-<token>
   * (server/lib/messages.mjs). Self-serve only, on any device, no portal data needed. The link's ?server= address must
   * pass app.js's test (state.remote), or nothing is fetched. The firm's name comes from the server (the name inside the
   * signed token); the one button posts {} to <server>/unsubscribe/<token>, which answers the same for every token.
   */
  if (SELF()) {
    const UV = { token: null, firm: '', load: '', busy: false, done: false, msg: '' };
    const TOKEN = /^[A-Za-z0-9_-]{1,800}\.[A-Za-z0-9_-]{1,100}$/;
    const usable = (param) => {
      const r = S().remote;
      return !!r && !r.refused && !!r.server && TOKEN.test(String(param || ''));
    };
    const portalHome = () => {
      try {
        const u = new URL(location.href);
        u.searchParams.delete('server');
        u.hash = 'sign-in';
        return u.toString();
      } catch (e) {
        return '#sign-in';
      }
    };
    const page = (firm, inner) =>
      `<div class="pt pt-auth txl"><header class="pt-head"><div class="pt-head-in"><span class="pt-logo">${h(firm || '')}</span></div></header><main class="pt-main" id="main" tabindex="-1"><div class="pt-wrap ivf-msg">${inner}<p class="txl-way"><a class="txl-out" href="${h(portalHome())}">Go to the investor portal</a></p></div></main></div>`;
    const call = async (method) => {
      const headers = { Accept: 'application/json' };
      if (method === 'POST') headers['Content-Type'] = 'application/json';
      const res = await fetch(`${S().remote.server}/unsubscribe/${encodeURIComponent(UV.token)}`, { method, headers, body: method === 'POST' ? '{}' : undefined });
      if (!res.ok) throw new Error(String(res.status));
      return res.json();
    };
    NS.views.unsubscribe = {
      standalone: true,
      edition: 'diy',
      title: 'Invitations to new offerings',
      render(param) {
        if (UV.token !== param) Object.assign(UV, { token: param, firm: '', load: '', busy: false, done: false, msg: '' });
        if (!usable(param)) return page('', `<h1>This link works only from the email you received.</h1>`);
        if (UV.done) return page(UV.firm, `<h1>Invitations to new offerings</h1><p class="lede" role="status">Done. Invitations to new offerings will no longer be emailed to you.</p>`);
        return page(
          UV.firm,
          `<h1>Invitations to new offerings</h1><div class="ob-actions"><button class="btn btn-primary" type="button" data-action="unsub-stop"${UV.busy ? ' disabled' : ''}>Stop invitations to new offerings</button></div>${UV.msg ? `<p class="field-error" role="alert">${h(UV.msg)}</p>` : ''}`
        );
      },
      after(param) {
        if (!usable(param) || UV.load) return;
        UV.load = 'loading';
        const token = UV.token;
        call('GET').then(
          (r) => {
            if (UV.token !== token) return;
            UV.firm = String((r && r.firm) || '');
            UV.load = 'ready';
            NS.app.render();
          },
          () => {
            if (UV.token === token) UV.load = 'failed';
          }
        );
      }
    };
    NS.actions['unsub-stop'] = async () => {
      if (UV.busy || UV.done || !usable(UV.token)) return;
      UV.busy = true;
      UV.msg = '';
      NS.app.render();
      try {
        await call('POST');
        UV.done = true;
      } catch (e) {
        UV.msg = 'The integration server could not be reached.';
      }
      UV.busy = false;
      NS.app.render();
    };
  }
})(window.CVPortal);
