// Oregon UCC portal: search by secured-party name (registered agents + MCA funders), then read each lien's debtor.
import * as cheerio from 'cheerio';
import { session, hiddenField } from '../http.js';
import { all, json } from '../db.js';
import { uccCore, isoDay, daysAgo } from './ucc-core.js';
import { classifySecuredParty } from '../mca.js';

const H = 'https://secure.sos.state.or.us/ucc/';
const AGENTS = ['CORPORATION SERVICE COMPANY', 'C T CORPORATION SYSTEM', 'FIRST CORPORATE SOLUTIONS'];
const mdY = (d) => `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}/${d.getFullYear()}`;
const iso = (s) => { const m = String(s).match(/(\d{2})-(\d{2})-(\d{4})/); return m ? `${m[3]}-${m[1]}-${m[2]}` : ''; };

// Legal names of MCA funders actually seen on filings (CT/CO/KY leads), so the portal's prefix match works.
export function observedFunders(limit = 25) {
  const counts = new Map();
  for (const r of all("SELECT evidence FROM leads WHERE signal_type IN ('mca_stack','mca_position') ORDER BY id DESC LIMIT 3000")) {
    for (const f of json(r.evidence, {}).filings || []) if (f.category === 'mca') counts.set(f.secured, (counts.get(f.secured) || 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([n]) => n.replace(/,?\s*(llc|inc|corp|l\.?p\.?)\.?$/i, '').trim());
}

export function parseOrResults(html) {
  const $ = cheerio.load(html);
  return $('#securedTable tr').map((_, tr) => {
    const td = $(tr).find('td').map((__, c) => $(c).text().replace(/\s+/g, ' ').trim()).get();
    return td.length >= 5 && /^\d+$/.test(td[2]) ? { secured: td[0], lien: td[2], type: td[3], date: iso(td[4]) } : null;
  }).get().filter(Boolean);
}

const SUFFIX = /\b(ST|STREET|AVE|AVENUE|RD|ROAD|DR|DRIVE|BLVD|LN|LANE|WAY|HWY|HIGHWAY|CT|COURT|PL|PLACE|PKWY|CIR|TER|LOOP|TRL|SQ|PIKE)\b\.?(\s+(SUITE|STE|UNIT|APT|#)\s*[\w-]+)?/gi;
export function splitAddress(line) {
  const m = String(line).trim().match(/^(.*)\s+([A-Z]{2})\s+(\d{5})(?:-\d{4})?$/);
  if (!m) return { address: line, city: '', state: '', zip: '' };
  const head = m[1]; let cut = -1;
  for (const s of head.matchAll(SUFFIX)) cut = s.index + s[0].length;
  if (cut < 0) { const box = head.match(/^(P\.?\s?O\.?\s+BOX\s+\w+)\s+(.*)$/i); if (box) return { address: box[1], city: box[2], state: m[2], zip: m[3] }; const w = head.split(' '); return { address: w.slice(0, -1).join(' '), city: w.at(-1), state: m[2], zip: m[3] }; }
  return { address: head.slice(0, cut).trim(), city: head.slice(cut).trim(), state: m[2], zip: m[3] };
}

export function parseOrDetail(html) {
  const $ = cheerio.load(html);
  const name = $('td.dName').first().text().trim();
  if (!name) return null;
  return { debtor: name, ...splitAddress($('td.dAddress').first().text().replace(/\s+/g, ' ')) };
}

// params: { days = 14, funders: [...], include_agents = true, max_liens = 150, categories }
export async function* uccOregonPortal(params, ctx) {
  const s = session({ gap: 3000 });
  let page = await s.get(H + 'searchHome.action');
  if (page.blocked) throw new Error('Oregon portal returned a bot-protection page');
  let token = hiddenField(page.text, 'CSRFToken');
  const names = [...new Set([...(params.include_agents === false ? [] : AGENTS), ...(params.funders || []), ...observedFunders()])];
  const end = new Date(); const start = daysAgo(Number(params.days || 14));
  const liens = new Map();
  for (const name of names) {
    const r = await s.post(H + 'nsSearch.action', { nonStandardEntityType: 'Organization', nonStandardSearchOrgName: name, assocNameType: 'Search by Secured Party', lapseStatus: 'statusUnlapsed', beginningDate: mdY(start), endingDate: mdY(end), CSRFToken: token, 'action:nsSearch': 'Search' }, { referer: H + 'searchHome.action' });
    if (r.blocked) throw new Error('Oregon portal blocked the search (WAF)');
    token = hiddenField(r.text, 'CSRFToken') || token;
    for (const row of parseOrResults(r.text)) if (!liens.has(row.lien) && row.type === 'UCC') liens.set(row.lien, row);
  }
  const wanted = new Set(params.categories || ['mca', 'mca_representative', 'tax', 'sba']);
  const rows = [];
  for (const row of [...liens.values()].filter((l) => wanted.has(classifySecuredParty(l.secured))).slice(0, Number(params.max_liens || 150))) {
    const d = await s.post(H + 'doFileNumberSearch.action', { 'lien.fileNumber': row.lien, CSRFToken: token }, { referer: H + 'nsSearch.action' });
    const det = parseOrDetail(d.text);
    if (det) rows.push({ filing: row.lien, type: 'Initial', lien: 'UCC', date: row.date, secured: row.secured, ...det });
  }
  yield* uccCore('or', rows, { categories: [...wanted], maxDebtors: params.max_debtors, excludedStates: ctx.excludedStates, skipSinceFilter: true });
  ctx.cursor.last_run = isoDay(end);
}
