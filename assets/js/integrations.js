/*
 * Automated investor verification (DIY edition): identity (KYC), sanctions
 * and PEP screening (AML) and accredited investor verification, run through
 * whatever third-party services the sponsor plugs in, with automatic approval
 * when every check passes and a review queue when one does not.
 *
 * The portal does not pick or recommend verification vendors. A sponsor plugs
 * in connections, any number per check:
 *   builtin  sandbox (simulated), upload for team review, screening by the
 *            team, self-certification (Rule 506(b) only) and the free U.S.
 *            Treasury sanctions lists (screened on the integration server)
 *   server   a connector on the sponsor's integration server (server/), which
 *            holds the provider's keys, starts each check and receives results
 *   link     a hosted link from the provider, filled in for each investor
 * Identity and accreditation: investors choose when more than one connection
 * is on. Screening: every connection runs, and any potential match holds the
 * investor for review.
 *
 * The browser never holds provider secrets. Results are also written to
 * inv.kyc in the shape the AML/KYC page and the audit schedules already use
 * (operations.js), so both editions read them.
 */
(function (NS) {
  'use strict';
  const E = NS.EDITION;
  const U = NS.ui;
  const { h, icon, date } = U;
  const S = () => NS.state;
  const W = () => NS.state.ws;
  const today = () => NS.dates.today();
  const nowIso = () => new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
  const addDays = (s, n) => new Date(Date.parse(s + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
  /** A whole number of days within bounds (approval rules come from a form). */
  const days = (n, d, min, max) => Math.min(max || 365, Math.max(min || 1, Math.round(Number(n)) || d));
  const RULE_DAYS = { validDays: [30, 365, 90], rescreenDays: [1, 365, 30] };
  const ruleDays = (r, k) => days(r[k], RULE_DAYS[k][2], RULE_DAYS[k][0], RULE_DAYS[k][1]);
  const SYSTEM = 'Portal (automatic)';

  /* ---------- Checks and built-in connections (no vendors, no secrets) ---------- */
  const CHECKS = ['identity', 'aml', 'accreditation'];
  const KINDS = { identity: 'Identity verification', aml: 'Sanctions and PEP screening', accreditation: 'Accredited investor verification' };
  const SHORT = { identity: 'Identity', aml: 'Screening', accreditation: 'Accreditation' };
  const HOW = { builtin: 'Built in', server: 'Integration server', link: 'Hosted link' };
  const BUILTINS = [
    { id: 'sandbox', name: 'Sandbox', checks: ['identity', 'aml', 'accreditation'], how: 'Simulated results so you can try the whole flow. A name containing “Test Match” returns a potential screening match. Turn it off before inviting real investors.' },
    { id: 'manual', name: 'Upload for your team to review', checks: ['identity', 'accreditation'], how: 'Investors upload an ID or a verification letter; your team records the result on the AML/KYC page.' },
    { id: 'team', name: 'Screening by your team', checks: ['aml'], how: 'Your team screens each investor with the tools it already uses and records the result on the AML/KYC page.' },
    { id: 'self', name: 'Self-certification (Rule 506(b) only)', checks: ['accreditation'], how: 'Investors attest to their accredited status. Not enough for Rule 506(c) offerings, which need reasonable steps to verify.' },
    { id: 'ofac', name: 'U.S. sanctions lists from the Treasury (free)', checks: ['aml'], how: 'Your integration server downloads the U.S. Treasury OFAC sanctions lists and matches names. U.S. sanctions only: no politically exposed persons or adverse media.' }
  ];
  const BUILTIN = BUILTINS.reduce((a, b) => ((a[b.id] = b), a), {});
  /** Earlier settings named one provider per check; built-in ones map across, anything else starts in the sandbox. */
  const LEGACY = { identity: { sandbox: 'sandbox', manual: 'manual' }, aml: { sandbox: 'sandbox', bundled: 'sandbox', manual: 'team', ofac: 'ofac' }, accreditation: { sandbox: 'sandbox', letter: 'manual', self: 'self' } };
  const legacyId = (kind, p) => (LEGACY[kind] || {})[p] || 'sandbox';
  /** A result from a provider the portal no longer names keeps a neutral label (never relabelled as the sandbox). */
  const PREVIOUS = 'Previous provider';
  /** Result buttons the team uses on the AML/KYC page for checks waiting on a person. */
  const RECORD = {
    identity: [['passed', 'Passed'], ['review', 'Needs review'], ['failed', 'Failed']],
    aml: [['clear', 'Clear'], ['potential_match', 'Potential match']],
    accreditation: [['verified', 'Verified'], ['review', 'Needs review'], ['rejected', 'Not verified']]
  };

  /* ---------- Settings ---------- */
  const fill = (o, d) => {
    Object.keys(d).forEach((k) => {
      if (o[k] === undefined || o[k] === null) o[k] = d[k];
    });
    return o;
  };
  function migrate(old) {
    const use = {};
    CHECKS.forEach((k) => (use[k] = [legacyId(k, old[k] && old[k].provider)]));
    return { connections: [], use, server: Object.assign({}, old.server), rules: Object.assign({}, old.rules), configured: !!old.configured };
  }
  /** Investor results recorded under the earlier settings: keep who ran them, and keep open checks pollable or recordable. */
  function migrateInvestor(inv) {
    const v = inv.verify;
    if (!v) return;
    ['identity', 'accreditation'].forEach((kind) => {
      const x = v[kind];
      if (!x || !x.provider || x.connection || x.via) return;
      const b = (LEGACY[kind] || {})[x.provider];
      if (b) return Object.assign(x, { connection: b, via: BUILTIN[b].name, how: b });
      const named = kind === 'identity' ? (/^(.+?) \(ref /.exec((inv.kyc && inv.kyc.method) || '') || [])[1] : (inv.accreditation || {}).verifiedBy;
      Object.assign(x, { via: named || PREVIOUS, how: 'server', remote: !!x.ref });
    });
    const a = v.aml;
    if (a && a.provider && !Array.isArray(a.results) && SCREEN.indexOf(a.status) >= 0) {
      const b = LEGACY.aml[a.provider];
      a.results = [{ connection: b || '', via: b ? BUILTIN[b].name : PREVIOUS, how: b || 'server', status: a.status, hits: Array.isArray(a.hits) ? a.hits : [], ref: a.ref || a.id || '', screenedAt: a.status === 'pending' ? '' : a.screenedAt || '' }];
    }
  }
  /** A page the integration server serves (session.js): the portal's server is its own origin, reached with the session cookie. */
  const SERVED = () => !!(NS.session && NS.session.on);
  /** Settings in place (older single-provider settings are migrated), with the built-in connections always present. */
  function ensure(ws) {
    let c = ws.integrations;
    if (!c || !Array.isArray(c.connections)) {
      c = ws.integrations = migrate(c || {});
      (ws.investors || []).forEach(migrateInvestor);
    }
    fill(c, { use: {}, server: {}, rules: {}, configured: false });
    fill(c.server, { url: '', token: '', status: '', checkedAt: '', connectors: [] });
    if (SERVED()) c.server.token = ''; // a served page signs in on its own server: no access token is kept (W-03)
    fill(c.rules, { autoApprove: true, accreditationFor: '506c', rescreenDays: 30, validDays: 90, holdOnPep: true });
    BUILTINS.forEach((b, i) => {
      let x = c.connections.find((y) => y.id === b.id);
      if (!x) {
        x = { id: b.id };
        c.connections.splice(Math.min(i, c.connections.length), 0, x);
      }
      Object.assign(x, { name: b.name, type: 'builtin', builtin: b.id, checks: b.checks.slice() });
    });
    CHECKS.forEach((k) => {
      const ids = Array.isArray(c.use[k]) ? c.use[k] : ['sandbox'];
      c.use[k] = ids.filter((id, i) => ids.indexOf(id) === i && c.connections.some((x) => x.id === id && x.checks.indexOf(k) >= 0));
    });
    return c;
  }
  /** Automated verification runs in the DIY edition (the managed edition keeps Carrow & Vale's own process). */
  const active = (ws) => !!(E && E.integrations && ws);
  const ready = (ws) => !!(ws && ws.integrations && ws.integrations.configured);
  const serverUrl = (ws) => (SERVED() ? location.origin : String(ensure(ws).server.url || '').replace(/\/+$/, ''));
  const conn = (ws, id) => ensure(ws).connections.find((x) => x.id === id) || null;
  /** 'sandbox' | 'manual' | 'team' | 'self' | 'ofac' | 'server' | 'link' */
  const howOf = (x) => (!x ? '' : x.type === 'builtin' ? x.builtin : x.type);
  /** The connections on for a check, in order. With none on, a person reviews: nothing passes by default. */
  function activeFor(ws, kind) {
    const list = ensure(ws).use[kind].map((id) => conn(ws, id)).filter(Boolean);
    return list.length ? list : [conn(ws, kind === 'aml' ? 'team' : 'manual')];
  }
  /** What an investor can choose from for identity or accreditation (self-certification is the onboarding form itself). */
  function options(ws, kind) {
    const list = activeFor(ws, kind).filter((x) => x.builtin !== 'self');
    return list.length ? list : [conn(ws, 'manual')];
  }
  const activeNames = (ws) => {
    const c = ensure(ws);
    const ids = CHECKS.reduce((a, k) => a.concat(c.use[k]), []);
    return ids.filter((id, i) => ids.indexOf(id) === i).map((id) => conn(ws, id).name);
  };
  /** Does any check on need the integration server? */
  const isLive = (ws, kind) => !!serverUrl(ws) && activeFor(ws, kind).some((x) => ['server', 'ofac', 'link'].indexOf(howOf(x)) >= 0);
  /** The connection a check ran through, by name (kept on the record so a removed connection still reads correctly). */
  function via(ws, x, kind) {
    if (!x) return '';
    if (x.via) return x.via;
    if (x.connection) return (conn(ws, x.connection) || {}).name || '';
    if (!x.provider) return '';
    const b = (LEGACY[kind] || {})[x.provider];
    return b ? BUILTIN[b].name : PREVIOUS;
  }

  /* ---------- Investor state ---------- */
  /** A record with no result in it: every check not started and no decision made (earlier versions left one just by reading). */
  function blankRecord(v) {
    const blank = (x) => !x || !x.status || x.status === 'not_started';
    return !!v && typeof v === 'object' && blank(v.identity) && blank(v.aml) && blank(v.accreditation) && (!v.decision || (v.decision.status === 'pending' && !v.decision.at));
  }
  /** Does the investor have a verification record of their own? None, or the blank one an earlier version left, is not one. */
  const recorded = (inv) => !!(inv && inv.verify && typeof inv.verify === 'object' && !blankRecord(inv.verify));
  /** Investors onboarded before verification was connected keep their earlier result: KYC cleared, no record of their own. */
  function legacy(inv) {
    return !!inv && !recorded(inv) && !!inv.kyc && inv.kyc.status === 'cleared';
  }
  /**
   * The record an investor without one starts from, built from the KYC on file (onboarded before automated verification was
   * connected, or through the managed process): identity passed when it was verified (kyc.verifiedOn); screening as the KYC
   * record has it, a potential match kept as a hit; the decision as the KYC status has it (cleared: approved; review: held
   * for review; rejected: declined, as a person's decision). A cleared investor (legacy) keeps the accreditation on file,
   * valid for three months from its date; anyone else's accreditation on file is not a verification.
   * Neither identity nor screening gets a completion date: the KYC fields on file stay as they are (syncKyc), and any result
   * recorded from now on is newer than the decision, so a new adverse result still holds an approved investor (adverseSince).
   */
  function kycSeed(inv) {
    const k = (inv && inv.kyc) || {};
    const day = (s) => (/^\d{4}-\d{2}-\d{2}/.test(String(s || '')) ? String(s).slice(0, 10) : '');
    const cleared = k.status === 'cleared';
    const verifiedOn = day(k.verifiedOn);
    const on = verifiedOn || day(k.screenedOn) || day((inv.onboarding || {}).completed) || today();
    const m = k.match && typeof k.match === 'object' ? k.match : null;
    const aml =
      k.screening === 'potential_match'
        ? { status: 'potential_match', hits: m ? [{ name: String(inv.contact || ''), listed: String(m.name || ''), list: String(m.list || ''), score: Number(m.score) || 0, detail: String(m.detail || ''), via: '' }] : [], legacy: true }
        : k.screening === 'pending'
          ? { status: 'pending', legacy: true }
          : k.screening === 'clear' || cleared
            ? { status: 'clear', legacy: true }
            : { status: 'not_started' };
    const acc = inv.accreditation || {};
    const accOn = cleared ? day(acc.date) : '';
    const held = k.pep ? 'politically exposed person (enhanced due diligence)' : k.screening === 'potential_match' ? 'potential screening match' : 'held for review';
    const decision = cleared
      ? { status: 'approved', at: `${on}T00:00:00Z`, reason: 'verified before automated verification was connected', legacy: true }
      : k.status === 'review'
        ? { status: 'review', at: `${day(k.screenedOn) || on}T00:00:00Z`, reason: `${held}, on file before automated verification was connected`, legacy: true }
        : k.status === 'rejected'
          ? { status: 'rejected', at: `${day(k.reviewedOn) || on}T00:00:00Z`, by: String(k.reviewer || ''), manual: true, reason: 'not approved before automated verification was connected', legacy: true }
          : { status: 'pending' };
    return {
      identity: cleared || verifiedOn ? { status: 'passed', method: k.method || '', legacy: true } : { status: 'not_started' },
      aml,
      accreditation: accOn ? { status: 'verified', method: acc.basis || '', verifiedAt: accOn, expiresAt: NS.dates.addMonths(accOn, 3), legacy: true } : { status: 'not_started' },
      decision
    };
  }
  /**
   * Give an investor without a record of their own one seeded from their KYC on file (kycSeed), never blank defaults: an
   * approval, a potential match under review or a decline stays what it is when a new result is recorded. A blank record an
   * earlier version left is filled in place. Returns inv.verify, or null.
   */
  function seedFromKyc(inv) {
    if (!inv) return null;
    if (!inv.verify || typeof inv.verify !== 'object') inv.verify = kycSeed(inv);
    else if (blankRecord(inv.verify)) Object.assign(inv.verify, kycSeed(inv));
    return inv.verify;
  }
  /**
   * The investor's verification record, created when missing. Only paths that record a result use it: the record starts from
   * the KYC on file (seedFromKyc), so recording one new result never un-approves an investor or drops a review on file. Paths
   * that only read use peek.
   */
  /** A beneficial owner's name from the onboarding form's first and last name fields. */
  const ownerFull = (form, n) => [form['owner' + n], form['owner' + n + 'Last']].map((x) => String(x || '').trim()).filter(Boolean).join(' ');
  /** The owners of a joint account by full name (the onboarding form keeps each owner's first and last name on the record: holders). */
  const holderNames = (inv) => (inv && inv.type === 'joint' && Array.isArray(inv.holders) ? inv.holders : []).map((x) => (x && typeof x === 'object' ? [x.first, x.last].map((y) => String(y || '').trim()).filter(Boolean).join(' ') : '')).filter(Boolean);
  /** The people behind a personal account, for its KYC record: the investor, or both owners of a joint account in equal shares. */
  const personOwners = (inv) => {
    const hs = holderNames(inv);
    return hs.length > 1 ? hs.map((name) => ({ name, pct: Math.round(100 / hs.length) })) : [{ name: inv.contact, pct: 100 }];
  };
  function vOf(inv) {
    const v = seedFromKyc(inv);
    ['identity', 'aml', 'accreditation'].forEach((k) => (v[k] = v[k] || { status: 'not_started' }));
    v.decision = v.decision || { status: 'pending' };
    return v;
  }
  /** The record as vOf would give it, read only: nothing is created or changed on the investor (no record of their own reads as seeded). */
  function peek(inv) {
    const v = (inv && (recorded(inv) ? inv.verify : kycSeed(inv))) || {};
    return { identity: v.identity || { status: 'not_started' }, aml: v.aml || { status: 'not_started' }, accreditation: v.accreditation || { status: 'not_started' }, decision: v.decision || { status: 'pending' } };
  }
  /**
   * Is verified accreditation required? For an offering: Rule 506(c) (or always / never, per the rules). For an investor
   * (approval): under the "every offering" rule, when they hold a Rule 506(c) offering, or when no offering names its
   * exemption and the firm asks about accreditation. Another offering being Rule 506(c) does not make it required:
   * subscribing to that offering is gated on its own (subscribeGate, and the invitation flow's offering check).
   */
  /**
   * Plan 06-25: what the sponsor is told when the rule is "Never". Rule 506(c) allows accredited purchasers only, and the
   * issuer must take reasonable steps to verify their status (Rule 506(c)(2)(ii)); with no verification step, investors in
   * those offerings answer the accredited question themselves, and the verification is the sponsor's to do.
   */
  const NOTE_506C_NEVER = 'Rule 506(c) offerings take accredited investors only, and you must take reasonable steps to verify that each one is accredited. With this rule, investors in those offerings only answer the accredited question themselves: taking those verification steps is your responsibility.';
  function needsAccreditation(ws, inv, offering) {
    const r = ensure(ws).rules;
    if (r.accreditationFor === 'all') return true;
    if (r.accreditationFor === 'none') return false;
    const c = (o) => /506\(c\)/.test(((o && o.structure) || {}).exemption || '');
    if (offering) return c(offering);
    const held = inv ? ws.offerings.filter((o) => inv.positions.some((p) => p.offeringId === o.id)) : [];
    return held.some(c) || (!ws.offerings.some((o) => ((o.structure || {}).exemption || '').length) && !!ws.tenant.onboarding.accreditation);
  }
  /** A self-certification: the investor's own attestation, enough for Rule 506(b) only. It is never a verification. */
  const selfCertified = (a) => !!a && (a.connection === 'self' || a.how === 'self' || a.provider === 'self');
  /**
   * Is the investor's accreditation VERIFIED and current? It is asked only where verification is required (Rule 506(c),
   * or the firm's rules), so a self-certification never counts. Read only: it never creates inv.verify. An investor without
   * a record of their own reads as seeded (peek): a legacy investor keeps the accreditation on file, valid for three months
   * from its date; for anyone else not yet cleared, the accreditation on file is not a verification.
   */
  function accreditationValid(ws, inv) {
    if (!inv) return false;
    const a = peek(inv).accreditation;
    if (a.status !== 'verified' || selfCertified(a)) return false;
    return !a.expiresAt || a.expiresAt >= today();
  }
  /**
   * Plan 08-10 (D-04): the free accreditation methods, built switched off until counsel confirms them. Research, not legal
   * advice. Off unless the page where the portal is published lists them (window.CVPortalConfig.accreditationMethods) AND
   * the firm turns its rule on (Integrations, Approval rules). The thresholds and sentences are here only.
   *   five-year  a written representation from an investor this issuer verified (not self-certified) within five years,
   *              holding a position in this same offering (assumption A10, read narrowly), decision approved
   *   minimum    the class minimum and the commitment both at least $200,000 (individual, joint, IRA) or $1,000,000 (entity,
   *              trust), decision approved apart from the accreditation; two sentences (SEC staff letter of 2025-03-12)
   * A representation { basis, offeringId, words, name, at } is on one subscription request and good for that request only.
   */
  const FREE = {
    methods: { 'five-year': ['representation', 'repFiveYear'], minimum: ['minimum', 'highMinimum'] },
    years: 5,
    min: { individual: 200000, joint: 200000, ira: 200000, entity: 1000000, trust: 1000000 },
    words: {
      'five-year': ['I certify that I am an accredited investor as of today.'],
      minimum: ['I certify that I am an accredited investor as of today.', 'My investment is not financed in whole or in part by any third party for the specific purpose of making this investment.']
    }
  };
  /** The methods the page where the portal is published lists ([] when none: everything below is off and invisible). */
  function methodsOn() {
    const c = typeof window !== 'undefined' && window.CVPortalConfig;
    const l = c && Array.isArray(c.accreditationMethods) ? c.accreditationMethods : [];
    return ['representation', 'minimum'].filter((m) => l.indexOf(m) >= 0);
  }
  /** Is this basis switched on: published, and the firm's rule set (never filled with a default into the workspace)? */
  const basisOn = (ws, basis) => !!FREE.methods[basis] && methodsOn().indexOf(FREE.methods[basis][0]) >= 0 && !!ws && !!ws.integrations && !!ws.integrations.rules && ws.integrations.rules[FREE.methods[basis][1]] === true;
  /** Approved, or held only for the accreditation (identity passed, screening clear, nothing flagged). */
  function approvedButAccreditation(ws, inv) {
    if (legacy(inv)) return true;
    const v = peek(inv);
    if (v.decision.status === 'approved') return true;
    if (v.decision.status !== 'pending') return false;
    const pep = inv.kyc && inv.kyc.pep && ensure(ws).rules.holdOnPep;
    return v.identity.status === 'passed' && v.aml.status === 'clear' && !pep;
  }
  /** The class minimum (whole dollars): the offering's, or the share class's when higher. */
  function classMinimum(offering, cls) {
    const c = cls ? (offering.classes || []).find((x) => x.id === cls) : null;
    return Math.max(Number(offering.minimum) || 0, (c && Number(c.minimum)) || 0);
  }
  /**
   * Does this basis apply to this investor, offering and subscription ({ cents, cls, holds })? holds: the investor holds the
   * offering where this record cannot show it (server mode's temporary record: the invitation's flag).
   */
  function repApplies(ws, inv, offering, basis, sub) {
    if (!inv || !offering || !basisOn(ws, basis)) return false;
    const s = sub || {};
    if (basis === 'five-year') {
      const a = peek(inv).accreditation;
      if (a.status !== 'verified' || selfCertified(a)) return false;
      const at = String(a.verifiedAt || a.completedAt || '').slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(at) || at <= NS.dates.addMonths(today(), -12 * FREE.years) || at > today()) return false;
      const held = !!s.holds || (inv.positions || []).some((p) => p.offeringId === offering.id);
      return held && !legacy(inv) && peek(inv).decision.status === 'approved';
    }
    if (basis === 'minimum') {
      const need = FREE.min[inv.type];
      if (!need) return false;
      const cents = Number(s.cents) || 0;
      return classMinimum(offering, s.cls) >= need && cents >= need * 100 && approvedButAccreditation(ws, inv);
    }
    return false;
  }
  /** The bases that apply now, in order (for offering the representation; nothing when none is switched on). */
  const repBases = (ws, inv, offering, sub) => (methodsOn().length ? Object.keys(FREE.methods).filter((b) => repApplies(ws, inv, offering, b, sub)) : []);
  /**
   * The one rule: is the representation on this request good? Returns its basis, or ''. It is for this offering, made today,
   * with exactly the method's sentences and a typed name, and the method's conditions hold on these records (the console
   * runs it again on its own records when it imports: the investor's device is not trusted to decide).
   */
  function representationOk(ws, inv, offering, request, opts) {
    const r = request && request.rep;
    if (!r || typeof r !== 'object' || !offering || !FREE.words[r.basis] || request.repProblem) return '';
    if (r.offeringId !== offering.id || (request.offeringId && request.offeringId !== offering.id)) return '';
    const w = FREE.words[r.basis];
    if (!Array.isArray(r.words) || r.words.length !== w.length || w.some((x, i) => r.words[i] !== x)) return '';
    // Made the day of its request (today, before the request exists).
    const day = request.submitted ? String(request.submitted).slice(0, 10) : today();
    const t = new Date(Date.parse(String(r.at || '')));
    if (!String(r.name || '').trim() || isNaN(t) || NS.dates.isoOf(new Date(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()))) !== day) return '';
    const sub = Object.assign({ cents: request.cents, cls: request.cls }, opts || {});
    return repApplies(ws, inv, offering, r.basis, sub) ? r.basis : '';
  }
  /** The sponsor's line for a request's representation ('' for none). */
  function repText(ws, inv, request) {
    const r = request && request.rep;
    if (!r || typeof r !== 'object' || !FREE.words[r.basis]) return '';
    const a = inv ? peek(inv).accreditation : {};
    const prev = r.basis === 'five-year' ? ` (previously verified ${date(String(r.prev || a.verifiedAt || '').slice(0, 10))})` : ' (high minimum investment)';
    return `Written representation${prev}: “${(Array.isArray(r.words) ? r.words : []).join(' ')}” Typed name: ${r.name}. ${String(r.at || '').replace('T', ' ').replace(/Z$/, ' UTC')}${request.repProblem ? `. Not accepted: ${request.repProblem}.` : ''}`;
  }
  /** Where verified accreditation is required: has the investor done their part? Submitted counts; a self-certification or an expired verification does not. Plan 08-10: a representation good for this request does. */
  function accDone(ws, inv, x, offering, request) {
    if (offering && request && representationOk(ws, inv, offering, request)) return true;
    if (selfCertified(x)) return false;
    if (x.status === 'verified') return accreditationValid(ws, inv);
    return x.status === 'pending' || x.status === 'review';
  }
  function status(ws, inv) {
    if (legacy(inv)) return { key: 'approved', label: 'Verified' };
    const d = peek(inv).decision.status;
    return { approved: { key: 'approved', label: 'Verified' }, pending: { key: 'pending', label: 'Verification in progress' }, review: { key: 'review', label: 'Needs review' }, rejected: { key: 'rejected', label: 'Not approved' } }[d] || { key: d, label: d };
  }

  /* ---------- Change log ---------- */
  function log(ws, inv, action, detail, actor) {
    if (NS.audit) NS.audit.log(ws, { action, record: inv ? inv.id : '', detail: `${inv ? inv.title + ': ' : ''}${detail}`, actor: actor || SYSTEM });
  }

  /* ---------- Talking to the integration server ---------- */
  async function api(ws, method, path, body) {
    const s = ensure(ws).server;
    const headers = {};
    if (body) headers['Content-Type'] = 'application/json';
    if (s.token && !SERVED()) headers.Authorization = `Bearer ${s.token}`;
    const res = await fetch(serverUrl(ws) + path, { method, headers, body: body ? JSON.stringify(body) : undefined, credentials: 'same-origin' });
    if (!res.ok) {
      // The server's own sentence (plan 08-07): its refusals are written for the person reading them; the status and
      // code travel with it. The two older sentences remain for a reply without one.
      let data = null;
      try {
        data = await res.json();
      } catch (e) {
        data = null;
      }
      const said = data && typeof data.error === 'string' && data.error.trim() ? data.error.trim() : '';
      const err = new Error(said || (res.status === 401 ? 'The integration server did not accept the access token.' : `The integration server answered ${res.status}.`));
      err.status = res.status;
      err.code = data && typeof data.code === 'string' ? data.code : '';
      err.server = !!said;
      throw err;
    }
    return res.json();
  }
  function investorPayload(ws, inv, extra) {
    return Object.assign({ id: inv.id, workspace: ws.tenant.id, name: inv.contact, account: inv.title, email: inv.email, type: inv.type, address: inv.address || '', phone: inv.phone || '' }, extra || {});
  }
  /** Only web links are opened or shown. */
  const safeUrl = (u) => (/^https?:\/\//i.test(String(u || '')) ? String(u) : '');
  const PLACEHOLDERS = /\{(reference|name|email|return)\}/g;
  const fillLink = (tpl, vals) => String(tpl).replace(PLACEHOLDERS, (m, k) => encodeURIComponent(vals[k] || ''));
  /** The integration server's "link" provider names the same placeholders differently; it fills them in itself. */
  const SERVER_PLACEHOLDERS = { reference: '{reference}', name: '{investor.name}', email: '{investor.email}', return: '{returnUrl}' };
  const serverLink = (tpl) => String(tpl).replace(PLACEHOLDERS, (m, k) => SERVER_PLACEHOLDERS[k]);
  /** A hosted link must be https and use only the known placeholders. */
  function linkError(s) {
    const v = String(s || '').trim();
    if (!v) return 'Enter the link.';
    if (/[{}]/.test(v.replace(PLACEHOLDERS, ''))) return 'Use only the placeholders {reference}, {name}, {email} and {return}.';
    let u;
    try {
      u = new URL(v.replace(PLACEHOLDERS, 'x'));
    } catch (e) {
      return 'Enter a complete link, starting with https://';
    }
    if (u.protocol !== 'https:') return 'The link must start with https://';
    if (!/^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/i.test(u.hostname)) return 'Check the address: the site name is not valid.';
    return v.indexOf('{reference}') < 0 ? 'Include {reference} so each result can be matched to the investor.' : '';
  }
  const returnUrl = () => String(location.href);

  /* ---------- Running checks ---------- */
  /**
   * Start an identity or accreditation check with one connection.
   * Sandbox: { mode: 'sandbox' } and the page shows the simulated check.
   * Upload for review: { mode: 'upload' }.
   * Integration server connector, or hosted link: the check is recorded as
   * pending and { mode: 'live', url } is opened in a new tab.
   */
  async function start(ws, inv, kind, connectionId, extra) {
    const opts = options(ws, kind);
    const x = opts.find((y) => y.id === connectionId) || opts[0];
    const how = howOf(x);
    if (how === 'sandbox') return { mode: 'sandbox', connection: x };
    if (how === 'manual') return { mode: 'upload', connection: x };
    const server = serverUrl(ws);
    const remote = how === 'server' || (how === 'link' && !!server);
    let ref;
    let url;
    if (remote) {
      if (!server) throw new Error(`${ws.tenant.shortName} has not finished setting up this check. Contact ${ws.tenant.support.team}.`);
      const r = await api(ws, 'POST', '/v1/verifications', { kind, provider: how === 'link' ? 'link' : x.connector, settings: how === 'link' ? { link: serverLink(x.link) } : {}, investor: investorPayload(ws, inv, extra), returnUrl: returnUrl() });
      ref = r.id;
      url = safeUrl(r.url);
    } else {
      ref = `${inv.id}-${kind}-${Date.now().toString(36)}`.toLowerCase();
      url = linkError(x.link) ? '' : safeUrl(fillLink(x.link, { reference: ref, name: inv.contact, email: inv.email, return: returnUrl() }));
    }
    if (!url) throw new Error(`${x.name} did not give a page to open. Try again, or contact ${ws.tenant.support.team}.`);
    vOf(inv)[kind] = { status: 'pending', connection: x.id, via: x.name, how, remote, ref: ref || '', url, startedAt: nowIso() };
    log(ws, inv, `${KINDS[kind]} started`, `${x.name}${ref ? ` (ref ${ref})` : ''}`);
    syncKyc(ws, inv);
    NS.app.save(true);
    return { mode: 'live', url, id: ref, remote, connection: x };
  }
  const RESULT = {
    identity: { passed: 'Identity verified', review: 'Identity check needs review', failed: 'Identity could not be verified', pending: 'Identity check submitted' },
    accreditation: { verified: 'Accreditation verified', review: 'Accreditation needs review', rejected: 'Not verified as accredited', pending: 'Accreditation submitted for review' }
  };
  /** Record a result (from the sandbox, the integration server or the team), then screen and decide. */
  async function complete(ws, inv, kind, outcome, details, actor) {
    const v = vOf(inv)[kind];
    const d = Object.assign({}, details);
    const r = ensure(ws).rules;
    if (!RESULT[kind][outcome]) outcome = 'review';
    Object.assign(v, d, { status: outcome, completedAt: nowIso() });
    if (!v.via) v.via = via(ws, v, kind);
    if (kind === 'accreditation' && outcome === 'verified') {
      // The earlier of the provider's expiry and the sponsor's validity period.
      const cap = addDays(today(), ruleDays(r, 'validDays'));
      const given = /^\d{4}-\d{2}-\d{2}/.test(String(d.expiresAt || '')) ? String(d.expiresAt).slice(0, 10) : '';
      v.verifiedAt = today();
      v.expiresAt = given && given < cap ? given : cap;
      inv.accreditation = Object.assign({}, inv.accreditation, { basis: v.method || (inv.accreditation || {}).basis || 'Verified by third party', date: today(), verifiedBy: v.via, expires: v.expiresAt });
    }
    log(ws, inv, RESULT[kind][outcome], `${v.via || 'Unknown connection'}${v.method ? `, ${v.method}` : ''}${v.ref ? ` (ref ${v.ref})` : ''}${v.expiresAt && outcome === 'verified' ? `; valid until ${date(v.expiresAt)}` : ''}${d.note ? `; note: ${d.note}` : ''}`, actor);
    if (kind === 'identity' && outcome === 'passed' && vOf(inv).aml.status !== 'clear') {
      // A connector on for identity and screening that screened with this check: use that result instead of calling again.
      // Not for a package connection (plan 08-07): its names are screened through the server, which keeps the screening
      // record the import is confirmed against (a result carried on the identity check has none).
      const pre = d.screening && d.screening.status && ensure(ws).use.aml.indexOf(v.connection) >= 0 && !(conn(ws, v.connection) || {}).package ? { connection: v.connection, screening: d.screening } : null;
      await screen(ws, inv, pre);
    }
    decide(ws, inv);
    NS.app.save(true);
    return v;
  }

  /* ---------- Screening: every connection on runs ---------- */
  const SCREEN = ['clear', 'potential_match', 'pending'];
  const normScreen = (st, hits) => (SCREEN.indexOf(st) >= 0 ? st : (hits || []).length ? 'potential_match' : 'clear');
  /** Hits as the reviewer needs them: the name screened, the name as listed, the list, the score and the provider's detail. */
  const tagHits = (hits, name) => (Array.isArray(hits) ? hits : []).map((x) => ({ name: String(x.name || ''), listed: String(x.listed || ''), list: String(x.list || x.source || name), score: Number(x.score) || 0, detail: String(x.detail || ''), via: name }));
  /** Any potential match holds; anything still waiting keeps the screening open; otherwise clear. */
  const aggregate = (results) => (results.some((r) => r.status === 'potential_match') ? 'potential_match' : results.some((r) => r.status === 'pending') ? 'pending' : 'clear');
  async function screenWith(ws, inv, x, names, pre) {
    const r = { connection: x.id, via: x.name, how: howOf(x), status: 'pending', hits: [], ref: '', screenedAt: '', startedAt: nowIso() };
    const done = (st, hits, ref) => Object.assign(r, { status: st, hits: hits || [], ref: ref || '', screenedAt: st === 'pending' ? '' : today() });
    if (pre && pre.connection === x.id) return done(normScreen(pre.screening.status, pre.screening.hits), tagHits(pre.screening.hits, x.name), pre.screening.id || pre.screening.ref || '');
    if (r.how === 'sandbox') {
      const hits = names.filter((n) => /test match/i.test(n)).map((n) => ({ name: n, list: 'Sandbox watchlist', score: 0.92, via: x.name }));
      return done(hits.length ? 'potential_match' : 'clear', hits, `sbx_${Date.now().toString(36)}`);
    }
    if (r.how === 'ofac' || r.how === 'server') {
      if (!serverUrl(ws)) {
        r.error = 'The integration server is not set up.';
        return r;
      }
      try {
        const res = await api(ws, 'POST', '/v1/screenings', { provider: r.how === 'ofac' ? 'ofac' : x.connector, settings: {}, investor: investorPayload(ws, inv), names });
        // How many names the server screened (plan 08-19): a package screening covers the names the server holds, not
        // the ones sent, so the count shown is the server's.
        if (Number.isInteger(res.screened) && res.screened >= 0) r.screened = res.screened;
        // The provider keeps watching these names and alerts the server when they appear on a list (plan 08-08): no
        // calendar re-screen for them.
        if (res.monitoring === true) r.monitoring = true;
        return done(normScreen(res.status, res.hits), tagHits(res.hits, x.name), res.id);
      } catch (e) {
        r.error = e.message;
        return r;
      }
    }
    return r; // Screening by your team (or a connection that cannot screen): waits for the team to record a result.
  }
  /** Every result of the newest screening is watched by its provider (its alerts reach the console, plan 08-08): no calendar re-screen. */
  const monitored = (v) => {
    const rs = (v && v.aml && v.aml.results) || [];
    return rs.length > 0 && rs.every((r) => r.monitoring === true);
  };
  /** The verification package's connections (plan 08-05): an investor's device has them, the console never does. */
  const PACKAGE_CONNECTIONS = ['package-id', 'package-acc'];
  /** The newest screening ran through the verification package. */
  const packageScreened = (v) => ((v && v.aml && v.aml.results) || []).some((r) => PACKAGE_CONNECTIONS.indexOf(r.connection) >= 0);
  /** The free U.S. Treasury connection, when the firm's screening uses it. */
  const freeConn = (ws) => (ensure(ws).use.aml.indexOf('ofac') >= 0 ? conn(ws, 'ofac') : null);
  /** Can "Run now" re-screen this investor? One screened through the package only through the free Treasury connection (G4). */
  const rescreenable = (ws, inv) => !packageScreened(peek(inv)) || !!freeConn(ws);
  function refreshAml(v) {
    const results = v.aml.results || [];
    v.aml.status = aggregate(results);
    v.aml.hits = results.reduce((a, r) => a.concat(r.hits || []), []);
    v.aml.via = results.map((r) => r.via).join(', ');
  }
  const resultText = (r) => (r.status === 'clear' ? 'no matches' : r.status === 'pending' ? `waiting for the result${r.error ? ` (${r.error})` : ''}` : `${r.hits.length} potential match${r.hits.length === 1 ? '' : 'es'} (${r.hits.map((x) => `${x.name} on ${x.list}`).join('; ')})`);
  /** Every name a screening covers: the investor, the account, each owner of a joint account and each beneficial owner. */
  function screenNames(inv) {
    const owners = ((inv.kyc && inv.kyc.owners) || []).map((o) => o && o.name);
    return Array.from(new Set([inv.contact, inv.title].concat(holderNames(inv), owners).map((n) => String(n || '').trim()).filter(Boolean)));
  }
  /**
   * R12 (plan 08-19): the role names a package screening covers beyond the invitation's own: a joint account's other
   * holders and an entity's beneficial owners, without the investor's and the account's names, each once. None unless the
   * screening runs through a package connection. The server keeps at most 5 of them.
   */
  function roleNames(ws, inv) {
    if (!inv || !activeFor(ws, 'aml').some((x) => x && x.package)) return [];
    const seen = [inv.contact, inv.title].map((n) => String(n || '').trim().toLowerCase());
    return screenNames(inv).filter((n) => {
      const k = n.toLowerCase();
      if (seen.indexOf(k) >= 0) return false;
      seen.push(k);
      return true;
    });
  }
  const nScreened = (n) => `${n} name${n === 1 ? '' : 's'} screened`;
  /** The count the change log gives: the server's when the screenings that report one agree, each one's when they differ. */
  function screenedText(names, results) {
    const told = results.filter((r) => Number.isInteger(r.screened));
    if (!told.length) return nScreened(names.length);
    if (told.every((r) => r.screened === told[0].screened)) return nScreened(told[0].screened);
    return told.map((r) => `${r.via}: ${nScreened(r.screened)}`).join('; ');
  }
  /** Sanctions, PEP and adverse media screening of the investor, every joint owner and every beneficial owner, through every screening connection on. */
  async function screen(ws, inv, pre) {
    const v = vOf(inv);
    const names = screenNames(inv);
    const results = [];
    // On an invitation's device, before a package screening: the role names go to the server first, which screens them with
    // the invitation's own names (never names sent with the screening). A failure here does not stop the screening.
    if (ws.invite && ws.invite.mode === 'server' && serverUrl(ws) && activeFor(ws, 'aml').some((x) => x && x.package)) {
      try {
        await api(ws, 'PUT', '/v1/invite/progress', { roles: roleNames(ws, inv) });
      } catch (e) {
        /* the server then screens the invitation's own names */
      }
    }
    for (const x of activeFor(ws, 'aml')) results.push(await screenWith(ws, inv, x, names, pre));
    const pep = (inv.kyc && inv.kyc.pep) || false;
    v.aml = { status: 'pending', results, names, screenedAt: today(), nextScreen: results.length && results.every((r) => r.monitoring === true) ? '' : addDays(today(), ruleDays(ensure(ws).rules, 'rescreenDays')) };
    refreshAml(v);
    log(ws, inv, 'Sanctions and PEP screening run', `${screenedText(names, results)}. ${results.map((r) => `${r.via}: ${resultText(r)}`).join('. ')}${pep ? '. Self-declared politically exposed person' : ''}`);
    syncKyc(ws, inv);
    watch(ws, inv); // a screening the server answers later is polled until it does
    return v.aml;
  }
  /**
   * Re-screen through one connection alone (the free Treasury connection), keeping every other result as it was (plan 08-08):
   * "Run now" for an investor screened through the package, and the automatic re-screen. auto: the automatic run, which
   * writes nothing when the connection did not answer, so the investor stays due with "Run now". Resolves to the result, or
   * null when nothing was written.
   */
  async function rescreenWith(ws, inv, x, auto) {
    const v = vOf(inv);
    const names = screenNames(inv);
    const r = await screenWith(ws, inv, x, names);
    if (auto && (r.error || r.status === 'pending')) return null;
    const results = (v.aml.results || []).filter((y) => y.connection !== x.id).concat([r]);
    v.aml = Object.assign({}, v.aml, { results, names, screenedAt: today(), nextScreen: addDays(today(), ruleDays(ensure(ws).rules, 'rescreenDays')) });
    refreshAml(v);
    log(ws, inv, auto ? 'Re-screened automatically' : 'Sanctions and PEP screening run', `${screenedText(names, [r])}. ${r.via}: ${resultText(r)}`);
    syncKyc(ws, inv);
    watch(ws, inv);
    return r;
  }
  /** The team records a screening result for one connection (Screening by your team, or a screening that never answered). */
  function recordScreen(ws, inv, connectionId, outcome, note, actor) {
    const v = vOf(inv);
    const r = (v.aml.results || []).find((x) => x.connection === connectionId);
    if (!r) return null;
    Object.assign(r, { status: outcome, hits: outcome === 'potential_match' ? [{ name: inv.contact, list: r.via, score: 1, via: r.via }] : [], screenedAt: today(), note, by: actor, error: '' });
    refreshAml(v);
    log(ws, inv, 'Screening result recorded', `${r.via}: ${outcome === 'clear' ? 'clear' : 'potential match'}; note: ${note}`, actor);
    syncKyc(ws, inv);
    decide(ws, inv);
    NS.app.save(true);
    return r;
  }
  /** A provider check with no answer after a day: the team can record the result it got another way. */
  const stale = (x) => !!x.startedAt && Date.parse(x.startedAt) < Date.now() - 864e5;
  /**
   * Checks waiting on a person: hosted links, uploads and team screening (or a check that never answered), and an
   * accreditation a provider or the sandbox left in review. That last one is not always behind a held decision (a Rule
   * 506(c) offering gates the subscription, not the investor's approval), so the team records the result here.
   */
  function recordable(ws, inv) {
    if (!recorded(inv)) return [];
    const v = peek(inv);
    const out = [];
    ['identity', 'accreditation'].forEach((kind) => {
      const x = v[kind];
      const how = x.how || howOf(conn(ws, x.connection));
      if ((how === 'link' && x.status === 'pending') || (how === 'manual' && ['pending', 'review'].indexOf(x.status) >= 0) || (how === 'server' && x.status === 'pending' && stale(x)) || (kind === 'accreditation' && x.status === 'review' && !selfCertified(x))) out.push({ kind, connection: x.connection || '', via: via(ws, x, kind) });
    });
    (v.aml.results || []).forEach((r) => {
      if (r.status === 'pending' && (r.how === 'team' || !r.ref || r.error || stale(r))) out.push({ kind: 'aml', connection: r.connection, via: r.via });
    });
    return out;
  }
  /**
   * The recordable checks that put an investor on the team's to-do lists (the overview and the AML/KYC page's Needs
   * attention tab). A declined investor's do not. For an approved investor only an accreditation does: a Rule 506(c)
   * subscription waits on it. A screening left open after a person approved them stays reachable without being listed.
   */
  function awaitingTeam(ws, inv) {
    const d = peek(inv).decision.status;
    if (d === 'rejected') return [];
    const list = recordable(ws, inv);
    return d === 'approved' ? list.filter((r) => r.kind === 'accreditation') : list;
  }
  /** A result recorded by the team on the AML/KYC page; a note is required and kept in the change log. */
  async function recordResult(ws, inv, kind, connectionId, outcome, note) {
    const actor = NS.app.actor();
    if (kind === 'aml') return recordScreen(ws, inv, connectionId, outcome, note, actor);
    const x = vOf(inv)[kind];
    return complete(ws, inv, kind, outcome, { connection: x.connection || connectionId, method: x.method || 'Result recorded by the team', note, recordedBy: actor }, actor);
  }

  /** Approve when every required check passes; hold for review when one does not. */
  function decide(ws, inv) {
    const v = vOf(inv);
    const r = ensure(ws).rules;
    const needAcc = needsAccreditation(ws, inv);
    const pep = inv.kyc && inv.kyc.pep;
    const was = v.decision.status;
    let st = 'pending';
    let why = '';
    if (v.identity.status === 'failed') {
      st = 'review';
      why = 'identity could not be verified';
    } else if (v.aml.status === 'match') {
      st = 'rejected';
      why = 'confirmed sanctions match';
    } else if (v.identity.status === 'review' || v.aml.status === 'potential_match' || (needAcc && ['review', 'rejected'].indexOf(v.accreditation.status) >= 0) || (pep && r.holdOnPep && v.identity.status === 'passed')) {
      st = 'review';
      why = v.identity.status === 'review' ? 'identity check flagged' : v.aml.status === 'potential_match' ? 'potential screening match' : pep && r.holdOnPep ? 'politically exposed person (enhanced due diligence)' : 'accreditation needs review';
    } else if (v.identity.status === 'passed' && v.aml.status === 'clear' && (!needAcc || accreditationValid(ws, inv))) {
      st = r.autoApprove ? 'approved' : 'review';
      why = r.autoApprove ? 'all checks passed' : 'all checks passed; approval is set to manual';
    }
    if (was === 'approved' && v.decision.at && !adverseSince(v, needAcc)) {
      // An approved investor stays approved while a re-screen waits for results or a late result agrees; only a new adverse result holds them.
      syncKyc(ws, inv);
      return v.decision;
    }
    if (was === 'rejected' && v.decision.manual) {
      // A person's decline stands until a person approves.
      syncKyc(ws, inv);
      return v.decision;
    }
    if (st !== was || !v.decision.at) {
      v.decision = { status: st, at: nowIso(), by: st === 'approved' && r.autoApprove ? 'automatic' : '', reason: why };
      if (st !== 'pending') log(ws, inv, st === 'approved' ? 'Investor approved automatically' : st === 'rejected' ? 'Investor not approved' : 'Investor held for review', why);
    }
    syncKyc(ws, inv);
    return v.decision;
  }
  /** After an approval: a failed or flagged check, or a potential match, that arrived since. */
  function adverseSince(v, needAcc) {
    const since = v.decision.at || '';
    const fresh = (x) => (x.completedAt || '') >= since;
    if (v.aml.status === 'match' || v.aml.status === 'potential_match') return true;
    if (fresh(v.identity) && ['failed', 'review'].indexOf(v.identity.status) >= 0) return true;
    return !!needAcc && fresh(v.accreditation) && ['review', 'rejected'].indexOf(v.accreditation.status) >= 0;
  }
  /** A person's decision from the AML/KYC page. Approving resolves what was flagged, so later results are judged on their own. */
  function decideManually(ws, inv, approve, note) {
    const v = vOf(inv);
    const actor = NS.app.actor();
    v.decision = { status: approve ? 'approved' : 'rejected', at: nowIso(), by: actor, manual: true, reason: note || (approve ? 'approved after review' : 'declined after review') };
    let accNote = '';
    if (approve) {
      const results = v.aml.results || [];
      results.forEach((r) => {
        if (r.status === 'potential_match') Object.assign(r, { status: 'clear', clearedHits: r.hits, hits: [], screenedAt: today(), note: `Cleared after review${note ? `: ${note}` : ''}`, by: actor });
      });
      if (results.length) refreshAml(v);
      else if (v.aml.status === 'potential_match') {
        // A potential match on file from before automated verification (no screening here yet): cleared by this review.
        Object.assign(v.aml, { status: 'clear', clearedHits: v.aml.hits || [], hits: [], note: `Cleared after review${note ? `: ${note}` : ''}`, by: actor });
        // syncKyc writes the screening fields only after a screening here, so the KYC record is told the match was cleared.
        if (inv.kyc && inv.kyc.screening === 'potential_match') inv.kyc = Object.assign({}, inv.kyc, { screening: 'clear', match: inv.kyc.pep ? inv.kyc.match : undefined });
      }
    }
    if (approve && v.identity.status === 'review') v.identity.status = 'passed';
    if (approve && v.accreditation.status === 'review') {
      const a = v.accreditation;
      const self = selfCertified(a);
      if (self && needsAccreditation(ws, inv)) {
        // Verification is required here and a self-certification is never one: the person approving verified it, so it is
        // recorded as the team's verification (as recordResult records a result the team got), no longer as the attestation.
        const basis = String(a.method || '').replace(/^Self-certified:\s*/, '') || (inv.accreditation || {}).basis || '';
        Object.assign(a, { connection: 'manual', how: 'manual', via: ws.tenant.support.team, certified: a.method || '', method: `Verified by the team after review${basis ? `: ${basis}` : ''}`, note: note || '', recordedBy: actor, completedAt: nowIso() });
        delete a.provider;
        delete a.reportedStatus;
        accNote = 'accreditation recorded as verified by the team';
      }
      a.status = 'verified';
      a.verifiedAt = today();
      // A self-certification kept as one lasts twelve months (finishOnboarding); a verification, the firm's validity period.
      a.expiresAt = selfCertified(a) ? NS.dates.addMonths(today(), 12) : addDays(today(), ruleDays(ensure(ws).rules, 'validDays'));
      if (!selfCertified(a)) inv.accreditation = Object.assign({}, inv.accreditation, { basis: (inv.accreditation || {}).basis || String(a.method || '').replace(/^Verified by the team after review:\s*/, '') || 'Verified by third party', date: a.verifiedAt, verifiedBy: via(ws, a, 'accreditation'), expires: a.expiresAt });
    }
    log(ws, inv, approve ? 'Investor approved after review' : 'Investor declined after review', [note || '', accNote].filter(Boolean).join('; '), actor);
    syncKyc(ws, inv);
    NS.app.save(true);
  }
  /** What the screening covered, from the connections that actually ran. */
  function listsText(v) {
    const results = v.aml.results || [];
    if (!results.length) return v.aml.provider === 'ofac' ? 'OFAC SDN and consolidated sanctions lists' : 'Sanctions (OFAC, UN, EU, UK), politically exposed persons and adverse media';
    return results.map((r) => (r.how === 'sandbox' ? 'Sandbox watchlist (simulated)' : r.how === 'ofac' ? 'U.S. Treasury OFAC SDN and consolidated sanctions lists' : r.via)).join('; ');
  }
  /** Write the result where the AML/KYC page and audit schedules read it. */
  function syncKyc(ws, inv) {
    const v = vOf(inv);
    const k = Object.assign({ owners: personOwners(inv) }, inv.kyc || {});
    const d = v.decision.status;
    k.status = d === 'approved' ? 'cleared' : d === 'review' ? 'review' : d === 'rejected' ? 'rejected' : v.identity.status === 'not_started' ? 'not_started' : 'pending';
    k.risk = k.risk || (k.pep ? 'High' : ['entity', 'trust', 'ira'].indexOf(inv.type) >= 0 ? 'Medium' : 'Low');
    if (v.identity.completedAt) k.verifiedOn = v.identity.completedAt.slice(0, 10);
    const idVia = via(ws, v.identity, 'identity');
    // Results from before connections keep the method already on file.
    k.method = idVia && (v.identity.connection || !k.method) ? `${idVia}${v.identity.ref ? ` (ref ${v.identity.ref})` : ''}` : k.method || '';
    if (v.aml.screenedAt) {
      if (monitored(v)) v.aml.nextScreen = ''; // watched by its provider: no calendar re-screen (plan 08-08)
      k.screenedOn = v.aml.screenedAt;
      k.screening = v.aml.status === 'clear' ? 'clear' : v.aml.status === 'pending' ? 'pending' : 'potential_match';
      k.lists = listsText(v);
      k.nextReview = v.aml.nextScreen;
      const hit = (v.aml.hits || [])[0];
      k.match = hit ? { list: hit.list, name: hit.listed || hit.name, score: hit.score, detail: `${hit.via || via(ws, v.aml, 'aml') || 'Screening'} returned a potential match${hit.detail ? `: ${hit.detail}` : '.'}` } : k.pep ? k.match : undefined;
    }
    inv.kyc = k;
  }
  /** Who needs attention: verifications waiting, reviews, re-screens due, accreditations expiring. */
  function due(ws) {
    const soon = today();
    const in14 = addDays(today(), 14);
    const out = { pending: [], review: [], rescreen: [], expiring: [], record: [] };
    ws.investors.forEach((inv) => {
      if (!recorded(inv)) return;
      const v = peek(inv);
      if (v.decision.status === 'review') out.review.push(inv);
      else if (v.decision.status === 'pending' && v.identity.status !== 'not_started') out.pending.push(inv);
      if (awaitingTeam(ws, inv).length) out.record.push(inv);
      if (!monitored(v) && v.aml.nextScreen && v.aml.nextScreen <= today()) out.rescreen.push(inv);
      if (v.accreditation.status === 'verified' && v.accreditation.expiresAt && v.accreditation.expiresAt <= in14 && v.accreditation.expiresAt >= soon) out.expiring.push(inv);
    });
    return out;
  }
  async function rescreenDue(ws) {
    if (pulling.busy) await pulling.busy; // never alongside the console's own run: it may already have re-screened some
    // An investor screened through the package is re-screened through the free Treasury connection alone, or left out when
    // the firm has none: the package provider is never called from here (G4).
    const list = due(ws).rescreen.filter((inv) => rescreenable(ws, inv));
    for (const inv of list) {
      if (packageScreened(peek(inv))) await rescreenWith(ws, inv, freeConn(ws));
      else await screen(ws, inv);
      decide(ws, inv);
    }
    NS.app.save(true);
    return list.length;
  }
  /**
   * One investor re-screened by a person on the AML/KYC page, by the rule "Run now" follows (G4): one screened through the
   * package through the free Treasury connection alone, or not at all when the firm has none (resolves to null, nothing
   * called); any other through every screening connection on. Resolves to { status } of what was written.
   */
  async function rescreenOne(ws, inv) {
    if (!packageScreened(peek(inv))) return screen(ws, inv);
    const x = freeConn(ws);
    if (!x) return null;
    const r = await rescreenWith(ws, inv, x);
    return { status: vOf(inv).aml.status, result: r };
  }
  /** Ask the integration server for the latest status of open checks and screenings. */
  /** Open checks the integration server will answer for. */
  function openRemote(inv) {
    if (!recorded(inv)) return false;
    const v = peek(inv);
    return ['identity', 'accreditation'].some((k) => v[k].status === 'pending' && v[k].ref && v[k].remote) || (v.aml.results || []).some((r) => r.status === 'pending' && r.ref && (r.how === 'server' || r.how === 'ofac'));
  }
  async function poll(ws, inv) {
    if (!serverUrl(ws) || !openRemote(inv)) return false;
    const v = vOf(inv);
    let changed = false;
    let asked = 0;
    let failed = null;
    const ask = async (path) => {
      asked++;
      try {
        return await api(ws, 'GET', path);
      } catch (e) {
        failed = e;
        return {};
      }
    };
    for (const kind of ['identity', 'accreditation']) {
      const x = v[kind];
      if (x.status !== 'pending' || !x.ref || !x.remote) continue;
      const r = await ask(`/v1/verifications/${encodeURIComponent(x.ref)}`);
      if (r.status && r.status !== 'pending') {
        await complete(ws, inv, kind, r.status, { method: r.method || x.method || '', detail: r.detail || '', expiresAt: r.expiresAt || '', screening: r.screening || null, evidence: Array.isArray(r.evidence) ? r.evidence : [], providerStatus: r.providerStatus || '' });
        changed = true;
      }
    }
    const open = (v.aml.results || []).filter((r) => r.status === 'pending' && r.ref && (r.how === 'server' || r.how === 'ofac'));
    let screened = false;
    for (const r of open) {
      const s = await ask(`/v1/screenings/${encodeURIComponent(r.ref)}`);
      if (s.status && s.status !== 'pending') {
        Object.assign(r, { status: normScreen(s.status, s.hits), hits: tagHits(s.hits, r.via), screenedAt: today(), error: '' });
        if (s.monitoring === true) r.monitoring = true;
        log(ws, inv, 'Screening result received', `${r.via}: ${resultText(r)}`);
        screened = true;
      }
    }
    if (failed && !changed && !screened && asked) throw failed;
    if (screened) {
      refreshAml(v);
      syncKyc(ws, inv);
      decide(ws, inv);
      NS.app.save(true);
      changed = true;
    }
    return changed;
  }
  /** Called when the investor signs at the end of onboarding. */
  async function finishOnboarding(ws, inv, form) {
    const v = vOf(inv);
    const ent = ['entity', 'trust', 'ira'].indexOf(form.type) >= 0;
    inv.kyc = Object.assign({}, inv.kyc, {
      owners: ent ? [{ name: ownerFull(form, 1), pct: Number(form.owner1pct) || 0 }].concat(ownerFull(form, 2) ? [{ name: ownerFull(form, 2), pct: Number(form.owner2pct) || 0 }] : []) : personOwners(inv),
      pep: form.pep === 'yes',
      risk: form.pep === 'yes' ? 'High' : ent ? 'Medium' : 'Low'
    });
    if (form.pep === 'yes') inv.kyc.match = { list: 'Self-declared politically exposed person', name: inv.contact, score: 1, detail: 'The investor disclosed a political connection during onboarding; enhanced due diligence is required before investing.' };
    // Screen once identity passes, and again if a name was added or corrected after the first screening (a beneficial
    // owner, an owner of a joint account, the investor's own name or the account's).
    if (v.identity.status === 'passed' && (v.aml.status === 'not_started' || screenNames(inv).some((n) => (v.aml.names || []).indexOf(n) < 0))) await screen(ws, inv);
    // Self-certification never replaces an accreditation another connection verified, or one still being checked.
    const acc = v.accreditation;
    const elsewhere = acc.connection !== 'self' && ['verified', 'pending', 'review'].indexOf(acc.status) >= 0;
    if (ensure(ws).use.accreditation.indexOf('self') >= 0 && form.accBasis && !elsewhere) {
      vOf(inv).accreditation = { status: needsAccreditation(ws, inv) ? 'review' : 'verified', method: `Self-certified: ${form.accBasis}`, connection: 'self', via: conn(ws, 'self').name, how: 'self', completedAt: nowIso(), verifiedAt: today(), expiresAt: NS.dates.addMonths(today(), 12) };
    }
    decide(ws, inv);
    syncKyc(ws, inv);
  }
  /** Before a subscription: is the investor verified, and accredited if this offering needs it? */
  function subscribeGate(ws, inv, offering, request) {
    if (!active(ws) || !inv) return null;
    // Plan 08-10: a representation good for this request stands in for the verification (and for the decision held only for it).
    if (request && offering && representationOk(ws, inv, offering, request)) return null;
    // Everyone but a legacy investor is gated on their decision, with or without a record of their own (without one, the
    // decision reads as their KYC on file has it: peek).
    if (!legacy(inv)) {
      const d = peek(inv).decision.status;
      if (d === 'pending') return { reason: 'Your identity verification is still in progress. You can subscribe once it is complete.' };
      if (d === 'review') return { reason: `Your verification is being reviewed by ${ws.tenant.support.team}. They will contact you if anything else is needed.` };
      if (d === 'rejected') return { reason: `Contact ${ws.tenant.support.team} about your account before subscribing.` };
    }
    if (needsAccreditation(ws, inv, offering) && !accreditationValid(ws, inv)) {
      const a = peek(inv).accreditation;
      const c506 = /506\(c\)/.test(((offering && offering.structure) || {}).exemption || '');
      const only = `This offering is open only to verified accredited investors${c506 ? ' (Rule 506(c))' : ''}.`;
      // A self-certification reads as "verified" but is not a verification: say so rather than calling it expired.
      if (selfCertified(a)) return { reason: `${only} A self-certification is not enough: verify your accreditation to subscribe.`, action: 'accreditation' };
      // Submitted and waiting (a provider's result, or a letter for the team to review): nothing more for the investor to do.
      const submitted = a.status === 'pending' || a.status === 'review';
      return { reason: submitted ? 'Your accreditation verification has been submitted and is being reviewed.' : a.status === 'verified' ? `Your accreditation verification expired on ${date(a.expiresAt)}. ${c506 ? 'Rule 506(c) offerings need' : 'This offering needs'} a current verification.` : `${only} Verify your accreditation to subscribe.`, action: submitted ? '' : 'accreditation' };
    }
    return null;
  }

  /* ---------- Investor-facing pieces (onboarding and the portal) ---------- */
  const CHIP = {
    not_started: ['iv-chip', 'Not started'],
    pending: ['iv-chip iv-wait', 'Submitted, waiting for the result'],
    passed: ['iv-chip iv-ok', 'Verified'],
    verified: ['iv-chip iv-ok', 'Verified'],
    clear: ['iv-chip iv-ok', 'Clear'],
    review: ['iv-chip iv-wait', 'Under review'],
    potential_match: ['iv-chip iv-wait', 'Under review'],
    failed: ['iv-chip iv-bad', 'Not verified'],
    rejected: ['iv-chip iv-bad', 'Not verified']
  };
  const chip = (st, name) => {
    const c = CHIP[st] || CHIP.not_started;
    return `<span class="${c[0]}">${c[1]}${name && st !== 'not_started' ? `<span class="iv-chip-via"> · ${h(name)}</span>` : ''}</span>`;
  };
  const startLabel = (kind) => (kind === 'identity' ? 'Verify my identity' : 'Verify my accreditation');
  const optionRows = (kind, opts, primary) =>
    `<ul class="iv-options">${opts
      .map(
        (x, i) => `<li class="iv-option"><div class="iv-option-text"><span class="iv-option-name">${h(x.name)}</span>${x.note ? `<span class="hint">${h(x.note)}</span>` : x.builtin === 'sandbox' ? '<span class="hint">Simulated, for trying the flow</span>' : x.builtin === 'manual' ? `<span class="hint">Upload a document for ${h(W().tenant.support.team)} to review</span>` : ''}</div><button class="btn${primary && i === 0 ? ' btn-primary' : ''}" type="button" data-action="iv-start" data-kind="${kind}" data-connection="${h(x.id)}">Continue with ${h(x.name)}</button></li>`
      )
      .join('')}</ul>`;
  // The last start the server refused, per investor and check, in memory only (cleared by the next start or a reload).
  const refusals = {};
  /** The verification panel inside the onboarding identity or accreditation step. */
  function stepPanel(ws, inv, kind) {
    const opts = options(ws, kind);
    const cur = peek(inv)[kind];
    // The accreditation panel is shown only where verification is required: a self-certification or an expired verification reads as not started, so the investor verifies.
    const v = kind === 'accreditation' && ['verified', 'pending', 'review'].indexOf(cur.status) >= 0 && !accDone(ws, inv, cur) ? { status: 'not_started' } : cur;
    const t = ws.tenant;
    const done = ['passed', 'verified', 'pending', 'review'].indexOf(v.status) >= 0;
    const what = kind === 'identity'
      ? 'Take a photo of your government-issued ID and a quick selfie. It takes about two minutes.'
      : 'Show that you are an accredited investor: income, net worth, a letter from your CPA, attorney or adviser, or an existing verification.';
    // The verification package (D-01, C-01): the provider's own page is seen only in the new tab, so the step names no one.
    const handled = (x) => (x.package ? 'A secure page opens in a new tab for this step.' : x.builtin === 'sandbox' ? 'This portal is in sandbox mode: the check is simulated.' : x.builtin === 'manual' ? `You upload a document and ${h(t.support.team)} reviews it.` : `Handled by ${h(x.name)} for ${h(t.shortName)}.`);
    const one = opts.length === 1 ? opts[0] : null;
    const url = v.status === 'pending' ? safeUrl(v.url) : '';
    // While an attempt through another connection (perhaps one since removed) is open, do not describe the remaining option as if it ran.
    const other = done && v.connection && one && v.connection !== one.id;
    watch(ws, inv, true);
    return `<div class="iv-panel field-wide" id="iv-${kind}">
      <div class="iv-row"><strong>${kind === 'identity' ? 'Identity check' : 'Accreditation check'}</strong>${chip(v.status, via(ws, v, kind))}</div>
      <p class="hint">${what}${one && !other ? ` ${handled(one)}` : ''}</p>
      ${one && one.note ? `<p class="hint">${h(one.note)}</p>` : ''}
      ${v.status === 'pending' && v.how === 'link' ? `<p class="hint iv-note">Submitted. ${h(t.shortName)} will confirm the result.${url ? ` <a href="${h(url)}" target="_blank" rel="noopener">Open ${h(v.via || 'the page')} again</a>` : ''}</p>` : ''}
      ${v.status === 'pending' && v.how === 'server' ? `<p class="hint iv-note">Finish in the tab that opened. This page updates when you are done.${url ? ` <a href="${h(url)}" target="_blank" rel="noopener">Open it again</a>` : ''}</p>` : ''}
      ${v.status === 'failed' || v.status === 'rejected' ? `<p class="field-error">We could not complete this check. Try again, or contact ${h(t.support.team)} at ${h(t.support.email)}.</p>` : ''}
      ${one ? `<button class="btn ${done ? '' : 'btn-primary'}" type="button" data-action="iv-start" data-kind="${kind}" data-connection="${h(one.id)}">${done ? 'Start again' : startLabel(kind)}</button>` : `<p class="iv-choose">${done ? 'Start again with' : 'Choose how to verify'}</p>${optionRows(kind, opts, !done)}`}
      ${refusals[`${inv.id}:${kind}`] ? `<p class="field-error iv-refused" role="alert">${h(refusals[`${inv.id}:${kind}`])}</p>` : ''}
    </div>`;
  }
  function canContinue(ws, inv, kind, offering, request) {
    const x = peek(inv)[kind];
    // Asked about accreditation only where verification is required (onboarding.js), so a self-certification or an expired verification does not do.
    if (kind === 'accreditation') return accDone(ws, inv, x, offering, request);
    return ['passed', 'verified', 'pending', 'review'].indexOf(x.status) >= 0;
  }
  /**
   * Verification dialogs give focus back to the button that opened them when
   * they close (the page re-renders meanwhile, so it is found again by selector).
   */
  let returnTo = '';
  function ivDialog(html, back) {
    returnTo = back || '';
    U.dialog(html, 'dlg-iv');
  }
  document.addEventListener(
    'close',
    (e) => {
      const d = e.target;
      if (!d || d.id !== 'dlg' || d.open || !returnTo) return;
      const sel = returnTo;
      returnTo = '';
      setTimeout(() => {
        const el = document.querySelector(sel);
        const a = document.activeElement;
        if (el && (!a || a === document.body || !document.contains(a))) el.focus();
      }, 0);
    },
    true
  );
  const opener = (kind, id) => `[data-action="iv-start"][data-kind="${kind}"]${id ? `[data-connection="${String(id).replace(/["\\]/g, '')}"]` : ':not([data-connection])'}`;
  /** Several connections on and no choice made yet (the subscribe page's button): ask which. */
  function chooserDialog(kind, opts, back) {
    ivDialog(
      `<div class="dlg-head"><div><h2>${kind === 'identity' ? 'Verify your identity' : 'Verify your accreditation'}</h2><p>Choose how to verify</p></div><div class="dlg-actions"><button class="icon-btn" type="button" data-action="close-dialog" aria-label="Close">${icon('close')}</button></div></div>
      <div class="dlg-body iv-dlg">${optionRows(kind, opts, true)}</div>`,
      back
    );
  }
  /** The simulated check (sandbox). */
  function sandboxDialog(kind, x, inv, back) {
    const accMethods = ['Income over $200,000 ($300,000 with spouse) in each of the last two years', 'Net worth over $1 million, excluding primary residence', 'Licensed professional (Series 7, 65 or 82)', 'Letter from a CPA, attorney, registered adviser or broker-dealer', 'Entity with over $5 million in assets', 'Existing verification from another platform'];
    ivDialog(
      `<div class="dlg-head"><div><h2>${kind === 'identity' ? 'Verify your identity' : 'Verify your accreditation'}</h2><p>${h(x.name)}</p></div><div class="dlg-actions"><button class="icon-btn" type="button" data-action="close-dialog" aria-label="Close">${icon('close')}</button></div></div>
      <div class="dlg-body iv-dlg">
        <p class="iv-sandbox">${icon('alert')}Sandbox: this simulates the check. No ID or financial documents are collected.</p>
        ${
          kind === 'identity'
            ? `<ol class="iv-steps"><li>Photo of the front of a driver’s license, passport or state ID</li><li>A selfie, matched to the ID photo</li><li>Checks of the ID and your details against public records</li></ol>`
            : `<fieldset class="field choice"><legend>How will ${h(inv.title)} verify?</legend>${accMethods.map((m, i) => `<label class="choice-row"><input type="radio" name="iv-method" value="${h(m)}"${i === 0 ? ' checked' : ''}><span>${h(m)}</span></label>`).join('')}</fieldset>`
        }
        <fieldset class="field choice iv-outcome"><legend>Test result</legend>
          ${(kind === 'identity' ? [['passed', 'Verified'], ['review', 'Needs review'], ['failed', 'Not verified']] : [['verified', 'Verified'], ['review', 'Needs more information'], ['rejected', 'Not accredited']]).map(([v, l], i) => `<label class="choice-row"><input type="radio" name="iv-outcome" value="${v}"${i === 0 ? ' checked' : ''}><span>${l}</span></label>`).join('')}
        </fieldset>
        <div class="ob-actions"><button class="btn" type="button" data-action="close-dialog">Cancel</button><button class="btn btn-primary" type="button" data-action="iv-sandbox-finish" data-kind="${kind}" data-connection="${h(x.id)}">Complete check</button></div>
      </div>`,
      back
    );
  }
  function uploadDialog(kind, x, back) {
    ivDialog(
      `<div class="dlg-head"><div><h2>${kind === 'identity' ? 'Upload your ID' : 'Upload a verification letter'}</h2><p>Reviewed by ${h(W().tenant.support.team)}</p></div><div class="dlg-actions"><button class="icon-btn" type="button" data-action="close-dialog" aria-label="Close">${icon('close')}</button></div></div>
      <div class="dlg-body iv-dlg">
        <p class="hint">${kind === 'identity' ? 'A clear photo of a driver’s license, passport or state ID.' : 'A letter from a CPA, attorney, registered investment adviser or broker-dealer, dated within the last 90 days, confirming that the investor is accredited.'}</p>
        <label class="field" for="iv-file"><span>File</span><input id="iv-file" type="file" accept="application/pdf,image/png,image/jpeg"></label>
        <div class="ob-actions"><button class="btn" type="button" data-action="close-dialog">Cancel</button><button class="btn btn-primary" type="button" data-action="iv-upload" data-kind="${kind}" data-connection="${h(x.id)}">Submit for review</button></div>
      </div>`,
      back
    );
  }
  function investorInView() {
    const ob = S().ui.ob;
    const id = (ob && ob.invId) || S().viewer;
    return W().investors.find((i) => i.id === id);
  }
  NS.actions['iv-start'] = async (el) => {
    const ws = W();
    const inv = investorInView();
    const kind = el.getAttribute('data-kind');
    if (!inv) return;
    const fromDialog = !!el.closest('#dlg');
    // From the chooser dialog, focus goes back to whatever opened the chooser.
    const back = fromDialog ? returnTo : opener(kind, el.getAttribute('data-connection'));
    if (fromDialog) U.closeDialog();
    const opts = options(ws, kind);
    const id = el.getAttribute('data-connection');
    if (!id && opts.length > 1) return chooserDialog(kind, opts, back);
    const x = opts.find((y) => y.id === id) || opts[0];
    delete refusals[`${inv.id}:${kind}`]; // a new start clears the last refusal
    // Open the tab while the click still counts as the investor's, so the browser does not block it.
    const tab = x.type === 'server' || x.type === 'link' ? window.open('', '_blank') : null;
    if (tab) tab.opener = null;
    try {
      const r = await start(ws, inv, kind, x.id);
      if (r.mode === 'live') {
        if (tab && r.url) tab.location.href = r.url;
        else if (tab) tab.close();
        U.toast(r.remote ? `${r.connection.name} opened in a new tab. This page updates when you finish.` : `${r.connection.name} opened in a new tab. Submitted: ${ws.tenant.shortName} will confirm the result.`);
        if (r.remote) watch(ws, inv);
      } else if (r.mode === 'upload') uploadDialog(kind, r.connection, back);
      else sandboxDialog(kind, r.connection, inv, back);
      NS.app.render();
    } catch (e) {
      if (tab) tab.close();
      if ((e && e.server) || x.package) {
        // The server's own sentence (plan 08-07). Nothing the investor can retry (a returned package, the start limit)
        // also gives the firm's contact, and so does every failed start of the verification package, whatever the
        // reason (a lost connection reads the plain sentence, never the raw error). The line stays until the next start.
        const said = e && e.server ? e.message : 'This check could not start. Please try again later.';
        const firm = x.package || (e && (e.status === 403 || e.status === 409)) ? ` Contact ${ws.tenant.support.team} at ${ws.tenant.support.email}.` : '';
        refusals[`${inv.id}:${kind}`] = `${said}${firm && !/[.!?]$/.test(said) ? '.' : ''}${firm}`;
        U.toast(said);
        NS.app.render();
      } else U.toast(`Could not start the check: ${e.message}`);
    }
  };
  NS.actions['iv-sandbox-finish'] = async (el) => {
    const kind = el.getAttribute('data-kind');
    const outcome = (document.querySelector('input[name="iv-outcome"]:checked') || {}).value || (kind === 'identity' ? 'passed' : 'verified');
    const method = (document.querySelector('input[name="iv-method"]:checked') || {}).value || '';
    const inv = investorInView();
    U.closeDialog();
    const ws = W();
    const x = conn(ws, el.getAttribute('data-connection')) || conn(ws, 'sandbox');
    vOf(inv)[kind] = { status: 'pending', connection: x.id, via: x.name, how: 'sandbox', ref: `sbx_${Date.now().toString(36)}`, startedAt: nowIso() };
    NS.app.render();
    await new Promise((r) => setTimeout(r, 600));
    await complete(ws, inv, kind, outcome, { method });
    NS.app.render();
    U.toast(RESULT[kind][outcome] || 'Check complete');
  };
  NS.actions['iv-upload'] = async (el) => {
    const kind = el.getAttribute('data-kind');
    const f = document.getElementById('iv-file');
    const file = f && f.files && f.files[0];
    if (!file) return U.toast('Choose a file first.');
    const inv = investorInView();
    const ws = W();
    const x = conn(ws, el.getAttribute('data-connection')) || conn(ws, 'manual');
    const id = `kyc-${inv.id}-${Date.now().toString(36)}`;
    try {
      if (NS.ops && NS.ops.files) await NS.ops.files.put(id, file);
    } catch (e) {
      /* stored with the record name only when the browser blocks storage */
    }
    U.closeDialog();
    vOf(inv)[kind] = { status: 'review', connection: x.id, via: x.name, how: 'manual', fileId: id, fileName: file.name, startedAt: nowIso(), method: kind === 'accreditation' ? 'Verification letter' : 'Uploaded ID' };
    log(ws, inv, `${kind === 'identity' ? 'ID' : 'Verification letter'} uploaded for review`, `${file.name} (${x.name})`, `${inv.title} (investor)`);
    decide(ws, inv);
    NS.app.save(true);
    NS.app.render();
    U.toast('Submitted for review');
  };
  /**
   * Poll the integration server for an investor's open checks and screenings:
   * every 5 seconds for two minutes after a check starts, then every 30 seconds
   * for half an hour. Pages that show verification resume it (slow) after a reload.
   */
  const watching = {};
  const FAST = 24;
  function watch(ws, inv, slow) {
    if (!serverUrl(ws) || !openRemote(inv)) return;
    const cur = watching[inv.id];
    if (cur) {
      if (!slow) cur.n = 0;
      return;
    }
    const job = (watching[inv.id] = { n: slow ? FAST : 0, fails: 0 });
    const tick = async () => {
      job.n++;
      try {
        if (await poll(ws, inv)) NS.app.render();
        job.fails = 0;
      } catch (e) {
        job.fails++;
      }
      if (W() !== ws || !openRemote(inv) || job.fails > 5 || job.n > FAST + 60) {
        delete watching[inv.id];
        return;
      }
      job.timer = setTimeout(tick, job.n < FAST ? 5000 : 30000);
    };
    job.timer = setTimeout(tick, slow ? 3000 : 5000);
  }
  /**
   * Resume polling for every investor with an open check (after a reload). In the sponsor's console (never on an
   * invitation's device) this also asks the server which checks changed since it last asked (pullChanged).
   */
  function resume(ws) {
    if (!active(ws) || !serverUrl(ws)) return;
    if (settleMonitored(ws)) setTimeout(() => W() === ws && NS.app.render(), 0); // local bookkeeping only: no connection
    ws.investors.forEach((inv) => watch(ws, inv, true));
    ongoing(ws);
  }

  /* ---------- Ongoing screening (plan 08-08, D-04): what the server learned after a check finished ---------- */
  const PULL_MS = 10 * 60 * 1000;
  const pulling = { key: '', at: 0, busy: null, timer: null };
  const BEGINNING = '1970-01-01T00:00:00.000Z';
  const ms = (s) => Date.parse(String(s || '')) || 0;
  /**
   * The server the sponsor confirmed with "Check connection" on the Integrations page (it answered, at this address): the
   * only one the console asks anything of by itself. An address that is only saved (never checked, or not reachable when
   * checked), and every address in the owner's preview, is never asked. Settings checked before plan 08-08 kept only the
   * status line, which then stands for the address saved.
   */
  const confirmed = (ws) => {
    const s = ensure(ws).server;
    return !!serverUrl(ws) && (s.confirmed === undefined ? /^Connected/.test(String(s.status || '')) : s.confirmed === serverUrl(ws));
  };
  /**
   * At console load and at most every ten minutes after (one run at a time): the changed checks. Only in the sponsor's
   * console with a server connected; an invitation's device never asks. Nothing it does shows an error: a pull that fails
   * asks again from the same time next time.
   */
  function ongoing(ws) {
    if (!ws || ws.invite || !active(ws) || !serverUrl(ws) || !confirmed(ws)) return null;
    if (pulling.busy) return pulling.busy;
    const key = `${ws.tenant.id}|${serverUrl(ws)}`;
    if (pulling.key === key && Date.now() - pulling.at < PULL_MS) return null;
    pulling.key = key;
    pulling.at = Date.now();
    clearTimeout(pulling.timer);
    pulling.busy = (async () => {
      let changed = false;
      try {
        changed = (await pullChanged(ws)) || changed;
      } catch (e) {
        /* asked again from the same time next time */
      }
      try {
        changed = (await autoRescreen(ws)) || changed;
      } catch (e) {
        /* tried once for this due date; the investor stays due with "Run now" */
      }
      if (changed && W() === ws) NS.app.render();
    })().finally(() => {
      pulling.busy = null;
      pulling.timer = setTimeout(() => W() === ws && ongoing(ws), PULL_MS);
    });
    return pulling.busy;
  }
  /**
   * C-06: when the firm's screening uses the free U.S. Treasury connection, investors due for re-screening are re-screened
   * through that connection alone, by themselves, when the console loads: one at a time, once per due date (a run that gets
   * no answer writes nothing and is not tried again for that date, so the investor stays due with "Run now"), each with one
   * change-log entry "Re-screened automatically". A sponsor's own paid connection and team screening never run by
   * themselves (their results stay as they were); an investor whose screening is monitored is never due. Runs inside
   * ongoing(), so never while another run is going. Resolves to whether anything was written.
   */
  async function autoRescreen(ws) {
    const x = freeConn(ws);
    if (!x || ws.invite || !serverUrl(ws)) return false;
    let n = 0;
    for (const inv of due(ws).rescreen) {
      const v = vOf(inv);
      const day = v.aml.nextScreen;
      if (v.aml.autoFor === day) continue;
      v.aml.autoFor = day; // kept before the call: a reload during the run, or a run that fails, does not try this date again
      NS.app.save(true);
      if (await rescreenWith(ws, inv, x, true)) {
        decide(ws, inv);
        n++;
      }
      NS.app.save(true);
    }
    return n > 0;
  }
  /**
   * An investor whose screening is watched by its provider keeps no calendar date (an import caps the date it was given, so
   * one may arrive with one): cleared at console load. Resolves to whether anything was written.
   */
  function settleMonitored(ws) {
    let n = 0;
    ws.investors.forEach((inv) => {
      if (!recorded(inv) || !monitored(inv.verify) || (!inv.verify.aml.nextScreen && !(inv.kyc && inv.kyc.nextReview))) return;
      inv.verify.aml.nextScreen = '';
      syncKyc(ws, inv);
      inv.kyc.nextReview = '';
      n++;
    });
    if (n) NS.app.save(true);
    return n > 0;
  }
  /** The hits a changed check carries, named for the reviewer: the server never sends the name screened, so the one screened when there was one. */
  function pulledHits(v, hits, viaName) {
    const names = v.aml.names || [];
    return tagHits(hits, viaName).map((x) => Object.assign(x, { name: x.name || (names.length === 1 ? names[0] : 'One of the names screened') }));
  }
  /**
   * GET /v1/checks/changed since the server's time of the last pull (ensure(ws).server.pulledAt; the beginning of time on the
   * first). Each check is matched to an investor by its id (a screening result's ref, the identity check's ref) and applied
   * only toward a hold: a screening that reads potential_match, an identity check that reads review. Never a clear: clearing
   * stays a person's action on the AML/KYC page, and a person's decision made after the server's change stands. Each
   * investor newly held gets one change-log entry "Monitoring alert". Resolves to whether anything changed.
   */
  async function pullChanged(ws) {
    const s = ensure(ws).server;
    // From the server's own time of the last pull, when it was this server; the beginning of time otherwise.
    let since = s.pulledAt && s.pulledFor === serverUrl(ws) ? s.pulledAt : BEGINNING;
    const checks = [];
    // The server lists at most 500 at a time, oldest first: the rest are asked for at once (a first pull of a large book).
    for (let page = 0; page < 20; page++) {
      const r = await api(ws, 'GET', `/v1/checks/changed?since=${encodeURIComponent(since)}&workspace=${encodeURIComponent(ws.tenant.id)}`);
      if (!r || !Array.isArray(r.checks)) break;
      checks.push(...r.checks);
      if (typeof r.now === 'string' && ms(r.now)) since = r.now;
      if (r.checks.length < 500) break;
    }
    const touched = [];
    checks.forEach((c) => {
      if (!c || typeof c.id !== 'string' || !c.id) return;
      const inv = ws.investors.find((i) => {
        if (!recorded(i)) return false;
        const v = peek(i);
        return c.table === 'verifications' ? v.identity.ref === c.id : (v.aml.results || []).some((x) => x.ref === c.id);
      });
      if (!inv) return;
      const v = vOf(inv);
      if (v.decision.manual && ms(v.decision.at) >= ms(c.changedAt)) return; // a person decided after this change
      let news = '';
      if (c.table === 'screenings') {
        const x = (v.aml.results || []).find((y) => y.ref === c.id);
        if (c.monitoring) x.monitoring = true;
        // Only a result that had come back clear is held again (one still waiting is poll's to finish).
        if (c.status !== 'potential_match' || x.status !== 'clear') return;
        Object.assign(x, { status: 'potential_match', hits: pulledHits(v, c.hits, x.via), screenedAt: today(), error: '' });
        news = `${x.via}: ${x.hits.length} new potential match${x.hits.length === 1 ? '' : 'es'}${x.hits.length ? ` (${x.hits.map((y) => `${y.listed || y.name} on ${y.list}`).join('; ')})` : ''}`;
      } else if (c.table === 'verifications' && c.kind === 'identity') {
        if (c.status !== 'review' || v.identity.status !== 'passed') return;
        const sc = c.screening && typeof c.screening === 'object' ? { status: normScreen(c.screening.status, c.screening.hits), hits: pulledHits(v, c.screening.hits, v.identity.via || 'Identity check') } : null;
        Object.assign(v.identity, { status: 'review', completedAt: nowIso() }, sc ? { screening: sc } : {});
        news = `${v.identity.via || 'Identity check'}: identity check needs review${sc && sc.hits.length ? ` (${sc.hits.map((y) => `${y.listed || y.name} on ${y.list}`).join('; ')})` : ''}`;
      } else return;
      const t = touched.find((y) => y.inv === inv);
      if (t) t.news.push(news);
      else touched.push({ inv, news: [news] });
    });
    s.pulledAt = since;
    s.pulledFor = serverUrl(ws);
    touched.forEach(({ inv, news }) => {
      refreshAml(vOf(inv));
      log(ws, inv, 'Monitoring alert', news.join('. '));
      syncKyc(ws, inv);
      decide(ws, inv);
    });
    NS.app.save(true);
    return touched.length > 0;
  }

  /* ---------- Console: the Integrations page ---------- */
  function pageState() {
    const u = S().ui;
    if (!u.iv) u.iv = { checking: false, showErrors: false, draft: null };
    return u.iv;
  }
  /** Before verification is turned on: every check has a connection, links are https, server connections have a server. */
  function problems(ws) {
    const c = ensure(ws);
    const out = [];
    CHECKS.forEach((k) => {
      if (!c.use[k].length) out.push(`Turn on at least one connection for ${KINDS[k].toLowerCase()}.`);
    });
    const used = c.connections.filter((x) => CHECKS.some((k) => c.use[k].indexOf(x.id) >= 0));
    used.forEach((x) => {
      if (x.type === 'link' && linkError(x.link)) out.push(`${x.name}: ${linkError(x.link)}`);
      if ((x.type === 'server' || x.builtin === 'ofac') && !serverUrl(ws)) out.push(`${x.name} needs your integration server. Add its address under Integration server, or turn it off.`);
    });
    return out;
  }
  const checkList = (checks) => checks.map((k) => SHORT[k]).join(', ');
  function summaryPanel(ws) {
    const c = ensure(ws);
    const r = c.rules;
    const item = (k) => {
      const on = c.use[k].map((id) => conn(ws, id));
      const warn = [];
      if (c.use[k].indexOf('sandbox') >= 0) warn.push('The sandbox is on: results are simulated. Turn it off before inviting real investors.');
      if (k === 'accreditation' && r.accreditationFor !== 'none' && on.length && on.every((x) => x.builtin === 'self')) warn.push('Self-certification is not enough for Rule 506(c) offerings. Investors in those offerings upload a letter for your team to review unless you turn on another connection.');
      if (on.some((x) => x.type === 'server' || x.builtin === 'ofac') && !serverUrl(ws)) warn.push('Needs your integration server (below).');
      return `<div><dt>${KINDS[k]}</dt><dd>${on.length ? `<span class="iv-sum-names">${on.map((x) => h(x.name)).join(', ')}</span>` : '<span class="cs-error">Nothing is on. Turn on at least one connection below.</span>'}<span class="cs-hint">${k === 'aml' ? 'Every connection runs; any potential match holds the investor for review.' : 'Investors choose when more than one is on.'}</span>${warn.map((w) => `<span class="iv-warn">${h(w)}</span>`).join('')}</dd></div>`;
    };
    return NS.consoleKit.panel('What runs for each check', `<dl class="iv-summary">${CHECKS.map(item).join('')}</dl>`);
  }
  function connectionsPanel(ws) {
    const c = ensure(ws);
    const cached = (x) => (c.server.connectors || []).find((y) => y.id === x.connector);
    const row = (x) => {
      const k = cached(x);
      const subs = [];
      if (x.type === 'builtin') subs.push(`<span class="sub">${h(BUILTIN[x.builtin].how)}</span>`);
      if ((x.builtin === 'ofac' || x.type === 'server') && !serverUrl(ws)) subs.push('<span class="sub iv-warn">Needs your integration server (below).</span>');
      if (x.type === 'server') subs.push(`<span class="sub">Connector <code>${h(x.connector)}</code>${k && k.missing && k.missing.length ? ` · <span class="cs-error">Missing on the server: ${k.missing.map((m) => h(m)).join(', ')}</span>` : ''}</span>`);
      if (x.type === 'link') subs.push(`<span class="sub iv-link">${h(x.link)}</span>`);
      if (x.note) subs.push(`<span class="sub">Investors see: ${h(x.note)}</span>`);
      const use = x.checks.map((k2) => `<label class="cs-check" for="ivu-${h(x.id)}-${k2}"><input id="ivu-${h(x.id)}-${k2}" type="checkbox" data-change="iv-use" data-id="${h(x.id)}" data-kind="${k2}"${c.use[k2].indexOf(x.id) >= 0 ? ' checked' : ''}><span>${SHORT[k2]}</span></label>`).join('');
      return `<tr data-conn="${h(x.id)}"><th scope="row"><span class="strong">${h(x.name)}</span>${subs.join('')}</th><td data-label="Connects through">${HOW[x.type]}</td><td data-label="Covers">${checkList(x.checks)}</td><td data-label="Used for"><div class="iv-use">${use}</div></td><td class="num nowrap iv-acts">${x.type === 'builtin' ? '' : `<button class="cs-btn cs-btn-small" type="button" data-action="iv-conn-edit" data-id="${h(x.id)}">Edit</button> <button class="cs-btn cs-btn-small" type="button" data-action="iv-conn-remove" data-id="${h(x.id)}">Remove</button>`}</td></tr>`;
    };
    const mine = c.connections.filter((x) => x.type !== 'builtin');
    return NS.consoleKit.panel(
      'Connections',
      `<p class="cs-hint iv-lede">Plug in the verification services you use: a connector on your integration server, or a hosted link from the provider. Add as many as you need for each check. Built-in options cannot be removed; turn them off instead.</p>
      <div class="tbl-scroll"><table class="cs-tbl iv-conns"><thead><tr><th scope="col">Connection</th><th scope="col">Connects through</th><th scope="col">Covers</th><th scope="col">Used for</th><th scope="col"><span class="sr-only">Actions</span></th></tr></thead><tbody>${mine.map(row).join('')}${c.connections.filter((x) => x.type === 'builtin').map(row).join('')}</tbody></table></div>`,
      `<button class="cs-btn" type="button" data-action="iv-conn-add">Add a connection</button>`
    );
  }
  /* ---------- Console: Email sending (plan 13-12, EM-06, C-01, C-11) ----------
   * The address the firm's emails go from, the DNS records its domain needs, and an honest status, read from and written
   * to the integration server (GET/PUT /v1/mail/sender, POST /v1/mail/sender/check, plan 13-03). The server keeps an
   * email waiting until the domain is Ready, and Check is what releases the waiting ones. Live sending stays "To be
   * confirmed" until the server reports it (MAIL_LIVE, set by the operator after production access and a real send).
   * Everything the server says is drawn as text. */
  const MAIL_WORDS = { not_set_up: 'Not set up', pending: 'Waiting for DNS records', ready: 'Ready' };
  const MAIL_BADGE = { not_set_up: 'cs-badge-mute', pending: 'cs-badge-warn', ready: 'cs-badge-ok' };
  function mailState() {
    const st = pageState();
    if (!st.mail) st.mail = { url: '', loading: false, data: null, draft: null, error: '', fieldError: '', busy: '', released: 0 };
    return st.mail;
  }
  /** notices@ the firm's own domain (its investor support address's). */
  const suggestedFrom = (ws) => {
    const d = String(((ws.tenant || {}).support || {}).email || '').split('@')[1] || '';
    return d ? `notices@${d}` : '';
  };
  const cleanSender = (d) => ({
    address: String(d.address || ''),
    status: ['not_set_up', 'pending', 'ready', 'failed'].indexOf(d.status) >= 0 ? d.status : 'pending',
    detail: String(d.detail || ''),
    records: (Array.isArray(d.records) ? d.records : []).filter((r) => r && typeof r === 'object').map((r) => ({ type: String(r.type || ''), name: String(r.name || ''), value: String(r.value || '') })),
    live: d.live === true
  });
  /** The server's own sentence; a reply that never came says so plainly. */
  const mailSaid = (e) => (e && e.status ? e.message : 'The integration server could not be reached.');
  const onPage = () => S().route === 'console-integrations';
  async function mailLoad(ws) {
    const m = mailState();
    const url = serverUrl(ws);
    m.url = url;
    m.loading = true;
    m.error = '';
    try {
      const d = await api(ws, 'GET', `/v1/mail/sender?workspace=${encodeURIComponent(ws.tenant.id)}`);
      if (m.url !== url) return;
      m.data = cleanSender(d);
    } catch (e) {
      if (m.url !== url) return;
      m.error = mailSaid(e);
    }
    m.loading = false;
    if (onPage()) NS.app.render();
  }
  function mailPanel(ws) {
    const url = serverUrl(ws);
    // Without a server: one line, and no request is made.
    if (!url) return '<section class="cs-panel" id="iv-mail" aria-labelledby="iv-mail-h"><div class="cs-panel-head"><h2 id="iv-mail-h">Email sending</h2></div><p class="cs-hint">Sending from your own domain needs your integration server.</p></section>';
    const m = mailState();
    if (m.url !== url && !m.loading) {
      m.data = null;
      m.draft = null;
      m.fieldError = '';
      m.released = 0;
      m.url = url;
      m.loading = true;
      Promise.resolve().then(() => mailLoad(ws));
    }
    const d = m.data;
    const value = m.draft !== null ? m.draft : d && d.address ? d.address : suggestedFrom(ws);
    const fe = m.fieldError;
    const status = !d ? '' : d.status === 'failed' ? d.detail || 'A record does not match; check it was copied exactly.' : MAIL_WORDS[d.status];
    const rec = (r, i) => {
      const item = (k, label, v, copy) =>
        `<div><dt>${label}</dt><dd>${copy ? `<code class="sd-link ms-${k}" id="ms-${k}-${i}">${h(v)}</code><span class="cs-row ms-copy-row"><button class="cs-btn cs-btn-small" type="button" data-action="ms-copy" data-for="ms-${k}-${i}" aria-label="Copy the ${label.toLowerCase()} of record ${i + 1}">Copy</button><span class="cs-hint ms-said" aria-live="polite"></span></span>` : `<span class="ms-${k}">${h(v)}</span>`}</dd></div>`;
      return `<li class="ms-rec" style="border: 1px solid var(--line); border-radius: var(--r-inner); padding: var(--space-sm) var(--space-md)"><dl class="cs-kv" style="grid-template-columns: minmax(0, 1fr)">${item('type', 'Type', r.type, false)}${item('name', 'Name', r.name, true)}${item('value', 'Value', r.value, true)}</dl></li>`;
    };
    const set = !!d && d.status !== 'not_set_up';
    const body = `<form class="ms-form" data-form="ms-setup" novalidate>
        <div class="cs-row" style="align-items: flex-end; flex-wrap: wrap">
          <label class="cs-field" for="ms-from" style="flex: 1 1 16rem; min-width: 0"><span>From address</span><input id="ms-from" type="email" inputmode="email" autocomplete="off" spellcheck="false" value="${h(value)}" data-input="ms-from"${fe ? ' aria-invalid="true" aria-describedby="ms-from-err"' : ''}${m.busy ? ' disabled' : ''}>${fe ? `<span class="cs-error" id="ms-from-err">${h(fe)}</span>` : ''}</label>
          <button class="cs-btn" type="submit"${m.busy ? ' disabled' : ''}>Set up</button>
        </div>
      </form>
      ${!status ? '' : d.status === 'failed' ? `<p class="cs-error ms-state" id="ms-status" tabindex="-1">${h(status)}</p>` : `<p class="ms-state"><span class="cs-badge ${MAIL_BADGE[d.status]}" id="ms-status" tabindex="-1">${h(status)}</span></p>`}
      ${m.error ? `<p class="cs-error" id="ms-error" role="alert">${h(m.error)}</p>` : ''}
      ${d && d.records.length && d.status !== 'ready' ? `<p class="cs-hint">Add these records where your domain's DNS is managed, then choose Check.</p>` : ''}
      ${d && d.records.length ? `<ul class="cs-list ms-records" style="list-style: none; padding-left: 0; gap: var(--space-md)">${d.records.map(rec).join('')}</ul>` : ''}
      ${set ? `<div class="cs-row"><button class="cs-btn" type="button" data-action="ms-check"${m.busy ? ' disabled' : ''}>${m.busy === 'check' ? 'Checking…' : 'Check'}</button></div>` : ''}
      ${d && d.status !== 'ready' ? `<p class="cs-hint ms-until">Until then, emails wait on your integration server and are not sent.</p>${set ? '<p class="cs-hint">Once the status is Ready, Check releases them.</p>' : ''}` : ''}
      ${m.released > 0 ? `<p class="cs-hint ms-released">${m.released} waiting email${m.released === 1 ? '' : 's'} released for sending.</p>` : ''}
      ${d && !d.live ? '<p class="cs-hint ms-live">Live sending: To be confirmed</p>' : ''}`;
    return `<section class="cs-panel" id="iv-mail" aria-labelledby="iv-mail-h"><div class="cs-panel-head"><h2 id="iv-mail-h">Email sending</h2></div>${body}</section>`;
  }
  NS.changes['ms-from'] = (el) => {
    mailState().draft = el.value;
  };
  NS.forms['ms-setup'] = async (f) => {
    const ws = W();
    const m = mailState();
    if (m.busy || !serverUrl(ws)) return;
    const input = f.querySelector('#ms-from');
    const address = String(input ? input.value : m.draft || '').trim();
    m.busy = 'setup';
    m.fieldError = '';
    m.error = '';
    NS.app.render();
    let ok = false;
    try {
      const d = await api(ws, 'PUT', '/v1/mail/sender', { workspace: ws.tenant.id, address });
      m.data = cleanSender(Object.assign({}, m.data || {}, d, { detail: d.detail || '' }));
      m.draft = null;
      m.released = 0;
      ok = true;
      NS.consoleKit.audit('Email sending address set up', `${m.data.address}: ${MAIL_WORDS[m.data.status] || m.data.status}`);
      NS.app.save(true);
    } catch (e) {
      m.fieldError = mailSaid(e);
    }
    m.busy = '';
    if (!onPage()) return;
    NS.app.render();
    const el = document.getElementById(ok ? 'ms-status' : 'ms-from');
    if (el) el.focus();
  };
  NS.actions['ms-check'] = async () => {
    const ws = W();
    const m = mailState();
    if (m.busy || !serverUrl(ws)) return;
    m.busy = 'check';
    m.error = '';
    NS.app.render();
    try {
      const d = await api(ws, 'POST', '/v1/mail/sender/check', { workspace: ws.tenant.id });
      m.data = cleanSender(Object.assign({}, m.data || {}, d));
      m.released = Math.max(0, Math.round(Number(d.released) || 0));
      NS.consoleKit.audit('Email sending checked', `${m.data.status === 'failed' ? m.data.detail : MAIL_WORDS[m.data.status]}${m.released ? `; ${m.released} waiting email${m.released === 1 ? '' : 's'} released` : ''}`);
      NS.app.save(true);
    } catch (e) {
      m.error = mailSaid(e);
    }
    m.busy = '';
    if (!onPage()) return;
    NS.app.render();
    const el = document.getElementById('ms-status') || document.getElementById('ms-error');
    if (el) el.focus();
  };
  /** Copy a record's name or value; where the clipboard is refused, it is left selected with a short line, no error. */
  NS.actions['ms-copy'] = (el) => {
    const target = document.getElementById(el.getAttribute('data-for'));
    if (!target) return;
    const value = target.textContent;
    const said = el.parentElement ? el.parentElement.querySelector('.ms-said') : null;
    const say = (t) => {
      if (said) said.textContent = t;
    };
    const select = () => {
      try {
        const r = document.createRange();
        r.selectNodeContents(target);
        const s = window.getSelection();
        s.removeAllRanges();
        s.addRange(r);
      } catch (e) {
        /* the selection is a help only */
      }
      say('Selected: copy it from the menu.');
    };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(value).then(() => say('Copied'), select);
      else select();
    } catch (e) {
      select();
    }
  };
  /* ---------- Console: CRM (plan 17-05; CRM-01, CRM-03, CRM-11, CRM-14, CRM-15; PD-20..PD-23) ----------
   * The firm's CRM connection, read from and written to the integration server's /v1/crm routes (plans 17-01..17-03).
   * Live only on a console the server serves (the person's own session: PD-20); with a shared token or no server it is one
   * line and no request is made. The CRM's name appears only inside this served panel (D-02, CRM-14). The access key is
   * typed into a password field, sent once and never kept: the field is drawn empty after every answer. Everything the
   * server or the CRM says (pipelines, stages, sentences, names) is drawn as text. */
  const CRM_STEPS = [['invited', 'Invited'], ['started', 'Started'], ['signed', 'Signed'], ['accredited', 'Accredited'], ['funded', 'Funded'], ['cancelled', 'Cancelled']];
  const CRM_ACTIONS = { create: 'Created', update: 'Updated', link: 'Linked', stage: 'Stage changed', cancel: 'Cancelled' };
  function crmState() {
    const st = pageState();
    if (!st.crm) st.crm = { loading: false, loaded: false, data: null, pipes: null, log: [], draft: null, busy: '', error: '', keyError: '' };
    return st.crm;
  }
  const str = (x) => (typeof x === 'string' ? x : typeof x === 'number' && Number.isFinite(x) ? String(x) : '');
  const count = (x) => Math.max(0, Math.round(Number(x) || 0));
  const cleanCrm = (d) => {
    d = d && typeof d === 'object' ? d : {};
    const s = d.settings && typeof d.settings === 'object' ? d.settings : {};
    const c = d.counts && typeof d.counts === 'object' ? d.counts : {};
    return {
      connected: d.connected === true,
      label: str(d.label),
      account: d.account && typeof d.account === 'object' ? { id: str(d.account.id), domain: str(d.account.domain) } : null,
      status: ['ok', 'needs_attention', 'not_connected'].indexOf(d.status) >= 0 ? d.status : 'not_connected',
      detail: str(d.detail),
      settings: { pipelineId: str(s.pipelineId), stages: Object.fromEntries(CRM_STEPS.map(([k]) => [k, str((s.stages || {})[k])])), on: s.on === true },
      counts: { contacts: count(c.contacts), deals: count(c.deals), removed: count(c.removed), failed: count(c.failed) },
      lastRunAt: str(d.lastRunAt),
      live: d.live === true
    };
  };
  const cleanPipes = (d) => ({
    pipelines: (Array.isArray(d && d.pipelines) ? d.pipelines : []).filter((p) => p && typeof p === 'object').map((p) => ({ id: str(p.id), label: str(p.label), stages: (Array.isArray(p.stages) ? p.stages : []).filter((s) => s && typeof s === 'object').map((s) => ({ id: str(s.id), label: str(s.label) })) })),
    suggested: d && d.suggested && typeof d.suggested === 'object' ? d.suggested : {}
  });
  const cleanLog = (list) =>
    (Array.isArray(list) ? list : []).filter((e) => e && typeof e === 'object').map((e) => ({ at: str(e.at), key: str(e.key), kind: e.kind === 'deal' ? 'deal' : 'contact', action: str(e.action), fields: Array.isArray(e.fields) ? e.fields.map(str) : [], status: str(e.status), sentence: str(e.sentence), name: str(e.person && e.person.name) }));
  /** One call on the person's session; a stale sign-in asks for the password and tries once more (PD-23, diy.js teamCall). */
  async function crmCall(method, path, body) {
    const run = () => NS.session.api(method, path, body);
    try {
      return await run();
    } catch (e) {
      if (e.status === 401 && e.code === 'fresh' && (await NS.session.confirmPassword())) return run();
      throw e;
    }
  }
  const crmSaid = (e) => (e && e.status ? e.message : 'The integration server could not be reached.');
  async function crmLoad() {
    const m = crmState();
    m.loading = true;
    try {
      m.data = cleanCrm(await crmCall('GET', '/v1/crm'));
      if (!m.data.connected) {
        m.pipes = null;
        m.draft = null;
      } else if (!m.pipes && m.data.status === 'ok') {
        try {
          m.pipes = cleanPipes(await crmCall('GET', '/v1/crm/pipelines'));
        } catch (e) {
          m.error = crmSaid(e);
        }
      }
      try {
        m.log = cleanLog((await crmCall('GET', '/v1/crm/log')).entries);
      } catch (e) {
        m.log = [];
      }
    } catch (e) {
      m.error = crmSaid(e);
    }
    m.loading = false;
    m.loaded = true;
    if (onPage()) NS.app.render();
  }
  /** After a sync is asked for: the status and the log read again once the run has had time to finish. */
  const crmLater = () => setTimeout(() => onPage() && !crmState().loading && crmLoad(), 2000);
  /** The map on screen: the person's unsaved choice, else the saved one, else the first pipeline with its suggested stages. */
  function crmMap(m) {
    const pipes = (m.pipes && m.pipes.pipelines) || [];
    if (m.draft && pipes.some((p) => p.id === m.draft.pipelineId)) return m.draft;
    const s = m.data.settings;
    if (s.pipelineId && pipes.some((p) => p.id === s.pipelineId)) return { pipelineId: s.pipelineId, stages: Object.assign({}, s.stages) };
    const first = pipes[0];
    if (!first) return { pipelineId: '', stages: {} };
    return { pipelineId: first.id, stages: Object.assign({}, m.pipes.suggested[first.id] || {}) };
  }
  const crmWhen = (at) => {
    const t = new Date(at);
    return Number.isNaN(t.getTime()) ? '' : `${date(at.slice(0, 10))} ${t.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  };
  function crmPanel(ws) {
    const wrap = (body) => `<section class="cs-panel" id="iv-crm" aria-labelledby="iv-crm-h"><div class="cs-panel-head"><h2 id="iv-crm-h">CRM</h2></div>${body}</section>`;
    // Plan 17-04 (D-04, PD-29): the CRM file, in every mode; a separate element after the one line.
    const fileRow = `<div class="cs-row"><button class="cs-btn" style="min-height: 44px" type="button" data-action="crm-export"${crmState().busy ? ' disabled' : ''}>Download CRM file</button></div><p class="cs-hint">A spreadsheet file of the same fields, for any CRM.</p>`;
    // PD-20: a shared token or no server: one line, no request, no vendor name.
    if (!SERVED()) return wrap(`<p class="cs-hint" id="iv-crm-line">${serverUrl(ws) ? 'Connecting your CRM needs the portal opened from your integration server, with your own sign-in.' : 'Connecting your CRM needs your integration server.'}</p>${fileRow}`);
    const m = crmState();
    if (!m.loaded && !m.loading) {
      m.loading = true;
      Promise.resolve().then(crmLoad);
    }
    const d = m.data;
    const busy = m.busy ? ' disabled' : '';
    const out = [];
    if (d && d.connected && d.status === 'needs_attention') out.push(`<p class="cs-error" id="crm-attention" role="alert">Needs attention: ${h(d.detail)}</p>`);
    if (d && d.connected && d.status === 'ok' && d.account) out.push(`<p id="crm-status">Connected to HubSpot account ${h(d.account.id)} (${h(d.account.domain)}).</p>`);
    if (d && (!d.connected || d.status === 'needs_attention')) {
      const fe = m.keyError;
      out.push(`<form class="crm-connect" data-form="crm-connect" novalidate>
        <div class="cs-row" style="align-items: flex-end; flex-wrap: wrap">
          <label class="cs-field" for="crm-key" style="flex: 1 1 16rem; min-width: 0"><span>Access key</span><input id="crm-key" type="password" autocomplete="off" spellcheck="false"${fe ? ' aria-invalid="true" aria-describedby="crm-key-err"' : ''}${busy}>${fe ? `<span class="cs-error" id="crm-key-err">${h(fe)}</span>` : ''}<span class="cs-hint">In HubSpot, make a service key that can read and change contacts and deals and add their properties, then paste it here. The exact steps are to be confirmed.</span></label>
          <button class="cs-btn" style="min-height: 44px" type="submit"${busy}>${m.busy === 'connect' ? 'Connecting…' : 'Connect'}</button>
        </div>
      </form>`);
    }
    if (d && d.connected && d.status === 'ok' && m.pipes) {
      const map = crmMap(m);
      const pipe = m.pipes.pipelines.find((p) => p.id === map.pipelineId);
      const opt = (v, text, sel) => `<option value="${h(v)}"${sel ? ' selected' : ''}>${h(text)}</option>`;
      const on = d.settings.on;
      out.push(`<form class="crm-map" data-form="crm-settings" novalidate>
        <div class="cs-grid cs-grid-3">
          <label class="cs-field" for="crm-pipeline"><span>Pipeline</span><select id="crm-pipeline" data-change="crm-map"${busy}>${m.pipes.pipelines.map((p) => opt(p.id, p.label, p.id === map.pipelineId)).join('')}</select></label>
          ${CRM_STEPS.map(([k, label]) => `<label class="cs-field" for="crm-stage-${k}"><span>${label}</span><select id="crm-stage-${k}" data-step="${k}" data-change="crm-map"${busy}>${opt('', 'Not mapped', !map.stages[k])}${(pipe ? pipe.stages : []).map((s) => opt(s.id, s.label, s.id === map.stages[k])).join('')}</select></label>`).join('')}
        </div>
        <div class="cs-row" style="flex-wrap: wrap">${on ? `<button class="cs-btn cs-btn-primary" style="min-height: 44px" type="submit"${busy}>Save</button><button class="cs-btn" style="min-height: 44px" type="button" data-action="crm-stop"${busy}>Stop syncing</button><button class="cs-btn" style="min-height: 44px" type="button" data-action="crm-sync"${busy}>Sync now</button>` : `<button class="cs-btn cs-btn-primary" style="min-height: 44px" type="submit"${busy}>Start syncing</button>`}</div>
      </form>`);
    }
    if (d && d.connected) out.push(`<div class="cs-row"><button class="cs-btn" style="min-height: 44px" type="button" data-action="crm-disconnect"${busy}>Disconnect</button></div>`);
    if (m.error) out.push(`<p class="cs-error" id="crm-error" role="alert">${h(m.error)}</p>`);
    if (d && (d.connected || d.account)) {
      const c = d.counts;
      if (c.contacts || c.deals || c.removed || c.failed || d.lastRunAt) out.push(`<p class="cs-hint" id="crm-counts">${c.contacts} contacts, ${c.deals} deals, ${c.removed} removed in your CRM, ${c.failed} failed.${d.lastRunAt ? `<br>Last run ${h(crmWhen(d.lastRunAt))}` : ''}</p>`);
    }
    if (m.log.length) {
      const newest = {};
      const row = (e) => {
        const first = !newest[e.key];
        newest[e.key] = true;
        const outcome = e.status === 'sent' ? 'Sent' : e.status === 'failed' ? `Failed: ${h(e.sentence)}` : e.status === 'waiting' ? 'Waiting' : e.status === 'removed' ? `Removed in your CRM${first && d && d.connected ? ` <button class="cs-btn cs-btn-small" type="button" style="min-height: 44px" data-action="crm-relink" data-key="${h(e.key)}"${busy}>Link again</button>` : ''}` : h(e.status);
        return `<li><span class="cs-muted">${h(crmWhen(e.at))}</span> · <strong>${h(e.name)}</strong> · ${e.kind === 'deal' ? 'Deal' : 'Contact'} · ${h(CRM_ACTIONS[e.action] || e.action)}${e.fields.length ? ` · ${h(e.fields.join(', '))}` : ''} · ${outcome}</li>`;
      };
      out.push(`<h3>Sync log</h3><ul class="cs-list crm-log">${m.log.slice(0, 20).map(row).join('')}</ul>`);
    }
    if (d && !d.connected && (d.account || d.lastRunAt)) out.push(`<div class="cs-row"><button class="cs-btn" style="min-height: 44px" type="button" data-action="crm-forget"${busy}>Forget this CRM's records</button></div>`);
    out.push(fileRow);
    out.push(`<p class="cs-hint">Sent: names, email addresses, phone numbers, offerings, commitment amounts and onboarding stages. Never sent: taxpayer numbers, bank details, ID documents or accreditation evidence.</p>
      <p class="cs-hint">People with access to your HubSpot account see the synced fields there, whatever their role in this portal.</p>
      <p class="cs-hint">Investors who turned offering emails off in the portal are marked "Offering emails turned off in the portal" in HubSpot: leave them out of your offering emails there. Email-law handling: To be confirmed with counsel.</p>
      <p class="cs-hint">Deleting an investor here does not delete them in HubSpot: handle an erasure request in both places.</p>
      ${d && d.live ? '' : '<p class="cs-hint crm-live">Live connection: To be confirmed</p>'}
      <p class="cs-hint">Privacy notice for investors: To be confirmed with counsel</p>`);
    return wrap(out.join(''));
  }
  /** The person's choice in the map, kept across renders; a new pipeline starts from its suggested stages. */
  NS.changes['crm-map'] = (el) => {
    const m = crmState();
    if (!m.pipes || !m.data) return;
    const was = crmMap(m);
    if (el.id === 'crm-pipeline') m.draft = { pipelineId: el.value, stages: Object.assign({}, m.pipes.suggested[el.value] || {}) };
    else m.draft = { pipelineId: was.pipelineId, stages: Object.assign({}, was.stages, { [el.getAttribute('data-step')]: el.value }) };
    NS.app.render();
  };
  /** Save the map with syncing on or off; nothing is sent to the CRM until syncing is on. */
  async function crmSettings(on) {
    const m = crmState();
    if (m.busy || !SERVED() || !m.data || !m.pipes) return;
    const map = crmMap(m);
    const started = on && !m.data.settings.on;
    m.busy = 'settings';
    m.error = '';
    NS.app.render();
    try {
      m.data = cleanCrm(await crmCall('PUT', '/v1/crm/settings', { pipelineId: map.pipelineId, stages: Object.fromEntries(CRM_STEPS.map(([k]) => [k, map.stages[k] || ''])), on }));
      m.draft = null;
      if (started) {
        await crmCall('POST', '/v1/crm/sync', {});
        crmLater();
      }
    } catch (e) {
      m.error = crmSaid(e);
    }
    m.busy = '';
    if (onPage()) NS.app.render();
  }
  NS.forms['crm-connect'] = async (f) => {
    const m = crmState();
    if (m.busy || !SERVED()) return;
    const input = f.querySelector('#crm-key');
    const key = String(input ? input.value : '').trim();
    if (input) input.value = '';
    m.busy = 'connect';
    m.keyError = '';
    m.error = '';
    NS.app.render();
    let ok = false;
    try {
      m.data = cleanCrm(await crmCall('PUT', '/v1/crm/connection', { key }));
      m.pipes = null;
      m.draft = null;
      ok = true;
    } catch (e) {
      m.keyError = crmSaid(e);
    }
    m.busy = '';
    if (ok) await crmLoad();
    if (!onPage()) return;
    NS.app.render();
    const el = document.getElementById(ok ? 'crm-status' : 'crm-key');
    if (el) el.focus();
  };
  NS.forms['crm-settings'] = () => crmSettings(true);
  NS.actions['crm-stop'] = () => crmSettings(false);
  NS.actions['crm-sync'] = async () => {
    const m = crmState();
    if (m.busy || !SERVED()) return;
    m.error = '';
    try {
      await crmCall('POST', '/v1/crm/sync', {});
      U.toast('Sync started.');
      crmLater();
    } catch (e) {
      m.error = crmSaid(e);
      if (onPage()) NS.app.render();
    }
  };
  NS.actions['crm-relink'] = async (el) => {
    const m = crmState();
    if (m.busy || !SERVED()) return;
    m.error = '';
    try {
      await crmCall('POST', '/v1/crm/sync', { relink: el.getAttribute('data-key') });
      crmLater();
    } catch (e) {
      m.error = crmSaid(e);
      if (onPage()) NS.app.render();
    }
  };
  /** Disconnect and Forget ask first (a dialog); the dialog's button runs the same action with data-confirm. */
  function crmAsk(action, title, text, button) {
    U.dialog(
      `<div class="dlg-head"><div><h2>${title}</h2></div><div class="dlg-actions"><button class="icon-btn" type="button" data-action="close-dialog" aria-label="Close">${icon('close')}</button></div></div>
      <div class="dlg-body iv-dlg">
        <p>${text}</p>
        <div class="cs-row cs-row-end"><button class="cs-btn" style="min-height: 44px" type="button" data-action="close-dialog">Cancel</button><button class="cs-btn cs-btn-primary" style="min-height: 44px" type="button" data-action="${action}" data-confirm="1">${button}</button></div>
      </div>`,
      'dlg-iv'
    );
  }
  async function crmEnd(el, method, path, ask) {
    const m = crmState();
    if (m.busy || !SERVED()) return;
    if (!el.getAttribute('data-confirm')) return ask();
    U.closeDialog();
    m.busy = 'end';
    m.error = '';
    NS.app.render();
    try {
      m.data = cleanCrm(await crmCall(method, path, {}));
      m.pipes = null;
      m.draft = null;
    } catch (e) {
      m.error = crmSaid(e);
    }
    m.busy = '';
    await crmLoad();
  }
  /**
   * 'Download CRM file' (plan 17-04; D-04, CRM-18, PD-29..PD-31): served, the server's file (GET /v1/crm/export, logged by
   * the server); with a shared token or no server, the same file built here by assets/js/crm-map.js rows() and csv() and
   * logged in the console's own change log. With a token the server's offering-email choices are read first (PD-30).
   */
  NS.actions['crm-export'] = async () => {
    const m = crmState();
    if (m.busy) return;
    const ws = W();
    if (SERVED()) {
      try {
        const r = await crmCall('GET', '/v1/crm/export');
        await U.download(str(r && r.filename) || `crm-contacts-${today()}.csv`, str(r && r.csv), { mime: 'text/csv' });
      } catch (e) {
        U.toast(crmSaid(e));
      }
      return;
    }
    let stale = false;
    if (serverUrl(ws)) {
      try {
        const r = await api(ws, 'GET', `/v1/messages/preferences?workspace=${encodeURIComponent(ws.tenant.id)}`);
        if (NS.emails && NS.emails.applyPrefs(ws, r && r.preferences)) NS.app.save(true);
      } catch (e) {
        stale = true;
      }
    }
    const rows = NS.crmMap.rows(ws, [], () => false);
    NS.consoleKit.audit('CRM file downloaded', `${rows.length} rows`);
    await U.download(`crm-contacts-${today()}.csv`, NS.crmMap.csv(rows), { mime: 'text/csv' });
    if (stale) U.toast('The offering-email column shows the choices last read from your server.');
  };
  NS.actions['crm-disconnect'] = (el) => crmEnd(el, 'DELETE', '/v1/crm/connection', () => crmAsk('crm-disconnect', 'Disconnect your CRM?', 'The access key is deleted now; what was synced stays in HubSpot.', 'Disconnect'));
  NS.actions['crm-forget'] = (el) => crmEnd(el, 'POST', '/v1/crm/forget', () => crmAsk('crm-forget', 'Forget what this portal sent to your CRM?', 'Links and the sync log are deleted here; nothing is deleted in HubSpot.', 'Forget'));
  NS.views['console-integrations'] = {
    mode: 'console',
    edition: 'diy',
    render() {
      const K = NS.consoleKit;
      const ws = W();
      const c = ensure(ws);
      const st = pageState();
      const r = c.rules;
      const errs = st.showErrors ? problems(ws) : [];
      const list = c.server.connectors || [];
      return K.shell(
        `${K.head('Integrations', 'Investors are verified while they onboard: identity, sanctions and PEP screening, and accredited investor status for Rule 506(c) offerings. Plug in the verification services you already use, as many as you need for each check, then set the rules for approval.', `<button class="cs-btn cs-btn-primary" type="button" data-action="iv-save">${c.configured ? 'Save' : 'Save and turn on'}</button>`)}
        ${errs.length ? `<div class="iv-errors" role="alert"><p>Fix these before turning verification on:</p><ul class="cs-errors">${errs.map((e) => `<li>${h(e)}</li>`).join('')}</ul></div>` : ''}
        ${summaryPanel(ws)}
        ${NS.pkg && NS.pkg.panel ? NS.pkg.panel(ws) : ''}
        ${connectionsPanel(ws)}
        ${K.panel(
          'Approval rules',
          `<div class="cs-grid cs-grid-3">
            <label class="cs-check" for="iv-auto"><input id="iv-auto" type="checkbox" data-bind="ivr:autoApprove"${r.autoApprove ? ' checked' : ''}><span>Approve investors automatically when every check passes<span class="cs-hint">Anything flagged waits on the AML/KYC page for your team.</span></span></label>
            <label class="cs-field" for="iv-accfor"><span>Require verified accreditation</span><select id="iv-accfor" data-bind="ivr:accreditationFor"><option value="506c"${r.accreditationFor === '506c' ? ' selected' : ''}>For Rule 506(c) offerings</option><option value="all"${r.accreditationFor === 'all' ? ' selected' : ''}>For every offering</option><option value="none"${r.accreditationFor === 'none' ? ' selected' : ''}>Never (self-certification only)</option></select>${r.accreditationFor === 'none' ? `<span class="cs-hint iv-warn" id="iv-accfor-note">${h(NOTE_506C_NEVER)}</span>` : ''}</label>
            <label class="cs-field" for="iv-valid"><span>Accreditation valid for (days)</span><input id="iv-valid" type="number" min="30" max="365" step="1" data-bind="ivr:validDays" value="${h(r.validDays)}"><span class="cs-hint">90 days is the common practice for Rule 506(c). A provider’s shorter expiry wins.</span></label>
            <label class="cs-field" for="iv-rescreen"><span>Re-screen investors every (days)</span><input id="iv-rescreen" type="number" min="1" max="365" step="1" data-bind="ivr:rescreenDays" value="${h(r.rescreenDays)}"></label>
            <label class="cs-check" for="iv-pep"><input id="iv-pep" type="checkbox" data-bind="ivr:holdOnPep"${r.holdOnPep ? ' checked' : ''}><span>Hold politically exposed persons for enhanced due diligence</span></label>
            ${methodsOn().indexOf('representation') >= 0 ? `<label class="cs-check" for="iv-rep5"><input id="iv-rep5" type="checkbox" data-bind="ivr:repFiveYear"${r.repFiveYear === true ? ' checked' : ''}><span>Accept a written representation from an investor you verified in the last five years<span class="cs-hint">For more of an offering they already hold, when their verification by a third party was within five years.</span></span></label>` : ''}
            ${methodsOn().indexOf('minimum') >= 0 ? `<label class="cs-check" for="iv-highmin"><input id="iv-highmin" type="checkbox" data-bind="ivr:highMinimum"${r.highMinimum === true ? ' checked' : ''}><span>Accept written representations for a high minimum investment<span class="cs-hint">$200,000 for an individual, joint or IRA account, $1,000,000 for an entity or trust; the class minimum and the commitment both.</span></span></label>` : ''}
          </div>`
        )}
        ${K.panel(
          'Integration server',
          `<p class="cs-hint">Connectors run on a small server you deploy (the <code>server/</code> folder; see its README). It holds your providers’ keys, starts each check, receives results and screens the U.S. sanctions lists. Provider keys never go in the browser.</p>
          ${SERVED() ? '<p class="cs-hint">This portal signs you in on its own server; no access token is needed.</p>' : `<div class="cs-grid">
            <label class="cs-field" for="iv-server"><span>Server address</span><input id="iv-server" type="url" placeholder="https://verify.yourfirm.example" data-bind="ivserver:url" value="${h(c.server.url)}" spellcheck="false" autocomplete="off"></label>
            <label class="cs-field" for="iv-token"><span>Access token <em>Optional</em></span><input id="iv-token" type="password" data-bind="ivserver:token" value="${h(c.server.token)}" spellcheck="false" autocomplete="off"><span class="cs-hint">The server’s <code>API_TOKEN</code>, if you set one. Sent with each request from the portal; it is not a provider key.</span></label>
          </div>`}
          <div class="cs-row iv-check-row"><button class="cs-btn" type="button" data-action="iv-check"${st.checking ? ' disabled' : ''}>${st.checking ? 'Checking…' : 'Check connection'}</button>${c.server.status ? `<span class="cs-hint" id="iv-server-status">${h(c.server.status)}${c.server.checkedAt ? `, ${h(date(c.server.checkedAt.slice(0, 10)))}` : ''}</span>` : ''}</div>
          ${list.length ? `<ul class="cs-list iv-connectors">${list.map((x) => `<li><strong>${h(x.name || x.id)}</strong> <code>${h(x.id)}</code> · ${h(checkList(x.checks))}${x.builtin ? ' · built in' : ''} · ${x.configured ? 'ready' : `<span class="cs-error">missing ${x.missing.map((m) => h(m)).join(', ') || 'settings'}</span>`}</li>`).join('')}</ul>` : ''}`
        )}
        ${mailPanel(ws)}
        ${crmPanel(ws)}
        ${activity(ws)}`,
        'console-integrations'
      );
    }
  };
  function activity(ws) {
    const rows = (ws.audit || [])
      .filter((e) => e.actor === SYSTEM || /verification|screening|approved|held for review|accreditation|identity|connection/i.test(e.action))
      .slice(-12)
      .reverse();
    return NS.consoleKit.panel('Recent verification activity', rows.length ? `<ul class="cs-list">${rows.map((e) => `<li><strong>${h(e.action)}</strong> · ${h(e.detail)} <span class="cs-muted">${h(String(e.at).slice(0, 10))}</span></li>`).join('')}</ul>` : '<p class="cs-muted">Nothing yet. Activity appears as investors onboard.</p>');
  }
  NS.changes['iv-use'] = (el) => {
    const ws = W();
    const c = ensure(ws);
    const id = el.getAttribute('data-id');
    const kind = el.getAttribute('data-kind');
    const x = conn(ws, id);
    if (!x || x.checks.indexOf(kind) < 0) return;
    const list = c.use[kind].filter((y) => y !== id);
    if (el.checked) list.push(id);
    c.use[kind] = list;
    NS.consoleKit.audit(`Verification connection turned ${el.checked ? 'on' : 'off'}`, `${x.name} for ${KINDS[kind].toLowerCase()}`);
    NS.app.save(true);
    NS.app.render();
  };
  NS.binders.ivr = (path, v) => {
    const r = ensure(W()).rules;
    if (RULE_DAYS[path]) r[path] = days(v, r[path], RULE_DAYS[path][0], RULE_DAYS[path][1]);
    else if (path === 'repFiveYear' || path === 'highMinimum') r[path] = v === true || v === 'true' || v === 'on';
    else r[path] = v;
    // The note under "Require verified accreditation" follows the choice (plan 06-25).
    if (path === 'accreditationFor') {
      NS.app.render();
      const again = document.getElementById('iv-accfor');
      if (again) again.focus();
    }
  };
  NS.binders.ivserver = (path, v) => {
    if (path === 'url' || path === 'token') ensure(W()).server[path] = String(v).trim();
  };
  NS.actions['iv-save'] = () => {
    const ws = W();
    const c = ensure(ws);
    const st = pageState();
    const errs = problems(ws);
    st.showErrors = errs.length > 0;
    if (errs.length) {
      NS.app.render();
      return U.toast('Fix the items listed before saving.');
    }
    const was = c.configured;
    c.configured = true;
    const names = (k) => c.use[k].map((id) => conn(ws, id).name).join(', ');
    NS.consoleKit.audit(was ? 'Integrations updated' : 'Automated verification turned on', `Identity: ${names('identity')}; screening: ${names('aml')}; accreditation: ${names('accreditation')}; auto-approve ${c.rules.autoApprove ? 'on' : 'off'}`);
    NS.app.save(true);
    NS.app.render();
    U.toast(was ? 'Saved' : 'Automated verification is on');
  };
  const cleanConnector = (x) => ({
    id: String(x.id || ''),
    name: String(x.name || x.id || ''),
    description: String(x.description || ''),
    checks: (Array.isArray(x.checks) ? x.checks : []).filter((k) => CHECKS.indexOf(k) >= 0),
    start: String(x.start || ''),
    builtin: !!x.builtin,
    configured: x.configured !== false,
    missing: (Array.isArray(x.missing) ? x.missing : []).map(String)
  });
  NS.actions['iv-check'] = async () => {
    const ws = W();
    const st = pageState();
    const s = ensure(ws).server;
    if (!serverUrl(ws)) return U.toast('Enter the server address first.');
    st.checking = true;
    NS.app.render();
    try {
      await api(ws, 'GET', '/health');
      let list = s.connectors || [];
      let note = '';
      try {
        const r = await api(ws, 'GET', '/v1/connectors');
        list = (Array.isArray(r.connectors) ? r.connectors : []).filter((x) => x && x.id).map(cleanConnector);
      } catch (e) {
        note = '; the connector list could not be read';
      }
      s.connectors = list;
      const ready = list.filter((x) => x.configured).length;
      s.status = `Connected: ${list.length} connector${list.length === 1 ? '' : 's'}, ${ready} ready${note}`;
      s.confirmed = serverUrl(ws); // the console's own pulls and free re-screens use this server (plan 08-08)
    } catch (e) {
      s.status = `Not reachable (${e.message})`;
      s.confirmed = '';
    }
    s.checkedAt = nowIso();
    st.checking = false;
    NS.app.save(true);
    NS.app.render();
  };

  /* ---------- Console: add or edit a connection ---------- */
  const CONNECTOR_ID = /^[a-z0-9][a-z0-9._-]{0,63}$/i;
  /** The add/edit dialog re-renders on some changes: focus goes back to the control that changed, or to the first field with an error. */
  function connDialog(focusId) {
    const ws = W();
    const c = ensure(ws);
    const d = pageState().draft;
    const e = d.errors || {};
    const err = (k) => (e[k] ? `<span class="cs-error" id="ivc-err-${k}">${h(e[k])}</span>` : '');
    const inv = (k) => (e[k] ? ` aria-invalid="true" aria-describedby="ivc-err-${k}"` : '');
    const list = (c.server.connectors || []).filter((x) => !x.builtin);
    const sel = list.find((x) => x.id === d.connector);
    const server = d.type === 'server'
      ? list.length
        ? `<label class="cs-field" for="ivc-connector"><span>Connector</span><select id="ivc-connector" data-change="ivc-connector"${inv('connector')}><option value="">Choose a connector</option>${list.map((x) => `<option value="${h(x.id)}"${x.id === d.connector ? ' selected' : ''}>${h(x.name)}${x.configured ? '' : ' (not configured)'}</option>`).join('')}${d.connector && !sel ? `<option value="${h(d.connector)}" selected>${h(d.connector)} (not on the server)</option>` : ''}</select>${err('connector')}<span class="cs-hint">${sel ? `${h(sel.description)}${sel.missing.length ? ` Missing on the server: ${sel.missing.map((m) => `<code>${h(m)}</code>`).join(', ')}. Set them in the server’s environment.` : ''}` : 'Connectors listed by your integration server.'}</span></label>`
        : `<label class="cs-field" for="ivc-connector-id"><span>Connector ID</span><input id="ivc-connector-id" type="text" maxlength="64" value="${h(d.connector)}" placeholder="acme-verify" data-input="ivc" data-k="connector" spellcheck="false" autocomplete="off"${inv('connector')}>${err('connector')}<span class="cs-hint">Add your integration server under Integration server and choose Check connection to list its connectors, or type the connector’s ID.</span></label>`
      : `<label class="cs-field" for="ivc-link"><span>Link</span><input id="ivc-link" type="url" value="${h(d.link)}" placeholder="https://verify.vendor.example/start?ref={reference}&amp;return={return}" data-input="ivc" data-k="link" spellcheck="false" autocomplete="off"${inv('link')}>${err('link')}<span class="cs-hint">Filled in for each investor, URL-encoded: <code>{reference}</code> our reference for this check (send it back with the result), <code>{name}</code> and <code>{email}</code> the investor’s, <code>{return}</code> the portal page to come back to. With an integration server, results can arrive through its results API; otherwise your team records them on the AML/KYC page.</span></label>`;
    U.dialog(
      `<div class="dlg-head"><div><h2>${d.id ? 'Edit connection' : 'Add a connection'}</h2><p>Any identity, screening or accreditation service you use</p></div><div class="dlg-actions"><button class="icon-btn" type="button" data-action="close-dialog" aria-label="Close">${icon('close')}</button></div></div>
      <form class="dlg-body iv-dlg ivc-form" data-form="iv-conn-save" novalidate>
        <label class="cs-field" for="ivc-name"><span>Name</span><input id="ivc-name" type="text" maxlength="60" value="${h(d.name)}" placeholder="Acme Verify" data-input="ivc" data-k="name" autocomplete="off"${inv('name')}>${err('name')}<span class="cs-hint">Investors see this name when they choose how to verify.</span></label>
        <fieldset class="cs-field"><legend>How it connects</legend>
          <label class="cs-check" for="ivc-t-server"><input id="ivc-t-server" type="radio" name="ivc-type" value="server" data-change="ivc-type"${d.type === 'server' ? ' checked' : ''}><span>A connector on your integration server<span class="cs-hint">The server holds the provider’s keys, starts each check and receives the results.</span></span></label>
          <label class="cs-check" for="ivc-t-link"><input id="ivc-t-link" type="radio" name="ivc-type" value="link" data-change="ivc-type"${d.type === 'link' ? ' checked' : ''}><span>A hosted link from the provider<span class="cs-hint">Investors open the provider’s page in a new tab.</span></span></label>
        </fieldset>
        ${server}
        <fieldset class="cs-field"><legend>Checks it covers</legend><div class="iv-use">${CHECKS.map((k) => `<label class="cs-check" for="ivc-c-${k}"><input id="ivc-c-${k}" type="checkbox" value="${k}" data-change="ivc-check"${d.checks.indexOf(k) >= 0 ? ' checked' : ''}${d.type === 'link' && k === 'aml' ? ' disabled' : ''}><span>${KINDS[k]}</span></label>`).join('')}</div>${d.type === 'link' ? '<span class="cs-hint">Screening runs without the investor, so it needs a connector on your integration server.</span>' : ''}${err('checks')}</fieldset>
        <label class="cs-field" for="ivc-note"><span>Note for investors <em>Optional</em></span><textarea id="ivc-note" rows="2" maxlength="160" data-input="ivc" data-k="note">${h(d.note)}</textarea><span class="cs-hint">Shown next to this option, for example “Takes about two minutes; have your ID ready.”</span></label>
        <div class="cs-row cs-row-end"><button class="cs-btn" type="button" data-action="close-dialog">Cancel</button><button class="cs-btn cs-btn-primary" type="submit">${d.id ? 'Save connection' : 'Add connection'}</button></div>
      </form>`,
      'dlg-iv dlg-ivc'
    );
    const first = ['name', 'connector', 'link', 'checks'].find((k) => e[k]);
    const target = first === 'checks' ? document.querySelector('.ivc-form [data-change="ivc-check"]:not([disabled])') : first ? document.querySelector(`#ivc-${first === 'connector' ? (list.length ? 'connector' : 'connector-id') : first}`) : focusId ? document.getElementById(focusId) : null;
    if (target) target.focus();
  }
  NS.actions['iv-conn-add'] = () => {
    const c = ensure(W());
    pageState().draft = { id: '', name: '', type: (c.server.connectors || []).some((x) => !x.builtin) ? 'server' : 'link', connector: '', link: '', checks: [], note: '', errors: {} };
    connDialog();
  };
  NS.actions['iv-conn-edit'] = (el) => {
    const x = conn(W(), el.getAttribute('data-id'));
    if (!x || x.type === 'builtin') return;
    pageState().draft = { id: x.id, name: x.name, type: x.type, connector: x.connector || '', link: x.link || '', checks: x.checks.slice(), note: x.note || '', errors: {} };
    connDialog();
  };
  NS.changes.ivc = (el) => {
    const d = pageState().draft;
    if (d) d[el.getAttribute('data-k')] = el.value;
  };
  NS.changes['ivc-type'] = (el) => {
    const d = pageState().draft;
    if (!d) return;
    d.type = el.value === 'server' ? 'server' : 'link';
    if (d.type === 'link') d.checks = d.checks.filter((k) => k !== 'aml');
    d.errors = {};
    connDialog(`ivc-t-${d.type}`);
  };
  NS.changes['ivc-connector'] = (el) => {
    const d = pageState().draft;
    if (!d) return;
    d.connector = el.value;
    const k = (ensure(W()).server.connectors || []).find((x) => x.id === el.value);
    if (k) {
      if (!String(d.name).trim()) d.name = k.name;
      if (!d.checks.length) d.checks = k.checks.slice();
    }
    connDialog('ivc-connector');
  };
  NS.changes['ivc-check'] = (el) => {
    const d = pageState().draft;
    if (!d) return;
    d.checks = CHECKS.filter((k) => (k === el.value ? el.checked : d.checks.indexOf(k) >= 0));
  };
  NS.forms['iv-conn-save'] = () => {
    const ws = W();
    const c = ensure(ws);
    const d = pageState().draft;
    if (!d) return;
    const name = String(d.name || '').trim();
    const e = {};
    if (!name) e.name = 'Enter a name.';
    else if (c.connections.some((x) => x.id !== d.id && x.name.toLowerCase() === name.toLowerCase())) e.name = 'Another connection already has this name.';
    if (d.type === 'server') {
      if (!String(d.connector).trim()) e.connector = 'Choose a connector.';
      else if (!CONNECTOR_ID.test(String(d.connector).trim())) e.connector = 'Use the connector’s ID: letters, numbers, dots, dashes or underscores.';
    } else if (linkError(d.link)) e.link = linkError(d.link);
    const checks = d.checks.filter((k) => d.type === 'server' || k !== 'aml');
    if (!checks.length) e.checks = 'Choose at least one check.';
    d.errors = e;
    if (Object.keys(e).length) return connDialog();
    const x = d.id ? conn(ws, d.id) : { id: `c_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}` };
    const before = d.id ? x.checks.slice() : [];
    Object.assign(x, { name, type: d.type, checks, note: String(d.note || '').trim() });
    if (d.type === 'server') {
      x.connector = String(d.connector).trim();
      delete x.link;
    } else {
      x.link = String(d.link).trim();
      delete x.connector;
    }
    if (!d.id) c.connections.push(x);
    // New checks are turned on; checks no longer covered are turned off.
    CHECKS.forEach((k) => {
      const on = c.use[k].indexOf(x.id) >= 0;
      if (checks.indexOf(k) < 0 && on) c.use[k] = c.use[k].filter((y) => y !== x.id);
      else if (checks.indexOf(k) >= 0 && before.indexOf(k) < 0 && !on) c.use[k].push(x.id);
    });
    NS.consoleKit.audit(d.id ? 'Verification connection updated' : 'Verification connection added', `${name}: ${HOW[x.type].toLowerCase()}${x.connector ? ` (${x.connector})` : ''}; covers ${checkList(checks).toLowerCase()}`);
    pageState().draft = null;
    U.closeDialog();
    NS.app.save(true);
    NS.app.render();
    U.toast(d.id ? 'Connection saved' : `${name} added and turned on for ${checkList(checks).toLowerCase()}`);
  };
  /** Removing asks first, naming the checks it is on for and the investors with a check still open through it. */
  NS.actions['iv-conn-remove'] = (el) => {
    const ws = W();
    const c = ensure(ws);
    const x = conn(ws, el.getAttribute('data-id'));
    if (!x || x.type === 'builtin') return;
    const on = CHECKS.filter((k) => c.use[k].indexOf(x.id) >= 0).map((k) => KINDS[k].toLowerCase());
    const open = ws.investors.filter((inv) => inv.verify && (['identity', 'accreditation'].some((k) => inv.verify[k] && inv.verify[k].connection === x.id && inv.verify[k].status === 'pending') || ((inv.verify.aml || {}).results || []).some((r) => r.connection === x.id && r.status === 'pending'))).length;
    U.dialog(
      `<div class="dlg-head"><div><h2>Remove ${h(x.name)}?</h2><p>${h(HOW[x.type])}</p></div><div class="dlg-actions"><button class="icon-btn" type="button" data-action="close-dialog" aria-label="Close">${icon('close')}</button></div></div>
      <div class="dlg-body iv-dlg">
        <p>${on.length ? `It is turned on for ${h(on.join(', '))}. Investors will no longer see it.` : 'It is not turned on for any check.'}${open ? ` ${open} investor${open === 1 ? ' has a check' : 's have checks'} still open through it; ${open === 1 ? 'that record keeps' : 'those records keep'} its name, results still arrive, and your team can record them on the AML/KYC page.` : ''}</p>
        <div class="cs-row cs-row-end"><button class="cs-btn" type="button" data-action="close-dialog">Cancel</button><button class="cs-btn cs-btn-primary" type="button" data-action="iv-conn-remove-confirm" data-id="${h(x.id)}">Remove connection</button></div>
      </div>`,
      'dlg-iv'
    );
  };
  NS.actions['iv-conn-remove-confirm'] = (el) => {
    const ws = W();
    const c = ensure(ws);
    const x = conn(ws, el.getAttribute('data-id'));
    U.closeDialog();
    if (!x || x.type === 'builtin') return;
    c.connections = c.connections.filter((y) => y.id !== x.id);
    CHECKS.forEach((k) => (c.use[k] = c.use[k].filter((y) => y !== x.id)));
    NS.consoleKit.audit('Verification connection removed', x.name);
    NS.app.save(true);
    NS.app.render();
    U.toast(`${x.name} removed`);
  };

  /* ---------- Attention items, banners, re-screening ---------- */
  NS.hooks.consoleAttention.push((ws) => {
    if (!active(ws)) return '';
    resume(ws);
    const d = due(ws);
    const c = ensure(ws);
    const items = [];
    const runnable = d.rescreen.filter((inv) => rescreenable(ws, inv));
    if (d.review.length) items.push(`<li><a href="#console-kyc">${d.review.length} investor${d.review.length === 1 ? '' : 's'} held for review by automated verification</a></li>`);
    if (d.record.length) items.push(`<li><a href="#console-kyc">${d.record.length} investor${d.record.length === 1 ? '' : 's'} waiting for your team to record a verification result</a></li>`);
    else if (d.pending.length) items.push(`<li><a href="#console-kyc">${d.pending.length} investor verification${d.pending.length === 1 ? '' : 's'} waiting for a provider result</a></li>`);
    if (runnable.length) items.push(`<li><a href="#console-kyc" data-action="iv-rescreen">${runnable.length} investor${runnable.length === 1 ? ' is' : 's are'} due for re-screening. Run now</a></li>`);
    if (d.expiring.length) items.push(`<li><a href="#console-kyc">${d.expiring.length} accreditation verification${d.expiring.length === 1 ? '' : 's'} expire within 14 days</a></li>`);
    if (NS.app.can('configure')) {
      if (!ready(ws)) items.push('<li><a href="#console-integrations">Investor verification is in sandbox mode. Plug in your verification providers</a></li>');
      else if (CHECKS.some((k) => c.use[k].indexOf('sandbox') >= 0)) items.push('<li><a href="#console-integrations">The verification sandbox is still on. Turn it off before inviting real investors</a></li>');
    }
    return items.join('');
  });
  NS.actions['iv-rescreen'] = async (el, e) => {
    if (e) e.preventDefault();
    const n = await rescreenDue(W());
    NS.app.render();
    U.toast(`${n} investor${n === 1 ? '' : 's'} re-screened`);
  };
  NS.hooks.investmentsTop.push((inv) => {
    const ws = W();
    if (!active(ws) || !inv || !recorded(inv)) return '';
    watch(ws, inv, true);
    const d = peek(inv).decision.status;
    if (d === 'approved') return '';
    const msg = d === 'review' ? `${h(ws.tenant.support.team)} is reviewing your verification and will contact you if anything else is needed.` : d === 'rejected' ? `Contact ${h(ws.tenant.support.team)} at ${h(ws.tenant.support.email)} about your account.` : 'We are finishing your identity verification. You will get an email when your account is ready to invest.';
    return `<div class="iv-banner" role="status">${icon('alert')}<span>${msg}</span></div>`;
  });

  NS.integrations = { NOTE_506C_NEVER, CHECKS, KINDS, SHORT, HOW, BUILTINS, RECORD, ensure, active, ready, isLive, serverUrl, conn, activeFor, options, activeNames, via, linkError, fillLink, vOf, peek, seedFromKyc, seedFromLegacy: seedFromKyc, recorded, selfCertified, status, needsAccreditation, accreditationValid, start, complete, screen, recordable, awaitingTeam, resume, recordResult, decide, decideManually, due, rescreenDue, rescreenOne, rescreenable, poll, finishOnboarding, subscribeGate, stepPanel, canContinue, syncKyc, legacy, FREE, methodsOn, repBases, representationOk, repText };
  NS.integrations.roleNames = roleNames;
  // The console's call to its integration server (plans 13-06, 13-08, 13-09): api(ws, method, path, body) → the JSON answer;
  // a refusal rejects with the server's own sentence as the message (err.status, err.code, err.server = true).
  NS.integrations.api = api;
})(window.CVPortal);
