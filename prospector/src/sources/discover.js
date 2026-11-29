// Small-business discovery (alt finance) and IB company discovery from OpenStreetMap (Overpass) and Brave Search.
// Only businesses with their own website are yielded; the crawler then finds owners and contacts.
import { fetchText, fetchJson } from '../http.js';
import { setting } from '../db.js';
import { domainOf, discoverWebsite } from '../crawl.js';

const OVERPASS = 'https://overpass-api.de/api/interpreter';
// Largest states first (D-10). Excluded states (e.g. TX for alt finance, D-16) are skipped at run time.
export const STATE_ORDER = 'CA,TX,FL,NY,PA,IL,OH,GA,NC,MI,NJ,VA,WA,AZ,TN,MA,IN,MO,MD,WI,CO,MN,SC,AL,LA,KY,OR,OK,CT,UT,IA,NV,AR,KS,MS,NM,NE,ID,WV,HI,NH,ME,MT,RI,DE,SD,ND,AK,DC,VT,WY'.split(',');

export const GROUPS = {
  trades: ['craft~"^(hvac|plumber|roofer|electrician|carpenter|painter|builder|gardener|tiler|insulation|glaziery|stonemason)$"', 'office~"^(construction_company|contractor)$"', 'shop=trade'],
  food: ['amenity~"^(restaurant|fast_food|cafe|bar|pub|ice_cream|food_court)$"', 'shop~"^(bakery|butcher|deli|confectionery)$"'],
  auto: ['shop~"^(car_repair|car|tyres|car_parts|motorcycle|truck|towing)$"', 'amenity~"^(car_wash|vehicle_inspection)$"', 'craft=car_painter', 'office~"^(moving_company|logistics)$"'],
  beauty: ['shop~"^(hairdresser|beauty|massage|tattoo|nail_salon)$"', 'leisure=fitness_centre', 'amenity=spa'],
  medical: ['amenity~"^(dentist|doctors|clinic|veterinary)$"', 'healthcare~"^(dentist|doctor|clinic|physiotherapist|optometrist)$"'],
  retail: ['shop~"^(furniture|hardware|doityourself|clothes|jewelry|florist|pet|garden_centre|electronics|appliance|bicycle)$"'],
  // IB presets: industrial and professional firms.
  ib_industrial: ['man_made=works', 'industrial', 'craft~"^(metal_construction|brewery|winery|distillery|sawmill)$"', 'shop=wholesale'],
  ib_services: ['office~"^(company|engineer|architect|it|consulting|logistics|insurance)$"'],
};

export function overpassQuery(state, group) {
  const lines = (GROUPS[group] || []).map((f) => `  nwr[${f.replace(/~/, '~').replace(/=/, '=')}][~"^(website|contact:website|url)$"~"."](area.s);`.replace('nwr[industrial]', 'nwr["industrial"]'));
  return `[out:json][timeout:180];\narea["ISO3166-2"="US-${state}"][admin_level=4]->.s;\n(\n${lines.join('\n')}\n);\nout center tags qt;`;
}

export function elementToCandidate(el, group, signal) {
  const t = el.tags || {};
  const website = t.website || t['contact:website'] || t.url;
  if (!t.name || !website || t.brand || t['brand:wikidata']) return null; // chains: the franchisor owns the site
  const category = t.craft || t.shop || t.amenity || t.office || t.healthcare || t.leisure || t.industrial || t.man_made || group;
  return {
    external_key: `osm:${el.type}${el.id}`, signal_type: signal,
    signal_summary: `${t.name} (${String(category).replace(/_/g, ' ')}, ${t['addr:city'] || ''} ${t['addr:state'] || ''}): local business with its own website`,
    evidence: { source: 'OpenStreetMap', osm: `https://www.openstreetmap.org/${el.type}/${el.id}`, category, opening_hours: t.opening_hours || '', website },
    company: { name: t.name, address: [t['addr:housenumber'], t['addr:street']].filter(Boolean).join(' '), city: t['addr:city'] || '', state: (t['addr:state'] || '').toUpperCase(), zip: String(t['addr:postcode'] || '').slice(0, 5), phone: t.phone || t['contact:phone'] || '', website },
    person: null,
    facts: { category, group, hasHours: !!t.opening_hours, hasPhone: !!(t.phone || t['contact:phone']) },
  };
}

// Overpass: rotates through state x category group, a few pairs per run. params: { groups, states, batch = 3, signal }
export async function* osm(params, ctx) {
  const groups = params.groups || ['trades', 'food', 'auto', 'beauty', 'medical', 'retail'];
  const excluded = new Set(ctx.excludedStates || []);
  const states = (params.states || STATE_ORDER).filter((s) => !excluded.has(s));
  const signal = params.signal || 'small_business';
  let si = Number(ctx.cursor.state_idx || 0), gi = Number(ctx.cursor.group_idx || 0);
  for (let n = 0; n < Number(params.batch || 3); n++) {
    if (si >= states.length) si = 0; // continuous rotation
    const state = states[si], group = groups[gi];
    const r = await fetchText(OVERPASS, { method: 'POST', body: new URLSearchParams({ data: overpassQuery(state, group) }).toString(), headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' }, timeout: 200000, gap: 10000, maxBytes: 200_000_000, retries: 1 });
    if (r.ok) {
      let data; try { data = JSON.parse(r.text); } catch { data = { elements: [] }; }
      for (const el of data.elements || []) {
        const c = elementToCandidate(el, group, signal);
        if (!c) continue;
        if (!c.company.state) c.company.state = state;
        if (excluded.has(c.company.state)) continue;
        yield c;
      }
    } else if (r.status === 429 || r.status === 504 || r.status === 0) {
      throw new Error(`Overpass ${r.status || r.error} for ${state}/${group}; will retry next run`);
    }
    gi++; if (gi >= groups.length) { gi = 0; si++; }
    ctx.cursor.state_idx = si; ctx.cursor.group_idx = gi;
  }
}

// Brave Search: "<category> <city> <state>" queries -> business websites. params: { queries: ["hvac contractor"], cities: ["Hartford CT"], max_queries = 20, signal }
export async function* brave(params, ctx) {
  const key = setting('brave_api_key', '');
  if (!key) return; // optional source: needs a free Brave Search API key in Settings
  const excluded = new Set(ctx.excludedStates || []);
  const pairs = [];
  for (const city of params.cities || []) for (const q of params.queries || []) pairs.push(`${q} ${city}`);
  let i = Number(ctx.cursor.i || 0);
  for (let n = 0; n < Number(params.max_queries || 20) && pairs.length; n++, i++) {
    const q = pairs[i % pairs.length];
    const st = (q.match(/\b([A-Z]{2})$/) || [])[1] || '';
    if (excluded.has(st)) continue;
    let res;
    try { res = await fetchJson(`https://api.search.brave.com/res/v1/web/search?count=10&q=${encodeURIComponent(q)}`, { headers: { 'X-Subscription-Token': key }, gap: 1100 }); }
    catch (e) { if (/429/.test(e.message)) break; throw e; }
    for (const r of res.web?.results || []) {
      const d = domainOf(r.url);
      const name = String(r.title || '').split(/[|\-–—:]/)[0].trim();
      if (!d || !name || name.length > 60) continue;
      const site = await discoverWebsite({ name, website: r.url });
      if (!site) continue;
      yield {
        external_key: `web:${site.domain}`, signal_type: params.signal || 'small_business',
        signal_summary: `${name} (${q}): business found by web search with its own website`,
        evidence: { source: 'Brave Search', query: q, url: r.url },
        company: { name, state: st, website: site.url },
        person: null, facts: { group: 'search', query: q },
      };
    }
  }
  ctx.cursor.i = i;
}
