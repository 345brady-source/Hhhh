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
  'KBC-1008': { n: 8, rdfi: 0, type: 'checking', holder: 'Dee Check' }
};
const ACCOUNT_NS = [1, 2, 4, 8, 21, 22];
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
 * (a change's corrected data) } ]; returns (R codes) in one batch, changes (C codes, SEC COR, $0) in another. created:
 * the file's creation day. The text passes the independent reader or this throws.
 */
function backText(f, items, created) {
  const header = f.lines.find((l) => l[0] === '5');
  const groups = [items.filter((it) => it.code[0] === 'R'), items.filter((it) => it.code[0] === 'C')].filter((g) => g.length);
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
  }
};

L.runParts(parts, { name: NAME, unit: 'cases', flag: '--case' });
