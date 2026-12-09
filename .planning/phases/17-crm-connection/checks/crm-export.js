// gate: browser
// last "CRM EXPORT: PASS (parts run: 4)"
// Plan 17-04 (D-04, CRM-18, CRM-14, CRM-15; PD-28..PD-34): 'Download CRM file' in the Integrations CRM panel (#iv-crm) on
// a served console, with a shared token and without a server. The file is the same eight columns from the same function
// (assets/js/crm-map.js rows() and csv()); a served download is the server's GET /v1/crm/export and its change log, the
// others are built in the browser and logged in the console's own change log. Nothing here reaches the outside world: the
// served part's CRM stand-in (lib17.hub()) is started only because lib17.served() needs one, and nothing is connected;
// the investors' values are never-issued ones (lib17.NEVER) or the Kestrel Bay sample.
// Parts:
//   served     1280x800: the Owner on the served console, no CRM connected: 'Download CRM file' → a download whose text
//              equals GET /v1/crm/export's csv; the server change log has 'CRM file downloaded' with '1 rows'
//   noserver   the sandboxed frame that refuses every connection, the Kestrel Bay sample: #iv-crm-line is exactly
//              17-05's no-server sentence and the button is a separate element in #iv-crm; the download starts with the
//              eight columns and holds every sample investor's email; zero requests and zero policy refusals; the
//              console's change log (ws.audit) has 'CRM file downloaded' with the row count
//   tokenmode  the console with the shared API_TOKEN (lib13.serverConsole): the file is built in the browser; no /v1/crm
//              request; the same columns; an investor unsubscribed on the server (its one-click route) reads 'yes'
//   phone      390x844 with touch, no server: the button is tapped and the download happens; no horizontal overflow; the
//              button is at least 44 px tall
// In every part the file text and the panel give no lib17.vendorHits and no WORD_RE match (served: the button and its hint
// only, since D-02 lets the served panel name the CRM, as 17-05 drew it).
// Screenshots: <P6_OUT>/shots (export-*.png). The last line is "CRM EXPORT: PASS (parts run: N)" or
// "CRM EXPORT: FAIL (parts run: N) - <failed parts>".
//   NODE_PATH=$(npm root -g) P6_OUT=<folder> node crm-export.js [--part served,noserver,tokenmode,phone]
'use strict';
process.env.GATE_FRESH = '1'; // every part runs each time
const fs = require('fs');
const path = require('path');
const L = require('./lib17.js');
const L6 = require(path.join(L.P6, 'lib.js'));
const T13 = require(path.join(L.P13, 'checks/lib13.js'));
const L10 = T13.L10;

const FIRM = 'Harbor Ridge Capital';
const SHOTS = path.join(L6.OUT, 'shots');
const HEADER = 'First name,Last name,Email,Phone,Offering,Commitment amount,Stage,Offering emails off';
const BUTTON = 'Download CRM file';
const HINT = 'A spreadsheet file of the same fields, for any CRM.';
const NO_SERVER = 'Connecting your CRM needs your integration server.';
const TOKEN = 'Connecting your CRM needs the portal opened from your integration server, with your own sign-in.';
const DESKTOP = { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 };

/** The firm's workspace: one raising offering, one investor invited to it (crm-console.js wsOf). */
function wsOf(workspace) {
  return {
    v: 2,
    tenant: { id: workspace, name: FIRM, shortName: 'Harbor Ridge' },
    offerings: [{ id: 'HRC-F1', name: 'Harbor Ridge Fund I', shortName: 'Fund I', type: 'Fund', status: 'Raising', structure: { exemption: 'Rule 506(b)' } }],
    investors: [{ id: 'HRC-1001', title: 'Quentin Example', contact: 'Quentin Example', type: 'individual', email: 'quentin@investor.example', phone: L.NEVER.phone(1), address: '', tinLast4: '', accreditation: { basis: '', date: '' }, taxForm: '', edelivery: false, onboarding: { status: 'invited', step: 0, invited: '2026-12-01', completed: '' }, payment: { method: 'check', bank: null }, positions: [] }],
    invitations: [{ id: 'ivt_1', investorId: 'HRC-1001', offeringId: 'HRC-F1', status: 'sent', cents: 5000000 }],
    runs: [],
    notices: [],
    audit: [],
    calls: [],
    requests: [],
    docs: []
  };
}

async function shot(page, name) {
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.waitForFunction(() => !document.querySelector('#toasts > *'), null, { timeout: 12000 }).catch(() => {});
  await page.screenshot({ path: path.join(SHOTS, name), fullPage: true });
}
/** The panel and its button read back from a page or frame. */
const panelOf = (where) =>
  where.evaluate(
    ({ BUTTON }) => {
      const el = document.getElementById('iv-crm');
      if (!el) return null;
      const line = document.getElementById('iv-crm-line');
      const b = Array.from(el.querySelectorAll('button')).find((x) => x.textContent.trim() === BUTTON);
      return {
        text: el.innerText,
        lines: el.innerText.split('\n').map((l) => l.trim()).filter(Boolean),
        line: line ? line.textContent.trim() : '',
        button: !!b,
        separate: !!b && !!line && !line.contains(b) && b !== line,
        action: b ? b.getAttribute('data-action') : '',
        height: b ? Math.round(b.getBoundingClientRect().height) : 0
      };
    },
    { BUTTON }
  );
/** Press the button (a tap on a touch screen) and read the download that follows: { name, text } or null. */
async function download(page, where, touch) {
  const b = where.locator('#iv-crm button', { hasText: BUTTON }).first();
  await b.waitFor({ state: 'visible', timeout: 15000 });
  await b.scrollIntoViewIfNeeded();
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), touch ? b.tap() : b.click()]).catch(() => [null]);
  if (!dl) return null;
  const file = await dl.path();
  return { name: dl.suggestedFilename(), text: file ? fs.readFileSync(file, 'utf8') : '' };
}
const linesOf = (csv) => String(csv).split('\r\n').filter((l, i, all) => !(i === all.length - 1 && l === ''));
/** White label for the file and the panel: no vendor name, no forbidden word. */
function clean(check, tag, fileText, panelText) {
  const hits = L.vendorHits(fileText).concat(L.vendorHits(panelText));
  check(`${tag}: the file and the panel name no vendor`, hits.length === 0, hits.slice(0, 5));
  check(`${tag}: WORD_RE finds nothing in the file or the panel`, !L.WORD_RE.test(fileText) && !L.WORD_RE.test(panelText));
}
/** The no-server console (the sandboxed frame), on the Integrations page, with the refusals proven and counters cleared. */
async function framedIntegrations(check, S, size) {
  const { A, fr } = await T13.framedConsole(S, size);
  await L10.proveRefused(check, A, fr);
  await fr.evaluate(() => (location.hash = '#console-integrations'));
  await fr.waitForSelector('#iv-crm', { timeout: 20000 }).catch(() => {});
  await fr.waitForTimeout(500);
  return { A, fr };
}
/** The browser-built file checked against the console's own workspace and change log. */
async function browserFile(check, tag, fr, got) {
  const lines = got ? linesOf(got.text) : [];
  check(`${tag}: the download happened, named crm-contacts-<date>.csv`, !!got && /^crm-contacts-\d{4}-\d{2}-\d{2}\.csv$/.test(got.name), got && got.name);
  check(`${tag}: the file starts with the eight columns`, lines[0] === HEADER, lines[0]);
  const want = await fr.evaluate(() => {
    const ws = window.CVPortal.state.ws;
    const emails = (ws.investors || []).map((i) => String(i.email || '').trim().toLowerCase()).filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e));
    const log = (ws.audit || []).filter((e) => e.action === 'CRM file downloaded').map((e) => e.detail);
    return { emails, log };
  });
  const cells = lines.slice(1).map((l) => l.split(',')[2]);
  const missing = want.emails.filter((e) => cells.indexOf(e) < 0);
  check(`${tag}: the file holds every investor of the workspace (${want.emails.length})`, want.emails.length > 0 && missing.length === 0, missing.slice(0, 5));
  check(`${tag}: the console's change log has 'CRM file downloaded' with '${lines.length - 1} rows'`, want.log.length === 1 && want.log[0] === `${lines.length - 1} rows`, want.log);
  return lines;
}

const parts = {
  served: async ({ check, S }) => {
    const h = await L.hub();
    let srv = null;
    let A = null;
    try {
      srv = await L.served({ hub: h });
      const o = await L.owner(srv, FIRM);
      await L.seed(srv, o.cookie, wsOf(o.workspace));
      A = await srv.open(S, o.cookie, { context: Object.assign({ acceptDownloads: true }, DESKTOP) });
      const page = A.page;
      const crm = [];
      page.on('request', (r) => r.url().startsWith(srv.base + '/v1/crm') && crm.push(`${r.method()} ${r.url().slice(srv.base.length)}`));
      await page.goto(srv.base + '/#console-integrations');
      await page.waitForFunction((id) => !!(window.CVPortal && window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === id), o.workspace, { timeout: 30000 }).catch(() => {});
      await page.evaluate(() => (location.hash = 'console-integrations'));
      await page.waitForFunction(() => !!document.querySelector('#iv-crm #crm-key'), null, { timeout: 20000 }).catch(() => {});
      const p = await panelOf(page);
      check(`served: no CRM connected and '${BUTTON}' with its hint is in #iv-crm`, !!p && p.button && p.action === 'crm-export' && p.lines.indexOf(HINT) >= 0, p && { button: p.button, lines: p.lines.slice(0, 8) });
      await shot(page, 'export-served-desktop.png');
      const got = await download(page, page, false);
      const server = await srv.call('GET', '/v1/crm/export', { cookie: o.cookie });
      check('served: the download happened', !!got, got);
      check('served: the downloaded text equals GET /v1/crm/export’s csv and its file name', !!got && server.status === 200 && got.text === server.body.csv && got.name === server.body.filename, { status: server.status, same: !!got && got.text === (server.body && server.body.csv), name: got && got.name });
      const lines = got ? linesOf(got.text) : [];
      check('served: the eight columns and the seeded investor’s row', lines[0] === HEADER && lines.length === 2 && lines[1].split(',')[2] === 'quentin@investor.example', lines);
      check("served: the button asked the server (GET /v1/crm/export)", crm.indexOf('GET /v1/crm/export') >= 0, crm);
      const log = ((await srv.call('GET', '/v1/audit?limit=1000', { cookie: o.cookie })).body || {}).entries || [];
      const got2 = log.filter((e) => e.action === 'CRM file downloaded').map((e) => e.detail);
      check("served: the server change log has 'CRM file downloaded' with '1 rows' (the button's, then this check's own call)", got2.length === 2 && got2.every((d) => d === '1 rows'), got2);
      // D-02: the served panel may name the CRM (17-05's lines); its new button and hint, and the file, may not.
      clean(check, 'served', got ? got.text : '', p ? p.lines.filter((l) => l === BUTTON || l === HINT).join('\n') : '');
      check('served: no page error', !A.errors.length, A.errors.slice(0, 5));
      check('served: no request left this machine', !A.net.external.length, A.net.external.slice(0, 5));
    } finally {
      if (A) await A.context.close().catch(() => {});
      if (srv) await srv.close();
      await h.close();
    }
  },
  noserver: async ({ check, S }) => {
    const { A, fr } = await framedIntegrations(check, S, 'desktop');
    try {
      const p = await panelOf(fr);
      check(`noserver: #iv-crm-line is exactly '${NO_SERVER}'`, !!p && p.line === NO_SERVER, p && p.line);
      check(`noserver: '${BUTTON}' is a separate element in #iv-crm, with its hint`, !!p && p.separate && p.action === 'crm-export' && p.lines.indexOf(HINT) >= 0, p);
      await shot(A.page, 'export-noserver-desktop.png');
      const got = await download(A.page, fr, false);
      await browserFile(check, 'noserver', fr, got);
      clean(check, 'noserver', got ? got.text : '', p ? p.text : '');
      await L10.quiet(check, A, fr);
    } finally {
      await A.context.close();
    }
  },
  tokenmode: async ({ check, S }) => {
    const sc = await T13.serverConsole(S, { context: Object.assign({ acceptDownloads: true }, DESKTOP) });
    try {
      const page = sc.page;
      const crm = [];
      page.on('request', (r) => /\/v1\/crm(\/|\?|$)/.test(r.url()) && crm.push(r.url()));
      // One investor of the sample turns offering emails off through the server's one-click route.
      const pick = await page.evaluate(() => {
        const ws = window.CVPortal.state.ws;
        const inv = ws.investors.find((i) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(i.email || '').trim()) && !(i.emailPrefs && i.emailPrefs.offering === false));
        return { workspace: ws.tenant.id, firm: ws.tenant.name, id: inv.id, email: String(inv.email).trim().toLowerCase() };
      });
      const stop = sc.srv.server.messages.unsubscribeUrl(pick.workspace, pick.id, pick.email, `${sc.srv.base}/portal.html`, pick.firm);
      const u = await fetch(stop.header, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      check('tokenmode: the investor’s one-click unsubscribe was accepted by the server', u.status === 200, u.status);
      await L6.consoleRoute(page, 'console-integrations', '#iv-crm');
      await page.waitForTimeout(500);
      const p = await panelOf(page);
      check(`tokenmode: #iv-crm-line is '${TOKEN}' and '${BUTTON}' is a separate element`, !!p && p.line === TOKEN && p.separate && p.action === 'crm-export', p && { line: p.line, separate: p.separate });
      await shot(page, 'export-tokenmode-desktop.png');
      const got = await download(page, page, false);
      const lines = got ? linesOf(got.text) : [];
      check('tokenmode: the download happened, starting with the eight columns', !!got && lines[0] === HEADER, lines[0]);
      const row = lines.slice(1).find((l) => l.split(',')[2] === pick.email);
      check(`tokenmode: the investor unsubscribed on the server reads 'yes'`, !!row && row.split(',').pop() === 'yes', row);
      const log = await page.evaluate(() => (window.CVPortal.state.ws.audit || []).filter((e) => e.action === 'CRM file downloaded').map((e) => e.detail));
      check(`tokenmode: the console's change log has 'CRM file downloaded' with '${lines.length - 1} rows'`, log.length === 1 && log[0] === `${lines.length - 1} rows`, log);
      check('tokenmode: no request to a /v1/crm path', crm.length === 0, crm.slice(0, 5));
      clean(check, 'tokenmode', got ? got.text : '', p ? p.text : '');
      check('tokenmode: no page error', !sc.A.errors.length, sc.A.errors.slice(0, 5));
    } finally {
      await sc.close();
    }
  },
  phone: async ({ check, S }) => {
    const { A, fr } = await framedIntegrations(check, S, 'phone');
    try {
      const p = await panelOf(fr);
      check(`phone: '${BUTTON}' is in #iv-crm and at least 44 px tall`, !!p && p.button && p.height >= 44, p && { button: p.button, height: p.height });
      await fr.evaluate(() => document.getElementById('iv-crm').scrollIntoView());
      await shot(A.page, 'export-noserver-phone.png');
      const got = await download(A.page, fr, true);
      await browserFile(check, 'phone', fr, got);
      const over = await fr.evaluate(() => ({ sw: document.scrollingElement.scrollWidth, cw: innerWidth }));
      check('phone: no horizontal overflow (scrollWidth ≤ 390)', over.sw <= 390, over);
      clean(check, 'phone', got ? got.text : '', p ? p.text : '');
      await L10.quiet(check, A, fr);
    } finally {
      await A.context.close();
    }
  }
};

L.runParts(parts, { name: 'CRM EXPORT', unit: 'parts', flag: '--part', browser: true });
