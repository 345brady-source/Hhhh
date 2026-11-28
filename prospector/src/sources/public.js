// Other public connectors: NPPES NPI (medical/dental practice owners), USAspending (federal contractors),
// and CSV files (SBA 7(a)/504 or PPP FOIA files, or any list), from a URL or an uploaded file.
import fs from 'node:fs';
import readline from 'node:readline';
import { Readable } from 'node:stream';
import { fetchJson } from '../http.js';

const titleCase = (s) => String(s || '').toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase());
const fmtPhone = (p) => { const d = String(p || '').replace(/\D/g, '').slice(-10); return d.length === 10 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : ''; };

// NPPES: group practices (NPI-2) with their authorized official, by specialty and state.
// The API returns at most 200 per call and 1,200 per query, so queries are split by city when given.
export async function* nppes(params, ctx) {
  const taxonomies = [].concat(params.taxonomies || params.taxonomy || ['Dentist']);
  const states = [].concat(params.states || params.state || ['CT']);
  const cities = [].concat(params.cities || ['']);
  for (const state of states) for (const taxonomy of taxonomies) for (const city of cities) {
    for (let skip = 0; skip <= 1000; skip += 200) {
      const qs = new URLSearchParams({ version: '2.1', enumeration_type: 'NPI-2', taxonomy_description: taxonomy, state, limit: '200', skip: String(skip) });
      if (city) qs.set('city', city);
      const r = await fetchJson(`https://npiregistry.cms.hhs.gov/api/?${qs}`, { gap: 400 });
      const results = r.results || [];
      for (const x of results) {
        const b = x.basic || {};
        if (b.status && b.status !== 'A') continue;
        const loc = (x.addresses || []).find((a) => a.address_purpose === 'LOCATION') || x.addresses?.[0] || {};
        const first = titleCase(b.authorized_official_first_name), last = titleCase(b.authorized_official_last_name);
        const org = b.organization_name;
        if (!org || !first || !last) continue;
        const spec = (x.taxonomies || []).find((t) => t.primary)?.desc || taxonomy;
        yield {
          external_key: `npi:${x.number}`, signal_type: params.signal || 'practice_owner',
          signal_summary: `${first} ${last}${b.authorized_official_credential ? ', ' + b.authorized_official_credential.toUpperCase() : ''} (${titleCase(b.authorized_official_title_or_position || 'authorized official')}) of ${titleCase(org)}, a ${spec} practice in ${titleCase(loc.city)}, ${loc.state}`,
          evidence: { npi: x.number, specialty: spec, enumerated: b.enumeration_date, registry: `https://npiregistry.cms.hhs.gov/provider-view/${x.number}` },
          company: { name: titleCase(org), address: titleCase([loc.address_1, loc.address_2].filter(Boolean).join(', ')), city: titleCase(loc.city), state: loc.state, zip: String(loc.postal_code || '').slice(0, 5), phone: fmtPhone(loc.telephone_number) },
          person: { first_name: first, last_name: last, full_name: `${first} ${last}`, title: titleCase(b.authorized_official_title_or_position || 'Owner'), phone: fmtPhone(b.authorized_official_telephone_number) },
          facts: { specialty: spec, since: b.enumeration_date, credential: b.authorized_official_credential || '' },
        };
      }
      if (results.length < 200) break;
    }
  }
}

// USAspending: recent federal contract awards to small businesses (factoring / working capital / growth).
export async function* usaspending(params, ctx) {
  const days = Number(params.days || 30);
  const end = new Date(); const start = new Date(Date.now() - days * 86400000);
  const body = {
    filters: {
      award_type_codes: params.award_types || ['A', 'B', 'C', 'D'],
      time_period: [{ start_date: start.toISOString().slice(0, 10), end_date: end.toISOString().slice(0, 10) }],
      recipient_type_names: params.recipient_types || ['small_business'],
      award_amounts: [{ lower_bound: Number(params.min_amount || 250000), upper_bound: Number(params.max_amount || 50000000) }],
      ...(params.states ? { place_of_performance_locations: [].concat(params.states).map((s) => ({ country: 'USA', state: s })) } : {}),
    },
    fields: ['Award ID', 'Recipient Name', 'Award Amount', 'Awarding Agency', 'Start Date', 'Description', 'recipient_id'],
    limit: 100, page: 1, sort: 'Award Amount', order: 'desc',
  };
  const seen = new Set();
  for (let page = 1; page <= Number(params.pages || 5); page++) {
    body.page = page;
    const r = await fetchJson('https://api.usaspending.gov/api/v2/search/spending_by_award/', { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' }, gap: 500 });
    for (const a of r.results || []) {
      if (!a.recipient_id || seen.has(a.recipient_id)) continue;
      seen.add(a.recipient_id);
      let rec = {};
      try { rec = await fetchJson(`https://api.usaspending.gov/api/v2/recipient/${a.recipient_id}/`, { gap: 300 }); } catch {}
      const loc = rec.location || {};
      yield {
        external_key: `usa:${a.recipient_id}`, signal_type: params.signal || 'gov_contract',
        signal_summary: `${titleCase(a['Recipient Name'])} won a $${Math.round(a['Award Amount']).toLocaleString()} federal contract from ${a['Awarding Agency']} (${a['Start Date']})`,
        evidence: { award: a['Award ID'], amount: a['Award Amount'], agency: a['Awarding Agency'], start: a['Start Date'], description: a.Description, business_types: rec.business_types, total_amount: rec.total_transaction_amount },
        company: { name: titleCase(a['Recipient Name']), address: titleCase([loc.address_line1, loc.address_line2].filter(Boolean).join(', ')), city: titleCase(loc.city_name), state: loc.state_code || '', zip: String(loc.zip || '').slice(0, 5) },
        person: null,
        facts: { amount: a['Award Amount'], totalAmount: rec.total_transaction_amount || 0 },
      };
    }
    if (!r.page_metadata?.hasNext) break;
  }
}

// Minimal CSV parser (quoted fields, embedded commas/newlines).
export function parseCsvLine(line, state = { inQuote: false, field: '', fields: [] }) {
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (state.inQuote) {
      if (c === '"' && line[i + 1] === '"') { state.field += '"'; i++; }
      else if (c === '"') state.inQuote = false;
      else state.field += c;
    } else if (c === '"') state.inQuote = true;
    else if (c === ',') { state.fields.push(state.field); state.field = ''; }
    else state.field += c;
  }
  return state;
}

async function* csvRows(stream) {
  const rl = readline.createInterface({ input: stream, crlfDelay: Infinity });
  let header = null; let st = { inQuote: false, field: '', fields: [] };
  for await (const line of rl) {
    st = parseCsvLine(line, st);
    if (st.inQuote) { st.field += '\n'; continue; }
    st.fields.push(st.field);
    const fields = st.fields; st = { inQuote: false, field: '', fields: [] };
    if (!header) { header = fields.map((h) => h.trim()); continue; }
    yield Object.fromEntries(header.map((h, i) => [h, (fields[i] || '').trim()]));
  }
}

// CSV source: params { url | file, map: {...same keys as Socrata map}, filters: { column: 'regex' }, min: { column: number }, signal, summary }
export async function* csv(params, ctx) {
  let stream;
  if (params.file) stream = fs.createReadStream(params.file);
  else {
    const res = await fetch(params.url, { headers: { 'User-Agent': 'ProspectorBot/1.0' } });
    if (!res.ok) throw new Error(`CSV download failed: ${res.status}`);
    stream = Readable.fromWeb(res.body);
  }
  const m = params.map || {}; const filters = params.filters || {}; const mins = params.min || {};
  const pick = (r, f) => (f ? (Array.isArray(f) ? f.map((x) => r[x]).filter(Boolean).join(' ') : r[f]) : '') || '';
  const fill = (t, r) => String(t || '').replace(/\{([^}]+)\}/g, (_, k) => r[k] ?? '');
  let count = 0;
  const startRow = Number(ctx.cursor.rows || 0); let row = 0;
  for await (const r of csvRows(stream)) {
    row++;
    if (params.file && row <= startRow) continue;
    if (!Object.entries(filters).every(([k, re]) => new RegExp(re, 'i').test(r[k] || ''))) continue;
    if (!Object.entries(mins).every(([k, v]) => Number(String(r[k] || '').replace(/[^0-9.]/g, '')) >= Number(v))) continue;
    const name = pick(r, m.name); if (!name) continue;
    const full = pick(r, m.full_name) || [pick(r, m.first_name), pick(r, m.last_name)].filter(Boolean).join(' ');
    const parts = full.trim().split(/\s+/);
    yield {
      external_key: `csv:${params.key_prefix || 'file'}:${pick(r, m.id) || name + ':' + pick(r, m.zip)}`,
      signal_type: params.signal || 'list_record',
      signal_summary: params.summary ? fill(params.summary, r) : name,
      evidence: { row: r, source: params.url || params.file },
      company: { name: titleCase(name), address: titleCase(pick(r, m.address)), city: titleCase(pick(r, m.city)), state: pick(r, m.state), zip: String(pick(r, m.zip)).slice(0, 5), phone: fmtPhone(pick(r, m.phone)), website: pick(r, m.website) },
      person: parts.length >= 2 ? { first_name: titleCase(parts[0]), last_name: titleCase(parts[parts.length - 1]), full_name: titleCase(full), title: pick(r, m.title), email: pick(r, m.email) } : null,
      facts: { row: r },
    };
    if (++count >= Number(params.max || 5000)) break;
  }
  if (params.file) ctx.cursor.rows = row;
}
