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
