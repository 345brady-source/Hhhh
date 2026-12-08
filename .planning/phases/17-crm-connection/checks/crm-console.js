// gate: browser
// last "CRM CONSOLE: PASS (parts run: 8)"
// Plan 17-05 (CRM-01, CRM-03, CRM-11, CRM-14, CRM-15; PD-20..PD-23): the sponsor's CRM panel on the self-serve console's
// Integrations page (#iv-crm). Each served part starts its own CRM stand-in (lib17.hub(), server/test/hubspot-fake.mjs)
// and its own served portal (lib17.served, a DATA_KEY made there), the Owner signed up through the server's routes and the
// cookie given to the browser context. Nothing here reaches the outside world; the keys are the stand-in's own
// ('standin-' plus 32 hex characters made per run), the investor's values never-issued ones (lib17.NEVER).
// Parts:
//   connect-desktop  1280x800: 'Access key', Connect → 'Connected to HubSpot account 990001 (crm-standin.example).'; the
//                    key nowhere in the DOM or browser storage; the suggested map preselected; nothing sent before
//                    'Start syncing', then a contact and a deal for the seeded investor within 5 s; 'Sync now'; 'Sent'
//                    in the sync log; the "To be confirmed" lines; Disconnect (confirm) → the Access key field again and
//                    "Forget this CRM's records"
//   phone            390x844 with touch: the same flow with taps; no horizontal overflow; a way out on screen; every
//                    button and select of the panel at least 44 px tall
//   attention        a 401 from the CRM on 'Sync now' → 'Needs attention: <sentence>' and the Access key field; a key
//                    without crm.objects.deals.write → exactly the missing-scope sentence; a sign-in older than 10
//                    minutes → 'Enter your password again', then connected
//   noserver         no server (the sandboxed frame that refuses every connection): #iv-crm-line is the one line; no
//                    Access key field, no vendor name; zero requests, zero policy refusals
//   tokenmode        the console with the shared API_TOKEN (lib13.serverConsole): the token-mode line; no Access key
//                    field; no request to a /v1/crm path
//   white-label      'HubSpot' only inside #iv-crm: the rest of the Integrations page, the toast after 'Sync now', the
//                    Investors page with its invite dialog open and the Dashboard have none; every email kind's sample
//                    has none and BANNED holds /hubspot/i; the help guide has none; WORD_RE finds nothing in #view
//   markup           the CRM's pipeline and stage labels and a log entry's person name with markup are drawn as text
//   managed-same     the managed edition's console (index.html): no #iv-crm, no /v1/crm request, no console error
// Screenshots: <P6_OUT>/shots (crm-*.png), one per size and state, for the owner.
// The last line is "CRM CONSOLE: PASS (parts run: N)" or "CRM CONSOLE: FAIL (parts run: N) - <failed parts>".
//   NODE_PATH=$(npm root -g) P6_OUT=<folder> node crm-console.js [--part connect-desktop,...]
'use strict';
process.env.GATE_FRESH = '1'; // every part runs each time
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const L = require('./lib17.js');
const L6 = require(path.join(L.P6, 'lib.js'));
const T13 = require(path.join(L.P13, 'checks/lib13.js'));
const L10 = T13.L10;

const FIRM = 'Harbor Ridge Capital';
const SHOTS = path.join(L6.OUT, 'shots');
const W = {
  noServer: 'Connecting your CRM needs your integration server.',
  token: 'Connecting your CRM needs the portal opened from your integration server, with your own sign-in.',
  connected: 'Connected to HubSpot account 990001 (crm-standin.example).',
  live: 'Live connection: To be confirmed',
  c03: 'Privacy notice for investors: To be confirmed with counsel',
  d03: 'Investors who turned offering emails off in the portal are marked "Offering emails turned off in the portal" in HubSpot: leave them out of your offering emails there. Email-law handling: To be confirmed with counsel.',
  erasure: 'Deleting an investor here does not delete them in HubSpot: handle an erasure request in both places.',
  attention401: 'Needs attention: Your CRM no longer accepts this access key. Paste a new key.',
  missingDeals: 'Your key is missing permission to change deals. Add it in HubSpot and paste the key again.',
  forget: "Forget this CRM's records"
};
const STAGES = ['invited', 'started', 'signed', 'accredited', 'funded', 'cancelled'];
const DESKTOP = { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 };
// The owner's phone as the phase 13 and 15 checks stand in for it: Chromium with the iPhone profile.
const PHONE = {
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 3,
  isMobile: true,
  hasTouch: true,
  userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148'
};
const MARKUP = '<img src=x onerror=alert(1)>';

/** The firm's workspace: one raising offering, one investor (never-issued phone) invited to it, as the console makes one. */
function wsOf(workspace, name) {
  return {
    v: 2,
    tenant: { id: workspace, name: FIRM, shortName: 'Harbor Ridge' },
    offerings: [{ id: 'HRC-F1', name: 'Harbor Ridge Fund I', type: 'Fund', status: 'Raising', structure: { exemption: 'Rule 506(b)' } }],
    // the fields the console's own invite form gives a new investor (console.js addInvestor)
    investors: [{ id: 'HRC-1001', title: name || 'Quentin Example', contact: name || 'Quentin Example', type: 'individual', email: 'quentin@investor.example', phone: L.NEVER.phone(1), address: '', tinLast4: '', accreditation: { basis: '', date: '' }, taxForm: '', edelivery: false, onboarding: { status: 'invited', step: 0, invited: '2026-12-01', completed: '' }, payment: { method: 'check', bank: null }, positions: [] }],
    invitations: [{ id: 'ivt_1', investorId: 'HRC-1001', offeringId: 'HRC-F1', status: 'sent', cents: 5000000 }],
    runs: [],
    notices: [],
    audit: [],
    calls: [],
    requests: [],
    docs: []
  };
}

async function waitFor(page, fn, arg, ms) {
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
    await new Promise((r) => setTimeout(r, 100));
  }
}

/**
 * The served console of a new firm, on the Integrations page: { h, srv, o, A, page, crm (the /v1/crm requests),
 * dialogs, close }. opts: { context, name (the investor's name), stale (the sign-in made older than 10 minutes),
 * pipelines (the stand-in's pipelines) }.
 */
async function served(S, opts) {
  opts = opts || {};
  const h = await L.hub();
  if (opts.pipelines) h.pipelines = opts.pipelines;
  let srv = null;
  let A = null;
  try {
    srv = await L.served({ hub: h });
    const password = srv.letters(16);
    const up = await srv.signUp(FIRM, `owner.${srv.letters(6).toLowerCase()}@harborridge.example`, password);
    const cookie = await srv.fullSession(up.cookie);
    srv.confirmEmail(up.workspace);
    const o = { cookie, workspace: up.workspace, person: up.person, password };
    await L.seed(srv, cookie, wsOf(o.workspace, opts.name));
    if (opts.stale) srv.stale(cookie);
    A = await srv.open(S, cookie, { context: opts.context || DESKTOP });
    const page = A.page;
    const crm = [];
    const dialogs = [];
    page.on('request', (r) => {
      const u = r.url();
      if (u.startsWith(srv.base + '/v1/crm')) crm.push(`${r.method()} ${u.slice(srv.base.length)}`);
    });
    page.on('dialog', (d) => {
      dialogs.push(d.message());
      d.dismiss().catch(() => {});
    });
    await page.goto(srv.base + '/#console-integrations');
    await waitFor(page, (id) => !!(window.CVPortal && window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === id), o.workspace, 30000);
    await page.evaluate(() => (location.hash = 'console-integrations'));
    await waitFor(page, () => !!document.querySelector('#iv-crm'), null, 20000);
    const close = async () => {
      await A.context.close().catch(() => {});
      await srv.close();
      await h.close();
    };
    return { h, srv, o, A, page, crm, dialogs, close };
  } catch (e) {
    if (A) await A.context.close().catch(() => {});
    if (srv) await srv.close();
    await h.close();
    throw e;
  }
}

/** The panel read back. */
const panel = (page) =>
  page.evaluate(() => {
    const el = document.getElementById('iv-crm');
    if (!el) return null;
    const key = document.getElementById('crm-key');
    const lab = key ? document.querySelector(`label[for="${key.id}"]`) : null;
    const sel = (id) => {
      const s = document.getElementById(id);
      return s ? { value: s.value, options: Array.from(s.options).map((o) => ({ value: o.value, text: o.text })) } : null;
    };
    return {
      text: el.innerText,
      lines: el.innerText.split('\n').map((l) => l.trim()).filter(Boolean),
      line: ((document.getElementById('iv-crm-line') || {}).textContent || '').trim(),
      key: key ? { type: key.type, value: key.value, autocomplete: key.getAttribute('autocomplete'), spellcheck: key.getAttribute('spellcheck'), label: lab ? ((lab.querySelector('span') || lab).textContent || '').trim() : '' } : null,
      buttons: Array.from(el.querySelectorAll('button')).map((b) => b.textContent.trim()),
      pipeline: sel('crm-pipeline'),
      stages: ['invited', 'started', 'signed', 'accredited', 'funded', 'cancelled'].map((k) => sel(`crm-stage-${k}`)),
      error: ((document.getElementById('crm-key-err') || {}).textContent || '').trim(),
      imgs: el.querySelectorAll('img').length,
      log: Array.from(el.querySelectorAll('.crm-log li')).map((li) => li.innerText.trim())
    };
  });
const hasText = (page, words, ms) => waitFor(page, (w) => !!document.getElementById('iv-crm') && document.getElementById('iv-crm').innerText.indexOf(w) >= 0, words, ms);
/** Press a button of the panel (or the open dialog) by its words; a tap on a touch screen. */
async function press(page, words, touch, where) {
  const b = page.locator(`${where || '#iv-crm'} button`, { hasText: new RegExp(`^\\s*${words.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`) }).first();
  await b.waitFor({ state: 'visible', timeout: 10000 });
  await b.scrollIntoViewIfNeeded();
  if (touch) await b.tap();
  else await b.click();
}
async function typeKey(page, key, touch) {
  await page.locator('#crm-key').scrollIntoViewIfNeeded();
  if (touch) await page.locator('#crm-key').tap();
  await page.fill('#crm-key', key);
}
async function shot(page, name) {
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.waitForFunction(() => !document.querySelector('#toasts > *'), null, { timeout: 12000 }).catch(() => {});
  await page.screenshot({ path: path.join(SHOTS, name), fullPage: true });
}
const storageText = (page) =>
  page.evaluate(() => {
    const out = [];
    for (const s of [localStorage, sessionStorage]) for (let i = 0; i < s.length; i++) out.push(s.key(i) + '=' + s.getItem(s.key(i)));
    return out.join('\n');
  });

/** The served flow of connect-desktop and phone: connect, map, start, watch, disconnect. */
async function flow(check, S, tag, context, touch) {
  const T = await served(S, { context });
  try {
    const { page, h, srv, o } = T;
    let p = await panel(page);
    check(`${tag}: the Integrations page has the CRM panel with the 'Access key' field`, !!p && !!p.key && p.key.label === 'Access key' && p.key.type === 'password' && p.key.autocomplete === 'off' && p.key.spellcheck === 'false', p && p.key);
    await shot(page, `crm-${tag}-1-not-connected.png`);
    const key = h.addKey();
    await typeKey(page, key, touch);
    await press(page, 'Connect', touch);
    const conn = await hasText(page, W.connected, 20000);
    p = await panel(page);
    check(`${tag}: Connect shows '${W.connected}'`, conn, p && p.lines.slice(0, 6));
    const html = await page.evaluate(() => document.documentElement.outerHTML);
    const values = await page.evaluate(() => Array.from(document.querySelectorAll('input, textarea')).map((x) => x.value).join('\n'));
    const stored = await storageText(page);
    check(`${tag}: the key is in no DOM text or field value (the field is empty) and in no browser storage`, html.indexOf(key) < 0 && values.indexOf(key) < 0 && stored.indexOf(key) < 0 && (!p.key || p.key.value === ''), { html: html.indexOf(key) >= 0, values: values.indexOf(key) >= 0, storage: stored.indexOf(key) >= 0 });
    const sug = (await srv.call('GET', '/v1/crm/pipelines', { cookie: o.cookie })).body;
    await waitFor(page, () => !!document.getElementById('crm-stage-funded') && document.getElementById('crm-stage-funded').options.length > 1, null, 15000);
    p = await panel(page);
    const want = sug && sug.suggested && sug.suggested[p.pipeline && p.pipeline.value];
    check(`${tag}: the map shows the account's pipeline and the suggested stage for each of the six steps`, !!want && p.stages.every((s, i) => s && s.value === want[STAGES[i]] && s.options[0].text === 'Not mapped'), { pipeline: p.pipeline && p.pipeline.value, shown: p.stages.map((s) => s && s.value), want });
    check(`${tag}: nothing is sent to the CRM before 'Start syncing'`, h.contacts.size === 0 && h.deals.size === 0, { contacts: h.contacts.size, deals: h.deals.size });
    await shot(page, `crm-${tag}-2-connected-map.png`);
    const t0 = Date.now();
    await press(page, 'Start syncing', touch);
    const sent = await poll(() => h.contacts.size >= 1 && h.deals.size >= 1, 5000);
    check(`${tag}: 'Start syncing' → the stand-in receives a contact and a deal for the seeded investor within 5 s`, sent && Array.from(h.contacts.values()).some((c) => String(c.properties.email).toLowerCase() === 'quentin@investor.example'), { contacts: h.contacts.size, deals: h.deals.size, ms: Date.now() - t0 });
    check(`${tag}: 'Sync now' is shown while syncing`, await waitFor(page, () => Array.from(document.querySelectorAll('#iv-crm button')).some((b) => b.textContent.trim() === 'Sync now'), null, 10000));
    const logged = await waitFor(page, () => Array.from(document.querySelectorAll('#iv-crm .crm-log li')).some((li) => /\bSent\b/.test(li.innerText)), null, 15000);
    p = await panel(page);
    check(`${tag}: the sync log lists 'Sent' entries with the person's name`, logged && p.log.some((l) => /Quentin Example/.test(l) && /\bSent\b/.test(l)), p.log.slice(0, 4));
    check(`${tag}: '${W.live}', the C-03 line and the D-03 line are shown`, p.lines.indexOf(W.live) >= 0 && p.lines.indexOf(W.c03) >= 0 && p.lines.indexOf(W.d03) >= 0 && p.lines.indexOf(W.erasure) >= 0, p.lines.filter((l) => /To be confirmed|HubSpot:/.test(l)));
    await shot(page, `crm-${tag}-3-syncing.png`);
    await press(page, 'Disconnect', touch);
    const asked = await waitFor(page, () => !!document.querySelector('#dlg[open]') && /Disconnect your CRM\?/.test(document.querySelector('#dlg').innerText), null, 10000);
    check(`${tag}: Disconnect asks first`, asked);
    await press(page, 'Disconnect', touch, '#dlg');
    const gone = await waitFor(page, () => !!document.getElementById('crm-key') && Array.from(document.querySelectorAll('#iv-crm button')).some((b) => b.textContent.trim() === "Forget this CRM's records"), null, 15000);
    p = await panel(page);
    check(`${tag}: after Disconnect: the Access key field again and "${W.forget}"`, gone, p && p.buttons);
    await shot(page, `crm-${tag}-4-disconnected.png`);
    return T;
  } catch (e) {
    await T.close();
    throw e;
  }
}

const parts = {
  'connect-desktop': async ({ check, S }) => {
    const T = await flow(check, S, 'desktop', DESKTOP, false);
    try {
      check('desktop: no page error', !T.A.errors.length, T.A.errors.slice(0, 5));
      check('desktop: no request left this machine', !T.A.net.external.length, T.A.net.external.slice(0, 5));
    } finally {
      await T.close();
    }
  },
  phone: async ({ check, S }) => {
    const T = await flow(check, S, 'phone', PHONE, true);
    try {
      const page = T.page;
      await page.evaluate(() => document.getElementById('iv-crm').scrollIntoView());
      const over = await page.evaluate(() => ({ sw: document.scrollingElement.scrollWidth, cw: innerWidth }));
      check('phone: no horizontal overflow (scrollWidth ≤ 390)', over.sw <= 390, over);
      const small = await page.evaluate(() =>
        Array.from(document.querySelectorAll('#iv-crm button, #iv-crm select'))
          .filter((x) => x.offsetWidth || x.offsetHeight)
          .map((x) => ({ t: (x.textContent || x.id).trim().slice(0, 30), h: Math.round(x.getBoundingClientRect().height) }))
          .filter((x) => x.h < 44)
      );
      check('phone: every button and select of the panel is at least 44 px tall', small.length === 0, small);
      await L10.wayOut(check, page);
      check('phone: no page error', !T.A.errors.length, T.A.errors.slice(0, 5));
    } finally {
      await T.close();
    }
  },
  attention: async ({ check, S }) => {
    let T = await served(S, {});
    try {
      const { page, h } = T;
      await typeKey(page, h.addKey());
      await press(page, 'Connect');
      await hasText(page, W.connected, 20000);
      await waitFor(page, () => !!document.getElementById('crm-stage-funded') && document.getElementById('crm-stage-funded').options.length > 1, null, 15000);
      await press(page, 'Start syncing');
      await poll(() => h.contacts.size >= 1 && h.deals.size >= 1, 8000);
      // the investor's phone changed through the console's own save, so the next run has a write to make
      await page.evaluate((phone) => {
        const NS = window.CVPortal;
        NS.state.ws.investors[0].phone = phone;
        NS.app.save(true);
      }, L.NEVER.phone(2));
      await poll(() => {
        const got = T.srv.opened(T.o.workspace);
        return !!got && got.ws.investors[0].phone === L.NEVER.phone(2);
      }, 8000);
      h.fail = [{ code: 401, path: '/crm/objects', times: 5 }];
      await press(page, 'Sync now');
      const att = await hasText(page, W.attention401, 15000);
      let p = await panel(page);
      check(`a 401 on 'Sync now' shows '${W.attention401}' and the Access key field`, att && !!p.key, p && p.lines.slice(0, 6));
      await shot(page, 'crm-desktop-5-needs-attention.png');
      h.fail = [];
      const scopes = (await import(pathToFileURL(path.join(L.ROOT, 'server/test/hubspot-fake.mjs')).href)).SIX.filter((s) => s !== 'crm.objects.deals.write');
      await typeKey(page, h.addKey({ scopes }));
      await press(page, 'Connect');
      await waitFor(page, () => !!document.getElementById('crm-key-err') && document.getElementById('crm-key-err').textContent.trim() !== '', null, 15000);
      p = await panel(page);
      check('a key without crm.objects.deals.write shows exactly the missing-scope sentence', p.error === W.missingDeals && p.key && p.key.value === '', { error: p.error, cleared: p.key && p.key.value === '' });
      check('attention: no page error', !T.A.errors.length, T.A.errors.slice(0, 5));
    } finally {
      await T.close();
    }
    T = await served(S, { stale: true });
    try {
      const { page, h, o } = T;
      await typeKey(page, h.addKey());
      await press(page, 'Connect');
      const asked = await waitFor(page, () => !!document.querySelector('#dlg[open]') && /Enter your password again/.test(document.querySelector('#dlg').innerText) && !!document.getElementById('session-pw'), null, 15000);
      check("a sign-in older than 10 minutes gets 'Enter your password again'", asked);
      if (asked) {
        await page.fill('#session-pw', o.password);
        await page.locator('#session-confirm button[type=submit]').click();
      }
      const conn = await hasText(page, W.connected, 20000);
      check('after the password the key connects', conn, (await panel(page)).lines.slice(0, 4));
      check('stale: no page error', !T.A.errors.length, T.A.errors.slice(0, 5));
    } finally {
      await T.close();
    }
  },
  noserver: async ({ check, S }) => {
    const { A, fr } = await T13.framedConsole(S, 'phone');
    try {
      await L10.proveRefused(check, A, fr);
      await fr.evaluate(() => (location.hash = '#console-integrations'));
      await fr.waitForSelector('#iv-crm', { timeout: 20000 }).catch(() => {});
      await fr.waitForTimeout(500);
      const sec = await fr.evaluate(() => {
        const el = document.getElementById('iv-crm');
        return el ? { line: ((document.getElementById('iv-crm-line') || {}).textContent || '').trim(), key: !!el.querySelector('#crm-key'), text: el.innerText } : null;
      });
      check(`without a server #iv-crm-line is '${W.noServer}'`, !!sec && sec.line === W.noServer, sec && sec.line);
      check('without a server the panel has no Access key field and no vendor name', !!sec && !sec.key && L.vendorHits(sec.text).length === 0, sec && { key: sec.key, hits: L.vendorHits(sec.text) });
      await L10.quiet(check, A, fr);
    } finally {
      await A.context.close();
    }
  },
  tokenmode: async ({ check, S }) => {
    const sc = await T13.serverConsole(S, {});
    try {
      const page = sc.page;
      const crm = [];
      page.on('request', (r) => /\/v1\/crm(\/|\?|$)/.test(r.url()) && crm.push(r.url()));
      await L6.consoleRoute(page, 'console-integrations', '#iv-crm');
      await page.waitForTimeout(1000);
      const sec = await page.evaluate(() => {
        const el = document.getElementById('iv-crm');
        return el ? { line: ((document.getElementById('iv-crm-line') || {}).textContent || '').trim(), key: !!el.querySelector('#crm-key'), text: el.innerText } : null;
      });
      check(`token mode: #iv-crm-line is '${W.token}'`, !!sec && sec.line === W.token, sec && sec.line);
      check('token mode: no Access key field and no vendor name', !!sec && !sec.key && L.vendorHits(sec.text).length === 0, sec && { key: sec.key, hits: L.vendorHits(sec.text) });
      check('token mode: no request to a /v1/crm path', crm.length === 0, crm.slice(0, 5));
    } finally {
      await sc.close();
    }
  },
  'white-label': async ({ check, S }) => {
    const T = await served(S, {});
    try {
      const { page, h } = T;
      await typeKey(page, h.addKey());
      await press(page, 'Connect');
      await hasText(page, W.connected, 20000);
      await waitFor(page, () => !!document.getElementById('crm-stage-funded') && document.getElementById('crm-stage-funded').options.length > 1, null, 15000);
      await press(page, 'Start syncing');
      await poll(() => h.contacts.size >= 1 && h.deals.size >= 1, 8000);
      await page.waitForFunction(() => !document.querySelector('#toasts > *'), null, { timeout: 12000 }).catch(() => {});
      await press(page, 'Sync now');
      await waitFor(page, () => !!document.querySelector('#toasts > *'), null, 5000);
      const integ = await page.evaluate(() => {
        const inside = (document.getElementById('iv-crm') || {}).innerText || '';
        const view = document.getElementById('view');
        const copy = view.cloneNode(true);
        const crm = copy.querySelector('#iv-crm');
        if (crm) crm.remove();
        document.body.appendChild(copy);
        copy.style.position = 'absolute';
        copy.style.left = '-99999px';
        const rest = copy.innerText;
        copy.remove();
        return { inside, rest, toasts: ((document.getElementById('toasts') || {}).innerText || '') };
      });
      check("'HubSpot' is inside #iv-crm", /hubspot/i.test(integ.inside));
      check('the rest of the Integrations page names no vendor', L.vendorHits(integ.rest).length === 0, L.vendorHits(integ.rest).slice(0, 5));
      check("the toast after 'Sync now' is shown and names no vendor", integ.toasts.trim() !== '' && L.vendorHits(integ.toasts).length === 0, integ.toasts);
      const words = await page.evaluate(() => document.getElementById('view').innerText);
      check('WORD_RE finds nothing in #view (Integrations)', !L.WORD_RE.test(words));
      await page.evaluate(() => (location.hash = 'console-investors'));
      const inviteOn = await waitFor(page, () => !!document.querySelector('#view [data-action=invite-toggle]'), null, 15000);
      check("the Investors page shows its invite button", inviteOn, await page.evaluate(() => ({ hash: location.hash, view: ((document.getElementById('view') || {}).innerText || '').slice(0, 300) })));
      if (inviteOn) await page.locator('#view [data-action=invite-toggle]').first().click();
      await page.waitForTimeout(800);
      const inv = await page.evaluate(() => document.getElementById('view').innerText + '\n' + ((document.getElementById('dlg') || {}).innerText || ''));
      // The invited investor's row has the portal's own "Resend" button (an invitation sent again); BANNED's /\bresend\b/i
      // is there for the mail company of that name, so only a line that is exactly that button's word is left out here.
      const invHits = L.vendorHits(inv).filter((l) => l.trim() !== 'Resend');
      check('the Investors page with its invite form open names no vendor (its own "Resend" button aside)', inv.length > 0 && invHits.length === 0, invHits.slice(0, 5));
      await page.evaluate(() => (location.hash = 'console'));
      await page.waitForTimeout(1200);
      const dash = await page.evaluate(() => document.getElementById('view').innerText);
      check('the Dashboard names no vendor', dash.length > 0 && L.vendorHits(dash).length === 0, L.vendorHits(dash).slice(0, 5));
      const E = require(path.join(L.ROOT, 'assets/js/emails.js'));
      check('emails.js BANNED holds a /hubspot/i entry', E.BANNED.some((re) => re.source === 'hubspot' && re.flags.indexOf('i') >= 0), E.BANNED.map(String));
      const hits = [];
      let n = 0;
      for (const [kind, k] of Object.entries(E.KINDS))
        for (const variant of k.variants) {
          const m = E.render(kind, k.sample(variant));
          n++;
          const t = [m.subject, m.preheader, m.text, m.html].join('\n');
          if (/hubspot/i.test(t)) hits.push(`${kind}/${variant}`);
        }
      check(`every email kind's sample (${n}) names no CRM`, n > 0 && hits.length === 0, hits.slice(0, 5));
      const G = await import(pathToFileURL(path.join(L.ROOT, 'server/lib/help-guide.mjs')).href);
      const guide = JSON.stringify(G.GUIDE);
      check('the help guide (server/lib/help-guide.mjs) names no CRM vendor', !/hubspot/i.test(guide));
      check('white-label: no page error', !T.A.errors.length, T.A.errors.slice(0, 5));
    } finally {
      await T.close();
    }
  },
  markup: async ({ check, S }) => {
    const st = (id, label, order, isClosed, probability) => ({ id, label, displayOrder: order, metadata: { isClosed, probability } });
    const pipelines = [{ id: 'mk', label: MARKUP, displayOrder: 0, stages: [st('s1', 'A & B', 0, 'false', '0.2'), st('s2', MARKUP, 1, 'false', '0.5'), st('s3', 'Won', 2, 'true', '1.0'), st('s4', 'Lost', 3, 'true', '0.0')] }];
    const NAME = '<b>Quentin</b> Example';
    const T = await served(S, { pipelines, name: NAME });
    try {
      const { page, h } = T;
      await typeKey(page, h.addKey());
      await press(page, 'Connect');
      await hasText(page, W.connected, 20000);
      await waitFor(page, () => !!document.getElementById('crm-stage-funded') && document.getElementById('crm-stage-funded').options.length > 1, null, 15000);
      let p = await panel(page);
      const popt = p.pipeline && p.pipeline.options.find((x) => x.value === 'mk');
      check("the pipeline's label is drawn as text (the option text equals the label)", !!popt && popt.text === MARKUP, popt);
      const sopt = p.stages[0] && p.stages[0].options.map((x) => x.text);
      check("the stages 'A & B' and the markup label are option texts", !!sopt && sopt.indexOf('A & B') >= 0 && sopt.indexOf(MARKUP) >= 0, sopt);
      check('no img element in #iv-crm', p.imgs === 0, p.imgs);
      await press(page, 'Start syncing');
      await poll(() => h.contacts.size >= 1, 8000);
      const logged = await waitFor(page, (n) => Array.from(document.querySelectorAll('#iv-crm .crm-log li')).some((li) => li.innerText.indexOf(n) >= 0), NAME, 15000);
      p = await panel(page);
      const el = await page.evaluate(() => document.querySelectorAll('#iv-crm img, #iv-crm .crm-log b').length);
      check("a log entry's person name with markup is drawn as text", logged && el === 0, { logged, elements: el, log: p.log.slice(0, 2) });
      check('no alert ran', T.dialogs.length === 0, T.dialogs);
      check('markup: no page error', !T.A.errors.length, T.A.errors.slice(0, 5));
    } finally {
      await T.close();
    }
  },
  'managed-same': async ({ check, S }) => {
    const A = await L6.open(S, { context: DESKTOP });
    try {
      const page = A.page;
      const crm = [];
      page.on('request', (r) => /\/v1\/crm(\/|\?|$)/.test(r.url()) && crm.push(r.url()));
      await page.goto(`${S.origin}/index.html`);
      await page.evaluate(() => Object.keys(localStorage).forEach((k) => localStorage.removeItem(k)));
      await page.goto(`${S.origin}/index.html`);
      await page.waitForFunction(() => !!(window.CVPortal && window.CVPortal.app && window.CVPortal.state), null, { timeout: 30000 });
      await page.evaluate(() => window.CVPortal.app.setClient('kestrel-bay', 'console'));
      await page.waitForFunction(() => !!(window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === 'kestrel-bay'), null, { timeout: 30000 });
      await page.evaluate(() => (location.hash = '#console-integrations'));
      await page.waitForTimeout(1500);
      const has = await page.evaluate(() => !!document.getElementById('iv-crm'));
      check('the managed console has no #iv-crm', !has);
      check('the managed console makes no /v1/crm request', crm.length === 0, crm.slice(0, 5));
      check('the managed console has no console error', !A.errors.length, A.errors.slice(0, 5));
    } finally {
      await A.context.close();
    }
  }
};

L.runParts(parts, { name: 'CRM CONSOLE', unit: 'parts', flag: '--part', browser: true });
