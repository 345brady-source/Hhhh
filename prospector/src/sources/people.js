// HNW professionals: NPPES individual providers (nationally), NY attorney registrations, CT state licenses.
import { fetchJson } from '../http.js';
import { soql } from './socrata.js';

const titleCase = (s) => String(s || '').toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase());
const fmtPhone = (p) => { const d = String(p || '').replace(/\D/g, '').slice(-10); return d.length === 10 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : ''; };

// ZIP3 ranges by state, used to split NPPES queries that hit the 1,200-result cap.
const ZIP3 = { AL: ['350-369'], AK: ['995-999'], AZ: ['850-865'], AR: ['716-729'], CA: ['900-961'], CO: ['800-816'], CT: ['060-069'], DE: ['197-199'], DC: ['200-205'], FL: ['320-349'], GA: ['300-319', '398-399'], HI: ['967-968'], ID: ['832-838'], IL: ['600-629'], IN: ['460-479'], IA: ['500-528'], KS: ['660-679'], KY: ['400-427'], LA: ['700-714'], ME: ['039-049'], MD: ['206-219'], MA: ['010-027'], MI: ['480-499'], MN: ['550-567'], MS: ['386-397'], MO: ['630-658'], MT: ['590-599'], NE: ['680-693'], NV: ['889-898'], NH: ['030-038'], NJ: ['070-089'], NM: ['870-884'], NY: ['100-149'], NC: ['270-289'], ND: ['580-588'], OH: ['430-459'], OK: ['730-749'], OR: ['970-979'], PA: ['150-196'], RI: ['028-029'], SC: ['290-299'], SD: ['570-577'], TN: ['370-385'], TX: ['750-799', '885-885'], UT: ['840-847'], VT: ['050-059'], VA: ['220-246'], WA: ['980-994'], WV: ['247-268'], WI: ['530-549'], WY: ['820-831'] };
export const zip3s = (st) => (ZIP3[st] || []).flatMap((r) => { const [a, b] = r.split('-').map(Number); return Array.from({ length: b - a + 1 }, (_, i) => String(a + i).padStart(3, '0')); });

// Profession presets: NPPES taxonomy description to search, and the text the PRIMARY taxonomy must contain.
export const NPI_PROFESSIONS = {
  orthopaedic: ['Orthopaedic Surgery', 'Orthopaedic Surgery'], plastic: ['Plastic Surgery', 'Plastic Surgery'], dermatology: ['Dermatology', 'Dermatology'],
  ophthalmology: ['Ophthalmology', 'Ophthalmology'], cardiology: ['Cardiovascular Disease', 'Cardiovascular Disease'], gastro: ['Gastroenterology', 'Gastroenterology'],
  urology: ['Urology', 'Urology'], anesthesiology: ['Anesthesiology', 'Anesthesiology'], radiology: ['Radiology', 'Radiology'], neurosurgery: ['Neurological Surgery', 'Neurological Surgery'],
  surgery: ['Surgery', 'Surgery'], ent: ['Otolaryngology', 'Otolaryngology'], dentist: ['Dentist', 'Dentist'], orthodontist: ['Orthodontics', 'Orthodontics'], oral_surgeon: ['Oral and Maxillofacial Surgery', 'Oral and Maxillofacial Surgery'],
};

async function npiPage(q) {
  const qs = new URLSearchParams({ version: '2.1', enumeration_type: 'NPI-1', limit: '200', ...q });
  const r = await fetchJson(`https://npiregistry.cms.hhs.gov/api/?${qs}`, { gap: 400 });
  if (r.Errors) return [];
  return r.results || [];
}
// All results for a query, splitting by ZIP3 and then by last-name prefix when the API caps (skip is silently clamped at 1000).
export async function* npiAll(q, depth = 0) {
  const pages = [];
  for (let skip = 0; skip <= 1000; skip += 200) {
    const p = await npiPage({ ...q, skip: String(skip) });
    pages.push(p);
    if (p.length < 200) break;
  }
  const saturated = pages.length === 6 && pages[5].length === 200;
  if (!saturated) { for (const p of pages) yield* p; return; }
  if (depth === 0 && q.state && !q.postal_code) { for (const z of zip3s(q.state)) yield* npiAll({ ...q, postal_code: `${z}*` }, 1); return; }
  if (depth <= 1 && !q.last_name) { for (const a of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') for (const b of 'AEIOULRNHY') yield* npiAll({ ...q, last_name: `${a}${b}*` }, 2); return; }
  for (const p of pages) yield* p; // deepest level: take what we can
}

const nppesCache = new Map();
// The practice (organization) at the same address, from NPI-2 records in that ZIP: gives a name to search the web with.
async function practiceAt(addr, taxonomy) {
  const zip5 = String(addr.postal_code || '').slice(0, 5); const key = `${zip5}:${taxonomy}`;
  if (!nppesCache.has(key)) {
    const qs = new URLSearchParams({ version: '2.1', enumeration_type: 'NPI-2', postal_code: zip5, taxonomy_description: taxonomy, limit: '200' });
    try { nppesCache.set(key, (await fetchJson(`https://npiregistry.cms.hhs.gov/api/?${qs}`, { gap: 400 })).results || []); } catch { nppesCache.set(key, []); }
  }
  const street = String(addr.address_1 || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
  const org = nppesCache.get(key).find((o) => (o.addresses || []).some((a) => String(a.address_1 || '').toUpperCase().replace(/[^A-Z0-9]/g, '').startsWith(street)));
  return org?.basic?.organization_name ? titleCase(org.basic.organization_name) : '';
}

// params: { professions: ['orthopaedic','dentist'], states, batch = 1, resolve_practice = true }
export async function* npiIndividuals(params, ctx) {
  const profs = params.professions || ['orthopaedic', 'dentist'];
  const states = (params.states || Object.keys(ZIP3)).filter((s) => !(ctx.excludedStates || []).includes(s));
  let si = Number(ctx.cursor.state_idx || 0), pi = Number(ctx.cursor.prof_idx || 0);
  const seen = new Set();
  for (let n = 0; n < Number(params.batch || 1); n++) {
    if (si >= states.length) si = 0;
    const [search, primaryMust] = NPI_PROFESSIONS[profs[pi]] || [profs[pi], profs[pi]];
    for await (const x of npiAll({ taxonomy_description: search, state: states[si] })) {
      if (seen.has(x.number)) continue; seen.add(x.number);
      const b = x.basic || {}; const primary = (x.taxonomies || []).find((t) => t.primary) || {};
      if (b.status && b.status !== 'A') continue;
      if (!String(primary.desc || '').toLowerCase().includes(primaryMust.toLowerCase())) continue; // e.g. drop dental hygienists for "Dentist"
      const loc = (x.addresses || []).find((a) => a.address_purpose === 'LOCATION') || {};
      const first = titleCase(b.first_name), last = titleCase(b.last_name);
      if (!first || !last) continue;
      const practice = params.resolve_practice === false ? '' : await practiceAt(loc, search);
      yield {
        external_key: `npi1:${x.number}`, signal_type: 'professional',
        signal_summary: `${first} ${last}${b.credential ? ', ' + b.credential.replace(/\./g, '') : ''}: ${primary.desc} in ${titleCase(loc.city)}, ${loc.state}${practice ? ` (${practice})` : ''}${b.sole_proprietor === 'YES' ? ', sole proprietor' : ''}`,
        evidence: { npi: x.number, specialty: primary.desc, license: primary.license, registry: `https://npiregistry.cms.hhs.gov/provider-view/${x.number}` },
        company: { name: practice || `${first} ${last} ${b.credential || ''} practice`.trim(), address: titleCase(loc.address_1), city: titleCase(loc.city), state: loc.state, zip: String(loc.postal_code || '').slice(0, 5), phone: fmtPhone(loc.telephone_number) },
        person: { first_name: first, last_name: last, full_name: `${first} ${last}`, title: primary.desc },
        facts: { profession: /dent|orthodont|oral/i.test(primary.desc) ? 'dentist' : 'physician', specialty: primary.desc, soleProprietor: b.sole_proprietor === 'YES' },
      };
    }
    pi++; if (pi >= profs.length) { pi = 0; si++; }
    ctx.cursor.state_idx = si; ctx.cursor.prof_idx = pi;
  }
}

// License presets on state open data (Socrata).
export const LICENSE_PRESETS = {
  ny_attorneys: {
    domain: 'data.ny.gov', dataset: 'eqw2-r5nb', order: 'registration_number',
    where: (p) => `status in ('Currently registered','Due to reregister within 30 days of birthday') AND company_name IS NOT NULL${p.admitted_before ? ` AND year_admitted <= '${Number(p.admitted_before)}'` : ''}${p.states ? ` AND state in (${p.states.map((s) => `'${s}'`).join(',')})` : ''}`,
    map: (r) => ({ id: r.registration_number, first: r.first_name, last: r.last_name, firm: r.company_name, address: [r.street_1, r.street_2].filter(Boolean).join(', '), city: r.city, state: r.state, zip: r.zip, phone: r.phone_number, since: Number(r.year_admitted) || null, profession: 'attorney', title: 'Attorney', status: r.status }),
  },
  ct_licenses: {
    domain: 'data.ct.gov', dataset: 'ngch-56tr', order: 'credentialid',
    where: (p) => `credential in (${(p.credentials || ['Physician/Surgeon', 'Dentist', 'CERTIFIED PUBLIC ACCOUNTANT LICENSE', 'PROFESSIONAL ENGINEER']).map((c) => `'${c}'`).join(',')}) AND ${p.retired ? "(status = 'RETIRED' OR (status = 'INACTIVE' AND statusreason in ('VOLUNTARY NON-RENEWAL','CHANGED TO RETIREE STATUS')))" : `status in (${(p.statuses || ['ACTIVE', 'ACTIVE IN RENEWAL']).map((c) => `'${c}'`).join(',')})`}${p.issued_before ? ` AND issuedate <= '${p.issued_before}'` : ''}`,
    map: (r) => { const parts = String(r.name || '').trim().replace(/[,.]/g, ' ').split(/\s+/).filter((x) => x && !/^(jr|sr|ii|iii|iv|md|do|pe|cpa|dds|dmd|esq)$/i.test(x)); const prof = { 'Physician/Surgeon': 'physician', Dentist: 'dentist', 'CERTIFIED PUBLIC ACCOUNTANT LICENSE': 'cpa', 'PROFESSIONAL ENGINEER': 'engineer', ARCHITECT: 'architect' }[r.credential] || 'professional';
      return { id: r.credentialid, first: parts[0], last: parts.at(-1), firm: r.businessname || r.dba || '', address: r.address, city: r.city, state: r.state, zip: r.zip, phone: '', since: r.issuedate ? Number(String(r.issuedate).slice(0, 4)) : null, profession: prof, title: titleCase(r.credential), status: r.status, statusReason: r.statusreason }; },
  },
};

// Employers that are not private practices (not HNW prospects): schools, government, courts, nonprofits.
export const NOT_PRIVATE = /\b(school|university|college|state of|city of|county|department|dept\.?|court|district attorney|attorney general|legal aid|public defender|government|federal|united states|u\.?s\.? army|navy|air force|board of|commission|authority|agency|retired|unemployed|none|n\/a|not employed|self-?employed)\b/i;

// params: { preset: 'ny_attorneys' | 'ct_licenses', page_size = 2000, ...preset filters, signal }
export async function* licenses(params, ctx) {
  const P = LICENSE_PRESETS[params.preset];
  if (!P) throw new Error(`Unknown license preset ${params.preset}`);
  const offset = Number(ctx.cursor.offset || 0);
  const rows = await soql(P.domain, P.dataset, { $where: P.where(params), $order: P.order, $limit: String(params.page_size || 2000), $offset: String(offset) });
  for (const raw of rows) {
    const r = P.map(raw);
    if (!r.first || !r.last || r.first === r.last) continue;
    if (/^(none|n\/?a)$/i.test(String(r.firm).trim())) r.firm = '';
    if (r.firm && NOT_PRIVATE.test(r.firm)) continue;
    const first = titleCase(r.first), last = titleCase(r.last);
    const st = String(r.state || '').toUpperCase();
    if ((ctx.excludedStates || []).includes(st)) continue;
    yield {
      external_key: `lic:${params.preset}:${r.id}`, signal_type: params.signal || 'professional',
      signal_summary: `${first} ${last}: ${r.title}${r.since ? ` since ${r.since}` : ''}${r.firm ? ` at ${titleCase(r.firm)}` : ''} (${titleCase(r.city)}, ${st})${r.status && !/^(active|currently registered)/i.test(r.status) ? ` [${r.status}${r.statusReason ? ': ' + r.statusReason : ''}]` : ''}`,
      evidence: { dataset: `https://${P.domain}/d/${P.dataset}`, id: r.id, status: r.status, status_reason: r.statusReason || '' },
      company: { name: r.firm ? titleCase(r.firm) : `${first} ${last} ${r.title}`, address: titleCase(r.address), city: titleCase(r.city), state: st, zip: String(r.zip || '').slice(0, 5), phone: fmtPhone(r.phone) },
      person: { first_name: first, last_name: last, full_name: `${first} ${last}`, title: r.title },
      facts: { profession: r.profession, since: r.since, hasFirm: !!r.firm, status: r.status, statusReason: r.statusReason || '' },
    };
  }
  ctx.cursor.offset = rows.length < Number(params.page_size || 2000) ? 0 : offset + rows.length; // wraps around when done
}
