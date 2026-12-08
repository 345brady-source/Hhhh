// gate: browser
// last "CRM LEADS: PASS (parts run: 6)"
// Plan 17-06 (CRM-12; 17-RESEARCH 3.8, C-02; PD-24..PD-27): the invite dialog's "Choose from your CRM" on the console a
// server serves. Every part but noserver: the CRM stand-in (lib17.hub) with leads, the served portal (lib17.served) and
// the Owner connected and syncing through the server's own routes. No real CRM account or key; never-issued fixtures only
// (leads like 'Lena Lead', lena@lead.example, (212) 555-0150). Nothing typed or opened is printed.
// Parts:
//   pick-desktop (1280x800) Investors, invite dialog: 'Choose from your CRM' lists the leads; typing 'lena' narrows it;
//                choosing Lena fills First name 'Lena', Last name 'Lead', Email lena@lead.example; an offering chosen and
//                'Send invitation' → the server's invitation holds crmContactId; after the run the stand-in holds one
//                contact for that address (the lead's id) and one deal at the Invited mapping associated with it
//   phone        (390x844, touch) the same with taps; the list scrolls inside the dialog; no horizontal overflow; the
//                dialog's close control is on screen
//   roles        Staff sees the button and sends (the server's invitation holds the lead's id); a Read-only person's invite
//                control is refused with REFUSALS.operate and no /v1/crm/leads request is made. A NOTE line says whether
//                Staff's save of the new investor reached the server (found by 17-06: it does not, see the summary)
//   markup       a lead whose name holds '<img src=x onerror=alert(1)>': no img element in the dialog; the row's text
//                equals the name; choosing it puts the name as typed text in the fields
//   noserver     lib13.framedConsole: the invite dialog has no 'Choose from your CRM' and zero requests and policy
//                refusals; lib13.serverConsole (token mode): no button and no /v1/crm request
//   white-label  with the list open and after sending: lib17.vendorHits over the dialog, #view and the toast region is
//                empty; the note line is shown; WORD_RE finds nothing
//   NODE_PATH=$(npm root -g) node crm-leads.js [--part pick-desktop,phone,roles,markup,noserver,white-label]
// Screenshots: P17_SHOTS (default <scratch>/exec-17-06/shots).
process.env.GATE_FRESH = '1'; // every part runs each time
const path = require('path');
const fs = require('fs');
const L = require('./lib17.js');
const Lib = require(path.join(L.P6, 'lib.js'));
const R = require(path.join(L.ROOT, 'assets/js/roles.js'));

const SHOTS = process.env.P17_SHOTS || path.join(Lib.SCRATCH, 'exec-17-06', 'shots');
fs.mkdirSync(SHOTS, { recursive: true });
const DESK = { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 };
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true };
const NOTE = 'Not listed? Leads added in the last minute can take a moment to appear.';
const BUTTON = 'Choose from your CRM';
const MARKUP = '<img src=x onerror=alert(1)>';
const FIRM = 'Harbor Ridge Capital';
const LEADS = [
  ['Lena', 'Lead', 'lena@lead.example', '(212) 555-0150'],
  ['Milo', 'Prospect', 'milo@lead.example', '(212) 555-0151']
];

const wait = (page, ms) => page.waitForTimeout(ms || 300);
async function until(page, fn, arg, ms) {
  try {
    await page.waitForFunction(fn, arg, { timeout: ms || 15000 });
    return true;
  } catch (e) {
    return false;
  }
}
const toasts = (page) => page.evaluate(() => Array.from(document.querySelectorAll('#toasts .toast')).map((n) => n.textContent));
const clearToasts = (page) => page.evaluate(() => document.querySelectorAll('#toasts .toast').forEach((n) => n.remove()));
const consoleOpen = (page, wid) => until(page, (id) => !!(window.CVPortal && window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === id && document.querySelector('#view .cs-main')), wid, 20000);

/** Leads put straight into the stand-in (ids from 990000077001 up); extra: more leads to make the list scroll. */
function addLeads(hub, extra) {
  const ids = {};
  let n = 990000077000;
  const add = (first, last, email, phone) => {
    const id = String(++n);
    hub.contacts.set(id, { id, properties: Object.assign({ firstname: first, lastname: last, email, lifecyclestage: 'lead' }, phone ? { phone } : {}) });
    ids[email] = id;
  };
  LEADS.forEach((l) => add(...l));
  for (let i = 0; i < (extra || 0); i++) add(`Row${i}`, 'Lead', `row${i}@lead.example`);
  return ids;
}

/**
 * The served portal and a firm: the Owner (full, fresh session), the workspace saved from the console with the sample's
 * offerings (one raising) and an example postal address, the stand-in account connected and the default pipeline's suggested map saved with syncing on.
 */
async function firm(S, extra) {
  const hub = await L.hub();
  const ids = addLeads(hub, extra);
  const srv = await L.served({ hub });
  const up = await L.owner(srv, FIRM);
  const A = await srv.open(S, up.cookie);
  await A.page.goto(srv.base + '/#console');
  await consoleOpen(A.page, up.workspace);
  const offeringId = await A.page.evaluate(() => {
    const NS = window.CVPortal;
    const seed = NS.seedWorkspace(NS.TENANTS.find((t) => t.id === 'kestrel-bay'));
    const ws = NS.state.ws;
    ws.offerings = JSON.parse(JSON.stringify(seed.offerings));
    // the firm's postal address (13-05's rule: needed before inviting to an offering); an example address
    ws.tenant.postalAddress = '100 Example Plaza, Suite 1, New York, NY 10001';
    let x = ws.offerings.find((y) => y.status === 'Raising');
    if (!x) {
      x = ws.offerings[0];
      x.status = 'Raising';
    }
    NS.app.save(true);
    return x.id;
  });
  for (let i = 0; i < 40; i++) {
    const got = srv.opened(up.workspace);
    if (got && (got.ws.offerings || []).some((o) => o.id === offeringId)) break;
    await wait(A.page, 200);
  }
  await A.context.close();
  const key = hub.addKey();
  const c = await srv.call('PUT', '/v1/crm/connection', { cookie: up.cookie, body: { key } });
  if (c.status !== 200) throw new Error(`connect: ${c.status} ${c.text.slice(0, 200)}`);
  const p = await srv.call('GET', '/v1/crm/pipelines', { cookie: up.cookie });
  if (p.status !== 200) throw new Error(`pipelines: ${p.status}`);
  const map = p.body.suggested.default;
  const s = await srv.call('PUT', '/v1/crm/settings', { cookie: up.cookie, body: { pipelineId: 'default', stages: map, on: true } });
  if (s.status !== 200) throw new Error(`settings: ${s.status} ${s.text.slice(0, 200)}`);
  return {
    hub,
    srv,
    up,
    ids,
    map,
    offeringId,
    close: async () => {
      await srv.close();
      await hub.close();
    }
  };
}

/** A browser page on the served console as the person with this cookie, at Investors; requests to /v1/crm kept. */
async function investorsPage(S, f, cookie, ctx) {
  const B = await f.srv.open(S, cookie, { context: ctx || DESK });
  B.crm = [];
  B.page.on('request', (r) => {
    const u = r.url();
    if (/\/v1\/crm(\/|\?|$)/.test(u)) B.crm.push(`${r.method()} ${u.replace(f.srv.base, '')}`);
  });
  B.alerts = [];
  B.page.on('dialog', (d) => {
    B.alerts.push(d.message());
    d.dismiss().catch(() => {});
  });
  await B.page.goto(f.srv.base + '/#console-investors');
  await consoleOpen(B.page, f.up.workspace);
  await wait(B.page, 400);
  return B;
}
const press = (page, sel, touch) => (touch ? page.tap(sel) : page.click(sel));
/** Opens the invite dialog (One investor) and waits for 'Choose from your CRM'; true when it appeared. */
async function openInvite(page, touch) {
  await press(page, '#view [data-action="invite-toggle"]', touch);
  await until(page, () => !!document.querySelector('#view form[data-form="invite-one"]'), null, 8000);
  return until(page, (b) => Array.from(document.querySelectorAll('#view [data-action="iv-crm-leads"]')).some((x) => x.textContent.trim() === b && x.offsetParent), BUTTON, 8000);
}
const rows = (page) => page.evaluate(() => Array.from(document.querySelectorAll('#view [data-action="iv-crm-pick"]')).map((x) => ({ id: x.getAttribute('data-id'), text: x.innerText })));
const fields = (page) => page.evaluate(() => ({ first: (document.getElementById('iv-contact') || {}).value, last: (document.getElementById('iv-last') || {}).value, email: (document.getElementById('iv-email') || {}).value }));
/** The invite dialog's whole text and markup (the panel holding the form). */
const dialogOf = (page) =>
  page.evaluate(() => {
    const f = document.querySelector('#view form[data-form="invite-one"]');
    const p = f ? f.closest('section, .cs-panel') || f.parentElement : null;
    return { text: p ? p.innerText : '', html: p ? p.innerHTML : '', imgs: p ? p.querySelectorAll('img').length : -1 };
  });

/** The list opened, searched for q, the lead with this email chosen; then an offering and Send. */
async function pickAndSend(check, tag, B, f, touch, q, email) {
  const page = B.page;
  const shown = await openInvite(page, touch);
  check(`${tag}the invite dialog shows '${BUTTON}'`, shown);
  if (!shown) return null;
  await press(page, '#view [data-action="iv-crm-leads"]', touch);
  const listed = await until(page, () => document.querySelectorAll('#view [data-action="iv-crm-pick"]').length >= 2, null, 10000);
  const all = await rows(page);
  check(`${tag}the list shows the leads`, listed && all.some((r) => r.id === f.ids['lena@lead.example']) && all.some((r) => r.id === f.ids['milo@lead.example']), all.length);
  const note = await page.evaluate((n) => document.getElementById('view').innerText.indexOf(n) >= 0, NOTE);
  check(`${tag}the note '${NOTE}' is shown`, note);
  if (touch) await page.tap('#iv-crm-q');
  else await page.click('#iv-crm-q');
  await page.keyboard.type(q, { delay: 30 });
  const narrowed = await until(page, (id) => {
    const r = Array.from(document.querySelectorAll('#view [data-action="iv-crm-pick"]'));
    return r.length >= 1 && r.every((x) => x.getAttribute('data-id') === id);
  }, f.ids[email], 10000);
  check(`${tag}typing '${q}' narrows the list to the one lead`, narrowed, (await rows(page)).length);
  await press(page, `#view [data-action="iv-crm-pick"][data-id="${f.ids[email]}"]`, touch);
  await until(page, () => !document.querySelector('#view [data-action="iv-crm-pick"]'), null, 5000);
  return true;
}
async function chooseOfferingAndSend(page, f, touch) {
  await page.evaluate(() => {
    const d = document.getElementById('iv-more');
    if (d) d.open = true;
  });
  await page.selectOption('#iv-off', f.offeringId);
  await wait(page, 300);
  await clearToasts(page);
  await press(page, '#view form[data-form="invite-one"] button[type=submit]', touch);
  return until(page, () => Array.from(document.querySelectorAll('#toasts .toast')).some((n) => /Invitation (emailed|for)/.test(n.innerText)), null, 20000);
}
/** The server's invitation for this investor email (sealed snapshot not opened: the record's crmContactId only). */
const serverInvitations = (f) => f.srv.server.store.list('invitations').filter((r) => r.workspace === f.up.workspace);
async function afterRun(check, tag, f, email) {
  // the console's save of the new investor reaches the server first (as roles-flow.js waits for it)
  let saved = false;
  for (let i = 0; i < 50 && !saved; i++) {
    const got = f.srv.opened(f.up.workspace);
    saved = !!(got && (got.ws.investors || []).some((x) => String(x.email || '').toLowerCase() === email));
    if (!saved) await new Promise((r) => setTimeout(r, 200));
  }
  check(`${tag}the console's save of the investor reached the server`, saved);
  await f.srv.server.crm.run(f.up.workspace);
  const id = f.ids[email];
  const same = Array.from(f.hub.contacts.values()).filter((c) => String(c.properties.email || '').toLowerCase() === email);
  check(`${tag}the stand-in holds one contact for ${email}, the lead's own`, same.length === 1 && same[0].id === id, same.map((c) => c.id));
  const deals = Array.from(f.hub.deals.values()).filter((d) => f.hub.associations.has(`${d.id}:${id}`));
  check(`${tag}one deal at the Invited mapping is associated with it`, deals.length === 1 && deals[0].properties.dealstage === f.map.invited, deals.map((d) => d.properties.dealstage));
}

/* ---------- pick-desktop ---------- */
async function pickDesktop({ check, S }) {
  const f = await firm(S);
  let B = null;
  try {
    B = await investorsPage(S, f, f.up.cookie, DESK);
    const ok = await pickAndSend(check, '', B, f, false, 'lena', 'lena@lead.example');
    if (!ok) return;
    const v = await fields(B.page);
    check("choosing Lena fills First name 'Lena', Last name 'Lead', Email lena@lead.example", v.first === 'Lena' && v.last === 'Lead' && v.email === 'lena@lead.example', v);
    await B.page.screenshot({ path: path.join(SHOTS, 'pick-desktop-filled.png') });
    const sent = await chooseOfferingAndSend(B.page, f, false);
    check('the invitation is sent', sent, await toasts(B.page));
    const mine = serverInvitations(f).filter((r) => r.crmContactId === f.ids['lena@lead.example']);
    check("the server's invitation holds crmContactId (the lead's id)", mine.length === 1, serverInvitations(f).length);
    await afterRun(check, '', f, 'lena@lead.example');
    check('no page error', B.errors.length === 0, B.errors.slice(0, 5));
    check('no request left this machine', !B.net.external.length, B.net.external.slice(0, 5));
  } finally {
    if (B) await B.context.close().catch(() => {});
    await f.close();
  }
}

/* ---------- phone ---------- */
async function phone({ check, S }) {
  const f = await firm(S, 30);
  let B = null;
  try {
    B = await investorsPage(S, f, f.up.cookie, PHONE);
    const page = B.page;
    const shown = await openInvite(page, true);
    check(`the invite dialog shows '${BUTTON}' at 390 x 844`, shown);
    if (!shown) return;
    await page.tap('#view [data-action="iv-crm-leads"]');
    await until(page, () => document.querySelectorAll('#view [data-action="iv-crm-pick"]').length >= 2, null, 10000);
    const box = await page.evaluate(() => {
      const r = document.getElementById('iv-crm-rows');
      const cs = r ? getComputedStyle(r) : null;
      return r ? { sh: r.scrollHeight, ch: r.clientHeight, oy: cs.overflowY, n: r.querySelectorAll('[data-action="iv-crm-pick"]').length } : null;
    });
    check('the list scrolls inside the dialog (32 leads)', !!box && box.n === 32 && box.sh > box.ch && /auto|scroll/.test(box.oy), box);
    const before = await page.evaluate(() => document.getElementById('iv-crm-rows').scrollTop);
    await page.evaluate(() => document.getElementById('iv-crm-rows').scrollBy(0, 200));
    const after = await page.evaluate(() => document.getElementById('iv-crm-rows').scrollTop);
    check('the list itself scrolls', after > before, { before, after });
    const over = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: window.innerWidth }));
    check('no horizontal overflow with the list open', over.sw <= over.w, over);
    await page.evaluate(() => window.scrollTo(0, 0));
    const close = await page.evaluate(() => {
      const b = document.querySelector('#view [data-action="invite-toggle"]');
      if (!b) return null;
      b.scrollIntoView({ block: 'center' });
      const r = b.getBoundingClientRect();
      const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return { text: b.innerText.trim(), left: r.left, right: r.right, w: window.innerWidth, hit: !!top && (top === b || b.contains(top)) };
    });
    check("the dialog's close control is on screen", !!close && close.text === 'Close' && close.left >= 0 && close.right <= close.w && close.hit, close);
    await page.evaluate(() => document.getElementById('iv-crm-q').scrollIntoView({ block: 'center' }));
    await page.screenshot({ path: path.join(SHOTS, 'phone-list.png') });
    await page.tap('#iv-crm-q');
    await page.keyboard.type('lena', { delay: 30 });
    const narrowed = await until(page, (id) => {
      const r = Array.from(document.querySelectorAll('#view [data-action="iv-crm-pick"]'));
      return r.length === 1 && r[0].getAttribute('data-id') === id;
    }, f.ids['lena@lead.example'], 10000);
    check("typing 'lena' narrows the list", narrowed);
    await page.tap(`#view [data-action="iv-crm-pick"][data-id="${f.ids['lena@lead.example']}"]`);
    await until(page, () => !document.querySelector('#view [data-action="iv-crm-pick"]'), null, 5000);
    const v = await fields(page);
    check('a tap on Lena fills the three fields', v.first === 'Lena' && v.last === 'Lead' && v.email === 'lena@lead.example', v);
    await page.screenshot({ path: path.join(SHOTS, 'phone-filled.png') });
    const sent = await chooseOfferingAndSend(page, f, true);
    check('the invitation is sent with a tap', sent, await toasts(page));
    const over2 = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: window.innerWidth }));
    check('no horizontal overflow after sending', over2.sw <= over2.w, over2);
    await afterRun(check, '', f, 'lena@lead.example');
    check('no page error', B.errors.length === 0, B.errors.slice(0, 5));
  } finally {
    if (B) await B.context.close().catch(() => {});
    await f.close();
  }
}

/* ---------- roles ---------- */
async function roles({ check, S }) {
  const f = await firm(S);
  let B = null;
  try {
    const staff = await f.srv.person(f.up.workspace, 'team');
    const staffCookie = await f.srv.fullSession(staff.cookie);
    B = await investorsPage(S, f, staffCookie, DESK);
    const role = await B.page.evaluate(() => window.CVPortal.state.role);
    check('Staff is signed in as Staff', role === 'team', role);
    const ok = await pickAndSend(check, 'Staff: ', B, f, false, 'milo', 'milo@lead.example');
    if (ok) {
      const sent = await chooseOfferingAndSend(B.page, f, false);
      check('Staff sends the invitation', sent, await toasts(B.page));
      check("Staff's invitation holds the lead's id", serverInvitations(f).some((r) => r.crmContactId === f.ids['milo@lead.example']));
      // Not this plan's (found by 17-06): the console gives a new investor payment { method: 'check' } and the server's
      // workspace rule makes a new investor's payment need 'pay', which Staff lacks, so Staff's save of the new investor is
      // refused and the CRM run has no investor to sync. Reported on every run; the deal is checked for the Owner above.
      let saved = false;
      for (let i = 0; i < 25 && !saved; i++) {
        const got = f.srv.opened(f.up.workspace);
        saved = !!(got && (got.ws.investors || []).some((x) => String(x.email || '').toLowerCase() === 'milo@lead.example'));
        if (!saved) await wait(B.page, 200);
      }
      console.log(`NOTE roles: Staff's console save of the new investor ${saved ? 'reached' : 'did not reach'} the server (toasts: ${JSON.stringify(await toasts(B.page))})`);
    }
    check('Staff: no page error', B.errors.length === 0, B.errors.slice(0, 5));
    await B.context.close();
    B = null;

    const ro = await f.srv.person(f.up.workspace, 'readonly');
    const roCookie = await f.srv.fullSession(ro.cookie);
    B = await investorsPage(S, f, roCookie, DESK);
    const page = B.page;
    const r2 = await page.evaluate(() => window.CVPortal.state.role);
    check('Read-only is signed in as Read-only', r2 === 'readonly', r2);
    const ctl = await page.evaluate(() => {
      const b = document.querySelector('#view [data-action="invite-toggle"]');
      return b ? { off: b.disabled, title: b.getAttribute('title') || '' } : null;
    });
    check(`Read-only has no usable invite control (absent, or disabled with "${R.REFUSALS.operate}")`, ctl === null || (ctl.off && ctl.title === R.REFUSALS.operate), ctl);
    // Reached anyway: the invite control and the lead button, put on the page as a later page might offer them.
    const said = [];
    for (const k of ['invite-toggle', 'iv-crm-leads']) {
      await clearToasts(page);
      await page.evaluate((key) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('data-action', key);
        document.querySelector('#view .cs-main').appendChild(b);
        b.click();
      }, k);
      await wait(page, 500);
      said.push((await toasts(page)).join(' | '));
    }
    check(`Read-only's invite control and lead button, reached anyway, are refused with "${R.REFUSALS.operate}"`, said.every((t) => t === R.REFUSALS.operate), said);
    const form = await page.evaluate(() => !!document.querySelector('#view form[data-form="invite-one"]'));
    check('no invite dialog opened for Read-only', !form);
    await wait(page, 800);
    check('no /v1/crm/leads request was made for Read-only', !B.crm.some((x) => /\/v1\/crm\/leads/.test(x)), B.crm);
    await page.screenshot({ path: path.join(SHOTS, 'roles-readonly.png') });
    check('Read-only: no page error', B.errors.length === 0, B.errors.slice(0, 5));
  } finally {
    if (B) await B.context.close().catch(() => {});
    await f.close();
  }
}

/* ---------- markup ---------- */
async function markup({ check, S }) {
  const f = await firm(S);
  let B = null;
  try {
    f.hub.markup = true;
    B = await investorsPage(S, f, f.up.cookie, DESK);
    const page = B.page;
    const shown = await openInvite(page, false);
    check(`the invite dialog shows '${BUTTON}'`, shown);
    if (!shown) return;
    await page.click('#view [data-action="iv-crm-leads"]');
    await until(page, () => document.querySelectorAll('#view [data-action="iv-crm-pick"]').length >= 2, null, 10000);
    const name = `Lena ${MARKUP} Lead`;
    const d1 = await dialogOf(page);
    check('no img element in the dialog with the list open', d1.imgs === 0, d1.imgs);
    const row = await page.evaluate((id) => {
      const b = document.querySelector(`#view [data-action="iv-crm-pick"][data-id="${id}"]`);
      const n = b && b.querySelector('.inv8-crm-name');
      return n ? n.textContent : null;
    }, f.ids['lena@lead.example']);
    check("the row's text equals the name", row === name, row);
    await page.screenshot({ path: path.join(SHOTS, 'markup-list.png') });
    await page.click(`#view [data-action="iv-crm-pick"][data-id="${f.ids['lena@lead.example']}"]`);
    await wait(page, 500);
    const v = await fields(page);
    check('choosing it puts the name as typed text in the fields', v.first === `Lena ${MARKUP}` && v.last === 'Lead', v);
    const d2 = await dialogOf(page);
    check('no img element in the dialog after choosing', d2.imgs === 0, d2.imgs);
    check('no script ran (no alert)', B.alerts.length === 0, B.alerts);
    check('no page error', B.errors.length === 0, B.errors.slice(0, 5));
  } finally {
    if (B) await B.context.close().catch(() => {});
    await f.close();
  }
}

/* ---------- noserver ---------- */
async function noserver({ check, S }) {
  const L13 = require(path.join(L.P13, 'checks/lib13.js'));
  const { A, fr } = await L13.framedConsole(S, 'desktop');
  try {
    await fr.evaluate(() => (location.hash = 'console-investors'));
    await fr.waitForFunction(() => window.CVPortal.app.state.route === 'console-investors' && !!document.querySelector('#view [data-action="invite-toggle"]'), null, { timeout: 15000 });
    const n0 = A.p10.outside.length;
    await fr.evaluate(() => document.querySelector('#view [data-action="invite-toggle"]').click());
    await fr.waitForFunction(() => !!document.querySelector('#view form[data-form="invite-one"]'), null, { timeout: 8000 });
    await fr.waitForTimeout(1200);
    const has = await fr.evaluate((b) => document.getElementById('view').innerText.indexOf(b) >= 0 || !!document.querySelector('[data-action="iv-crm-leads"]'), BUTTON);
    check(`the preview's invite dialog has no '${BUTTON}'`, !has);
    const cspv = await fr.evaluate(() => (window.__cspv || []).slice());
    check('the preview made zero requests and had zero policy refusals', A.p10.outside.length === n0 && cspv.length === 0, { outside: A.p10.outside.slice(n0, n0 + 5), cspv: cspv.slice(0, 5) });
    check('preview: no page error', A.errors.length === 0, A.errors.slice(0, 5));
  } finally {
    await A.context.close().catch(() => {});
  }
  const C = await L13.serverConsole(S, {});
  try {
    const page = C.page;
    const crm = [];
    page.on('request', (r) => /\/v1\/crm(\/|\?|$)/.test(r.url()) && crm.push(r.url()));
    await page.evaluate(() => (location.hash = 'console-investors'));
    await page.waitForFunction(() => window.CVPortal.app.state.route === 'console-investors' && !!document.querySelector('#view [data-action="invite-toggle"]'), null, { timeout: 15000 });
    await page.click('#view [data-action="invite-toggle"]');
    await page.waitForSelector('#view form[data-form="invite-one"]', { timeout: 8000 });
    await wait(page, 1200);
    const has = await page.evaluate((b) => document.getElementById('view').innerText.indexOf(b) >= 0 || !!document.querySelector('[data-action="iv-crm-leads"]'), BUTTON);
    check(`the token-mode console's invite dialog has no '${BUTTON}'`, !has);
    check('the token-mode console made no /v1/crm request', crm.length === 0, crm.slice(0, 5));
    check('token mode: no page error', C.A.errors.length === 0, C.A.errors.slice(0, 5));
  } finally {
    await C.close();
  }
}

/* ---------- white-label ---------- */
async function whiteLabel({ check, S }) {
  const f = await firm(S);
  let B = null;
  try {
    B = await investorsPage(S, f, f.up.cookie, DESK);
    const page = B.page;
    const shown = await openInvite(page, false);
    check(`the invite dialog shows '${BUTTON}'`, shown);
    if (!shown) return;
    await page.click('#view [data-action="iv-crm-leads"]');
    await until(page, () => document.querySelectorAll('#view [data-action="iv-crm-pick"]').length >= 2, null, 10000);
    const open = await page.evaluate(() => ({ view: document.getElementById('view').innerText, toasts: document.getElementById('toasts').innerText }));
    const d1 = await dialogOf(page);
    check(`the note '${NOTE}' is shown with the list open`, d1.text.indexOf(NOTE) >= 0);
    const hits1 = L.vendorHits([d1.text, open.view, open.toasts].join('\n'));
    check('with the list open: no vendor name and no forbidden word in the dialog, #view or the toasts', hits1.length === 0, hits1.length);
    await page.screenshot({ path: path.join(SHOTS, 'white-label-list.png') });
    await page.click(`#view [data-action="iv-crm-pick"][data-id="${f.ids['lena@lead.example']}"]`);
    await wait(page, 400);
    const sent = await chooseOfferingAndSend(page, f, false);
    check('the invitation is sent', sent, await toasts(page));
    // The investor list's own row button 'Resend' (inv8-resend, phase 8/13) is the console's verb, and emails.js BANNED
    // holds /\bresend\b/i as an email provider's name: those buttons are taken out of #view's text and checked apart.
    const after = await page.evaluate(() => {
      const v = document.getElementById('view').cloneNode(true);
      const resend = Array.from(v.querySelectorAll('[data-action="inv8-resend"]')).map((b) => b.textContent.trim());
      v.querySelectorAll('[data-action="inv8-resend"]').forEach((b) => b.remove());
      const box = document.createElement('div');
      box.style.cssText = 'position:absolute;left:-99999px;top:0';
      box.appendChild(v);
      document.body.appendChild(box);
      const view = v.innerText;
      box.remove();
      return { view, resend, toasts: document.getElementById('toasts').innerText };
    });
    check("the list's own resend buttons read exactly 'Resend' (the console's verb)", after.resend.every((t) => t === 'Resend'), after.resend);
    const hits2 = L.vendorHits([after.view, after.toasts].join('\n'));
    check('after sending: no vendor name and no forbidden word in #view (its Resend buttons apart) or the toasts', hits2.length === 0, hits2.length);
    check('WORD_RE finds nothing in any of it', ![d1.text, open.view, open.toasts, after.view, after.toasts].some((t) => L.WORD_RE.test(t)));
    check('no page error', B.errors.length === 0, B.errors.slice(0, 5));
  } finally {
    if (B) await B.context.close().catch(() => {});
    await f.close();
  }
}

L.runParts({ 'pick-desktop': pickDesktop, phone, roles, markup, noserver, 'white-label': whiteLabel }, { name: 'CRM LEADS', unit: 'parts', flag: '--part', browser: true });
