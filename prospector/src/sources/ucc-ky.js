// Kentucky UCC: every filing is readable by its sequential internal ID (free; debtor, secured party, collateral).
import * as cheerio from 'cheerio';
import { fetchText } from '../http.js';
import { uccCore } from './ucc-core.js';

const START = 'https://web.sos.ky.gov/ftucc/search.aspx';
const usDate = (s) => { const m = String(s).match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/); return m ? `${m[3]}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}` : ''; };

export function parseKyFiling(html, id) {
  if (!/NAMES/.test(html)) return null;
  const $ = cheerio.load(html.replace(/<br\s*\/?>/gi, '\n'));
  const parties = { Debtor: [], 'Secured Party': [] };
  $('tr').each((_, tr) => {
    const cells = $(tr).children('td').map((__, td) => $(td).text()).get();
    if (cells.length < 3) return;
    const head = cells[0].split('\n').map((x) => x.trim()).filter(Boolean);
    if (head.length >= 2 && parties[head[0]]) parties[head[0]].push({ name: head.slice(1).join(' '), date: cells[1].trim(), address: cells[2] });
  });
  const d = parties.Debtor[0]; const sp = parties['Secured Party'][0];
  if (!d || !sp) return null;
  const lines = d.address.split('\n').map((x) => x.trim()).filter(Boolean);
  const last = lines.at(-1) || ''; const m = last.match(/^(.*?)\s+([A-Z]{2})\s+(\d{5})/);
  const type = /Initial financing Statement/i.test(html) ? 'Initial' : (/termination/i.test(html) ? 'Termination' : 'Other');
  return { filing: String(id), type, lien: 'UCC', date: usDate(d.date), debtor: d.name, address: lines.slice(0, -1).join(', '), city: m ? m[1] : '', state: m ? m[2] : 'KY', zip: m ? m[3] : '', secured: sp.name };
}

async function base() {
  const r = await fetchText(START, { gap: 3000 });
  return r.url.replace(/search\.aspx.*$/i, '');
}
async function getFiling(b, id) {
  const r = await fetchText(`${b}search.aspx?filing=${id}`, { gap: Number(process.env.PROSPECTOR_HTTP_GAP_MS ? 0 : 2500), retries: 1 });
  return r.ok ? parseKyFiling(r.text, id) : null;
}

// params: { start_id, max_ids = 400, miss_limit = 40, categories, max_debtors }
export async function* uccKentucky(params, ctx) {
  const b = await base();
  let id = Number(ctx.cursor.last_id || 0);
  if (!id) {
    // Find the newest filing ID: gallop forward from a known recent ID, then step back.
    id = Number(params.start_id || 1665000);
    while (await getFiling(b, id + 1000)) id += 1000;
  }
  const rows = []; let misses = 0; let n = 0; let lastFound = id;
  for (let cur = id + 1; n < Number(params.max_ids || 400) && misses < Number(params.miss_limit || 40); cur++, n++) {
    const f = await getFiling(b, cur);
    if (!f) { misses++; continue; }
    misses = 0; lastFound = cur;
    if (f.type === 'Initial') rows.push(f);
  }
  ctx.cursor.last_id = lastFound;
  yield* uccCore('ky', rows, { categories: params.categories, maxDebtors: params.max_debtors, excludedStates: ctx.excludedStates, skipSinceFilter: true });
}
