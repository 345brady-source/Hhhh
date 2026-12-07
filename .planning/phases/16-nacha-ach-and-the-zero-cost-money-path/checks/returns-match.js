// gate: node
// last "RETURNS MATCH: PASS (cases run: 12)"
// What a return or a notification of change does once read (plan 16-08, AC-09, AC-10, AC-14; C-10, C-16), no browser.
// NS.achMatch (assets/js/achmatch.js) is loaded with the portal's own scripts (phase 11's load11.js through lib16,
// edition 'diy', today 2026-11-19, with the books, posting, bank file, bank reconciliation, returns reader and matching
// modules), on the Kestrel Bay sample and phase 11's hand-worked fund A.
//   node returns-match.js [--case trace,fallback,mismatch,idempotent,actions,prenote,noc,redemption,repay,books,upload,selfcheck]
// Every payment file here is built by the portal's own builder (NS.nacha.build) to the never-issued routing numbers
// 190000017, 190000020, 190000033 (receiving banks) and 190000091 (originating bank), with account numbers starting 99
// (lib16 account()). The bank's return and change files are synthesized from those files as Nacha's return format
// does (the original batch header and entry, transaction code 21 or 31, addenda indicator 1, a new trace number, an
// addenda 99 or 98, controls recomputed); each passes the independent reader (lib16.validate) before it is read.
// No file's text, and no full account number, is printed: only labels, sentences, ids and last fours.
// One PASS or FAIL line per check; the last line is "RETURNS MATCH: PASS (cases run: N)" or
// "RETURNS MATCH: FAIL (cases run: N) - <failed cases>". The two marker lines above are read by the phase gate.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const L = require('./lib16.js');

const NAME = 'RETURNS MATCH';
const TODAY = '2026-11-19';
const EXTRA = ['books.js', 'books-post.js', 'bankfiles.js', 'books-bank.js', 'achreturns.js', 'achmatch.js'];
const ODFI = L.NEVER.odfi;
const ORIGIN = '1990000001';
const ODFI8 = ODFI.slice(0, 8);
/** The tenant fields a file record is keyed on (immediate origin, immediate destination). */
const TENANT = { ach: { immediateOrigin: ORIGIN, destinationRouting: ODFI, odfiRouting: ODFI } };
const EFFECTIVE = '2026-11-20'; // the distribution's payment date and its file's effective date (a Friday)
const RET_DAY = '2026-11-24'; // the bank's return file: two banking days after the payment
const BY = 'Pat Admin';
const at = (day) => `${day}T15:00:00.000Z`;
/** The fixture banks put on four Kestrel Bay investors who hold Fund II (never-issued routing numbers, accounts 99...). */
const BANKS = {
  'KBC-1001': { n: 1, rdfi: 0, type: 'checking', holder: 'Ada Check' },
  'KBC-1002': { n: 2, rdfi: 1, type: 'savings', holder: 'Ben Check' },
  'KBC-1004': { n: 4, rdfi: 2, type: 'checking', holder: 'Cal Check' },
  'KBC-1008': { n: 8, rdfi: 0, type: 'checking', holder: 'Dee Check' },
  'KBC-1009': { n: 5, rdfi: 1, type: 'checking', holder: 'Eve Check' }
};
const ACCOUNT_NS = [1, 2, 4, 5, 8, 21, 22];
const longDay = (iso) => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const usd = (cents) => (cents / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
const J = (x) => JSON.stringify(x);
const pad = (s, n) => String(s == null ? '' : s).slice(0, n).padEnd(n, ' ');
const num = (v, n) => String(v).padStart(n, '0');

/** The portal in a fresh context with the Kestrel Bay sample workspace and the fixture banks. */
function portal(today) {
  const NS = L.loadPortal(undefined, { today: today || TODAY, edition: 'diy', extra: EXTRA });
  const ws = L.sampleWorkspaces(NS).find((w) => w.tenant.id === 'kestrel-bay');
  if (!ws) throw new Error('the Kestrel Bay sample did not load');
  Object.keys(BANKS).forEach((id) => {
    const b = BANKS[id];
    const inv = ws.investors.find((x) => x.id === id);
    if (!inv) throw new Error(`the Kestrel Bay sample has no ${id}`);
    inv.payment = Object.assign({}, inv.payment, { method: 'ach', bank: { holder: b.holder, routing: L.NEVER.rdfi[b.rdfi], account: L.account(b.n), type: b.type } });
  });
  return { NS, ws, M: NS.achMatch, R: NS.achRecord };
}
const invOf = (ws, id) => ws.investors.find((x) => x.id === id);
const lineOf = (ws, runId, id) => ws.runs.find((r) => r.id === runId).lines.find((l) => l.investorId === id);
/** A Fund II distribution recorded with its lines (data.recordRun). */
function run(NS, ws, id, date, total) {
  return NS.data.recordRun(ws, { offeringId: 'kb-fund-ii', date: date || EFFECTIVE, type: 'Distribution', total: total || 2000000 }, { by: BY, today: TODAY, id });
}
/** A builder entry to the investor's fixture bank. */
function entryFor(ws, id, cents, kind) {
  const bank = invOf(ws, id).payment.bank;
  const e = { name: bank.holder, id, routing: bank.routing, account: bank.account, accountType: bank.type, cents, sec: 'PPD' };
  if (kind) e.kind = kind;
  return e;
}
/** A file built by the portal's own builder, with the console's filename and modifier set on it. */
function buildFile(NS, entries, o) {
  const opts = o || {};
  const modifier = opts.modifier || 'A';
  const effective = opts.effective || EFFECTIVE;
  const f = NS.nacha.build({
    origin: { destinationRouting: ODFI, destinationName: 'CHECK ORIGIN BANK', immediateOrigin: ORIGIN, originName: 'CHECK FUND LLC', odfiRouting: ODFI },
    company: { name: 'CHECK FUND LLC', id: ORIGIN },
    entries,
    effectiveDate: effective,
    description: opts.description || 'DISTRIB',
    modifier,
    now: opts.now || new Date(2026, 10, 19, 10, 0)
  });
  const bad = f.checks.filter((c) => !c.ok).map((c) => c.label);
  if (bad.length) throw new Error(`the builder's own checks fail: ${bad.join('; ')}`);
  f.filename = `CHECK_FUND_LLC_${effective.replace(/-/g, '')}_${modifier}.ach`;
  f.modifier = modifier;
  return f;
}
/** What recordFile is given beside the file. */
function meta(over) {
  return Object.assign({ for: 'distribution', runId: '', offeringId: 'kb-fund-ii', effective: EFFECTIVE, how: 'download', by: BY, at: at(TODAY), again: null, tenant: TENANT, refs: {} }, over || {});
}
/** The run's file for the investors named (their lines' net), built and, unless opts.record is false, recorded on the run. */
function sendRun(NS, ws, r, ids, opts) {
  const o = opts || {};
  const f = buildFile(NS, ids.map((id) => entryFor(ws, id, lineOf(ws, r.id, id).netCents)), { effective: r.date, modifier: o.modifier });
  if (o.record === false) return { f, rec: null };
  // as the console does: the draft's file is recorded when it leaves, then put on the run recorded for it
  const rec = NS.achRecord.recordFile(ws, f, meta({ runId: '', effective: r.date, at: o.at || at(TODAY) }));
  NS.achRecord.attach(ws, rec.id, r.id);
  return { f, rec };
}
const entryLine = (f, id) => f.lines.find((l) => l[0] === '6' && l.slice(39, 54).trim() === id);
const traceOf = (f, id) => entryLine(f, id).slice(79, 94);

/**
 * The bank's file answering f (make-fixtures.js's synthesis): items [ { id, code, cents (default: the entry's), data
 * (a change's corrected data) } ]; returns (R codes), dishonored returns and changes (C codes, SEC COR, $0) each in a
 * batch of their own. created:
 * the file's creation day. The text passes the independent reader or this throws.
 */
function backText(f, items, created) {
  const header = f.lines.find((l) => l[0] === '5');
  // Nacha keeps returns, dishonored returns (R61, R62, R67-R77: between the banks) and changes in batches of their own
  const between = (it) => /^R(6[12]|6[7-9]|7[0-7])$/.test(it.code);
  const groups = [items.filter((it) => it.code[0] === 'R' && !between(it)), items.filter(between), items.filter((it) => it.code[0] === 'C')].filter((g) => g.length);
  const yymmdd = (created || RET_DAY).slice(2).replace(/-/g, '');
  const lines = ['101' + ' ' + ODFI + ' ' + ODFI + yymmdd + '0800' + 'A' + '094' + '10' + '1' + pad('CHECK FUND LLC', 23) + pad('CHECK ORIGIN BANK', 23) + pad('', 8)];
  let seq = 500;
  const tot = { n: 0, hash: 0, credit: 0, debit: 0 };
  groups.forEach((g, gi) => {
    const batchNo = num(gi + 1, 7);
    let h = header;
    if (g[0].code[0] === 'C') h = h.slice(0, 50) + 'COR' + h.slice(53);
    h = h.slice(0, 87) + batchNo;
    lines.push(h);
    let count = 0;
    let hash = 0;
    let credit = 0;
    g.forEach((it) => {
      seq += 1;
      const trace = ODFI8 + num(seq, 7);
      const e = entryLine(f, it.id);
      const tx = { 22: '21', 23: '21', 32: '31', 33: '31' }[e.slice(1, 3)];
      const originalTrace = e.slice(79, 94);
      const rdfi8 = e.slice(3, 11);
      const cents = it.code[0] === 'C' ? 0 : it.cents != null ? it.cents : Number(e.slice(29, 39));
      lines.push('6' + tx + e.slice(3, 29) + num(cents, 10) + e.slice(39, 78) + '1' + trace);
      if (it.code[0] === 'R') lines.push('7' + '99' + it.code + originalTrace + pad('', 6) + rdfi8 + pad('', 44) + trace);
      else lines.push('7' + '98' + it.code + originalTrace + pad('', 6) + rdfi8 + pad(it.data, 29) + pad('', 15) + trace);
      count += 2;
      hash += Number(rdfi8);
      credit += cents;
    });
    lines.push('8' + h.slice(1, 4) + num(count, 6) + num(hash % 1e10, 10) + num(0, 12) + num(credit, 12) + h.slice(40, 50) + pad('', 19) + pad('', 6) + h.slice(79, 87) + batchNo);
    tot.n += count;
    tot.hash += hash;
    tot.credit += credit;
  });
  const blocks = Math.ceil((lines.length + 1) / 10);
  lines.push('9' + num(groups.length, 6) + num(blocks, 6) + num(tot.n, 8) + num(tot.hash % 1e10, 10) + num(0, 12) + num(tot.credit, 12) + pad('', 39));
  while (lines.length % 10 !== 0) lines.push('9'.repeat(94));
  const text = lines.join('\r\n') + '\r\n';
  const v = L.validate(text);
  if (!v.ok) throw new Error(`the independent reader refused the synthesized bank file: ${v.out}`);
  return text;
}
/** The bank's file answering f, read by the portal's returns reader: its items. */
function back(NS, f, items, created) {
  return NS.achReturns.parse(backText(f, items, created)).items;
}
/** The sentence an Error carries, or '' when fn does not throw. */
function thrown(fn) {
  try {
    fn();
    return '';
  } catch (e) {
    return String((e && e.message) || e);
  }
}
/** No full fixture account number in str (the last four may be there) and nothing lib16.leaks finds. */
const clean = (str) => ACCOUNT_NS.every((n) => String(str).indexOf(L.account(n)) < 0) && L.leaks(str).length === 0;
/**
 * The records a full account number must never reach, as one JSON text: the change log, the notices, the runs and
 * ws.achLog. The change log's hash chain and an upload's SHA-256 are left out of the scan: hexadecimal digests hold runs
 * of digits that are no bank's number but can pass the routing check digit by chance.
 */
const records = (ws) => JSON.stringify([ws.audit, ws.notices, ws.runs, ws.achLog], (k, v) => (k === 'hash' || k === 'sha256' ? undefined : v));
/** What leaks finds, every digit but the last four masked. */
const shown = (str) => L.leaks(str).map((x) => x.replace(/\d(?=\d{4})/g, '#')).join(' ');
const paymentNotices = (ws) => (ws.notices || []).filter((n) => n.kind === 'payment');
const lastAudit = (ws) => (ws.audit || [])[(ws.audit || []).length - 1] || {};

const parts = {
  // A distribution recorded with its downloaded file; the bank returns its second entry (R03): matched by its trace,
  // applied once: the line returned, the account waiting for new details, one notice, one change-log line.
  async trace({ check }) {
    const { NS, ws, M, R } = portal();
    check('NS.achMatch is loaded with the portal', !!M && ['keyOf', 'propose', 'apply'].every((k) => typeof M[k] === 'function'), M && Object.keys(M));
    const r = run(NS, ws, 'kb-run-1');
    const { f, rec } = sendRun(NS, ws, r, ['KBC-1001', 'KBC-1002']);
    const net = lineOf(ws, r.id, 'KBC-1002').netCents;
    const items = back(NS, f, [{ id: 'KBC-1002', code: 'R03' }]);
    check('the bank file is read as one R03 for KBC-1002 with the original trace', items.length === 1 && items[0].code === 'R03' && items[0].individualId === 'KBC-1002' && items[0].originalTrace === traceOf(f, 'KBC-1002') && items[0].cents === net, J(items.map((i) => [i.code, i.individualId, i.cents])));
    const ps = M.propose(ws, items, { today: TODAY });
    const p = ps[0] || {};
    check('propose gives one match on the line of KBC-1002 in that run', ps.length === 1 && p.state === 'match' && J(p.target) === J({ type: 'line', runId: r.id, investorId: 'KBC-1002' }), J(ps.map((x) => [x.state, x.target, x.why])));
    check('its key is the original trace and the code', p.key === `${traceOf(f, 'KBC-1002')}:R03` && M.keyOf(items[0]) === p.key, p.key);
    const res = M.apply(ws, p, { by: BY, at: at(RET_DAY) });
    const a = lineOf(ws, r.id, 'KBC-1002').ach;
    check('the line is returned with the code, the bank file day, the amount and the original trace', J(a) === J({ status: 'returned', code: 'R03', date: RET_DAY, cents: net, trace: traceOf(f, 'KBC-1002'), by: BY, at: at(RET_DAY), source: 'nacha', repaid: null }), J(a));
    check('the other line is untouched', !lineOf(ws, r.id, 'KBC-1001').ach);
    const c = R.checkOf(ws, invOf(ws, 'KBC-1002'), RET_DAY);
    check("the account is 'returned' with R03 until new details come", c.state === 'returned' && c.code === 'R03' && invOf(ws, 'KBC-1002').payment.bank.check.why === items[0].words, J({ state: c.state, code: c.code }));
    const ns = paymentNotices(ws);
    const body = `Your bank returned the payment of ${usd(net)} dated ${longDay(EFFECTIVE)}. Update your bank details in Account and it is sent again.`;
    const n = ns[0] || {};
    check('one notice to that investor alone, with the subject and the sentence', ns.length === 1 && J(n.recipients) === J(['KBC-1002']) && n.subject === 'A payment was returned by your bank' && n.body === body && J(n.investors) === '[]' && !!n.id && !!n.date && !!n.audience && !!n.sentBy && n.sentByName === BY && res.notice === n, J({ count: ns.length, recipients: n.recipients, subject: n.subject }));
    check('the investor sees it in their Notices', NS.noticesFor(ws, invOf(ws, 'KBC-1002')).some((x) => x === n) && !NS.noticesFor(ws, invOf(ws, 'KBC-1001')).some((x) => x === n));
    const e = lastAudit(ws);
    check('the change log reads "ACH return R03 for KBC-1002, <amount>, distribution 2026-11-20"', e.action === 'ACH return' && e.detail === `R03 for KBC-1002, ${usd(net)}, distribution ${EFFECTIVE}` && e.actor === BY && (res.log || []).indexOf(e) >= 0, J({ action: e.action, detail: e.detail }));
    const applied = (ws.achLog || []).filter((x) => x.kind === 'applied');
    check('ws.achLog holds one applied entry with that key', applied.length === 1 && applied[0].key === p.key && applied[0].code === 'R03' && J(applied[0].target) === J(p.target) && applied[0].by === BY, J(applied));
    check('no full account number in the log, the notices, the runs or achLog', clean(records(ws)), shown(records(ws)));
    check('the payment reads "Returned by your bank on Nov 24, 2026"', (R.lineStatus(ws, r, 'KBC-1002', '2026-11-25') || {}).words === `Returned by your bank on ${longDay(RET_DAY)}`, J(R.lineStatus(ws, r, 'KBC-1002', '2026-11-25')));
    check('the file record is the one recorded', rec.entries.length === 2);
  },
  // The same return when the file was never recorded: one payment fits (investor, amount, day), proposed for a person to
  // confirm; applied only once confirmed. With a second recorded run of the same investor, amount and day: none.
  async fallback({ check }) {
    const { NS, ws, M } = portal();
    const r = run(NS, ws, 'kb-run-1');
    const { f } = sendRun(NS, ws, r, ['KBC-1001', 'KBC-1002'], { record: false });
    const net = lineOf(ws, r.id, 'KBC-1002').netCents;
    const items = back(NS, f, [{ id: 'KBC-1002', code: 'R03' }]);
    const p = M.propose(ws, items, { today: TODAY })[0] || {};
    check('with no file record, one candidate: a confirm on the line of KBC-1002', p.state === 'confirm' && J(p.target) === J({ type: 'line', runId: r.id, investorId: 'KBC-1002' }), J([p.state, p.target, p.why]));
    const before = J(ws);
    const no = thrown(() => M.apply(ws, p, { by: BY, at: at(RET_DAY) }));
    check('apply without a confirmation is refused with one sentence and writes nothing', /confirm/i.test(no) && J(ws) === before, no);
    M.apply(ws, p, { by: BY, at: at(RET_DAY), confirmed: true });
    const a = lineOf(ws, r.id, 'KBC-1002').ach || {};
    check('confirmed, the line is returned', a.status === 'returned' && a.code === 'R03' && a.cents === net && a.date === RET_DAY, J(a));
    const two = portal();
    const r1 = run(two.NS, two.ws, 'kb-run-1');
    run(two.NS, two.ws, 'kb-run-2');
    const { f: f2 } = sendRun(two.NS, two.ws, r1, ['KBC-1001', 'KBC-1002'], { record: false });
    const q = two.M.propose(two.ws, back(two.NS, f2, [{ id: 'KBC-1002', code: 'R03' }]), { today: TODAY })[0] || {};
    check("two runs of the same investor, amount and day: 'none' with the two-or-more sentence", q.state === 'none' && q.why === 'Two or more payments fit this return: enter it by hand on its line.' && !q.target, J([q.state, q.why]));
    const before2 = J(two.ws);
    check('and it is never applied, confirmed or not', !!thrown(() => two.M.apply(two.ws, q, { by: BY, at: at(RET_DAY), confirmed: true })) && J(two.ws) === before2);
    const z = two.M.propose(two.ws, back(two.NS, f2, [{ id: 'KBC-1002', code: 'R03', cents: net + 100 }]), { today: TODAY })[0] || {};
    check("no payment of that amount: 'none' with the no-match sentence", z.state === 'none' && z.why === 'No payment matches this return: enter it by hand on its line.', J([z.state, z.why]));
  },

  // The trace hits but the amount differs by a cent: a mismatch, never applied; a file never put on a run: a mismatch.
  async mismatch({ check }) {
    const { NS, ws, M } = portal();
    const r = run(NS, ws, 'kb-run-1');
    const { f } = sendRun(NS, ws, r, ['KBC-1001', 'KBC-1002']);
    const net = lineOf(ws, r.id, 'KBC-1002').netCents;
    const p = M.propose(ws, back(NS, f, [{ id: 'KBC-1002', code: 'R03', cents: net - 1 }]), { today: TODAY })[0] || {};
    check("a cent off: 'mismatch' with its sentence", p.state === 'mismatch' && p.why === "The bank's trace number matches a payment, but the investor or the amount differ: check it and enter it by hand." && !p.target, J([p.state, p.why]));
    const before = J(ws);
    const no = thrown(() => M.apply(ws, p, { by: BY, at: at(RET_DAY), confirmed: true }));
    check('apply refuses it, confirmed or not, and writes nothing', !!no && J(ws) === before && !lineOf(ws, r.id, 'KBC-1002').ach, no);
    // a file recorded for a distribution date with no run recorded for it
    const g = buildFile(NS, [entryFor(ws, 'KBC-1004', 123456)], { effective: '2026-11-23', modifier: 'B' });
    NS.achRecord.recordFile(ws, g, meta({ effective: '2026-11-23' }));
    const q = M.propose(ws, back(NS, g, [{ id: 'KBC-1004', code: 'R03' }]), { today: TODAY })[0] || {};
    check("a return of a file never put on a run: 'mismatch', 'The file it answers was never recorded as a distribution.'", q.state === 'mismatch' && q.why === 'The file it answers was never recorded as a distribution.', J([q.state, q.why]));
  },

  // The same file read again after it was applied: every item 'done'; applying again is refused; nothing changes.
  async idempotent({ check }) {
    const { NS, ws, M } = portal();
    check('NS.achMatch has every function of the plan', ['keyOf', 'propose', 'apply', 'confirmNoc', 'rejectNoc', 'payAgain', 'owed', 'uploadRecord'].every((k) => typeof M[k] === 'function'), Object.keys(M));
    const r = run(NS, ws, 'kb-run-1');
    const { f } = sendRun(NS, ws, r, ['KBC-1001', 'KBC-1002']);
    const text = backText(f, [{ id: 'KBC-1002', code: 'R03' }, { id: 'KBC-1001', code: 'R02' }]);
    const ps = M.propose(ws, NS.achReturns.parse(text).items, { today: TODAY });
    check('both items match', ps.length === 2 && ps.every((p) => p.state === 'match'), J(ps.map((p) => p.state)));
    ps.forEach((p) => M.apply(ws, p, { by: BY, at: at(RET_DAY) }));
    const snap = J(ws);
    const again = M.propose(ws, NS.achReturns.parse(text).items, { today: TODAY });
    check("read again: every item 'done'", again.length === 2 && again.every((p) => p.state === 'done'), J(again.map((p) => p.state)));
    const n1 = thrown(() => M.apply(ws, again[0], { by: BY, at: at(RET_DAY), confirmed: true }));
    const n2 = thrown(() => M.apply(ws, ps[1], { by: BY, at: at(RET_DAY) }));
    check('applying again is refused (the new proposal and the old one alike)', !!n1 && !!n2, [n1, n2]);
    check("nothing changes in the workspace's JSON", J(ws) === snap);
    check('one applied entry and one notice per item', ws.achLog.filter((x) => x.kind === 'applied').length === 2 && paymentNotices(ws).length === 2);
  },

  // Every code class: R16 holds the account with the bank's words; R06 and R99 return the line and leave the account;
  // R61 (between the banks) and R01 (debits only) are shown and change nothing.
  async actions({ check }) {
    const { NS, ws, M, R } = portal();
    const r = run(NS, ws, 'kb-run-1');
    const ids = ['KBC-1001', 'KBC-1002', 'KBC-1004', 'KBC-1008', 'KBC-1009'];
    const { f } = sendRun(NS, ws, r, ids);
    const items = back(NS, f, [
      { id: 'KBC-1001', code: 'R16' },
      { id: 'KBC-1002', code: 'R06' },
      { id: 'KBC-1008', code: 'R61' },
      { id: 'KBC-1009', code: 'R01' }
    ]);
    // R99 is no Nacha code, so the independent reader refuses it in a NACHA file: it comes in the bank's CSV report
    const csv = ['Return Date,Reason Code,Individual ID,Receiver Name,Amount,Original Trace', `11/24/2026,R99,KBC-1004,CAL CHECK,${(lineOf(ws, r.id, 'KBC-1004').netCents / 100).toFixed(2)},${traceOf(f, 'KBC-1004')}`].join('\r\n') + '\r\n';
    items.push(...NS.achReturns.parseCsv(csv, NS.achReturns.guess(csv).map).items);
    const banks = {};
    ids.forEach((id) => (banks[id] = J(invOf(ws, id).payment.bank)));
    const ps = M.propose(ws, items, { today: TODAY });
    const by = (code) => ps.find((p) => p.item.code === code) || {};
    check("R61: 'ignored', 'Between the banks: nothing changes.'", by('R61').state === 'ignored' && by('R61').why === 'Between the banks: nothing changes.', J([by('R61').state, by('R61').why]));
    check("R01: 'ignored', 'Applies to debits, which the portal does not send.'", by('R01').state === 'ignored' && by('R01').why === 'Applies to debits, which the portal does not send.', J([by('R01').state, by('R01').why]));
    check('R16, R06 and R99 match', ['R16', 'R06', 'R99'].every((c) => by(c).state === 'match'), J(ps.map((p) => [p.item.code, p.state])));
    const before = J(ws);
    check('an ignored item is never applied', !!thrown(() => M.apply(ws, by('R61'), { by: BY, at: at(RET_DAY), confirmed: true })) && !!thrown(() => M.apply(ws, by('R01'), { by: BY, at: at(RET_DAY), confirmed: true })) && J(ws) === before);
    ['R16', 'R06', 'R99'].forEach((c) => M.apply(ws, by(c), { by: BY, at: at(RET_DAY) }));
    const c1 = R.checkOf(ws, invOf(ws, 'KBC-1001'), RET_DAY);
    check("R16: the line returned, the account 'blocked' with the bank's words", (lineOf(ws, r.id, 'KBC-1001').ach || {}).code === 'R16' && c1.state === 'blocked' && c1.why === 'The bank has frozen this account.', J([c1.state, c1.why]));
    check('R06: the line returned, the account unchanged', (lineOf(ws, r.id, 'KBC-1002').ach || {}).status === 'returned' && J(invOf(ws, 'KBC-1002').payment.bank) === banks['KBC-1002']);
    check('R99 (a code the portal does not know): the line returned, the account unchanged', (lineOf(ws, r.id, 'KBC-1004').ach || {}).code === 'R99' && J(invOf(ws, 'KBC-1004').payment.bank) === banks['KBC-1004']);
    check('R61 and R01: their lines and accounts untouched', !lineOf(ws, r.id, 'KBC-1008').ach && !lineOf(ws, r.id, 'KBC-1009').ach && J(invOf(ws, 'KBC-1008').payment.bank) === banks['KBC-1008'] && J(invOf(ws, 'KBC-1009').payment.bank) === banks['KBC-1009']);
    check('no notice: none of these needs new details from the investor', paymentNotices(ws).length === 0);
  },

  // A pre-note file recorded and marked sent; its R03 return: the account 'returned', no line touched; the next file
  // holds the investor with the returned reason.
  async prenote({ check }) {
    const { NS, ws, M, R } = portal();
    const inv = invOf(ws, 'KBC-1001');
    R.markNew(inv, at(TODAY));
    const f = buildFile(NS, [entryFor(ws, 'KBC-1001', 0, 'prenote')], { effective: EFFECTIVE });
    check('the pre-note entry is a $0 pre-note (transaction code 23)', entryLine(f, 'KBC-1001').slice(1, 3) === '23' && Number(entryLine(f, 'KBC-1001').slice(29, 39)) === 0);
    const rec = R.recordFile(ws, f, meta({ for: 'prenote' }));
    R.prenotesSent(ws, rec, { by: BY, at: at(TODAY) });
    check("the account is 'prenote-sent'", R.checkOf(ws, inv, TODAY).state === 'prenote-sent', R.checkOf(ws, inv, TODAY).state);
    const runsBefore = J(ws.runs);
    const p = M.propose(ws, back(NS, f, [{ id: 'KBC-1001', code: 'R03' }]), { today: TODAY })[0] || {};
    check('its return matches the pre-note', p.state === 'match' && J(p.target) === J({ type: 'prenote', investorId: 'KBC-1001', fileId: rec.id }), J([p.state, p.target, p.why]));
    M.apply(ws, p, { by: BY, at: at(RET_DAY) });
    const c = R.checkOf(ws, inv, RET_DAY);
    check("the account is 'returned' (R03)", c.state === 'returned' && c.code === 'R03', J([c.state, c.code]));
    check('no distribution line is touched', J(ws.runs) === runsBefore);
    check('the change log reads "ACH return R03 for KBC-1001, $0.00, pre-note"', lastAudit(ws).action === 'ACH return' && lastAudit(ws).detail === 'R03 for KBC-1001, $0.00, pre-note', lastAudit(ws).detail);
    const fe = R.fileEntries(ws, [{ investor: inv, cents: 100000 }], { today: '2026-11-25', effective: '2026-11-25' });
    check('the next file holds the investor with the returned reason', fe.entries.length === 0 && fe.held.length === 1 && fe.held[0].kind === 'returned' && /^Returned by the bank \(R03, /.test(fe.held[0].reason), J(fe.held.map((h) => [h.kind, h.reason])));
  },

  // A change from the bank (C01) waits for an admin: old and new endings shown; the old details are paid for a while,
  // then held; confirmed, the new account is 'new' (a pre-note follows); a second change rejected with a reason; a
  // corrected routing number failing its check digit refused; C14 confirmed holds the account for wire details.
  async noc({ check }) {
    const { NS, ws, M, R } = portal();
    const r = run(NS, ws, 'kb-run-1');
    const { f } = sendRun(NS, ws, r, ['KBC-1001', 'KBC-1002']);
    const inv = invOf(ws, 'KBC-1001');
    const items = back(NS, f, [{ id: 'KBC-1001', code: 'C01', data: L.account(21) }]);
    const p = M.propose(ws, items, { today: TODAY })[0] || {};
    check('C01 matches the account of KBC-1001, showing the old and the new endings', p.state === 'match' && J(p.target) === J({ type: 'account', investorId: 'KBC-1001' }) && J(p.old) === J({ ending: '0001' }) && J(p.now) === J({ ending: '0021' }), J([p.state, p.target, p.old, p.now]));
    const res = M.apply(ws, p, { by: BY, at: at(RET_DAY) });
    const pend = inv.payment.bank.pending || {};
    check('applied, it is only pending: the account keeps its details', pend.code === 'C01' && pend.account === L.account(21) && pend.date === RET_DAY && pend.key === p.key && inv.payment.bank.account === L.account(1) && res.notice === null);
    check('the change log reads "C01 for KBC-1001: account ending 0001 → ending 0021"', lastAudit(ws).action === 'Bank change proposed' && lastAudit(ws).detail === 'C01 for KBC-1001: account ending 0001 → ending 0021', lastAudit(ws).detail);
    const d5 = NS.nacha.nextBankingDay(RET_DAY, 5);
    const d7 = NS.nacha.nextBankingDay(RET_DAY, 7);
    const fe5 = R.fileEntries(ws, [{ investor: inv, cents: 100000 }], { today: d5, effective: d5 });
    check('5 banking days on, the old details are still paid', fe5.entries.length === 1 && fe5.entries[0].account === L.account(1), J(fe5.held.map((h) => h.kind)));
    const g = buildFile(NS, fe5.entries, { effective: d5, modifier: 'C', now: new Date(d5 + 'T10:00:00') });
    R.recordFile(ws, g, meta({ effective: d5, at: at(d5) }));
    const fe7 = R.fileEntries(ws, [{ investor: inv, cents: 100000 }], { today: d7, effective: d7 });
    check('7 banking days on, after a payment to the old details, the account is held', fe7.entries.length === 0 && fe7.held.length === 1 && fe7.held[0].kind === 'pending', J(fe7.held.map((h) => h.kind)));
    check('confirmNoc without a person is refused', !!thrown(() => M.confirmNoc(ws, 'KBC-1001', { at: at(d7) })));
    const cn = M.confirmNoc(ws, 'KBC-1001', { by: BY, at: at(d7) }) || {};
    check("confirmed: the account takes the corrected number, nothing pending, state 'new' (a pre-note follows)", inv.payment.bank.account === L.account(21) && !inv.payment.bank.pending && R.checkOf(ws, inv, d7).state === 'new', R.checkOf(ws, inv, d7).state);
    check('the change log reads "Bank details corrected (C01): account ending 0021"', `${lastAudit(ws).action} ${lastAudit(ws).detail}` === 'Bank details corrected (C01): account ending 0021' && lastAudit(ws).record === 'KBC-1001', `${lastAudit(ws).action} ${lastAudit(ws).detail}`);
    const cnn = paymentNotices(ws).filter((n) => n.recipients.indexOf('KBC-1001') >= 0);
    check('a notice tells the investor the new ending', cnn.length === 1 && cnn[0].body === 'Your bank sent a correction: distributions now go to the account ending 0021.' && cn.notice === cnn[0], J(cnn.map((n) => n.body)));
    check('confirmNoc with nothing pending is refused', !!thrown(() => M.confirmNoc(ws, 'KBC-1001', { by: BY, at: at(d7) })));
    // a second change, entered by hand (no trace): the investor it names, confirmed by a person, then rejected
    const h = NS.achReturns.byHand({ code: 'C01', date: d7, investorId: 'KBC-1001', cents: 0, runId: r.id, corrected: L.account(22) });
    const q = M.propose(ws, [h], { today: d7 })[0] || {};
    check("a second C01 by hand: 'confirm' on the account", q.state === 'confirm' && J(q.target) === J({ type: 'account', investorId: 'KBC-1001' }) && J(q.old) === J({ ending: '0021' }) && J(q.now) === J({ ending: '0022' }), J([q.state, q.target, q.old, q.now]));
    M.apply(ws, q, { by: BY, at: at(d7), confirmed: true });
    check('rejectNoc without a reason is refused', !!thrown(() => M.rejectNoc(ws, 'KBC-1001', { by: BY, at: at(d7) })) && !!inv.payment.bank.pending);
    M.rejectNoc(ws, 'KBC-1001', { by: BY, why: 'The investor confirmed the current account by phone.', at: at(d7) });
    check('rejected with a reason: nothing pending, the account as it was, the change log says so', !inv.payment.bank.pending && inv.payment.bank.account === L.account(21) && lastAudit(ws).action === 'Bank change not applied' && lastAudit(ws).detail.indexOf('The investor confirmed the current account by phone.') >= 0, lastAudit(ws).detail);
    // C02 whose corrected routing number fails the check digit
    const bad = NS.achReturns.byHand({ code: 'C02', date: d7, investorId: 'KBC-1002', cents: 0, trace: traceOf(f, 'KBC-1002'), corrected: '190000018' });
    const b = M.propose(ws, [bad], { today: d7 })[0] || {};
    const snap = J(ws);
    const no = thrown(() => M.apply(ws, b, { by: BY, at: at(d7), confirmed: true }));
    check('C02 with a routing number failing its check digit is refused, nothing written', no === 'The corrected routing number fails the check digit.' && J(ws) === snap, no);
    // C14: the account is abroad
    const c14 = NS.achReturns.byHand({ code: 'C14', date: d7, investorId: 'KBC-1002', cents: 0, trace: traceOf(f, 'KBC-1002') });
    const w = M.propose(ws, [c14], { today: d7 })[0] || {};
    M.apply(ws, w, { by: BY, at: at(d7) });
    const inv2 = invOf(ws, 'KBC-1002');
    check('C14 waits as pending with nothing to copy', J(Object.keys(inv2.payment.bank.pending || {}).sort()) === J(['at', 'code', 'date', 'key']), J(Object.keys(inv2.payment.bank.pending || {})));
    M.confirmNoc(ws, 'KBC-1002', { by: BY, at: at(d7) });
    const c2 = R.checkOf(ws, inv2, d7);
    check('C14 confirmed: the account blocked with the wire words, and the investor asked for wire details', c2.state === 'blocked' && c2.why === 'The bank says this account is outside the United States: ask the investor for international wire details.' && !inv2.payment.bank.pending && paymentNotices(ws).some((n) => n.recipients[0] === 'KBC-1002' && /wire details/.test(n.body) && /Account/.test(n.body)), J([c2.state, c2.why]));
    check('no full account number in the log, the notices, the runs or achLog', clean(records(ws)), shown(records(ws)));
  },

  // A redemption payment file whose refs map the trace to a paid request; its R02 return marks the request returned.
  async redemption({ check }) {
    const { NS, ws, M } = portal();
    ws.requests = ws.requests || [];
    const req = { id: 'req-kb-1', type: 'redemption', offeringId: 'kb-fund-ii', investorId: 'KBC-1004', cents: 500000, full: false, dealing: '2026-10-31', status: 'paid', decided: '2026-11-02', paid: EFFECTIVE, paidCents: 500000 };
    ws.requests.push(req);
    const f = buildFile(NS, [Object.assign(entryFor(ws, 'KBC-1004', 500000), { ref: 'req-kb-1' })]);
    NS.achRecord.recordFile(ws, f, meta({ for: 'redemption', refs: { [traceOf(f, 'KBC-1004')]: 'req-kb-1' } }));
    const p = M.propose(ws, back(NS, f, [{ id: 'KBC-1004', code: 'R02' }]), { today: TODAY })[0] || {};
    check('the R02 matches the redemption request', p.state === 'match' && J(p.target) === J({ type: 'request', requestId: 'req-kb-1' }), J([p.state, p.target, p.why]));
    M.apply(ws, p, { by: BY, at: at(RET_DAY) });
    const a = req.ach || {};
    check('the request is returned with the code, the day and the amount', a.status === 'returned' && a.code === 'R02' && a.date === RET_DAY && a.cents === 500000 && a.repaid === null, J(a));
    check('the change log reads "ACH return R02 for KBC-1004, $5,000.00, redemption req-kb-1"', lastAudit(ws).detail === 'R02 for KBC-1004, $5,000.00, redemption req-kb-1', lastAudit(ws).detail);
    const n = paymentNotices(ws)[0] || {};
    check('the investor is told (R02 needs new details)', J(n.recipients) === J(['KBC-1004']) && n.body === `Your bank returned the payment of $5,000.00 dated ${longDay(EFFECTIVE)}. Update your bank details in Account and it is sent again.`, n.body);
    const ow = M.owed(ws, { today: RET_DAY });
    check('owed lists the request', ow.length === 1 && J(ow[0].target) === J(p.target) && ow[0].investorId === 'KBC-1004' && ow[0].cents === 500000 && ow[0].code === 'R02' && ow[0].state === 'returned' && ow[0].payable === false && !!ow[0].reason, J(ow.map((x) => [x.investorId, x.cents, x.state, x.payable])));
  },

  // Paying a returned line again: by check, by ACH only with a recorded file for it, never by wire to an ACH payee.
  async repay({ check }) {
    const { NS, ws, M, R } = portal();
    const r = run(NS, ws, 'kb-run-1');
    const { f } = sendRun(NS, ws, r, ['KBC-1001', 'KBC-1002']);
    M.propose(ws, back(NS, f, [{ id: 'KBC-1001', code: 'R03' }, { id: 'KBC-1002', code: 'R03' }]), { today: TODAY }).forEach((p) => M.apply(ws, p, { by: BY, at: at(RET_DAY) }));
    const t1 = { type: 'line', runId: r.id, investorId: 'KBC-1001' };
    const t2 = { type: 'line', runId: r.id, investorId: 'KBC-1002' };
    const ow = M.owed(ws, { today: RET_DAY });
    check('owed lists both lines, held until new details come', ow.length === 2 && ow.every((x) => x.state === 'returned' && x.payable === false && /^Returned by the bank/.test(x.reason)) && ow.map((x) => x.cents).join() === [t1, t2].map((t) => lineOf(ws, r.id, t.investorId).netCents).join(), J(ow.map((x) => [x.investorId, x.state, x.payable])));
    const w = thrown(() => M.payAgain(ws, t2, { how: 'wire', on: '2026-11-30', by: BY, at: at('2026-11-30') }));
    check("'wire' for an ACH payee is refused", !!w && lineOf(ws, r.id, 'KBC-1002').ach.status === 'returned', w);
    check('no person, or a day not YYYY-MM-DD, is refused', !!thrown(() => M.payAgain(ws, t2, { how: 'check', on: '2026-11-30', at: at('2026-11-30') })) && !!thrown(() => M.payAgain(ws, t2, { how: 'check', on: '11/30/2026', by: BY, at: at('2026-11-30') })));
    M.payAgain(ws, t2, { how: 'check', on: '2026-11-30', by: BY, at: at('2026-11-30') });
    const a2 = lineOf(ws, r.id, 'KBC-1002').ach;
    check("by check: 'repaid', and the payment reads 'Paid again on Nov 30, 2026'", a2.status === 'repaid' && J(a2.repaid) === J({ how: 'check', on: '2026-11-30', by: BY, at: at('2026-11-30'), fileId: '' }) && (R.lineStatus(ws, r, 'KBC-1002', '2026-12-01') || {}).words === 'Paid again on Nov 30, 2026', J(R.lineStatus(ws, r, 'KBC-1002', '2026-12-01')));
    check('the change log says "Returned payment paid again"', lastAudit(ws).action === 'Returned payment paid again', lastAudit(ws).action);
    check('paying it again a second time is refused', !!thrown(() => M.payAgain(ws, t2, { how: 'check', on: '2026-12-01', by: BY, at: at('2026-12-01') })));
    const noFile = thrown(() => M.payAgain(ws, t1, { how: 'ach', on: '2026-12-01', by: BY, at: at('2026-12-01') }));
    check('by ACH without a file record for paying it again: refused', !!noFile && lineOf(ws, r.id, 'KBC-1001').ach.status === 'returned', noFile);
    const g = buildFile(NS, [entryFor(ws, 'KBC-1001', lineOf(ws, r.id, 'KBC-1001').netCents)], { effective: '2026-12-01', modifier: 'D', now: new Date(2026, 10, 30, 10, 0) });
    const rec = R.recordFile(ws, g, meta({ for: 'repay', effective: '2026-12-01', at: at('2026-11-30') }));
    M.payAgain(ws, t1, { how: 'ach', on: '2026-12-01', by: BY, at: at('2026-11-30'), fileId: rec.id });
    const a1 = lineOf(ws, r.id, 'KBC-1001').ach;
    check('by ACH with that file record: repaid, naming the file', a1.status === 'repaid' && a1.repaid.how === 'ach' && a1.repaid.fileId === rec.id, J(a1.repaid));
    check('owed is then empty', M.owed(ws, { today: '2026-12-01' }).length === 0);
  },

  // Fund A (phase 11): a return entered by hand on FA-1001's line, confirmed, then paid again by check: the books hold
  // 16-04's ret: and repaid: entries for the line's net.
  // The books are posted as of the portal's own day, so this case loads the portal on 2027-01-20 (fund A's run is paid
  // 2026-12-15, as phase 16-04's posting check does).
  async books({ check }) {
    const NS = L.loadPortal(undefined, { today: '2027-01-20', edition: 'diy', extra: EXTRA });
    const F = JSON.parse(JSON.stringify(require(path.join(L.P11, 'checks/fixtures/fund-a.js'))));
    const ws = F.records;
    const oid = F.expect.offeringId;
    const o = ws.offerings.find((x) => x.id === oid);
    const M = NS.achMatch;
    const DAY = '2027-01-20';
    const h = NS.achReturns.byHand({ code: 'R03', date: '2026-12-17', investorId: 'FA-1001', cents: 600000, runId: 'fa-run-1' });
    const p = M.propose(ws, [h], { today: DAY })[0] || {};
    check("by hand on its line: 'confirm' on fa-run-1's line of FA-1001", p.state === 'confirm' && J(p.target) === J({ type: 'line', runId: 'fa-run-1', investorId: 'FA-1001' }), J([p.state, p.target, p.why]));
    M.apply(ws, p, { by: BY, at: '2026-12-17T15:00:00.000Z', confirmed: true });
    M.payAgain(ws, p.target, { how: 'check', on: '2027-01-05', by: BY, at: '2027-01-05T15:00:00.000Z' });
    const d = NS.books.desired(ws, o, { today: DAY });
    const ret = d.filter((e) => e.src === 'ret:fa-run-1:FA-1001');
    const rep = d.filter((e) => e.src === 'repaid:fa-run-1:FA-1001');
    check('desired holds ret:fa-run-1:FA-1001 dated the return: [1000 +600,000][2000 -600,000]', ret.length === 1 && ret[0].date === '2026-12-17' && J(ret[0].lines) === J([['1000', 600000, 'FA-1001'], ['2000', -600000, 'FA-1001']]), J(ret.map((e) => [e.date, e.lines])));
    check('and repaid:fa-run-1:FA-1001 dated the day paid again: [2000 +600,000][1000 -600,000]', rep.length === 1 && rep[0].date === '2027-01-05' && J(rep[0].lines) === J([['2000', 600000, 'FA-1001'], ['1000', -600000, 'FA-1001']]), J(rep.map((e) => [e.date, e.lines])));
  },

  // An uploaded return file is kept as its name, size and SHA-256 only; no full account number anywhere but the bank.
  async upload({ check }) {
    const { NS, ws, M } = portal();
    const r = run(NS, ws, 'kb-run-1');
    const { f } = sendRun(NS, ws, r, ['KBC-1001', 'KBC-1002']);
    const text = backText(f, [{ id: 'KBC-1002', code: 'R03' }, { id: 'KBC-1001', code: 'C01', data: L.account(21) }]);
    const items = NS.achReturns.parse(text).items;
    const ps = M.propose(ws, items, { today: TODAY });
    ps.forEach((p) => M.apply(ws, p, { by: BY, at: at(RET_DAY) }));
    const bytes = Buffer.from(text, 'utf8');
    const sha = NS.audit.sha256(text);
    check("the portal's SHA-256 is the file's", sha === require('crypto').createHash('sha256').update(bytes).digest('hex'), sha && sha.slice(0, 8));
    const u = M.uploadRecord(ws, { name: 'returns-2026-11-24.ach', size: bytes.length, sha256: sha, kind: 'nacha', items, applied: ps.length, by: BY, at: at(RET_DAY) });
    const kept = ws.achLog.filter((x) => x.kind === 'returns');
    check('one record of the upload: name, size, SHA-256, counts, who and when', kept.length === 1 && kept[0] === u && u.name === 'returns-2026-11-24.ach' && u.size === bytes.length && u.sha256 === sha && u.items === 2 && u.applied === 2 && u.by === BY && u.at === at(RET_DAY), J(Object.keys(u || {})));
    check("the record holds none of the file's text", J(u).indexOf(text.slice(0, 40)) < 0 && J(u).indexOf(traceOf(f, 'KBC-1002')) < 0);
    check('no full account number in the log, the notices, the runs or achLog, and lib16.leaks finds nothing', clean(records(ws)), shown(records(ws)));
    const elsewhere = J(Object.assign({}, ws, { investors: ws.investors.map((i) => Object.assign({}, i, { payment: undefined })) }));
    check('outside investor.payment.bank no full fixture account number is stored', ACCOUNT_NS.every((n) => elsewhere.indexOf(L.account(n)) < 0));
  },

  // The check's own guard: an unknown --case name and an empty list each exit 1 with a FAIL line.
  async selfcheck({ check }) {
    const child = (args) => {
      const out = fs.mkdtempSync(path.join(os.tmpdir(), 'cv-match16-out-'));
      try {
        const r = spawnSync(process.execPath, [__filename].concat(args), { encoding: 'utf8', env: Object.assign({}, process.env, { GATE_FRESH: '1', P6_OUT: out }) });
        return { status: r.status, out: String(r.stdout || '') + String(r.stderr || '') };
      } finally {
        fs.rmSync(out, { recursive: true, force: true });
      }
    };
    const last = (s) => s.trim().split('\n').pop();
    const u = child(['--case', 'nosuchcase']);
    check('an unknown --case name exits 1 with a FAIL line', u.status === 1 && /^FAIL unknown case name: nosuchcase/m.test(u.out) && last(u.out).indexOf(`${NAME}: FAIL`) === 0, last(u.out));
    const e = child(['--case', '']);
    check('an empty --case list exits 1 with a FAIL line', e.status === 1 && /^FAIL no cases to run/m.test(e.out) && last(e.out).indexOf(`${NAME}: FAIL`) === 0, last(e.out));
  }
};

L.runParts(parts, { name: NAME, unit: 'cases', flag: '--case' });
