// gate: node
// last "CRM ADAPTER: PASS (cases run: 3)"
// The CRM adapter's shape, the README's CRM section and the served portal with the CRM option (plan 17-01, CRM-16). No
// browser; no real CRM account (the local stand-in only).
//   node crm-adapter.js [--case shape,readme,served]
// Cases:
//   shape   server/crm/hubspot.mjs exports id, label, auth, BASE, VERSION '2026-03', SCOPES (the six), ASSUMED (frozen,
//           every row with method, path, scope), PROPS, check, ensureProperties, pipelines, errorOf, missingSentence; its
//           text holds no '/v3/' and no '/crm/' or '/account-info/' string outside the ASSUMED table's lines;
//           server/lib/crm.mjs never names the CRM's host; server/crm/index.mjs ADAPTERS is exactly { hubspot }.
//   readme  server/README.md has a '## CRM' section naming the "Access key" field, the six scopes, the fields sent and
//           never sent, the sync log and CRM_LOG_DAYS, CRM_LIVE, that the live connection is to be confirmed, the
//           opt-out property (D-03) and the exact line 'Email-law handling: To be confirmed with counsel.'
//   served  lib17.served with the stand-in: the Owner connects through the served origin (Origin header and cookie, as
//           the portal page would); GET /v1/crm shows the account 990001 and no 'key' field; close() leaves no listener.
// Every module is required inside its case, so a missing or broken one is a FAIL line of that case.
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const ROOT = path.resolve(__dirname, '..', '..', '..', '..');
const L = () => require('./lib17.js');
const SIX = ['crm.objects.contacts.read', 'crm.objects.contacts.write', 'crm.objects.deals.read', 'crm.objects.deals.write', 'crm.schemas.deals.write', 'crm.schemas.contacts.write'];
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

const parts = {
  async shape({ check }) {
    const H = await import(pathToFileURL(path.join(ROOT, 'server/crm/hubspot.mjs')).href);
    const want = ['id', 'label', 'auth', 'BASE', 'VERSION', 'SCOPES', 'ASSUMED', 'PROPS', 'check', 'ensureProperties', 'pipelines', 'errorOf', 'missingSentence'];
    const lacking = want.filter((k) => !(k in H));
    check('hubspot.mjs exports every name of the adapter interface', lacking.length === 0, lacking);
    check("id 'hubspot', label 'HubSpot', auth 'key'", H.id === 'hubspot' && H.label === 'HubSpot' && H.auth === 'key', [H.id, H.label, H.auth]);
    check("VERSION is '2026-03' and BASE the constant host", H.VERSION === '2026-03' && H.BASE === 'https://api.hubapi.com', [H.VERSION, H.BASE]);
    check('SCOPES are exactly the six', JSON.stringify(H.SCOPES) === JSON.stringify(SIX), H.SCOPES);
    const rows = Object.entries(H.ASSUMED || {});
    const bad = rows.filter(([, r]) => !r || typeof r.method !== 'string' || typeof r.path !== 'function' || typeof r.scope !== 'string').map(([k]) => k);
    check(`ASSUMED is frozen and every row (${rows.length}) has method, path and scope`, Object.isFrozen(H.ASSUMED) && rows.length >= 8 && bad.length === 0, bad);
    const paths = rows.map(([, r]) => r.path(H.VERSION, '0', '0'));
    check('every ASSUMED path is a 2026-03 path and none is a /v3/ path', paths.every((p) => p.includes('/2026-03/') && !p.includes('/v3/')), paths);
    check('PROPS names the deal reference and the opt-out property', H.PROPS && H.PROPS.ref === 'portal_ref' && H.PROPS.optOut === 'portal_offering_emails_off', H.PROPS);
    for (const f of ['check', 'ensureProperties', 'pipelines', 'errorOf', 'missingSentence']) check(`${f} is a function`, typeof H[f] === 'function', typeof H[f]);
    const text = read('server/crm/hubspot.mjs');
    const lines = text.split('\n');
    const from = lines.findIndex((l) => l.startsWith('export const ASSUMED = Object.freeze({'));
    const to = from < 0 ? -1 : lines.findIndex((l, i) => i > from && l === '});');
    check('the ASSUMED table is found in the file', from >= 0 && to > from, [from, to]);
    check("the file holds no '/v3/'", !text.includes('/v3/'));
    const outside = lines.map((l, i) => ({ n: i + 1, l })).filter((x) => (x.n - 1 < from || x.n - 1 > to) && (x.l.includes('/crm/') || x.l.includes('/account-info/')));
    check("no '/crm/' or '/account-info/' string outside the ASSUMED table's lines", outside.length === 0, outside.map((x) => x.n));
    check("server/lib/crm.mjs never names the CRM's host", !read('server/lib/crm.mjs').includes('hubapi'));
    const I = await import(pathToFileURL(path.join(ROOT, 'server/crm/index.mjs')).href);
    check('server/crm/index.mjs ADAPTERS is exactly { hubspot }', JSON.stringify(Object.keys(I.ADAPTERS)) === '["hubspot"]' && I.ADAPTERS.hubspot.id === 'hubspot', Object.keys(I.ADAPTERS || {}));
  },

  async readme({ check }) {
    const text = read('server/README.md');
    const at = text.search(/^## CRM\s*$/m);
    check("server/README.md has a '## CRM' section", at >= 0);
    if (at < 0) return;
    const rest = text.slice(at + 6);
    const next = rest.search(/^## /m);
    const sec = text.slice(at, at + 6 + (next < 0 ? rest.length : next));
    const has = (s) => sec.includes(s);
    check('it names the "Access key" field', has('Access key'));
    const scopes = SIX.filter((s) => !has(s));
    check('it names the six scopes', scopes.length === 0, scopes);
    const sent = ['name', 'email', 'phone', 'offering', 'commitment amount', 'stage', 'opt-out', 'portal reference'].filter((w) => !sec.toLowerCase().includes(w));
    check('it names the fields sent (name, email, phone if given, offering, commitment amount, stage, the opt-out flag, the portal reference)', sent.length === 0, sent);
    const never = ['taxpayer numbers', 'bank and routing numbers', 'ID documents', 'accreditation evidence', 'address', 'date of birth'].filter((w) => !has(w));
    check('it names what is never sent (taxpayer numbers, bank and routing numbers, ID documents, accreditation evidence, address, date of birth)', never.length === 0, never);
    check('it names the sync log and CRM_LOG_DAYS', has('sync log') && has('CRM_LOG_DAYS'));
    check('it names CRM_LIVE', has('CRM_LIVE'));
    check('it says the live connection is to be confirmed', /live[^.\n]*to be confirmed|to be confirmed[^.\n]*live/i.test(sec));
    check('it names the opt-out property "Offering emails turned off in the portal" (D-03)', has('Offering emails turned off in the portal'));
    check("it holds the exact line 'Email-law handling: To be confirmed with counsel.'", sec.split('\n').some((l) => l.trim() === 'Email-law handling: To be confirmed with counsel.'));
    check('it never uses the forbidden word', !L().WORD_RE.test(sec));
  },

  async served({ check }) {
    const lib = L();
    const hub = await lib.hub();
    let srv = null;
    try {
      srv = await lib.served({ hub });
      const o = await lib.owner(srv, 'Harbor Ridge Capital');
      const key = hub.addKey();
      const r = await srv.call('PUT', '/v1/crm/connection', { body: { key }, cookie: o.cookie });
      check('the Owner connects through the served origin (200)', r.status === 200, [r.status, r.body && r.body.error]);
      const v = await srv.call('GET', '/v1/crm', { cookie: o.cookie });
      check('GET /v1/crm shows the account 990001', v.status === 200 && v.body && v.body.account && v.body.account.id === '990001', [v.status, v.body && v.body.account]);
      check("the view holds no 'key' field", v.body && !lib.keysDeep(v.body).includes('key'));
      check('no reply holds the key', !r.text.includes(key) && !v.text.includes(key));
      const server = srv.server;
      await srv.close();
      srv = null;
      check('close() leaves no listener', server.listening === false);
    } finally {
      if (srv) await srv.close();
      await hub.close();
    }
  }
};

L().runParts(parts, { name: 'CRM ADAPTER', unit: 'cases', flag: '--case' });
