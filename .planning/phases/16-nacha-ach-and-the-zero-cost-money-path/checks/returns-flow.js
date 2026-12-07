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

/** The open dialog at its size: every part of it scrolled to its end, its last button reachable, with a way out. */
const dlgState = (fr) =>
  fr.evaluate(() => {
    const d = document.getElementById('dlg');
    if (!d || !(d.open || d.hasAttribute('open'))) return { open: false };
    [d].concat(Array.from(d.querySelectorAll('*'))).forEach((el) => el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY) && (el.scrollTop = el.scrollHeight));
    const bs = Array.from(d.querySelectorAll('button')).filter((b) => b.offsetWidth || b.offsetHeight);
    const last = bs[bs.length - 1];
    const r = last ? last.getBoundingClientRect() : { top: -1, bottom: 1e9 };
    const err = d.querySelector('.cs-error');
    return { open: true, text: d.innerText.replace(/\s+/g, ' ').trim(), reach: r.top >= 0 && r.bottom <= innerHeight, out: !!d.querySelector('[data-action=close-dialog]'), err: err ? err.innerText.trim() : '' };
  });
async function dlgCheck(check, fr, label) {
  const d = await dlgState(fr);
  check(`${label}: the dialog has a way out and its last button can be reached by scrolling`, d.open && d.out && d.reach, { open: d.open, out: d.out, reach: d.reach });
  return d;
}
/** No toast shown in the part held a full account number. */
async function toastsClean(check, fr, extra) {
  const accts = (await accountsOf(fr)).concat(extra || []);
  const seen = await toastsSeen(fr);
  check(`no toast held a full account number (${seen.length} toasts)`, !accts.some((a) => seen.join('\n').indexOf(a) >= 0) && L16.leaks(seen.join('\n')).length === 0);
}
/** The run's line of an investor: its ach block (null when none). */
const achOf = (fr, runId, id) =>
  fr.evaluate(({ runId, id }) => {
    const r = window.CVPortal.state.ws.runs.find((x) => x.id === runId);
    const l = r && r.lines.find((x) => x.investorId === id);
    return l && l.ach ? JSON.parse(JSON.stringify(l.ach)) : null;
  }, { runId, id });
const bankOf = (fr, id) => fr.evaluate((id) => JSON.parse(JSON.stringify((window.CVPortal.state.ws.investors.find((i) => i.id === id).payment || {}).bank || null)), id);
/** A row of the Returns block's list holding `text`; press its button with `action`. */
async function pressIn(fr, list, text, action) {
  const i = await fr.evaluate(({ list, text }) => Array.from(document.querySelectorAll(`#${list} > li`)).findIndex((li) => li.innerText.indexOf(text) >= 0), { list, text });
  if (i < 0) throw new Error(`no row of ${list} holds the text asked for`);
  await T.press(fr, `#${list} > li:nth-child(${i + 1}) [data-action=${action}]`);
  await fr.waitForTimeout(400);
}
/** An investor's bank set to never-issued numbers (lib16) and marked new, as the investor's own update does; saved. */
const fixAccount = (fr, id, n) =>
  fr.evaluate(
    ({ id, routing, account }) => {
      const NS = window.CVPortal;
      const inv = NS.state.ws.investors.find((i) => i.id === id);
      inv.payment = { method: 'ach', bank: { holder: inv.title, routing, account, type: 'checking' } };
      NS.achRecord.markNew(inv);
      NS.app.save(true);
      NS.app.render();
      return NS.achRecord.checkOf(NS.state.ws, inv).state;
    },
    { id, routing: L16.NEVER.rdfi[0], account: L16.account(n) }
  );
const heldList = (fr) =>
  fr.evaluate(() => {
    const box = document.getElementById('ds-held');
    return box ? Array.from(box.querySelectorAll('li')).map((l) => l.innerText.replace(/\s+/g, ' ').trim()) : [];
  });
const csvOf = (rows) => rows.map((r) => r.join(',')).join('\r\n') + '\r\n';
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
  },

  async 'csv-desktop'({ check, S }) {
    let { A, fr } = await T.framed(S, 'desktop', { clock: TODAY });
    await T.proveRefused(check, A, fr);
    await T.sample(fr, { role: 'admin' });
    const { run, file } = await sendDistribution(A, fr, NEXT);
    const [e1, e2, e3] = file ? entriesOf(file.text) : [];
    check('a distribution with three or more ACH payees is downloaded and recorded', !!run && !!e3, { run: run && run.id });
    fr = await A.setClock(RET);
    await T.sample(fr, { role: 'admin' });
    await watchToasts(fr);
    await go(fr, 'console-distributions', '#ach-returns');
    const trace1 = entryLine(file.text, e1.id).slice(79, 94);
    const csv = csvOf([
      ['Settlement Date', 'Return Reason', 'Individual ID', 'Receiver Name', 'Amount', 'Original Trace'],
      [NEXT, 'R03', e1.id, 'X', (e1.cents / 100).toFixed(2), trace1],
      [NEXT, 'R03', e2.id, 'X', (e2.cents / 100).toFixed(2), '']
    ]);
    await upload(fr, 'returns.csv', csv, 'text/csv');
    const form = await fr.evaluate(() => {
      const box = document.getElementById('ar-cols');
      if (!box) return null;
      const v = (f) => ((document.getElementById('ar-col-' + f) || {}).value);
      return { map: ['date', 'code', 'investorId', 'name', 'amount', 'trace', 'corrected'].map(v), rows: box.querySelectorAll('#ar-cols-rows tbody tr').length, go: !!box.querySelector('[data-action=ar-cols-go]'), text: box.innerText.replace(/\s+/g, ' ') };
    });
    check('a CSV opens the column form with the guess set and the first rows shown', !!form && form.map.join() === '0,1,2,3,4,5,-1' && form.rows === 2 && form.go && /Use these columns/.test(form.text), form);
    const b0 = await block(fr);
    check('nothing is read before the columns are confirmed', !!b0 && b0.items.length === 0, b0 && b0.items.length);
    await shot(A, fr, 'desktop-columns.png');
    await T.press(fr, '[data-action=ar-cols-go]');
    await fr.waitForTimeout(500);
    const b1 = await block(fr);
    const n1 = await titleOf(fr, e1.id);
    const n2 = await titleOf(fr, e2.id);
    check('the first item is matched by trace and offers Apply', !!b1 && b1.items.length === 2 && b1.items[0].text.indexOf(`${n1} (${e1.id})`) === 0 && b1.items[0].buttons.some((x) => x.a === 'ar-apply' && !x.off), b1 && b1.items);
    check('the second, found by investor, amount and date, offers Confirm match', !!b1 && b1.items[1] && b1.items[1].text.indexOf(`${n2} (${e2.id})`) === 0 && b1.items[1].buttons.some((x) => x.a === 'ar-confirm' && x.t === 'Confirm match' && !x.off) && !b1.items[1].buttons.some((x) => x.a === 'ar-apply'), b1 && b1.items[1]);
    await T.press(fr, '#ar-items > li:nth-child(1) [data-action=ar-apply]');
    await fr.waitForTimeout(400);
    await T.press(fr, '#ar-items > li:nth-child(2) [data-action=ar-confirm]');
    await fr.waitForSelector('#dlg [data-action=ar-confirm-go]');
    const d = await dlgCheck(check, fr, 'Confirm match');
    check('the dialog names the one candidate: the investor, the distribution and the amount, with Cancel and Confirm', d.text.indexOf(`${n2} (${e2.id})`) >= 0 && d.text.indexOf(`distribution ${longDay(NEXT)}`) >= 0 && d.text.indexOf(usd(e2.cents)) >= 0 && /Cancel/.test(d.text) && /Confirm/.test(d.text), d.text);
    await T.press(fr, '#dlg [data-action=ar-confirm-go]');
    await fr.waitForTimeout(500);
    const b2 = await block(fr);
    check('both are applied and read "Already applied"', !!b2 && b2.items.length === 2 && b2.items.every((x) => /Already applied/.test(x.text)), b2 && b2.items.map((x) => x.text.slice(-40)));
    const a1 = await achOf(fr, run.id, e1.id);
    const a2 = await achOf(fr, run.id, e2.id);
    check('both lines are marked returned R03', !!a1 && !!a2 && a1.status === 'returned' && a2.status === 'returned' && a1.code === 'R03' && a2.code === 'R03', { a1: a1 && a1.status, a2: a2 && a2.status });
    check('"Owed again" lists both', !!b2 && b2.owed.length === 2, b2 && b2.owed.length);
    const up1 = (await logs(fr)).ach.filter((x) => x.kind === 'returns');
    check('the CSV upload is kept with format csv, two items, two applied', up1.length === 1 && up1[0].format === 'csv' && up1[0].items === 2 && up1[0].applied === 2, up1.map((x) => ({ format: x.format, items: x.items, applied: x.applied })));
    // a CSV whose guess leaves Amount unset: asked for before anything is read
    const trace3 = entryLine(file.text, e3.id).slice(79, 94);
    const csv2 = csvOf([
      ['Settlement Date', 'Return Reason', 'Individual ID', 'Total', 'Original Trace'],
      [NEXT, 'R04', e3.id, (e3.cents / 100).toFixed(2), trace3]
    ]);
    await upload(fr, 'returns2.csv', csv2, 'text/csv');
    const amount = await fr.evaluate(() => (document.getElementById('ar-col-amount') || {}).value);
    check('the second CSV’s Amount column is not set by the guess', amount === '-1', amount);
    await T.press(fr, '[data-action=ar-cols-go]');
    await fr.waitForTimeout(400);
    const ask = await fr.evaluate(() => ({ err: ((document.querySelector('#ar-cols .cs-error') || {}).innerText || '').trim(), form: !!document.getElementById('ar-cols') }));
    const b3 = await block(fr);
    check('"Use these columns" asks for it: "Choose which column holds the amount first." and nothing is read', ask.form && ask.err === 'Choose which column holds the amount first.' && !!b3 && b3.items.length === 2 && (await logs(fr)).ach.filter((x) => x.kind === 'returns').length === 1, { ask, items: b3 && b3.items.length });
    await fr.selectOption('#ar-col-amount', '3');
    await T.press(fr, '[data-action=ar-cols-go]');
    await fr.waitForTimeout(400);
    const b4 = await block(fr);
    check('with the column chosen the row is read and matched', !!b4 && b4.items.length === 3 && b4.items[2].buttons.some((x) => x.a === 'ar-apply'), b4 && b4.items.length);
    await toastsClean(check, fr);
    await finish(check, A, fr);
  },

  async 'noc-phone'({ check, S }) {
    let { A, fr } = await T.framed(S, 'phone', { clock: TODAY });
    await T.proveRefused(check, A, fr);
    await T.sample(fr, { role: 'admin' });
    const { run, file } = await sendDistribution(A, fr, NEXT);
    const [e1, e2] = file ? entriesOf(file.text) : [];
    check('a distribution is downloaded and recorded', !!run && !!e2);
    const new1 = L16.account(51);
    const new2 = L16.account(52);
    const back = backText(file.text, [{ id: e1.id, code: 'C01', data: new1 }, { id: e2.id, code: 'C01', data: new2 }], RET);
    fr = await A.setClock(RET);
    await T.sample(fr, { role: 'admin' });
    await watchToasts(fr);
    await go(fr, 'console-distributions', '#ach-returns');
    const old1 = (await bankOf(fr, e1.id)).account;
    const old2 = (await bankOf(fr, e2.id)).account;
    await upload(fr, 'NOC_20261124.ach', back);
    const n1 = await titleOf(fr, e1.id);
    const n2 = await titleOf(fr, e2.id);
    const b1 = await block(fr);
    check(`the change reads "Account ending ${old1.slice(-4)} → ending 0051" and offers Apply`, !!b1 && b1.items.length === 2 && b1.items[0].text.indexOf(`Account ending ${old1.slice(-4)} → ending 0051`) >= 0 && b1.items[0].text.indexOf('C01: ') >= 0 && b1.items[0].buttons.some((x) => x.a === 'ar-apply' && !x.off), b1 && b1.items.map((x) => x.text));
    await T.press(fr, '#ar-items > li:nth-child(1) [data-action=ar-apply]');
    await fr.waitForTimeout(400);
    await T.press(fr, '#ar-items > li:nth-child(2) [data-action=ar-apply]');
    await fr.waitForTimeout(400);
    const b2 = await block(fr);
    check('Apply: both wait for an admin, "<investor> · C01 · ending <old> → ending <new>"', !!b2 && /Waiting for an admin/.test(b2.text) && b2.pending.length === 2 && b2.pending[0].text.indexOf(`${n1} · C01 · ending ${old1.slice(-4)} → ending 0051`) === 0 && b2.pending[1].text.indexOf(`${n2} · C01 · ending ${old2.slice(-4)} → ending 0052`) === 0, b2 && b2.pending.map((x) => x.text));
    check('the account is not changed yet', (await bankOf(fr, e1.id)).account === old1);
    await shot(A, fr, 'phone-noc.png', '#ar-pending');
    // a team member: everything visible, nothing released
    await T.sample(fr, { role: 'team' });
    await go(fr, 'console-distributions', '#ach-returns');
    const bt = await block(fr);
    const btns = bt ? bt.pending.reduce((a, x) => a.concat(x.buttons), []) : [];
    check('a team member sees the changes with Confirm change and Reject disabled, and "Only an admin can do this."', !!bt && bt.pending.length === 2 && btns.filter((x) => x.a === 'ar-noc-ok' || x.a === 'ar-noc-no').length === 4 && btns.every((x) => x.off) && bt.text.indexOf(ADMIN_ONLY) >= 0, btns);
    await fr.evaluate((id) => window.CVPortal.actions['ar-noc-ok']({ getAttribute: () => id }), e1.id);
    await fr.waitForTimeout(300);
    check('pressed through the action, the change is not applied', (await bankOf(fr, e1.id)).account === old1);
    // the admin confirms the first
    await T.sample(fr, { role: 'admin' });
    await go(fr, 'console-distributions', '#ach-returns');
    await pressIn(fr, 'ar-pending', n1, 'ar-noc-ok');
    const k1 = await bankOf(fr, e1.id);
    check('Confirm change: the account takes the new number and waits for a pre-note', k1.account === new1 && !k1.pending && k1.check && k1.check.state === 'new', { ending: String(k1.account).slice(-4), state: k1.check && k1.check.state });
    // the second is rejected with a reason
    await pressIn(fr, 'ar-pending', n2, 'ar-noc-no');
    await fr.waitForSelector('#ar-reject-why');
    await dlgCheck(check, fr, 'Reject');
    await T.press(fr, '#dlg [data-action=ar-noc-no-go]');
    await fr.waitForTimeout(300);
    const empty = await dlgState(fr);
    check('Reject with no reason: the dialog stays and asks for it', empty.open && !!empty.err, empty.err);
    await fr.fill('#ar-reject-why', 'The investor did not ask for this change');
    await T.press(fr, '#dlg [data-action=ar-noc-no-go]');
    await fr.waitForTimeout(400);
    const k2 = await bankOf(fr, e2.id);
    const l = await logs(fr);
    check('rejected: the account is as it was and the change log has "Bank change not applied" with the reason', k2.account === old2 && !k2.pending && l.audit.some((e) => e.action === 'Bank change not applied' && e.detail.indexOf('The investor did not ask for this change') >= 0), { same: k2.account === old2 });
    const b3 = await block(fr);
    check('nothing waits for an admin any more', !!b3 && b3.pending.length === 0, b3 && b3.pending.length);
    // the Distributions draft holds the changed account with the pre-note reason
    await fr.evaluate(() => (window.CVPortal.state.ui.dist = null));
    const pay = await fr.evaluate(() => window.CVPortal.nacha.nextBankingDay(window.CVPortal.dates.today(), 2));
    await fillDraft(fr, '10000.00', pay);
    const held = await heldList(fr);
    check('the next draft holds that investor with the pre-note reason', held.some((x) => x.indexOf(`(${e1.id})`) >= 0 && x.indexOf('A pre-note checks this account first') >= 0), held);
    await toastsClean(check, fr, [new1, new2]);
    // the investor sees the new ending
    await T.sample(fr, { role: 'investor', investor: e1.id });
    await go(fr, 'account', '[data-action=update-bank]');
    const acct = await textOf(fr);
    check('the investor’s Account shows the new ending 0051', acct.indexOf('0051') >= 0, '');
    await finish(check, A, fr, [new1, new2]);
  },

  async 'hand-desktop'({ check, S }) {
    let { A, fr } = await T.framed(S, 'desktop', { clock: TODAY });
    await T.proveRefused(check, A, fr);
    await T.sample(fr, { role: 'admin' });
    const { run, file } = await sendDistribution(A, fr, NEXT);
    const [e1] = file ? entriesOf(file.text) : [];
    check('a distribution is downloaded and recorded', !!run && !!e1);
    fr = await A.setClock(RET);
    await T.sample(fr, { role: 'admin' });
    await watchToasts(fr);
    await go(fr, 'console-distributions', '#ach-returns');
    await T.press(fr, '#ach-returns [data-action=ar-hand]');
    await fr.waitForSelector('#ar-h-code');
    await fr.selectOption('#ar-h-off', run.offeringId);
    await fr.waitForTimeout(200);
    await fr.selectOption('#ar-h-pay', 'run:' + run.id);
    await fr.waitForTimeout(200);
    await fr.selectOption('#ar-h-inv', e1.id);
    await fr.selectOption('#ar-h-code', 'R02');
    await fr.fill('#ar-h-date', RET);
    await shot(A, fr, 'desktop-hand.png', '#dlg');
    await dlgCheck(check, fr, 'Enter a return by hand');
    const codes = await fr.evaluate(() => Array.from(document.querySelectorAll('#ar-h-code option')).map((o) => o.value));
    check('the code list holds the return and change codes', codes.indexOf('R02') >= 0 && codes.indexOf('C01') >= 0 && codes.length >= 20, codes.length);
    await T.press(fr, '#dlg [data-action=ar-hand-go]');
    await fr.waitForTimeout(400);
    const n1 = await titleOf(fr, e1.id);
    const b1 = await block(fr);
    const it = b1 && b1.items[0];
    check('Add: the item appears with the investor, the distribution, the amount and "R02: "', !!it && it.text.indexOf(`${n1} (${e1.id})`) === 0 && it.text.indexOf(`distribution ${longDay(NEXT)}`) >= 0 && it.text.indexOf(usd(e1.cents)) >= 0 && it.text.indexOf('R02: The investor closed this bank account.') >= 0, it && it.text);
    await T.press(fr, '#ar-items > li:nth-child(1) [data-action=ar-confirm]');
    await fr.waitForSelector('#dlg [data-action=ar-confirm-go]');
    await T.press(fr, '#dlg [data-action=ar-confirm-go]');
    await fr.waitForTimeout(400);
    const a1 = await achOf(fr, run.id, e1.id);
    const b2 = await block(fr);
    check('confirmed, it is applied (R02) and owed again', !!a1 && a1.status === 'returned' && a1.code === 'R02' && !!b2 && b2.owed.length === 1, { a1: a1 && a1.status, owed: b2 && b2.owed.length });
    // refusals: nothing stored
    const before = await logs(fr);
    const nItems = b2 ? b2.items.length : -1;
    await upload(fr, 'statement.pdf', Buffer.from('%PDF-1.4\n%stand-in\n1 0 obj << >> endobj\n%%EOF\n', 'latin1'), 'application/pdf');
    const r1 = await block(fr);
    check('a PDF is refused with its sentence', !!r1 && r1.error === 'This is a PDF. Download the returns report from your bank as a CSV or a NACHA file, or enter the return by hand.', r1 && r1.error);
    const good = backText(file.text, [{ id: e1.id, code: 'R03' }], RET).split('\r\n');
    good[2] = good[2].slice(0, 93);
    await upload(fr, 'SHORT.ach', good.join('\r\n'));
    const r2 = await block(fr);
    check('a file with a 93-character record is refused with its sentence', !!r2 && r2.error === 'Line 3 has 93 characters; a NACHA file has 94 on every line.', r2 && r2.error);
    const after = await logs(fr);
    check('nothing is stored for either: no record, no change-log line, no item', after.ach.length === before.ach.length && after.audit.length === before.audit.length && !!r2 && r2.items.length === nItems, { ach: after.ach.length - before.ach.length, audit: after.audit.length - before.audit.length });
    await toastsClean(check, fr);
    await finish(check, A, fr);
  },

  async 'repay-phone'({ check, S }) {
    let { A, fr } = await T.framed(S, 'phone', { clock: TODAY });
    await T.proveRefused(check, A, fr);
    await T.sample(fr, { role: 'admin' });
    const { run, file } = await sendDistribution(A, fr, NEXT);
    const [e1, e2] = file ? entriesOf(file.text) : [];
    check('a distribution is downloaded and recorded', !!run && !!e2);
    const back = backText(file.text, [{ id: e1.id, code: 'R03' }, { id: e2.id, code: 'R03' }], RET);
    fr = await A.setClock(RET);
    await T.sample(fr, { role: 'admin' });
    await watchToasts(fr);
    await go(fr, 'console-distributions', '#ach-returns');
    await upload(fr, 'RETURNS.ach', back);
    await T.press(fr, '#ar-items > li:nth-child(1) [data-action=ar-apply]');
    await fr.waitForTimeout(300);
    await T.press(fr, '#ar-items > li:nth-child(2) [data-action=ar-apply]');
    await fr.waitForTimeout(400);
    const n1 = await titleOf(fr, e1.id);
    const n2 = await titleOf(fr, e2.id);
    const b1 = await block(fr);
    check('both returned payments are owed again', !!b1 && b1.owed.length === 2, b1 && b1.owed.map((x) => x.text));
    // the first paid again by check
    await pressIn(fr, 'ar-owed', n1, 'ar-repay-check');
    await fr.waitForSelector('#ar-repay-on');
    await dlgCheck(check, fr, 'Pay by check');
    await fr.fill('#ar-repay-on', RET);
    await T.press(fr, '#dlg [data-action=ar-repay-go]');
    await fr.waitForTimeout(400);
    const a1 = await achOf(fr, run.id, e1.id);
    check('paid by check: the line is paid again by check on that day', !!a1 && a1.status === 'repaid' && a1.repaid && a1.repaid.how === 'check' && a1.repaid.on === RET, a1 && a1.repaid);
    // the second: the investor gives new details, the pre-note goes, and on its day the account is ready
    const st = await fixAccount(fr, e2.id, 61);
    check('the second investor’s new account is waiting for its pre-note', st === 'new', st);
    await go(fr, 'console-ach', '#ach-prenotes');
    await T.press(fr, '[data-action=prenote-build]');
    await fr.waitForSelector('#ach-prenotes [data-action=prenote-download]', { timeout: 10000 }).catch(() => {});
    const pre = await grab(A, fr, '#ach-prenotes [data-action=prenote-download]');
    check('its pre-note file is downloaded', !!pre);
    const until = await fr.evaluate(() => {
      const N = window.CVPortal.nacha;
      return N.nextBankingDay(N.nextBankingDay(window.CVPortal.dates.today(), 1), 3);
    });
    fr = await A.setClock(until);
    await T.sample(fr, { role: 'admin' });
    await watchToasts(fr);
    await go(fr, 'console-distributions', '#ach-returns');
    const b2 = await block(fr);
    check('Owed again lists the second as ready, with one "Pay by ACH"', !!b2 && b2.owed.length === 1 && b2.owed[0].text.indexOf(n2) === 0 && /Ready to pay again/.test(b2.owed[0].text) && b2.owedBar.some((x) => x.a === 'ar-repay-ach' && !x.off), b2 && { owed: b2.owed.map((x) => x.text), bar: b2.owedBar });
    await T.press(fr, '[data-action=ar-repay-ach]');
    await fr.waitForSelector('#ar-repay [data-action=ar-repay-download]', { timeout: 10000 }).catch(() => {});
    const panelOk = await fr.evaluate(() => {
      const p = document.getElementById('ar-repay');
      const b = p && p.querySelector('[data-action=ar-repay-download]');
      return { panel: !!p, download: b ? !b.disabled : false, red: p ? p.querySelectorAll('.cs-checks .is-bad').length : -1, records: p ? p.querySelectorAll('#ar-repay-text .nl').length : 0 };
    });
    check('Pay by ACH builds the file in a file panel with its checks, records and Download', panelOk.panel && panelOk.download && panelOk.red === 0 && panelOk.records >= 10, panelOk);
    await shot(A, fr, 'phone-repay.png', '#ar-repay');
    const before = await logs(fr);
    const dl = await grab(A, fr, '#ar-repay [data-action=ar-repay-download]');
    let v = { ok: false, out: 'no download' };
    if (dl) {
      try {
        v = L16.validate(dl.text);
      } catch (e) {
        v = { ok: false, out: String(e.message || e) };
      }
    }
    check('the downloaded file passes the independent reader', v.ok, v.out);
    const six = dl ? entriesOf(dl.text) : [];
    check('it pays the second investor the returned amount, and no one else', six.length === 1 && six[0].id === e2.id && six[0].cents === e2.cents, six);
    const l = await logs(fr);
    const rec = l.ach.filter((x) => x.kind === 'file').slice(-1)[0];
    const trace = dl ? entryLine(dl.text, e2.id).slice(79, 94) : '';
    check('Download records it for "repay" with the trace referring to the distribution', l.ach.length === before.ach.length + 1 && !!rec && rec.for === 'repay' && !!rec.refs && !!rec.refs[trace] && String(rec.refs[trace]).indexOf(run.id) === 0, rec && { for: rec.for, refs: rec.refs });
    const a2 = await achOf(fr, run.id, e2.id);
    check('the line is paid again by ACH with that file', !!a2 && a2.status === 'repaid' && a2.repaid.how === 'ach' && !!rec && a2.repaid.fileId === rec.id, a2 && a2.repaid);
    const b3 = await block(fr);
    check('"Owed again" is empty', !!b3 && b3.owed.length === 0, b3 && b3.owed.length);
    await toastsClean(check, fr, [L16.account(61)]);
    await noAccounts(check, fr, 'the repay file', [L16.account(61)]);
    // the first investor reads "Paid again on"
    await T.sample(fr, { role: 'investor', investor: e1.id });
    await go(fr, 'distributions', '.tbl');
    check(`the first investor reads "Paid again on ${longDay(RET)}"`, (await textOf(fr)).indexOf(`Paid again on ${longDay(RET)}`) >= 0);
    await finish(check, A, fr, [L16.account(61)]);
  },

  async 'email-desktop'({ check, S }) {
    let { A, fr } = await T.framed(S, 'desktop', { clock: TODAY });
    // the stand-in hand-off, in place before the page's scripts run: it records what it is given and sends nothing
    await A.context.addInitScript(() => {
      window.__dispatched = [];
      const NS = (window.CVPortal = window.CVPortal || {});
      let real = null;
      Object.defineProperty(NS, 'emails', {
        configurable: true,
        get: () => real,
        set: (v) => {
          real = Object.assign({}, v, {
            dispatch: async (o) => {
              window.__dispatched.push(JSON.parse(JSON.stringify({ kind: o.kind, connected: !!o.connected, items: (o.items || []).map((it) => ({ investorId: it.investorId, subject: it.subject, body: it.body, rest: Object.assign({}, it, { inv: undefined }) })) })));
              return { results: (o.items || []).map((it) => ({ investorId: it.investorId, status: 'simulated', error: '' })), counts: { total: (o.items || []).length, simulated: (o.items || []).length } };
            }
          });
        }
      });
    });
    await T.proveRefused(check, A, fr);
    await T.sample(fr, { role: 'admin' });
    const { run, file } = await sendDistribution(A, fr, NEXT);
    const [e1, e2] = file ? entriesOf(file.text) : [];
    check('a distribution is downloaded and recorded', !!run && !!e2);
    const back = backText(file.text, [{ id: e1.id, code: 'R03' }, { id: e2.id, code: 'R03' }], RET);
    fr = await A.setClock(RET);
    await T.sample(fr, { role: 'admin' });
    await watchToasts(fr);
    await go(fr, 'console-distributions', '#ach-returns');
    check('the stand-in hand-off is in place', await fr.evaluate(() => typeof window.CVPortal.emails.dispatch === 'function' && window.__dispatched.length === 0));
    await upload(fr, 'RETURNS.ach', back);
    await T.press(fr, '#ar-items > li:nth-child(1) [data-action=ar-apply]');
    await fr.waitForTimeout(800);
    const got = await fr.evaluate(() => window.__dispatched.slice());
    const accts = await accountsOf(fr);
    check("applying a return that needs new details hands the notice off once, kind 'notice', to that investor", got.length === 1 && got[0].kind === 'notice' && got[0].items.length === 1 && got[0].items[0].investorId === e1.id && /returned by your bank/i.test(got[0].items[0].subject || ''), got.map((x) => ({ kind: x.kind, n: x.items.length, id: x.items[0] && x.items[0].investorId })));
    check('what it is handed holds no account number', !accts.some((a) => JSON.stringify(got).indexOf(a) >= 0) && L16.leaks(JSON.stringify(got)).length === 0);
    const want = await fr.evaluate(() => window.CVPortal.emails.summary({ total: 1, simulated: 1 }, false));
    const seen1 = await toastsSeen(fr);
    check('the toast repeats the hand-off’s own summary', seen1.some((t) => t.indexOf(want) >= 0), seen1);
    // without the hand-off: no email is claimed
    await fr.evaluate(() => {
      delete window.CVPortal.emails.dispatch;
    });
    await T.press(fr, '#ar-items > li:nth-child(2) [data-action=ar-apply]');
    await fr.waitForTimeout(600);
    const seen2 = (await toastsSeen(fr)).slice(seen1.length);
    check('without it the toast reads "The investor sees a notice in the portal." and claims no email', seen2.some((t) => t.indexOf('The investor sees a notice in the portal.') >= 0) && !seen2.some((t) => /email/i.test(t)), seen2);
    check('and the hand-off was not called again', (await fr.evaluate(() => window.__dispatched.length)) === 1);
    await toastsClean(check, fr);
    await finish(check, A, fr);
  },

  async 'managed-desktop'({ check, S }) {
    const { A, fr } = await T.framed(S, 'desktop', { page: 'index.html', clock: TODAY });
    await T.proveRefused(check, A, fr);
    await T.sample(fr, { role: 'staff' });
    await go(fr, 'console-distributions', '[data-action=dist-record]');
    const pg = await fr.evaluate(() => ({
      block: !!document.getElementById('ach-returns'),
      ui: typeof window.CVPortal.achUI,
      history: !!Array.from(document.querySelectorAll('.cs-panel h2')).find((x) => x.innerText.trim() === 'History'),
      returns: !!Array.from(document.querySelectorAll('.cs-panel h2')).find((x) => x.innerText.trim() === 'Returns'),
      scripts: Array.from(document.scripts).map((s) => s.getAttribute('src') || '').filter((s) => /ach-ui|achmatch|achreturns/.test(s))
    }));
    check('index.html: Distributions has its History and no Returns block; NS.achUI is undefined; the page loads none of the returns scripts', !pg.block && !pg.returns && pg.history && pg.ui === 'undefined' && pg.scripts.length === 0, pg);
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
const scrub = (x) => (x === undefined ? x : (typeof x === 'string' ? x : JSON.stringify(x)).replace(/\d{9,}/g, (m) => '…' + m.slice(-4)));
Object.keys(parts).forEach((k) => {
  const fn = parts[k];
  parts[k] = (ctx) => fn(Object.assign({}, ctx, { check: (name, ok, info) => ctx.check(name, ok, scrub(info)) }));
});

Lib.runParts(parts, { name: 'RETURNS FLOW', unit: 'parts', flag: '--only', browser: true });
