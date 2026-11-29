// Bulk-file connectors: resumable download cache, zip streaming via the system `unzip`, PPP FOIA and DOL Form 5500.
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { spawn } from 'node:child_process';
import { DATA_DIR } from '../config.js';
import { parseCsvLine } from './public.js';
import { fromPPP, fromEmployees, BAND_LABEL, money } from '../size.js';

const titleCase = (s) => String(s || '').toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase());
const fmtPhone = (p) => { const d = String(p || '').replace(/\D/g, '').slice(-10); return d.length === 10 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : ''; };

// Download once into data/cache with HTTP Range resume; re-download after maxAgeDays.
export async function downloadCached(url, name, { maxAgeDays = 365 } = {}) {
  const dir = path.join(DATA_DIR, 'cache'); fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, name); const part = file + '.part';
  if (fs.existsSync(file) && (Date.now() - fs.statSync(file).mtimeMs) / 86400000 < maxAgeDays) return file;
  for (let attempt = 0; attempt < 6; attempt++) {
    const have = fs.existsSync(part) ? fs.statSync(part).size : 0;
    const res = await fetch(url, { headers: { 'User-Agent': 'ProspectorBot/1.0', ...(have ? { Range: `bytes=${have}-` } : {}) } });
    if (res.status === 416) break; // already complete
    if (!res.ok) throw new Error(`download ${res.status} for ${url}`);
    const append = have && res.status === 206;
    const out = fs.createWriteStream(part, { flags: append ? 'a' : 'w' });
    try {
      for await (const chunk of res.body) if (!out.write(chunk)) await new Promise((r) => out.once('drain', r));
      await new Promise((r) => out.end(r));
      break;
    } catch (e) { out.destroy(); if (attempt === 5) throw e; }
  }
  fs.renameSync(part, file);
  return file;
}

// Stream the CSV rows of a file (or of a member inside a zip, via `unzip -p`), as objects keyed by header.
export async function* csvFile(file, { zipMember } = {}) {
  let input, child;
  if (zipMember !== undefined) {
    // Linux/macOS: unzip -p. Windows 10+: the built-in tar (bsdtar) reads zip files too.
    child = process.platform === 'win32'
      ? spawn('tar', ['-xOf', file, ...(zipMember ? [zipMember] : [])], { windowsHide: true })
      : spawn('unzip', ['-p', file, ...(zipMember ? [zipMember] : [])], { windowsHide: true });
    child.on('error', (e) => { throw new Error(`cannot unzip (${e.message}); on Linux install it with: apt-get install -y unzip`); });
    input = child.stdout;
  } else input = fs.createReadStream(file);
  const rl = readline.createInterface({ input, crlfDelay: Infinity });
  let header = null; let st = { inQuote: false, field: '', fields: [] };
  try {
    for await (const line of rl) {
      st = parseCsvLine(line, st);
      if (st.inQuote) { st.field += '\n'; continue; }
      st.fields.push(st.field);
      const fields = st.fields; st = { inQuote: false, field: '', fields: [] };
      if (!header) { header = fields.map((h) => h.trim().replace(/^﻿/, '')); continue; }
      const row = {}; header.forEach((h, i) => { row[h] = (fields[i] || '').trim(); });
      yield row;
    }
  } finally { child?.kill(); }
}

const PPP_URL = 'https://data.sba.gov/sites/default/files/distribution/SBA-OCA-2022-07-001/public_150k_plus_240930.csv';
const DROP = ['Race', 'Ethnicity', 'Gender', 'Veteran']; // never stored or scored (fair lending)

// PPP $150K+ loans -> middle-market companies with a revenue band. params: { url, file, states, naics_prefixes, min_loan, bands, max }
export async function* ppp(params, ctx) {
  const file = params.file || await downloadCached(params.url || PPP_URL, 'ppp_150k_plus.csv');
  const states = new Set((params.states || []).map((s) => s.toUpperCase()));
  const bands = new Set(params.bands || ['lmm', 'mm']);
  const naics = (params.naics_prefixes || []).map(String);
  const start = Number(ctx.cursor.rows || 0); let row = 0, yielded = 0;
  const seen = new Set();
  for await (const r of csvFile(file)) {
    row++;
    if (row <= start) continue;
    for (const k of DROP) delete r[k];
    const name = r.BorrowerName;
    if (!name || /^(exemption|not available|n\/a)/i.test(name) || r.NonProfit === 'Y') continue;
    const valid = (v) => v && !/^(n\/?a|na|none)$/i.test(v.trim());
    const state = [r.BorrowerState, r.ProjectState].find((v) => /^[A-Za-z]{2}$/.test(v || '') && valid(v))?.toUpperCase() || '';
    const city = [r.BorrowerCity, r.ProjectCity].find(valid) || '';
    if (states.size && !states.has(state)) continue;
    if (naics.length && !naics.some((p) => String(r.NAICSCode).startsWith(p))) continue;
    const loan = Number(r.InitialApprovalAmount || r.CurrentApprovalAmount || 0);
    if (loan < Number(params.min_loan || 150000)) continue;
    const size = fromPPP({ loan, jobs: Number(r.JobsReported || 0), naics: r.NAICSCode, draw: r.ProcessingMethod });
    if (!size || !bands.has(size.band)) continue;
    const zip = String([r.BorrowerZip, r.ProjectZip].find((v) => /^\d{5}/.test(v || '')) || '').slice(0, 5);
    const key = name.toLowerCase().replace(/[^a-z0-9]/g, '') + ':' + zip;
    if (seen.has(key)) continue; seen.add(key);
    yield {
      external_key: `ppp:${key}`, signal_type: 'mm_company',
      signal_summary: `${titleCase(name)} (${titleCase(city)}, ${state}): est. revenue ${money(size.revenue_low)}-${money(size.revenue_high)} (${BAND_LABEL[size.band]}), ${r.JobsReported || '?'} jobs, NAICS ${r.NAICSCode}`,
      evidence: { source: 'SBA PPP FOIA (2020-21)', loan, jobs: Number(r.JobsReported || 0), naics: r.NAICSCode, business_type: String(r.BusinessType || '').replace(/\s+/g, ' '), business_age: r.BusinessAgeDescription, approved: r.DateApproved, lender: r.ServicingLenderName },
      company: { name: titleCase(name), address: valid(r.BorrowerAddress) ? titleCase(r.BorrowerAddress) : '', city: titleCase(city), state, zip },
      person: null,
      facts: { size, naics: r.NAICSCode, businessAge: r.BusinessAgeDescription },
    };
    if (++yielded >= Number(params.max || 2000)) break;
  }
  ctx.cursor.rows = row;
}

// DOL Form 5500 (plans with 100+ participants): columns resolved by header name, fails loudly if missing.
const COLS = {
  name: /^(SPONSOR_DFE_NAME|SF_SPONSOR_NAME)$/i, city: /^(SPONS_DFE_MAIL_US_CITY|SF_SPONS_US_CITY)$/i, state: /^(SPONS_DFE_MAIL_US_STATE|SF_SPONS_US_STATE)$/i,
  zip: /^(SPONS_DFE_MAIL_US_ZIP|SF_SPONS_US_ZIP)$/i, address: /^(SPONS_DFE_MAIL_US_ADDRESS1|SF_SPONS_US_ADDRESS1)$/i, phone: /^(SPONS_DFE_PHONE_NUM|SF_SPONS_PHONE_NUM)$/i,
  ein: /^(SPONS_DFE_EIN|SF_SPONS_EIN)$/i, naics: /^(BUSINESS_CODE|SF_BUSINESS_CODE)$/i, active: /^(TOT_ACTIVE_PARTCP_CNT|SF_TOT_PARTCP_EOY_CNT|TOT_PARTCP_BOY_CNT|SF_TOT_PARTCP_BOY_CNT)$/i,
  signer: /^(SPONS_SIGNED_NAME|SF_SPONS_SIGNED_NAME)$/i, planEff: /^(PLAN_EFF_DATE|SF_PLAN_EFF_DATE)$/i,
};
export function resolveColumns(header) {
  const map = {};
  for (const [k, re] of Object.entries(COLS)) map[k] = header.find((h) => re.test(h));
  const missing = ['name', 'state', 'active'].filter((k) => !map[k]);
  if (missing.length) throw new Error(`Form 5500 layout changed: missing ${missing.join(', ')} in header (${header.slice(0, 12).join(', ')}...)`);
  return map;
}

// params: { year, url, file, min_participants = 20, states, bands, max }
export async function* f5500(params, ctx) {
  const year = Number(params.year || new Date().getFullYear() - 1);
  const url = params.url || `https://askebsa.dol.gov/FOIA%20Files/${year}/Latest/F_5500_${year}_Latest.zip`;
  const file = params.file || await downloadCached(url, `f5500_${year}.zip`, { maxAgeDays: 30 });
  const states = new Set((params.states || []).map((s) => s.toUpperCase()));
  const bands = new Set(params.bands || ['lmm', 'mm']);
  let map = null; let yielded = 0; const seen = new Set();
  for await (const r of csvFile(file, { zipMember: /\.zip$/i.test(file) ? '' : undefined })) {
    if (!map) map = resolveColumns(Object.keys(r));
    const name = r[map.name]; const state = String(r[map.state] || '').toUpperCase();
    if (!name || (states.size && !states.has(state))) continue;
    const active = Number(r[map.active] || 0);
    if (active < Number(params.min_participants || 20)) continue;
    const employees = Math.round(active / 0.8);
    const size = fromEmployees(employees, r[map.naics], '5500', `${active} active plan participants (about ${employees} employees)`);
    if (!size || !bands.has(size.band)) continue;
    const key = (r[map.ein] || name.toLowerCase().replace(/[^a-z0-9]/g, '')) + ':' + state;
    if (seen.has(key)) continue; seen.add(key);
    const signer = String(r[map.signer] || '').trim();
    const parts = signer.split(/\s+/);
    yield {
      external_key: `5500:${key}`, signal_type: 'mm_company',
      signal_summary: `${titleCase(name)} (${titleCase(r[map.city])}, ${state}): ${active} plan participants, est. revenue ${money(size.revenue_low)}-${money(size.revenue_high)} (${BAND_LABEL[size.band]})`,
      evidence: { source: `DOL Form 5500 ${year}`, ein: r[map.ein], participants: active, naics: r[map.naics], plan_effective: r[map.planEff], signer },
      company: { name: titleCase(name), address: titleCase(r[map.address]), city: titleCase(r[map.city]), state, zip: String(r[map.zip] || '').slice(0, 5), phone: fmtPhone(r[map.phone]) },
      person: parts.length >= 2 ? { first_name: titleCase(parts[0]), last_name: titleCase(parts.at(-1)), full_name: titleCase(signer), title: 'Plan sponsor (signed Form 5500)' } : null,
      facts: { size, naics: r[map.naics] },
    };
    if (++yielded >= Number(params.max || 2000)) break;
  }
}
