// First-run defaults: the three desks, their sources, campaigns and email sequences. All editable in the UI.
import { get, all, run, json, setting, setSetting, migrateOnce } from './db.js';

const DESKS = [
  { id: 'alt_finance', name: 'Alternative Finance', min_score: 50, daily_cap: 150, excluded_states: 'TX' },
  { id: 'hnw', name: 'HNW Investors', min_score: 55, daily_cap: 100 },
  { id: 'ib', name: 'Investment Banking', min_score: 55, daily_cap: 100 },
];

const ALL_STATES = 'AL,AK,AZ,AR,CA,CO,CT,DE,DC,FL,GA,HI,ID,IL,IN,IA,KS,KY,LA,ME,MD,MA,MI,MN,MS,MO,MT,NE,NV,NH,NJ,NM,NY,NC,ND,OH,OK,OR,PA,RI,SC,SD,TN,TX,UT,VT,VA,WA,WV,WI,WY'.split(',');

// Default sources, keyed so existing installs get new ones (and deleted ones stay deleted).
export const DEFAULT_SOURCES = [
  // Alternative finance
  { key: 'alt.ucc.ct', desk: 'alt_finance', type: 'ucc', name: 'Connecticut UCC: MCA positions, stacking, tax and SBA liens', params: { state: 'ct', days: 30, categories: ['mca', 'mca_representative', 'tax', 'sba'] }, interval: 24, enabled: 1 },
  { key: 'alt.ucc.or', desk: 'alt_finance', type: 'ucc', name: 'Oregon UCC (monthly list): MCA, tax and SBA liens', params: { state: 'or', categories: ['mca', 'mca_representative', 'tax', 'sba'] }, interval: 168, enabled: 1 },
  { key: 'alt.usaspending', desk: 'alt_finance', type: 'usaspending', name: 'Federal contract winners (small businesses, $250K-$10M)', params: { days: 30, min_amount: 250000, max_amount: 10000000, signal: 'gov_contract' }, interval: 24, enabled: 1 },
  { key: 'alt.nppes.practices', desk: 'alt_finance', type: 'nppes', name: 'Dental & medical practices (equipment / working capital)', params: { taxonomies: ['Dentist', 'Orthodontics', 'Veterinarian'], states: ['CT', 'NY', 'NJ', 'FL'], signal: 'practice_owner' }, interval: 168, enabled: 0 },
  { key: 'alt.ucc.co', desk: 'alt_finance', type: 'ucc_co', name: 'Colorado UCC: MCA positions, stacking, tax and SBA liens', params: { days: 30, categories: ['mca', 'mca_representative', 'tax', 'sba'] }, interval: 24, enabled: 1 },
  { key: 'alt.ucc.ky', desk: 'alt_finance', type: 'ucc_ky', name: 'Kentucky UCC: new filings read by ID (MCA, tax, SBA)', params: { max_ids: 400, miss_limit: 40, categories: ['mca', 'mca_representative', 'tax', 'sba'] }, interval: 24, enabled: 1 },
  { key: 'alt.ucc.or.portal', desk: 'alt_finance', type: 'ucc_or_portal', name: 'Oregon UCC portal: sweep by MCA funder and agent names (off: state firewall blocks automated requests)', params: { days: 14, max_liens: 150, categories: ['mca', 'mca_representative', 'tax', 'sba'] }, interval: 72, enabled: 0 },
  { key: 'alt.osm.smallbiz', desk: 'alt_finance', type: 'osm', name: 'Small businesses online (OpenStreetMap: trades, food, auto, salons, medical, retail)', params: { groups: ['trades', 'food', 'auto', 'beauty', 'medical', 'retail'], batch: 3 }, interval: 1, enabled: 1 },
  { key: 'alt.brave.smallbiz', desk: 'alt_finance', type: 'brave', name: 'Small businesses by web search (Brave free tier; add key in Settings)', params: { queries: ['hvac contractor', 'plumbing company', 'roofing company', 'restaurant', 'auto repair shop', 'trucking company', 'hair salon', 'dental practice'], cities: ['Los Angeles CA', 'Miami FL', 'New York NY', 'Philadelphia PA', 'Chicago IL', 'Columbus OH', 'Atlanta GA', 'Charlotte NC', 'Detroit MI', 'Newark NJ'], max_queries: 60 }, interval: 24, enabled: 1 },
  // HNW investors
  { key: 'hnw.npi.physicians', desk: 'hnw', type: 'npi1', name: 'Physicians and surgeons, high-earning specialties (NPI, all states)', params: { professions: ['orthopaedic', 'plastic', 'dermatology', 'ophthalmology', 'cardiology', 'gastro', 'urology', 'neurosurgery', 'ent', 'anesthesiology'], batch: 1 }, interval: 2, enabled: 1 },
  { key: 'hnw.npi.dentists', desk: 'hnw', type: 'npi1', name: 'Dentists, orthodontists and oral surgeons (NPI, all states)', params: { professions: ['dentist', 'orthodontist', 'oral_surgeon'], batch: 1 }, interval: 2, enabled: 1 },
  { key: 'hnw.ny.attorneys', desk: 'hnw', type: 'licenses', name: 'Attorneys registered in New York (with firm)', params: { preset: 'ny_attorneys', page_size: 2000 }, interval: 6, enabled: 1 },
  { key: 'hnw.ct.licenses', desk: 'hnw', type: 'licenses', name: 'CT physicians, dentists, CPAs and engineers (state licenses)', params: { preset: 'ct_licenses', page_size: 2000 }, interval: 6, enabled: 1 },
  { key: 'hnw.retiree.ftc', desk: 'hnw', type: 'ftc', name: 'Retirees: owners of companies just sold (FTC early-termination notices)', params: { pages: 2 }, interval: 24, enabled: 1 },
  { key: 'hnw.retiree.news', desk: 'hnw', type: 'acq_news', name: 'Retirees: owners of companies just sold (M&A news feeds, no Bloomberg)', params: {}, interval: 12, enabled: 1 },
  { key: 'hnw.retiree.senior_attorneys', desk: 'hnw', type: 'licenses', name: 'Retirees: senior NY attorneys (admitted 35+ years)', params: { preset: 'ny_attorneys', admitted_before: new Date().getFullYear() - 35, page_size: 2000, signal: 'retiree_senior_professional' }, interval: 12, enabled: 1 },
  { key: 'hnw.retiree.ct_retired', desk: 'hnw', type: 'licenses', name: 'Retirees: CT retired physicians, dentists, CPAs and engineers', params: { preset: 'ct_licenses', retired: true, page_size: 2000, signal: 'retiree_licensee' }, interval: 24, enabled: 1 },
  { key: 'hnw.retiree.foundations', desk: 'hnw', type: 'irs_bmf', name: 'Retirees: private foundation trustees ($1M+ assets, IRS)', params: { min_assets: 1000000 }, interval: 24, enabled: 1 },
  { key: 'hnw.form144', desk: 'hnw', type: 'form144', name: 'Form 144: insiders selling $1M+ of stock', params: { days: 3, min_value: 1000000 }, interval: 12, enabled: 1 },
  { key: 'hnw.formd.people', desk: 'hnw', type: 'formd', name: 'Form D: executives and promoters of companies raising money', params: { days: 7, mode: 'people' }, interval: 24, enabled: 1 },
  { key: 'hnw.nppes.practices', desk: 'hnw', type: 'nppes', name: 'High-earning physician practice owners (all states)', params: { taxonomies: ['Orthopaedic Surgery', 'Plastic Surgery', 'Dermatology', 'Ophthalmology', 'Cardiovascular Disease', 'Oral and Maxillofacial Surgery'], states: ALL_STATES, signal: 'practice_owner' }, interval: 168, enabled: 1 },
  // Investment banking: middle market first (D-01/D-02), Form D secondary
  { key: 'ib.ppp.mm', desk: 'ib', type: 'ppp', name: 'Middle-market companies from PPP loans ($2.5M-$500M est. revenue)', params: { bands: ['lmm', 'mm'], min_loan: 150000, max: 2000 }, interval: 12, enabled: 1 },
  { key: 'ib.f5500.mm', desk: 'ib', type: 'f5500', name: 'Middle-market companies from Form 5500 plan filings', params: { min_participants: 20, bands: ['lmm', 'mm'], max: 2000 }, interval: 168, enabled: 1 },
  { key: 'ib.osm.companies', desk: 'ib', type: 'osm', name: 'Companies online (OpenStreetMap: industrial and professional firms)', params: { groups: ['ib_industrial', 'ib_services'], batch: 2, signal: 'mm_company' }, interval: 2, enabled: 1 },
  { key: 'ib.formd.operating', desk: 'ib', type: 'formd', name: 'Form D: operating companies raising capital (secondary)', legacy_names: ['Form D: operating companies raising capital (growth / M&A)'], params: { days: 7, mode: 'operating' }, interval: 12, enabled: 1 },
  { key: 'ib.fulltext.going_concern', desk: 'ib', type: 'fulltext', name: '10-K/10-Q going-concern doubt (special situations)', params: { query: '"substantial doubt" "going concern"', forms: '10-K,10-Q', days: 30, signal: 'going_concern', label: 'going-concern doubt disclosed' }, interval: 24, enabled: 1 },
  { key: 'ib.fulltext.strategic', desk: 'ib', type: 'fulltext', name: '8-K "strategic alternatives" (sale / recap process)', params: { query: '"strategic alternatives"', forms: '8-K', days: 30, signal: 'strategic_alternatives', label: 'review of strategic alternatives announced' }, interval: 24, enabled: 1 },
];

const SIG = '{{sender_name}}\n{{firm}}';
const CAMPAIGNS = [
  ['alt_finance', 'MCA consolidation', ['mca_stack', 'mca_position'], [
    [0, '{{company}}: one payment instead of several', `Hi {{first_name|there}},\n\n{{ai_line}}\n\nWe help owners who are carrying one or more merchant cash advances consolidate them into a single, longer-term payment and often cut the daily or weekly debit significantly. We fund deals directly and place larger ones with our lender panel, so we can usually move within days.\n\nWould a 10-minute call this week make sense to see what {{company}} would qualify for?\n\n${SIG}`],
    [3, '', `Hi {{first_name|there}},\n\nFollowing up on my note. If the current payments are squeezing cash flow, it costs nothing to see a consolidation or term-loan offer side by side with what you have now.\n\nIs there a good time for a quick call?\n\n{{sender_first}}`],
    [7, '', `Hi {{first_name|there}},\n\nLast note from me. If refinancing isn't a priority right now, no problem. Just reply "later" and I'll check back in a few months.\n\n{{sender_first}}`],
  ]],
  ['alt_finance', 'Working capital & term loans', [], [
    [0, 'Capital for {{company}}', `Hi {{first_name|there}},\n\n{{ai_line}}\n\nWe provide working capital, SBA and conventional term loans, equipment financing and lines of credit for established businesses, funding directly and through our lender network, with decisions usually within 48 hours.\n\nIs {{company}} looking at any financing in the next few months?\n\n${SIG}`],
    [4, '', `Hi {{first_name|there}},\n\nJust following up. Even if you're not raising now, it helps to know what you'd qualify for before you need it. Happy to run the numbers in a short call.\n\n{{sender_first}}`],
    [8, '', `Hi {{first_name|there}},\n\nI'll close the loop here. If financing comes up later, just reply to this email and I'll pick it up.\n\n{{sender_first}}`],
  ]],
  ['hnw', 'Private investment network', [], [
    [0, 'Private market opportunities', `Hi {{first_name|there}},\n\n{{ai_line}}\n\nWe run a private investor network that sees direct deals, co-investments and fund opportunities that aren't widely marketed. Members get first look at each opportunity and can pass on anything that isn't a fit.\n\nWould you be open to a short call to see whether it's relevant to what you're looking for?\n\n${SIG}`],
    [4, '', `Hi {{first_name|there}},\n\nFollowing up on my note about our investor network. If you'd like, I can send a one-page overview of the kinds of deals we see, and you can decide from there.\n\n{{sender_first}}`],
    [9, '', `Hi {{first_name|there}},\n\nLast note from me. If the timing isn't right, just reply "later" and I'll reach out down the road.\n\n{{sender_first}}`],
  ]],
  ['ib', 'Middle-market M&A and capital', ['mm_company'], [
    [0, '{{company}}', `Hi {{first_name|there}},\n\n{{ai_line}}\n\nWe're an investment bank focused on founder- and family-owned companies in the lower middle market. We help owners sell, recapitalize or bring in growth capital, and we work with family offices, private equity firms and strategic buyers every week.\n\nWould it be useful to have a confidential conversation about what {{company}} could be worth and what the options look like?\n\n${SIG}`],
    [4, '', `Hi {{first_name|there}},\n\nFollowing up on my note. Even if a transaction is years away, it can help to know how buyers would look at the business today. Happy to share a quick view.\n\n{{sender_first}}`],
    [9, '', `Hi {{first_name|there}},\n\nI'll leave it here. If succession, a sale or a recap comes onto the agenda, just reply and I'll pick it up.\n\n{{sender_first}}`],
  ]],
  ['ib', 'Capital raise & M&A advisory', ['formd_raise'], [
    [0, '{{company}}', `Hi {{first_name|there}},\n\n{{ai_line}}\n\nWe're an investment bank that runs capital raises, recapitalizations and sale processes for growing private companies, placing equity and debt with family offices, funds and strategic buyers we work with regularly.\n\nWould it be useful to compare notes on {{company}}'s raise and what the investor appetite looks like right now?\n\n${SIG}`],
    [4, '', `Hi {{first_name|there}},\n\nFollowing up. Happy to share who's been active in your space lately, whether or not we end up working together.\n\n{{sender_first}}`],
    [9, '', `Hi {{first_name|there}},\n\nI'll leave it here. If a raise, recap or sale comes onto the agenda, just reply and I'll pick it up.\n\n{{sender_first}}`],
  ]],
  ['ib', 'Special situations', ['going_concern', 'strategic_alternatives', 'special_situation'], [
    [0, '{{company}}: options', `Hi {{first_name|there}},\n\n{{ai_line}}\n\nWe advise companies working through refinancings, rescue financings, recapitalizations and sale processes, and have relationships with lenders and buyers who move quickly in these situations.\n\nWould a confidential conversation be useful in the next week or two?\n\n${SIG}`],
    [4, '', `Hi {{first_name|there}},\n\nFollowing up on my note. Happy to share a quick view of the options we're seeing for companies in similar positions, no obligation.\n\n{{sender_first}}`],
  ]],
];

function ensureDefaultSources() {
  const seeded = new Set(json(setting('seeded_source_keys', '[]'), []));
  for (const d of DEFAULT_SOURCES) {
    if (seeded.has(d.key) || get('SELECT 1 FROM sources WHERE seed_key = ?', d.key)) { seeded.add(d.key); continue; }
    run('INSERT INTO sources (desk_id, type, name, params, interval_hours, enabled, seed_key) VALUES (?, ?, ?, ?, ?, ?, ?)', d.desk, d.type, d.name, JSON.stringify(d.params), d.interval, d.enabled, d.key);
    seeded.add(d.key);
  }
  setSetting('seeded_source_keys', JSON.stringify([...seeded]));
}

// Extra one-time changes for existing installs; later plans add entries.
export const MIGRATIONS = [
  ['p2-backfill-seed-keys', () => {
    const seeded = new Set(json(setting('seeded_source_keys', '[]'), []));
    for (const d of DEFAULT_SOURCES) {
      for (const name of [d.name, ...(d.legacy_names || [])]) {
        const r = get("SELECT id FROM sources WHERE desk_id = ? AND type = ? AND name = ? AND (seed_key IS NULL OR seed_key = '')", d.desk, d.type, name);
        if (r) { run('UPDATE sources SET seed_key = ?, name = ? WHERE id = ?', d.key, d.name, r.id); seeded.add(d.key); break; }
      }
    }
    setSetting('seeded_source_keys', JSON.stringify([...seeded]));
  }],
  ['p2-alt-excluded-tx', () => run("UPDATE desks SET excluded_states = 'TX' WHERE id = 'alt_finance' AND (excluded_states IS NULL OR excluded_states = '')")],
  ['p2-alt-nppes-no-tx', () => {
    const r = get("SELECT id, params FROM sources WHERE seed_key = 'alt.nppes.practices'");
    if (r) { const p = json(r.params, {}); p.states = (p.states || []).filter((x) => x !== 'TX'); run('UPDATE sources SET params = ? WHERE id = ?', JSON.stringify(p), r.id); }
  }],
];

function insertCampaign([desk, name, types, steps]) {
  const id = Number(run('INSERT INTO campaigns (desk_id, name, signal_types) VALUES (?, ?, ?)', desk, name, JSON.stringify(types)).lastInsertRowid);
  steps.forEach(([delay, subject, body], i) => run('INSERT INTO templates (campaign_id, step, delay_days, subject, body) VALUES (?, ?, ?, ?, ?)', id, i + 1, delay, subject || '(follow-up: same thread)', body));
}
// Campaigns added after Phase 1: inserted once on existing installs.
export const NEW_CAMPAIGNS = ['Middle-market M&A and capital'];

export function seed() {
  for (const d of DESKS) {
    if (!get('SELECT 1 FROM desks WHERE id = ?', d.id)) run('INSERT INTO desks (id, name, min_score, daily_cap, excluded_states) VALUES (?, ?, ?, ?, ?)', d.id, d.name, d.min_score, d.daily_cap, d.excluded_states || '');
  }
  // Legacy installs: give old default rows their keys before inserting missing defaults.
  if (get("SELECT 1 FROM sources WHERE seed_key IS NULL OR seed_key = ''")) migrateOnce('p2-backfill-seed-keys', MIGRATIONS[0][1]);
  ensureDefaultSources();
  for (const [id, fn] of MIGRATIONS) migrateOnce(id, fn);
  if (!get('SELECT 1 FROM campaigns')) { for (const c of CAMPAIGNS) insertCampaign(c); for (const n of NEW_CAMPAIGNS) migrateOnce(`campaign:${n}`, () => {}); }
  for (const n of NEW_CAMPAIGNS) migrateOnce(`campaign:${n}`, () => { const c = CAMPAIGNS.find((x) => x[1] === n); if (c && !get('SELECT 1 FROM campaigns WHERE name = ?', n)) insertCampaign(c); });
}
