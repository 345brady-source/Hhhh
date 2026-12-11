/*
 * The Messages pages of the self-serve edition (plan 14-04, D-01): the console's Messages page under Operate and the
 * investor's Messages page in the portal, over NS.inbox (inbox.js). Loaded by inbox.js after the page (its PARTS).
 *
 * Every write goes through NS.inbox and is saved with NS.app.save(true). Message bodies and file names are drawn as text
 * only.
 *
 * Plan 14-09 (MS-07, C-06; 15-CONTEXT C-15): on a page the integration server serves, with a team person signed in, the
 * console sends every message through POST /v1/inbox/messages first and records it only once the server stored it; a
 * 60-second timer of its own (and opening the page) merges the investors' replies, read times and notice statuses from
 * GET /v1/inbox/updates into the workspace's record once each. An investor signed in to the portal on their own device
 * reads and writes through /v1/my-inbox, kept in memory only (never in browser storage). In the preview nothing here
 * calls a server: a firm message's notice is the phase 13 email rendered for the investor, marked simulated. No screen offers editing or deleting a sent message: 'Correct' sends a new message
 * linked to the original. The page's own state is S().ui.msg and is never saved in the workspace.
 */
(function (NS) {
  'use strict';
  if (!NS || !NS.EDITION || !NS.EDITION.diy || !NS.inbox) return;

  const I = NS.inbox;
  const U = NS.ui;
  const h = U.h;
  const S = () => NS.state;
  const W = () => NS.state.ws;
  const CK = () => NS.consoleKit;
  const PK = () => NS.portalKit;

  const NO_SERVER = 'Messages are kept in this browser only. With your server connected they are kept there and reach investors on their own devices.';
  const HEAD_LINE = 'Write to investors one by one or all at once. Messages cannot be changed or deleted; they are kept for the record.';
  const HELD = 'This browser is not keeping files. Connect your server or try a smaller file.';
  const MB = 1048576;
  const ACCEPT = { party: '.pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg', firm: '.pdf,.png,.jpg,.jpeg,.xlsx,.csv,.docx,application/pdf,image/png,image/jpeg,text/csv' };
  const MIME = { pdf: 'application/pdf', png: 'image/png', jpeg: 'image/jpeg', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', csv: 'text/csv' };
  // Bytes of message attachments this page holds in memory because the file store refused (LIMITS.held caps them).
  let heldBytes = 0;

  /* ---------- state ---------- */
  /** The page's state for the side on screen; a fresh one when the side or the investor viewed changes. */
  function ui(side) {
    const viewer = side === 'party' ? (PK().viewer() || {}).id || '' : '';
    let m = S().ui.msg;
    if (!m || m.side !== side || m.viewer !== viewer) {
      m = S().ui.msg = { side, viewer, threadId: '', bcId: '', filter: 'all', draft: '', attach: [], broadcast: null, picker: null, compose: null, error: '', warn: '', correcting: '', q: '' };
    }
    return m;
  }
  const serverOn = (ws) => !!(NS.invitations && typeof NS.invitations.serverOn === 'function' && NS.invitations.serverOn(ws));

  /* ---------- plan 14-09: the server ---------- */
  const UNREACHED = 'Not sent: the server could not be reached. Try again.';
  const MISMATCH = 'This file does not match its record.';
  /** A page the server serves with a person signed in (phase 15's session). */
  const served = () => !!(NS.session && NS.session.on && typeof NS.session.workspaceId === 'function' && NS.session.workspaceId());
  /** The investor signed in to the portal on their own device. A preview (preview19.js) is the sponsor's session shown as
   * an investor: it reads the workspace copy, as the browser preview does, and never asks the investor-only /v1/my-inbox. */
  const mineOn = () => served() && S().role === 'investor' && !(NS.preview19 && NS.preview19.active && NS.preview19.active());
  /** The console connected: a team person signed in on a served page. */
  const firmOn = (ws) => served() && S().role !== 'investor' && serverOn(ws);
  const api = (method, path, body, opts) => NS.session.api(method, path, body, opts);
  const BG = { background: true }; // the minute-by-minute check: not the person's activity (session.js, plan 15-16)
  /** The role may write (phase 15's 'operate'); the preview's roles and the managed edition's are checked the same way. */
  const canWrite = () => !NS.roles || S().role === 'investor' || NS.roles.allows(S().role, 'operate');
  const sendError = (e) => (e && e.status === 0 ? UNREACHED : String((e && e.message) || e));
  function b64(u8) {
    let out = '';
    for (let i = 0; i < u8.length; i += 0x8000) out += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
    return btoa(out);
  }
  const clientId = () => `c-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
  /** A file's bytes from the server (same origin, the session cookie). */
  async function bytesFrom(path) {
    let res;
    try {
      res = await fetch(location.origin + path, { credentials: 'same-origin' });
    } catch (e) {
      throw Object.assign(new Error('The server could not be reached. Try again.'), { status: 0 });
    }
    if (!res.ok) throw Object.assign(new Error('This file could not be opened.'), { status: res.status });
    return new Uint8Array(await res.arrayBuffer());
  }
  /** The firm as the server keeps it for notices: its name, where replies are announced, its support address. */
  function firmBody(ws) {
    const t = ws.tenant;
    const me = NS.session && typeof NS.session.person === 'function' ? NS.session.person() : null;
    const support = (t.support && t.support.email) || '';
    return { name: t.name, notifyEmail: (me && me.email) || support, supportEmail: support };
  }
  /** One recipient as the server takes it: the investor, their address and the offerings they hold. */
  function recipient(ws, inv, offeringId) {
    const offs = [];
    (inv.positions || []).forEach((p) => {
      const o = offeringOf(ws, p.offeringId);
      if (o && !offs.some((x) => x.id === o.id)) offs.push({ id: o.id, name: o.name });
    });
    return { party: { kind: 'investor', id: inv.id }, name: inv.title, email: inv.email || '', offeringId: offeringId || '', offerings: offs };
  }
  const NOTICE_WORDS = {
    sent: 'Email notice sent',
    outbox: 'Email notice saved in the server outbox (no SMTP settings yet)',
    held: 'Email notice held: the sending domain is not ready',
    failed: 'Email notice not sent',
    suppressed: 'Email notice not sent: this address does not take email',
    off: 'No email notice: the investor turned them off',
    coalesced: 'No email notice: an earlier one is still unread',
    none: 'No email notice: no email address',
    unknown: 'Email notice: status not known',
    simulated: 'Email notice simulated in this demo'
  };

  /* ---------- plan 14-09: the investor's own device (GET /v1/my-inbox, in memory only) ---------- */
  const mine = { data: null, loading: null, ws: null, files: {}, reading: {} };
  /** The answer of GET /v1/my-inbox shaped as a workspace's inbox, so the same screens draw it. */
  function mineWs() {
    const real = W();
    const d = mine.data || { threads: [], messages: [], offerings: [], prefs: { notices: true } };
    if (mine.ws && mine.ws.src === d && mine.ws.tenant === real.tenant) return mine.ws;
    const offerings = (real.offerings || []).slice();
    (d.offerings || []).forEach((o) => {
      if (o && o.id && !offerings.some((x) => x.id === o.id)) offerings.push({ id: o.id, name: o.name });
    });
    const inbox = {
      v: 1,
      threads: (d.threads || []).map((t) => ({ id: t.id, party: t.party, offeringId: t.offeringId || '', roomId: t.roomId || '', createdAt: t.createdAt })),
      messages: (d.messages || []).map((m) => ({ id: m.id, seq: m.seq, threadId: m.threadId, from: m.from, author: m.author, at: m.at, body: m.body, attachments: (m.attachments || []).map((a) => ({ id: a.id, name: a.name, type: a.kind, size: a.size, sha256: a.sha256 })), broadcastId: m.broadcastId || '', correctionOf: m.correctionOf || '', readAt: m.readAt || '', notice: null, serverId: m.id }))
    };
    mine.ws = { src: d, tenant: real.tenant, offerings, investors: real.investors, inbox };
    return mine.ws;
  }
  /** The record a side reads: the investor's in-memory answer on their own device, else the workspace. */
  const DW = (side) => (side === 'party' && mineOn() ? mineWs() : W());
  const quiet = () => {
    const a = document.activeElement;
    const dlg = document.getElementById('dlg');
    return !(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) && !(dlg && dlg.open);
  };
  /** GET /v1/my-inbox into memory; the page drawn again when it changed and nothing is being typed. */
  function refreshMine(force, bg) {
    if (!mineOn()) return Promise.resolve();
    if (mine.loading) return mine.loading;
    const was = JSON.stringify(mine.data);
    mine.loading = api('GET', '/v1/my-inbox', undefined, bg ? BG : undefined)
      .then(
        (d) => {
          mine.data = d || null;
        },
        () => {
          /* the next refresh tries again */
        }
      )
      .then(() => {
        mine.loading = null;
        if ((force || JSON.stringify(mine.data) !== was) && S().route === 'messages' && (force || quiet())) NS.app.render();
      });
    return mine.loading;
  }

  /* ---------- words ---------- */
  function longWhen(iso) {
    const d = new Date(iso);
    if (isNaN(d)) return '';
    return d.toLocaleString('en-US', { month: 'long', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  }
  function shortWhen(iso) {
    const d = new Date(iso);
    if (isNaN(d)) return '';
    return d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  }
  const offeringOf = (ws, id) => (ws.offerings || []).find((o) => o.id === id) || null;
  const offeringShort = (ws, id) => {
    const o = offeringOf(ws, id);
    return o ? o.shortName || o.name : 'General';
  };
  /** An investor's title; a prospect's name from ws.rooms with ' (prospect)'. */
  function partyName(ws, party) {
    if (!party) return '';
    if (party.kind === 'investor') {
      const inv = (ws.investors || []).find((i) => i.id === party.id);
      return inv ? inv.title : party.id;
    }
    for (const r of ws.rooms || []) {
      const p = (r.prospects || []).find((x) => x.id === party.id);
      if (p) return `${p.name} (prospect)`;
    }
    return party.id;
  }
  function sizeText(n) {
    if (n < 1024) return `${n} bytes`;
    if (n < MB) return `${Math.round(n / 1024)} KB`;
    return `${(n / MB).toFixed(1)} MB`;
  }
  function filesHTML(m) {
    if (!m.attachments || !m.attachments.length) return '';
    return `<ul class="msg-files">${m.attachments
      .map((a) => `<li><button class="msg-file" type="button" data-action="msg-file" data-mid="${h(m.id)}" data-aid="${h(a.id)}" data-kind="${h(a.type)}"><span class="msg-file-name">${h(a.name)}</span> <span class="msg-file-size">${h(sizeText(a.size))}</span></button></li>`)
      .join('')}</ul>`;
  }
  const textHTML = (s) => `<div class="msg-body">${h(String(s == null ? '' : s))}</div>`;

  /* ---------- the thread ---------- */
  function itemHTML(ws, m, side, all) {
    const mine = (side === 'firm' && m.from === 'firm') || (side === 'party' && m.from === 'party');
    const fixes = all.filter((x) => x.correctionOf === m.id);
    const read = mine && m.readAt ? `<p class="msg-read">${side === 'firm' ? `Read ${h(longWhen(m.readAt))}` : 'Read'}</p>` : '';
    const notice = mine && side === 'firm' && m.notice && firmOn(ws) && NOTICE_WORDS[m.notice.status] ? `<p class="msg-notice">${h(NOTICE_WORDS[m.notice.status])}</p>` : '';
    return `<li class="msg-item${mine ? ' is-mine' : ''}" data-from="${h(m.from)}" data-id="${h(m.id)}">
      <p class="msg-meta"><strong>${h(m.author)}</strong> <time datetime="${h(m.at)}">${h(shortWhen(m.at))}</time></p>
      ${textHTML(m.body)}
      ${filesHTML(m)}
      ${fixes.map((c) => `<div class="msg-fix"><p class="msg-fix-label">Correction:</p>${textHTML(c.body)}${filesHTML(c)}<p class="msg-meta"><time datetime="${h(c.at)}">${h(shortWhen(c.at))}</time>${mine && c.readAt && side === 'firm' ? ` · Read ${h(longWhen(c.readAt))}` : mine && c.readAt ? ' · Read' : ''}</p></div>`).join('')}
      ${read}
      ${notice}
      ${side === 'firm' && m.from === 'firm' && canWrite() ? `<p class="msg-item-acts"><button class="cs-btn cs-btn-small" type="button" data-action="msg-correct" data-id="${h(m.id)}">Correct</button></p>` : ''}
    </li>`;
  }
  /** The open thread (or the pair about to be written to): its messages oldest first, then the composer. */
  function threadHTML(ws, st, side) {
    let t = st.threadId ? I.ensure(ws).threads.find((x) => x.id === st.threadId) || null : null;
    if (t && side === 'party' && t.party.id !== st.viewer) t = null;
    const party = t ? t.party : st.compose ? { kind: 'investor', id: st.compose.investorId } : null;
    const offeringId = t ? t.offeringId : st.compose ? st.compose.offeringId : '';
    if (!party || (side === 'party' && !t && party.id !== st.viewer)) return '';
    const all = t ? I.messagesOf(ws, t.id) : [];
    const shown = all.filter((m) => !m.correctionOf);
    const name = side === 'firm' ? partyName(ws, party) : ws.tenant.name;
    return `<section class="msg-thread" aria-label="Conversation">
      <div class="msg-thread-head">${backHTML(side)}<div><h2>${h(name)}</h2><p>${h(offeringShort(ws, offeringId))}</p></div></div>
      ${shown.length ? `<ol class="msg-items">${shown.map((m) => itemHTML(ws, m, side, all)).join('')}</ol>` : '<p class="msg-empty">No messages yet.</p>'}
      ${side === 'firm' ? mailLineHTML() : ''}
      ${composerHTML(st, side)}
    </section>`;
  }
  function backHTML(side) {
    return `<button class="${side === 'firm' ? 'cs-btn cs-btn-small' : 'btn btn-small'} msg-back" type="button" data-action="msg-back">All messages</button>`;
  }
  function composerHTML(st, side, sendAction, sendLabel) {
    if (!canWrite()) return `<p class="msg-note msg-refused">${h(NS.roles.REFUSALS.operate)}</p>`;
    const btn = side === 'firm' ? 'cs-btn' : 'btn';
    const n = (st.draft || '').length;
    const fixing = st.correcting ? I.ensure(DW(side)).messages.find((m) => m.id === st.correcting) : null;
    const attached = (st.attach || []).length
      ? `<ul class="msg-attached">${st.attach.map((a, i) => `<li><span class="msg-file-name">${h(a.name)}</span> <span class="msg-file-size">${h(sizeText(a.size))}</span> <button class="${btn} ${btn}-small" type="button" data-action="msg-unattach" data-i="${i}" aria-label="Take ${h(a.name)} off">Take off</button></li>`).join('')}</ul>`
      : '';
    const warn = st.warn
      ? `<div class="msg-warn" role="alert"><p>${h(st.warn)}</p><p class="msg-warn-acts"><button class="${btn} ${btn}-primary" type="button" data-action="msg-anyway">Send anyway</button><button class="${btn}" type="button" data-action="msg-edit">Edit message</button></p></div>`
      : '';
    return `<div class="msg-compose">
      ${fixing ? `<p class="msg-fixing">Correction to the message of ${h(shortWhen(fixing.at))} <button class="${btn} ${btn}-small" type="button" data-action="msg-correct-cancel">Cancel correction</button></p>` : ''}
      <label class="msg-label" for="msg-body">${fixing ? 'Correction' : 'Message'}</label>
      <textarea id="msg-body" rows="4" maxlength="${I.LIMITS.body}" data-input="msg-draft">${h(st.draft || '')}</textarea>
      ${attached}
      <div class="msg-compose-foot"><span class="msg-counter" id="msg-count">${n.toLocaleString('en-US')} / 4,000</span><span class="msg-compose-btns"><label class="${btn} msg-attach-btn" for="msg-files">Attach files</label><input type="file" id="msg-files" class="msg-file-input" multiple accept="${ACCEPT[side]}" data-change="msg-attach"><button class="${btn} ${btn}-primary" type="button" data-action="${sendAction || 'msg-send'}">${sendLabel || 'Send'}</button></span></div>
      ${st.error ? `<p class="msg-error" role="alert">${h(st.error)}</p>` : ''}
      ${warn}
    </div>`;
  }

  /* ---------- the list ---------- */
  function unreadIn(ws, t, side) {
    const other = side === 'firm' ? 'party' : 'firm';
    return I.messagesOf(ws, t.id).filter((m) => m.from === other && !m.readAt).length;
  }
  function rowHTML(ws, t, st, side) {
    const ms = I.messagesOf(ws, t.id);
    const last = ms[ms.length - 1];
    const n = unreadIn(ws, t, side);
    const who = side === 'firm' ? partyName(ws, t.party) : ws.tenant.name;
    return `<li><button class="msg-row${st.threadId === t.id ? ' is-on' : ''}${n ? ' is-unread' : ''}" type="button" data-action="msg-open" data-id="${h(t.id)}"${st.threadId === t.id ? ' aria-current="true"' : ''}>
      <span class="msg-row-top"><strong>${h(who)}</strong>${last ? `<time datetime="${h(last.at)}">${h(shortWhen(last.at))}</time>` : ''}</span>
      <span class="msg-row-sub">${h(offeringShort(ws, t.offeringId))}${n ? ` <span class="msg-new-mark">${n} new</span>` : ''}</span>
    </button></li>`;
  }
  /** A broadcast's row: shown once, with how many of its recipients read it. */
  function bcRowHTML(ws, b, st) {
    const r = I.readBy(ws, b.id);
    const aud = b.offeringId ? `Investors in ${offeringShort(ws, b.offeringId)}` : `${r.total} investors`;
    return `<li><button class="msg-row${st.bcId === b.id ? ' is-on' : ''}" type="button" data-action="msg-open-bc" data-bc="${h(b.id)}"${st.bcId === b.id ? ' aria-current="true"' : ''}>
      <span class="msg-row-top"><strong>Broadcast · Read by ${r.read} of ${r.total}</strong><time datetime="${h(b.first.at)}">${h(shortWhen(b.first.at))}</time></span>
      <span class="msg-row-sub">${h(aud)}</span>
    </button></li>`;
  }
  function listHTML(ws, st, side, threads) {
    const unread = threads.filter((t) => unreadIn(ws, t, side));
    const shown = st.filter === 'unread' ? unread : threads;
    if (side === 'firm') {
      const rows = firmRows(ws);
      const list = st.filter === 'unread' ? rows.filter((r) => r.t && unreadIn(ws, r.t, side)) : rows;
      const tabs = `<div class="cs-tabs msg-tabs" role="group" aria-label="Filter"><button type="button" class="cs-tab" data-action="msg-filter" data-f="all" aria-pressed="${st.filter !== 'unread'}">All (${rows.length})</button><button type="button" class="cs-tab" data-action="msg-filter" data-f="unread" aria-pressed="${st.filter === 'unread'}">Unread (${unread.length})</button></div>`;
      return `<div class="msg-list">${tabs}${list.length ? `<ul class="msg-rows">${list.map((r) => (r.t ? rowHTML(ws, r.t, st, side) : bcRowHTML(ws, r.b, st))).join('')}</ul>` : `<p class="msg-empty">${st.filter === 'unread' ? 'No unread messages.' : 'No messages yet.'}</p>`}</div>`;
    }
    const tabs = side === 'firm' ? `<div class="cs-tabs msg-tabs" role="group" aria-label="Filter"><button type="button" class="cs-tab" data-action="msg-filter" data-f="all" aria-pressed="${st.filter !== 'unread'}">All (${threads.length})</button><button type="button" class="cs-tab" data-action="msg-filter" data-f="unread" aria-pressed="${st.filter === 'unread'}">Unread (${unread.length})</button></div>` : '';
    return `<div class="msg-list">${tabs}${shown.length ? `<ul class="msg-rows">${shown.map((t) => rowHTML(ws, t, st, side)).join('')}</ul>` : `<p class="msg-empty">${st.filter === 'unread' && side === 'firm' ? 'No unread messages.' : 'No messages yet.'}</p>`}</div>`;
  }

  /* ---------- New message ---------- */
  function holdersOf(ws) {
    return (ws.investors || []).slice().sort((a, b) => a.title.localeCompare(b.title));
  }
  function pickListHTML(ws, st) {
    const q = String(st.q || '').trim().toLowerCase();
    const rows = holdersOf(ws)
      .filter((inv) => !q || [inv.title, inv.contact, inv.id, inv.email].join(' ').toLowerCase().indexOf(q) >= 0)
      .slice(0, 40)
      .map((inv) => `<li><button class="msg-pick" type="button" data-action="msg-pick" data-id="${h(inv.id)}"><strong>${h(inv.title)}</strong><span>${h(inv.id)}</span></button></li>`)
      .join('');
    return rows ? `<ul class="msg-picks">${rows}</ul>` : '<p class="msg-empty">No investors match.</p>';
  }
  function aboutHTML(ws, inv, side) {
    const offs = (inv.positions || []).map((p) => p.offeringId).filter((id, i, a) => a.indexOf(id) === i && offeringOf(ws, id));
    const btn = side === 'firm' ? 'cs-btn' : 'btn';
    return `<label class="msg-label" for="msg-about">About</label>
      <select id="msg-about" class="msg-select"><option value="">General</option>${offs.map((id) => `<option value="${h(id)}">${h(offeringOf(ws, id).name)}</option>`).join('')}</select>
      <div class="msg-compose-foot"><button class="${btn} ${btn}-primary" type="button" data-action="msg-start">Open conversation</button></div>`;
  }
  function newHTML(ws, st, side) {
    const c = st.compose;
    const inv = c && c.investorId ? (ws.investors || []).find((i) => i.id === c.investorId) : null;
    let inner;
    if (side === 'firm' && !inv) {
      inner = `<label class="msg-label" for="msg-q">Investor</label>
        <input type="search" id="msg-q" class="msg-search" placeholder="Search by name, account or email" value="${h(st.q || '')}" data-input="msg-q" autocomplete="off">
        <div id="msg-pick-list">${pickListHTML(ws, st)}</div>`;
    } else inner = `${side === 'firm' ? `<p class="msg-chosen"><strong>${h(inv.title)}</strong> <button class="cs-btn cs-btn-small" type="button" data-action="msg-unpick">Change</button></p>` : ''}${aboutHTML(ws, inv, side)}`;
    return `<section class="msg-new" aria-label="New message"><div class="msg-thread-head">${backHTML(side)}<div><h2>New message</h2></div></div>${inner}</section>`;
  }

  /* ---------- pages ---------- */
  /** The firm's threads in the list (a thread holding only broadcast messages is listed through its broadcast). */
  const firmThreads = (ws) => I.threadsOf(ws).filter((t) => I.messagesOf(ws, t.id).some((m) => !m.broadcastId || m.from === 'party'));
  /** Each broadcast once: its id, its offering and its first message. */
  function broadcasts(ws) {
    const seen = new Map();
    I.ensure(ws).messages.forEach((m) => {
      if (!m.broadcastId || seen.has(m.broadcastId)) return;
      const t = I.ensure(ws).threads.find((x) => x.id === m.threadId);
      seen.set(m.broadcastId, { id: m.broadcastId, first: m, offeringId: t ? t.offeringId : '' });
    });
    return Array.from(seen.values());
  }
  /** The firm's list: threads and broadcasts, newest activity first. */
  function firmRows(ws) {
    const lastAt = (t) => {
      const ms = I.messagesOf(ws, t.id);
      return ms.length ? ms[ms.length - 1].seq : 0;
    };
    return firmThreads(ws)
      .map((t) => ({ t, k: lastAt(t) }))
      .concat(broadcasts(ws).map((b) => ({ b, k: b.first.seq })))
      .sort((x, y) => y.k - x.k);
  }
  /** One broadcast: its text and files, and each recipient with their read time. */
  function bcHTML(ws, st) {
    const list = I.ensure(ws).messages.filter((m) => m.broadcastId === st.bcId);
    if (!list.length) return '';
    const m = list[0];
    const r = I.readBy(ws, st.bcId);
    const rows = list
      .map((x) => {
        const t = I.ensure(ws).threads.find((y) => y.id === x.threadId);
        return `<li><button class="msg-row" type="button" data-action="msg-open" data-id="${h(t.id)}"><span class="msg-row-top"><strong>${h(partyName(ws, t.party))}</strong></span><span class="msg-row-sub">${x.readAt ? `Read ${h(longWhen(x.readAt))}` : 'Not read'}</span></button></li>`;
      })
      .join('');
    return `<section class="msg-thread msg-bc-view" aria-label="Broadcast">
      <div class="msg-thread-head">${backHTML('firm')}<div><h2>Broadcast</h2><p>Read by ${r.read} of ${r.total}</p></div></div>
      <ol class="msg-items"><li class="msg-item is-mine" data-from="firm" data-id="${h(m.id)}"><p class="msg-meta"><strong>${h(m.author)}</strong> <time datetime="${h(m.at)}">${h(shortWhen(m.at))}</time></p>${textHTML(m.body)}${filesHTML(m)}</li></ol>
      ${mailLineHTML()}
      <p class="msg-label">Replies come in each investor's own conversation.</p>
      <ul class="msg-rows">${rows}</ul>
    </section>`;
  }
  /* ---------- New broadcast ---------- */
  function bcRecipients(ws, b) {
    const aud = b.aud === 'investors' ? 'investors' : 'all';
    const offeringId = /^offering:/.test(b.aud) ? b.aud.slice(9) : '';
    return { audience: b.aud === 'investors' ? 'investors' : offeringId ? 'offering' : 'all', offeringId, to: NS.ops.recipientsOf(ws, { audience: aud, offeringId, investors: b.investors }) };
  }
  function bcPickList(ws, b) {
    const q = String(b.q || '').trim().toLowerCase();
    const rows = holdersOf(ws)
      .filter((inv) => !q || [inv.title, inv.contact, inv.id, inv.email].join(' ').toLowerCase().indexOf(q) >= 0)
      .map((inv) => `<label class="picker-item"><input type="checkbox" value="${h(inv.id)}" data-change="msg-bc-pick"${b.investors.indexOf(inv.id) >= 0 ? ' checked' : ''}><span><strong>${h(inv.title)}</strong><span>${h(inv.id)}</span></span></label>`)
      .join('');
    return rows || '<p class="cs-muted picker-empty">No investors match.</p>';
  }
  function bcPickerHTML(ws, b) {
    const chosen = b.investors.map((id) => ws.investors.find((i) => i.id === id)).filter(Boolean);
    return `<div class="cs-field cs-wide picker" id="msg-picker">
      <button class="picker-btn" type="button" data-action="msg-bc-picker" aria-expanded="${!!b.pickerOpen}" aria-controls="msg-picker-panel">${chosen.length ? `${chosen.length} investor${chosen.length === 1 ? '' : 's'} selected` : 'Choose investors'}<span aria-hidden="true">▾</span></button>
      ${b.pickerOpen ? `<div class="picker-panel" id="msg-picker-panel"><input type="search" id="msg-picker-q" placeholder="Search by name, account or email" value="${h(b.q || '')}" data-input="msg-bc-q" aria-label="Search investors" autocomplete="off"><div class="picker-list" id="msg-picker-list" role="group" aria-label="Investors">${bcPickList(ws, b)}</div><div class="picker-foot"><button class="cs-btn cs-btn-small cs-btn-primary" type="button" data-action="msg-bc-picker">Done</button></div></div>` : ''}
      ${chosen.length ? `<ul class="picker-chips">${chosen.map((inv) => `<li>${h(inv.title)}<button type="button" data-action="msg-bc-unpick" data-id="${h(inv.id)}" aria-label="Take ${h(inv.title)} off">×</button></li>`).join('')}</ul>` : ''}
    </div>`;
  }
  function newBcHTML(ws, st) {
    const b = st.broadcast;
    const head = `<div class="msg-thread-head">${backHTML('firm')}<div><h2>New broadcast</h2></div></div>`;
    if (b.review) {
      const r = bcRecipients(ws, b);
      return `<section class="msg-new msg-bc" aria-label="New broadcast">${head}<div class="msg-review">
        <p><strong>Send to ${r.to.length} investor${r.to.length === 1 ? '' : 's'}</strong></p>
        <p class="msg-meta">The first: ${h(r.to[0] ? r.to[0].title : '')}</p>
        ${textHTML(st.draft)}
        ${(st.attach || []).length ? `<ul class="msg-attached">${st.attach.map((a) => `<li><span class="msg-file-name">${h(a.name)}</span> <span class="msg-file-size">${h(sizeText(a.size))}</span></li>`).join('')}</ul>` : ''}
        <p class="msg-compose-foot"><button class="cs-btn" type="button" data-action="msg-bc-back">Back to the message</button><button class="cs-btn cs-btn-primary" type="button" data-action="msg-bc-send">Send</button></p>
        ${st.error ? `<p class="msg-error" role="alert">${h(st.error)}</p>` : ''}
      </div></section>`;
    }
    const offs = (ws.offerings || []).map((o) => `<option value="offering:${h(o.id)}"${b.aud === `offering:${o.id}` ? ' selected' : ''}>Investors in ${h(o.name)}</option>`).join('');
    return `<section class="msg-new msg-bc" aria-label="New broadcast">${head}
      <label class="msg-label" for="msg-aud">To</label>
      <select id="msg-aud" class="msg-select" data-change="msg-aud"><option value="all"${b.aud === 'all' ? ' selected' : ''}>All investors</option>${offs}<option value="investors"${b.aud === 'investors' ? ' selected' : ''}>Choose investors</option></select>
      ${b.aud === 'investors' ? bcPickerHTML(ws, b) : ''}
      ${composerHTML(st, 'firm', 'msg-review', 'Review')}
    </section>`;
  }
  function paneHTML(ws, st, side) {
    if (side === 'firm' && st.broadcast) return newBcHTML(ws, st);
    if (side === 'firm' && st.bcId) return bcHTML(ws, st);
    if (st.compose && !st.compose.ready) return newHTML(ws, st, side);
    if (st.threadId || (st.compose && st.compose.ready)) return threadHTML(ws, st, side);
    return '';
  }
  function bodyHTML(ws, st, side, threads) {
    const pane = paneHTML(ws, st, side);
    const inv = side === 'party' ? PK().viewer() : null;
    const off = mineOn() ? !!(mine.data && mine.data.prefs && mine.data.prefs.notices === false) : !!(inv && inv.emailPrefs && inv.emailPrefs.messages === false);
    const email = inv ? `<label class="msg-email" for="msg-email"><input type="checkbox" id="msg-email" data-change="msg-email"${off ? '' : ' checked'}><span>Email me when a message arrives</span></label>` : '';
    const held = side === 'firm' ? heldMB(ws) : 0;
    return `${serverOn(ws) || served() ? '' : `<p class="msg-note">${h(NO_SERVER)}</p>`}${held > 200 ? `<p class="msg-note">This browser holds ${held} MB of message files.</p>` : ''}${email}
      <div class="msg${pane ? ' is-open' : ''}" data-side="${side}">${listHTML(ws, st, side, threads)}<div class="msg-pane">${pane || '<p class="msg-empty msg-pane-empty">Choose a conversation.</p>'}</div></div>`;
  }
  NS.views['console-messages'] = {
    mode: 'console',
    edition: 'diy',
    render() {
      const ws = W();
      const st = ui('firm');
      const actions = canWrite() ? '<button class="cs-btn" type="button" data-action="msg-new">New message</button><button class="cs-btn" type="button" data-action="msg-broadcast">New broadcast</button><button class="cs-btn" type="button" data-action="msg-record">Download the message record</button>' : '';
      const rec = st.recLine ? `<p class="msg-note" role="status">${h(st.recLine)}</p>` : '';
      return CK().shell(`${CK().head('Messages', HEAD_LINE, actions)}${rec}${bodyHTML(ws, st, 'firm', firmThreads(ws))}`, 'console-messages');
    },
    after() {
      if (opened !== 'console-messages') {
        opened = 'console-messages';
        mergeNow();
      }
      markOpen('firm');
    }
  };
  NS.views.messages = {
    edition: 'diy',
    render() {
      const ws = W();
      const inv = PK().viewer();
      const st = ui('party');
      if (!inv) return PK().shell(`${PK().title('Messages')}<p class="empty">No account is open.</p>`, 'messages');
      if (mineOn() && !mine.data) return PK().shell(`${PK().title('Messages')}<p class="msg-empty">Loading…</p>`, 'messages');
      const data = DW('party');
      const threads = I.threadsFor(data, { kind: 'investor', id: inv.id });
      const actions = '<div class="msg-actions"><button class="btn" type="button" data-action="msg-new">New message</button></div>';
      const body = `${PK().title('Messages')}${actions}${bodyHTML(data, st, 'party', threads)}`;
      // Plan 19-44 (ruling B4): the sponsor's Messages blocks between the page's sections, self-serve edition only
      return PK().shell(NS.EDITION && NS.EDITION.diy && NS.layout && NS.layout.renderPage ? NS.layout.renderPage('messages', [{ area: 'content', html: body }]) : body, 'messages');
    },
    after() {
      if (opened !== 'messages') {
        opened = 'messages';
        refreshMine(true);
      }
      markOpen('party');
    }
  };
  // The page the person is on, so opening Messages merges (or refreshes) at once.
  let opened = '';
  window.addEventListener('hashchange', () => {
    if (S().route !== opened) opened = '';
  });
  /** The open thread read by the viewer's side; saved, and the menus' counts drawn again. */
  function markOpen(side) {
    const ws = W();
    const st = S().ui.msg;
    if (!ws || !st || st.side !== side || !st.threadId) return;
    const pane = document.querySelector('.msg-thread');
    if (!pane || !pane.offsetParent) return;
    if (side === 'party' && mineOn()) {
      // On the investor's own device the server records the read (POST /v1/my-inbox/read), then the page reads it back.
      const d = mineWs();
      const unreadHere = I.messagesOf(d, st.threadId).some((m) => m.from === 'firm' && !m.readAt);
      if (!unreadHere || mine.reading[st.threadId]) return;
      mine.reading[st.threadId] = true;
      const id = st.threadId;
      api('POST', '/v1/my-inbox/read', { threadId: id })
        .then(() => refreshMine(true), () => {})
        .then(() => {
          mine.reading[id] = false;
        });
      return;
    }
    if (side === 'firm' && !canWrite()) return;
    if (I.markRead(ws, st.threadId, side)) {
      const t = I.ensure(ws).threads.find((x) => x.id === st.threadId);
      if (side === 'firm' && firmOn(ws) && t && t.serverId) api('POST', '/v1/inbox/read', { threadId: t.serverId }).catch(() => {});
      NS.app.save(true);
      NS.app.render();
    }
  }

  /* ---------- plan 14-09: the console's merge, every 60 seconds and when Messages opens ---------- */
  let merging = false;
  /** GET /v1/inbox/updates since the last order merged (looping while more), merged through NS.inbox.merge, saved. */
  async function mergeNow(bg) {
    const ws = W();
    if (merging || !ws || !firmOn(ws)) return;
    merging = true;
    let changed = 0;
    let moved = false;
    try {
      for (let n = 0; n < 50; n++) {
        const b = I.ensure(ws);
        const since = (b.sync && b.sync.order) || 0;
        const r = await api('GET', `/v1/inbox/updates?since=${since}`, undefined, bg ? BG : undefined);
        const o = I.merge(ws, (r && r.items) || []);
        changed += o.added + o.read + o.notices;
        if (!b.sync) b.sync = { order: 0 };
        if (r && typeof r.order === 'number' && r.order > b.sync.order) b.sync.order = r.order;
        if (b.sync.order !== since) moved = true;
        if (!r || !r.more) break;
      }
    } catch (e) {
      /* the next tick tries again */
    } finally {
      merging = false;
    }
    if (W() !== ws) return;
    if ((changed || moved) && canWrite()) NS.app.save(true);
    if (changed && NS.app.modeOf(S().route) === 'console' && quiet()) NS.app.render();
  }
  if (NS.session && NS.session.on) {
    setInterval(() => {
      if (!W() || S().remote) return;
      if (mineOn()) {
        if (S().route === 'messages') refreshMine(false, true);
        return;
      }
      if (NS.app.modeOf(S().route) === 'console') mergeNow(true);
    }, 60000);
  }

  /* ---------- actions ---------- */
  const sideNow = () => (NS.app.modeOf(S().route) === 'console' ? 'firm' : 'party');
  const draw = () => NS.app.render();
  const fresh = { compose: null, broadcast: null, error: '', warn: '', draft: '', correcting: '', attach: [] };
  NS.actions['msg-open'] = (el) => {
    lastMail = null;
    const st = ui(sideNow());
    Object.assign(st, fresh, { threadId: el.getAttribute('data-id'), bcId: '' });
    draw();
  };
  NS.actions['msg-open-bc'] = (el) => {
    const st = ui('firm');
    Object.assign(st, fresh, { threadId: '', bcId: el.getAttribute('data-bc') });
    draw();
  };
  NS.actions['msg-back'] = () => {
    lastMail = null;
    const st = ui(sideNow());
    Object.assign(st, fresh, { threadId: '', bcId: '' });
    draw();
  };
  NS.actions['msg-filter'] = (el) => {
    ui('firm').filter = el.getAttribute('data-f') === 'unread' ? 'unread' : 'all';
    draw();
  };
  NS.actions['msg-new'] = () => {
    const side = sideNow();
    const st = ui(side);
    Object.assign(st, fresh, { threadId: '', bcId: '', q: '', compose: { investorId: side === 'party' ? st.viewer : '', offeringId: '', ready: false } });
    draw();
  };
  NS.changes['msg-q'] = (el) => {
    const st = ui('firm');
    st.q = el.value;
    const box = document.getElementById('msg-pick-list');
    if (box) box.innerHTML = pickListHTML(W(), st);
  };
  NS.actions['msg-pick'] = (el) => {
    const st = ui('firm');
    if (st.compose) st.compose.investorId = el.getAttribute('data-id');
    draw();
  };
  NS.actions['msg-unpick'] = () => {
    const st = ui('firm');
    if (st.compose) st.compose.investorId = '';
    draw();
  };
  NS.actions['msg-start'] = () => {
    const side = sideNow();
    const st = ui(side);
    const c = st.compose;
    if (!c || !c.investorId) return;
    const sel = document.getElementById('msg-about');
    c.offeringId = sel ? sel.value : '';
    const t = I.ensure(DW(side)).threads.find((x) => x.party.kind === 'investor' && x.party.id === c.investorId && x.offeringId === c.offeringId);
    if (t) Object.assign(st, { threadId: t.id, compose: null });
    else c.ready = true;
    draw();
    const box = document.getElementById('msg-body');
    if (box) box.focus();
  };
  NS.changes['msg-draft'] = (el) => {
    const st = ui(sideNow());
    st.draft = el.value;
    const c = document.getElementById('msg-count');
    if (c) c.textContent = `${el.value.length.toLocaleString('en-US')} / 4,000`;
  };
  /** The person writing: the firm's person signed in, or the investor (the co-investor's name when they are signed in). */
  function author(side) {
    if (side === 'firm') return String(NS.app.actor() || '').trim() || W().tenant.shortName;
    const inv = PK().viewer();
    return S().co && inv.coInvestor ? inv.coInvestor.name : inv.contact || inv.title;
  }
  /**
   * The rules NS.inbox.send applies, checked before any file is stored or a new conversation's thread is made: true when
   * the message may go; a refusal throws its sentence; an investor's warned message sets st.warn and returns false.
   */
  function precheck(st, side, anyway, server) {
    const body = String(st.draft || '');
    if (!body.trim() && !(st.attach || []).length) throw new Error('Write a message or attach a file.');
    if (body.length > I.LIMITS.body) throw new Error('A message can be at most 4,000 characters.');
    const files = I.checkFiles((st.attach || []).map((a) => ({ name: a.name, size: a.size, type: a.kind })), side);
    if (files) throw new Error(files);
    // Connected, the server screens the text and answers in its own words (MS-09).
    if (server) return true;
    for (const text of [body].concat((st.attach || []).map((a) => a.name))) {
      const sc = I.screen(text, side);
      if (!sc) continue;
      if (sc.refuse) throw new Error(sc.reason);
      if (!anyway) {
        st.warn = sc.reason;
        return false;
      }
    }
    return true;
  }
  /** The chosen files stored in the file store under their attachment ids; resolves to what NS.inbox.send takes. */
  async function storeFiles(st) {
    const out = [];
    for (const a of st.attach || []) {
      await NS.ops.files.put(a.id, new Blob([a.bytes], { type: MIME[a.kind] || 'application/octet-stream' }));
      if (NS.ops.files.refused()) heldBytes += a.size;
      out.push({ id: a.id, name: a.name, bytes: a.bytes });
    }
    return out;
  }
  /*
   * Plan 14-09 (MS-06): each simulated notice is the phase 13 email rendered for that investor (NS.emails, marked
   * simulated) and logged in the sent log with status 'simulated'; 'See the email' shows it while the page is open.
   */
  const shownMail = {};
  let lastMail = null; // { ids: [log ids], line } of the last send, shown under the conversation
  function simulateNotice(ws, inv) {
    const E = NS.emails;
    if (!E || !E.render || !E.log) return '';
    try {
      const m = E.render('message_notice', { firm: E.firmFromTenant(ws.tenant), investor: inv, link: '#messages' }, { preview: true });
      const rec = E.log(ws, { kind: 'message_notice', subject: m.subject, to: inv.email || inv.title, investorId: inv.id, status: 'simulated', text: m.text, link: '#messages' });
      shownMail[rec.id] = { m, to: inv.email || inv.title };
      return rec.id;
    } catch (e) {
      if (window.console) console.error(e);
      return '';
    }
  }
  /** Email notices for the firm's messages (C-06, preview): simulated where due, off where the investor turned them off. */
  function notices(ws, list) {
    let n = 0;
    const ids = [];
    const at = new Date().toISOString();
    list.forEach((m) => {
      const t = I.ensure(ws).threads.find((x) => x.id === m.threadId);
      const inv = t && t.party.kind === 'investor' ? ws.investors.find((i) => i.id === t.party.id) : null;
      if (inv && inv.emailPrefs && inv.emailPrefs.messages === false) I.setNotice(ws, m.id, { status: 'off', at });
      else if (I.noticeDue(ws, m)) {
        I.setNotice(ws, m.id, { status: 'simulated', at });
        n++;
        if (inv) {
          const id = simulateNotice(ws, inv);
          if (id) ids.push(id);
        }
      }
    });
    lastMail = null;
    if (!n) return;
    const line = `Email to ${n} investor${n === 1 ? '' : 's'} that a message is waiting (simulated in this demo).`;
    U.toast(line);
    if (ids.length) lastMail = { ids, line };
  }
  /** The last send's simulated notice line with 'See the email' (the first investor's email). */
  const mailLineHTML = () => (lastMail && shownMail[lastMail.ids[0]] ? `<p class="msg-mail" role="status">${h(lastMail.line)} <button class="link-btn" type="button" data-action="msg-see-mail" data-id="${h(lastMail.ids[0])}">See the email</button></p>` : '');
  NS.actions['msg-see-mail'] = (el) => {
    const x = shownMail[el.getAttribute('data-id')];
    if (!x) return;
    const b = /<body style="([^"]*)">([\s\S]*)<\/body>/.exec(x.m.html);
    const inner = b ? b[2].replace(/(<a\b[^>]*?)\s+href="[^"]*"/g, '$1') : '';
    const btn = sideNow() === 'firm' ? 'cs-btn cs-btn-small' : 'btn btn-small';
    U.dialog(
      `<div class="dlg-head"><div><h2>${h(x.m.subject)}</h2><p>To ${h(x.to)} · ${h(NS.emails.SIMULATED)}</p></div><div class="dlg-actions"><button class="${btn}" type="button" data-action="close-dialog">Close</button></div></div><div class="dlg-body" style="overflow-y:auto"><div class="eml-frame" style="${b ? b[1] : ''};max-width:100%;box-sizing:border-box;border:1px solid #e2e5e9;border-radius:6px;overflow-wrap:anywhere">${inner}</div></div>`,
      'msg-mail-dlg'
    );
  };
  async function sendNow(anyway) {
    const side = sideNow();
    const st = ui(side);
    const ws = W();
    const box = document.getElementById('msg-body');
    if (box) st.draft = box.value;
    st.error = '';
    st.warn = '';
    if (side === 'party' && mineOn()) return sendMine(st, anyway);
    if (side === 'firm' && firmOn(ws)) {
      const t0 = st.threadId ? I.ensure(ws).threads.find((x) => x.id === st.threadId) : null;
      if (!t0 || t0.party.kind === 'investor') return sendFirm(ws, st, t0);
    }
    try {
      if (!precheck(st, side, anyway)) return draw();
      let t = st.threadId ? I.ensure(ws).threads.find((x) => x.id === st.threadId) : null;
      if (!t && st.compose && st.compose.ready) t = I.threadFor(ws, { kind: 'investor', id: st.compose.investorId }, st.compose.offeringId);
      if (!t) return;
      if (side === 'party' && t.party.id !== st.viewer) return;
      const attachments = await storeFiles(st);
      const o = { author: author(side), body: st.draft, attachments, anyway: !!anyway };
      const m = st.correcting ? I.correct(ws, st.correcting, o) : I.send(ws, Object.assign({ threadId: t.id, from: side }, o));
      if (side === 'firm') notices(ws, [m]);
      Object.assign(st, fresh, { threadId: t.id });
      NS.app.save(true);
    } catch (e) {
      if (e && e.warn) st.warn = e.message;
      else st.error = String((e && e.message) || e);
    }
    draw();
  }
  /**
   * The console, connected: POST /v1/inbox/messages first (its clientId kept until the server answers, so a retry is not
   * sent twice); only a stored message is recorded in the workspace, with the server's ids and notice status.
   */
  async function sendFirm(ws, st, t0) {
    try {
      precheck(st, 'firm', false, true);
    } catch (e) {
      st.error = String((e && e.message) || e);
      return draw();
    }
    const investorId = t0 ? t0.party.id : st.compose && st.compose.ready ? st.compose.investorId : '';
    const offeringId = t0 ? t0.offeringId : st.compose ? st.compose.offeringId : '';
    const inv = (ws.investors || []).find((i) => i.id === investorId);
    if (!inv) return;
    const orig = st.correcting ? I.ensure(ws).messages.find((m) => m.id === st.correcting) : null;
    if (!st.clientId) st.clientId = clientId();
    const body = { clientId: st.clientId, firm: firmBody(ws), author: author('firm'), body: st.draft, attachments: (st.attach || []).map((a) => ({ name: a.name, base64: b64(a.bytes) })), recipients: [recipient(ws, inv, offeringId)] };
    if (orig && orig.serverId) body.correctionOf = orig.serverId;
    let r;
    try {
      r = await api('POST', '/v1/inbox/messages', body);
    } catch (e) {
      if (!e || e.status !== 0) st.clientId = '';
      st.error = sendError(e);
      return draw();
    }
    st.clientId = '';
    const got = (r && r.messages && r.messages[0]) || null;
    try {
      const t = t0 || I.threadFor(ws, { kind: 'investor', id: inv.id }, offeringId);
      if (got && got.threadId) t.serverId = got.threadId;
      const attachments = await storeFiles(st);
      const o = { author: author('firm'), body: st.draft, attachments, serverId: got ? got.id : '' };
      const m = st.correcting ? I.correct(ws, st.correcting, o) : I.send(ws, Object.assign({ threadId: t.id, from: 'firm' }, o));
      if (got && got.notice && got.notice.status) I.setNotice(ws, m.id, { status: I.NOTICE.indexOf(got.notice.status) >= 0 ? got.notice.status : 'unknown' });
      Object.assign(st, fresh, { threadId: t.id });
      NS.app.save(true);
    } catch (e) {
      st.error = String((e && e.message) || e);
    }
    draw();
  }
  /** The investor's own device: POST /v1/my-inbox/messages; a warning comes back with 'Send anyway' (anyway true). */
  async function sendMine(st, anyway) {
    try {
      precheck(st, 'party', anyway, true);
    } catch (e) {
      st.error = String((e && e.message) || e);
      return draw();
    }
    const d = mineWs();
    const t = st.threadId ? I.ensure(d).threads.find((x) => x.id === st.threadId) : null;
    if (!t && !(st.compose && st.compose.ready)) return;
    if (!st.clientId) st.clientId = clientId();
    const body = { clientId: st.clientId, body: st.draft, attachments: (st.attach || []).map((a) => ({ name: a.name, base64: b64(a.bytes) })), anyway: !!anyway };
    if (t) body.threadId = t.id;
    else body.offeringId = st.compose.offeringId || '';
    let r;
    try {
      r = await api('POST', '/v1/my-inbox/messages', body);
    } catch (e) {
      if (!e || e.status !== 0) st.clientId = '';
      if (e && e.body && e.body.warn) st.warn = e.message;
      else st.error = sendError(e);
      return draw();
    }
    Object.assign(st, fresh, { threadId: (r && r.message && r.message.threadId) || (t && t.id) || '', clientId: '' });
    await refreshMine(true);
    draw();
  }
  NS.actions['msg-send'] = () => sendNow(false);
  NS.actions['msg-anyway'] = () => sendNow(true);
  NS.actions['msg-edit'] = () => {
    ui(sideNow()).warn = '';
    draw();
    const box = document.getElementById('msg-body');
    if (box) box.focus();
  };
  NS.actions['msg-correct'] = (el) => {
    const st = ui('firm');
    Object.assign(st, { correcting: el.getAttribute('data-id'), draft: '', error: '', warn: '', attach: [] });
    draw();
    const box = document.getElementById('msg-body');
    if (box) box.focus();
  };
  NS.actions['msg-correct-cancel'] = () => {
    Object.assign(ui('firm'), { correcting: '', draft: '', error: '', warn: '' });
    draw();
  };

  /* ---------- attachments ---------- */
  const newId = () => `att-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  NS.changes['msg-attach'] = async (el) => {
    const side = sideNow();
    const st = ui(side);
    const box = document.getElementById('msg-body');
    if (box) st.draft = box.value;
    const picked = Array.from(el.files || []);
    el.value = '';
    st.error = '';
    const add = [];
    for (const f of picked) {
      const bytes = new Uint8Array(await f.arrayBuffer());
      add.push({ id: newId(), name: f.name, size: bytes.length, kind: I.fileKind(f.name, bytes), bytes });
    }
    const all = (st.attach || []).concat(add);
    const sentence = I.checkFiles(all.map((a) => ({ name: a.name, size: a.size, type: a.kind })), side);
    const extra = add.reduce((n, a) => n + a.size, 0);
    if (sentence) st.error = sentence;
    else if (NS.ops.files.refused() && heldBytes + (st.attach || []).reduce((n, a) => n + a.size, 0) + extra > I.LIMITS.held) st.error = HELD;
    else st.attach = all;
    draw();
  };
  NS.actions['msg-unattach'] = (el) => {
    const st = ui(sideNow());
    st.attach.splice(Number(el.getAttribute('data-i')), 1);
    draw();
  };
  /** MB of message files the workspace's messages name (each file once). */
  function heldMB(ws) {
    const seen = new Map();
    I.ensure(ws).messages.forEach((m) => (m.attachments || []).forEach((a) => seen.set(a.id, a.size)));
    let n = 0;
    seen.forEach((v) => (n += v));
    return Math.round(n / MB);
  }
  /** A file of a message: a PDF drawn in the page, an image in a dialog, anything else downloaded. */
  /** A message file's bytes: kept in the browser, or (connected) fetched from the server and checked against its record. */
  async function fileBytes(ws, m, a, side) {
    if (side === 'party' && mineOn()) {
      if (mine.files[a.id]) return mine.files[a.id];
      const b = await bytesFrom(`/v1/my-inbox/attachments/${encodeURIComponent(a.id)}`);
      if (NS.audit.sha256(b) !== a.sha256) throw new Error(MISMATCH);
      mine.files[a.id] = b; // in memory only, for as long as the page is open
      return b;
    }
    let blob = null;
    try {
      blob = await NS.ops.files.get(a.id);
    } catch (e) {
      blob = null;
    }
    if (blob) return new Uint8Array(await blob.arrayBuffer());
    if (side === 'firm' && firmOn(ws) && m.serverId && m.from === 'party') {
      const b = await bytesFrom(`/v1/inbox/attachments/${encodeURIComponent(a.id)}`);
      if (NS.audit.sha256(b) !== a.sha256) throw new Error(MISMATCH);
      await NS.ops.files.put(a.id, new Blob([b], { type: MIME[a.type] || 'application/octet-stream' }));
      return b;
    }
    return null;
  }
  NS.actions['msg-file'] = async (el) => {
    const side = sideNow();
    const ws = DW(side);
    const m = I.ensure(ws).messages.find((x) => x.id === el.getAttribute('data-mid'));
    const a = m && m.attachments.find((x) => x.id === el.getAttribute('data-aid'));
    if (!a) return;
    if (side === 'party') {
      const t = I.ensure(ws).threads.find((x) => x.id === m.threadId);
      if (!t || t.party.id !== ui('party').viewer) return;
    }
    let bytes = null;
    try {
      bytes = await fileBytes(ws, m, a, side);
    } catch (e) {
      return U.toast(String((e && e.message) || e));
    }
    if (!bytes) return U.toast(NS.esign && NS.esign.lostText ? NS.esign.lostText('this file') : 'This browser did not keep this file.');
    const typed = new Blob([bytes], { type: MIME[a.type] || 'application/octet-stream' });
    const btnc = sideNow() === 'firm' ? 'cs-btn cs-btn-small' : 'btn btn-small';
    const head = `<div class="dlg-head"><div><h2>${h(a.name)}</h2><p>${h(sizeText(a.size))}</p></div><div class="dlg-actions"><button class="${btnc}" type="button" data-action="msg-file-dl" data-mid="${h(m.id)}" data-aid="${h(a.id)}">Download</button><button class="icon-btn" type="button" data-action="close-dialog" aria-label="Close">${U.icon('close')}</button></div></div>`;
    if (a.type === 'pdf') {
      U.dialog(`${head}<div class="dlg-body"><p class="empty">Loading…</p></div>`, 'dlg-doc msg-dlg');
      const body = document.querySelector('#dlg .dlg-body');
      if (body) await NS.esign.viewPdf(body, typed, a.name, true);
      return;
    }
    if (a.type === 'png' || a.type === 'jpeg') {
      const url = URL.createObjectURL(typed);
      U.dialog(`${head}<div class="dlg-body"><img class="msg-img" src="${url}" alt="${h(a.name)}"></div>`, 'dlg-doc msg-dlg');
      return;
    }
    U.download(a.name, bytes, { mime: MIME[a.type] || 'application/octet-stream' });
  };
  NS.actions['msg-file-dl'] = async (el) => {
    const side = sideNow();
    const ws = DW(side);
    const m = I.ensure(ws).messages.find((x) => x.id === el.getAttribute('data-mid'));
    const a = m && m.attachments.find((x) => x.id === el.getAttribute('data-aid'));
    const bytes = a ? await fileBytes(ws, m, a, side).catch(() => null) : null;
    if (bytes) U.download(a.name, bytes, { mime: MIME[a.type] || 'application/octet-stream' });
  };

  /* ---------- plan 14-10 (MS-08): the message record ---------- */
  NS.actions['msg-record'] = () => {
    const ws = W();
    const btnc = 'cs-btn';
    const opt = (list) => list.map((x) => `<option value="${h(x.id)}">${h(x.name)}</option>`).join('');
    const invs = opt(holdersOf(ws).map((i) => ({ id: i.id, name: i.title })));
    const offs = opt((ws.offerings || []).map((o) => ({ id: o.id, name: o.name })));
    const radio = (v, label, on) => `<label><input type="radio" name="msg-rec-scope" value="${v}"${on ? ' checked' : ''}><span>${label}</span></label>`;
    U.dialog(
      `<div class="dlg-head"><div><h2>Download the message record</h2></div><div class="dlg-actions"><button class="icon-btn" type="button" data-action="close-dialog" aria-label="Close">${U.icon('close')}</button></div></div>
      <div class="dlg-body" style="overflow-y:auto">
        <fieldset class="cs-field"><legend>Messages</legend><div class="cs-seg">${radio('all', 'All messages', true)}${radio('investor', 'One investor')}${radio('offering', 'One offering')}</div></fieldset>
        <label class="cs-field" for="msg-rec-investor"><span>One investor</span><select id="msg-rec-investor" data-change="msg-rec-pick" data-scope="investor">${invs}</select></label>
        <label class="cs-field" for="msg-rec-offering"><span>One offering</span><select id="msg-rec-offering" data-change="msg-rec-pick" data-scope="offering">${offs}</select></label>
        <div class="cs-row cs-row-end"><button class="${btnc}" type="button" data-action="close-dialog">Cancel</button><button class="${btnc} cs-btn-primary" type="button" data-action="msg-record-go">Download</button></div>
      </div>`
    );
  };
  NS.changes['msg-rec-pick'] = (el) => {
    const r = document.querySelector(`#dlg input[name="msg-rec-scope"][value="${el.getAttribute('data-scope')}"]`);
    if (r) r.checked = true;
  };
  NS.actions['msg-record-go'] = async () => {
    const ws = W();
    const st = ui('firm');
    const picked = document.querySelector('#dlg input[name="msg-rec-scope"]:checked');
    const scope = picked ? picked.value : 'all';
    const sel = scope === 'all' ? null : document.getElementById(`msg-rec-${scope}`);
    // A file's bytes by attachment id: kept in this browser, or (connected) fetched from the server and checked.
    const getBytes = async (id) => {
      const m = I.ensure(ws).messages.find((x) => (x.attachments || []).some((a) => a.id === id));
      const a = m && m.attachments.find((x) => x.id === id);
      return a ? fileBytes(ws, m, a, 'firm').catch(() => null) : null;
    };
    let r;
    try {
      r = await I.exportRecord(ws, { scope, id: sel ? sel.value : '' }, getBytes);
    } catch (e) {
      return U.toast(String((e && e.message) || e));
    }
    U.closeDialog();
    st.recLine = r.chain.ok ? `Chain verified (${r.chain.count} messages).` : `Chain broken at entry ${r.chain.brokenAt}.`;
    NS.app.save(true);
    draw();
    U.download(r.name, r.bytes, { mime: 'application/zip' });
  };

  /* ---------- broadcasts ---------- */
  NS.actions['msg-broadcast'] = () => {
    const st = ui('firm');
    Object.assign(st, fresh, { threadId: '', bcId: '', broadcast: { aud: 'all', investors: [], pickerOpen: false, q: '', review: false } });
    draw();
  };
  NS.changes['msg-aud'] = (el) => {
    const st = ui('firm');
    const box = document.getElementById('msg-body');
    if (box) st.draft = box.value;
    if (st.broadcast) st.broadcast.aud = el.value;
    draw();
  };
  NS.actions['msg-bc-picker'] = () => {
    const st = ui('firm');
    const box = document.getElementById('msg-body');
    if (box) st.draft = box.value;
    if (st.broadcast) st.broadcast.pickerOpen = !st.broadcast.pickerOpen;
    draw();
  };
  NS.changes['msg-bc-q'] = (el) => {
    const b = ui('firm').broadcast;
    if (!b) return;
    b.q = el.value;
    const list = document.getElementById('msg-picker-list');
    if (list) list.innerHTML = bcPickList(W(), b);
  };
  NS.changes['msg-bc-pick'] = (el) => {
    const b = ui('firm').broadcast;
    if (!b) return;
    const id = el.value;
    b.investors = b.investors.filter((x) => x !== id);
    if (el.checked) b.investors.push(id);
    const btn = document.querySelector('#msg-picker .picker-btn');
    if (btn) btn.firstChild.textContent = b.investors.length ? `${b.investors.length} investor${b.investors.length === 1 ? '' : 's'} selected` : 'Choose investors';
  };
  NS.actions['msg-bc-unpick'] = (el) => {
    const b = ui('firm').broadcast;
    if (b) b.investors = b.investors.filter((x) => x !== el.getAttribute('data-id'));
    draw();
  };
  NS.actions['msg-review'] = () => {
    const st = ui('firm');
    const b = st.broadcast;
    if (!b) return;
    const box = document.getElementById('msg-body');
    if (box) st.draft = box.value;
    Object.assign(st, { error: '', warn: '' });
    try {
      precheck(st, 'firm', false);
      if (!bcRecipients(W(), b).to.length) throw new Error('No investors match this audience.');
      b.review = true;
    } catch (e) {
      st.error = String((e && e.message) || e);
    }
    draw();
  };
  NS.actions['msg-bc-back'] = () => {
    const st = ui('firm');
    if (st.broadcast) st.broadcast.review = false;
    draw();
  };
  NS.actions['msg-bc-send'] = async () => {
    const st = ui('firm');
    const b = st.broadcast;
    const ws = W();
    if (!b) return;
    st.error = '';
    if (firmOn(ws)) return sendBroadcast(ws, st, b);
    try {
      precheck(st, 'firm', false);
      const r = bcRecipients(ws, b);
      const attachments = await storeFiles(st);
      const out = I.broadcast(ws, { audience: r.audience, offeringId: r.offeringId, investors: b.investors, author: author('firm'), body: st.draft, attachments });
      notices(ws, out.messages);
      Object.assign(st, fresh, { threadId: '', bcId: out.broadcastId });
      NS.app.save(true);
    } catch (e) {
      st.error = String((e && e.message) || e);
    }
    draw();
  };

  /** A broadcast through the server first (one message per recipient there); recorded only once the server stored it. */
  async function sendBroadcast(ws, st, b) {
    let r;
    let rc;
    try {
      precheck(st, 'firm', false, true);
      rc = bcRecipients(ws, b);
      if (!rc.to.length) throw new Error('No investors match this audience.');
    } catch (e) {
      st.error = String((e && e.message) || e);
      return draw();
    }
    if (!st.clientId) st.clientId = clientId();
    const body = { clientId: st.clientId, firm: firmBody(ws), author: author('firm'), body: st.draft, attachments: (st.attach || []).map((a) => ({ name: a.name, base64: b64(a.bytes) })), recipients: rc.to.map((inv) => recipient(ws, inv, rc.offeringId)) };
    try {
      r = await api('POST', '/v1/inbox/messages', body);
    } catch (e) {
      if (!e || e.status !== 0) st.clientId = '';
      st.error = sendError(e);
      return draw();
    }
    st.clientId = '';
    const got = new Map(((r && r.messages) || []).map((m) => [m.party && m.party.id, m]));
    try {
      const serverIds = {};
      got.forEach((m, id) => (serverIds[id] = m.id));
      const attachments = await storeFiles(st);
      const out = I.broadcast(ws, { audience: rc.audience, offeringId: rc.offeringId, investors: b.investors, author: author('firm'), body: st.draft, attachments, serverIds });
      out.messages.forEach((m) => {
        const t = I.ensure(ws).threads.find((x) => x.id === m.threadId);
        const g = t ? got.get(t.party.id) : null;
        if (!g) return;
        if (g.threadId && !t.serverId) t.serverId = g.threadId;
        if (g.notice && g.notice.status) I.setNotice(ws, m.id, { status: I.NOTICE.indexOf(g.notice.status) >= 0 ? g.notice.status : 'unknown' });
      });
      Object.assign(st, fresh, { threadId: '', bcId: out.broadcastId });
      NS.app.save(true);
    } catch (e) {
      st.error = String((e && e.message) || e);
    }
    draw();
  }

  /* ---------- the investor's email setting ---------- */
  NS.changes['msg-email'] = (el) => {
    const inv = PK().viewer();
    if (!inv) return;
    if (mineOn()) {
      const on = !!el.checked;
      api('POST', '/v1/my-inbox/prefs', { notices: on }).then(
        () => refreshMine(true),
        (e) => {
          el.checked = !on;
          U.toast(String((e && e.message) || e));
        }
      );
      return;
    }
    if (!inv.emailPrefs || typeof inv.emailPrefs !== 'object') inv.emailPrefs = {};
    inv.emailPrefs.messages = !!el.checked;
    NS.app.save(true);
    draw();
  };

  /* ---------- counts beside Messages in both menus ---------- */
  NS.navCounts = NS.navCounts || {};
  NS.navCounts['console-messages'] = (ws) => I.unread(ws, 'firm');
  NS.navCounts.messages = (ws) => {
    const inv = PK() && PK().viewer();
    if (inv && mineOn()) return mine.data ? I.unread(mineWs(), 'party', inv.id) : 0;
    return inv ? I.unread(ws, 'party', inv.id) : 0;
  };

  // The menus gain their entries now that the pages exist: draw the open page again (a signed-in page only).
  if (W() && NS.app && typeof NS.app.render === 'function' && !(NS.views[S().route] && NS.views[S().route].standalone)) NS.app.render();
})(window.CVPortal);
