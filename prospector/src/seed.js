// First-run defaults: the three desks, their sources, campaigns and email sequences. All editable in the UI.
import { get, run } from './db.js';

const DESKS = [
  { id: 'alt_finance', name: 'Alternative Finance', min_score: 50, daily_cap: 150 },
  { id: 'hnw', name: 'HNW Investors', min_score: 55, daily_cap: 100 },
  { id: 'ib', name: 'Investment Banking', min_score: 55, daily_cap: 100 },
];

const ALL_STATES = 'AL,AK,AZ,AR,CA,CO,CT,DE,DC,FL,GA,HI,ID,IL,IN,IA,KS,KY,LA,ME,MD,MA,MI,MN,MS,MO,MT,NE,NV,NH,NJ,NM,NY,NC,ND,OH,OK,OR,PA,RI,SC,SD,TN,TX,UT,VT,VA,WA,WV,WI,WY'.split(',');

const SOURCES = [
  // Alternative finance
  ['alt_finance', 'ucc', 'Connecticut UCC: MCA positions, stacking, tax and SBA liens', { state: 'ct', days: 30, categories: ['mca', 'mca_representative', 'tax', 'sba'] }, 24, 1],
  ['alt_finance', 'ucc', 'Oregon UCC (monthly list): MCA, tax and SBA liens', { state: 'or', categories: ['mca', 'mca_representative', 'tax', 'sba'] }, 168, 1],
  ['alt_finance', 'usaspending', 'Federal contract winners (small businesses, $250K-$10M)', { days: 30, min_amount: 250000, max_amount: 10000000, signal: 'gov_contract' }, 24, 1],
  ['alt_finance', 'nppes', 'Dental & medical practices (equipment / working capital)', { taxonomies: ['Dentist', 'Orthodontics', 'Veterinarian'], states: ['CT', 'NY', 'NJ', 'FL', 'TX'], signal: 'practice_owner' }, 168, 0],
  // HNW investors
  ['hnw', 'form144', 'Form 144: insiders selling $1M+ of stock', { days: 3, min_value: 1000000 }, 12, 1],
  ['hnw', 'formd', 'Form D: executives and promoters of companies raising money', { days: 7, mode: 'people' }, 24, 1],
  ['hnw', 'nppes', 'High-earning physician practice owners (all states)', { taxonomies: ['Orthopaedic Surgery', 'Plastic Surgery', 'Dermatology', 'Ophthalmology', 'Cardiovascular Disease', 'Oral and Maxillofacial Surgery'], states: ALL_STATES, signal: 'practice_owner' }, 168, 1],
  // Investment banking
  ['ib', 'formd', 'Form D: operating companies raising capital (growth / M&A)', { days: 7, mode: 'operating' }, 12, 1],
  ['ib', 'fulltext', '10-K/10-Q going-concern doubt (special situations)', { query: '"substantial doubt" "going concern"', forms: '10-K,10-Q', days: 30, signal: 'going_concern', label: 'going-concern doubt disclosed' }, 24, 1],
  ['ib', 'fulltext', '8-K "strategic alternatives" (sale / recap process)', { query: '"strategic alternatives"', forms: '8-K', days: 30, signal: 'strategic_alternatives', label: 'review of strategic alternatives announced' }, 24, 1],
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

export function seed() {
  for (const d of DESKS) {
    if (!get('SELECT 1 FROM desks WHERE id = ?', d.id)) run('INSERT INTO desks (id, name, min_score, daily_cap) VALUES (?, ?, ?, ?)', d.id, d.name, d.min_score, d.daily_cap);
  }
  if (!get('SELECT 1 FROM sources')) {
    for (const [desk, type, name, params, interval, enabled] of SOURCES) run('INSERT INTO sources (desk_id, type, name, params, interval_hours, enabled) VALUES (?, ?, ?, ?, ?, ?)', desk, type, name, JSON.stringify(params), interval, enabled);
  }
  if (!get('SELECT 1 FROM campaigns')) {
    for (const [desk, name, types, steps] of CAMPAIGNS) {
      const id = Number(run('INSERT INTO campaigns (desk_id, name, signal_types) VALUES (?, ?, ?)', desk, name, JSON.stringify(types)).lastInsertRowid);
      steps.forEach(([delay, subject, body], i) => run('INSERT INTO templates (campaign_id, step, delay_days, subject, body) VALUES (?, ?, ?, ?, ?)', id, i + 1, delay, subject || '(follow-up: same thread)', body));
    }
  }
}
