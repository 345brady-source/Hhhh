/*
 * What the firm's CRM may hold, made from the workspace by one pure function (plan 17-02; CRM-04, CRM-05, CRM-07;
 * 17-RESEARCH 3.1-3.4; D-05). The server loads this same file (server/lib/crm.mjs), so the sync, the checks and the later
 * export (17-04) read one allow-list.
 *
 * This file works on plain data only. It touches nothing when it loads, so it also loads outside a browser
 * (module.exports under Node). It never names the CRM.
 *
 *   FIELDS                  the allow-list: the only field names a contact or a deal record ever carries (CRM-07)
 *   STAGES, LABELS          the portal's six onboarding stages and their names on screen
 *   refOf(workspace, investorId, offeringId, sha256hex)
 *                           the deal's opaque reference: the first 24 hex characters of the caller's sha256 of
 *                           '<workspace>:<investorId>:<offeringId>' (PD-11; no name or amount in it)
 *   stageOf(ws, inv, offeringId, invitations)
 *                           the furthest stage reached for that investor and offering, or '' (research 3.3)
 *   records(ws, invitations, settings, offeringOff, refFor)
 *                           [contact records..., deal records...]:
 *                             { key, kind: 'contact', investorIds, fields }
 *                             { key, kind: 'deal', investorId, offeringId, stage, contacts: [contact keys], fields }
 *                           invitations: the server's [{ investorId, offeringId, status }]; settings: { pipelineId,
 *                           stages }; offeringOff(email) → true when that address turned offering emails off;
 *                           refFor(investorId, offeringId) → the deal's reference (refOf with the caller's workspace and
 *                           hash). Every field is copied by name; nothing else of an investor is read into a record.
 *   COLUMNS, rows(ws, invitations, offeringOff), csv(rows)
 *                           the CRM file (plan 17-04; D-04, CRM-18, PD-28, PD-32, PD-33): rows() makes, from records() (so
 *                           the same allow-list), one row of the eight COLUMNS per contact and each deal it is on (a
 *                           contact with no deal: one row, its three deal cells ''), ordered by last name, first name,
 *                           offering (then email); csv() is the header and the rows, each cell by assets/js/console.js
 *                           csvCell's rule (a leading = + - @ tab or CR gets an apostrophe; quoted when it holds a comma,
 *                           quote or line break), lines joined by CRLF and ending with one.
 */
(function (NS) {
  'use strict';

  const FIELDS = Object.freeze({
    contact: Object.freeze(['email', 'firstname', 'lastname', 'phone', 'portal_offering_emails_off']),
    deal: Object.freeze(['dealname', 'amount', 'pipeline', 'dealstage', 'portal_ref'])
  });
  const STAGES = Object.freeze(['invited', 'started', 'signed', 'accredited', 'funded', 'cancelled']);
  const LABELS = Object.freeze({ invited: 'Invited', started: 'Started', signed: 'Signed', accredited: 'Accredited', funded: 'Funded', cancelled: 'Cancelled' });
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const str = (x) => (typeof x === 'string' ? x : typeof x === 'number' && Number.isFinite(x) ? String(x) : '');
  const list = (x) => (Array.isArray(x) ? x.filter((v) => v && typeof v === 'object') : []);
  const num = (x) => (Number.isFinite(Number(x)) ? Number(x) : 0);
  /** An address trimmed and in lower case, or '' when it is not one. */
  function emailOf(x) {
    const e = str(x).trim().toLowerCase();
    return e.length <= 254 && EMAIL.test(e) ? e : '';
  }
  /** A name split at its last space; an empty part is ''. */
  function split(name) {
    const n = str(name).trim().replace(/\s+/g, ' ');
    const i = n.lastIndexOf(' ');
    return i < 0 ? [n, ''] : [n.slice(0, i), n.slice(i + 1)];
  }

  function refOf(workspace, investorId, offeringId, sha256hex) {
    return str(sha256hex(`${str(workspace)}:${str(investorId)}:${str(offeringId)}`)).slice(0, 24);
  }

  const last = (arr) => (arr.length ? arr[arr.length - 1] : null);
  /** The invitation for the pair: the server's record when one exists, else the console's (the latest of each). */
  function invitationOf(ws, investorId, offeringId, invitations) {
    const mine = (x) => x.investorId === investorId && x.offeringId === offeringId;
    return last(list(invitations).filter(mine)) || last(list(ws && ws.invitations).filter(mine));
  }
  /** The latest subscription request for the pair (assets/js/invitations.js requestFor). */
  const requestOf = (ws, investorId, offeringId) => last(list(ws && ws.requests).filter((r) => r.type === 'subscription' && r.investorId === investorId && r.offeringId === offeringId));
  /** Signed: the request's envelope is completed, or the investor (not the co-investor) signed it. */
  function signedFor(ws, r) {
    if (!r || !r.envelopeId) return false;
    const env = list(ws && ws.envelopes).find((e) => e.id === r.envelopeId);
    if (!env) return false;
    return env.status === 'completed' || list(env.signers).some((s) => s.investorId && !s.co && s.status === 'signed');
  }
  /** assets/js/integrations.js needsAccreditation for an offering, and selfCertified. */
  function needsVerified(ws, offering) {
    const rule = ws && ws.integrations && ws.integrations.rules && ws.integrations.rules.accreditationFor; // integrations.js ensure(ws).rules
    if (rule === 'all') return true;
    if (rule === 'none') return false;
    return /506\(c\)/.test(str(offering && offering.structure && offering.structure.exemption));
  }
  function verified(inv) {
    const a = inv && inv.verify && inv.verify.accreditation;
    if (!a || a.status !== 'verified') return false;
    return !(a.connection === 'self' || a.how === 'self' || a.provider === 'self');
  }

  function stageOf(ws, inv, offeringId, invitations) {
    if (!inv) return '';
    const it = invitationOf(ws, inv.id, offeringId, invitations);
    const r = requestOf(ws, inv.id, offeringId);
    const signed = signedFor(ws, r);
    const status = it ? it.status : '';
    if (status === 'cancelled' || (status === 'expired' && !signed) || (r && r.status === 'rejected')) return 'cancelled';
    if ((r && r.status === 'funded') || list(inv.positions).some((p) => p.offeringId === offeringId && num(p.amount) > 0)) return 'funded';
    const offering = list(ws && ws.offerings).find((o) => o.id === offeringId);
    if (signed && (!needsVerified(ws, offering) || verified(inv))) return 'accredited';
    if (signed) return 'signed';
    const ob = inv.onboarding || {};
    if (status === 'in_progress' || status === 'completed' || (ob.status === 'in_progress' && ob.offeringId === offeringId)) return 'started';
    if (status === 'sent' || status === 'opened') return 'invited';
    return '';
  }

  /** PD-12: the commitment, else the positions' amount, else the latest request's, else the console invitation's. */
  function amountOf(ws, inv, offeringId) {
    const pos = list(inv.positions).filter((p) => p.offeringId === offeringId);
    const commitment = pos.reduce((s, p) => s + num(p.commitment), 0);
    const amount = pos.reduce((s, p) => s + num(p.amount), 0);
    const r = requestOf(ws, inv.id, offeringId);
    const it = last(list(ws && ws.invitations).filter((x) => x.investorId === inv.id && x.offeringId === offeringId));
    const v = commitment > 0 ? commitment : amount > 0 ? amount : r && num(r.cents) > 0 ? num(r.cents) / 100 : it && num(it.cents) > 0 ? num(it.cents) / 100 : 0;
    return v > 0 ? v.toFixed(2) : '';
  }

  function records(ws, invitations, settings, offeringOff, refFor) {
    const investors = list(ws && ws.investors);
    const offerings = list(ws && ws.offerings);
    const server = list(invitations);
    const s = settings && typeof settings === 'object' ? settings : {};
    const stageMap = s.stages && typeof s.stages === 'object' ? s.stages : {};
    const isOff = typeof offeringOff === 'function' ? offeringOff : () => false;
    // The workspace's own copy of the choice (assets/js/emails.js prefsAllow reads inv.emailPrefs.offering).
    const offInWs = new Set(investors.filter((i) => i.emailPrefs && i.emailPrefs.offering === false).map((i) => emailOf(i.email)).filter(Boolean));

    const contacts = new Map(); // email → contact record (PD-10: one per address; the first one's key)
    function contactFor(email, key, investorId, first, last) {
      let c = contacts.get(email);
      if (!c) {
        const fields = { email };
        if (first) fields.firstname = first;
        if (last) fields.lastname = last;
        c = { key, kind: 'contact', investorIds: [], fields };
        contacts.set(email, c);
      }
      if (!c.investorIds.includes(investorId)) c.investorIds.push(investorId);
      return c;
    }

    const deals = [];
    for (const inv of investors) {
      const id = str(inv.id);
      const email = emailOf(inv.email);
      if (!id || !email) continue;
      const [first, lastName] = split(inv.contact);
      const main = contactFor(email, `c:${id}`, id, first, lastName);
      const phone = str(inv.phone).trim();
      if (phone && main.key === `c:${id}` && main.fields.phone === undefined) main.fields.phone = phone;
      const keys = [main.key];
      // D-05 and PD-9: a co-investor with an email is a contact of its own; a joint holder (no email) is not sent.
      const co = inv.coInvestor && typeof inv.coInvestor === 'object' ? inv.coInvestor : null;
      const coEmail = co ? emailOf(co.email) : '';
      if (coEmail) {
        const c = contactFor(coEmail, `c:${id}:co`, id, str(co.first).trim(), str(co.last).trim());
        if (!keys.includes(c.key)) keys.push(c.key);
      }
      // One deal per offering seen in an invitation (console or server), a subscription request or a position.
      const seen = [];
      const add = (o) => {
        if (o && !seen.includes(o)) seen.push(o);
      };
      list(ws && ws.invitations).filter((x) => x.investorId === id).forEach((x) => add(str(x.offeringId)));
      server.filter((x) => x.investorId === id).forEach((x) => add(str(x.offeringId)));
      list(ws && ws.requests).filter((x) => x.type === 'subscription' && x.investorId === id).forEach((x) => add(str(x.offeringId)));
      list(inv.positions).forEach((p) => add(str(p.offeringId)));
      for (const offeringId of seen) {
        const o = offerings.find((x) => x.id === offeringId);
        if (!o) continue;
        const stage = stageOf(ws, inv, offeringId, server);
        const fields = { dealname: `${str(o.shortName) || str(o.name)} · ${str(inv.title)}`.slice(0, 200) };
        const amount = amountOf(ws, inv, offeringId);
        if (amount) fields.amount = amount;
        if (str(s.pipelineId)) fields.pipeline = str(s.pipelineId);
        if (stage && str(stageMap[stage])) fields.dealstage = str(stageMap[stage]);
        fields.portal_ref = str(typeof refFor === 'function' ? refFor(id, offeringId) : '');
        deals.push({ key: `d:${id}:${offeringId}`, kind: 'deal', investorId: id, offeringId, stage, contacts: keys.slice(), fields });
      }
    }
    for (const [email, c] of contacts) c.fields.portal_offering_emails_off = isOff(email) || offInWs.has(email) ? 'true' : 'false';
    return Array.from(contacts.values()).concat(deals);
  }

  /* ---------- The CRM file (plan 17-04; D-04, CRM-18): the same fields, for any CRM ---------- */
  const COLUMNS = Object.freeze(['First name', 'Last name', 'Email', 'Phone', 'Offering', 'Commitment amount', 'Stage', 'Offering emails off']);
  const NO_SETTINGS = Object.freeze({ pipelineId: '', stages: Object.freeze({}) });
  const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

  function rows(ws, invitations, offeringOff) {
    // refFor: the file carries no deal reference (PD-28's columns), so every reference is ''.
    const recs = records(ws, invitations, NO_SETTINGS, offeringOff, () => '');
    const offerings = list(ws && ws.offerings);
    const deals = recs.filter((r) => r.kind === 'deal');
    const out = [];
    for (const c of recs.filter((r) => r.kind === 'contact')) {
      const f = c.fields;
      const person = [str(f.firstname), str(f.lastname), str(f.email), str(f.phone)];
      const off = f.portal_offering_emails_off === 'true' ? 'yes' : 'no';
      const mine = deals.filter((d) => d.contacts.includes(c.key));
      if (!mine.length) out.push(person.concat(['', '', '', off]));
      for (const d of mine) {
        const o = offerings.find((x) => x.id === d.offeringId) || {};
        out.push(person.concat([str(o.shortName) || str(o.name), str(d.fields.amount), d.stage ? LABELS[d.stage] || '' : '', off]));
      }
    }
    const low = (x) => x.toLowerCase();
    return out.sort((a, b) => cmp(low(a[1]), low(b[1])) || cmp(low(a[0]), low(b[0])) || cmp(low(a[4]), low(b[4])) || cmp(a[2], b[2]));
  }

  /** One cell: console.js csvCell's rule. */
  function cell(v) {
    let x = v == null ? '' : String(v);
    if (/^[=+\-@\t\r]/.test(x)) x = "'" + x;
    return /[",\r\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x;
  }
  function csv(rowList) {
    return [COLUMNS].concat(Array.isArray(rowList) ? rowList : []).map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';
  }

  const API = Object.freeze({ FIELDS, STAGES, LABELS, refOf, stageOf, records, COLUMNS, rows, csv });
  if (NS) NS.crmMap = API;
  if (typeof module !== 'undefined' && module && module.exports) module.exports = API;
})(typeof window !== 'undefined' && window.CVPortal ? window.CVPortal : typeof globalThis !== 'undefined' && globalThis.CVPortal ? globalThis.CVPortal : null);
