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
const SUPPORT = 'ir@harborridge.example';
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
      async ({ ex0, ex1, postal, support, tplPdf, fields }) => {
        const NS = window.CVPortal;
        const seed = NS.seedWorkspace(NS.TENANTS.find((t) => t.id === 'kestrel-bay'));
        const ws = NS.state.ws;
        ws.offerings = JSON.parse(JSON.stringify(seed.offerings));
        ws.offerings[0].structure = Object.assign({}, ws.offerings[0].structure || {}, { exemption: ex0 });
        ws.offerings[0].status = 'Raising';
        ws.offerings[1].structure = Object.assign({}, ws.offerings[1].structure || {}, { exemption: ex1 });
        ws.offerings[1].status = 'Raising';
        ws.tenant.postalAddress = postal;
        ws.tenant.support = Object.assign({}, ws.tenant.support, { email: support });
        // No invitation rules are stored here on purpose: a Staff person's save must work when the Owner never saved them.
        delete ws.invitationRules;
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
      { ex0: ex0 || 'Rule 506(b)', ex1: ex1 || 'Rule 506(c)', postal: POSTAL, support: SUPPORT, tplPdf, fields: TPL_FIELDS }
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
  // The page's own address loaded directly (a bookmark or a reload): the Data room page, not the investor overview.
  await A.page.goto(srv.base + '/#console-dataroom');
  const ok = (await until(A.page, (id) => !!(window.CVPortal && window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === id), F0.up.workspace, 20000)) && (await partsReady(A.page)) && (await until(A.page, () => !!document.querySelector('.dr') && window.CVPortal.state.route === 'console-dataroom', null, 20000));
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
    check('a direct load of #console-dataroom shows Staff the Data room page (not the investor overview)', A.ok, await viewText(page));
    if (!A.ok) return;
    const v0 = srv.opened(F0.up.workspace);
    check('the Owner never saved invitation rules', !!v0 && v0.ws.invitationRules === undefined, v0 && v0.ws.invitationRules);
    const noteGone = !(await viewText(page)).includes('The data room is kept in this browser only.');
    check('the page does not say the room is kept in this browser only', noteGone);
    const room = await openRoom(page, off);
    const v1 = srv.opened(F0.up.workspace);
    check('Staff’s save is stored (the version went up and holds the room)', !!v1 && v1.version > v0.version && (v1.ws.rooms || []).length === 1, { before: v0.version, after: v1 && v1.version });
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
    // the open dialog's own fixed words (dataroom-ui.js remoteOpen): '2 pages · Confidential copy' under the title and a
    // Close button in its head and in its foot
    const dlgWords = await ph.evaluate(() => {
      const d = document.querySelector('#dlg[open]');
      const t = (el) => ((el && el.textContent) || '').replace(/\s+/g, ' ').trim();
      return d ? { sub: t(d.querySelector('.dlg-head p')), closes: [...d.querySelectorAll('[data-action="dr-doc-close"]')].map(t) } : null;
    });
    check(
      "the open dialog says '2 pages · Confidential copy' and has Close in its head and its foot",
      !!dlgWords && dlgWords.sub === '2 pages · Confidential copy' && dlgWords.closes.length === 2 && dlgWords.closes.every((x) => x === 'Close'),
      dlgWords
    );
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

/** The console's view of the room again (its menu, then the Data room page): the page merges at once when it opens. */
async function reopen(page) {
  await page.evaluate(() => (location.hash = 'console'));
  await until(page, () => !!document.querySelector('.cs-main') && !document.querySelector('.dr'), null, 10000);
  await page.evaluate(() => (location.hash = 'console-dataroom'));
  await until(page, () => !!document.querySelector('.dr'), null, 10000);
  if (await page.locator('[data-action="dr-room"]').count()) await press(page, '[data-action="dr-room"]');
  await until(page, () => !!document.querySelector('.dr-room'), null, 10000);
  await page.waitForTimeout(1500);
}
/** A room with one document and Prospect One invited through the console; resolves to { A, page, room, pid, link, doc }. */
async function roomInvited(check, S, srv, F0, off, opts) {
  const o = opts || {};
  const A = await staffConsole(S, srv, F0);
  const page = A.page;
  check('Staff’s console opens the Data room page from the server', A.ok, await viewText(page));
  if (!A.ok) return { A };
  const room = await openRoom(page, off, o);
  check('the room is opened on the server', !!room && /^rm_/.test(room.serverId), room || (await page.evaluate(() => ((document.querySelector('.dr .cs-error') || {}).textContent || '').trim())));
  if (!room || !room.serverId) return { A };
  await upload(page, 'Memorandum.pdf', await memo(off.name));
  const before = outbox(srv, F0.up.workspace).filter((m) => m.kind === 'room_invite').length;
  const pid = await invite(page, ONE, o.basis || null);
  check('Prospect One is invited', !!pid);
  const mails = outbox(srv, F0.up.workspace).filter((m) => m.kind === 'room_invite');
  const link = mails.length > before ? linkIn(mails[0]) : '';
  check('the server emailed a personal link (in its outbox)', !!link, mails.length);
  return { A, page, room, pid, link };
}
/** The signature field tapped, the offered signature adopted, then Finish (as nda-esign.js signs). */
async function signNda(page) {
  const fid = await page.evaluate(() => {
    const el = document.querySelector('.es-doc-sign .es-f-sig');
    return el ? el.getAttribute('data-fid') : '';
  });
  if (!fid) throw new Error('no signature field on the room page');
  await page.locator(`.es-doc-sign [data-fid="${fid}"]`).scrollIntoViewIfNeeded();
  await page.locator(`.es-doc-sign [data-fid="${fid}"]`).tap();
  await page.waitForTimeout(300);
  if (await page.evaluate(() => document.getElementById('dlg').open)) {
    await page.locator('[data-action="es-adopt"]').tap();
    await until(page, () => !document.getElementById('dlg').open, null, 10000);
  }
  await page.locator('.es-finish').first().scrollIntoViewIfNeeded();
  await page.locator('.es-finish').first().tap();
}
/** The phone's page text, and whether it shows only the one line and a way out. */
const goneOnly = (page) =>
  page.evaluate((gone) => {
    const v = document.getElementById('view');
    const text = (v.innerText || '').replace(/\s+/g, ' ').trim();
    const out = Array.from(v.querySelectorAll('a.dr-out'));
    const way = out.map((a) => (a.innerText || '').trim()).join(' ');
    return { ok: !!document.querySelector('.dr-gone') && text.startsWith(gone) && text === `${gone} ${way}`.trim() && out.length === 1 && !!out[0].getAttribute('href'), text, docs: document.querySelectorAll('.dr-rdoc').length };
  }, GONE);

async function basis({ check, S }) {
  const srv = await servedPortal();
  let A = null;
  try {
    const F0 = await firm(S, srv, { ex0: 'Rule 506(b)', ex1: 'Rule 506(c)' });
    const off = F0.offerings[0];
    A = await staffConsole(S, srv, F0);
    const page = A.page;
    check('Staff’s console opens the Data room page from the server', A.ok, await viewText(page));
    if (!A.ok) return;
    const room = await openRoom(page, off);
    check('a 506(b) room is opened on the server', !!room && /^rm_/.test(room.serverId), room);
    if (!room || !room.serverId) return;
    // The page's own check bypassed: the same call the page makes, without the basis.
    const r = await page.evaluate(
      async ({ sid, who }) => {
        try {
          await window.CVPortal.session.api('POST', `/v1/rooms/${encodeURIComponent(sid)}/prospects`, { name: who.name, email: who.email, portalUrl: `${location.origin}${location.pathname}` });
          return { status: 200, error: '' };
        } catch (e) {
          return { status: e.status, error: e.message };
        }
      },
      { sid: room.serverId, who: { name: 'Prospect Two', email: 'prospect.two@example.com' } }
    );
    check(`the server refuses a prospect without the basis: 422 '${S506B}'`, r.status === 422 && r.error === S506B, r);
    const rec = await srv.call('GET', `/v1/rooms/${encodeURIComponent(room.serverId)}/record`, { cookie: F0.staff.cookie });
    check('nothing is added on the server', rec.status === 200 && rec.body.prospects.length === 0 && !outbox(srv, F0.up.workspace).some((m) => m.kind === 'room_invite'), rec.body && rec.body.prospects.length);
    const local = await page.evaluate((rid) => window.CVPortal.state.ws.rooms.find((x) => x.id === rid).prospects.length, room.id);
    check('nothing is added in the console', local === 0, local);
    // The page's own check: Invite stays disabled with its sentence while the basis is missing.
    await press(page, '[data-action="dr-invite-form"]');
    await page.fill('#dr-p-name', 'Prospect Two');
    await page.fill('#dr-p-email', 'prospect.two@example.com');
    await page.waitForTimeout(150);
    const blocked = await page.evaluate(() => ({ disabled: document.querySelector('[data-action="dr-invite"]').disabled, why: (document.getElementById('dr-invite-why') || {}).textContent }));
    check('the page keeps Invite disabled with the 506(b) sentence', blocked.disabled && blocked.why === S506B, blocked);
    const text = await viewText(page);
    check('the 506(b) room’s page offers no shared link', !(await page.locator('#dr-link').count()) && !/Shared link/.test(text), text.slice(0, 200));
    const ol = await srv.call('POST', `/v1/rooms/${encodeURIComponent(room.serverId)}/open-link`, { cookie: F0.staff.cookie, body: { on: true, portalUrl: srv.base + '/' } });
    check('the server refuses a shared link for the 506(b) room', ol.status === 422, ol.status);
    check('no page error on the console', !A.errors.length, A.errors.slice(0, 5));
  } finally {
    if (A) await A.context.close().catch(() => {});
    await srv.close();
  }
}

async function esign({ check, S }) {
  const srv = await servedPortal();
  let X = {};
  let P = null;
  try {
    const F0 = await firm(S, srv, { ex0: 'Rule 506(b)', ex1: 'Rule 506(c)', tpl: true });
    const off = F0.offerings[1];
    X = await roomInvited(check, S, srv, F0, off, { esign: 'tpl-nda-test' });
    if (!X.link) return;
    const nda = await X.page.evaluate((rid) => window.CVPortal.state.ws.rooms.find((x) => x.id === rid).nda, X.room.id);
    check('the console’s room NDA is the e-sign template from its opening', nda.mode === 'esign' && nda.templateId === 'tpl-nda-test', nda);
    P = await phone(S, srv, X.link);
    const ph = P.page;
    const start = await viewText(ph);
    check("the phone says 'Review and sign the NDA' and lists no document", /Review and sign the NDA/.test(start) && !(await ph.locator('.dr-rdoc').count()), start.slice(0, 300));
    if (await ph.locator('#dr-s-name').count()) await ph.fill('#dr-s-name', ONE.name);
    await ph.locator('[data-action="dr-sign-start"]').tap();
    const consent = await until(ph, () => !!document.querySelector('.dr-rv .es-consent'), null, 30000);
    check('the consent screen comes first, inside the room page', consent && /Consent to electronic records and signatures/.test(await viewText(ph)), (await viewText(ph)).slice(0, 300));
    if (!consent) return;
    const ct = await viewText(ph);
    check(`the consent screen names the prospect's own email: 'signing as ${ONE.name} <${ONE.email}>'`, ct.includes(`signing as ${ONE.name} <${ONE.email}>`), (ct.match(/signing as[^·]*?(?=Consent|$)/) || [''])[0].slice(0, 120));
    check(`the paper-copy sentence names the firm and its support email: 'from ${FIRM} at ${SUPPORT}.'`, ct.includes(`from ${FIRM} at ${SUPPORT}.`) && !/ at \./.test(ct) && !/<>/.test(ct), (ct.match(/Paper copies\.[^.]*\.[^.]*\./) || [''])[0]);
    await shot(ph, 'phone-esign-consent');
    await ph.setChecked('#es-consent-box', true);
    await ph.locator('[data-action="es-consent"]').tap();
    const pages = await until(ph, () => !!document.querySelector('.dr-rv .es-doc-sign .es-page img'), null, 30000);
    check('the NDA is shown for signing', pages);
    if (!pages) return;
    await signNda(ph);
    const docs = await until(ph, () => !!document.querySelector('.dr-rdoc'), null, 40000);
    check('after Finish the documents are listed', docs, (await viewText(ph)).slice(0, 300));
    if (!docs) return;
    await shot(ph, 'phone-esign-signed');
    const act = await srv.call('GET', `/v1/rooms/${encodeURIComponent(X.room.serverId)}/activity`, { cookie: F0.staff.cookie });
    const assent = ((act.body && act.body.items) || []).filter((i) => i.kind === 'assent');
    check('the server’s activity has the assent with mode esign (signed copy and certificate kept)', assent.length === 1 && assent[0].data.mode === 'esign' && !!assent[0].data.signed && !!assent[0].data.certificate, assent.map((a) => a.data && { mode: a.data.mode, signed: !!a.data.signed, certificate: !!a.data.certificate }));
    await reopen(X.page);
    const row = await rowText(X.page, X.pid);
    check("the console’s row shows 'NDA signed <date>'", /NDA signed \w{3} \d{1,2}, \d{4}/.test(row), row);
    await ph.locator('[data-action="dr-doc-open"]').first().tap();
    const drawn = await until(ph, () => document.querySelectorAll('#dlg .doc-page').length === 2, null, 30000);
    check('the document opens on the phone (two pages drawn)', drawn);
    const kept = await storageOf(ph);
    check('the phone’s storage keeps no NDA form or signed copy after signing', !kept.some((x) => x.includes('[file')), kept.filter((x) => x.includes('[file')).map((x) => x.slice(0, 80)));
    check('no page error on the phone', !P.errors.length, P.errors.slice(0, 5));
    check('no page error on the console', !X.A.errors.length, X.A.errors.slice(0, 5));
  } finally {
    if (P) await P.context.close().catch(() => {});
    if (X.A) await X.A.context.close().catch(() => {});
    await srv.close();
  }
}

async function revoke({ check, S }) {
  const srv = await servedPortal();
  let X = {};
  let P = null;
  try {
    const F0 = await firm(S, srv, { ex0: 'Rule 506(b)', ex1: 'Rule 506(c)' });
    X = await roomInvited(check, S, srv, F0, F0.offerings[1]);
    if (!X.link) return;
    P = await phone(S, srv, X.link);
    check('the first link opens the room', (await viewText(P.page)).includes(NDA_MARK));
    const relink = `[data-action="dr-relink"][data-id="${X.pid}"]`;
    check("the prospect's row offers 'New link'", (await X.page.locator(relink).count()) === 1);
    if (!(await X.page.locator(relink).count())) return;
    await press(X.page, relink);
    await until(X.page, () => true, null, 100);
    let mails = [];
    for (let i = 0; i < 40 && mails.length < 2; i++) {
      mails = outbox(srv, F0.up.workspace).filter((m) => m.kind === 'room_invite');
      await X.page.waitForTimeout(200);
    }
    const link2 = mails.length === 2 ? linkIn(mails[0]) : '';
    check('New link emails a second, different link', !!link2 && link2 !== X.link, mails.length);
    // The old link opened again from the email (a fresh page load).
    await P.page.goto('about:blank');
    await P.page.goto(X.link);
    await until(P.page, () => !!document.querySelector('.dr-gone, .dr-rv h1'), null, 15000);
    const old = await goneOnly(P.page);
    check(`the old link shows only '${GONE}' and a way out`, old.ok, old.text);
    await shot(P.page, 'phone-gone');
    if (!link2) return;
    await P.page.goto('about:blank');
    await P.page.goto(link2);
    await until(P.page, () => !!document.querySelector('.dr-gone, .dr-rv h1'), null, 15000);
    check('the new link opens the room', (await viewText(P.page)).includes(NDA_MARK), (await viewText(P.page)).slice(0, 200));
    await press(X.page, `[data-action="dr-end"][data-id="${X.pid}"]`);
    await until(X.page, (id) => /Ended /.test((document.querySelector(`.dr-pros[data-id="${id}"]`) || {}).innerText || ''), X.pid, 15000);
    await P.page.goto('about:blank');
    await P.page.goto(link2);
    await until(P.page, () => !!document.querySelector('.dr-gone, .dr-rv h1'), null, 15000);
    const ended = await goneOnly(P.page);
    check(`after End access the new link shows only '${GONE}' and a way out`, ended.ok, ended.text);
    check('no page error on the phone', !P.errors.length, P.errors.slice(0, 5));
    check('no page error on the console', !X.A.errors.length, X.A.errors.slice(0, 5));
  } finally {
    if (P) await P.context.close().catch(() => {});
    if (X.A) await X.A.context.close().catch(() => {});
    await srv.close();
  }
}

async function hidden({ check, S }) {
  const srv = await servedPortal();
  let X = {};
  let P = null;
  try {
    const F0 = await firm(S, srv, { ex0: 'Rule 506(b)', ex1: 'Rule 506(c)' });
    X = await roomInvited(check, S, srv, F0, F0.offerings[1]);
    if (!X.link) return;
    P = await phone(S, srv, X.link);
    const ok = await agreeOnPhone(P.page, ONE.name);
    check('the phone lists the document after agreeing', ok);
    if (!ok) return;
    const docId = await P.page.evaluate(() => document.querySelector('.dr-rdoc').getAttribute('data-id'));
    const token = X.link.split('#room-')[1];
    const get = (p) => P.page.evaluate(async ({ p, token }) => (await fetch(p, { headers: { 'X-Room-Token': token } })).status, { p, token });
    check('the document’s address answers 200 before it is hidden', (await get(`/v1/room/documents/${encodeURIComponent(docId)}`)) === 200);
    const lid = await X.page.evaluate((rid) => window.CVPortal.state.ws.rooms.find((x) => x.id === rid).docs[0].id, X.room.id);
    await press(X.page, `[data-action="dr-hide-ask"][data-id="${lid}"]`);
    await X.page.fill('#dr-hide-why', 'Superseded by a newer version');
    await press(X.page, `[data-action="dr-hide"][data-id="${lid}"]`);
    const kept = await until(X.page, (id) => /Hidden \w{3} \d{1,2}, \d{4} by .+/.test((document.querySelector(`.dr-doc[data-id="${id}"]`) || {}).innerText || ''), lid, 15000);
    check("the console keeps the row with 'Hidden <date> by <name>'", kept, await X.page.evaluate((id) => (document.querySelector(`.dr-doc[data-id="${id}"]`) || {}).innerText, lid));
    const info = await P.page.evaluate(async (token) => (await fetch('/v1/room', { headers: { 'X-Room-Token': token } })).json(), token);
    check('the phone’s next GET /v1/room no longer lists the document', Array.isArray(info.documents) && !info.documents.some((d) => d.id === docId), info.documents);
    check('the document’s old address answers 404', (await get(`/v1/room/documents/${encodeURIComponent(docId)}`)) === 404);
    await P.page.reload();
    await until(P.page, () => !!document.querySelector('.dr-rv h1'), null, 15000);
    await P.page.waitForTimeout(500);
    check('the phone’s page lists no document', !(await P.page.locator('.dr-rdoc').count()), (await viewText(P.page)).slice(0, 300));
    check('no page error on the phone', !P.errors.length, P.errors.slice(0, 5));
    check('no page error on the console', !X.A.errors.length, X.A.errors.slice(0, 5));
  } finally {
    if (P) await P.context.close().catch(() => {});
    if (X.A) await X.A.context.close().catch(() => {});
    await srv.close();
  }
}

/* ---------- noserver: the preview's room notices, rendered and logged as simulated ---------- */
async function noserver({ check, S }) {
  const T = require('./lib14.js');
  const { A, fr } = await T.framed(S, 'desktop');
  try {
    await T.proveRefused(check, A, fr);
    await T.sample(fr, { role: 'admin' });
    await fr.waitForFunction(() => !!(window.CVPortal.inbox && window.CVPortal.inbox.ready), null, { timeout: 20000 });
    await fr.evaluate(() => window.CVPortal.inbox.ready);
    await fr.waitForFunction(() => !!(window.CVPortal.views['console-dataroom'] && window.CVPortal.dataroom), null, { timeout: 20000 });
    const off = await T.ws(
      fr,
      (w) => {
        const o = w.offerings[0];
        o.structure = Object.assign({}, o.structure || {}, { exemption: 'Rule 506(b)' });
        o.status = 'Raising';
        w.mailLog = [];
        return { id: o.id, name: o.name };
      },
      null
    );
    const firmName = await fr.evaluate(() => window.CVPortal.state.ws.tenant.name);
    await T.go(fr, 'console-dataroom', '.dr');
    await T.press(fr, `[data-action="dr-open-form"][data-id="${off.id}"]`);
    await fr.waitForSelector('#dr-nda-text', { timeout: 10000 });
    await T.press(fr, '[data-action="dr-open"]');
    await fr.waitForSelector('.dr-room', { timeout: 10000 });
    await fr.locator('#dr-upload').setInputFiles({ name: 'Memorandum.pdf', mimeType: 'application/pdf', buffer: await memo(off.name) });
    await fr.waitForSelector('.dr-doc', { timeout: 20000 });
    await T.press(fr, '[data-action="dr-invite-form"]');
    await fr.fill('#dr-p-name', ONE.name);
    await fr.fill('#dr-p-email', ONE.email);
    await fr.selectOption('#dr-p-how', KNOWN.how);
    await fr.fill('#dr-p-since', KNOWN.since);
    await fr.setChecked('#dr-p-enough', true);
    await fr.waitForTimeout(150);
    await T.press(fr, '[data-action="dr-invite"]');
    await fr.waitForSelector('.dr-pros', { timeout: 10000 });
    const seen = [];
    /** The toast after a step ends '(simulated in this demo)', and 'See the email' shows the message rendered. */
    async function notice(tag, subject) {
      const t = await toastsOf(fr);
      check(`${tag}: a toast ends '(simulated in this demo)'`, t.some((x) => /\(simulated in this demo\)$/.test(x)), t);
      const see = fr.locator('[data-action="dr-see-mail"]').last();
      check(`${tag}: 'See the email' is offered`, (await see.count()) === 1 && (await see.innerText()).trim() === 'See the email');
      if (!(await see.count())) return;
      await see.click();
      const open = await until(fr, () => !!document.getElementById('dlg').open, null, 8000);
      const text = open ? await fr.evaluate(() => document.getElementById('dlg').innerText.replace(/\s+/g, ' ')) : '';
      check(`${tag}: the email is shown rendered, subject '${subject}'`, open && text.includes(subject) && !!(await fr.locator('#dlg .eml-frame').count()), text.slice(0, 240));
      seen.push(text);
      await fr.evaluate(() => document.getElementById('dlg').close());
      await fr.waitForTimeout(200);
    }
    await notice('invite', `${firmName}: documents for ${off.name}`);
    const pid = await fr.evaluate(() => window.CVPortal.state.ws.rooms[0].prospects[0].id);
    await T.press(fr, `[data-action="dr-as"][data-id="${pid}"]`);
    await fr.waitForSelector('.dr-rv', { timeout: 10000 });
    await fr.fill('#dr-a-name', ONE.name);
    await fr.setChecked('#dr-a-tick', true);
    await T.press(fr, '[data-action="dr-agree"]');
    await fr.waitForSelector('.dr-rdoc', { timeout: 10000 });
    await notice('agree', `${firmName}: ${ONE.name} agreed to the NDA`);
    await fr.fill('#dr-i-amt', '250,000');
    await T.press(fr, '[data-action="dr-ind-save"]');
    await fr.waitForTimeout(300);
    await notice('indicate', `${firmName}: ${ONE.name} updated their indication of interest`);
    const log = await fr.evaluate(() => (window.CVPortal.state.ws.mailLog || []).map((e) => ({ kind: e.kind, status: e.status, to: e.to, text: e.text, subject: e.subject })));
    check('NS.emails’s log holds the three entries, each simulated', log.length === 3 && log.map((e) => e.kind).join(',') === 'room_invite,room_activity,room_activity' && log.every((e) => e.status === 'simulated'), log.map((e) => [e.kind, e.status]));
    const act = log.filter((e) => e.kind === 'room_activity');
    check('no amount in the room_activity entries', act.length === 2 && act.every((e) => !/250,000|\$/.test(`${e.subject}\n${e.text}`)), act.map((e) => e.subject));
    check('no amount in the firm’s emails as shown', seen.slice(1).every((x) => !/250,000/.test(x)));
    await T.quiet(check, A, fr);
  } finally {
    await A.context.close().catch(() => {});
  }
}

Lib.runParts({ tracer, basis, esign, revoke, hidden, noserver }, { name: 'ROOM SERVER FLOW', unit: 'parts', flag: '--only', browser: true });
