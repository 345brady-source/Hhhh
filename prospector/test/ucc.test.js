import { fakeWeb } from './helpers.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { UCC_STATES, uccCoverage } from '../src/ucc-states.js';
import { uccCore } from '../src/sources/ucc-core.js';
import { uccColorado } from '../src/sources/ucc-co.js';

const today = new Date().toISOString().slice(0, 10);
const collect = async (gen) => { const out = []; for await (const c of gen) out.push(c); return out; };

test('registry covers 50 states + DC with modes and reasons', () => {
  const codes = new Set(UCC_STATES.map((s) => s.code));
  assert.equal(UCC_STATES.length, 51); assert.equal(codes.size, 51); assert.ok(codes.has('DC'));
  const by = Object.fromEntries(UCC_STATES.map((s) => [s.code, s]));
  assert.equal(by.TX.mode, 'excluded'); assert.equal(by.CO.mode, 'open_data'); assert.equal(by.KY.mode, 'id_feed');
  assert.match(by.NC.override, /D-07/); assert.match(by.SC.why, /paid/);
  assert.ok(UCC_STATES.every((s) => s.why));
});

test('coverage marks a state automated only with an enabled, successful source', () => {
  const src = (enabled) => [{ id: 1, type: 'ucc_co', name: 'CO', enabled, last_status: 'ok: 10 records', params: {} }];
  const on = uccCoverage(src(1)).rows.find((r) => r.code === 'CO');
  assert.equal(on.covered, true);
  const off = uccCoverage(src(0)).rows.find((r) => r.code === 'CO');
  assert.equal(off.covered, false); assert.match(off.status, /no enabled source/);
  assert.equal(uccCoverage([]).rows.find((r) => r.code === 'TX').status, 'excluded');
});

test('shared core detects stacking and skips excluded states', async () => {
  const rows = [
    { filing: '1', date: today, debtor: 'Acme Pizza LLC', city: 'X', state: 'CT', zip: '06001', secured: 'THE LCF GROUP, INC.' },
    { filing: '2', date: today, debtor: 'Lone Star LLC', city: 'Y', state: 'TX', zip: '75001', secured: 'Bitty Advance 2, LLC' },
  ];
  const history = async () => [{ filing: '1', date: today, secured: 'THE LCF GROUP, INC.' }, { filing: '0', date: today, secured: 'Kalamata Capital Group' }];
  const out = await collect(uccCore('ct', rows, { since: '2000-01-01', history, excludedStates: ['TX'] }));
  assert.equal(out.length, 1);
  assert.equal(out[0].signal_type, 'mca_stack');
  assert.equal(out[0].external_key, 'ucc:ct:acmepizza:06001');
});

test('Colorado joins filings, secured parties and debtors', async () => {
  const web = fakeWeb({
    'https://data.colorado.gov/resource/wffy-3uut.json?*': (o, url) => url.includes('fileid in') ? '[]' : JSON.stringify([
      { fileid: 'a', transactiontype: 'Initial Filing', documenttype: 'UCC financing statement', filingdate: `${today}T00:00:00.000` },
      { fileid: 'b', transactiontype: 'Initial Filing', documenttype: 'IRS tax lien', filingdate: `${today}T00:00:00.000` },
      { fileid: 'c', transactiontype: 'Initial Filing', documenttype: 'UCC financing statement', filingdate: `${today}T00:00:00.000` },
    ]),
    'https://data.colorado.gov/resource/ap62-sav4.json?*': JSON.stringify([{ fileid: 'a', organizationname: 'RETAIL CAPITAL LLC DBA CREDIBLY' }, { fileid: 'b', organizationname: 'INTERNAL REVENUE SERVICE' }, { fileid: 'c', organizationname: 'Deere & Company' }]),
    'https://data.colorado.gov/resource/8upq-58vz.json?*': (o, url) => url.includes('organizationname =') ? '[]' : JSON.stringify([
      { fileid: 'a', organizationname: 'PRIDE PLUMBING LLC  (state ID  20161190107)', city: 'Junction', state: 'CO', zipcode: '81501' },
      { fileid: 'b', organizationname: 'Peak Diner LLC', city: 'Denver', state: 'CO', zipcode: '80202' },
    ]),
  });
  const out = await collect(uccColorado({ days: 30 }, { cursor: {}, excludedStates: [] }));
  web.restore();
  const types = Object.fromEntries(out.map((c) => [c.company.name, c.signal_type]));
  assert.equal(types['PRIDE PLUMBING LLC'], 'mca_position');
  assert.equal(types['Peak Diner LLC'], 'tax_lien');
  assert.equal(out.length, 2, 'equipment-only filing not yielded');
  assert.ok(out.every((c) => c.external_key.startsWith('ucc:co:')));
});

import { parseKyFiling } from '../src/sources/ucc-ky.js';
import { parseOrResults, parseOrDetail, splitAddress } from '../src/sources/ucc-or-portal.js';

test('Kentucky filing page parses debtor and secured party', () => {
  const html = `<div>Initial financing Statement</div><h4>NAMES</h4><table><tr><th>Debtor/Secured Party/Filer</th></tr>
    <tr><td class="CollBorder">Debtor<br />Bluegrass Diner LLC</td><td>11/20/2026 3:34:13 PM</td><td>12 Main St<br/>Lexington KY 40507</td></tr>
    <tr><td class="CollBorder">Secured Party<br />THE LCF GROUP, INC.</td><td>11/20/2026 3:34:13 PM</td><td>3000 Marcus Ave<br/>New Hyde Park NY 11042</td></tr></table>`;
  const f = parseKyFiling(html, 1673000);
  assert.deepEqual([f.debtor, f.secured, f.city, f.state, f.zip, f.date, f.type], ['Bluegrass Diner LLC', 'THE LCF GROUP, INC.', 'Lexington', 'KY', '40507', '2026-11-20', 'Initial']);
  assert.equal(parseKyFiling('<html>search page</html>', 1), null);
});

test('Oregon portal results and detail parse', () => {
  const list = `<table id="securedTable"><tr><td>CORPORATION SERVICE COMPANY, AS REPRESENTATIVE</td><td>PO BOX 2576 SPRINGFIELD IL 62708</td><td>94633177</td><td>UCC</td><td>11-02-2026</td><td></td><td>11-02-2031</td></tr></table>`;
  assert.deepEqual(parseOrResults(list)[0], { secured: 'CORPORATION SERVICE COMPANY, AS REPRESENTATIVE', lien: '94633177', type: 'UCC', date: '2026-11-02' });
  const det = parseOrDetail('<table><tr><td>Debtor</td></tr><tr><td class="dName">CHASCHIN EXCAVATING &amp; LANDSCAPING LLC</td></tr><tr><td class="dAddress">3311 7TH ST HUBBARD OR 97032</td></tr></table>');
  assert.deepEqual(det, { debtor: 'CHASCHIN EXCAVATING & LANDSCAPING LLC', address: '3311 7TH ST', city: 'HUBBARD', state: 'OR', zip: '97032' });
  assert.equal(splitAddress('1777 SW CHANDLER AVE STE 4 BEND OR 97702').city, 'BEND');
});

import { overpassQuery, elementToCandidate, osm } from '../src/sources/discover.js';
test('OpenStreetMap: query, candidates and excluded states', async () => {
  assert.match(overpassQuery('CT', 'trades'), /US-CT[\s\S]*craft~"\^\(hvac/);
  const el = { type: 'node', id: 7, tags: { name: 'Nutmeg HVAC', craft: 'hvac', website: 'https://nutmeghvac.com', 'addr:city': 'Hartford', 'addr:state': 'CT', opening_hours: 'Mo-Fr 08:00-17:00' } };
  const c = elementToCandidate(el, 'trades', 'small_business');
  assert.equal(c.external_key, 'osm:node7'); assert.equal(c.company.website, 'https://nutmeghvac.com'); assert.equal(c.facts.hasHours, true);
  assert.equal(elementToCandidate({ ...el, tags: { ...el.tags, brand: 'Chain' } }, 'trades', 'small_business'), null);
  assert.equal(elementToCandidate({ ...el, tags: { name: 'No Site' } }, 'trades', 'small_business'), null);
  const asked = [];
  const web = fakeWeb({ 'https://overpass-api.de/api/interpreter': (o) => { asked.push(decodeURIComponent(o.body)); return JSON.stringify({ elements: [el] }); } });
  const ctx = { cursor: {}, excludedStates: ['TX'] };
  const out = await collect(osm({ states: ['TX', 'CT'], groups: ['trades'], batch: 1 }, ctx));
  web.restore();
  assert.ok(asked[0].includes('US-CT') && !asked.some((q) => q.includes('US-TX')), 'Texas skipped');
  assert.equal(out.length, 1);
});
