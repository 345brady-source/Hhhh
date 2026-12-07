/*
 * The Returns block of the Distributions page (plan 16-11: AC-08, AC-09, AC-10, AC-11, AC-14; C-10, C-16; phase 15
 * C-10), self-serve edition only: the managed edition does not load this file, and NS.achUI is not defined there.
 *
 * What the bank sends back about the payment files the portal built is read here, in the browser, with no network:
 * a NACHA return or change file, or a CSV report whose columns the sponsor confirms (NS.achReturns, 16-06), or one
 * return entered by hand. Each item is matched (NS.achMatch.propose, 16-08) and shown with the investor, the payment it
 * answers, the amount and the bank's reason in words. A match is applied with Apply; one found without the bank's trace
 * number only after the person confirms it; nothing else is ever applied. A bank change waits for an admin, who
 * confirms or rejects it. A returned payment is listed under Owed again until it is paid again by check, by wire, or by
 * a new ACH file built, checked and recorded like any other.
 *
 * Release (phase 15 C-10): Apply, Confirm match, Confirm change, Reject, the three ways of paying again and the repay
 * file's Download and Copy need NS.achRecord.canPay(); a team member sees everything, uploads and enters by hand.
 *
 * Privacy (C-10): an uploaded file is kept as its name, size and SHA-256 only (NS.achMatch.uploadRecord); every
 * sentence, toast and change-log line names an account by its last four digits; only the repay file's own records
 * (#ar-repay-text) show a full number, to a person who may release payments.
 *
 * The investor is told by the notice 16-08 writes. When phase 13's NS.emails.dispatch is there, that notice is handed to
 * it once and the toast repeats its own summary; without it the toast says the notice is in the portal.
 *
 * NS.achUI = { blocks(ws, { offeringId, draft }) -> html, after() }: console.js (16-09) draws blocks() after the History
 * and calls after() once the page is drawn. Nothing runs at load.
 */
(function (NS) {
  'use strict';
  if (!NS || !NS.ui) return;
  const E = NS.EDITION || {};
  if (!E.diy) return;
  const U = NS.ui;
  const { h, usdc } = U;
  const W = () => NS.state.ws;
  const T = () => NS.state.ws.tenant;
  const AR = () => NS.achRecord;
  const M = () => NS.achMatch;
  const RD = () => NS.achReturns;
  const today = () => NS.dates.today();
  const actor = () => NS.app.actor();
  const nowIso = () => new Date().toISOString();
  const canPay = () => !!(AR() && AR().canPay());
  const ADMIN_ONLY = 'Only an admin can do this.';
  const ACH_MAX = '36 files were made today for this bank, the most one day allows. Build it on the next banking day.';
  const ACH_RED = 'Fix the checks marked in red first.';
  const day = (iso) => (iso ? U.date(iso) : '');
  const panel = (title, body) => (NS.consoleKit && NS.consoleKit.panel ? NS.consoleKit.panel(title, body) : `<section class="cs-panel"><div class="cs-panel-head"><h2>${title}</h2></div>${body}</section>`);
  const audit = (action, detail, fund, record) => NS.audit && NS.audit.log(W(), { action, detail, fund: fund || '', record: record || '' });
  const invOf = (id) => (W().investors || []).find((i) => i.id === id) || null;
  const runOf = (id) => (W().runs || []).find((r) => r.id === id) || null;
  const msg = (e) => String((e && e.message) || e);
  const last4 = (v) => String(v == null ? '' : v).replace(/\s/g, '').slice(-4);
  const off = (yes) => (yes ? '' : ' disabled');
  const adminHint = () => (canPay() ? '' : `<span class="cs-hint">${ADMIN_ONLY}</span>`);
  /** The investor's ACH bank, or null (16-07's rule). */
  function achBank(inv) {
    const p = (inv && inv.payment) || {};
    return p.method !== 'wire' && p.method !== 'check' && p.bank && typeof p.bank === 'object' ? p.bank : null;
  }
  const closeBtn = () => `<button class="icon-btn" type="button" data-action="close-dialog" aria-label="Close">${U.icon('close')}</button>`;
  const dlgHead = (title, sub) => `<div class="dlg-head"><div><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div><div class="dlg-actions">${closeBtn()}</div></div>`;

  /* ---------- what the block holds between draws (never stored: the records are) ---------- */
  let st = null;
  function S() {
    if (!st || st.ws !== W()) st = { ws: W(), items: [], uploads: [], error: '', csv: null, repay: null, hand: null };
    return st;
  }

  /* ---------- the items ---------- */
  /** The payment a target names: { words, cents } ('distribution <date>', 'redemption <id>' or 'pre-note'). */
  function paymentOf(t) {
    if (!t) return null;
    if (t.type === 'line') {
      const r = runOf(t.runId);
      const l = r && (r.lines || []).find((x) => x.investorId === t.investorId);
      return r ? { words: `distribution ${day(r.date)}`, cents: l ? l.netCents : 0 } : null;
    }
    if (t.type === 'request') {
      const q = (W().requests || []).find((x) => x.id === t.requestId);
      return { words: `redemption ${t.requestId}`, cents: q ? q.paidCents : 0 };
    }
    if (t.type === 'prenote') return { words: 'pre-note', cents: 0 };
    return null;
  }
  function whoOf(it) {
    const inv = invOf(String(it.individualId || '').trim());
    return inv ? `${inv.title} (${inv.id})` : `${it.name || 'Unknown investor'} (${it.individualId || 'no ID'})`;
  }
  function itemHTML(p, i) {
    const it = p.item || {};
    const parts = [h(whoOf(it))];
    const pay = paymentOf(p.target);
    if (pay && it.kind !== 'noc') parts.push(h(pay.words));
    if (it.kind !== 'noc') parts.push(usdc(it.cents || 0));
    parts.push(`${h(it.code)}: ${h(it.words)}`);
    if (it.kind === 'noc' && p.old && p.now) parts.push(`Account ending ${h(p.old.ending)} → ending ${h(p.now.ending)}`);
    let tail = '';
    if (p.state === 'match') tail = `<p class="cs-hint">Matched by trace number.</p><div class="cs-row"><button class="cs-btn cs-btn-small" type="button" data-action="ar-apply" data-i="${i}"${off(canPay() && !(it.corrected && it.corrected.problem))}>Apply</button>${adminHint()}</div>`;
    else if (p.state === 'confirm') tail = `<p class="cs-hint">Found by investor, amount and date.</p><div class="cs-row"><button class="cs-btn cs-btn-small" type="button" data-action="ar-confirm" data-i="${i}"${off(canPay())}>Confirm match</button>${adminHint()}</div>`;
    else if (p.state === 'done') tail = '<p class="cs-hint">Already applied</p>';
    else if (p.state === 'ignored') tail = `<p class="cs-hint">${h(p.why)}</p>`;
    else tail = `<p class="cs-error">${h(p.why)}</p><div class="cs-row"><button class="cs-btn cs-btn-small" type="button" data-action="ar-hand" data-inv="${h(String(it.individualId || '').trim())}" data-code="${h(it.code)}">Enter by hand</button></div>`;
    if (p.state !== 'done' && p.why && (p.state === 'match' || p.state === 'confirm')) tail = `<p class="cs-error">${h(p.why)}</p>` + tail;
    return `<li data-key="${h(p.key)}"><p>${parts.join(' · ')}</p>${tail}</li>`;
  }
  const proposals = () => M().propose(W(), S().items, { today: today() });

  /* ---------- the column form of a CSV (books-bank-ui.js's pattern) ---------- */
  const FIELDS = [
    ['date', 'Date'],
    ['code', 'Reason code'],
    ['investorId', 'Investor ID'],
    ['name', 'Name'],
    ['amount', 'Amount'],
    ['trace', 'Original trace'],
    ['corrected', 'Corrected data']
  ];
  function csvPreview(c) {
    let rows = [];
    try {
      rows = NS.bankFiles.csvRows(c.text).filter((r) => r.length && r.some((x) => x !== ''));
    } catch (e) {
      rows = [];
    }
    return rows.slice(1, 6);
  }
  function colsHTML(c) {
    const opts = (f) => `<option value="-1"${c.map[f] === -1 ? ' selected' : ''}>None</option>${c.header.map((x, i) => `<option value="${i}"${c.map[f] === i ? ' selected' : ''}>${h(x || `Column ${i + 1}`)}</option>`).join('')}`;
    const sel = FIELDS.map(([f, label]) => `<label class="cs-field" for="ar-col-${f}"><span>${label}</span><select id="ar-col-${f}">${opts(f)}</select></label>`).join('');
    const body = csvPreview(c);
    const n = c.header.length;
    const table = `<div class="tbl-scroll"><table class="cs-tbl cs-tbl-compact" id="ar-cols-rows"><thead><tr>${c.header.map((x, i) => `<th scope="col">${h(x || `Column ${i + 1}`)}</th>`).join('')}</tr></thead><tbody>${body.map((r) => `<tr>${Array.from({ length: n }, (_, i) => `<td>${h(r[i] == null ? '' : r[i])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    return `<div id="ar-cols"><h3>${h(c.name)}</h3><div class="cs-grid">${sel}</div>${table}${c.err ? `<p class="cs-error" role="alert">${h(c.err)}</p>` : ''}<div class="cs-row"><button class="cs-btn cs-btn-primary" type="button" data-action="ar-cols-go">Use these columns</button><button class="cs-btn" type="button" data-action="ar-cols-cancel">Cancel</button></div></div>`;
  }

  /* ---------- bank changes waiting for an admin ---------- */
  function pendingRows() {
    return (W().investors || [])
      .map((inv) => ({ inv, bank: achBank(inv) }))
      .filter((x) => x.bank && x.bank.pending && typeof x.bank.pending === 'object');
  }
  function pendingHTML() {
    const rows = pendingRows();
    if (!rows.length) return '';
    const yes = canPay();
    return `<h3>Waiting for an admin</h3><ul class="cs-list" id="ar-pending">${rows
      .map(({ inv, bank }) => {
        const p = bank.pending;
        const now = p.account !== undefined ? last4(p.account) : last4(bank.account);
        return `<li><p>${h(inv.title)} · ${h(p.code)} · ending ${h(last4(bank.account))} → ending ${h(now)}</p><div class="cs-row"><button class="cs-btn cs-btn-small" type="button" data-action="ar-noc-ok" data-id="${h(inv.id)}"${off(yes)}>Confirm change</button><button class="cs-btn cs-btn-small" type="button" data-action="ar-noc-no" data-id="${h(inv.id)}"${off(yes)}>Reject</button>${adminHint()}</div></li>`;
      })
      .join('')}</ul>`;
  }

  /* ---------- owed again ---------- */
  const owedRows = () => M().owed(W(), { today: today() });
  function owedHTML() {
    const rows = owedRows();
    if (!rows.length) return '';
    const yes = canPay();
    const any = rows.some((r) => r.payable);
    return `<h3>Owed again</h3><ul class="cs-list" id="ar-owed">${rows
      .map((r, i) => {
        const inv = invOf(r.investorId);
        const wire = !!(inv && inv.payment && inv.payment.method === 'wire');
        return `<li><p>${h(r.name || r.investorId)} · ${usdc(r.cents)} · returned ${day(r.date)} (${h(r.code)}) · ${h(r.payable ? 'Ready to pay again' : r.reason)}</p><div class="cs-row"><button class="cs-btn cs-btn-small" type="button" data-action="ar-repay-check" data-i="${i}"${off(yes)}>Pay by check</button>${wire ? `<button class="cs-btn cs-btn-small" type="button" data-action="ar-repay-wire" data-i="${i}"${off(yes)}>Paid by wire</button>` : ''}</div></li>`;
      })
      .join('')}</ul>${any ? `<div class="cs-row" id="ar-owed-bar"><button class="cs-btn" type="button" data-action="ar-repay-ach"${off(yes)}>Pay by ACH</button>${adminHint()}</div>` : yes ? '' : `<p class="cs-hint">${ADMIN_ONLY}</p>`}`;
  }

  /* ---------- the repay file (the Distributions file panel's look and rules) ---------- */
  function repayHTML() {
    const r = S().repay;
    if (!r || !r.file) return '';
    const f = r.file;
    const pay = canPay();
    const red = f.checks.some((c) => !c.ok);
    const checks = f.checks.map((c) => `<li class="${c.ok ? (c.warn ? 'is-warn' : 'is-ok') : 'is-bad'}">${U.icon(c.ok ? (c.warn ? 'alert' : 'check') : 'x')}<span>${h(c.label)}</span></li>`).join('');
    const lines = f.lines.map((l, i) => `<div class="nl nl-${l[0] === '9' && /^9+$/.test(l) ? 'pad' : l[0]}" role="listitem"><span class="nl-n">${String(i + 1).padStart(2, '0')}</span><span class="nl-t">${h(pay ? l : maskLine(l))}</span></div>`).join('');
    const why = !pay ? ADMIN_ONLY : red ? ACH_RED : '';
    const o = pay && !red ? '' : ' disabled';
    return `<div id="ar-repay">${panel(
      `ACH file <span class="cs-count">${h(f.filename)}</span>`,
      `<div class="cs-row"><button class="cs-btn cs-btn-primary" type="button" data-action="ar-repay-download"${o}>${U.icon('download')}Download file</button><button class="cs-btn" type="button" data-action="ar-repay-copy"${o}>${U.icon('copy')}Copy file</button>${why ? `<span class="cs-hint">${why}</span>` : ''}</div>
      ${r.record ? `<p class="cs-hint">Sent ${day(AR().sentOn(r.record))} by ${h(r.record.by)} (file ID ${h(r.record.modifier)}).</p>` : ''}
      <div class="nacha-grid">
        <dl class="cs-kv">
          <div><dt>Company</dt><dd>${h(f.company.name)} · ${h(f.company.id)}</dd></div>
          <div><dt>Effective date</dt><dd>${day(f.effective)}</dd></div>
          <div><dt>Total credits</dt><dd>${usdc(f.totals.credit)}</dd></div>
          <div><dt>Records</dt><dd>${f.totals.records} in ${f.totals.blocks} block${f.totals.blocks === 1 ? '' : 's'}</dd></div>
        </dl>
        <ul class="cs-checks">${checks}</ul>
      </div>
      ${f.excluded.length ? `<div class="cs-warnbox"><strong>${f.excluded.length} entr${f.excluded.length === 1 ? 'y was' : 'ies were'} left out of the file</strong><ul>${f.excluded.map((x) => `<li>${h(x.entry.name)} (${h(x.entry.id)}): ${h(x.reason)}</li>`).join('')}</ul></div>` : ''}
      <div class="nacha-wrap"><div class="nacha" id="ar-repay-text" role="list" aria-label="File records">${lines}</div></div>`
    )}</div>`;
  }
  /** A file record line with the account shown by its last four only. */
  function maskLine(l) {
    if (l[0] !== '6') return l;
    const f = l.slice(12, 29);
    const t = f.trimEnd();
    return l.slice(0, 12) + '*'.repeat(Math.max(0, t.length - 4)) + t.slice(-4) + f.slice(t.length) + l.slice(29);
  }

  /* ---------- the block ---------- */
  function blocks(ws, ctx) {
    if (!NS.achReturns || !NS.achMatch || !NS.achRecord) return '';
    const s = S();
    const props = proposals();
    return `<div id="ach-returns">${panel(
      'Returns',
      `<p>Upload the return or change file from your bank, or enter one by hand.</p>
      <div class="cs-grid">
        <label class="cs-field" for="ar-file"><span>Bank file (NACHA or CSV)</span><input id="ar-file" type="file" accept=".ach,.txt,.csv,text/plain,text/csv"></label>
      </div>
      <div class="cs-row"><button class="cs-btn" type="button" data-action="ar-hand">Enter a return by hand</button></div>
      ${s.error ? `<p class="cs-error" id="ar-error" role="alert">${h(s.error)}</p>` : '<p id="ar-error" hidden></p>'}
      ${s.csv ? colsHTML(s.csv) : ''}
      ${props.length ? `<ul class="cs-list" id="ar-items">${props.map(itemHTML).join('')}</ul>` : ''}
      ${pendingHTML()}
      ${owedHTML()}`
    )}${repayHTML()}</div>`;
  }

  /* ---------- reading a file ---------- */
  function upRecordIfDone(u) {
    if (!u || u.recorded) return;
    const mine = proposals().slice(u.from, u.from + u.n);
    if (mine.some((p) => p.state === 'match' || p.state === 'confirm')) return;
    u.recorded = true;
    M().uploadRecord(W(), { name: u.name, size: u.size, sha256: u.sha256, kind: u.format, items: u.n, applied: u.applied, by: actor(), at: nowIso() });
    audit('Returns file read', `${u.name}: ${u.size} bytes, ${u.n} item${u.n === 1 ? '' : 's'}, ${u.applied} applied`, '', u.name);
  }
  function addItems(items, u) {
    const s = S();
    if (u) {
      u.from = s.items.length;
      u.n = items.length;
      u.applied = 0;
      s.uploads.push(u);
    }
    items.forEach((it) => s.items.push(it));
    if (u) upRecordIfDone(u);
  }
  async function readFile(file) {
    const s = S();
    s.error = '';
    s.csv = null;
    let bytes;
    try {
      bytes = new Uint8Array(await file.arrayBuffer());
    } catch (e) {
      s.error = 'This file could not be read.';
      return redraw();
    }
    const R = RD();
    const kind = R.detect(bytes);
    const u = { name: String(file.name || '').split(/[\\/]/).pop().slice(0, 200), size: bytes.length, sha256: NS.audit.sha256(bytes), format: kind === 'csv' ? 'csv' : 'nacha' };
    try {
      if (kind === 'csv') {
        // the columns are confirmed before anything is read
        const g = R.guess(bytes);
        s.csv = Object.assign({}, u, { text: new TextDecoder('utf-8').decode(bytes).replace(/^﻿/, ''), header: g.header, map: Object.assign({}, g.map), err: '' });
      } else addItems(R.parse(bytes).items, u);
    } catch (e) {
      s.error = msg(e);
      s.csv = null;
    }
    NS.app.save(true);
    redraw();
  }
  function redraw() {
    NS.app.render();
  }

  /* ---------- actions ---------- */
  const A = NS.actions;
  A['ar-cols-go'] = () => {
    const s = S();
    const c = s.csv;
    if (!c) return;
    FIELDS.forEach(([f]) => {
      const el = document.getElementById('ar-col-' + f);
      if (el) c.map[f] = Number(el.value);
    });
    let items;
    try {
      items = RD().parseCsv(c.text, c.map).items;
    } catch (e) {
      c.err = msg(e);
      return redraw();
    }
    // A report row without the bank's trace number is looked for on the day its Date column gives (16-08 matches such an
    // item on its payment day).
    items.forEach((it) => {
      if (!it.originalTrace && !it.effective) it.effective = it.date;
    });
    s.csv = null;
    addItems(items, { name: c.name, size: c.size, sha256: c.sha256, format: 'csv' });
    NS.app.save(true);
    redraw();
  };
  A['ar-cols-cancel'] = () => {
    S().csv = null;
    redraw();
  };
  function applyAt(i, confirmed) {
    if (!canPay()) return U.toast(ADMIN_ONLY);
    const s = S();
    const p = proposals()[i];
    if (!p) return;
    let out;
    try {
      out = M().apply(W(), p, { by: actor(), at: nowIso(), confirmed: !!confirmed });
    } catch (e) {
      return U.toast(msg(e));
    }
    const u = s.uploads.find((x) => i >= x.from && i < x.from + x.n);
    if (u) {
      u.applied += 1;
      upRecordIfDone(u);
    }
    NS.app.save(true);
    redraw();
    const it = p.item || {};
    tell(out.notice, it.kind === 'noc' ? 'The bank change waits for an admin.' : `${it.code} applied.`);
  }
  A['ar-apply'] = (el) => applyAt(Number(el.getAttribute('data-i')), false);
  A['ar-confirm'] = (el) => {
    if (!canPay()) return U.toast(ADMIN_ONLY);
    const i = Number(el.getAttribute('data-i'));
    const p = proposals()[i];
    if (!p || p.state !== 'confirm') return;
    const it = p.item || {};
    const inv = invOf(p.target && (p.target.investorId || '')) || invOf(String(it.individualId || '').trim());
    const pay = paymentOf(p.target) || { words: '', cents: 0 };
    const req = p.target && p.target.type === 'request' ? (W().requests || []).find((q) => q.id === p.target.requestId) : null;
    const who = inv || (req ? invOf(req.investorId) : null);
    U.dialog(
      `${dlgHead('Confirm match', `${h(it.code)}: ${h(it.words)}`)}
      <div class="dlg-body">
        <p>One payment fits this return:</p>
        <p><strong>${h(who ? `${who.title} (${who.id})` : whoOf(it))} · ${h(pay.words)} · ${usdc(pay.cents)}</strong></p>
        <div class="cs-row cs-row-end"><button class="cs-btn" type="button" data-action="close-dialog">Cancel</button><button class="cs-btn cs-btn-primary" type="button" data-action="ar-confirm-go" data-i="${i}">Confirm</button></div>
      </div>`,
      'dlg-email'
    );
  };
  A['ar-confirm-go'] = (el) => {
    U.closeDialog();
    applyAt(Number(el.getAttribute('data-i')), true);
  };

  /* bank changes */
  A['ar-noc-ok'] = (el) => {
    if (!canPay()) return U.toast(ADMIN_ONLY);
    let out;
    try {
      out = M().confirmNoc(W(), el.getAttribute('data-id'), { by: actor(), at: nowIso() });
    } catch (e) {
      return U.toast(msg(e));
    }
    NS.app.save(true);
    redraw();
    tell(out.notice, 'Bank change applied. A pre-note checks the account before it is paid.');
  };
  function rejectDialog(id, err) {
    const inv = invOf(id);
    U.dialog(
      `${dlgHead('Reject the bank change', h(inv ? inv.title : id))}
      <div class="dlg-body">
        <label class="cs-field" for="ar-reject-why"><span>Why is this change not applied?</span><textarea id="ar-reject-why" rows="3" maxlength="300" required autofocus></textarea></label>
        ${err ? `<p class="cs-error">${h(err)}</p>` : ''}
        <div class="cs-row cs-row-end"><button class="cs-btn" type="button" data-action="close-dialog">Cancel</button><button class="cs-btn cs-btn-primary" type="button" data-action="ar-noc-no-go" data-id="${h(id)}">Reject</button></div>
      </div>`,
      'dlg-email'
    );
  }
  A['ar-noc-no'] = (el) => {
    if (!canPay()) return U.toast(ADMIN_ONLY);
    rejectDialog(el.getAttribute('data-id'), '');
  };
  A['ar-noc-no-go'] = (el) => {
    if (!canPay()) return U.toast(ADMIN_ONLY);
    const id = el.getAttribute('data-id');
    const why = String((document.getElementById('ar-reject-why') || {}).value || '').trim();
    if (!why) return rejectDialog(id, 'Enter the reason.');
    try {
      M().rejectNoc(W(), id, { by: actor(), why, at: nowIso() });
    } catch (e) {
      return rejectDialog(id, msg(e));
    }
    U.closeDialog();
    NS.app.save(true);
    redraw();
    U.toast('Bank change not applied.');
  };

  /* paying again by check or wire */
  function repayDialog(i, how, err, on) {
    const r = owedRows()[i];
    if (!r) return;
    U.dialog(
      `${dlgHead(how === 'wire' ? 'Paid by wire' : 'Pay by check', `${h(r.name || r.investorId)} · ${usdc(r.cents)}`)}
      <div class="dlg-body">
        <label class="cs-field" for="ar-repay-on"><span>Paid on</span><input id="ar-repay-on" type="date" value="${h(on || today())}" required></label>
        ${err ? `<p class="cs-error">${h(err)}</p>` : ''}
        <div class="cs-row cs-row-end"><button class="cs-btn" type="button" data-action="close-dialog">Cancel</button><button class="cs-btn cs-btn-primary" type="button" data-action="ar-repay-go" data-i="${i}" data-how="${how}">Record</button></div>
      </div>`,
      'dlg-email'
    );
  }
  A['ar-repay-check'] = (el) => (canPay() ? repayDialog(Number(el.getAttribute('data-i')), 'check', '') : U.toast(ADMIN_ONLY));
  A['ar-repay-wire'] = (el) => (canPay() ? repayDialog(Number(el.getAttribute('data-i')), 'wire', '') : U.toast(ADMIN_ONLY));
  A['ar-repay-go'] = (el) => {
    if (!canPay()) return U.toast(ADMIN_ONLY);
    const i = Number(el.getAttribute('data-i'));
    const how = el.getAttribute('data-how') === 'wire' ? 'wire' : 'check';
    const r = owedRows()[i];
    if (!r) return U.closeDialog();
    const on = String((document.getElementById('ar-repay-on') || {}).value || '');
    try {
      M().payAgain(W(), r.target, { how, on, by: actor(), at: nowIso() });
    } catch (e) {
      return repayDialog(i, how, msg(e), on);
    }
    U.closeDialog();
    NS.app.save(true);
    redraw();
    U.toast(`Paid again by ${how} on ${day(on)}.`);
  };

  /* paying again by a new ACH file */
  function buildRepay() {
    const t = T();
    const a = t.ach || {};
    const effective = NS.nacha.nextBankingDay(today(), 1);
    const rows = owedRows()
      .filter((r) => r.payable)
      .map((r) => ({ investor: invOf(r.investorId), cents: r.cents, target: r.target }))
      .filter((r) => r.investor);
    const fe = AR().fileEntries(W(), rows.map((r) => ({ investor: r.investor, cents: r.cents })), { today: today(), effective });
    if (!fe.entries.length) {
      U.toast('No returned payment can be paid by ACH yet.');
      return null;
    }
    const modifier = AR().modifierFor(W(), t, today());
    if (!modifier) {
      U.toast(ACH_MAX);
      return null;
    }
    const co = { name: a.companyName, id: a.companyId };
    const eff = NS.dates.parse(effective);
    const file = NS.nacha.build({
      origin: { destinationRouting: a.destinationRouting || a.odfiRouting, destinationName: a.destinationName || a.odfiName, immediateOrigin: a.immediateOrigin, originName: a.originName || t.legalName, odfiRouting: a.odfiRouting },
      company: co,
      entries: fe.entries,
      effectiveDate: effective,
      description: 'DISTRIB',
      descriptiveDate: eff.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' }).toUpperCase() + ' ' + String(eff.getUTCFullYear()).slice(2),
      modifier,
      balanced: !!a.balanced,
      offset: a.balanced ? a.offset : null
    });
    const slug = NS.nacha.clean(co.name || 'ACH').replace(/[^A-Z0-9]+/g, '_').replace(/^_|_$/g, '');
    file.filename = `${slug}_REPAY_${effective.replace(/-/g, '')}_${modifier}.ach`;
    file.modifier = modifier;
    file.company = co;
    file.effective = effective;
    // each entry of the file, by its trace, is the returned payment it pays again (in the file's order)
    const used = new Set();
    const paid = [];
    file.lines
      .filter((l) => l[0] === '6' && l.slice(39, 54).trim() !== 'OFFSET' && l.length === 94)
      .forEach((l) => {
        const id = l.slice(39, 54).trim();
        const cents = Number(l.slice(29, 39));
        const k = rows.findIndex((r, n) => !used.has(n) && r.investor.id === id && r.cents === cents);
        if (k < 0) return;
        used.add(k);
        paid.push({ trace: l.slice(79, 94), target: rows[k].target });
      });
    return { file, paid };
  }
  A['ar-repay-ach'] = () => {
    if (!canPay()) return U.toast(ADMIN_ONLY);
    const b = buildRepay();
    if (!b) return;
    S().repay = { file: b.file, paid: b.paid, record: null };
    redraw();
    const box = document.getElementById('ar-repay');
    if (box) box.scrollIntoView({ block: 'nearest' });
    U.toast(`${b.file.filename} generated`);
  };
  function releaseRepay(how) {
    if (!canPay()) return U.toast(ADMIN_ONLY);
    const r = S().repay;
    if (!r || !r.file) return;
    let f = r.file;
    if (f.checks.some((c) => !c.ok)) return U.toast(ACH_RED);
    if (!r.record) {
      const mod = AR().modifierFor(W(), T(), today());
      if (!mod) return U.toast(ACH_MAX);
      if (mod !== f.modifier || f.created.iso !== today()) {
        const b = buildRepay();
        if (!b) return;
        r.file = f = b.file;
        r.paid = b.paid;
        redraw();
        if (f.checks.some((c) => !c.ok)) return U.toast(ACH_RED);
      }
      const at = nowIso();
      const refs = {};
      r.paid.forEach((x) => (refs[x.trace] = x.target.type === 'request' ? x.target.requestId : x.target.runId));
      try {
        r.record = AR().recordFile(W(), f, { for: 'repay', runId: '', offeringId: '', effective: f.effective, how, by: actor(), at, again: null, tenant: T(), refs });
        r.paid.forEach((x) => M().payAgain(W(), x.target, { how: 'ach', on: f.effective, by: actor(), at, fileId: r.record.id }));
      } catch (e) {
        return U.toast(msg(e));
      }
      const n = r.paid.length;
      audit(how === 'copy' ? 'NACHA file copied' : 'NACHA file downloaded', `${f.filename}: ${n} entr${n === 1 ? 'y' : 'ies'} paying returned payments again, ${usdc(f.totals.credit)}, effective ${day(f.effective)}, file ID ${f.modifier}`, '', f.filename);
    }
    NS.app.save(true);
    if (how === 'copy') U.copy(f.text, document.getElementById('ar-repay-text'));
    else U.download(f.filename, f.text, { hostName: f.filename.replace(/\.ach$/i, '.txt') });
    redraw();
  }
  A['ar-repay-download'] = () => releaseRepay('download');
  A['ar-repay-copy'] = () => releaseRepay('copy');

  /* ---------- entering a return by hand ---------- */
  const NOC_FIELDS = { routing: 'Corrected routing number', account: 'Corrected account number', type: 'Corrected account type', holder: "Corrected account holder's name", id: 'Corrected ID number' };
  function paymentsOf(offeringId) {
    const runs = (W().runs || []).filter((r) => r && r.offeringId === offeringId && !r.cancelled && Array.isArray(r.lines)).map((r) => ({ v: 'run:' + r.id, label: `Distribution ${day(r.date)}`, ids: r.lines.map((l) => l.investorId) }));
    const reqs = (W().requests || []).filter((q) => q && q.type === 'redemption' && q.status === 'paid' && q.offeringId === offeringId).map((q) => ({ v: 'req:' + q.id, label: `Redemption ${q.id}`, ids: [q.investorId] }));
    return runs.concat(reqs);
  }
  function handState() {
    const s = S();
    if (!s.hand) {
      const d = ((NS.state.ui || {}).dist) || {};
      s.hand = { off: d.offeringId || ((W().offerings || [])[0] || {}).id || '', pay: '', inv: '', code: 'R03', date: today(), f: {} };
    }
    const x = s.hand;
    const pays = paymentsOf(x.off);
    if (!pays.some((p) => p.v === x.pay)) x.pay = pays.length ? pays[0].v : '';
    const ids = (pays.find((p) => p.v === x.pay) || { ids: [] }).ids;
    if (ids.indexOf(x.inv) < 0) x.inv = ids[0] || '';
    return { x, pays, ids };
  }
  function handDialog(err) {
    const { x, pays, ids } = handState();
    const R = RD();
    const opt = (v, label, on) => `<option value="${h(v)}"${on ? ' selected' : ''}>${h(label)}</option>`;
    const codes = Object.keys(R.RETURN_CODES).map((c) => opt(c, `${c}: ${R.RETURN_CODES[c].words}`, c === x.code)).concat(Object.keys(R.NOC_CODES).map((c) => opt(c, `${c}: ${R.NOC_CODES[c].words}`, c === x.code))).join('');
    const need = (R.NOC_CODES[x.code] && R.NOC_CODES[x.code].fields) || [];
    const fields = need
      .map((f) =>
        f === 'type'
          ? `<label class="cs-field" for="ar-h-type"><span>${NOC_FIELDS.type}</span><select id="ar-h-type">${opt('checking', 'Checking', x.f.type !== 'savings')}${opt('savings', 'Savings', x.f.type === 'savings')}</select></label>`
          : `<label class="cs-field" for="ar-h-${f}"><span>${NOC_FIELDS[f]}</span><input id="ar-h-${f}" type="text" value="${h(x.f[f] || '')}" autocomplete="off" spellcheck="false"></label>`
      )
      .join('');
    U.dialog(
      `${dlgHead('Enter a return by hand')}
      <div class="dlg-body">
        <div class="cs-grid">
          <label class="cs-field" for="ar-h-off"><span>Offering</span><select id="ar-h-off">${(W().offerings || []).map((o) => opt(o.id, o.name, o.id === x.off)).join('')}</select></label>
          <label class="cs-field" for="ar-h-pay"><span>Payment</span><select id="ar-h-pay">${pays.map((p) => opt(p.v, p.label, p.v === x.pay)).join('')}</select></label>
          <label class="cs-field" for="ar-h-inv"><span>Investor</span><select id="ar-h-inv">${ids.map((id) => opt(id, `${(invOf(id) || {}).title || id} (${id})`, id === x.inv)).join('')}</select></label>
          <label class="cs-field" for="ar-h-code"><span>Code</span><select id="ar-h-code">${codes}</select></label>
          <label class="cs-field" for="ar-h-date"><span>Date</span><input id="ar-h-date" type="date" value="${h(x.date)}"></label>
          ${fields}
        </div>
        ${err ? `<p class="cs-error">${h(err)}</p>` : ''}
        <div class="cs-row cs-row-end"><button class="cs-btn" type="button" data-action="close-dialog">Cancel</button><button class="cs-btn cs-btn-primary" type="button" data-action="ar-hand-go">Add</button></div>
      </div>`,
      'dlg-email'
    );
    bindHand();
  }
  /** Read the dialog's fields into the kept state. */
  function readHand() {
    const x = S().hand;
    const v = (id) => {
      const el = document.getElementById(id);
      return el ? el.value : undefined;
    };
    ['off', 'pay', 'inv', 'code', 'date'].forEach((k) => {
      const val = v('ar-h-' + k);
      if (val !== undefined) x[k] = val;
    });
    Object.keys(NOC_FIELDS).forEach((f) => {
      const val = v('ar-h-' + f);
      if (val !== undefined) x.f[f] = val;
    });
    return x;
  }
  function bindHand() {
    ['ar-h-off', 'ar-h-pay', 'ar-h-code'].forEach((id) => {
      const el = document.getElementById(id);
      if (el)
        el.onchange = () => {
          readHand();
          handDialog('');
        };
    });
  }
  A['ar-hand'] = (el) => {
    const s = S();
    s.hand = null;
    const inv = el && el.getAttribute ? el.getAttribute('data-inv') : '';
    const code = el && el.getAttribute ? el.getAttribute('data-code') : '';
    const { x } = handState();
    if (code && (RD().RETURN_CODES[code] || RD().NOC_CODES[code])) x.code = code;
    if (inv) {
      // the item's investor: their newest payment in the offering holding them
      const off = (W().offerings || []).find((o) => paymentsOf(o.id).some((p) => p.ids.indexOf(inv) >= 0));
      if (off) {
        x.off = off.id;
        const p = paymentsOf(off.id).filter((q) => q.ids.indexOf(inv) >= 0);
        if (p.length) x.pay = p[0].v;
        x.inv = inv;
      }
    }
    handDialog('');
  };
  /** The corrected data of a change, as the bank writes it (achreturns.js corrected() reads it). */
  function correctedText(code, f) {
    const tx = f.type === 'savings' ? '32' : '22';
    const acct = String(f.account || '').trim();
    const rt = String(f.routing || '').trim();
    if (code === 'C01') return acct;
    if (code === 'C02') return rt;
    if (code === 'C03') return `${rt} ${acct}`;
    if (code === 'C04') return String(f.holder || '').trim();
    if (code === 'C05') return tx;
    if (code === 'C06') return `${acct} ${tx}`;
    if (code === 'C07') return `${rt.padEnd(9, ' ')}${acct} ${tx}`;
    if (code === 'C09') return String(f.id || '').trim();
    return '';
  }
  A['ar-hand-go'] = () => {
    const x = readHand();
    const R = RD();
    const noc = !!R.NOC_CODES[x.code];
    const [kind, ref] = String(x.pay || '').split(/:(.*)/);
    let cents = 0;
    if (!noc && kind === 'run') {
      const l = ((runOf(ref) || {}).lines || []).find((y) => y.investorId === x.inv);
      cents = l ? l.netCents : 0;
    } else if (!noc && kind === 'req') cents = ((W().requests || []).find((q) => q.id === ref) || {}).paidCents || 0;
    if (!x.pay) return handDialog('Choose the payment first.');
    let it;
    try {
      it = R.byHand({ code: x.code, date: x.date, investorId: x.inv, cents, runId: kind === 'run' ? ref : null, requestId: kind === 'req' ? ref : null, corrected: noc ? correctedText(x.code, x.f) : undefined, name: (invOf(x.inv) || {}).title || '' });
    } catch (e) {
      return handDialog(msg(e));
    }
    U.closeDialog();
    S().hand = null;
    addItems([it], null);
    redraw();
  };

  /* ---------- telling the investor (C-16) ---------- */
  function mailServer(ws) {
    try {
      return !!(NS.integrations && NS.integrations.serverUrl && NS.integrations.serverUrl(ws));
    } catch (e) {
      return false;
    }
  }
  const PORTAL = 'The investor sees a notice in the portal.';
  /** After a notice is written: one hand-off to phase 13's dispatch when it is there; the toast never claims an email it did not send. */
  function tell(n, lead) {
    const D = NS.emails && NS.emails.dispatch;
    if (!n) return U.toast(lead);
    if (typeof D !== 'function') return U.toast(`${lead} ${PORTAL}`);
    const ws = W();
    const inv = invOf((n.recipients || [])[0]);
    if (!inv) return U.toast(`${lead} ${PORTAL}`);
    const connected = mailServer(ws);
    // the hand-off gets the notice's words and the investor's name, address and email choices: never an account
    const data = { subject: n.subject, body: n.body, investor: { title: inv.title, contact: inv.contact } };
    const item = { investorId: inv.id, inv: { id: inv.id, emailPrefs: inv.emailPrefs || {} }, to: { name: inv.contact || inv.title, email: inv.email || '' }, subject: n.subject, body: n.body, data };
    let call;
    try {
      call = Promise.resolve(D({ ws, kind: 'notice', variant: 'custom', items: [item], connected, api: (m, p, b) => NS.integrations.api(ws, m, p, b) }));
    } catch (e) {
      call = Promise.reject(e);
    }
    call.then(
      (out) => {
        NS.app.save(true);
        const said = out && out.counts && NS.emails && NS.emails.summary ? NS.emails.summary(out.counts, connected) : '';
        U.toast(`${lead} ${said || PORTAL}`);
      },
      () => U.toast(`${lead} ${PORTAL}`)
    );
  }

  function after() {
    const inp = document.getElementById('ar-file');
    if (inp) {
      inp.onchange = () => {
        const f = inp.files && inp.files[0];
        if (f) readFile(f);
      };
    }
  }

  NS.achUI = { blocks, after };
})(window.CVPortal);
