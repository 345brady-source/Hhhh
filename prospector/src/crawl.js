// Website discovery and deep crawl for firm and officer contact details.
import * as cheerio from 'cheerio';
import { fetchText, allowedByRobots, fetchJson } from './http.js';
import { setting } from './db.js';
import { extractPeopleWithClaude } from './ai.js';

// Pages worth visiting, in priority order.
const PAGE_HINTS = [
  [/contact|get-in-touch|reach-us|locations?/i, 10],
  [/team|our-people|people|staff|leadership|management|executives?|officers|board|directors|partners|principals|attorneys|professionals|advisors|founders|meet|bios?|who-we-are/i, 9],
  [/about|company|our-story|history|firm|overview/i, 7],
];
const MAX_PAGES = 16;
const AGGREGATORS = /(facebook|linkedin|twitter|x|instagram|youtube|yelp|bbb|google|bing|yahoo|mapquest|manta|bizapedia|opencorporates|dnb|zoominfo|crunchbase|bloomberg|indeed|glassdoor|wikipedia|amazon|apple|yellowpages|chamberofcommerce|buzzfile|sec|wix|squarespace|godaddy|wordpress|tiktok|pinterest|angi|houzz|thumbtack|nextdoor)\.(com|org|gov|net)$/i;

const SUFFIXES = /\b(l\.?l\.?c|inc|incorporated|corp|corporation|co|company|ltd|limited|l\.?p|llp|pllc|pc|p\.c|pa|plc|group|holdings?|the|and|&|of|dba|enterprises?|services?|usa|us|na)\b\.?/gi;
export function nameTokens(name) {
  return String(name || '').toLowerCase().replace(/[’']/g, '').replace(SUFFIXES, ' ').replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((t) => t.length > 1);
}

export function domainOf(url) {
  try { return new URL(/^https?:/i.test(url) ? url : 'https://' + url).hostname.replace(/^www\./, '').toLowerCase(); } catch { return ''; }
}

// Candidate domains from a company name: "Acme Roofing & Supply LLC" -> acmeroofing.com, acmeroofingsupply.com, acme-roofing.com ...
export function guessDomains(name) {
  const t = nameTokens(name);
  if (!t.length) return [];
  const bases = new Set([t.join(''), t.slice(0, 2).join(''), t.slice(0, 3).join(''), t.join('-'), t.slice(0, 2).join('-'), t[0]].filter((b) => b.length >= 4));
  const out = [];
  for (const b of bases) for (const tld of ['com', 'net', 'co', 'us', 'biz']) out.push(`${b}.${tld}`);
  return [...new Set(out)].slice(0, 18);
}

// How well a fetched homepage matches the company we are looking for (0-100).
export function matchScore(html, company) {
  const $ = cheerio.load(html);
  const title = $('title').text().toLowerCase();
  const text = (title + ' ' + $('body').text()).toLowerCase().replace(/\s+/g, ' ').slice(0, 200000);
  const toks = nameTokens(company.name);
  if (!toks.length) return 0;
  const hit = toks.filter((t) => text.includes(t)).length / toks.length;
  let s = hit * 60;
  if (toks.every((t) => title.includes(t))) s += 15;
  if (company.city && text.includes(company.city.toLowerCase())) s += 10;
  if (company.zip && text.includes(String(company.zip).slice(0, 5))) s += 10;
  const phone = String(company.phone || '').replace(/\D/g, '').slice(-10);
  if (phone.length === 10 && text.replace(/\D/g, '').includes(phone)) s += 25;
  if (/domain (is )?for sale|buy this domain|parked|coming soon|hugedomains|sedo|dan\.com/i.test(text.slice(0, 4000))) s = 0;
  return Math.min(100, Math.round(s));
}

async function trySite(domain, company) {
  for (const url of [`https://${domain}/`, `https://www.${domain}/`, `http://${domain}/`]) {
    const r = await fetchText(url, { timeout: 10000, retries: 0, gap: 300 });
    if (r.ok && r.text.length > 150) {
      const finalDomain = domainOf(r.url);
      if (AGGREGATORS.test(finalDomain)) return null;
      return { domain: finalDomain, url: r.url, html: r.text, score: matchScore(r.text, company) };
    }
    if (r.status === 0 && /ENOTFOUND|EAI_AGAIN/.test(r.error || '')) return null;
  }
  return null;
}

// Optional search API for domain discovery (Brave Search; free tier with an API key).
async function searchDomains(company) {
  const key = setting('brave_api_key', '');
  if (!key) return [];
  const q = [company.name, company.city, company.state].filter(Boolean).join(' ');
  try {
    const r = await fetchJson(`https://api.search.brave.com/res/v1/web/search?count=8&q=${encodeURIComponent(q)}`, { headers: { 'X-Subscription-Token': key }, gap: 1100 });
    return (r.web?.results || []).map((x) => domainOf(x.url)).filter((d) => d && !AGGREGATORS.test(d));
  } catch { return []; }
}

// Find the company's website. Returns { domain, url, evidence } or null.
export async function discoverWebsite(company, extraDomains = []) {
  const known = [company.website, ...extraDomains].map(domainOf).filter((d) => d && !AGGREGATORS.test(d));
  const tried = new Set();
  const attempt = async (d, minScore, why) => {
    if (!d || tried.has(d)) return null; tried.add(d);
    const site = await trySite(d, company);
    if (site && site.score >= minScore) return { domain: site.domain, url: site.url, html: site.html, evidence: `${why}; homepage match ${site.score}/100` };
    return null;
  };
  for (const d of known) { const r = await attempt(d, 20, 'listed in source data'); if (r) return r; }
  for (const d of await searchDomains(company)) { const r = await attempt(d, 45, 'search result'); if (r) return r; }
  for (const d of guessDomains(company.name)) { const r = await attempt(d, 55, 'name-based domain'); if (r) return r; }
  return null;
}

// ---------- extraction ----------
const EMAIL_RE = /[a-z0-9][a-z0-9._%+-]{0,63}@[a-z0-9.-]+\.[a-z]{2,24}/gi;
const PHONE_RE = /(?:\+?1[\s.-]?)?\(?([2-9]\d{2})\)?[\s.-]?(\d{3})[\s.-]?(\d{4})\b/g;
export const TITLE_RE = /\b(chief [a-z]+ officer|ceo|cfo|coo|cto|cmo|president|vice president|vp|founder|co-founder|owner|co-owner|principal|managing (?:partner|director|member)|partner|chair(?:man|woman)?|general manager|director|treasurer|secretary|controller|head of [a-z ]+|executive director|managing member|member|manager|broker|attorney|physician|dds|dmd|md|cpa)\b/i;

function decodeCfEmail(hex) {
  const key = parseInt(hex.slice(0, 2), 16); let out = '';
  for (let i = 2; i < hex.length; i += 2) out += String.fromCharCode(parseInt(hex.slice(i, i + 2), 16) ^ key);
  return out;
}

export function deobfuscate(text) {
  return text
    .replace(/\s*[\[(\{]\s*at\s*[\])\}]\s*|\s+at\s+(?=[a-z0-9-]+\s*(?:[\[(\{]\s*dot|\.))/gi, '@')
    .replace(/\s*[\[(\{]\s*dot\s*[\])\}]\s*/gi, '.');
}

const cleanEmail = (e) => e.toLowerCase().replace(/^mailto:/, '').split('?')[0].replace(/[.,;:]+$/, '').trim();
const fmtPhone = (a, b, c) => `(${a}) ${b}-${c}`;

function splitName(full) {
  const parts = full.replace(/\b(dr|mr|mrs|ms|esq|jr|sr|ii|iii|iv|md|dds|dmd|cpa|phd|mba|jd)\.?\b/gi, '').replace(/,.*$/, '').trim().split(/\s+/).filter(Boolean);
  if (parts.length < 2) return null;
  return { first_name: cap(parts[0]), last_name: cap(parts[parts.length - 1]), full_name: parts.map(cap).join(' ') };
}
const cap = (s) => s.length <= 3 && s === s.toUpperCase() && /\./.test(s) ? s : s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
const looksLikeName = (s) => /^[A-Z][a-zA-Z'’.-]+(?:\s+[A-Z][a-zA-Z'’.-]*\.?){1,3}(?:,?\s+(?:Jr|Sr|II|III|IV|MD|DDS|DMD|CPA|Esq|PhD)\.?)?$/.test(s.trim()) && s.length <= 40 && !TITLE_RE.test(s) && !/\b(Our|The|About|Contact|Team|Meet|Services|Home|Read|More|Click|View|Learn|LLC|Inc|Group|Company|Street|Suite|Road|Avenue)\b/.test(s);

// Pull emails, phones and people (name + title + email) from one page.
export function extractFromHtml(html, pageUrl, siteDomain) {
  // Space out adjacent tags so "Office Manager</p><a>tray@" doesn't become "Managertray@".
  const $ = cheerio.load(String(html).replace(/>(?=<)/g, '> '));
  const emails = new Set(); const phones = new Set(); const people = [];
  $('[data-cfemail]').each((_, el) => { try { emails.add(decodeCfEmail($(el).attr('data-cfemail'))); } catch {} });
  $('a[href^="mailto:"]').each((_, el) => emails.add(cleanEmail($(el).attr('href'))));
  $('a[href^="tel:"]').each((_, el) => { const d = $(el).attr('href').replace(/\D/g, '').slice(-10); if (d.length === 10) phones.add(fmtPhone(d.slice(0, 3), d.slice(3, 6), d.slice(6))); });

  // JSON-LD (Organization / Person / LocalBusiness)
  $('script[type="application/ld+json"]').each((_, el) => {
    let data; try { data = JSON.parse($(el).text()); } catch { return; }
    const walk = (o) => {
      if (!o || typeof o !== 'object') return;
      if (Array.isArray(o)) return o.forEach(walk);
      if (o.email) emails.add(cleanEmail(String(o.email)));
      if (o.telephone) { const d = String(o.telephone).replace(/\D/g, '').slice(-10); if (d.length === 10) phones.add(fmtPhone(d.slice(0, 3), d.slice(3, 6), d.slice(6))); }
      const type = [].concat(o['@type'] || []).join(' ');
      if (/Person/.test(type) && o.name) { const n = splitName(String(o.name)); if (n) people.push({ ...n, title: String(o.jobTitle || ''), email: o.email ? cleanEmail(String(o.email)) : '', source: 'json-ld ' + pageUrl }); }
      for (const v of Object.values(o)) if (typeof v === 'object') walk(v);
    };
    walk(data);
  });

  $('script,style,noscript,svg').remove();
  const bodyText = deobfuscate($('body').text().replace(/\s+/g, ' '));
  for (const m of bodyText.match(EMAIL_RE) || []) emails.add(cleanEmail(m));
  for (const m of bodyText.matchAll(PHONE_RE)) phones.add(fmtPhone(m[1], m[2], m[3]));

  // Team cards: blocks that contain a name-like heading and a title line.
  const cardSel = '[class*=team],[class*=staff],[class*=member],[class*=person],[class*=people],[class*=bio],[class*=leader],[class*=profile],[class*=executive],[class*=attorney],[class*=doctor],[class*=provider],article,li,.card';
  $(cardSel).each((_, el) => {
    const card = $(el);
    const text = card.text().replace(/\s+/g, ' ').trim();
    if (text.length > 600 || text.length < 5) return;
    let name = '';
    card.find('h1,h2,h3,h4,h5,h6,strong,b,.name,[class*=name]').each((_, h) => { const t = $(h).text().replace(/\s+/g, ' ').trim(); if (!name && looksLikeName(t)) name = t; });
    if (!name) return;
    const tm = text.replace(name, ' ').match(TITLE_RE);
    if (!tm) return;
    const n = splitName(name); if (!n) return;
    const titleLine = (text.replace(name, '').split(/[|\n•·]/).map((s) => s.trim()).find((s) => TITLE_RE.test(s)) || tm[0]).slice(0, 80);
    const mail = card.find('a[href^="mailto:"]').attr('href');
    people.push({ ...n, title: titleLine, email: mail ? cleanEmail(mail) : '', source: pageUrl });
  });

  // "Jane Smith, President" / "Jane Smith - Founder & CEO" in plain text.
  const inline = /([A-Z][a-z]+(?:\s+[A-Z]\.)?\s+[A-Z][a-zA-Z'’-]+)\s*(?:,|–|—|-|\|)\s*((?:[A-Z][a-zA-Z&]+\s*){0,4}(?:CEO|CFO|COO|President|Founder|Owner|Principal|Partner|Managing (?:Partner|Director|Member)|Chairman|Director|Vice President|General Manager))/g;
  for (const m of bodyText.matchAll(inline)) { const n = splitName(m[1]); if (n && looksLikeName(m[1])) people.push({ ...n, title: m[2].trim(), email: '', source: pageUrl }); }

  const valid = [...emails].filter((e) => /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,24}$/.test(e));
  const onSite = valid.filter((e) => !siteDomain || e.endsWith('@' + siteDomain) || e.split('@')[1].endsWith('.' + siteDomain));
  const offSite = valid.filter((e) => !onSite.includes(e));
  return { emails: onSite, offSiteEmails: offSite, phones: [...phones], people, text: bodyText };
}

// Links on a page that point to contact/team/about pages of the same site, best first.
export function rankLinks(html, baseUrl, siteDomain) {
  const $ = cheerio.load(html); const seen = new Map();
  $('a[href]').each((_, el) => {
    let href = $(el).attr('href'); const label = $(el).text().trim().slice(0, 60);
    if (!href || /^(mailto:|tel:|javascript:|#)/i.test(href)) return;
    let u; try { u = new URL(href, baseUrl); } catch { return; }
    if (domainOf(u.href) !== siteDomain) return;
    if (/\.(pdf|jpe?g|png|gif|zip|docx?|xlsx?|mp4|mp3)$/i.test(u.pathname)) return;
    u.hash = '';
    const key = u.href.replace(/\/$/, '');
    let score = 0;
    for (const [re, w] of PAGE_HINTS) if (re.test(u.pathname) || re.test(label)) score = Math.max(score, w);
    if (score && (!seen.has(key) || seen.get(key) < score)) seen.set(key, score);
  });
  return [...seen.entries()].sort((a, b) => b[1] - a[1]).map(([u]) => u);
}

async function sitemapUrls(origin, siteDomain) {
  const r = await fetchText(origin + '/sitemap.xml', { timeout: 8000, retries: 0 });
  if (!r.ok) return [];
  const locs = [...r.text.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map((m) => m[1]);
  return locs.filter((u) => domainOf(u) === siteDomain && PAGE_HINTS.some(([re]) => re.test(new URL(u).pathname))).slice(0, 20);
}

// Crawl one site: homepage + sitemap + contact/team/about pages (and one level of links from them).
export async function crawlSite(start, { homepageHtml } = {}) {
  const startUrl = /^https?:/.test(start) ? start : `https://${start}/`;
  const siteDomain = domainOf(startUrl);
  const origin = new URL(startUrl).origin;
  const visited = new Set(); const queue = [startUrl];
  const emails = new Set(); const phones = new Set(); const people = []; const texts = [];
  let first = true; let homeText = '';
  for (const u of await sitemapUrls(origin, siteDomain)) queue.push(u);
  while (queue.length && visited.size < MAX_PAGES) {
    const url = queue.shift();
    const key = url.replace(/\/$/, '');
    if (visited.has(key)) continue;
    visited.add(key);
    if (!(await allowedByRobots(url))) continue;
    let html;
    if (first && homepageHtml) html = homepageHtml;
    else { const r = await fetchText(url, { timeout: 12000, retries: 1 }); if (!r.ok) continue; html = r.text; }
    const x = extractFromHtml(html, url, siteDomain);
    if (first) homeText = x.text.slice(0, 8000);
    x.emails.forEach((e) => emails.add(e)); x.phones.forEach((p) => phones.add(p)); people.push(...x.people);
    if (!first) texts.push({ url, text: x.text.slice(0, 6000) });
    for (const link of rankLinks(html, url, siteDomain)) if (!visited.has(link)) (first ? queue.push(link) : queue.length < 30 && queue.push(link));
    first = false;
  }
  // Ask Claude to read team/contact pages when the heuristics found no people.
  let aiPeople = [];
  if (!people.length && texts.length) aiPeople = await extractPeopleWithClaude(texts, siteDomain);
  return { domain: siteDomain, pages: [...visited], emails: [...emails], phones: [...phones], people: dedupePeople([...people, ...aiPeople]), text: [homeText, ...texts.map((t) => t.text)].join(' ').slice(0, 60000) };
}

export function dedupePeople(list) {
  const m = new Map();
  for (const p of list) {
    const k = p.full_name.toLowerCase();
    const prev = m.get(k);
    if (!prev) m.set(k, { ...p });
    else { if (!prev.email && p.email) prev.email = p.email; if ((!prev.title || prev.title.length > 60) && p.title) prev.title = p.title; }
  }
  return [...m.values()];
}

// ---------- email patterns ----------
const PATTERNS = {
  'first.last': (f, l) => `${f}.${l}`, 'first': (f) => f, 'flast': (f, l) => `${f[0]}${l}`, 'firstlast': (f, l) => `${f}${l}`,
  'first_last': (f, l) => `${f}_${l}`, 'firstl': (f, l) => `${f}${l[0]}`, 'f.last': (f, l) => `${f[0]}.${l}`, 'last': (f, l) => l, 'lastf': (f, l) => `${l}${f[0]}`,
};
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[^a-z]/g, '');

// Learn a domain's pattern from known name/email pairs.
export function detectPattern(people, domain) {
  const votes = {};
  for (const p of people) {
    if (!p.email || !p.email.endsWith('@' + domain)) continue;
    const local = p.email.split('@')[0]; const f = norm(p.first_name), l = norm(p.last_name);
    if (!f || !l) continue;
    for (const [k, fn] of Object.entries(PATTERNS)) if (fn(f, l) === local) votes[k] = (votes[k] || 0) + 1;
  }
  const best = Object.entries(votes).sort((a, b) => b[1] - a[1])[0];
  return best ? best[0] : '';
}

export function applyPattern(pattern, person, domain) {
  const f = norm(person.first_name), l = norm(person.last_name);
  if (!f || !l || !PATTERNS[pattern]) return '';
  return `${PATTERNS[pattern](f, l)}@${domain}`;
}

// Candidate addresses to test by SMTP when no pattern is known (most common first).
export function candidateEmails(person, domain) {
  return ['first.last', 'first', 'flast', 'firstlast', 'firstl'].map((p) => applyPattern(p, person, domain)).filter(Boolean);
}
