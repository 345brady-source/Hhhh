// gate: browser
// last "DATAROOM FLOW: PASS (parts run: 8)"
// The data room's two pages in the preview (plan 14-06, D-02, MS-10 to MS-14, MS-16): the console's Data room page under
// Raise and the prospect's room page ('Open as this prospect'), inside the sandboxed frame whose policy refuses every
// connection (lib10), with the Kestrel Bay sample and no server. Every PDF is made here with the shipped writer
// (fixtures/room-pdf.js); every name is invented.
//   tracer    1280x800: an offering set to Rule 506(b) and raising; Data room under Raise; Open a data room with the starter
//             NDA; a two-page PDF uploaded; 'Prospect One' invited with a relationship, Since 2024-03-01 and the tick; Open as
//             this prospect: the NDA box and the unticked box, no document; name, tick, Agree: the document is listed; Open:
//             pages drawn in the page (no iframe, embed or object), the drawn bytes carry the prospect's stamp (text read
//             back, Subject); closed after the check's clock ran 30 seconds; Back: the row shows NDA agreed and 1 view with
//             2 pages; NS.dataroom.verify ok; zero requests
//   basis     506(b): Invite disabled with its reason while How, Since, the tick or 'Introduced by' is missing; Since today
//             shows the warning and Invite still works; no Shared link and no copyable room address on the page
//   r506c     a 506(c) room needs only name and email; Shared link turns on with its sentence; a Regulation A Tier 2
//             offering shows the Regulation A sentence and no 'Open a data room'
//   nda       Change NDA: the prospect is asked again and sees no document until they agree; the console's row shows the new
//             version not agreed; '<b>' typed in the NDA makes no element
//   hide      Hide with a reason: the row stays with 'Hidden <date> by <name>' and its views; the prospect no longer sees it;
//             no Delete or Remove control on either page
//   interest  the legend with 'To be confirmed'; Save with no amount; change to 250,000 in a class; Withdraw; the pipeline
//             line; Overview, Investors and the offering's 506(b) panel unchanged; a routing number refused; the toast
//   invite    Invite to subscribe opens the Investors page's form filled in; the room records it; a question from the room
//             page is listed on the console's Messages page as 'Prospect One (prospect)'
//   phone     both pages at 390x844 with touch and at 1280x800: no horizontal overflow, a way out, dialogs scroll to their
//             last control, the NDA box scrolls, zero requests, no vendor name or forbidden word; the no-server line and the
//             screenshot sentence on the console page; index.html has no Data room and no NS.dataroom
//   NODE_PATH=$(npm root -g) node dataroom-flow.js [--only part1,part2]
// The last line is "DATAROOM FLOW: PASS (parts run: N)" or "DATAROOM FLOW: FAIL (parts run: N) - <parts>".
const T = require('./lib14.js');
const Lib = T.Lib;
const F = require('./fixtures/room-pdf.js');

const fs = require('fs');
const path = require('path');

const NO_SERVER = 'The data room is kept in this browser only. With your server connected, prospects open it on their own devices.';
const SHOTS_LINE = 'Viewing in the page does not stop screenshots or photos; the watermark shows whose copy it was.';
const S506B = 'Record how you know this person before inviting them (Rule 506(b)).';
const LATE = 'A relationship that began with this offering is not pre-existing.';
const REGA = 'Data rooms are not offered for Regulation A offerings.';
const LINK_LINE = 'Anyone with this link can ask for access with their name and email.';
const IND_LEGEND = 'This is not an offer to sell or a commitment to buy. No money is requested or accepted. You can change or withdraw this at any time.';
const BASIS_TICK = "I know enough about this person's finances and investing experience to judge whether this offering suits them";

/** The writer the product ships, and a two-page invented memorandum made with it. */
const L = require(path.join(Lib.ROOT, 'assets', 'vendor', 'pdfwrite', 'write.js'));
const memo = async (label) => Buffer.from(await F.memo(L, { pages: 2, label: label || 'Fund II' }));

const viewText = (fr) => fr.evaluate(() => document.getElementById('view').innerText);
const toasts = (fr) => fr.evaluate(() => Array.from(document.querySelectorAll('#toasts .toast')).map((t) => t.textContent));
const today = () => new Date().toISOString().slice(0, 10);

/** The page drawn after the inbox's parts (and with them the data room's) have loaded. */
async function ready(fr) {
  await fr.waitForFunction(() => !!(window.CVPortal.inbox && window.CVPortal.inbox.ready), null, { timeout: 20000 });
  await fr.evaluate(() => window.CVPortal.inbox.ready);
  await fr.waitForFunction(() => !!(window.CVPortal.views['console-dataroom'] && window.CVPortal.views.room), null, { timeout: 20000 });
  await fr.evaluate(() => window.CVPortal.app.render());
  await fr.waitForTimeout(200);
}

/** The sample, signed in as admin, in the frame with every connection refused; one offering set to `exemption` and raising. */
async function start(check, S, size, exemption, opts) {
  const { A, fr } = await T.framed(S, size || 'desktop', opts);
  await T.proveRefused(check, A, fr);
  await T.sample(fr, { role: 'admin' });
  await ready(fr);
  const off = await T.ws(
    fr,
    (w, x) => {
      const o = w.offerings[x.i];
      o.structure = Object.assign({}, o.structure || {}, { exemption: x.ex });
      o.status = 'Raising';
      return { id: o.id, name: o.name };
    },
    { i: 0, ex: exemption || 'Rule 506(b)' }
  );
  return { A, fr, off };
}

/** The console's Data room page. */
const consolePage = (fr) => T.go(fr, 'console-dataroom', '.dr');

/** Open a data room for `off` from the console page with the starter NDA (download: 'off' or 'watermarked'). */
async function openRoom(fr, off, download, extraNda) {
  await consolePage(fr);
  await T.press(fr, `[data-action="dr-open-form"][data-id="${off.id}"]`);
  await fr.waitForSelector('#dr-nda-text', { timeout: 10000 });
  if (download) await fr.selectOption('#dr-download', download);
  if (extraNda) await fr.fill('#dr-nda-text', (await fr.inputValue('#dr-nda-text')) + extraNda);
  await T.press(fr, '[data-action="dr-open"]');
  await fr.waitForSelector('.dr-room', { timeout: 10000 });
  return fr.evaluate((id) => window.CVPortal.state.ws.rooms.find((r) => r.offeringId === id).id, off.id);
}

/** Upload one PDF to the open room. */
async function upload(fr, name, bytes) {
  const before = await fr.locator('.dr-doc').count();
  await fr.locator('#dr-upload').setInputFiles({ name, mimeType: 'application/pdf', buffer: bytes });
  await fr.waitForFunction((n) => document.querySelectorAll('.dr-doc').length > n, before, { timeout: 20000 });
  await fr.waitForTimeout(200);
}

/** Fill the invite form; basis: { how, since, tick, intro, note } (506(b) only). Does not press Invite. */
async function fillInvite(fr, name, email, basis) {
  if (!(await fr.locator('#dr-p-name').count())) await T.press(fr, '[data-action="dr-invite-form"]');
  await fr.waitForSelector('#dr-p-name', { timeout: 10000 });
  await fr.fill('#dr-p-name', name);
  await fr.fill('#dr-p-email', email);
  if (basis) {
    if (basis.how != null) await fr.selectOption('#dr-p-how', basis.how);
    if (basis.intro != null && (await fr.locator('#dr-p-intro').count())) await fr.fill('#dr-p-intro', basis.intro);
    if (basis.note != null && (await fr.locator('#dr-p-note').count())) await fr.fill('#dr-p-note', basis.note);
    if (basis.since != null) await fr.fill('#dr-p-since', basis.since);
    if (basis.tick != null) await fr.setChecked('#dr-p-enough', !!basis.tick);
  }
  await fr.waitForTimeout(150);
}
const inviteState = (fr) =>
  fr.evaluate(() => {
    const b = document.querySelector('[data-action="dr-invite"]');
    const why = document.getElementById('dr-invite-why');
    const late = document.getElementById('dr-late');
    return { disabled: !b || b.disabled, why: why && !why.hidden ? why.textContent.trim() : '', late: late && !late.hidden ? late.textContent.trim() : '' };
  });
/** Invite with the form as filled; resolves to the new prospect's id. */
async function invite(fr) {
  const n = await fr.evaluate(() => window.CVPortal.state.ws.rooms.reduce((a, r) => a + r.prospects.length, 0));
  await T.press(fr, '[data-action="dr-invite"]');
  await fr.waitForFunction((n) => window.CVPortal.state.ws.rooms.reduce((a, r) => a + r.prospects.length, 0) > n, n, { timeout: 10000 });
  await fr.waitForTimeout(200);
  return fr.evaluate(() => {
    const all = [];
    window.CVPortal.state.ws.rooms.forEach((r) => r.prospects.forEach((p) => all.push(p)));
    return all[all.length - 1].id;
  });
}
const KNOWN = { how: 'relationship', since: '2024-03-01', tick: true };

/** The prospect's page through 'Open as this prospect'. */
async function asProspect(fr, prospectId) {
  await consolePage(fr);
  if (!(await fr.locator('.dr-room').count())) await T.press(fr, '[data-action="dr-room"]');
  await T.press(fr, `[data-action="dr-as"][data-id="${prospectId}"]`);
  await fr.waitForSelector('.dr-rv', { timeout: 10000 });
  await fr.waitForTimeout(200);
}
async function agree(fr, name) {
  await fr.fill('#dr-a-name', name);
  await fr.setChecked('#dr-a-tick', true);
  await T.press(fr, '[data-action="dr-agree"]');
  await fr.waitForSelector('.dr-rdoc, .dr-nodocs', { timeout: 10000 });
  await fr.waitForTimeout(200);
}
/** Back to the console's room page from the prospect's page. */
async function back(fr) {
  await T.press(fr, 'a.dr-back');
  await fr.waitForSelector('.dr-room, .dr', { timeout: 10000 });
  await fr.waitForTimeout(200);
}
const rowText = (fr, prospectId) => T.text(fr, `.dr-pros[data-id="${prospectId}"]`);

/** Opens a document on the prospect's page; resolves when its pages are drawn. */
async function openDoc(fr, docId) {
  await T.press(fr, `[data-action="dr-doc-open"][data-id="${docId}"]`);
  await fr.waitForSelector('#dlg .doc-page', { timeout: 30000 });
  await fr.waitForTimeout(300);
}
async function closeDoc(fr) {
  await T.press(fr, '#dlg [data-action="dr-doc-close"]');
  await fr.waitForFunction(() => !document.getElementById('dlg').open, null, { timeout: 10000 });
  await fr.waitForTimeout(300);
}
/** Room page plus console: a room with one document and Prospect One agreed (through the screens). */
async function roomWithProspect(check, S, size, opts) {
  const o = opts || {};
  const { A, fr, off } = await start(check, S, size, o.exemption || 'Rule 506(b)', o.frame);
  const roomId = await openRoom(fr, off, o.download);
  await upload(fr, 'Memorandum.pdf', await memo(off.name));
  await fillInvite(fr, 'Prospect One', 'prospect.one@example.com', (o.exemption || 'Rule 506(b)') === 'Rule 506(b)' ? KNOWN : null);
  const pid = await invite(fr);
  const docId = await fr.evaluate((r) => window.CVPortal.state.ws.rooms.find((x) => x.id === r).docs[0].id, roomId);
  return { A, fr, off, roomId, pid, docId };
}

/** Controls that would delete a document or a prospect, by visible text or aria-label. */
const deleteControls = (fr) =>
  fr.evaluate(() =>
    Array.from(document.querySelectorAll('#view button, #view a, #view [role=button], #view input[type=button], #dlg button'))
      .filter((el) => el.offsetParent)
      .map((el) => `${el.innerText || el.value || ''} ${el.getAttribute('aria-label') || ''}`.trim())
      .filter((t) => /\b(delete|remove)\b/i.test(t))
  );

const parts = {
  async tracer({ check, S }) {
    const { A, fr, off } = await start(check, S, 'desktop', 'Rule 506(b)');
    await T.go(fr, 'console', '.cs-nav');
    const entry = '.cs-nav-group[aria-label="Raise"] a[href="#console-dataroom"]';
    check('the console menu shows Data room under Raise', (await fr.locator(entry).count()) === 1);
    if (!(await fr.locator(entry).count())) throw new Error('no Data room entry in the console menu');
    await T.press(fr, entry);
    await fr.waitForSelector('.dr', { timeout: 20000 });
    const roomId = await openRoom(fr, off);
    check('the room is a 506(b) room', (await fr.evaluate((r) => window.CVPortal.state.ws.rooms.find((x) => x.id === r).regime, roomId)) === '506b');
    await upload(fr, 'Memorandum.pdf', await memo(off.name));
    const doc = await fr.evaluate((r) => window.CVPortal.state.ws.rooms.find((x) => x.id === r).docs[0], roomId);
    check('the document is recorded with 2 pages', !!doc && doc.pages === 2, doc);
    const stored = await fr.evaluate(async (id) => {
      const b = await window.CVPortal.ops.files.get(id);
      return b ? b.size : 0;
    }, doc.id);
    check('the bytes are in the file store under the document id', stored > 1000, stored);
    await fillInvite(fr, 'Prospect One', 'prospect.one@example.com', KNOWN);
    const pid = await invite(fr);
    check("the row shows 'Personal link (simulated in this demo)'", /Personal link \(simulated in this demo\)/.test(await rowText(fr, pid)), await rowText(fr, pid));
    await asProspect(fr, pid);
    const before = await fr.evaluate(() => ({
      box: !!document.querySelector('.dr-nda-box'),
      ticked: !!(document.getElementById('dr-a-tick') || {}).checked,
      tick: !!document.getElementById('dr-a-tick'),
      docs: document.querySelectorAll('.dr-rdoc').length,
      text: document.getElementById('view').innerText
    }));
    check("the prospect's page shows the NDA box and an unticked box", before.box && before.tick && !before.ticked, before);
    check('no document is listed before agreement', before.docs === 0 && before.text.indexOf('Memorandum') < 0);
    await agree(fr, 'Prospect One');
    check('after agreeing the document is listed', (await fr.locator(`.dr-rdoc[data-id="${doc.id}"]`).count()) === 1);
    await openDoc(fr, doc.id);
    const drawn = await fr.evaluate(() => ({
      pages: document.querySelectorAll('#dlg .doc-page').length,
      frames: document.querySelectorAll('iframe, embed, object').length
    }));
    check('the pages are drawn in the page (2 images, no iframe, embed or object)', drawn.pages === 2 && drawn.frames === 0, drawn);
    const stamp = await fr.evaluate(async () => {
      const NS = window.CVPortal;
      const rv = NS.state.ui.rv || {};
      const s = rv.shown;
      if (!s || !s.bytes) return { none: true };
      const w = NS.state.ws;
      const room = w.rooms.find((r) => r.id === NS.state.ui.roomAs.roomId);
      const p = room.prospects.find((x) => x.id === NS.state.ui.roomAs.prospectId);
      const off = w.offerings.find((o) => o.id === room.offeringId);
      const want = NS.watermark.lines({ name: p.name, email: p.email, day: s.day, viewId: s.viewId, room: off.shortName || off.name, firm: w.tenant.name });
      const lib = await NS.esignKit.reader();
      const d = await lib.getDocument({ data: s.bytes.slice(), isEvalSupported: false }).promise;
      const texts = [];
      for (let i = 1; i <= d.numPages; i++) texts.push((await (await d.getPage(i)).getTextContent()).items.map((x) => x.str).join(' '));
      const W = await NS.esignKit.writer();
      const pdf = await W.PDFDocument.load(s.bytes, { updateMetadata: false });
      return { want, texts, subject: pdf.getSubject(), email: p.email, name: p.name };
    });
    check('the drawn bytes carry the stamp on every page (the diagonal and the footer)', !stamp.none && stamp.texts.length === 2 && stamp.texts.every((t) => t.indexOf(stamp.want.diagonal) >= 0 && t.indexOf(stamp.want.footer) >= 0), stamp);
    check("the stamped copy's Subject names the prospect", !stamp.none && stamp.subject === `Confidential copy for ${stamp.name} ${stamp.email}`, stamp.subject);
    await fr.evaluate(() => {
      const n = Date.now;
      Date.now = () => n() + 30000;
    });
    await closeDoc(fr);
    const v = await fr.evaluate((r) => {
      const p = window.CVPortal.state.ws.rooms.find((x) => x.id === r).prospects[0];
      return p.views.map((x) => ({ seconds: x.seconds, pages: x.pages, how: x.how }));
    }, roomId);
    check('the view is recorded with 2 pages, at least 30 seconds, in the page', v.length === 1 && v[0].pages === 2 && v[0].seconds >= 30 && v[0].how === 'page', v);
    await back(fr);
    const row = await rowText(fr, pid);
    check("the prospect's row shows NDA agreed and 1 view with 2 pages", /NDA agreed/.test(row) && /1 view, 2 pages/.test(row), row);
    const ok = await fr.evaluate((r) => window.CVPortal.dataroom.verify(window.CVPortal.state.ws, r), roomId);
    check('NS.dataroom.verify is ok', ok.ok === true, ok);
    await T.quiet(check, A, fr);
    await A.context.close();
  },

  async basis({ check, S }) {
    const { A, fr, off } = await start(check, S, 'desktop', 'Rule 506(b)');
    await openRoom(fr, off);
    await fillInvite(fr, 'Prospect Two', 'prospect.two@example.com', null);
    let s = await inviteState(fr);
    check('with no basis Invite is disabled with its reason', s.disabled && s.why === S506B, s);
    await fillInvite(fr, 'Prospect Two', 'prospect.two@example.com', { how: 'relationship', since: '2024-03-01' });
    s = await inviteState(fr);
    check('without the tick Invite is disabled', s.disabled && s.why === S506B, s);
    await fillInvite(fr, 'Prospect Two', 'prospect.two@example.com', { how: 'relationship', since: '', tick: true });
    s = await inviteState(fr);
    check('without Since Invite is disabled', s.disabled && s.why === S506B, s);
    await fillInvite(fr, 'Prospect Two', 'prospect.two@example.com', { how: 'introduced', since: '2024-03-01', tick: true });
    s = await inviteState(fr);
    check("'Introduced by' empty keeps Invite disabled", s.disabled && s.why === S506B, s);
    await fillInvite(fr, 'Prospect Two', 'prospect.two@example.com', { intro: 'Pat Example' });
    s = await inviteState(fr);
    check('with Introduced by filled Invite is enabled', !s.disabled && !s.why, s);
    const tick = await fr.evaluate(() => {
      const el = document.getElementById('dr-p-enough');
      const lab = el && el.closest('label');
      return lab ? lab.innerText : '';
    });
    check("the tick sentence with 'To be confirmed'", tick.indexOf(BASIS_TICK) >= 0 && /To be confirmed/.test(tick), tick);
    await fillInvite(fr, 'Prospect Two', 'prospect.two@example.com', { since: today() });
    s = await inviteState(fr);
    check('Since today shows the warning and Invite still works', !s.disabled && s.late === LATE, s);
    const pid = await invite(fr);
    const p = await fr.evaluate((id) => {
      let out = null;
      window.CVPortal.state.ws.rooms.forEach((r) => r.prospects.forEach((x) => x.id === id && (out = x)));
      return out;
    }, pid);
    check('the prospect is kept with the basis recorded', !!p && p.basis && p.basis.kind === 'introduced' && p.basis.introducedBy === 'Pat Example' && p.basis.enough === true, p && p.basis);
    const page = await viewText(fr);
    check('no Shared link control on the 506(b) page', (await fr.locator('#dr-link').count()) === 0 && page.indexOf('Shared link') < 0);
    const addr = await fr.evaluate(() => Array.from(document.querySelectorAll('#view input, #view textarea')).map((el) => el.value).filter((v) => /https?:\/\/|#room/.test(v)));
    check('no copyable room address on the 506(b) page', addr.length === 0 && !/https?:\/\/\S*room|#room/.test(page), addr);
    await T.quiet(check, A, fr);
    await A.context.close();
  },

  async r506c({ check, S }) {
    const { A, fr, off } = await start(check, S, 'desktop', 'Rule 506(c)');
    await openRoom(fr, off);
    check('the 506(c) invite form has no basis fields', (await (async () => {
      await T.press(fr, '[data-action="dr-invite-form"]');
      await fr.waitForSelector('#dr-p-name', { timeout: 10000 });
      return (await fr.locator('#dr-p-how, #dr-p-since, #dr-p-enough').count()) === 0;
    })()));
    await fillInvite(fr, 'Prospect Three', 'prospect.three@example.com', null);
    const s = await inviteState(fr);
    check('name and email are enough to invite', !s.disabled, s);
    await invite(fr);
    check('the Shared link control is there, off', (await fr.locator('#dr-link').count()) === 1 && !(await fr.isChecked('#dr-link')));
    await fr.setChecked('#dr-link', true);
    await fr.waitForTimeout(300);
    const on = await fr.evaluate(() => window.CVPortal.state.ws.rooms[0].openLink);
    check('Shared link turns on', on === true && (await fr.isChecked('#dr-link')));
    check('with its sentence', (await viewText(fr)).indexOf(LINK_LINE) >= 0);
    const regA = await T.ws(fr, (w) => {
      const o = w.offerings[1];
      o.structure = Object.assign({}, o.structure || {}, { exemption: 'Regulation A Tier 2' });
      o.status = 'Raising';
      return o.id;
    });
    await T.press(fr, '[data-action="dr-list"]');
    await fr.waitForSelector(`.dr-off[data-id="${regA}"]`, { timeout: 10000 });
    const card = await T.text(fr, `.dr-off[data-id="${regA}"]`);
    check('the Regulation A offering shows its sentence and no Open a data room', card.indexOf(REGA) >= 0 && (await fr.locator(`[data-action="dr-open-form"][data-id="${regA}"]`).count()) === 0, card);
    await T.quiet(check, A, fr);
    await A.context.close();
  },

  async nda({ check, S }) {
    const { A, fr, pid, docId } = await roomWithProspect(check, S, 'desktop');
    await asProspect(fr, pid);
    await agree(fr, 'Prospect One');
    check('agreed: the document is listed', (await fr.locator(`.dr-rdoc[data-id="${docId}"]`).count()) === 1);
    await back(fr);
    await T.press(fr, '[data-action="dr-nda-change"]');
    await fr.waitForSelector('#dr-nda-new-text', { timeout: 10000 });
    await fr.fill('#dr-nda-new-text', 'A changed agreement. <b>bold</b> Keep everything confidential.');
    await T.press(fr, '[data-action="dr-nda-save"]');
    await fr.waitForTimeout(400);
    const row = await rowText(fr, pid);
    check("the console's row shows the new version not agreed", /New version not agreed/.test(row), row);
    await asProspect(fr, pid);
    const page = await fr.evaluate(() => ({ docs: document.querySelectorAll('.dr-rdoc').length, box: (document.querySelector('.dr-nda-box') || {}).innerText || '', bold: document.querySelectorAll('.dr-nda-box b').length }));
    check('the prospect is asked again and sees no document', page.docs === 0 && /A changed agreement/.test(page.box), page);
    check("'<b>' in the NDA makes no element", page.bold === 0 && page.box.indexOf('<b>bold</b>') >= 0, page);
    await agree(fr, 'Prospect One');
    check('after agreeing again the document is listed', (await fr.locator(`.dr-rdoc[data-id="${docId}"]`).count()) === 1);
    await T.quiet(check, A, fr);
    await A.context.close();
  },

  async hide({ check, S }) {
    const { A, fr, pid, docId, roomId } = await roomWithProspect(check, S, 'desktop');
    await asProspect(fr, pid);
    await agree(fr, 'Prospect One');
    await openDoc(fr, docId);
    await closeDoc(fr);
    check('no Delete or Remove control on the room page', (await deleteControls(fr)).length === 0, await deleteControls(fr));
    await back(fr);
    check('no Delete or Remove control on the console page', (await deleteControls(fr)).length === 0, await deleteControls(fr));
    await T.press(fr, `[data-action="dr-hide-ask"][data-id="${docId}"]`);
    await fr.waitForSelector('#dr-hide-why', { timeout: 10000 });
    await fr.fill('#dr-hide-why', 'Replaced by a newer version');
    await T.press(fr, '[data-action="dr-hide"]');
    await fr.waitForTimeout(400);
    const row = await T.text(fr, `.dr-doc[data-id="${docId}"]`);
    const actor = await fr.evaluate(() => String(window.CVPortal.app.actor() || '').trim());
    check("the row stays with 'Hidden <date> by <name>' and its views", /Hidden [A-Z][a-z]{2} \d{1,2}, \d{4} by /.test(row) && row.indexOf(actor) >= 0 && /1 view/.test(row), { row, actor });
    const d = await fr.evaluate((r) => window.CVPortal.state.ws.rooms.find((x) => x.id === r).docs.length, roomId);
    check('the document is still in the room', d === 1, d);
    await asProspect(fr, pid);
    check('the prospect no longer sees it', (await fr.locator(`.dr-rdoc[data-id="${docId}"]`).count()) === 0);
    await T.quiet(check, A, fr);
    await A.context.close();
  },

  async interest({ check, S }) {
    const { A, fr, off } = await start(check, S, 'desktop', 'Rule 506(b)');
    const look = async () => {
      await T.go(fr, 'console', '.cs-main');
      const raised = await fr.evaluate(() => {
        const dt = Array.from(document.querySelectorAll('#view dt')).find((x) => x.textContent.trim() === 'Capital raised');
        return dt && dt.nextElementSibling ? dt.nextElementSibling.textContent : '';
      });
      await T.go(fr, 'console-investors', '.cs-main');
      const inv = await fr.evaluate(() => `${document.querySelector('#view .cs-head').innerText} | ${document.querySelectorAll('#view tbody tr').length}`);
      await T.go(fr, `console-offering-${off.id}`, '.cs-main');
      const offr = await fr.evaluate(() => {
        const head = document.querySelector('#view .cs-head p');
        const panel = Array.from(document.querySelectorAll('#view .cs-panel')).find((p) => !!p.querySelector('.cs-elig-count'));
        return `${head ? head.innerText : ''} | ${panel ? panel.innerText : ''}`;
      });
      return { raised, inv, offr };
    };
    const was = await look();
    const roomId = await openRoom(fr, off);
    await upload(fr, 'Memorandum.pdf', await memo(off.name));
    await fillInvite(fr, 'Prospect One', 'prospect.one@example.com', KNOWN);
    const pid = await invite(fr);
    await asProspect(fr, pid);
    await agree(fr, 'Prospect One');
    const legend = await T.text(fr, '.dr-ind-legend');
    check("the indication form carries the legend with 'To be confirmed'", legend.indexOf(IND_LEGEND) >= 0 && /To be confirmed/.test(legend), legend);
    await fr.waitForFunction(() => !document.querySelector('#toasts .toast'), null, { timeout: 8000 }).catch(() => {});
    await T.press(fr, '[data-action="dr-ind-save"]');
    await fr.waitForTimeout(300);
    const t1 = await toasts(fr);
    check("the toast after Save ends '(simulated in this demo)'", t1.some((x) => /\(simulated in this demo\)$/.test(x)), t1);
    let ints = await fr.evaluate((r) => window.CVPortal.state.ws.rooms.find((x) => x.id === r).prospects[0].interest, roomId);
    check('Save with no amount records an indication', ints.length === 1 && ints[0].kind === 'indicated' && ints[0].cents === null, ints);
    const cls = await fr.evaluate(() => Array.from(document.querySelectorAll('#dr-i-cls option')).map((o) => o.value).filter(Boolean));
    await fr.fill('#dr-i-amt', '250,000');
    if (cls.length) await fr.selectOption('#dr-i-cls', cls[0]);
    await T.press(fr, '[data-action="dr-ind-save"]');
    await fr.waitForTimeout(300);
    ints = await fr.evaluate((r) => window.CVPortal.state.ws.rooms.find((x) => x.id === r).prospects[0].interest, roomId);
    check('changed to 250,000 (in a class when the offering has one)', ints.length === 2 && ints[1].kind === 'changed' && ints[1].cents === 25000000 && ints[1].cls === (cls[0] || ''), ints);
    check('the current indication is shown', /\$250,000/.test(await T.text(fr, '.dr-ind-now')), await T.text(fr, '.dr-ind-now'));
    await fr.fill('#dr-i-note', 'Please use routing 190000017 for me');
    await T.press(fr, '[data-action="dr-ind-save"]');
    await fr.waitForTimeout(300);
    check('a note with a routing number is refused', (await T.text(fr, '.dr-ind-err')) === 'Bank and taxpayer numbers are not asked for here.' && (await fr.evaluate((r) => window.CVPortal.state.ws.rooms.find((x) => x.id === r).prospects[0].interest.length, roomId)) === 2, await T.text(fr, '.dr-ind-err'));
    await fr.fill('#dr-i-note', '');
    await back(fr);
    const pl = await T.text(fr, '.dr-pipeline');
    check('the pipeline line counts the current indication apart from capital raised', pl === 'Indicated: $250,000 from 1 prospect. Not part of capital raised.', pl);
    check("the console row shows the latest indication", /\$250,000/.test(await rowText(fr, pid)), await rowText(fr, pid));
    await asProspect(fr, pid);
    await T.press(fr, '[data-action="dr-ind-withdraw"]');
    await fr.waitForTimeout(300);
    ints = await fr.evaluate((r) => window.CVPortal.state.ws.rooms.find((x) => x.id === r).prospects[0].interest, roomId);
    check('Withdraw records a withdrawal', ints.length === 3 && ints[2].kind === 'withdrawn', ints);
    await back(fr);
    const pl2 = await T.text(fr, '.dr-pipeline');
    check('the pipeline counts only current indications', pl2 === 'Indicated: $0 from 0 prospects. Not part of capital raised.', pl2);
    check('the row shows the withdrawal', /Withdrawn/.test(await rowText(fr, pid)), await rowText(fr, pid));
    const now = await look();
    check("the Overview's capital raised is the same text as before the room", now.raised === was.raised && !!was.raised, { was: was.raised, now: now.raised });
    check("the Investors page's count is the same text as before the room", now.inv === was.inv, { was: was.inv, now: now.inv });
    check("the offering's head and 506(b) panel are the same text as before the room", now.offr === was.offr && /Non-accredited purchasers: \d+ of \d+/.test(was.offr), { was: was.offr, now: now.offr });
    await T.quiet(check, A, fr);
    await A.context.close();
  },

  async invite({ check, S }) {
    const { A, fr, off, pid, roomId } = await roomWithProspect(check, S, 'desktop');
    await asProspect(fr, pid);
    await agree(fr, 'Prospect One');
    await fr.fill('#dr-q-body', 'When is the first close?');
    await T.press(fr, '[data-action="dr-q-send"]');
    await fr.waitForTimeout(400);
    check('the question is shown on the room page', /When is the first close\?/.test(await T.text(fr, '.dr-q-thread')), await T.text(fr, '.dr-q-thread'));
    await back(fr);
    await T.press(fr, `[data-action="dr-sub"][data-id="${pid}"]`);
    await fr.waitForSelector('#iv-email', { timeout: 10000 });
    const form = await fr.evaluate(() => ({
      route: window.CVPortal.state.route,
      first: (document.getElementById('iv-contact') || {}).value,
      last: (document.getElementById('iv-last') || {}).value,
      email: (document.getElementById('iv-email') || {}).value,
      off: (document.getElementById('iv-off') || {}).value
    }));
    check("Invite to subscribe opens the Investors page's form with the name, email and offering", form.route === 'console-investors' && form.first === 'Prospect' && form.last === 'One' && form.email === 'prospect.one@example.com' && form.off === off.id, form);
    const at = await fr.evaluate((r) => window.CVPortal.state.ws.rooms.find((x) => x.id === r).prospects[0].subscribeInvitedAt, roomId);
    check('the room records the time', /^\d{4}-\d{2}-\d{2}T/.test(at || ''), at);
    await T.go(fr, 'console-messages', '.msg');
    const rows = await fr.evaluate(() => Array.from(document.querySelectorAll('.msg-row')).map((r) => r.innerText));
    check("the console's Messages page lists 'Prospect One (prospect)'", rows.some((r) => r.indexOf('Prospect One (prospect)') >= 0), rows);
    await T.go(fr, 'console-dataroom', '.dr');
    if (!(await fr.locator('.dr-room').count())) await T.press(fr, '[data-action="dr-room"]');
    await T.press(fr, `[data-action="dr-msg"][data-id="${pid}"]`);
    await fr.waitForSelector('.msg-thread', { timeout: 10000 });
    check("Message opens the prospect's thread with the question", /When is the first close\?/.test(await T.text(fr, '.msg-thread')), await T.text(fr, '.msg-thread'));
    await T.quiet(check, A, fr);
    await A.context.close();
  },

  async phone({ check, S }) {
    for (const size of ['phone', 'desktop']) await screens(check, S, size);
    // the managed edition: no Data room
    const { A, fr } = await T.framed(S, 'desktop', { page: 'index.html' });
    await T.sample(fr, { role: 'staff' });
    await fr.waitForTimeout(800);
    await T.go(fr, 'console', '.cs-nav');
    const m = await fr.evaluate(() => ({
      item: document.querySelectorAll('.cs-nav a[href="#console-dataroom"]').length,
      model: typeof window.CVPortal.dataroom,
      views: typeof window.CVPortal.views['console-dataroom'] + ' ' + typeof window.CVPortal.views.room
    }));
    check("index.html's console has no Data room item and NS.dataroom is undefined", m.item === 0 && m.model === 'undefined' && m.views === 'undefined undefined', m);
    await A.context.close();
  }
};

/* ---------- part phone ---------- */
async function judge(check, fr, label) {
  const o = await fr.evaluate(() => ({ doc: document.documentElement.scrollWidth, vw: innerWidth }));
  check(`${label}: no horizontal overflow`, o.doc <= o.vw, o);
  await T.wayOut(check, fr);
  await T.leak(check, fr);
}
/** The open dialog scrolled to its end: its last control on screen and no sideways overflow. */
async function dialogEnd(check, fr, label) {
  const end = await fr.evaluate(async () => {
    const d = document.getElementById('dlg');
    const els = Array.from(d.querySelectorAll('*')).filter((el) => el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY));
    const sc = els.length ? els[els.length - 1] : d;
    sc.scrollTop = sc.scrollHeight;
    d.scrollTop = d.scrollHeight;
    await new Promise((r) => setTimeout(r, 300));
    const ctl = Array.from(d.querySelectorAll('button, a, input, select, textarea')).filter((el) => el.offsetParent);
    const last = ctl[ctl.length - 1];
    const pages = d.querySelectorAll('.doc-page');
    const lastPage = pages[pages.length - 1];
    const inView = (el) => {
      if (!el) return false;
      const r = el.getBoundingClientRect();
      return r.bottom <= innerHeight + 1 && r.top >= -1 && r.right <= innerWidth + 1 && r.height > 0;
    };
    const close = d.querySelector('[data-action="dr-doc-close"]');
    return { open: d.open, pages: pages.length, lastPage: !lastPage || lastPage.getBoundingClientRect().bottom <= innerHeight + 1, close: inView(close), last: inView(last) || (close && inView(close)), docW: document.documentElement.scrollWidth, vw: innerWidth };
  });
  check(`${label}: the dialog scrolls to its last page with Close on screen`, end.open && end.lastPage && end.close && end.docW <= end.vw, end);
}
async function screens(check, S, size) {
  const tag = size;
  const { A, fr, off } = await start(check, S, size, 'Rule 506(b)');
  await consolePage(fr);
  const first = await viewText(fr);
  check(`${tag} console: the no-server line`, first.indexOf(NO_SERVER) >= 0);
  check(`${tag} console: the screenshot sentence`, first.indexOf(SHOTS_LINE) >= 0);
  await judge(check, fr, `${tag} console Data room, no room`);
  // a long agreement (the starter text plus invented clauses), so the box has more than it shows
  const LONG = Array.from({ length: 30 }, (_, i) => `\n${i + 5}. An invented clause of the agreement, numbered ${i + 5}, long enough to wrap on a phone screen.`).join('');
  const roomId = await openRoom(fr, off, 'watermarked', LONG);
  await upload(fr, 'Memorandum.pdf', await memo(off.name));
  await fillInvite(fr, 'Prospect One', 'prospect.one@example.com', KNOWN);
  await judge(check, fr, `${tag} console invite form`);
  const pid = await invite(fr);
  await T.press(fr, '[data-action="dr-nda-change"]');
  await fr.waitForSelector('#dr-nda-new-text', { timeout: 10000 });
  await judge(check, fr, `${tag} console Change NDA`);
  await T.press(fr, '[data-action="dr-nda-cancel"]');
  const docId = await fr.evaluate((r) => window.CVPortal.state.ws.rooms.find((x) => x.id === r).docs[0].id, roomId);
  await T.press(fr, `[data-action="dr-hide-ask"][data-id="${docId}"]`);
  await fr.waitForSelector('#dr-hide-why', { timeout: 10000 });
  await judge(check, fr, `${tag} console Hide`);
  await T.press(fr, '[data-action="dr-hide-cancel"]');
  await asProspect(fr, pid);
  await judge(check, fr, `${tag} room NDA`);
  const box = await fr.evaluate(() => {
    const b = document.querySelector('.dr-nda-box');
    if (!b) return { none: true };
    const cs = getComputedStyle(b);
    const r = b.getBoundingClientRect();
    return { scrolls: /auto|scroll/.test(cs.overflowY), tall: b.scrollHeight > b.clientHeight, fits: r.height <= innerHeight, right: r.right <= innerWidth + 1 };
  });
  check(`${tag} the NDA box scrolls inside the page`, !box.none && box.scrolls && box.tall && box.fits && box.right, box);
  await agree(fr, 'Prospect One');
  await judge(check, fr, `${tag} room documents, indication and questions`);
  await openDoc(fr, docId);
  await dialogEnd(check, fr, `${tag} room open document`);
  check(`${tag} Download is offered in a watermarked room`, (await fr.locator('#dlg [data-action="dr-doc-dl"]').count()) === 1);
  await closeDoc(fr);
  await fr.fill('#dr-q-body', 'A question from a phone');
  await T.press(fr, '[data-action="dr-q-send"]');
  await fr.waitForTimeout(300);
  await judge(check, fr, `${tag} room after a question`);
  if (size === 'phone') {
    const shots = process.env.P6_SHOTS || Lib.OUT;
    fs.mkdirSync(shots, { recursive: true });
    await A.page.screenshot({ path: path.join(shots, 'dataroom-room-390.png') });
  }
  await back(fr);
  await judge(check, fr, `${tag} console room with a prospect and activity`);
  if (size === 'phone') await A.page.screenshot({ path: path.join(process.env.P6_SHOTS || Lib.OUT, 'dataroom-console-390.png') });
  await T.quiet(check, A, fr);
  await A.context.close();
}

Lib.runParts(parts, { name: 'DATAROOM FLOW', unit: 'parts', flag: '--only', browser: true });
