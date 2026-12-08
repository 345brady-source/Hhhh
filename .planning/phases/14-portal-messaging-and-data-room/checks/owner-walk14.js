// gate: none
// The owner's path through phase 14 on a built preview folder (plan 14-11), the way his iPhone opens it: the preview page
// in a sandboxed iframe whose policy refuses every connection, at 390x844 with touch. Every name is invented; the PDFs
// are made with the writer the product ships.
//   1 Explore a sample portal   2 Messages: a message with a PDF to an investor   3 View portal (Investors page) as that
//   investor: Messages, the thread opened   4 the investor's reply   5 back as the firm: 'Read' under the message and the
//   reply   6 New broadcast to one offering, Review, Send   7 Data room: a room opened on a Rule 506(b) offering with a
//   document   8 Invite stays off with its reason until the basis is given; the prospect invited   9 Open as this prospect:
//   the NDA   10 agreed   11 the watermarked document opened   12 interest indicated   13 a question asked   14 back on the
//   console: the view and the indication in the pipeline   15 the question on Messages   16 the message record downloaded
//   17 the data room record downloaded
// A screenshot after each step (390x844 CSS pixels) in <out>/walk; the last line is 'OWNER WALK 14: DONE (<n> steps)', or
// 'OWNER WALK 14: FAIL at step <n> - <why>'.
//   NODE_PATH=$(npm root -g) node owner-walk14.js <preview folder> <out folder>
// The offering is set to Rule 506(b) and Raising in the workspace before step 7 (as dataroom-flow.js does); every other
// step is pressed on the screen.
const fs = require('fs');
const path = require('path');
const http = require('http');
const { chromium } = require('playwright');
const T = require('./lib14.js');
const F = require('./fixtures/room-pdf.js');
const Lib = T.Lib;

const DIR = path.resolve(process.argv[2] || '');
const OUT = path.resolve(process.argv[3] || path.join(Lib.SCRATCH, 'exec-14-11'));
const SHOTS = path.join(OUT, 'walk');
if (!process.argv[2] || !fs.existsSync(path.join(DIR, 'diy-portal.html'))) {
  console.log(`OWNER WALK 14: FAIL at step 0 - no diy-portal.html in ${DIR}`);
  process.exit(1);
}
fs.mkdirSync(SHOTS, { recursive: true });
const SANDBOX = T.SANDBOX;
const CSP = T.CSP;
const W = require(path.join(Lib.ROOT, 'assets', 'vendor', 'pdfwrite', 'write.js'));
const memo = async (label) => Buffer.from(await F.memo(W, { pages: 2, label }));

function serve(root) {
  const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.pdf': 'application/pdf', '.txt': 'text/plain' };
  const server = http.createServer((req, res) => {
    const u = decodeURIComponent(req.url.split('?')[0]);
    if (u === '/__host.html') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>host</title></head><body style="margin:0"><iframe id="art" sandbox="${SANDBOX}" src="/diy-portal.html" style="border:0;width:100vw;height:100vh;display:block"></iframe></body></html>`);
    }
    const p = path.join(root, u);
    if (!p.startsWith(root + path.sep) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) {
      res.writeHead(404);
      return res.end();
    }
    const head = { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' };
    if (u === '/diy-portal.html') head['Content-Security-Policy'] = CSP;
    res.writeHead(200, head);
    fs.createReadStream(p).pipe(res);
  });
  return new Promise((r) => server.listen(0, '127.0.0.1', () => r(server)));
}

(async () => {
  const server = await serve(DIR);
  const origin = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, acceptDownloads: true });
  const outside = [];
  const errors = [];
  context.on('request', (r) => {
    const u = r.url();
    if (!(u.startsWith(origin + '/') || u.startsWith('blob:') || u.startsWith('data:') || u.startsWith('about:'))) outside.push(u);
  });
  await context.addInitScript(() => {
    window.__cspv = [];
    document.addEventListener('securitypolicyviolation', (e) => window.__cspv.push(`${e.violatedDirective} ${e.blockedURI}`));
  });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(String(e && e.message)));
  await page.goto(`${origin}/__host.html`);
  const fr = await (await page.waitForSelector('#art')).contentFrame();
  await fr.waitForSelector('#app');
  await fr.waitForFunction(() => !!(window.CVPortal && window.CVPortal.app && window.CVPortal.state));
  fr.p10 = { size: 'phone' };

  let n = 0;
  const notes = [];
  const shot = async (name) => {
    await fr.waitForTimeout(300);
    await page.screenshot({ path: path.join(SHOTS, `${String(n).padStart(2, '0')}-${name}.png`), scale: 'css' });
  };
  const step = async (name, fn) => {
    n++;
    try {
      const note = await fn();
      if (note) notes.push(`${n} ${name}: ${note}`);
      console.log(`STEP ${n} ${name}${note ? ' - ' + note : ''}`);
      await shot(name);
    } catch (e) {
      await shot(`${name}-failed`).catch(() => {});
      console.log(`OWNER WALK 14: FAIL at step ${n} - ${name}: ${String(e && e.message).split('\n')[0]}`);
      await browser.close();
      server.close();
      process.exit(1);
    }
  };
  const must = (ok, why) => {
    if (!ok) throw new Error(why);
  };
  const text = (sel) => T.text(fr, sel);
  const ready = async () => {
    await fr.waitForFunction(() => !!(window.CVPortal.inbox && window.CVPortal.inbox.ready), null, { timeout: 20000 });
    await fr.evaluate(() => window.CVPortal.inbox.ready);
    await fr.waitForFunction(() => !!(window.CVPortal.views['console-dataroom'] && window.CVPortal.views.room), null, { timeout: 20000 });
  };
  const menu = async (href) => {
    const sel = `.cs-nav a[href="#${href}"]`;
    if (!(await fr.locator(sel).first().isVisible().catch(() => false)) && (await fr.locator('[data-action=nav-toggle]').count())) await T.press(fr, '[data-action=nav-toggle]');
    await T.press(fr, sel);
    await fr.waitForTimeout(400);
  };
  const asFirm = async () => {
    await fr.selectOption('#demo-role', 'admin');
    await fr.waitForFunction(() => window.CVPortal.state.role === 'admin' && !!document.querySelector('.cs-nav'), null, { timeout: 20000 });
    await fr.waitForTimeout(300);
  };
  const download = async (sel) => {
    const [d] = await Promise.all([page.waitForEvent('download', { timeout: 30000 }), T.press(fr, sel)]);
    const file = path.join(OUT, `walk-${d.suggestedFilename()}`);
    await d.saveAs(file);
    return `${d.suggestedFilename()} (${fs.statSync(file).size} bytes)`;
  };
  let who = null;
  let off = null;
  let roomId = '';
  let pid = '';
  let docId = '';

  await step('sample', async () => {
    await T.press(fr, '[data-action=diy-sample][data-id=kestrel-bay]');
    await fr.waitForFunction(() => !!(window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === 'kestrel-bay'), null, { timeout: 20000 });
    await asFirm();
    await ready();
    who = await fr.evaluate(() => {
      const w = window.CVPortal.state.ws;
      const inv = w.investors.find((i) => i.onboarding && i.onboarding.status === 'complete' && i.positions.length);
      return { id: inv.id, title: inv.title, offeringId: inv.positions[0].offeringId };
    });
    return `the firm's console; investor ${who.title}`;
  });
  await step('message-with-pdf', async () => {
    await menu('console-messages');
    await fr.waitForSelector('.msg', { timeout: 20000 });
    const line = await fr.evaluate(() => document.getElementById('view').innerText);
    must(/Messages are kept in this browser only/.test(line), 'no "kept in this browser only" line');
    await T.press(fr, '[data-action="msg-new"]');
    await fr.fill('#msg-q', who.title);
    await T.press(fr, `[data-action="msg-pick"][data-id="${who.id}"]`);
    await fr.selectOption('#msg-about', who.offeringId);
    await T.press(fr, '[data-action="msg-start"]');
    await fr.locator('#msg-files').setInputFiles({ name: 'Quarterly letter.pdf', mimeType: 'application/pdf', buffer: await memo('Quarterly letter') });
    await fr.waitForTimeout(600);
    await fr.fill('#msg-body', 'Your quarterly letter is attached.');
    await T.press(fr, '[data-action="msg-send"]');
    await fr.waitForSelector('.msg-thread .msg-file', { timeout: 10000 });
    return 'sent with Quarterly letter.pdf';
  });
  await step('view-portal-read', async () => {
    await menu('console-investors');
    await fr.waitForSelector(`[data-action="view-as"][data-id="${who.id}"]`, { state: 'attached', timeout: 20000 });
    await T.press(fr, `[data-action="view-as"][data-id="${who.id}"]`);
    await fr.waitForSelector('.pt-nav', { state: 'attached', timeout: 20000 });
    const link = fr.locator('.pt-nav a[href="#messages"]');
    if (!(await link.isVisible().catch(() => false)) && (await fr.locator('[data-action=nav-toggle]').count())) await T.press(fr, '[data-action=nav-toggle]');
    await T.press(fr, '.pt-nav a[href="#messages"]');
    await fr.waitForSelector('[data-action="msg-open"]', { timeout: 20000 });
    await T.press(fr, '[data-action="msg-open"]');
    await fr.waitForSelector('.msg-thread', { timeout: 10000 });
    must(/quarterly letter/i.test(await text('.msg-thread')), 'the message is not in the thread');
    await T.press(fr, '.msg-thread [data-action="msg-file"][data-kind="pdf"]');
    await fr.waitForSelector('#dlg .doc-page', { timeout: 30000 });
    const pages = await fr.evaluate(() => document.querySelectorAll('#dlg .doc-page').length);
    await shot('pdf-open');
    await T.press(fr, '#dlg [data-action="close-dialog"]');
    return `the PDF drawn in the page (${pages} pages)`;
  });
  await step('reply', async () => {
    await fr.fill('#msg-body', 'Thank you, received.');
    await T.press(fr, '[data-action="msg-send"]');
    await fr.waitForTimeout(400);
    must(/Thank you, received\./.test(await text('.msg-thread')), 'the reply is not in the thread');
  });
  await step('firm-sees-read', async () => {
    await asFirm();
    await menu('console-messages');
    await fr.waitForSelector('[data-action="msg-open"]', { timeout: 20000 });
    await T.press(fr, '[data-action="msg-open"]');
    await fr.waitForSelector('.msg-thread', { timeout: 10000 });
    const t = await text('.msg-thread');
    must(/Read [A-Z][a-z]+ \d{1,2}, \d{4}/.test(t), "no 'Read <date>' under the firm's message");
    must(/Thank you, received\./.test(t), 'the reply is not on the console');
    return (t.match(/Read [^\n]+/) || [''])[0];
  });
  await step('broadcast', async () => {
    await T.go(fr, 'console-messages', '.msg');
    await T.press(fr, '[data-action="msg-broadcast"]');
    await fr.waitForSelector('#msg-aud', { timeout: 10000 });
    await fr.selectOption('#msg-aud', `offering:${who.offeringId}`);
    await fr.fill('#msg-body', 'The annual meeting is on March 3.');
    await T.press(fr, '[data-action="msg-review"]');
    await fr.waitForSelector('.msg-review', { timeout: 10000 });
    const r = await text('.msg-review');
    await shot('broadcast-review');
    await T.press(fr, '[data-action="msg-bc-send"]');
    await fr.waitForTimeout(500);
    return (r.match(/Send to \d+ investors?/) || ['?'])[0];
  });
  await step('room-opened', async () => {
    off = await T.ws(fr, (w) => {
      const o = w.offerings[0];
      o.structure = Object.assign({}, o.structure || {}, { exemption: 'Rule 506(b)' });
      o.status = 'Raising';
      return { id: o.id, name: o.name };
    });
    await menu('console-dataroom');
    await fr.waitForSelector('.dr', { timeout: 20000 });
    await T.press(fr, `[data-action="dr-open-form"][data-id="${off.id}"]`);
    await fr.waitForSelector('#dr-nda-text', { timeout: 10000 });
    await fr.selectOption('#dr-download', 'watermarked').catch(() => {});
    await T.press(fr, '[data-action="dr-open"]');
    await fr.waitForSelector('.dr-room', { timeout: 10000 });
    roomId = await fr.evaluate((id) => window.CVPortal.state.ws.rooms.find((r) => r.offeringId === id).id, off.id);
    await fr.locator('#dr-upload').setInputFiles({ name: 'Memorandum.pdf', mimeType: 'application/pdf', buffer: await memo(off.name) });
    await fr.waitForSelector('.dr-doc', { timeout: 20000 });
    docId = await fr.evaluate((r) => window.CVPortal.state.ws.rooms.find((x) => x.id === r).docs[0].id, roomId);
    return `${off.name} (Rule 506(b)), Memorandum.pdf`;
  });
  await step('invite-with-basis', async () => {
    await T.press(fr, '[data-action="dr-invite-form"]');
    await fr.waitForSelector('#dr-p-name', { timeout: 10000 });
    await fr.fill('#dr-p-name', 'Prospect One');
    await fr.fill('#dr-p-email', 'prospect.one@example.com');
    await fr.waitForTimeout(200);
    const off1 = await fr.evaluate(() => {
      const b = document.querySelector('[data-action="dr-invite"]');
      const w = document.getElementById('dr-invite-why');
      return { disabled: !b || b.disabled, why: w && !w.hidden ? w.textContent.trim() : '' };
    });
    must(off1.disabled && !!off1.why, 'Invite is not off with a reason before the basis');
    await shot('invite-off');
    await fr.selectOption('#dr-p-how', 'relationship');
    await fr.fill('#dr-p-since', '2024-03-01');
    await fr.setChecked('#dr-p-enough', true);
    await fr.waitForTimeout(200);
    await T.press(fr, '[data-action="dr-invite"]');
    await fr.waitForFunction(() => window.CVPortal.state.ws.rooms.some((r) => r.prospects.length), null, { timeout: 10000 });
    pid = await fr.evaluate((r) => window.CVPortal.state.ws.rooms.find((x) => x.id === r).prospects[0].id, roomId);
    return `off before the basis: "${off1.why}"`;
  });
  await step('prospect-nda', async () => {
    await T.press(fr, `[data-action="dr-as"][data-id="${pid}"]`);
    await fr.waitForSelector('.dr-rv .dr-nda-box', { timeout: 10000 });
    must((await fr.locator('.dr-rdoc').count()) === 0, 'a document is listed before the NDA');
  });
  await step('nda-agreed', async () => {
    await fr.fill('#dr-a-name', 'Prospect One');
    await fr.setChecked('#dr-a-tick', true);
    await T.press(fr, '[data-action="dr-agree"]');
    await fr.waitForSelector('.dr-rdoc', { timeout: 10000 });
  });
  await step('watermarked-document', async () => {
    await T.press(fr, `[data-action="dr-doc-open"][data-id="${docId}"]`);
    await fr.waitForSelector('#dlg .doc-page', { timeout: 30000 });
    await fr.waitForTimeout(800);
    const stamp = await fr.evaluate(() => {
      const s = (window.CVPortal.state.ui.rv || {}).shown;
      return s ? { day: s.day, bytes: s.bytes ? s.bytes.length : 0 } : null;
    });
    must(!!stamp && stamp.bytes > 0, 'no stamped copy drawn');
    await shot('document-open');
    await T.press(fr, '#dlg [data-action="dr-doc-close"]');
    await fr.waitForFunction(() => !document.getElementById('dlg').open, null, { timeout: 10000 });
    return `stamped copy drawn (${stamp.bytes} bytes)`;
  });
  await step('interest', async () => {
    await fr.fill('#dr-i-amt', '250,000');
    await T.press(fr, '[data-action="dr-ind-save"]');
    await fr.waitForTimeout(400);
    must(/\$250,000/.test(await text('.dr-ind-now')), 'the indication is not shown');
  });
  await step('question', async () => {
    await fr.fill('#dr-q-body', 'When is the first close?');
    await T.press(fr, '[data-action="dr-q-send"]');
    await fr.waitForTimeout(400);
    must(/When is the first close\?/.test(await text('.dr-q-thread')), 'the question is not shown');
  });
  await step('console-view-and-pipeline', async () => {
    await T.press(fr, 'a.dr-back');
    await fr.waitForSelector('.dr-room, .dr', { timeout: 10000 });
    await fr.waitForTimeout(300);
    const row = await text(`.dr-pros[data-id="${pid}"]`);
    const pl = await text('.dr-pipeline');
    must(/1 view/.test(row), "the row does not show the view");
    must(pl.indexOf('Indicated: $250,000 from 1 prospect. Not part of capital raised.') === 0, `pipeline: ${pl}`);
    return pl;
  });
  await step('question-on-messages', async () => {
    await menu('console-messages');
    await fr.waitForSelector('.msg', { timeout: 20000 });
    const rows = await fr.evaluate(() => Array.from(document.querySelectorAll('.msg-row')).map((r) => r.innerText));
    must(rows.some((r) => r.indexOf('Prospect One (prospect)') >= 0), 'no Prospect One (prospect) row');
  });
  await step('message-record', async () => {
    await T.press(fr, '[data-action="msg-record"]');
    await fr.waitForSelector('#dlg[open] [data-action="msg-record-go"]', { timeout: 10000 });
    await shot('record-dialog');
    return download('#dlg [data-action="msg-record-go"]');
  });
  await step('room-record', async () => {
    await menu('console-dataroom');
    await fr.waitForSelector('.dr', { timeout: 20000 });
    if (!(await fr.locator('[data-action="dr-record"]').count())) await T.press(fr, `[data-action="dr-room"][data-id="${roomId}"]`);
    await fr.waitForSelector('[data-action="dr-record"]', { timeout: 10000 });
    return download('[data-action="dr-record"]');
  });

  const refused = await fr.evaluate(() => (window.__cspv || []).slice());
  console.log(`requests outside the page: ${outside.length}; refused by the policy: ${refused.length}; script errors: ${errors.length}`);
  if (refused.length || outside.length || errors.length) {
    console.log(`OWNER WALK 14: FAIL at step ${n} - ${JSON.stringify({ refused, outside, errors }).slice(0, 600)}`);
    process.exitCode = 1;
  } else console.log(`OWNER WALK 14: DONE (${n} steps)`);
  await browser.close();
  server.close();
})().catch((e) => {
  console.log(`OWNER WALK 14: FAIL at step ? - ${String(e && e.stack)}`);
  process.exit(1);
});
