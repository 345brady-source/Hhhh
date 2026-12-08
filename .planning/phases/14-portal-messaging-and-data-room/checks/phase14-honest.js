// gate: browser
// last "HONEST 14: PASS (parts run: 6)"
// The phase 14 honesty check (plan 14-11, MS-16 with MS-05, MS-06, MS-08, C-05): everything phase 14 shows, in the
// sandboxed frame whose policy refuses every connection (lib10), with the Kestrel Bay sample and no server.
// The walk (parts words, nonet, ways; 1280x800 and 390x844 with touch): the console's Messages page with no thread, New
// message, a message with a PDF sent (the open thread), the PDF dialog, the list with threads, New broadcast, its Review,
// the message record dialog; the investor's Messages page (View portal) and an open thread; the console's Data room page
// with no room, the Open a data room form, a 506(b) room, the invite form, Change NDA, Hide; the prospect's room before
// and after the NDA (the indication form), an open document, after a question; the console room with activity; the
// 506(b) offering's sign-up link dialog; a 506(c) room set to e-signature: the room, the consent step, the signing step.
//   words    the visible text of every view of the walk at both sizes, emails.js render of the four notice kinds' samples
//            (each variant: subject, text, HTML) and the four guide entries (server/help/guide.md: console-messages,
//            console-dataroom, messages, room): no vendor, model or library name (P6/lib.js VENDORS and VENDOR_RE, link
//            tokens taken out) and no form of the forbidden word (WORD_RE); 'To be confirmed' is beside each legal
//            sentence: the room legend, the indication legend, the 506(b) tick, the starter NDA label, the 506(b)
//            sign-up hint
//   nonet    every view of the walk at both sizes: the policy refused nothing and no request left the page (after lib10's
//            proveRefused), and the no-server line on both Messages pages and on the Data room page
//   ways     every view of the walk at both sizes: no horizontal overflow; with no dialog open a way out on screen at the
//            top, middle and end (lib10 wayOut, P6/ways-out.js's rule); an open dialog scrolls to its last control with a
//            way to close it on screen (P6/email-dialog.js's rule)
//   nodelete the source of assets/js/inbox.js, inbox-ui.js, dataroom.js, dataroom-ui.js, watermark.js, server/lib/inbox.mjs
//            and server/lib/dataroom.mjs, comment lines removed, has no call of the file store's del, the server store's
//            remove or removeBlob, and no 'DELETE' route; the one exception (orchestrator ruling, 14-11): dataroom-ui.js
//            calls files.del exactly once, inside endEsign (the prospect's own temporary signing copies), and in
//            remoteSigned's try that await endEsign() comes after roomCall('POST', '/v1/room/nda'); console.js's docs-remove action equals P14_BASE's byte for byte;
//            no view of the walk (1280x800) has a control labelled Delete or Remove
//   managed  index.html (the managed edition) as staff and as sponsor: the console menu, the portal menu, the portal's
//            Home and Documents pages and the console's Documents and Notices pages equal P14_BASE's byte for byte;
//            NS.inbox, NS.dataroom and NS.watermark are undefined there
//   same     in the page, NS.inbox.PATTERNS' sources and flags equal NS.emails.PATTERNS'; NS.inbox.LIMITS equals the
//            server module's LIMITS (read from server/lib/inbox.mjs's text) for the keys they share
// P14_BASE is the base tree (a folder). Unset, the commit in SCRATCH/exec-14-04/base-commit.txt (the orchestrator's base
// for the phase 14 checks, as messages-flow.js reads it) is unpacked into a folder removed at exit. Plan 14-11's own run
// sets P14_BASE to the tree before phase 14 (SCRATCH/exec-14-11/p14-base.txt).
//   P14_BASE=<folder> NODE_PATH=$(npm root -g) node phase14-honest.js [--only part1,part2]
// The last line is "HONEST 14: PASS (parts run: N)" or "HONEST 14: FAIL (parts run: N) - <parts>".
const T = require('./lib14.js');
const Lib = T.Lib;
const F = require('./fixtures/room-pdf.js');

const fs = require('fs');
const os = require('os');
const path = require('path');

const MSG_NO_SERVER = 'Messages are kept in this browser only. With your server connected they are kept there and reach investors on their own devices.';
const ROOM_NO_SERVER = 'The data room is kept in this browser only. With your server connected, prospects open it on their own devices.';
const TBC = 'To be confirmed';
const KNOWN = { how: 'relationship', since: '2024-03-01', tick: true };
const L = require(path.join(Lib.ROOT, 'assets', 'vendor', 'pdfwrite', 'write.js'));
const memo = async (label) => Buffer.from(await F.memo(L, { pages: 2, label: label || 'Fund II' }));

/* ---------- the walk ---------- */

async function ready(fr) {
  await fr.waitForFunction(() => !!(window.CVPortal.inbox && window.CVPortal.inbox.ready), null, { timeout: 20000 });
  await fr.evaluate(() => window.CVPortal.inbox.ready);
  await fr.waitForFunction(() => !!(window.CVPortal.views['console-dataroom'] && window.CVPortal.views.room), null, { timeout: 20000 });
  await fr.evaluate(() => window.CVPortal.app.render());
  await fr.waitForTimeout(200);
}
const dialogOpen = (fr) => fr.evaluate(() => !!(document.getElementById('dlg') && document.getElementById('dlg').open));
async function closeDialog(fr) {
  if (!(await dialogOpen(fr))) return;
  const sel = ['#dlg [data-action="close-dialog"]', '#dlg [data-action="dr-doc-close"]'];
  for (const s of sel)
    if (await fr.locator(s).count()) {
      await T.press(fr, s);
      break;
    }
  await fr.waitForFunction(() => !document.getElementById('dlg').open, null, { timeout: 10000 }).catch(() => {});
  await fr.waitForTimeout(200);
}
function firstHolder(fr) {
  return fr.evaluate(() => {
    const w = window.CVPortal.state.ws;
    const inv = w.investors.find((i) => i.onboarding && i.onboarding.status === 'complete' && i.positions.length);
    return { id: inv.id, title: inv.title, offeringId: inv.positions[0].offeringId };
  });
}
async function portalMessages(fr) {
  const link = fr.locator('.pt-nav a[href="#messages"]');
  if (!(await link.isVisible().catch(() => false)) && (await fr.locator('[data-action=nav-toggle]').count())) await T.press(fr, '[data-action=nav-toggle]');
  await T.press(fr, '.pt-nav a[href="#messages"]');
  await fr.waitForSelector('.msg', { timeout: 20000 });
  await fr.waitForTimeout(300);
}
async function upload(fr, name, bytes) {
  const before = await fr.locator('.dr-doc').count();
  await fr.locator('#dr-upload').setInputFiles({ name, mimeType: 'application/pdf', buffer: bytes });
  await fr.waitForFunction((n) => document.querySelectorAll('.dr-doc').length > n, before, { timeout: 20000 });
  await fr.waitForTimeout(200);
}
async function inviteNow(fr) {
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
async function asProspect(fr, roomId, prospectId) {
  await T.go(fr, 'console-dataroom', '.dr');
  if (!(await fr.locator(`.dr-pros[data-id="${prospectId}"]`).count())) await T.press(fr, `[data-action="dr-room"][data-id="${roomId}"]`);
  await T.press(fr, `[data-action="dr-as"][data-id="${prospectId}"]`);
  await fr.waitForSelector('.dr-rv', { timeout: 10000 });
  await fr.waitForTimeout(200);
}
async function seedTemplate(fr) {
  const doc = await L.PDFDocument.create();
  const font = await doc.embedFont(L.StandardFonts.Helvetica);
  const page = doc.addPage([612, 792]);
  page.drawText('Confidentiality agreement', { x: 72, y: 700, size: 18, font });
  page.drawText('An invented agreement that exists only to test the data room.', { x: 72, y: 660, size: 11, font });
  const b64 = Buffer.from(await doc.save()).toString('base64');
  const fields = [{ id: 'nf1', signerRole: 'Investor', type: 'signature', page: 1, x: 0.12, y: 0.66, w: 0.3, h: 0.05, required: true, label: '', value: '' }];
  return fr.evaluate(
    async ({ b64, fields }) => {
      const NS = window.CVPortal;
      const ws = NS.state.ws;
      const bin = atob(b64);
      const u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      await NS.ops.files.put('tpl-doc-nda', new Blob([u8], { type: 'application/pdf' }));
      ws.esignTemplates = ws.esignTemplates || [];
      const t = { id: 'tpl-nda-test', title: 'Mutual NDA', fileName: 'Mutual_NDA.pdf', docId: 'tpl-doc-nda', pages: 1, pageSizes: [{ w: 612, h: 792 }], sha256: NS.audit.sha256(u8), roles: ['Investor'], message: '', createdAt: new Date().toISOString(), fields };
      ws.esignTemplates.push(t);
      NS.app.save(true);
      return t.id;
    },
    { b64, fields }
  );
}

/**
 * Every phase 14 view, in order, in a fresh frame of the given size; visit(label, ctx) runs on each with
 * ctx = { A, fr, size, legal } (legal: the name of the legal sentence the view shows, when it shows one).
 */
async function walk(check, S, size, visit) {
  const { A, fr } = await T.framed(S, size);
  await T.proveRefused(check, A, fr);
  await T.sample(fr, { role: 'admin' });
  await ready(fr);
  const off = await T.ws(fr, (w) => {
    const set = (o, ex) => {
      o.structure = Object.assign({}, o.structure || {}, { exemption: ex });
      o.status = 'Raising';
      return { id: o.id, name: o.name };
    };
    return [set(w.offerings[0], 'Rule 506(b)'), set(w.offerings[1], 'Rule 506(c)')];
  });
  const at = (label, extra) => visit(label, Object.assign({ A, fr, size }, extra || {}));

  // the console's Messages page
  await T.go(fr, 'console-messages', '.msg');
  await at('console Messages, no thread', { noServer: MSG_NO_SERVER });
  const who = await firstHolder(fr);
  await T.press(fr, '[data-action="msg-new"]');
  await fr.waitForSelector('#msg-q', { timeout: 10000 });
  await at('New message');
  await fr.fill('#msg-q', who.title);
  await fr.waitForTimeout(200);
  await T.press(fr, `[data-action="msg-pick"][data-id="${who.id}"]`);
  await fr.waitForSelector('#msg-about', { timeout: 10000 });
  await fr.selectOption('#msg-about', who.offeringId);
  await T.press(fr, '[data-action="msg-start"]');
  await fr.waitForSelector('#msg-body', { timeout: 10000 });
  await fr.locator('#msg-files').setInputFiles([{ name: 'Quarterly letter.pdf', mimeType: 'application/pdf', buffer: await memo('Quarterly letter') }]);
  await fr.waitForTimeout(600);
  await fr.fill('#msg-body', 'The quarterly letter is attached.');
  await T.press(fr, '[data-action="msg-send"]');
  await fr.waitForSelector('.msg-thread .msg-file', { timeout: 10000 });
  await fr.waitForTimeout(300);
  await at('console open thread', { noServer: MSG_NO_SERVER });
  await T.press(fr, '.msg-thread [data-action="msg-file"][data-kind="pdf"]');
  await fr.waitForSelector('#dlg .doc-page', { timeout: 30000 });
  await fr.waitForTimeout(400);
  await at('the message PDF dialog');
  await closeDialog(fr);
  await T.go(fr, 'console-messages', '.msg');
  await at('console Messages with threads', { noServer: MSG_NO_SERVER });
  await T.press(fr, '[data-action="msg-broadcast"]');
  await fr.waitForSelector('#msg-aud', { timeout: 10000 });
  await at('New broadcast');
  await fr.selectOption('#msg-aud', `offering:${who.offeringId}`);
  await fr.waitForTimeout(200);
  await fr.fill('#msg-body', 'A note to the holders of this offering.');
  await T.press(fr, '[data-action="msg-review"]');
  await fr.waitForSelector('.msg-review', { timeout: 10000 });
  await at('broadcast Review');
  await T.press(fr, '[data-action="msg-bc-send"]');
  await fr.waitForTimeout(500);
  await T.go(fr, 'console-messages', '.msg');
  await T.press(fr, '[data-action="msg-record"]');
  await fr.waitForSelector('#dlg[open] [data-action="msg-record-go"]', { timeout: 10000 });
  await at('the message record dialog');
  await closeDialog(fr);

  // the investor's Messages page
  await T.asInvestor(fr, who.id);
  await portalMessages(fr);
  await at('portal Messages', { noServer: MSG_NO_SERVER });
  await T.press(fr, '[data-action="msg-open"]');
  await fr.waitForSelector('.msg-thread', { timeout: 10000 });
  await fr.waitForTimeout(300);
  await at('portal open thread', { noServer: MSG_NO_SERVER });
  await fr.fill('#msg-body', 'Thank you');
  await T.press(fr, '[data-action="msg-send"]');
  await fr.waitForTimeout(400);

  // the console's Data room page
  await T.go(fr, 'console-dataroom', '.dr');
  await at('console Data room, no room', { noServer: ROOM_NO_SERVER });
  await T.press(fr, `[data-action="dr-open-form"][data-id="${off[0].id}"]`);
  await fr.waitForSelector('#dr-nda-text', { timeout: 10000 });
  await at('Open a data room form', { legal: 'starter' });
  await fr.selectOption('#dr-download', 'watermarked').catch(() => {});
  await T.press(fr, '[data-action="dr-open"]');
  await fr.waitForSelector('.dr-room', { timeout: 10000 });
  const roomId = await fr.evaluate((id) => window.CVPortal.state.ws.rooms.find((r) => r.offeringId === id).id, off[0].id);
  await upload(fr, 'Memorandum.pdf', await memo(off[0].name));
  await at('console 506(b) room', { noServer: ROOM_NO_SERVER });
  await T.press(fr, '[data-action="dr-invite-form"]');
  await fr.waitForSelector('#dr-p-name', { timeout: 10000 });
  await at('the invite form', { legal: 'tick' });
  await fr.fill('#dr-p-name', 'Prospect One');
  await fr.fill('#dr-p-email', 'prospect.one@example.com');
  await fr.selectOption('#dr-p-how', KNOWN.how);
  await fr.fill('#dr-p-since', KNOWN.since);
  await fr.setChecked('#dr-p-enough', true);
  await fr.waitForTimeout(150);
  const pid = await inviteNow(fr);
  await T.press(fr, '[data-action="dr-nda-change"]');
  await fr.waitForSelector('#dr-nda-new-text', { timeout: 10000 });
  await at('Change NDA');
  await T.press(fr, '[data-action="dr-nda-cancel"]');
  const docId = await fr.evaluate((r) => window.CVPortal.state.ws.rooms.find((x) => x.id === r).docs[0].id, roomId);
  await T.press(fr, `[data-action="dr-hide-ask"][data-id="${docId}"]`);
  await fr.waitForSelector('#dr-hide-why', { timeout: 10000 });
  await at('Hide a document');
  await T.press(fr, '[data-action="dr-hide-cancel"]');
  await fr.waitForTimeout(200);

  // the prospect's room
  await asProspect(fr, roomId, pid);
  await at('room before the NDA', { legal: 'room' });
  await fr.fill('#dr-a-name', 'Prospect One');
  await fr.setChecked('#dr-a-tick', true);
  await T.press(fr, '[data-action="dr-agree"]');
  await fr.waitForSelector('.dr-rdoc', { timeout: 10000 });
  await fr.waitForTimeout(200);
  await at('room after the NDA, with the indication form', { legal: 'indication' });
  await T.press(fr, `[data-action="dr-doc-open"][data-id="${docId}"]`);
  await fr.waitForSelector('#dlg .doc-page', { timeout: 30000 });
  await fr.waitForTimeout(400);
  await at('room open document');
  await closeDialog(fr);
  await fr.fill('#dr-q-body', 'When is the first close?');
  await T.press(fr, '[data-action="dr-q-send"]');
  await fr.waitForTimeout(400);
  await at('room after a question');
  await T.press(fr, 'a.dr-back');
  await fr.waitForSelector('.dr-room, .dr', { timeout: 10000 });
  await fr.waitForTimeout(200);
  await at('console room with activity', { noServer: ROOM_NO_SERVER });

  // the 506(b) offering's sign-up link
  await T.go(fr, `console-offering-${off[0].id}`, `[data-action="join-link"][data-id="${off[0].id}"]`);
  await T.press(fr, `[data-action="join-link"][data-id="${off[0].id}"]`);
  await fr.waitForSelector('#dlg[open]', { timeout: 10000 });
  await fr.waitForTimeout(300);
  await at('the 506(b) sign-up link dialog', { legal: 'signup' });
  await closeDialog(fr);

  // the e-sign step: a 506(c) room set to e-signature
  const tplId = await seedTemplate(fr);
  await T.go(fr, 'console-dataroom', '.dr');
  if (!(await fr.locator(`[data-action="dr-open-form"][data-id="${off[1].id}"]`).count())) await T.press(fr, '[data-action="dr-list"]');
  await T.press(fr, `[data-action="dr-open-form"][data-id="${off[1].id}"]`);
  await fr.waitForSelector('#dr-nda-text', { timeout: 10000 });
  await T.press(fr, '[data-action="dr-open"]');
  await fr.waitForSelector('.dr-room', { timeout: 10000 });
  const room2 = await fr.evaluate((id) => window.CVPortal.state.ws.rooms.find((r) => r.offeringId === id).id, off[1].id);
  await upload(fr, 'Memorandum.pdf', await memo(off[1].name));
  await T.press(fr, 'input[name="dr-nda-mode"][value="esign"]');
  await fr.waitForSelector('#dr-nda-tpl', { timeout: 10000 });
  await fr.selectOption('#dr-nda-tpl', tplId);
  await T.press(fr, '[data-action="dr-nda-esign"]');
  await fr.waitForTimeout(300);
  await T.press(fr, '[data-action="dr-invite-form"]').catch(() => {});
  await fr.waitForSelector('#dr-p-name', { timeout: 10000 });
  await fr.fill('#dr-p-name', 'Prospect Two');
  await fr.fill('#dr-p-email', 'prospect.two@example.com');
  const pid2 = await inviteNow(fr);
  await asProspect(fr, room2, pid2);
  await at('room with an e-signed NDA');
  await T.press(fr, '[data-action="dr-sign-start"]');
  await fr.waitForSelector('.dr-rv .es-consent', { timeout: 20000 });
  await fr.waitForTimeout(300);
  await at('the e-sign consent step');
  await fr.setChecked('#es-consent-box', true);
  await T.press(fr, '[data-action="es-consent"]');
  await fr.waitForSelector('.dr-rv .es-doc-sign .es-page img', { timeout: 30000 });
  await fr.waitForTimeout(400);
  await at('the e-sign signing step');
  return { A, fr };
}

/* ---------- judges ---------- */

/** One judge per check name: the label is in every line. */
async function leakView(check, fr, label) {
  const text = await fr.evaluate(() => document.body.innerText);
  const r = Lib.leakCheck(text);
  check(`${label}: no vendor, model or library name and no forbidden word`, r.ok, r.hits);
}
const LEGAL = {
  room: ['.dr-legend', 'the room legend'],
  indication: ['.dr-ind-legend', 'the indication legend'],
  tick: ['label[for="dr-p-enough"]', 'the 506(b) tick'],
  starter: ['.dr-starter', 'the starter NDA label'],
  signup: ['#dlg .hint', 'the 506(b) sign-up hint']
};
async function legalView(check, fr, label, key) {
  const [sel, name] = LEGAL[key];
  const t = await fr.evaluate((sel) => Array.from(document.querySelectorAll(sel)).filter((e) => e.offsetParent || e.closest('dialog[open]')).map((e) => e.innerText.trim()), sel);
  check(`${label}: '${TBC}' is beside ${name}`, t.length > 0 && t.every((x) => x.indexOf(TBC) >= 0), t);
}
/** 14-11 fix: no sentence ends a name that already ends with a period with a second one ("Fund II, L.P.." ). */
const DOUBLE_DOT = /(^|[^.])\.\.(?!\.)/;
const doubleDots = (s) => String(s || '').split('\n').filter((l) => DOUBLE_DOT.test(l)).map((l) => l.trim().slice(0, 160));
async function dotsView(check, fr, label) {
  const text = await fr.evaluate(() => {
    const roots = [document.getElementById('view'), document.querySelector('#dlg[open]')].filter(Boolean);
    return roots.map((r) => r.innerText + '\n' + Array.from(r.querySelectorAll('textarea, input[type="text"]')).map((x) => x.value).join('\n')).join('\n');
  });
  const hits = doubleDots(text);
  check(`${label}: no name followed by a second period`, hits.length === 0, hits);
}
async function netView(check, A, fr, label, noServer) {
  const refused = await fr.evaluate(() => (window.__cspv || []).slice());
  check(`${label}: no request (the policy refused nothing and nothing left the page)`, refused.length === 0 && A.p10.outside.length === 0 && A.net.external.length === 0, { refused, outside: A.p10.outside.concat(A.net.external) });
  if (noServer) check(`${label}: the no-server line`, (await fr.evaluate(() => document.getElementById('view').innerText)).indexOf(noServer) >= 0);
}
async function waysView(check, fr, label) {
  const o = await fr.evaluate(() => ({ doc: document.documentElement.scrollWidth, vw: innerWidth }));
  check(`${label}: no horizontal overflow`, o.doc <= o.vw, o);
  if (await dialogOpen(fr)) {
    // 14-11 fix: a dialog's title breaks between words only ("Memorandum" whole at 390 px) and stays on the screen
    const split = await fr.evaluate(() => {
      const out = [];
      document.querySelectorAll('#dlg .dlg-head h2').forEach((h2) => {
        const tw = document.createTreeWalker(h2, NodeFilter.SHOW_TEXT);
        let n;
        while ((n = tw.nextNode())) {
          const re = /\S+/g;
          let m;
          while ((m = re.exec(n.data))) {
            const r = document.createRange();
            r.setStart(n, m.index);
            r.setEnd(n, m.index + m[0].length);
            const tops = new Set(Array.from(r.getClientRects()).filter((x) => x.width > 0).map((x) => Math.round(x.top)));
            if (tops.size > 1) out.push(`split: ${m[0]}`);
          }
        }
        if (h2.getBoundingClientRect().right > innerWidth + 1) out.push(`off the screen: ${h2.innerText}`);
      });
      return out;
    });
    check(`${label}: the dialog's title keeps each word on one line and stays on the screen`, split.length === 0, split);
    const end = await fr.evaluate(async () => {
      const d = document.getElementById('dlg');
      const els = Array.from(d.querySelectorAll('*')).filter((el) => el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY));
      els.forEach((el) => (el.scrollTop = el.scrollHeight));
      d.scrollTop = d.scrollHeight;
      await new Promise((r) => setTimeout(r, 300));
      const inView = (el) => {
        if (!el) return false;
        const r = el.getBoundingClientRect();
        return r.bottom <= innerHeight + 1 && r.top >= -1 && r.left >= -1 && r.right <= innerWidth + 1 && r.height > 0;
      };
      const ctl = Array.from(d.querySelectorAll('button, a, input, select, textarea')).filter((el) => el.offsetParent);
      const last = ctl[ctl.length - 1];
      const close = Array.from(d.querySelectorAll('[data-action="close-dialog"], [data-action="dr-doc-close"]')).find(inView);
      const pages = d.querySelectorAll('.doc-page');
      const lastPage = pages[pages.length - 1];
      const r = d.getBoundingClientRect();
      return { last: inView(last), lastName: last ? (last.innerText || last.getAttribute('aria-label') || last.id || last.tagName).trim().slice(0, 40) : '', close: !!close, lastPage: !lastPage || lastPage.getBoundingClientRect().bottom <= innerHeight + 1, fits: r.width <= innerWidth + 1 };
    });
    check(`${label}: the dialog scrolls to its last control with a way to close it on screen`, end.last && end.close && end.lastPage && end.fits, end);
    await fr.evaluate(() => {
      const d = document.getElementById('dlg');
      d.scrollTop = 0;
      Array.from(d.querySelectorAll('*')).forEach((el) => (el.scrollTop = 0));
    });
  } else {
    const before = await fr.evaluate(() => scrollY);
    // lib10's rule, with this view's label on its line
    await T.wayOut((name, ok, info) => check(`${label}: ${name}`, ok, info), fr);
    await fr.evaluate((y) => window.scrollTo(0, y), before);
  }
}
/** Controls labelled Delete or Remove on the view as it is now (with a dialog open, the dialog is the view). */
const deleteControls = (fr) =>
  fr.evaluate(() =>
    Array.from(document.querySelectorAll(document.getElementById('dlg') && document.getElementById('dlg').open ? '#dlg button, #dlg a, #dlg [role=button], #dlg input[type=button]' : '#view button, #view a, #view [role=button], #view input[type=button]'))
      .filter((el) => el.offsetParent)
      .map((el) => `${el.innerText || el.value || ''} ${el.getAttribute('aria-label') || ''}`.trim())
      .filter((t) => /\b(delete|remove)\b/i.test(t))
  );

/* ---------- the base tree ---------- */

const SCRATCH_DIR = '/tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad';
let baseDir = null;
function baseTree() {
  if (process.env.P14_BASE) return process.env.P14_BASE;
  if (baseDir) return baseDir;
  const { execSync } = require('child_process');
  const file = path.join(SCRATCH_DIR, 'exec-14-04', 'base-commit.txt');
  if (!fs.existsSync(file)) throw new Error('set P14_BASE (the base tree) or write exec-14-04/base-commit.txt');
  const commit = fs.readFileSync(file, 'utf8').trim();
  baseDir = fs.mkdtempSync(path.join(os.tmpdir(), 'p14-base-'));
  process.on('exit', () => fs.rmSync(baseDir, { recursive: true, force: true }));
  execSync(`git archive ${commit} | tar -x -C ${baseDir}`, { cwd: Lib.ROOT, stdio: 'ignore', shell: '/bin/bash' });
  return baseDir;
}
function serveDir(root) {
  const http = require('http');
  const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.pdf': 'application/pdf' };
  const server = http.createServer((req, res) => {
    const p = path.join(root, decodeURIComponent(req.url.split('?')[0]));
    if (!p.startsWith(root + path.sep) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) {
      res.writeHead(404);
      return res.end();
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(p).pipe(res);
  });
  return new Promise((r) => server.listen(0, '127.0.0.1', () => r(server)));
}
/** index.html of one tree at 1280x800 with the sample, as one role: the menus and the pages' markup. */
async function managedLook(S, origin, role) {
  const A = await Lib.open(Object.assign({}, S, { origin }), { context: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 } });
  await A.page.addInitScript(() => {
    const R = Date;
    const fixed = new R(2026, 11, 7, 12, 0, 0).getTime();
    class D extends R {
      constructor(...a) {
        if (a.length) super(...a);
        else super(fixed);
      }
      static now() {
        return fixed;
      }
    }
    window.Date = D;
  });
  await A.page.goto(`${origin}/index.html`);
  const fr = A.page.mainFrame();
  await fr.waitForFunction(() => !!(window.CVPortal && window.CVPortal.app && window.CVPortal.state));
  await T.sample(fr, { role });
  await fr.waitForTimeout(500);
  const view = () => fr.evaluate(() => document.getElementById('view').innerHTML);
  await T.go(fr, 'console', '.cs-nav');
  const out = { consoleMenu: await fr.evaluate(() => document.querySelector('.cs-nav nav').outerHTML) };
  await T.go(fr, 'console-docs', '.cs-main');
  out.consoleDocs = await view();
  await T.go(fr, 'console-notices', '.cs-main');
  out.notices = await view();
  const viewer = await fr.evaluate(() => {
    const w = window.CVPortal.state.ws;
    return (w.investors.find((i) => i.onboarding && i.onboarding.status === 'complete' && i.positions.length) || w.investors[0]).id;
  });
  await T.asInvestor(fr, viewer);
  await fr.waitForTimeout(500);
  out.portalMenu = await fr.evaluate(() => document.querySelector('.pt-nav').outerHTML);
  out.home = await view();
  await T.go(fr, 'documents', '.pt-nav');
  await fr.waitForTimeout(300);
  out.documents = await view();
  out.ns = await fr.evaluate(() => ({ inbox: typeof window.CVPortal.inbox, dataroom: typeof window.CVPortal.dataroom, watermark: typeof window.CVPortal.watermark }));
  out.errors = A.errors.slice();
  await A.context.close();
  return out;
}

/* ---------- the source ---------- */

const SOURCES = ['assets/js/inbox.js', 'assets/js/inbox-ui.js', 'assets/js/dataroom.js', 'assets/js/dataroom-ui.js', 'assets/js/watermark.js', 'server/lib/inbox.mjs', 'server/lib/dataroom.mjs'];
/** The file's lines with comment lines taken out (lines that start //, /*, * or end a block comment). */
function codeLines(file) {
  return fs
    .readFileSync(path.join(Lib.ROOT, file), 'utf8')
    .split('\n')
    .map((l, i) => ({ n: i + 1, l }))
    .filter((x) => !/^\s*(\/\/|\/\*|\*)/.test(x.l));
}
/** A function's body in the file: the line numbers of its opening line and of the first line after it that closes it
 *  at the same indent; null when the opening text is not found. */
function fnBody(file, opening) {
  const lines = fs.readFileSync(path.join(Lib.ROOT, file), 'utf8').split('\n');
  const i = lines.findIndex((l) => l.indexOf(opening) >= 0);
  if (i < 0) return null;
  const ind = lines[i].match(/^\s*/)[0];
  let j = i + 1;
  while (j < lines.length && lines[j] !== ind + '}') j++;
  return j < lines.length ? { from: i + 1, to: j + 1 } : null;
}
/** console.js's docs-remove action: from its line to the first line that closes it at the same indent. */
function docsRemove(root) {
  const lines = fs.readFileSync(path.join(root, 'assets/js/console.js'), 'utf8').split('\n');
  const i = lines.findIndex((l) => l.indexOf("NS.actions['docs-remove']") >= 0);
  if (i < 0) return '';
  const ind = lines[i].match(/^\s*/)[0];
  let j = i + 1;
  while (j < lines.length && lines[j] !== ind + '};') j++;
  return lines.slice(i, j + 1).join('\n');
}
/** The text of one guide entry: its heading line to the next heading. */
function guideEntry(md, name) {
  const lines = md.split('\n');
  const i = lines.indexOf(`## ${name}`);
  if (i < 0) return '';
  let j = i + 1;
  while (j < lines.length && !/^## /.test(lines[j])) j++;
  return lines.slice(i, j).join('\n');
}

/* ---------- parts ---------- */

const parts = {
  async words({ check, S }) {
    for (const size of ['desktop', 'phone']) {
      const { A, fr } = await walk(check, S, size, async (label, c) => {
        await leakView(check, c.fr, `${size} ${label}`);
        await dotsView(check, c.fr, `${size} ${label}`);
        if (c.legal) await legalView(check, c.fr, `${size} ${label}`, c.legal);
      });
      if (size === 'desktop') {
        const mails = await fr.evaluate(() => {
          const E = window.CVPortal.emails;
          const out = [];
          ['message_notice', 'message_received', 'room_invite', 'room_activity'].forEach((k) =>
            E.KINDS[k].variants.forEach((v) => {
              const r = E.render(k, E.KINDS[k].sample(v));
              out.push({ k, v, subject: r.subject, text: r.text, html: r.html });
            })
          );
          return out;
        });
        check('the four notice kinds render their samples', ['message_notice', 'message_received', 'room_invite', 'room_activity'].every((k) => mails.some((m) => m.k === k && m.subject && m.text && m.html)), mails.map((m) => `${m.k}/${m.v}`));
        const lp = await fr.evaluate(() => {
          const E = window.CVPortal.emails;
          const out = [];
          ['room_invite', 'room_activity'].forEach((k) =>
            E.KINDS[k].variants.forEach((v) => {
              const d = E.KINDS[k].sample(v);
              d.offering = { name: 'Kestrel Bay Fund II, L.P.' };
              const r = E.render(k, d);
              out.push({ k, v, all: [r.subject, r.text, r.html].join('\n'), periods: (r.text.match(/L\.P\.+/g) || []) });
            })
          );
          return out;
        });
        for (const m of lp) check(`email ${m.k} (${m.v}) with an offering named "Kestrel Bay Fund II, L.P.": exactly one period after L.P`, doubleDots(m.all).length === 0 && m.periods.length > 0 && m.periods.every((x) => x === 'L.P.'), { hits: doubleDots(m.all), periods: m.periods });
        for (const m of mails) {
          for (const f of ['subject', 'text', 'html']) {
            const r = Lib.leakCheck(m[f]);
            check(`email ${m.k} (${m.v}) ${f}: no vendor name and no forbidden word`, r.ok, r.hits);
          }
        }
      }
      await A.context.close();
    }
    const md = fs.readFileSync(path.join(Lib.ROOT, 'server/help/guide.md'), 'utf8');
    for (const name of ['console-messages', 'console-dataroom', 'messages', 'room']) {
      const e = guideEntry(md, name);
      const r = Lib.leakCheck(e);
      check(`guide entry ${name}: present, no vendor name and no forbidden word`, e.length > 50 && r.ok, e ? r.hits : 'no entry');
    }
  },

  async nonet({ check, S }) {
    for (const size of ['desktop', 'phone']) {
      const { A } = await walk(check, S, size, (label, c) => netView(check, c.A, c.fr, `${size} ${label}`, c.noServer));
      await A.context.close();
    }
  },

  async ways({ check, S }) {
    for (const size of ['desktop', 'phone']) {
      const { A } = await walk(check, S, size, (label, c) => waysView(check, c.fr, `${size} ${label}`));
      await A.context.close();
    }
  },

  async nodelete({ check, S }) {
    const DEL = [
      ['the file store\'s del', /\bfiles\s*\.\s*del\s*\(|\.del\s*\(/],
      ['the server store\'s remove', /\bstore\s*\.\s*remove\s*\(|\.remove\s*\(\s*['"`]/],
      ['the server store\'s removeBlob', /\bremoveBlob\s*\(/],
      ["a 'DELETE' route", /['"`]DELETE['"`]|\bDELETE\s+\//]
    ];
    for (const file of SOURCES) {
      if (!fs.existsSync(path.join(Lib.ROOT, file))) {
        check(`${file} exists`, false, 'missing');
        continue;
      }
      const code = codeLines(file);
      // Orchestrator ruling (14-11): dataroom-ui.js may call the file store's del only inside endEsign, which removes the
      // prospect's own temporary signing copies in the prospect's browser after the signed NDA was sent (or a failure).
      const end = file === 'assets/js/dataroom-ui.js' ? fnBody(file, 'async function endEsign(') : null;
      for (const [name, re] of DEL) {
        const all = code.filter((x) => re.test(x.l));
        const inEnd = end && name === DEL[0][0] ? all.filter((x) => x.n > end.from && x.n < end.to) : [];
        const hits = all.filter((x) => inEnd.indexOf(x) < 0).map((x) => `${file}:${x.n}: ${x.l.trim().slice(0, 140)}`);
        check(`${file} has no call of ${name}${inEnd.length ? ' outside endEsign' : ''}`, hits.length === 0, hits);
      }
      if (file === 'assets/js/dataroom-ui.js') {
        const dels = code.filter((x) => DEL[0][1].test(x.l));
        check("dataroom-ui.js has exactly one call of the file store's del, inside endEsign", !!end && dels.length === 1 && dels[0].n > end.from && dels[0].n < end.to, { endEsign: end && [end.from, end.to], dels: dels.map((x) => `${x.n}: ${x.l.trim()}`) });
        const rs = fnBody(file, 'async function remoteSigned(');
        const body = rs ? code.filter((x) => x.n > rs.from && x.n < rs.to) : [];
        const at = (re, after) => (body.find((x) => x.n > after && re.test(x.l)) || {}).n || 0;
        const tryAt = at(/\btry\s*\{/, 0);
        const postAt = at(/roomCall\('POST', '\/v1\/room\/nda'/, tryAt);
        const catchAt = at(/\}\s*catch\b/, tryAt);
        const endAt = at(/await endEsign\(\)/, tryAt);
        check("remoteSigned: in the try, await endEsign() comes after roomCall('POST', '/v1/room/nda'", tryAt > 0 && postAt > tryAt && endAt > postAt && (!catchAt || endAt < catchAt), { tryAt, postAt, endAt, catchAt });
      }
    }
    const now = docsRemove(Lib.ROOT);
    const was = docsRemove(baseTree());
    check("console.js's docs-remove action equals the base tree's byte for byte", now.length > 50 && now === was, { now, was });
    const seen = [];
    const { A } = await walk(check, S, 'desktop', async (label, c) => {
      const d = await deleteControls(c.fr);
      if (d.length) seen.push({ label, d });
    });
    check('no view of the walk has a control labelled Delete or Remove', seen.length === 0, seen);
    await A.context.close();
  },

  async managed({ check, S }) {
    const base = baseTree();
    const server = await serveDir(base);
    const baseOrigin = `http://127.0.0.1:${server.address().port}`;
    try {
      for (const role of ['staff', 'sponsor']) {
        const now = await managedLook(S, S.origin, role);
        const was = await managedLook(S, baseOrigin, role);
        for (const [k, name, min] of [
          ['consoleMenu', 'the console menu', 100],
          ['portalMenu', 'the portal menu', 50],
          ['home', "the portal's Home page", 200],
          ['documents', "the portal's Documents page", 100],
          ['consoleDocs', "the console's Documents page", 100],
          ['notices', "the console's Notices page", 100]
        ])
          check(`${role}: ${name} equals the base tree's byte for byte`, now[k] === was[k] && now[k].length > min, { now: now[k].length, was: was[k].length, at: firstDiff(now[k], was[k]) });
        check(`${role}: NS.inbox, NS.dataroom and NS.watermark are undefined`, now.ns.inbox === 'undefined' && now.ns.dataroom === 'undefined' && now.ns.watermark === 'undefined', now.ns);
        check(`${role}: no script error`, now.errors.length === 0, now.errors);
      }
    } finally {
      server.close();
    }
  },

  async same({ check, S }) {
    const { A, fr } = await T.framed(S, 'desktop');
    await T.sample(fr, { role: 'admin' });
    await ready(fr);
    const page = await fr.evaluate(() => {
      const NS = window.CVPortal;
      const src = (l) => (l || []).map((r) => `/${r.source}/${r.flags}`);
      return { inbox: src(NS.inbox.PATTERNS), emails: src(NS.emails.PATTERNS), limits: Object.assign({}, NS.inbox.LIMITS) };
    });
    check('NS.inbox.PATTERNS has the four expressions', page.inbox.length === 4, page.inbox);
    check("NS.inbox.PATTERNS' sources and flags equal NS.emails.PATTERNS'", JSON.stringify(page.inbox) === JSON.stringify(page.emails), page);
    const text = fs.readFileSync(path.join(Lib.ROOT, 'server/lib/inbox.mjs'), 'utf8');
    const consts = (text.match(/^const (KB|MB) = [^;\n]+;$/gm) || []).join('\n');
    const lit = (text.match(/^export const LIMITS = Object\.freeze\((\{[^\n]*\})\);$/m) || [])[1];
    let server = null;
    try {
      server = new Function(`${consts}\nreturn (${lit});`)();
    } catch (e) {
      server = null;
    }
    check("the server module's LIMITS is read from its text", !!server, { consts, lit });
    if (server) {
      const shared = Object.keys(page.limits).filter((k) => k in server);
      const diff = shared.filter((k) => page.limits[k] !== server[k]);
      check(`NS.inbox.LIMITS equals the server's for the shared keys (${shared.join(', ')})`, shared.length >= 3 && diff.length === 0, { shared, diff, page: page.limits, server });
    }
    await T.quiet(check, A, fr);
    await A.context.close();
  }
};
/** Where two strings first differ, with a little of each around it. */
function firstDiff(a, b) {
  a = String(a || '');
  b = String(b || '');
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return i === a.length && i === b.length ? null : { i, now: a.slice(Math.max(0, i - 40), i + 80), was: b.slice(Math.max(0, i - 40), i + 80) };
}

Lib.runParts(parts, { name: 'HONEST 14', unit: 'parts', flag: '--only', browser: true });
