// The CRM adapter for the sponsor's own HubSpot account (plan 17-01; 17-RESEARCH 1.1-1.4, Pattern 1). This is the one
// file that names the CRM's API: its host is the BASE constant, its version the VERSION constant, and every path is a row
// of the ASSUMED table below and nowhere else in this file.
//
// White label (D-02): the label 'HubSpot' is shown on the sponsor's own Integrations CRM panel only. Nothing an investor
// or a prospect receives names the CRM.
//
// Not proven yet: no call was ever made to the real service from this code. Every path and reply shape is from the
// service's documentation as quoted by search extracts (17-RESEARCH section 1); the rows marked [ASSUMED] were not shown
// there. The owner's live run (plan 17-07) confirms or corrects each row before launch.
//
// The key is used only in the Authorization header of a call to BASE (or to the stand-in a test passes in ctx.base); it
// is never logged, returned or put in an error. The service's own error text is never read: errorOf() maps the HTTP
// status, the category code and Retry-After to a fixed sentence.
import { createRequire } from 'node:module';
import { requestJson } from '../lib/request.mjs';

/** The allow-list (assets/js/crm-map.js FIELDS): the contact properties read back, and the only ones ever written. */
const { FIELDS } = createRequire(import.meta.url)('../../assets/js/crm-map.js');

export const id = 'hubspot';
export const label = 'HubSpot';
export const auth = 'key';
export const BASE = 'https://api.hubapi.com';
export const VERSION = '2026-03';

/** The scopes the access key needs (17-RESEARCH 1.4); the last two only to make the two properties at connect. */
export const SCOPES = Object.freeze(['crm.objects.contacts.read', 'crm.objects.contacts.write', 'crm.objects.deals.read', 'crm.objects.deals.write', 'crm.schemas.deals.write', 'crm.schemas.contacts.write']);

/**
 * One row per call: method, path (a function of the version and the ids), the scope the call needs ('' for none) and the
 * reply fields read. [ASSUMED] where the research's extracts did not show the detail. The live run (17-07) confirms each.
 */
export const ASSUMED = Object.freeze({
  // [ASSUMED] the date-based path of the account details; portalId is the account id, uiDomain its domain.
  account: Object.freeze({ method: 'GET', path: (v) => `/account-info/${v}/details`, scope: '', shape: 'portalId, uiDomain' }),
  // The read probe for contacts: a list of one (PD-5).
  contactsList: Object.freeze({ method: 'GET', path: (v) => `/crm/objects/${v}/contacts?limit=1`, scope: 'crm.objects.contacts.read', shape: 'results' }),
  // [ASSUMED] a change of contact id; 404 for an unknown id. With id 0 and no properties it is the write probe (PD-5).
  contactPatch: Object.freeze({ method: 'PATCH', path: (v, cid) => `/crm/objects/${v}/contacts/${cid}`, scope: 'crm.objects.contacts.write', shape: 'id, properties' }),
  // [ASSUMED] the same for deals; from plan 17-03 on also the change of a linked deal (a deleted deal answers 404).
  dealPatch: Object.freeze({ method: 'PATCH', path: (v, did) => `/crm/objects/${v}/deals/${did}`, scope: 'crm.objects.deals.write', shape: 'id, properties' }),
  // The deal pipelines and their stages; readable with the deals read scope (also the read probe for deals).
  pipelines: Object.freeze({ method: 'GET', path: (v) => `/crm/pipelines/${v}/deals`, scope: 'crm.objects.deals.read', shape: 'results[].id, label, displayOrder, stages[].id, label, displayOrder, metadata.isClosed, metadata.probability' }),
  // [ASSUMED] one deal property by name (404 when absent) and the create (409 when the name exists).
  dealProperty: Object.freeze({ method: 'GET', path: (v, name) => `/crm/properties/${v}/deals/${name}`, scope: 'crm.objects.deals.read', shape: 'name' }),
  dealPropertyCreate: Object.freeze({ method: 'POST', path: (v) => `/crm/properties/${v}/deals`, scope: 'crm.schemas.deals.write', shape: 'name' }),
  // [ASSUMED] the same for contacts (object type 0-1); the schema scope for contacts by symmetry with deals.
  contactProperty: Object.freeze({ method: 'GET', path: (v, name) => `/crm/properties/${v}/0-1/${name}`, scope: 'crm.objects.contacts.read', shape: 'name' }),
  contactPropertyCreate: Object.freeze({ method: 'POST', path: (v) => `/crm/properties/${v}/0-1`, scope: 'crm.schemas.contacts.write', shape: 'name' }),
  // Used from plan 17-02 on. [ASSUMED] a contact read by email (idProperty=email); 404 when there is none.
  contactByEmail: Object.freeze({ method: 'GET', path: (v, email, props) => `/crm/objects/${v}/contacts/${encodeURIComponent(email)}?idProperty=email&properties=${props}`, scope: 'crm.objects.contacts.read', shape: 'id, properties' }),
  // [ASSUMED] a taken email answers 409 CONFLICT with 'Existing ID: <id>' in its message.
  contactCreate: Object.freeze({ method: 'POST', path: (v) => `/crm/objects/${v}/contacts`, scope: 'crm.objects.contacts.write', shape: 'id, properties' }),
  // [ASSUMED] upsert of deals by the unique property portal_ref; a required property missing on create → 400
  // VALIDATION_ERROR naming it (2026-09 write validation).
  dealUpsert: Object.freeze({ method: 'POST', path: (v) => `/crm/objects/${v}/deals/batch/upsert`, scope: 'crm.objects.deals.write', shape: 'results[].id, properties' }),
  // The default association of deals to contacts (no type id needed).
  associate: Object.freeze({ method: 'POST', path: (v) => `/crm/associations/${v}/deals/contacts/batch/associate/default`, scope: 'crm.objects.deals.write', shape: 'results' }),
  // [ASSUMED] the contact search (lifecycle stage Lead, a text query; 200 per page at most; results lag new writes).
  // Used from plan 17-06 on by leads(): body { filterGroups: [lifecyclestage EQ lead], query?, properties: [firstname,
  // lastname, email, phone], limit: 50, after? }.
  contactSearch: Object.freeze({ method: 'POST', path: (v) => `/crm/objects/${v}/contacts/search`, scope: 'crm.objects.contacts.read', shape: 'results[].id, properties; paging.next.after' })
});

/** The two properties this connection makes when absent (D-03): the deal's opaque reference and the opt-out flag. */
export const PROPS = Object.freeze({
  ref: 'portal_ref',
  optOut: 'portal_offering_emails_off',
  definitions: Object.freeze({
    portal_ref: Object.freeze({ name: 'portal_ref', label: 'Portal reference', type: 'string', fieldType: 'text', groupName: 'dealinformation', hasUniqueValue: true }),
    portal_offering_emails_off: Object.freeze({
      name: 'portal_offering_emails_off',
      label: 'Offering emails turned off in the portal',
      type: 'bool',
      fieldType: 'booleancheckbox',
      groupName: 'contactinformation',
      options: [Object.freeze({ label: 'Yes', value: 'true', displayOrder: 0 }), Object.freeze({ label: 'No', value: 'false', displayOrder: 1 })]
    })
  })
});

const ACCOUNT_ID = /^\d{1,20}$/;
const CATEGORY = /^[A-Z_]{1,40}$/;
const PROPERTY_NAME = /^[a-z0-9_]{1,100}$/;
const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});

/** One call: the key only in Authorization, no redirect followed, the CRM's own words never in the error's message. */
function call(ctx, row, args = [], body) {
  const url = `${ctx.base || BASE}${row.path(VERSION, ...args)}`;
  return requestJson(ctx, url, { method: row.method, headers: { Authorization: `Bearer ${ctx.key}` }, body, timeoutMs: ctx.timeoutMs || 15000, label: 'The CRM', redirect: 'manual' });
}
/** A call whose 403 means the key lacks the row's scope: → true (present) or false (missing); anything else but 404 throws. */
async function probe(ctx, row, args, body) {
  try {
    await call(ctx, row, args, body);
    return true;
  } catch (e) {
    if (e && e.providerStatus === 403) return false;
    if (e && e.providerStatus === 404) return true;
    throw e;
  }
}

/** The account the key belongs to and the scopes it lacks: one call for the account, then one probe per scope (PD-5). */
export async function check(ctx) {
  const a = obj(await call(ctx, ASSUMED.account));
  const accountId = String(a.portalId === undefined ? '' : a.portalId);
  const domain = typeof a.uiDomain === 'string' ? a.uiDomain : '';
  if (!ACCOUNT_ID.test(accountId) || domain.length > 253) throw Object.assign(new Error('The CRM sent an account it should not have.'), { status: 502, providerStatus: 200, data: null });
  const missing = [];
  const probes = [
    ['crm.objects.contacts.read', ASSUMED.contactsList, []],
    ['crm.objects.contacts.write', ASSUMED.contactPatch, ['0'], { properties: {} }],
    ['crm.objects.deals.read', ASSUMED.pipelines, []],
    ['crm.objects.deals.write', ASSUMED.dealPatch, ['0'], { properties: {} }]
  ];
  for (const [scope, row, args, body] of probes) if (!(await probe(ctx, row, args, body))) missing.push(scope);
  return { account: { id: accountId, domain }, missing };
}

/**
 * The two properties made when absent. A 403 on a create means the key lacks that schema scope: thrown as an error with
 * missing: [scope] (the schema scopes are proven by the create itself, PD-5).
 */
export async function ensureProperties(ctx) {
  const created = [];
  const rows = [
    [ASSUMED.dealProperty, ASSUMED.dealPropertyCreate, PROPS.definitions.portal_ref],
    [ASSUMED.contactProperty, ASSUMED.contactPropertyCreate, PROPS.definitions.portal_offering_emails_off]
  ];
  for (const [get, make, def] of rows) {
    try {
      await call(ctx, get, [def.name]);
      continue;
    } catch (e) {
      if (!e || e.providerStatus !== 404) throw e;
    }
    try {
      await call(ctx, make, [], def);
      created.push(def.name);
    } catch (e) {
      if (e && e.providerStatus === 409) continue; // made in the meantime
      if (e && e.providerStatus === 403) throw Object.assign(new Error('The access key lacks a scope.'), { status: 400, missing: [make.scope] });
      throw e;
    }
  }
  return { created };
}

/** The account's deal pipelines: ids and labels as strings (labels at most 200 characters), stages in display order. */
export async function pipelines(ctx) {
  const data = obj(await call(ctx, ASSUMED.pipelines));
  const list = Array.isArray(data.results) ? data.results.filter((p) => p && typeof p === 'object') : [];
  const str = (x) => (typeof x === 'string' || typeof x === 'number' ? String(x) : '');
  const order = (x) => (Number.isFinite(Number(x)) ? Number(x) : 0);
  return list
    .slice()
    .sort((a, b) => order(a.displayOrder) - order(b.displayOrder))
    .map((p) => ({
      id: str(p.id),
      label: str(p.label).slice(0, 200),
      stages: (Array.isArray(p.stages) ? p.stages.filter((s) => s && typeof s === 'object') : [])
        .map((s) => {
          const m = obj(s.metadata);
          const closed = String(m.isClosed) === 'true';
          return { id: str(s.id), label: str(s.label).slice(0, 200), order: order(s.displayOrder), closed, won: closed && Number(m.probability) === 1 };
        })
        .sort((a, b) => a.order - b.order)
    }))
    .filter((p) => p.id);
}

/** An id as the CRM sent it, kept as a digits string (Pitfall 10), or '' when it is not one. */
const idOf = (x) => (typeof x === 'string' || typeof x === 'number' ? (ACCOUNT_ID.test(String(x)) ? String(x) : '') : '');
const bad = () => Object.assign(new Error('The CRM sent a record it should not have.'), { status: 502, providerStatus: 200, data: null });
/** Only the allow-listed properties of a reply, as strings. */
function propsOf(p) {
  const out = {};
  for (const k of FIELDS.contact) if (typeof obj(p)[k] === 'string') out[k] = obj(p)[k];
  return out;
}

/** The contact with this address (the CRM matches it in any case), its allow-listed properties; null when there is none. */
export async function findContact(ctx, email) {
  let data;
  try {
    data = obj(await call(ctx, ASSUMED.contactByEmail, [email, FIELDS.contact.join(',')]));
  } catch (e) {
    if (e && e.providerStatus === 404) return null;
    throw e;
  }
  const id = idOf(data.id);
  if (!id) throw bad();
  return { id, properties: propsOf(data.properties) };
}
/** A new contact; a taken address answers 409 (errorOf(e).exists is the existing id). */
export async function createContact(ctx, fields) {
  const id = idOf(obj(await call(ctx, ASSUMED.contactCreate, [], { properties: fields })).id);
  if (!id) throw bad();
  return { id };
}
/** A change of the contact's fields; 404 when the contact is gone (errorOf(e).gone). */
export async function updateContact(ctx, id, fields) {
  await call(ctx, ASSUMED.contactPatch, [id], { properties: fields });
  return { id };
}
/** The deal with this portal reference, made or changed (upsert by the unique property portal_ref). */
export async function upsertDeal(ctx, ref, fields) {
  const data = obj(await call(ctx, ASSUMED.dealUpsert, [], { inputs: [{ idProperty: PROPS.ref, id: ref, properties: fields }] }));
  const id = idOf(obj(Array.isArray(data.results) ? data.results[0] : null).id);
  if (!id) throw bad();
  return { id };
}
/** A change of a linked deal's fields; 404 when the deal is gone (errorOf(e).gone): a deleted deal is never re-made (plan 17-03, CRM-10). */
export async function updateDeal(ctx, id, fields) {
  await call(ctx, ASSUMED.dealPatch, [id], { properties: fields });
  return { id };
}
/**
 * The CRM's leads (plan 17-06, CRM-12; C-02): contacts at lifecycle stage Lead, a text query on name and email (trimmed,
 * at most 100 characters, left out when empty), 50 per page, `after` for the next page. Only four properties are asked
 * for and only four keys returned: { leads: [{ id, name, email, phone }], after } (every value a string of at most 200
 * characters; a row whose id is not 1 to 20 digits is dropped). [ASSUMED] the search row (contactSearch) and its paging.
 */
export async function leads(ctx, { q, after } = {}) {
  const query = typeof q === 'string' ? q.trim().slice(0, 100) : '';
  const next = typeof after === 'string' && /^[A-Za-z0-9_-]{1,100}$/.test(after) ? after : '';
  const body = { filterGroups: [{ filters: [{ propertyName: 'lifecyclestage', operator: 'EQ', value: 'lead' }] }], properties: ['firstname', 'lastname', 'email', 'phone'], limit: 50 };
  if (query) body.query = query;
  if (next) body.after = next;
  const data = obj(await call(ctx, ASSUMED.contactSearch, [], body));
  const s = (x) => (typeof x === 'string' ? x.slice(0, 200) : '');
  const list = (Array.isArray(data.results) ? data.results : [])
    .map((r) => {
      const p = obj(obj(r).properties);
      const id = idOf(obj(r).id);
      return id ? { id, name: [s(p.firstname).trim(), s(p.lastname).trim()].filter(Boolean).join(' ').slice(0, 200), email: s(p.email), phone: s(p.phone) } : null;
    })
    .filter(Boolean);
  const a = obj(obj(obj(data.paging).next)).after;
  const more = typeof a === 'string' || typeof a === 'number' ? String(a) : '';
  return { leads: list, after: /^[A-Za-z0-9_-]{1,100}$/.test(more) ? more : '' };
}
/** The deal associated with each contact, by the default association. */
export async function associate(ctx, dealId, contactIds) {
  await call(ctx, ASSUMED.associate, [], { inputs: contactIds.map((c) => ({ from: { id: dealId }, to: { id: c } })) });
  return true;
}

const WHAT = Object.freeze({
  'crm.objects.contacts.read': 'read contacts',
  'crm.objects.contacts.write': 'change contacts',
  'crm.objects.deals.read': 'read deals',
  'crm.objects.deals.write': 'change deals',
  'crm.schemas.deals.write': 'add deal properties',
  'crm.schemas.contacts.write': 'add contact properties'
});
/** One sentence naming every missing scope in plain words. */
export function missingSentence(scopes) {
  const words = SCOPES.filter((s) => (scopes || []).includes(s)).map((s) => WHAT[s]);
  const what = words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}` : words[0] || 'use this connection';
  return `Your key is missing permission to ${what}. Add it in HubSpot and paste the key again.`;
}

/**
 * What a failed call means, from the HTTP status, the category code (^[A-Z_]{1,40}$ only) and Retry-After; never from
 * the error's message or the CRM's own text: { retry, stop, gone, exists, waitMs, sentence, status, category }.
 */
export function errorOf(e) {
  const status = e && Number.isInteger(e.providerStatus) ? e.providerStatus : 0;
  const data = obj(e && e.data);
  const category = typeof data.category === 'string' && CATEGORY.test(data.category) ? data.category : '';
  const out = { retry: false, stop: false, gone: false, exists: false, waitMs: 0, sentence: 'Your CRM refused this record.', status, category };
  if (!status) return Object.assign(out, { retry: true, sentence: 'Your CRM could not be reached. It is tried again.' });
  if (status === 401) return Object.assign(out, { stop: true, sentence: 'Your CRM no longer accepts this access key. Paste a new key.' });
  if (status === 403 && category === 'MISSING_SCOPES') {
    const errs = Array.isArray(data.errors) ? data.errors : [];
    const asked = errs.flatMap((x) => (x && x.context && Array.isArray(x.context.requiredGranularScopes) ? x.context.requiredGranularScopes : [])).filter((s) => SCOPES.includes(s));
    return Object.assign(out, { stop: true, sentence: missingSentence(asked) });
  }
  if (status === 404) return Object.assign(out, { gone: true, sentence: 'Removed in your CRM' });
  if (status === 409) {
    const m = /Existing ID: (\d{1,20})$/.exec(typeof data.message === 'string' ? data.message : '');
    return Object.assign(out, { exists: m ? m[1] : true, sentence: 'Another contact in your CRM already has this address.' });
  }
  if (status === 429) {
    const s = Number(e.retryAfter);
    return Object.assign(out, { retry: true, waitMs: Number.isFinite(s) && s >= 0 ? s * 1000 : 10000, sentence: 'Your CRM asked to slow down. It is tried again.' });
  }
  if (status >= 500 && status <= 504) return Object.assign(out, { retry: true, sentence: 'Your CRM had a problem. It is tried again.' });
  if (status === 400 && category === 'VALIDATION_ERROR') {
    const errs = Array.isArray(data.errors) ? data.errors : [];
    const names = errs.flatMap((x) => (x && x.context && Array.isArray(x.context.propertyName) ? x.context.propertyName : []));
    const name = names.find((n) => typeof n === 'string' && PROPERTY_NAME.test(n));
    if (name) return Object.assign(out, { sentence: `Your CRM requires a field this connection does not send: ${name}.` });
  }
  return out;
}
