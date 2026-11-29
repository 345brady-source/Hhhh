// Colorado UCC liens from open data (data.colorado.gov), four datasets joined on fileid:
// filings wffy-3uut, debtors 8upq-58vz, secured parties ap62-sav4 (collateral 4am6-w6u4 not needed).
import { soql, esc } from './socrata.js';
import { uccCore, isoDay, daysAgo } from './ucc-core.js';
import { classifySecuredParty } from '../mca.js';

const D = 'data.colorado.gov';
const chunks = (a, n) => { const out = []; for (let i = 0; i < a.length; i += n) out.push(a.slice(i, i + n)); return out; };
const inList = (ids) => ids.map((i) => `'${esc(i)}'`).join(',');
const partyName = (p) => p.organizationname || [p.firstname, p.lastname].filter(Boolean).join(' ');

async function byFileIds(dataset, ids) {
  const out = [];
  for (const c of chunks([...new Set(ids)], 100)) out.push(...await soql(D, dataset, { $where: `fileid in (${inList(c)})`, $limit: '5000' }));
  return out;
}

// Build normalized rows (one per filing) from filings + secured parties + debtors.
async function rowsFor(filings, wanted, includeIndividuals) {
  const secured = await byFileIds('ap62-sav4', filings.map((f) => f.fileid));
  const spBy = new Map();
  for (const s of secured) if (!spBy.has(s.fileid)) spBy.set(s.fileid, partyName(s));
  const keep = filings.filter((f) => {
    const sp = spBy.get(f.fileid) || (/irs/i.test(f.documenttype || '') ? 'Internal Revenue Service' : '');
    f._secured = sp;
    return sp && wanted.has(classifySecuredParty(sp));
  });
  const debtors = await byFileIds('8upq-58vz', keep.map((f) => f.fileid));
  const dBy = new Map();
  for (const d of debtors) if (!dBy.has(d.fileid)) dBy.set(d.fileid, d);
  const rows = [];
  for (const f of keep) {
    const d = dBy.get(f.fileid);
    if (!d) continue;
    if (!d.organizationname && !includeIndividuals) continue;
    rows.push({ filing: f.fileid, type: f.transactiontype, lien: f.documenttype, date: String(f.filingdate || '').slice(0, 10), debtor: (d.organizationname || partyName(d)).replace(/\s*\(state id[^)]*\)/i, '').trim(), address: [d.address1, d.address2].filter(Boolean).join(', '), city: d.city, state: d.state, zip: String(d.zipcode || '').slice(0, 5), secured: f._secured });
  }
  return rows;
}

export async function* uccColorado(params, ctx) {
  const wanted = new Set(params.categories || ['mca', 'mca_representative', 'tax', 'sba']);
  const since = ctx.cursor.last_date || isoDay(daysAgo(Number(params.days || 30)));
  const filings = await soql(D, 'wffy-3uut', { $where: `filingdate > '${since}' AND transactiontype = 'Initial Filing' AND documenttype in ('UCC financing statement','IRS tax lien')`, $order: 'filingdate', $limit: '5000' });
  const rows = await rowsFor(filings, wanted, !!params.include_individuals);
  const result = {};
  yield* uccCore('co', rows, {
    categories: [...wanted], since, maxDebtors: params.max_debtors || 200, excludedStates: ctx.excludedStates, result,
    // Stacking: other filings against the same debtor name in the last ~13 months.
    history: params.history === false ? null : async (d) => {
      const others = await soql(D, '8upq-58vz', { $where: `organizationname = '${esc(d.debtor)}'`, $limit: '200' });
      const ids = others.map((o) => o.fileid);
      if (!ids.length) return null;
      const fl = (await byFileIds('wffy-3uut', ids)).filter((f) => f.transactiontype === 'Initial Filing' && String(f.filingdate) >= isoDay(daysAgo(400)));
      const sp = await byFileIds('ap62-sav4', fl.map((f) => f.fileid));
      const spBy = new Map(sp.map((s) => [s.fileid, partyName(s)]));
      return fl.map((f) => ({ filing: f.fileid, type: f.transactiontype, lien: f.documenttype, date: String(f.filingdate).slice(0, 10), secured: spBy.get(f.fileid) || '' })).filter((x) => x.secured);
    },
  });
  ctx.cursor.last_date = String(filings.at(-1)?.filingdate || since).slice(0, 10);
}
