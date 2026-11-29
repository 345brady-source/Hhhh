// HNW retirees (D-17): owners who sold their company (FTC early-termination notices, M&A news feeds)
// and private-foundation trustees (IRS EO BMF). No Bloomberg (D-19).
import * as cheerio from 'cheerio';
import { fetchText, fetchJson, secUserAgent } from '../http.js';

const titleCase = (s) => String(s || '').toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase());
const FOREIGN = /\b(n\.?v\.?|s\.?a\.?|a\.?g\.?|s\.?e\.?|gmbh|s\.?p\.?a\.?|plc|ab|asa|oyj|k\.?k\.?)$/i;
const SPONSOR = /\b(fund|l\.?p\.?|lp|holdings,? l\.?p|capital partners|partners,? l\.?p|investors|acquisition corp|parent|topco|bidco|holdco|inc\. \(public\))\b/i;

// FTC early-termination notices: the acquired party is a company that was just sold. params: { pages = 2 }
export function parseFtcList(html) {
  const $ = cheerio.load(html);
  return $('article.node--type-early-termination-notice').map((_, a) => {
    const el = $(a);
    const items = (sel) => el.find(`${sel} .field__item`).map((__, x) => $(x).text().trim()).get();
    return { title: el.find('h3.node-title a').text().trim(), href: el.find('h3.node-title a').attr('href') || '', date: el.find('.field--name-field-date time').attr('datetime') || '', acquiring: items('.field--name-field-acquiring-party'), acquired: items('.field--name-field-acquired-party'), entities: items('.field--name-field-other-entities') };
  }).get();
}
// Public companies are skipped: there is no single owner/founder cashing out.
let publicNames;
export const normCo = (s) => String(s || '').toLowerCase().replace(/[,.]|\b(inc|incorporated|corp|corporation|co|company|ltd|llc|plc|holdings|group|the)\b/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
async function isPublic(name) {
  if (!publicNames) {
    try { const t = await fetchJson('https://www.sec.gov/files/company_tickers.json', { ua: secUserAgent() }); publicNames = new Set(Object.values(t).map((x) => normCo(x.title))); }
    catch { publicNames = new Set(); }
  }
  return publicNames.has(normCo(name));
}
export async function* ftcNotices(params, ctx) {
  const seenUntil = ctx.cursor.last_date || '';
  let newest = seenUntil;
  for (let page = 0; page < Number(params.pages || 2); page++) {
    const r = await fetchText(`https://www.ftc.gov/legal-library/browse/early-termination-notices?page=${page}`, { gap: 2500 });
    if (!r.ok) throw new Error(`FTC list ${r.status}`);
    const items = parseFtcList(r.text);
    if (!items.length) break;
    for (const it of items) {
      const date = it.date.slice(0, 10);
      if (date > newest) newest = date;
      if (seenUntil && date <= seenUntil) continue;
      const looksPerson = (n) => /^[A-Z][a-z'’-]+(\s+[A-Z]\.?)?\s+[A-Z][a-z'’-]+$/.test(n.trim()) && !/\b(inc|llc|corp|group|holdings|partners|capital|company|co)\b/i.test(n);
      const people = it.acquired.filter(looksPerson);
      const companies = [...new Set([...it.acquired.filter((n) => !looksPerson(n)), ...it.entities])].filter((t) => t && !SPONSOR.test(t) && !FOREIGN.test(t));
      for (const target of companies) {
        const seller = people[0];
        if (!seller && /\bholdings?\b/i.test(target)) continue; // carve-outs of larger groups: no founder
        if (await isPublic(target)) continue;
        const parts = seller ? seller.split(/\s+/) : [];
        yield {
          external_key: `ftc:${it.href.split('/').pop()}:${target.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 40)}`, signal_type: 'retiree_company_sold',
          signal_summary: `${seller ? `${seller} sold ` : ''}${target}${seller ? '' : ' was acquired'} ${seller ? 'to' : 'by'} ${it.acquiring.join(', ') || 'a buyer'} (FTC early termination ${date}); ${seller ? 'he/she' : 'its owner/founder'} likely has new liquidity`.replace('he/she', 'the seller'),
          evidence: { source: 'FTC early-termination notice', url: `https://www.ftc.gov${it.href}`, date, acquiring: it.acquiring, acquired: it.acquired, entities: it.entities },
          company: { name: target.replace(/,?\s*(inc|llc|corp|corporation|ltd)\.?$/i, '').trim() || target },
          person: seller ? { first_name: parts[0], last_name: parts.at(-1), full_name: seller, title: 'Owner (sold the company)' } : null,
          facts: { source: 'ftc', date, sellerNamed: !!seller },
        };
      }
    }
  }
  ctx.cursor.last_date = newest;
}

// M&A news feeds (RSS). Default feeds: PR Newswire, GlobeNewswire (Business Wire URL to be added on the server). No Bloomberg.
export const DEFAULT_ACQUISITION_FEEDS = [
  'https://www.prnewswire.com/rss/financial-services-latest-news/acquisitions-mergers-and-takeovers-list.rss',
  'https://www.globenewswire.com/RssFeed/subjectcode/27-Mergers%20And%20Acquisitions/feedTitle/GlobeNewswire%20-%20Mergers%20And%20Acquisitions',
];
const ACQ = [
  /^(.{2,80}?)\s+(?:acquires|has acquired|completes acquisition of|to acquire|agrees to acquire|announces acquisition of|announces the acquisition of)\s+(.{2,80}?)(?:,|\s+-|\s+–|\s+a\s|\s+an\s|\s+from\s|\s+for\s|\s+in\s|$)/i,
  /^(.{2,80}?)\s+(?:acquired by|sold to|joins|to be acquired by)\s+(.{2,80}?)(?:,|\s+-|\s+–|$)/i,
];
export function parseAcquisition(headline) {
  const h = String(headline).trim();
  let m = h.match(ACQ[0]);
  if (m) return { acquirer: m[1].trim(), target: m[2].trim() };
  m = h.match(ACQ[1]);
  if (m) return { acquirer: m[2].trim(), target: m[1].trim() };
  return null;
}
export function parseRss(xml) {
  const $ = cheerio.load(xml, { xmlMode: true });
  return $('item').map((_, i) => ({ title: $(i).find('title').first().text().trim(), link: $(i).find('link').first().text().trim(), date: $(i).find('pubDate').first().text().trim() })).get();
}
// params: { feeds: [...] }
export async function* acquisitionNews(params, ctx) {
  const feeds = (params.feeds || DEFAULT_ACQUISITION_FEEDS).filter((f) => f && !/bloomberg/i.test(f));
  const seen = new Set(ctx.cursor.seen || []);
  for (const url of feeds) {
    const r = await fetchText(url, { gap: 2000 });
    if (!r.ok) continue;
    for (const it of parseRss(r.text)) {
      if (seen.has(it.link)) continue; seen.add(it.link);
      const a = parseAcquisition(it.title);
      if (!a || SPONSOR.test(a.target) || a.target.split(' ').length > 8 || await isPublic(a.target)) continue;
      yield {
        external_key: `news:${a.target.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 50)}`, signal_type: 'retiree_company_sold',
        signal_summary: `${a.target} was acquired by ${a.acquirer} ("${it.title.slice(0, 140)}"); its owner/founder likely has new liquidity`,
        evidence: { source: 'news feed', feed: url, link: it.link, headline: it.title, date: it.date },
        company: { name: a.target.replace(/,?\s*(inc|llc|corp|corporation|ltd)\.?$/i, '').trim() }, person: null, facts: { source: 'news' },
      };
    }
  }
  ctx.cursor.seen = [...seen].slice(-3000);
}

// IRS EO Business Master File: private foundations with $1M+ assets; "in care of" often names a trustee.
const BUSINESS = /\b(llc|inc|corp|bank|trust co|trust company|cpa|cpas|llp|pllc|accounting|associates|foundation source|law|attorneys|advisors|wealth|management|services|group|office|n\.?a\.?)\b/i;
export function parseIco(ico) {
  let s = String(ico || '').replace(/^%\s*|^c\/o\s*/i, '').trim();
  const tm = s.match(/\s+(TRUSTEES?|TREASURER|PRESIDENT|DIRECTOR|SECRETARY|CHAIR(?:MAN)?|EXECUTOR|MANAGER|VP|TTEE|CO-?TRUSTEE)\b.*$/i);
  const title = tm ? tm[1] : '';
  if (tm) s = s.slice(0, tm.index);
  const joint = s.match(/^([A-Z][A-Z.'-]+)\s+(?:AND|&)\s+[A-Z][A-Z.'-]+\s+([A-Z][A-Z.'-]+)\b(.*)$/i); // "ROBERT AND JUDITH STURGIS" -> Robert Sturgis
  if (joint) s = `${joint[1]} ${joint[2]}${joint[3]}`;
  if (!s || BUSINESS.test(s)) return null;
  const m = s.match(/^([A-Z][A-Z.'-]+(?:\s+[A-Z]\.?)?(?:\s+[A-Z][A-Z.'-]+){1,2})(?:\s+(TRUSTEE|TREASURER|PRESIDENT|DIRECTOR|SECRETARY|CHAIR(?:MAN)?|EXECUTOR|MANAGER|VP|TTEE))?\b/i);
  if (!m) return null;
  const parts = m[1].split(/\s+/);
  const t = title || m[2] || '';
  return { first_name: titleCase(parts[0]), last_name: titleCase(parts.at(-1)), full_name: titleCase(m[1]), title: t ? titleCase(t.replace(/^TTEE$/i, 'Trustee')) : 'Foundation trustee' };
}
// params: { states: ['CT'], min_assets = 1000000, codes: ['02','03','04'] }
export async function* irsFoundations(params, ctx) {
  const states = (params.states || ['CT', 'NY', 'NJ', 'FL', 'CA', 'MA', 'PA', 'IL']).filter((s) => !(ctx.excludedStates || []).includes(s));
  let si = Number(ctx.cursor.state_idx || 0); if (si >= states.length) si = 0;
  const st = states[si];
  const res = await fetch(`https://www.irs.gov/pub/irs-soi/eo_${st.toLowerCase()}.csv`, { headers: { 'User-Agent': 'ProspectorBot/1.0' } });
  if (!res.ok) throw new Error(`IRS BMF ${st}: ${res.status}`);
  const text = new TextDecoder('latin1').decode(await res.arrayBuffer());
  const lines = text.split(/\r?\n/); const head = lines[0].split(',');
  const col = (n) => head.indexOf(n);
  const codes = new Set(params.codes || ['02', '03', '04']);
  const { parseCsvLine } = await import('./public.js');
  for (const line of lines.slice(1)) {
    if (!line) continue;
    const st0 = parseCsvLine(line); const f = [...st0.fields, st0.field]; // last field is left in .field
    const assets = Number(f[col('ASSET_AMT')] || 0);
    if (!codes.has(f[col('FOUNDATION')]) || assets < Number(params.min_assets || 1e6)) continue;
    const trustee = parseIco(f[col('ICO')]);
    if (!trustee) continue;
    const name = titleCase(f[col('NAME')]);
    yield {
      external_key: `bmf:${f[col('EIN')]}`, signal_type: 'retiree_foundation_trustee',
      signal_summary: `${trustee.full_name} (${trustee.title}) of ${name}, a private foundation with $${Math.round(assets / 1e6)}M in assets (${titleCase(f[col('CITY')])}, ${st})`,
      evidence: { source: 'IRS EO Business Master File', ein: f[col('EIN')], assets, foundation_code: f[col('FOUNDATION')], ico: f[col('ICO')] },
      company: { name, address: titleCase(f[col('STREET')]), city: titleCase(f[col('CITY')]), state: st, zip: String(f[col('ZIP')] || '').slice(0, 5) },
      person: trustee, facts: { assets },
    };
  }
  ctx.cursor.state_idx = si + 1;
}
