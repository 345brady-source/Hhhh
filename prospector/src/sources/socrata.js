// State open-data connectors (Socrata). UCC lien filings become alt-finance signals:
// MCA positions and stacking, SBA (EIDL) liens, tax liens, equipment financing.
import { fetchJson } from '../http.js';
import { setting } from '../db.js';
import { classifySecuredParty } from '../mca.js';
import { nameTokens } from '../crawl.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function soql(domain, dataset, params) {
  const qs = new URLSearchParams(params);
  const token = setting('socrata_app_token', '');
  return fetchJson(`https://${domain}/resource/${dataset}.json?${qs}`, { headers: token ? { 'X-App-Token': token } : {}, gap: token ? 200 : 1200 });
}
const isoDay = (d) => d.toISOString().slice(0, 10);
const daysAgo = (n) => new Date(Date.now() - n * 86400000);
const esc = (s) => String(s).replace(/'/g, "''");
const normDebtor = (s) => nameTokens(s).join('') || String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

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

const PRIORITY = ['mca_stack', 'mca_position', 'tax_lien', 'sba_loan', 'equipment_finance'];
const SIGNAL_FOR = { mca: 'mca_position', mca_representative: 'mca_position', tax: 'tax_lien', sba: 'sba_loan', equipment: 'equipment_finance' };
const LABEL = { mca_stack: 'stacked merchant cash advances', mca_position: 'a merchant cash advance', tax_lien: 'a tax lien', sba_loan: 'an SBA loan (UCC lien by the SBA)', equipment_finance: 'equipment financing' };

// UCC connector. params: { state: 'ct'|'or', days, categories: [...], max_debtors }
export async function* ucc(params, ctx) {
  const L = UCC_LAYOUTS[params.state || 'ct'];
  if (!L) throw new Error(`No UCC layout for ${params.state}`);
  const wanted = new Set(params.categories || ['mca', 'mca_representative', 'tax', 'sba']);
  const since = ctx.cursor.last_date || isoDay(daysAgo(Number(params.days || 30)));
  const rows = L.rows(await soql(L.domain, L.dataset, L.newFilings(since)));
  let newest = ctx.cursor.last_date || '';
  const debtors = new Map();
  for (const r of rows) {
    if (r.date > newest) newest = r.date;
    if (r.date <= since && params.state !== 'or') continue;
    const cat = classifySecuredParty(r.secured);
    if (!wanted.has(cat)) continue;
    const key = normDebtor(r.debtor) + ':' + r.zip;
    const d = debtors.get(key) || { ...r, filings: [] };
    d.filings.push({ filing: r.filing, date: r.date, secured: r.secured, category: cat, lien: r.lien });
    debtors.set(key, d);
  }
  let n = 0;
  for (const d of debtors.values()) {
    if (++n > Number(params.max_debtors || 400)) break;
    // Look back ~13 months for other positions on the same debtor (stacking).
    let history = d.filings;
    if (L.history) {
      try {
        const h = L.rows(await soql(L.domain, L.dataset, L.history(d.debtor)));
        history = h.filter((x) => !/release|termin/i.test(x.type || '')).map((x) => ({ filing: x.filing, date: x.date, secured: x.secured, category: classifySecuredParty(x.secured), lien: x.lien }));
      } catch { /* keep new filings only */ }
    }
    const mca = history.filter((f) => f.category === 'mca' || f.category === 'mca_representative');
    const funders = new Set(mca.map((f) => f.secured.toLowerCase().replace(/[^a-z]/g, '').slice(0, 18)));
    const recentMca = mca.filter((f) => f.date >= isoDay(daysAgo(200)));
    const cats = new Set(d.filings.map((f) => f.category));
    let signal = recentMca.length >= 2 && funders.size >= 2 ? 'mca_stack' : null;
    if (!signal) signal = PRIORITY.find((s) => [...cats].some((c) => SIGNAL_FOR[c] === s)) || 'mca_position';
    yield {
      external_key: `ucc:${params.state || 'ct'}:${normDebtor(d.debtor)}:${d.zip}`,
      signal_type: signal,
      signal_summary: `${d.debtor} (${d.city || ''}, ${d.state || ''}): ${LABEL[signal]}${signal === 'mca_stack' ? ` — ${recentMca.length} MCA filings from ${funders.size} funders in the last ~6 months` : ''}; latest filing ${d.filings[0].date} by ${d.filings[0].secured}`,
      evidence: { state: params.state || 'ct', filings: history.slice(0, 25), new_filings: d.filings },
      company: { name: d.debtor, address: d.address, city: d.city, state: d.state, zip: d.zip },
      person: null,
      facts: { mcaCount: mca.length, recentMca: recentMca.length, funders: funders.size, hasTax: history.some((f) => f.category === 'tax'), hasSba: history.some((f) => f.category === 'sba'), representativeOnly: mca.length > 0 && mca.every((f) => f.category === 'mca_representative'), latest: d.filings[0].date },
    };
    await sleep(0);
  }
  ctx.cursor.last_date = newest || since;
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
