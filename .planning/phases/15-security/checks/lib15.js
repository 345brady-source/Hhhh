// gate: none
// Phase 15's browser-check helpers (plan 15-17): the portal as the integration server serves it (SERVE_PORTAL=1) on a free
// loopback port, people and sessions made through the server's own routes, and the session cookie given to a Playwright
// context. Built on phase 6's checks/lib.js. Every password and DATA_KEY is made here; nothing opened is printed.
const path = require('path');
const fs = require('fs');
const os = require('os');
const crypto = require('crypto');
const { pathToFileURL } = require('url');
const Lib = require('../../06-onboarding-forms-w-9-and-w-8-collected-in-the-investor-onboa/checks/lib.js');

const ROOT = path.resolve(__dirname, '..', '..', '..', '..');
const ABC = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const letters = (n) => Array.from(crypto.randomBytes(n), (b) => ABC[b % 52]).join('');
const sha = (x) => crypto.createHash('sha256').update(x).digest('hex');
const hmac = (k, m) => crypto.createHmac('sha1', Buffer.from(k)).update(Buffer.from(m)).digest();
const totp = require(path.join(ROOT, 'assets/js/totp.js'));

/**
 * The served portal: createServer from server/index.mjs with SERVE_PORTAL=1, PUBLIC_URL http://127.0.0.1:<port>, a
 * DATA_KEY made here and the SMTP stand-in (no SMTP server set: messages stay in the server's outbox).
 */
async function servedPortal({ env } = {}) {
  const { createServer } = await import(pathToFileURL(path.join(ROOT, 'server/index.mjs')).href);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'p15-served-'));
  const port = await Lib.freePort();
  const base = `http://127.0.0.1:${port}`;
  const dataKey = crypto.randomBytes(32).toString('base64');
  const full = Object.assign(
    { NODE_ENV: 'test', SERVE_PORTAL: '1', PUBLIC_URL: base, DATA_KEY: dataKey, STORE_FILE: path.join(dir, 'store.json'), RATE_LIMIT_PER_MIN: '0', AUTH_SIGNIN_PER_15MIN: '1000' },
    env || {}
  );
  const server = createServer({ env: full });
  await new Promise((r, j) => {
    server.once('error', j);
    server.listen(port, '127.0.0.1', r);
  });

  /** One call as the portal's own page makes it: JSON, the server's Origin, the cookie when given. */
  async function call(method, p, { body, cookie } = {}) {
    const h = { Origin: base };
    if (body !== undefined) h['Content-Type'] = 'application/json';
    if (cookie) h.Cookie = cookie;
    const res = await fetch(base + p, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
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
    const A = await Lib.open(S, Object.assign({ allow: [base] }, opts || {}, { context: Object.assign({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 }, (opts && opts.context) || {}) }));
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

module.exports = { servedPortal, letters, ROOT };
