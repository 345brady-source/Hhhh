// State open-data connectors (Socrata). UCC lien filings become alt-finance signals:
// MCA positions and stacking, SBA (EIDL) liens, tax liens, equipment financing.
import { fetchJson } from '../http.js';
import { setting } from '../db.js';
import { uccCore, isoDay, daysAgo } from './ucc-core.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export function soql(domain, dataset, params) {
  const qs = new URLSearchParams(params);
  const token = setting('socrata_app_token', '');
  return fetchJson(`https://${domain}/resource/${dataset}.json?${qs}`, { headers: token ? { 'X-App-Token': token } : {}, gap: token ? 200 : 1200 });
}
export const esc = (s) => String(s).replace(/'/g, "''");

// Layouts: one row per filing (CT) or one row per party (OR).
export const UCC_LAYOUTS = {
  ct: {
    domain: 'data.ct.gov', dataset: 'xfev-8smz', date: 'dt_accept',
    newFilings: (since) => ({ $where: `${'dt_accept'} > '${since}' AND cd_flng_type = 'ORIG FIN STMT' AND debtor_nm_bus IS NOT NULL`, $order: 'dt_accept DESC', $limit: '5000' }),
    history: (debtor) => ({ $where: `debtor_nm_bus = '${esc(debtor)}' AND dt_accept > '${isoDay(daysAgo(400))}'`, $limit: '200' }),
    rows: (data) => data.map((r) => ({
      filing: r.id_lien_flng_nbr, type: r.cd_flng_type, status: r.lien_status, lien: r.tx_lien_descript, date: (r.dt_accept || '').slice(0, 10),
      debtor: r.debtor_nm_bus, address: [r.debtor_ad_str1, r.debtor_ad_str2].filter(Boolean).join(', '), city: r.debtor_ad_city, state: r.debtor_ad_state, zip: (r.debtor_ad_zip || '').slice(0, 5),
      secured: r.sec_party_nm_bus || [r.sec_party_nm_first, r.sec_party_nm_last].filter(Boolean).join(' '),
    })),
  },
  or: {
    domain: 'data.oregon.gov', dataset: 'snfi-f79b', date: 'filing_date',
    newFilings: () => ({ $limit: '50000' }),
    history: null,
    rows: (data) => {
      const byFile = new Map();
      for (const r of data) {
        const f = byFile.get(r.file_number) || { filing: r.file_number, type: r.file_type, lien: r.lien_type, date: (r.filing_date || '').slice(0, 10), secured: '' };
        if (/secured/i.test(r.party_type || '')) f.secured = f.secured || r.entity;
        else if (/debtor/i.test(r.party_type || '') && !f.debtor && !/individual|person/i.test(r.entity_type || '')) Object.assign(f, { debtor: r.entity, address: [r.mail_addr_1, r.mail_addr_2].filter(Boolean).join(', '), city: r.city_descr, state: r.st_cd_txt, zip: (r.zip_code_txt || '').slice(0, 5) });
        byFile.set(r.file_number, f);
      }
      return [...byFile.values()].filter((f) => f.debtor && f.secured && !/amend|termin|continu|release/i.test(f.type || ''));
    },
  },
};

// UCC connector for CT / OR open data. params: { state: 'ct'|'or', days, categories: [...], max_debtors }
export async function* ucc(params, ctx) {
  const st = params.state || 'ct';
  const L = UCC_LAYOUTS[st];
  if (!L) throw new Error(`No UCC layout for ${st}`);
  const since = ctx.cursor.last_date || isoDay(daysAgo(Number(params.days || 30)));
  const rows = L.rows(await soql(L.domain, L.dataset, L.newFilings(since)));
  const result = {};
  yield* uccCore(st, rows, {
    categories: params.categories, since, maxDebtors: params.max_debtors, excludedStates: ctx.excludedStates, skipSinceFilter: st === 'or', result,
    history: L.history ? async (d) => L.rows(await soql(L.domain, L.dataset, L.history(d.debtor))) : null,
  });
  ctx.cursor.last_date = result.newest || since;
}

// Generic Socrata dataset -> leads. params: { domain, dataset, where, order, date_field, days, signal, summary, map: { name, address, city, state, zip, phone, website, first_name, last_name, full_name, title, email } }
export async function* dataset(params, ctx) {
  const m = params.map || {};
  const since = ctx.cursor.last_date || (params.days ? isoDay(daysAgo(Number(params.days))) : '');
  const where = [params.where, params.date_field && since ? `${params.date_field} > '${since}'` : ''].filter(Boolean).join(' AND ');
  const q = { $limit: String(params.limit || 2000) };
  if (where) q.$where = where;
  if (params.order || params.date_field) q.$order = params.order || `${params.date_field} DESC`;
  const data = await soql(params.domain, params.dataset, q);
  let newest = since;
  const pick = (r, f) => (f ? (Array.isArray(f) ? f.map((x) => r[x]).filter(Boolean).join(' ') : r[f]) : '') || '';
  for (const r of data) {
    if (params.date_field && r[params.date_field] > newest) newest = String(r[params.date_field]).slice(0, 10);
    const name = pick(r, m.name);
    if (!name) continue;
    const full = pick(r, m.full_name) || [pick(r, m.first_name), pick(r, m.last_name)].filter(Boolean).join(' ');
    const parts = full.trim().split(/\s+/);
    const fill = (t) => String(t || '').replace(/\{(\w+)\}/g, (_, k) => r[k] ?? '');
    yield {
      external_key: `soc:${params.dataset}:${r[params.id_field || ':id'] || name + ':' + pick(r, m.zip)}`,
      signal_type: params.signal || 'registry_record',
      signal_summary: params.summary ? fill(params.summary) : name,
      evidence: { dataset: `https://${params.domain}/d/${params.dataset}`, record: r },
      company: { name, address: pick(r, m.address), city: pick(r, m.city), state: pick(r, m.state) || params.default_state || '', zip: String(pick(r, m.zip)).slice(0, 5), phone: pick(r, m.phone), website: pick(r, m.website) },
      person: parts.length >= 2 ? { first_name: parts[0], last_name: parts[parts.length - 1], full_name: full.trim(), title: pick(r, m.title), email: pick(r, m.email) } : null,
      facts: { record: r },
    };
  }
  ctx.cursor.last_date = newest;
}
