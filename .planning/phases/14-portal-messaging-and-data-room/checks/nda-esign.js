// gate: browser
// last "NDA ESIGN: PASS (parts run: 5)"
// The e-signed NDA as a per-room option and the 506(b) wording of the offering sign-up link (plan 14-07, C-04, C-09,
// MS-11, MS-12, MS-16), in the preview inside the sandboxed frame whose policy refuses every connection (lib10), with the
// Kestrel Bay sample and no server. The NDA PDF is drawn here with the shipped writer; every name is invented. The E-sign
// template is stored in the page the way phase 5's checks store one (the file in NS.ops.files, the template in
// ws.esignTemplates), with one signature field for the Investor role.
//   template   1280x800: with no E-sign template the NDA section says 'Add an NDA template on the E-sign page first.';
//              with one, a 506(c) room set to 'Sign with e-signature' is a new NDA version whose version is the
//              template's SHA-256 and whose mode is esign; back to 'Click to agree' is another new version
//   sign       390x844 with touch: the room set to e-signature, Prospect One invited, Open as this prospect: 'Review and
//              sign the NDA', the consent screen, sign, Finish; the room lists the documents; the envelope is completed
//              with its certificate of completion (naming the prospect) and signed copy (read through NS.esign); the
//              assent has mode esign and the envelope id; the console row shows 'NDA signed <date>' with a link to it
//   noinvestor after the signing, ws.investors, every position, the investors' documents and the 506(b) counts are
//              byte-identical to before the room existed; no investor's Documents page lists the NDA; the E-sign page
//              lists the envelope under its title
//   signup     the sign-up link dialog of a 506(b) offering holds the 506(b) hint with 'To be confirmed' and no 'website';
//              for a 506(c) offering the dialog's markup equals the base tree's (P14_BASE) byte for byte
//   managed    index.html (managed edition): the E-sign page, an investor's signing page and the sign-up surfaces render
//              byte-identical to the base tree's; NS.esign.embedSigner exists but no page calls it; NS.esign's export
//              names differ from the base tree's only by the three added. The signing page sits in the investor frame,
//              which 18-09 (§6.2) redrew (the signed-in person and Sign out moved to a top row above the masthead, the
//              tabs to their own row): byte-identical, or equal under screens18's compare (frame lines a multiset,
//              content lines, actions and heads in order), as PORTAL MAIL managed-same does
//   NODE_PATH=$(npm root -g) node nda-esign.js [--only part1,part2]
// The last line is "NDA ESIGN: PASS (parts run: N)" or "NDA ESIGN: FAIL (parts run: N) - <parts>".
const T = require('./lib14.js');
const Lib = T.Lib;
const F = require('./fixtures/room-pdf.js');

const fs = require('fs');
const path = require('path');

// plan 18-09 (investor frame, §6.2): phase 18's screen reader and rules, loaded only by managed's signing page step
const L18 = () => require('../../18-ui-overhaul/checks/lib18.js');
const S18 = () => require('../../18-ui-overhaul/checks/screens18.js');

const NO_TPL = 'Add an NDA template on the E-sign page first.';
const L = require(path.join(Lib.ROOT, 'assets', 'vendor', 'pdfwrite', 'write.js'));
const memo = async (label) => Buffer.from(await F.memo(L, { pages: 2, label: label || 'Fund II' }));

/** A one-page invented NDA drawn with the shipped writer, with a line to sign at 70% down the page. */
async function ndaPdf() {
  const doc = await L.PDFDocument.create();
  doc.setCreationDate(new Date(Date.UTC(2026, 0, 15)));
  doc.setModificationDate(new Date(Date.UTC(2026, 0, 15)));
  const font = await doc.embedFont(L.StandardFonts.Helvetica);
  const bold = await doc.embedFont(L.StandardFonts.HelveticaBold);
  const page = doc.addPage([612, 792]);
  page.drawText('Confidentiality agreement', { x: 72, y: 700, size: 18, font: bold });
  [
    'This invented agreement exists only to test the data room.',
    'You agree to keep the documents in this room confidential',
    'and to use them only to decide whether to invest.',
    'This agreement lasts two years from the date you sign it.'
  ].forEach((t, i) => page.drawText(t, { x: 72, y: 640 - i * 20, size: 11, font }));
  page.drawText('Signature', { x: 72, y: 792 * 0.3 - 30, size: 9, font });
  page.drawLine({ start: { x: 72, y: 792 * 0.3 - 20 }, end: { x: 300, y: 792 * 0.3 - 20 }, thickness: 0.5 });
  return Buffer.from(await doc.save());
}
const TPL_FIELDS = [
  { id: 'nf1', signerRole: 'Investor', type: 'signature', page: 1, x: 0.12, y: 0.66, w: 0.3, h: 0.05, required: true, label: '', value: '' },
  { id: 'nf2', signerRole: 'Investor', type: 'date', page: 1, x: 0.55, y: 0.68, w: 0.18, h: 0.025, required: false, label: '', value: '' }
];

/** Stores the NDA as one of the firm's E-sign templates (as phase 5's checks store one); resolves to { id, sha256, title }. */
async function seedTemplate(fr) {
  const b64 = (await ndaPdf()).toString('base64');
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
      return { id: t.id, sha256: t.sha256, title: t.title };
    },
    { b64, fields: TPL_FIELDS }
  );
}

/** The page drawn after the inbox's parts (and with them the data room's) have loaded. */
async function ready(fr) {
  await fr.waitForFunction(() => !!(window.CVPortal.inbox && window.CVPortal.inbox.ready), null, { timeout: 20000 });
  await fr.evaluate(() => window.CVPortal.inbox.ready);
  await fr.waitForFunction(() => !!(window.CVPortal.views['console-dataroom'] && window.CVPortal.views.room), null, { timeout: 20000 });
  await fr.evaluate(() => window.CVPortal.app.render());
  await fr.waitForTimeout(200);
}
/** The sample, signed in as admin, in the frame with every connection refused; offering 0 set to `exemption` and raising. */
async function start(check, S, size, exemption) {
  const { A, fr } = await T.framed(S, size || 'desktop');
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
    { i: 0, ex: exemption || 'Rule 506(c)' }
  );
  return { A, fr, off };
}
const consolePage = (fr) => T.go(fr, 'console-dataroom', '.dr');
async function openRoom(fr, off) {
  await consolePage(fr);
  await T.press(fr, `[data-action="dr-open-form"][data-id="${off.id}"]`);
  await fr.waitForSelector('#dr-nda-text', { timeout: 10000 });
  await T.press(fr, '[data-action="dr-open"]');
  await fr.waitForSelector('.dr-room', { timeout: 10000 });
  return fr.evaluate((id) => window.CVPortal.state.ws.rooms.find((r) => r.offeringId === id).id, off.id);
}
async function upload(fr, name, bytes) {
  const before = await fr.locator('.dr-doc').count();
  await fr.locator('#dr-upload').setInputFiles({ name, mimeType: 'application/pdf', buffer: bytes });
  await fr.waitForFunction((n) => document.querySelectorAll('.dr-doc').length > n, before, { timeout: 20000 });
  await fr.waitForTimeout(200);
}
/** The NDA section's choice: 'click' or 'esign'. */
async function pickMode(fr, mode) {
  await T.press(fr, `input[name="dr-nda-mode"][value="${mode}"]`);
  await fr.waitForTimeout(200);
}
/** The room switched to e-signature with the template, through the NDA section. */
async function toEsign(fr, tplId) {
  await pickMode(fr, 'esign');
  await fr.waitForSelector('#dr-nda-tpl', { timeout: 10000 });
  await fr.selectOption('#dr-nda-tpl', tplId);
  await T.press(fr, '[data-action="dr-nda-esign"]');
  await fr.waitForTimeout(300);
}
async function invite(fr, name, email) {
  if (!(await fr.locator('#dr-p-name').count())) await T.press(fr, '[data-action="dr-invite-form"]');
  await fr.waitForSelector('#dr-p-name', { timeout: 10000 });
  await fr.fill('#dr-p-name', name);
  await fr.fill('#dr-p-email', email);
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
async function asProspect(fr, prospectId) {
  await consolePage(fr);
  if (!(await fr.locator('.dr-room').count())) await T.press(fr, '[data-action="dr-room"]');
  await T.press(fr, `[data-action="dr-as"][data-id="${prospectId}"]`);
  await fr.waitForSelector('.dr-rv', { timeout: 10000 });
  await fr.waitForTimeout(200);
}
async function back(fr) {
  await T.press(fr, 'a.dr-back');
  await fr.waitForSelector('.dr-room, .dr', { timeout: 10000 });
  await fr.waitForTimeout(200);
}
const rowText = (fr, prospectId) => T.text(fr, `.dr-pros[data-id="${prospectId}"]`);
const roomOf = (fr, roomId) => fr.evaluate((r) => JSON.parse(JSON.stringify(window.CVPortal.state.ws.rooms.find((x) => x.id === r))), roomId);

/**
 * A 506(c) room with one document, set to e-signature with the NDA template, and Prospect One invited, all through the
 * console's screens. Resolves to the ids, and the register as it was before the room existed.
 */
async function esignRoom(check, S, size) {
  const { A, fr, off } = await start(check, S, size, 'Rule 506(c)');
  const register = () =>
    fr.evaluate(() => {
      const NS = window.CVPortal;
      const w = NS.state.ws;
      const ids = new Set((w.investors || []).map((i) => i.id));
      const invDocs = (w.docs || []).filter((d) => (d.investors || []).some((x) => ids.has(x)) || d.audience === 'investors');
      return JSON.stringify({ investors: w.investors || null, docs: invDocs, count: w.offerings.map((o) => [o.id, NS.eligibility.nonAccredited(w, o)]) });
    });
  const before = await register();
  const tpl = await seedTemplate(fr);
  const roomId = await openRoom(fr, off);
  await upload(fr, 'Memorandum.pdf', await memo(off.name));
  await toEsign(fr, tpl.id);
  const pid = await invite(fr, 'Prospect One', 'prospect.one@example.com');
  return { A, fr, off, tpl, roomId, pid, register, before };
}

/** Taps the prospect's signature field, adopts the offered signature and finishes. */
async function signNda(fr) {
  const fid = await fr.evaluate(() => {
    const el = document.querySelector('.es-doc-sign .es-f-sig');
    return el ? el.getAttribute('data-fid') : '';
  });
  if (!fid) throw new Error('no signature field on the room page');
  await fr.locator(`.es-doc-sign [data-fid="${fid}"]`).scrollIntoViewIfNeeded();
  await T.press(fr, `.es-doc-sign [data-fid="${fid}"]`);
  await fr.waitForTimeout(300);
  if (await fr.evaluate(() => document.getElementById('dlg').open)) {
    await T.press(fr, '[data-action="es-adopt"]');
    await fr.waitForFunction(() => !document.getElementById('dlg').open, null, { timeout: 10000 });
  }
  await fr.locator('.es-finish').first().scrollIntoViewIfNeeded();
  await T.press(fr, '.es-finish');
}

/** The whole signing on the room page; resolves when the documents are listed. */
async function signInRoom(check, fr, tag) {
  const start = await T.text(fr, '.dr-rv');
  check(`${tag} the room page says 'Review and sign the NDA' and lists no document`, /Review and sign the NDA/.test(start) && !(await fr.locator('.dr-rdoc').count()), start.slice(0, 400));
  await T.press(fr, '[data-action="dr-sign-start"]');
  await fr.waitForSelector('.dr-rv .es-consent', { timeout: 20000 });
  const consent = await T.text(fr, '.dr-rv .es-consent');
  check(`${tag} the consent screen comes first, inside the room page`, /Consent to electronic records and signatures/.test(consent) && /ESIGN/.test(consent), consent.slice(0, 200));
  check(`${tag} the consent box and Continue are enabled (not an investor preview)`, await fr.evaluate(() => !document.getElementById('es-consent-box').disabled && !document.querySelector('[data-action="es-consent"]').disabled));
  check(`${tag} a way back from the signing to the room`, (await fr.locator('.dr-rv [data-action="dr-sign-back"]').count()) >= 1 || (await fr.locator('a.dr-back').count()) === 1);
  const shots = process.env.P6_SHOTS || Lib.OUT;
  fs.mkdirSync(shots, { recursive: true });
  if (tag === '390x844') await fr.page().screenshot({ path: path.join(shots, 'nda-esign-consent-390.png') });
  await fr.setChecked('#es-consent-box', true);
  await T.press(fr, '[data-action="es-consent"]');
  await fr.waitForSelector('.dr-rv .es-doc-sign .es-page img', { timeout: 30000 });
  await fr.evaluate(() => {
    const U = window.CVPortal.ui;
    const t = U.toast;
    window.__toasts = [];
    U.toast = function (m) {
      window.__toasts.push(String(m));
      return t.apply(this, arguments);
    };
  });
  if (tag === '390x844') await fr.page().screenshot({ path: path.join(shots, 'nda-esign-signing-390.png') });
  await signNda(fr);
  try {
    await fr.waitForSelector('.dr-rdoc', { timeout: 30000 });
  } catch (e) {
    const why = await fr.evaluate(() => {
      const NS = window.CVPortal;
      const e = (NS.state.ws.envelopes || []).filter((x) => x.room).map((x) => ({ status: x.status, signers: x.signers.map((s) => s.status), events: x.events.map((v) => v.action) }));
      return { envelopes: e, toasts: window.__toasts, assents: NS.state.ws.rooms.map((r) => r.prospects.map((p) => p.assents)), view: document.getElementById('view').innerText.slice(0, 600) };
    });
    throw new Error(`the documents did not open after Finish: ${JSON.stringify(why)}`);
  }
  await fr.waitForTimeout(300);
}

/** The base tree: P14_BASE, else this plan's base commit (exec-14-07/base-commit.txt) unpacked into a folder removed at exit. */
function baseTree() {
  if (process.env.P14_BASE) return process.env.P14_BASE;
  const { execSync } = require('child_process');
  const file = path.join(Lib.SCRATCH, 'exec-14-07', 'base-commit.txt');
  if (!fs.existsSync(file)) throw new Error('set P14_BASE (the base tree) or write exec-14-07/base-commit.txt');
  const commit = fs.readFileSync(file, 'utf8').trim();
  const dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'p14-base-'));
  process.on('exit', () => fs.rmSync(dir, { recursive: true, force: true }));
  execSync(`git archive ${commit} | tar -x -C ${dir}`, { cwd: Lib.ROOT, stdio: 'ignore', shell: '/bin/bash' });
  return dir;
}
/** A server for another tree, as P6/lib.js serves this one. */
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
/** One tree's page at 1280x800 with the sample as admin (the clock fixed), and the page's frame. */
async function openTree(S, origin, page) {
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
  await A.page.goto(`${origin}/${page}`);
  const fr = A.page.mainFrame();
  await fr.waitForFunction(() => !!(window.CVPortal && window.CVPortal.app && window.CVPortal.state));
  return { A, fr };
}
/** The sign-up link dialog of offering 0 set to `exemption` and raising: the dialog's markup with this page's origin as ORIGIN. */
async function signupDialog(S, origin, exemption) {
  const { A, fr } = await openTree(S, origin, 'diy.html');
  await T.sample(fr, { role: 'admin' });
  await fr.waitForTimeout(300);
  const id = await T.ws(
    fr,
    (w, ex) => {
      const o = w.offerings[0];
      o.structure = Object.assign({}, o.structure || {}, { exemption: ex });
      o.status = 'Raising';
      return o.id;
    },
    exemption
  );
  await T.go(fr, `console-offering-${id}`, `[data-action="join-link"][data-id="${id}"]`);
  await T.press(fr, `[data-action="join-link"][data-id="${id}"]`);
  await fr.waitForSelector('#dlg[open] #join-url', { timeout: 10000 });
  const out = await fr.evaluate(() => ({ html: document.getElementById('dlg').innerHTML.split(location.origin).join('ORIGIN'), text: document.querySelector('#dlg .hint').innerText }));
  out.errors = A.errors.slice();
  await A.context.close();
  return out;
}

/** index.html (managed edition) of one tree, sponsor staff then an investor: the screens part managed compares. */
async function managedLook(S, origin) {
  const { A, fr } = await openTree(S, origin, 'index.html');
  const asked = [];
  A.context.on('request', (r) => asked.push(r.url()));
  await T.sample(fr, { role: 'sponsor' });
  await fr.waitForTimeout(500);
  const blobs = (x) => x.replace(/blob:[^"')\s]+/g, 'BLOB');
  await T.go(fr, 'console-esign', '.cs-nav');
  const esign = blobs(await fr.evaluate(() => document.getElementById('view').innerHTML));
  const offId = await fr.evaluate(() => (window.CVPortal.state.ws.offerings.find((o) => o.status === 'Raising') || window.CVPortal.state.ws.offerings[0]).id);
  await T.go(fr, `console-offering-${offId}`, '.cs-nav');
  const offering = blobs(await fr.evaluate(() => document.getElementById('view').innerHTML));
  const joinLink = await fr.locator('[data-action="join-link"]').count();
  // The sample has no envelope out for an investor: one is made from the NDA template with createFromTemplate, the same
  // way on both trees, and its random ids replaced by fixed ones so the two pages can be compared byte for byte.
  await seedTemplate(fr);
  const pick = await fr.evaluate(() => {
    const NS = window.CVPortal;
    const w = NS.state.ws;
    const inv = w.investors.find((i) => i.onboarding && i.onboarding.status === 'complete' && i.positions.length) || w.investors[0];
    const e = NS.esign.createFromTemplate(w, 'tpl-nda-test', { investorId: inv.id, quiet: true });
    if (!e) return null;
    const ids = {};
    e.id = 'env-managed-check';
    e.signers.forEach((sg, i) => {
      ids[sg.id] = `sg-check-${i + 1}`;
      sg.id = ids[sg.id];
    });
    e.fields.forEach((f, i) => {
      f.id = `fd-check-${i + 1}`;
      f.signerId = ids[f.signerId] || f.signerId;
    });
    NS.app.save(true);
    return { env: e.id, inv: inv.id, status: e.status };
  });
  let sign = '';
  let signRec = null;
  if (pick) {
    await T.sample(fr, { role: 'investor', investor: pick.inv });
    await T.go(fr, `sign-${pick.env}`, '.es-sign');
    await fr.waitForFunction(() => !document.querySelector('.es-loading'), null, { timeout: 30000 });
    await fr.waitForTimeout(300);
    sign = blobs(await fr.evaluate(() => document.getElementById('view').innerHTML));
    signRec = S18().normalize(await fr.evaluate(L18().readScreen, { root: '' }));
  }
  const look = await fr.evaluate(() => ({
    exports: Object.keys(window.CVPortal.esign),
    embedSigner: typeof window.CVPortal.esign.embedSigner,
    room: typeof window.CVPortal.views.room,
    dataroom: typeof window.CVPortal.dataroom
  }));
  const errors = A.errors.slice();
  await A.context.close();
  return Object.assign(look, { esign, offering, joinLink, sign, signRec, signWhat: pick ? `${pick.env}, ${pick.status}` : '', asked: asked.filter((u) => /\/assets\/js\/dataroom(-ui)?\.js/.test(u)), errors });
}

const parts = {
  async template({ check, S }) {
    const { A, fr, off } = await start(check, S, 'desktop', 'Rule 506(c)');
    const roomId = await openRoom(fr, off);
    const panel = () => T.text(fr, '.dr-room');
    check("the NDA section offers 'Click to agree' and 'Sign with e-signature'", /Click to agree/.test(await panel()) && /Sign with e-signature/.test(await panel()));
    check("'Click to agree' is the default", await fr.evaluate(() => !!(document.querySelector('input[name="dr-nda-mode"][value="click"]') || {}).checked));
    await pickMode(fr, 'esign');
    check(`with no E-sign template: '${NO_TPL}'`, (await panel()).indexOf(NO_TPL) >= 0 && !(await fr.locator('[data-action="dr-nda-esign"]').count()));
    const tpl = await seedTemplate(fr);
    await pickMode(fr, 'click');
    await toEsign(fr, tpl.id);
    let room = await roomOf(fr, roomId);
    check("the room's NDA is e-signed with the template, its version the template's SHA-256", room.nda.mode === 'esign' && room.nda.templateId === tpl.id && room.nda.version === tpl.sha256 && room.ndaVersions.length === 2, room.nda);
    check('the NDA section names the template', (await panel()).indexOf(tpl.title) >= 0);
    await pickMode(fr, 'click');
    await T.press(fr, '[data-action="dr-nda-change"]');
    await fr.waitForSelector('#dr-nda-new-text', { timeout: 10000 });
    check('back to click: the text form holds the last click-through text', (await fr.inputValue('#dr-nda-new-text')) === room.ndaVersions[0].text);
    await T.press(fr, '[data-action="dr-nda-save"]');
    await fr.waitForTimeout(300);
    room = await roomOf(fr, roomId);
    check('back to Click to agree is a third NDA version, click-through', room.nda.mode === 'click' && room.ndaVersions.length === 3 && room.nda.version === room.ndaVersions[0].version, room.ndaVersions.map((v) => v.mode));
    const ok = await fr.evaluate((r) => window.CVPortal.dataroom.verify(window.CVPortal.state.ws, r), roomId);
    check('NS.dataroom.verify is ok', ok.ok === true, ok);
    await T.quiet(check, A, fr);
    await A.context.close();
  },

  async sign({ check, S }) {
    const X = await esignRoom(check, S, 'phone');
    const { A, fr, roomId, pid, tpl } = X;
    await asProspect(fr, pid);
    await signInRoom(check, fr, '390x844');
    const env = await fr.evaluate(
      async ({ r, p }) => {
        const NS = window.CVPortal;
        const w = NS.state.ws;
        const e = (w.envelopes || []).find((x) => x.room && x.room.id === r && x.room.prospectId === p);
        if (!e) return { none: true };
        const blob = await NS.esign.signedBlob(e.id);
        const bytes = new Uint8Array(await blob.arrayBuffer());
        const lib = await NS.esignKit.reader();
        const d = await lib.getDocument({ data: bytes.slice(), isEvalSupported: false }).promise;
        const texts = [];
        for (let i = 1; i <= d.numPages; i++) texts.push((await (await d.getPage(i)).getTextContent()).items.map((x) => x.str).join(' '));
        const s = e.signers[0];
        return { id: e.id, title: e.title, status: e.status, signers: e.signers.length, investorId: s.investorId, prospectId: s.prospectId, name: s.name, role: s.role, consentAt: s.consentAt, signedDocId: e.signedDocId, sha: e.sha256Signed, shaOk: NS.audit.sha256(bytes) === e.sha256Signed, pages: d.numPages, texts, original: e.sha256Original, events: e.events.map((x) => x.action + ' | ' + x.actor) };
      },
      { r: roomId, p: pid }
    );
    check('the envelope is completed, one signer, the prospect with no investor id', !env.none && env.status === 'completed' && env.signers === 1 && !env.investorId && env.prospectId === pid && env.name === 'Prospect One', env);
    check("the envelope's original is the room's NDA template", env.original === tpl.sha256);
    check('the prospect consented before signing', !!env.consentAt);
    check('the signed copy is stored and matches its SHA-256 (read through NS.esign.signedBlob)', !!env.signedDocId && env.shaOk === true);
    const cert = (env.texts || []).slice(1).join(' ');
    check('the signed copy is the NDA page plus a certificate of completion', env.pages >= 2 && /Certificate of completion/.test(cert), env.pages);
    check('the certificate names the prospect, as a prospect (not an investor or countersigner)', /Prospect One/.test(cert) && /Prospect/.test(cert.replace(/Prospect One/g, '')) && !/Countersigner/.test(cert), cert.slice(0, 600));
    check("the envelope's history names the prospect as a prospect", env.events.some((x) => /Signed \| Prospect One \(prospect\)/.test(x)), env.events);
    const room = await roomOf(fr, roomId);
    const p = room.prospects.find((x) => x.id === pid);
    const a = p.assents[p.assents.length - 1];
    check('the assent has mode esign, the envelope id and the current version', !!a && a.mode === 'esign' && a.envelopeId === env.id && a.version === room.nda.version, a);
    check('the room lists the documents', (await fr.locator('.dr-rdoc').count()) === 1);
    check('after signing the room page is at its top', (await fr.evaluate(() => window.scrollY)) === 0);
    const shots = process.env.P6_SHOTS || Lib.OUT;
    fs.mkdirSync(shots, { recursive: true });
    await A.page.screenshot({ path: path.join(shots, 'nda-esign-room-390.png') });
    await back(fr);
    const row = await rowText(fr, pid);
    check("the console row shows 'NDA signed <date>' and links to the envelope", new RegExp('NDA signed ' + '\\S').test(row) && (await fr.locator(`.dr-pros[data-id="${pid}"] a[href="#console-envelope-${env.id}"]`).count()) === 1, row);
    const ok = await fr.evaluate((r) => window.CVPortal.dataroom.verify(window.CVPortal.state.ws, r), roomId);
    check('NS.dataroom.verify is ok', ok.ok === true, ok);
    await T.quiet(check, A, fr);
    await A.context.close();
  },

  async noinvestor({ check, S }) {
    const X = await esignRoom(check, S, 'desktop');
    const { A, fr, pid, roomId } = X;
    await asProspect(fr, pid);
    await signInRoom(check, fr, '1280x800');
    const env = await fr.evaluate((r) => {
      const e = window.CVPortal.state.ws.envelopes.find((x) => x.room && x.room.id === r);
      return { id: e.id, title: e.title, status: e.status, signedDocId: e.signedDocId };
    }, roomId);
    check('the envelope is completed', env.status === 'completed', env);
    const now = await X.register();
    check('ws.investors, every position, the investors\' documents and every 506(b) count are byte-identical to before the room existed', now === X.before, { now: now.length, before: X.before.length });
    const loose = await fr.evaluate((e) => (window.CVPortal.state.ws.docs || []).filter((d) => d.envelopeId === e.id || d.id === e.signedDocId).length, env);
    check('no document entry of any kind points at the envelope or its signed copy', loose === 0, loose);
    const ids = await fr.evaluate(() => window.CVPortal.state.ws.investors.map((i) => i.id));
    const listed = [];
    for (const id of ids) {
      await T.asInvestor(fr, id);
      await T.go(fr, 'documents', '.pt-main');
      const t = await T.text(fr, '#view');
      if (/Mutual NDA|Mutual_NDA/.test(t)) listed.push(id);
    }
    check(`no investor's Documents page lists the NDA (${ids.length} investors)`, ids.length > 0 && listed.length === 0, listed);
    await fr.evaluate(() => {
      const NS = window.CVPortal;
      NS.state.viewer = null;
    });
    await T.go(fr, 'console-esign', '.cs-nav');
    const page = await T.text(fr, '#view');
    check('the E-sign page lists the envelope under its title', page.indexOf(env.title) >= 0 && (await fr.locator(`a[href="#console-envelope-${env.id}"], [data-id="${env.id}"]`).count()) >= 1, page.slice(0, 400));
    await T.go(fr, `console-envelope-${env.id}`, '.cs-nav');
    const one = await T.text(fr, '#view');
    check("the envelope's page shows the prospect as the signer, as a prospect", /Prospect One/.test(one) && /Prospect\b/.test(one.replace(/Prospect One/g, '')) && /Completed/i.test(one), one.slice(0, 500));
    await T.quiet(check, A, fr);
    await A.context.close();
  },

  async signup({ check, S }) {
    const b = await signupDialog(S, S.origin, 'Rule 506(b)');
    check('506(b): the hint tells the firm to send the link only to people it already knows, by personal email', b.text.indexOf('Send this link only to people your firm already knows, by personal email.') >= 0, b.text);
    check('506(b): the hint says not to post it publicly (general solicitation) and names the data room', b.text.indexOf('Do not post it publicly: for a Rule 506(b) offering that would be general solicitation.') >= 0 && b.text.indexOf('For prospects, a data room gives each person their own link.') >= 0, b.text);
    check("506(b): the hint is marked 'To be confirmed' and keeps the verification sentence", /To be confirmed/.test(b.text) && /Prospective investors create an account, are verified automatically/.test(b.text), b.text);
    check("506(b): the dialog has no 'website' wording", !/website/i.test(b.html), b.text);
    check('506(b): no script error', b.errors.length === 0, b.errors);
    const base = baseTree();
    const server = await serveDir(base);
    try {
      const was = await signupDialog(S, `http://127.0.0.1:${server.address().port}`, 'Rule 506(c)');
      const now = await signupDialog(S, S.origin, 'Rule 506(c)');
      check("506(c): the dialog's markup equals the base tree's byte for byte", now.html === was.html && now.html.length > 200, { now: now.text, was: was.text });
      check('506(c): no script error on either tree', now.errors.length === 0 && was.errors.length === 0, now.errors.concat(was.errors));
    } finally {
      server.close();
    }
  },

  async managed({ check, S }) {
    const base = baseTree();
    const server = await serveDir(base);
    const baseOrigin = `http://127.0.0.1:${server.address().port}`;
    try {
      const now = await managedLook(S, S.origin);
      const was = await managedLook(S, baseOrigin);
      check('index.html: the E-sign page equals the base tree\'s byte for byte', now.esign === was.esign && now.esign.length > 200, { now: now.esign.length, was: was.esign.length });
      // 18-09 (§6.2) redrew the investor frame around the signing page: byte-identical, or equal under screens18's compare.
      const signSame = now.sign === was.sign;
      const signRes = signSame || !now.signRec || !was.signRec ? null : S18().compare(was.signRec, now.signRec);
      if (signRes) console.log(`NOTE managed: the signing page's markup differs; record ${S18().line('managed', 'signing page', signRes)}`);
      check(`index.html: an investor's signing page (${now.signWhat}) equals the base tree's byte for byte (or differs only by phase 18's rules)`, !!now.signWhat && (signSame || (!!signRes && signRes.ok)) && now.sign.length > 200, { now: now.sign.length, was: was.sign.length, what: [now.signWhat, was.signWhat], rules: signRes && (signRes.ok ? signRes.applied : signRes.diffs.slice(0, 2)) });
      check("index.html: the offering page (the sign-up surface it has) equals the base tree's byte for byte", now.offering === was.offering && now.offering.length > 200, { now: now.offering.length, was: was.offering.length });
      check('index.html: no sign-up link control (self-serve only)', now.joinLink === 0 && was.joinLink === 0, [now.joinLink, was.joinLink]);
      const added = now.exports.filter((k) => was.exports.indexOf(k) < 0);
      const gone = was.exports.filter((k) => now.exports.indexOf(k) < 0);
      // The names are the base's plus exactly these three: all added against 14-07's base (dee9a266), none against a later
      // base that already holds them (the phase gates pass their own base tree as P14_BASE).
      const THREE = ['embedSigner', 'embedSignerAfter', 'prospectEnvelope'];
      const want = Array.from(new Set(was.exports.concat(THREE))).sort();
      check("NS.esign's export names differ from the base tree's only by prospectEnvelope, embedSigner and embedSignerAfter", JSON.stringify(now.exports.slice().sort()) === JSON.stringify(want) && gone.length === 0 && added.every((k) => THREE.indexOf(k) >= 0), { added, gone });
      check('index.html: NS.esign.embedSigner exists', now.embedSigner === 'function', now.embedSigner);
      check('index.html: no data room page and no NS.dataroom (nothing there calls embedSigner)', now.room === 'undefined' && now.dataroom === 'undefined', now);
      check('index.html: dataroom.js and dataroom-ui.js are not requested', now.asked.length === 0, now.asked);
      const callers = fs
        .readdirSync(path.join(Lib.ROOT, 'assets', 'js'))
        .filter((f) => /\.js$/.test(f) && f !== 'esign.js')
        .filter((f) => /embedSigner(After)?\(/.test(fs.readFileSync(path.join(Lib.ROOT, 'assets', 'js', f), 'utf8')));
      check('the only page that calls NS.esign.embedSigner is the room page (dataroom-ui.js)', JSON.stringify(callers) === JSON.stringify(['dataroom-ui.js']), callers);
      check('no script error on either tree', now.errors.length === 0 && was.errors.length === 0, now.errors.concat(was.errors));
    } finally {
      server.close();
    }
  }
};

Lib.runParts(parts, { name: 'NDA ESIGN', unit: 'parts', flag: '--only', browser: true });
