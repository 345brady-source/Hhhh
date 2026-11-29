// SEC EDGAR connectors: Form D raises (IB growth + HNW executives), Form 144 insider sales (HNW),
// and saved full-text searches for special situations (IB distress / strategic alternatives).
import { fetchJson, fetchText, secUserAgent } from '../http.js';

const FTS = 'https://efts.sec.gov/LATEST/search-index';
const day = (d) => d.toISOString().slice(0, 10);
const daysAgo = (n) => new Date(Date.now() - n * 86400000);

export function xmlTag(xml, tag) {
  const m = xml.match(new RegExp(`<(?:\\w+:)?${tag}>([\\s\\S]*?)</(?:\\w+:)?${tag}>`));
  return m ? m[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().replace(/&amp;/g, '&').replace(/&apos;/g, "'").replace(/&quot;/g, '"') : '';
}
export function xmlBlocks(xml, tag) {
  return [...xml.matchAll(new RegExp(`<(?:\\w+:)?${tag}>([\\s\\S]*?)</(?:\\w+:)?${tag}>`, 'g'))].map((m) => m[1]);
}
const num = (s) => { const n = Number(String(s || '').replace(/[^0-9.]/g, '')); return Number.isFinite(n) ? n : 0; };
const money = (n) => n >= 1e9 ? `$${(n / 1e9).toFixed(1)}B` : n >= 1e6 ? `$${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `$${Math.round(n / 1e3)}K` : `$${Math.round(n)}`;

const secGet = (url) => fetchText(url, { ua: secUserAgent(), headers: { Accept: 'application/xml,application/json,text/html' } });

// Full-text search, all pages (100 hits per page).
export async function* ftsHits({ forms, q = '', start, end, max = 2000 }) {
  let from = 0;
  for (;;) {
    const qs = new URLSearchParams({ forms, dateRange: 'custom', startdt: day(start), enddt: day(end), from: String(from) });
    if (q) qs.set('q', q);
    const r = await fetchJson(`${FTS}?${qs}`, { ua: secUserAgent() });
    const hits = r.hits?.hits || [];
    for (const h of hits) yield h;
    from += hits.length;
    if (!hits.length || from >= Math.min(r.hits.total?.value || 0, max)) break;
  }
}

function docUrl(hit) {
  const [adsh, file] = hit._id.split(':');
  const cik = Number((hit._source.ciks || [])[hit._source.ciks.length - 1] || 0);
  return { adsh, cik, url: `https://www.sec.gov/Archives/edgar/data/${cik}/${adsh.replace(/-/g, '')}/${file}` };
}

const subCache = new Map();
export async function companyInfo(cik) {
  const k = String(Number(cik));
  if (subCache.has(k)) return subCache.get(k);
  let info = {};
  try {
    const s = await fetchJson(`https://data.sec.gov/submissions/CIK${k.padStart(10, '0')}.json`, { ua: secUserAgent() });
    const b = s.addresses?.business || {};
    info = { name: s.name, website: s.website || s.investorWebsite || '', phone: s.phone || '', address: [b.street1, b.street2].filter(Boolean).join(', '), city: b.city || '', state: b.stateOrCountry || '', zip: b.zipCode || '', sic: s.sicDescription || '', tickers: s.tickers || [], category: s.category || '' };
  } catch { info = {}; }
  subCache.set(k, info);
  return info;
}

const titleCase = (s) => s.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase());

export function parseFormD(xml) {
  const issuer = xmlBlocks(xml, 'primaryIssuer')[0] || '';
  const addr = xmlBlocks(issuer, 'issuerAddress')[0] || '';
  const offering = xmlBlocks(xml, 'offeringData')[0] || '';
  const persons = xmlBlocks(xml, 'relatedPersonInfo').map((p) => ({
    first_name: titleCase(xmlTag(p, 'firstName')), last_name: titleCase(xmlTag(p, 'lastName')),
    relationships: xmlBlocks(p, 'relationship').map((r) => r.trim()),
    clarification: xmlTag(p, 'relationshipClarification'),
  })).filter((p) => p.first_name && p.last_name);
  const recipients = xmlBlocks(xml, 'recipient').map((r) => xmlTag(r, 'recipientName')).filter((n) => n && !/^none$/i.test(n));
  return {
    name: xmlTag(issuer, 'entityName'), entityType: xmlTag(issuer, 'entityType'), yearOfInc: xmlTag(issuer, 'value') || xmlTag(issuer, 'yearOfInc'),
    phone: xmlTag(issuer, 'issuerPhoneNumber'), address: [xmlTag(addr, 'street1'), xmlTag(addr, 'street2')].filter(Boolean).join(', '),
    city: titleCase(xmlTag(addr, 'city')), state: xmlTag(addr, 'stateOrCountry'), zip: xmlTag(addr, 'zipCode'),
    industry: xmlTag(offering, 'industryGroupType'), fundType: xmlTag(offering, 'investmentFundType'),
    revenueRange: xmlTag(offering, 'revenueRange'), navRange: xmlTag(offering, 'aggregateNetAssetValueRange'),
    isAmendment: /<isAmendment>\s*true/i.test(offering), securities: xmlBlocks(offering, 'typesOfSecuritiesOffered').join(' '),
    totalOffering: num(xmlTag(offering, 'totalOfferingAmount')), totalSold: num(xmlTag(offering, 'totalAmountSold')),
    remaining: xmlTag(offering, 'totalRemaining'), indefinite: /Indefinite/i.test(xmlTag(offering, 'totalOfferingAmount')),
    minimum: num(xmlTag(offering, 'minimumInvestmentAccepted')), investors: num(xmlTag(offering, 'totalNumberAlreadyInvested')),
    firstSale: xmlTag(offering, 'dateOfFirstSale'), recipients, persons,
  };
}

const POOLED = /Pooled Investment Fund/i;
const FUND_NAME = /\b(fund|funds|feeder|master|spv|series [a-z0-9]+|capital partners|investors,? (llc|lp|l\.p\.)|co-?invest|opportunit(y|ies) (fund|lp)|l\.?p\.?$)\b/i;
const ENTITY = /\b(llc|l\.p\.|lp|inc|corp|fund|trust|partners|holdings|capital|ltd|limited|management|fundo|s\.a\.|u\/a|dtd|foundation|stichting|estate|family|and|&)\b/i;

// "Smith, John A." and EDGAR's all-caps "SMITH JOHN A" are last-name-first; "John A. Smith" is not.
export function splitPersonName(raw) {
  const s = String(raw || '').replace(/\b(jr|sr|ii|iii|iv|md|phd|esq)\.?$/i, '').trim();
  let parts, lastFirst;
  if (s.includes(',')) { const [l, f] = s.split(',', 2); parts = [l.trim(), ...f.trim().split(/\s+/)]; lastFirst = true; }
  else { parts = s.split(/\s+/); lastFirst = parts.length >= 2 && s === s.toUpperCase(); }
  parts = parts.filter((p) => p.replace(/\./g, '').length > 1 || parts.length === 2);
  if (parts.length < 2) return { first: '', last: '' };
  return lastFirst ? { first: titleCase(parts[1]), last: titleCase(parts[0]) } : { first: titleCase(parts[0]), last: titleCase(parts[parts.length - 1]) };
}

// Form D: new private raises. mode 'operating' (IB: companies raising capital) or 'people' (HNW: execs and promoters).
export async function* formD(params, ctx) {
  const days = Number(params.days || 7);
  const start = ctx.cursor.last_date ? new Date(Math.max(new Date(ctx.cursor.last_date) - 86400000, daysAgo(days))) : daysAgo(days);
  const states = (params.states || '').split(',').map((s) => s.trim().toUpperCase()).filter(Boolean);
  let newest = ctx.cursor.last_date || '';
  for await (const hit of ftsHits({ forms: 'D', start, end: new Date(), max: Number(params.max || 1500) })) {
    const src = hit._source;
    if (src.file_date > newest) newest = src.file_date;
    if (states.length && !src.biz_states?.some((s) => states.includes(s))) continue;
    const { adsh, url } = docUrl(hit);
    const r = await secGet(url);
    if (!r.ok) continue;
    const d = parseFormD(r.text);
    if (!d.name || d.isAmendment && params.skip_amendments !== false) continue;
    const pooled = POOLED.test(d.industry) || FUND_NAME.test(d.name);
    const company = { name: d.name, address: d.address, city: d.city, state: d.state, zip: d.zip, phone: d.phone, cik: String(Number(src.ciks[0])) };
    const evidence = { filing: `https://www.sec.gov/Archives/edgar/data/${company.cik}/${adsh.replace(/-/g, '')}/`, filed: src.file_date, form: src.form, industry: d.industry, revenue: d.revenueRange, offering: d.totalOffering, sold: d.totalSold, remaining: d.remaining, investors: d.investors, minimum: d.minimum, placement_agents: d.recipients, year_of_inc: d.yearOfInc, exemptions: src.items };
    const raise = d.indefinite ? 'an open-ended raise' : `a ${money(d.totalOffering)} raise`;
    if (params.mode === 'people') {
      for (const p of d.persons) {
        if (!p.relationships.some((x) => /Executive Officer|Director|Promoter/i.test(x))) continue;
        yield {
          external_key: `formd:${adsh}:${p.first_name}:${p.last_name}`, signal_type: pooled ? 'formd_fund_principal' : 'formd_executive',
          signal_summary: `${p.first_name} ${p.last_name} (${p.relationships.join(', ')}) at ${d.name}, which filed Form D for ${raise}${d.totalSold ? `, ${money(d.totalSold)} sold` : ''}`,
          evidence: { ...evidence, relationship: p.relationships, clarification: p.clarification },
          company, person: { first_name: p.first_name, last_name: p.last_name, full_name: `${p.first_name} ${p.last_name}`, title: p.clarification || p.relationships.join(', ') },
          facts: { pooled, offering: d.totalOffering, sold: d.totalSold, indefinite: d.indefinite, revenue: d.revenueRange, relationship: p.relationships.join(','), industry: d.industry },
        };
      }
    } else {
      if (pooled && params.include_funds !== true) continue;
      const lead = d.persons.find((p) => p.relationships.some((x) => /Executive Officer/i.test(x))) || d.persons[0];
      yield {
        external_key: `formd:${adsh}`, signal_type: 'formd_raise',
        signal_summary: `${d.name} (${d.industry || 'private company'}, ${d.city || ''} ${d.state || ''}) filed Form D for ${raise}${d.totalSold ? `, ${money(d.totalSold)} sold so far` : ''}${d.recipients.length ? `, placement agent: ${d.recipients.join(', ')}` : ', no placement agent'}`,
        evidence, company,
        person: lead ? { first_name: lead.first_name, last_name: lead.last_name, full_name: `${lead.first_name} ${lead.last_name}`, title: lead.clarification || lead.relationships.join(', ') } : null,
        facts: { pooled, offering: d.totalOffering, sold: d.totalSold, indefinite: d.indefinite, revenue: d.revenueRange, noAgent: !d.recipients.length, industry: d.industry, investors: d.investors },
      };
    }
  }
  ctx.cursor.last_date = newest;
}

// Form 144: notice of a proposed sale of restricted or control stock, with the dollar value.
export async function* form144(params, ctx) {
  const days = Number(params.days || 3);
  const start = ctx.cursor.last_date ? new Date(Math.max(new Date(ctx.cursor.last_date) - 86400000, daysAgo(days))) : daysAgo(days);
  const minValue = Number(params.min_value || 1000000);
  let newest = ctx.cursor.last_date || '';
  for await (const hit of ftsHits({ forms: '144', start, end: new Date(), max: Number(params.max || 3000) })) {
    const src = hit._source;
    if (src.file_date > newest) newest = src.file_date;
    const { adsh, url } = docUrl(hit);
    const r = await secGet(url);
    if (!r.ok) continue;
    const x = r.text;
    const seller = xmlTag(x, 'nameOfPersonForWhoseAccountTheSecuritiesAreToBeSold');
    const rel = xmlBlocks(x, 'relationshipToIssuer').map((s) => s.trim()).join(', ');
    const value = xmlBlocks(x, 'aggregateMarketValue').reduce((a, b) => a + num(b), 0);
    if (!seller || value < minValue) continue;
    if (ENTITY.test(seller) && params.include_entities !== true) continue;
    const issuerCik = xmlTag(x, 'issuerCik');
    const info = issuerCik ? await companyInfo(issuerCik) : {};
    const issuer = xmlTag(x, 'issuerName') || info.name;
    // EDGAR's conformed name for the filer ("BENTLEY GREGORY S") is always last-name-first.
    const idx = (src.ciks || []).findIndex((c) => Number(c) !== Number(issuerCik));
    const conformed = idx >= 0 ? String(src.display_names?.[idx] || '').replace(/\s*\(CIK[^)]*\)\s*$/, '').trim() : '';
    const { first, last } = conformed && !ENTITY.test(conformed) ? splitPersonName(conformed.includes(',') ? conformed : conformed.replace(/^(\S+)\s+/, '$1, ')) : splitPersonName(seller);
    if (!first || !last) continue;
    yield {
      external_key: `f144:${adsh}`, signal_type: /former (officer|director)/i.test(rel) ? 'retiree_former_officer' : 'form144_sale',
      signal_summary: `${first} ${last} (${rel || 'insider'} of ${issuer}) filed to sell about ${money(value)} of stock around ${xmlTag(x, 'approxSaleDate')}`,
      evidence: { filing: url, filed: src.file_date, issuer, relationship: rel, value, sale_date: xmlTag(x, 'approxSaleDate'), broker: xmlTag(xmlBlocks(x, 'brokerOrMarketmakerDetails')[0] || '', 'name') },
      company: { name: issuer, address: info.address || '', city: info.city || '', state: info.state || '', zip: info.zip || '', phone: info.phone || xmlTag(x, 'issuerContactPhone'), website: info.website || '', cik: String(Number(issuerCik || 0)) },
      person: { first_name: first, last_name: last, full_name: `${first} ${last}`, title: rel },
      facts: { value, relationship: rel },
    };
  }
  ctx.cursor.last_date = newest;
}

// Saved full-text search: any phrase in any form type, e.g. "substantial doubt" in 10-K (going concern).
export async function* fullText(params, ctx) {
  const days = Number(params.days || 30);
  const start = ctx.cursor.last_date ? new Date(Math.max(new Date(ctx.cursor.last_date) - 86400000, daysAgo(days))) : daysAgo(days);
  let newest = ctx.cursor.last_date || '';
  const seen = new Set();
  for await (const hit of ftsHits({ forms: params.forms || '10-K', q: params.query, start, end: new Date(), max: Number(params.max || 500) })) {
    const src = hit._source;
    if (src.file_date > newest) newest = src.file_date;
    const cik = String(Number(src.ciks?.[0] || 0));
    if (!cik || seen.has(cik)) continue;
    seen.add(cik);
    const info = await companyInfo(cik);
    if (!info.name) continue;
    const { url } = docUrl(hit);
    yield {
      external_key: `fts:${params.signal || 'special'}:${cik}`, signal_type: params.signal || 'special_situation',
      signal_summary: `${info.name}${info.tickers?.length ? ` (${info.tickers.join(', ')})` : ''}: ${params.label || params.query} in its ${src.form} filed ${src.file_date}`,
      evidence: { filing: url, filed: src.file_date, form: src.form, query: params.query, sic: info.sic, category: info.category },
      company: { name: info.name, address: info.address, city: info.city, state: info.state, zip: info.zip, phone: info.phone, website: info.website, cik },
      person: null,
      facts: { form: src.form, category: info.category, public: !!info.tickers?.length },
    };
  }
  ctx.cursor.last_date = newest;
}
