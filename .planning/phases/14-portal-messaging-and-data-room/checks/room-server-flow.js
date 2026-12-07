// gate: browser
// last "ROOM SERVER FLOW: PASS (parts run: 6)"
// The data room on real devices (plan 14-12, MS-11 to MS-15): the console's Data room page through the integration server,
// and a prospect opening their personal link on their own phone. Each served part starts the real server in this process
// (15-security/checks/lib15.js servedPortal: SERVE_PORTAL=1, a temporary store, a DATA_KEY made here, no mail host, so
// every message stays in the server's outbox) serving the pages on one origin. The firm's Owner signs up through the
// server's own route and stores the offerings (and, for esign, the NDA template); the console is then used by a Staff
// person signed in with two-step. The prospect is a second browser context at 390x844 with touch and no portal data.
// Every PDF is made here with the shipped writer (fixtures/room-pdf.js); every name is invented.
//   tracer    Staff opens a room on a 506(b) offering, uploads a two-page PDF and invites Prospect One with the basis; the
//             outbox holds one room_invite to the prospect with a '#room-' link and no NDA text or basis; the phone opens
//             that link: the firm's name, the legend, the NDA, no document; agree; the document's pages drawn; the bytes the
//             page received carry the prospect's name in the stamp; a view is reported; 250,000 indicated in class A; on the
//             console after its next tick (60 seconds) the row shows NDA agreed with the date, one view and the indication,
//             the pipeline line counts it, and the firm's room_activity emails in the outbox hold no amount; the phone's
//             storage holds no document or NDA text
//   basis     a prospect posted without the basis from the console page (page.evaluate, the page's check bypassed) is
//             refused 422 with the server's sentence; nothing is added on either side; the 506(b) page offers no shared link
//   esign     a 506(c) room whose NDA is the firm's E-sign template: the phone opens its link, sees the consent screen,
//             signs and finishes; the server's activity has the assent with mode esign; the console shows 'NDA signed
//             <date>'; the documents open on the phone
//   revoke    New link: the old link's page shows only 'This link is no longer active.' and a way out; the new link works;
//             End access stops it as well
//   hidden    Hide on the console: the phone's next GET /v1/room no longer lists the document and its old address answers
//             404; the console keeps the row with 'Hidden <date> by <name>'
//   noserver  the preview (no server, sandboxed frame refusing every connection): inviting, agreeing and indicating each
//             show a toast ending '(simulated in this demo)' and 'See the email' shows room_invite or room_activity
//             rendered; NS.emails's log holds the three simulated entries; no amount in the room_activity entry; no request
//   NODE_PATH=$(npm root -g) node room-server-flow.js [--only tracer,basis,esign,revoke,hidden,noserver]
// The last line is "ROOM SERVER FLOW: PASS (parts run: N)" or "ROOM SERVER FLOW: FAIL (parts run: N) - <parts>".
process.env.GATE_FRESH = '1'; // every part runs each time
const path = require('path');
const fs = require('fs');
const Lib = require('../../06-onboarding-forms-w-9-and-w-8-collected-in-the-investor-onboa/checks/lib.js');
const { servedPortal, letters, ROOT } = require('../../15-security/checks/lib15.js');
const F = require('./fixtures/room-pdf.js');

const FIRM = 'Harbor Ridge Capital';
const OWNER = 'pat@harborridge.example';
const POSTAL = '1 Harbor Way, Boston, MA 02110';
const ONE = { name: 'Prospect One', email: 'prospect.one@example.com' };
const GONE = 'This link is no longer active.';
const OUTBOX_LINE = 'Link saved in the server outbox (no SMTP settings yet).';
const S506B = 'Record how you know this person before inviting them (Rule 506(b)).';
const NDA_MARK = 'shares the documents in this data room with you';
const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 };
const OUT = path.join(Lib.OUT, 'room-server-flow');
fs.mkdirSync(OUT, { recursive: true });
Lib.describeShots([[/\.png$/, 'A data room screen through the server (the file name names the screen).']]);

const L = require(path.join(ROOT, 'assets', 'vendor', 'pdfwrite', 'write.js'));
const memo = async (label) => Buffer.from(await F.memo(L, { pages: 2, label: label || 'Fund II' }));

/** Wait for a condition in the page; false (not a throw) when it does not come. */
async function until(page, fn, arg, ms) {
  try {
    await page.waitForFunction(fn, arg, { timeout: ms || 15000 });
    return true;
  } catch (e) {
    return false;
  }
}
const viewText = (page) => page.evaluate(() => ((document.getElementById('view') || document.body).innerText || '').replace(/\s+/g, ' ').trim());
const shot = async (page, name) => {
  try {
    await page.screenshot({ path: path.join(Lib.OWNER_SHOTS || OUT, `room-server-${name}.png`), fullPage: true });
  } catch (e) {
    /* a picture for the owner only */
  }
};
const toastsOf = (page) => page.evaluate(() => Array.from(document.querySelectorAll('#toasts .toast')).map((n) => n.textContent.trim()));
/** Every key and value of the page's browser storage and every IndexedDB record, as text. */
const storageOf = (page) =>
  page.evaluate(async () => {
    const out = [];
    for (const s of [localStorage, sessionStorage]) for (let i = 0; i < s.length; i++) out.push(`${s.key(i)}=${s.getItem(s.key(i))}`);
    const dbs = indexedDB.databases ? await indexedDB.databases() : [];
    for (const d of dbs) {
      const db = await new Promise((r) => {
        const q = indexedDB.open(d.name);
        q.onsuccess = () => r(q.result);
        q.onerror = () => r(null);
      });
      if (!db) continue;
      for (const name of Array.from(db.objectStoreNames)) {
        const all = await new Promise((r) => {
          const q = db.transaction(name, 'readonly').objectStore(name).getAll();
          q.onsuccess = () => r(q.result || []);
          q.onerror = () => r([]);
        });
        all.forEach((v) => out.push(`${d.name}/${name}: ${v && v.bytes ? `[file ${v.bytes.byteLength} bytes]` : JSON.stringify(v)}`));
      }
      db.close();
    }
    return out;
  });

/** The outbox of the workspace (newest first), opened with the check's own server. */
const outbox = (srv, wid) => srv.server.invitations.mailer.outbox({ workspace: wid });
const linkIn = (m) => ((String((m && m.text) || '').match(/https?:\/\/\S+#room-[A-Za-z0-9_-]{43}/) || [])[0] || '');

/** The console's parts (inbox.js PARTS) loaded and the Data room page registered. */
async function partsReady(page) {
  await until(page, () => !!(window.CVPortal && window.CVPortal.inbox && window.CVPortal.inbox.ready), null, 20000);
  await page.evaluate(() => window.CVPortal.inbox.ready);
  return until(page, () => !!(window.CVPortal.views['console-dataroom'] && window.CVPortal.dataroom), null, 20000);
}

/**
 * The firm: the Owner signs up, sets up two-step and stores the Kestrel Bay sample's offerings (offering 0 set to `ex0`
 * and raising, offering 1 to `ex1` and raising), the postal address and, with tpl, the NDA template (its PDF in the
 * server's file store). Then a Staff person of the firm with a full session. Resolves to { up, staff, offerings }.
 */
async function firm(S, srv, { ex0, ex1, tpl } = {}) {
  const up = await srv.signUp(FIRM, OWNER, letters(16));
  const cookie = await srv.fullSession(up.cookie);
  const A = await srv.open(S, cookie);
  try {
    await A.page.goto(srv.base + '/#console');
    await until(A.page, (id) => !!(window.CVPortal && window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === id && document.querySelector('.cs-main')), up.workspace, 20000);
    const tplPdf = tpl ? (await ndaPdf()).toString('base64') : '';
    const offerings = await A.page.evaluate(
      async ({ ex0, ex1, postal, tplPdf, fields }) => {
        const NS = window.CVPortal;
        const seed = NS.seedWorkspace(NS.TENANTS.find((t) => t.id === 'kestrel-bay'));
        const ws = NS.state.ws;
        ws.offerings = JSON.parse(JSON.stringify(seed.offerings));
        ws.offerings[0].structure = Object.assign({}, ws.offerings[0].structure || {}, { exemption: ex0 });
        ws.offerings[0].status = 'Raising';
        ws.offerings[1].structure = Object.assign({}, ws.offerings[1].structure || {}, { exemption: ex1 });
        ws.offerings[1].status = 'Raising';
        ws.tenant.postalAddress = postal;
        // The default invitation rules, as the Owner's console writes them once any screen reads them (invitations.js
        // rules()); without them a Staff person's first save is refused for this 'configure' section (reported in 14-12).
        ws.invitationRules = Object.assign({ autoAccept: true }, ws.invitationRules || {});
        if (tplPdf) {
          const bin = atob(tplPdf);
          const u8 = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
          await NS.ops.files.put('tpl-doc-nda', new Blob([u8], { type: 'application/pdf' }));
          ws.esignTemplates = ws.esignTemplates || [];
          ws.esignTemplates.push({ id: 'tpl-nda-test', title: 'Mutual NDA', fileName: 'Mutual_NDA.pdf', docId: 'tpl-doc-nda', pages: 1, pageSizes: [{ w: 612, h: 792 }], sha256: NS.audit.sha256(u8), roles: ['Investor'], message: '', createdAt: new Date().toISOString(), fields });
        }
        await NS.session.save(ws, true);
        return ws.offerings.slice(0, 2).map((o) => ({ id: o.id, name: o.name, classes: (o.classes || []).map((c) => ({ id: c.id, name: c.name })) }));
      },
      { ex0: ex0 || 'Rule 506(b)', ex1: ex1 || 'Rule 506(c)', postal: POSTAL, tplPdf, fields: TPL_FIELDS }
    );
    for (let i = 0; i < 40; i++) {
      const got = srv.opened(up.workspace);
      if (got && (got.ws.offerings || []).length >= 2 && (!tpl || (got.ws.esignTemplates || []).length)) break;
      await new Promise((r) => setTimeout(r, 250));
    }
    const person = await srv.person(up.workspace, 'team');
    const staff = Object.assign({}, person, { cookie: await srv.fullSession(person.cookie) });
    return { up, staff, offerings };
  } finally {
    await A.context.close().catch(() => {});
  }
}

/** Staff's console at 1280x800 on the Data room page. */
async function staffConsole(S, srv, F0) {
  const A = await srv.open(S, F0.staff.cookie);
  await A.page.goto(srv.base + '/#console');
  let ok = (await until(A.page, (id) => !!(window.CVPortal && window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === id && document.querySelector('.cs-main')), F0.up.workspace, 20000)) && (await partsReady(A.page));
  // From the console's menu, as a person goes there (the page's script loads after the console).
  if (ok) await A.page.evaluate(() => (location.hash = 'console-dataroom'));
  if (ok) ok = await until(A.page, () => !!document.querySelector('.dr'), null, 20000);
  return Object.assign(A, { ok });
}
/** Click, then let the page settle. */
async function press(page, sel) {
  await page.locator(sel).first().click();
  await page.waitForTimeout(150);
}
/** Open a data room for the offering from the console page with the starter NDA (or the e-sign template). */
async function openRoom(page, off, opts) {
  const o = opts || {};
  if (!(await page.locator(`[data-action="dr-open-form"][data-id="${off.id}"]`).count())) throw new Error(`no 'Open a data room' for ${off.name}: ${(await viewText(page)).slice(0, 400)}`);
  await press(page, `[data-action="dr-open-form"][data-id="${off.id}"]`);
  await page.waitForSelector('#dr-nda-text, #dr-open-tpl', { timeout: 10000 });
  if (o.esign) {
    await press(page, 'input[name="dr-open-mode"][value="esign"]');
    await page.waitForSelector('#dr-open-tpl', { timeout: 10000 });
    await page.selectOption('#dr-open-tpl', o.esign);
  }
  await press(page, '[data-action="dr-open"]');
  await until(page, () => !!document.querySelector('.dr-room'), null, 20000);
  return page.evaluate((id) => {
    const r = (window.CVPortal.state.ws.rooms || []).find((x) => x.offeringId === id);
    return r ? { id: r.id, serverId: r.serverId || '' } : null;
  }, off.id);
}
async function upload(page, name, bytes) {
  const before = await page.locator('.dr-doc').count();
  await page.locator('#dr-upload').setInputFiles({ name, mimeType: 'application/pdf', buffer: bytes });
  await until(page, (n) => document.querySelectorAll('.dr-doc').length > n, before, 30000);
  await page.waitForTimeout(200);
}
/** The invite form filled (basis for 506(b)) and Invite pressed; resolves to the new prospect's local id ('' when none). */
async function invite(page, who, basis) {
  if (!(await page.locator('#dr-p-name').count())) await press(page, '[data-action="dr-invite-form"]');
  await page.waitForSelector('#dr-p-name', { timeout: 10000 });
  await page.fill('#dr-p-name', who.name);
  await page.fill('#dr-p-email', who.email);
  if (basis) {
    await page.selectOption('#dr-p-how', basis.how);
    await page.fill('#dr-p-since', basis.since);
    await page.setChecked('#dr-p-enough', true);
  }
  await page.waitForTimeout(150);
  const n = await page.evaluate(() => (window.CVPortal.state.ws.rooms || []).reduce((a, r) => a + r.prospects.length, 0));
  await press(page, '[data-action="dr-invite"]');
  const ok = await until(page, (n) => (window.CVPortal.state.ws.rooms || []).reduce((a, r) => a + r.prospects.length, 0) > n, n, 20000);
  if (!ok) return '';
  await page.waitForTimeout(300);
  return page.evaluate(() => {
    const all = [];
    window.CVPortal.state.ws.rooms.forEach((r) => r.prospects.forEach((p) => all.push(p)));
    return all[all.length - 1].id;
  });
}
const KNOWN = { how: 'relationship', since: '2024-03-01' };
const rowText = (page, pid) => page.evaluate((id) => ((document.querySelector(`.dr-pros[data-id="${id}"]`) || {}).innerText || '').replace(/\s+/g, ' ').trim(), pid);

/** The prospect's phone (390x844, touch, no portal data) on their link; captures every document the page received. */
async function phone(S, srv, link) {
  const P = await srv.open(S, null, { context: PHONE });
  P.docs = [];
  P.page.on('response', async (r) => {
    if (/\/v1\/room\/documents\//.test(r.url()) && r.status() === 200) {
      try {
        P.docs.push({ url: r.url(), bytes: Buffer.from(await r.body()), viewId: r.headers()['x-view-id'] || '' });
      } catch (e) {
        /* the body was not kept */
      }
    }
  });
  P.calls = [];
  P.page.on('request', (r) => r.url().startsWith(srv.base + '/v1/') && P.calls.push(`${r.method()} ${r.url().replace(srv.base, '').replace(/[?#].*$/, '')}`));
  await P.page.goto(link);
  await until(P.page, () => !!document.querySelector('.dr-rv h1, .dr-gone'), null, 20000);
  await P.page.waitForTimeout(300);
  return P;
}
/** The click-through NDA agreed on the phone; resolves when the documents are listed. */
async function agreeOnPhone(page, name) {
  await page.fill('#dr-a-name', name);
  await page.locator('#dr-a-tick').tap();
  await page.locator('[data-action="dr-agree"]').tap();
  return until(page, () => !!document.querySelector('.dr-rdoc'), null, 20000);
}
/** The stamped copy's Subject, read with the shipped writer ('' when it cannot be read). */
async function subjectOf(bytes) {
  try {
    const d = await L.PDFDocument.load(bytes, { updateMetadata: false });
    return d.getSubject() || '';
  } catch (e) {
    return '';
  }
}

/* ---------- the e-sign NDA (as nda-esign.js makes it) ---------- */
async function ndaPdf() {
  const doc = await L.PDFDocument.create();
  doc.setCreationDate(new Date(Date.UTC(2026, 0, 15)));
  doc.setModificationDate(new Date(Date.UTC(2026, 0, 15)));
  const font = await doc.embedFont(L.StandardFonts.Helvetica);
  const bold = await doc.embedFont(L.StandardFonts.HelveticaBold);
  const page = doc.addPage([612, 792]);
  page.drawText('Confidentiality agreement', { x: 72, y: 700, size: 18, font: bold });
  ['This invented agreement exists only to test the data room.', 'You agree to keep the documents in this room confidential', 'and to use them only to decide whether to invest.'].forEach((t, i) => page.drawText(t, { x: 72, y: 640 - i * 20, size: 11, font }));
  page.drawText('Signature', { x: 72, y: 792 * 0.3 - 30, size: 9, font });
  page.drawLine({ start: { x: 72, y: 792 * 0.3 - 20 }, end: { x: 300, y: 792 * 0.3 - 20 }, thickness: 0.5 });
  return Buffer.from(await doc.save());
}
const TPL_FIELDS = [
  { id: 'nf1', signerRole: 'Investor', type: 'signature', page: 1, x: 0.12, y: 0.66, w: 0.3, h: 0.05, required: true, label: '', value: '' },
  { id: 'nf2', signerRole: 'Investor', type: 'date', page: 1, x: 0.55, y: 0.68, w: 0.18, h: 0.025, required: false, label: '', value: '' }
];

/* ---------- parts ---------- */
async function tracer({ check, S }) {
  const srv = await servedPortal();
  let A = null;
  let P = null;
  try {
    const F0 = await firm(S, srv, { ex0: 'Rule 506(b)', ex1: 'Rule 506(c)' });
    const off = F0.offerings[0];
    A = await staffConsole(S, srv, F0);
    const page = A.page;
    check('Staff’s console opens the Data room page from the server', A.ok, await viewText(page));
    if (!A.ok) return;
    const noteGone = !(await viewText(page)).includes('The data room is kept in this browser only.');
    check('the page does not say the room is kept in this browser only', noteGone);
    const room = await openRoom(page, off);
    check('the room is opened on the server (the local room carries the server’s id)', !!room && /^rm_/.test(room.serverId), room || (await page.evaluate(() => ((document.querySelector('.dr .cs-error') || {}).textContent || '').trim())) || (await toastsOf(page)));
    if (!room || !room.serverId) return;
    await upload(page, 'Memorandum.pdf', await memo(off.name));
    const doc = await page.evaluate((rid) => {
      const r = window.CVPortal.state.ws.rooms.find((x) => x.id === rid);
      return r.docs.map((d) => ({ id: d.id, serverId: d.serverId || '', pages: d.pages }));
    }, room.id);
    check('the document is stored on the server (two pages, the server’s id)', doc.length === 1 && /^rd_/.test(doc[0].serverId) && doc[0].pages === 2, doc);
    const pid = await invite(page, ONE, KNOWN);
    check('Prospect One is invited with the basis', !!pid);
    if (!pid) return;
    const row = await rowText(page, pid);
    // This server has no mail host, so the server keeps the invitation in its outbox; the row says so (with a mail host it
    // says 'Link emailed to <email>').
    check("the row says the link is in the server outbox (no mail host here)", row.includes(OUTBOX_LINE), row);
    const mails = outbox(srv, F0.up.workspace).filter((m) => m.kind === 'room_invite');
    check('the outbox holds one room_invite, to the prospect', mails.length === 1 && mails[0].to === ONE.email, mails.map((m) => [m.kind, m.to]));
    const link = linkIn(mails[0]);
    check("the invitation holds a personal '#room-' link to this server", !!link && link.startsWith(srv.base + '/'), link.replace(/#room-.*/, '#room-…'));
    const body = mails.length ? `${mails[0].subject}\n${mails[0].text}\n${mails[0].html}` : '';
    check('the invitation holds no NDA text and no basis', !!body && !body.includes(NDA_MARK) && !/relationship|2024-03-01|Mar 1, 2024/i.test(body), body.slice(0, 200));
    await shot(page, 'console-invited');
    if (!link) return;

    P = await phone(S, srv, link);
    const ph = P.page;
    const first = await viewText(ph);
    check('the phone shows the firm’s name, the offering and the legend', first.includes(FIRM) && first.includes(off.name) && first.includes('This is not an offer to sell'), first.slice(0, 300));
    check('the phone shows the NDA and no document', first.includes(NDA_MARK) && !(await ph.locator('.dr-rdoc').count()), first.slice(0, 300));
    await shot(ph, 'phone-nda');
    const agreed = await agreeOnPhone(ph, ONE.name);
    check('after agreeing the document is listed', agreed, await viewText(ph));
    if (!agreed) return;
    await ph.locator('[data-action="dr-doc-open"]').first().tap();
    const drawn = await until(ph, () => document.querySelectorAll('#dlg .doc-page').length === 2, null, 30000);
    check('the document’s two pages are drawn in the page (no iframe, embed or object)', drawn && !(await ph.locator('#dlg iframe, #dlg embed, #dlg object').count()));
    const got = P.docs[0];
    const subject = got ? await subjectOf(got.bytes) : '';
    check('the bytes the page received carry the prospect’s name in the stamp', !!got && subject.includes(ONE.name) && subject.includes(ONE.email), subject);
    await shot(ph, 'phone-document');
    const viewPost = ph.waitForRequest((r) => r.url().endsWith('/v1/room/views') && r.method() === 'POST', { timeout: 15000 }).catch(() => null);
    await ph.locator('#dlg [data-action="dr-doc-close"]').first().tap();
    const vr = await viewPost;
    let vbody = null;
    try {
      vbody = vr ? JSON.parse(vr.postData()) : null;
    } catch (e) {
      vbody = null;
    }
    check('a view is reported to the server with the server’s view id, pages and seconds', !!vbody && vbody.viewId === got.viewId && vbody.pages === 2 && Number.isInteger(vbody.seconds), vbody);
    await ph.waitForTimeout(500);
    await ph.fill('#dr-i-amt', '250,000');
    if (await ph.locator('#dr-i-cls').count()) await ph.fill('#dr-i-cls', 'Class A');
    await ph.locator('[data-action="dr-ind-save"]').tap();
    const ind = await until(ph, () => /\$250,000/.test((document.querySelector('.dr-ind-now') || {}).textContent || ''), null, 15000);
    check('the indication of 250,000 in class A is saved on the server', ind, await viewText(ph));
    await shot(ph, 'phone-indicated');
    const kept = await storageOf(ph);
    const leak = kept.filter((x) => x.includes(NDA_MARK) || x.includes('[file') || /%PDF-/.test(x) || x.includes('Memorandum'));
    check('the phone’s storage holds no document or NDA text', leak.length === 0, leak.map((x) => x.slice(0, 80)));
    check('the phone made no request outside this server', !P.net.external.length, P.net.external.slice(0, 5));
    check('no page error on the phone', !P.errors.length, P.errors.slice(0, 5));

    // The console, after its next tick (60 seconds), without being touched.
    const tick = await until(
      page,
      (id) => {
        const t = ((document.querySelector(`.dr-pros[data-id="${id}"]`) || {}).innerText || '').replace(/\s+/g, ' ');
        return /NDA agreed \w{3} \d{1,2}, \d{4}/.test(t) && /1 view/.test(t) && /\$250,000/.test(t);
      },
      pid,
      75000
    );
    const after = await rowText(page, pid);
    check('after its next tick the console’s row shows NDA agreed with the date, one view and the indication', tick, after);
    const pl = await page.evaluate(() => ((document.querySelector('.dr-pipeline') || {}).textContent || '').trim());
    check('the pipeline line counts the indication', pl === 'Indicated: $250,000 from 1 prospect. Not part of capital raised.', pl);
    const ver = await page.evaluate((rid) => window.CVPortal.dataroom.verify(window.CVPortal.state.ws, rid), room.id);
    check('the console’s room record verifies after the merge', ver && ver.ok === true, ver);
    const stored = srv.opened(F0.up.workspace);
    const sroom = stored && (stored.ws.rooms || []).find((r) => r.id === room.id);
    check('the merged record is saved to the server’s workspace', !!sroom && sroom.prospects[0].assents.length === 1 && sroom.prospects[0].interest.length === 1, sroom ? sroom.prospects[0].assents.length : null);
    const act = outbox(srv, F0.up.workspace).filter((m) => m.kind === 'room_activity');
    check('the firm’s room_activity emails are in the outbox (NDA and indication)', act.length === 2, act.map((m) => m.subject));
    check('the firm’s room_activity emails hold no amount', act.length > 0 && act.every((m) => !/250,000|25000000|\$/.test(`${m.subject}\n${m.text}\n${m.html}`)), act.map((m) => m.subject));
    await shot(page, 'console-merged');
    check('no page error on the console', !A.errors.length, A.errors.slice(0, 5));
    check('the console made no request outside this server', !A.net.external.length, A.net.external.slice(0, 5));
  } finally {
    if (P) await P.context.close().catch(() => {});
    if (A) await A.context.close().catch(() => {});
    await srv.close();
  }
}

Lib.runParts({ tracer }, { name: 'ROOM SERVER FLOW', unit: 'parts', flag: '--only', browser: true });
