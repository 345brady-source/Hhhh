// One implementation of UCC grouping, stacking and signals, shared by every state adapter (D-08).
import { classifySecuredParty } from '../mca.js';
import { nameTokens } from '../crawl.js';

export const PRIORITY = ['mca_stack', 'mca_position', 'tax_lien', 'sba_loan', 'equipment_finance'];
export const SIGNAL_FOR = { mca: 'mca_position', mca_representative: 'mca_position', tax: 'tax_lien', sba: 'sba_loan', equipment: 'equipment_finance' };
export const LABEL = { mca_stack: 'stacked merchant cash advances', mca_position: 'a merchant cash advance', tax_lien: 'a tax lien', sba_loan: 'an SBA loan (UCC lien by the SBA)', equipment_finance: 'equipment financing' };
export const isoDay = (d) => d.toISOString().slice(0, 10);
export const daysAgo = (n) => new Date(Date.now() - n * 86400000);
const BIZ = /\b(llc|l\.l\.c|inc|corp|corporation|co|company|ltd|lp|llp|pllc|pc|p\.c|pa|group|holdings|services|enterprises|associates|partners|trust|farms?|construction|contractors?|trucking|transport|restaurant|auto|motors|dental|medical|clinic|properties|realty|industries|solutions|systems|supply|store|shop|market|cafe|grill|pizza|salon|church)\b/i;
// "Collin R Corbin" / "Smith, John A" are people, not businesses.
export const looksPersonal = (name) => { const n = String(name).trim(); return !BIZ.test(n) && (/^[A-Za-z'’-]+\s+[A-Za-z]\.?\s+[A-Za-z'’-]+(\s+(jr|sr|ii|iii|iv)\.?)?$/i.test(n) || /^[A-Za-z'’-]+,\s*[A-Za-z'’-]+(\s+[A-Za-z]\.?)?$/.test(n)); };
export const normDebtor = (s) => nameTokens(s).join('') || String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

// rows: [{ filing, type, lien, date, debtor, address, city, state, zip, secured }]
// opts: { categories, since, history: async (debtorRow) => rows|null, maxDebtors, excludedStates, skipSinceFilter }
// Returns (via opts.result) the newest filing date seen.
export async function* uccCore(stateCode, rows, opts = {}) {
  const wanted = new Set(opts.categories || ['mca', 'mca_representative', 'tax', 'sba']);
  const excluded = new Set((opts.excludedStates || []).map((s) => s.toUpperCase()));
  const since = opts.since || '';
  let newest = since;
  const debtors = new Map();
  for (const r of rows) {
    if (r.date > newest) newest = r.date;
    if (!opts.skipSinceFilter && since && r.date <= since) continue;
    if (!r.debtor || excluded.has(String(r.state || '').toUpperCase())) continue;
    if (opts.includeIndividuals !== true && looksPersonal(r.debtor)) continue;
    const cat = classifySecuredParty(r.secured);
    if (!wanted.has(cat)) continue;
    const key = normDebtor(r.debtor) + ':' + r.zip;
    const d = debtors.get(key) || { ...r, filings: [] };
    d.filings.push({ filing: r.filing, date: r.date, secured: r.secured, category: cat, lien: r.lien });
    debtors.set(key, d);
  }
  if (opts.result) opts.result.newest = newest;
  let n = 0;
  for (const d of debtors.values()) {
    if (++n > Number(opts.maxDebtors || 400)) break;
    let history = d.filings;
    if (opts.history) {
      try {
        const h = await opts.history(d);
        if (h && h.length) history = h.filter((x) => !/release|termin/i.test(x.type || '')).map((x) => ({ filing: x.filing, date: x.date, secured: x.secured, category: classifySecuredParty(x.secured), lien: x.lien }));
      } catch { /* keep new filings only */ }
    }
    const mca = history.filter((f) => f.category === 'mca' || f.category === 'mca_representative');
    const funders = new Set(mca.map((f) => String(f.secured).toLowerCase().replace(/[^a-z]/g, '').slice(0, 18)));
    const recentMca = mca.filter((f) => f.date >= isoDay(daysAgo(200)));
    const cats = new Set(d.filings.map((f) => f.category));
    let signal = recentMca.length >= 2 && funders.size >= 2 ? 'mca_stack' : null;
    if (!signal) signal = PRIORITY.find((s) => [...cats].some((c) => SIGNAL_FOR[c] === s));
    if (!signal) continue; // category with no alt-finance signal (e.g. bank loans)
    yield {
      external_key: `ucc:${stateCode}:${normDebtor(d.debtor)}:${d.zip}`,
      signal_type: signal,
      signal_summary: `${d.debtor} (${d.city || ''}, ${d.state || ''}): ${LABEL[signal]}${signal === 'mca_stack' ? ` — ${recentMca.length} MCA filings from ${funders.size} funders in the last ~6 months` : ''}; latest filing ${d.filings[0].date} by ${d.filings[0].secured}`,
      evidence: { state: stateCode, filings: history.slice(0, 25), new_filings: d.filings },
      company: { name: d.debtor, address: d.address, city: d.city, state: d.state, zip: d.zip },
      person: null,
      facts: { mcaCount: mca.length, recentMca: recentMca.length, funders: funders.size, hasTax: history.some((f) => f.category === 'tax'), hasSba: history.some((f) => f.category === 'sba'), representativeOnly: mca.length > 0 && mca.every((f) => f.category === 'mca_representative'), latest: d.filings[0].date },
    };
  }
}
