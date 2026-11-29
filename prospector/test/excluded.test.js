import './helpers.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { open, run, get, all, setting, ensureColumns } from '../src/db.js';
import { seed } from '../src/seed.js';
import { ingest, applyExcludedStates } from '../src/pipeline.js';
import { parseStates } from '../src/qualify.js';

open(); seed();
const cand = (key, state, name = 'Lone Star Roofing LLC') => ({ external_key: key, signal_type: 'mca_position', signal_summary: 'x', company: { name, city: 'X', state, zip: '73301' }, person: null, facts: { latest: new Date().toISOString().slice(0, 10) } });

test('alt finance excludes TX by default; other desks do not', () => {
  assert.equal(get("SELECT excluded_states s FROM desks WHERE id='alt_finance'").s, 'TX');
  const a = ingest('alt_finance', null, cand('k1', 'tx '));
  assert.equal(a.status, 'disqualified');
  assert.equal(get('SELECT status_reason r FROM leads WHERE id = ?', a.id).r, 'excluded state (TX) by operator');
  assert.equal(ingest('ib', null, cand('k2', 'TX')).status, 'new');
  assert.equal(ingest('alt_finance', null, cand('k3', 'CT', 'Nutmeg Pizza LLC')).status, 'new');
});

test('changing excluded states re-applies to open leads only', () => {
  const open1 = ingest('alt_finance', null, cand('nj1', 'NJ', 'Garden Deli LLC'));
  const done = ingest('alt_finance', null, cand('nj2', 'NJ', 'Shore Auto LLC'));
  run("UPDATE leads SET status = 'enrolled' WHERE id = ?", done.id);
  run("UPDATE desks SET excluded_states = 'TX,NJ' WHERE id = 'alt_finance'");
  assert.ok(applyExcludedStates('alt_finance') >= 1);
  assert.equal(get('SELECT status s FROM leads WHERE id = ?', open1.id).s, 'disqualified');
  assert.equal(get('SELECT status s FROM leads WHERE id = ?', done.id).s, 'enrolled');
});

test('existing install migrates without duplicating default sources', () => {
  run('ALTER TABLE desks DROP COLUMN excluded_states');
  run('DELETE FROM migrations'); run("UPDATE sources SET seed_key = ''"); run("DELETE FROM settings WHERE key = 'seeded_source_keys'");
  ensureColumns(); seed();
  assert.equal(get("SELECT excluded_states s FROM desks WHERE id='alt_finance'").s, 'TX');
  const names = all('SELECT name, count(*) n FROM sources GROUP BY name');
  assert.ok(names.every((r) => r.n === 1));
  assert.equal(get("SELECT count(*) n FROM sources WHERE seed_key = ''").n, 0);
  run("DELETE FROM sources WHERE seed_key = 'alt.usaspending'"); seed();
  assert.equal(get("SELECT count(*) n FROM sources WHERE seed_key = 'alt.usaspending'").n, 0, 'deleted defaults stay deleted');
});

test('parseStates', () => assert.deepEqual(parseStates('tx, ny,XX,,ct,TX'), ['TX', 'NY', 'CT']));

test('renamed default sources are matched by their old name (no duplicate)', () => {
  run('DELETE FROM migrations'); run("UPDATE sources SET seed_key = ''"); run("DELETE FROM settings WHERE key = 'seeded_source_keys'");
  run("UPDATE sources SET name = 'Form D: operating companies raising capital (growth / M&A)' WHERE type = 'formd' AND desk_id = 'ib'");
  seed();
  assert.equal(get("SELECT count(*) n FROM sources WHERE desk_id = 'ib' AND type = 'formd'").n, 1);
});
