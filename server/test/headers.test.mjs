// gate: tests 6
// The server's HTTP rules (plan 15-18, SE-09; W-04 to W-07): security headers on every answer, CORS with no wildcard and
// no credentials, the client's address behind a proxy, counters that evict instead of clearing, the server's own pages.
// Addresses are documentation ranges (198.51.100.0/24, 203.0.113.0/24).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from '../index.mjs';
import { openStore } from '../lib/store.mjs';

/** Run fn against a fresh server, always closing it. */
async function withServer(env, fn, opts = {}) {
  const server = createServer(Object.assign({ env: Object.assign({ NODE_ENV: 'test', PUBLIC_URL: 'http://verify.test' }, env), store: openStore(null) }, opts));
  await new Promise((r) => server.listen(0, r));
  try {
    await fn(`http://127.0.0.1:${server.address().port}`, server);
  } finally {
    server.closeAllConnections();
    await new Promise((r) => server.close(r));
  }
}
const check = { kind: 'identity', provider: 'sandbox', investor: { id: 'A-1', name: 'Ann Lee' } };
const post = (base, headers = {}, body = check, path = '/v1/verifications') => fetch(`${base}${path}`, { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, headers), body: typeof body === 'string' ? body : JSON.stringify(body) });
const JSON_POLICY = "default-src 'none'; frame-ancestors 'none'";
const PAGE_POLICY = "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'";
function hardened(r, what) {
  assert.equal(r.headers.get('x-content-type-options'), 'nosniff', `${what}: nosniff`);
  assert.equal(r.headers.get('referrer-policy'), 'no-referrer', `${what}: no-referrer`);
  assert.equal(r.headers.get('cross-origin-resource-policy'), 'same-site', `${what}: same-site`);
  assert.notEqual(r.headers.get('access-control-allow-origin'), '*', `${what}: no wildcard`);
  assert.equal(r.headers.get('access-control-allow-credentials'), null, `${what}: no credentials`);
}

test('proxy address: behind one proxy the limiter counts the address the proxy added, so forged first entries buy no new limit; answers carry the headers', () =>
  withServer({ TRUST_PROXY: '1', RATE_LIMIT_PER_MIN: '2' }, async (base) => {
    const codes = [];
    for (const forged of ['198.51.100.1', '198.51.100.2', '198.51.100.3']) {
      const r = await post(base, { 'X-Forwarded-For': `${forged}, 203.0.113.7` });
      hardened(r, `POST from ${forged}`);
      codes.push(r.status);
    }
    assert.deepEqual(codes, [200, 200, 429], 'one client: the third call is refused');
  }));

test('headers: /health, a 404, a 401, a 405, a 413 and a 429 carry the three headers and the JSON policy; HSTS only with an https PUBLIC_URL', async () => {
  const seen = [];
  await withServer({ API_TOKEN: 'tok-123', RATE_LIMIT_PER_MIN: '0' }, async (base) => {
    seen.push(['health', await fetch(`${base}/health`), 200]);
    seen.push(['404', await fetch(`${base}/no-such-route`), 404]);
    seen.push(['401', await post(base), 401]);
    seen.push(['405', await fetch(`${base}/v1/mail/events`), 405]);
    seen.push(['413', await post(base, { Authorization: 'Bearer tok-123' }, 'x'.repeat(2 * 1024 * 1024)), 413]);
  });
  await withServer({ RATE_LIMIT_PER_MIN: '1' }, async (base) => {
    await post(base);
    seen.push(['429', await post(base), 429]);
  });
  for (const [what, r, status] of seen) {
    assert.equal(r.status, status, what);
    hardened(r, what);
    assert.equal(r.headers.get('content-security-policy'), JSON_POLICY, `${what}: policy`);
    assert.equal(r.headers.get('strict-transport-security'), null, `${what}: no HSTS over http`);
  }
  await withServer({ PUBLIC_URL: 'https://verify.example' }, async (base) => {
    for (const path of ['/health', '/no-such-route']) assert.equal((await fetch(`${base}${path}`)).headers.get('strict-transport-security'), 'max-age=31536000', path);
  });
});

test('cors: listed origins are reflected, others refused; unset or "*" answers only the server\'s own origin (with a /health warning for "*"); never a wildcard or credentials', async () => {
  const noWild = (r, what) => {
    assert.notEqual(r.headers.get('access-control-allow-origin'), '*', what);
    assert.equal(r.headers.get('access-control-allow-credentials'), null, what);
  };
  await withServer({ PORTAL_ORIGIN: 'https://portal.example, https://second.example' }, async (base) => {
    for (const o of ['https://portal.example', 'https://second.example']) {
      const r = await fetch(`${base}/health`, { headers: { Origin: o } });
      assert.equal(r.status, 200, o);
      assert.equal(r.headers.get('access-control-allow-origin'), o);
      assert.match(r.headers.get('vary') || '', /Origin/);
      noWild(r, o);
    }
    const pre = await fetch(`${base}/v1/verifications`, { method: 'OPTIONS', headers: { Origin: 'https://portal.example', 'Access-Control-Request-Method': 'POST' } });
    assert.equal(pre.status, 204);
    noWild(pre, 'preflight');
    const bad = await fetch(`${base}/health`, { headers: { Origin: 'https://elsewhere.example' } });
    assert.equal(bad.status, 403);
    noWild(bad, 'refused');
  });
  for (const env of [{}, { PORTAL_ORIGIN: '*' }]) {
    await withServer(env, async (base) => {
      const own = await fetch(`${base}/health`, { headers: { Origin: 'http://verify.test' } });
      assert.equal(own.status, 200, JSON.stringify(env));
      assert.equal(own.headers.get('access-control-allow-origin'), 'http://verify.test');
      noWild(own, 'own');
      const other = await fetch(`${base}/health`, { headers: { Origin: 'https://elsewhere.example' } });
      assert.equal(other.status, 403, JSON.stringify(env));
      noWild(other, 'other');
      const warnings = (await (await fetch(`${base}/health`)).json()).warnings;
      const warn = 'PORTAL_ORIGIN "*" is not allowed; list the origins of the portal pages.';
      assert.equal(warnings.includes(warn), env.PORTAL_ORIGIN === '*', JSON.stringify(warnings));
    });
  }
});

test('proxy rules: TRUST_PROXY=2 takes the second entry from the right; unset ignores the header; fewer entries than N fall back to the socket', async () => {
  const twice = async (env, first, second) => {
    const codes = [];
    await withServer(Object.assign({ RATE_LIMIT_PER_MIN: '1' }, env), async (base) => {
      codes.push((await post(base, first ? { 'X-Forwarded-For': first } : {})).status);
      codes.push((await post(base, second ? { 'X-Forwarded-For': second } : {})).status);
    });
    return codes;
  };
  // Same second-from-right, different first and last entries: one client.
  assert.deepEqual(await twice({ TRUST_PROXY: '2' }, '198.51.100.1, 203.0.113.5, 198.51.100.50', '198.51.100.2, 203.0.113.5, 198.51.100.51'), [200, 429]);
  // Different second-from-right: two clients.
  assert.deepEqual(await twice({ TRUST_PROXY: '2' }, '198.51.100.1, 203.0.113.5, 198.51.100.50', '198.51.100.1, 203.0.113.6, 198.51.100.50'), [200, 200]);
  // Unset: the header is ignored, the socket's address counts.
  assert.deepEqual(await twice({}, '203.0.113.1', '203.0.113.2'), [200, 429]);
  // Fewer entries than N: the socket's address.
  assert.deepEqual(await twice({ TRUST_PROXY: '2' }, '203.0.113.1', '203.0.113.2'), [200, 429]);
});

test('evicting counters: with RATE_LIMIT_KEYS=3 a fourth address evicts the oldest; the others are still refused (nothing cleared)', () =>
  withServer({ TRUST_PROXY: '1', RATE_LIMIT_PER_MIN: '1', RATE_LIMIT_KEYS: '3' }, async (base) => {
    const from = async (ip) => (await post(base, { 'X-Forwarded-For': ip })).status;
    const [A, B, C, D] = ['203.0.113.1', '203.0.113.2', '203.0.113.3', '203.0.113.4'];
    for (const ip of [A, B, C]) assert.equal(await from(ip), 200, ip);
    assert.equal(await from(D), 200, 'D is a new address');
    assert.equal(await from(B), 429, 'B is still counted');
    assert.equal(await from(C), 429, 'C is still counted');
    assert.equal(await from(A), 200, 'A was evicted and starts again');
  }));

test('own pages: the sandbox page and its done page carry their policy; a /hosted/ page keeps its headers', async () => {
  const hostedtest = {
    id: 'hostedtest', name: 'Hosted test', kind: 'accreditation', kinds: ['accreditation'], env: [], start: 'hosted',
    createSession: async (ctx) => ({ url: ctx.hostedUrl, status: 'pending' }),
    page: async () => '<!doctype html><form method="post"><button name="answer" value="yes">Send</button></form>',
    hostedPost: async () => ({ status: 'verified', message: 'Thank you' })
  };
  const { BUILTINS } = await import('../providers/index.mjs');
  await withServer({ RATE_LIMIT_PER_MIN: '0' }, async (base) => {
    const created = await (await post(base, {}, Object.assign({}, check, { investor: { id: 'A-1', name: 'Ann Lee', workspace: 'w1' } }))).json();
    const path = new URL(created.url).pathname;
    const pageR = await fetch(`${base}${path}`);
    assert.equal(pageR.status, 200);
    assert.equal(pageR.headers.get('content-security-policy'), PAGE_POLICY, 'sandbox page');
    hardened(pageR, 'sandbox page');
    const done = await fetch(`${base}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'outcome=passed' });
    assert.equal(done.status, 200);
    assert.equal(done.headers.get('content-security-policy'), PAGE_POLICY, 'done page');
    // A provider's hosted page: the same headers as the base tree (which set these four) plus Cross-Origin-Resource-Policy, no policy.
    const v = await (await post(base, {}, { kind: 'accreditation', provider: 'hostedtest', investor: { id: 'A-1', name: 'Ann Lee', workspace: 'w1' } })).json();
    const hosted = await fetch(`${base}/hosted/${v.id}`);
    assert.equal(hosted.status, 200);
    const keep = ['content-type', 'cache-control', 'referrer-policy', 'x-content-type-options', 'content-security-policy', 'cross-origin-resource-policy', 'strict-transport-security'];
    const got = Object.fromEntries(keep.map((k) => [k, hosted.headers.get(k)]).filter(([, x]) => x !== null));
    assert.deepEqual(got, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'referrer-policy': 'no-referrer', 'x-content-type-options': 'nosniff', 'cross-origin-resource-policy': 'same-site' });
  }, { providers: Object.assign({}, BUILTINS, { hostedtest }) });
});
