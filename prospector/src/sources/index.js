// Source registry: each type is an async generator of lead candidates.
import { get, run, json, now, log } from '../db.js';
import { ingest, excludedStates } from '../pipeline.js';
import { formD, form144, fullText } from './sec.js';
import { ucc, dataset } from './socrata.js';
import { nppes, usaspending, csv } from './public.js';
import { uccColorado } from './ucc-co.js';
import { ppp, f5500 } from './bulk.js';
import { osm, brave } from './discover.js';
import { npiIndividuals, licenses } from './people.js';
import { ftcNotices, acquisitionNews, irsFoundations } from './retiree.js';
import { uccKentucky } from './ucc-ky.js';
import { uccOregonPortal } from './ucc-or-portal.js';

export const SOURCE_TYPES = {
  formd: { run: formD, label: 'SEC Form D (private raises)', params: '{ days, mode: "operating" | "people", states: "CA,TX", include_funds }' },
  form144: { run: form144, label: 'SEC Form 144 (insider stock sales)', params: '{ days, min_value }' },
  fulltext: { run: fullText, label: 'SEC full-text search', params: '{ query, forms: "10-K,8-K", days, signal, label }' },
  ucc: { run: ucc, label: 'State UCC liens (MCA / tax / SBA)', params: '{ state: "ct" | "or", days, categories: ["mca","mca_representative","tax","sba","equipment"] }' },
  ucc_co: { run: uccColorado, label: 'Colorado UCC liens (open data)', params: '{ days, categories, max_debtors, include_individuals, history }', ucc_state: 'CO' },
  ucc_ky: { run: uccKentucky, label: 'Kentucky UCC liens (filing-by-ID feed)', params: '{ start_id, max_ids, miss_limit, categories }', ucc_state: 'KY' },
  ucc_or_portal: { run: uccOregonPortal, label: 'Oregon UCC portal sweep by funder name', params: '{ days, funders: [...], include_agents, max_liens, categories }', ucc_state: 'OR' },
  ppp: { run: ppp, label: 'SBA PPP loans $150K+ (middle-market companies with size estimate)', params: '{ states, naics_prefixes, min_loan, bands: ["lmm","mm"], max }' },
  f5500: { run: f5500, label: 'DOL Form 5500 retirement plans (headcount -> size)', params: '{ year, min_participants, states, bands, max }' },
  osm: { run: osm, label: 'OpenStreetMap businesses with websites (state by state)', params: '{ groups: ["trades","food","auto","beauty","medical","retail"], states, batch, signal }' },
  brave: { run: brave, label: 'Brave Search business discovery (needs free API key)', params: '{ queries: ["hvac contractor"], cities: ["Hartford CT"], max_queries, signal }' },
  npi1: { run: npiIndividuals, label: 'NPPES individual doctors and dentists (nationwide)', params: '{ professions: ["orthopaedic","dentist",...], states, batch }' },
  licenses: { run: licenses, label: 'State license lists (NY attorneys, CT licenses)', params: '{ preset: "ny_attorneys"|"ct_licenses", credentials, statuses, admitted_before, issued_before, page_size }' },
  ftc: { run: ftcNotices, label: 'FTC early-termination notices (companies just sold)', params: '{ pages }' },
  acq_news: { run: acquisitionNews, label: 'M&A news feeds: PR Newswire, GlobeNewswire, Business Wire (no Bloomberg)', params: '{ feeds: ["https://...rss"] }' },
  irs_bmf: { run: irsFoundations, label: 'IRS private foundations $1M+ (trustees)', params: '{ states, min_assets, codes }' },
  socrata: { run: dataset, label: 'Any state open-data dataset (Socrata)', params: '{ domain, dataset, where, date_field, signal, summary, map: { name, address, city, state, zip, phone, website, first_name, last_name, title, email } }' },
  nppes: { run: nppes, label: 'NPPES NPI (medical/dental practice owners)', params: '{ taxonomies: [...], states: [...], cities: [...], signal }' },
  usaspending: { run: usaspending, label: 'USAspending federal contracts', params: '{ days, min_amount, max_amount, states, signal }' },
  csv: { run: csv, label: 'CSV file (URL or upload)', params: '{ url | file, map: {...}, filters: { col: "regex" }, min: { col: n }, signal, summary }' },
};

export async function runSource(source) {
  const type = SOURCE_TYPES[source.type];
  if (!type) throw new Error(`Unknown source type ${source.type}`);
  const ctx = { cursor: json(source.cursor, {}), deskId: source.desk_id, excludedStates: excludedStates(source.desk_id) };
  const params = json(source.params, {});
  let found = 0, created = 0, qualified = 0;
  run("UPDATE sources SET last_status = 'running', run_now = 0 WHERE id = ?", source.id);
  try {
    for await (const c of type.run(params, ctx)) {
      found++;
      const r = ingest(source.desk_id, source.id, c);
      if (r.created) { created++; if (r.status !== 'disqualified') qualified++; }
      if (found % 50 === 0) run('UPDATE sources SET last_status = ? WHERE id = ?', `running: ${found} records, ${created} new`, source.id);
      const live = get('SELECT enabled FROM sources WHERE id = ?', source.id);
      if (!live?.enabled) break;
    }
    run('UPDATE sources SET last_run_at = ?, last_status = ?, last_count = ?, cursor = ? WHERE id = ?', now(), `ok: ${found} records, ${created} new leads (${qualified} qualified)`, created, JSON.stringify(ctx.cursor), source.id);
    log(source.desk_id, 'source', `${source.name}: ${found} records, ${created} new leads`);
  } catch (e) {
    run('UPDATE sources SET last_run_at = ?, last_status = ?, cursor = ? WHERE id = ?', now(), `error: ${e.message}`.slice(0, 500), JSON.stringify(ctx.cursor), source.id);
    log(source.desk_id, 'source_error', `${source.name}: ${e.message}`, 'error');
  }
  return { found, created, qualified };
}
