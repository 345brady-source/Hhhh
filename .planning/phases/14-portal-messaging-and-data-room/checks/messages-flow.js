// gate: browser
// last "MESSAGES FLOW: PASS (parts run: 7)"
// The Messages pages of the self-serve edition (plan 14-04, D-01, MS-05): the console's Messages page under Operate and the
// investor's Messages page in the portal, inside a sandboxed frame whose policy refuses every connection (lib10), with
// the Kestrel Bay sample and no server.
//   send-reply  1280x800 and 390x844 with touch: the firm's New message to the first activated investor about one of
//               their offerings; that investor's portal (View portal) shows Messages with the count 1, opens it, the
//               count goes, replies; the console's Messages has the count 1, Notifications has '<investor> sent a
//               message', the thread shows 'Read <date>' under the firm's message and the reply; the chain verifies;
//               the no-server line on both pages; no request made
//   NODE_PATH=$(npm root -g) node messages-flow.js [--only part1,part2]
// The last line is "MESSAGES FLOW: PASS (parts run: N)" or "MESSAGES FLOW: FAIL (parts run: N) - <parts>".
const T = require('./lib14.js');
const Lib = T.Lib;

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

  await T.asInvestor(fr, who.id);
  const link = await fr.evaluate(() => {
    const a = document.querySelector('.pt-nav a[href="#messages"]');
    return a ? a.innerHTML : '';
  });
  check(`${tag} the portal menu shows Messages with the count 1`, /Messages/.test(link) && /class="cs-nav-count"[^>]*>1</.test(link), link);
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
  check(`${tag} NS.inbox.verify(ws) is ok`, v.ok && v.count === 2, v);
  await T.wayOut(check, fr);
  await T.leak(check, fr);
  await T.quiet(check, A, fr);
  await A.context.close();
}

const parts = {
  async 'send-reply'({ check, S }) {
    await sendReply(check, S, 'desktop');
    await sendReply(check, S, 'phone');
  }
};

Lib.runParts(parts, { name: 'MESSAGES FLOW', unit: 'parts', flag: '--only', browser: true });
