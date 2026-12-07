/* Matching what the bank sends back to what the portal sent, and applying it once (plan 16-08, AC-09, AC-10, AC-14;
 * C-10, C-16). An item read by NS.achReturns (16-06) is matched first by the bank's original trace number to an entry of
 * a sent file's record (NS.achRecord, 16-02), and is a match only when that entry's investor and amount agree; without a
 * trace hit, a payment of the same investor, amount and day with exactly one candidate is proposed for a person to
 * confirm (never automatically when two fit: the rule of phase 11's bank matching). Applying writes the line's (or the
 * redemption request's) ach block (16-04's shape, which the books post), the account's state (16-07), one change-log
 * line and, for a return that needs new details, a notice in the investor's Notices. Pure over the workspace; no fetch.
 * Every sentence and record here names an account by its last four digits at most.
 */
(function (NS) {
  'use strict';

  const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
  const Rec = () => NS.achRecord;
  const W = {
    mismatch: "The bank's trace number matches a payment, but the investor or the amount differ: check it and enter it by hand.",
    noRun: 'The file it answers was never recorded as a distribution.',
    none: 'No payment matches this return: enter it by hand on its line.',
    many: 'Two or more payments fit this return: enter it by hand on its line.',
    textOnly: 'Between the banks: nothing changes.',
    debitOnly: 'Applies to debits, which the portal does not send.',
    flagged: 'Look at the change log for a recent bank change.',
    abroad: 'The bank says this account is outside the United States: ask the investor for international wire details.'
  };
  const strip = (v) => String(v == null ? '' : v).replace(/\s/g, '');
  const usd = (cents) => (cents / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
  const J = (x) => JSON.stringify(x);
  const person = (by, what) => {
    const s = String(by == null ? '' : by).trim();
    if (!s) throw new Error(`${what} needs the name of the person doing it.`);
    return s;
  };
  const invOf = (ws, id) => (ws.investors || []).find((x) => x.id === id) || null;
  const runOf = (ws, id) => (ws.runs || []).find((r) => r.id === id) || null;
  const storedLines = (run) => (run && Array.isArray(run.lines) ? run.lines : []);
  const files = (ws) => Rec().ensure(ws).filter((x) => x && x.kind === 'file');

  /** One key per bank item: the original trace and the code, or for an item entered by hand without one, its payment. */
  function keyOf(item) {
    const it = item || {};
    const trace = strip(it.originalTrace);
    if (trace) return `${trace}:${it.code}`;
    return `hand:${it.runId || it.requestId || ''}:${String(it.individualId || '').trim()}:${it.code}`;
  }

  /** The applied entry with this key (and, when given, the same target), or null. */
  function appliedFor(ws, key, target) {
    return Rec()
      .ensure(ws)
      .find((x) => x && x.kind === 'applied' && x.key === key && (!target || !x.target || J(x.target) === J(target))) || null;
  }

  /**
   * The sent file entries the item's original trace names: every file record holding an entry with that trace, on the
   * item's effective date when it has one (the builder numbers each file's traces from 1, so a trace alone can repeat
   * across files; a return copies its original batch header, so its effective date is the original file's).
   */
  function traceHits(ws, item) {
    const trace = strip(item.originalTrace);
    if (!trace) return [];
    const out = [];
    files(ws).forEach((rec) => {
      if (item.effective && rec.effective && rec.effective !== item.effective) return;
      (rec.entries || []).forEach((e) => {
        if (e.trace === trace) out.push({ rec, entry: e });
      });
    });
    return out;
  }

  /** The investor's ACH bank, or null (a check payee, or a foreign investor paid by wire): 16-07's rule. */
  function achBank(inv) {
    const p = (inv && inv.payment) || {};
    return p.method !== 'wire' && p.method !== 'check' && p.bank && typeof p.bank === 'object' ? p.bank : null;
  }
  const last4 = (v) => strip(v).slice(-4);
  /** Runs of 5 or more digits in free text cut to their last four (no full account number in a stored reason). */
  const maskDigits = (s) => String(s == null ? '' : s).replace(/\d{5,}/g, (m) => 'ending ' + m.slice(-4));

  /** The target a trace hit points to, or { why } when the record cannot name one. */
  function targetOfHit(ws, item, hit) {
    const rec = hit.rec;
    const id = hit.entry.investorId;
    const refs = rec.refs || {};
    if (item.kind === 'noc') return { target: { type: 'account', investorId: id } };
    if (rec.for === 'distribution' || rec.for === 'repay') {
      const runId = rec.runId || refs[hit.entry.trace] || '';
      const run = runId ? runOf(ws, runId) : null;
      if (!run || !storedLines(run).some((l) => l.investorId === id)) return { why: W.noRun };
      return { target: { type: 'line', runId: run.id, investorId: id } };
    }
    if (rec.for === 'redemption') {
      const q = (ws.requests || []).find((x) => x && x.id === refs[hit.entry.trace]);
      if (!q || q.investorId !== id) return { why: W.mismatch };
      return { target: { type: 'request', requestId: q.id } };
    }
    if (rec.for === 'prenote') return { target: { type: 'prenote', investorId: id, fileId: rec.id } };
    return { why: W.mismatch };
  }

  /**
   * Without a trace hit, the payments the item can be: a return, a recorded, not cancelled run's line of that investor
   * with its net equal to the amount, on the item's run (entered by hand on its line) or else paid on its effective date,
   * not returned yet; or a paid redemption request with paidCents equal, the item's request or else paid on that date.
   * A change (NOC): the investor it names.
   */
  function candidates(ws, item, id) {
    if (item.kind === 'noc') return invOf(ws, id) ? [{ type: 'account', investorId: id }] : [];
    const out = [];
    if (!item.requestId) {
      (ws.runs || []).forEach((run) => {
        if (!run || run.cancelled || !Array.isArray(run.lines)) return;
        if (item.runId ? run.id !== item.runId : run.date !== item.effective) return;
        const line = run.lines.find((l) => l && l.investorId === id);
        if (line && line.netCents === item.cents && !line.ach) out.push({ type: 'line', runId: run.id, investorId: id });
      });
    }
    if (!item.runId) {
      (ws.requests || []).forEach((q) => {
        if (!q || q.status !== 'paid' || q.investorId !== id || q.paidCents !== item.cents || q.ach) return;
        if (item.requestId ? q.id !== item.requestId : q.paid !== item.effective) return;
        out.push({ type: 'request', requestId: q.id });
      });
    }
    return out;
  }

  /** A change's account as it is and as the change would make it: { ending } each. */
  function endings(ws, item, target) {
    const bank = achBank(invOf(ws, target && target.investorId));
    if (!bank) return { old: null, now: null };
    const c = item.corrected || {};
    return { old: { ending: last4(bank.account) }, now: { ending: last4(c.account !== undefined ? c.account : bank.account) } };
  }

  /** What the item would do: { item, key, state, target, why, old, now }. */
  function proposeOne(ws, item) {
    const key = keyOf(item);
    const out = { item, key, state: 'none', target: null, why: W.none, old: null, now: null };
    const noc = item.kind === 'noc';
    if (!noc && item.action === 'text-only') return Object.assign(out, { state: 'ignored', why: W.textOnly });
    if (!noc && item.action === 'debit-only') return Object.assign(out, { state: 'ignored', why: W.debitOnly });
    if (noc && (item.action === 'ignored' || item.action === 'shown')) return Object.assign(out, { state: 'ignored', why: item.words || '' });
    const id = String(item.individualId || '').trim();
    const done = (target) => Object.assign(out, { state: 'done', target: target || null, why: '' });
    const found = (state, target, why) => {
      Object.assign(out, { state, target, why: why || '' });
      if (noc) {
        Object.assign(out, endings(ws, item, target));
        if (item.corrected && item.corrected.problem) out.why = item.corrected.problem;
      }
      return out;
    };
    const hits = traceHits(ws, item);
    // a change carries $0 by Nacha's rule: matched by its trace and investor; a return also by its amount
    const agree = hits.filter((h) => h.entry.investorId === id && (noc || h.entry.cents === item.cents));
    if (agree.length === 1) {
      const t = targetOfHit(ws, item, agree[0]);
      if (appliedFor(ws, key, t.target)) return done(t.target);
      if (!t.target) return Object.assign(out, { state: 'mismatch', why: t.why });
      return found('match', t.target);
    }
    if (appliedFor(ws, key)) return done(null);
    if (agree.length > 1) return Object.assign(out, { why: W.many });
    if (hits.length) return Object.assign(out, { state: 'mismatch', why: W.mismatch });
    const c = candidates(ws, item, id);
    if (c.length === 1) return found('confirm', c[0]);
    return Object.assign(out, { why: c.length ? W.many : W.none });
  }

  /** A proposal for each item read, in the order read. */
  function propose(ws, items, opts) {
    return (items || []).map((it) => proposeOne(ws, it || {}));
  }

  /** The payment a target names: { inv, investorId, holder (the line or request, null for a pre-note), cents, date, fund, record, what }. */
  function paymentOf(ws, target) {
    const t = target || {};
    if (t.type === 'line') {
      const run = runOf(ws, t.runId);
      const line = storedLines(run).find((l) => l.investorId === t.investorId) || null;
      if (!run || !line) return null;
      return { inv: invOf(ws, t.investorId), investorId: t.investorId, holder: line, cents: line.netCents, date: run.date, fund: run.offeringId || '', record: run.id, what: `distribution ${run.date}` };
    }
    if (t.type === 'request') {
      const q = (ws.requests || []).find((x) => x && x.id === t.requestId);
      if (!q) return null;
      return { inv: invOf(ws, q.investorId), investorId: q.investorId, holder: q, cents: q.paidCents, date: q.paid, fund: q.offeringId || '', record: q.id, what: `redemption ${q.id}` };
    }
    if (t.type === 'prenote') {
      const rec = files(ws).find((x) => x.id === t.fileId);
      if (!rec) return null;
      return { inv: invOf(ws, t.investorId), investorId: t.investorId, holder: null, cents: 0, date: rec.effective, fund: '', record: rec.id, what: 'pre-note' };
    }
    return null;
  }

  /** The investor-facing notice, in the shape the Notices page writes. */
  function notice(ws, inv, fund, subject, body, by, at) {
    ws.notices = ws.notices || [];
    let sentBy = 'sponsor';
    try {
      if (NS.app && typeof NS.app.can === 'function' && NS.app.can('configure')) sentBy = 'staff';
    } catch (e) {
      sentBy = 'sponsor';
    }
    const n = { id: `n-ach-${ws.notices.length + 1}-${(Date.parse(at) || 0).toString(36)}`, date: String(at).slice(0, 10), kind: 'payment', audience: fund || 'all', investors: [], recipients: [inv.id], subject, body, sentBy, sentByName: by };
    ws.notices.push(n);
    return n;
  }
  function audit(ws, action, detail, fund, record, by, at) {
    if (!NS.audit || typeof NS.audit.log !== 'function') return null;
    return NS.audit.log(ws, { action, detail, fund: fund || '', record: record || '', actor: by, at: String(at).replace(/\.\d{3}Z$/, 'Z') });
  }

  /** The account's state after a return, by the code's class (16-06 actions); 'no-change', 'format', 'unknown': as it is. */
  function accountAfterReturn(ws, inv, item, by, at) {
    if (!achBank(inv)) return;
    const a = item.action;
    if (a === 'needs-details') Rec().setCheck(ws, inv, 'returned', { code: item.code, date: item.date, why: item.words, by, at });
    else if (a === 'contact' || a === 'frozen' || a === 'flagged' || a === 'refused') Rec().setCheck(ws, inv, 'blocked', { code: item.code, date: item.date, why: a === 'flagged' ? `${item.words} ${W.flagged}` : item.words, by, at });
  }

  /**
   * Apply one proposal: { log: [change-log entries written], notice: the notice or null }. Refused with one sentence,
   * nothing written: no person; applied already; a state other than 'match' (or 'confirm' without opts.confirmed); an
   * amount that is not the one paid; a payment already returned; a change whose corrected data has a problem.
   */
  function apply(ws, proposal, opts) {
    const o = opts || {};
    const by = person(o.by, 'Applying a return or change');
    const p = proposal || {};
    const item = p.item || {};
    const at = o.at || new Date().toISOString();
    if (p.state === 'done' || appliedFor(ws, p.key, p.target)) throw new Error('This return or change was applied already.');
    if (p.state === 'confirm') {
      if (!o.confirmed) throw new Error("A payment found without the bank's trace number is applied only when a person confirms it.");
    } else if (p.state !== 'match') throw new Error('Only a return or change matched to its payment is applied.');
    const t = p.target || {};
    const log = [];
    const done = () => Rec().ensure(ws).push({ kind: 'applied', key: p.key, code: item.code, target: t, by, at, source: item.source || '' });
    if (item.kind === 'noc') {
      const inv = invOf(ws, t.investorId);
      const bank = achBank(inv);
      if (t.type !== 'account' || !bank) throw new Error('This investor has no bank account on file for ACH.');
      const c = item.corrected || {};
      if (c.problem) throw new Error(c.problem);
      const pending = { code: item.code };
      if (item.code !== 'C14') ['routing', 'account', 'type', 'holder'].forEach((k) => c[k] !== undefined && (pending[k] = c[k]));
      Object.assign(pending, { date: item.date, at, key: p.key });
      const ends = endings(ws, item, t);
      bank.pending = pending;
      const e = audit(ws, 'Bank change proposed', `${item.code} for ${inv.id}: account ending ${ends.old.ending} → ending ${ends.now.ending}`, '', inv.id, by, at);
      if (e) log.push(e);
      done();
      return { log, notice: null };
    }
    const pay = paymentOf(ws, t);
    if (!pay) throw new Error('The payment this return answers is not on record.');
    if (item.cents !== pay.cents) throw new Error('The amount the bank returned is not the amount paid: enter it by hand on its line.');
    if (pay.holder && pay.holder.ach && typeof pay.holder.ach === 'object') throw new Error('This payment is already marked returned.');
    if (pay.holder) pay.holder.ach = { status: 'returned', code: item.code, date: item.date, cents: item.cents, trace: strip(item.originalTrace), by, at, source: item.source || '', repaid: null };
    accountAfterReturn(ws, pay.inv, item, by, at);
    const e = audit(ws, 'ACH return', `${item.code} for ${pay.investorId}, ${usd(item.cents)}, ${pay.what}`, pay.fund, pay.record, by, at);
    if (e) log.push(e);
    let n = null;
    if (item.action === 'needs-details' && pay.holder && pay.inv) n = notice(ws, pay.inv, pay.fund, 'A payment was returned by your bank', `Your bank returned the payment of ${usd(item.cents)} dated ${Rec().longDay(pay.date)}. Update your bank details in Account and it is sent again.`, by, at);
    done();
    return { log, notice: n };
  }

  /** The change from the bank waiting on this investor's account, or a refusal. */
  function pendingOf(ws, investorId) {
    const inv = invOf(ws, investorId);
    const bank = achBank(inv);
    const p = bank && bank.pending;
    if (!p || typeof p !== 'object') throw new Error('This account has no change from the bank waiting.');
    return { inv, bank, p };
  }

  /**
   * An admin applies the change waiting on the account: it takes the corrected details and is 'new', so a pre-note
   * follows (C14 instead: the account is held until the investor gives international wire details). The investor is told.
   */
  function confirmNoc(ws, investorId, opts) {
    const o = opts || {};
    const by = person(o.by, 'Applying a change from the bank');
    const { inv, bank, p } = pendingOf(ws, investorId);
    const at = o.at || new Date().toISOString();
    const log = [];
    if (p.code === 'C14') {
      delete bank.pending;
      Rec().setCheck(ws, inv, 'blocked', { code: 'C14', date: p.date, why: W.abroad, by, at });
      const e = audit(ws, 'Bank details corrected', '(C14): the account is held until international wire details are given', '', inv.id, by, at);
      if (e) log.push(e);
      const n = notice(ws, inv, '', 'Your bank sent a correction', 'Your bank says this account is outside the United States. Add your international wire details in Account so your distributions can be paid.', by, at);
      return { log, notice: n };
    }
    ['routing', 'account', 'type', 'holder'].forEach((k) => {
      if (p[k] !== undefined) bank[k] = p[k];
    });
    delete bank.pending;
    Rec().markNew(inv, at);
    const ending = last4(bank.account);
    const e = audit(ws, 'Bank details corrected', `(${p.code}): account ending ${ending}`, '', inv.id, by, at);
    if (e) log.push(e);
    const n = notice(ws, inv, '', 'Your bank sent a correction', `Your bank sent a correction: distributions now go to the account ending ${ending}.`, by, at);
    return { log, notice: n };
  }

  /** An admin does not apply the change waiting on the account, with the reason; the account stays as it is. */
  function rejectNoc(ws, investorId, opts) {
    const o = opts || {};
    const by = person(o.by, 'Not applying a change from the bank');
    const why = maskDigits(o.why).trim().slice(0, 300);
    if (!why) throw new Error('Not applying a change from the bank needs the reason.');
    const { inv, bank, p } = pendingOf(ws, investorId);
    const at = o.at || new Date().toISOString();
    delete bank.pending;
    const e = audit(ws, 'Bank change not applied', `(${p.code}): ${why}`, '', inv.id, by, at);
    return { log: e ? [e] : [] };
  }

  const HOW = { ach: 'ACH', check: 'check', wire: 'wire' };
  /**
   * A returned line or request paid again (by a new ACH file, a check or a wire): its ach block becomes 'repaid' with
   * { how, on, by, at, fileId }, which the books post (16-04's repaid: entries). Refused: no person; a day that is not
   * YYYY-MM-DD; a payment not marked returned; 'ach' without a file record for 'repay' paying that investor; 'wire' for an
   * investor who is not paid by wire.
   */
  function payAgain(ws, target, opts) {
    const o = opts || {};
    const by = person(o.by, 'Recording a payment made again');
    const how = String(o.how || '');
    if (!HOW[how]) throw new Error('Choose how it was paid again: ACH, check or wire.');
    if (!ISO_DAY.test(String(o.on || ''))) throw new Error('Enter the day it was paid again as year-month-day, for example 2026-12-07.');
    const t = target || {};
    const pay = t.type === 'line' || t.type === 'request' ? paymentOf(ws, t) : null;
    const a = pay && pay.holder && pay.holder.ach;
    if (!a || a.status !== 'returned') throw new Error('This payment is not marked returned.');
    let fileId = '';
    if (how === 'ach') {
      const rec = files(ws).find((x) => x.id === o.fileId && x.for === 'repay' && (x.entries || []).some((e) => e.investorId === pay.investorId && e.kind === 'credit'));
      if (!rec) throw new Error('Paying again by ACH needs the file that pays it, recorded for this investor.');
      fileId = rec.id;
    }
    if (how === 'wire' && !(pay.inv && pay.inv.payment && pay.inv.payment.method === 'wire')) throw new Error('Only an investor paid by international wire is paid again by wire.');
    const at = o.at || new Date().toISOString();
    a.status = 'repaid';
    a.repaid = { how, on: o.on, by, at, fileId };
    const e = audit(ws, 'Returned payment paid again', `${pay.investorId}, ${usd(a.cents)}, ${pay.what}: paid again by ${HOW[how]} on ${o.on}`, pay.fund, pay.record, by, at);
    return { log: e ? [e] : [] };
  }

  /**
   * Every returned line and redemption request not paid again: [ { target, investorId, name, cents, code, date, state,
   * payable, reason } ] (state the account's, payable when a file on `today` would pay it, reason the sentence when not).
   */
  function owed(ws, opts) {
    const today = (opts || {}).today;
    const out = [];
    const row = (target, investorId, a) => {
      const inv = invOf(ws, investorId);
      const c = inv ? Rec().checkOf(ws, inv, today) : { state: 'none', words: '' };
      const fe = inv ? Rec().fileEntries(ws, [{ investor: inv, cents: a.cents }], { today, effective: today }) : { entries: [], held: [] };
      const payable = fe.entries.length === 1;
      out.push({ target, investorId, name: inv ? inv.title : '', cents: a.cents, code: a.code, date: a.date, state: c.state, payable, reason: payable ? '' : fe.held[0] ? fe.held[0].reason : c.words });
    };
    (ws.runs || []).forEach((run) => {
      storedLines(run).forEach((line) => {
        const a = line && line.ach;
        if (a && a.status === 'returned') row({ type: 'line', runId: run.id, investorId: line.investorId }, line.investorId, a);
      });
    });
    (ws.requests || []).forEach((q) => {
      const a = q && q.ach;
      if (a && a.status === 'returned') row({ type: 'request', requestId: q.id }, q.investorId, a);
    });
    return out;
  }

  /**
   * C-10: an uploaded returns file is kept as its name, size and SHA-256 with the counts, who and when: never its text
   * or an account number. The file's kind ('nacha' | 'csv') is kept as `format` (the record's own kind is 'returns').
   */
  function uploadRecord(ws, o) {
    const x = o || {};
    const count = (v) => (Array.isArray(v) ? v.length : Number.isSafeInteger(v) && v >= 0 ? v : 0);
    const sha = String(x.sha256 || '').toLowerCase();
    const rec = {
      kind: 'returns',
      name: String(x.name || '').split(/[\\/]/).pop().slice(0, 200),
      size: Number.isSafeInteger(x.size) && x.size >= 0 ? x.size : 0,
      sha256: /^[0-9a-f]{64}$/.test(sha) ? sha : '',
      format: x.kind === 'csv' ? 'csv' : 'nacha',
      items: count(x.items),
      applied: count(x.applied),
      by: String(x.by == null ? '' : x.by).trim(),
      at: x.at || new Date().toISOString()
    };
    Rec().ensure(ws).push(rec);
    return rec;
  }

  NS.achMatch = { keyOf, propose, apply, confirmNoc, rejectNoc, payAgain, owed, uploadRecord };
})((window.CVPortal = window.CVPortal || {}));
