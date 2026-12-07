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
 * a new ACH file recorded like any other.
 *
 * Privacy (C-10): an uploaded file is kept as its name, size and SHA-256 only (NS.achMatch.uploadRecord); every
 * sentence names an account by its last four digits; only the repay file's own records (#ar-repay-text) show a full
 * number, to a person who may release payments.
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
  const AR = () => NS.achRecord;
  const M = () => NS.achMatch;
  const RD = () => NS.achReturns;
  const today = () => NS.dates.today();
  const actor = () => NS.app.actor();
  const canPay = () => !!(AR() && AR().canPay());
  const ADMIN_ONLY = 'Only an admin can do this.';
  const day = (iso) => (iso ? U.date(iso) : '');
  const panel = (title, body) => (NS.consoleKit && NS.consoleKit.panel ? NS.consoleKit.panel(title, body) : `<section class="cs-panel"><div class="cs-panel-head"><h2>${title}</h2></div>${body}</section>`);
  const audit = (action, detail, fund, record) => NS.audit && NS.audit.log(W(), { action, detail, fund: fund || '', record: record || '' });
  const invOf = (id) => (W().investors || []).find((i) => i.id === id) || null;
  const msg = (e) => String((e && e.message) || e);

  /* ---------- what the block holds between draws (never stored: the records are) ---------- */
  let st = null;
  function S() {
    if (!st || st.ws !== W()) st = { ws: W(), items: [], uploads: [], error: '' };
    return st;
  }

  /* ---------- the items ---------- */
  /** The payment a target names, in words: 'distribution <date>', 'redemption <id>' or 'pre-note'. */
  function paymentWords(t) {
    if (!t) return '';
    if (t.type === 'line') {
      const r = (W().runs || []).find((x) => x.id === t.runId);
      return r ? `distribution ${day(r.date)}` : '';
    }
    if (t.type === 'request') return `redemption ${t.requestId}`;
    if (t.type === 'prenote') return 'pre-note';
    return '';
  }
  function itemHTML(p, i) {
    const it = p.item || {};
    const inv = invOf(String(it.individualId || '').trim());
    const who = inv ? `${inv.title} (${inv.id})` : `${it.name || 'Unknown investor'} (${it.individualId || 'no ID'})`;
    const parts = [h(who)];
    const what = paymentWords(p.target);
    if (what) parts.push(h(what));
    if (it.kind !== 'noc') parts.push(usdc(it.cents || 0));
    parts.push(`${h(it.code)}: ${h(it.words)}`);
    const pay = canPay();
    const off = pay ? '' : ' disabled';
    const hint = pay ? '' : `<span class="cs-hint">${ADMIN_ONLY}</span>`;
    let tail = '';
    if (p.state === 'match') tail = `<span class="cs-hint">Matched by trace number.</span><div class="cs-row"><button class="cs-btn cs-btn-small" type="button" data-action="ar-apply" data-i="${i}"${off}>Apply</button>${hint}</div>`;
    else if (p.state === 'done') tail = '<span class="cs-hint">Already applied</span>';
    else if (p.state === 'ignored') tail = `<span class="cs-hint">${h(p.why)}</span>`;
    else tail = `<span class="cs-error">${h(p.why)}</span>`;
    return `<li data-key="${h(p.key)}"><span>${parts.join(' · ')}</span>${tail}</li>`;
  }
  const proposals = () => M().propose(W(), S().items, { today: today() });

  /* ---------- the block ---------- */
  function owedHTML() {
    const rows = M().owed(W(), { today: today() });
    if (!rows.length) return '<p class="cs-muted">Nothing is owed again.</p>';
    return `<ul class="cs-list" id="ar-owed">${rows
      .map((r) => `<li><span>${h(r.name || r.investorId)} · ${usdc(r.cents)} · returned ${day(r.date)} (${h(r.code)}) · ${h(r.payable ? 'Ready to pay again' : r.reason)}</span></li>`)
      .join('')}</ul>`;
  }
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
      ${s.error ? `<p class="cs-error" id="ar-error" role="alert">${h(s.error)}</p>` : '<p id="ar-error" hidden></p>'}
      ${props.length ? `<ul class="cs-list" id="ar-items">${props.map(itemHTML).join('')}</ul>` : ''}
      <h3>Owed again</h3>
      ${owedHTML()}`
    )}</div>`;
  }

  /* ---------- reading a file ---------- */
  function upRecordIfDone(u) {
    if (!u || u.recorded) return;
    const props = proposals();
    const mine = props.slice(u.from, u.from + u.n);
    if (mine.some((p) => p.state === 'match' || p.state === 'confirm')) return;
    u.recorded = true;
    const applied = u.applied;
    M().uploadRecord(W(), { name: u.name, size: u.size, sha256: u.sha256, kind: u.format, items: u.n, applied, by: actor(), at: new Date().toISOString() });
    audit('Returns file read', `${u.name}: ${u.size} bytes, ${u.n} item${u.n === 1 ? '' : 's'}, ${applied} applied`, '', u.name);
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
    let bytes;
    try {
      bytes = new Uint8Array(await file.arrayBuffer());
    } catch (e) {
      s.error = 'This file could not be read.';
      return redraw();
    }
    const R = RD();
    const kind = R.detect(bytes);
    const u = { name: String(file.name || '').split(/[\\/]/).pop(), size: bytes.length, sha256: NS.audit.sha256(bytes), format: kind === 'csv' ? 'csv' : 'nacha' };
    try {
      if (kind === 'csv') throw new Error('Choose which column holds the amount first.');
      const out = R.parse(bytes);
      addItems(out.items, u);
    } catch (e) {
      s.error = msg(e);
    }
    NS.app.save(true);
    redraw();
  }
  function redraw() {
    NS.app.render();
  }

  /* ---------- actions ---------- */
  const A = NS.actions;
  function applyAt(i, confirmed) {
    if (!canPay()) return U.toast(ADMIN_ONLY);
    const s = S();
    const p = proposals()[i];
    if (!p) return;
    let out;
    try {
      out = M().apply(W(), p, { by: actor(), at: new Date().toISOString(), confirmed: !!confirmed });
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
    const data = { subject: n.subject, body: n.body, investor: { title: inv.title, contact: inv.contact } };
    const item = { investorId: inv.id, inv, to: { name: inv.contact || inv.title, email: inv.email || '' }, subject: n.subject, body: n.body, data };
    let call;
    try {
      call = Promise.resolve(D({ ws, kind: 'notice', variant: 'custom', items: [item], connected, api: (m, p, b) => NS.integrations.api(ws, m, p, b) }));
    } catch (e) {
      call = Promise.reject(e);
    }
    call.then(
      (out) => {
        NS.app.save(true);
        const said = out && out.counts && NS.emails.summary ? NS.emails.summary(out.counts, connected) : '';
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
