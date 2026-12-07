// gate: browser
// last "RECORD EXPORT: PASS (parts run: 5)"
// The record a sponsor hands to an examiner or a lawyer (plan 14-10, MS-08): 'Download the message record' on the
// console's Messages page and 'Download the data room record' on a room, inside the sandboxed frame whose policy refuses
// every connection (lib10), with the Kestrel Bay sample and no server. Every download is captured from the page's own
// download path and opened with python3 -I's zipfile; every file and person is invented.
//   messages  1280x800: two investors, a broadcast, a correction, a PDF and a PNG attached; All messages: messages.csv
//             has one row per message plus the header, attachments/<message id>/<name> for both files with the recorded
//             SHA-256, README.txt says 'Chain verified (<n> messages).', MANIFEST.sha256 matches every other entry; the
//             page shows the chain line; the change log's last entry is 'Message record exported' with no body; no request
//   scope     'One investor' gives only that investor's rows (their broadcast row included) and no other investor's
//             text; 'One offering' only that offering's threads
//   tamper    one message body changed in the workspace: README and the page both say 'Chain broken at entry <seq>.' with
//             that seq, and the zip still downloads
//   room      a 506(b) room with two prospects, two NDA versions, views, an indication withdrawn and a hidden document:
//             prospects.csv, nda.csv, views.csv, interest.csv, documents.csv (the hidden one with its hidden time),
//             events.csv, nda/<version>.txt for both, documents/<id>-<file> for each, README.txt 'Chain verified (<n>
//             events).', a matching manifest; the page shows the chain line; the change log has 'Data room record exported'
//   phone     both downloads at 390x844 with touch: the dialog's last control reachable on screen, the download offered
//             through the page's own path, no horizontal scroll, a way out on screen, zero requests
//   NODE_PATH=$(npm root -g) node record-export.js [--only part1,part2]
// The last line is "RECORD EXPORT: PASS (parts run: N)" or "RECORD EXPORT: FAIL (parts run: N) - <parts>".
const T = require('./lib14.js');
const Lib = T.Lib;
const F = require('./fixtures/room-pdf.js');

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');

const L = require(path.join(Lib.ROOT, 'assets', 'vendor', 'pdfwrite', 'write.js'));
// A 1x1 PNG.
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const OUT = process.env.P6_OUT || Lib.OUT;

/** The page drawn after the inbox's parts (with the data room's) have loaded. */
async function ready(fr) {
  await fr.waitForFunction(() => !!(window.CVPortal.inbox && window.CVPortal.inbox.ready), null, { timeout: 20000 });
  await fr.evaluate(() => window.CVPortal.inbox.ready);
  await fr.waitForFunction(() => !!(window.CVPortal.views['console-messages'] && window.CVPortal.views['console-dataroom']), null, { timeout: 20000 });
  await fr.evaluate(() => window.CVPortal.app.render());
  await fr.waitForTimeout(200);
}

async function start(check, S, size) {
  const { A, fr } = await T.framed(S, size || 'desktop');
  await T.proveRefused(check, A, fr);
  await T.sample(fr, { role: 'admin' });
  await ready(fr);
  return { A, fr };
}

/**
 * Seeds the messages in the page through NS.inbox, the two files stored with NS.ops.files: investor A (a holder) gets a
 * firm message about A's offering with a PDF and a PNG and replies; investor B a general message; a broadcast to A's
 * offering; a correction of the first. Resolves to { a, b, off, count, pdf, png } (pdf and png: their SHA-256).
 */
async function seedMessages(fr) {
  const pdf = Buffer.from(await F.memo(L, { pages: 1, label: 'Letter' }));
  return fr.evaluate(
    async ({ pdf, png }) => {
      const NS = window.CVPortal;
      const w = NS.state.ws;
      const I = NS.inbox;
      const a = w.investors.find((i) => i.onboarding && i.onboarding.status === 'complete' && i.positions.length);
      const off = a.positions[0].offeringId;
      const b = w.investors.find((i) => i.id !== a.id && !i.positions.some((p) => p.offeringId === off)) || w.investors.find((i) => i.id !== a.id);
      const bytes = (arr) => new Uint8Array(arr);
      const files = [
        { id: 'att-rec-1', name: 'Letter Q3.pdf', bytes: bytes(pdf), mime: 'application/pdf' },
        { id: 'att-rec-2', name: 'Chart.png', bytes: bytes(png), mime: 'image/png' }
      ];
      for (const f of files) await NS.ops.files.put(f.id, new Blob([f.bytes], { type: f.mime }));
      const t0 = Date.now() - 6 * 3600e3;
      const at = (k) => new Date(t0 + k * 60e3).toISOString().replace(/\.\d{3}Z$/, 'Z');
      const ta = I.threadFor(w, { kind: 'investor', id: a.id }, off, at(0));
      const m1 = I.send(w, { threadId: ta.id, from: 'firm', author: 'Pat Admin', body: 'Quarterly letter attached.', at: at(1), attachments: files.map((f) => ({ id: f.id, name: f.name, bytes: f.bytes })) });
      I.send(w, { threadId: ta.id, from: 'party', author: a.contact || a.title, body: 'Thank you, received.', at: at(2) });
      const tb = I.threadFor(w, { kind: 'investor', id: b.id }, '', at(3));
      I.send(w, { threadId: tb.id, from: 'firm', author: 'Pat Admin', body: 'Welcome to the portal, second investor.', at: at(4) });
      I.broadcast(w, { audience: 'offering', offeringId: off, author: 'Pat Admin', body: 'The annual meeting is on 12 March.', at: at(5) });
      I.correct(w, m1.id, { author: 'Pat Admin', body: 'Correction: the letter is for the third quarter.', at: at(6) });
      NS.app.save(true);
      NS.app.render();
      return { a: { id: a.id, title: a.title }, b: { id: b.id, title: b.title }, off, count: w.inbox.messages.length, m1: m1.id };
    },
    { pdf: Array.from(pdf), png: Array.from(PNG) }
  ).then((r) => Object.assign(r, { pdf: sha(pdf), png: sha(PNG) }));
}

/** Press `sel`; the file offered through the page's own download path is saved, unzipped with python3 -I and deleted. */
async function download(A, fr, sel) {
  const [dl] = await Promise.all([A.page.waitForEvent('download', { timeout: 30000 }).catch(() => null), T.press(fr, sel)]);
  if (!dl) return null;
  const dir = path.join(OUT, `rec-dl-${process.pid}-${Date.now()}`);
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, 'record.zip');
  await dl.saveAs(file);
  await dl.delete().catch(() => {});
  const x = path.join(dir, 'x');
  const py = [
    'import csv,io,json,sys,zipfile',
    'z=zipfile.ZipFile(sys.argv[1])',
    'bad=z.testzip()',
    'if bad: raise SystemExit("bad "+bad)',
    'z.extractall(sys.argv[2])',
    'out={"names":z.namelist(),"csv":{}}',
    'for n in z.namelist():',
    '  if n.endswith(".csv"): out["csv"][n]=list(csv.reader(io.StringIO(z.read(n).decode("utf-8-sig"),newline="")))',
    'print(json.dumps(out))'
  ].join('\n');
  const r = spawnSync('python3', ['-I', '-c', py, file, x], { encoding: 'utf8', maxBuffer: 1 << 26 });
  const got = r.status === 0 ? JSON.parse(r.stdout) : { names: null, csv: {} };
  const all = (got.names || []).filter((n) => !n.endsWith('/')).map((n) => ({ n, b: fs.readFileSync(path.join(x, n)) }));
  fs.rmSync(dir, { recursive: true, force: true });
  return { name: dl.suggestedFilename(), names: got.names, csv: got.csv, all, get: (n) => (all.find((e) => e.n === n) || {}).b || null, err: r.status === 0 ? '' : r.stderr };
}

/** MANIFEST.sha256 names every other file once with its SHA-256. */
function manifestOk(D) {
  const m = D.get('MANIFEST.sha256');
  if (!m) return { ok: false, why: 'no MANIFEST.sha256' };
  const lines = m.toString('utf8').trim().split('\n');
  const listed = new Map(lines.map((l) => [l.slice(66), l.slice(0, 64)]));
  const others = D.all.filter((e) => e.n !== 'MANIFEST.sha256');
  const bad = others.filter((e) => listed.get(e.n) !== sha(e.b)).map((e) => e.n);
  return { ok: !bad.length && listed.size === others.length && lines.length === others.length, why: { bad, listed: listed.size, others: others.length } };
}

const lastLog = (fr) =>
  fr.evaluate(() => {
    const l = window.CVPortal.audit.ensureLog(window.CVPortal.state.ws);
    const e = l[l.length - 1] || {};
    return { action: e.action, record: e.record, detail: e.detail };
  });
const viewText = (fr) => fr.evaluate(() => document.getElementById('view').innerText);

/** The console's Messages page, then 'Download the message record' with the scope chosen; resolves to the download. */
async function messageRecord(A, fr, scope, id) {
  await T.go(fr, 'console-messages', '.msg');
  const btn = '[data-action="msg-record"]';
  if (!(await fr.locator(btn).count())) return { missing: 'no "Download the message record" button' };
  const label = (await fr.locator(btn).first().innerText()).trim();
  await T.press(fr, btn);
  await fr.waitForSelector('#dlg[open] [data-action="msg-record-go"]', { timeout: 10000 });
  if (scope && scope !== 'all') {
    await fr.check(`#dlg input[name="msg-rec-scope"][value="${scope}"]`);
    await fr.selectOption(`#msg-rec-${scope}`, id);
  }
  const D = await download(A, fr, '#dlg [data-action="msg-record-go"]');
  await fr.waitForTimeout(300);
  return { label, D };
}

async function messagesPart(check, S) {
  const { A, fr } = await start(check, S, 'desktop');
  const X = await seedMessages(fr);
  const r = await messageRecord(A, fr, 'all');
  check("the Messages page has 'Download the message record'", !r.missing && r.label === 'Download the message record', r.missing || r.label);
  const D = r.D;
  check('one zip downloads through the page', !!D && Array.isArray(D.names), D && D.err);
  if (!D || !D.names) return;
  const rows = D.csv['messages.csv'] || [];
  check(`messages.csv has the header and one row per message (${X.count})`, rows.length === X.count + 1 && rows[0][0] === 'seq', rows.length);
  const files = await fr.evaluate(() => {
    const m = window.CVPortal.state.ws.inbox.messages.find((x) => x.attachments.length);
    return m.attachments.map((a) => ({ path: `attachments/${m.id}/${a.name}`, sha256: a.sha256 }));
  });
  check('both attachments are in the zip under attachments/<message id>/<name>, with their recorded SHA-256', files.length === 2 && files.every((f) => D.get(f.path) && sha(D.get(f.path)) === f.sha256) && files[0].sha256 === X.pdf && files[1].sha256 === X.png, { files, names: D.names });
  const readme = (D.get('README.txt') || '').toString('utf8');
  const line = `Chain verified (${X.count} messages).`;
  check(`README.txt says '${line}'`, readme.split('\r\n').indexOf(line) >= 0, readme.slice(0, 400));
  const mf = manifestOk(D);
  check('MANIFEST.sha256 matches every other entry', mf.ok, mf.why);
  const page = await viewText(fr);
  check('the page shows the chain line', page.indexOf(line) >= 0, page.slice(0, 600));
  const log = await lastLog(fr);
  check("the change log's last entry is 'Message record exported' and holds no message body", log.action === 'Message record exported' && !/Quarterly|Thank you|annual meeting|Correction/.test(`${log.record} ${log.detail}`), log);
  await T.quiet(check, A, fr);
  await A.context.close();
}

async function scopePart(check, S) {
  const { A, fr } = await start(check, S, 'desktop');
  const X = await seedMessages(fr);
  const want = await fr.evaluate((X) => {
    const b = window.CVPortal.state.ws.inbox;
    const th = new Map(b.threads.map((t) => [t.id, t]));
    const seqs = (f) => b.messages.filter((m) => f(th.get(m.threadId))).map((m) => String(m.seq));
    return { inv: seqs((t) => t.party.id === X.a.id), off: seqs((t) => t.offeringId === X.off), bc: b.messages.filter((m) => m.broadcastId && th.get(m.threadId).party.id === X.a.id).length };
  }, X);
  const ri = await messageRecord(A, fr, 'investor', X.a.id);
  const rowsI = ri.D ? (ri.D.csv['messages.csv'] || []).slice(1) : [];
  check("'One investor' gives only that investor's rows, their broadcast row included", !!ri.D && JSON.stringify(rowsI.map((r) => r[0])) === JSON.stringify(want.inv) && want.bc === 1, { got: rowsI.map((r) => r[0]), want: want.inv, missing: ri.missing });
  const textI = ri.D ? ri.D.all.map((e) => e.b.toString('utf8')).join('\n') : '';
  check("and no other investor's message text or name", !!ri.D && textI.indexOf('second investor') < 0 && textI.indexOf(X.b.title) < 0);
  const ro = await messageRecord(A, fr, 'offering', X.off);
  const rowsO = ro.D ? (ro.D.csv['messages.csv'] || []).slice(1) : [];
  check("'One offering' gives only that offering's threads", !!ro.D && JSON.stringify(rowsO.map((r) => r[0])) === JSON.stringify(want.off) && rowsO.every((r) => r[2] && r[3]), { got: rowsO.map((r) => r[0]), want: want.off });
  await T.quiet(check, A, fr);
  await A.context.close();
}

async function tamperPart(check, S) {
  const { A, fr } = await start(check, S, 'desktop');
  await seedMessages(fr);
  const seq = await T.ws(fr, (w) => {
    const m = w.inbox.messages[1];
    m.body = 'Altered after it was sent.';
    return m.seq;
  });
  const r = await messageRecord(A, fr, 'all');
  const line = `Chain broken at entry ${seq}.`;
  check('the zip still downloads', !!r.D && Array.isArray(r.D.names), r.missing || (r.D && r.D.err));
  const readme = r.D ? (r.D.get('README.txt') || '').toString('utf8') : '';
  check(`README.txt says '${line}'`, readme.split('\r\n').indexOf(line) >= 0, readme.slice(0, 400));
  const page = await viewText(fr);
  check('the page says the same', page.indexOf(line) >= 0 && page.indexOf('Chain verified') < 0, page.slice(0, 600));
  await T.quiet(check, A, fr);
  await A.context.close();
}

/**
 * A 506(b) room seeded through NS.dataroom: two documents (the second hidden), two NDA versions, two prospects with a
 * relationship, both agreeing (the first to both versions), views, an indication made and withdrawn. Resolves to the room.
 */
async function seedRoom(fr) {
  const d1 = Buffer.from(await F.memo(L, { pages: 2, label: 'Fund II' }));
  const d2 = Buffer.from(await F.memo(L, { pages: 1, label: 'Terms' }));
  return fr.evaluate(
    async ({ d1, d2 }) => {
      const NS = window.CVPortal;
      const w = NS.state.ws;
      const D = NS.dataroom;
      const o = w.offerings[0];
      o.structure = Object.assign({}, o.structure || {}, { exemption: 'Rule 506(b)' });
      o.status = 'Raising';
      const t0 = Date.now() - 6 * 3600e3;
      const at = (k) => new Date(t0 + k * 60e3).toISOString().replace(/\.\d{3}Z$/, 'Z');
      const by = 'Pat Admin';
      const room = D.open(w, o.id, { ndaText: 'Keep the documents of this room confidential.', ndaTitle: 'Confidentiality agreement', by, at: at(0) });
      const docs = [];
      for (const [k, b, name] of [[1, d1, 'Memorandum.pdf'], [2, d2, 'Term sheet.pdf']]) {
        const u = new Uint8Array(b);
        const doc = D.addDoc(w, room.id, { title: name.replace(/\.pdf$/, ''), fileName: name, type: 'application/pdf', size: u.length, sha256: NS.audit.sha256(u), pages: k === 1 ? 2 : 1, by, at: at(k) });
        await NS.ops.files.put(doc.id, new Blob([u], { type: 'application/pdf' }));
        docs.push(doc);
      }
      const basis = { kind: 'relationship', since: '2024-03-01', enough: true };
      const p1 = D.addProspect(w, room.id, { name: 'Prospect One', email: 'one@example.invalid', basis, by, at: at(3) }).prospect;
      const p2 = D.addProspect(w, room.id, { name: 'Prospect Two', email: 'two@example.invalid', basis, by, at: at(4) }).prospect;
      D.agree(w, room.id, p1.id, { name: 'Prospect One', ticked: true, at: at(5) });
      D.view(w, room.id, p1.id, { docId: docs[1].id, at: at(6), seconds: 20, pages: 1 });
      D.setNda(w, room.id, { text: 'Keep the documents of this room confidential, and return them on request.', by, at: at(7) });
      D.agree(w, room.id, p1.id, { name: 'Prospect One', ticked: true, at: at(8) });
      D.agree(w, room.id, p2.id, { name: 'Prospect Two', ticked: true, at: at(9) });
      D.view(w, room.id, p1.id, { docId: docs[0].id, at: at(10), seconds: 40, pages: 2 });
      D.view(w, room.id, p2.id, { docId: docs[0].id, at: at(11), seconds: 15, pages: 1 });
      D.indicate(w, room.id, p2.id, { cents: 25000000, cls: 'Class A', at: at(12) });
      D.indicate(w, room.id, p2.id, { kind: 'withdrawn', at: at(13) });
      D.hideDoc(w, room.id, docs[1].id, { by, why: 'Replaced', at: at(14) });
      NS.app.save(true);
      NS.app.render();
      return { id: room.id, events: room.events.length, versions: room.ndaVersions.map((v) => ({ version: v.version, text: v.text })), docs: room.docs.map((d) => ({ id: d.id, fileName: d.fileName, sha256: d.sha256, hiddenAt: d.hiddenAt })) };
    },
    { d1: Array.from(d1), d2: Array.from(d2) }
  );
}

/** The room on the console's Data room page, then 'Download the data room record'; resolves to the download. */
async function roomRecord(A, fr, roomId) {
  await T.go(fr, 'console-dataroom', '.dr');
  if (!(await fr.locator('.dr-room').count())) await T.press(fr, `[data-action="dr-room"][data-id="${roomId}"]`);
  await fr.waitForSelector('.dr-room', { timeout: 10000 });
  const btn = '[data-action="dr-record"]';
  if (!(await fr.locator(btn).count())) return { missing: 'no "Download the data room record" button' };
  const label = (await fr.locator(btn).first().innerText()).trim();
  const D = await download(A, fr, btn);
  await fr.waitForTimeout(300);
  return { label, D };
}

async function roomPart(check, S) {
  const { A, fr } = await start(check, S, 'desktop');
  const R = await seedRoom(fr);
  const r = await roomRecord(A, fr, R.id);
  check("the room has 'Download the data room record'", !r.missing && r.label === 'Download the data room record', r.missing || r.label);
  const D = r.D;
  check('one zip downloads through the page', !!D && Array.isArray(D.names), D && D.err);
  if (!D || !D.names) return;
  const want = ['prospects.csv', 'nda.csv', 'views.csv', 'interest.csv', 'documents.csv', 'events.csv'];
  check('prospects, NDA assents, views, indications, documents and events are each a CSV', want.every((n) => D.names.indexOf(n) >= 0), D.names);
  const C = D.csv;
  check('prospects.csv: both prospects', (C['prospects.csv'] || []).length === 3);
  check('nda.csv: the three assents (one prospect agreed to both versions)', (C['nda.csv'] || []).length === 4, (C['nda.csv'] || []).length);
  check('views.csv: the three views', (C['views.csv'] || []).length === 4);
  const ints = (C['interest.csv'] || []).slice(1);
  check('interest.csv: the indication and its withdrawal', ints.length === 2 && ints[1][2] === 'withdrawn', ints);
  const hidden = R.docs.find((d) => d.hiddenAt);
  const drow = (C['documents.csv'] || []).find((x) => x[0] === hidden.id);
  check('documents.csv: the hidden document with its hidden time', !!drow && drow[7] === hidden.hiddenAt, drow);
  check(`events.csv: the ${R.events} events of the room's chain`, (C['events.csv'] || []).length === R.events + 1);
  check('nda/<version>.txt for both versions, with their text', R.versions.length === 2 && R.versions.every((v) => D.get(`nda/${v.version}.txt`) && D.get(`nda/${v.version}.txt`).toString('utf8') === v.text && sha(Buffer.from(v.text, 'utf8')) === v.version));
  check('documents/<id>-<file> for each document, hidden one included, with its SHA-256', R.docs.every((d) => D.get(`documents/${d.id}-${d.fileName}`) && sha(D.get(`documents/${d.id}-${d.fileName}`)) === d.sha256), D.names);
  const readme = (D.get('README.txt') || '').toString('utf8');
  const line = `Chain verified (${R.events} events).`;
  check(`README.txt says '${line}'`, readme.split('\r\n').indexOf(line) >= 0, readme.slice(0, 500));
  const mf = manifestOk(D);
  check('MANIFEST.sha256 matches every other entry', mf.ok, mf.why);
  const page = await viewText(fr);
  check('the page shows the chain line', page.indexOf(line) >= 0, page.slice(0, 600));
  const log = await lastLog(fr);
  check("the change log's last entry is 'Data room record exported'", log.action === 'Data room record exported', log);
  await T.quiet(check, A, fr);
  await A.context.close();
}

async function phonePart(check, S) {
  const { A, fr } = await start(check, S, 'phone');
  const X = await seedMessages(fr);
  const R = await seedRoom(fr);
  await T.go(fr, 'console-messages', '.msg');
  const btn = '[data-action="msg-record"]';
  check('phone: the Messages page has the button', (await fr.locator(btn).count()) === 1);
  if (await fr.locator(btn).count()) {
    await T.press(fr, btn);
    await fr.waitForSelector('#dlg[open] [data-action="msg-record-go"]', { timeout: 10000 });
    const go = fr.locator('#dlg [data-action="msg-record-go"]');
    await go.scrollIntoViewIfNeeded();
    const box = await fr.evaluate(() => {
      const d = document.getElementById('dlg');
      const g = d.querySelector('[data-action="msg-record-go"]').getBoundingClientRect();
      const r = d.getBoundingClientRect();
      return { inView: g.top >= 0 && g.bottom <= innerHeight && g.left >= 0 && g.right <= innerWidth, fits: r.width <= innerWidth, cancel: !!d.querySelector('[data-action="close-dialog"]') };
    });
    check("phone: the dialog's Download is reachable on screen, it fits the width and has a way out", box.inView && box.fits && box.cancel, box);
    const D = await download(A, fr, '#dlg [data-action="msg-record-go"]');
    check('phone: the message record downloads through the page', !!D && Array.isArray(D.names) && (D.csv['messages.csv'] || []).length === X.count + 1, D && D.err);
    await fr.waitForTimeout(300);
    const sx = await fr.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    check('phone: Messages has no horizontal page scroll', sx <= 0, sx);
    await T.wayOut(check, fr);
  }
  const r = await roomRecord(A, fr, R.id);
  check('phone: the data room record downloads through the page', !!r.D && Array.isArray(r.D.names) && r.D.names.indexOf('events.csv') >= 0, r.missing || (r.D && r.D.err));
  const sx = await fr.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  check('phone: the room has no horizontal page scroll', sx <= 0, sx);
  await T.wayOut(check, fr);
  await T.leak(check, fr);
  await T.quiet(check, A, fr);
  await A.context.close();
}

Lib.runParts(
  {
    messages: ({ check, S }) => messagesPart(check, S),
    scope: ({ check, S }) => scopePart(check, S),
    tamper: ({ check, S }) => tamperPart(check, S),
    room: ({ check, S }) => roomPart(check, S),
    phone: ({ check, S }) => phonePart(check, S)
  },
  { name: 'RECORD EXPORT', browser: true }
);
