// gate: browser
// last "WALK17: PASS (parts run: 4)"
// Plan 17-07 (CRM-14, CRM-15; the owner's checkpoint C-01 prepared): the whole CRM path walked on the merged tree with the
// CRM stand-in only (lib17.hub, server/test/hubspot-fake.mjs) and the SMTP stand-in (server/test/smtp-fake.mjs). No real
// CRM account, no real key, no paid call; never-issued fixtures only (lib17.planted, example addresses). Each part starts
// its own served portal (lib17.served, a fresh DATA_KEY) and its own stand-ins. Nothing typed or opened is printed.
// Parts:
//   flow         1280x800: the Owner connects (the Access key), keeps the suggested map, 'Start syncing'; a Staff person
//                opens the invite dialog, 'Choose from your CRM', picks the planted lead, chooses an offering, sends; the
//                investor opens the invitation the SMTP stand-in caught and starts onboarding (Welcome, then 'Create your
//                login', which is POST /v1/invite/login): within 5 s of the login the stand-in deal is at the Started
//                mapping and associated with the lead's own contact (one contact for the address); the Owner adds a
//                co-investor with an example address on the Investors page: a second contact, associated with the same
//                deal (D-05); the investor stops offering emails through the caught message's link: the contact's
//                portal_offering_emails_off becomes 'true' (D-03); the Owner approves the investor's subscription and
//                records its funding on the Requests page: the deal reaches the Funded mapping with the amount; the
//                sync log lists each write; 'Download CRM file' gives the investor and the co-investor ('yes' in the last
//                column for the investor); 'Disconnect', then "Forget this CRM's records": GET /v1/crm counts are 0 and
//                the server holds no link and no log entry of the firm
//   white-label  the flow up to the funded deal, then: every console menu page (.cs-nav links) and every investor portal
//                page (#pt-nav links): lib17.vendorHits over #view minus #iv-crm is empty and WORD_RE finds nothing (the
//                console's own 'Resend' buttons taken out and checked apart, as crm-leads.js and crm-console.js do);
//                every message the SMTP stand-in caught has no vendorHits; server/lib/help-guide.mjs has none; FIRST the
//                stand-in holds a contact for the planted investor's email and the co-investor's and at least one deal,
//                then no stand-in request body holds a planted secret of the investor
//   phone        390x844 with touch: the flow again, every press a tap, with the same stand-in results; no horizontal
//                overflow on any screen of it; a way out on screen
//   preview      the built preview (P17_PREVIEW, default <scratch>/build/b17, from .planning/tools/preview/build.py),
//                served by a local static server, its diy-portal.html in a sandboxed frame that refuses every connection,
//                at 390x844: Integrations shows 'Connecting your CRM needs your integration server.' and
//                'Download CRM file' (a download happens); the invite dialog has no 'Choose from your CRM'; zero
//                requests to any /v1/ path and zero policy refusals
//   NODE_PATH=$(npm root -g) P6_OUT=<folder> P6_SHOTS=<folder> node walk17.js [--part flow,white-label,phone,preview]
// Screenshots: <P6_OUT>/shots-walk17 (walk17-<part>-<n>-<screen>.png), copied to P6_SHOTS by phase 6's harness.
// The last line is "WALK17: PASS (parts run: N)" or "WALK17: FAIL (parts run: N) - <failed parts>".
'use strict';
process.env.GATE_FRESH = '1'; // every part runs each time
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { pathToFileURL } = require('url');
const L = require('./lib17.js');
const L6 = require(path.join(L.P6, 'lib.js'));
const T13 = require(path.join(L.P13, 'checks/lib13.js'));
const L10 = T13.L10;

const FIRM = 'Harbor Ridge Capital';
const SHOTS = path.join(L6.OUT, 'shots-walk17');
const PREVIEW = process.env.P17_PREVIEW || path.join(L6.SCRATCH, 'build', 'b17');
const DESK = { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, acceptDownloads: true };
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, acceptDownloads: true };
const LEAD = { first: 'Lena', last: 'Lead' };
const PL = L.planted('HR-1717', `${LEAD.first} ${LEAD.last}`); // the investor's never-sent fields and their values
const EMAIL = PL.investor.email; // lena.lead@investor.example
// The never-sent fields put on the investor's record. Full taxpayer numbers are left out: the server refuses to store them
// in a workspace at all (SE-11, 400 'A full taxpayer number cannot be saved in the workspace.'), so they cannot be sent.
const TIN_KEY = /^(tin|ftin|ssn|ein|itin|usTin|w8UsTin|ownerTin|e8UsTin|e8Owner\d{1,2}Tin)$/;
const PLANT = Object.fromEntries(Object.entries(PL.investor).filter(([k]) => !['id', 'contact', 'title', 'type', 'email'].includes(k) && !TIN_KEY.test(k)));
const SECRETS = PL.secrets.filter((x) => JSON.stringify(PLANT).indexOf(JSON.stringify(x).slice(1, -1)) >= 0);
const CO = { first: 'Cora', last: 'Coinvest', email: 'cora.coinvest@coinvestor.example' };
const OFFER = { id: 'hr-open', name: 'Harbor Ridge Open Fund', shortName: 'Open Fund' };
const CENTS = 25000000; // the subscription: $250,000.00
const W = {
  connected: 'Connected to HubSpot account 990001 (crm-standin.example).',
  noServer: 'Connecting your CRM needs your integration server.',
  lead: 'Choose from your CRM',
  file: 'Download CRM file',
  forget: "Forget this CRM's records"
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(page, fn, arg, ms) {
  try {
    await page.waitForFunction(fn, arg, { timeout: ms || 15000 });
    return true;
  } catch (e) {
    return false;
  }
}
async function poll(fn, ms) {
  const end = Date.now() + (ms || 5000);
  for (;;) {
    if (await fn()) return true;
    if (Date.now() > end) return false;
    await sleep(100);
  }
}
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** A press: a tap on a touch screen, else a click; the element scrolled into view first. */
async function press(loc, touch) {
  await loc.waitFor({ state: 'visible', timeout: 15000 });
  await loc.scrollIntoViewIfNeeded();
  if (touch) await loc.tap();
  else await loc.click();
}
const button = (page, where, words) => page.locator(`${where} button`, { hasText: new RegExp(`^\\s*${esc(words)}\\s*$`) }).first();
const toastsGone = (page) => page.waitForFunction(() => !document.querySelector('#toasts > *'), null, { timeout: 12000 }).catch(() => {});
/** The page's width fits the screen (no horizontal overflow). */
const overflow = (page) => page.evaluate(() => ({ sw: document.scrollingElement.scrollWidth, w: innerWidth }));

/** Fixed CSV parse (the file's own rule: CRLF lines, quoted cells with doubled quotes). */
function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') {
      row.push(cell);
      cell = '';
    } else if (c === '\r' && text[i + 1] === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
      i++;
    } else cell += c;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

/**
 * The firm: the stand-ins (CRM, with the planted investor as a lead; SMTP), the served portal sending through the SMTP
 * stand-in, the Owner (full session, email confirmed, the firm's sending address ready as investor-signin.js sets it) and
 * the workspace saved from the console with the sample's offerings, an example postal address and one raising open-ended
 * fund (so a subscription is funded, not only countersigned).
 */
async function firm(S, ctx) {
  const smtp = await import(pathToFileURL(path.join(L.ROOT, 'server/test/smtp-fake.mjs')).href);
  const relay = await smtp.fakeSmtp({});
  const hub = await L.hub();
  const leadId = '990000077001';
  hub.contacts.set(leadId, { id: leadId, properties: { firstname: LEAD.first, lastname: LEAD.last, email: EMAIL, lifecyclestage: 'lead' } });
  const srv = await L.served({ hub, env: { SMTP_HOST: '127.0.0.1', SMTP_PORT: String(relay.port), SMTP_ALLOW_PLAIN: '1', MAIL_FROM: 'notices@platform-mail.example' } });
  const up = await L.owner(srv, FIRM);
  srv.server.store.put('senders', { id: up.workspace, workspace: up.workspace, address: 'notices@harborridge.example', domain: 'harborridge.example', status: 'ready', records: [] });
  const contexts = [];
  const f = { smtp, relay, hub, srv, up, leadId, contexts, map: null, invId: '', dealId: '' };
  f.close = async () => {
    for (const c of contexts) await c.close().catch(() => {});
    await srv.close();
    await hub.close();
    await relay.close();
  };
  try {
    const A = await srv.open(S, up.cookie, { context: ctx });
    contexts.push(A.context);
    f.A = A;
    A.page.on('dialog', (d) => d.dismiss().catch(() => {}));
    await A.page.goto(srv.base + '/#console');
    await until(A.page, (id) => !!(window.CVPortal && window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === id && document.querySelector('#view .cs-main')), up.workspace, 30000);
    await A.page.evaluate((o) => {
      const NS = window.CVPortal;
      const seed = NS.seedWorkspace(NS.TENANTS.find((t) => t.id === 'kestrel-bay'));
      const ws = NS.state.ws;
      ws.offerings = JSON.parse(JSON.stringify(seed.offerings));
      const x = JSON.parse(JSON.stringify(seed.offerings[0]));
      Object.assign(x, { id: o.id, name: o.name, shortName: o.shortName, type: 'Hedge fund', status: 'Raising' });
      ws.offerings.push(x);
      ws.tenant.postalAddress = '100 Example Plaza, Suite 1, New York, NY 10001';
      NS.app.save(true);
    }, OFFER);
    await poll(() => {
      const got = srv.opened(up.workspace);
      return !!(got && (got.ws.offerings || []).some((o) => o.id === OFFER.id));
    }, 10000);
    return f;
  } catch (e) {
    await f.close();
    throw e;
  }
}

/** A console page reloaded, so it holds the server's current workspace (another person may have saved since). */
async function fresh(page, f, hash) {
  await page.goto(f.srv.base + '/#' + hash);
  await page.reload();
  await until(page, (id) => !!(window.CVPortal && window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === id && document.querySelector('#view .cs-main')), f.up.workspace, 30000);
  await page.waitForTimeout(400);
}
/** The CRM panel's text and sync log. */
const panelOf = (page) =>
  page.evaluate(() => {
    const el = document.getElementById('iv-crm');
    return el ? { text: el.innerText, log: Array.from(el.querySelectorAll('.crm-log li')).map((li) => li.innerText.trim()), buttons: Array.from(el.querySelectorAll('button')).map((b) => b.textContent.trim()) } : null;
  });
const panelHas = (page, words, ms) => until(page, (w) => !!document.getElementById('iv-crm') && document.getElementById('iv-crm').innerText.indexOf(w) >= 0, words, ms);
const contactsFor = (hub, email) => Array.from(hub.contacts.values()).filter((c) => String(c.properties.email || '').toLowerCase() === email);
const dealsOf = (hub, contactId) => Array.from(hub.deals.values()).filter((d) => hub.associations.has(`${d.id}:${contactId}`));
const mailTo = (f, email) => f.relay.messages.filter((m) => m.to.includes(email)).map((m) => f.smtp.parts(m.data).text || '');

/**
 * One person's invitation of the CRM's lead from the invite dialog (Staff in the walk): 'Choose from your CRM', the lead,
 * the offering, Send. { ok: the dialog was used to the end, saved: the console's save of the new investor reached the
 * server }.
 */
async function invite(check, f, sp, B, who, tag, touch, shotOf) {
  const { srv, up } = f;
  await press(sp.locator('#view [data-action="invite-toggle"]').first(), touch);
  await until(sp, () => !!document.querySelector('#view form[data-form="invite-one"]'), null, 8000);
  const lb = await until(sp, (b) => Array.from(document.querySelectorAll('#view [data-action="iv-crm-leads"]')).some((x) => x.textContent.trim() === b && x.offsetParent), W.lead, 10000);
  check(`${tag}: ${who}'s invite dialog shows '${W.lead}'`, lb);
  if (!lb) return { ok: false };
  await press(sp.locator('#view [data-action="iv-crm-leads"]').first(), touch);
  const listed = await until(sp, (id) => !!document.querySelector(`#view [data-action="iv-crm-pick"][data-id="${id}"]`), f.leadId, 10000);
  check(`${tag}: ${who}: the CRM's lead is listed`, listed);
  await shotOf(sp, B, `${who.toLowerCase()}-lead-list`);
  if (!listed) return { ok: false };
  await press(sp.locator(`#view [data-action="iv-crm-pick"][data-id="${f.leadId}"]`), touch);
  await until(sp, () => !document.querySelector('#view [data-action="iv-crm-pick"]'), null, 5000);
  const filled = await sp.evaluate(() => ({ first: document.getElementById('iv-contact').value, last: document.getElementById('iv-last').value, email: document.getElementById('iv-email').value }));
  check(`${tag}: ${who}: picking the lead fills the name and email`, filled.first === LEAD.first && filled.last === LEAD.last && filled.email === EMAIL, filled);
  await sp.evaluate(() => {
    const d = document.getElementById('iv-more');
    if (d) d.open = true;
  });
  await sp.selectOption('#iv-off', OFFER.id);
  await sp.evaluate(() => document.querySelectorAll('#toasts .toast').forEach((x) => x.remove()));
  await press(sp.locator('#view form[data-form="invite-one"] button[type=submit]'), touch);
  const sent = await until(sp, () => Array.from(document.querySelectorAll('#toasts .toast')).some((x) => /Invitation (emailed|for)/.test(x.innerText)), null, 20000);
  const said = await sp.evaluate(() => Array.from(document.querySelectorAll('#toasts .toast')).map((x) => x.innerText));
  check(`${tag}: ${who} sends the invitation`, sent, said);
  const saved = await poll(() => {
    const got = srv.opened(up.workspace);
    const inv = got && (got.ws.investors || []).find((x) => String(x.email || '').toLowerCase() === EMAIL);
    if (inv) f.invId = inv.id;
    return !!inv;
  }, 10000);
  check(`${tag}: ${who}'s console save of the new investor reaches the server`, saved, said);
  const server = srv.server.store.list('invitations').filter((r) => r.workspace === up.workspace && r.crmContactId === f.leadId);
  check(`${tag}: ${who}: the server's invitation holds the lead's id`, server.length >= 1, server.length);
  await shotOf(sp, B, `${who.toLowerCase()}-invited`);
  return { ok: true, saved };
}

/**
 * The whole owner path (the flow part; white-label and phone run it too). tag names the screenshots; touch makes every
 * press a tap; screens collects each screen's overflow reading (phone). upTo 'funded' stops after the funded deal.
 */
async function walk(check, S, f, { tag, ctx, touch, upTo }) {
  const { srv, hub, up } = f;
  const A = f.A;
  const page = A.page;
  let n = 0;
  const screens = [];
  async function shot(name) {
    fs.mkdirSync(SHOTS, { recursive: true });
    await toastsGone(page);
    const o = await overflow(page);
    screens.push(Object.assign({ name }, o));
    await page.screenshot({ path: path.join(SHOTS, `walk17-${tag}-${String(++n).padStart(2, '0')}-${name}.png`), fullPage: true });
  }
  async function shotOf(p, A2, name) {
    fs.mkdirSync(SHOTS, { recursive: true });
    await p.waitForFunction(() => !document.querySelector('#toasts > *'), null, { timeout: 12000 }).catch(() => {});
    const o = await overflow(p);
    screens.push(Object.assign({ name }, o));
    await p.screenshot({ path: path.join(SHOTS, `walk17-${tag}-${String(++n).padStart(2, '0')}-${name}.png`), fullPage: true });
  }

  /* 1. The Owner connects, keeps the suggested map, starts syncing. */
  await fresh(page, f, 'console-integrations');
  await until(page, () => !!document.getElementById('crm-key'), null, 20000);
  await shot('integrations-not-connected');
  const key = hub.addKey();
  await page.locator('#crm-key').scrollIntoViewIfNeeded();
  if (touch) await page.locator('#crm-key').tap();
  await page.fill('#crm-key', key);
  await press(button(page, '#iv-crm', 'Connect'), touch);
  const conn = await panelHas(page, W.connected, 20000);
  check(`${tag}: the Owner connects with the Access key: '${W.connected}'`, conn, conn ? '' : ((await panelOf(page)) || {}).text);
  const html = await page.evaluate(() => document.documentElement.outerHTML);
  check(`${tag}: the key is nowhere in the page after Connect`, html.indexOf(key) < 0);
  await until(page, () => !!document.getElementById('crm-stage-funded') && document.getElementById('crm-stage-funded').options.length > 1, null, 15000);
  const sug = (await srv.call('GET', '/v1/crm/pipelines', { cookie: up.cookie })).body;
  const shown = await page.evaluate(() => ({ pipeline: (document.getElementById('crm-pipeline') || {}).value, stages: ['invited', 'started', 'signed', 'accredited', 'funded', 'cancelled'].map((k) => (document.getElementById(`crm-stage-${k}`) || {}).value) }));
  f.map = sug && sug.suggested && sug.suggested[shown.pipeline];
  check(`${tag}: the suggested map is preselected and kept`, !!f.map && ['invited', 'started', 'signed', 'accredited', 'funded', 'cancelled'].every((k, i) => shown.stages[i] === f.map[k]), { shown, want: f.map });
  await shot('integrations-connected-map');
  await press(button(page, '#iv-crm', 'Start syncing'), touch);
  const syncing = await until(page, () => Array.from(document.querySelectorAll('#iv-crm button')).some((b) => b.textContent.trim() === 'Sync now'), null, 15000);
  const v1 = (await srv.call('GET', '/v1/crm', { cookie: up.cookie })).body;
  check(`${tag}: 'Start syncing' turns syncing on ('Sync now' shown)`, syncing && !!v1 && v1.settings && v1.settings.on === true, v1 && v1.settings);
  await shot('integrations-syncing');
  if (!f.map) return { screens };

  /* 2. A Staff person invites the lead from the CRM. */
  const staff = await srv.person(up.workspace, 'team');
  const staffCookie = await srv.fullSession(staff.cookie);
  const B = await srv.open(S, staffCookie, { context: ctx });
  f.contexts.push(B.context);
  const sp = B.page;
  sp.on('dialog', (d) => d.dismiss().catch(() => {}));
  await fresh(sp, f, 'console-investors');
  check(`${tag}: Staff is signed in as Staff`, (await sp.evaluate(() => window.CVPortal.state.role)) === 'team');
  const first = await invite(check, f, sp, B, 'Staff', tag, touch, shotOf);
  await B.context.close().catch(() => {});
  if (!first.ok) return { screens };
  if (!first.saved) {
    // Finding (17-07 walkthrough, failure 1): the rest of the walk is still proven, with the Owner sending the same invitation.
    console.log(`NOTE ${tag}: Staff's save of the new investor did not reach the server; the Owner sends the same invitation to go on with the walk`);
    await fresh(page, f, 'console-investors');
    const again = await invite(check, f, page, A, 'Owner', tag, touch, shotOf);
    if (!again.ok || !again.saved) return { screens };
  }
  const mail = await poll(() => mailTo(f, EMAIL).some((t) => /#invite-[A-Za-z0-9_-]+/.test(t)), 15000);
  check(`${tag}: the SMTP stand-in caught the investor's invitation`, mail);
  if (!mail) return { screens };

  /* The investor's never-sent fields, as onboarding would have gathered them, saved by the Owner (fixture: lib17.planted). */
  await fresh(page, f, 'console-investors');
  await page.evaluate(
    ({ id, extra }) => {
      const NS = window.CVPortal;
      const inv = NS.state.ws.investors.find((x) => x.id === id);
      Object.assign(inv, extra);
      NS.app.save(true);
    },
    { id: f.invId, extra: PLANT }
  );
  const planted = await poll(() => {
    const got = srv.opened(up.workspace);
    const inv = got && got.ws.investors.find((x) => x.id === f.invId);
    return !!inv && SECRETS.every((x) => JSON.stringify(inv).indexOf(JSON.stringify(x).slice(1, -1)) >= 0);
  }, 10000);
  check(`${tag}: the investor's never-sent fields (${SECRETS.length} never-issued values; full taxpayer numbers aside, which the server refuses to store) are saved on the server`, planted);

  /* 3. The investor opens the invitation and starts onboarding. */
  const text = mailTo(f, EMAIL).filter((t) => /#invite-/.test(t)).pop();
  const inviteLink = text.match(/https?:\/\/\S+#invite-[A-Za-z0-9_-]+/)[0];
  const stop = (text.match(/https?:\/\/\S+#unsubscribe-[A-Za-z0-9_.-]+/) || [''])[0];
  const C = await srv.open(S, '', { context: ctx });
  f.contexts.push(C.context);
  f.C = C;
  const ip = C.page;
  await ip.goto(inviteLink);
  const welcome = await until(ip, () => !!document.getElementById('ob-esignConsent'), null, 20000);
  check(`${tag}: the invitation link opens the investor's Welcome step`, welcome, welcome ? '' : await ip.evaluate(() => document.body.innerText.slice(0, 300)));
  await shotOf(ip, C, 'investor-welcome');
  if (!welcome) return { screens };
  await press(ip.locator('#ob-esignConsent'), touch);
  await press(ip.locator('button[type=submit]').first(), touch);
  const login = await until(ip, () => !!document.getElementById('ob-password'), null, 15000);
  check(`${tag}: 'Get started' opens 'Create your login'`, login);
  if (!login) return { screens };
  const pw = srv.letters(18);
  await ip.fill('#ob-password', pw);
  await ip.fill('#ob-password2', pw);
  await shotOf(ip, C, 'investor-create-login');
  const loginRes = ip.waitForResponse((r) => r.url().endsWith('/v1/invite/login') && r.request().method() === 'POST', { timeout: 20000 }).catch(() => null);
  await press(ip.locator('button[type=submit]').first(), touch);
  const lr = await loginRes;
  const t0 = Date.now();
  check(`${tag}: the investor's login is made (POST /v1/invite/login)`, !!lr && lr.status() === 201, lr && lr.status());
  const started = await poll(() => {
    const cs = contactsFor(hub, EMAIL);
    const ds = cs.length === 1 ? dealsOf(hub, cs[0].id) : [];
    if (ds.length === 1) f.dealId = ds[0].id;
    return cs.length === 1 && cs[0].id === f.leadId && ds.length === 1 && ds[0].properties.dealstage === f.map.started;
  }, 5000);
  const ms = Date.now() - t0;
  const cs1 = contactsFor(hub, EMAIL);
  check(`${tag}: within 5 s the deal is at the Started mapping ('${f.map.started}'), associated with the lead's own contact, one contact for the address`, started, { ms, contacts: cs1.map((c) => c.id), deals: Array.from(hub.deals.values()).map((d) => d.properties.dealstage) });
  console.log(`NOTE ${tag}: the deal reached '${f.map.started}' ${started ? ms + ' ms' : 'not within 5 s'} after the investor's login`);
  await ip.waitForTimeout(800);
  await shotOf(ip, C, 'investor-onboarding-next-step');
  if (!started) return { screens };

  /* 4. The Owner adds a co-investor on the Investors page. */
  await fresh(page, f, 'console-investors');
  await press(page.locator(`#view [data-action="co-record"][data-id="${f.invId}"]`), touch);
  await until(page, () => !!document.querySelector('#dlg[open] [data-action="co-add"]'), null, 10000);
  await shot('owner-account-dialog');
  await press(page.locator('#dlg [data-action="co-add"]').first(), touch);
  await until(page, () => !!document.getElementById('co-first'), null, 10000);
  await page.fill('#co-first', CO.first);
  await page.fill('#co-last', CO.last);
  await page.fill('#co-email', CO.email);
  await shot('owner-add-co-investor');
  await press(page.locator('#dlg form[data-form="co-save"] button[type=submit]'), touch);
  const co = await poll(() => {
    const c = contactsFor(hub, CO.email);
    return c.length === 1 && hub.associations.has(`${f.dealId}:${c[0].id}`);
  }, 15000);
  check(`${tag}: the co-investor becomes a second contact, associated with the same deal (D-05)`, co, { contacts: contactsFor(hub, CO.email).map((c) => c.id), deals: hub.deals.size });
  await shot('owner-co-investor-added');
  const x = page.locator('#dlg[open] [data-action="close-dialog"]').first();
  if (await x.count()) await press(x, touch);

  /* 5. The investor stops offering emails through the caught message's link. */
  check(`${tag}: the caught invitation carries the stop link`, !!stop);
  if (stop) {
    await ip.goto(stop);
    const there = await until(ip, () => Array.from(document.querySelectorAll('[data-action="unsub-stop"]')).some((b) => b.offsetParent), null, 15000);
    await shotOf(ip, C, 'investor-stop-offering-emails');
    if (there) await press(ip.locator('[data-action="unsub-stop"]'), touch);
    const done = await until(ip, () => /Done\. Invitations to new offerings will no longer be emailed to you\./.test(document.body.innerText), null, 15000);
    check(`${tag}: the investor's stop link says 'Done.'`, there && done);
    await shotOf(ip, C, 'investor-stopped');
    const off = () => (contactsFor(hub, EMAIL)[0] || { properties: {} }).properties.portal_offering_emails_off === 'true';
    const alone = await poll(off, 8000);
    console.log(`NOTE ${tag}: the opt-out ${alone ? 'reached the CRM by itself' : 'did not reach the CRM within 8 s by itself (no run is started by the stop link); the Owner presses Sync now'}`);
    if (!alone) {
      await fresh(page, f, 'console-integrations');
      await press(button(page, '#iv-crm', 'Sync now'), touch);
    }
    check(`${tag}: the contact's portal_offering_emails_off becomes 'true' (D-03)`, await poll(off, 15000), (contactsFor(hub, EMAIL)[0] || {}).properties);
  }

  /* 6. The Owner approves the investor's subscription and records its funding. */
  await fresh(page, f, 'console-requests');
  await page.evaluate(
    ({ id, offeringId, cents, name }) => {
      const NS = window.CVPortal;
      const ws = NS.state.ws;
      const day = new Date().toISOString().slice(0, 10);
      ws.requests = ws.requests || [];
      // the investor's submitted and e-signed subscription, as their portal records it (fixture)
      ws.requests.push({ id: 'rq-walk17', type: 'subscription', investorId: id, offeringId, cents, status: 'pending', submitted: day, dealing: day, signedAt: new Date().toISOString(), signedBy: name });
      NS.app.save(true);
      NS.app.render();
    },
    { id: f.invId, offeringId: OFFER.id, cents: CENTS, name: `${LEAD.first} ${LEAD.last}` }
  );
  await poll(() => {
    const got = srv.opened(up.workspace);
    return !!(got && (got.ws.requests || []).some((r) => r.id === 'rq-walk17'));
  }, 10000);
  await fresh(page, f, 'console-requests');
  const ap = page.locator('#view [data-action="req-approve"][data-id="rq-walk17"]');
  const hasAp = await ap.count();
  check(`${tag}: the Requests page lists the subscription with 'Approve'`, hasAp === 1);
  if (hasAp) {
    await shot('owner-requests-pending');
    await press(ap, touch);
    // The console asks for a second press when the investor is not fully verified (console.js req-approve): the toast
    // says so and the person presses Approve again.
    const twice = await until(page, () => /Click Approve again to approve anyway\./.test(document.getElementById('toasts').innerText), null, 4000);
    console.log(`NOTE ${tag}: Approve ${twice ? "asked to be pressed again (the investor is not fully verified); pressed again" : 'approved at the first press'}`);
    if (twice) {
      await shot('owner-requests-approve-again');
      await press(page.locator('#view [data-action="req-approve"][data-id="rq-walk17"]'), touch);
    }
    const rf = page.locator('#view [data-action="req-funded"][data-id="rq-walk17"]');
    const hasRf = await until(page, () => !!document.querySelector('#view [data-action="req-funded"][data-id="rq-walk17"]'), null, 10000);
    check(`${tag}: after 'Approve' the subscription shows 'Record funding'`, hasRf && /Record funding/.test(await rf.innerText()));
    if (hasRf) {
      await press(rf, touch);
      const funded = await until(page, () => Array.from(document.querySelectorAll('#toasts .toast')).some((x) => /Subscription funded/.test(x.innerText)), null, 10000);
      check(`${tag}: 'Record funding' funds the subscription`, funded, await page.evaluate(() => document.getElementById('toasts').innerText));
      await shot('owner-requests-funded');
    }
  }
  const won = await poll(() => {
    const d = hub.deals.get(f.dealId);
    return !!d && d.properties.dealstage === f.map.funded && Number(d.properties.amount) === CENTS / 100;
  }, 15000);
  check(`${tag}: the deal reaches the Funded mapping ('${f.map.funded}') with the amount ${CENTS / 100}`, won, hub.deals.get(f.dealId) && hub.deals.get(f.dealId).properties);
  if (upTo === 'funded') return { screens };

  /* 7. The sync log lists each write. */
  await fresh(page, f, 'console-integrations');
  await panelHas(page, 'Sync log', 15000);
  const p = await panelOf(page);
  const entries = srv.server.store.list('crmlog').filter((e) => e.workspace === up.workspace);
  const writes = hub.requests.filter((r) => r.method !== 'GET' && !/\/search$/.test(r.path) && !/\/properties\b|\/schemas\b/.test(r.path));
  console.log(`NOTE ${tag}: the server holds ${entries.length} sync log entries (${entries.map((e) => `${e.kind} ${e.action} ${e.status}`).join('; ')}); the stand-in received ${writes.length} write requests`);
  check(`${tag}: the Owner's sync log lists every entry the server holds, each 'Sent'`, !!p && entries.length > 0 && p.log.length === Math.min(20, entries.length) && entries.every((e) => e.status === 'sent') && p.log.every((l) => /\bSent\b/.test(l)), p && p.log);
  const acts = new Set(entries.map((e) => `${e.kind}:${e.action}`));
  check(`${tag}: the log holds the lead's link, the deal's writes and stages, and the co-investor's contact`, ['contact:link', 'contact:create', 'deal:create', 'deal:stage'].every((a) => acts.has(a)) && entries.filter((e) => e.kind === 'deal' && e.action === 'stage').length >= 2, Array.from(acts));
  await shot('integrations-sync-log');

  /* 8. The CRM file. */
  const fb = button(page, '#iv-crm', W.file);
  await fb.waitFor({ state: 'visible', timeout: 15000 });
  await fb.scrollIntoViewIfNeeded();
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), touch ? fb.tap() : fb.click()]).catch(() => [null]);
  const file = dl ? fs.readFileSync(await dl.path(), 'utf8') : '';
  const rows = parseCsv(file);
  const head = rows[0] || [];
  const byEmail = (e) => rows.filter((r) => String(r[2] || '').toLowerCase() === e);
  const me = byEmail(EMAIL);
  const coRow = byEmail(CO.email);
  check(`${tag}: '${W.file}' gives a file with the investor ('yes' in the last column) and the co-investor`, !!dl && head[head.length - 1] === 'Offering emails off' && me.length >= 1 && me.every((r) => r[r.length - 1] === 'yes') && coRow.length >= 1, { name: dl && dl.suggestedFilename(), head, rows: rows.length - 1, me: me.map((r) => r[r.length - 1]), co: coRow.length });

  /* 9. Disconnect, then forget. */
  await press(button(page, '#iv-crm', 'Disconnect'), touch);
  await until(page, () => !!document.querySelector('#dlg[open]') && /Disconnect your CRM\?/.test(document.querySelector('#dlg').innerText), null, 10000);
  await press(button(page, '#dlg', 'Disconnect'), touch);
  const fg = await until(page, (w) => Array.from(document.querySelectorAll('#iv-crm button')).some((b) => b.textContent.trim() === w), W.forget, 15000);
  check(`${tag}: after 'Disconnect' the panel offers "${W.forget}"`, fg);
  await shot('integrations-disconnected');
  if (fg) {
    await press(button(page, '#iv-crm', W.forget), touch);
    await until(page, () => !!document.querySelector('#dlg[open]') && /Forget what this portal sent/.test(document.querySelector('#dlg').innerText), null, 10000);
    await press(button(page, '#dlg', 'Forget'), touch);
    await poll(() => !srv.server.store.list('crmlinks').some((l) => l.workspace === up.workspace), 10000);
  }
  const v = (await srv.call('GET', '/v1/crm', { cookie: up.cookie })).body;
  const c = v && v.counts;
  const left = { links: srv.server.store.list('crmlinks').filter((l) => l.workspace === up.workspace).length, log: srv.server.store.list('crmlog').filter((e) => e.workspace === up.workspace).length };
  check(`${tag}: after 'Disconnect' and '${W.forget}': GET /v1/crm counts are 0 and no link or log entry of the firm is left`, !!c && c.contacts === 0 && c.deals === 0 && c.removed === 0 && c.failed === 0 && v.connected === false && left.links === 0 && left.log === 0, { counts: c, connected: v && v.connected, left });
  await shot('integrations-forgotten');
  check(`${tag}: no page error on the Owner's pages`, A.errors.length === 0, A.errors.slice(0, 5));
  check(`${tag}: no page error on the investor's pages`, C.errors.length === 0, C.errors.slice(0, 5));
  check(`${tag}: no request left this machine`, !A.net.external.length && !C.net.external.length, A.net.external.concat(C.net.external).slice(0, 5));
  return { screens };
}

/** #view's text without #iv-crm and with the console's own 'Resend' buttons taken out (returned apart). */
const viewText = (page) =>
  page.evaluate(() => {
    const v = document.getElementById('view');
    if (!v) return { text: '', resend: [] };
    const copy = v.cloneNode(true);
    copy.querySelectorAll('#iv-crm').forEach((x) => x.remove());
    const resend = Array.from(copy.querySelectorAll('[data-action="inv8-resend"]')).map((b) => b.textContent.trim());
    copy.querySelectorAll('[data-action="inv8-resend"]').forEach((b) => b.remove());
    const box = document.createElement('div');
    box.style.cssText = 'position:absolute;left:-99999px;top:0';
    box.appendChild(copy);
    document.body.appendChild(box);
    const text = copy.innerText;
    box.remove();
    return { text, resend };
  });
/** Each link's route opened in turn (as csp-pages.js visits them); returns { route: text } and the routes not drawn. */
async function visit(page, routes, ready) {
  const out = {};
  const missed = [];
  for (const r of routes) {
    await page.evaluate((hash) => {
      const v = document.querySelector('#view');
      if (v) v.insertAdjacentHTML('beforeend', '<i data-w17-old hidden></i>');
      if (location.hash === '#' + hash) window.CVPortal.app.render();
      else location.hash = hash;
    }, r.replace(/^#/, ''));
    const ok = await until(page, ready, r, 15000);
    await page.waitForTimeout(500);
    if (!ok) missed.push(r);
    out[r] = await viewText(page);
  }
  return { out, missed };
}

const parts = {
  flow: async ({ check, S }) => {
    const f = await firm(S, DESK);
    try {
      await walk(check, S, f, { tag: 'flow', ctx: DESK, touch: false });
    } finally {
      await f.close();
    }
  },

  'white-label': async ({ check, S }) => {
    const f = await firm(S, DESK);
    try {
      await walk(check, S, f, { tag: 'white-label', ctx: DESK, touch: false, upTo: 'funded' });
      const page = f.A.page;
      // FIRST: something was sent, so the absence below cannot pass on nothing sent.
      const sentSome = contactsFor(f.hub, EMAIL).length === 1 && contactsFor(f.hub, CO.email).length === 1 && f.hub.deals.size >= 1;
      check("the stand-in holds a contact for the planted investor's email and the co-investor's, and at least one deal", sentSome, { investor: contactsFor(f.hub, EMAIL).length, co: contactsFor(f.hub, CO.email).length, deals: f.hub.deals.size });
      const bodies = f.hub.requests.map((r) => (typeof r.body === 'string' ? r.body : JSON.stringify(r.body)));
      const leaked = PL.secrets.filter((s) => bodies.some((b) => b.indexOf(s) >= 0)).length;
      check(`no stand-in request body (${bodies.length}) holds a planted secret of the investor (${PL.secrets.length} values, ${SECRETS.length} of them stored on the investor's record)`, sentSome && bodies.length > 0 && leaked === 0, `${leaked} of the planted values found`);
      // Every console menu page (the Owner).
      await fresh(page, f, 'console');
      const routes = await page.evaluate(() => [...new Set([...document.querySelectorAll('.cs-nav nav a[href^="#"]')].map((a) => a.getAttribute('href')))]);
      check('the console menu lists its pages', routes.length >= 10, routes);
      const cv = await visit(page, routes, (hash) => location.hash === hash && !document.querySelector('#view [data-w17-old]') && !!document.querySelector('#view .cs-panel-head h2, #view h1, #view h2'));
      check(`every console menu page renders (${routes.length})`, cv.missed.length === 0, cv.missed);
      const cHits = [];
      const resend = [];
      for (const [r, t] of Object.entries(cv.out)) {
        L.vendorHits(t.text).forEach((l) => cHits.push(`${r}: ${l.trim().slice(0, 120)}`));
        resend.push(...t.resend);
      }
      check("the console's own resend buttons read exactly 'Resend' (the console's verb, taken out of the scan)", resend.every((x) => x === 'Resend'), resend);
      check(`every console menu page (${routes.length}), #iv-crm aside, names no vendor and has no forbidden word`, cHits.length === 0 && !Object.values(cv.out).some((t) => L.WORD_RE.test(t.text)), cHits.slice(0, 8));
      // Every investor portal page (the investor, signed in by their login).
      const ip = f.C.page;
      await ip.goto(f.srv.base + '/portal.html#overview');
      const open = await until(ip, () => !!(window.CVPortal && window.CVPortal.state.ws && document.querySelector('#pt-nav a')), null, 30000);
      check("the investor's portal opens with its menu", open, open ? '' : await ip.evaluate(() => document.body.innerText.slice(0, 300)));
      if (open) {
        const pr = await ip.evaluate(() => [...new Set([...document.querySelectorAll('#pt-nav a[href^="#"]:not(.pt-nav-out)')].map((a) => a.getAttribute('href')))]);
        check('the investor menu lists its pages', pr.length >= 4, pr);
        const pv = await visit(ip, pr, (hash) => location.hash === hash && !document.querySelector('#view [data-w17-old]') && !!document.querySelector('#view h1, #view h2'));
        check(`every investor page renders (${pr.length})`, pv.missed.length === 0, pv.missed);
        const pHits = [];
        for (const [r, t] of Object.entries(pv.out)) L.vendorHits(t.text).forEach((l) => pHits.push(`${r}: ${l.trim().slice(0, 120)}`));
        check(`every investor portal page (${pr.length}) names no vendor and has no forbidden word`, pHits.length === 0 && !Object.values(pv.out).some((t) => L.WORD_RE.test(t.text)), pHits.slice(0, 8));
      }
      // Every message the SMTP stand-in caught.
      const msgs = f.relay.messages.map((m) => {
        const pp = f.smtp.parts(m.data);
        const subj = (String(m.data).match(/^Subject: (.*)$/m) || ['', ''])[1];
        return [subj, pp.text || '', pp.html || ''].join('\n');
      });
      const toInvestor = f.relay.messages.filter((m) => m.to.includes(EMAIL)).length;
      const mHits = [];
      msgs.forEach((t, i) => L.vendorHits(t).forEach((l) => mHits.push(`message ${i + 1}: ${l.trim().slice(0, 120)}`)));
      check(`every message the SMTP stand-in caught (${msgs.length}; ${toInvestor} to the investor) names no vendor`, msgs.length >= 2 && toInvestor >= 1 && mHits.length === 0, mHits.slice(0, 5));
      const G = await import(pathToFileURL(path.join(L.ROOT, 'server/lib/help-guide.mjs')).href);
      const gHits = L.vendorHits(JSON.stringify(G.GUIDE, null, 1));
      check('the help guide (server/lib/help-guide.mjs) names no vendor', gHits.length === 0, gHits.slice(0, 5));
      check('white-label: no page error', f.A.errors.length === 0 && f.C.errors.length === 0, f.A.errors.concat(f.C.errors).slice(0, 5));
    } finally {
      await f.close();
    }
  },

  phone: async ({ check, S }) => {
    const f = await firm(S, PHONE);
    try {
      const r = await walk(check, S, f, { tag: 'phone', ctx: PHONE, touch: true });
      const wide = r.screens.filter((x) => x.sw > x.w);
      check(`phone: no horizontal overflow on any screen of the walk (${r.screens.length})`, r.screens.length >= 12 && wide.length === 0, wide.length ? wide : r.screens.length);
      await L10.wayOut(check, f.A.page);
    } finally {
      await f.close();
    }
  },

  preview: async ({ check, S }) => {
    const page0 = path.join(PREVIEW, 'diy-portal.html');
    check(`the built preview is there (${PREVIEW})`, fs.existsSync(page0) && fs.existsSync(path.join(PREVIEW, 'assets/js/crm-map.js')));
    if (!fs.existsSync(page0)) return;
    // A local static server of the built folder (as gate-reference.sh's one() serves a tree).
    const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.pdf': 'application/pdf', '.txt': 'text/plain' };
    const CSP = "connect-src 'none'; script-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com https://cdn.jsdelivr.net; img-src 'self' data: blob:";
    const root = path.resolve(PREVIEW);
    const server = http.createServer((req, res) => {
      const u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (u === '/__host.html') {
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
        return res.end(`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>host</title></head><body style="margin:0"><iframe id="art" sandbox="${L10.SANDBOX}" src="/diy-portal.html" style="border:0;width:100vw;height:100vh;display:block"></iframe></body></html>`);
      }
      const file = path.resolve(root, '.' + u);
      if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
        res.writeHead(404);
        return res.end();
      }
      const hd = { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' };
      if (u === '/diy-portal.html') hd['content-security-policy'] = CSP;
      res.writeHead(200, hd);
      fs.createReadStream(file).pipe(res);
    });
    const port = await L.freePort();
    await new Promise((r) => server.listen(port, '127.0.0.1', r));
    const base = `http://127.0.0.1:${port}`;
    const ctx = await S.browser.newContext(PHONE);
    try {
      await ctx.addInitScript(() => {
        window.__cspv = [];
        document.addEventListener('securitypolicyviolation', (e) => window.__cspv.push(`${e.violatedDirective} ${e.blockedURI}`));
      });
      const v1 = [];
      const outside = [];
      ctx.on('request', (r) => {
        const u = r.url();
        if (/\/v1\//.test(new URL(u, base).pathname)) v1.push(u);
        if (!(u.startsWith(base + '/') || u.startsWith('blob:') || u.startsWith('data:') || u.startsWith('about:'))) outside.push(u);
      });
      // nothing leaves this machine: a request outside the local server is recorded above and aborted here
      await ctx.route((u) => !String(u).startsWith(base + '/'), (route) => route.abort());
      const errors = [];
      const page = await ctx.newPage();
      page.on('pageerror', (e) => errors.push(String(e && e.message)));
      await page.goto(`${base}/__host.html`);
      const fr = await (await page.waitForSelector('#art')).contentFrame();
      await fr.waitForFunction(() => !!(window.CVPortal && window.CVPortal.app && window.CVPortal.state), null, { timeout: 30000 });
      await L10.sample(fr, { role: 'admin' });
      await fr.evaluate(() => (location.hash = '#console-integrations'));
      const has = await until(fr, () => !!document.getElementById('iv-crm'), null, 20000);
      const sec = await fr.evaluate(() => {
        const el = document.getElementById('iv-crm');
        return el ? { line: ((document.getElementById('iv-crm-line') || {}).textContent || '').trim(), text: el.innerText, key: !!el.querySelector('#crm-key') } : null;
      });
      check(`the preview's Integrations shows '${W.noServer}'`, has && !!sec && sec.line === W.noServer && !sec.key, sec);
      check(`the preview's CRM panel shows '${W.file}'`, !!sec && sec.text.indexOf(W.file) >= 0);
      await fr.evaluate(() => document.getElementById('iv-crm').scrollIntoView());
      fs.mkdirSync(SHOTS, { recursive: true });
      await page.screenshot({ path: path.join(SHOTS, 'walk17-preview-01-integrations.png') });
      const b = fr.locator('#iv-crm button', { hasText: W.file }).first();
      const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), b.tap()]).catch(() => [null]);
      const text = dl ? fs.readFileSync(await dl.path(), 'utf8') : '';
      check(`'${W.file}' in the preview gives a download`, !!dl && /^crm-contacts-\d{4}-\d{2}-\d{2}\.csv$/.test(dl.suggestedFilename()) && /^First name,Last name,Email,Phone,Offering,Commitment amount,Stage,Offering emails off\r\n/.test(text), dl && dl.suggestedFilename());
      await fr.evaluate(() => (location.hash = '#console-investors'));
      await until(fr, () => !!document.querySelector('#view [data-action="invite-toggle"]'), null, 15000);
      await fr.locator('#view [data-action="invite-toggle"]').first().tap();
      await until(fr, () => !!document.querySelector('#view form[data-form="invite-one"]'), null, 8000);
      await fr.waitForTimeout(1200);
      const lead = await fr.evaluate((w) => document.getElementById('view').innerText.indexOf(w) >= 0 || !!document.querySelector('[data-action="iv-crm-leads"]'), W.lead);
      check(`the preview's invite dialog has no '${W.lead}'`, !lead);
      await page.screenshot({ path: path.join(SHOTS, 'walk17-preview-02-invite.png') });
      const cspv = await fr.evaluate(() => (window.__cspv || []).slice());
      check('the preview made zero requests to a /v1/ path and had zero policy refusals', v1.length === 0 && cspv.length === 0, { v1: v1.slice(0, 5), cspv: cspv.slice(0, 5) });
      if (outside.length) console.log(`NOTE preview: requests outside the page's origin (library hosts): ${[...new Set(outside.map((u) => new URL(u).host))].join(' ')}`);
      check('preview: no page error', errors.length === 0, errors.slice(0, 5));
    } finally {
      await ctx.close().catch(() => {});
      await new Promise((r) => server.close(r));
    }
  }
};

L.runParts(parts, { name: 'WALK17', unit: 'parts', flag: '--part', browser: true });
