import { fakeWeb } from './helpers.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { npiAll, zip3s, LICENSE_PRESETS, NOT_PRIVATE } from '../src/sources/people.js';
import { scoreLead } from '../src/qualify.js';

const collect = async (g) => { const o = []; for await (const x of g) o.push(x); return o; };

test('NPPES: a capped query is split by ZIP3', async () => {
  const urls = [];
  const full = (p) => JSON.stringify({ results: Array.from({ length: 200 }, (_, i) => ({ number: `${p}${i}` })) });
  const web = fakeWeb({ 'https://npiregistry.cms.hhs.gov/api/?*': (o, url) => { urls.push(url); return url.includes('postal_code') ? JSON.stringify({ results: url.includes('postal_code=060*') ? [{ number: 'z1' }] : [] }) : full('s'); } });
  const out = await collect(npiAll({ taxonomy_description: 'Dentist', state: 'CT' }));
  web.restore();
  assert.ok(urls.some((u) => u.includes('postal_code=060*')) && urls.some((u) => u.includes('postal_code=069*')));
  assert.deepEqual(out.map((x) => x.number), ['z1']);
  assert.equal(zip3s('CT').length, 10);
});

test('license presets map rows and skip non-private employers', () => {
  const ny = LICENSE_PRESETS.ny_attorneys.map({ registration_number: '1', first_name: 'ROBERT', last_name: 'LEVENTHAL', company_name: 'LEVENTHAL LAW PC', city: 'JERICHO', state: 'NY', year_admitted: '1974', status: 'Currently registered' });
  assert.equal(ny.since, 1974); assert.equal(ny.profession, 'attorney');
  const ct = LICENSE_PRESETS.ct_licenses.map({ credentialid: '9', name: 'FRANK N ZAINO', credential: 'PROFESSIONAL ENGINEER', issuedate: '1966-03-30T00:00:00.000', status: 'ACTIVE' });
  assert.deepEqual([ct.first, ct.last, ct.profession, ct.since], ['FRANK', 'ZAINO', 'engineer', 1966]);
  assert.ok(NOT_PRIVATE.test('City University of New York School of Law'));
  assert.ok(!NOT_PRIVATE.test('Leventhal Law PC'));
});

test('professional scoring: profession, seniority, ownership', () => {
  const s = scoreLead({ signal_type: 'professional', company: { name: 'Milford Ortho', state: 'CT' }, facts: { profession: 'dentist', specialty: 'Orthodontics', since: 1990, soleProprietor: true, siteTitle: 'Founder' } });
  assert.ok(s.score >= 90, `score ${s.score}`);
  const junior = scoreLead({ signal_type: 'professional', company: { name: 'X', state: 'NY' }, facts: { profession: 'engineer', since: new Date().getFullYear() - 3 } });
  assert.ok(junior.score < s.score);
});
