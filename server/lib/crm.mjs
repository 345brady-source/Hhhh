// The firm's CRM connection (plan 17-01; CRM-01, CRM-02, CRM-03 server side, CRM-13; 17-RESEARCH 3.9, 3.10, 4.1, 4.2).
// Provider-neutral: the CRM's own API is named only by its adapter (server/crm/). People only (PD-2): every route needs a
// person signed in, and each is keyed by the session's workspace, never by anything in the request.
//
//   createCrm({ env, store, vault, workspaces, signin, audit, now, fetch, base, ca, invitations, offeringOff, touchMs,
//     timeoutMs }) → {
//     handle(req, res, url, auth)   the routes below (after lib/roles.mjs's guard, which checked the route's line)
//     view(workspace)               what the console sees; never the key
//     run(workspace)                → { sent, failed, waiting, removed, skipped, retryInMs }: one run of the sync (below)
//     touch(workspace, delay)       a run touchMs later (default 5000; delay 0: now); repeats before it fires are one run;
//                                   nothing when the workspace has no key (plan 17-03, PD-18)
//     hourly()                      every connected workspace touched; log entries older than CRM_LOG_DAYS deleted (the
//                                   hourly timer's work, unref'd)
//     stop()                        the module's timers
//   }
//   invitations(workspace) → the server's [{ investorId, offeringId, status, crmContactId? }] (lib/invitations.mjs forCrm);
//   offeringOff(workspace, email) → true once that address turned offering emails off (lib/messages.mjs prefs).
//   fetch, base and ca come from createServer's opts.crm, for tests only (the stand-in); a deployment always calls the
//   adapter's own constant host.
//
//   GET    /v1/crm             the view: { connected, provider, label, account, status, detail, settings, counts,
//                              lastRunAt, live } (live: CRM_LIVE=1 on this server, PD-7)
//   PUT    /v1/crm/connection  { key } → the view; checked in this order: DATA_KEY, the body, the key's format, a sign-in
//                              in the last 10 minutes, the CRM's account and scopes, the two properties; the key stored
//                              only sealed (crm:<workspace>:key); 'CRM connected' (the account id only) on the change log;
//                              status back to 'ok', the backoff reset; after the reply the firm's Owner gets the
//                              crmConnected security notice (plan 17-03, C-04)
//   DELETE /v1/crm/connection  → the view; the key deleted at once, syncing off, the account and settings kept;
//                              'CRM disconnected' on the change log
//   GET    /v1/crm/pipelines   { pipelines, suggested: { <pipelineId>: { invited, started, signed, accredited, funded,
//                              cancelled } } } (409 until connected)
//   PUT    /v1/crm/settings    { pipelineId, stages, on } → the view; only against the account's own pipelines;
//                              'CRM settings changed' on the change log. Nothing is sent to the CRM by this plan.
//   POST   /v1/crm/sync        {} → 202 { queued: true } and a run now; { relink: <record key> } clears that record's
//                              removed mark and CRM id first (400 for a key this workspace has no link for); 409 until
//                              connected; 'CRM sync started' or 'CRM record linked again' on the change log (plan 17-03)
//   POST   /v1/crm/forget      → the view; 409 while a key is stored; else this workspace's links, log entries and
//                              connection record deleted; 'CRM records forgotten' on the change log (plan 17-03)
//   GET    /v1/crm/log         ?before=<iso> → { entries } newest first, at most 200, each with its person opened
//                              ('personal'; plan 17-03)
//   GET    /v1/crm/leads       ?q=&after= → { leads: [{ id, name, email, phone }] (at most 50), after, note } (plan 17-06,
//                              PD-27; 'personal'): the CRM's contacts at lifecycle stage Lead, those already linked to
//                              a contact record of this workspace left out; 409 'Connect your CRM first.' when not
//                              connected, 409 with the stored sentence when it needs attention; a failed search → 502
//                              with the adapter's fixed sentence (never the CRM's text)
//   GET    /v1/crm/export      → { filename: 'crm-contacts-<YYYY-MM-DD>.csv' (the server's date), csv, rows: <count> }
//                              (plan 17-04; D-04, CRM-18, PD-31; 'personal'): assets/js/crm-map.js rows() and csv() of the
//                              stored workspace, the server's invitations and offering-email choices; no connection
//                              needed; 'CRM file downloaded' with '<count> rows' on the change log
//   any other /v1/crm path     404
//
// Store: 'crm' { id: <workspace>, provider, account: { id, domain }, status: 'ok' | 'needs_attention' | 'not_connected',
//   detail, key: <sealed> | null, settings: { pipelineId, stages, on }, at, by } (PD-6: no workspace field).
//
// The sync (plan 17-02; CRM-04, CRM-05, CRM-07, CRM-08, CRM-09; 17-RESEARCH 3.1-3.6): run(workspace) sends nothing unless
// the firm's record has a key and settings.on is true ({ skipped: 'off' }). Otherwise it reads the stored workspace
// (workspaces.get; never written), makes the records the CRM may hold with assets/js/crm-map.js records() (the
// allow-list), and for each, one CRM request at a time and one run at a time per workspace:
//   contact  linked → PATCH only the fields whose value differs from the last accepted one; not linked → read by email:
//            found → link it and PATCH only the fields empty on it; not found → create; 409 → link the existing contact
//   deal     (after its contacts) upsert by portal_ref with the fields that changed (all on the first write), then
//            associate it with each linked contact of the record not yet associated
// Plan 17-06 (PD-26): before the email match, a contact record of an investor with no link whose server invitation carries
// crmContactId (the lead chosen in the invite dialog) is linked to that id and PATCHed with its fields as a linked contact;
// a 404 on it falls back to the email match.
// A write accepted → the link's snapshot of accepted fields updated; nothing read from the CRM is written into the
// workspace or the mail preferences. Plan 17-03 (CRM-06, CRM-10, CRM-11; PD-17..PD-19):
//   - a linked deal is changed by its id (a deal deleted in the CRM answers 404); its dealstage only when the portal
//     stage changed since the last accepted one, and never to an earlier stage but to 'cancelled'
//   - a deal whose record left the workspace moves once to the Cancelled mapping (when mapped); nothing is ever deleted
//   - a failure, by adapter.errorOf: retry (network, timeout, 429, 500-504) ends the run, the next one at the larger of
//     Retry-After and the backoff step (30 s, 2 min, 10 min, then 1 h; reset by a run with no such failure); stop (401,
//     403 missing scope) → status 'needs_attention' with the sentence, no more runs until a new key, the key kept; gone
//     (404) → the link marked removed, not made again until POST /v1/crm/sync { relink }; 409 on a linked contact's
//     change → logged failed, nothing changed, not sent again until the portal's value changes; other → that record
//     failed, the run goes on
//   - every write attempt leaves one 'crmlog' entry: { id: 'cl_' + 16 hex, at, workspace, key, investorId, offeringId,
//     kind, action: create | update | link | stage | cancel, fields: [names only], status: sent | failed | waiting |
//     removed, httpStatus, category, sentence, person: sealed { name, email } with `crmlog:<id>` }; kept CRM_LOG_DAYS
//     (an integer 1..3650, else 365); never the CRM's own text
// Store: 'crmlinks' { id: 'crl_' + 24 hex of sha256('<workspace>:<key>'), workspace, key ('c:<investorId>[:co]' or
//   'd:<investorId>:<offeringId>', no personal data, PD-11), kind, account (the CRM account id: a link of another account
//   is ignored), remoteId, removed: false, sent: the last accepted fields sealed with `crmlinks:<id>:sent`, assoc: [the
//   contact ids a deal is associated with], refused: the sealed fields a 409 refused (`crmlinks:<id>:refused`) or null,
//   at }; a deal's snapshot also holds `stage`, the portal stage of its last accepted dealstage.
import { createHash, randomBytes } from 'node:crypto';
import { createRequire } from 'node:module';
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
  disconnectFirst: 'Disconnect your CRM first.',
  chooseRecord: 'Choose a record from the sync log.',
  leadsNote: 'Not listed? Leads added in the last minute can take a moment to appear.',
  choose: 'Choose a pipeline and stages from your CRM.',
  notFound: 'Not found'
});
/** The portal's onboarding stages a sponsor maps to the CRM's deal stages (17-RESEARCH 3.3). */
export const STAGES = Object.freeze(['invited', 'started', 'signed', 'accredited', 'funded', 'cancelled']);
const KEY = /^[\x21-\x7e]{20,512}$/;
const crmMap = createRequire(import.meta.url)('../../assets/js/crm-map.js');
const sha256hex = (x) => createHash('sha256').update(x).digest('hex');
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

export function createCrm({ env = {}, store, vault, workspaces = null, signin, audit = null, now = () => Date.now(), fetch, base, ca, invitations = () => [], offeringOff = () => false, touchMs = 5000, timeoutMs = 15000 } = {}) {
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

  /** The links of this workspace and its current account: contacts and deals linked, removed; records whose latest log entry failed. */
  function countsOf(workspace, rec) {
    const account = String((rec && isObject(rec.account) && rec.account.id) || '');
    const links = store.list('crmlinks').filter((l) => l.workspace === workspace && l.account === account);
    const latest = new Map();
    for (const e of store.list('crmlog')) if (e.workspace === workspace && (!latest.has(e.key) || latest.get(e.key).at <= e.at)) latest.set(e.key, e);
    return {
      contacts: links.filter((l) => l.kind === 'contact' && l.remoteId && !l.removed).length,
      deals: links.filter((l) => l.kind === 'deal' && l.remoteId && !l.removed).length,
      removed: links.filter((l) => l.removed).length,
      failed: Array.from(latest.values()).filter((e) => e.status === 'failed').length
    };
  }
  const lastRunOf = (workspace) => store.list('crmlog').reduce((m, e) => (e.workspace === workspace && String(e.at) > m ? String(e.at) : m), '');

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
      counts: countsOf(workspace, rec),
      lastRunAt: lastRunOf(workspace),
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
    forgetTimers(workspace); // a new key: the backoff starts again
    log(auth, workspace, 'CRM connected', `account ${found.account.id}`);
    send(res, 200, view(workspace));
    // C-04 (PD-16): the firm's Owner is told, after the reply; the notice names no CRM, account id or key. A notice not
    // sent is logged by notify itself.
    const owners = signin.firmAdmins(workspace).filter((p) => p.role === 'owner');
    if (owners.length) Promise.resolve(signin.notify(owners, 'crmConnected', {})).catch(() => {});
    return undefined;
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
    forgetTimers(workspace);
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
    if (path === '/v1/crm/sync' && m === 'POST') return syncNow(req, res, workspace, auth);
    if (path === '/v1/crm/forget' && m === 'POST') return forget(req, res, workspace, auth);
    if (path === '/v1/crm/log' && m === 'GET') return logOf(req, res, url, workspace);
    if (path === '/v1/crm/leads' && m === 'GET') return leadsOf(req, res, url, workspace);
    if (path === '/v1/crm/export' && m === 'GET') return exportOf(req, res, workspace, auth);
    return send(res, 404, { error: SAY.notFound });
  }

  /** GET /v1/crm/export (plan 17-04, PD-31): the CRM file of the stored workspace; it needs no CRM connection. */
  function exportOf(req, res, workspace, auth) {
    const stored = workspaces ? workspaces.get(workspace) : null;
    const ws = stored && isObject(stored.ws) ? stored.ws : {};
    const rows = crmMap.rows(ws, invitations(workspace) || [], (e) => offeringOff(workspace, e));
    log(auth, workspace, 'CRM file downloaded', `${rows.length} rows`);
    return send(res, 200, { filename: `crm-contacts-${iso().slice(0, 10)}.csv`, csv: crmMap.csv(rows), rows: rows.length });
  }

  /** POST /v1/crm/sync {} or { relink: <record key> }: a run now; relink clears that record's removed mark and CRM id first. */
  async function syncNow(req, res, workspace, auth) {
    if (!connected(recordOf(workspace))) throw fail(409, SAY.first);
    const b = await bodyOf(req);
    if (b.relink !== undefined) {
      const key = typeof b.relink === 'string' ? b.relink : '';
      const link = key ? store.get('crmlinks', linkId(workspace, key)) : null;
      if (!link || link.workspace !== workspace || link.key !== key) throw fail(400, SAY.chooseRecord);
      store.put('crmlinks', { id: link.id, removed: false, remoteId: '', assoc: [], refused: null, at: iso() });
      log(auth, workspace, 'CRM record linked again', key);
    } else log(auth, workspace, 'CRM sync started');
    touch(workspace, 0);
    return send(res, 202, { queued: true });
  }

  /** POST /v1/crm/forget: after a disconnect, every link, log entry and the connection record of this workspace deleted. */
  function forget(req, res, workspace, auth) {
    if (connected(recordOf(workspace))) throw fail(409, SAY.disconnectFirst);
    const links = store.list('crmlinks').filter((l) => l.workspace === workspace);
    const entries = store.list('crmlog').filter((e) => e.workspace === workspace);
    for (const l of links) store.remove('crmlinks', l.id);
    for (const e of entries) store.remove('crmlog', e.id);
    if (recordOf(workspace)) store.remove('crm', workspace);
    forgetTimers(workspace);
    log(auth, workspace, 'CRM records forgotten', `${links.length} links, ${entries.length} log entries`);
    return send(res, 200, view(workspace));
  }

  /** GET /v1/crm/log?before=<iso>: at most 200 entries, newest first, each with its person opened ('personal' only). */
  function logOf(req, res, url, workspace) {
    const before = Date.parse(url.searchParams.get('before') || '');
    const opened = (e) => {
      try {
        const p = vault.open(e.person, `crmlog:${e.id}`);
        return { name: String((p && p.name) || ''), email: String((p && p.email) || '') };
      } catch {
        return { name: '', email: '' };
      }
    };
    const entries = store
      .list('crmlog')
      .filter((e) => e.workspace === workspace && (Number.isNaN(before) || Date.parse(e.at) < before))
      .reverse()
      .sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0))
      .slice(0, 200)
      .map((e) => ({ id: e.id, at: e.at, key: e.key, investorId: e.investorId, offeringId: e.offeringId, kind: e.kind, action: e.action, fields: Array.isArray(e.fields) ? e.fields.slice() : [], status: e.status, httpStatus: Number.isInteger(e.httpStatus) ? e.httpStatus : 0, category: e.category || '', sentence: e.sentence || '', person: opened(e) }));
    return send(res, 200, { entries });
  }

  /** GET /v1/crm/leads?q=&after= (plan 17-06, PD-27): one page of the CRM's leads not yet linked here; nothing polls. */
  async function leadsOf(req, res, url, workspace) {
    const rec = recordOf(workspace);
    if (!connected(rec)) throw fail(409, SAY.first);
    if (rec.status === 'needs_attention') throw fail(409, String(rec.detail || SAY.first));
    const adapter = adapterFor(rec);
    const ctx = Object.assign(ctxOf(workspace, rec), { timeoutMs });
    let page;
    try {
      page = await adapter.leads(ctx, { q: url.searchParams.get('q') || '', after: url.searchParams.get('after') || '' });
    } catch (e) {
      throw fail(502, adapter.errorOf(e).sentence);
    }
    const account = String((isObject(rec.account) && rec.account.id) || '');
    const linked = new Set(store.list('crmlinks').filter((l) => l.workspace === workspace && l.kind === 'contact' && l.account === account && l.remoteId && !l.removed).map((l) => l.remoteId));
    const leads = page.leads.filter((x) => !linked.has(x.id)).map((x) => ({ id: x.id, name: x.name, email: x.email, phone: x.phone }));
    return send(res, 200, { leads, after: page.after || '', note: SAY.leadsNote });
  }

  /* ---------- The sync (plan 17-02; the runs on their own, retries, the stop and the log: plan 17-03) ---------- */
  const linkId = (workspace, key) => `crl_${sha256hex(`${workspace}:${key}`).slice(0, 24)}`;
  const isEmpty = (v) => v === undefined || v === null || String(v).trim() === '';
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  /** The fields of `fields` (allow-listed, given) whose value differs from the last accepted one; all of them when none. */
  function changedOf(kind, fields, last) {
    const out = {};
    for (const k of crmMap.FIELDS[kind]) if (fields[k] !== undefined && (!last || last[k] !== fields[k])) out[k] = fields[k];
    return out;
  }
  /** A failure that is not the CRM's answer (no status): that record failed, never retried as an outage. */
  const NOT_SENT = Object.freeze({ retry: false, stop: false, gone: false, exists: false, waitMs: 0, sentence: 'Your CRM refused this record.', status: 0, category: '' });

  // r: the record; link, last: its link and last accepted fields; keep(remoteId, sent, assoc) stores the link; remote: the
  // run's contact ids by record key; step: what is being written now ({ action, fields }), for the log; ok(): logs it sent.
  async function contactOf(adapter, ctx, r, link, last, keep, remote, step, ok, leadId) {
    const f = r.fields;
    if (!link && leadId) {
      // PD-26: the lead chosen in the invite dialog is this investor's contact: linked by its id, never matched again.
      const all = changedOf('contact', f, null);
      Object.assign(step, { action: 'link', fields: Object.keys(all) });
      try {
        await adapter.updateContact(ctx, leadId, all);
        keep(leadId, all, []);
        remote.set(r.key, leadId);
        ok();
        return true;
      } catch (e) {
        if (!(e && e.status && adapter.errorOf(e).gone)) throw e;
        // The lead is gone from the CRM: the email match below, as for any investor.
      }
    }
    if (link) {
      remote.set(r.key, link.remoteId);
      const changed = changedOf('contact', f, last);
      if (!Object.keys(changed).length) return false;
      // An address another contact holds was refused (research 3.2 item 3): not sent again until the portal's value changes.
      if (link.refused && same(vault.open(link.refused, `crmlinks:${link.id}:refused`), changed)) return false;
      Object.assign(step, { action: 'update', fields: Object.keys(changed) });
      await adapter.updateContact(ctx, link.remoteId, changed);
      keep(link.remoteId, Object.assign({}, last, changed), link.assoc);
      ok();
      return true;
    }
    Object.assign(step, { action: 'create', fields: Object.keys(changedOf('contact', f, null)) });
    let found = await adapter.findContact(ctx, f.email);
    if (!found) {
      try {
        const made = await adapter.createContact(ctx, changedOf('contact', f, null));
        keep(made.id, changedOf('contact', f, null), []);
        remote.set(r.key, made.id);
        ok();
        return true;
      } catch (e) {
        const x = e && e.status ? adapter.errorOf(e) : NOT_SENT;
        if (typeof x.exists !== 'string') throw e;
        // It appeared meanwhile: read it again for its fields; if the read still misses it, link it and fill nothing.
        Object.assign(step, { action: 'link', fields: [] });
        const again = await adapter.findContact(ctx, f.email);
        found = again && again.id === x.exists ? again : { id: x.exists, properties: null };
      }
    }
    // A contact the CRM already had: only its empty fields are filled (a phone is never sent empty: records() leaves an
    // empty phone out). The portal's offering-email choice is written when it is on and the contact does not show it.
    const fill = {};
    if (found.properties) {
      for (const [k, v] of Object.entries(changedOf('contact', f, null))) if (isEmpty(found.properties[k]) && !isEmpty(v)) fill[k] = v;
      if (f.portal_offering_emails_off === 'true' && found.properties.portal_offering_emails_off !== 'true') fill.portal_offering_emails_off = 'true';
    }
    Object.assign(step, { action: 'link', fields: Object.keys(fill) });
    if (Object.keys(fill).length) await adapter.updateContact(ctx, found.id, fill);
    keep(found.id, changedOf('contact', f, null), []);
    remote.set(r.key, found.id);
    ok();
    return true;
  }

  /** The stage write (CRM-06): only when the portal stage changed since the last accepted one, never backwards but to 'cancelled'. */
  function stageWrite(r, last) {
    const to = r.fields.dealstage;
    if (!r.stage || !to) return null; // an unmapped stage moves nothing
    const had = last && typeof last.stage === 'string' ? last.stage : '';
    if (r.stage === had) return null;
    if (had && r.stage !== 'cancelled' && STAGES.indexOf(r.stage) < STAGES.indexOf(had)) return null;
    return { dealstage: to, stage: r.stage };
  }

  async function dealOf(adapter, ctx, r, link, last, keep, remote, step, ok) {
    const f = r.fields;
    let remoteId = link ? link.remoteId : '';
    let sent = link ? Object.assign({}, last || {}) : {};
    let assoc = link && Array.isArray(link.assoc) ? link.assoc.slice() : [];
    let wrote = false;
    const changed = changedOf('deal', f, link ? last : null);
    delete changed.dealstage;
    const st = stageWrite(r, link ? last : null);
    if (st) changed.dealstage = st.dealstage;
    if (!link) {
      // The first write: an upsert by the portal reference (one deal per reference, also after a lost reply).
      Object.assign(step, { action: 'create', fields: Object.keys(changed) });
      const d = await adapter.upsertDeal(ctx, f.portal_ref, changed);
      remoteId = d.id;
      assoc = [];
      sent = Object.assign(changed, st ? { stage: st.stage } : {});
      keep(remoteId, sent, assoc);
      ok();
      wrote = true;
    } else if (Object.keys(changed).length) {
      // A linked deal is changed by its id: one deleted in the CRM answers 404 and is not made again (CRM-10).
      Object.assign(step, { action: st ? 'stage' : 'update', fields: Object.keys(changed) });
      await adapter.updateDeal(ctx, remoteId, changed);
      sent = Object.assign(sent, changed, st ? { stage: st.stage } : {});
      keep(remoteId, sent, assoc);
      ok();
      wrote = true;
    }
    const want = [];
    for (const k of r.contacts) {
      const c = remote.get(k);
      if (c && !assoc.includes(c) && !want.includes(c)) want.push(c);
    }
    if (want.length) {
      Object.assign(step, { action: 'link', fields: [] });
      await adapter.associate(ctx, remoteId, want);
      assoc = assoc.concat(want);
      keep(remoteId, sent, assoc);
      wrote = true;
    }
    return wrote;
  }

  /* --- the sync log (CRM-11): one entry per write attempt; field names only; the person part sealed under crmlog:<id> --- */
  function logWrite(workspace, item, step, status, x, httpStatus) {
    const id = `cl_${randomBytes(8).toString('hex')}`;
    store.put('crmlog', {
      id,
      at: iso(),
      workspace,
      key: item.key,
      investorId: item.investorId,
      offeringId: item.offeringId,
      kind: item.kind,
      action: step.action || (item.kind === 'deal' ? 'update' : 'create'),
      fields: (step.fields || []).filter((n) => /^[a-z0-9_]{1,100}$/.test(n)),
      status,
      httpStatus: Number.isInteger(httpStatus) ? httpStatus : 0,
      category: x ? x.category || '' : '',
      sentence: x ? x.sentence || '' : '',
      person: vault.seal(item.person, `crmlog:${id}`)
    });
  }
  const LOG_DAYS = (() => {
    const n = Number(env.CRM_LOG_DAYS);
    return Number.isInteger(n) && n >= 1 && n <= 3650 ? n : 365;
  })();

  /* --- timers (PD-17, PD-18): one pending run per workspace, a backoff per workspace, the hourly touch --- */
  const BACKOFF = [30e3, 120e3, 600e3, 3600e3];
  const pending = new Map(); // workspace → the timer of its next run
  const backoff = new Map(); // workspace → { step, until }
  let stopped = false;
  function schedule(workspace, ms) {
    if (stopped) return;
    clearTimeout(pending.get(workspace));
    const t = setTimeout(() => {
      if (pending.get(workspace) === t) pending.delete(workspace);
      run(workspace).catch(() => {});
    }, Math.max(0, ms));
    if (t.unref) t.unref();
    pending.set(workspace, t);
  }
  /** A run of this workspace touchMs from now (delay 0: now); repeats before it fires are one run; a backoff wait is kept. */
  function touch(workspace, delay = touchMs) {
    if (stopped || !connected(recordOf(workspace))) return false;
    const b = backoff.get(workspace);
    const wait = Math.max(delay, b ? b.until - now() : 0);
    if (pending.has(workspace) && delay > 0) return true;
    schedule(workspace, wait);
    return true;
  }
  /** The hourly work: a touch of every connected workspace and the log entries older than CRM_LOG_DAYS deleted. */
  function hourly() {
    for (const rec of store.list('crm')) if (connected(rec)) touch(rec.id);
    const cut = now() - LOG_DAYS * 864e5;
    for (const e of store.list('crmlog')) if (!(Date.parse(e.at) >= cut)) store.remove('crmlog', e.id);
  }
  const timer = setInterval(hourly, 3600e3);
  if (timer.unref) timer.unref();
  function forgetTimers(workspace) {
    clearTimeout(pending.get(workspace));
    pending.delete(workspace);
    backoff.delete(workspace);
  }

  async function reconcile(workspace) {
    const out = { sent: 0, failed: 0, waiting: 0, removed: 0, skipped: 0, retryInMs: 0 };
    const rec = recordOf(workspace);
    const s = rec && isObject(rec.settings) ? rec.settings : null;
    if (!connected(rec) || !s || s.on !== true) return Object.assign(out, { skipped: 'off' });
    if (rec.status === 'needs_attention') return Object.assign(out, { skipped: 'attention' }); // nothing until a new key
    const adapter = adapterFor(rec);
    const ctx = ctxOf(workspace, rec);
    const plain = ctx.fetch;
    ctx.timeoutMs = timeoutMs;
    ctx.fetch = async (u, init) => {
      const res = await plain(u, init);
      ctx.lastStatus = res.status; // the HTTP status of the last answer, for the log
      return res;
    };
    const account = String((isObject(rec.account) && rec.account.id) || '');
    const stored = workspaces ? workspaces.get(workspace) : null;
    const ws = stored && isObject(stored.ws) ? stored.ws : {};
    const desired = crmMap.records(ws, invitations(workspace) || [], s, (e) => offeringOff(workspace, e), (i, o) => crmMap.refOf(workspace, i, o, sha256hex));
    const contactsByKey = new Map(desired.filter((r) => r.kind === 'contact').map((r) => [r.key, r]));
    const personOf = (r) => {
      const c = r.kind === 'contact' ? r : contactsByKey.get(r.contacts[0]);
      const f = c ? c.fields : {};
      return { name: [f.firstname, f.lastname].filter(Boolean).join(' '), email: f.email || '' };
    };
    const remote = new Map(); // contact record key → the CRM's contact id, for this run's associations
    // PD-26: investor id → the lead id its latest server invitation carries.
    const leadOf = new Map();
    for (const x of invitations(workspace) || []) if (x && typeof x.crmContactId === 'string' && /^\d{1,20}$/.test(x.crmContactId)) leadOf.set(x.investorId, x.crmContactId);
    const leadFor = (r) => (r.kind === 'contact' && !/:co$/.test(r.key) ? (r.investorIds || []).map((i) => leadOf.get(i)).find(Boolean) || '' : '');
    let ended = null; // { retry: x } or { stop: x }

    /** One record's writes and what a failure means: true when the run must end. */
    async function attempt(item, link, write) {
      const step = { action: '', fields: [] };
      const ok = () => logWrite(workspace, item, step, 'sent', null, ctx.lastStatus);
      try {
        const wrote = await write(step, ok);
        out[wrote ? 'sent' : 'skipped'] += 1;
        return false;
      } catch (e) {
        const x = e && e.status ? adapter.errorOf(e) : NOT_SENT;
        if (x.retry) {
          logWrite(workspace, item, step, 'waiting', x, x.status);
          out.waiting += 1;
          ended = { retry: x };
          return true;
        }
        if (x.stop) {
          logWrite(workspace, item, step, 'failed', x, x.status);
          out.failed += 1;
          ended = { stop: x };
          return true;
        }
        if (x.gone && link && step.action !== 'link') {
          store.put('crmlinks', { id: link.id, removed: true, at: iso() });
          logWrite(workspace, item, step, 'removed', x, x.status);
          out.removed += 1;
          return false;
        }
        if (x.exists && link && item.kind === 'contact' && step.action === 'update') {
          // research 3.2 item 3: never a merge or a re-link; the link and its snapshot stay; not sent again unchanged.
          store.put('crmlinks', { id: link.id, refused: vault.seal(item.changed(), `crmlinks:${link.id}:refused`) });
          logWrite(workspace, item, step, 'failed', x, x.status);
          out.failed += 1;
          return false;
        }
        logWrite(workspace, item, step, 'failed', x, x.status);
        out.failed += 1;
        return false;
      }
    }

    for (const r of desired) {
      const id = linkId(workspace, r.key);
      const had = store.get('crmlinks', id);
      const mine = had && had.account === account; // another account's link starts fresh
      if (mine && had.removed) {
        out.skipped += 1; // removed in the CRM: not made again until the sponsor links it again
        continue;
      }
      const link = mine && had.remoteId ? had : null;
      const last = link ? vault.open(link.sent, `crmlinks:${id}:sent`) : null;
      const keep = (remoteId, sent, assoc) =>
        store.put('crmlinks', { id, workspace, key: r.key, kind: r.kind, account, remoteId, removed: false, sent: vault.seal(sent, `crmlinks:${id}:sent`), assoc: assoc || [], refused: null, at: iso() });
      const item = { key: r.key, kind: r.kind, investorId: r.kind === 'deal' ? r.investorId : (r.investorIds || [])[0] || '', offeringId: r.kind === 'deal' ? r.offeringId : '', person: personOf(r), changed: () => changedOf('contact', r.fields, last) };
      const write = (step, ok) => (r.kind === 'contact' ? contactOf(adapter, ctx, r, link, last, keep, remote, step, ok, leadFor(r)) : dealOf(adapter, ctx, r, link, last, keep, remote, step, ok));
      if (await attempt(item, link, write)) break;
    }

    // PD-19: a deal whose investor or offering left the workspace moves to the Cancelled mapping once; nothing is deleted.
    if (!ended) {
      const keys = new Set(desired.map((r) => r.key));
      const to = isObject(s.stages) ? String(s.stages.cancelled || '') : '';
      for (const l of store.list('crmlinks')) {
        if (!to || l.workspace !== workspace || l.kind !== 'deal' || l.account !== account || l.removed || !l.remoteId || keys.has(l.key)) continue;
        const last = vault.open(l.sent, `crmlinks:${l.id}:sent`) || {};
        if (last.stage === 'cancelled') continue;
        const m = /^d:([^:]*):(.*)$/.exec(l.key) || [];
        const item = { key: l.key, kind: 'deal', investorId: m[1] || '', offeringId: m[2] || '', person: { name: '', email: '' } };
        const write = async (step, ok) => {
          Object.assign(step, { action: 'cancel', fields: ['dealstage'] });
          await adapter.updateDeal(ctx, l.remoteId, { dealstage: to });
          store.put('crmlinks', { id: l.id, sent: vault.seal(Object.assign({}, last, { dealstage: to, stage: 'cancelled' }), `crmlinks:${l.id}:sent`), at: iso() });
          ok();
          return true;
        };
        if (await attempt(item, l, write)) break;
      }
    }

    if (ended && ended.stop) {
      // CRM-11: a revoked key or a missing scope stops the runs with one sentence; the key is kept.
      store.put('crm', { id: workspace, status: 'needs_attention', detail: ended.stop.sentence });
      forgetTimers(workspace);
    } else if (ended && ended.retry) {
      // PD-17: the run ends here; the next one at the larger of Retry-After and the workspace's backoff step.
      const b = backoff.get(workspace) || { step: 0 };
      const wait = Math.max(ended.retry.waitMs || 0, BACKOFF[Math.min(b.step, BACKOFF.length - 1)]);
      backoff.set(workspace, { step: b.step + 1, until: now() + wait });
      out.retryInMs = wait;
      schedule(workspace, wait);
    } else backoff.delete(workspace);
    return out;
  }

  const chains = new Map(); // workspace → the tail of its runs: one run at a time per workspace
  function run(workspace) {
    const mine = (chains.get(workspace) || Promise.resolve()).then(() => reconcile(workspace));
    const tail = mine.then(
      () => {},
      () => {}
    );
    chains.set(workspace, tail);
    tail.then(() => {
      if (chains.get(workspace) === tail) chains.delete(workspace);
    });
    return mine;
  }

  function stop() {
    stopped = true;
    clearInterval(timer);
    for (const t of pending.values()) clearTimeout(t);
    pending.clear();
  }

  return { handle, view, run, touch, hourly, stop };
}
