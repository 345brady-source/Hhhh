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

  /* ---------- state ---------- */
  /** The page's state for the side on screen; a fresh one when the side or the investor viewed changes. */
  function ui(side) {
    const viewer = side === 'party' ? (PK().viewer() || {}).id || '' : '';
    let m = S().ui.msg;
    if (!m || m.side !== side || m.viewer !== viewer) {
      m = S().ui.msg = { side, viewer, threadId: '', filter: 'all', draft: '', attach: [], broadcast: null, picker: null, compose: null, error: '', warn: '', correcting: '', q: '' };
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
  const textHTML = (s) => `<div class="msg-body">${h(String(s == null ? '' : s))}</div>`;

  /* ---------- the thread ---------- */
  function itemHTML(ws, m, side, all) {
    const mine = (side === 'firm' && m.from === 'firm') || (side === 'party' && m.from === 'party');
    const fixes = all.filter((x) => x.correctionOf === m.id);
    const read = mine && m.readAt ? `<p class="msg-read">${side === 'firm' ? `Read ${h(longWhen(m.readAt))}` : 'Read'}</p>` : '';
    return `<li class="msg-item${mine ? ' is-mine' : ''}" data-from="${h(m.from)}" data-id="${h(m.id)}">
      <p class="msg-meta"><strong>${h(m.author)}</strong> <time datetime="${h(m.at)}">${h(shortWhen(m.at))}</time></p>
      ${textHTML(m.body)}
      ${fixes.map((c) => `<div class="msg-fix"><p class="msg-fix-label">Correction:</p>${textHTML(c.body)}</div>`).join('')}
      ${read}
    </li>`;
  }
  /** The open thread (or the pair about to be written to): its messages oldest first, then the composer. */
  function threadHTML(ws, st, side) {
    const t = st.threadId ? (I.ensure(ws).threads.find((x) => x.id === st.threadId) || null) : null;
    const party = t ? t.party : st.compose ? { kind: 'investor', id: st.compose.investorId } : null;
    const offeringId = t ? t.offeringId : st.compose ? st.compose.offeringId : '';
    if (!party) return '';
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
  function composerHTML(st, side) {
    const btn = side === 'firm' ? 'cs-btn' : 'btn';
    const n = (st.draft || '').length;
    return `<div class="msg-compose">
      <label class="msg-label" for="msg-body">Message</label>
      <textarea id="msg-body" rows="4" maxlength="${I.LIMITS.body}" data-input="msg-draft">${h(st.draft || '')}</textarea>
      <div class="msg-compose-foot"><span class="msg-counter" id="msg-count">${n.toLocaleString('en-US')} / 4,000</span><button class="${btn} ${btn}-primary" type="button" data-action="msg-send">Send</button></div>
      ${st.error ? `<p class="msg-error" role="alert">${h(st.error)}</p>` : ''}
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
  function listHTML(ws, st, side, threads) {
    const unread = threads.filter((t) => unreadIn(ws, t, side));
    const shown = st.filter === 'unread' ? unread : threads;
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
  /** The firm's threads in the list. */
  const firmThreads = (ws) => I.threadsOf(ws);
  function paneHTML(ws, st, side) {
    if (st.compose && !st.compose.ready) return newHTML(ws, st, side);
    if (st.threadId || (st.compose && st.compose.ready)) return threadHTML(ws, st, side);
    return '';
  }
  function bodyHTML(ws, st, side, threads) {
    const pane = paneHTML(ws, st, side);
    return `${serverOn(ws) ? '' : `<p class="msg-note">${h(NO_SERVER)}</p>`}
      <div class="msg${pane ? ' is-open' : ''}" data-side="${side}">${listHTML(ws, st, side, threads)}<div class="msg-pane">${pane || '<p class="msg-empty msg-pane-empty">Choose a conversation.</p>'}</div></div>`;
  }
  NS.views['console-messages'] = {
    mode: 'console',
    edition: 'diy',
    render() {
      const ws = W();
      const st = ui('firm');
      const actions = '<button class="cs-btn" type="button" data-action="msg-new">New message</button>';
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
  NS.actions['msg-open'] = (el) => {
    const st = ui(sideNow());
    Object.assign(st, { threadId: el.getAttribute('data-id'), compose: null, error: '', warn: '', draft: '', correcting: '' });
    draw();
  };
  NS.actions['msg-back'] = () => {
    const st = ui(sideNow());
    Object.assign(st, { threadId: '', compose: null, broadcast: null, error: '', warn: '', correcting: '' });
    draw();
  };
  NS.actions['msg-filter'] = (el) => {
    ui('firm').filter = el.getAttribute('data-f') === 'unread' ? 'unread' : 'all';
    draw();
  };
  NS.actions['msg-new'] = () => {
    const side = sideNow();
    const st = ui(side);
    Object.assign(st, { threadId: '', broadcast: null, error: '', warn: '', draft: '', q: '', correcting: '', compose: { investorId: side === 'party' ? st.viewer : '', offeringId: '', ready: false } });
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
  /** The rules NS.inbox.send applies that a new conversation must meet before its thread is made. */
  function precheck(st, side) {
    if (!String(st.draft || '').trim() && !(st.attach || []).length) throw new Error('Write a message or attach a file.');
    if (String(st.draft || '').length > I.LIMITS.body) throw new Error('A message can be at most 4,000 characters.');
    return true;
  }
  NS.actions['msg-send'] = () => {
    const side = sideNow();
    const st = ui(side);
    const ws = W();
    const box = document.getElementById('msg-body');
    if (box) st.draft = box.value;
    st.error = '';
    try {
      let t = st.threadId ? I.ensure(ws).threads.find((x) => x.id === st.threadId) : null;
      // The thread of a new conversation is made only when its first message can go.
      if (!t && st.compose && st.compose.ready && precheck(st, side)) t = I.threadFor(ws, { kind: 'investor', id: st.compose.investorId }, st.compose.offeringId);
      if (!t) return;
      if (side === 'party' && t.party.id !== st.viewer) return;
      I.send(ws, { threadId: t.id, from: side, author: author(side), body: st.draft });
      Object.assign(st, { threadId: t.id, compose: null, draft: '', error: '' });
      NS.app.save(true);
    } catch (e) {
      st.error = String((e && e.message) || e);
    }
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
