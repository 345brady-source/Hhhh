// The CRM adapters (plan 17-01; 17-RESEARCH Pattern 1), kept apart from the verification providers (providers/) so that
// registry's validation stays as it is. Each adapter exports id, label, auth, BASE, VERSION, SCOPES, ASSUMED, PROPS,
// check, ensureProperties, pipelines, missingSentence and errorOf; it is the only file that names its CRM's API.
//
//   ADAPTERS                          { hubspot }
//   adapterOf(id)                     the adapter or null
//   transportFor({ env, base, ca, fetch })  the fetch every adapter call uses: fetch when given (tests), else
//                                     httpsFetch({ ca }). In a test (NODE_ENV test) with no stand-in base, or the real
//                                     base, it rejects at once with code 'CRM_TEST_HOST' and opens no socket (W15).
//   httpsFetch({ ca })                a fetch over node:https: { ok, status, headers: { get(name) }, text() }; never
//                                     follows a redirect; ca (a PEM string, tests only) is trusted besides the system's
import https from 'node:https';
import tls from 'node:tls';
import * as hubspot from './hubspot.mjs';

export const ADAPTERS = Object.freeze({ hubspot });

export const adapterOf = (id) => (Object.prototype.hasOwnProperty.call(ADAPTERS, String(id)) ? ADAPTERS[id] : null);

const MAX = 4 * 1024 * 1024;

export function httpsFetch({ ca } = {}) {
  return (url, init = {}) =>
    new Promise((resolve, reject) => {
      let u;
      try {
        u = new URL(url);
      } catch {
        return reject(new Error('Bad address'));
      }
      if (u.protocol !== 'https:') return reject(new Error('Only https is used'));
      const signal = init.signal;
      if (signal && signal.aborted) return reject(Object.assign(new Error('Aborted'), { name: 'AbortError' }));
      const opts = { method: init.method || 'GET', hostname: u.hostname, port: u.port ? Number(u.port) : 443, path: `${u.pathname}${u.search}`, headers: Object.assign({}, init.headers || {}) };
      if (ca) opts.ca = tls.rootCertificates.concat([ca]);
      const req = https.request(opts, (res) => {
        const chunks = [];
        let size = 0;
        res.on('data', (c) => {
          size += c.length;
          if (size > MAX) req.destroy(new Error('Answer too large'));
          else chunks.push(c);
        });
        res.on('end', () => {
          const body = Buffer.concat(chunks).toString('utf8');
          const status = res.statusCode || 0;
          resolve({
            ok: status >= 200 && status < 300,
            status,
            headers: {
              get(name) {
                const v = res.headers[String(name).toLowerCase()];
                return v === undefined ? null : Array.isArray(v) ? v.join(', ') : String(v);
              }
            },
            text: async () => body
          });
        });
        res.on('error', reject);
      });
      req.on('error', reject);
      if (signal) signal.addEventListener('abort', () => req.destroy(Object.assign(new Error('Aborted'), { name: 'AbortError' })), { once: true });
      if (init.body !== undefined && init.body !== null) req.write(init.body);
      req.end();
    });
}

export function transportFor({ env = {}, base, ca, fetch } = {}) {
  if (typeof fetch === 'function') return fetch;
  if (env.NODE_ENV === 'test' && (!base || base === hubspot.BASE)) {
    return async () => {
      throw Object.assign(new Error('A test may not reach the CRM’s real host.'), { code: 'CRM_TEST_HOST' });
    };
  }
  return httpsFetch({ ca });
}
