// gate: none
// The shared helpers of phase 17's checks (test-only; never shipped). Required by every phase 17 check:
//   const L = require('./lib17.js');
// Requiring it starts nothing: hub() and served() are async and start their servers only when called.
// - ROOT, P, P6, P13, P15, P16: the checkout and the phase folders (absolute paths).
// - runParts, open, freePort, stripLinkTokens, VENDORS, VENDOR_RE, WORD_RE: phase 6's checks/lib.js, as it gives them.
//   Every phase 17 check starts "// gate: node" (or "// gate: browser"), then // last "<NAME>: PASS (cases run: N)", and
//   calls runParts with unit 'cases', flag '--case'.
// - NEVER: never-issued values only: tin '000-12-3456', ein '00-1234567', routing '190000017' (prefix 19 is not an
//   assigned routing prefix; it passes the ABA check digit, as phase 16's lib16.js NEVER.rdfi), account(n) '99' and n as
//   8 digits, phone(n) (212) 555-01nn.
// - planted(id, name) → { investor, secrets }: an investor { id, contact, title, type 'individual', email
//   <slug>@investor.example, phone NEVER.phone(n) } that also holds every never-sent field of 17-RESEARCH 3.4, each with
//   a distinct never-issued value; secrets is every one of those values as an exact string (no check prints them).
// - hub() → the CRM stand-in, fakeHubspot() of server/test/hubspot-fake.mjs (dynamic import).
// - served({ env, hub }) → phase 15's lib15.js servedPortal object (the same fields and helpers), for a server made with
//   createServer({ env: full, crm: { base: hub.base, ca: hub.ca } }): the portal served on a free loopback port, its
//   CRM calls going to the stand-in only.
// - owner(srv, firm) → { cookie, workspace, person }: a firm signed up through the route, two-step set up (a full,
//   fresh session) and its email confirmed.
// - seed(srv, cookie, ws) → { version }: PUT /v1/workspace { version: 0, ws } as the Owner.
// - NAMES: assets/js/emails.js BANNED plus /anthropic/i, /claude/i and /hubspot/i. vendorHits(text) → the lines of text
//   matching NAMES, VENDORS, VENDOR_RE (each line after stripLinkTokens) or WORD_RE.
// - keysDeep(value): every key at any depth, as server/test/helpers.mjs (replies are checked by keys, never by a
//   whole-text scan over random ids).
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { pathToFileURL } = require('url');

const ROOT = path.resolve(__dirname, '..', '..', '..', '..');
const P = path.join(ROOT, '.planning/phases/17-crm-connection');
const P6 = path.join(ROOT, '.planning/phases/06-onboarding-forms-w-9-and-w-8-collected-in-the-investor-onboa/checks');
const P13 = path.join(ROOT, '.planning/phases/13-email-overhaul');
const P15 = path.join(ROOT, '.planning/phases/15-security');
const P16 = path.join(ROOT, '.planning/phases/16-nacha-ach-and-the-zero-cost-money-path');

const L6 = require(path.join(P6, 'lib.js'));
const totp = require(path.join(ROOT, 'assets/js/totp.js'));
const { BANNED } = require(path.join(ROOT, 'assets/js/emails.js'));

const ABC = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const letters = (n) => Array.from(crypto.randomBytes(n), (b) => ABC[b % 52]).join('');
const sha = (x) => crypto.createHash('sha256').update(x).digest('hex');
const hmac = (k, m) => crypto.createHmac('sha1', Buffer.from(k)).update(Buffer.from(m)).digest();

const NEVER = Object.freeze({
  tin: '000-12-3456',
  ein: '00-1234567',
  routing: '190000017',
  account: (n) => '99' + String(n).padStart(8, '0'),
  phone: (n) => `(212) 555-01${String(n).padStart(2, '0')}`
});

/**
 * An investor holding every field that must never reach the CRM (17-RESEARCH 3.4), each with its own never-issued value.
 * n comes from the digits of id (0-99): taxpayer numbers in area 000 (never issued), EINs with prefix 00, the routing
 * number NEVER.routing, the account NEVER.account(n), example addresses only.
 */
function planted(id, name) {
  const n = (Number(String(id).replace(/\D/g, '')) || 0) % 100;
  const slug = String(name).toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, '') || 'investor';
  const ssnLike = (k) => `000-${String(10 + k).padStart(2, '0')}-${String(3400 + n).padStart(4, '0')}`;
  const einLike = (k) => `00-${String(1200000 + k * 1000 + n).padStart(7, '0')}`;
  const investor = {
    id,
    contact: name,
    title: name,
    type: 'individual',
    email: `${slug}@investor.example`,
    phone: NEVER.phone(n),
    tin: ssnLike(2),
    ssn: ssnLike(3),
    ein: einLike(2),
    ftin: ssnLike(4),
    usTin: ssnLike(5),
    w8UsTin: ssnLike(6),
    ownerTin: ssnLike(7),
    e8UsTin: einLike(1),
    e8Owner1Tin: ssnLike(8),
    tinLast4: String(7700 + n),
    payment: { method: 'ach', bank: { routing: NEVER.routing, account: NEVER.account(n), holder: `Holder Of Record ${slug}`, type: 'checking' } },
    address: `${100 + n} Never Issued Lane, Testville, ZZ 00000`,
    birthDate: `1901-02-${String(1 + (n % 28)).padStart(2, '0')}`,
    dob: `1902-03-${String(1 + (n % 28)).padStart(2, '0')}`,
    taxForm: 'W-9',
    taxCert: `certified-under-penalty-${slug}`,
    kyc: { result: `kyc-clear-${slug}`, hits: [`Listed Name Of ${slug}`] },
    accreditation: { basis: `income-basis-${slug}`, date: `1999-01-${String(1 + (n % 28)).padStart(2, '0')}`, letter: `accreditation-letter-${slug}.pdf`, verifier: `Verifier Of ${slug} CPA` },
    verify: { accreditation: { status: 'verified', method: `verify-method-${slug}`, verifier: `Verify Firm Of ${slug}` } },
    notes: `Private note about ${slug}`,
    documents: [{ name: `passport-scan-${slug}.pdf` }],
    messages: [{ text: `Private message for ${slug}` }]
  };
  const b = investor.payment.bank;
  const a = investor.accreditation;
  const v = investor.verify.accreditation;
  const secrets = [
    investor.tin, investor.ssn, investor.ein, investor.ftin, investor.usTin, investor.w8UsTin, investor.ownerTin,
    investor.e8UsTin, investor.e8Owner1Tin, investor.tinLast4, b.routing, b.account, b.holder, investor.address,
    investor.birthDate, investor.dob, investor.taxForm, investor.taxCert, investor.kyc.result, investor.kyc.hits[0],
    a.basis, a.date, a.letter, a.verifier, v.status, v.method, v.verifier, investor.notes, investor.documents[0].name,
    investor.messages[0].text
  ];
  return { investor, secrets };
}

/** The CRM stand-in (server/test/hubspot-fake.mjs fakeHubspot()). */
async function hub() {
  const { fakeHubspot } = await import(pathToFileURL(path.join(ROOT, 'server/test/hubspot-fake.mjs')).href);
  return fakeHubspot();
}

/**
 * The served portal (a copy of lib15.js servedPortal; lib15.js is not edited): createServer from server/index.mjs with
 * SERVE_PORTAL=1, PUBLIC_URL http://127.0.0.1:<port>, a DATA_KEY made here, no SMTP server (messages stay in the
 * server's outbox), and the CRM option pointing the adapter at the stand-in hub (base and ca).
 */
async function served({ env, hub: h } = {}) {
  if (!h || !h.base || !h.ca) throw new Error('served() needs the CRM stand-in: served({ hub: await hub() })');
  const { createServer } = await import(pathToFileURL(path.join(ROOT, 'server/index.mjs')).href);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'p17-served-'));
  const port = await L6.freePort();
  const base = `http://127.0.0.1:${port}`;
  const dataKey = crypto.randomBytes(32).toString('base64');
  const full = Object.assign(
    { NODE_ENV: 'test', SERVE_PORTAL: '1', PUBLIC_URL: base, DATA_KEY: dataKey, STORE_FILE: path.join(dir, 'store.json'), RATE_LIMIT_PER_MIN: '0', AUTH_SIGNIN_PER_15MIN: '1000' },
    env || {}
  );
  const server = createServer({ env: full, crm: { base: h.base, ca: h.ca } });
  await new Promise((r, j) => {
    server.once('error', j);
    server.listen(port, '127.0.0.1', r);
  });

  /** One call as the portal's own page makes it: JSON, the server's Origin, the cookie when given. */
  async function call(method, p, { body, cookie } = {}) {
    const hd = { Origin: base };
    if (body !== undefined) hd['Content-Type'] = 'application/json';
    if (cookie) hd.Cookie = cookie;
    const res = await fetch(base + p, { method, headers: hd, body: body === undefined ? undefined : JSON.stringify(body) });
    const text = await res.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch (e) {
      /* not JSON */
    }
    const set = res.headers.getSetCookie();
    return { status: res.status, body: json, text, cookie: set.length ? set[0].split(';')[0] : '' };
  }
  const must = (r, what) => {
    if (r.status < 200 || r.status > 299) throw new Error(`${what}: ${r.status} ${String(r.text).slice(0, 200)}`);
    return r;
  };

  /** A firm signs up through POST /v1/auth/signup: the Owner's cookie (two-step still to set up) and the workspace id. */
  async function signUp(firm, email, password) {
    const r = must(await call('POST', '/v1/auth/signup', { body: { firm, name: 'Pat Owner', email, password } }), 'sign-up');
    return { cookie: r.cookie, workspace: r.body.workspace.id, person: r.body.person.id, password };
  }
  /** A person of the workspace (made as the Owner's team page would make one), signed in through POST /v1/auth/signin. */
  async function person(workspace, role, kind) {
    const password = letters(16);
    const email = `${role}.${letters(6).toLowerCase()}@harborridge.example`;
    const name = `${role[0].toUpperCase()}${role.slice(1)} Person`;
    const p = await server.signin.people.create({ workspace, kind: kind || 'team', role, email, name, password });
    const s = must(await call('POST', '/v1/auth/signin', { body: { email, password } }), 'sign-in');
    return { id: p.id, cookie: s.cookie, email, password, name };
  }
  /** Two-step set up through 15-04's routes (the app's own code module, Node's HMAC-SHA-1): the new full cookie. */
  async function fullSession(cookie) {
    const st = must(await call('POST', '/v1/auth/two-step/start', { body: {}, cookie }), 'two-step start');
    const code = await totp.totp({ key: totp.base32Decode(st.body.key), time: Date.now(), hmac });
    const cf = must(await call('POST', '/v1/auth/two-step/confirm', { body: { code }, cookie }), 'two-step confirm');
    return cf.cookie;
  }
  /** The session's sign-in made older than 10 minutes: it still works but is not fresh (a bank change asks again). */
  function stale(cookie) {
    const id = sha(cookie.split('=')[1]);
    server.store.put('sessions', { id, authAt: new Date(Date.now() - 11 * 60 * 1000).toISOString() });
  }
  /** The firm's email confirmed (C-16) as the confirmation link would mark it: the workspace record's confirmedAt. */
  const confirmEmail = (workspace) => server.store.put('workspaces', { id: workspace, confirmedAt: new Date().toISOString() });
  const cookieOf = (cookie) => {
    const i = cookie.indexOf('=');
    return { name: cookie.slice(0, i), value: cookie.slice(i + 1), url: base, httpOnly: true, sameSite: 'Strict' };
  };
  /** A Playwright context with the cookie set for base. */
  async function context(browser, cookie, opts) {
    const c = await browser.newContext(Object.assign({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 }, opts || {}));
    if (cookie) await c.addCookies([cookieOf(cookie)]);
    return c;
  }
  /** Phase 6's open (the network watch, the page errors) with the served origin allowed and the cookie set. */
  async function open(S, cookie, opts) {
    const A = await L6.open(S, Object.assign({ allow: [base] }, opts || {}, { context: Object.assign({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 }, (opts && opts.context) || {}) }));
    if (cookie) await A.context.addCookies([cookieOf(cookie)]);
    return A;
  }
  /** The stored workspace opened with this check's DATA_KEY: { ws, version } or null. Never printed. */
  const opened = (workspace) => server.workspaces.get(workspace);
  async function close() {
    server.closeAllConnections();
    await new Promise((r) => server.close(r));
    fs.rmSync(dir, { recursive: true, force: true });
  }
  return { base, server, call, signUp, person, fullSession, stale, confirmEmail, context, open, opened, close, letters };
}

/** A firm signed up through the route, two-step set up (a full, fresh session) and its email confirmed. */
async function owner(srv, firm) {
  const f = String(firm || 'Harbor Ridge Capital');
  const email = `owner.${letters(6).toLowerCase()}@harborridge.example`;
  const up = await srv.signUp(f, email, letters(16));
  const cookie = await srv.fullSession(up.cookie);
  srv.confirmEmail(up.workspace);
  return { cookie, workspace: up.workspace, person: up.person };
}

/** The firm's first workspace save as the Owner: { version }. */
async function seed(srv, cookie, ws) {
  const r = await srv.call('PUT', '/v1/workspace', { body: { version: 0, ws }, cookie });
  if (r.status !== 200) throw new Error(`seed: ${r.status} ${String(r.text).slice(0, 200)}`);
  return { version: r.body.version };
}

const NAMES = Object.freeze(BANNED.concat([/anthropic/i, /claude/i, /hubspot/i]));
/** The lines of text that name a vendor (NAMES, VENDORS, VENDOR_RE after stripLinkTokens) or use the forbidden word. */
function vendorHits(text) {
  const out = [];
  for (const line of String(text === undefined || text === null ? '' : text).split('\n')) {
    const bare = L6.stripLinkTokens(line);
    if (NAMES.some((re) => re.test(bare)) || L6.VENDORS.test(bare) || L6.VENDOR_RE.test(bare) || L6.WORD_RE.test(line)) out.push(line);
  }
  return out;
}

/** Every key, at any depth, of a parsed JSON value (server/test/helpers.mjs keysDeep). */
function keysDeep(value, out = []) {
  if (Array.isArray(value)) for (const v of value) keysDeep(v, out);
  else if (value && typeof value === 'object')
    for (const [k, v] of Object.entries(value)) {
      out.push(k);
      keysDeep(v, out);
    }
  return out;
}

module.exports = {
  ROOT,
  P,
  P6,
  P13,
  P15,
  P16,
  runParts: L6.runParts,
  open: L6.open,
  freePort: L6.freePort,
  stripLinkTokens: L6.stripLinkTokens,
  VENDORS: L6.VENDORS,
  VENDOR_RE: L6.VENDOR_RE,
  WORD_RE: L6.WORD_RE,
  NEVER,
  planted,
  hub,
  served,
  owner,
  seed,
  NAMES,
  vendorHits,
  keysDeep
};
