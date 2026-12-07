// gate: browser
// last "SERVER FLOW: PASS (parts run: 6)"
// Messages on real devices (plan 14-09; MS-03 to MS-07, MS-09): the console's Messages page through the integration server
// and the investor's Messages page on their own phone, signed in to the portal through phase 15. Each served part starts
// the real server in this process (15-security/checks/lib15.js servedPortal: SERVE_PORTAL=1, a temporary store, a DATA_KEY
// made here, no mail host, so every notice stays in the server's outbox) serving the pages on one origin. The firm's Owner
// signs up through the server's own route and stores the Kestrel Bay sample's offerings and first six investors; the
// console is then used by a Staff person signed in with two-step (1280x800). Each investor's device is its own browser
// context at 390x844 with touch and no portal data, signed in on the firm's sign-in page. The 60-second ticks are driven by
// the page's own timers, with the check's clock (Playwright's page clock) advanced past them.
//   tracer     Staff sends 'Your statement is ready.' to KBC-1001 about their offering; the server's outbox holds one
//              message_notice without the text; the phone signs in and opens Messages: the message; the reply 'Thanks' with
//              a two-page PDF; the console, after its next tick, shows 'Read <date>' under its message, the reply with the
//              PDF (opened, pages drawn in the page, SHA-256 equal to the server's) and a Notifications entry; the phone,
//              after its next refresh, shows 'Read' under the reply; the phone's storage holds no message text
//   scope      KBC-1002 signed in on a third context sees none of KBC-1001's thread; no request names another investor
//   screening  the console's bank numbers: the server's sentence, nothing recorded anywhere; the investor's taxpayer
//              number warned, 'Send anyway' sends it and the console merges it
//   broadcast  a broadcast to one offering's holders through the server: each holder's own thread, one reply only in
//              that thread on the console, 'Read by 1 of <n>' after their read
//   roles      a Read-only person's console: no composer, the refusal sentence; a POST made anyway answers 403
//   noserver   the preview: zero requests, the toast '(simulated in this demo)', 'See the email' shows the rendered
//              message_notice; NS.emails's log holds one simulated entry; no message body in the toast, email or log
//   NODE_PATH=$(npm root -g) node server-flow.js [--only tracer,scope,screening,broadcast,roles,noserver]
// The last line is "SERVER FLOW: PASS (parts run: N)" or "SERVER FLOW: FAIL (parts run: N) - <parts>".
process.env.GATE_FRESH = '1'; // every part runs each time
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const Lib = require('../../06-onboarding-forms-w-9-and-w-8-collected-in-the-investor-onboa/checks/lib.js');
const { servedPortal, letters, ROOT } = require('../../15-security/checks/lib15.js');
const F = require('./fixtures/room-pdf.js');

const FIRM = 'Harbor Ridge Capital';
const OWNER = 'pat@harborridge.example';
const SUPPORT = 'ir@harborridge.example';
const NO_SERVER = 'Messages are kept in this browser only.';
const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 };
const OUT = path.join(Lib.OUT, 'server-flow');
fs.mkdirSync(OUT, { recursive: true });
Lib.describeShots([[/\.png$/, 'A Messages screen through the server (the file name names the screen).']]);

const L = require(path.join(ROOT, 'assets', 'vendor', 'pdfwrite', 'write.js'));
const hex = (b) => crypto.createHash('sha256').update(Buffer.from(b)).digest('hex');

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
    await page.screenshot({ path: path.join(Lib.OWNER_SHOTS || OUT, `server-flow-${name}.png`), fullPage: true });
  } catch (e) {
    /* a picture for the owner only */
  }
};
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
const outbox = (srv, wid) => srv.server.invitations.mailer.outbox({ workspace: wid });
/** The server's inbox records of the workspace (as stored; message text is sealed). */
const records = (srv, wid, type) => srv.server.store.list('inbox').filter((r) => r && r.workspace === wid && (!type || r.type === type));
async function press(page, sel) {
  await page.locator(sel).first().click();
  await page.waitForTimeout(150);
}
/** Advance the page's clock past one 60-second tick and let the work it starts finish. */
async function tick(page) {
  await page.clock.fastForward(61000);
  await page.waitForTimeout(1500);
}

/**
 * The firm: the Owner signs up and stores the Kestrel Bay sample's offerings and its first six investors (their emails made
 * unique to this run), the postal address and the support address. Then a person of the firm with a full session in `role`
 * (Staff unless asked). Resolves to { up, owner, staff, invs, offerings }.
 */
async function firm(S, srv, role) {
  const up = await srv.signUp(FIRM, OWNER, letters(16));
  const owner = await srv.fullSession(up.cookie);
  const A = await srv.open(S, owner);
  try {
    await A.page.goto(srv.base + '/#console');
    await until(A.page, (id) => !!(window.CVPortal && window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === id && document.querySelector('.cs-main')), up.workspace, 20000);
    const seeded = await A.page.evaluate(
      async ({ support }) => {
        const NS = window.CVPortal;
        const seed = NS.seedWorkspace(NS.TENANTS.find((t) => t.id === 'kestrel-bay'));
        const ws = NS.state.ws;
        ws.offerings = JSON.parse(JSON.stringify(seed.offerings));
        ws.tenant.postalAddress = '1 Harbor Way, Boston, MA 02110';
        ws.tenant.support = Object.assign({}, ws.tenant.support, { email: support });
        delete ws.invitationRules;
        for (let i = 0; i < 6; i++) ws.investors.push(JSON.parse(JSON.stringify(seed.investors[i])));
        await NS.session.save(ws, true);
        return {
          invs: ws.investors.map((i) => ({ id: i.id, title: i.title, contact: i.contact, email: i.email, offerings: i.positions.map((p) => p.offeringId) })),
          offerings: ws.offerings.map((o) => ({ id: o.id, name: o.name, shortName: o.shortName || o.name }))
        };
      },
      { support: SUPPORT }
    );
    for (let i = 0; i < 40; i++) {
      const got = srv.opened(up.workspace);
      if (got && (got.ws.investors || []).length >= 6) break;
      await new Promise((r) => setTimeout(r, 250));
    }
    const person = await srv.person(up.workspace, role || 'team');
    const staff = Object.assign({}, person, { cookie: await srv.fullSession(person.cookie) });
    return Object.assign({ up, owner, staff }, seeded);
  } finally {
    await A.context.close().catch(() => {});
  }
}

/** The inbox parts loaded and the console's Messages page registered. */
async function partsReady(page, view) {
  await until(page, () => !!(window.CVPortal && window.CVPortal.inbox && window.CVPortal.inbox.ready), null, 20000);
  await page.evaluate(() => window.CVPortal.inbox.ready);
  return until(page, (v) => !!window.CVPortal.views[v], view, 20000);
}
/** A console at 1280x800 on the Messages page, its clock under the check's control; captures attachment answers. */
async function consoleOn(S, srv, F0, cookie) {
  const A = await srv.open(S, cookie || F0.staff.cookie);
  await A.page.clock.install();
  A.files = [];
  A.page.on('response', async (r) => {
    if (/\/v1\/inbox\/attachments\//.test(r.url()) && r.status() === 200) {
      try {
        A.files.push({ url: r.url(), bytes: Buffer.from(await r.body()) });
      } catch (e) {
        /* not kept */
      }
    }
  });
  A.calls = [];
  A.page.on('request', (r) => r.url().startsWith(srv.base + '/v1/') && A.calls.push({ m: r.method(), p: r.url().replace(srv.base, ''), body: r.postData() || '' }));
  await A.page.goto(srv.base + '/#console-messages');
  const ok =
    (await until(A.page, (id) => !!(window.CVPortal && window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === id), F0.up.workspace, 20000)) &&
    (await partsReady(A.page, 'console-messages')) &&
    (await until(A.page, () => !!document.querySelector('#view .msg') && window.CVPortal.state.route === 'console-messages', null, 20000));
  return Object.assign(A, { ok });
}
/** An investor's sign-in in the server's people store (as POST /v1/invite/login makes one). */
async function investorPerson(srv, wid, inv) {
  const password = letters(16);
  await srv.server.signin.people.create({ workspace: wid, kind: 'investor', role: 'investor', investorId: inv.id, email: inv.email, name: inv.contact, password });
  return password;
}
/**
 * The investor's phone: a fresh context (390x844, touch, no portal data, no cookie), the firm's sign-in page, the
 * investor's password, then Messages. Records every /v1/ request the page makes.
 */
async function phoneOf(S, srv, wid, inv) {
  const password = await investorPerson(srv, wid, inv);
  const P = await srv.open(S, null, { context: PHONE });
  await P.page.clock.install();
  P.calls = [];
  P.page.on('request', (r) => r.url().startsWith(srv.base + '/v1/') && P.calls.push({ m: r.method(), p: r.url().replace(srv.base, ''), body: r.postData() || '' }));
  await P.page.goto(`${srv.base}/?tenant=${encodeURIComponent(wid)}#sign-in`);
  P.ok = await until(P.page, () => !!document.querySelector('form[data-form="sign-in"] #si-pass'), null, 20000);
  if (!P.ok) return P;
  await P.page.fill('#si-email', inv.email);
  await P.page.fill('#si-pass', password);
  await P.page.locator('form[data-form="sign-in"] button[type=submit]').tap();
  P.ok = await until(P.page, () => location.hash === '#overview' && !!document.querySelector('#view .hm-head h1'), null, 20000);
  if (!P.ok) return P;
  await partsReady(P.page, 'messages');
  await P.page.evaluate(() => (location.hash = 'messages'));
  P.ok = await until(P.page, () => window.CVPortal.state.route === 'messages' && !!document.querySelector('#view .msg'), null, 20000);
  await P.page.waitForTimeout(800);
  return P;
}
/** New message on the console: the investor searched and picked, About the offering, the body, Send. */
async function consoleSend(page, investorId, offeringId, body) {
  await press(page, '[data-action="msg-new"]');
  await page.fill('#msg-q', investorId);
  await page.waitForTimeout(150);
  await press(page, `[data-action="msg-pick"][data-id="${investorId}"]`);
  await page.selectOption('#msg-about', offeringId || '');
  await press(page, '[data-action="msg-start"]');
  await page.fill('#msg-body', body);
  await press(page, '[data-action="msg-send"]');
  await page.waitForTimeout(800);
}
const localMessages = (page) => page.evaluate(() => ((window.CVPortal.state.ws.inbox || {}).messages || []).map((m) => ({ id: m.id, serverId: m.serverId || '', from: m.from, body: m.body, readAt: m.readAt, notice: m.notice, threadId: m.threadId, broadcastId: m.broadcastId, attachments: m.attachments })));
const pdf2 = async () => Buffer.from(await F.memo(L, { pages: 2, label: 'Reply' }));

/* ---------- parts ---------- */
async function tracer({ check, S }) {
  const srv = await servedPortal();
  let A = null;
  let P = null;
  try {
    const F0 = await firm(S, srv);
    const inv = F0.invs.find((i) => i.id === 'KBC-1001');
    check('the firm stores the investor KBC-1001', !!inv, F0.invs.map((i) => i.id));
    if (!inv) return;
    const off = F0.offerings.find((o) => o.id === inv.offerings[0]);
    A = await consoleOn(S, srv, F0);
    const page = A.page;
    check("Staff's console opens the Messages page from the server", A.ok, await viewText(page));
    if (!A.ok) return;
    check('the page does not say messages are kept in this browser only', !(await viewText(page)).includes(NO_SERVER));
    await consoleSend(page, inv.id, off.id, 'Your statement is ready.');
    const sent = A.calls.filter((c) => c.m === 'POST' && c.p === '/v1/inbox/messages');
    check('the console sent the message through POST /v1/inbox/messages', sent.length === 1, A.calls.map((c) => `${c.m} ${c.p}`));
    const mine = (await localMessages(page)).filter((m) => m.from === 'firm');
    check("the workspace records the message once, with the server's id", mine.length === 1 && /^ixm_/.test(mine[0].serverId) && mine[0].body === 'Your statement is ready.', mine);
    const srvMsgs = records(srv, F0.up.workspace, 'message');
    check('the server holds the message', srvMsgs.length === 1 && srvMsgs[0].from === 'firm' && (!mine[0] || srvMsgs[0].id === mine[0].serverId), srvMsgs.map((m) => m.id));
    const mail = outbox(srv, F0.up.workspace).filter((m) => m.kind === 'message_notice');
    check('the outbox holds one message_notice to the investor', mail.length === 1 && mail[0].to === inv.email, mail.map((m) => [m.kind, m.to]));
    const mailText = mail.length ? `${mail[0].subject}\n${mail[0].text}\n${mail[0].html}` : '';
    check('the notice does not hold the message text', !!mailText && !mailText.includes('Your statement is ready'), mailText.slice(0, 160));
    const row = await viewText(page);
    check("the console's message shows the server's notice status", /Email notice/i.test(row) && /outbox/i.test(row), row.slice(0, 400));
    await shot(page, 'console-sent');

    P = await phoneOf(S, srv, F0.up.workspace, inv);
    const ph = P.page;
    check("the investor's phone signs in and opens Messages", P.ok, await viewText(ph));
    if (!P.ok) return;
    check('the phone read its messages from GET /v1/my-inbox', P.calls.some((c) => c.m === 'GET' && c.p === '/v1/my-inbox'), P.calls.map((c) => `${c.m} ${c.p}`));
    check('the phone shows no no-server line', !(await viewText(ph)).includes(NO_SERVER));
    const rowOn = await until(ph, () => !!document.querySelector('[data-action="msg-open"]'), null, 10000);
    check("the phone lists the firm's conversation", rowOn, await viewText(ph));
    if (!rowOn) return;
    await ph.locator('[data-action="msg-open"]').first().tap();
    const shown = await until(ph, () => /Your statement is ready\./.test((document.querySelector('.msg-thread') || {}).innerText || ''), null, 10000);
    check('the phone shows the message', shown, await viewText(ph));
    await shot(ph, 'phone-message');
    await ph.waitForTimeout(800);
    check('opening it posted POST /v1/my-inbox/read', P.calls.some((c) => c.m === 'POST' && c.p === '/v1/my-inbox/read'), P.calls.map((c) => `${c.m} ${c.p}`));
    const bytes = await pdf2();
    await ph.fill('#msg-body', 'Thanks');
    await ph.locator('#msg-files').setInputFiles({ name: 'Signed form.pdf', mimeType: 'application/pdf', buffer: bytes });
    await ph.waitForTimeout(400);
    await ph.locator('[data-action="msg-send"]').tap();
    const replied = await until(ph, () => Array.from(document.querySelectorAll('.msg-item.is-mine')).some((n) => /Thanks/.test(n.innerText)), null, 15000);
    check('the reply with the PDF is sent and shown on the phone', replied && P.calls.some((c) => c.m === 'POST' && c.p === '/v1/my-inbox/messages'), await viewText(ph));
    await shot(ph, 'phone-replied');

    // The console after its next tick (the page's own 60-second timer).
    await tick(page);
    const merged = await until(page, () => Array.from(document.querySelectorAll('.msg-item[data-from="party"]')).some((n) => /Thanks/.test(n.innerText)), null, 15000);
    check("after its next tick the console shows the investor's reply", merged, await viewText(page));
    check('the tick asked GET /v1/inbox/updates', A.calls.some((c) => c.m === 'GET' && /^\/v1\/inbox\/updates\?since=\d+/.test(c.p)));
    const readLine = await page.evaluate(() => {
      const n = Array.from(document.querySelectorAll('.msg-item.is-mine')).find((x) => /Your statement is ready/.test(x.innerText));
      return n ? ((n.querySelector('.msg-read') || {}).textContent || '').trim() : '';
    });
    check("'Read <date, time>' shows under the console's message", /^Read \w+ \d{1,2}, \d{4}/.test(readLine), readLine);
    const loc = await localMessages(page);
    const reply = loc.find((m) => m.from === 'party');
    check('the reply is recorded once with its serverId and the PDF', loc.filter((m) => m.from === 'party').length === 1 && !!reply && /^ixm_/.test(reply.serverId) && reply.attachments.length === 1 && reply.attachments[0].sha256 === hex(bytes), reply);
    const notes = await page.evaluate(() => (window.CVPortal.state.ws.notifications || []).map((n) => n.title));
    check('a Notifications entry says the investor sent a message', notes.some((t) => /sent a message/.test(t)), notes);
    const saved = srv.opened(F0.up.workspace);
    check("the merge is saved to the server's workspace", !!saved && ((saved.ws.inbox || {}).messages || []).some((m) => m.from === 'party' && m.serverId === (reply && reply.serverId)));
    await page.locator('.msg-item[data-from="party"] [data-action="msg-file"]').first().click();
    const drawn = await until(page, () => document.querySelectorAll('#dlg .doc-page').length === 2, null, 30000);
    check("the reply's PDF opens with its two pages drawn in the page", drawn && !(await page.locator('#dlg iframe, #dlg embed, #dlg object').count()), await viewText(page));
    const got = A.files[0];
    const srvAtt = (records(srv, F0.up.workspace, 'message').find((m) => m.from === 'party') || { attachments: [] }).attachments[0];
    check("the file the console fetched has the server's SHA-256", !!got && !!srvAtt && hex(got.bytes) === srvAtt.sha256 && srvAtt.sha256 === hex(bytes), [got && hex(got.bytes), srvAtt && srvAtt.sha256]);
    await shot(page, 'console-merged');
    await page.evaluate(() => {
      const d = document.getElementById('dlg');
      if (d && d.open) d.close();
    });

    // The phone after its next refresh: 'Read' under the reply.
    await tick(ph);
    const phRead = await until(ph, () => Array.from(document.querySelectorAll('.msg-item.is-mine')).some((n) => /Thanks/.test(n.innerText) && /^Read$/.test(((n.querySelector('.msg-read') || {}).textContent || '').trim())), null, 15000);
    check("after its next refresh the phone shows 'Read' under the reply", phRead, await viewText(ph));
    await shot(ph, 'phone-read');
    const kept = await storageOf(ph);
    const leak = kept.filter((x) => /Your statement is ready|Thanks/.test(x));
    check("the phone's browser storage holds no message text", leak.length === 0, leak.map((x) => x.slice(0, 80)));
    check('no request left this machine', !A.net.external.length && !P.net.external.length, A.net.external.concat(P.net.external).slice(0, 5));
    check('no page error', !A.errors.length && !P.errors.length, A.errors.concat(P.errors).slice(0, 5));
  } finally {
    if (P) await P.context.close().catch(() => {});
    if (A) await A.context.close().catch(() => {});
    await srv.close();
  }
}

/** The message's row on a phone opened and its thread shown. */
async function openOnPhone(ph, text) {
  const row = await until(ph, () => !!document.querySelector('[data-action="msg-open"]'), null, 10000);
  if (!row) return false;
  await ph.locator('[data-action="msg-open"]').first().tap();
  return until(ph, (t) => ((document.querySelector('.msg-thread') || {}).innerText || '').includes(t), text, 10000);
}
const BANK = 'Bank and taxpayer numbers are not sent in messages. Payment instructions are on the capital call.';
const WARN = 'Do not send taxpayer or bank numbers in a message; your Account page is the place for them.';
const READ_ONLY = 'Your role can look at this but not change it.';

async function scope({ check, S }) {
  const srv = await servedPortal();
  let A = null;
  let P1 = null;
  let P2 = null;
  try {
    const F0 = await firm(S, srv);
    const one = F0.invs.find((i) => i.id === 'KBC-1001');
    const two = F0.invs.find((i) => i.id === 'KBC-1002');
    A = await consoleOn(S, srv, F0);
    check("Staff's console opens the Messages page from the server", A.ok);
    if (!A.ok) return;
    await consoleSend(A.page, one.id, one.offerings[0], 'Private for one.');
    P1 = await phoneOf(S, srv, F0.up.workspace, one);
    check('KBC-1001 sees their message', P1.ok && (await openOnPhone(P1.page, 'Private for one.')));
    const tid = await P1.page.evaluate(() => (window.CVPortal.state.ui.msg || {}).threadId || '');
    P2 = await phoneOf(S, srv, F0.up.workspace, two);
    const ph = P2.page;
    check('KBC-1002 signs in on a third device and opens Messages', P2.ok, await viewText(ph));
    if (!P2.ok) return;
    const text = await viewText(ph);
    check("KBC-1002 sees none of KBC-1001's thread", !text.includes('Private for one.') && !(await ph.locator('[data-action="msg-open"]').count()), text.slice(0, 300));
    const html = await ph.evaluate(() => document.documentElement.outerHTML);
    check("KBC-1002's page names neither KBC-1001 nor their account", !html.includes(one.id) && !html.includes(one.title));
    const named = P2.calls.filter((c) => c.p.includes(one.id) || c.body.includes(one.id));
    check("no request of KBC-1002's page carries another investor's id", named.length === 0, named);
    const r = await ph.evaluate((id) => window.CVPortal.session.api('POST', '/v1/my-inbox/read', { threadId: id }).then(() => 200, (e) => e.status), tid);
    check("KBC-1001's thread id read from KBC-1002's page answers 404", r === 404, r);
    check('no page error', !A.errors.length && !P1.errors.length && !P2.errors.length, A.errors.concat(P1.errors, P2.errors).slice(0, 5));
  } finally {
    for (const x of [P2, P1, A]) if (x) await x.context.close().catch(() => {});
    await srv.close();
  }
}

async function screening({ check, S }) {
  const srv = await servedPortal();
  let A = null;
  let P = null;
  try {
    const F0 = await firm(S, srv);
    const one = F0.invs.find((i) => i.id === 'KBC-1001');
    A = await consoleOn(S, srv, F0);
    const page = A.page;
    check("Staff's console opens the Messages page from the server", A.ok);
    if (!A.ok) return;
    const v0 = srv.opened(F0.up.workspace).version;
    await consoleSend(page, one.id, one.offerings[0], 'Our bank changed: routing 190000017 account 99001234567');
    const err = await page.evaluate(() => ((document.querySelector('.msg-error') || {}).textContent || '').trim());
    check("the console shows the server's sentence", err === BANK, err);
    const post = A.calls.filter((c) => c.m === 'POST' && c.p === '/v1/inbox/messages');
    check('the server was asked (POST /v1/inbox/messages) and refused it', post.length === 1, A.calls.map((c) => `${c.m} ${c.p}`));
    check('nothing is recorded in the workspace', (await localMessages(page)).length === 0);
    check('nothing is stored on the server', records(srv, F0.up.workspace, 'message').length === 0);
    await page.waitForTimeout(600);
    const v1 = srv.opened(F0.up.workspace);
    check("the server's workspace holds no message", !((v1.ws.inbox || {}).messages || []).length, v1.version - v0);
    P = await phoneOf(S, srv, F0.up.workspace, one);
    const ph = P.page;
    check('the investor opens Messages on their phone', P.ok);
    if (!P.ok) return;
    await ph.locator('[data-action="msg-new"]').tap();
    await ph.waitForSelector('#msg-about', { timeout: 10000 });
    await ph.selectOption('#msg-about', '');
    await ph.locator('[data-action="msg-start"]').tap();
    await ph.waitForSelector('#msg-body', { timeout: 10000 });
    await ph.fill('#msg-body', 'My taxpayer number is 000-12-3456.');
    await ph.locator('[data-action="msg-send"]').tap();
    const warned = await until(ph, (w) => ((document.querySelector('.msg-warn') || {}).innerText || '').includes(w), WARN, 10000);
    check("the investor's taxpayer number is warned with 'Send anyway'", warned && (await ph.locator('[data-action="msg-anyway"]').count()) === 1, await viewText(ph));
    check('the warning came from the server (POST /v1/my-inbox/messages)', P.calls.some((c) => c.m === 'POST' && c.p === '/v1/my-inbox/messages'));
    check('nothing is stored before Send anyway', records(srv, F0.up.workspace, 'message').length === 0);
    await shot(ph, 'phone-warned');
    await ph.locator('[data-action="msg-anyway"]').tap();
    const sent = await until(ph, () => Array.from(document.querySelectorAll('.msg-item.is-mine')).some((n) => /000-12-3456/.test(n.innerText)), null, 15000);
    const last = P.calls.filter((c) => c.m === 'POST' && c.p === '/v1/my-inbox/messages').pop();
    check("'Send anyway' sends the same message with anyway true", sent && !!last && JSON.parse(last.body).anyway === true, last && last.body.slice(0, 120));
    await tick(page);
    const merged = (await localMessages(page)).filter((m) => m.from === 'party');
    check('the console merges it', merged.length === 1 && merged[0].body === 'My taxpayer number is 000-12-3456.', merged);
    check('no page error', !A.errors.length && !P.errors.length, A.errors.concat(P.errors).slice(0, 5));
  } finally {
    for (const x of [P, A]) if (x) await x.context.close().catch(() => {});
    await srv.close();
  }
}

async function broadcast({ check, S }) {
  const srv = await servedPortal();
  let A = null;
  let P1 = null;
  let P2 = null;
  try {
    const F0 = await firm(S, srv);
    const off = F0.offerings.find((o) => o.id === 'kb-harlow');
    const holders = F0.invs.filter((i) => i.offerings.indexOf(off.id) >= 0);
    const one = holders[0];
    const two = holders[1];
    A = await consoleOn(S, srv, F0);
    const page = A.page;
    check("Staff's console opens the Messages page from the server", A.ok);
    if (!A.ok) return;
    await press(page, '[data-action="msg-broadcast"]');
    await page.selectOption('#msg-aud', `offering:${off.id}`);
    await page.waitForTimeout(150);
    await page.fill('#msg-body', 'The annual meeting is on 10 March.');
    await press(page, '[data-action="msg-review"]');
    await press(page, '[data-action="msg-bc-send"]');
    await page.waitForTimeout(800);
    const post = A.calls.filter((c) => c.m === 'POST' && c.p === '/v1/inbox/messages');
    const asked = post.length ? JSON.parse(post[0].body).recipients.map((r) => r.party.id).sort() : [];
    check(`the broadcast went through the server to the ${holders.length} holders of ${off.shortName}`, post.length === 1 && asked.join() === holders.map((i) => i.id).sort().join(), asked);
    const srvMsgs = records(srv, F0.up.workspace, 'message');
    check('the server stored one message per holder with one broadcast id', srvMsgs.length === holders.length && new Set(srvMsgs.map((m) => m.broadcastId)).size === 1 && !!srvMsgs[0].broadcastId, srvMsgs.length);
    const loc = await localMessages(page);
    check("the workspace records each with the server's id and one broadcast id", loc.length === holders.length && loc.every((m) => /^ixm_/.test(m.serverId)) && new Set(loc.map((m) => m.broadcastId)).size === 1, loc.map((m) => m.serverId));
    P1 = await phoneOf(S, srv, F0.up.workspace, one);
    P2 = await phoneOf(S, srv, F0.up.workspace, two);
    for (const [P, inv] of [[P1, one], [P2, two]]) {
      const own = await P.page.evaluate(() => Array.from(document.querySelectorAll('[data-action="msg-open"]')).length);
      check(`${inv.id}'s phone lists the broadcast in their own conversation`, P.ok && own === 1, own);
    }
    const shown = await openOnPhone(P2.page, 'The annual meeting is on 10 March.');
    check(`${two.id} opens it`, shown);
    await P2.page.fill('#msg-body', 'Count me in.');
    await P2.page.locator('[data-action="msg-send"]').tap();
    await until(P2.page, () => Array.from(document.querySelectorAll('.msg-item.is-mine')).some((n) => /Count me in/.test(n.innerText)), null, 15000);
    await P2.page.waitForTimeout(500);
    await press(page, '[data-action="msg-back"]');
    await tick(page);
    const after = await localMessages(page);
    const reply = after.filter((m) => m.from === 'party');
    const t2 = await page.evaluate((id) => (window.CVPortal.state.ws.inbox.threads.find((t) => t.party.id === id && t.offeringId === 'kb-harlow') || {}).id, two.id);
    check(`the reply reaches only ${two.id}'s thread on the console`, reply.length === 1 && reply[0].threadId === t2, reply.map((m) => [m.threadId, m.body]));
    const row = await page.evaluate(() => ((document.querySelector('[data-action="msg-open-bc"]') || {}).innerText || '').replace(/\s+/g, ' '));
    check(`the console's list says 'Read by 1 of ${holders.length}'`, row.includes(`Read by 1 of ${holders.length}`), row);
    await shot(page, 'console-broadcast');
    check('no page error', !A.errors.length && !P1.errors.length && !P2.errors.length, A.errors.concat(P1.errors, P2.errors).slice(0, 5));
  } finally {
    for (const x of [P2, P1, A]) if (x) await x.context.close().catch(() => {});
    await srv.close();
  }
}

async function roles({ check, S }) {
  const srv = await servedPortal();
  let A = null;
  let R = null;
  try {
    const F0 = await firm(S, srv);
    const one = F0.invs.find((i) => i.id === 'KBC-1001');
    A = await consoleOn(S, srv, F0);
    check("Staff's console opens the Messages page from the server", A.ok);
    if (!A.ok) return;
    await consoleSend(A.page, one.id, one.offerings[0], 'Your statement is ready.');
    await A.page.waitForTimeout(800);
    const ro = await srv.person(F0.up.workspace, 'readonly');
    const cookie = await srv.fullSession(ro.cookie);
    R = await consoleOn(S, srv, F0, cookie);
    const page = R.page;
    check("the Read-only person's console opens the Messages page", R.ok, await viewText(page));
    if (!R.ok) return;
    check('no New message or New broadcast for Read-only', !(await page.locator('[data-action="msg-new"], [data-action="msg-broadcast"]').count()));
    await press(page, '[data-action="msg-open"]');
    await page.waitForSelector('.msg-thread', { timeout: 10000 });
    const text = await viewText(page);
    check(`the thread shows no composer and the sentence '${READ_ONLY}'`, !(await page.locator('#msg-body, [data-action="msg-send"], [data-action="msg-correct"]').count()) && text.includes(READ_ONLY), text.slice(-300));
    await shot(page, 'console-readonly');
    const v0 = srv.opened(F0.up.workspace);
    const n0 = records(srv, F0.up.workspace, 'message').length;
    const r = await page.evaluate((inv) => window.CVPortal.session.api('POST', '/v1/inbox/messages', { author: 'Read Only', body: 'Sent anyway.', recipients: [{ party: { kind: 'investor', id: inv.id }, name: inv.title, email: inv.email, offeringId: '' }] }).then(() => 201, (e) => e.status), one);
    check('a POST made from that page anyway answers 403', r === 403, r);
    await page.waitForTimeout(500);
    const v1 = srv.opened(F0.up.workspace);
    check('nothing is recorded on the server or in the workspace', records(srv, F0.up.workspace, 'message').length === n0 && v1.version === v0.version && (await localMessages(page)).length === 1, [n0, v0.version, v1.version]);
    check('no page error', !A.errors.length && !R.errors.length, A.errors.concat(R.errors).slice(0, 5));
  } finally {
    for (const x of [R, A]) if (x) await x.context.close().catch(() => {});
    await srv.close();
  }
}

async function noserver({ check, S }) {
  const T = require('./lib14.js');
  const { A, fr } = await T.framed(S, 'desktop');
  try {
    await T.proveRefused(check, A, fr);
    await T.sample(fr, { role: 'admin' });
    await fr.waitForFunction(() => !!(window.CVPortal.inbox && window.CVPortal.inbox.ready), null, { timeout: 20000 });
    await fr.evaluate(() => window.CVPortal.inbox.ready);
    const inv = await T.ws(
      fr,
      (w) => {
        w.mailLog = [];
        const i = w.investors.find((x) => x.positions.length && x.email);
        return { id: i.id, offeringId: i.positions[0].offeringId, contact: i.contact, email: i.email };
      },
      null
    );
    const firmName = await fr.evaluate(() => window.CVPortal.state.ws.tenant.name);
    await T.go(fr, 'console-messages', '.msg');
    await consoleSend(fr, inv.id, inv.offeringId, 'Your statement is ready.');
    const toasts = await fr.evaluate(() => Array.from(document.querySelectorAll('#toasts .toast')).map((n) => n.textContent.trim()));
    check("the toast reads 'Email to 1 investor that a message is waiting (simulated in this demo).'", toasts.includes('Email to 1 investor that a message is waiting (simulated in this demo).'), toasts);
    const see = fr.locator('[data-action="msg-see-mail"]');
    check("'See the email' is offered", (await see.count()) === 1 && (await see.innerText()).trim() === 'See the email');
    let shown = '';
    if (await see.count()) {
      await see.click();
      const open = await until(fr, () => !!document.getElementById('dlg').open, null, 8000);
      shown = open ? await fr.evaluate(() => document.getElementById('dlg').innerText.replace(/\s+/g, ' ')) : '';
      check(`the rendered message_notice is shown, subject '${firmName}: you have a new message', marked simulated`, open && shown.includes(`${firmName}: you have a new message`) && shown.includes('(simulated in this demo)') && !!(await fr.locator('#dlg .eml-frame').count()), shown.slice(0, 240));
      const scrolls = await fr.evaluate(() => {
        const b = document.querySelector('#dlg .dlg-body');
        return !!b && ['auto', 'scroll'].indexOf(getComputedStyle(b).overflowY) >= 0;
      });
      check('the email dialog scrolls', scrolls);
      await fr.evaluate(() => document.getElementById('dlg').close());
    }
    const log = await fr.evaluate(() => (window.CVPortal.state.ws.mailLog || []).map((e) => ({ kind: e.kind, status: e.status, investorId: e.investorId, to: e.to, text: e.text, subject: e.subject })));
    check("NS.emails's log holds one entry, kind message_notice, status simulated, for that investor", log.length === 1 && log[0].kind === 'message_notice' && log[0].status === 'simulated' && log[0].investorId === inv.id, log.map((e) => [e.kind, e.status, e.investorId]));
    const body = /Your statement is ready/;
    check('neither the toast, the email nor the log entry holds the message body', !toasts.some((x) => body.test(x)) && !body.test(shown) && !log.some((e) => body.test(`${e.subject}\n${e.text}`)));
    const m = await fr.evaluate(() => window.CVPortal.state.ws.inbox.messages.slice(-1)[0]);
    check("the message's notice is simulated", m && m.notice && m.notice.status === 'simulated' && !m.serverId, m && m.notice);
    await T.quiet(check, A, fr);
  } finally {
    await A.context.close().catch(() => {});
  }
}

Lib.runParts({ tracer, scope, screening, broadcast, roles, noserver }, { name: 'SERVER FLOW', unit: 'parts', flag: '--only', browser: true });
