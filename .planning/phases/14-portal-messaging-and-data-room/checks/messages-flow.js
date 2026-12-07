// gate: browser
// last "MESSAGES FLOW: PASS (parts run: 7)"
// The Messages pages of the self-serve edition (plan 14-04, D-01, MS-05): the console's Messages page under Operate and the
// investor's Messages page in the portal, inside a sandboxed frame whose policy refuses every connection (lib10), with
// the Kestrel Bay sample and no server.
//   send-reply  1280x800 and 390x844 with touch: the firm's New message to the first activated investor about one of
//               their offerings; that investor's portal (View portal) shows Messages with the count 1, opens it, the
//               count goes, replies; the console's Messages has the count 1, Notifications has '<investor> sent a
//               message', the thread shows 'Read <date>' under the firm's message and the reply; the chain verifies;
//               the no-server line on both pages; no request made. Notices: the first message's toast says
//               '(simulated in this demo)' and its notice is simulated; a second message to the same unread thread within
//               the hour gives no toast and no notice
//   broadcast   New broadcast to one offering's investors: Review says 'Send to <n> investors'; the list shows it once
//               'Read by 0 of <n>'; the second holder replies in the portal; 'Read by 1 of <n>' and the reply only in that
//               holder's thread; the first holder's page has no trace of it; the Notices page is unchanged
//   attach      a two-page PDF and a PNG from the firm: name and size; the investor's PDF drawn as pages in the page (no
//               iframe, embed or object), the PNG in a dialog; 10 MB + 1 byte refused; the investor's XLSX refused; the
//               firm's XLSX sent and offered as a download; the stored bytes give the recorded SHA-256; '<b>' in a file
//               name and a body makes no element
//   screen      the firm's bank numbers refused with C-11's sentence and nothing added; the investor's taxpayer number
//               warned with 'Send anyway', which sends it
//   correct     'Correct' sends a 'Correction:' shown under the original, which is unchanged; no Edit or Delete anywhere;
//               with 'Email me when a message arrives' unticked a new message's notice is off
//   NODE_PATH=$(npm root -g) node messages-flow.js [--only part1,part2]
// The last line is "MESSAGES FLOW: PASS (parts run: N)" or "MESSAGES FLOW: FAIL (parts run: N) - <parts>".
const T = require('./lib14.js');
const Lib = T.Lib;

const fs = require('fs');
const path = require('path');
const NO_SERVER = 'Messages are kept in this browser only. With your server connected they are kept there and reach investors on their own devices.';

/** The page drawn and settled after the inbox's parts have loaded. */
async function ready(fr) {
  await fr.waitForFunction(() => !!(window.CVPortal.inbox && window.CVPortal.inbox.ready), null, { timeout: 20000 });
  await fr.evaluate(() => window.CVPortal.inbox.ready);
  await fr.evaluate(() => window.CVPortal.app.render());
  await fr.waitForTimeout(200);
}

/** The first activated investor holding a position, with that position's offering. */
function firstHolder(fr) {
  return fr.evaluate(() => {
    const w = window.CVPortal.state.ws;
    const inv = w.investors.find((i) => i.onboarding && i.onboarding.status === 'complete' && i.positions.length);
    const off = w.offerings.find((o) => o.id === inv.positions[0].offeringId);
    return { id: inv.id, title: inv.title, offeringId: off.id, offering: off.shortName || off.name };
  });
}

/** The portal's Messages entry pressed (the menu opened first on a phone). */
async function portalMessages(fr) {
  const link = fr.locator('.pt-nav a[href="#messages"]');
  if (!(await link.isVisible().catch(() => false)) && (await fr.locator('[data-action=nav-toggle]').count())) await T.press(fr, '[data-action=nav-toggle]');
  await T.press(fr, '.pt-nav a[href="#messages"]');
  await fr.waitForSelector('.msg', { timeout: 20000 });
  await fr.waitForTimeout(300);
}

/** The firm writes `body` to `who` about `offeringId` from the console's Messages page with New message. */
async function newMessage(fr, who, offeringId, body) {
  await T.press(fr, '[data-action="msg-new"]');
  await fr.waitForSelector('#msg-q', { timeout: 10000 });
  await fr.fill('#msg-q', who.title);
  await fr.waitForTimeout(200);
  await T.press(fr, `[data-action="msg-pick"][data-id="${who.id}"]`);
  await fr.waitForSelector('#msg-about', { timeout: 10000 });
  await fr.selectOption('#msg-about', offeringId);
  await T.press(fr, '[data-action="msg-start"]');
  await fr.waitForSelector('#msg-body', { timeout: 10000 });
  await fr.fill('#msg-body', body);
  await T.press(fr, '[data-action="msg-send"]');
  await fr.waitForTimeout(400);
}
/** The toasts on screen now. */
const toasts = (fr) => fr.evaluate(() => Array.from(document.querySelectorAll('#toasts .toast')).map((t) => t.textContent));
/** Write and send in the open thread. */
async function sendHere(fr, body) {
  await fr.fill('#msg-body', body);
  await T.press(fr, '[data-action="msg-send"]');
  await fr.waitForTimeout(400);
}
const lastMessage = (fr) => fr.evaluate(() => {
  const l = window.CVPortal.state.ws.inbox.messages;
  return JSON.parse(JSON.stringify(l[l.length - 1] || null));
});

async function sendReply(check, S, size) {
  const tag = `${size}:`;
  const { A, fr } = await T.framed(S, size);
  await T.proveRefused(check, A, fr);
  await T.sample(fr, { role: 'admin' });
  await ready(fr);
  await T.go(fr, 'console', '.cs-nav');
  const entry = '.cs-nav-group[aria-label="Operate"] a[href="#console-messages"]';
  check(`${tag} the console menu shows Messages under Operate`, (await fr.locator(entry).count()) === 1);
  if (!(await fr.locator(entry).count())) throw new Error('no Messages entry in the console menu');
  await T.press(fr, entry);
  await fr.waitForSelector('.msg', { timeout: 20000 });
  check(`${tag} the console's Messages page shows the no-server line`, (await fr.evaluate(() => document.getElementById('view').innerText)).indexOf(NO_SERVER) >= 0);
  const who = await firstHolder(fr);
  await newMessage(fr, who, who.offeringId, 'Hello from the firm');
  const thread = await T.text(fr, '.msg-thread');
  check(`${tag} the open thread shows the firm's message`, /Hello from the firm/.test(thread), thread.slice(0, 300));
  check(`${tag} the chain holds one message`, (await fr.evaluate(() => window.CVPortal.state.ws.inbox.messages.length)) === 1);
  const t1 = await toasts(fr);
  const m1 = await lastMessage(fr);
  check(`${tag} the toast says the email is simulated in this demo`, t1.some((x) => /\(simulated in this demo\)/.test(x)), t1);
  check(`${tag} the message's notice is simulated`, !!(m1 && m1.notice && m1.notice.status === 'simulated'), m1 && m1.notice);
  await fr.waitForFunction(() => !document.querySelector('#toasts .toast'), null, { timeout: 8000 }).catch(() => {});
  await sendHere(fr, 'A second note');
  const t2 = await toasts(fr);
  const m2 = await lastMessage(fr);
  check(`${tag} a second message to the unread thread within the hour gives no toast`, !t2.some((x) => /simulated/.test(x)), t2);
  check(`${tag} and no notice`, !!m2 && m2.body === 'A second note' && !m2.notice, m2 && m2.notice);

  await T.asInvestor(fr, who.id);
  const link = await fr.evaluate(() => {
    const a = document.querySelector('.pt-nav a[href="#messages"]');
    return a ? a.innerHTML : '';
  });
  check(`${tag} the portal menu shows Messages with the count 2`, /Messages/.test(link) && /class="cs-nav-count"[^>]*>2</.test(link), link);
  await portalMessages(fr);
  check(`${tag} the investor's Messages page shows the no-server line`, (await fr.evaluate(() => document.getElementById('view').innerText)).indexOf(NO_SERVER) >= 0);
  await T.press(fr, '[data-action="msg-open"]');
  await fr.waitForSelector('.msg-thread', { timeout: 10000 });
  await fr.waitForTimeout(300);
  const seen = await T.text(fr, '.msg-thread');
  check(`${tag} the investor sees the firm's message`, /Hello from the firm/.test(seen), seen.slice(0, 300));
  const after = await fr.evaluate(() => {
    const a = document.querySelector('.pt-nav a[href="#messages"]');
    return a ? a.innerHTML : '';
  });
  check(`${tag} the count goes once the investor opened the thread`, after && !/cs-nav-count/.test(after), after);
  await fr.fill('#msg-body', 'Thank you');
  await T.press(fr, '[data-action="msg-send"]');
  await fr.waitForTimeout(400);
  const mine = await T.text(fr, '.msg-thread');
  check(`${tag} the investor's reply is in the thread`, /Thank you/.test(mine), mine.slice(0, 300));

  await T.go(fr, 'console-notifications', '.cs-main');
  const ntf = await fr.evaluate(() => document.getElementById('view').innerText);
  check(`${tag} Notifications has '<investor> sent a message'`, ntf.indexOf(`${who.title} sent a message`) >= 0);
  const bell = await fr.evaluate(() => {
    const b = document.querySelector('.cs-bell-n');
    return b && !b.hidden ? b.textContent : '';
  });
  check(`${tag} the bell counts the message`, Number(bell) >= 1, bell);
  const menu = await fr.evaluate(() => {
    const a = document.querySelector('.cs-nav a[href="#console-messages"]');
    return a ? a.innerHTML : '';
  });
  check(`${tag} the console's Messages has the count 1`, /class="cs-nav-count"[^>]*>1</.test(menu), menu);
  await T.press(fr, '.cs-nav a[href="#console-messages"]');
  await fr.waitForSelector('[data-action="msg-open"]', { timeout: 10000 });
  await T.press(fr, '[data-action="msg-open"]');
  await fr.waitForSelector('.msg-thread', { timeout: 10000 });
  await fr.waitForTimeout(300);
  const firm = await fr.evaluate(() =>
    Array.from(document.querySelectorAll('.msg-thread .msg-item')).map((el) => ({ from: el.getAttribute('data-from'), text: el.innerText }))
  );
  const first = firm.find((m) => m.from === 'firm') || { text: '' };
  check(`${tag} 'Read <date, time>' under the firm's message`, /Read [A-Z][a-z]+ \d{1,2}, \d{4}/.test(first.text), first.text);
  check(`${tag} the reply is in the console's thread`, firm.some((m) => m.from === 'party' && /Thank you/.test(m.text)), firm.map((m) => m.text.slice(0, 80)));
  const left = await fr.evaluate(() => {
    const a = document.querySelector('.cs-nav a[href="#console-messages"]');
    return a ? a.innerHTML : '';
  });
  check(`${tag} the console's count goes once the firm opened the thread`, !/cs-nav-count/.test(left), left);
  const v = await fr.evaluate(() => window.CVPortal.inbox.verify(window.CVPortal.state.ws));
  check(`${tag} NS.inbox.verify(ws) is ok`, v.ok && v.count === 3, v);
  await T.wayOut(check, fr);
  await T.leak(check, fr);
  await T.quiet(check, A, fr);
  await A.context.close();
}

/* ---------- Task 2's parts (desktop, 1280x800) ---------- */
const BANK = 'Bank and taxpayer numbers are not sent in messages. Payment instructions are on the capital call.';
const WARN = 'Do not send taxpayer or bank numbers in a message; your Account page is the place for them.';

/** The console's Messages page of the sample, in the frame with every connection refused. */
async function consoleStart(check, S, size) {
  const { A, fr } = await T.framed(S, size || 'desktop');
  await T.proveRefused(check, A, fr);
  await T.sample(fr, { role: 'admin' });
  await ready(fr);
  await T.go(fr, 'console-messages', '.msg');
  return { A, fr };
}
/** The offering with the most activated holders, and those holders in the order NS.ops.recipientsOf gives them. */
function bestOffering(fr) {
  return fr.evaluate(() => {
    const NS = window.CVPortal;
    const w = NS.state.ws;
    let best = null;
    w.offerings.forEach((o) => {
      const to = NS.ops.recipientsOf(w, { audience: 'all', offeringId: o.id, investors: [] });
      if (!best || to.length > best.holders.length) best = { id: o.id, name: o.name, holders: to.map((i) => ({ id: i.id, title: i.title })) };
    });
    return best;
  });
}
const backToConsole = (fr) => T.go(fr, 'console-messages', '.msg');
/** Opens the investor's thread about offeringId on the portal's Messages page. */
async function openPortalThread(fr, investorId, offeringId) {
  await portalMessages(fr);
  const id = await fr.evaluate(({ investorId, offeringId }) => {
    const t = window.CVPortal.state.ws.inbox.threads.find((x) => x.party.id === investorId && x.offeringId === offeringId);
    return t ? t.id : '';
  }, { investorId, offeringId });
  await T.press(fr, `[data-action="msg-open"][data-id="${id}"]`);
  await fr.waitForSelector('.msg-thread', { timeout: 10000 });
  await fr.waitForTimeout(300);
  return id;
}
/** The console thread of one investor about offeringId opened. */
async function openConsoleThread(fr, investorId, offeringId) {
  const id = await fr.evaluate(({ investorId, offeringId }) => {
    const t = window.CVPortal.state.ws.inbox.threads.find((x) => x.party.id === investorId && x.offeringId === offeringId);
    return t ? t.id : '';
  }, { investorId, offeringId });
  await T.press(fr, `[data-action="msg-open"][data-id="${id}"]`);
  await fr.waitForSelector('.msg-thread', { timeout: 10000 });
  await fr.waitForTimeout(300);
  return id;
}
/** Controls that would change or remove a sent message, by visible text or aria-label. */
const editControls = (fr) =>
  fr.evaluate(() =>
    Array.from(document.querySelectorAll('#view button, #view a, #view [role=button], #dlg button'))
      .filter((el) => el.offsetParent)
      .map((el) => `${el.innerText} ${el.getAttribute('aria-label') || ''}`.trim())
      .filter((t) => /\b(edit|delete|remove message|unsend)\b/i.test(t) && !/^Edit message$/i.test(t))
  );

async function files(fr, A) {
  const { PDFDocument } = require(path.join(Lib.VENDOR, 'pdflib', 'package', 'dist', 'pdf-lib.min.js'));
  const doc = await PDFDocument.create();
  doc.addPage([300, 400]).drawText('Page one', { x: 40, y: 340, size: 18 });
  doc.addPage([300, 400]).drawText('Page two', { x: 40, y: 340, size: 18 });
  const pdf = Buffer.from(await doc.save());
  const png = await A.page.screenshot({ clip: { x: 0, y: 0, width: 40, height: 30 } });
  const xlsx = Buffer.from(
    await fr.evaluate(() => {
      const e = new TextEncoder();
      return Array.from(window.CVPortal.audit.zip([{ name: '[Content_Types].xml', data: e.encode('<Types/>') }, { name: 'xl/workbook.xml', data: e.encode('<workbook/>') }], new Date()));
    })
  );
  const big = Buffer.alloc(10485761, 0x20);
  big.write('%PDF-1.4\n', 0);
  return { pdf, png, xlsx, big };
}
const attach = async (fr, list) => {
  await fr.locator('#msg-files').setInputFiles(list.map((f) => ({ name: f.name, mimeType: f.type, buffer: f.buffer })));
  await fr.waitForTimeout(600);
};
const msgCount = (fr) => fr.evaluate(() => (window.CVPortal.state.ws.inbox || { messages: [] }).messages.length);
const errorText = (fr) => T.text(fr, '.msg-error');

const parts2 = {
  async broadcast({ check, S }) {
    const { A, fr } = await consoleStart(check, S);
    const off = await bestOffering(fr);
    check('the offering has at least two holders', off.holders.length >= 2, off.holders.length);
    await T.press(fr, '[data-action="msg-broadcast"]');
    await fr.waitForSelector('#msg-aud', { timeout: 10000 });
    await fr.selectOption('#msg-aud', `offering:${off.id}`);
    await fr.waitForTimeout(200);
    await fr.fill('#msg-body', 'A broadcast to the holders');
    await T.press(fr, '[data-action="msg-review"]');
    await fr.waitForSelector('.msg-review', { timeout: 10000 });
    const review = await T.text(fr, '.msg-review');
    check(`Review says 'Send to ${off.holders.length} investors' with the first recipient and the body`, review.indexOf(`Send to ${off.holders.length} investors`) >= 0 && review.indexOf(off.holders[0].title) >= 0 && /A broadcast to the holders/.test(review), review.slice(0, 300));
    await T.press(fr, '[data-action="msg-bc-send"]');
    await fr.waitForTimeout(500);
    const rows = await fr.evaluate(() => Array.from(document.querySelectorAll('.msg-row')).map((r) => r.innerText));
    const bc = rows.filter((r) => /Broadcast/.test(r));
    check(`the list shows the broadcast once with 'Read by 0 of ${off.holders.length}'`, bc.length === 1 && bc[0].indexOf(`Read by 0 of ${off.holders.length}`) >= 0, rows);
    check('one message per holder with one broadcast id', (await fr.evaluate(() => new Set(window.CVPortal.state.ws.inbox.messages.map((m) => m.broadcastId)).size)) === 1 && (await msgCount(fr)) === off.holders.length);
    const [first, second] = off.holders;
    await T.asInvestor(fr, second.id);
    await openPortalThread(fr, second.id, off.id);
    check('the second holder sees the broadcast', /A broadcast to the holders/.test(await T.text(fr, '.msg-thread')));
    await sendHere(fr, 'Reply from the second holder');
    await backToConsole(fr);
    const rows2 = await fr.evaluate(() => Array.from(document.querySelectorAll('.msg-row')).map((r) => r.innerText));
    check(`the list shows 'Read by 1 of ${off.holders.length}'`, rows2.filter((r) => /Broadcast/.test(r)).length === 1 && rows2.some((r) => r.indexOf(`Read by 1 of ${off.holders.length}`) >= 0), rows2);
    const where = await fr.evaluate(() => {
      const w = window.CVPortal.state.ws;
      return w.inbox.messages.filter((m) => m.body === 'Reply from the second holder').map((m) => w.inbox.threads.find((t) => t.id === m.threadId).party.id);
    });
    check("the reply is only in the second holder's thread", where.length === 1 && where[0] === second.id, where);
    await openConsoleThread(fr, second.id, off.id);
    check("the console shows the reply in that holder's thread", /Reply from the second holder/.test(await T.text(fr, '.msg-thread')));
    // a thread holding only the broadcast is reached from the broadcast's recipients
    await T.press(fr, '[data-action="msg-open-bc"]');
    await fr.waitForSelector('.msg-bc-view', { timeout: 10000 });
    await openConsoleThread(fr, first.id, off.id);
    check("the first holder's thread in the console has no reply", !/Reply from the second holder/.test(await T.text(fr, '.msg-thread')));
    await T.asInvestor(fr, first.id);
    await openPortalThread(fr, first.id, off.id);
    const view = await fr.evaluate(() => document.getElementById('view').innerText);
    check("the first holder's portal page has no trace of the reply", /A broadcast to the holders/.test(view) && !/Reply from the second holder/.test(view));
    await T.go(fr, 'console-notices', '.cs-main');
    const nt = await fr.evaluate(() => ({ h1: (document.querySelector('#view h1') || {}).textContent || '', form: !!document.getElementById('nt-kind') && !!document.getElementById('nt-aud') }));
    check('the Notices page renders with its heading and form', nt.h1 === 'Notices' && nt.form, nt);
    await T.leak(check, fr);
    await T.quiet(check, A, fr);
    await A.context.close();
  },
  async attach({ check, S }) {
    const { A, fr } = await consoleStart(check, S);
    const F = await files(fr, A);
    const who = await firstHolder(fr);
    await T.press(fr, '[data-action="msg-new"]');
    await fr.fill('#msg-q', who.title);
    await T.press(fr, `[data-action="msg-pick"][data-id="${who.id}"]`);
    await fr.selectOption('#msg-about', who.offeringId);
    await T.press(fr, '[data-action="msg-start"]');
    await fr.waitForSelector('#msg-files', { state: 'attached', timeout: 10000 });
    await attach(fr, [{ name: 'two-pages.pdf', type: 'application/pdf', buffer: F.pdf }, { name: '<b>pic</b>.png', type: 'image/png', buffer: F.png }]);
    const listed = await T.text(fr, '.msg-attached');
    check('the two files are listed before sending', /two-pages\.pdf/.test(listed) && /<b>pic<\/b>\.png/.test(listed), listed);
    await fr.fill('#msg-body', 'Files for you <b>bold</b>');
    await T.press(fr, '[data-action="msg-send"]');
    await fr.waitForTimeout(600);
    const sent = await fr.evaluate(() => Array.from(document.querySelectorAll('.msg-thread .msg-file')).map((b) => b.innerText));
    check('the thread shows both files with name and size', sent.length === 2 && sent.every((x) => /(KB|MB|bytes)/.test(x)) && /two-pages\.pdf/.test(sent.join(' ')), sent);
    check('no element is made from a body or a file name', (await fr.locator('.msg-thread b').count()) === 0);
    const n0 = await msgCount(fr);
    await attach(fr, [{ name: 'big.pdf', type: 'application/pdf', buffer: F.big }]);
    check("10 MB + 1 byte is refused with 'big.pdf is larger than 10 MB.'", (await errorText(fr)) === 'big.pdf is larger than 10 MB.', await errorText(fr));
    check('and it is not attached', !/big\.pdf/.test(await T.text(fr, '.msg-attached')));
    await fr.fill('#msg-body', '');
    await T.press(fr, '[data-action="msg-send"]');
    await fr.waitForTimeout(300);
    check('nothing is sent', (await msgCount(fr)) === n0);
    await attach(fr, [{ name: 'sheet.xlsx', type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: F.xlsx }]);
    await fr.fill('#msg-body', 'The sheet');
    await T.press(fr, '[data-action="msg-send"]');
    await fr.waitForTimeout(600);
    const last = await lastMessage(fr);
    check("the firm's XLSX is accepted", last && last.body === 'The sheet' && last.attachments.length === 1 && last.attachments[0].type === 'xlsx', last && last.attachments);
    const sums = await fr.evaluate(async () => {
      const NS = window.CVPortal;
      const out = [];
      for (const m of NS.state.ws.inbox.messages)
        for (const a of m.attachments) {
          const b = await NS.ops.files.get(a.id);
          out.push({ name: a.name, ok: !!b && NS.audit.sha256(new Uint8Array(await b.arrayBuffer())) === a.sha256 });
        }
      return out;
    });
    check("every stored file read back from the file store has its message's SHA-256", sums.length === 3 && sums.every((x) => x.ok), sums);
    await T.asInvestor(fr, who.id);
    await openPortalThread(fr, who.id, who.offeringId);
    await T.press(fr, '.msg-thread [data-action="msg-file"][data-kind="pdf"]');
    await fr.waitForSelector('#dlg .doc-page', { timeout: 20000 }).catch(() => {});
    await fr.waitForTimeout(500);
    const pages = await fr.evaluate(() => ({ pages: document.querySelectorAll('#dlg .doc-page').length, frames: document.querySelectorAll('iframe, embed, object').length }));
    check('the PDF opens with its 2 pages drawn in the page, and no iframe, embed or object', pages.pages === 2 && pages.frames === 0, pages);
    await T.press(fr, '#dlg [data-action="close-dialog"]');
    await T.press(fr, '.msg-thread [data-action="msg-file"][data-kind="png"]');
    await fr.waitForSelector('#dlg img.msg-img', { timeout: 10000 }).catch(() => {});
    const img = await fr.evaluate(() => {
      const i = document.querySelector('#dlg img.msg-img');
      return i ? { w: i.naturalWidth, open: document.getElementById('dlg').open } : null;
    });
    check('the image opens in a dialog', !!img && img.w > 0 && img.open, img);
    await T.press(fr, '#dlg [data-action="close-dialog"]');
    const dl = A.page.waitForEvent('download', { timeout: 10000 }).catch(() => null);
    await T.press(fr, '.msg-thread [data-action="msg-file"][data-kind="xlsx"]');
    const d = await dl;
    check("the firm's XLSX is offered as a download", !!d && d.suggestedFilename() === 'sheet.xlsx', d && d.suggestedFilename());
    check('no element is made from a body or a file name in the portal', (await fr.locator('.msg-thread b').count()) === 0);
    const n1 = await msgCount(fr);
    await attach(fr, [{ name: 'sheet.xlsx', type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: F.xlsx }]);
    check("the investor's XLSX is refused with the party sentence", (await errorText(fr)) === 'sheet.xlsx is not a file type messages accept: PDF, PNG or JPEG.', await errorText(fr));
    check('and nothing is sent', (await msgCount(fr)) === n1);
    await T.leak(check, fr);
    await T.quiet(check, A, fr);
    await A.context.close();
  },
  async screen({ check, S }) {
    const { A, fr } = await consoleStart(check, S);
    const who = await firstHolder(fr);
    await newMessage(fr, who, who.offeringId, 'Our bank changed: routing 190000017 account 99001234567');
    check("the firm's bank numbers are refused with its sentence", (await errorText(fr)) === BANK, await errorText(fr));
    check('no message is added', (await msgCount(fr)) === 0);
    await sendHere(fr, 'Hello <b>there</b>');
    check('a clean message goes', (await msgCount(fr)) === 1);
    check('no element is made from the body', (await fr.locator('.msg-thread b').count()) === 0);
    await T.asInvestor(fr, who.id);
    await openPortalThread(fr, who.id, who.offeringId);
    await sendHere(fr, 'My number is 000-12-3456');
    const warn = await T.text(fr, '.msg-warn');
    check("the investor's taxpayer number is warned with 'Send anyway' and 'Edit message'", warn.indexOf(WARN) >= 0 && (await fr.locator('[data-action="msg-anyway"]').count()) === 1 && (await fr.locator('[data-action="msg-edit"]').count()) === 1, warn);
    check('nothing is sent before Send anyway', (await msgCount(fr)) === 1);
    await T.press(fr, '[data-action="msg-anyway"]');
    await fr.waitForTimeout(400);
    const last = await lastMessage(fr);
    check('Send anyway sends it', (await msgCount(fr)) === 2 && last.from === 'party' && /000-12-3456/.test(last.body));
    await T.leak(check, fr);
    await T.quiet(check, A, fr);
    await A.context.close();
  },
  async correct({ check, S }) {
    const { A, fr } = await consoleStart(check, S);
    const who = await firstHolder(fr);
    await newMessage(fr, who, who.offeringId, 'The amount is 100 dollars');
    const m1 = await lastMessage(fr);
    await T.press(fr, `[data-action="msg-correct"][data-id="${m1.id}"]`);
    await fr.waitForSelector('#msg-body', { timeout: 10000 });
    await sendHere(fr, 'The amount is 120 dollars');
    const item = await T.text(fr, `.msg-item[data-id="${m1.id}"]`);
    check("'Correction:' is shown under the original", /The amount is 100 dollars[\s\S]*Correction:[\s\S]*The amount is 120 dollars/.test(item), item);
    const m = await fr.evaluate((id) => {
      const l = window.CVPortal.state.ws.inbox.messages;
      return { orig: l.find((x) => x.id === id).body, fix: (l.find((x) => x.correctionOf === id) || {}).body };
    }, m1.id);
    check("the original's text is unchanged", m.orig === 'The amount is 100 dollars' && m.fix === 'The amount is 120 dollars', m);
    check('no control offers Edit or Delete on the console', (await editControls(fr)).length === 0, await editControls(fr));
    await T.asInvestor(fr, who.id);
    await openPortalThread(fr, who.id, who.offeringId);
    check('the investor sees the correction under the original', /Correction:[\s\S]*The amount is 120 dollars/.test(await T.text(fr, `.msg-item[data-id="${m1.id}"]`)));
    check('no control offers Edit or Delete on the portal', (await editControls(fr)).length === 0, await editControls(fr));
    const box = fr.locator('#msg-email');
    check("'Email me when a message arrives' is ticked", (await box.count()) === 1 && (await box.isChecked()));
    await T.press(fr, '#msg-email');
    await fr.waitForTimeout(300);
    const pref = await fr.evaluate((id) => (window.CVPortal.state.ws.investors.find((i) => i.id === id).emailPrefs || {}).messages, who.id);
    check('unticking it writes emailPrefs.messages false', pref === false, pref);
    await backToConsole(fr);
    await openConsoleThread(fr, who.id, who.offeringId);
    await sendHere(fr, 'After the email is turned off');
    const last = await lastMessage(fr);
    check("a new message's notice is off", last.body === 'After the email is turned off' && last.notice && last.notice.status === 'off', last.notice);
    await T.leak(check, fr);
    await T.quiet(check, A, fr);
    await A.context.close();
  }
};

const parts = {
  async 'send-reply'({ check, S }) {
    await sendReply(check, S, 'desktop');
    await sendReply(check, S, 'phone');
  },
  broadcast: parts2.broadcast,
  attach: parts2.attach,
  screen: parts2.screen,
  correct: parts2.correct
};

Lib.runParts(parts, { name: 'MESSAGES FLOW', unit: 'parts', flag: '--only', browser: true });
