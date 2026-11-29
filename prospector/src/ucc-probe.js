// Check unverified state UCC portals from this server; results feed the coverage table (setting ucc_probe).
import { UCC_STATES } from './ucc-states.js';
import { fetchText } from './http.js';
import { setSetting, setting, json } from './db.js';

const BLOCK = /incapsula|cf-chl|just a moment|attention required|request unsuccessful|access denied/i;
export async function probePortals(codes) {
  const out = json(setting('ucc_probe', '{}'), {});
  for (const s of UCC_STATES.filter((x) => x.mode === 'portal_sweep' && (!codes || codes.includes(x.code)))) {
    const host = (s.endpoint.match(/[a-z0-9.-]+\.[a-z]{2,}/i) || [])[0];
    if (!host) { out[s.code] = { status: 'no endpoint to probe', checked_at: new Date().toISOString() }; continue; }
    const r = await fetchText(`https://${host}/`, { timeout: 15000, retries: 0, gap: 500 });
    const status = r.status === 0 ? `unreachable (${r.error})` : (BLOCK.test(r.text.slice(0, 5000)) || [403, 999].includes(r.status)) ? `blocked (${r.status})` : r.ok ? 'reachable: adapter needed' : `HTTP ${r.status}`;
    out[s.code] = { status, checked_at: new Date().toISOString() };
    console.log(s.code, host, status);
  }
  setSetting('ucc_probe', JSON.stringify(out));
  return out;
}
