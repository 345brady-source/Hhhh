// UCC lien access for all 50 states + DC (free sources only, D-05..D-07). Verified 2026-11-29 (see phase 2 RESEARCH).
// mode: open_data | portal_sweep | id_feed | none | excluded. source_types: connector types that cover the state.
export const UCC_MODES = ['open_data', 'portal_sweep', 'id_feed', 'none', 'excluded'];
const R = (code, name, mode, endpoint, verified, why, terms = '', extra = {}) => ({ code, name, mode, endpoint, verified, why, terms, override: '', source_types: [], ...extra });
const NR = 'Portal not reachable from the build container; check from the server (ucc-probe)';

export const UCC_STATES = [
  R('AL', 'Alabama', 'none', 'sos.alabama.gov', false, 'Search fee ($9.75 access fee reported)'),
  R('AK', 'Alaska', 'portal_sweep', 'DNR Recorder UCC', false, NR),
  R('AZ', 'Arizona', 'portal_sweep', 'azsos.gov', false, NR),
  R('AR', 'Arkansas', 'portal_sweep', 'sos-ucc.ark.org', false, `${NR}; new platform since 2026-05`),
  R('CA', 'California', 'portal_sweep', 'bizfileonline.sos.ca.gov /api/Records/uccsearch', true, 'Blocked: Incapsula bot challenge on the search page and API'),
  R('CO', 'Colorado', 'open_data', 'data.colorado.gov wffy-3uut / 8upq-58vz / ap62-sav4', true, 'Automated from open data', 'Open data', { source_types: ['ucc_co'] }),
  R('CT', 'Connecticut', 'open_data', 'data.ct.gov xfev-8smz', true, 'Automated from open data', 'Open data', { source_types: ['ucc'] }),
  R('DE', 'Delaware', 'none', 'icis.corp.delaware.gov', false, 'Authorized searchers only'),
  R('DC', 'District of Columbia', 'none', 'Recorder of Deeds', false, 'Recorder system; no free UCC search found'),
  R('FL', 'Florida', 'portal_sweep', 'floridaucc.com', false, NR, 'Check site terms'),
  R('GA', 'Georgia', 'none', 'GSCCCA', false, 'County clerks; statewide index is a paid subscription'),
  R('HI', 'Hawaii', 'portal_sweep', 'Bureau of Conveyances', false, NR),
  R('ID', 'Idaho', 'portal_sweep', 'sos.idaho.gov', false, `${NR}; secured-party reports are paid`),
  R('IL', 'Illinois', 'portal_sweep', 'ilsos.gov', false, NR),
  R('IN', 'Indiana', 'portal_sweep', 'inbiz.in.gov', false, NR),
  R('IA', 'Iowa', 'portal_sweep', 'sos.iowa.gov', false, NR),
  R('KS', 'Kansas', 'none', 'kansas.gov UCC', false, '$8-10 per debtor search; secured-party search $145'),
  R('KY', 'Kentucky', 'id_feed', 'web.sos.ky.gov/ftucc search.aspx?filing=N', true, 'Automated: every filing read by ID (debtor, secured party, collateral)', '"offered free-of-charge"', { source_types: ['ucc_ky'] }),
  R('LA', 'Louisiana', 'none', 'parish clerks / SOS Direct Access', false, 'Paid'),
  R('ME', 'Maine', 'portal_sweep', 'InforME', false, NR),
  R('MD', 'Maryland', 'portal_sweep', 'egov.maryland.gov SDAT', false, NR),
  R('MA', 'Massachusetts', 'portal_sweep', 'corp.sec.state.ma.us', true, 'Blocked: Incapsula bot protection'),
  R('MI', 'Michigan', 'portal_sweep', 'michigan.gov', false, `${NR}; fee status unclear`),
  R('MN', 'Minnesota', 'none', 'sos.mn.gov', false, 'Secured-party search is paid'),
  R('MS', 'Mississippi', 'none', 'sos.ms.gov', false, 'Subscription search; new system late 2026'),
  R('MO', 'Missouri', 'portal_sweep', 'bsd.sos.mo.gov', true, 'Blocked: Cloudflare challenge'),
  R('MT', 'Montana', 'none', 'sosmt.gov', false, '$25/month subscription'),
  R('NE', 'Nebraska', 'none', 'business.nebraska.gov', false, '$4.50 per search'),
  R('NV', 'Nevada', 'portal_sweep', 'esos.nv.gov', false, NR),
  R('NH', 'New Hampshire', 'portal_sweep', 'quickstart.sos.nh.gov', false, NR),
  R('NJ', 'New Jersey', 'none', 'njportal.com/UCC', false, 'Fee per search'),
  R('NM', 'New Mexico', 'portal_sweep', 'portal.sos.state.nm.us/BFS/online/UCCSearch', true, 'Host unreachable (502) from the build container; retry from the server'),
  R('NY', 'New York', 'portal_sweep', 'ucc-efiling.dos.ny.gov', false, 'Old app retired; new system not reachable from the build container; check from the server', 'Check new terms'),
  R('NC', 'North Carolina', 'portal_sweep', 'sosnc.gov', false, NR, 'Terms forbid automated or scripted searches', { override: 'Operator override (D-07): sweep every free portal regardless of terms' }),
  R('ND', 'North Dakota', 'portal_sweep', 'cis.sos.nd.gov', true, 'Needs a registered account'),
  R('OH', 'Ohio', 'portal_sweep', 'ohiosos.gov', false, NR),
  R('OK', 'Oklahoma', 'portal_sweep', 'okcc.online (Oklahoma County Clerk)', false, NR),
  R('OR', 'Oregon', 'open_data', 'data.oregon.gov snfi-f79b + secure.sos.state.or.us/ucc nsSearch.action', true, 'Automated from monthly open data. The portal sweep (by funder name) is built but off: the state firewall blocks automated requests', '', { source_types: ['ucc', 'ucc_or_portal'] }),
  R('PA', 'Pennsylvania', 'portal_sweep', 'file.dos.pa.gov /api/Records/uccsearch', true, 'Blocked: Cloudflare managed challenge', 'robots Content-Signal'),
  R('RI', 'Rhode Island', 'portal_sweep', 'business.sos.ri.gov', false, NR),
  R('SC', 'South Carolina', 'none', 'ucconline.sc.gov', true, 'Debtor names only via paid retrieval ($5 + $10 + $1/page)'),
  R('SD', 'South Dakota', 'none', 'sdsos.gov', false, 'Subscription form'),
  R('TN', 'Tennessee', 'portal_sweep', 'tnbear.tn.gov', false, NR, 'Beware scam-mailer clones'),
  R('TX', 'Texas', 'excluded', '', false, 'Excluded by operator (D-16)'),
  R('UT', 'Utah', 'none', 'secure.utah.gov', false, '$12 per lien search'),
  R('VT', 'Vermont', 'portal_sweep', 'sos.vermont.gov', false, NR),
  R('VA', 'Virginia', 'portal_sweep', 'cis.scc.virginia.gov', false, `${NR}; account required per prior research`),
  R('WA', 'Washington', 'none', 'dol.wa.gov', false, 'Paid; agency lists barred for commercial use (RCW 42.56.070(8))'),
  R('WV', 'West Virginia', 'portal_sweep', 'apps.wv.gov', false, NR),
  R('WI', 'Wisconsin', 'portal_sweep', 'wdfi.org', false, NR),
  R('WY', 'Wyoming', 'portal_sweep', 'wyobiz.wyo.gov', false, NR),
];

// Coverage = the state has an automatable mode AND an enabled source for it whose last run succeeded.
export function uccCoverage(sources, probes = {}) {
  const rows = UCC_STATES.map((s) => {
    const mine = sources.filter((src) => s.source_types.includes(src.type) && (src.type !== 'ucc' || String(src.params?.state || 'ct').toUpperCase() === s.code));
    const live = mine.filter((m) => m.enabled && /^ok/.test(m.last_status || ''));
    let status;
    if (s.mode === 'excluded') status = 'excluded';
    else if (live.length) status = 'automated';
    else if (mine.some((m) => m.enabled)) status = 'enabled, not run yet';
    else if (mine.length) status = 'not covered: no enabled source';
    else if (/blocked/i.test(s.why)) status = 'blocked';
    else if (s.mode === 'portal_sweep' && !s.verified) status = probes[s.code]?.status || 'needs server check';
    else status = 'not covered';
    return { ...s, status, covered: !!live.length, sources: mine.map((m) => ({ id: m.id, name: m.name, enabled: !!m.enabled, last_status: m.last_status, last_run_at: m.last_run_at })), probe: probes[s.code] || null };
  });
  const counts = { automated: rows.filter((r) => r.covered).length, excluded: rows.filter((r) => r.status === 'excluded').length };
  counts.not_covered = rows.length - counts.automated - counts.excluded;
  return { counts, rows };
}
