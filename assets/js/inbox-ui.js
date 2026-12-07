/*
 * The Messages pages of the self-serve edition (plan 14-04, D-01): the console's Messages page under Operate and the
 * investor's Messages page in the portal, over NS.inbox (inbox.js). Loaded by inbox.js after the page (its PARTS).
 *
 * Every write goes through NS.inbox and is saved with NS.app.save(true); nothing here calls a server. Message bodies and
 * file names are drawn as text only. No screen offers editing or deleting a sent message: 'Correct' sends a new message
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
    return `<li class="msg-item${mine ? ' is-mine' : ''}" data-from="${h(m.from)}" data-id="${h(m.id)}">
      <p class="msg-meta"><strong>${h(m.author)}</strong> <time datetime="${h(m.at)}">${h(shortWhen(m.at))}</time></p>
      ${textHTML(m.body)}
      ${filesHTML(m)}
      ${fixes.map((c) => `<div class="msg-fix"><p class="msg-fix-label">Correction:</p>${textHTML(c.body)}${filesHTML(c)}<p class="msg-meta"><time datetime="${h(c.at)}">${h(shortWhen(c.at))}</time>${mine && c.readAt && side === 'firm' ? ` · Read ${h(longWhen(c.readAt))}` : mine && c.readAt ? ' · Read' : ''}</p></div>`).join('')}
      ${read}
      ${side === 'firm' && m.from === 'firm' ? `<p class="msg-item-acts"><button class="cs-btn cs-btn-small" type="button" data-action="msg-correct" data-id="${h(m.id)}">Correct</button></p>` : ''}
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
    const name = side === 'firm' ? partyName(ws, party) : NS.state.ws.tenant.name;
    return `<section class="msg-thread" aria-label="Conversation">
      <div class="msg-thread-head">${backHTML(side)}<div><h2>${h(name)}</h2><p>${h(offeringShort(ws, offeringId))}</p></div></div>
      ${shown.length ? `<ol class="msg-items">${shown.map((m) => itemHTML(ws, m, side, all)).join('')}</ol>` : '<p class="msg-empty">No messages yet.</p>'}
      ${composerHTML(st, side)}
    </section>`;
  }
  function backHTML(side) {
    return `<button class="${side === 'firm' ? 'cs-btn cs-btn-small' : 'btn btn-small'} msg-back" type="button" data-action="msg-back">All messages</button>`;
  }
  function composerHTML(st, side, sendAction, sendLabel) {
    const btn = side === 'firm' ? 'cs-btn' : 'btn';
    const n = (st.draft || '').length;
    const fixing = st.correcting ? I.ensure(W()).messages.find((m) => m.id === st.correcting) : null;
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
    const email = inv ? `<label class="msg-email" for="msg-email"><input type="checkbox" id="msg-email" data-change="msg-email"${inv.emailPrefs && inv.emailPrefs.messages === false ? '' : ' checked'}><span>Email me when a message arrives</span></label>` : '';
    const held = side === 'firm' ? heldMB(ws) : 0;
    return `${serverOn(ws) ? '' : `<p class="msg-note">${h(NO_SERVER)}</p>`}${held > 200 ? `<p class="msg-note">This browser holds ${held} MB of message files.</p>` : ''}${email}
      <div class="msg${pane ? ' is-open' : ''}" data-side="${side}">${listHTML(ws, st, side, threads)}<div class="msg-pane">${pane || '<p class="msg-empty msg-pane-empty">Choose a conversation.</p>'}</div></div>`;
  }
  NS.views['console-messages'] = {
    mode: 'console',
    edition: 'diy',
    render() {
      const ws = W();
      const st = ui('firm');
      const actions = '<button class="cs-btn" type="button" data-action="msg-new">New message</button><button class="cs-btn" type="button" data-action="msg-broadcast">New broadcast</button>';
      return CK().shell(`${CK().head('Messages', HEAD_LINE, actions)}${bodyHTML(ws, st, 'firm', firmThreads(ws))}`, 'console-messages');
    },
    after() {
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
      const threads = I.threadsFor(ws, { kind: 'investor', id: inv.id });
      const actions = '<div class="msg-actions"><button class="btn" type="button" data-action="msg-new">New message</button></div>';
      return PK().shell(`${PK().title('Messages')}${actions}${bodyHTML(ws, st, 'party', threads)}`, 'messages');
    },
    after() {
      markOpen('party');
    }
  };
  /** The open thread read by the viewer's side; saved, and the menus' counts drawn again. */
  function markOpen(side) {
    const ws = W();
    const st = S().ui.msg;
    if (!ws || !st || st.side !== side || !st.threadId) return;
    const pane = document.querySelector('.msg-thread');
    if (!pane || !pane.offsetParent) return;
    if (I.markRead(ws, st.threadId, side)) {
      NS.app.save(true);
      NS.app.render();
    }
  }

  /* ---------- actions ---------- */
  const sideNow = () => (NS.app.modeOf(S().route) === 'console' ? 'firm' : 'party');
  const draw = () => NS.app.render();
  const fresh = { compose: null, broadcast: null, error: '', warn: '', draft: '', correcting: '', attach: [] };
  NS.actions['msg-open'] = (el) => {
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
    const t = I.ensure(W()).threads.find((x) => x.party.kind === 'investor' && x.party.id === c.investorId && x.offeringId === c.offeringId);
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
  function precheck(st, side, anyway) {
    const body = String(st.draft || '');
    if (!body.trim() && !(st.attach || []).length) throw new Error('Write a message or attach a file.');
    if (body.length > I.LIMITS.body) throw new Error('A message can be at most 4,000 characters.');
    const files = I.checkFiles((st.attach || []).map((a) => ({ name: a.name, size: a.size, type: a.kind })), side);
    if (files) throw new Error(files);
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
  /** Email notices for the firm's messages (C-06, preview): simulated where due, off where the investor turned them off. */
  function notices(ws, list) {
    let n = 0;
    const at = new Date().toISOString();
    list.forEach((m) => {
      const t = I.ensure(ws).threads.find((x) => x.id === m.threadId);
      const inv = t && t.party.kind === 'investor' ? ws.investors.find((i) => i.id === t.party.id) : null;
      if (inv && inv.emailPrefs && inv.emailPrefs.messages === false) I.setNotice(ws, m.id, { status: 'off', at });
      else if (I.noticeDue(ws, m)) {
        I.setNotice(ws, m.id, { status: 'simulated', at });
        n++;
      }
    });
    if (n) U.toast(`Email to ${n} investor${n === 1 ? '' : 's'} that a message is waiting (simulated in this demo).`);
  }
  async function sendNow(anyway) {
    const side = sideNow();
    const st = ui(side);
    const ws = W();
    const box = document.getElementById('msg-body');
    if (box) st.draft = box.value;
    st.error = '';
    st.warn = '';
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
  NS.actions['msg-file'] = async (el) => {
    const ws = W();
    const m = I.ensure(ws).messages.find((x) => x.id === el.getAttribute('data-mid'));
    const a = m && m.attachments.find((x) => x.id === el.getAttribute('data-aid'));
    if (!a) return;
    if (sideNow() === 'party') {
      const t = I.ensure(ws).threads.find((x) => x.id === m.threadId);
      if (!t || t.party.id !== ui('party').viewer) return;
    }
    let blob = null;
    try {
      blob = await NS.ops.files.get(a.id);
    } catch (e) {
      blob = null;
    }
    if (!blob) return U.toast(NS.esign && NS.esign.lostText ? NS.esign.lostText('this file') : 'This browser did not keep this file.');
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const typed = new Blob([bytes], { type: MIME[a.type] || 'application/octet-stream' });
    const btnc = sideNow() === 'firm' ? 'cs-btn cs-btn-small' : 'btn btn-small';
    const head = `<div class="dlg-head"><div><h2>${h(a.name)}</h2><p>${h(sizeText(a.size))}</p></div><div class="dlg-actions"><button class="${btnc}" type="button" data-action="msg-file-dl" data-mid="${h(m.id)}" data-aid="${h(a.id)}">Download</button><button class="icon-btn" type="button" data-action="close-dialog" aria-label="Close">${U.icon('close')}</button></div></div>`;
    if (a.type === 'pdf') {
      U.dialog(`${head}<div class="dlg-body"><p class="empty">Loading…</p></div>`, 'dlg-doc');
      const body = document.querySelector('#dlg .dlg-body');
      if (body) await NS.esign.viewPdf(body, typed, a.name, true);
      return;
    }
    if (a.type === 'png' || a.type === 'jpeg') {
      const url = URL.createObjectURL(typed);
      U.dialog(`${head}<div class="dlg-body"><img class="msg-img" src="${url}" alt="${h(a.name)}"></div>`, 'dlg-doc');
      return;
    }
    U.download(a.name, bytes, { mime: MIME[a.type] || 'application/octet-stream' });
  };
  NS.actions['msg-file-dl'] = async (el) => {
    const m = I.ensure(W()).messages.find((x) => x.id === el.getAttribute('data-mid'));
    const a = m && m.attachments.find((x) => x.id === el.getAttribute('data-aid'));
    const blob = a ? await NS.ops.files.get(a.id).catch(() => null) : null;
    if (blob) U.download(a.name, new Uint8Array(await blob.arrayBuffer()), { mime: MIME[a.type] || 'application/octet-stream' });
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

  /* ---------- the investor's email setting ---------- */
  NS.changes['msg-email'] = (el) => {
    const inv = PK().viewer();
    if (!inv) return;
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
    return inv ? I.unread(ws, 'party', inv.id) : 0;
  };

  // The menus gain their entries now that the pages exist: draw the open page again (a signed-in page only).
  if (W() && NS.app && typeof NS.app.render === 'function' && !(NS.views[S().route] && NS.views[S().route].standalone)) NS.app.render();
})(window.CVPortal);
