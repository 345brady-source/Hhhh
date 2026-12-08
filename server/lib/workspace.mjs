// The firm's workspace held on the server (plan 15-06, SE-07, SE-08, SE-11; C-04, C-10, W-03, W-12, W-14, Pitfall 5):
// in server mode the workspace the console works on (investors with their bank accounts, offerings, runs, notices, the
// change log) is stored here only, sealed with the vault, one blob per version, the last 10 kept, and every save is
// checked section by section against the person's role.
//
//   createWorkspaces({ env, store, vault, now, audit, signin }) → {
//     handle(req, res, url, auth)   /v1/workspace and /v1/workspace/files/:id (after lib/roles.mjs's guard; people only)
//     get(id)                        → { ws, version } | null   (the stored workspace, opened, nothing masked; for 15-15)
//     put(id, ws, version, person)   → { version }              (a save with no role check, for 15-15's own rules: the
//                                                                version check and the taxpayer rule still apply)
//   }
//   SECTIONS, mask(ws, role)          (exported for the checks and for later plans)
//
// Storage: the workspace record of lib/auth.mjs (collection 'workspaces') gains version (0 = nothing stored), versions
// [n...] (newest last, at most 10) and files { [fileId]: { id, size, sha256, meta } } (meta = the file's name and type,
// sealed with `workspaces:<id>:file:<fileId>`). Version n is the blob `wsv-<id>-<n>`, a file the blob
// `wsf-<id>-<sha256(fileId), 40 hex>` (store.mjs's blob keys allow no '.'), each sealed with vault.sealBytes(bytes, the
// blob key) (15-03's rule: a sealed blob's additional data is its own key); a version past the ten is removed.
//
//   GET  /v1/workspace → { version, ws }; 404 code 'empty' when nothing is stored. ws is mask(stored, role) with team
//        replaced by the server's own people.
//   PUT  /v1/workspace { version, ws } → { version }   (body at most 32 MB)
//        409 code 'version' when version is not the stored one; 400 code 'tin' when an investor holds a full taxpayer
//        number; then, for each top-level key whose JSON differs from the stored one (a missing key is a change), its
//        SECTIONS line: 403 REFUSALS[permission] code 'section' (the key is named in the change log, never in the
//        answer); 403 code 'grow' when a grow rule fails; 401 code 'fresh' when a pay change comes without a sign-in in
//        the last 10 minutes. A role that may change nothing (no 'operate') is answered REFUSALS.operate for any change.
//        Masked and removed values a read gave the role are put back from the stored workspace first, so a role saving
//        what it read keeps what it could not see. A save that changes nothing stores nothing and answers the version.
//        On success: the version is sealed and stored; the change log gets 'Workspace saved' (the changed section names)
//        and one 'Bank account changed' per investor whose payment changed (the investor id only, never the numbers).
//   GET    /v1/workspace/files/:id → the bytes (view; a signed tax form or an identity or verification document needs
//          personal; unknown → 404)
//   PUT    /v1/workspace/files/:id { name, type, base64 } → { id, size, sha256 }  (operate; over 25 MB → 413)
//   DELETE /v1/workspace/files/:id → { ok: true }  (operate)
//   POST   /v1/workspace/bank/confirm { investorId } → { version }  (plan 15-15, D-04: 'pay' by its ROUTES line and a
//          fresh sign-in; an account the investor changed, or an import's, becomes 'new' with at and by the person's id)
//
// Plan 15-15 adds the signed-in investor's own part (assets/js/investor-view.js) and the D-04 hold:
//   investor(req, res, url, g)   g = lib/roles.mjs guardInvestor(req, path): GET /v1/workspace → { version, ws: the part };
//                                PUT /v1/workspace { version, ws } → { version } (every difference one INVESTOR_WRITES
//                                line's, else 403 code 'investor'; 401 code 'fresh' for a payment change without a sign-in
//                                in the last 10 minutes); GET /v1/workspace/files/:id → a file of a document in the part
//   brand(req, res, url)         GET /v1/workspace/brand?workspace=<id> → the firm's name, colours, logo, sign-in words and
//                                support (no sign-in; limited per address like sign-in)
//
// Plan 19-04 adds the sponsor's pictures (BR-07, BR-09, BR-19, BR-25; owner Q8): picture files are files of the store
// above with the id 'pic-' + the first 16 hex of their sha256. A pic- PUT needs 'configure' and JPEG or PNG bytes (magic
// numbers) with no camera or location data (no APP1 Exif segment; no eXIf, tEXt, iTXt or zTXt chunk), at most 8 MB, while
// the firm's pic- files total at most 100 MB (413 code 'storage-full' with used, in bytes).
//   GET /v1/workspace/pictures/:id    inline, image/jpeg or image/png, nosniff, default-src 'none', private immutable
//                                     cache, ETag the id: a person with 'view' (any pic- file of the firm); an investor of
//                                     the firm only a picture tenant.pictures lists (as id or small); else 404
//   brandPicture(req, res, url)       GET /v1/workspace/brand/picture?workspace=<id> (no sign-in, limited as brand): only
//                                     tenant.signin.picture, else the first picture of the first hero block of the
//                                     published home page, else (no home page published) tenant.home.hero; the
//                                     reserved id 'hero' is tenant.home.hero's JPEG or PNG data URL; public for an hour
//   pictureBytes(id, picId)           → { bytes, type } | null (for the mail server, 19-10)
//   A team save: an account leaving 'unconfirmed' gets the server's at and by and 'Bank account confirmed'; an import's
//   new account (the stored investor had none, the same save imports its invitation) needs 'operate' only and is stored
//   'unconfirmed' by 'import'; a changed bank account is told to the investor at the address stored before the save.
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { readRaw, parseJson, send } from './http.mjs';
import { REFUSALS, SAY as GUARD_SAY, allows, WORKSPACE_FILE, WORKSPACE_PICTURE } from './roles.mjs';
import { validateTenantPages } from './pages-schema.mjs';

const VIEW = createRequire(import.meta.url)('../../assets/js/investor-view.js'); // the investor's part (plan 15-15)

export const KEEP = 10;
const BODY = 32 * 1024 * 1024;
const FILE_MAX = 25 * 1024 * 1024;
const FILE_BODY = Math.ceil(FILE_MAX / 3) * 4 + 64 * 1024; // the base64 of 25 MB and the JSON around it
const FILE_PATH = new RegExp(WORKSPACE_FILE);
const B64 = /^[A-Za-z0-9+/]*={0,2}$/;
const TYPE = /^[\w.+-]{1,60}\/[\w.+-]{1,60}$/;
const PICTURE_PATH = new RegExp(WORKSPACE_PICTURE);
const PIC_ID = /^pic-[0-9a-f]{16}$/;
const PIC_MAX = 8 * 1024 * 1024; // a stored picture (the browser re-encodes far below this; 19-04 planner's choice)
const PIC_TOTAL = 100 * 1024 * 1024; // a firm's pictures (19-UI-SPEC 10.2)
const PIC_CACHE = 'private, max-age=31536000, immutable';
const PIC_PUBLIC = 'public, max-age=3600';

const SAY = Object.freeze({
  version: 'Someone else saved changes. Reload to see them.',
  tin: 'A full taxpayer number cannot be saved in the workspace.',
  grow: 'The change log can only grow.',
  big: 'This file is over 25 MB.',
  fresh: 'Enter your password again to do this.', // lib/auth.mjs's sentence
  body: 'The request body must be a JSON object',
  fields: 'Fill in every field.',
  investor: 'This change cannot be made from your portal.',
  state: 'This bank account is not waiting for a confirmation.',
  picture: 'This file is not a picture the portal can use. Choose a JPG, PNG, WebP or HEIC file.', // 19-UI-SPEC 14
  page: (field) => `This page could not be saved: ${field} is not valid. Undo the last change and try again.`, // 19-UI-SPEC 14 (plan 19-07)
  full: (used) => `Your pictures use ${Math.round((used / (1024 * 1024)) * 10) / 10} MB of 100 MB. Remove pictures you no longer use to add more.` // 19-UI-SPEC 14
});

/* --- the section table --- */

/** A document that shows who an investor is: never read by a role without 'personal'. */
const identityDoc = (d) => !!d && typeof d === 'object' && /^(identity|verification)$/i.test(String(d.cat || d.category || ''));
const PERSONAL_FIELDS = Object.freeze(['email', 'phone', 'address', 'contact']);
const ACH_NUMBERS = Object.freeze(['ach.odfiRouting', 'ach.destinationRouting', 'ach.immediateOrigin', 'ach.companyId', 'ach.offset.routing', 'ach.offset.account']);
const BANK_NUMBERS = Object.freeze(['payment.bank.routing', 'payment.bank.account']);
/** The payment assets/js/invitations.js gives every new investor: no bank account, nothing to release. */
const EMPTY_PAYMENT = JSON.stringify({ method: 'check', bank: null });

/**
 * One line per top-level key of the workspace; a later plan adds lines only (phase 14's 14-08: inbox and rooms). A line:
 *   write   the permission a change needs; 'server' = ignored on save and filled by the server on read; 'never'
 *   read    optional: a permission needed to receive the section at all, or { personalFields, personalItems } removed
 *           for a role without 'personal' (fields of each item; items for which the function answers true)
 *   grow    optional: true = the stored array must be a prefix of the new one; or (stored, next) → '' | a refusal sentence
 *   fields  optional (an object section): { key: permission } for sub-keys with their own permission
 *   each    optional (an array section of items with ids): { key: permission } for each item's sub-keys
 *   masked  optional: paths (in an object section, or in each item of an array section) shown as '****' and the last four
 *           digits to a role without 'pay'
 * A key with no line is refused for every role (REFUSALS.never); 'invite' (the console's own server link) never has one.
 * A change needing 'pay' also needs a sign-in in the last 10 minutes (C-10).
 */
export const SECTIONS = Object.freeze({
  tenant: Object.freeze({ write: 'configure', fields: Object.freeze({ ach: 'pay' }), masked: ACH_NUMBERS }),
  offerings: Object.freeze({ write: 'configure', masked: Object.freeze(['achOverride.companyId']) }),
  integrations: Object.freeze({ write: 'configure' }),
  invitationRules: Object.freeze({ write: 'configure' }),
  amlProgram: Object.freeze({ write: 'configure' }),
  esignTemplates: Object.freeze({ write: 'configure' }),
  setup: Object.freeze({ write: 'configure' }),
  investors: Object.freeze({ write: 'operate', each: Object.freeze({ payment: 'pay' }), masked: BANK_NUMBERS, read: Object.freeze({ personalFields: PERSONAL_FIELDS }) }),
  runs: Object.freeze({ write: 'operate' }),
  calls: Object.freeze({ write: 'operate' }),
  requests: Object.freeze({ write: 'operate' }),
  notices: Object.freeze({ write: 'operate', each: Object.freeze({ picture: 'configure', pictureAlt: 'configure' }) }), // plan 19-47: an update's picture (post-picture)
  docs: Object.freeze({ write: 'operate', read: Object.freeze({ personalItems: identityDoc }) }),
  envelopes: Object.freeze({ write: 'operate' }),
  taxdocs: Object.freeze({ write: 'operate' }),
  taxDeposits: Object.freeze({ write: 'operate' }),
  books: Object.freeze({ write: 'operate' }),
  reports: Object.freeze({ write: 'operate' }),
  notifications: Object.freeze({ write: 'operate' }),
  invitations: Object.freeze({ write: 'operate' }),
  filings: Object.freeze({ write: 'operate' }),
  coSignInCancel: Object.freeze({ write: 'operate' }),
  coSignInRetired: Object.freeze({ write: 'operate' }),
  coServerRetired: Object.freeze({ write: 'operate' }),
  achLog: Object.freeze({ write: 'pay' }),
  mailLog: Object.freeze({ write: 'operate' }),
  v: Object.freeze({ write: 'operate' }),
  opsV: Object.freeze({ write: 'operate' }),
  audit: Object.freeze({ write: 'operate', grow: true }),
  inbox: Object.freeze({ write: 'operate', read: 'personal', grow: (stored, next) => inboxGrows(stored, next) }), // portal messages (plan 14-08)
  rooms: Object.freeze({ write: 'operate', read: 'personal', grow: (stored, next) => roomsGrow(stored, next) }), // the data room (plan 14-08)
  team: Object.freeze({ write: 'server' })
});
/* --- portal messages and the data room only grow (plan 14-08): an earlier message or room event is never dropped or changed --- */
const RECORDS = 'Messages and data room records cannot be changed or removed.';
const listOf = (x) => (Array.isArray(x) ? x : []);
/** True when every entry of was is, in order, the same entry at the start of next (keys in `aside` not compared). */
function prefixOf(was, next, aside = []) {
  const plain = (e) => (e && typeof e === 'object' && !Array.isArray(e) ? omit(e, aside) : e);
  return Array.isArray(next) && next.length >= was.length && was.every((e, n) => same(plain(e), plain(next[n])));
}
/** The stored inbox.messages must be a prefix of the new one; a message's readAt and notice may be set later. */
function inboxGrows(stored, next) {
  const was = listOf(stored && stored.messages);
  if (!was.length) return '';
  return isObject(next) && prefixOf(was, next.messages, ['readAt', 'notice']) ? '' : RECORDS;
}
/** Every stored room is still there (by id), and its events are a prefix of the new room's. */
function roomsGrow(stored, next) {
  const was = listOf(stored);
  if (!was.length) return '';
  const now = new Map(listOf(next).filter(isObject).map((r) => [r.id, r]));
  for (const r of was.filter(isObject)) {
    const n = now.get(r.id);
    if (!n || !prefixOf(listOf(r.events), n.events)) return RECORDS;
  }
  return '';
}
const FRESH = new Set(['pay']);
const lineOf = (key) => (Object.prototype.hasOwnProperty.call(SECTIONS, key) ? SECTIONS[key] : null);

/* --- small helpers --- */

const iso = (ms) => new Date(ms).toISOString();
const sha = (s) => createHash('sha256').update(s).digest('hex');
const isObject = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const clone = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
const same = (a, b) => JSON.stringify(a === undefined ? null : a) === JSON.stringify(b === undefined ? null : b);
const fail = (status, error, extra = {}) => Object.assign(new Error(error), { status, body: Object.assign({ error }, extra) });
const refuse = (status, error, code, refused) => Object.assign(fail(status, error, { code }), { refused });
const has = (o, k) => isObject(o) && Object.prototype.hasOwnProperty.call(o, k);

function getPath(o, path) {
  let cur = o;
  for (const k of path.split('.')) {
    if (!isObject(cur)) return undefined;
    cur = cur[k];
  }
  return cur;
}
function setPath(o, path, v) {
  const ks = path.split('.');
  let cur = o;
  for (const k of ks.slice(0, -1)) {
    if (!isObject(cur[k])) return;
    cur = cur[k];
  }
  cur[ks[ks.length - 1]] = v;
}
const shown = (v) => v !== undefined && v !== null && v !== '';
/** A number as a role without pay reads it: '****' and the last four characters. */
export const maskValue = (v) => `****${String(v).replace(/\s+/g, '').slice(-4)}`;
const itemsOf = (line, sec) => (Array.isArray(sec) ? sec.filter(isObject) : isObject(sec) ? [sec] : []);
const idOf = (it, n) => (it && (typeof it.id === 'string' || typeof it.id === 'number') ? `id:${it.id}` : `#${n}`);
/** [next item, stored item] for the items of a section present in both (an array section pairs its items by id). */
function pairs(line, next, stored) {
  if (!Array.isArray(next) && !Array.isArray(stored)) return isObject(next) && isObject(stored) ? [[next, stored]] : [];
  if (!Array.isArray(next) || !Array.isArray(stored)) return [];
  const byId = new Map(stored.map((s, n) => [idOf(s, n), s]));
  return next.map((x, n) => [x, byId.get(idOf(x, n))]).filter(([x, s]) => isObject(x) && isObject(s));
}
const omit = (o, keys) => {
  if (!isObject(o)) return o;
  const c = Object.assign({}, o);
  for (const k of keys) delete c[k];
  return c;
};

/* --- what a role reads, and the inverse on a save --- */

/** The workspace as the role reads it: bank numbers masked without pay; contact details and identity documents removed without personal; a section whose read permission the role lacks removed. A copy. */
export function mask(ws, role) {
  const out = clone(ws) || {};
  const can = (p) => allows(role, p);
  for (const key of Object.keys(out)) {
    const line = lineOf(key);
    if (!line) continue;
    if (typeof line.read === 'string' && !can(line.read)) {
      delete out[key];
      continue;
    }
    if (line.masked && !can('pay')) for (const it of itemsOf(line, out[key])) for (const p of line.masked) if (shown(getPath(it, p))) setPath(it, p, maskValue(getPath(it, p)));
    if (isObject(line.read) && !can('personal')) {
      if (line.read.personalFields) for (const it of itemsOf(line, out[key])) for (const f of line.read.personalFields) delete it[f];
      if (line.read.personalItems && Array.isArray(out[key])) out[key] = out[key].filter((x) => !line.read.personalItems(x));
    }
  }
  return out;
}

/** The save the role meant: what its read masked or removed put back from the stored workspace; server sections dropped. */
function restore(next, stored, role) {
  const can = (p) => allows(role, p);
  for (const key of Object.keys(SECTIONS)) {
    const line = SECTIONS[key];
    if (line.write === 'server') {
      delete next[key];
      continue;
    }
    if (typeof line.read === 'string' && !can(line.read)) {
      if (has(stored, key)) next[key] = clone(stored[key]);
      else delete next[key];
      continue;
    }
    if (!has(next, key) || !has(stored, key)) continue;
    if (line.masked) {
      for (const [n, s] of pairs(line, next[key], stored[key]))
        for (const p of line.masked) {
          const v = getPath(n, p);
          const was = getPath(s, p);
          if (typeof v === 'string' && v.startsWith('****') && shown(was) && v === maskValue(was)) setPath(n, p, clone(was)); // Pitfall 5
        }
    }
    if (isObject(line.read) && !can('personal')) {
      if (line.read.personalFields) for (const [n, s] of pairs(line, next[key], stored[key])) for (const f of line.read.personalFields) if (!has(n, f) && has(s, f)) n[f] = clone(s[f]);
      if (line.read.personalItems && Array.isArray(next[key]) && Array.isArray(stored[key])) {
        const ids = new Set(next[key].map(idOf));
        stored[key].forEach((s, n) => {
          if (line.read.personalItems(s) && !ids.has(idOf(s, n))) next[key].splice(Math.min(n, next[key].length), 0, clone(s));
        });
      }
    }
  }
  return next;
}

/* --- the taxpayer rule (SE-11) --- */

const TIN_KEY = /^(tin|ftin|ssn|ein|itin|usTin|w8UsTin|ownerTin|e8UsTin|e8Owner\d{1,2}Tin)$/;
/** True when an investor holds a field named like a taxpayer number with more than four digits (at any depth). */
function fullTin(v, depth = 0) {
  if (depth > 40 || !v || typeof v !== 'object') return false;
  for (const [k, x] of Object.entries(v)) {
    if (TIN_KEY.test(k) && (typeof x === 'string' || typeof x === 'number') && String(x).replace(/\D/g, '').length > 4) return true;
    if (x && typeof x === 'object' && fullTin(x, depth + 1)) return true;
  }
  return false;
}
const tinIn = (ws) => Array.isArray(ws.investors) && ws.investors.some((i) => fullTin(i));

/* --- the change rules --- */

function growProblem(line, stored, next) {
  if (typeof line.grow === 'function') return line.grow(stored, next) || '';
  if (line.grow !== true || stored === undefined) return '';
  if (!Array.isArray(next)) return SAY.grow;
  const was = Array.isArray(stored) ? stored : [];
  return next.length >= was.length && was.every((e, n) => same(e, next[n])) ? '' : SAY.grow;
}

/**
 * What a save changes and what that needs: { changed: [keys], banks: [investor ids], needs: [{ key, permission }] }.
 * The needs of one key: its write permission for a change outside its own sub-keys, and each changed sub-key's own.
 */
function changesOf(stored, next) {
  const keys = Array.from(new Set(Object.keys(stored).concat(Object.keys(next)))).filter((k) => !(lineOf(k) && lineOf(k).write === 'server'));
  const changed = [];
  const banks = [];
  const needs = [];
  for (const key of keys) {
    if (same(stored[key], next[key])) continue;
    const line = lineOf(key);
    // a known list the stored workspace lacks, sent back empty: no change (the console's readers fill in [] while only reading,
    // e.g. esign.js tpls() for esignTemplates). An unknown key, or a list with anything in it, is a change as before.
    if (stored[key] === undefined && Array.isArray(next[key]) && next[key].length === 0 && line && line.write !== 'never') continue;
    changed.push(key);
    if (!line || line.write === 'never') {
      needs.push({ key, permission: 'never' });
      continue;
    }
    let outside = true;
    if (line.fields && isObject(stored[key]) && isObject(next[key])) {
      const subs = Object.keys(line.fields);
      outside = !same(omit(stored[key], subs), omit(next[key], subs));
      for (const f of subs) if (!same(stored[key][f], next[key][f])) needs.push({ key, permission: line.fields[f] });
    } else if (line.each && Array.isArray(next[key])) {
      const subs = Object.keys(line.each);
      const was = Array.isArray(stored[key]) ? stored[key] : [];
      outside = !Array.isArray(stored[key]) || !same(was.map((x) => omit(x, subs)), next[key].map((x) => omit(x, subs)));
      const byId = new Map(was.map((s, n) => [idOf(s, n), s]));
      next[key].forEach((x, n) => {
        const s = byId.get(idOf(x, n));
        for (const f of subs)
          if (!same(s && isObject(s) ? s[f] : undefined, isObject(x) ? x[f] : undefined)) {
            // a NEW investor with exactly the empty default the console gives every new investor holds no bank data:
            // 'operate' (the investor line's write) covers it. Anything else, or any change to a stored investor, needs 'pay'.
            if (key === 'investors' && f === 'payment' && !s && isObject(x) && JSON.stringify(x.payment) === EMPTY_PAYMENT) continue;
            needs.push({ key, permission: line.each[f], item: isObject(x) && x.id !== undefined ? String(x.id) : '' });
            // logged for an investor already stored; a new investor's account is part of 'Workspace saved' (still needs pay)
            if (key === 'investors' && f === 'payment' && s) banks.push(isObject(x) && x.id !== undefined ? String(x.id) : `#${n}`);
          }
      });
    }
    if (outside) needs.push({ key, permission: line.write });
  }
  return { changed, banks, needs };
}

/* --- bank accounts (plan 15-15, D-04) --- */

const investorsOf = (ws) => (Array.isArray(ws && ws.investors) ? ws.investors.filter(isObject) : []);
const investorIn = (ws, id) => investorsOf(ws).find((i) => String(i.id) === id) || null;
const achBankOf = (inv) => (inv && isObject(inv.payment) && inv.payment.method !== 'wire' && isObject(inv.payment.bank) ? inv.payment.bank : null);
const checkOf = (inv) => {
  const b = achBankOf(inv);
  return b && isObject(b.check) ? b.check : null;
};
const numbersOf = (p) => (isObject(p) ? Object.assign({}, p, isObject(p.bank) ? { bank: omit(p.bank, ['check']) } : {}) : p);
const last4 = (inv) => {
  const b = achBankOf(inv);
  return b ? String(b.account || '').replace(/\D/g, '').slice(-4) : '';
};
/** Investors whose onboarding this save imports (W2): no ACH bank stored, an ACH bank saved, and its invitation's importedAt set by this save. */
function importedBanks(stored, next) {
  const out = new Set();
  const was = Array.isArray(stored.invitations) ? stored.invitations.filter(isObject) : [];
  const now = Array.isArray(next.invitations) ? next.invitations.filter(isObject) : [];
  for (const inv of investorsOf(next)) {
    const id = String(inv.id);
    const s = investorIn(stored, id);
    if (s && isObject(s.payment) && s.payment.bank) continue;
    if (!isObject(inv.payment) || inv.payment.method !== 'ach' || !isObject(inv.payment.bank)) continue;
    const entry = (e) => e.investorId !== undefined && String(e.investorId) === id;
    const before = was.filter(entry);
    if (now.some((e) => entry(e) && e.importedAt && before.some((b) => (b.id === undefined || b.id === e.id) && !b.importedAt))) out.add(id);
  }
  return out;
}

/* --- files --- */

/** A file only a role with 'personal' opens: a signed tax form (a Tax document from a tax envelope, a tax envelope's file, an investor's uploaded tax form) or an identity or verification document. */
function personalFile(ws, fid) {
  const docs = Array.isArray(ws.docs) ? ws.docs.filter(isObject) : [];
  const envs = Array.isArray(ws.envelopes) ? ws.envelopes.filter(isObject) : [];
  const taxEnv = (eid) => {
    const e = envs.find((x) => x.id === eid);
    return !e || e.kind === 'tax';
  };
  if (docs.some((d) => d.id === fid && (identityDoc(d) || (/^tax$/i.test(String(d.cat || '')) && d.envelopeId && taxEnv(d.envelopeId))))) return true;
  if (envs.some((e) => e.kind === 'tax' && [e.docId, e.workDocId, e.signedDocId].includes(fid))) return true;
  const invs = Array.isArray(ws.investors) ? ws.investors.filter(isObject) : [];
  return invs.some((i) => isObject(i.taxCert) && i.taxCert.fileId === fid);
}
const asciiName = (s) => String(s || 'file').replace(/[^\w.() -]+/g, '_').slice(0, 120) || 'file';

/* --- pictures (plan 19-04) --- */

const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
/** 'image/jpeg' or 'image/png' by the bytes' magic numbers, else ''. */
export function pictureType(b) {
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.length >= 8 && b.subarray(0, 8).equals(PNG_SIG)) return 'image/png';
  return '';
}
const EXIF_HEAD = Buffer.from('Exif\0\0', 'latin1');
const PNG_TEXT = new Set(['eXIf', 'tEXt', 'iTXt', 'zTXt']);
/** True when a JPEG holds an APP1 Exif segment (before the scan) or a PNG an eXIf or text chunk. */
export function pictureMeta(b, type) {
  if (type === 'image/jpeg') {
    let i = 2;
    while (i + 4 <= b.length) {
      if (b[i] !== 0xff) return false;
      const m = b[i + 1];
      if (m === 0xff) {
        i += 1;
        continue;
      }
      if (m === 0x01 || (m >= 0xd0 && m <= 0xd8)) {
        i += 2;
        continue;
      }
      if (m === 0xda || m === 0xd9) return false; // the scan: no more header segments
      const len = b.readUInt16BE(i + 2);
      if (m === 0xe1 && b.subarray(i + 4, i + 10).equals(EXIF_HEAD)) return true;
      i += 2 + len;
    }
    return false;
  }
  if (type === 'image/png') {
    let i = 8;
    while (i + 8 <= b.length) {
      const len = b.readUInt32BE(i);
      const t = b.subarray(i + 4, i + 8).toString('latin1');
      if (PNG_TEXT.has(t)) return true;
      if (t === 'IEND') return false;
      i += 12 + len;
    }
  }
  return false;
}
const picIdOf = (bytes) => `pic-${createHash('sha256').update(bytes).digest('hex').slice(0, 16)}`;
/** A picture id as a block or a slot holds it (a string, or a record with an id). */
const picRef = (x) => (typeof x === 'string' ? x : x && typeof x === 'object' && typeof x.id === 'string' ? x.id : '');
/** A JPEG or PNG data URL's bytes and type (tenant.home.hero, the reserved id 'hero'), else null. */
function dataUrlPicture(u) {
  const m = /^data:(image\/(?:jpeg|jpg|png));base64,([A-Za-z0-9+/]*={0,2})$/.exec(typeof u === 'string' ? u : '');
  if (!m) return null;
  const bytes = Buffer.from(m[2], 'base64');
  const type = pictureType(bytes);
  return type ? { bytes, type } : null;
}
/** Picture response headers (19-UI-SPEC 10.2): inline, nosniff, nothing runs, cached by its content id. */
function sendPicture(res, bytes, type, etag, cache) {
  res.writeHead(200, { 'Content-Type': type, 'Content-Length': bytes.length, 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'", 'Cache-Control': cache, ETag: `"${etag}"` });
  return res.end(bytes);
}

/* --- storage --- */

/** The workspace id as it appears in a blob key (store.mjs allows letters, digits, '_' and '-'). */
const blobBase = (id) => (/^[\w-]{1,64}$/.test(id) ? id : `h${sha(id).slice(0, 40)}`);
export const versionKey = (id, n) => `wsv-${blobBase(id)}-${n}`;
export const fileKey = (id, fid) => `wsf-${blobBase(id)}-${sha(String(fid)).slice(0, 40)}`;

export function createWorkspaces({ env = {}, store, vault, now = () => Date.now(), audit = null, signin, onSaved = () => {} } = {}) {
  if (!store || !vault || !signin) throw new Error('createWorkspaces needs a store, a vault and the sign-in');
  const BRAND_MAX = Math.max(1, Math.min(10000, Math.floor(Number(env.AUTH_SIGNIN_PER_15MIN)) || 20)); // as sign-in

  const recordOf = (id) => store.get('workspaces', id) || { id };
  const versionOf = (rec) => (Number.isInteger(rec.version) && rec.version > 0 ? rec.version : 0);

  /** The stored workspace, opened: { ws, version } or null when nothing is stored. */
  function get(id) {
    const rec = recordOf(id);
    const version = versionOf(rec);
    if (!version) return null;
    const k = versionKey(id, version);
    const buf = store.getBlob(k);
    if (!buf) throw Object.assign(new Error('A stored workspace version is missing'), { status: 500 });
    return { ws: JSON.parse(vault.openBytes(buf, k).toString('utf8')), version };
  }

  /** Seal and store the next version; the blobs past the ten are removed. */
  function storeVersion(id, ws, version) {
    const rec = recordOf(id);
    const cur = versionOf(rec);
    if (version !== cur) throw fail(409, SAY.version, { code: 'version' });
    const next = cur + 1;
    const k = versionKey(id, next);
    store.putBlob(k, vault.sealBytes(Buffer.from(JSON.stringify(ws), 'utf8'), k));
    const versions = (Array.isArray(rec.versions) ? rec.versions : []).filter((n) => Number.isInteger(n) && n < next).concat([next]);
    const drop = versions.splice(0, Math.max(0, versions.length - KEEP));
    store.put('workspaces', { id, version: next, versions, savedAt: iso(now()) });
    for (const n of drop) store.removeBlob(versionKey(id, n));
    try {
      onSaved(id); // the CRM's touch (plan 17-03, PD-18): a failure never changes the save's answer
    } catch {
      /* nothing */
    }
    return next;
  }

  /** The server's own people of the workspace, as a read of the workspace shows them (no emails without 'personal'). */
  function people(id, role) {
    return signin.people
      .list(id)
      .filter((p) => p.kind === 'team')
      .map((p) => {
        const o = signin.people.open(p);
        const removed = p.status === 'removed';
        return { id: p.id, name: o.name, email: removed || !allows(role, 'personal') ? '' : o.email, role: p.role, status: removed ? 'removed' : p.status === 'invited' ? 'invited' : 'active', owner: p.role === 'owner', endsOn: p.role === 'accountant' ? p.endsOn || '' : '' };
      });
  }

  function logSaved(id, person, changed, banks) {
    if (!audit || !person) return;
    audit.append({ workspace: id, person, action: 'Workspace saved', detail: changed.join(', ') });
    for (const inv of banks) audit.append({ workspace: id, person, action: 'Bank account changed', record: inv, detail: inv });
  }

  /** The investor's address as stored before a change: the record's email, else the investor's own sign-in address. */
  function addressOf(id, inv) {
    const name = String((inv && (inv.title || inv.contact)) || '');
    const email = inv && typeof inv.email === 'string' && inv.email.trim() ? inv.email.trim() : '';
    if (email) return { email, name, audience: 'investor', workspace: id, investorId: String(inv.id), personId: '' };
    const p = signin.people.list(id).find((x) => x.kind === 'investor' && !x.co && x.status !== 'removed' && x.status !== 'disabled' && String(x.investorId || '') === String(inv && inv.id));
    return p ? { email: signin.people.open(p).email, name, audience: 'investor', workspace: id, investorId: String(inv.id), personId: p.id } : null;
  }
  /** D-04: bankChanged to the investor at the address stored before the save; firm true adds bankChangedFirm to the Owner and every active Admin, each address once. */
  async function bankNotices(id, before, after, firm) {
    const data = { last4: last4(after), investor: { name: String(before.title || before.contact || '') } };
    const to = addressOf(id, before);
    if (to) await signin.notify([to], 'bankChanged', data);
    if (!firm) return;
    const seen = new Set(to ? [to.email.toLowerCase()] : []);
    const admins = signin.firmAdmins(id).filter((p) => {
      const e = String(signin.people.open(p).email || '').toLowerCase();
      if (!e || seen.has(e)) return false;
      seen.add(e);
      return true;
    });
    if (admins.length) await signin.notify(admins, 'bankChangedFirm', data);
  }

  /** For 15-15: a save with no role check (the caller has decided); the version check and the taxpayer rule still apply. */
  function put(id, ws, version, person) {
    if (!isObject(ws)) throw fail(400, SAY.fields);
    const next = clone(ws);
    delete next.team;
    if (tinIn(next)) throw fail(400, SAY.tin, { code: 'tin' });
    const cur = get(id);
    const { changed, banks } = changesOf(cur ? cur.ws : {}, next);
    const v = storeVersion(id, next, version);
    logSaved(id, person, changed, banks);
    return { version: v };
  }

  async function save(req, res, id, auth, person) {
    const b = parseJson(await readRaw(req, BODY));
    if (!isObject(b)) throw fail(400, SAY.body);
    if (!Number.isInteger(b.version) || b.version < 0 || !isObject(b.ws)) throw fail(400, SAY.fields);
    const cur = get(id);
    const stored = cur ? cur.ws : {};
    if (b.version !== (cur ? cur.version : 0)) throw fail(409, SAY.version, { code: 'version' });
    const role = auth.role;
    const next = restore(clone(b.ws), stored, role);
    if (tinIn(next)) throw refuse(400, SAY.tin, 'tin', 'investors: tin');
    const { changed, banks, needs } = changesOf(stored, next);
    if (!changed.length) return send(res, 200, { version: cur ? cur.version : 0 });
    if (!allows(role, 'operate')) throw refuse(403, REFUSALS.operate, 'section', `${changed[0]}: operate`); // this role changes nothing
    // W2 (plan 15-15): an import's new account needs 'operate' only and is stored 'unconfirmed' by 'import'
    const imported = importedBanks(stored, next);
    for (const n of needs) if (n.key === 'investors' && n.permission === 'pay' && imported.has(n.item)) n.permission = 'operate';
    for (const n of needs) if (!allows(role, n.permission)) throw refuse(403, REFUSALS[n.permission] || REFUSALS.never, 'section', `${n.key}: ${n.permission}`);
    for (const key of changed) {
      const problem = growProblem(lineOf(key), stored[key], next[key]);
      if (problem) throw refuse(403, problem, 'grow', `${key}: grow`);
    }
    const fresh = needs.find((n) => FRESH.has(n.permission));
    if (fresh && !signin.fresh(auth.session)) throw refuse(401, SAY.fresh, 'fresh', `${fresh.key}: fresh`);
    // plan 19-07 (BR-09, BR-11): the page documents are checked against the shared schema before the version is sealed
    if (changed.includes('tenant')) {
      const bad = validateTenantPages(next.tenant, next);
      if (bad) throw fail(400, SAY.page(bad.path), { path: bad.path, code: bad.code });
    }
    // D-04 (plan 15-15): the server writes the import's hold, and the at and by of an account leaving 'unconfirmed'
    const at = iso(now());
    const confirmed = [];
    const told = [];
    for (const inv of investorsOf(next)) {
      const iid = String(inv.id);
      const bank = achBankOf(inv);
      if (imported.has(iid)) {
        if (bank) bank.check = { state: 'unconfirmed', at, by: 'import' };
        continue;
      }
      const was = investorIn(stored, iid);
      if (!was) continue;
      const wc = checkOf(was);
      const nc = checkOf(inv);
      if (wc && wc.state === 'unconfirmed' && nc && nc.state !== 'unconfirmed') {
        nc.at = at;
        nc.by = auth.person.id;
        confirmed.push(iid);
      }
      if (!same(numbersOf(was.payment), numbersOf(inv.payment))) told.push([was, inv]);
    }
    const version = storeVersion(id, next, b.version);
    logSaved(id, person, changed, banks);
    if (audit) for (const iid of confirmed) audit.append({ workspace: id, person, action: 'Bank account confirmed', record: iid, detail: iid });
    for (const [was, inv] of told) await bankNotices(id, was, inv, false);
    return send(res, 200, { version });
  }

  /** POST /v1/workspace/bank/confirm { investorId } (D-04, C-10): 'pay' by its ROUTES line, a fresh sign-in here. */
  async function confirmBank(req, res, id, auth, person) {
    if (!signin.fresh(auth.session)) throw refuse(401, SAY.fresh, 'fresh', 'bank confirm: fresh');
    const b = parseJson(await readRaw(req, 64 * 1024));
    if (!isObject(b) || typeof b.investorId !== 'string' || !b.investorId) throw fail(400, SAY.fields);
    const cur = get(id);
    const inv = cur ? investorIn(cur.ws, b.investorId) : null;
    if (!inv) return send(res, 404, { error: GUARD_SAY.notFound });
    const c = checkOf(inv);
    if (!c || c.state !== 'unconfirmed') return send(res, 409, { error: SAY.state, code: 'state' });
    achBankOf(inv).check = { state: 'new', at: iso(now()), by: auth.person.id }; // as 16-07's confirmChange(ws, inv, { by, at })
    const version = storeVersion(id, cur.ws, cur.version);
    if (audit) audit.append({ workspace: id, person, action: 'Bank account confirmed', record: b.investorId, detail: b.investorId });
    return send(res, 200, { version });
  }

  /** A stored file's bytes, opened, as an attachment. */
  function serveFile(res, id, fid, entry) {
    const k = fileKey(id, fid);
    const buf = store.getBlob(k);
    if (!buf) return send(res, 404, { error: GUARD_SAY.notFound });
    const meta = vault.open(entry.meta, `workspaces:${id}:file:${fid}`) || {};
    const bytes = vault.openBytes(buf, k);
    res.writeHead(200, {
      'Content-Type': TYPE.test(String(meta.type || '')) ? meta.type : 'application/octet-stream',
      'Content-Length': bytes.length,
      'Content-Disposition': `attachment; filename="${asciiName(meta.name)}"`,
      'Content-Security-Policy': "default-src 'none'; sandbox",
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store'
    });
    return res.end(bytes);
  }

  /** A stored picture file of the workspace, opened: { bytes, type } or null (pic- ids, JPEG or PNG only). */
  function pictureBytes(id, fid) {
    if (!PIC_ID.test(String(fid || ''))) return null;
    const rec = recordOf(id);
    if (!isObject(rec.files) || !has(rec.files, fid)) return null;
    const k = fileKey(id, fid);
    const buf = store.getBlob(k);
    if (!buf) return null;
    const bytes = vault.openBytes(buf, k);
    const type = pictureType(bytes);
    return type ? { bytes, type } : null;
  }
  function servePicture(res, id, fid, cache = PIC_CACHE) {
    const p = pictureBytes(id, fid);
    return p ? sendPicture(res, p.bytes, p.type, fid, cache) : send(res, 404, { error: GUARD_SAY.notFound });
  }

  /** A pic- PUT's rules (plan 19-04, BR-07): 'configure', JPEG or PNG, no camera data, its own content id, the limits. */
  function pictureRefusal(fid, bytes, all) {
    if (bytes.length > PIC_MAX) return [413, { error: SAY.picture, code: 'big' }];
    const type = pictureType(bytes);
    if (!type) return [400, { error: SAY.picture, code: 'type' }];
    if (pictureMeta(bytes, type)) return [400, { error: SAY.picture, code: 'exif' }];
    if (!PIC_ID.test(fid) || picIdOf(bytes) !== fid) return [400, { error: SAY.picture, code: 'id' }];
    let used = 0;
    for (const [k, e] of Object.entries(all)) if (k !== fid && k.startsWith('pic-') && isObject(e)) used += Number(e.size) || 0;
    if (used + bytes.length > PIC_TOTAL) return [413, { error: SAY.full(used), code: 'storage-full', used }];
    return null;
  }

  async function files(req, res, id, fid, auth) {
    const rec = recordOf(id);
    const all = isObject(rec.files) ? rec.files : {};
    const entry = has(all, fid) ? all[fid] : null;
    if (req.method === 'GET') {
      if (!entry) return send(res, 404, { error: GUARD_SAY.notFound });
      const cur = get(id);
      if ((!cur || personalFile(cur.ws, fid)) && !allows(auth.role, 'personal')) throw refuse(403, REFUSALS.personal, 'section', 'files: personal');
      return serveFile(res, id, fid, entry);
    }
    if (req.method === 'PUT') {
      const pic = fid.startsWith('pic-');
      if (pic && !allows(auth.role, 'configure')) throw refuse(403, REFUSALS.configure, 'role', 'files: configure');
      let raw;
      try {
        raw = await readRaw(req, FILE_BODY);
      } catch (e) {
        if (e.status === 413) return send(res, 413, { error: SAY.big });
        throw e;
      }
      const b = parseJson(raw);
      if (!isObject(b)) throw fail(400, SAY.body);
      let name = typeof b.name === 'string' ? b.name.trim().slice(0, 300) : '';
      let type = typeof b.type === 'string' && TYPE.test(b.type) ? b.type : 'application/octet-stream';
      if ((!name && !pic) || typeof b.base64 !== 'string' || b.base64.length % 4 !== 0 || !B64.test(b.base64)) throw fail(400, SAY.fields);
      const bytes = Buffer.from(b.base64, 'base64');
      if (bytes.length > FILE_MAX) return send(res, 413, { error: SAY.big });
      if (pic) {
        const no = pictureRefusal(fid, bytes, all);
        if (no) return send(res, no[0], no[1]);
        name = fid; // never the upload's file name (BR-25)
        type = pictureType(bytes);
      }
      const k = fileKey(id, fid);
      store.putBlob(k, vault.sealBytes(bytes, k));
      const out = { id: fid, size: bytes.length, sha256: sha(bytes) };
      const map = Object.assign({}, all, { [fid]: Object.assign({}, out, { meta: vault.seal({ name, type }, `workspaces:${id}:file:${fid}`), at: iso(now()) }) });
      store.put('workspaces', { id, files: map });
      return send(res, 200, out);
    }
    if (req.method === 'DELETE') {
      if (!entry) return send(res, 404, { error: GUARD_SAY.notFound });
      store.removeBlob(fileKey(id, fid));
      const map = Object.assign({}, all);
      delete map[fid];
      store.put('workspaces', { id, files: map });
      return send(res, 200, { ok: true });
    }
    return send(res, 405, { error: 'Use GET, PUT or DELETE' });
  }

  async function handle(req, res, url, auth) {
    const path = url.pathname;
    if (!auth || auth.via !== 'session') throw refuse(403, GUARD_SAY.person, 'person', 'person'); // the workspace is changed by people
    const id = auth.person.workspace;
    const person = { id: auth.person.id, name: signin.people.open(auth.person).name };

    if (path === '/v1/workspace') {
      if (req.method === 'GET') {
        const got = get(id);
        if (!got) return send(res, 404, { error: GUARD_SAY.notFound, code: 'empty' });
        const ws = mask(got.ws, auth.role);
        ws.team = people(id, auth.role);
        return send(res, 200, { version: got.version, ws });
      }
      if (req.method === 'PUT') return save(req, res, id, auth, person);
      return send(res, 405, { error: 'Use GET or PUT' });
    }
    if (path === '/v1/workspace/bank/confirm') return req.method === 'POST' ? confirmBank(req, res, id, auth, person) : send(res, 405, { error: 'Use POST' });
    const m = path.match(FILE_PATH);
    if (m) return files(req, res, id, m[1], auth);
    const pm = path.match(PICTURE_PATH);
    if (pm && req.method === 'GET') return servePicture(res, id, pm[1]); // 'view' by its ROUTES line
    return send(res, 404, { error: GUARD_SAY.notFound });
  }

  /* --- the signed-in investor (plan 15-15) --- */

  /** The investor's save: every difference between their stored part and the sent one is one INVESTOR_WRITES line's. */
  async function investorSave(req, res, s) {
    const id = s.workspace;
    const b = parseJson(await readRaw(req, BODY));
    if (!isObject(b)) throw fail(400, SAY.body);
    if (!Number.isInteger(b.version) || b.version < 0 || !isObject(b.ws)) throw fail(400, SAY.fields);
    const cur = get(id);
    if (!cur) return send(res, 404, { error: GUARD_SAY.notFound, code: 'empty' });
    if (b.version !== cur.version) return send(res, 409, { error: SAY.version, code: 'version' });
    const ctx = { investorId: s.investorId, co: s.co, now: iso(now()), fresh: signin.fresh(s.session), stored: cur.ws };
    const part = VIEW.project(cur.ws, ctx);
    const j = VIEW.judge(part, b.ws, ctx);
    if (j.refusal) return send(res, 403, { error: SAY.investor, code: 'investor' });
    if (j.fresh) return send(res, 401, { error: SAY.fresh, code: 'fresh' });
    const next = clone(cur.ws);
    const before = clone(investorIn(cur.ws, s.investorId));
    const used = j.used.filter((line) => line.apply(next, part, b.ws, ctx)).map((line) => line.name);
    if (!used.length) return send(res, 200, { version: cur.version });
    if (tinIn(next)) return send(res, 400, { error: SAY.tin, code: 'tin' });
    const version = storeVersion(id, next, cur.version);
    const person = { id: s.person.id, name: signin.people.open(s.person).name };
    if (audit) {
      audit.append({ workspace: id, person, action: 'Investor saved', detail: used.join(', ') });
      if (used.includes('payment')) audit.append({ workspace: id, person, action: 'Bank account changed by the investor', record: s.investorId, detail: s.investorId });
    }
    if (used.includes('payment') && before) await bankNotices(id, Object.assign(before, before.email ? {} : { email: signin.people.open(s.person).email }), investorIn(next, s.investorId), true);
    return send(res, 200, { version });
  }

  /** A file of a document in the investor's part; never the main investor's signed tax form for a co-investor (D-03). */
  function investorFile(res, s, fid) {
    const id = s.workspace;
    const rec = recordOf(id);
    const entry = isObject(rec.files) && has(rec.files, fid) ? rec.files[fid] : null;
    const cur = get(id);
    if (!entry || !cur) return send(res, 404, { error: GUARD_SAY.notFound });
    const ctx = { investorId: s.investorId, co: s.co };
    const own = VIEW.filesOf(VIEW.project(cur.ws, ctx)).includes(fid);
    const taxForm = s.co && (personalFile(cur.ws, fid) || investorsOf(cur.ws).some((i) => isObject(i.taxCert) && i.taxCert.fileId === fid));
    if (!own || taxForm) return send(res, 404, { error: GUARD_SAY.notFound });
    return serveFile(res, id, fid, entry);
  }

  /** A picture the firm's tenant lists (as id or small rendition), to an investor of that firm only (plan 19-04). */
  function investorPicture(res, s, fid) {
    const cur = get(s.workspace);
    const t = cur && isObject(cur.ws.tenant) ? cur.ws.tenant : {};
    const listed = Array.isArray(t.pictures) && t.pictures.some((p) => isObject(p) && (p.id === fid || (p.small && p.small === fid)));
    if (!listed) return send(res, 404, { error: GUARD_SAY.notFound });
    return servePicture(res, s.workspace, fid);
  }

  /** The entry index.mjs's investor line calls with g = guards.guardInvestor(req, path). */
  async function investor(req, res, url, g) {
    if (!g || !g.investor) return send(res, (g && g.status) || 401, { error: g && g.error, code: g && g.code });
    const s = g.investor;
    const path = url.pathname;
    if (path === '/v1/workspace') {
      if (req.method === 'PUT') return investorSave(req, res, s);
      const got = get(s.workspace);
      if (!got) return send(res, 404, { error: GUARD_SAY.notFound, code: 'empty' });
      return send(res, 200, { version: got.version, ws: VIEW.project(got.ws, { investorId: s.investorId, co: s.co }) });
    }
    const m = path.match(FILE_PATH);
    if (m) return investorFile(res, s, m[1]);
    const pm = path.match(PICTURE_PATH);
    if (pm && req.method === 'GET') return investorPicture(res, s, pm[1]);
    return send(res, 404, { error: GUARD_SAY.notFound });
  }

  /** GET /v1/workspace/brand?workspace=<id>: what the sign-in page shows of the firm, before anyone signs in. */
  const BRAND_KEYS = ['name', 'shortName', 'portalName', 'colors', 'logo'];
  const BRAND_WORDS = ['tagline', 'legalName', 'disclaimer', 'font', 'radius', 'nav', 'appearance']; // plan 19-04, BR-19
  const THEME_WORDS = ['direction', 'layout', 'template', 'header', 'nav', 'phoneNav', 'density', 'buttons', 'gallery']; // lookOf's stored strings
  /** The public lines' limit and their firm's tenant (null: refused or unknown; the answer already sent). */
  function publicTenant(req, res, url) {
    const xff = env.TRUST_PROXY === '1' ? String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() : '';
    const who = sha(`brand:${xff || (req.socket && req.socket.remoteAddress) || 'unknown'}`);
    if (signin.limits.hit(`brand:${who}`, BRAND_MAX, 15 * 60 * 1000)) {
      send(res, 429, { error: 'Too many requests' });
      return null;
    }
    const wid = String(url.searchParams.get('workspace') || '');
    const got = wid && wid.length <= 200 && store.get('workspaces', wid) ? get(wid) : null;
    const t = got && isObject(got.ws.tenant) ? got.ws.tenant : null;
    if (!t) send(res, 404, { error: GUARD_SAY.notFound });
    return t ? { wid, t } : null;
  }
  /** The theme as the sign-in page needs it: lookOf's stored strings and the footer (https links only). */
  function themeOf(th) {
    const out = {};
    if (!isObject(th)) return out;
    for (const k of THEME_WORDS) if (typeof th[k] === 'string') out[k] = th[k];
    if (isObject(th.footer)) {
      const f = {};
      if (typeof th.footer.layout === 'string') f.layout = th.footer.layout;
      if (Array.isArray(th.footer.links))
        f.links = th.footer.links
          .filter((l) => isObject(l) && typeof l.label === 'string' && typeof l.url === 'string' && /^https:\/\//i.test(l.url))
          .slice(0, 4)
          .map((l) => ({ label: l.label.slice(0, 32), url: l.url }));
      out.footer = f;
    }
    return out;
  }
  function brand(req, res, url) {
    const got = publicTenant(req, res, url);
    if (!got) return undefined;
    const { t } = got;
    const out = {};
    for (const k of BRAND_KEYS) out[k] = t[k] === undefined ? '' : clone(t[k]);
    for (const k of BRAND_WORDS) out[k] = typeof t[k] === 'string' ? t[k] : '';
    out.theme = themeOf(t.theme);
    const si = isObject(t.signin) ? t.signin : {};
    const su = isObject(t.support) ? t.support : {};
    const pid = typeof si.picture === 'string' ? si.picture : '';
    const rec = pid && Array.isArray(t.pictures) ? t.pictures.find((p) => isObject(p) && p.id === pid) : null;
    const pictureAlt = rec && !rec.decorative && typeof rec.alt === 'string' ? rec.alt.slice(0, 150) : '';
    out.signin = { headline: String(si.headline || ''), sub: String(si.sub || ''), hasPicture: !!pid, pictureAlt };
    out.support = { team: String(su.team || ''), email: String(su.email || ''), phone: String(su.phone || ''), hours: String(su.hours || '') };
    const pub = isObject(t.pages) && isObject(t.pages.published) ? t.pages.published : {};
    out.pages = { published: isObject(pub.signin) ? { signin: clone(pub.signin) } : {} };
    return send(res, 200, out);
  }

  /** GET /v1/workspace/brand/picture?workspace=<id> (owner Q8): the sign-in picture and nothing else, without a session. */
  function brandPicture(req, res, url) {
    const got = publicTenant(req, res, url);
    if (!got) return undefined;
    const { wid, t } = got;
    const si = isObject(t.signin) ? t.signin : {};
    let pid = typeof si.picture === 'string' ? si.picture : '';
    const home = isObject(t.home) ? t.home : {};
    if (!pid) {
      const pub = isObject(t.pages) && isObject(t.pages.published) ? t.pages.published : {};
      if (isObject(pub.home)) {
        const hero = Array.isArray(pub.home.blocks) ? pub.home.blocks.find((b) => isObject(b) && b.type === 'hero') : null;
        pid = hero && Array.isArray(hero.pictures) && hero.pictures.length ? picRef(hero.pictures[0]) : '';
      } else if (home.hero) pid = 'hero'; // no home page published yet: today's sign-in art
    }
    if (pid === 'hero') {
      const p = dataUrlPicture(home.hero);
      if (!p) return send(res, 404, { error: GUARD_SAY.notFound });
      return sendPicture(res, p.bytes, p.type, `hero-${sha(p.bytes).slice(0, 16)}`, PIC_PUBLIC);
    }
    return servePicture(res, wid, pid, PIC_PUBLIC);
  }

  return { handle, get, put, investor, brand, brandPicture, pictureBytes };
}
