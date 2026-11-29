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
