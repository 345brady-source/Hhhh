// The page documents' check on the server (plan 19-07; BR-09, BR-11; 19-UI-SPEC §11.5): the same rules the browser runs,
// read from the one shared file assets/js/pageschema.js (loaded as auth.mjs loads emails.js). A workspace save whose
// tenant.pages.published, tenant.pages.custom, tenant.draft.pages or tenant.draft.custom fails is refused by workspace.mjs.
//   validateTenantPages(tenant, ws) -> null | { path, code }   path from the workspace root, e.g. 'tenant.draft.pages.home.blocks.3.text'
import { createRequire } from 'node:module';

const SCHEMA = createRequire(import.meta.url)('../../assets/js/pageschema.js');

const isObject = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
const idsOf = (list) => (Array.isArray(list) ? list.filter(isObject).map((p) => p.id).filter((id) => typeof id === 'string' && id) : []);
const join = (at, path) => (path ? `${at}.${path}` : at);

/** Every page document of a { <pageKey>: PageDoc } map, each under the key it is stored as. */
function pagesProblem(pages, at, ctx) {
  if (pages === undefined) return null;
  if (!isObject(pages)) return { path: at, code: 'field' };
  for (const key of Object.keys(pages)) {
    const doc = pages[key];
    if (!isObject(doc) || doc.page !== key) return { path: `${at}.${key}.page`, code: 'page' };
    const r = SCHEMA.validate(doc, ctx);
    if (!r.ok) return { path: join(`${at}.${key}`, r.path), code: r.code };
  }
  return null;
}

function customProblem(list, at) {
  if (list === undefined) return null;
  const r = SCHEMA.validateCustom(list);
  return r.ok ? null : { path: at + r.path.slice('custom'.length), code: r.code };
}

/**
 * The tenant's page documents against the schema. Pictures: the ids tenant.pictures lists (and, for the draft, those of a
 * picture list the draft carries under fields.pictures); open offerings: the workspace's offerings with status 'Raising'.
 */
export function validateTenantPages(tenant, ws = {}) {
  if (!isObject(tenant)) return null;
  const open = (Array.isArray(ws && ws.offerings) ? ws.offerings : []).filter((o) => isObject(o) && o.status === 'Raising' && typeof o.id === 'string').map((o) => o.id);
  const library = idsOf(tenant.pictures);
  const pages = tenant.pages;
  if (pages !== undefined && !isObject(pages)) return { path: 'tenant.pages', code: 'field' };
  const draft = tenant.draft;
  if (draft !== undefined && !isObject(draft)) return { path: 'tenant.draft', code: 'field' };
  const draftLibrary = library.concat(idsOf(draft && isObject(draft.fields) ? draft.fields.pictures : undefined));
  return (
    (pages && (pagesProblem(pages.published, 'tenant.pages.published', { pictures: library, offerings: open }) || customProblem(pages.custom, 'tenant.pages.custom'))) ||
    (draft && (pagesProblem(draft.pages, 'tenant.draft.pages', { pictures: draftLibrary, offerings: open }) || customProblem(draft.custom, 'tenant.draft.custom'))) ||
    null
  );
}
