// The Owner's way out (plan 15-20, SE-05, SE-11; 15-RESEARCH 4.2, 5.4): all of the firm's data in one download, and
// closing the portal with 30 days to change one's mind; after that the firm's data is deleted from this server, except
// the platform's own records of what was bought and filed (billing, entitlements, ledger, payments, filings).
//
//   createClosing({ store, vault, workspaces, signin, audit, now, env }) → {
//     handle(req, res, url, auth)   the three routes below (after lib/roles.mjs's guard: 'account' on each)
//     check(auth, method, path)     → null | { status: 403, error, code: 'closed', deleteOn }
//     purge(nowMs)                  deletes every closed workspace past its deleteOn; → the ids deleted
//   }
//
//   GET  /v1/workspace/export → a download '<firm short name> data <YYYY-MM-DD>.json' of
//        { firm, exportedAt, version, ws (opened, whole, the Owner's view), files: [{ id, name, type, size, sha256, base64 }] }
//        a fresh sign-in; over EXPORT_MAX_MB (default 200) → 413; logged 'Firm data exported'
//   POST /v1/workspace/close { confirm } → { closedAt, deleteOn }   confirm is the firm's name; a fresh sign-in; the
//        workspace record gains closing { at, by, deleteOn: at + 30 days }; every session of every other person of the
//        firm ends; logged 'Portal closed'
//   POST /v1/workspace/reopen → { ok }   before deleteOn; closing removed; logged 'Portal reopened'
//
// check(): a team or investor caller of a closed workspace is refused with the closed sentence, unless the caller is the
// Owner asking for GET /v1/auth/me, GET /v1/workspace/export or POST /v1/workspace/reopen.
import { createHash } from 'node:crypto';
import { readRaw, parseJson, send } from './http.mjs';
import { mask, versionKey, fileKey } from './workspace.mjs';

export const DAYS = 30;
const DAY = 24 * 60 * 60 * 1000;
/** Kept when a closed portal is deleted: the platform's own records of what was bought and filed. */
export const KEPT = Object.freeze(['billing', 'entitlements', 'ledger', 'payments', 'filings', 'filingIssuers']);

export const SAY = Object.freeze({
  confirm: 'Type the firm’s name to confirm.',
  closed: (date) => `This portal is closed. The Owner can reopen it until ${date}.`,
  deleted: 'This portal has been deleted.',
  big: 'The firm’s data is larger than one download allows. Contact support.',
  fresh: 'Enter your password again to do this.', // lib/auth.mjs's sentence
  person: 'This needs a person signed in.', // lib/roles.mjs's sentence
  body: 'The request body must be a JSON object'
});

const iso = (ms) => new Date(ms).toISOString();
const sha = (b) => createHash('sha256').update(b).digest('hex');
const isObject = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const fail = (status, error, extra = {}) => Object.assign(new Error(error), { status, body: Object.assign({ error }, extra) });
/** 2027-01-06T… → January 6, 2027 (UTC, as lib/roles.mjs plainDay). */
export const plainDate = (t) => new Date(t).toLocaleDateString('en-US', { timeZone: 'UTC', year: 'numeric', month: 'long', day: 'numeric' });
const asciiName = (s) => String(s || 'firm').replace(/[^\w.() -]+/g, '_').slice(0, 120) || 'firm';

/** The routes the Owner of a closed portal may still call. */
const OWNER_OPEN = Object.freeze(['GET /v1/auth/me', 'GET /v1/workspace/export', 'POST /v1/workspace/reopen']);

export function createClosing({ store, vault, workspaces, signin, audit = null, now = () => Date.now(), env = {} } = {}) {
  if (!store || !vault || !workspaces || !signin) throw new Error('createClosing needs a store, a vault, the workspaces and the sign-in');
  const EXPORT_MAX = Math.max(1, Number(env.EXPORT_MAX_MB) || 200) * 1024 * 1024;

  const recordOf = (id) => store.get('workspaces', id);
  const closingOf = (id) => {
    const rec = recordOf(id);
    return rec && isObject(rec.closing) && rec.closing.deleteOn ? rec.closing : null;
  };
  const workspaceOfCaller = (auth) => (auth && auth.person ? auth.person.workspace : auth && auth.account ? auth.account.workspace : auth && auth.workspace) || '';
  const isOwner = (auth) => !!auth && auth.via === 'session' && auth.person && auth.person.role === 'owner';
  const personOf = (auth) => ({ id: auth.person.id, name: signin.people.open(auth.person).name });

  /** The firm's name as the console shows it: the stored workspace's tenant name, else the name given at sign-up. */
  function firmOf(id) {
    let t = null;
    try {
      const got = workspaces.get(id);
      t = got && isObject(got.ws.tenant) ? got.ws.tenant : null;
    } catch {
      t = null;
    }
    const rec = recordOf(id) || {};
    const name = String((t && t.name) || rec.name || '').trim();
    const shortName = String((t && t.shortName) || name).trim();
    return { name, shortName };
  }

  function check(auth, method = '', path = '') {
    const id = workspaceOfCaller(auth);
    const c = id ? closingOf(id) : null;
    if (!c) return null;
    if (isOwner(auth) && OWNER_OPEN.includes(`${method} ${path}`)) return null;
    return { status: 403, error: SAY.closed(plainDate(c.deleteOn)), code: 'closed', deleteOn: c.deleteOn };
  }

  async function bodyOf(req) {
    const b = parseJson(await readRaw(req, 64 * 1024));
    if (!isObject(b)) throw fail(400, SAY.body);
    return b;
  }
  const needFresh = (auth) => {
    if (!signin.fresh(auth.session)) throw fail(401, SAY.fresh, { code: 'fresh' });
  };
  const gone = (c) => !!c && now() >= Date.parse(c.deleteOn);

  async function close(req, res, id, auth) {
    const b = await bodyOf(req);
    needFresh(auth);
    const cur = closingOf(id);
    if (cur) return send(res, gone(cur) ? 404 : 200, gone(cur) ? { error: SAY.deleted } : { closedAt: cur.at, deleteOn: cur.deleteOn });
    const confirm = typeof b.confirm === 'string' ? b.confirm.trim() : '';
    const { name } = firmOf(id);
    if (!name || confirm !== name) return send(res, 400, { error: SAY.confirm });
    const t = now();
    const closing = { at: iso(t), by: auth.person.id, deleteOn: iso(t + DAYS * DAY) };
    store.put('workspaces', { id, closing });
    for (const s of store.list('sessions')) if (s.workspace === id && s.personId !== auth.person.id) signin.sessions.end(s.id);
    if (audit) audit.append({ workspace: id, person: personOf(auth), action: 'Portal closed', detail: closing.deleteOn });
    return send(res, 200, { closedAt: closing.at, deleteOn: closing.deleteOn });
  }

  async function reopen(req, res, id, auth) {
    const cur = closingOf(id);
    if (!cur) return send(res, 200, { ok: true });
    if (gone(cur)) return send(res, 404, { error: SAY.deleted });
    store.put('workspaces', { id, closing: null });
    if (audit) audit.append({ workspace: id, person: personOf(auth), action: 'Portal reopened' });
    return send(res, 200, { ok: true });
  }

  /** The team as the Owner reads it in the workspace. */
  function team(id) {
    return signin.people
      .list(id)
      .filter((p) => p.kind === 'team')
      .map((p) => {
        const o = signin.people.open(p);
        return { id: p.id, name: o.name, email: o.email, role: p.role, status: p.status, owner: p.role === 'owner', endsOn: p.role === 'accountant' ? p.endsOn || '' : '' };
      });
  }

  function exportData(req, res, id, auth) {
    needFresh(auth);
    const c = closingOf(id);
    if (gone(c)) return send(res, 404, { error: SAY.deleted });
    const rec = recordOf(id) || {};
    const entries = isObject(rec.files) ? Object.values(rec.files).filter(isObject) : [];
    if (entries.reduce((n, f) => n + (Number(f.size) || 0), 0) > EXPORT_MAX) return send(res, 413, { error: SAY.big });
    const got = workspaces.get(id);
    const ws = got ? mask(got.ws, auth.role) : {};
    ws.team = team(id);
    const files = [];
    for (const f of entries) {
      const k = fileKey(id, f.id);
      const buf = store.getBlob(k);
      if (!buf) continue;
      const bytes = vault.openBytes(buf, k);
      const meta = vault.open(f.meta, `workspaces:${id}:file:${f.id}`) || {};
      files.push({ id: f.id, name: String(meta.name || ''), type: String(meta.type || ''), size: bytes.length, sha256: sha(bytes), base64: bytes.toString('base64') });
    }
    const t = now();
    const { name, shortName } = firmOf(id);
    const out = Buffer.from(JSON.stringify({ firm: name, exportedAt: iso(t), version: got ? got.version : 0, ws, files }), 'utf8');
    if (out.length > EXPORT_MAX) return send(res, 413, { error: SAY.big });
    if (audit) audit.append({ workspace: id, person: personOf(auth), action: 'Firm data exported', detail: `${files.length} files` });
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Length': out.length,
      'Content-Disposition': `attachment; filename="${asciiName(`${shortName || name || id} data ${iso(t).slice(0, 10)}`)}.json"`,
      'Content-Security-Policy': "default-src 'none'; sandbox",
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store'
    });
    return res.end(out);
  }

  /* --- deletion after the 30 days --- */
  /** Blob keys a record of the firm names: invitations' blobs and submissions, a tax document's, messages' attachments, the data room's files. */
  function blobsOf(kind, r) {
    const out = [];
    if (typeof r.blob === 'string') out.push(r.blob);
    for (const k of ['blobs', 'submissionBlobs']) if (Array.isArray(r[k])) out.push(...r[k].filter((x) => typeof x === 'string'));
    if (kind === 'inbox' && Array.isArray(r.attachments)) for (const a of r.attachments) if (a && typeof a.id === 'string') out.push(`ixa-${a.id.replace(/^ixa_/, '')}`);
    if (kind === 'rooms') {
      const short = String(r.id).slice(3);
      if (r.type === 'doc') out.push(`rmd-${short}`);
      if (r.type === 'nda') out.push(`rmn-${short}`);
      if (r.type === 'event') out.push(`rma-${short}-s`, `rma-${short}-c`);
    }
    return out;
  }
  /** Every record and blob of one workspace, except the KEPT collections; one event with no personal data. */
  function remove(id) {
    const rec = recordOf(id) || { id };
    const data = store.data();
    const blobs = new Set();
    for (const n of Array.isArray(rec.versions) ? rec.versions : []) blobs.add(versionKey(id, n));
    if (Number.isInteger(rec.version) && rec.version > 0) blobs.add(versionKey(id, rec.version));
    for (const fid of isObject(rec.files) ? Object.keys(rec.files) : []) blobs.add(fileKey(id, fid));
    const people = new Set(store.list('people').filter((p) => p.workspace === id).map((p) => p.id));
    // A prospect's stamped copy of a data room document: one blob per prospect and document of the firm's rooms.
    const roomRecs = isObject(data.rooms) ? Object.values(data.rooms).filter((r) => isObject(r) && r.workspace === id) : [];
    for (const p of roomRecs.filter((r) => r.type === 'prospect'))
      for (const d of roomRecs.filter((r) => r.type === 'doc' && r.roomId === p.roomId)) blobs.add(`rms-${String(p.id).slice(3)}-${String(d.id).slice(3)}`);
    if (audit) audit.removeWorkspace(id);
    for (const kind of Object.keys(data)) {
      const coll = data[kind];
      if (KEPT.includes(kind) || !isObject(coll)) continue;
      for (const [k, r] of Object.entries(coll)) {
        if (!isObject(r)) continue;
        const mine = r.workspace === id || (kind === 'sessions' && people.has(r.personId)) || (['workspaces', 'auditheads', 'senders', 'crm'].includes(kind) && k === id);
        if (!mine) continue;
        for (const b of blobsOf(kind, r)) blobs.add(b);
        store.remove(kind, k);
      }
    }
    for (const b of blobs) store.removeBlob(b);
    store.event({ type: 'portal_deleted', workspace: id });
  }

  let lastPurge = 0;
  /** Deletes every closed workspace past its deleteOn; the ids deleted. */
  function purge(nowMs = now()) {
    lastPurge = nowMs;
    const out = [];
    for (const rec of store.list('workspaces')) {
      const c = rec && isObject(rec.closing) ? rec.closing : null;
      if (!c || !(nowMs >= Date.parse(c.deleteOn))) continue;
      remove(rec.id);
      out.push(rec.id);
    }
    return out;
  }
  // On the invitations' purge cadence (lib/invitations.mjs): once an hour.
  const timer = setInterval(() => {
    try {
      purge();
    } catch (e) {
      store.event({ type: 'purge_failed', error: String(e.message).slice(0, 200) });
    }
  }, 3600e3);
  if (timer.unref) timer.unref();

  async function handle(req, res, url, auth) {
    if (!auth || auth.via !== 'session') throw Object.assign(fail(403, SAY.person, { code: 'person' }), { refused: 'person' });
    const id = auth.person.workspace;
    const path = url.pathname;
    if (path === '/v1/workspace/export') return req.method === 'GET' ? exportData(req, res, id, auth) : send(res, 405, { error: 'Use GET' });
    if (path === '/v1/workspace/close') return req.method === 'POST' ? close(req, res, id, auth) : send(res, 405, { error: 'Use POST' });
    if (path === '/v1/workspace/reopen') return req.method === 'POST' ? reopen(req, res, id, auth) : send(res, 405, { error: 'Use POST' });
    return send(res, 404, { error: 'Not found' });
  }

  return { handle, check, purge, firmOf, stop: () => clearInterval(timer), lastPurge: () => lastPurge };
}
