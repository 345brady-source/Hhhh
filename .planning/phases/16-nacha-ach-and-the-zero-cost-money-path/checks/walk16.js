// gate: browser
// last "WALK16: PASS (parts run: 3)"
// The owner's path through phase 16, walked on the merged tree the way the owner will walk it (plan 16-14 Task 1): the
// portal inside a sandboxed iframe that refuses every connection (phase 10's lib10), at 390x844 with touch, on the
// Kestrel Bay sample with the page's clock on 19 November 2026 (a Thursday) and moved with A.setClock across the
// pre-note wait. The redemption step uses the Pellbrook sample (it has the open-ended fund; Kestrel Bay has none), as
// 16-12's PAYOUTS FLOW does.
//   money-out  diy.html: an investor's new bank account (never-issued numbers) held on Distributions with the pre-note
//              reason; ACH origination's pre-note file downloaded; a foreign investor gives wire details in Account; the
//              clock moved to the pre-note's day; the distribution's file (one entry more) downloaded once and the
//              distribution recorded; History's "ACH file" shows it as sent; Wires lists the wire; Mark sent; the
//              investor reads "Paid by wire"; Pellbrook: a redemption paid by its file on Requests, recorded "by ACH"
//   returns    portal.html: the bank's R03 return of one entry of that file (built in node from the downloaded file,
//              passed through the independent reader) uploaded on Distributions and applied; the investor reads
//              "Returned by your bank", the notice and Account's sentence; new details; pre-note; "Pay by ACH"; the
//              investor reads "Paid again"; a C01 change file; an admin confirms; the account's new ending; the notice
//              email as the tree does it (recorded either way)
//   reconcile  diy.html: a returned payment applied, then on the Accounting page's bank section a statement CSV holding
//              the return's credit on its date: the match offered is the posted return (16-04, src ret:), accepted
// Every screen: saved as <P6_SHOTS>/<part>-<n>.png and listed in <P6_SHOTS>/walk16-<part>.txt; no request left the
// frame; no full account number or IBAN on the page outside the NACHA preview; a way out on screen.
// No file's text and no full account number or IBAN is printed by this check.
//   P6_OUT=<dir> P6_SHOTS=<dir> NODE_PATH=$(npm root -g) node walk16.js [--only part1,part2]
// The last line is "WALK16: PASS (parts run: N)" or "WALK16: FAIL (parts run: N) - <failed parts>".
'use strict';
const path = require('path');
const fs = require('fs');
const T = require('../../10-investor-tax-documents-and-withholding/checks/lib10.js');
const L16 = require('./lib16.js');
const Lib = T.Lib;

const SHOTS = process.env.P6_SHOTS || path.join(Lib.OUT, 'walk16-shots');
fs.mkdirSync(SHOTS, { recursive: true });

const TODAY = '2026-11-19';
const NEXT = '2026-11-20';
const RET = '2026-11-24';
const FIRM2 = 'pellbrook';
const FUND2 = 'pb-long-short';
const NEW_INV = 'KBC-1004';
const longDay = (iso) => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const usd = (cents) => (cents / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
const pad = (s, n) => String(s == null ? '' : s).slice(0, n).padEnd(n, ' ');
const num = (v, n) => String(v).padStart(n, '0');

/** An IBAN of the country code 'ZZ' (no country has it) with correct mod 97 check digits (as investor-flow.js makes it). */
function zzIban(bban) {
  const n = (s) => s.replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
  let mod = 0;
  for (const ch of n(bban + 'ZZ00')) mod = (mod * 10 + Number(ch)) % 97;
  return 'ZZ' + String(98 - mod).padStart(2, '0') + bban;
}
const IBAN = zzIban('BANK0012345678');
const BIC = 'ZZBKZZ22';

/* ---------- the page ---------- */
async function go(fr, route, sel) {
  await fr.evaluate((r) => (location.hash = '#' + r), route);
  await fr.waitForSelector(sel, { timeout: 15000 });
  await fr.waitForTimeout(300);
}
async function fillDraft(fr, dollars, day) {
  await go(fr, 'console-distributions', '[data-action=dist-record]');
  if (!(await fr.evaluate(() => !!document.getElementById('ds-total')))) await T.press(fr, 'input[name=ds-mode][value=total]');
  await fr.waitForSelector('#ds-total');
  await fr.fill('#ds-date', day);
  await fr.waitForFunction((day) => (document.getElementById('ds-date') || {}).value === day && !!document.getElementById('ds-total'), day);
  await fr.fill('#ds-total', dollars);
  await fr.waitForFunction(() => !document.querySelector('[data-action=dist-record]').disabled);
}
async function generate(fr) {
  await fr.evaluate(() => window.CVPortal.state.ui.dist && (window.CVPortal.state.ui.dist.file = null));
  await T.press(fr, '[data-action=nacha-build]');
  await fr.waitForFunction(() => !!(window.CVPortal.state.ui.dist && window.CVPortal.state.ui.dist.file), null, { timeout: 10000 }).catch(() => {});
  return fr.evaluate(() => {
    const f = window.CVPortal.state.ui.dist && window.CVPortal.state.ui.dist.file;
    return f ? { name: f.filename, paid: f.paid.map((e) => e.id) } : null;
  });
}
/** Press a Download button and read the file: { name, text } or null. The text is never printed. */
async function grab(A, fr, sel) {
  const [dl] = await Promise.all([A.page.waitForEvent('download', { timeout: 15000 }).catch(() => null), T.press(fr, sel)]);
  if (!dl) return null;
  const text = fs.readFileSync(await dl.path(), 'latin1');
  await dl.delete().catch(() => {});
  return { name: dl.suggestedFilename(), text };
}
async function pressRecord(fr) {
  const before = await fr.evaluate(() => window.CVPortal.state.ws.runs.map((r) => r.id));
  await T.press(fr, '[data-action=dist-record]');
  await fr.waitForTimeout(500);
  return fr.evaluate((before) => {
    const r = window.CVPortal.state.ws.runs.find((x) => before.indexOf(x.id) < 0);
    return r ? { id: r.id, date: r.date, offeringId: r.offeringId } : null;
  }, before);
}
/** A distribution of $10,000.00 on `day`, its file downloaded by the admin and the distribution recorded: { run, file }. */
async function sendDistribution(A, fr, day) {
  await fillDraft(fr, '10000.00', day);
  await generate(fr);
  const file = await grab(A, fr, '#ds-file [data-action=nacha-download]');
  const run = await pressRecord(fr);
  return { run, file };
}
const logs = (fr) =>
  fr.evaluate(() => {
    const NS = window.CVPortal;
    const w = NS.state.ws;
    const audit = NS.audit && NS.audit.ensureLog ? NS.audit.ensureLog(w) : w.audit || [];
    return { ach: JSON.parse(JSON.stringify(w.achLog || [])), audit: audit.map((e) => ({ action: e.action, detail: e.detail })) };
  });
/** Every full bank account number and IBAN of the open workspace (investors, pending changes, the settlement account). */
const secretsOf = (fr) =>
  fr.evaluate(() => {
    const w = window.CVPortal.state.ws;
    const out = [];
    (w.investors || []).forEach((i) => {
      const p = i.payment || {};
      if (p.bank && p.bank.account) out.push(String(p.bank.account).replace(/\s/g, ''));
      if (p.bank && p.bank.pending && p.bank.pending.account) out.push(String(p.bank.pending.account).replace(/\s/g, ''));
      if (p.wire && (p.wire.iban || p.wire.account)) out.push(String(p.wire.iban || p.wire.account).replace(/\s/g, ''));
    });
    const off = w.tenant.ach && w.tenant.ach.offset;
    if (off && off.account) out.push(String(off.account).replace(/\s/g, ''));
    return out.filter((a) => a.length >= 6);
  });
const toastText = (fr) => fr.evaluate(() => ((document.getElementById('toasts') || {}).innerText || '').replace(/\s+/g, ' ').trim());
const clearToasts = (fr) =>
  fr.evaluate(() => {
    const el = document.getElementById('toasts');
    if (el) el.innerHTML = '';
  });
const watchToasts = (fr) =>
  fr.evaluate(() => {
    window.__toasts = window.__toasts || [];
    const box = document.getElementById('toasts');
    if (!box || box.__watched) return;
    box.__watched = true;
    new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => n.textContent && window.__toasts.push(n.textContent)))).observe(box, { childList: true });
  });
const toastsSeen = (fr) => fr.evaluate(() => (window.__toasts || []).slice());
const textOf = (fr) => fr.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
const titleOf = (fr, id) => fr.evaluate((id) => (window.CVPortal.state.ws.investors.find((i) => i.id === id) || {}).title || '', id);
const bankOf = (fr, id) => fr.evaluate((id) => JSON.parse(JSON.stringify((window.CVPortal.state.ws.investors.find((i) => i.id === id).payment || {}).bank || null)), id);
async function fill(fr, sel, v) {
  await fr.locator(sel).first().scrollIntoViewIfNeeded();
  await fr.fill(sel, v);
}
const submit = (fr) => T.press(fr, 'form[data-form] [type=submit]');
/** The Returns block: { text, items, pending, owed, owedBar } (null when there is none). */
const block = (fr) =>
  fr.evaluate(() => {
    const box = document.getElementById('ach-returns');
    if (!box) return null;
    const t = (el) => (el ? el.innerText.replace(/\s+/g, ' ').trim() : '');
    const btns = (el) => Array.from(el.querySelectorAll('button')).map((b) => ({ a: b.getAttribute('data-action'), t: b.innerText.trim(), off: b.disabled }));
    const li = (sel) => Array.from(box.querySelectorAll(sel)).map((x) => ({ text: t(x), buttons: btns(x) }));
    return { text: t(box), items: li('#ar-items > li'), pending: li('#ar-pending > li'), owed: li('#ar-owed > li'), owedBar: btns(box.querySelector('#ar-owed-bar') || document.createElement('i')) };
  });
async function upload(fr, name, text, mime) {
  await fr.setInputFiles('#ar-file', { name, mimeType: mime || 'text/plain', buffer: Buffer.from(text, 'latin1') });
  await fr.waitForTimeout(600);
}
async function pressIn(fr, list, text, action) {
  const i = await fr.evaluate(({ list, text }) => Array.from(document.querySelectorAll(`#${list} > li`)).findIndex((li) => li.innerText.indexOf(text) >= 0), { list, text });
  if (i < 0) throw new Error(`no row of ${list} holds the text asked for`);
  await T.press(fr, `#${list} > li:nth-child(${i + 1}) [data-action=${action}]`);
  await fr.waitForTimeout(400);
}
const heldList = (fr) =>
  fr.evaluate(() => {
    const box = document.getElementById('ds-held');
    if (!box) return null;
    const t = box.querySelector('h3, strong, .cs-held-title');
    return { title: t ? t.innerText.trim() : '', items: Array.from(box.querySelectorAll('li')).map((l) => l.innerText.replace(/\s+/g, ' ').trim()) };
  });
const prePanel = (fr) =>
  fr.evaluate(() => {
    const box = document.getElementById('ach-prenotes');
    return box ? box.innerText.replace(/\s+/g, ' ').trim() : '';
  });
/** The text of the investor's Distributions row of a payment date. */
const rowOf = (fr, day) =>
  fr.evaluate((d) => {
    const tr = Array.from(document.querySelectorAll('.tbl tbody tr, tbody tr')).find((r) => r.innerText.indexOf(d) >= 0);
    if (tr) tr.scrollIntoView({ block: 'center' });
    return tr ? tr.innerText.replace(/\s+/g, ' ').trim() : '';
  }, longDay(day));
/** The page's clock moved; the same role signed in again. */
async function moveClock(A, day, role, opts) {
  const fr = await A.setClock(day);
  await T.sample(fr, Object.assign({ role }, opts || {}));
  return fr;
}
async function bankingDays(fr, from, n) {
  return fr.evaluate(({ from, n }) => window.CVPortal.nacha.nextBankingDay(from, n), { from, n });
}

/* ---------- the bank's files, built in node from the page's own (as returns-flow.js does) ---------- */
const entryLine = (text, id) => text.split(/\r?\n/).find((l) => l[0] === '6' && l.slice(39, 54).trim() === id) || null;
const entriesOf = (text) =>
  text
    .split(/\r?\n/)
    .filter((l) => l[0] === '6' && l.slice(39, 54).trim() !== 'OFFSET' && /^(22|32)$/.test(l.slice(1, 3)))
    .map((l) => ({ id: l.slice(39, 54).trim(), cents: Number(l.slice(29, 39)) }));
function backText(fileText, items, created) {
  const lines0 = fileText.split(/\r?\n/).filter((l) => l.length === 94);
  const head = lines0.find((l) => l[0] === '1');
  const header = lines0.find((l) => l[0] === '5');
  const odfi8 = header.slice(79, 87);
  const groups = [items.filter((it) => it.code[0] === 'R'), items.filter((it) => it.code[0] === 'C')].filter((g) => g.length);
  const yymmdd = created.slice(2).replace(/-/g, '');
  const lines = [head.slice(0, 23) + yymmdd + '0800' + 'A' + head.slice(34)];
  let seq = 500;
  const tot = { n: 0, hash: 0, credit: 0 };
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
      const trace = odfi8 + num(seq, 7);
      const e = entryLine(fileText, it.id);
      const tx = { 22: '21', 23: '21', 32: '31', 33: '31' }[e.slice(1, 3)];
      const originalTrace = e.slice(79, 94);
      const rdfi8 = e.slice(3, 11);
      const cents = it.code[0] === 'C' ? 0 : Number(e.slice(29, 39));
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
  const v = L16.validate(text);
  if (!v.ok) throw new Error(`the independent reader refused the synthesized bank file: ${v.out}`);
  return text;
}

/* ---------- each screen: saved, listed, and checked ---------- */
/**
 * A walker for one part: screen(what, sel) saves <SHOTS>/<part>-<n>.png with `sel` scrolled to the top, lists it in
 * <SHOTS>/walk16-<part>.txt, and checks no request left the frame, no full number outside the NACHA preview and a way out.
 */
function walker(part, check, A, extra) {
  let n = 0;
  const list = path.join(SHOTS, `walk16-${part}.txt`);
  fs.writeFileSync(list, '');
  return async function screen(fr, what, sel, opts) {
    n += 1;
    const name = `${part}-${n}.png`;
    await fr.evaluate((sel) => {
      const el = sel && document.querySelector(sel);
      if (el) {
        el.scrollIntoView({ block: 'start' });
        window.scrollBy(0, -70);
      } else window.scrollTo(0, 0);
    }, sel || '');
    await fr.waitForTimeout(350);
    await A.page.screenshot({ path: path.join(SHOTS, name) });
    fs.appendFileSync(list, `${part}-${n}: ${what}\n`);
    const label = `${part}-${n}`;
    const refused = await fr.evaluate(() => (window.__cspv || []).slice());
    check(`${label}: no request left the frame`, refused.length === 0 && A.p10.outside.length === 0 && A.net.external.length === 0, refused.concat(A.p10.outside));
    const secrets = (await secretsOf(fr)).concat(extra || []);
    const text = await fr.evaluate(() => {
      const parts = [];
      const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let t;
      while ((t = tw.nextNode())) {
        const el = t.parentElement;
        if (!el || el.closest('script, style')) continue;
        if (el.closest('#nacha-text, .nacha-fields, #ar-repay-text')) continue;
        parts.push(t.nodeValue);
      }
      return parts.join('\n');
    });
    const found = secrets.filter((a) => text.indexOf(a) >= 0).map((a) => 'ending ' + a.slice(-4));
    check(`${label}: no full account number or IBAN on the page outside the NACHA preview (${secrets.length} known)`, secrets.length > 0 && found.length === 0, found);
    if (opts && opts.dialog) {
      const d = await fr.evaluate(() => {
        const dl = document.getElementById('dlg');
        const r = (el) => el && el.getBoundingClientRect();
        const outs = dl ? Array.from(dl.querySelectorAll('[data-action=close-dialog]')).filter((b) => {
          const x = r(b);
          return x.width && x.height && x.top >= 0 && x.bottom <= innerHeight;
        }) : [];
        return { open: !!(dl && dl.open), outs: outs.map((b) => b.innerText.trim() || b.getAttribute('aria-label') || '') };
      });
      check(`${label}: the dialog has a way out on screen (Close or Cancel)`, d.open && d.outs.length > 0, d);
    } else await T.wayOut(check, fr);
  };
}
async function finish(check, A, fr) {
  await T.leak(check, fr);
  await T.quiet(check, A, fr);
  await A.context.close();
}

/* ---------- a foreign investor's wire details, typed in Account (as investor-flow.js wire-phone) ---------- */
async function giveWire(fr) {
  await go(fr, 'account', '[data-action=update-bank]');
  await T.press(fr, '[data-action=update-bank]');
  await fr.waitForSelector('input[name=ob-method]', { timeout: 10000 });
  await T.press(fr, 'input[name=ob-method][value=wire]');
  await fr.waitForSelector('#ob-bic', { timeout: 10000 });
  await fill(fr, '#ob-beneficiary', 'Ada Wire');
  await fill(fr, '#ob-beneficiaryAddress', '1 Check Street, Check Town, ZZ 0000');
  await fill(fr, '#ob-wireBank', 'Check Bank');
  await fr.selectOption('#ob-wireCountry', 'Switzerland');
  await fill(fr, '#ob-bic', BIC);
  await fill(fr, '#ob-iban', IBAN);
  await fill(fr, '#ob-iban2', IBAN);
  if (!(await fr.locator('#ob-wireAuth').isChecked())) await T.press(fr, '#ob-wireAuth');
  await submit(fr);
  await fr.waitForFunction(() => location.hash === '#account', null, { timeout: 10000 }).catch(() => {});
  await fr.waitForTimeout(300);
}
/** New U.S. bank details typed in Account -> Update bank account (lib16's never-issued routing number). */
async function giveBank(fr, acct) {
  await go(fr, 'account', '[data-action=update-bank]');
  await T.press(fr, '[data-action=update-bank]');
  await fr.waitForSelector('input[name=ob-method], #ob-routing', { timeout: 10000 });
  if (await fr.locator('input[name=ob-method][value=ach]').count()) await T.press(fr, 'input[name=ob-method][value=ach]');
  await fr.waitForSelector('#ob-routing', { timeout: 10000 });
  if (await fr.locator('#ob-holder').count()) {
    if (!(await fr.inputValue('#ob-holder'))) await fill(fr, '#ob-holder', 'Check Holder');
  }
  if (await fr.locator('#ob-holderFirst').count()) {
    if (!(await fr.inputValue('#ob-holderFirst'))) await fill(fr, '#ob-holderFirst', 'Check');
    if (!(await fr.inputValue('#ob-holderLast'))) await fill(fr, '#ob-holderLast', 'Holder');
  }
  await fill(fr, '#ob-routing', L16.NEVER.rdfi[0]);
  await fill(fr, '#ob-account', acct);
  await fill(fr, '#ob-account2', acct);
  if (!(await fr.locator('#ob-achAuth').isChecked())) await T.press(fr, '#ob-achAuth');
  await submit(fr);
  await fr.waitForFunction(() => /Bank account updated/.test(document.body.innerText), null, { timeout: 10000 }).catch(() => {});
  await fr.waitForTimeout(300);
}
/** The Pellbrook sample (lib10's sample() opens Kestrel Bay), signed in as `role`. */
async function firm2(fr, role) {
  const open = () => fr.evaluate((id) => !!(window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === id), FIRM2);
  if (!(await open())) {
    await fr.evaluate((id) => window.CVPortal.app.setClient(id, 'console'), FIRM2);
    await fr.waitForFunction((id) => !!(window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === id), FIRM2);
  }
  await fr.waitForSelector('#demo-role', { state: 'attached' });
  await fr.evaluate((role) => {
    const el = document.getElementById('demo-role');
    el.value = role;
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }, role);
  await fr.waitForFunction((role) => window.CVPortal.state.role === role, role);
  await fr.waitForTimeout(300);
}

const parts = {
  async 'money-out'({ check }) {
    const S = this.S;
    let { A, fr } = await T.framed(S, 'phone', { page: 'diy.html', clock: TODAY });
    await T.proveRefused(check, A, fr);
    const screen = walker('money-out', check, A, [IBAN]);
    await T.sample(fr, { role: 'admin' });
    // the investors the default offering pays by ACH: one gets a new bank account, another becomes a foreign wire payee
    await fillDraft(fr, '10000.00', NEXT);
    const payees = await fr.evaluate(() => {
      const NS = window.CVPortal;
      const d = NS.state.ui.dist;
      return NS.data
        .allocate(NS.state.ws, { id: 'draft', offeringId: d.offeringId, date: d.date, total: 1000000 })
        .filter((a) => a.amount > 0 && a.cents > 0 && a.investor.payment && a.investor.payment.method === 'ach' && a.investor.payment.bank && a.investor.onboarding && a.investor.onboarding.status === 'complete')
        .map((a) => a.investor.id);
    });
    const fresh = payees.indexOf(NEW_INV) >= 0 ? NEW_INV : payees[0];
    const wireInv = payees.find((x) => x !== fresh);
    check('the default offering has two or more ACH payees to walk with', !!fresh && !!wireInv, payees.length);
    // 1. a new bank account (never-issued numbers), typed by the investor in Account
    await T.sample(fr, { role: 'investor', investor: fresh });
    await giveBank(fr, L16.account(41));
    const st = await fr.evaluate((id) => {
      const NS = window.CVPortal;
      return NS.achRecord.checkOf(NS.state.ws, NS.state.ws.investors.find((i) => i.id === id)).state;
    }, fresh);
    check('the investor’s new bank account is saved and waits for a pre-note', st === 'new', st);
    await screen(fr, 'The investor’s portal after new bank details were saved in Account (“Bank account updated”).');
    // 2. held on Distributions with the pre-note reason
    await T.sample(fr, { role: 'admin' });
    await fr.evaluate(() => (window.CVPortal.state.ui.dist = null));
    await fillDraft(fr, '10000.00', NEXT);
    const freshName = await titleOf(fr, fresh);
    const h1 = await heldList(fr);
    check('Distributions lists the investor under "Held from this file (1)" with the pre-note reason', !!h1 && h1.title === 'Held from this file (1)' && h1.items.length === 1 && h1.items[0].indexOf(`${freshName} (${fresh})`) === 0 && h1.items[0].indexOf('A pre-note checks this account first') >= 0, h1);
    await screen(fr, 'Distributions: “Held from this file (1)”, the investor with the new account and the pre-note reason.', '#ds-held');
    // 3. ACH origination: the pre-note file downloaded
    await go(fr, 'console-ach', '#ach-prenotes');
    const p0 = await prePanel(fr);
    check('ACH origination, Pre-notes: "1 account waits for a pre-note."', p0.indexOf('1 account waits for a pre-note.') >= 0, p0.slice(0, 200));
    await T.press(fr, '[data-action=prenote-build]');
    await fr.waitForSelector('#ach-prenotes [data-action=prenote-download]', { timeout: 10000 }).catch(() => {});
    await clearToasts(fr);
    const pre = await grab(A, fr, '#ach-prenotes [data-action=prenote-download]');
    const msg = await toastText(fr);
    let v = pre ? L16.validate(pre.text) : { ok: false, out: 'no download' };
    check('the pre-note file is downloaded and passes the independent reader', v.ok, v.out);
    const until = await bankingDays(fr, await bankingDays(fr, TODAY, 1), 3);
    check(`the toast says the account can be paid from ${longDay(until)}`, msg.indexOf(`These accounts can be paid from ${longDay(until)}.`) >= 0, msg);
    await screen(fr, `ACH origination, Pre-notes: the pre-note file downloaded; the account “can be paid from ${longDay(until)}”.`, '#ach-prenotes');
    // 4. a foreign investor gives international wire details in Account
    await T.sample(fr, { role: 'investor', investor: wireInv });
    await giveWire(fr);
    const t4 = await textOf(fr);
    check(`the investor’s Account shows "International wire" and "ending ${IBAN.slice(-4)}"`, t4.indexOf('International wire') >= 0 && t4.indexOf('ending ' + IBAN.slice(-4)) >= 0, t4.slice(t4.indexOf('Distribution payments'), t4.indexOf('Distribution payments') + 200));
    await screen(fr, `The foreign investor’s Account after the wire details were saved: “International wire”, ending ${IBAN.slice(-4)}.`, '[data-action=update-bank]');
    check('no request left the frame before the clock moves', A.p10.outside.length === 0 && A.errors.length === 0, A.p10.outside.concat(A.errors));
    // 5. the clock moved to the pre-note's day: the distribution's file, one entry more, downloaded once and recorded
    fr = await moveClock(A, until, 'admin');
    const pay = await bankingDays(fr, until, 1);
    await fillDraft(fr, '10000.00', pay);
    const h2 = await heldList(fr);
    const g = await generate(fr);
    const heldNow = (h2 && h2.items) || [];
    check('on that day the new account is no longer held and its investor is in the file; the wire payee is held with "see Wires"', !heldNow.some((x) => x.indexOf(`(${fresh})`) >= 0) && heldNow.length === 1 && heldNow[0].indexOf(`(${wireInv})`) >= 0 && /Paid by international wire: see "Wires"/.test(heldNow[0]) && !!g && g.paid.indexOf(fresh) >= 0 && g.paid.indexOf(wireInv) < 0, { held: heldNow, n: g && g.paid.length });
    await screen(fr, `Distributions on ${longDay(until)}: “Held from this file (1)” now lists only the foreign investor (“Paid by international wire: see Wires”); the new account is paid.`, '#ds-held');
    await screen(fr, `Distributions on ${longDay(until)}: the NACHA file built for ${longDay(pay)}, with its checks, Download and Copy.`, '#ds-file');
    const before = await logs(fr);
    const file = await grab(A, fr, '#ds-file [data-action=nacha-download]');
    v = file ? L16.validate(file.text) : { ok: false, out: 'no download' };
    check('the downloaded file passes the independent reader', v.ok, v.out);
    const run = await pressRecord(fr);
    const after = await logs(fr);
    const rec = after.ach.filter((x) => x.kind === 'file').slice(-1)[0];
    check('the file is recorded once and put on the recorded distribution', after.ach.length === before.ach.length + 1 && !!rec && !!run && rec.runId === run.id, { n: after.ach.length - before.ach.length, run: run && run.id });
    await go(fr, 'console-distributions', '[data-action=dist-record]');
    if (await fr.locator('[data-action=hist-all]').count()) await T.press(fr, '[data-action=hist-all]');
    await T.press(fr, `[data-action=dist-load][data-id="${run && run.id}"]`);
    await fr.waitForTimeout(400);
    const s1 = await fr.evaluate(() => {
      const box = document.getElementById('ds-file');
      return { text: box ? box.innerText.replace(/\s+/g, ' ') : '', download: !!(box && box.querySelector('[data-action=nacha-download]:not([disabled])')), again: !!(box && box.querySelector('[data-action=nacha-again]')) };
    });
    check('History’s "ACH file" shows the file as sent, with no Download and with Build again', /was sent on/.test(s1.text) && !!rec && s1.text.indexOf(rec.name) >= 0 && !s1.download && s1.again, s1.text.slice(0, 200));
    await screen(fr, 'History, “ACH file” on the recorded distribution: the file shown as sent (who, when, file ID, each investor by account ending), Build again only.', '#ds-file');
    // 6. Wires: the foreign investor's wire listed; Mark sent
    await go(fr, 'console-distributions', '#ds-wires');
    const wl = await fr.evaluate((inv) => {
      const box = document.getElementById('ds-wires');
      const li = box && box.querySelector(`li[data-inv="${inv}"]`);
      return { text: li ? li.innerText.replace(/\s+/g, ' ') : '', sent: !!(li && li.querySelector('[data-action=wire-sent]:not([disabled])')) };
    }, wireInv);
    check('"Wires" lists the foreign investor’s wire with Mark sent', !!wl.text && wl.sent, wl.text.slice(0, 160));
    await screen(fr, 'Distributions, “Wires”: the foreign investor’s wire with the amount and reference, Copy details and Mark sent.', '#ds-wires');
    await T.press(fr, `#ds-wires [data-action=wire-sent][data-inv="${wireInv}"]`);
    await fr.waitForSelector('#dlg[open] #wire-sent-date', { timeout: 10000 });
    await screen(fr, 'Mark sent: the dialog with “Date sent”.', '#dlg', { dialog: true });
    await T.press(fr, '#dlg [data-action=wire-sent-go]');
    await fr.waitForTimeout(400);
    const left = await fr.evaluate((inv) => !document.querySelector(`#ds-wires li[data-inv="${inv}"]`), wireInv);
    check('marked sent, the wire leaves the list', left);
    // 7. the foreign investor reads "Paid by wire": before the payment date the row reads its status for that day
    await T.sample(fr, { role: 'investor', investor: wireInv });
    await go(fr, 'distributions', 'tbody');
    const row0 = await rowOf(fr, pay);
    fs.writeFileSync(path.join(SHOTS, 'walk16-wire-before.txt'), `on ${until}, before the payment date ${pay}, the wire payee's row reads: ${row0.replace(/\d{9,}/g, '')}\n`);
    await screen(fr, `The foreign investor’s Distributions on ${longDay(until)}, after Mark sent but before the payment date: the row reads “${row0.split(' ').slice(-1)[0]}”.`);
    check('no request left the frame before the clock moves', A.p10.outside.length === 0 && A.errors.length === 0, A.p10.outside.concat(A.errors));
    fr = await moveClock(A, pay, 'investor', { investor: wireInv });
    await go(fr, 'distributions', 'tbody');
    const row = await rowOf(fr, pay);
    const head = await fr.evaluate(() => (document.querySelector('#main') || document.body).innerText.replace(/\s+/g, ' ').slice(0, 600));
    check(`the investor’s Distributions page reads "Paid by wire to the account ending ${IBAN.slice(-4)}" and the ${longDay(pay)} row reads "Paid"`, head.indexOf(`Paid by wire to the account ending ${IBAN.slice(-4)}`) >= 0 && / Paid$/.test(row), { head: head.slice(0, 160), row });
    await screen(fr, `The foreign investor’s Distributions on ${longDay(pay)}: the page reads “Paid by wire to the account ending ${IBAN.slice(-4)}”; the ${longDay(pay)} row reads “Paid”.`);
    // 8. Pellbrook: a redemption paid by its file on Requests, recorded "by ACH"
    await firm2(fr, 'admin');
    const q = await T.ws(
      fr,
      (w, a) => {
        const inv = w.investors.filter((i) => i.onboarding.status === 'complete' && i.payment && i.payment.method === 'ach' && i.payment.bank && i.positions.some((p) => p.offeringId === a.fund && p.date < '2025-10-01' && !p.redeemed))[0];
        w.requests.push({ id: 'req-walk-1', type: 'redemption', offeringId: a.fund, investorId: inv.id, submitted: '2026-09-01', dealing: '2026-10-31', full: false, cents: 2500000, status: 'approved', decided: '2026-09-03', signedBy: inv.contact, signedAt: '2026-09-01T15:12:00Z' });
        return { id: 'req-walk-1', investorId: inv.id, title: inv.title };
      },
      { fund: FUND2 }
    );
    await go(fr, 'console-requests', '.cs-head');
    await fr.waitForSelector('#red-pay', { timeout: 8000 }).catch(() => {});
    const r0 = await fr.evaluate(() => ((document.getElementById('red-pay') || {}).innerText || '').replace(/\s+/g, ' '));
    check('Requests, "Redemption payments" lists the approved redemption ($25,000.00)', /Redemption payments/.test(r0) && r0.indexOf(q.title) >= 0 && r0.indexOf('$25,000.00') >= 0, r0.slice(0, 200));
    await fr.evaluate(() => window.CVPortal.state.ui.red && (window.CVPortal.state.ui.red.file = null));
    await T.press(fr, '#red-pay [data-action=red-build]');
    await fr.waitForFunction(() => !!(window.CVPortal.state.ui.red && window.CVPortal.state.ui.red.file), null, { timeout: 10000 }).catch(() => {});
    await screen(fr, 'Requests, “Redemption payments”: the approved redemption and its NACHA file built, with Download.', '#red-pay');
    const rf = await grab(A, fr, '#red-pay [data-action=red-download]');
    v = rf ? L16.validate(rf.text) : { ok: false, out: 'no download' };
    check('the redemption file is downloaded and passes the independent reader', v.ok, v.out);
    const rrec = (await logs(fr)).ach.filter((x) => x.kind === 'file').slice(-1)[0];
    await clearToasts(fr);
    await T.press(fr, `[data-action=req-paid][data-id="${q.id}"]`);
    await fr.waitForTimeout(400);
    const t8 = await toastText(fr);
    const rq = await fr.evaluate((id) => JSON.parse(JSON.stringify(window.CVPortal.state.ws.requests.find((r) => r.id === id))), q.id);
    check('Record payment: the redemption is recorded as paid by ACH on the file’s date', !!rrec && rq.status === 'paid' && rq.paid === rrec.effective && /recorded as paid by ACH on/.test(t8), { status: rq.status, msg: t8 });
    await screen(fr, 'Requests after Record payment: the redemption recorded as paid by ACH on the file’s payment date.', '#red-pay');
    await finish(check, A, fr);
  },

  async returns({ check }) {
    const S = this.S;
    let { A, fr } = await T.framed(S, 'phone', { page: 'portal.html', clock: TODAY });
    await T.proveRefused(check, A, fr);
    const NEW1 = L16.account(71);
    const NOC = L16.account(51);
    const screen = walker('returns', check, A, [NEW1, NOC]);
    await T.sample(fr, { role: 'admin' });
    const { run, file } = await sendDistribution(A, fr, NEXT);
    const [e1, e2] = file ? entriesOf(file.text) : [];
    check('a distribution’s file is downloaded and the distribution recorded', !!run && !!e2, { run: run && run.id });
    const back = backText(file.text, [{ id: e1.id, code: 'R03' }], RET);
    check('the bank’s R03 return of one entry is built from the downloaded file and passes the independent reader', !!back);
    check('no request left the frame before the clock moves', A.p10.outside.length === 0 && A.errors.length === 0, A.p10.outside.concat(A.errors));
    fr = await moveClock(A, RET, 'admin');
    await watchToasts(fr);
    const hasDispatch = await fr.evaluate(() => !!(window.CVPortal.emails && typeof window.CVPortal.emails.dispatch === 'function'));
    // 1. upload the bank's return and apply it
    await go(fr, 'console-distributions', '#ach-returns');
    await upload(fr, 'RETURNS_20261124.ach', back);
    const n1 = await titleOf(fr, e1.id);
    const b1 = await block(fr);
    check('the return reads the investor, the distribution, the amount and "R03: " and offers Apply', !!b1 && b1.items.length === 1 && b1.items[0].text.indexOf(`${n1} (${e1.id})`) === 0 && b1.items[0].text.indexOf(usd(e1.cents)) >= 0 && /R03: /.test(b1.items[0].text) && b1.items[0].buttons.some((x) => x.a === 'ar-apply' && !x.off), b1 && b1.items.map((x) => x.text));
    await screen(fr, 'Distributions, “Returns”: the bank’s return file read; the item names the investor, the distribution, the amount and R03 in words, matched by trace, with Apply.', '#ach-returns');
    const seen0 = (await toastsSeen(fr)).length;
    await T.press(fr, '#ar-items [data-action=ar-apply]');
    await fr.waitForTimeout(900);
    const toasts = (await toastsSeen(fr)).slice(seen0);
    const b2 = await block(fr);
    check('Apply: the item reads "Already applied" and "Owed again" lists it', !!b2 && /Already applied/.test(b2.items[0].text) && b2.owed.length === 1 && b2.owed[0].text.indexOf(n1) === 0, b2 && b2.owed.map((x) => x.text));
    await screen(fr, 'Returns after Apply: “Already applied”, and “Owed again” lists the returned payment with its date and code.', '#ach-returns');
    // the notice email: what the tree does, recorded either way
    const emailWords = toasts.join(' | ');
    const mailed = toasts.some((t) => /email/i.test(t));
    const portalOnly = toasts.some((t) => t.indexOf('The investor sees a notice in the portal.') >= 0);
    check(`the notice email: dispatch ${hasDispatch ? 'present' : 'absent'}; the toast says ${mailed ? 'an email summary' : 'the portal notice only'}`, hasDispatch ? toasts.length > 0 : portalOnly && !mailed, emailWords);
    fs.writeFileSync(path.join(SHOTS, 'walk16-email.txt'), `dispatch: ${hasDispatch ? 'present' : 'absent'}\ntoasts after Apply: ${emailWords}\n`);
    // 2. the investor: "Returned by your bank", the notice, Account's sentence
    await T.sample(fr, { role: 'investor', investor: e1.id });
    await go(fr, 'distributions', 'tbody');
    const row = await rowOf(fr, NEXT);
    check('the investor’s Distributions reads "Returned by your bank"', /Returned by your bank/.test(row), row);
    await screen(fr, `The investor’s Distributions: the ${longDay(NEXT)} payment reads “Returned by your bank”.`);
    await go(fr, 'updates', 'main');
    check('the investor’s notices hold "A payment was returned by your bank"', (await textOf(fr)).indexOf('A payment was returned by your bank') >= 0);
    await screen(fr, 'The investor’s notices: “A payment was returned by your bank”.');
    await go(fr, 'account', '[data-action=update-bank]');
    const sentence = `Your bank returned a payment on ${longDay(RET)}. Update your bank account so it can be sent again.`;
    check('Account shows the returned sentence', (await textOf(fr)).indexOf(sentence) >= 0);
    await screen(fr, `The investor’s Account: “${sentence}”`, '[data-action=update-bank]');
    // 3. new details
    await giveBank(fr, NEW1);
    const st = await fr.evaluate((id) => {
      const NS = window.CVPortal;
      return NS.achRecord.checkOf(NS.state.ws, NS.state.ws.investors.find((i) => i.id === id)).state;
    }, e1.id);
    check('the new details are saved and wait for a pre-note', st === 'new', st);
    await screen(fr, 'The investor after new bank details were saved (“Bank account updated”).');
    // 4. pre-note
    await T.sample(fr, { role: 'admin' });
    await go(fr, 'console-ach', '#ach-prenotes');
    await T.press(fr, '[data-action=prenote-build]');
    await fr.waitForSelector('#ach-prenotes [data-action=prenote-download]', { timeout: 10000 }).catch(() => {});
    const pre = await grab(A, fr, '#ach-prenotes [data-action=prenote-download]');
    let v = pre ? L16.validate(pre.text) : { ok: false, out: 'no download' };
    check('the pre-note file is downloaded and passes the independent reader', v.ok, v.out);
    await screen(fr, 'ACH origination, Pre-notes: the pre-note for the investor’s new account downloaded.', '#ach-prenotes');
    const until = await bankingDays(fr, await bankingDays(fr, RET, 1), 3);
    check('no request left the frame before the clock moves', A.p10.outside.length === 0 && A.errors.length === 0, A.p10.outside.concat(A.errors));
    // 5. on the pre-note's day: Pay by ACH
    fr = await moveClock(A, until, 'admin');
    await go(fr, 'console-distributions', '#ach-returns');
    const b3 = await block(fr);
    check('"Owed again" lists it as ready, with "Pay by ACH"', !!b3 && b3.owed.length === 1 && /Ready to pay again/.test(b3.owed[0].text) && b3.owedBar.some((x) => x.a === 'ar-repay-ach' && !x.off), b3 && { owed: b3.owed.map((x) => x.text), bar: b3.owedBar });
    await T.press(fr, '[data-action=ar-repay-ach]');
    await fr.waitForSelector('#ar-repay [data-action=ar-repay-download]', { timeout: 10000 }).catch(() => {});
    await screen(fr, `Returns on ${longDay(until)}: “Pay by ACH” builds the file that pays the returned amount again, with its checks and Download.`, '#ar-repay');
    const rp = await grab(A, fr, '#ar-repay [data-action=ar-repay-download]');
    v = rp ? L16.validate(rp.text) : { ok: false, out: 'no download' };
    check('the file paying it again passes the independent reader and pays that investor the returned amount only', v.ok && !!rp && JSON.stringify(entriesOf(rp.text)) === JSON.stringify([{ id: e1.id, cents: e1.cents }]), v.out);
    // 6. the investor reads "Paid again"
    await T.sample(fr, { role: 'investor', investor: e1.id });
    await go(fr, 'distributions', 'tbody');
    const row2 = await rowOf(fr, NEXT);
    check('the investor’s Distributions reads "Paid again on"', /Paid again on/.test(row2), row2);
    await screen(fr, `The investor’s Distributions: the ${longDay(NEXT)} payment reads “Paid again on …”.`);
    // 7. a change file (C01) from the bank: an admin confirms; the account's new ending
    const noc = backText(file.text, [{ id: e2.id, code: 'C01', data: NOC }], until);
    await T.sample(fr, { role: 'admin' });
    await go(fr, 'console-distributions', '#ach-returns');
    const old2 = (await bankOf(fr, e2.id)).account;
    await upload(fr, 'NOC.ach', noc);
    const n2 = await titleOf(fr, e2.id);
    const b4 = await block(fr);
    const item = b4 && b4.items.find((x) => x.text.indexOf(`(${e2.id})`) >= 0);
    check(`the change reads "Account ending ${String(old2).slice(-4)} → ending ${NOC.slice(-4)}" with Apply`, !!item && item.text.indexOf(`Account ending ${String(old2).slice(-4)} → ending ${NOC.slice(-4)}`) >= 0 && item.buttons.some((x) => x.a === 'ar-apply' && !x.off), b4 && b4.items.map((x) => x.text));
    await screen(fr, 'Returns: the bank’s change (C01) read, the account’s old and new endings, with Apply.', '#ach-returns');
    await pressIn(fr, 'ar-items', `(${e2.id})`, 'ar-apply');
    const b5 = await block(fr);
    check('Apply: the change waits for an admin', !!b5 && b5.pending.some((x) => x.text.indexOf(`${n2} · C01`) === 0), b5 && b5.pending.map((x) => x.text));
    await screen(fr, 'Returns, “Waiting for an admin”: the change with Confirm change and Reject.', '#ar-pending');
    await pressIn(fr, 'ar-pending', n2, 'ar-noc-ok');
    const k = await bankOf(fr, e2.id);
    check(`Confirm change: the account now ends ${NOC.slice(-4)}`, !!k && k.account === NOC, { ending: k && String(k.account).slice(-4) });
    await T.sample(fr, { role: 'investor', investor: e2.id });
    await go(fr, 'account', '[data-action=update-bank]');
    check(`the investor’s Account shows the new ending ${NOC.slice(-4)}`, (await textOf(fr)).indexOf(NOC.slice(-4)) >= 0);
    await screen(fr, `The investor’s Account after the admin confirmed the bank’s change: the account ending ${NOC.slice(-4)}.`, '[data-action=update-bank]');
    await finish(check, A, fr);
  },

  async reconcile({ check }) {
    const S = this.S;
    let { A, fr } = await T.framed(S, 'phone', { page: 'diy.html', clock: TODAY });
    await T.proveRefused(check, A, fr);
    const screen = walker('reconcile', check, A);
    await T.sample(fr, { role: 'admin' });
    const { run, file } = await sendDistribution(A, fr, NEXT);
    const [e1] = file ? entriesOf(file.text) : [];
    check('a distribution’s file is downloaded and the distribution recorded', !!run && !!e1, { run: run && run.id });
    const back = backText(file.text, [{ id: e1.id, code: 'R03' }], RET);
    check('no request left the frame before the clock moves', A.p10.outside.length === 0 && A.errors.length === 0, A.p10.outside.concat(A.errors));
    fr = await moveClock(A, RET, 'admin');
    await go(fr, 'console-distributions', '#ach-returns');
    await upload(fr, 'RETURNS_20261124.ach', back);
    await T.press(fr, '#ar-items [data-action=ar-apply]');
    await fr.waitForTimeout(600);
    const name = await titleOf(fr, e1.id);
    // the Accounting page's bank section, on the distribution's fund
    await go(fr, 'console-books', '.bk');
    await fr.waitForSelector('#bk-fund', { timeout: 30000 });
    await fr.selectOption('#bk-fund', run.offeringId);
    await fr.waitForFunction((id) => !!document.querySelector(`.bk[data-fund="${id}"]`), run.offeringId, { timeout: 30000 });
    await fr.waitForSelector('[data-bk="part-bank"]', { timeout: 30000 });
    await fr.waitForTimeout(300);
    const posted = await fr.evaluate(({ oid, src }) => {
      const f = window.CVPortal.state.ws.books && window.CVPortal.state.ws.books.funds && window.CVPortal.state.ws.books.funds[oid];
      const e = f && f.journal.find((x) => x.src === src && !x.rev);
      return e ? { id: e.id, date: e.date, cash: (e.lines.find((l) => String(l[0]) === '1000') || [])[1] } : null;
    }, { oid: run.offeringId, src: `ret:${run.id}:${e1.id}` });
    check(`the return is posted on ${longDay(RET)}: cash back in ${usd(e1.cents)} (ret:)`, !!posted && posted.date === RET && posted.cash === e1.cents, posted);
    await screen(fr, 'The Accounting page, Bank section, on the distribution’s fund, before the statement is read.', '[data-bk="part-bank"]');
    await T.press(fr, '[data-action=bb-acct-add]');
    await fr.waitForSelector('#bb-a-name', { timeout: 20000 });
    await fr.fill('#bb-a-name', 'Operating');
    await fr.fill('#bb-a-last4', '0091');
    await T.press(fr, '[data-action=bb-acct-save]');
    await fr.waitForTimeout(500);
    const csv = `Date,Description,Amount\r\n11/24/2026,ACH RETURN R03 ${name.toUpperCase().replace(/[^A-Z0-9 ]/g, '')},${(e1.cents / 100).toFixed(2)}\r\n`;
    const reads0 = await fr.evaluate(() => Number((document.querySelector('[data-bk="part-bank"] .bb') || { dataset: {} }).dataset.reads || 0));
    await fr.setInputFiles('#bb-file', { name: 'statement-2026-11.csv', mimeType: 'text/csv', buffer: Buffer.from(csv, 'utf8') });
    await fr.waitForFunction((n) => Number((document.querySelector('[data-bk="part-bank"] .bb') || { dataset: {} }).dataset.reads || 0) > n, reads0, { timeout: 30000 }).catch(() => {});
    await fr.waitForTimeout(400);
    if (await fr.locator('[data-action=bb-layout-use]').count()) {
      await screen(fr, 'Bank: the statement CSV’s column layout guessed, with its line shown.', '.bk-form[data-kind="layout"]');
      await T.press(fr, '[data-action=bb-layout-use]');
      await fr.waitForFunction(() => !!document.querySelector('[data-bk="part-bank"] .bb-result, [data-bk="part-bank"] .bb-overlap, [data-bk="part-bank"] .bk-err'), null, { timeout: 30000 }).catch(() => {});
      await fr.waitForTimeout(400);
    }
    const sug = await fr.evaluate(({ oid }) => {
      const NS = window.CVPortal;
      const f = NS.state.ws.books.funds[oid];
      const lines = (f.bank && f.bank.lines) || [];
      const l = lines[lines.length - 1];
      const c = l ? NS.books.bank.candidates(NS.state.ws, oid, l.id) : [];
      const j = f.journal;
      const cards = Array.from(document.querySelectorAll('[data-bk="part-bank"] .bb-sug')).map((s) => ({ text: s.innerText.replace(/\s+/g, ' ').trim(), accept: !!s.querySelector('[data-action=bb-accept]') }));
      return { line: l ? { id: l.id, date: l.date, cents: l.cents } : null, cands: c.map((x) => ({ src: (j.find((e) => e.id === x.entry) || {}).src || '', cents: x.cents })), cards };
    }, { oid: run.offeringId });
    check(`the statement line ${longDay(RET)} +${usd(e1.cents)} is read`, !!sug.line && sug.line.date === RET && sug.line.cents === e1.cents, sug.line);
    check('the one match offered is the posted return (ret:)', sug.cands.length === 1 && sug.cands[0].src === `ret:${run.id}:${e1.id}` && sug.cards.length === 1 && sug.cards[0].accept, { cands: sug.cands.map((x) => x.src.split(':')[0]), cards: sug.cards.length });
    await screen(fr, 'Bank: the statement’s credit on Nov 24, 2026 with the match offered, the posted return of that payment, and Accept.', '[data-bk="part-bank"] .bb-sug');
    await T.press(fr, '[data-bk="part-bank"] .bb-sug [data-action=bb-accept]');
    await fr.waitForTimeout(600);
    const m = await fr.evaluate(({ oid }) => {
      const f = window.CVPortal.state.ws.books.funds[oid];
      const l = f.bank.lines[f.bank.lines.length - 1];
      const e = l && l.match ? f.journal.find((x) => x.id === l.match.entry) : null;
      return { src: e ? e.src : '', done: document.querySelectorAll('[data-bk="part-bank"] .bb-done').length };
    }, { oid: run.offeringId });
    check('Accept: the statement line is matched to the posted return', m.src === `ret:${run.id}:${e1.id}` && m.done >= 1, m);
    await screen(fr, 'Bank after Accept: the statement line matched to the posted return.', '[data-bk="part-bank"] .bb-done');
    await finish(check, A, fr);
  }
};
// What a failed check prints never holds a long number from the page: runs of nine or more digits and ZZ IBANs are cut
// to their last four.
const scrub = (x) => (x === undefined ? x : (typeof x === 'string' ? x : JSON.stringify(x)).replace(/\d{9,}/g, (m) => '…' + m.slice(-4)).replace(/ZZ\d\d[A-Z0-9]{8,}/g, (m) => '…' + m.slice(-4)));
Object.keys(parts).forEach((k) => {
  const fn = parts[k];
  parts[k] = (ctx) => fn.call({ S: ctx.S }, Object.assign({}, ctx, { check: (name, ok, info) => ctx.check(name, ok, scrub(info)) }));
});

Lib.runParts(parts, { name: 'WALK16', unit: 'parts', flag: '--only', browser: true });
