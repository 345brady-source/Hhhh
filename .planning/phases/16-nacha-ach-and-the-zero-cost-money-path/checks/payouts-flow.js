// gate: browser
// last "PAYOUTS FLOW: PASS (parts run: 6)"
// Money out besides distribution files (plan 16-12: D-04, D-06, AC-05, AC-12, AC-14, AC-16, F-16; phase 15 C-10), the way
// the owner sees it: the portal inside a sandboxed iframe that refuses every connection (phase 10's lib10), at 390x844 with
// touch and at 1280x800, with the page's clock on 19 November 2026 (a Thursday). The sample firm is Pellbrook (it has
// open-ended funds); its approved redemptions are set up through the page's workspace (the sample has none payable).
//   redemption-phone an approved redemption of an ACH investor whose dealing month is final: the Requests page's
//                    "Redemption payments" lists it; Generate NACHA file; Download as the admin: the bytes pass the
//                    independent reader, credit the amount once, the description reads REDEMPTION; the record is for
//                    'redemption' with refs naming the request; the row reads "In file <name>"; it is in no new file;
//                    Record payment: paid on the file's effective date, the change log says "by ACH"
// No file's text and no full account number or IBAN is printed by this check.
//   NODE_PATH=$(npm root -g) node payouts-flow.js [--only part1,part2]
// The last line is "PAYOUTS FLOW: PASS (parts run: N)" or "PAYOUTS FLOW: FAIL (parts run: N) - <failed parts>".
'use strict';
const path = require('path');
const fs = require('fs');
const T = require('../../10-investor-tax-documents-and-withholding/checks/lib10.js');
const L16 = require('./lib16.js');
const Lib = T.Lib;

const OUT = path.join(Lib.OUT, 'payouts-flow');
fs.mkdirSync(OUT, { recursive: true });
Lib.describeShots([
  [/-redemptions\.png$/, 'Investor requests, "Redemption payments": the payees of the redemption file and the file built for them.'],
  [/-infile\.png$/, 'Investor requests after the file was downloaded: the request reads "In file <name>".']
]);

const TODAY = '2026-11-19';
const NEXT = '2026-11-20';
const FIRM = 'pellbrook';
const FUND = 'pb-long-short';
const ADMIN = 'Only an admin can download or copy a payment file.';
const ADMIN_DO = 'Only an admin can do this.';
const longDay = (iso) => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

/** The Pellbrook sample, signed in as `role` (lib10's sample() for another firm). */
async function firm(fr, role) {
  const open = () => fr.evaluate((id) => !!(window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === id), FIRM);
  if (!(await open())) {
    const link = `[data-action=diy-sample][data-id=${FIRM}]`;
    if (await fr.locator(link).count()) await T.press(fr, link);
    else await fr.evaluate((id) => window.CVPortal.app.setClient(id, 'console'), FIRM);
    await fr.waitForFunction((id) => !!(window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === id), FIRM);
  }
  await fr.waitForSelector('#demo-role', { state: 'attached' });
  await fr.evaluate((role) => {
    const el = document.getElementById('demo-role');
    if (!Array.from(el.options).some((o) => o.value === role)) throw new Error(`firm: this page has no role ${role}`);
    el.value = role;
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }, role);
  await fr.waitForFunction((role) => window.CVPortal.state.role === role, role);
  await fr.waitForTimeout(300);
}
/** Open a view by its route and wait for something of it. */
async function go(fr, route, sel) {
  await fr.evaluate((r) => (location.hash = '#' + r), route);
  await fr.waitForSelector(sel, { timeout: 15000 });
  await fr.waitForTimeout(300);
}
/**
 * An approved redemption at the 2026-10-31 dealing date (final on 2026-11-19) for the n-th ACH holder of the fund who
 * held it before 2025-10 (or the investor given), through the page's workspace; resolves to { id, investorId, title }.
 */
const approved = (fr, id, cents, pick) =>
  T.ws(
    fr,
    (w, a) => {
      const inv = a.investorId
        ? w.investors.find((i) => i.id === a.investorId)
        : w.investors.filter((i) => i.onboarding.status === 'complete' && i.payment && i.payment.method === 'ach' && i.payment.bank && i.positions.some((p) => p.offeringId === a.fund && p.date < '2025-10-01'))[a.n || 0];
      w.requests.push({ id: a.id, type: 'redemption', offeringId: a.fund, investorId: inv.id, submitted: '2026-09-01', dealing: '2026-10-31', full: false, cents: a.cents, status: 'approved', decided: '2026-09-03', signedBy: inv.contact, signedAt: '2026-09-01T15:12:00Z' });
      return { id: a.id, investorId: inv.id, title: inv.title };
    },
    { id, cents, fund: FUND, n: (pick && pick.n) || 0, investorId: (pick && pick.investorId) || '' }
  );
/** The workspace's file log and change log, as plain data. */
const logs = (fr) =>
  fr.evaluate(() => {
    const NS = window.CVPortal;
    const w = NS.state.ws;
    const audit = NS.audit && NS.audit.ensureLog ? NS.audit.ensureLog(w) : w.audit || [];
    return { ach: JSON.parse(JSON.stringify(w.achLog || [])), audit: audit.map((e) => ({ action: e.action, detail: e.detail })) };
  });
const reqOf = (fr, id) => fr.evaluate((id) => JSON.parse(JSON.stringify(window.CVPortal.state.ws.requests.find((r) => r.id === id) || null)), id);
/** Every full bank account number and IBAN of the workspace (investors and the settlement account), 6 characters or more. */
const secretsOf = (fr) =>
  fr.evaluate(() => {
    const w = window.CVPortal.state.ws;
    const out = [];
    w.investors.forEach((i) => {
      const p = i.payment || {};
      if (p.bank && p.bank.account) out.push(String(p.bank.account).replace(/\s/g, ''));
      if (p.wire && (p.wire.iban || p.wire.account)) out.push(String(p.wire.iban || p.wire.account).replace(/\s/g, ''));
    });
    const off = w.tenant.ach && w.tenant.ach.offset;
    if (off && off.account) out.push(String(off.account).replace(/\s/g, ''));
    return out.filter((a) => a.length >= 6);
  });
/** No full account number or IBAN on the page (the NACHA preview's records and field view left out), in toasts or in the change log. */
async function noAccounts(check, fr, label) {
  const secrets = await secretsOf(fr);
  const seen = await fr.evaluate(() => {
    const parts = [];
    const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = tw.nextNode())) {
      const el = n.parentElement;
      if (!el || el.closest('script, style')) continue;
      if (el.closest('#nacha-text, .nacha-fields')) continue;
      parts.push(n.nodeValue);
    }
    document.querySelectorAll('input, textarea').forEach((x) => parts.push(x.value));
    const NS = window.CVPortal;
    const log = NS.audit && NS.audit.ensureLog ? NS.audit.ensureLog(NS.state.ws) : [];
    return { page: parts.join('\n'), log: JSON.stringify(log), files: JSON.stringify(NS.state.ws.achLog || []) };
  });
  const found = secrets.filter((a) => seen.page.indexOf(a) >= 0 || seen.log.indexOf(a) >= 0 || seen.files.indexOf(a) >= 0).map((a) => 'ending ' + a.slice(-4));
  check(`${label}: no full account number or IBAN on the page outside the NACHA preview, in toasts, the change log or the file records (${secrets.length} known)`, secrets.length > 0 && found.length === 0, found);
}
/** Press a button that downloads; resolves to { name, text } or null. The text is never printed. */
async function grab(A, fr, sel) {
  const [dl] = await Promise.all([A.page.waitForEvent('download', { timeout: 15000 }).catch(() => null), T.press(fr, sel)]);
  if (!dl) return null;
  const text = fs.readFileSync(await dl.path(), 'latin1');
  await dl.delete().catch(() => {});
  return { name: dl.suggestedFilename(), text };
}
/** A NACHA file's investor credit entries [{ id, cents, trace }] and its batches' entry descriptions. */
function readNacha(text) {
  const lines = text.split(/\r?\n/);
  return {
    entries: lines.filter((l) => l[0] === '6' && l.slice(39, 54).trim() !== 'OFFSET').map((l) => ({ id: l.slice(39, 54).trim(), cents: Number(l.slice(29, 39)), trace: l.slice(79, 94) })),
    descriptions: lines.filter((l) => l[0] === '5').map((l) => l.slice(53, 63).trim())
  };
}
/** The Redemption payments panel: { text, rows: [{ text }], build, why, file } (null when there is none). */
const redPanel = (fr) =>
  fr.evaluate(() => {
    const box = document.getElementById('red-pay');
    if (!box) return null;
    const b = box.querySelector('[data-action=red-build]');
    const bar = b && b.parentElement;
    const hint = bar && bar.querySelector(':scope > .cs-hint');
    const btn = (a) => {
      const x = box.querySelector(`[data-action=${a}]`);
      return x ? (x.disabled ? 'disabled' : 'enabled') : 'none';
    };
    return {
      text: box.innerText.replace(/\s+/g, ' ').trim(),
      rows: Array.from(box.querySelectorAll('tbody tr')).map((r) => ({ id: r.getAttribute('data-id') || '', text: r.innerText.replace(/\s+/g, ' ').trim() })),
      build: b ? (b.disabled ? 'disabled' : 'enabled') : 'none',
      why: hint ? hint.innerText.trim() : '',
      download: btn('red-download'),
      copy: btn('red-copy'),
      red: box.querySelectorAll('.cs-checks .is-bad').length,
      file: !!box.querySelector('#nacha-text')
    };
  });
/** The draft redemption file: { name, refs: [ref], ids } or null. */
const redFile = (fr) =>
  fr.evaluate(() => {
    const p = window.CVPortal.state.ui.red;
    const f = p && p.file;
    return f ? { name: f.filename, refs: f.entries.map((e) => e.ref), ids: f.entries.map((e) => e.id), again: f.again || null } : null;
  });
/** Press Generate NACHA file on the Redemption payments panel; resolves to the file drawn (or null). */
async function generate(fr) {
  await fr.evaluate(() => window.CVPortal.state.ui.red && (window.CVPortal.state.ui.red.file = null));
  await T.press(fr, '#red-pay [data-action=red-build]');
  await fr.waitForFunction(() => !!(window.CVPortal.state.ui.red && window.CVPortal.state.ui.red.file), null, { timeout: 10000 }).catch(() => {});
  return redFile(fr);
}
/** The request's row on the Investor requests list (its text and its buttons). */
const reqRow = (fr, id) =>
  fr.evaluate((id) => {
    const b = document.querySelector(`.cs-panel:not(#red-pay) [data-id="${id}"]`);
    const tr = b ? b.closest('tr') : Array.from(document.querySelectorAll('.cs-panel tbody tr')).find((r) => !r.closest('#red-pay') && r.innerText.indexOf(id) >= 0);
    if (!tr) return null;
    const btn = (a) => {
      const x = tr.querySelector(`[data-action=${a}]`);
      return x ? (x.disabled ? 'disabled' : 'enabled') : 'none';
    };
    return { text: tr.innerText.replace(/\s+/g, ' ').trim(), paid: btn('req-paid'), again: btn('red-again') };
  }, id);
const toastText = (fr) => fr.evaluate(() => ((document.getElementById('toasts') || {}).innerText || '').replace(/\s+/g, ' ').trim());
const clearToasts = (fr) =>
  fr.evaluate(() => {
    const el = document.getElementById('toasts');
    if (el) el.innerHTML = '';
  });
async function shot(A, fr, name, sel) {
  await clearToasts(fr);
  await fr.evaluate((sel) => {
    const box = sel && document.querySelector(sel);
    if (box) box.scrollIntoView({ block: 'start' });
  }, sel || '');
  await fr.waitForTimeout(300);
  await A.page.screenshot({ path: path.join(OUT, name) });
}
/** The checks every part ends with. */
async function finish(check, A, fr) {
  await noAccounts(check, fr, 'at the end');
  await T.wayOut(check, fr);
  await T.leak(check, fr);
  await T.quiet(check, A, fr);
  await A.context.close();
}

const parts = {
  async 'redemption-phone'({ check, S }) {
    const { A, fr } = await T.framed(S, 'phone', { clock: TODAY });
    await T.proveRefused(check, A, fr);
    await firm(fr, 'admin');
    const q = await approved(fr, 'req-pay-1', 2500000);
    await go(fr, 'console-requests', '.cs-head');
    await fr.waitForSelector('#red-pay', { timeout: 8000 }).catch(() => {});
    const p0 = await redPanel(fr);
    const row0 = p0 && p0.rows.find((r) => r.id === q.id);
    check('the Investor requests page has "Redemption payments" listing the approved redemption with its amount and how it is paid', !!p0 && /Redemption payments/.test(p0.text) && !!row0 && row0.text.indexOf(q.title) >= 0 && row0.text.indexOf('$25,000.00') >= 0 && /ACH · (Checking|Savings) ••\d{4}/.test(row0.text), p0 && { text: p0.text.slice(0, 300), row0 });
    check('its payment date defaults to the next banking day', (await fr.evaluate(() => (document.getElementById('rp-date') || {}).value)) === NEXT);
    check('Generate NACHA file is open', !!p0 && p0.build === 'enabled', p0 && { build: p0.build, why: p0.why });
    const start = await logs(fr);
    const g = await generate(fr);
    check('Generate builds the file with that request as its one entry, and writes nothing', !!g && g.refs.length === 1 && g.refs[0] === q.id && JSON.stringify((await logs(fr)).ach) === JSON.stringify(start.ach), g);
    const p1 = await redPanel(fr);
    check('the file panel is drawn with its checks, Download and Copy open, no red check', !!p1 && p1.file && p1.download === 'enabled' && p1.copy === 'enabled' && p1.red === 0, p1 && { download: p1.download, copy: p1.copy, red: p1.red, file: p1.file });
    await shot(A, fr, 'phone-redemptions.png', '#red-pay');
    const d = await grab(A, fr, '#red-pay [data-action=red-download]');
    const v = d ? L16.validate(d.text) : { ok: false, out: 'no download' };
    check('the downloaded file passes the independent reader', v.ok, v.out);
    const n = d ? readNacha(d.text) : { entries: [], descriptions: [] };
    check('it credits the redemption amount once, to that investor', n.entries.length === 1 && n.entries[0].id === q.investorId && n.entries[0].cents === 2500000, n.entries.map((e) => ({ id: e.id, cents: e.cents })));
    check('its description field reads REDEMPTION', n.descriptions.length > 0 && n.descriptions.every((x) => x === 'REDEMPTION'), n.descriptions);
    const l1 = await logs(fr);
    const rec = l1.ach.filter((x) => x.kind === 'file').slice(-1)[0];
    check("the stored record is for 'redemption', its refs map the entry's trace to the request", !!rec && rec.for === 'redemption' && !!d && rec.name === d.name && n.entries.length === 1 && rec.refs[n.entries[0].trace] === q.id, rec && { for: rec.for, refs: Object.values(rec.refs || {}), name: rec.name === (d && d.name) });
    const added = l1.audit.slice(start.audit.length);
    check('the change log says "NACHA file downloaded" with the file name', added.some((e) => e.action === 'NACHA file downloaded' && !!d && e.detail.indexOf(d.name) >= 0), added.map((e) => e.action));
    await fr.evaluate(() => window.CVPortal.app.render());
    await fr.waitForTimeout(300);
    const p2 = await redPanel(fr);
    const row2 = p2 && p2.rows.find((r) => r.id === q.id);
    check('its row reads "In file <name>"', !!row2 && !!rec && row2.text.indexOf(`In file ${rec.name}`) >= 0, row2);
    await shot(A, fr, 'phone-infile.png', '#red-pay');
    // Generate again offers it in no new file
    const again = p2 && p2.build === 'enabled' ? await generate(fr) : null;
    check('Generate again offers it in no new file', !!p2 && (p2.build === 'disabled' || !again || again.refs.indexOf(q.id) < 0), p2 && { build: p2.build, why: p2.why, again });
    // Record payment: paid on the file's effective date, by ACH
    await clearToasts(fr);
    await T.press(fr, `[data-action=req-paid][data-id="${q.id}"]`);
    await fr.waitForTimeout(400);
    const r = await reqOf(fr, q.id);
    const t = await toastText(fr);
    check("Record payment: the request is paid on the file's effective date", !!r && !!rec && r.status === 'paid' && r.paid === rec.effective && rec.effective === NEXT, r && { status: r.status, paid: r.paid, effective: rec && rec.effective });
    check(`the message reads "$25,000.00 redemption recorded as paid by ACH on ${longDay(NEXT)}."`, t.indexOf(`$25,000.00 redemption recorded as paid by ACH on ${longDay(NEXT)}.`) >= 0, t);
    const l2 = await logs(fr);
    const paidLog = l2.audit.filter((e) => e.action === 'Redemption paid').slice(-1)[0];
    check('the change log\'s "Redemption paid" says "by ACH"', !!paidLog && paidLog.detail.indexOf(`$25,000.00 by ACH`) >= 0 && paidLog.detail.indexOf(q.investorId) >= 0, paidLog);
    await finish(check, A, fr);
  }
};
// What a failed check prints never holds a long number from the page: runs of nine or more digits are cut to their last four.
const scrub = (x) => (x === undefined ? x : (typeof x === 'string' ? x : JSON.stringify(x)).replace(/\d{9,}/g, (m) => '…' + m.slice(-4)).replace(/\bZZ\d{2}[A-Z0-9]{8,}/g, (m) => '…' + m.slice(-4)));
Object.keys(parts).forEach((k) => {
  const fn = parts[k];
  parts[k] = (ctx) => fn(Object.assign({}, ctx, { check: (name, ok, info) => ctx.check(name, ok, scrub(info)) }));
});

Lib.runParts(parts, { name: 'PAYOUTS FLOW', unit: 'parts', flag: '--only', browser: true });
