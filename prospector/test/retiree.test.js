import { fakeWeb } from './helpers.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseFtcList, parseAcquisition, parseIco, acquisitionNews, DEFAULT_ACQUISITION_FEEDS } from '../src/sources/retiree.js';
import { scoreLead } from '../src/qualify.js';
import fs from 'node:fs';

test('FTC list parses acquirer, acquired party and entities', () => {
  const html = `<article class="node--type-early-termination-notice"><h3 class="node-title"><a href="/legal-library/browse/early-termination-notices/20270127">20270127: BharCap; Rishi Gautam</a></h3>
    <div class="field--name-field-date"><time datetime="2026-11-24T12:00:00Z">Nov 24</time></div>
    <div class="field--name-field-acquiring-party"><div class="field__item">BharCap Partners II, LP</div></div>
    <div class="field--name-field-acquired-party"><div class="field__item">Rishi Gautam</div></div>
    <div class="field--name-field-other-entities"><div class="field__item">Venning Advisors Group, LLC</div></div></article>`;
  const [it] = parseFtcList(html);
  assert.deepEqual([it.acquiring[0], it.acquired[0], it.entities[0], it.date.slice(0, 10)], ['BharCap Partners II, LP', 'Rishi Gautam', 'Venning Advisors Group, LLC', '2026-11-24']);
});

test('acquisition headlines name the company that was sold', () => {
  assert.deepEqual(parseAcquisition('Acme Industrial Acquires Smith Precision Machining, a Family-Owned Manufacturer'), { acquirer: 'Acme Industrial', target: 'Smith Precision Machining' });
  assert.deepEqual(parseAcquisition('Blue River Dental Group Acquired by Heartland Dental'), { acquirer: 'Heartland Dental', target: 'Blue River Dental Group' });
  assert.equal(parseAcquisition('Quarterly results announced'), null);
});

test('news feeds never include Bloomberg', async () => {
  assert.ok(!DEFAULT_ACQUISITION_FEEDS.some((f) => /bloomberg/i.test(f)));
  assert.ok(!/bloomberg/i.test(fs.readFileSync(new URL('../src/seed.js', import.meta.url), 'utf8').replace(/no Bloomberg/gi, '')));
  const web = fakeWeb({ 'https://feeds.example.com/ma.rss': '<rss><channel><item><title>Acme Industrial Acquires Smith Precision Machining, a manufacturer</title><link>https://x/1</link></item></channel></rss>', 'https://www.sec.gov/files/company_tickers.json': '{}' });
  const out = []; for await (const c of acquisitionNews({ feeds: ['https://feeds.example.com/ma.rss', 'https://feeds.bloomberg.com/markets/news.rss'] }, { cursor: {} })) out.push(c);
  web.restore();
  assert.equal(out.length, 1); assert.equal(out[0].company.name, 'Smith Precision Machining');
  assert.ok(!web.hits.some((u) => /bloomberg/.test(u)));
});

test('foundation "in care of" names become trustees', () => {
  assert.deepEqual(parseIco('% KEVIN FEENEY TREASURER'), { first_name: 'Kevin', last_name: 'Feeney', full_name: 'Kevin Feeney', title: 'Treasurer' });
  assert.equal(parseIco('% ROBERT AND JUDITH STURGIS').full_name, 'Robert Sturgis');
  assert.equal(parseIco('% FOUNDATION SOURCE'), null);
  assert.equal(parseIco('% SMITH & CO CPAS LLP'), null);
});

test('retiree scoring', () => {
  assert.ok(scoreLead({ signal_type: 'retiree_foundation_trustee', company: { name: 'F', state: 'CT' }, facts: { assets: 30e6 } }).score >= 70);
  assert.ok(scoreLead({ signal_type: 'retiree_senior_professional', company: { name: 'Leventhal Law', state: 'NY' }, facts: { profession: 'attorney', since: 1974, siteTitle: 'Of Counsel' } }).score >= 80);
});
