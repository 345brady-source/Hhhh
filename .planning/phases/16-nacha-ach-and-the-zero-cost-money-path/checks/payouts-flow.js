// gate: browser
// last "PAYOUTS FLOW: PASS (parts run: 7)"
// Money out besides distribution files (plan 16-12: D-04, D-06, AC-05, AC-12, AC-14, AC-16, F-16; phase 15 C-10), the way
// the owner sees it: the portal inside a sandboxed iframe that refuses every connection (phase 10's lib10), at 390x844 with
// touch and at 1280x800, with the page's clock on 19 November 2026 (a Thursday). The sample firm is Pellbrook (it has
// open-ended funds); its approved redemptions are set up through the page's workspace (the sample has none payable).
//   redemption-phone an approved redemption of an ACH investor whose dealing month is final: the Requests page's
//                    "Redemption payments" lists it; Generate NACHA file; Download as the admin: the bytes pass the
//                    independent reader, credit the amount once, the description reads REDEMPTION; the record is for
//                    'redemption' with refs naming the request; the row reads "In file <name>"; it is in no new file;
//                    Record payment: paid on the file's effective date, the change log says "by ACH"
//   payees-desktop   a wire payee's Record payment: a dialog with the details masked, Copy details (the full IBAN, read
//                    through the page's copy stand-in) and Date sent, recorded "by wire"; a check payee's "by check"; a
//                    held payee (a new account waiting for its pre-note) shows its reason and is in no file
//   again-phone      Build again beside a request in a sent file: an empty reason refused, the new file's record names
//                    the reason and the first file; a team member: Generate open, Download, Build again and Record
//                    payment of a file payee closed with the admin sentences, and refused through the actions
//   wires-phone      (Kestrel Bay) a recorded distribution with a wire payee: "Wires" lists it; Copy details gives the
//                    nine lines; Mark sent disabled for a team member; the admin marks it sent with the date: it leaves
//                    the list, the line's wire block is stored, "Wire marked sent" is logged with no IBAN, and the
//                    line reads "Paid by wire to the account ending NNNN" (lineStatus, what the portal reads)
//   csv-desktop      (Kestrel Bay) Download list: <firm>_wires_20261119.csv, text/csv, wireCsv's header, a beneficiary
//                    '=1+1' guarded with a leading quote; "Wire list downloaded" with the count
//   returned-desktop a redemption payment the bank returned reads "Returned by the bank (R02)" and is in no new file
//   managed-phone    index.html: no "Redemption payments" and no "Wires"; Record payment as before, its log names the method
// Every part: no request left the frame, no full account number or IBAN on the page outside the NACHA preview (nor in
// the change log or the file records), no vendor name or forbidden word (lib10.leak), a way out on screen (lib10.wayOut);
// every dialog has a way out and fits the screen, scrolling inside.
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
  [/-infile\.png$/, 'Investor requests after the file was downloaded: the request reads "In file <name>".'],
  [/-wiredialog\.png$/, 'Record payment of a wire payee: the details masked, Copy details and Date sent.'],
  [/-wires\.png$/, 'Distributions, "Wires": the unsent wire with Copy details, Mark sent and Download list.']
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
 * held it before 2025-10 and has not redeemed it in full (or the investor given), through the page's workspace; resolves to { id, investorId, title }.
 */
const approved = (fr, id, cents, pick) =>
  T.ws(
    fr,
    (w, a) => {
      const inv = a.investorId
        ? w.investors.find((i) => i.id === a.investorId)
        : w.investors.filter((i) => i.onboarding.status === 'complete' && i.payment && i.payment.method === 'ach' && i.payment.bank && i.positions.some((p) => p.offeringId === a.fund && p.date < '2025-10-01' && !p.redeemed))[a.n || 0];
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
    const b = Array.from(document.querySelectorAll(`[data-action^=req-][data-id="${id}"]`)).find((x) => !x.closest('#red-pay'));
    const tr = b ? b.closest('tr') : null;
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

/* ---------- plan 16-12 Task 2: wire and check payees, Build again, Wires, roles, returns, the managed edition ---------- */
const REASON = 'The bank rejected the first file';
const KB_WIRE = 'KBC-1004';
/** An IBAN made by the check: 'ZZ' (no country has it), its mod 97 check digits, then the body (as payees.js makes it). */
function makeIban(body) {
  const num = (x) => x.replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
  const mod = (x) => x.split('').reduce((a, d) => (a * 10 + Number(d)) % 97, 0);
  return 'ZZ' + String(98 - mod(num(body + 'ZZ00'))).padStart(2, '0') + body;
}
const IBAN = makeIban('CHKB9912345678904417');
/** An investor made a wire payee (16-07's shape), through the page; saved. */
const wirePayee = (fr, id, beneficiary) =>
  T.ws(
    fr,
    (w, a) => {
      const inv = w.investors.find((i) => i.id === a.id);
      inv.payment = { method: 'wire', bank: null, wire: { beneficiary: a.beneficiary || inv.title, address: '1 Check Street, Testville', bankName: 'Check Test Bank', country: 'Germany', bic: 'ZZBKZZ22', iban: a.iban, account: '', intermediary: null, at: '2026-11-01T15:00:00.000Z' } };
    },
    { id, iban: IBAN, beneficiary: beneficiary || '' }
  );
/** One investor's bank set to never-issued numbers (lib16) and marked new (waits for a pre-note), through the page. */
const newAccount = (fr, id, n) =>
  T.ws(
    fr,
    (w, a, NS) => {
      const inv = w.investors.find((i) => i.id === a.id);
      inv.payment = { method: 'ach', bank: { holder: inv.title, routing: a.routing, account: a.account, type: 'checking' } };
      NS.achRecord.markNew(inv);
    },
    { id, routing: L16.NEVER.rdfi[0], account: L16.account(n) }
  );
/** The page's copy stand-in: what Copy hands the clipboard is kept in the frame, never shown. */
const copyStandIn = (fr) =>
  fr.evaluate(() => {
    window.__copied = [];
    window.CVPortal.ui.copy = (text) => window.__copied.push(String(text));
  });
const copied = (fr) => fr.evaluate(() => (window.__copied || []).slice(-1)[0] || null);
/** The open dialog: its text, its controls, a way out, and whether it fits the screen and scrolls inside. */
const dlgState = (fr) =>
  fr.evaluate(() => {
    const d = document.getElementById('dlg');
    if (!d || !d.open) return null;
    const r = d.getBoundingClientRect();
    const body = d.querySelector('.dlg-body');
    const over = (el) => !!el && /auto|scroll/.test(getComputedStyle(el).overflowY);
    const fits = (el) => !el || el.scrollHeight <= el.clientHeight + 1;
    return {
      text: d.innerText,
      copy: !!d.querySelector('[data-action=red-wire-copy]'),
      date: !!d.querySelector('input[type=date]'),
      close: !!d.querySelector('[data-action=close-dialog]'),
      inView: r.top >= 0 && r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1,
      scrolls: (fits(d) && fits(body)) || over(body) || over(d)
    };
  });
/** The Wires panel: { title, text, items: [{ inv, text, sent }] } (null when there is none). */
const wiresList = (fr) =>
  fr.evaluate(() => {
    const box = document.getElementById('ds-wires');
    if (!box) return null;
    const t = box.querySelector('h2');
    return {
      title: t ? t.innerText.trim() : '',
      text: box.innerText.replace(/\s+/g, ' ').trim(),
      items: Array.from(box.querySelectorAll('li[data-inv]')).map((li) => {
        const b = li.querySelector('[data-action=wire-sent]');
        return { inv: li.getAttribute('data-inv'), text: li.innerText.replace(/\s+/g, ' ').trim(), sent: b ? (b.disabled ? 'disabled' : 'enabled') : 'none' };
      })
    };
  });
/** The Kestrel Bay sample's role, switched in place (lib10's sample() keeps the open firm). */
const firm2 = (fr, role) => T.sample(fr, { role });
/** A $10,000.00 distribution of the default offering paid today, recorded through the Distributions page; resolves to the run. */
async function recordDistribution(fr) {
  await go(fr, 'console-distributions', '[data-action=dist-record]');
  if (!(await fr.evaluate(() => !!document.getElementById('ds-total')))) await T.press(fr, 'input[name=ds-mode][value=total]');
  await fr.waitForSelector('#ds-total');
  await fr.fill('#ds-date', TODAY);
  await fr.waitForFunction((day) => (document.getElementById('ds-date') || {}).value === day && !!document.getElementById('ds-total'), TODAY);
  await fr.fill('#ds-total', '10000.00');
  await fr.waitForFunction(() => !document.querySelector('[data-action=dist-record]').disabled);
  const before = await fr.evaluate(() => window.CVPortal.state.ws.runs.map((r) => r.id));
  await T.press(fr, '[data-action=dist-record]');
  await fr.waitForTimeout(500);
  return fr.evaluate((before) => {
    const r = window.CVPortal.state.ws.runs.find((x) => before.indexOf(x.id) < 0);
    return r ? { id: r.id, date: r.date } : null;
  }, before);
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
  }  ,
  async 'payees-desktop'({ check, S }) {
    const { A, fr } = await T.framed(S, 'desktop', { clock: TODAY });
    await T.proveRefused(check, A, fr);
    await firm(fr, 'admin');
    await copyStandIn(fr);
    const w = await approved(fr, 'req-wire-1', 1500000, { n: 1 });
    const c = await approved(fr, 'req-check-1', 1200000, { n: 2 });
    const n = await approved(fr, 'req-held-1', 1100000, { n: 3 });
    await wirePayee(fr, w.investorId);
    await T.ws(fr, (ws, id) => (ws.investors.find((i) => i.id === id).payment = { method: 'check', bank: null }), c.investorId);
    await newAccount(fr, n.investorId, 61);
    await go(fr, 'console-requests', '#red-pay');
    const p = await redPanel(fr);
    const rowOf = (id) => (p && p.rows.find((r) => r.id === id)) || { text: '' };
    check(`the wire payee reads "International wire ••${IBAN.slice(-4)}"`, rowOf(w.id).text.indexOf(`International wire ••${IBAN.slice(-4)}`) >= 0, rowOf(w.id).text);
    check('the check payee reads "Check"', /Paid by ?Check|Check$/.test(rowOf(c.id).text) || rowOf(c.id).text.indexOf('Check') >= 0, rowOf(c.id).text);
    check('the held payee (a new account waiting for its pre-note) shows its reason', rowOf(n.id).text.indexOf('A pre-note checks this account first') >= 0, rowOf(n.id).text);
    check('and is in no file: Generate waits with "No redemption is due to be paid by ACH."', !!p && p.build === 'disabled' && p.why === 'No redemption is due to be paid by ACH.', p && { build: p.build, why: p.why });
    // the wire payee: the details to copy and the day the wire was sent
    await T.press(fr, `[data-action=req-paid][data-id="${w.id}"]`);
    await fr.waitForSelector('#dlg[open] [data-action=red-wire-go]', { timeout: 8000 }).catch(() => {});
    const dl = await dlgState(fr);
    check(`Record payment opens a dialog with the details masked (••${IBAN.slice(-4)}), Copy details and Date sent`, !!dl && dl.text.indexOf(`••${IBAN.slice(-4)}`) >= 0 && dl.text.indexOf(IBAN) < 0 && dl.copy && dl.date, dl && { copy: dl.copy, date: dl.date, masked: dl.text.indexOf(`••${IBAN.slice(-4)}`) >= 0, full: dl.text.indexOf(IBAN) >= 0 });
    check('the dialog has a way out and fits the screen, scrolling inside', !!dl && dl.close && dl.inView && dl.scrolls, dl && { close: dl.close, inView: dl.inView, scrolls: dl.scrolls });
    await shot(A, fr, 'desktop-wiredialog.png');
    await T.press(fr, '#dlg [data-action=red-wire-copy]');
    const cp = await copied(fr);
    check('Copy details gives the nine lines with the full IBAN', !!cp && cp.split('\n').length === 9 && cp.indexOf(IBAN) >= 0 && /^Beneficiary: /.test(cp) && /\nReference: /.test(cp), cp ? { lines: cp.split('\n').map((l) => l.split(':')[0]), iban: cp.indexOf(IBAN) >= 0 } : null);
    await fr.fill('#red-wire-date', '2026-11-18');
    await T.press(fr, '#dlg [data-action=red-wire-go]');
    await fr.waitForTimeout(400);
    const rw = await reqOf(fr, w.id);
    const l1 = await logs(fr);
    const pw = l1.audit.filter((e) => e.action === 'Redemption paid' && e.detail.indexOf(`(${w.investorId})`) >= 0).slice(-1)[0];
    check('with a date it records the payment "by wire" on that date', !!rw && rw.status === 'paid' && rw.paid === '2026-11-18' && !!pw && pw.detail.indexOf('$15,000.00 by wire') >= 0, { status: rw && rw.status, paid: rw && rw.paid, log: pw && pw.detail.replace(/\(.*?\)/, '()') });
    // the check payee: as today, "by check"
    await T.press(fr, `[data-action=req-paid][data-id="${c.id}"]`);
    await fr.waitForTimeout(400);
    const rc = await reqOf(fr, c.id);
    const pc = (await logs(fr)).audit.filter((e) => e.action === 'Redemption paid' && e.detail.indexOf(`(${c.investorId})`) >= 0).slice(-1)[0];
    check('the check payee\'s Record payment records "by check" today', !!rc && rc.status === 'paid' && rc.paid === TODAY && !!pc && pc.detail.indexOf('$12,000.00 by check') >= 0, { status: rc && rc.status, paid: rc && rc.paid, log: pc && pc.detail.replace(/\(.*?\)/, '()') });
    const rn = await reqOf(fr, n.id);
    check('the held payee is still approved and in no file record', !!rn && rn.status === 'approved' && !l1.ach.some((x) => Object.values(x.refs || {}).indexOf(n.id) >= 0));
    await finish(check, A, fr);
  },

  async 'again-phone'({ check, S }) {
    const { A, fr } = await T.framed(S, 'phone', { clock: TODAY });
    await T.proveRefused(check, A, fr);
    await firm(fr, 'admin');
    const q = await approved(fr, 'req-again-1', 2000000);
    await go(fr, 'console-requests', '#red-pay');
    await generate(fr);
    const d1 = await grab(A, fr, '#red-pay [data-action=red-download]');
    const rec1 = (await logs(fr)).ach.filter((x) => x.kind === 'file').slice(-1)[0];
    check('the first file is downloaded and recorded', !!d1 && !!rec1 && rec1.for === 'redemption', rec1 && rec1.name);
    await fr.evaluate(() => window.CVPortal.app.render());
    await fr.waitForTimeout(300);
    const b = await fr.evaluate((id) => {
      const x = document.querySelector(`#red-pay [data-action=red-again][data-id="${id}"]`);
      return x ? (x.disabled ? 'disabled' : 'enabled') : 'none';
    }, q.id);
    check('"Build again" is beside the request in the sent file', b === 'enabled', b);
    await T.press(fr, `#red-pay [data-action=red-again][data-id="${q.id}"]`);
    await fr.waitForSelector('#dlg[open] #red-again-why');
    const dl = await dlgState(fr);
    check('its dialog has a way out and fits the phone screen, scrolling inside', !!dl && dl.close && dl.inView && dl.scrolls, dl && { close: dl.close, inView: dl.inView, scrolls: dl.scrolls });
    await T.press(fr, '#dlg [data-action=red-again-go]');
    await fr.waitForTimeout(300);
    const e1 = await fr.evaluate(() => ((document.querySelector('#dlg[open] .cs-error') || {}).innerText || '').trim());
    check('an empty reason is refused with "Enter the reason a second file is needed."', e1 === 'Enter the reason a second file is needed.', e1);
    await fr.fill('#red-again-why', REASON);
    await T.press(fr, '#dlg [data-action=red-again-go]');
    await fr.waitForTimeout(400);
    const f2 = await redFile(fr);
    check('the request is offered for a new file built again with the reason', !!f2 && f2.refs.indexOf(q.id) >= 0 && !!f2.again && f2.again.why === REASON, f2);
    const d2 = await grab(A, fr, '#red-pay [data-action=red-download]');
    const v2 = d2 ? L16.validate(d2.text) : { ok: false, out: 'no download' };
    const rec2 = (await logs(fr)).ach.filter((x) => x.kind === 'file').slice(-1)[0];
    check('the new file passes the independent reader', v2.ok, v2.out);
    check('its record names the reason and the first file', !!rec2 && !!rec1 && rec2.id !== rec1.id && !!rec2.again && rec2.again.why === REASON && rec2.again.of === rec1.id && Object.values(rec2.refs).indexOf(q.id) >= 0, rec2 && { again: rec2.again, first: rec1 && rec1.id });
    // a team member: Generate stays open; Download, Build again and Record payment of a file payee are not
    const q2 = await approved(fr, 'req-again-2', 1000000, { n: 1 });
    await firm(fr, 'team');
    await fr.evaluate(() => window.CVPortal.state.ui.red && (window.CVPortal.state.ui.red.file = null));
    await go(fr, 'console-requests', '#red-pay');
    const g = await generate(fr);
    const p = await redPanel(fr);
    check('as a team member Generate builds the file for the new request', !!g && g.refs.indexOf(q2.id) >= 0, g);
    check(`Download and Copy are not open, with "${ADMIN}"`, !!p && p.download !== 'enabled' && p.copy !== 'enabled' && p.text.indexOf(ADMIN) >= 0, p && { download: p.download, copy: p.copy });
    const again = await fr.evaluate((id) => {
      const x = document.querySelector(`#red-pay [data-action=red-again][data-id="${id}"]`);
      const tr = x && x.closest('tr');
      return { btn: x ? (x.disabled ? 'disabled' : 'enabled') : 'none', text: tr ? tr.innerText : '' };
    }, q.id);
    check(`Build again is disabled with "${ADMIN_DO}"`, again.btn === 'disabled' && again.text.indexOf(ADMIN_DO) >= 0, again.btn);
    const row = await reqRow(fr, q.id);
    check(`Record payment of the file payee is disabled with "${ADMIN_DO}"`, !!row && row.paid === 'disabled' && row.text.indexOf(ADMIN_DO) >= 0, row && row.paid);
    const before = (await logs(fr)).ach.length;
    await fr.evaluate((id) => {
      const NS = window.CVPortal;
      NS.actions['red-download']();
      NS.actions['red-copy']();
      const el = document.createElement('button');
      el.setAttribute('data-id', id);
      NS.actions['req-paid'](el);
    }, q.id);
    await fr.waitForTimeout(300);
    const rq = await reqOf(fr, q.id);
    check('pressed through the actions, nothing leaves and the request is not recorded as paid', (await logs(fr)).ach.length === before && !!rq && rq.status === 'approved', { files: (await logs(fr)).ach.length - before, status: rq && rq.status });
    await finish(check, A, fr);
  },

  async 'wires-phone'({ check, S }) {
    const { A, fr } = await T.framed(S, 'phone', { clock: TODAY });
    await T.proveRefused(check, A, fr);
    await T.sample(fr, { role: 'admin' });
    await copyStandIn(fr);
    await wirePayee(fr, KB_WIRE);
    const run = await recordDistribution(fr);
    const due = await fr.evaluate(() => window.CVPortal.achRecord.wiresDue(window.CVPortal.state.ws).map((x) => ({ runId: x.runId, investorId: x.investorId, cents: x.cents, reference: x.reference })));
    const mine = due.find((x) => x.investorId === KB_WIRE && run && x.runId === run.id);
    check('the recorded distribution has an unsent wire for the wire payee', !!mine && mine.cents > 0, due.length);
    await go(fr, 'console-distributions', '#ds-wires');
    const wl = await wiresList(fr);
    const item = wl && wl.items.find((x) => x.inv === KB_WIRE);
    const money = mine ? '$' + (mine.cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '?';
    check('"Wires" lists it with the investor, the net amount and the reference', !!wl && /Wires/.test(wl.title) && !!item && !!mine && item.text.indexOf(money) >= 0 && item.text.indexOf(mine.reference) >= 0, wl && { title: wl.title, item: item && item.text, money });
    check('the IBAN is not on the page', !(await fr.evaluate((x) => document.body.innerText.indexOf(x) >= 0, IBAN)));
    await shot(A, fr, 'phone-wires.png', '#ds-wires');
    await T.press(fr, `#ds-wires [data-action=wire-copy][data-inv="${KB_WIRE}"]`);
    const cp = await copied(fr);
    const lines = cp ? cp.split('\n') : [];
    const heads = ['Beneficiary', 'Address', 'Bank', 'Country', 'SWIFT/BIC', 'IBAN or account', 'Intermediary', 'Amount', 'Reference'];
    check('Copy details gives the nine lines: Beneficiary, Address, Bank, Country, SWIFT/BIC, IBAN or account, Intermediary, Amount, Reference', lines.length === 9 && heads.every((x, k) => lines[k].indexOf(x + ': ') === 0) && lines[5] === 'IBAN or account: ' + IBAN && lines[4] === 'SWIFT/BIC: ZZBKZZ22' && lines[7] === 'Amount: ' + money && !!mine && lines[8] === 'Reference: ' + mine.reference, lines.map((l) => l.split(':')[0]));
    // a team member: Mark sent disabled
    await firm2(fr, 'team');
    await go(fr, 'console-distributions', '#ds-wires');
    const tw = await wiresList(fr);
    const ti = tw && tw.items.find((x) => x.inv === KB_WIRE);
    check(`as a team member Mark sent is disabled, with "${ADMIN_DO}"`, !!ti && ti.sent === 'disabled' && tw.text.indexOf(ADMIN_DO) >= 0, ti && ti.sent);
    await fr.evaluate((inv) => {
      const el = document.querySelector(`#ds-wires [data-action=wire-sent][data-inv="${inv}"]`);
      window.CVPortal.actions['wire-sent'](el);
    }, KB_WIRE);
    await fr.waitForTimeout(300);
    check('pressed through the action, no dialog opens', !(await fr.evaluate(() => !!document.querySelector('#dlg[open]'))));
    // the admin marks it sent with the date
    await firm2(fr, 'admin');
    await go(fr, 'console-distributions', '#ds-wires');
    const start = await logs(fr);
    await T.press(fr, `#ds-wires [data-action=wire-sent][data-inv="${KB_WIRE}"]`);
    await fr.waitForSelector('#dlg[open] #wire-sent-date');
    const dl = await dlgState(fr);
    check('Mark sent opens a dialog with "Date sent" (default today), a way out, fitting the phone screen', !!dl && dl.close && dl.inView && dl.scrolls && (await fr.evaluate(() => document.getElementById('wire-sent-date').value)) === TODAY, dl && { close: dl.close, inView: dl.inView, scrolls: dl.scrolls });
    await T.press(fr, '#dlg [data-action=wire-sent-go]');
    await fr.waitForTimeout(400);
    const after = await fr.evaluate((a) => {
      const NS = window.CVPortal;
      const w = NS.state.ws;
      const run = w.runs.find((r) => r.id === a.run);
      const line = run && run.lines.find((l) => l.investorId === a.inv);
      return { left: NS.achRecord.wiresDue(w).some((x) => x.investorId === a.inv && x.runId === a.run), wire: line && line.wire ? { sentOn: line.wire.sentOn, by: !!line.wire.by } : null, status: NS.achRecord.lineStatus(w, a.run, a.inv, a.today), panel: !!document.querySelector(`#ds-wires [data-inv="${a.inv}"]`) };
    }, { run: run && run.id, inv: KB_WIRE, today: TODAY });
    check('it leaves the list and the line\'s wire block is stored', !after.left && !after.panel && !!after.wire && after.wire.sentOn === TODAY && after.wire.by, after);
    const added = (await logs(fr)).audit.slice(start.audit.length);
    const ws1 = added.find((e) => e.action === 'Wire marked sent');
    check('the change log says "Wire marked sent" with the investor, the amount and the distribution, no IBAN', !!ws1 && ws1.detail === `${KB_WIRE}, ${money}, distribution ${longDay(TODAY)}` && ws1.detail.indexOf(IBAN) < 0, ws1);
    check(`that investor's line reads "Paid by wire to the account ending ${IBAN.slice(-4)}" (NS.achRecord.lineStatus, what the portal reads)`, !!after.status && after.status.words === `Paid by wire to the account ending ${IBAN.slice(-4)}`, after.status && after.status.words);
    await finish(check, A, fr);
  },

  async 'csv-desktop'({ check, S }) {
    const { A, fr } = await T.framed(S, 'desktop', { clock: TODAY });
    await T.proveRefused(check, A, fr);
    await T.sample(fr, { role: 'admin' });
    await wirePayee(fr, KB_WIRE, '=1+1');
    await recordDistribution(fr);
    await fr.evaluate(() => {
      const U = window.CVPortal.ui;
      const real = U.download;
      window.__dl = [];
      U.download = (name, data, opts) => {
        window.__dl.push({ name, mime: (opts && opts.mime) || '' });
        return real(name, data, opts);
      };
    });
    await go(fr, 'console-distributions', '#ds-wires');
    const start = await logs(fr);
    const d = await grab(A, fr, '#ds-wires [data-action=wire-list]');
    const meta = await fr.evaluate(() => window.__dl.slice(-1)[0] || null);
    const want = await fr.evaluate(() => window.CVPortal.achRecord.wireCsv([]));
    const rows = d ? d.text.split(/\r?\n/) : [];
    check('"Download list" gives <firm slug>_wires_20261119.csv as text/csv', !!d && /^[a-z0-9-]+_wires_20261119\.csv$/.test(d.name) && !!meta && meta.mime === 'text/csv', { name: d && d.name, mime: meta && meta.mime });
    check("its header is wireCsv's", rows[0] === want, rows[0]);
    const row = rows.find((r) => r.indexOf(KB_WIRE) >= 0) || '';
    check("the beneficiary '=1+1' is guarded with a leading quote", row.indexOf(",'=1+1,") >= 0 && row.indexOf(',=1+1,') < 0, row.split(',').slice(3, 4));
    check('and the row holds the full IBAN for the bank', row.indexOf(IBAN) >= 0);
    const added = (await logs(fr)).audit.slice(start.audit.length);
    const e = added.find((x) => x.action === 'Wire list downloaded');
    check('the change log says "Wire list downloaded" with the count and no numbers', !!e && /^\d+ wires?$/.test(e.detail) && e.detail.indexOf(IBAN) < 0, e);
    await finish(check, A, fr);
  },

  async 'returned-desktop'({ check, S }) {
    const { A, fr } = await T.framed(S, 'desktop', { clock: TODAY });
    await T.proveRefused(check, A, fr);
    await firm(fr, 'admin');
    const q = await approved(fr, 'req-ret-1', 1800000);
    await T.ws(
      fr,
      (w, id) => {
        const r = w.requests.find((x) => x.id === id);
        Object.assign(r, { status: 'paid', paid: '2026-11-16', paidCents: r.cents, ach: { status: 'returned', code: 'R02', date: '2026-11-18', cents: r.cents, trace: '', by: 'check', at: '2026-11-18T15:00:00.000Z', source: '', repaid: null } });
      },
      q.id
    );
    await go(fr, 'console-requests', '.cs-head');
    await T.press(fr, '[data-action=req-tab][data-t=all]');
    await fr.waitForTimeout(300);
    const row = await fr.evaluate((id) => {
      const rows = Array.from(document.querySelectorAll('tbody tr')).filter((r) => !r.closest('#red-pay') && r.innerText.indexOf(id) >= 0 && /Long\/Short/.test(r.innerText) && /\$18,000\.00/.test(r.innerText));
      return rows.map((r) => r.innerText.replace(/\s+/g, ' ').trim()).join(' | ');
    }, q.investorId);
    check('the returned redemption reads "Returned by the bank (R02)" on its row', row.indexOf('Returned by the bank (R02)') >= 0, row);
    const p = await redPanel(fr);
    const payees = await fr.evaluate((id) => {
      const NS = window.CVPortal;
      const out = NS.achRecord.redemptionPayees(NS.state.ws, NS.state.ws.requests, { today: NS.dates.today(), effective: '2026-11-20' });
      return [].concat(out.entries.map((e) => e.ref), out.held.map((x) => x.request.id), out.wires.map((x) => x.request.id), out.checks.map((x) => x.request.id)).indexOf(id) >= 0;
    }, q.id);
    check('it is not offered for a new file', !payees && (!p || !p.rows.some((r) => r.id === q.id)), { payees, panel: !!p });
    await finish(check, A, fr);
  },

  async 'managed-phone'({ check, S }) {
    const { A, fr } = await T.framed(S, 'phone', { page: 'index.html', clock: TODAY });
    await T.proveRefused(check, A, fr);
    await firm(fr, 'staff');
    const a = await approved(fr, 'req-m-1', 1000000);
    const c = await approved(fr, 'req-m-2', 1300000, { n: 1 });
    await T.ws(fr, (ws, id) => (ws.investors.find((i) => i.id === id).payment = { method: 'check', bank: null }), c.investorId);
    await go(fr, 'console-requests', '.cs-head');
    const pg = await fr.evaluate(() => ({ panel: !!document.getElementById('red-pay'), words: /Redemption payments/.test(document.body.innerText) }));
    check('Investor requests: no "Redemption payments" panel', !pg.panel && !pg.words, pg);
    await T.press(fr, `[data-action=req-paid][data-id="${a.id}"]`);
    await fr.waitForTimeout(400);
    await T.press(fr, `[data-action=req-paid][data-id="${c.id}"]`);
    await fr.waitForTimeout(400);
    const ra = await reqOf(fr, a.id);
    const rc = await reqOf(fr, c.id);
    const l = (await logs(fr)).audit.filter((e) => e.action === 'Redemption paid');
    const la = l.filter((e) => e.detail.indexOf(`(${a.investorId})`) >= 0).slice(-1)[0];
    const lc = l.filter((e) => e.detail.indexOf(`(${c.investorId})`) >= 0).slice(-1)[0];
    check('Record payment records as before (paid today) and the log says "by ACH" for the ACH payee', !!ra && ra.status === 'paid' && ra.paid === TODAY && !!la && la.detail.indexOf('$10,000.00 by ACH') >= 0, { paid: ra && ra.paid, log: la && la.detail.replace(/\(.*?\)/, '()') });
    check('and "by check" for the check payee', !!rc && rc.status === 'paid' && rc.paid === TODAY && !!lc && lc.detail.indexOf('$13,000.00 by check') >= 0, { paid: rc && rc.paid, log: lc && lc.detail.replace(/\(.*?\)/, '()') });
    // a wire payee with a recorded distribution: no Wires panel in the managed edition
    const run = await T.ws(fr, (w, a, NS) => {
      const inv = w.investors.find((i) => i.id === a.inv);
      inv.payment = { method: 'wire', bank: null, wire: { beneficiary: inv.title, address: '1 Check Street, Testville', bankName: 'Check Test Bank', country: 'Germany', bic: 'ZZBKZZ22', iban: a.iban, account: '', intermediary: null, at: '2026-11-01T15:00:00.000Z' } };
      const o = w.offerings.find((x) => inv.positions.some((p) => p.offeringId === x.id && p.date <= a.today));
      return NS.data.recordRun(w, { offeringId: o.id, date: a.today, type: o.distribution.type, total: 1000000 }, { by: 'check', today: a.today }).id;
    }, { inv: c.investorId, iban: IBAN, today: TODAY });
    const due = await fr.evaluate(() => window.CVPortal.achRecord.wiresDue(window.CVPortal.state.ws).length);
    await go(fr, 'console-distributions', '.cs-head');
    const dp = await fr.evaluate(() => ({ panel: !!document.getElementById('ds-wires'), words: /\bWires\b|Mark sent|Download list/.test(document.body.innerText) }));
    check('Distributions: no "Wires" panel (a wire is due in the record)', !!run && due > 0 && !dp.panel && !dp.words, { due, dp });
    await noAccounts(check, fr, 'at the end');
    await T.wayOut(check, fr);
    const text = await fr.evaluate(() => document.body.innerText);
    const hits = text.split('\n').map((l) => l.replace(/Carrow\s*&\s*Vale/gi, '')).filter((l) => Lib.VENDORS.test(l) || Lib.VENDOR_RE.test(l) || Lib.WORD_RE.test(l));
    check('no vendor, model or library name other than the managed firm’s own, and no forbidden word, on screen', hits.length === 0, hits.map((l) => l.trim().slice(0, 160)));
    await T.quiet(check, A, fr);
    await A.context.close();
  }
};
// What a failed check prints never holds a long number from the page: runs of nine or more digits are cut to their last four.
const scrub = (x) => (x === undefined ? x : (typeof x === 'string' ? x : JSON.stringify(x)).replace(/\d{9,}/g, (m) => '…' + m.slice(-4)).replace(/\bZZ\d{2}[A-Z0-9]{8,}/g, (m) => '…' + m.slice(-4)));
Object.keys(parts).forEach((k) => {
  const fn = parts[k];
  parts[k] = (ctx) => fn(Object.assign({}, ctx, { check: (name, ok, info) => ctx.check(name, ok, scrub(info)) }));
});

Lib.runParts(parts, { name: 'PAYOUTS FLOW', unit: 'parts', flag: '--only', browser: true });
