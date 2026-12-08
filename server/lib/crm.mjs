// The firm's CRM connection (plan 17-01; CRM-01, CRM-02, CRM-03 server side, CRM-13; 17-RESEARCH 3.9, 3.10, 4.1, 4.2).
// Provider-neutral: the CRM's own API is named only by its adapter (server/crm/). People only (PD-2): every route needs a
// person signed in, and each is keyed by the session's workspace, never by anything in the request.
//
//   createCrm({ env, store, vault, workspaces, signin, audit, now, fetch, base, ca }) → {
//     handle(req, res, url, auth)   the routes below (after lib/roles.mjs's guard, which checked the route's line)
//     view(workspace)               what the console sees; never the key
//     stop()                        the module's timers (none yet; 17-03 adds them)
//   }
//   fetch, base and ca come from createServer's opts.crm, for tests only (the stand-in); a deployment always calls the
//   adapter's own constant host.
//
//   GET    /v1/crm             the view: { connected, provider, label, account, status, detail, settings, counts,
//                              lastRunAt, live } (live: CRM_LIVE=1 on this server, PD-7)
//   PUT    /v1/crm/connection  { key } → the view; checked in this order: DATA_KEY, the body, the key's format, a sign-in
//                              in the last 10 minutes, the CRM's account and scopes, the two properties; the key stored
//                              only sealed (crm:<workspace>:key); 'CRM connected' (the account id only) on the change log
//   DELETE /v1/crm/connection  → the view; the key deleted at once, syncing off, the account and settings kept;
//                              'CRM disconnected' on the change log
//   GET    /v1/crm/pipelines   { pipelines, suggested: { <pipelineId>: { invited, started, signed, accredited, funded,
//                              cancelled } } } (409 until connected)
//   PUT    /v1/crm/settings    { pipelineId, stages, on } → the view; only against the account's own pipelines;
//                              'CRM settings changed' on the change log. Nothing is sent to the CRM by this plan.
//   any other /v1/crm path     404 (the sync, forget, log, leads and export lines are answered by later plans)
//
// Store: 'crm' { id: <workspace>, provider, account: { id, domain }, status: 'ok' | 'needs_attention' | 'not_connected',
//   detail, key: <sealed> | null, settings: { pipelineId, stages, on }, at, by } (PD-6: no workspace field).
import { readRaw, parseJson, send } from './http.mjs';
import { ADAPTERS, adapterOf, transportFor } from '../crm/index.mjs';

export const SAY = Object.freeze({
  person: 'This needs a person signed in.', // lib/roles.mjs's sentence
  fresh: 'Enter your password again to do this.', // lib/auth.mjs's sentence
  body: 'The request body must be a JSON object',
  dataKey: 'Set DATA_KEY on this server (32 random bytes, base64): a CRM key is stored only sealed',
  format: 'Paste the access key exactly as your CRM shows it.',
  unreachable: 'Your CRM could not be reached. Try again in a few minutes.',
  rejected: 'Your CRM did not accept this access key.',
  first: 'Connect your CRM first.',
  choose: 'Choose a pipeline and stages from your CRM.',
  notFound: 'Not found'
});
/** The portal's onboarding stages a sponsor maps to the CRM's deal stages (17-RESEARCH 3.3). */
export const STAGES = Object.freeze(['invited', 'started', 'signed', 'accredited', 'funded', 'cancelled']);
const KEY = /^[\x21-\x7e]{20,512}$/;
const DEFAULT_ADAPTER = 'hubspot';

const isObject = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const fail = (status, error, extra = {}) => Object.assign(new Error(error), { status, body: Object.assign({ error }, extra) });
const noStages = () => Object.fromEntries(STAGES.map((s) => [s, '']));
const noSettings = () => ({ pipelineId: '', stages: noStages(), on: false });

/** The suggested map for one pipeline: open stages in order (first, second, middle, last), then won and lost. */
export function suggest(pipeline) {
  const stages = Array.isArray(pipeline && pipeline.stages) ? pipeline.stages : [];
  const open = stages.filter((s) => !s.closed);
  const pickOpen = (i) => (i >= 0 && i < open.length ? open[i].id : '');
  const won = stages.find((s) => s.closed && s.won);
  const lost = stages.find((s) => s.closed && !s.won);
  return {
    invited: pickOpen(0),
    started: pickOpen(1),
    signed: open.length ? pickOpen(Math.floor(open.length / 2)) : '',
    accredited: open.length ? pickOpen(open.length - 1) : '',
    funded: won ? won.id : '',
    cancelled: lost ? lost.id : ''
  };
}

export function createCrm({ env = {}, store, vault, workspaces = null, signin, audit = null, now = () => Date.now(), fetch, base, ca } = {}) {
  if (!store || !vault || !signin) throw new Error('createCrm needs a store, a vault and the sign-in');
  const transport = transportFor({ env, base, ca, fetch });
  const iso = () => new Date(now()).toISOString();
  const personOf = (auth) => ({ id: auth.person.id, name: signin.people.open(auth.person).name });
  const log = (auth, workspace, action, detail = '') => {
    if (audit) audit.append({ workspace, person: personOf(auth), action, detail });
  };
  const recordOf = (workspace) => store.get('crm', workspace);
  const connected = (rec) => !!(rec && rec.key);
  const adapterFor = (rec) => adapterOf((rec && rec.provider) || DEFAULT_ADAPTER) || ADAPTERS[DEFAULT_ADAPTER];
  /** The adapter's call context with the key opened from its seal; the key goes no further than the adapter call. */
  const ctxOf = (workspace, rec, key) => ({ key: key !== undefined ? key : vault.open(rec.key, `crm:${workspace}:key`), fetch: transport, base: base || adapterFor(rec).BASE });

  /** What the console sees: a new object built field by field, never the key. */
  function view(workspace) {
    const rec = recordOf(workspace);
    const adapter = adapterFor(rec);
    const s = rec && isObject(rec.settings) ? rec.settings : noSettings();
    const stages = Object.assign(noStages(), isObject(s.stages) ? s.stages : {});
    return {
      connected: connected(rec),
      provider: adapter.id,
      label: adapter.label,
      account: rec && isObject(rec.account) ? { id: String(rec.account.id || ''), domain: String(rec.account.domain || '') } : null,
      status: rec && connected(rec) ? rec.status || 'ok' : 'not_connected',
      detail: rec && connected(rec) ? String(rec.detail || '') : '',
      settings: { pipelineId: String(s.pipelineId || ''), stages: Object.fromEntries(STAGES.map((k) => [k, String(stages[k] || '')])), on: s.on === true },
      counts: { contacts: 0, deals: 0, removed: 0, failed: 0 },
      lastRunAt: '',
      live: env.CRM_LIVE === '1'
    };
  }

  async function bodyOf(req) {
    const b = parseJson(await readRaw(req, 16 * 1024));
    if (!isObject(b)) throw fail(400, SAY.body);
    return b;
  }

  async function connect(req, res, workspace, auth) {
    if (!vault.enabled) throw fail(400, SAY.dataKey);
    const b = await bodyOf(req);
    const key = typeof b.key === 'string' ? b.key.trim() : '';
    if (!KEY.test(key)) throw fail(400, SAY.format);
    if (!signin.fresh(auth.session)) throw fail(401, SAY.fresh, { code: 'fresh' });
    const rec = recordOf(workspace);
    const adapter = ADAPTERS[DEFAULT_ADAPTER];
    const ctx = ctxOf(workspace, { provider: adapter.id }, key);
    let found;
    try {
      found = await adapter.check(ctx);
      if (!found.missing.length) await adapter.ensureProperties(ctx);
    } catch (e) {
      throw refusalOf(adapter, e);
    }
    if (found.missing.length) throw fail(400, adapter.missingSentence(found.missing));
    // The same account keeps its settings; another account starts from none (its pipelines are not this one's).
    const same = rec && isObject(rec.account) && rec.account.id === found.account.id;
    store.put('crm', {
      id: workspace,
      provider: adapter.id,
      account: found.account,
      status: 'ok',
      detail: '',
      key: vault.seal(key, `crm:${workspace}:key`),
      settings: same && isObject(rec.settings) ? rec.settings : noSettings(),
      at: iso(),
      by: auth.person.id
    });
    log(auth, workspace, 'CRM connected', `account ${found.account.id}`);
    return send(res, 200, view(workspace));
  }
  /** A failed connect as the console reads it: never the CRM's own text. */
  function refusalOf(adapter, e) {
    if (e && Array.isArray(e.missing)) return fail(400, adapter.missingSentence(e.missing));
    const x = adapter.errorOf(e);
    if (!x.status || x.retry) return fail(502, SAY.unreachable);
    if (x.status === 401) return fail(400, SAY.rejected);
    return fail(400, x.sentence);
  }

  function disconnect(req, res, workspace, auth) {
    const rec = recordOf(workspace);
    if (rec) {
      const s = isObject(rec.settings) ? rec.settings : noSettings();
      store.put('crm', { id: workspace, key: null, status: 'not_connected', detail: '', settings: Object.assign({}, s, { on: false }), at: iso(), by: auth.person.id });
      log(auth, workspace, 'CRM disconnected');
    }
    return send(res, 200, view(workspace));
  }

  /** The account's pipelines, read with the stored key; a failure is answered with a fixed sentence. */
  async function pipelinesOf(workspace, rec) {
    const adapter = adapterFor(rec);
    try {
      return await adapter.pipelines(ctxOf(workspace, rec));
    } catch (e) {
      const x = adapter.errorOf(e);
      throw fail(!x.status || x.retry ? 502 : 400, x.sentence);
    }
  }

  async function pipelines(req, res, workspace) {
    const rec = recordOf(workspace);
    if (!connected(rec)) throw fail(409, SAY.first);
    const list = await pipelinesOf(workspace, rec);
    return send(res, 200, { pipelines: list, suggested: Object.fromEntries(list.map((p) => [p.id, suggest(p)])) });
  }

  async function settings(req, res, workspace, auth) {
    const rec = recordOf(workspace);
    if (!connected(rec)) throw fail(409, SAY.first);
    const b = await bodyOf(req);
    const list = await pipelinesOf(workspace, rec);
    const p = list.find((x) => typeof b.pipelineId === 'string' && x.id === b.pipelineId);
    const given = isObject(b.stages) ? b.stages : null;
    const ids = new Set(p ? p.stages.map((s) => s.id) : []);
    const ok = p && given && typeof b.on === 'boolean' && Object.keys(given).every((k) => STAGES.includes(k)) && STAGES.every((k) => given[k] === undefined || given[k] === '' || (typeof given[k] === 'string' && ids.has(given[k])));
    if (!ok) throw fail(400, SAY.choose);
    const stages = Object.fromEntries(STAGES.map((k) => [k, given[k] || '']));
    store.put('crm', { id: workspace, settings: { pipelineId: p.id, stages, on: b.on }, at: iso(), by: auth.person.id });
    const mapped = STAGES.filter((k) => stages[k]);
    log(auth, workspace, 'CRM settings changed', `${p.id}; mapped: ${mapped.length ? mapped.join(', ') : 'none'}; syncing ${b.on ? 'on' : 'off'}`);
    return send(res, 200, view(workspace));
  }

  async function handle(req, res, url, auth) {
    if (!auth || auth.via !== 'session') throw Object.assign(fail(403, SAY.person, { code: 'person' }), { refused: 'person' });
    const workspace = auth.person.workspace;
    const path = url.pathname;
    const m = req.method;
    if (path === '/v1/crm' && m === 'GET') return send(res, 200, view(workspace));
    if (path === '/v1/crm/connection' && m === 'PUT') return connect(req, res, workspace, auth);
    if (path === '/v1/crm/connection' && m === 'DELETE') return disconnect(req, res, workspace, auth);
    if (path === '/v1/crm/pipelines' && m === 'GET') return pipelines(req, res, workspace);
    if (path === '/v1/crm/settings' && m === 'PUT') return settings(req, res, workspace, auth);
    return send(res, 404, { error: SAY.notFound });
  }

  return { handle, view, stop: () => {} };
}
