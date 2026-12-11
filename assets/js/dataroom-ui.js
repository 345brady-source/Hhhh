/*
 * The data room's two pages (plan 14-06, D-02, MS-10 to MS-14, MS-16), self-serve edition: the console's Data room page
 * under Raise and the prospect's room page, which the preview opens with 'Open as this prospect'. Loaded by inbox.js after
 * the page (its PARTS, after watermark.js and dataroom.js).
 *
 * Every write goes through NS.dataroom (or NS.inbox for a question) and is saved with NS.app.save(true). In the preview
 * nothing here calls a server.
 *
 * Plan 14-12 (MS-11 to MS-15): on a page the integration server serves, with a team person signed in (NS.session), the
 * console's Data room page makes each change through the server's room routes first (/v1/rooms...), then records it in the
 * workspace with the server's ids (serverId), and merges what prospects did (GET .../activity) into the room every 60
 * seconds while the page is open, and at once when it opens. A prospect opens their personal link (#room-<token>,
 * ?server=<this server>) on their own device with no portal data: the room page is drawn from GET /v1/room, kept in memory
 * only (never browser storage), and every step goes to the server with the X-Room-Token header. Names, NDA text and notes are drawn as text only. Nothing in a room is deleted: a document is hidden with a
 * reason, an access is ended. Documents are drawn in the page from the stamped bytes (NS.watermark.stamp), never in an
 * iframe, embed or object. The pages' own state is S().ui.dr (console), S().ui.roomAs and S().ui.rv (room page), never
 * saved in the workspace.
 */
(function (NS) {
  'use strict';
  if (!NS || !NS.EDITION || !NS.EDITION.diy || !NS.dataroom || !NS.watermark) return;

  const D = NS.dataroom;
  const U = NS.ui;
  const h = U.h;
  const S = () => NS.state;
  const W = () => NS.state.ws;
  const CK = () => NS.consoleKit;

  const HEAD_LINE = "Share an offering's documents with prospects under an NDA, see who read them, and collect indications of interest.";
  const NO_SERVER = 'The data room is kept in this browser only. With your server connected, prospects open it on their own devices.';
  const SHOTS = 'Viewing in the page does not stop screenshots or photos; the watermark shows whose copy it was.';
  const S506B = 'Record how you know this person before inviting them (Rule 506(b)).';
  const LATE = 'A relationship that began with this offering is not pre-existing.';
  const LINK_LINE = 'Anyone with this link can ask for access with their name and email.';
  const BASIS_TICK = "I know enough about this person's finances and investing experience to judge whether this offering suits them";
  const IND_LEGEND = 'This is not an offer to sell or a commitment to buy. No money is requested or accepted. You can change or withdraw this at any time.';
  const TBC = '<span class="dr-tbc">To be confirmed</span>';
  const GONE = 'This page is not available.';
  const HOW = [
    ['investor', 'An investor in an earlier offering of ours'],
    ['relationship', 'A personal or business relationship'],
    ['introduced', 'Introduced by someone we know'],
    ['other', 'Other']
  ];
  const REGIME = { '506b': 'Rule 506(b)', '506c': 'Rule 506(c)', other: 'Other exemption' };
  const MB = 1048576;
  const HELD = 'Add your postal address on Portal and brand to email this invitation.';

  /* ---------- words ---------- */
  const isoNow = () => new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
  const dayOf = (iso) => String(iso || '').slice(0, 10);
  function dateText(iso) {
    const d = new Date(String(iso || '').length === 10 ? `${iso}T12:00:00Z` : iso);
    return isNaN(d) ? '' : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  }
  function whenText(iso) {
    const d = new Date(iso);
    return isNaN(d) ? '' : d.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  }
  const usd = (cents) => (NS.eligibility && NS.eligibility.usd ? NS.eligibility.usd(cents) : `$${(cents / 100).toLocaleString('en-US')}`);
  function sizeText(n) {
    if (n < 1024) return `${n} bytes`;
    if (n < MB) return `${Math.round(n / 1024)} KB`;
    return `${(n / MB).toFixed(1)} MB`;
  }
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many || `${one}s`}`;
  const offeringOf = (ws, id) => (ws.offerings || []).find((o) => o.id === id) || null;
  const roomName = (ws, room) => {
    const o = offeringOf(ws, room.offeringId);
    return o ? o.shortName || o.name : '';
  };
  /* ---------- plan 14-12: the server ---------- */
  /** The console on a page the server serves, with a team person signed in: the room routes take the session. */
  const served = () => !!(NS.session && NS.session.on && typeof NS.session.workspaceId === 'function' && NS.session.workspaceId());
  const api = (method, path, body) => NS.session.api(method, path, body);
  const portalPage = () => `${location.origin}${location.pathname}`;
  const roomPath = (room, rest) => `/v1/rooms/${encodeURIComponent(room.serverId)}${rest || ''}`;
  const onServer = (room) => served() && !!(room && room.serverId);
  function b64(u8) {
    let out = '';
    for (let i = 0; i < u8.length; i += 0x8000) out += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
    return btoa(out);
  }
  /** The legend under the room's title (the prospect's page adds 'To be confirmed'). */
  const legendText = (name) => `${name} shares these documents only with people it invites. This is not an offer to sell or a solicitation of an offer to buy.`;
  /** The firm as the server keeps it for the room: its name, where its notices go, its support address and postal address. */
  function firmBody(ws) {
    const t = ws.tenant;
    const me = NS.session && typeof NS.session.person === 'function' ? NS.session.person() : null;
    const support = (t.support && t.support.email) || '';
    return { name: t.name, notifyEmail: (me && me.email) || support, supportEmail: support, postalAddress: String(t.postalAddress || '') };
  }
  /** The invitation email's state on the prospect's row (the server's notice status). */
  function mailLine(p) {
    const st = p.linkStatus;
    if (!st) return '';
    if (st === 'sent') return `Link emailed to ${p.email}`;
    if (st === 'outbox') return 'Link saved in the server outbox (no SMTP settings yet).';
    if (st === 'held') return HELD;
    return 'The invitation email was not sent.';
  }

  /* ---------- plan 14-12: the preview's room notices, rendered and logged as simulated ---------- */
  const shownMail = {}; // the rendered message of each simulated log entry, kept while the page is open
  /** One notice the server would send, rendered (NS.emails), logged with status 'simulated'; resolves to the log entry's id. */
  function simulate(ws, kind, data, to) {
    const E = NS.emails;
    if (!E || !E.render || !E.log) return '';
    try {
      const m = E.render(kind, Object.assign({ firm: E.firmFromTenant(ws.tenant) }, data), { preview: true });
      const rec = E.log(ws, { kind, subject: m.subject, to, status: 'simulated', text: m.text, link: data.link || '' });
      shownMail[rec.id] = { m, to };
      return rec.id;
    } catch (e) {
      if (window.console) console.error(e);
      return '';
    }
  }
  /** The firm's notice that a prospect agreed to the NDA or changed their indication (no amount: emails.js room_activity). */
  function simulateActivity(ws, room, p, variant) {
    const off = offeringOf(ws, room.offeringId);
    return simulate(ws, 'room_activity', { variant, prospect: { name: p.name }, offering: { name: off ? off.name : '' }, link: `${portalPage()}#console-dataroom` }, (ws.tenant.support && ws.tenant.support.email) || ws.tenant.name);
  }
  const seeMail = (id, line) => (id && shownMail[id] ? `<p class="dr-mail" role="status">${h(line)} <button class="link-btn" type="button" data-action="dr-see-mail" data-id="${h(id)}">See the email</button></p>` : '');
  NS.actions['dr-see-mail'] = (el) => {
    const x = shownMail[el.getAttribute('data-id')];
    if (!x) return;
    const b = /<body style="([^"]*)">([\s\S]*)<\/body>/.exec(x.m.html);
    const inner = b ? b[2].replace(/(<a\b[^>]*?)\s+href="[^"]*"/g, '$1') : '';
    U.dialog(
      `<div class="dlg-head"><div><h2>${h(x.m.subject)}</h2><p>To ${h(x.to)} · ${h(NS.emails.SIMULATED)}</p></div><div class="dlg-actions"><button class="btn btn-small" type="button" data-action="close-dialog">Close</button></div></div><div class="dlg-body"><div class="eml-frame" style="${b ? b[1] : ''};max-width:100%;box-sizing:border-box;border:1px solid #e2e5e9;border-radius:6px;overflow-wrap:anywhere">${inner}</div></div>`,
      'dr-mail-dlg'
    );
  };
  const actor = () => String((NS.app.actor && NS.app.actor()) || '').trim() || W().tenant.shortName;
  const openClasses = (o) => ((o && o.classes) || []).filter((c) => !c.subscribedBy || dayOf(isoNow()) <= c.subscribedBy);
  const errText = (e) => String((e && e.message) || e);
  /** The period that ends a sentence after a name: none when the name already ends with one ("Fund II, L.P."). */
  const endDot = (s) => (/\.$/.test(String(s || '').trim()) ? '' : '.');

  /** The starter NDA: a draft the sponsor reviews with counsel before using it. */
  function starter(ws, off) {
    const firm = ws.tenant.legalName || ws.tenant.name;
    return [
      `${firm} shares the documents in this data room with you so that you can consider an investment in ${off ? off.name : 'this offering'}${off ? endDot(off.name) : '.'} By agreeing you undertake:`,
      '',
      '1. To keep the documents and what they contain confidential, and not to share them with anyone other than your own professional advisers, who must keep them confidential too.',
      '2. To use them only to decide whether to invest.',
      '3. Not to copy, photograph or forward them, except a copy this room lets you download.',
      `4. To destroy any copy you hold if ${firm} asks you to.`,
      '',
      'This agreement lasts two years from the day you agree to it.'
    ].join('\n');
  }

  /* ---------- console page state ---------- */
  function cui() {
    let s = S().ui.dr;
    if (!s) s = S().ui.dr = { roomId: '', opening: '', ndaEdit: false, inviteOpen: false, inv: null, hiding: '', error: '', notice: '' };
    if (s.roomId && !(W().rooms || []).some((r) => r.id === s.roomId)) s.roomId = '';
    return s;
  }
  const blankInvite = () => ({ name: '', email: '', how: '', intro: '', note: '', since: '', enough: false, error: '' });
  /** What keeps Invite disabled: the 506(b) basis sentence, or ''. */
  function inviteBlock(room, f) {
    if (room.regime !== '506b') return '';
    const ok = f.how && /^\d{4}-\d{2}-\d{2}$/.test(f.since) && f.enough && (f.how !== 'introduced' || f.intro.trim()) && (f.how !== 'other' || f.note.trim());
    return ok ? '' : S506B;
  }
  const lateNow = (room, f) => room.regime === '506b' && /^\d{4}-\d{2}-\d{2}$/.test(f.since) && f.since >= dayOf(room.openedAt);

  /* ---------- console: the offerings ---------- */
  function listHTML(ws, st) {
    D.ensure(ws);
    const offs = (ws.offerings || []).filter((o) => o.status === 'Raising' || ws.rooms.some((r) => r.offeringId === o.id));
    if (!offs.length) return CK().panel('Offerings', '<p class="cs-muted">No offering is raising. A data room opens for an offering that is raising.</p>');
    const cards = offs
      .map((o) => {
        const room = ws.rooms.find((r) => r.offeringId === o.id);
        const ok = D.allowed(o);
        const ex = String((o.structure || {}).exemption || '').trim() || 'No exemption chosen';
        let act;
        if (room) act = `<p class="dr-off-line">${h(plural(room.prospects.length, 'prospect'))} · ${h(plural(room.docs.filter((d) => !d.hiddenAt).length, 'document'))}</p><button class="cs-btn cs-btn-primary" type="button" data-action="dr-room" data-id="${h(room.id)}">Manage the data room</button>`;
        else if (ok.ok) act = st.opening === o.id ? openFormHTML(ws, o, st) : `<button class="cs-btn" type="button" data-action="dr-open-form" data-id="${h(o.id)}">Open a data room</button>`;
        else act = `<p class="cs-muted dr-off-line">${h(ok.reason)}</p>`;
        return `<li class="dr-off" data-id="${h(o.id)}"><div class="dr-off-head"><h3>${h(o.name)}</h3><p class="cs-muted">${h(ex)}</p></div>${act}</li>`;
      })
      .join('');
    return CK().panel('Offerings', `<ul class="dr-offs">${cards}</ul>`);
  }
  function openFormHTML(ws, o, st) {
    // Plan 14-12: the server keeps how a room's NDA is agreed from its opening, so with the server the choice is made here.
    const tpls = served() ? esignTemplates(ws) : [];
    const pick = tpls.length && st.openPick === 'esign' ? 'esign' : 'click';
    const radio = (v, label) => `<label class="cs-check" for="dr-open-mode-${v}"><input id="dr-open-mode-${v}" type="radio" name="dr-open-mode" value="${v}" data-change="dr-open-mode"${pick === v ? ' checked' : ''}><span>${label}</span></label>`;
    const how = tpls.length ? `<fieldset class="dr-nda-how"><legend>How prospects agree</legend>${radio('click', 'Click to agree')}${radio('esign', 'Sign with e-signature')}</fieldset>` : '';
    const nda =
      pick === 'esign'
        ? `<label class="cs-field" for="dr-open-tpl"><span>NDA template</span><select id="dr-open-tpl">${tpls.map((t) => `<option value="${h(t.id)}">${h(t.title)}</option>`).join('')}</select></label>`
        : `<label class="cs-field" for="dr-nda-title"><span>NDA title</span><input id="dr-nda-title" maxlength="120" value="Confidentiality agreement"></label>
      <label class="cs-field" for="dr-nda-text"><span>NDA text</span><textarea id="dr-nda-text" rows="10" maxlength="20000">${h(starter(ws, o))}</textarea><span class="cs-hint dr-starter">Starter text: To be confirmed by your counsel</span></label>`;
    return `<div class="dr-form" aria-label="Open a data room">
      ${how}${nda}
      <label class="cs-field" for="dr-download"><span>Download</span><select id="dr-download"><option value="off" selected>Off</option><option value="watermarked">Allow download of watermarked copies</option></select></label>
      ${st.error ? `<p class="cs-error" role="alert">${h(st.error)}</p>` : ''}
      <div class="cs-row dr-acts"><button class="cs-btn cs-btn-primary" type="button" data-action="dr-open" data-id="${h(o.id)}">Open the data room</button><button class="cs-btn" type="button" data-action="dr-open-cancel">Cancel</button></div>
    </div>`;
  }

  /* ---------- console: one room ---------- */
  /** The firm's E-sign templates (the E-sign page's), for an e-signed NDA (plan 14-07). */
  const esignTemplates = (ws) => (Array.isArray(ws.esignTemplates) ? ws.esignTemplates : []);
  /** The text of the last click-through version: where the text form starts when a room goes back to Click to agree. */
  const lastClickText = (room) => (room.ndaVersions.slice().reverse().find((v) => v.mode !== 'esign') || { text: '' }).text;
  function ndaHTML(ws, room, st) {
    const n = room.ndaVersions.length;
    const cur = room.ndaVersions[n - 1];
    const esign = room.nda.mode === 'esign';
    const pick = st.ndaPick || (esign ? 'esign' : 'click');
    const tplOf = (id) => esignTemplates(ws).find((t) => t.id === id);
    const radio = (v, label) => `<label class="cs-check" for="dr-nda-mode-${v}"><input id="dr-nda-mode-${v}" type="radio" name="dr-nda-mode" value="${v}" data-change="dr-nda-mode"${pick === v ? ' checked' : ''}><span>${label}</span></label>`;
    // Plan 14-12: the server keeps how prospects agree from the room's opening; only the NDA itself changes there.
    const how = onServer(room)
      ? `<p class="cs-muted dr-nda-how">How prospects agree: ${esign ? 'Sign with e-signature' : 'Click to agree'}</p>`
      : `<fieldset class="dr-nda-how"><legend>How prospects agree</legend>${radio('click', 'Click to agree')}${radio('esign', 'Sign with e-signature')}</fieldset>`;
    const list = esignTemplates(ws);
    const esignForm = list.length
      ? `<label class="cs-field" for="dr-nda-tpl"><span>NDA template</span><select id="dr-nda-tpl">${list.map((t) => `<option value="${h(t.id)}"${esign && room.nda.templateId === t.id ? ' selected' : ''}>${h(t.title)}</option>`).join('')}</select></label>
        ${st.error ? `<p class="cs-error" role="alert">${h(st.error)}</p>` : ''}
        <div class="cs-row dr-acts"><button class="cs-btn cs-btn-primary" type="button" data-action="dr-nda-esign">Use e-signature</button></div>`
      : '<p class="cs-hint">Add an NDA template on the E-sign page first.</p>';
    const body = st.ndaEdit
      ? `<div class="dr-form">
          <label class="cs-field" for="dr-nda-new-title"><span>NDA title</span><input id="dr-nda-new-title" maxlength="120" value="${h(room.nda.title)}"></label>
          <label class="cs-field" for="dr-nda-new-text"><span>NDA text</span><textarea id="dr-nda-new-text" rows="10" maxlength="20000">${h(esign ? lastClickText(room) : room.nda.text)}</textarea></label>
          <p class="cs-hint">Prospects agree to the new text before they see the documents again.</p>
          ${st.error ? `<p class="cs-error" role="alert">${h(st.error)}</p>` : ''}
          <div class="cs-row dr-acts"><button class="cs-btn cs-btn-primary" type="button" data-action="dr-nda-save">Save the new NDA</button><button class="cs-btn" type="button" data-action="dr-nda-cancel">Cancel</button></div>
        </div>`
      : `<p><strong>${h(room.nda.title)}</strong></p><p class="cs-muted">Version of ${h(dateText(cur.at))}${n > 1 ? ` (version ${n})` : ''}${esign ? ` · Signed with e-signature: ${h((tplOf(room.nda.templateId) || { title: room.nda.title }).title)}` : ''}</p>${how}${
          pick === 'esign' ? esignForm : `<div class="cs-row dr-acts"><button class="cs-btn" type="button" data-action="dr-nda-change">Change NDA</button></div>`
        }`;
    return CK().panel('NDA', body);
  }
  function docsHTML(ws, room, st) {
    const views = D.viewsOf(room);
    const rows = room.docs
      .map((d) => {
        const opens = views.filter((v) => v.docId === d.id).reduce((a, v) => a + v.opens, 0);
        const hidden = d.hiddenAt ? `<p class="dr-hidden">Hidden ${h(dateText(d.hiddenAt))} by ${h(d.hiddenBy)}${d.hiddenWhy ? `: ${h(d.hiddenWhy)}` : ''}</p>` : '';
        const ask =
          st.hiding === d.id
            ? `<div class="dr-form dr-hide-form"><label class="cs-field" for="dr-hide-why"><span>Why is it hidden?</span><input id="dr-hide-why" maxlength="200"></label><p class="cs-hint">Prospects no longer see it. It stays in the room’s record with its views.</p><div class="cs-row dr-acts"><button class="cs-btn cs-btn-primary" type="button" data-action="dr-hide" data-id="${h(d.id)}">Hide</button><button class="cs-btn" type="button" data-action="dr-hide-cancel">Cancel</button></div></div>`
            : '';
        return `<li class="dr-doc${d.hiddenAt ? ' is-hidden' : ''}" data-id="${h(d.id)}">
          <div class="dr-doc-main"><strong>${h(d.title)}</strong><span class="cs-muted">${h(plural(d.pages, 'page'))} · ${h(sizeText(d.size))} · ${h(plural(opens, 'view'))}</span>${hidden}</div>
          ${!d.hiddenAt && st.hiding !== d.id ? `<button class="cs-btn cs-btn-small" type="button" data-action="dr-hide-ask" data-id="${h(d.id)}">Hide</button>` : ''}
          ${ask}
        </li>`;
      })
      .join('');
    const up = `<label class="cs-btn dr-upload-btn" for="dr-upload">Upload PDF</label><input type="file" id="dr-upload" class="dr-file-input" accept=".pdf,application/pdf" data-change="dr-upload">`;
    return CK().panel(
      'Documents',
      `<p class="cs-hint">${h(SHOTS)}</p>${rows ? `<ul class="dr-docs">${rows}</ul>` : '<p class="cs-muted">No documents yet.</p>'}${st.upError ? `<p class="cs-error" role="alert">${h(st.upError)}</p>` : ''}`,
      `<div class="dr-panel-acts">${up}</div>`
    );
  }
  function basisText(p) {
    const b = p.basis;
    if (!b) return 'Not recorded';
    if (b.kind === 'open') return 'Asked through the shared link';
    const how = (HOW.find((x) => x[0] === b.kind) || [0, b.kind])[1];
    const extra = b.kind === 'introduced' && b.introducedBy ? ` (${b.introducedBy})` : b.kind === 'other' && b.note ? ` (${b.note})` : '';
    return `${how}${extra}${b.since ? `, since ${dateText(b.since)}` : ''}`;
  }
  function ndaState(room, p) {
    const last = p.assents[p.assents.length - 1];
    if (D.agreed(room, p) && last.mode === 'esign') return `NDA signed ${dateText(last.at)}`;
    if (D.agreed(room, p)) return `NDA agreed ${dateText(last.at)}`;
    return p.assents.length ? 'New version not agreed' : 'NDA not agreed';
  }
  /** The envelope of the prospect's e-signed assent to the NDA in use, or ''. */
  const signedEnv = (room, p) => {
    const last = p.assents[p.assents.length - 1];
    return D.agreed(room, p) && last.mode === 'esign' ? last.envelopeId : '';
  };
  function interestText(p) {
    const list = p.interest || [];
    if (!list.length) return 'None';
    const last = list[list.length - 1];
    if (last.kind === 'withdrawn') return `Withdrawn ${dateText(last.at)}`;
    return `${last.cents != null ? usd(last.cents) : 'No amount given'}${last.cls ? ` in ${last.cls}` : ''} (${dateText(last.at)})`;
  }
  function prospectsHTML(ws, room, st) {
    const views = D.viewsOf(room);
    const off = offeringOf(ws, room.offeringId);
    const rows = room.prospects
      .map((p) => {
        const mine = views.filter((v) => v.prospectId === p.id);
        const opens = mine.reduce((a, v) => a + v.opens, 0);
        const pages = mine.reduce((a, v) => Math.max(a, v.pages), 0);
        const last = mine.reduce((a, v) => (v.last > a ? v.last : a), '');
        const acc = D.access(ws, room.id, p.id).ok;
        const access = p.endedAt ? `Ended ${dateText(p.endedAt)}` : acc ? `Open until ${dateText(p.expiresAt)}` : `Expired ${dateText(p.expiresAt)}`;
        const cls = (off && openClasses(off).find((c) => c.id === (D.current(p) || {}).cls)) || null;
        return `<li class="dr-pros" data-id="${h(p.id)}">
          <div class="dr-pros-head"><strong>${h(p.name)}</strong><span class="cs-muted">${h(p.email)}</span></div>
          <dl class="dr-kv">
            <div><dt>How you know them</dt><dd>${h(basisText(p))}</dd></div>
            <div><dt>Invited</dt><dd>${h(dateText(p.invitedAt))}${p.basis && p.basis.kind === 'open' ? '' : onServer(room) ? (mailLine(p) ? ` · ${h(mailLine(p))}` : '') : ' · Personal link (simulated in this demo)'}</dd></div>
            <div><dt>NDA</dt><dd>${h(ndaState(room, p))}${signedEnv(room, p) ? ` · <a href="#console-envelope-${h(signedEnv(room, p))}">Signed NDA</a>` : ''}</dd></div>
            <div><dt>Last view</dt><dd>${opens ? `${h(whenText(last))} · ${h(plural(opens, 'view'))}, ${h(plural(pages, 'page'))}` : 'None'}</dd></div>
            <div><dt>Indication</dt><dd>${h(interestText(p).replace(/ in ([^ (]+)/, cls ? ` in ${cls.name}` : ' in $1'))}</dd></div>
            <div><dt>Access</dt><dd>${h(access)}${p.subscribeInvitedAt ? ` · Invited to subscribe ${h(dateText(p.subscribeInvitedAt))}` : ''}</dd></div>
          </dl>
          <div class="cs-row dr-acts">
            ${acc && !onServer(room) ? `<button class="cs-btn cs-btn-small" type="button" data-action="dr-as" data-id="${h(p.id)}">Open as this prospect</button>` : ''}
            <button class="cs-btn cs-btn-small" type="button" data-action="dr-sub" data-id="${h(p.id)}">Invite to subscribe</button>
            <button class="cs-btn cs-btn-small" type="button" data-action="dr-msg" data-id="${h(p.id)}">Message</button>
            ${acc && onServer(room) && p.serverId ? `<button class="cs-btn cs-btn-small" type="button" data-action="dr-relink" data-id="${h(p.id)}">New link</button>` : ''}
            ${p.endedAt ? '' : `<button class="cs-btn cs-btn-small" type="button" data-action="dr-end" data-id="${h(p.id)}">End access</button>`}
          </div>
        </li>`;
      })
      .join('');
    const form = st.inviteOpen ? inviteFormHTML(room, st.inv || (st.inv = blankInvite())) : '';
    return CK().panel(
      'Prospects',
      `${form}${rows ? `<ul class="dr-prospects">${rows}</ul>` : '<p class="cs-muted">No prospects yet.</p>'}`,
      `<div class="dr-panel-acts"><button class="cs-btn" type="button" data-action="dr-invite-form" aria-expanded="${!!st.inviteOpen}">${st.inviteOpen ? 'Close' : 'Invite a prospect'}</button></div>`
    );
  }
  function inviteFormHTML(room, f) {
    const block = inviteBlock(room, f);
    const basis =
      room.regime === '506b'
        ? `<label class="cs-field" for="dr-p-how"><span>How you know this person</span><select id="dr-p-how" data-change="dr-inv-how"><option value=""${f.how ? '' : ' selected'}>Choose</option>${HOW.map(([k, l]) => `<option value="${k}"${f.how === k ? ' selected' : ''}>${h(l)}</option>`).join('')}</select></label>
          ${f.how === 'introduced' ? `<label class="cs-field" for="dr-p-intro"><span>Introduced by</span><input id="dr-p-intro" maxlength="120" value="${h(f.intro)}" data-input="dr-inv" data-k="intro"></label>` : ''}
          ${f.how === 'other' ? `<label class="cs-field" for="dr-p-note"><span>Note</span><input id="dr-p-note" maxlength="200" value="${h(f.note)}" data-input="dr-inv" data-k="note"></label>` : ''}
          <label class="cs-field" for="dr-p-since"><span>Since</span><input id="dr-p-since" type="date" value="${h(f.since)}" data-input="dr-inv" data-change="dr-inv" data-k="since"></label>
          <p class="cs-hint cs-hint-warn dr-late" id="dr-late"${lateNow(room, f) ? '' : ' hidden'}>${h(LATE)}</p>
          <label class="cs-check dr-enough" for="dr-p-enough"><input id="dr-p-enough" type="checkbox" data-change="dr-inv" data-k="enough"${f.enough ? ' checked' : ''}><span>${h(BASIS_TICK)} ${TBC}</span></label>`
        : '';
    return `<div class="dr-form dr-invite" aria-label="Invite a prospect">
      <label class="cs-field" for="dr-p-name"><span>Name</span><input id="dr-p-name" maxlength="120" autocomplete="off" value="${h(f.name)}" data-input="dr-inv" data-k="name"></label>
      <label class="cs-field" for="dr-p-email"><span>Email</span><input id="dr-p-email" type="email" maxlength="120" autocomplete="off" value="${h(f.email)}" data-input="dr-inv" data-k="email"></label>
      ${basis}
      <p class="cs-hint dr-why" id="dr-invite-why"${block ? '' : ' hidden'}>${h(block || S506B)}</p>
      ${f.error ? `<p class="cs-error" role="alert">${h(f.error)}</p>` : ''}
      <div class="cs-row dr-acts"><button class="cs-btn cs-btn-primary" type="button" data-action="dr-invite"${block ? ' disabled aria-describedby="dr-invite-why"' : ''}>Invite</button></div>
    </div>`;
  }
  function activityHTML(ws, room) {
    const views = D.viewsOf(room);
    if (!views.length) return CK().panel('Activity', '<p class="cs-muted">No views yet.</p>');
    const name = (id) => (room.prospects.find((p) => p.id === id) || {}).name || id;
    const title = (id) => (room.docs.find((d) => d.id === id) || {}).title || id;
    const byProspect = room.prospects
      .map((p) => {
        const mine = views.filter((v) => v.prospectId === p.id);
        if (!mine.length) return '';
        return `<li><strong>${h(p.name)}</strong>: ${mine.map((v) => `${h(title(v.docId))}, ${h(plural(v.opens, 'view'))}, ${h(plural(v.pages, 'page'))}, ${h(plural(v.seconds, 'second'))}, last ${h(whenText(v.last))}`).join('; ')}</li>`;
      })
      .join('');
    const byDoc = room.docs
      .map((d) => {
        const mine = views.filter((v) => v.docId === d.id);
        if (!mine.length) return '';
        return `<li><strong>${h(d.title)}</strong>: ${mine.map((v) => `${h(name(v.prospectId))}, ${h(plural(v.opens, 'view'))}`).join('; ')}</li>`;
      })
      .join('');
    return CK().panel('Activity', `<div class="dr-activity"><h3>By prospect</h3><ul>${byProspect}</ul><h3>By document</h3><ul>${byDoc}</ul></div>`);
  }
  function roomHTML(ws, room, st) {
    const off = offeringOf(ws, room.offeringId);
    const pl = D.pipeline(ws, room.offeringId);
    const link =
      room.regime === '506b'
        ? ''
        : CK().panel(
            'Shared link',
            `<label class="cs-check" for="dr-link"><input id="dr-link" type="checkbox" data-change="dr-link"${room.openLink ? ' checked' : ''}><span>Shared link</span></label><p class="cs-hint">${h(LINK_LINE)}</p>${
              !room.openLink ? '' : !onServer(room) ? '<p class="cs-muted">Shared link (simulated in this demo)</p>' : st.openLinkUrl ? `<label class="cs-field" for="dr-link-url"><span>Shared link</span><input id="dr-link-url" readonly value="${h(st.openLinkUrl)}"></label>` : '<p class="cs-muted">The shared link is on. To see it again, turn it off and on: a new link is made and the earlier one stops.</p>'
            }`
          );
    return `<div class="dr-room" data-room="${h(room.id)}">
      <div class="dr-room-head"><button class="cs-btn cs-btn-small" type="button" data-action="dr-list">All offerings</button><div><h2>${h(off ? off.name : room.offeringId)}</h2><p class="cs-muted">${h(REGIME[room.regime] || room.regime)} · Download ${room.download === 'watermarked' ? 'of watermarked copies allowed' : 'off'}</p></div><button class="cs-btn cs-btn-small" type="button" data-action="dr-record">Download the data room record</button></div>
      ${st.recLine ? `<p class="cs-hint" role="status">${h(st.recLine)}</p>` : ''}
      <p class="dr-pipeline">Indicated: ${h(usd(pl.cents))} from ${h(plural(pl.indicated, 'prospect'))}. Not part of capital raised.</p>
      ${st.notice ? `<p class="cs-hint" role="status">${h(st.notice)}</p>` : ''}
      ${seeMail(st.mail, st.mailLine || '')}
      ${ndaHTML(ws, room, st)}
      ${docsHTML(ws, room, st)}
      ${prospectsHTML(ws, room, st)}
      ${link}
      ${activityHTML(ws, room)}
    </div>`;
  }

  NS.views['console-dataroom'] = {
    mode: 'console',
    edition: 'diy',
    render() {
      const ws = W();
      const st = cui();
      const room = st.roomId ? ws.rooms.find((r) => r.id === st.roomId) : null;
      const notes = `${served() ? '' : `<p class="dr-note">${h(NO_SERVER)}</p>`}<p class="dr-note">${h(SHOTS)}</p>`;
      return CK().shell(`${CK().head('Data room', h(HEAD_LINE))}<div class="dr">${notes}${room ? roomHTML(ws, room, st) : listHTML(ws, st)}</div>`, 'console-dataroom');
    },
    after: startTicks
  };

  /* ---------- plan 14-12: what prospects did, merged from the server ---------- */
  let ticker = null;
  let merging = false;
  /** Every room the server keeps: its activity since the last order merged, applied through NS.dataroom.merge. */
  async function mergeAll() {
    const ws = W();
    if (merging || !served() || !ws) return;
    merging = true;
    let added = 0;
    try {
      for (const room of (ws.rooms || []).filter((r) => r.serverId)) {
        for (let n = 0; n < 50; n++) {
          const since = (room.sync && room.sync.order) || 0;
          const r = await api('GET', roomPath(room, `/activity?since=${since}`));
          added += D.merge(ws, room.id, (r && r.items) || []).added;
          if (!r || !r.more) break;
        }
      }
    } catch (e) {
      /* the next tick tries again */
    } finally {
      merging = false;
    }
    if (added && W() === ws) {
      NS.app.save(true);
      if (S().route === 'console-dataroom') draw();
    }
  }
  /** While the Data room page is open: a merge at once when it opens, then one every 60 seconds. */
  function startTicks() {
    if (!served() || ticker) return;
    ticker = setInterval(() => {
      if (S().route !== 'console-dataroom') return stopTicks();
      mergeAll();
    }, 60000);
    mergeAll();
  }
  function stopTicks() {
    if (ticker) clearInterval(ticker);
    ticker = null;
  }
  window.addEventListener('hashchange', () => {
    if (S().route !== 'console-dataroom') stopTicks();
  });

  /* ---------- console actions ---------- */
  const draw = () => NS.app.render();
  const saveDraw = () => {
    NS.app.save(true);
    draw();
  };
  const roomNow = () => W().rooms.find((r) => r.id === cui().roomId);
  NS.actions['dr-list'] = () => {
    Object.assign(cui(), { recLine: '', roomId: '', opening: '', ndaEdit: false, ndaPick: '', inviteOpen: false, inv: null, hiding: '', error: '', notice: '', upError: '' });
    draw();
  };
  NS.actions['dr-room'] = (el) => {
    Object.assign(cui(), { recLine: '', roomId: el.getAttribute('data-id'), opening: '', ndaEdit: false, ndaPick: '', inviteOpen: false, inv: null, hiding: '', error: '', notice: '', upError: '', mail: '' });
    draw();
  };
  /* Plan 14-10 (MS-08): the room's record as one zip, with the chain line under the room's head. */
  NS.actions['dr-record'] = async () => {
    const ws = W();
    const room = roomNow();
    if (!room) return;
    const getBytes = async (id) => {
      try {
        const blob = await NS.ops.files.get(id);
        return blob ? new Uint8Array(await blob.arrayBuffer()) : null;
      } catch (e) {
        return null;
      }
    };
    let r;
    try {
      r = await D.roomRecord(ws, room.id, getBytes);
    } catch (e) {
      return U.toast(String((e && e.message) || e));
    }
    cui().recLine = r.chain.ok ? `Chain verified (${r.chain.events} events).` : r.chain.brokenAt ? `Chain broken at entry ${r.chain.brokenAt}.` : `Record check failed: ${r.chain.reason}`;
    saveDraw();
    U.download(r.name, r.bytes, { mime: 'application/zip' });
  };
  NS.actions['dr-open-form'] = (el) => {
    Object.assign(cui(), { opening: el.getAttribute('data-id'), error: '' });
    draw();
  };
  NS.actions['dr-open-cancel'] = () => {
    Object.assign(cui(), { opening: '', error: '' });
    draw();
  };
  NS.changes['dr-open-mode'] = (el) => {
    Object.assign(cui(), { openPick: el.value === 'esign' ? 'esign' : 'click', error: '' });
    draw();
  };
  /** An e-signed NDA as the server takes it: the template's fields and its PDF (as plan 14-07's room holds them). */
  async function esignBody(tpl) {
    const blob = await NS.ops.files.get(tpl.docId);
    if (!blob) throw new Error(NS.esign && NS.esign.lostText ? NS.esign.lostText('the NDA template') : 'This browser did not keep the NDA template.');
    return { mode: 'esign', title: tpl.title, template: { title: tpl.title, roles: tpl.roles, fields: tpl.fields, pages: tpl.pages, pageSizes: tpl.pageSizes, sha256: tpl.sha256 }, pdf: b64(new Uint8Array(await blob.arrayBuffer())) };
  }
  NS.actions['dr-open'] = async (el) => {
    const st = cui();
    const ws = W();
    const val = (id) => (document.getElementById(id) || {}).value || '';
    if (st.busy) return;
    const offId = el.getAttribute('data-id');
    try {
      const opts = { ndaTitle: val('dr-nda-title'), ndaText: val('dr-nda-text'), download: val('dr-download') || 'off', by: actor() };
      if (served()) {
        const off = offeringOf(ws, offId);
        const ok = D.allowed(off || {});
        if (!off || !ok.ok) throw new Error(off ? ok.reason : 'No such offering.');
        let nda;
        if (st.openPick === 'esign' && esignTemplates(ws).length) {
          const tpl = esignTemplates(ws).find((t) => t.id === val('dr-open-tpl'));
          if (!tpl) throw new Error('Choose the NDA template to be signed.');
          Object.assign(opts, { ndaMode: 'esign', templateId: tpl.id, version: tpl.sha256, ndaTitle: tpl.title });
          nda = await esignBody(tpl);
        } else {
          if (!opts.ndaText.trim()) throw new Error('Add the NDA text.');
          nda = { title: opts.ndaTitle, text: opts.ndaText };
        }
        st.busy = true;
        const r = await api('POST', '/v1/rooms', { offering: { id: off.id, name: off.name, exemption: String((off.structure || {}).exemption || '') }, firm: firmBody(ws), nda, download: opts.download, legend: legendText(ws.tenant.name) });
        opts.serverId = r.id;
      }
      const room = D.open(ws, offId, opts);
      Object.assign(st, { roomId: room.id, opening: '', error: '', openPick: '' });
      saveDraw();
    } catch (e) {
      st.error = errText(e);
      draw();
    } finally {
      st.busy = false;
    }
  };
  NS.actions['dr-nda-change'] = () => {
    Object.assign(cui(), { ndaEdit: true, error: '', notice: '' });
    draw();
  };
  NS.actions['dr-nda-cancel'] = () => {
    Object.assign(cui(), { ndaEdit: false, error: '' });
    draw();
  };
  NS.changes['dr-nda-mode'] = (el) => {
    Object.assign(cui(), { ndaPick: el.value === 'esign' ? 'esign' : 'click', ndaEdit: false, error: '', notice: '' });
    draw();
  };
  NS.actions['dr-nda-esign'] = async () => {
    const st = cui();
    const tpl = esignTemplates(W()).find((t) => t.id === ((document.getElementById('dr-nda-tpl') || {}).value || ''));
    try {
      if (!tpl) throw new Error('Choose the NDA template to be signed.');
      const room = roomNow();
      if (onServer(room)) await api('POST', roomPath(room, '/nda'), await esignBody(tpl));
      D.setNda(W(), st.roomId, { mode: 'esign', templateId: tpl.id, title: tpl.title, version: tpl.sha256, by: actor() });
      Object.assign(st, { ndaPick: '', error: '', notice: 'The NDA is now signed with e-signature. Prospects sign it before they see the documents again.' });
      saveDraw();
    } catch (e) {
      st.error = errText(e);
      draw();
    }
  };
  NS.actions['dr-nda-save'] = async () => {
    const st = cui();
    const val = (id) => (document.getElementById(id) || {}).value || '';
    try {
      const room = roomNow();
      if (onServer(room)) await api('POST', roomPath(room, '/nda'), { title: val('dr-nda-new-title'), text: val('dr-nda-new-text') });
      D.setNda(W(), st.roomId, { title: val('dr-nda-new-title'), text: val('dr-nda-new-text'), by: actor() });
      Object.assign(st, { ndaEdit: false, ndaPick: '', error: '', notice: 'The NDA is changed. Prospects agree to the new text before they see the documents again.' });
      saveDraw();
    } catch (e) {
      st.error = errText(e);
      draw();
    }
  };
  /** A PDF chosen for the room: its bytes stored under the document's id, then the document added. */
  NS.changes['dr-upload'] = async (el) => {
    const st = cui();
    const room = roomNow();
    const f = el.files && el.files[0];
    el.value = '';
    st.upError = '';
    if (!room || !f) return;
    try {
      const bytes = new Uint8Array(await f.arrayBuffer());
      const isPdf = bytes.length > 5 && String.fromCharCode.apply(null, bytes.subarray(0, 5)) === '%PDF-';
      if (!isPdf) throw new Error('Data room documents are PDF files.');
      if (bytes.length > D.RULES.MAX_BYTES) throw new Error(`${f.name} is larger than 25 MB.`);
      let pages = 0;
      try {
        const L = await NS.esignKit.writer();
        pages = (await L.PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false })).getPageCount();
      } catch (e) {
        throw new Error('This PDF could not be read.');
      }
      const id = `rd-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
      const title = f.name.replace(/\.pdf$/i, '');
      const r = onServer(room) ? await api('POST', roomPath(room, '/documents'), { fileName: f.name, title, pdf: b64(bytes) }) : null;
      await NS.ops.files.put(id, new Blob([bytes], { type: 'application/pdf' }));
      D.addDoc(W(), room.id, { id, title, fileName: f.name, type: 'application/pdf', size: bytes.length, sha256: NS.audit.sha256(bytes), pages, by: actor(), serverId: r ? r.id : '' });
      NS.app.save(true);
    } catch (e) {
      st.upError = errText(e);
    }
    draw();
  };
  NS.actions['dr-hide-ask'] = (el) => {
    cui().hiding = el.getAttribute('data-id');
    draw();
    const box = document.getElementById('dr-hide-why');
    if (box) box.focus();
  };
  NS.actions['dr-hide-cancel'] = () => {
    cui().hiding = '';
    draw();
  };
  NS.actions['dr-hide'] = async (el) => {
    const st = cui();
    const why = String((document.getElementById('dr-hide-why') || {}).value || '').trim();
    if (!why) {
      st.upError = 'Say why the document is hidden.';
      return draw();
    }
    try {
      const room = roomNow();
      const doc = room && room.docs.find((d) => d.id === el.getAttribute('data-id'));
      if (onServer(room) && doc && doc.serverId) await api('POST', roomPath(room, `/documents/${encodeURIComponent(doc.serverId)}/hide`), { why });
      D.hideDoc(W(), st.roomId, el.getAttribute('data-id'), { by: actor(), why });
      Object.assign(st, { hiding: '', upError: '' });
      saveDraw();
    } catch (e) {
      st.upError = errText(e);
      draw();
    }
  };
  NS.actions['dr-invite-form'] = () => {
    const st = cui();
    st.inviteOpen = !st.inviteOpen;
    st.inv = blankInvite();
    draw();
    const box = document.getElementById('dr-p-name');
    if (box) box.focus();
  };
  /** Keeps Invite's state, its reason and the warning in step with the form without drawing it again. */
  function syncInvite() {
    const room = roomNow();
    const f = cui().inv;
    if (!room || !f) return;
    const block = inviteBlock(room, f);
    const btn = document.querySelector('[data-action="dr-invite"]');
    if (btn) {
      btn.disabled = !!block;
      if (block) btn.setAttribute('aria-describedby', 'dr-invite-why');
      else btn.removeAttribute('aria-describedby');
    }
    const why = document.getElementById('dr-invite-why');
    if (why) why.hidden = !block;
    const late = document.getElementById('dr-late');
    if (late) late.hidden = !lateNow(room, f);
  }
  NS.changes['dr-inv'] = (el) => {
    const f = cui().inv;
    if (!f) return;
    const k = el.getAttribute('data-k');
    if (k === 'enough') f.enough = !!el.checked;
    else if (k) f[k] = el.value;
    syncInvite();
  };
  NS.changes['dr-inv-how'] = (el) => {
    const f = cui().inv;
    if (!f) return;
    ['name', 'email', 'intro', 'note', 'since'].forEach((k) => {
      const box = document.querySelector(`[data-k="${k}"]`);
      if (box) f[k] = box.value;
    });
    f.how = el.value;
    draw();
    const sel = document.getElementById('dr-p-how');
    if (sel) sel.focus();
  };
  NS.actions['dr-invite'] = async () => {
    const st = cui();
    const room = roomNow();
    const f = st.inv;
    if (!room || !f || inviteBlock(room, f)) return;
    if (st.busy) return;
    try {
      const basis = room.regime === '506b' ? { kind: f.how, since: f.since, introducedBy: f.intro, note: f.note, enough: f.enough } : null;
      let sent = null;
      if (onServer(room)) {
        // The page's own check above; the server checks again and answers with its own sentence (422) when it refuses.
        st.busy = true;
        sent = await api('POST', roomPath(room, '/prospects'), { name: f.name, email: f.email, basis, portalUrl: portalPage() });
      }
      const r = D.addProspect(W(), room.id, { name: f.name, email: f.email, basis, by: actor(), serverId: sent ? sent.prospectId : '' });
      if (sent) r.prospect.linkStatus = String(sent.notice || '');
      const said = sent ? mailLine(r.prospect) : `Invitation email to ${r.prospect.name} with a personal link (simulated in this demo)`;
      const off = offeringOf(W(), room.offeringId);
      const mail = sent ? '' : simulate(W(), 'room_invite', { variant: 'personal', prospect: { name: r.prospect.name }, offering: { name: off ? off.name : '' }, link: `${portalPage()}#room`, expiresAt: r.prospect.expiresAt }, r.prospect.email);
      Object.assign(st, { inviteOpen: false, inv: null, notice: r.warning ? `${r.prospect.name} is invited. ${r.warning}` : '', mail, mailLine: said });
      NS.app.save(true);
      U.toast(said);
      draw();
    } catch (e) {
      f.error = errText(e);
      draw();
    } finally {
      st.busy = false;
    }
  };
  NS.changes['dr-link'] = async (el) => {
    const st = cui();
    const on = !!el.checked;
    try {
      const room = roomNow();
      if (onServer(room)) {
        // The shared link is shown while this page is open; the server keeps only its fingerprint.
        const r = await api('POST', roomPath(room, '/open-link'), { on, portalUrl: portalPage() });
        st.openLinkUrl = on ? String((r && r.link) || '') : '';
      }
      D.setOpenLink(W(), st.roomId, on, { by: actor() });
      saveDraw();
    } catch (e) {
      el.checked = !on;
      st.error = errText(e);
      draw();
    }
  };
  /** New link: the server stops the prospect's earlier link and emails a new one. */
  NS.actions['dr-relink'] = async (el) => {
    const st = cui();
    const room = roomNow();
    const p = room && room.prospects.find((x) => x.id === el.getAttribute('data-id'));
    if (!onServer(room) || !p || !p.serverId || st.busy) return;
    st.busy = true;
    try {
      const r = await api('POST', roomPath(room, `/prospects/${encodeURIComponent(p.serverId)}/link`), { portalUrl: portalPage() });
      p.linkStatus = String(r.notice || '');
      st.notice = `${p.name}'s earlier link no longer opens the room. ${mailLine(p)}`;
      NS.app.save(true);
    } catch (e) {
      st.notice = errText(e);
    }
    st.busy = false;
    draw();
  };
  NS.actions['dr-end'] = async (el) => {
    const st = cui();
    try {
      const room = roomNow();
      const p = room && room.prospects.find((x) => x.id === el.getAttribute('data-id'));
      if (onServer(room) && p && p.serverId) await api('POST', roomPath(room, `/prospects/${encodeURIComponent(p.serverId)}/end`), {});
      D.endAccess(W(), st.roomId, el.getAttribute('data-id'), { by: actor() });
      saveDraw();
    } catch (e) {
      st.notice = errText(e);
      draw();
    }
  };
  NS.actions['dr-as'] = (el) => {
    S().ui.roomAs = { roomId: cui().roomId, prospectId: el.getAttribute('data-id') };
    S().ui.rv = null;
    NS.app.go('room');
  };
  NS.actions['dr-sub'] = (el) => {
    const st = cui();
    const ws = W();
    try {
      S().ui.inv8 = D.inviteDraft(ws, st.roomId, el.getAttribute('data-id'));
      S().ui.inviteOpen = true;
      D.markSubscribeInvited(ws, st.roomId, el.getAttribute('data-id'), { by: actor() });
      NS.app.save(true);
      NS.app.go('console-investors');
    } catch (e) {
      st.notice = errText(e);
      draw();
    }
  };
  NS.actions['dr-msg'] = (el) => {
    const ws = W();
    const t = NS.inbox.threadFor(ws, { kind: 'prospect', id: el.getAttribute('data-id') }, '');
    NS.app.save(true);
    S().ui.msg = { side: 'firm', viewer: '', threadId: t.id, bcId: '', filter: 'all', draft: '', attach: [], broadcast: null, picker: null, compose: null, error: '', warn: '', correcting: '', q: '' };
    NS.app.go('console-messages');
  };

  /* ---------- the prospect's page ---------- */
  /** The room and prospect the preview opened, or null. */
  function who() {
    const a = S().ui.roomAs;
    const ws = W();
    if (!a || !ws) return null;
    const room = (ws.rooms || []).find((r) => r.id === a.roomId);
    const p = room && room.prospects.find((x) => x.id === a.prospectId);
    return p ? { ws, room, p, off: offeringOf(ws, room.offeringId) } : null;
  }
  function rv() {
    const a = S().ui.roomAs || {};
    let s = S().ui.rv;
    if (!s || s.key !== `${a.roomId}|${a.prospectId}`) s = S().ui.rv = { key: `${a.roomId}|${a.prospectId}`, error: '', indError: '', qError: '', qWarn: '', qDraft: '', shown: null };
    return s;
  }
  // In the preview the way back to the console sits in the page's head, which stays on screen.
  const bar = () => '<a class="dr-back" href="#console-dataroom">Back to the data room</a>';
  // plan 19-20: the header row on the theme's header tokens (.ip-fl-head) and the logo for dark grounds where it is dark
  const headLogo = (t) => NS.brand.lockup(t, { dark: !!(NS.frame && NS.frame.headDark && NS.frame.headDark(t)) });
  function roomPage(ws, off, inner) {
    const t = ws.tenant;
    return `<div class="pt pt-auth dr-rv">
      <header class="pt-head ip-fl-head"><div class="pt-head-in"><span class="pt-logo">${NS.brand && NS.brand.lockup ? headLogo(t) : h(t.name)}</span>${bar()}</div></header>
      <main class="pt-main" id="main" tabindex="-1"><div class="pt-wrap dr-rv-wrap">${inner}</div></main>
    </div>`;
  }
  function ndaBoxHTML(room, p, st) {
    const again = p.assents.length && !D.agreed(room, p);
    return `<section class="dr-sec" aria-label="Confidentiality agreement">
      ${again ? '<p class="dr-again" role="status">The agreement has changed. Read it and agree again to open the documents.</p>' : ''}
      <h2>${h(room.nda.title)}</h2>
      <div class="dr-nda-box" tabindex="0" role="document" aria-label="${h(room.nda.title)}">${h(room.nda.text)}</div>
      <label class="field" for="dr-a-name"><span>Type your full name</span><input id="dr-a-name" maxlength="120" autocomplete="name"></label>
      <label class="dr-tick" for="dr-a-tick"><input id="dr-a-tick" type="checkbox"><span>I agree to keep these documents confidential under the agreement above</span></label>
      ${st.error ? `<p class="field-error" role="alert">${h(st.error)}</p>` : ''}
      <div class="ob-actions"><button class="btn btn-primary" type="button" data-action="dr-agree">Agree and open the documents</button></div>
    </section>`;
  }
  /** An e-signed NDA (plan 14-07): the prospect signs the firm's E-sign template inside this page. */
  function signBoxHTML(ws, room, p, st) {
    const again = p.assents.length && !D.agreed(room, p);
    const env = st.signing ? (ws.envelopes || []).find((e) => e.id === st.signing && e.room && e.room.id === room.id && e.room.prospectId === p.id) : null;
    const s = env && env.signers.find((x) => x.prospectId === p.id);
    if (env && s && env.status === 'sent') return `<section class="dr-sec dr-sign" aria-label="Review and sign the NDA"><h2>Review and sign the NDA</h2>${NS.esign.embedSigner(env.id, s.id, 'dr-sign-back')}</section>`;
    return `<section class="dr-sec" aria-label="Review and sign the NDA">
      ${again ? '<p class="dr-again" role="status">The agreement has changed. Read it and agree again to open the documents.</p>' : ''}
      <h2>${h(room.nda.title)}</h2>
      ${st.error ? `<p class="field-error" role="alert">${h(st.error)}</p>` : ''}
      <div class="ob-actions"><button class="btn btn-primary" type="button" data-action="dr-sign-start">Review and sign the NDA</button></div>
    </section>`;
  }
  function docsListHTML(ws, room, p) {
    const docs = D.docsFor(ws, room.id, p.id);
    const list = docs.length
      ? `<ul class="dr-rdocs">${docs.map((d) => `<li class="dr-rdoc" data-id="${h(d.id)}"><span><strong>${h(d.title)}</strong><span class="dr-muted">${h(plural(d.pages, 'page'))}</span></span><button class="btn btn-small" type="button" data-action="dr-doc-open" data-id="${h(d.id)}">Open</button></li>`).join('')}</ul>`
      : '<p class="dr-nodocs dr-muted">No documents yet.</p>';
    return `<section class="dr-sec" aria-label="Documents"><h2>Documents</h2><p class="dr-privacy">Your views of these documents are recorded for ${h(ws.tenant.name)}${endDot(ws.tenant.name)}</p>${list}<p><button class="link-btn" type="button" data-action="dr-nda-dl">Download this agreement</button></p></section>`;
  }
  function indicateHTML(ws, room, p, off, st) {
    const cur = D.current(p);
    const classes = openClasses(off);
    const clsName = (id) => (classes.find((c) => c.id === id) || { name: id }).name;
    const now = cur ? `Your indication: ${cur.cents != null ? usd(cur.cents) : 'no amount given'}${cur.cls ? ` in ${clsName(cur.cls)}` : ''}.` : 'You have not indicated interest.';
    const amt = cur && cur.cents != null ? (cur.cents % 100 ? (cur.cents / 100).toFixed(2) : String(cur.cents / 100)) : '';
    return `<section class="dr-sec" aria-label="Indicate interest"><h2>Indicate interest</h2>
      <p class="dr-ind-now">${h(now)}</p>
      <label class="field" for="dr-i-amt"><span>Amount (optional)</span><input id="dr-i-amt" inputmode="decimal" maxlength="20" value="${h(amt)}"></label>
      ${classes.length ? `<label class="field" for="dr-i-cls"><span>Class (optional)</span><select id="dr-i-cls"><option value="">No preference</option>${classes.map((c) => `<option value="${h(c.id)}"${cur && cur.cls === c.id ? ' selected' : ''}>${h(c.name)}</option>`).join('')}</select></label>` : ''}
      <label class="field" for="dr-i-note"><span>Note (optional)</span><textarea id="dr-i-note" rows="3" maxlength="500"></textarea></label>
      <p class="dr-ind-legend">${h(IND_LEGEND)} ${TBC}</p>
      ${st.indError ? `<p class="field-error dr-ind-err" role="alert">${h(st.indError)}</p>` : ''}
      <div class="ob-actions"><button class="btn btn-primary" type="button" data-action="dr-ind-save">Save</button>${cur ? '<button class="btn" type="button" data-action="dr-ind-withdraw">Withdraw</button>' : ''}</div>
    </section>`;
  }
  function questionsHTML(ws, p, st) {
    const t = (NS.inbox.ensure(ws).threads || []).find((x) => x.party.kind === 'prospect' && x.party.id === p.id);
    const ms = t ? NS.inbox.messagesOf(ws, t.id).filter((m) => !m.correctionOf) : [];
    const warn = st.qWarn ? `<div class="msg-warn" role="alert"><p>${h(st.qWarn)}</p><p class="msg-warn-acts"><button class="btn btn-primary" type="button" data-action="dr-q-anyway">Send anyway</button><button class="btn" type="button" data-action="dr-q-edit">Edit message</button></p></div>` : '';
    return `<section class="dr-sec" aria-label="Ask a question"><h2>Ask a question</h2>
      <label class="field" for="dr-q-body"><span>Your question to ${h(ws.tenant.name)}</span><textarea id="dr-q-body" rows="3" maxlength="${NS.inbox.LIMITS.body}">${h(st.qDraft || '')}</textarea></label>
      ${st.qError ? `<p class="field-error" role="alert">${h(st.qError)}</p>` : ''}
      ${warn}
      <div class="ob-actions"><button class="btn btn-primary" type="button" data-action="dr-q-send">Send</button></div>
      <ol class="dr-q-thread">${ms.map((m) => `<li class="msg-item${m.from === 'party' ? ' is-mine' : ''}"><p class="msg-meta"><strong>${h(m.author)}</strong> <time datetime="${h(m.at)}">${h(whenText(m.at))}</time></p><div class="msg-body">${h(m.body)}</div></li>`).join('')}</ol>
    </section>`;
  }
  /* ---------- plan 14-12: the room on the prospect's own device (#room-<token>) ---------- */
  const GONE_LINK = 'This link is no longer active.';
  const R = { token: '', load: '', info: null, error: null, gone: false, busy: false, agreeErr: '', indErr: '', q: null, qLoad: '', qDraft: '', qErr: '', qWarn: '', agreed: null, signName: '', esign: null };
  const resetRemote = (token) => Object.assign(R, { token, load: '', info: null, error: null, gone: false, busy: false, agreeErr: '', indErr: '', q: null, qLoad: '', qDraft: '', qErr: '', qWarn: '', agreed: null, signName: '', esign: null });
  /** The prospect's link is on screen: the room page talks to the server named by ?server= (app.js's trusted test). */
  const remoteOn = () => S().route === 'room' && !!S().param && R.token === S().param;
  /** One call with the link's token; a non-2xx answer rejects with the server's sentence (err.status). */
  async function roomCall(method, path, body, raw) {
    const r = S().remote;
    let res;
    try {
      res = await fetch(r.server + path, { method, cache: 'no-store', headers: Object.assign({ 'X-Room-Token': R.token, Accept: raw ? 'application/pdf' : 'application/json' }, body ? { 'Content-Type': 'application/json' } : {}), body: body ? JSON.stringify(body) : undefined });
    } catch (e) {
      throw Object.assign(new Error('The connection failed. Try again.'), { network: true });
    }
    // A renewed, ended or expired link: the page shows one line and nothing else (C-02).
    if (res.status === 401) {
      R.gone = true;
      throw Object.assign(new Error(GONE_LINK), { status: 401 });
    }
    if (raw && res.ok) return res;
    let data = null;
    try {
      data = await res.json();
    } catch (e) {
      data = null;
    }
    if (!res.ok) throw Object.assign(new Error(data && typeof data.error === 'string' ? data.error : `The server answered ${res.status}.`), { status: res.status, data: data || {} });
    return data;
  }
  /** GET /v1/room again; the page is drawn from the answer, kept in memory only. */
  function loadRoom() {
    const token = R.token;
    R.load = 'loading';
    return roomCall('GET', '/v1/room').then(
      (info) => {
        if (R.token !== token) return;
        R.info = info;
        R.error = null;
        R.load = 'ready';
        draw();
      },
      (e) => {
        if (R.token !== token) return;
        R.error = e;
        R.load = 'failed';
        draw();
      }
    );
  }
  function remotePage(firmName, inner) {
    // plan 19-20: the firm's logo and look when this device holds that firm's workspace; else its name, as before
    const t = W() && W().tenant && firmName && W().tenant.name === firmName ? W().tenant : null;
    return `<div class="pt pt-auth dr-rv">
      <header class="pt-head ip-fl-head"><div class="pt-head-in"><span class="pt-logo">${t && NS.brand && NS.brand.lockup ? headLogo(t) : h(firmName || '')}</span></div></header>
      <main class="pt-main" id="main" tabindex="-1"><div class="pt-wrap dr-rv-wrap">${inner}</div></main>
    </div>`;
  }
  function remoteNdaHTML(i) {
    return `<section class="dr-sec" aria-label="Confidentiality agreement">
      <h2>${h(i.nda.title)}</h2>
      <div class="dr-nda-box" tabindex="0" role="document" aria-label="${h(i.nda.title)}">${h(i.nda.text)}</div>
      <label class="field" for="dr-a-name"><span>Type your full name</span><input id="dr-a-name" maxlength="120" autocomplete="name"></label>
      <label class="dr-tick" for="dr-a-tick"><input id="dr-a-tick" type="checkbox"><span>I agree to keep these documents confidential under the agreement above</span></label>
      ${R.agreeErr ? `<p class="field-error" role="alert">${h(R.agreeErr)}</p>` : ''}
      <div class="ob-actions"><button class="btn btn-primary" type="button" data-action="dr-agree"${R.busy ? ' disabled' : ''}>Agree and open the documents</button></div>
    </section>`;
  }
  function remoteDocsHTML(i) {
    const list = (i.documents || []).length
      ? `<ul class="dr-rdocs">${i.documents.map((d) => `<li class="dr-rdoc" data-id="${h(d.id)}"><span><strong>${h(d.title)}</strong><span class="dr-muted">${h(plural(d.pages, 'page'))}</span></span><button class="btn btn-small" type="button" data-action="dr-doc-open" data-id="${h(d.id)}">Open</button></li>`).join('')}</ul>`
      : '<p class="dr-nodocs dr-muted">No documents yet.</p>';
    const dl = i.nda.mode !== 'esign' ? '<p><button class="link-btn" type="button" data-action="dr-nda-dl">Download this agreement</button></p>' : '';
    return `<section class="dr-sec" aria-label="Documents"><h2>Documents</h2><p class="dr-privacy">${h(i.privacy)}</p>${list}${dl}</section>`;
  }
  function remoteIndicateHTML(i) {
    const cur = i.interest;
    const now = cur ? `Your indication: ${cur.cents != null ? usd(cur.cents) : 'no amount given'}${cur.cls ? ` in ${cur.cls}` : ''}.` : 'You have not indicated interest.';
    const amt = cur && cur.cents != null ? (cur.cents % 100 ? (cur.cents / 100).toFixed(2) : String(cur.cents / 100)) : '';
    return `<section class="dr-sec" aria-label="Indicate interest"><h2>Indicate interest</h2>
      <p class="dr-ind-now">${h(now)}</p>
      <label class="field" for="dr-i-amt"><span>Amount (optional)</span><input id="dr-i-amt" inputmode="decimal" maxlength="20" value="${h(amt)}"></label>
      <label class="field" for="dr-i-cls"><span>Class (optional)</span><input id="dr-i-cls" maxlength="80" value="${h((cur && cur.cls) || '')}"></label>
      <label class="field" for="dr-i-note"><span>Note (optional)</span><textarea id="dr-i-note" rows="3" maxlength="500"></textarea></label>
      <p class="dr-ind-legend">${h(IND_LEGEND)} ${TBC}</p>
      ${R.indErr ? `<p class="field-error dr-ind-err" role="alert">${h(R.indErr)}</p>` : ''}
      <div class="ob-actions"><button class="btn btn-primary" type="button" data-action="dr-ind-save"${R.busy ? ' disabled' : ''}>Save</button>${cur ? '<button class="btn" type="button" data-action="dr-ind-withdraw">Withdraw</button>' : ''}</div>
    </section>`;
  }
  function remoteQuestionsHTML(i) {
    const ms = ((R.q && R.q.messages) || []).filter((m) => !m.correctionOf);
    const warn = R.qWarn ? `<div class="msg-warn" role="alert"><p>${h(R.qWarn)}</p><p class="msg-warn-acts"><button class="btn btn-primary" type="button" data-action="dr-q-anyway">Send anyway</button><button class="btn" type="button" data-action="dr-q-edit">Edit message</button></p></div>` : '';
    return `<section class="dr-sec" aria-label="Ask a question"><h2>Ask a question</h2>
      <label class="field" for="dr-q-body"><span>Your question to ${h(i.firm.name)}</span><textarea id="dr-q-body" rows="3" maxlength="${NS.inbox.LIMITS.body}">${h(R.qDraft || '')}</textarea></label>
      ${R.qErr ? `<p class="field-error" role="alert">${h(R.qErr)}</p>` : ''}
      ${warn}
      <div class="ob-actions"><button class="btn btn-primary" type="button" data-action="dr-q-send">Send</button></div>
      <ol class="dr-q-thread">${ms.map((m) => `<li class="msg-item${m.from === 'party' ? ' is-mine' : ''}"><p class="msg-meta"><strong>${h(m.author)}</strong> <time datetime="${h(m.at)}">${h(whenText(m.at))}</time></p><div class="msg-body">${h(m.body)}</div></li>`).join('')}</ol>
    </section>`;
  }
  /** The way out of a link that no longer opens the room: this page's own address, without the link. */
  function leaveHref() {
    try {
      const u = new URL(location.href);
      u.search = '';
      u.hash = '';
      return u.toString();
    } catch (e) {
      return '/';
    }
  }
  /** An e-signed NDA: the prospect types their name, then signs the firm's template in this page (as plan 14-07's room). */
  function remoteSignHTML(i) {
    const es = R.esign;
    const env = es && W() ? (W().envelopes || []).find((e) => e.id === es.envId) : null;
    if (env && env.status === 'sent') return `<section class="dr-sec dr-sign" aria-label="Review and sign the NDA"><h2>Review and sign the NDA</h2>${NS.esign.embedSigner(env.id, es.signerId, 'dr-sign-back')}</section>`;
    if (env) return '<section class="dr-sec" aria-label="Review and sign the NDA"><p class="lede" role="status">Saving your signed NDA…</p></section>';
    return `<section class="dr-sec" aria-label="Review and sign the NDA">
      <h2>${h(i.nda.title)}</h2>
      <label class="field" for="dr-s-name"><span>Type your full name</span><input id="dr-s-name" maxlength="120" autocomplete="name" value="${h(R.signName)}"></label>
      ${R.agreeErr ? `<p class="field-error" role="alert">${h(R.agreeErr)}</p>` : ''}
      <div class="ob-actions"><button class="btn btn-primary" type="button" data-action="dr-sign-start"${R.busy ? ' disabled' : ''}>Review and sign the NDA</button></div>
    </section>`;
  }
  function remoteRender(token) {
    const r = S().remote;
    if (R.token !== token) resetRemote(token);
    if (!r || r.refused || !r.server) return remotePage('', '<h1>This link does not work here</h1><p class="lede">The link points to a server this portal is not set up to use, so it was not opened and nothing was sent anywhere.</p>');
    if (R.gone) return `<div class="pt pt-auth dr-rv"><main class="pt-main" id="main" tabindex="-1"><div class="pt-wrap dr-rv-wrap dr-gone"><h1>${h(GONE_LINK)}</h1><p><a class="dr-out" href="${h(leaveHref())}">Leave this page</a></p></div></main></div>`;
    if (R.error) return remotePage('', `<h1>We could not open the documents.</h1><p class="lede">${h(R.error.network ? 'Check your connection and try again.' : errText(R.error))}</p><div class="ob-actions"><button class="btn btn-primary" type="button" data-action="dr-r-reload">Try again</button></div>`);
    if (!R.info) return remotePage('', '<p class="lede" role="status">Opening the documents…</p>');
    const i = R.info;
    const head = `<h1>${h(i.offering.name)}</h1><p class="dr-legend">${h(i.legend || legendText(i.firm.name))} ${TBC}</p>`;
    if (!i.agreed) return remotePage(i.firm.name, `${head}${i.nda.mode === 'esign' ? remoteSignHTML(i) : remoteNdaHTML(i)}`);
    return remotePage(i.firm.name, `${head}${remoteDocsHTML(i)}${remoteIndicateHTML(i)}${remoteQuestionsHTML(i)}`);
  }
  function remoteAfter() {
    if (R.gone) return;
    if (!R.load && R.token && S().remote && S().remote.server && !S().remote.refused) loadRoom();
    const es = R.esign;
    const env = es && W() ? (W().envelopes || []).find((e) => e.id === es.envId) : null;
    if (env && env.status === 'sent') NS.esign.embedSignerAfter(env.id, es.signerId);
    if (R.info && R.info.agreed && !R.qLoad) {
      R.qLoad = 'loading';
      roomCall('GET', '/v1/room/messages').then(
        (q) => {
          R.q = q;
          R.qLoad = 'ready';
          draw();
        },
        () => (R.qLoad = 'failed')
      );
    }
  }
  NS.actions['dr-r-reload'] = () => {
    resetRemote(R.token);
    draw();
  };

  function roomRender(param) {
    if (S().param && S().route === 'room') return remoteRender(S().param);
    const x = who();
    const ws = W();
    if (!x || !ws) return roomPage(ws || { tenant: { name: '' } }, null, `<h1>${h(GONE)}</h1>`);
    const { room, p, off } = x;
    const st = rv();
    const legend = `<p class="dr-legend">${h(ws.tenant.name)} shares these documents only with people it invites. This is not an offer to sell or a solicitation of an offer to buy. ${TBC}</p>`;
    const head = `<h1>${h(off ? off.name : '')}</h1>${legend}`;
    const acc = D.access(ws, room.id, p.id);
    if (!acc.ok) return roomPage(ws, off, `${head}<p class="lede">${h(acc.reason)}</p>`);
    if (!D.agreed(room, p)) return roomPage(ws, off, `${head}${room.nda.mode === 'esign' ? signBoxHTML(ws, room, p, st) : ndaBoxHTML(room, p, st)}`);
    return roomPage(ws, off, `${head}${seeMail(st.mail, st.mailLine || '')}${docsListHTML(ws, room, p)}${indicateHTML(ws, room, p, off, st)}${questionsHTML(ws, p, st)}`);
  }
  /** After the room page draws: the signing page records its first view and places focus, as in onboarding. */
  function roomAfter() {
    if (S().param && S().route === 'room') return remoteAfter();
    const x = who();
    const st = S().ui.rv;
    if (x && st && st.signed) {
      // Just signed: the page starts again at its top, where the documents now are.
      st.signed = false;
      window.scrollTo(0, 0);
      const main = document.getElementById('main');
      if (main) main.focus({ preventScroll: true });
      return;
    }
    if (!x || !st || !st.signing || D.agreed(x.room, x.p)) return;
    const env = (W().envelopes || []).find((e) => e.id === st.signing);
    const s = env && env.status === 'sent' && env.signers.find((y) => y.prospectId === x.p.id);
    if (s) NS.esign.embedSignerAfter(env.id, s.id);
  }
  NS.views.room = { standalone: true, edition: 'diy', title: 'Documents', render: roomRender, after: roomAfter };

  /* ---------- the prospect's actions ---------- */
  async function remoteAgree() {
    const i = R.info;
    if (!i || R.busy) return;
    const name = String((document.getElementById('dr-a-name') || {}).value || '').trim();
    const ticked = !!(document.getElementById('dr-a-tick') || {}).checked;
    R.agreeErr = !name ? 'Type your full name.' : !ticked ? 'Tick the box to agree.' : '';
    if (R.agreeErr) return draw();
    R.busy = true;
    draw();
    try {
      const r = await roomCall('POST', '/v1/room/nda', { name, ticked: true, version: i.nda.version });
      R.agreed = { name, at: r.at, version: r.version };
      await loadRoom();
    } catch (e) {
      R.agreeErr = errText(e);
    }
    R.busy = false;
    draw();
  }
  NS.actions['dr-agree'] = () => {
    if (remoteOn()) return remoteAgree();
    const x = who();
    if (!x) return;
    const st = rv();
    try {
      D.agree(W(), x.room.id, x.p.id, { name: (document.getElementById('dr-a-name') || {}).value || '', ticked: !!(document.getElementById('dr-a-tick') || {}).checked, agent: navigator.userAgent });
      st.error = '';
      st.mail = simulateActivity(W(), x.room, x.p, 'nda');
      st.mailLine = `Email to ${W().tenant.name} that you agreed to the NDA (simulated in this demo)`;
      NS.app.save(true);
      U.toast(st.mailLine);
    } catch (e) {
      st.error = errText(e);
    }
    draw();
  };
  /**
   * On the prospect's device: the NDA form from the server (GET /v1/room/nda.pdf) and its template make an in-memory
   * workspace, as onboarding.js builds an investor's device workspace from an invitation's e-sign snapshot; the prospect
   * signs it with NS.esign.prospectEnvelope and embedSigner. It is never saved: this page has no workspace of its own.
   */
  async function remoteSignStart() {
    const i = R.info;
    if (!i || R.busy || R.esign) return;
    R.signName = String((document.getElementById('dr-s-name') || {}).value || '').trim();
    R.agreeErr = R.signName ? '' : 'Type your full name.';
    if (R.agreeErr) return draw();
    R.busy = true;
    draw();
    let docId = '';
    try {
      const res = await roomCall('GET', '/v1/room/nda.pdf', null, true);
      const u8 = new Uint8Array(await res.arrayBuffer());
      const t = i.nda.template || {};
      const key = `room-${NS.audit.sha256(R.token).slice(0, 16)}`;
      docId = `${key}-nda`;
      await NS.ops.files.put(docId, new Blob([u8], { type: 'application/pdf' }));
      const firm = i.firm.name;
      const at = isoNow();
      const tpl = { id: `${key}-tpl`, title: t.title || i.nda.title, fileName: 'NDA.pdf', docId, pages: t.pages, pageSizes: t.pageSizes, sha256: NS.audit.sha256(u8), roles: t.roles, message: '', fields: t.fields, createdAt: at };
      const room = { id: 'rm-1', offeringId: '', regime: '', openedAt: at, openedBy: firm, nda: { mode: 'esign', title: tpl.title, text: '', version: tpl.sha256, templateId: tpl.id }, ndaVersions: [{ version: tpl.sha256, title: tpl.title, text: '', at, by: firm, mode: 'esign', templateId: tpl.id }], download: 'off', openLink: false, docs: [], prospects: [], events: [] };
      const email = String((i.prospect && i.prospect.email) || '');
      room.prospects.push({ id: 'pr-1', name: R.signName, email, basis: null, invitedAt: at, invitedBy: '', expiresAt: i.expiresAt, endedAt: '', endedBy: '', assents: [], views: [], interest: [], subscribeInvitedAt: '' });
      const tenant = NS.workspace.merge(NS.TENANT_TEMPLATE, { id: key, name: firm, shortName: firm, legalName: firm, support: { team: firm, email: String(i.firm.supportEmail || ''), phone: '', hours: '' } });
      const ws = { v: 2, opsV: 1, tenant, offerings: [], investors: [], runs: [], notices: [], audit: [], calls: [], requests: [], docs: [], envelopes: [], esignTemplates: [tpl], notifications: [], invitations: [], rooms: [room] };
      NS.state.ws = ws;
      S().ui.roomAs = { roomId: room.id, prospectId: 'pr-1' };
      const env = NS.esign.prospectEnvelope(ws, { templateId: tpl.id, prospect: { id: 'pr-1', name: R.signName, email }, roomId: room.id, by: R.signName });
      R.esign = { envId: env.id, signerId: env.signers[0].id, docId };
    } catch (e) {
      R.agreeErr = errText(e);
      await endEsign(docId);
    }
    R.busy = false;
    draw();
  }
  /** The files the signing kept on this device are removed and the in-memory workspace is let go. */
  async function endEsign(docId) {
    const es = R.esign;
    const env = es && W() ? (W().envelopes || []).find((e) => e.id === es.envId) : null;
    const ids = [docId || (es && es.docId)].concat(env ? [env.workDocId, env.signedDocId] : []).filter(Boolean);
    for (const id of ids) {
      try {
        await NS.ops.files.del(id);
      } catch (e) {
        /* nothing kept under that id */
      }
    }
    if (R.esign || docId) {
      NS.state.ws = null;
      S().ui.roomAs = null;
      S().ui.esFocus = null;
    }
    R.esign = null;
  }
  /** The prospect finished signing: the signed copy and its certificate of completion go to the server (POST /v1/room/nda). */
  async function remoteSigned(env, signer) {
    R.busy = true;
    draw();
    try {
      const signed = new Uint8Array(await (await NS.esign.signedBlob(env.id)).arrayBuffer());
      const L = await NS.esignKit.writer();
      const src = await L.PDFDocument.load(signed, { updateMetadata: false });
      const n = src.getPageCount();
      if (n <= env.pages) throw new Error('The certificate of completion is missing from the signed NDA.');
      const out = await L.PDFDocument.create();
      const idx = [];
      for (let k = env.pages; k < n; k++) idx.push(k);
      (await out.copyPages(src, idx)).forEach((pg) => out.addPage(pg));
      const certificate = new Uint8Array(await out.save());
      await roomCall('POST', '/v1/room/nda', { mode: 'esign', name: (signer && signer.name) || R.signName, version: R.info.nda.version, signed: b64(signed), certificate: b64(certificate) });
      await endEsign();
      window.scrollTo(0, 0);
      await loadRoom();
    } catch (e) {
      R.agreeErr = errText(e);
      await endEsign();
    }
    R.busy = false;
    draw();
  }
  /** Review and sign: the prospect's envelope for the NDA in use, made once, then drawn in the page. */
  NS.actions['dr-sign-start'] = () => {
    if (remoteOn()) return remoteSignStart();
    const x = who();
    if (!x || x.room.nda.mode !== 'esign' || D.agreed(x.room, x.p)) return;
    const st = rv();
    const ws = W();
    const mine = (e) => e.room && e.room.id === x.room.id && e.room.prospectId === x.p.id && e.sha256Original === x.room.nda.version && e.templateId === x.room.nda.templateId;
    try {
      let env = (ws.envelopes || []).find((e) => mine(e) && e.status === 'completed');
      if (env) {
        D.agree(ws, x.room.id, x.p.id, { mode: 'esign', envelopeId: env.id, name: env.signers[0].name });
        st.signing = '';
      } else {
        env = (ws.envelopes || []).find((e) => mine(e) && e.status === 'sent');
        if (!env) env = NS.esign.prospectEnvelope(ws, { templateId: x.room.nda.templateId, prospect: { id: x.p.id, name: x.p.name, email: x.p.email }, roomId: x.room.id, by: 'Data room' });
        st.signing = env.id;
      }
      st.error = '';
      NS.app.save(true);
    } catch (e) {
      st.error = errText(e);
    }
    draw();
  };
  NS.actions['dr-sign-back'] = async () => {
    if (remoteOn()) {
      await endEsign();
      return draw();
    }
    rv().signing = '';
    draw();
  };
  // The prospect's envelope completed: the assent is recorded with it and the page shows the documents.
  NS.esign.onSigned((env, signer, complete) => {
    if (!env || !env.room) return false;
    if (R.esign && env.id === R.esign.envId) {
      if (complete) remoteSigned(env, signer);
      return true;
    }
    if (!complete) return true;
    try {
      const room = (W().rooms || []).find((r) => r.id === env.room.id);
      const p = room && room.prospects.find((y) => y.id === env.room.prospectId);
      D.agree(W(), env.room.id, env.room.prospectId, { mode: 'esign', envelopeId: env.id, name: signer ? signer.name : p.name });
      const said = `Email to ${W().tenant.name} that you signed the NDA (simulated in this demo)`;
      if (S().ui.rv) Object.assign(S().ui.rv, { signing: '', signed: true, mail: simulateActivity(W(), room, p, 'nda'), mailLine: said });
      S().ui.esFocus = null;
      U.toast(said);
    } catch (e) {
      U.toast(errText(e));
    }
    return true;
  });
  NS.actions['dr-nda-dl'] = async () => {
    if (remoteOn()) {
      const i = R.info;
      if (!i || i.nda.mode === 'esign') return;
      const a = R.agreed;
      const text = `${i.nda.title}\n\n${i.nda.text}\n\n${a ? `Agreed by: ${a.name}\nTime: ${a.at}\n` : ''}Version: ${i.nda.version}\n`;
      return U.download(`${String(i.nda.title).replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'agreement'}.txt`, text, { mime: 'text/plain' });
    }
    const x = who();
    if (!x || !D.agreed(x.room, x.p)) return;
    const a = x.p.assents[x.p.assents.length - 1];
    if (a.mode === 'esign') {
      try {
        const blob = await NS.esign.signedBlob(a.envelopeId);
        U.download(`${String(x.room.nda.title).replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'agreement'}_signed.pdf`, new Uint8Array(await blob.arrayBuffer()), { mime: 'application/pdf' });
      } catch (e) {
        U.toast(errText(e));
      }
      return;
    }
    const v = x.room.ndaVersions.find((n) => n.version === a.version) || x.room.nda;
    const text = `${v.title}\n\n${v.text}\n\nAgreed by: ${a.name}\nEmail: ${a.email}\nTime: ${a.at}\nVersion: ${a.version}\n`;
    U.download(`${String(v.title).replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'agreement'}.txt`, text, { mime: 'text/plain' });
  };
  /** The open document: stamped for this prospect, drawn in a dialog, its time on screen counted while the page is visible. */
  let watch = null;
  function onVisible() {
    if (!watch) return;
    if (document.visibilityState === 'hidden') {
      if (watch.since != null) watch.ms += Date.now() - watch.since;
      watch.since = null;
    } else if (watch.since == null) watch.since = Date.now();
  }
  document.addEventListener('visibilitychange', onVisible);
  function finishView() {
    const w = watch;
    watch = null;
    if (!w) return;
    const ms = w.ms + (w.since != null ? Date.now() - w.since : 0);
    const pages = w.body ? w.body.querySelectorAll('.doc-page').length : 0;
    if (w.remote) {
      // The server's view id from the copy it served; the pages drawn (at most the document's) and the seconds on screen.
      roomCall('POST', '/v1/room/views', { docId: w.docId, viewId: w.viewId, seconds: Math.max(0, Math.round(ms / 1000)), pages: Math.min(pages, w.pages || pages) }).catch((e) => U.toast(errText(e)));
      return;
    }
    try {
      D.view(W(), w.roomId, w.prospectId, { docId: w.docId, seconds: Math.max(0, Math.round(ms / 1000)), pages, viewId: w.viewId, how: 'page' });
      NS.app.save(true);
    } catch (e) {
      U.toast(errText(e));
    }
    if (NS.state.route === 'room') draw();
  }
  /** The server's stamped copy for this prospect, drawn in the page (the page does not stamp again). */
  async function remoteOpen(docId) {
    const i = R.info;
    const doc = i && (i.documents || []).find((d) => d.id === docId);
    if (!doc) return;
    let res;
    let bytes;
    try {
      res = await roomCall('GET', `/v1/room/documents/${encodeURIComponent(doc.id)}`, null, true);
      bytes = new Uint8Array(await res.arrayBuffer());
    } catch (e) {
      if (e.status === 404) loadRoom();
      return U.toast(errText(e));
    }
    const viewId = res.headers.get('X-View-Id') || '';
    R.shown = { docId: doc.id, title: doc.title };
    const dl = i.download === 'watermarked' ? '<button class="btn btn-small" type="button" data-action="dr-doc-dl">Download</button>' : '';
    U.dialog(
      `<div class="dlg-head"><div><h2>${h(doc.title)}</h2><p>${h(plural(doc.pages, 'page'))} · Confidential copy</p></div><div class="dlg-actions">${dl}<button class="btn btn-small" type="button" data-action="dr-doc-close">Close</button></div></div><div class="dlg-body"><p class="empty">Loading…</p></div><div class="dlg-foot dr-dlg-foot"><button class="btn" type="button" data-action="dr-doc-close">Close</button></div>`,
      'dlg-doc dr-dlg'
    );
    const d = document.getElementById('dlg');
    const body = d.querySelector('.dlg-body');
    watch = { remote: true, docId: doc.id, viewId, pages: doc.pages, ms: 0, since: document.visibilityState === 'hidden' ? null : Date.now(), body };
    d.addEventListener('close', finishView, { once: true });
    await NS.esign.viewPdf(body, new Blob([bytes], { type: 'application/pdf' }), doc.title, !!dl);
  }
  NS.actions['dr-doc-open'] = async (el) => {
    if (remoteOn()) return remoteOpen(el.getAttribute('data-id'));
    const x = who();
    if (!x) return;
    const doc = D.docsFor(W(), x.room.id, x.p.id).find((d) => d.id === el.getAttribute('data-id'));
    if (!doc) return;
    let blob = null;
    try {
      blob = await NS.ops.files.get(doc.id);
    } catch (e) {
      blob = null;
    }
    if (!blob) return U.toast(NS.esign && NS.esign.lostText ? NS.esign.lostText('this document') : 'This browser did not keep this document.');
    const day = dayOf(isoNow());
    const viewId = Array.from(crypto.getRandomValues(new Uint8Array(5)), (b) => b.toString(16).padStart(2, '0')).join('');
    let stamped;
    try {
      stamped = await NS.watermark.stamp(await NS.esignKit.writer(), new Uint8Array(await blob.arrayBuffer()), { name: x.p.name, email: x.p.email, day, viewId, room: roomName(W(), x.room), firm: W().tenant.name });
    } catch (e) {
      return U.toast(errText(e));
    }
    rv().shown = { docId: doc.id, viewId, day, bytes: stamped.bytes };
    const dl = x.room.download === 'watermarked' ? `<button class="btn btn-small" type="button" data-action="dr-doc-dl">Download</button>` : '';
    U.dialog(
      `<div class="dlg-head"><div><h2>${h(doc.title)}</h2><p>${h(plural(doc.pages, 'page'))} · Confidential copy for ${h(x.p.name)}</p></div><div class="dlg-actions">${dl}<button class="btn btn-small" type="button" data-action="dr-doc-close">Close</button></div></div><div class="dlg-body"><p class="empty">Loading…</p></div><div class="dlg-foot dr-dlg-foot"><button class="btn" type="button" data-action="dr-doc-close">Close</button></div>`,
      'dlg-doc dr-dlg'
    );
    const d = document.getElementById('dlg');
    const body = d.querySelector('.dlg-body');
    watch = { roomId: x.room.id, prospectId: x.p.id, docId: doc.id, viewId, ms: 0, since: document.visibilityState === 'hidden' ? null : Date.now(), body };
    d.addEventListener('close', finishView, { once: true });
    await NS.esign.viewPdf(body, new Blob([stamped.bytes], { type: 'application/pdf' }), doc.title, !!dl);
  };
  NS.actions['dr-doc-close'] = () => {
    const d = document.getElementById('dlg');
    if (d.close) d.close();
    else {
      d.removeAttribute('open');
      finishView();
    }
  };
  NS.actions['dr-doc-dl'] = async () => {
    if (remoteOn()) {
      const sh = R.shown;
      if (!sh || !R.info || R.info.download !== 'watermarked') return;
      try {
        const res = await roomCall('GET', `/v1/room/documents/${encodeURIComponent(sh.docId)}?download=1`, null, true);
        U.download(`${String(sh.title).replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'document'}-confidential.pdf`, new Uint8Array(await res.arrayBuffer()), { mime: 'application/pdf' });
      } catch (e) {
        U.toast(errText(e));
      }
      return;
    }
    const s = rv().shown;
    const x = who();
    if (!s || !x || x.room.download !== 'watermarked') return;
    const doc = x.room.docs.find((d) => d.id === s.docId);
    U.download(`${(doc && doc.fileName.replace(/\.pdf$/i, '')) || 'document'}-confidential.pdf`, s.bytes, { mime: 'application/pdf' });
  };
  /** '250,000' or '$1,500.50' as cents; null for blank; NaN when it is not an amount. */
  function cents(text) {
    const s = String(text || '').replace(/[$,\s]/g, '');
    if (!s) return null;
    if (!/^\d+(\.\d{1,2})?$/.test(s)) return NaN;
    return Math.round(Number(s) * 100);
  }
  async function remoteIndicate(kind) {
    if (!R.info || R.busy) return;
    const val = (id) => (document.getElementById(id) || {}).value || '';
    const body = { kind };
    if (kind !== 'withdrawn') {
      const c = cents(val('dr-i-amt'));
      if (Number.isNaN(c)) {
        R.indErr = 'Enter the amount in dollars, or leave it blank.';
        return draw();
      }
      Object.assign(body, { kind: R.info.interest ? 'changed' : 'indicated', cents: c, cls: val('dr-i-cls').trim(), note: val('dr-i-note') });
    }
    R.busy = true;
    try {
      const r = await roomCall('POST', '/v1/room/interest', body);
      R.info.interest = r.interest;
      R.indErr = '';
    } catch (e) {
      R.indErr = errText(e);
    }
    R.busy = false;
    draw();
  }
  function indicate(kind) {
    if (remoteOn()) return remoteIndicate(kind);
    const x = who();
    if (!x) return;
    const st = rv();
    const val = (id) => (document.getElementById(id) || {}).value || '';
    try {
      const o = { kind };
      if (kind !== 'withdrawn') {
        const c = cents(val('dr-i-amt'));
        if (Number.isNaN(c)) throw new Error('Enter the amount in dollars, or leave it blank.');
        Object.assign(o, { cents: c, cls: val('dr-i-cls'), note: val('dr-i-note') });
        o.kind = D.current(x.p) ? 'changed' : 'indicated';
      }
      D.indicate(W(), x.room.id, x.p.id, o);
      st.indError = '';
      st.mail = simulateActivity(W(), x.room, x.p, 'interest');
      st.mailLine = kind === 'withdrawn' ? `Email to ${W().tenant.name} that you withdrew your indication (simulated in this demo)` : `Email to ${W().tenant.name} with your indication (simulated in this demo)`;
      NS.app.save(true);
      U.toast(st.mailLine);
    } catch (e) {
      st.indError = errText(e);
    }
    draw();
  }
  NS.actions['dr-ind-save'] = () => indicate('indicated');
  NS.actions['dr-ind-withdraw'] = () => indicate('withdrawn');
  async function remoteAsk(anyway) {
    if (!R.info) return;
    R.qDraft = (document.getElementById('dr-q-body') || {}).value || '';
    R.qErr = '';
    R.qWarn = '';
    try {
      if (!R.qDraft.trim()) throw new Error('Write your question.');
      const sc = NS.inbox.screen(R.qDraft, 'party');
      if (sc && sc.refuse) throw new Error(sc.reason);
      if (sc && !anyway) {
        R.qWarn = sc.reason;
        return draw();
      }
      await roomCall('POST', '/v1/room/messages', { body: R.qDraft, anyway: !!anyway });
      R.qDraft = '';
      R.q = await roomCall('GET', '/v1/room/messages');
    } catch (e) {
      R.qErr = errText(e);
    }
    draw();
  }
  function ask(anyway) {
    if (remoteOn()) return remoteAsk(anyway);
    const x = who();
    if (!x) return;
    const st = rv();
    st.qDraft = (document.getElementById('dr-q-body') || {}).value || '';
    st.qError = '';
    st.qWarn = '';
    const ws = W();
    try {
      if (!st.qDraft.trim()) throw new Error('Write your question.');
      const sc = NS.inbox.screen(st.qDraft, 'party');
      if (sc && sc.refuse) throw new Error(sc.reason);
      if (sc && !anyway) {
        st.qWarn = sc.reason;
        return draw();
      }
      const t = NS.inbox.threadFor(ws, { kind: 'prospect', id: x.p.id }, '');
      NS.inbox.send(ws, { threadId: t.id, from: 'party', author: x.p.name, body: st.qDraft, anyway: !!anyway });
      st.qDraft = '';
      NS.app.save(true);
    } catch (e) {
      if (e && e.warn) st.qWarn = e.message;
      else st.qError = errText(e);
    }
    draw();
  }
  NS.actions['dr-q-send'] = () => ask(false);
  NS.actions['dr-q-anyway'] = () => ask(true);
  NS.actions['dr-q-edit'] = () => {
    if (remoteOn()) R.qWarn = '';
    else rv().qWarn = '';
    draw();
    const box = document.getElementById('dr-q-body');
    if (box) box.focus();
  };

  // The console menu gains its Data room entry now that the page exists: draw the open page again (a signed-in page only).
  if (W() && NS.app && typeof NS.app.render === 'function' && !(NS.views[S().route] && NS.views[S().route].standalone)) NS.app.render();
  // Plan 14-12: the room page replaced app.js's waiting line; a prospect's link (#room-<token>) is drawn now.
  else if (NS.app && typeof NS.app.render === 'function' && S().route === 'room') NS.app.render();
})(window.CVPortal);
