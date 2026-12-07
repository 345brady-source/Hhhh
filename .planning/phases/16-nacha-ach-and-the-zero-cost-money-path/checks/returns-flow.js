// gate: browser
// last "RETURNS FLOW: PASS (parts run: 7)"
// The Returns block of the Distributions page (plan 16-11: AC-08, AC-09, AC-10, AC-11, AC-14 on screen; C-10, C-16; phase
// 15 C-10), the way the owner sees it: the portal inside a sandboxed iframe that refuses every connection (phase 10's
// lib10), at 390x844 with touch and at 1280x800, on the Kestrel Bay sample with the page's clock on 19 November 2026.
//   upload-phone     a distribution for the next banking day: its file downloaded by the admin and the distribution
//                    recorded; in node the download becomes the bank's R03 return of one entry (passed through the
//                    independent reader); the Returns block reads it, matched by trace; Apply; Owed again lists it; the
//                    upload is kept as name, size and SHA-256; the investor reads "Returned by your bank", the notice and
//                    the Account sentence
//   csv-desktop      a CSV report of two returns: the column form, a match and a confirm (dialog with the one candidate);
//                    a CSV whose guess leaves Amount unset asks for it before anything is read
//   noc-phone        a C01 change file: old and new endings; Apply makes it wait for an admin; a team member cannot
//                    confirm; the admin confirms (new ending, pre-note hold); a second change rejected with a reason
//   hand-desktop     a return entered by hand (R02 on a recorded line); a PDF and a file with a 93-character record refused
//   repay-phone      paid again by check (the investor reads "Paid again on"); a second line paid by a new ACH file whose
//                    download is recorded for 'repay' and passes the independent reader; Owed again empty
//   email-desktop    a stand-in email hand-off is called once with kind 'notice' and no account number; without it the
//                    toast says the investor sees a notice in the portal
//   managed-desktop  index.html: no Returns block, NS.achUI undefined
// Every part: no request left the frame, no vendor name or forbidden word on screen (lib10.leak), no full bank account
// number on the page outside the file's own records, and a way out on screen (lib10.wayOut). Files uploaded are built in
// node from files the page itself built (the bank's return format); no file's text and no full account number is printed.
//   NODE_PATH=$(npm root -g) node returns-flow.js [--only part1,part2]
// The last line is "RETURNS FLOW: PASS (parts run: N)" or "RETURNS FLOW: FAIL (parts run: N) - <failed parts>".
'use strict';
const path = require('path');
const fs = require('fs');
const T = require('../../10-investor-tax-documents-and-withholding/checks/lib10.js');
const L16 = require('./lib16.js');
const Lib = T.Lib;

const OUT = path.join(Lib.OUT, 'returns-flow');
fs.mkdirSync(OUT, { recursive: true });
Lib.describeShots([
  [/-returns\.png$/, 'Distributions, Returns: the bank file read, each item with the investor, the payment, the amount and the reason in words.'],
  [/-owed\.png$/, 'Distributions, Returns: the item applied and the payment listed under Owed again.'],
  [/-investor\.png$/, 'The investor’s Distributions: the payment reads Returned by your bank.'],
  [/-columns\.png$/, 'Returns: the column form of a CSV report, with the first five rows.'],
  [/-noc\.png$/, 'Returns: a bank change waiting for an admin, with the old and the new account endings.'],
  [/-hand\.png$/, 'Returns: the dialog to enter a return by hand.'],
  [/-repay\.png$/, 'Returns: the file that pays a returned payment again.']
]);

const TODAY = '2026-11-19';
const NEXT = '2026-11-20';
const RET = '2026-11-24';
const longDay = (iso) => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const usd = (cents) => (cents / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
const pad = (s, n) => String(s == null ? '' : s).slice(0, n).padEnd(n, ' ');
const num = (v, n) => String(v).padStart(n, '0');
const ADMIN_ONLY = 'Only an admin can do this.';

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
  return fr.evaluate((before) => window.CVPortal.state.ws.runs.find((r) => before.indexOf(r.id) < 0) || null, before);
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
const accountsOf = (fr) =>
  fr.evaluate(() => {
    const w = window.CVPortal.state.ws;
    const out = [];
    w.investors.forEach((i) => {
      const b = i.payment && i.payment.bank;
      if (b && b.account) out.push(String(b.account).replace(/\s/g, ''));
      if (b && b.pending && b.pending.account) out.push(String(b.pending.account).replace(/\s/g, ''));
    });
    const off = w.tenant.ach && w.tenant.ach.offset;
    if (off && off.account) out.push(String(off.account).replace(/\s/g, ''));
    return out.filter((a) => a.length >= 6);
  });
/** No full account number on the page outside a payment file's own records (#nacha-text, the field view, the repay file). */
async function noAccounts(check, fr, label, extra) {
  const accts = (await accountsOf(fr)).concat(extra || []);
  const text = await fr.evaluate(() => {
    const parts = [];
    const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = tw.nextNode())) {
      const el = n.parentElement;
      if (!el || el.closest('script, style')) continue;
      if (el.closest('#nacha-text, .nacha-fields, #ar-repay-text')) continue;
      parts.push(n.nodeValue);
    }
    return parts.join('\n');
  });
  const found = accts.filter((a) => text.indexOf(a) >= 0).map((a) => 'ending ' + a.slice(-4));
  check(`${label}: no full bank account number on the page outside the file’s own records (${accts.length} known)`, accts.length > 0 && found.length === 0, found);
}
const toastText = (fr) => fr.evaluate(() => ((document.getElementById('toasts') || {}).innerText || '').trim());
const clearToasts = (fr) =>
  fr.evaluate(() => {
    const el = document.getElementById('toasts');
    if (el) el.innerHTML = '';
  });
/** Every toast shown since the part began (kept by a watcher in the page). */
const toastsSeen = (fr) => fr.evaluate(() => (window.__toasts || []).slice());
const watchToasts = (fr) =>
  fr.evaluate(() => {
    window.__toasts = window.__toasts || [];
    const box = document.getElementById('toasts');
    if (!box || box.__watched) return;
    box.__watched = true;
    new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => n.textContent && window.__toasts.push(n.textContent)))).observe(box, { childList: true });
  });
/** The Returns block: { text, items: [ { text, buttons } ], pending, owed, error } (null when there is none). */
const block = (fr) =>
  fr.evaluate(() => {
    const box = document.getElementById('ach-returns');
    if (!box) return null;
    const t = (el) => (el ? el.innerText.replace(/\s+/g, ' ').trim() : '');
    const btns = (el) => Array.from(el.querySelectorAll('button')).map((b) => ({ a: b.getAttribute('data-action'), t: b.innerText.trim(), off: b.disabled }));
    const li = (sel) => Array.from(box.querySelectorAll(sel)).map((x) => ({ text: t(x), buttons: btns(x), key: x.getAttribute('data-key') || '' }));
    return { text: t(box), items: li('#ar-items > li'), pending: li('#ar-pending > li'), owed: li('#ar-owed > li'), error: t(box.querySelector('#ar-error')), owedBar: btns(box.querySelector('#ar-owed-bar') || document.createElement('i')) };
  });
async function upload(fr, name, text, mime) {
  await fr.setInputFiles('#ar-file', { name, mimeType: mime || 'text/plain', buffer: Buffer.isBuffer(text) ? text : Buffer.from(text, 'latin1') });
  await fr.waitForTimeout(600);
}
async function shot(A, fr, name, sel) {
  await clearToasts(fr);
  await fr.evaluate((sel) => {
    const box = document.querySelector(sel || '#ach-returns');
    if (box) box.scrollIntoView({ block: 'start' });
  }, sel || '');
  await fr.waitForTimeout(300);
  await A.page.screenshot({ path: path.join(OUT, name) });
}
const textOf = (fr) => fr.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
async function finish(check, A, fr, extra) {
  await noAccounts(check, fr, 'at the end', extra);
  await T.wayOut(check, fr);
  await T.leak(check, fr);
  await T.quiet(check, A, fr);
  await A.context.close();
}

/* ---------- the bank's files, built in node from the page's own ---------- */
/** The payment file's entry of an investor (its '6' record), or null. */
const entryLine = (text, id) => text.split(/\r?\n/).find((l) => l[0] === '6' && l.slice(39, 54).trim() === id) || null;
/** The investors a payment file pays, in its order: [ { id, cents, name } ]. */
const entriesOf = (text) =>
  text
    .split(/\r?\n/)
    .filter((l) => l[0] === '6' && l.slice(39, 54).trim() !== 'OFFSET' && /^(22|32)$/.test(l.slice(1, 3)))
    .map((l) => ({ id: l.slice(39, 54).trim(), cents: Number(l.slice(29, 39)) }));
/**
 * The bank's file answering a payment file (Nacha's return format, as returns-match.js builds it): items [ { id, code,
 * cents, data } ]; returns and changes each in a batch of their own; created: the bank file's day. It passes the
 * independent reader or this throws.
 */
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
  const v = L16.validate(text);
  if (!v.ok) throw new Error(`the independent reader refused the synthesized bank file: ${v.out}`);
  return text;
}
const titleOf = (fr, id) => fr.evaluate((id) => (window.CVPortal.state.ws.investors.find((i) => i.id === id) || {}).title || '', id);

const parts = {
  async 'upload-phone'({ check, S }) {
    let { A, fr } = await T.framed(S, 'phone', { page: 'portal.html', clock: TODAY });
    await T.proveRefused(check, A, fr);
    await T.sample(fr, { role: 'admin' });
    const { run, file } = await sendDistribution(A, fr, NEXT);
    check('the admin downloads the distribution’s file and records the distribution', !!run && !!file && entriesOf(file.text).length > 0, { run: run && run.id, file: !!file });
    const pay = file ? entriesOf(file.text)[0] : null;
    let back = '';
    try {
      back = backText(file.text, [{ id: pay.id, code: 'R03' }], RET);
    } catch (e) {
      back = '';
      check('the bank’s R03 return of one entry passes the independent reader', false, String(e.message || e));
    }
    check('the bank’s R03 return of one entry is built from the downloaded file and passes the independent reader', !!back);
    fr = await A.setClock(RET);
    await T.sample(fr, { role: 'admin' });
    await go(fr, 'console-distributions', '#ach-returns');
    const b0 = await block(fr);
    check('the Returns block is on Distributions with its line', !!b0 && b0.text.indexOf('Upload the return or change file from your bank, or enter one by hand.') >= 0, b0 && b0.text.slice(0, 200));
    await upload(fr, 'RETURNS_20261124.ach', back);
    const name = pay ? await titleOf(fr, pay.id) : '';
    const b1 = await block(fr);
    const it = b1 && b1.items[0];
    const words = 'The bank could not find an account with this number under this name.';
    check(`the item reads the investor, "distribution ${longDay(NEXT)}", the amount and "R03: " with its words`, !!it && b1.items.length === 1 && it.text.indexOf(`${name} (${pay.id})`) === 0 && it.text.indexOf(`distribution ${longDay(NEXT)}`) >= 0 && it.text.indexOf(usd(pay.cents)) >= 0 && it.text.indexOf(`R03: ${words}`) >= 0, it && it.text);
    check('it is matched by trace and offers Apply', !!it && /Matched by trace/.test(it.text) && it.buttons.some((x) => x.a === 'ar-apply' && x.t === 'Apply' && !x.off), it);
    await shot(A, fr, 'phone-returns.png');
    await T.press(fr, '#ar-items [data-action=ar-apply]');
    await fr.waitForTimeout(500);
    const b2 = await block(fr);
    check('Apply: the item reads "Already applied"', !!b2 && b2.items.length === 1 && /Already applied/.test(b2.items[0].text) && !b2.items[0].buttons.some((x) => x.a === 'ar-apply'), b2 && b2.items);
    check('"Owed again" lists it with the amount, the return date and the code', !!b2 && b2.owed.length === 1 && b2.owed[0].text.indexOf(name) === 0 && b2.owed[0].text.indexOf(usd(pay.cents)) >= 0 && b2.owed[0].text.indexOf(`returned ${longDay(RET)} (R03)`) >= 0, b2 && b2.owed);
    const line = await fr.evaluate(({ runId, id }) => {
      const r = window.CVPortal.state.ws.runs.find((x) => x.id === runId);
      const l = r && r.lines.find((x) => x.investorId === id);
      return l && l.ach ? { status: l.ach.status, code: l.ach.code } : null;
    }, { runId: run && run.id, id: pay && pay.id });
    check('the line is marked returned R03', !!line && line.status === 'returned' && line.code === 'R03', line);
    const l = await logs(fr);
    const up = l.ach.filter((x) => x.kind === 'returns');
    const keys = up[0] ? Object.keys(up[0]).sort().join(',') : '';
    check('ws.achLog keeps the upload as name, size and a 64-character SHA-256, with counts and no file text', up.length === 1 && up[0].name === 'RETURNS_20261124.ach' && up[0].size === Buffer.byteLength(back, 'latin1') && /^[0-9a-f]{64}$/.test(up[0].sha256) && up[0].items === 1 && up[0].applied === 1 && keys === 'applied,at,by,format,items,kind,name,sha256,size' && JSON.stringify(up[0]).indexOf('101 ') < 0, up[0] ? Object.assign({}, up[0], { sha256: String(up[0].sha256).length }) : up);
    const read = l.audit.filter((e) => e.action === 'Returns file read');
    check('the change log has "Returns file read" with the name, size and counts', read.length === 1 && read[0].detail.indexOf('RETURNS_20261124.ach') >= 0 && /1 item/.test(read[0].detail) && /1 applied/.test(read[0].detail), read);
    await shot(A, fr, 'phone-owed.png');
    await noAccounts(check, fr, 'the Returns block');
    // the investor, in the same portal
    await T.sample(fr, { role: 'investor', investor: pay && pay.id });
    await go(fr, 'distributions', '.tbl');
    const row = await fr.evaluate((d) => {
      const tr = Array.from(document.querySelectorAll('.tbl tbody tr')).find((r) => r.innerText.indexOf(d) >= 0);
      return tr ? tr.innerText.replace(/\s+/g, ' ').trim() : '';
    }, longDay(NEXT));
    check('the investor’s Distributions reads "Returned by your bank"', /Returned by your bank/.test(row), row);
    await shot(A, fr, 'phone-investor.png', '.tbl');
    await go(fr, 'updates', 'main');
    check('the investor’s notices hold "A payment was returned by your bank"', (await textOf(fr)).indexOf('A payment was returned by your bank') >= 0);
    await go(fr, 'account', '[data-action=update-bank]');
    check('Account shows the returned sentence', (await textOf(fr)).indexOf(`Your bank returned a payment on ${longDay(RET)}. Update your bank account so it can be sent again.`) >= 0);
    await finish(check, A, fr);
  }
};
// What a failed check prints never holds a long number from the page: runs of nine or more digits are cut to their last four.
const scrub = (x) => (x === undefined ? x : (typeof x === 'string' ? x : JSON.stringify(x)).replace(/\d{9,}/g, (m) => '…' + m.slice(-4)));
Object.keys(parts).forEach((k) => {
  const fn = parts[k];
  parts[k] = (ctx) => fn(Object.assign({}, ctx, { check: (name, ok, info) => ctx.check(name, ok, scrub(info)) }));
});

Lib.runParts(parts, { name: 'RETURNS FLOW', unit: 'parts', flag: '--only', browser: true });
