// gate: browser
// last "NOTICES MAIL: PASS (parts run: 9)"
// Plan 13-06 (EM-01, EM-02, EM-04, EM-09, EM-11, EM-13, EM-14; C-02, C-05, C-06): the self-serve Notices page and the
// capital calls emailed through the one renderer (assets/js/emails.js render and dispatch) and the integration server,
// honest without one, respecting the investors' choices and the shared patterns. The managed edition is unchanged.
//   send-server      the real integration server in this process; the console at 1280x800: Notices, Quarterly report
//                    available, the investors of one offering: the preview is emails.js's render of the first recipient's
//                    notice (the same words); Send, Confirm: the server's outbox holds one message per recipient with that
//                    recipient's subject and the rendered text; the toast starts 'Notice posted to' and says 'Emailed to'
//                    or what the server did; the workspace sent log has one entry per recipient with the server's status
//   simulated-phone  no server, the console in the sandboxed frame at 390x844 with touch: Send gives exactly 'Notice posted
//                    to N investor portals. Email to N investors (simulated in this demo).'; N simulated log entries; no
//                    request; the page and its preview fit at 390 px with a way out on screen
//   screen-refused   a message holding '190000017' or 'password: x' shows screen()'s sentence beside the message; nothing
//                    is posted, logged or requested
//   choices          an investor who turned new-document emails off is posted a New documents notice and not emailed (log
//                    'unsubscribed'); with the server: that investor's offering choice turned off at its one-click address,
//                    Notices opened again reads GET /v1/messages/preferences and offering news is not emailed to them
//   offering-news    the tick 'News about a new offering' is shown for the custom template only; ticked without a postal
//                    address, Send shows the postal sentence and does nothing; with the address, the message the server
//                    sends (read at the stand-in SMTP relay) has the stop line and both List-Unsubscribe headers
//   call-server      issuing a capital call with the server emails each investor of the call: the call number, that
//                    investor's amount, the due date and 'We never change wire instructions by email', and no 9-digit or
//                    8-plus-digit number; the reminder emails only the investors who have not paid
//   call-simulated   no server: the toast after issuing a call includes 'Email to N investors (simulated in this demo).'
//   given-name       an investor 'Shah, Anita' gets 'Dear Anita,' in the self-serve preview
//   managed-same     index.html (managed): the Notices page, its preview for the first investor and the toast after Send
//                    equal the base tree's byte for byte (base: P13_BASE, else P13_BASE_COMMIT, else the plan's
//                    base-commit.txt in SCRATCH/exec-13-06)
//   NODE_PATH=$(npm root -g) node notices-mail.js [--only send-server,...]
// The last line is "NOTICES MAIL: PASS (parts run: N)" or "NOTICES MAIL: FAIL (parts run: N) - <failed parts>".
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const T = require('./lib13.js');
const L = T.L;
const L10 = T.L10;

const PHONE = {
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 3,
  isMobile: true,
  hasTouch: true,
  userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148'
};
Object.assign(L10.VIEW.phone, PHONE);
const DESKTOP = { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 };
const ADDRESS = '1 Harbor Way, Boston, MA 02110';
const POSTAL = "Add your firm's postal address under Settings, then Portal and brand, before sending news about a new offering. (To be confirmed with counsel.)";
const TICK = 'News about a new offering';
const SIM = '(simulated in this demo)';
const mod = (rel) => import(pathToFileURL(path.join(L.ROOT, rel)).href);

// The plan's base commit for managed-same (written in step 0 of the plan).
if (!process.env.P13_BASE && !process.env.P13_BASE_COMMIT) {
  const f = path.join(L.SCRATCH, 'exec-13-06', 'base-commit.txt');
  if (fs.existsSync(f)) process.env.P13_BASE_COMMIT = fs.readFileSync(f, 'utf8').trim();
}

/** Every toast the page shows, kept in window.__toasts (they leave the screen after four seconds). */
const watchToasts = (fr) =>
  fr.evaluate(() => {
    window.__toasts = [];
    const box = document.getElementById('toasts');
    new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => n.classList && n.classList.contains('toast') && window.__toasts.push(n.textContent)))).observe(box, { childList: true });
  });
const toasts = (fr) => fr.evaluate(() => (window.__toasts || []).slice());
async function waitToast(fr, re, ms) {
  const end = Date.now() + (ms || 20000);
  while (Date.now() < end) {
    const t = (await toasts(fr)).filter((x) => re.test(x));
    if (t.length) return t[t.length - 1];
    await fr.waitForTimeout(150);
  }
  return '';
}

async function go(fr, route, sel) {
  await fr.evaluate((r) => (location.hash = '#' + r), route);
  await fr.waitForSelector(sel, { timeout: 20000 });
  await fr.waitForTimeout(300);
}
const openNotices = (fr) => go(fr, 'console-notices', '[data-action=notice-send]');

/** Set the draft's fields as a person does (the template, then typed subject and message, then ticks). */
async function draft(fr, o) {
  if (o.kind) {
    await fr.selectOption('#nt-kind', o.kind);
    await fr.waitForTimeout(250);
  }
  if (o.audience) {
    await fr.selectOption('#nt-aud', o.audience);
    await fr.waitForTimeout(250);
  }
  if (o.subject !== undefined) await fr.fill('#nt-subject', o.subject);
  if (o.body !== undefined) await fr.fill('#nt-body', o.body);
  if (o.news !== undefined) {
    const box = fr.locator('#nt-news');
    if ((await box.isChecked()) !== o.news) await L10.press(fr, '#nt-news');
    await fr.waitForTimeout(250);
  }
}
/** Send, then Confirm. */
async function send(fr) {
  await fr.evaluate(() => (window.__toasts = []));
  await L10.press(fr, '[data-action=notice-send]');
  await fr.waitForTimeout(250);
  await L10.press(fr, '[data-action=notice-send]');
  await fr.waitForTimeout(400);
}

/** The draft's recipients and, for each, the notice data the plan's renderer is given (read here, not from the code). */
const recipientsData = (fr) =>
  fr.evaluate(() => {
    const NS = window.CVPortal;
    const w = NS.state.ws;
    const n = NS.state.ui.notice;
    const list = n.investors.length ? w.investors.filter((i) => n.investors.indexOf(i.id) >= 0) : w.investors.filter((i) => (n.audience === 'all' || i.positions.some((p) => p.offeringId === n.audience)) && (n.includePending || i.onboarding.status === 'complete'));
    const firm = NS.emails.firmFromTenant(w.tenant);
    const variant = n.kind === 'custom' && n.offeringNews ? 'offeringNews' : n.kind;
    return list.map((inv) => {
      const o = NS.noticeInvestment(w, inv, n.investors.length ? { audience: 'all' } : n);
      return { id: inv.id, email: inv.email, contact: inv.contact, data: { variant, firm, investor: { id: inv.id, contact: inv.contact }, subject: NS.mergeNotice(n.subject, inv, w.tenant, n, o), body: NS.mergeNotice(n.body, inv, w.tenant, n, o), activated: inv.onboarding.status === 'complete' } };
    });
  });
const portalOf = (fr) => fr.evaluate(() => location.href.split('#')[0].split('?')[0]);

/** The preview on screen against render(kind, data, { preview: true })'s message drawn the same way in the same page. */
async function previewMatches(fr, data) {
  const m = T.renderNode('notice', data, { preview: true });
  return fr.evaluate((html) => {
    const shown = document.querySelector('#nt-preview .nt-mail');
    if (!shown) return { ok: false, why: 'no .nt-mail in the preview' };
    const b = /<body style="([^"]*)">([\s\S]*)<\/body>/.exec(html);
    const d = document.createElement('div');
    d.className = shown.className;
    d.setAttribute('style', shown.getAttribute('style') || '');
    d.innerHTML = b ? b[2].replace(/(<a\b[^>]*?)\s+href="[^"]*"/g, '$1') : '';
    shown.parentNode.appendChild(d);
    const want = d.innerText;
    d.remove();
    return { ok: shown.innerText === want && want.length > 40, shown: shown.innerText.slice(0, 600), want: want.slice(0, 600) };
  }, m.html);
}
const logOf = (fr) => fr.evaluate(() => (window.CVPortal.state.ws.mailLog || []).slice());

/** The stand-in SMTP relay, a server that sends through it (single sponsor, MAIL_FROM) and a console connected to it. */
async function relayServer(S) {
  const smtp = await mod('server/test/smtp-fake.mjs');
  const relay = await smtp.fakeSmtp({});
  let sc;
  try {
    sc = await T.serverConsole(S, { env: { SMTP_HOST: '127.0.0.1', SMTP_PORT: String(relay.port), SMTP_ALLOW_PLAIN: '1', MAIL_FROM: 'notices@kestrel-mail.example' } });
  } catch (e) {
    await relay.close();
    throw e;
  }
  const close = sc.close;
  return Object.assign(sc, {
    relay,
    close: async () => {
      await close();
      await relay.close();
    }
  });
}
/** A relayed message's headers (unfolded) and its decoded text part. */
function parseMail(raw) {
  const [head, ...rest] = String(raw).split(/\r\n\r\n/);
  const headers = {};
  head.replace(/\r\n[ \t]+/g, ' ').split(/\r\n/).forEach((l) => {
    const i = l.indexOf(':');
    if (i > 0) headers[l.slice(0, i).toLowerCase()] = l.slice(i + 1).trim();
  });
  return { headers, body: rest.join('\r\n\r\n') };
}
const qpDecode = (s) => String(s).replace(/=\r\n/g, '').replace(/=([0-9A-F]{2})/g, (m, h) => String.fromCharCode(parseInt(h, 16)));
/** Every readable text of a relayed message (quoted-printable and base64 parts decoded). */
function mailText(raw) {
  const out = [qpDecode(raw)];
  String(raw).replace(/Content-Transfer-Encoding: base64\r\n(?:[^\r\n]+\r\n)*\r\n([A-Za-z0-9+/=\r\n]+)/gi, (m, b) => out.push(Buffer.from(b.replace(/\s+/g, ''), 'base64').toString('utf8')));
  return out.join('\n');
}

/** Requests the page made to the server (method and path), from the moment this is called. */
function watchRequests(page, base) {
  const seen = [];
  page.on('request', (r) => {
    if (r.url().startsWith(base)) seen.push(`${r.method()} ${r.url().slice(base.length)}`);
  });
  return seen;
}

async function managedNotices(S, origin) {
  const A = await L.open({ origin, browser: S.browser }, { context: DESKTOP });
  try {
    const page = A.page;
    await page.goto(`${origin}/index.html`);
    await page.evaluate(() => Object.keys(localStorage).forEach((k) => localStorage.removeItem(k)));
    await page.goto(`${origin}/index.html`);
    await page.waitForFunction(() => !!(window.CVPortal && window.CVPortal.app && window.CVPortal.state), null, { timeout: 30000 });
    await page.evaluate(() => window.CVPortal.app.setClient('kestrel-bay', 'console'));
    await page.waitForFunction(() => !!(window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === 'kestrel-bay'), null, { timeout: 30000 });
    await page.evaluate(() => {
      const el = document.getElementById('demo-role');
      if (el && Array.from(el.options).some((o) => o.value === 'staff')) {
        el.value = 'staff';
        el.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
    await page.waitForTimeout(300);
    await watchToasts(page);
    await openNotices(page);
    const view = await page.evaluate(() => {
      const v = document.querySelector('#view .cs-split');
      return { html: v ? v.innerHTML : '', text: v ? v.innerText : '' };
    });
    const preview = await page.evaluate(() => (document.getElementById('nt-preview') || {}).innerHTML || '');
    await send(page);
    await page.waitForTimeout(600);
    const t = await toasts(page);
    return { view, preview, toasts: t, errors: A.errors.slice() };
  } finally {
    await A.context.close();
  }
}

/**
 * A fund that can call capital (fixture: the sample's funds are fully paid in): the first closed-end fund with holders gets
 * every holder's commitment set to twice what they paid in. Resolves to the fund's id.
 */
const callableFund = (fr) =>
  L10.ws(fr, (w, arg, NS) => {
    const o = w.offerings.find((x) => !NS.ops.isOpen(x) && !(x.exit && x.exit.basis === 'exited') && w.investors.some((i) => i.positions.some((p) => p.offeringId === x.id)));
    w.investors.forEach((i) => i.positions.filter((p) => p.offeringId === o.id).forEach((p) => (p.commitment = Math.round(p.amount * 2))));
    return o.id;
  });

const parts = {
  'send-server': async ({ check, S }) => {
    const sc = await T.serverConsole(S);
    try {
      const fr = sc.page;
      await watchToasts(fr);
      await openNotices(fr);
      await draft(fr, { kind: 'quarterly' });
      const rs = await recipientsData(fr);
      check('the quarterly notice has recipients with addresses', rs.length > 1 && rs.every((r) => !!r.email), rs.map((r) => r.email));
      const portal = await portalOf(fr);
      const pv = await previewMatches(fr, Object.assign({}, rs[0].data, { portalUrl: portal }));
      check("the preview is emails.js's render of the first recipient's notice (the same words)", pv.ok, pv);
      const before = (await T.outbox(sc.srv, { workspace: 'kestrel-bay' })).length;
      await send(fr);
      const toast = await waitToast(fr, /^Notice posted to/);
      const msgs = (await T.outbox(sc.srv, { workspace: 'kestrel-bay' })).slice(before);
      check('the outbox holds one message per recipient', msgs.length === rs.length, { msgs: msgs.length, recipients: rs.length });
      const each = rs.map((r) => {
        const m = msgs.filter((x) => x.to === r.email)[0];
        const want = T.renderNode('notice', Object.assign({}, r.data, { portalUrl: portal }));
        return { email: r.email, ok: !!m && m.subject === r.data.subject && m.text === want.text, subject: m && m.subject, want: r.data.subject, text: m && String(m.text).slice(0, 300), wantText: want.text.slice(0, 300) };
      });
      check("each recipient's message has that recipient's subject and the rendered text", each.every((x) => x.ok), each.filter((x) => !x.ok).slice(0, 2));
      check("the toast starts 'Notice posted to' and says what the server did", /^Notice posted to \d+ investor portals?\. /.test(toast) && /(Emailed to|in the server’s outbox)/.test(toast), toast);
      check("the toast names the outbox (no sending service on this server): 'are in the server’s outbox'", toast.indexOf(`${rs.length} are in the server’s outbox`) >= 0 || toast.indexOf('Emailed to') >= 0, toast);
      const log = (await logOf(fr)).filter((e) => e.kind === 'notice');
      check("the workspace's sent log has one entry per recipient with the server's status", log.length === rs.length && log.every((e) => e.status === 'outbox' && rs.some((r) => r.id === e.investorId)), log.map((e) => [e.investorId, e.status]));
      check('no script error on the console', sc.A.errors.length === 0, sc.A.errors);
    } finally {
      await sc.close();
    }
  },

  'simulated-phone': async ({ check, S }) => {
    const { A, fr } = await T.framedConsole(S, 'phone');
    try {
      await L10.proveRefused(check, A, fr);
      await watchToasts(fr);
      await openNotices(fr);
      await draft(fr, { kind: 'quarterly' });
      const rs = await recipientsData(fr);
      const fit = await fr.evaluate(() => {
        const pv = document.querySelector('#nt-preview');
        const r = pv ? pv.getBoundingClientRect() : null;
        return { page: document.scrollingElement.scrollWidth, vw: window.innerWidth, pvRight: r ? Math.round(r.right) : -1, pvLeft: r ? Math.round(r.left) : -1, mail: !!document.querySelector('#nt-preview .nt-mail') };
      });
      check('the page and its preview fit at 390 px (no sideways scroll)', fit.mail && fit.page <= fit.vw && fit.pvRight <= fit.vw && fit.pvLeft >= 0, fit);
      await L10.wayOut(check, fr);
      await send(fr);
      const toast = await waitToast(fr, /^Notice posted to/);
      const N = rs.length;
      check('the toast is exactly the simulated sentence', toast === `Notice posted to ${N} investor portals. Email to ${N} investors ${SIM}.`, { toast, N });
      const log = (await logOf(fr)).filter((e) => e.kind === 'notice');
      check('N simulated sent-log entries', log.length === N && log.every((e) => e.status === 'simulated'), log.map((e) => e.status));
      check('the toast is honest (no bare claim of a send)', T.honest(toast), toast);
      await L10.quiet(check, A, fr);
    } finally {
      await A.context.close();
    }
  },

  'screen-refused': async ({ check, S }) => {
    const { A, fr } = await T.framedConsole(S, 'desktop');
    try {
      await L10.proveRefused(check, A, fr);
      await watchToasts(fr);
      await openNotices(fr);
      const E = T.emails();
      for (const body of ['Dear {first_name},\n\nPlease wire to routing 190000017 today.\n\n{firm}', 'Dear {first_name},\n\nYour portal password: x\n\n{firm}']) {
        const before = await fr.evaluate(() => ({ notices: (window.CVPortal.state.ws.notices || []).length, log: (window.CVPortal.state.ws.mailLog || []).length }));
        await draft(fr, { kind: 'custom', subject: 'An update', body });
        await L10.press(fr, '[data-action=notice-send]');
        await fr.waitForTimeout(300);
        if ((await fr.locator('[data-action=notice-send]').innerText()).indexOf('Confirm') === 0) await L10.press(fr, '[data-action=notice-send]');
        await fr.waitForTimeout(400);
        const want = E.screen(body).reason;
        const said = await fr.evaluate(() => {
          const r = document.getElementById('nt-refusal');
          const msg = document.getElementById('nt-body');
          return { text: r ? r.innerText.trim() : '', near: !!(r && msg && msg.closest('.cs-field') && msg.closest('.cs-field').contains(r)) };
        });
        check(`screen()'s sentence beside the message: ${want}`, said.text === want && said.near, said);
        const after = await fr.evaluate(() => ({ notices: (window.CVPortal.state.ws.notices || []).length, log: (window.CVPortal.state.ws.mailLog || []).length }));
        check('nothing is posted or logged', after.notices === before.notices && after.log === before.log, { before, after });
        const t = (await toasts(fr)).filter((x) => /^Notice posted/.test(x));
        check('no "Notice posted" toast', t.length === 0, t);
      }
      await L10.quiet(check, A, fr);
    } finally {
      await A.context.close();
    }
  },

  choices: async ({ check, S }) => {
    // no server: new documents turned off by one investor
    const { A, fr } = await T.framedConsole(S, 'desktop');
    try {
      await watchToasts(fr);
      await openNotices(fr);
      await draft(fr, { kind: 'documents' });
      const rs = await recipientsData(fr);
      const off = rs[1] || rs[0];
      await fr.evaluate((id) => {
        const NS = window.CVPortal;
        const inv = NS.state.ws.investors.find((i) => i.id === id);
        inv.emailPrefs = Object.assign({}, inv.emailPrefs || {}, { documents: false });
        NS.app.save(true);
      }, off.id);
      await send(fr);
      const toast = await waitToast(fr, /^Notice posted to/);
      const log = (await logOf(fr)).filter((e) => e.kind === 'notice');
      const mine = log.filter((e) => e.investorId === off.id);
      check("the investor who turned new-document emails off is logged 'unsubscribed', the others simulated", mine.length === 1 && mine[0].status === 'unsubscribed' && log.filter((e) => e.status === 'simulated').length === rs.length - 1, log.map((e) => [e.investorId, e.status]));
      const posted = await fr.evaluate(() => {
        const w = window.CVPortal.state.ws;
        return w.notices[w.notices.length - 1].recipients;
      });
      check('the notice is still posted to their portal', posted.indexOf(off.id) >= 0 && posted.length === rs.length, posted);
      check('the toast says one turned these emails off', toast === `Notice posted to ${rs.length} investor portals. Email to ${rs.length - 1} investors ${SIM}. 1 has turned these emails off.`, toast);
    } finally {
      await A.context.close();
    }
    // with the server: offering news turned off at the one-click address, read when Notices opens
    const sc = await relayServer(S);
    try {
      const fr2 = sc.page;
      await watchToasts(fr2);
      await fr2.evaluate((a) => {
        const NS = window.CVPortal;
        NS.state.ws.tenant.postalAddress = a;
        NS.app.save(true);
      }, ADDRESS);
      await openNotices(fr2);
      await draft(fr2, { kind: 'custom', audience: 'all', subject: 'Kestrel Bay Fund III is open', body: 'Dear {first_name},\n\nOur next fund is open for subscriptions.\n\n{firm}', news: true });
      const rs = await recipientsData(fr2);
      await send(fr2);
      await waitToast(fr2, /^Notice posted to/);
      const target = rs[0];
      const first = sc.relay.messages.find((m) => m.to.indexOf(target.email) >= 0);
      const stop = first ? (parseMail(first.data).headers['list-unsubscribe'] || '').replace(/^<|>$/g, '') : '';
      check('the first offering news reached the investor with a one-click address', !!stop, { to: target.email, relayed: sc.relay.messages.length });
      if (stop) {
        const r = await fetch(stop, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'List-Unsubscribe=One-Click' });
        check('the one-click address answers 200', r.status === 200, r.status);
      }
      const seen = watchRequests(fr2, sc.srv.base);
      await go(fr2, 'console-investors', '#view');
      await openNotices(fr2);
      await fr2.waitForTimeout(1200);
      check('opening Notices reads GET /v1/messages/preferences', seen.some((x) => /^GET \/v1\/messages\/preferences\?workspace=kestrel-bay/.test(x)), seen);
      const pref = await fr2.evaluate((id) => (window.CVPortal.state.ws.investors.find((i) => i.id === id).emailPrefs || {}).offering, target.id);
      check("the investor's offering choice is now off in the console", pref === false, pref);
      const n0 = sc.relay.messages.length;
      await draft(fr2, { kind: 'custom', audience: 'all', subject: 'Kestrel Bay Fund III closes soon', body: 'Dear {first_name},\n\nThe fund closes at the end of the month.\n\n{firm}', news: true });
      await send(fr2);
      const toast = await waitToast(fr2, /^Notice posted to/);
      await fr2.waitForTimeout(500);
      const again = sc.relay.messages.slice(n0);
      check('offering news is not emailed to them the second time', again.length === rs.length - 1 && !again.some((m) => m.to.indexOf(target.email) >= 0), { relayed: again.length, recipients: rs.length });
      const log = (await logOf(fr2)).filter((e) => e.kind === 'notice' && e.investorId === target.id);
      check("their sent-log entry says 'unsubscribed'", log.length === 2 && log[1].status === 'unsubscribed', log.map((e) => e.status));
      check('the toast says one turned these emails off', toast.indexOf('1 has turned these emails off.') >= 0, toast);
      check('no script error on the console', sc.A.errors.length === 0, sc.A.errors);
    } finally {
      await sc.close();
    }
  },

  'offering-news': async ({ check, S }) => {
    const { A, fr } = await T.framedConsole(S, 'desktop');
    try {
      await watchToasts(fr);
      await openNotices(fr);
      const ticks = {};
      for (const k of ['quarterly', 'documents', 'custom']) {
        await draft(fr, { kind: k });
        ticks[k] = await fr.evaluate(() => {
          const b = document.getElementById('nt-news');
          const l = b && b.closest('label');
          return l ? l.innerText.trim() : '';
        });
      }
      check('the tick is shown for the custom template only', ticks.custom === TICK && !ticks.quarterly && !ticks.documents, ticks);
      await fr.evaluate(() => {
        const NS = window.CVPortal;
        NS.state.ws.tenant.postalAddress = '';
        NS.app.save(true);
      });
      await draft(fr, { kind: 'custom', subject: 'Our next fund', body: 'Dear {first_name},\n\nOur next fund is open.\n\n{firm}', news: true });
      const before = await fr.evaluate(() => ({ notices: (window.CVPortal.state.ws.notices || []).length, log: (window.CVPortal.state.ws.mailLog || []).length }));
      await send(fr);
      const said = await fr.evaluate(() => ((document.getElementById('nt-refusal') || {}).innerText || '').trim());
      check('ticked without a postal address, Send shows the postal sentence', said === POSTAL, said);
      const after = await fr.evaluate(() => ({ notices: (window.CVPortal.state.ws.notices || []).length, log: (window.CVPortal.state.ws.mailLog || []).length }));
      check('and does nothing', after.notices === before.notices && after.log === before.log && !(await toasts(fr)).some((x) => /^Notice posted/.test(x)), { before, after });
      await L10.quiet(check, A, fr);
    } finally {
      await A.context.close();
    }
    const sc = await relayServer(S);
    try {
      const fr2 = sc.page;
      await watchToasts(fr2);
      await fr2.evaluate((a) => {
        const NS = window.CVPortal;
        NS.state.ws.tenant.postalAddress = a;
        NS.app.save(true);
      }, ADDRESS);
      await openNotices(fr2);
      await draft(fr2, { kind: 'custom', subject: 'Kestrel Bay Fund III is open', body: 'Dear {first_name},\n\nOur next fund is open for subscriptions.\n\n{firm}', news: true });
      const rs = await recipientsData(fr2);
      await send(fr2);
      const toast = await waitToast(fr2, /^Notice posted to/);
      await fr2.waitForTimeout(400);
      const got = sc.relay.messages.map((m) => ({ to: m.to, mail: parseMail(m.data), text: mailText(m.data) }));
      check('the server sent one message per recipient through the relay', got.length === rs.length, { relayed: got.length, recipients: rs.length, toast });
      const m = got[0] || { mail: { headers: {} }, text: '' };
      check('the message carries List-Unsubscribe (the one-click address) and List-Unsubscribe-Post', /^<https?:\/\/[^>]+\/unsubscribe\/[^>]+>$/.test(m.mail.headers['list-unsubscribe'] || '') && m.mail.headers['list-unsubscribe-post'] === 'List-Unsubscribe=One-Click', m.mail.headers);
      check("its text has the stop line and the firm's postal address", /To stop invitations to new offerings from /.test(m.text) && m.text.indexOf(ADDRESS) >= 0, m.text.slice(0, 1200));
      check('the toast says Emailed to', /^Notice posted to \d+ investor portals?\. Emailed to \d+ investors?\./.test(toast), toast);
      check('no script error on the console', sc.A.errors.length === 0, sc.A.errors);
    } finally {
      await sc.close();
    }
  },

  'call-server': async ({ check, S }) => {
    const sc = await T.serverConsole(S);
    try {
      const fr = sc.page;
      await watchToasts(fr);
      await callableFund(fr);
      await go(fr, 'console-calls', '#view');
      const can = await fr.evaluate(() => window.CVPortal.ops.callable(window.CVPortal.state.ws).length);
      check('the sample has a fund that can call capital', can > 0, can);
      await L10.press(fr, '[data-action=call-new]');
      await fr.waitForSelector('[data-action=call-issue]', { timeout: 10000 });
      const before = (await T.outbox(sc.srv, { workspace: 'kestrel-bay' })).length;
      await L10.press(fr, '[data-action=call-issue]');
      const toast = await waitToast(fr, /^Call \d+ issued/);
      const call = await fr.evaluate(() => {
        const w = window.CVPortal.state.ws;
        const c = w.calls[w.calls.length - 1];
        return { id: c.id, number: c.number, due: c.due, items: c.items.map((it) => ({ id: it.investorId, cents: it.cents, email: w.investors.find((i) => i.id === it.investorId).email })) };
      });
      await fr.waitForTimeout(500);
      const msgs = (await T.outbox(sc.srv, { workspace: 'kestrel-bay' })).slice(before);
      const E = T.emails();
      const dueLong = E.longDate(call.due);
      const each = call.items.map((it) => {
        const m = msgs.filter((x) => x.to === it.email)[0];
        const amount = '$' + (it.cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        const all = m ? `${m.subject}\n${m.text}\n${m.html}` : '';
        const t = m ? `${m.subject}\n${m.text}` : '';
        return { email: it.email, ok: !!m && new RegExp(`[Cc]apital call ${call.number}\\b`).test(t) && t.indexOf(amount) >= 0 && t.indexOf(dueLong) >= 0 && t.indexOf('We never change wire instructions by email') >= 0, digits: /\b\d{9}\b|\d{8,}/.test(all.replace(/https?:\/\/\S+/g, '').replace(/#[0-9A-Fa-f]{6}\b/g, '')), amount, subject: m && m.subject };
      });
      check('one call email per investor of the call', msgs.length === call.items.length, { msgs: msgs.length, items: call.items.length });
      check("each holds the call number, that investor's amount, the due date and the wire line", each.every((x) => x.ok), each.filter((x) => !x.ok).slice(0, 2));
      check('no 9-digit or 8-plus-digit number in any call email', each.every((x) => !x.digits), each.filter((x) => x.digits).map((x) => x.email));
      check("the toast after issuing says what the server did", /Investors see the notice and wire instructions in their portals\. /.test(toast) && /(Emailed to|in the server’s outbox)/.test(toast), toast);
      // one investor pays; the reminder goes to the others only
      const paid = call.items[0];
      await fr.evaluate(({ cid, inv }) => {
        const NS = window.CVPortal;
        const c = NS.state.ws.calls.find((x) => x.id === cid);
        NS.ops.receive(NS.state.ws, c, inv);
        NS.app.render();
      }, { cid: call.id, inv: paid.id });
      await go(fr, 'console-calls', '#view');
      await fr.evaluate((id) => {
        window.CVPortal.state.ui.calls.view = id;
        window.CVPortal.app.render();
      }, call.id);
      await fr.waitForSelector(`[data-action=call-remind][data-id="${call.id}"]`, { timeout: 10000 });
      const b2 = (await T.outbox(sc.srv, { workspace: 'kestrel-bay' })).length;
      await L10.press(fr, `[data-action=call-remind][data-id="${call.id}"]`);
      const t2 = await waitToast(fr, /^Reminder posted to/);
      await fr.waitForTimeout(500);
      const rem = (await T.outbox(sc.srv, { workspace: 'kestrel-bay' })).slice(b2);
      const unpaid = call.items.slice(1).map((x) => x.email);
      check('the reminder emails only the investors who have not paid', rem.length === unpaid.length && rem.every((m) => unpaid.indexOf(m.to) >= 0) && !rem.some((m) => m.to === paid.email), { rem: rem.map((m) => m.to), unpaid, paid: paid.email });
      check('the reminder is the reminder text', rem.every((m) => /^Reminder: capital call /.test(m.subject) && /has not yet been received/.test(m.text)), rem.map((m) => m.subject));
      check('the reminder toast says what the server did', /^Reminder posted to \d+ investor portals?\. /.test(t2) && /(Emailed to|in the server’s outbox)/.test(t2), t2);
      const log = (await logOf(fr)).filter((e) => e.kind === 'capital_call' || e.kind === 'capital_call_reminder');
      check('the sent log has the call and the reminder entries with the server status', log.length === call.items.length + unpaid.length && log.every((e) => e.status === 'outbox'), log.map((e) => [e.kind, e.status]));
      check('no script error on the console', sc.A.errors.length === 0, sc.A.errors);
    } finally {
      await sc.close();
    }
  },

  'call-simulated': async ({ check, S }) => {
    const { A, fr } = await T.framedConsole(S, 'desktop');
    try {
      await L10.proveRefused(check, A, fr);
      await watchToasts(fr);
      await callableFund(fr);
      await go(fr, 'console-calls', '#view');
      await L10.press(fr, '[data-action=call-new]');
      await fr.waitForSelector('[data-action=call-issue]', { timeout: 10000 });
      await L10.press(fr, '[data-action=call-issue]');
      const toast = await waitToast(fr, /^Call \d+ issued/);
      const n = await fr.evaluate(() => {
        const w = window.CVPortal.state.ws;
        return w.calls[w.calls.length - 1].items.length;
      });
      check("the toast includes 'Email to N investors (simulated in this demo).'", toast.indexOf(`Email to ${n} investors ${SIM}.`) >= 0, { toast, n });
      check('the toast is honest', T.honest(toast), toast);
      const log = (await logOf(fr)).filter((e) => e.kind === 'capital_call');
      check('N simulated sent-log entries', log.length === n && log.every((e) => e.status === 'simulated'), log.map((e) => e.status));
      await L10.quiet(check, A, fr);
    } finally {
      await A.context.close();
    }
  },

  'given-name': async ({ check, S }) => {
    const { A, fr } = await T.framedConsole(S, 'desktop');
    try {
      await openNotices(fr);
      await draft(fr, { kind: 'quarterly' });
      const first = (await recipientsData(fr))[0];
      await fr.evaluate((id) => {
        const NS = window.CVPortal;
        NS.state.ws.investors.find((i) => i.id === id).contact = 'Shah, Anita';
        NS.app.save(true);
        NS.app.render();
      }, first.id);
      await fr.waitForTimeout(300);
      const pv = await fr.evaluate(() => ((document.querySelector('#nt-preview .nt-mail') || {}).innerText || ''));
      check("'Shah, Anita' gets 'Dear Anita,' in the self-serve preview", pv.indexOf('Dear Anita,') >= 0 && pv.indexOf('Dear Shah') < 0, pv.slice(0, 300));
      await L10.quiet(check, A, fr);
    } finally {
      await A.context.close();
    }
  },

  'managed-same': async ({ check, S }) => {
    const base = T.baseRoot();
    const srv = await T.serveDir(base.dir);
    try {
      const mine = await managedNotices(S, S.origin);
      const theirs = await managedNotices(S, srv.origin);
      check('the managed Notices page is byte-identical to the base tree', mine.view.html === theirs.view.html && mine.view.html.length > 500, { mine: mine.view.text.slice(0, 300), base: theirs.view.text.slice(0, 300) });
      check('its preview for the first investor is byte-identical', mine.preview === theirs.preview && mine.preview.length > 100, { mine: mine.preview.slice(0, 300), base: theirs.preview.slice(0, 300) });
      check('the toast after Send is byte-identical', JSON.stringify(mine.toasts) === JSON.stringify(theirs.toasts) && mine.toasts.length === 1, { mine: mine.toasts, base: theirs.toasts });
      check('no script error in either tree', mine.errors.length === 0 && theirs.errors.length === 0, mine.errors.concat(theirs.errors));
    } finally {
      await srv.close();
      if (base.made) fs.rmSync(base.dir, { recursive: true, force: true });
    }
  }
};

L.runParts(parts, { name: 'NOTICES MAIL', unit: 'parts', flag: '--only', browser: true });
