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
    many: 'Two or more payments fit this return: enter it by hand on its line.'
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

  /** The target a trace hit points to, or { why } when the record cannot name one. */
  function targetOfHit(ws, item, hit) {
    const rec = hit.rec;
    const id = hit.entry.investorId;
    if (rec.for === 'distribution' || rec.for === 'repay') {
      const run = rec.runId ? runOf(ws, rec.runId) : null;
      if (!run || !storedLines(run).some((l) => l.investorId === id)) return { why: W.noRun };
      return { target: { type: 'line', runId: run.id, investorId: id } };
    }
    return { why: W.mismatch };
  }

  /** What the item would do: { item, key, state, target, why, old, now }. */
  function proposeOne(ws, item) {
    const key = keyOf(item);
    const out = { item, key, state: 'none', target: null, why: W.none, old: null, now: null };
    const id = String(item.individualId || '').trim();
    const hits = traceHits(ws, item);
    const agree = hits.filter((h) => h.entry.investorId === id && h.entry.cents === item.cents);
    if (hits.length && !agree.length) return Object.assign(out, { state: 'mismatch', why: W.mismatch }, appliedFor(ws, key) ? { state: 'done', why: '' } : {});
    if (agree.length > 1) return Object.assign(out, { state: 'none', why: W.many });
    if (agree.length === 1) {
      const t = targetOfHit(ws, item, agree[0]);
      if (appliedFor(ws, key, t.target)) return Object.assign(out, { state: 'done', target: t.target || null, why: '' });
      if (!t.target) return Object.assign(out, { state: 'mismatch', why: t.why });
      return Object.assign(out, { state: 'match', target: t.target, why: '' });
    }
    if (appliedFor(ws, key)) return Object.assign(out, { state: 'done', why: '' });
    return out;
  }

  /** A proposal for each item read (opts.today is the day the screen shows). */
  function propose(ws, items, opts) {
    return (items || []).map((it) => proposeOne(ws, it || {}));
  }

  /** The payment a target names: { inv, run, line, request, cents, date, fund, record, what }. */
  function paymentOf(ws, target) {
    const t = target || {};
    const inv = invOf(ws, t.investorId);
    if (t.type === 'line') {
      const run = runOf(ws, t.runId);
      const line = storedLines(run).find((l) => l.investorId === t.investorId) || null;
      if (!run || !line) return null;
      return { inv, run, line, holder: line, cents: line.netCents, date: run.date, fund: run.offeringId || '', record: run.id, what: `distribution ${run.date}` };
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
    const n = { id: `n-ach-${ws.notices.length + 1}-${Date.parse(at).toString(36)}`, date: String(at).slice(0, 10), kind: 'payment', audience: fund || 'all', investors: [], recipients: [inv.id], subject, body, sentBy, sentByName: by };
    ws.notices.push(n);
    return n;
  }
  function audit(ws, action, detail, fund, record, by, at) {
    if (!NS.audit || typeof NS.audit.log !== 'function') return null;
    return NS.audit.log(ws, { action, detail, fund: fund || '', record: record || '', actor: by, at: String(at).replace(/\.\d{3}Z$/, 'Z') });
  }

  /** The account's state after a return, by the code's class (16-06 actions). */
  function accountAfterReturn(ws, inv, item, by, at) {
    if (!inv) return;
    const action = item.action;
    if (action === 'needs-details') Rec().setCheck(ws, inv, 'returned', { code: item.code, date: item.date, why: item.words, by, at });
  }

  /**
   * Apply one proposal: { log: [change-log entries written], notice }. Refused with one sentence, nothing written: no
   * person; a state other than 'match' (or 'confirm' without opts.confirmed); an amount that is not the one paid.
   */
  function apply(ws, proposal, opts) {
    const o = opts || {};
    const by = person(o.by, 'Applying a return');
    const p = proposal || {};
    const item = p.item || {};
    const at = o.at || new Date().toISOString();
    if (p.state === 'done' || appliedFor(ws, p.key, p.target)) throw new Error('This return or change was applied already.');
    if (p.state !== 'match') throw new Error('Only a return or change matched to its payment is applied.');
    const t = p.target || {};
    const pay = paymentOf(ws, t);
    if (!pay) throw new Error('The payment this return answers is not on record.');
    if (item.cents !== pay.cents) throw new Error('The amount the bank returned is not the amount paid: enter it by hand on its line.');
    if (pay.holder.ach && typeof pay.holder.ach === 'object') throw new Error('This payment is already marked returned.');
    const log = [];
    pay.holder.ach = { status: 'returned', code: item.code, date: item.date, cents: item.cents, trace: strip(item.originalTrace), by, at, source: item.source || '', repaid: null };
    accountAfterReturn(ws, pay.inv, item, by, at);
    const e = audit(ws, 'ACH return', `${item.code} for ${t.investorId}, ${usd(item.cents)}, ${pay.what}`, pay.fund, pay.record, by, at);
    if (e) log.push(e);
    let n = null;
    if (item.action === 'needs-details' && pay.inv) n = notice(ws, pay.inv, pay.fund, 'A payment was returned by your bank', `Your bank returned the payment of ${usd(item.cents)} dated ${Rec().longDay(pay.date)}. Update your bank details in Account and it is sent again.`, by, at);
    Rec().ensure(ws).push({ kind: 'applied', key: p.key, code: item.code, target: t, by, at, source: item.source || '' });
    return { log, notice: n };
  }

  NS.achMatch = { keyOf, propose, apply };
})((window.CVPortal = window.CVPortal || {}));
