// The firm's CRM connection (plan 17-01; CRM-01, CRM-02, CRM-03 server side, CRM-13; 17-RESEARCH 3.9, 3.10, 4.1, 4.2).
// Provider-neutral: the CRM's own API is named only by its adapter (server/crm/). People only (PD-2): every route needs a
// person signed in, and each is keyed by the session's workspace, never by anything in the request.
//
//   createCrm({ env, store, vault, workspaces, signin, audit, now, fetch, base, ca, invitations, offeringOff }) → {
//     handle(req, res, url, auth)   the routes below (after lib/roles.mjs's guard, which checked the route's line)
//     view(workspace)               what the console sees; never the key
//     run(workspace)                → { sent, failed, skipped }: the sync, run by hand (plan 17-02; below)
//     stop()                        the module's timers (none yet; 17-03 adds them)
//   }
//   invitations(workspace) → the server's [{ investorId, offeringId, status }] (lib/invitations.mjs forCrm);
//   offeringOff(workspace, email) → true once that address turned offering emails off (lib/messages.mjs prefs).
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
//
// The sync (plan 17-02; CRM-04, CRM-05, CRM-07, CRM-08, CRM-09; 17-RESEARCH 3.1-3.6): run(workspace) sends nothing unless
// the firm's record has a key and settings.on is true ({ skipped: 'off' }). Otherwise it reads the stored workspace
// (workspaces.get; never written), makes the records the CRM may hold with assets/js/crm-map.js records() (the
// allow-list), and for each, one CRM request at a time and one run at a time per workspace:
//   contact  linked → PATCH only the fields whose value differs from the last accepted one; not linked → read by email:
//            found → link it and PATCH only the fields empty on it; not found → create; 409 → link the existing contact
//   deal     (after its contacts) upsert by portal_ref with the fields that changed (all on the first write), then
//            associate it with each linked contact of the record not yet associated
// A write accepted → the link's snapshot of accepted fields updated; a write refused → that record counted failed,
// nothing updated, the run goes on (17-03 adds retries, the stop and the log). Nothing read from the CRM is written into
// the workspace or the mail preferences.
// Store: 'crmlinks' { id: 'crl_' + 24 hex of sha256('<workspace>:<key>'), workspace, key ('c:<investorId>[:co]' or
//   'd:<investorId>:<offeringId>', no personal data, PD-11), kind, account (the CRM account id: a link of another account
//   is ignored), remoteId, removed: false, sent: the last accepted fields sealed with `crmlinks:<id>:sent`, assoc: [the
//   contact ids a deal is associated with], at }.
import { createHash } from 'node:crypto';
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

export function createCrm({ env = {}, store, vault, workspaces = null, signin, audit = null, now = () => Date.now(), fetch, base, ca, invitations = () => [], offeringOff = () => false } = {}) {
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

  /* ---------- The sync (plan 17-02) ---------- */
  const linkId = (workspace, key) => `crl_${sha256hex(`${workspace}:${key}`).slice(0, 24)}`;
  const isEmpty = (v) => v === undefined || v === null || String(v).trim() === '';
  /** The fields of `fields` (allow-listed, given) whose value differs from the last accepted one; all of them when none. */
  function changedOf(kind, fields, last) {
    const out = {};
    for (const k of crmMap.FIELDS[kind]) if (fields[k] !== undefined && (!last || last[k] !== fields[k])) out[k] = fields[k];
    return out;
  }

  async function contactOf(adapter, ctx, r, link, last, keep, remote) {
    const f = r.fields;
    if (link) {
      remote.set(r.key, link.remoteId);
      const changed = changedOf('contact', f, last);
      if (!Object.keys(changed).length) return false;
      await adapter.updateContact(ctx, link.remoteId, changed);
      keep(link.remoteId, Object.assign({}, last, changed), link.assoc);
      return true;
    }
    let found = await adapter.findContact(ctx, f.email);
    if (!found) {
      try {
        const made = await adapter.createContact(ctx, changedOf('contact', f, null));
        keep(made.id, changedOf('contact', f, null), []);
        remote.set(r.key, made.id);
        return true;
      } catch (e) {
        const x = adapter.errorOf(e);
        if (typeof x.exists !== 'string') throw e;
        // It appeared meanwhile: read it again for its fields; if the read still misses it, link it and fill nothing.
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
    if (Object.keys(fill).length) await adapter.updateContact(ctx, found.id, fill);
    keep(found.id, changedOf('contact', f, null), []);
    remote.set(r.key, found.id);
    return true;
  }

  async function dealOf(adapter, ctx, r, link, last, keep, remote) {
    const f = r.fields;
    let remoteId = link ? link.remoteId : '';
    let sent = link ? last || {} : {};
    let assoc = link && Array.isArray(link.assoc) ? link.assoc.slice() : [];
    let wrote = false;
    const changed = changedOf('deal', f, link ? last : null);
    if (!link || Object.keys(changed).length) {
      const d = await adapter.upsertDeal(ctx, f.portal_ref, changed);
      if (d.id !== remoteId) assoc = [];
      remoteId = d.id;
      sent = Object.assign({}, sent, changed);
      keep(remoteId, sent, assoc);
      wrote = true;
    }
    const want = [];
    for (const k of r.contacts) {
      const c = remote.get(k);
      if (c && !assoc.includes(c) && !want.includes(c)) want.push(c);
    }
    if (want.length) {
      await adapter.associate(ctx, remoteId, want);
      assoc = assoc.concat(want);
      keep(remoteId, sent, assoc);
      wrote = true;
    }
    return wrote;
  }

  async function reconcile(workspace) {
    const rec = recordOf(workspace);
    const s = rec && isObject(rec.settings) ? rec.settings : null;
    if (!connected(rec) || !s || s.on !== true) return { sent: 0, failed: 0, skipped: 'off' };
    const adapter = adapterFor(rec);
    const ctx = ctxOf(workspace, rec);
    const account = String((isObject(rec.account) && rec.account.id) || '');
    const stored = workspaces ? workspaces.get(workspace) : null;
    const ws = stored && isObject(stored.ws) ? stored.ws : {};
    const desired = crmMap.records(ws, invitations(workspace) || [], s, (e) => offeringOff(workspace, e), (i, o) => crmMap.refOf(workspace, i, o, sha256hex));
    const out = { sent: 0, failed: 0, skipped: 0 };
    const remote = new Map(); // contact record key → the CRM's contact id, for this run's associations
    for (const r of desired) {
      const id = linkId(workspace, r.key);
      const had = store.get('crmlinks', id);
      const link = had && had.account === account && had.remoteId ? had : null; // another account's link starts fresh
      const last = link ? vault.open(link.sent, `crmlinks:${id}:sent`) : null;
      const keep = (remoteId, sent, assoc) =>
        store.put('crmlinks', { id, workspace, key: r.key, kind: r.kind, account, remoteId, removed: false, sent: vault.seal(sent, `crmlinks:${id}:sent`), assoc: assoc || [], at: iso() });
      try {
        const wrote = r.kind === 'contact' ? await contactOf(adapter, ctx, r, link, last, keep, remote) : await dealOf(adapter, ctx, r, link, last, keep, remote);
        out[wrote ? 'sent' : 'skipped'] += 1;
      } catch {
        out.failed += 1; // 17-03 adds the retry, the stop and the sync log
      }
    }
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

  return { handle, view, run, stop: () => {} };
}
