// gate: tests 1
// The line above is this file's count for the phase gate: the test runner counts every file under test/ as one test, as it
// does helpers.mjs and smtp-fake.mjs. This file holds no test of its own.
// A local HTTPS stand-in of the CRM's API (plan 17-01; 17-RESEARCH 5.1) and a server wired to it. Everything is local:
// nothing here, or in the tests that use it, reaches the outside world, and no real account or key is used. Its keys are
// 'standin-' plus 32 hex characters made per run; its ids are numeric strings from 990000000001 up. The request and reply
// shapes are the 2026-03 shapes of server/crm/hubspot.mjs's ASSUMED table, one route per row [ASSUMED until the owner's
// live run in plan 17-07 confirms them].
//
// fakeHubspot() → { base ('https://127.0.0.1:<port>'), ca (the PEM certificate to trust), keys, addKey, contacts, deals,
//   properties, associations, pipelines, search, fail, requests, validation, markup, close() }
//   keys          Map key → { account: { id, domain }, scopes: [scope...] }; addKey({ scopes?, account? }) → a new key with
//                 the six scopes by default and account { id: '990001', domain: 'crm-standin.example' }
//   contacts      Map id → { id, properties } (one per email, case-insensitive); deals Map id → { id, properties }
//   properties    { deals: Map name → definition, contacts: Map name → definition }
//   associations  Set of '<dealId>:<contactId>'
//   pipelines     the deal pipelines (the default one, seven stages); a test may replace the array
//   search        { lagMs: 0 }: contacts created less than lagMs ago are left out of a search
//   markup        false; true: lead names in search results hold '<img src=x onerror=alert(1)>'
//   fail          [] of { code: 401|403|404|409|429|500|502|503|504|'hang'|'reset', method?, path? (a prefix of the
//                 request path or a RegExp), times? (default 1), retryAfter? (seconds), afterStore? (true: the write is
//                 stored, then the reply hangs past the client's timeout) }; matched in order, each used up after times
//   requests      every request: { method, path, headers (authorization cut to 'Bearer …' and its last 4), body (parsed
//                 JSON or '') }
//   validation    { deals: [] }: names of deal properties the account requires on create (2026-09 write validation)
// withCrmServer({ env, store, now, hub, crm }, fn): the integration server (a DATA_KEY made here) with its CRM calls going
//   to the stand-in hub (crm: more keys of createServer's crm option, touchMs and timeoutMs, plan 17-03); fn(base, server);
//   always closed.
import https from 'node:https';
import { randomBytes } from 'node:crypto';
import { selfSignedCert } from './smtp-fake.mjs';
import { createServer } from '../index.mjs';
import { openStore } from '../lib/store.mjs';

const V = '2026-03';
export const SIX = Object.freeze(['crm.objects.contacts.read', 'crm.objects.contacts.write', 'crm.objects.deals.read', 'crm.objects.deals.write', 'crm.schemas.deals.write', 'crm.schemas.contacts.write']);
const MARKUP = '<img src=x onerror=alert(1)>';
const CATEGORY = { 400: 'VALIDATION_ERROR', 401: 'INVALID_AUTHENTICATION', 403: 'MISSING_SCOPES', 404: 'OBJECT_NOT_FOUND', 409: 'CONFLICT', 429: 'RATE_LIMITS' };

/** The default deal pipeline as a new account has it. */
export function defaultPipeline() {
  const st = (id, label, order, isClosed, probability) => ({ id, label, displayOrder: order, metadata: { isClosed, probability } });
  return {
    id: 'default',
    label: 'Sales Pipeline',
    displayOrder: 0,
    stages: [
      st('appointmentscheduled', 'Appointment Scheduled', 0, 'false', '0.2'),
      st('qualifiedtobuy', 'Qualified To Buy', 1, 'false', '0.4'),
      st('presentationscheduled', 'Presentation Scheduled', 2, 'false', '0.6'),
      st('decisionmakerboughtin', 'Decision Maker Bought-In', 3, 'false', '0.8'),
      st('contractsent', 'Contract Sent', 4, 'false', '0.9'),
      st('closedwon', 'Closed Won', 5, 'true', '1.0'),
      st('closedlost', 'Closed Lost', 6, 'true', '0.0')
    ]
  };
}

export async function fakeHubspot() {
  const pki = selfSignedCert();
  const keys = new Map();
  const contacts = new Map();
  const deals = new Map();
  const properties = { deals: new Map(), contacts: new Map() };
  const associations = new Set();
  const requests = [];
  const created = new Map(); // contact id → the time it was created (for search lag)
  const search = { lagMs: 0 };
  const validation = { deals: [] };
  const state = { pipelines: [defaultPipeline()], fail: [], markup: false };
  const used = new WeakMap();
  let seq = 990000000000;
  const nextId = () => String(++seq);
  const hanging = new Set();

  function addKey({ scopes, account } = {}) {
    const key = `standin-${randomBytes(16).toString('hex')}`;
    keys.set(key, { account: Object.assign({ id: '990001', domain: 'crm-standin.example' }, account || {}), scopes: (scopes || SIX).slice() });
    return key;
  }

  const send = (res, code, obj, headers = {}) => {
    res.writeHead(code, Object.assign({ 'content-type': 'application/json' }, headers));
    res.end(obj === undefined ? '' : JSON.stringify(obj));
  };
  const refuse = (res, code, extra = {}, headers = {}) => send(res, code, Object.assign({ status: 'error', category: CATEGORY[code] || 'INTERNAL_ERROR', message: 'Refused by the stand-in' }, extra), headers);
  const hang = (res) => hanging.add(res);
  const byEmail = (email) => {
    const e = String(email || '').trim().toLowerCase();
    for (const c of contacts.values()) if (String(c.properties.email || '').toLowerCase() === e) return c;
    return null;
  };
  const pick = (rec, names) => {
    if (!names) return { id: rec.id, properties: Object.assign({}, rec.properties) };
    const out = {};
    for (const n of names) if (rec.properties[n] !== undefined) out[n] = rec.properties[n];
    return { id: rec.id, properties: out };
  };

  /** The first fail rule matching the request, used once more; null when none. */
  function failFor(method, path) {
    for (const r of state.fail) {
      if (!r || (r.method && r.method !== method)) continue;
      if (r.path && !(r.path instanceof RegExp ? r.path.test(path) : path.startsWith(r.path))) continue;
      const n = used.get(r) || 0;
      if (n >= (r.times || 1)) continue;
      used.set(r, n + 1);
      return r;
    }
    return null;
  }

  /** Each route: [method, RegExp on the path without the query, scope ('' for none), handler(m, ctx) → [status, body]]. */
  const R = (s) => new RegExp(`^${s.replace(/\//g, '\\/')}$`);
  const routes = [
    ['GET', R(`/account-info/${V}/details`), '', (m, c) => [200, { portalId: Number(c.who.account.id), uiDomain: c.who.account.domain }]],
    ['POST', R(`/crm/objects/${V}/contacts/search`), 'crm.objects.contacts.read', (m, c) => {
      const b = c.body || {};
      const limit = Number(b.limit) || 10;
      if (limit > 200) return [400, { status: 'error', category: 'VALIDATION_ERROR', message: 'limit' }];
      const q = String(b.query || '').toLowerCase();
      const t = Date.now();
      const all = Array.from(contacts.values()).filter((x) => {
        const p = x.properties;
        if (String(p.lifecyclestage || '') !== 'lead') return false;
        if (t - (created.get(x.id) || 0) < search.lagMs) return false;
        if (!q) return true;
        return [p.firstname, p.lastname, p.email, `${p.firstname || ''} ${p.lastname || ''}`].some((v) => String(v || '').toLowerCase().includes(q));
      });
      const from = Number(b.after) || 0;
      const page = all.slice(from, from + limit).map((x) => {
        const out = pick(x, Array.isArray(b.properties) ? b.properties : null);
        if (state.markup && out.properties.firstname !== undefined) out.properties.firstname = `${out.properties.firstname} ${MARKUP}`;
        return out;
      });
      return [200, Object.assign({ total: all.length, results: page }, from + limit < all.length ? { paging: { next: { after: String(from + limit) } } } : {})];
    }],
    ['GET', R(`/crm/objects/${V}/contacts`), 'crm.objects.contacts.read', (m, c) => {
      const limit = Math.max(1, Math.min(100, Number(c.query.get('limit')) || 10));
      return [200, { results: Array.from(contacts.values()).slice(0, limit).map((x) => pick(x)) }];
    }],
    ['GET', R(`/crm/objects/${V}/contacts/([^/]+)`), 'crm.objects.contacts.read', (m, c) => {
      if (c.query.get('idProperty') !== 'email') return [404, { status: 'error', category: 'OBJECT_NOT_FOUND', message: 'Not found' }];
      const x = byEmail(decodeURIComponent(m[1]));
      if (!x) return [404, { status: 'error', category: 'OBJECT_NOT_FOUND', message: 'Not found' }];
      const names = c.query.get('properties');
      return [200, pick(x, names ? names.split(',') : null)];
    }],
    ['POST', R(`/crm/objects/${V}/contacts`), 'crm.objects.contacts.write', (m, c) => {
      const p = Object.assign({}, (c.body && c.body.properties) || {});
      const had = byEmail(p.email);
      if (had) return [409, { status: 'error', category: 'CONFLICT', message: `Contact already exists. Existing ID: ${had.id}` }];
      const id = nextId();
      contacts.set(id, { id, properties: p });
      created.set(id, Date.now());
      return [201, { id, properties: Object.assign({}, p) }];
    }],
    ['PATCH', R(`/crm/objects/${V}/contacts/([^/]+)`), 'crm.objects.contacts.write', (m, c) => {
      const x = contacts.get(m[1]);
      if (!x) return [404, { status: 'error', category: 'OBJECT_NOT_FOUND', message: 'Not found' }];
      Object.assign(x.properties, (c.body && c.body.properties) || {});
      return [200, pick(x)];
    }],
    ['POST', R(`/crm/objects/${V}/deals/batch/upsert`), 'crm.objects.deals.write', (m, c) => {
      const out = [];
      for (const inp of (c.body && Array.isArray(c.body.inputs) ? c.body.inputs : [])) {
        if (!inp || inp.idProperty !== 'portal_ref') return [400, { status: 'error', category: 'VALIDATION_ERROR', message: 'idProperty' }];
        const ref = String(inp.id || '');
        const props = Object.assign({}, inp.properties || {}, { portal_ref: ref });
        let x = Array.from(deals.values()).find((d) => d.properties.portal_ref === ref);
        if (!x) {
          const lack = validation.deals.find((n) => props[n] === undefined || props[n] === '');
          if (lack) return [400, { status: 'error', category: 'VALIDATION_ERROR', message: 'Property values were not valid', errors: [{ context: { propertyName: [lack] } }] }];
          const id = nextId();
          x = { id, properties: props };
          deals.set(id, x);
        } else Object.assign(x.properties, props);
        out.push(pick(x));
      }
      return [200, { status: 'COMPLETE', results: out }];
    }],
    ['PATCH', R(`/crm/objects/${V}/deals/([^/]+)`), 'crm.objects.deals.write', (m, c) => {
      const x = deals.get(m[1]);
      if (!x) return [404, { status: 'error', category: 'OBJECT_NOT_FOUND', message: 'Not found' }];
      Object.assign(x.properties, (c.body && c.body.properties) || {});
      return [200, pick(x)];
    }],
    ['POST', R(`/crm/associations/${V}/deals/contacts/batch/associate/default`), 'crm.objects.deals.write', (m, c) => {
      const res = [];
      for (const inp of (c.body && Array.isArray(c.body.inputs) ? c.body.inputs : [])) {
        const from = String((inp && inp.from && inp.from.id) || '');
        const to = String((inp && inp.to && inp.to.id) || '');
        if (!deals.has(from) || !contacts.has(to)) return [404, { status: 'error', category: 'OBJECT_NOT_FOUND', message: 'Not found' }];
        associations.add(`${from}:${to}`);
        res.push({ from: { id: from }, to: { id: to } });
      }
      return [200, { status: 'COMPLETE', results: res }];
    }],
    ['GET', R(`/crm/pipelines/${V}/deals`), 'crm.objects.deals.read', () => [200, { results: state.pipelines }]],
    ['GET', R(`/crm/properties/${V}/deals/([^/]+)`), 'crm.objects.deals.read', (m) => {
      const d = properties.deals.get(decodeURIComponent(m[1]));
      return d ? [200, d] : [404, { status: 'error', category: 'OBJECT_NOT_FOUND', message: 'Not found' }];
    }],
    ['GET', R(`/crm/properties/${V}/0-1/([^/]+)`), 'crm.objects.contacts.read', (m) => {
      const d = properties.contacts.get(decodeURIComponent(m[1]));
      return d ? [200, d] : [404, { status: 'error', category: 'OBJECT_NOT_FOUND', message: 'Not found' }];
    }],
    ['POST', R(`/crm/properties/${V}/deals`), 'crm.schemas.deals.write', (m, c) => {
      const d = Object.assign({}, c.body || {});
      if (!d.name) return [400, { status: 'error', category: 'VALIDATION_ERROR', message: 'name' }];
      if (properties.deals.has(d.name)) return [409, { status: 'error', category: 'OBJECT_ALREADY_EXISTS', message: 'Exists' }];
      properties.deals.set(d.name, d);
      return [201, d];
    }],
    ['POST', R(`/crm/properties/${V}/0-1`), 'crm.schemas.contacts.write', (m, c) => {
      const d = Object.assign({}, c.body || {});
      if (!d.name) return [400, { status: 'error', category: 'VALIDATION_ERROR', message: 'name' }];
      if (properties.contacts.has(d.name)) return [409, { status: 'error', category: 'OBJECT_ALREADY_EXISTS', message: 'Exists' }];
      properties.contacts.set(d.name, d);
      return [201, d];
    }]
  ];

  const srv = https.createServer({ key: pki.key, cert: pki.cert }, (req, res) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const text = Buffer.concat(chunks).toString('utf8');
      let body = '';
      try {
        body = text ? JSON.parse(text) : '';
      } catch {
        body = '';
      }
      const auth = String(req.headers.authorization || '');
      const bearer = /^Bearer (\S+)$/.exec(auth);
      const headers = Object.assign({}, req.headers);
      if (headers.authorization !== undefined) headers.authorization = bearer ? `Bearer …${bearer[1].slice(-4)}` : '…';
      requests.push({ method: req.method, path: req.url, headers, body });

      const f = failFor(req.method, req.url);
      if (f && !f.afterStore) {
        if (f.code === 'hang') return hang(res);
        if (f.code === 'reset') return req.socket.destroy();
        const extra = f.code === 403 ? { errors: [{ context: { requiredGranularScopes: [] } }] } : {};
        return refuse(res, Number(f.code), extra, f.retryAfter !== undefined ? { 'retry-after': String(f.retryAfter) } : {});
      }

      const who = bearer ? keys.get(bearer[1]) : null;
      if (!who) return send(res, 401, { status: 'error', category: 'INVALID_AUTHENTICATION', message: 'Authentication credentials not found' });
      const u = new URL(req.url, 'https://stand-in.invalid');
      for (const [method, re, scope, fn] of routes) {
        if (method !== req.method) continue;
        const m = re.exec(u.pathname);
        if (!m) continue;
        if (scope && !who.scopes.includes(scope)) return send(res, 403, { status: 'error', category: 'MISSING_SCOPES', message: 'This app has not been granted all required scopes', errors: [{ context: { requiredGranularScopes: [scope] } }] });
        const [code, out] = fn(m, { who, body, query: u.searchParams });
        if (f && f.afterStore) return hang(res);
        return send(res, code, out);
      }
      return send(res, 404, { status: 'error', category: 'OBJECT_NOT_FOUND', message: 'No such route' });
    });
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  return {
    base: `https://127.0.0.1:${srv.address().port}`,
    ca: pki.cert,
    keys,
    addKey,
    contacts,
    deals,
    properties,
    associations,
    search,
    requests,
    validation,
    get pipelines() {
      return state.pipelines;
    },
    set pipelines(v) {
      state.pipelines = v;
    },
    get fail() {
      return state.fail;
    },
    set fail(v) {
      state.fail = v;
    },
    get markup() {
      return state.markup;
    },
    set markup(v) {
      state.markup = !!v;
    },
    close: () =>
      new Promise((r) => {
        for (const res of hanging) res.destroy();
        hanging.clear();
        srv.closeAllConnections();
        srv.close(r);
      })
  };
}

/** The integration server with its CRM calls going to the stand-in hub; fn(base, server); always closed. */
export async function withCrmServer({ env = {}, store, now, hub, crm = {} } = {}, fn) {
  const full = Object.assign({ NODE_ENV: 'test', PUBLIC_URL: 'http://verify.test', DATA_KEY: randomBytes(32).toString('base64') }, env);
  const server = createServer({ env: full, store: store || openStore(null), now, crm: hub ? Object.assign({}, crm, { base: hub.base, ca: hub.ca }) : undefined });
  await new Promise((r) => server.listen(0, r));
  try {
    await fn(`http://127.0.0.1:${server.address().port}`, server);
  } finally {
    server.closeAllConnections();
    await new Promise((r) => server.close(r));
  }
}
