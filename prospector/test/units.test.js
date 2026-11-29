import './helpers.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extractFromHtml, rankLinks, guessDomains, detectPattern, applyPattern, matchScore, deobfuscate, nameTokens } from '../src/crawl.js';
import { classifySecuredParty } from '../src/mca.js';
import { scoreLead } from '../src/qualify.js';
import { parseRobots, robotsAllows } from '../src/http.js';
import { syntaxOk } from '../src/verify.js';
import { render, inWindow } from '../src/mailer.js';
import { splitPersonName, parseFormD } from '../src/sources/sec.js';
import { classify, newText, bouncedAddress } from '../src/replies.js';
import { simpleParser } from 'mailparser';

test('extracts team members, titles and emails from a team page', () => {
  const html = `<html><body>
    <div class="team-member"><h3>Jane Smith</h3><p>Founder &amp; CEO</p><a href="mailto:jsmith@acme.com">Email</a></div>
    <div class="team-member"><h3>Robert O'Neil</h3><p class="title">Chief Financial Officer</p></div>
    <div class="card"><h4>Our Services</h4><p>Director of fun things</p></div>
    <p>Questions? Write to info [at] acme [dot] com or call (203) 555-0142.</p>
    <a href="/cdn-cgi/l/email-protection" data-cfemail="5d3e32332929">x</a>
    <script type="application/ld+json">{"@type":"Person","name":"Ana Lopez","jobTitle":"President","email":"ana.lopez@acme.com"}</script>
  </body></html>`;
  const x = extractFromHtml(html, 'https://acme.com/team', 'acme.com');
  const names = x.people.map((p) => p.full_name);
  assert.ok(names.includes('Jane Smith'));
  assert.ok(names.includes("Robert O'neil") || names.includes("Robert O'Neil"));
  assert.ok(names.includes('Ana Lopez'));
  assert.ok(!names.some((n) => /Services/.test(n)));
  assert.equal(x.people.find((p) => p.full_name === 'Jane Smith').email, 'jsmith@acme.com');
  assert.match(x.people.find((p) => p.full_name === 'Jane Smith').title, /CEO/);
  assert.ok(x.emails.includes('info@acme.com'));
  assert.ok(x.emails.includes('ana.lopez@acme.com'));
  assert.ok(x.phones.includes('(203) 555-0142'));
});

test('ranks contact, team and about links on the same site first', () => {
  const html = `<a href="/blog">Blog</a><a href="/about-us">About</a><a href="https://facebook.com/acme">FB</a><a href="/contact">Contact us</a><a href="/our-team">Meet the team</a><a href="/files/a.pdf">pdf</a>`;
  const links = rankLinks(html, 'https://acme.com/', 'acme.com');
  assert.deepEqual(links, ['https://acme.com/contact', 'https://acme.com/our-team', 'https://acme.com/about-us']);
});

test('domain guesses and homepage matching', () => {
  assert.ok(guessDomains("Bill's Service of Stamford, Inc.").includes('billsservicestamford.com') || guessDomains("Bill's Service of Stamford, Inc.").includes('billsstamford.com'));
  assert.ok(guessDomains('Original Occum Pizza LLC').includes('originaloccumpizza.com'));
  assert.deepEqual(nameTokens('The LCF Group, Inc.'), ['lcf']);
  const page = '<title>Original Occum Pizza | Norwich CT</title><body>Call 860-555-1234. 06360</body>';
  assert.ok(matchScore(page, { name: 'Original Occum Pizza LLC', city: 'Norwich', zip: '06360', phone: '8605551234' }) >= 80);
  assert.equal(matchScore('<title>This domain is for sale</title>', { name: 'Original Occum Pizza' }), 0);
});

test('learns an email pattern from the website and applies it', () => {
  const people = [{ first_name: 'Jane', last_name: 'Smith', email: 'jsmith@acme.com' }, { first_name: 'Tom', last_name: 'Ray', email: 'tray@acme.com' }];
  assert.equal(detectPattern(people, 'acme.com'), 'flast');
  assert.equal(applyPattern('flast', { first_name: 'Ana', last_name: 'López' }, 'acme.com'), 'alopez@acme.com');
  assert.equal(applyPattern('first.last', { first_name: 'Ana', last_name: 'Lopez' }, 'acme.com'), 'ana.lopez@acme.com');
});

test('deobfuscates [at] [dot] emails', () => {
  assert.equal(deobfuscate('jane [at] acme [dot] com'), 'jane@acme.com');
});

test('classifies UCC secured parties', () => {
  assert.equal(classifySecuredParty('THE LCF GROUP, INC.'), 'mca');
  assert.equal(classifySecuredParty('Bitty Advance 2, LLC'), 'mca');
  assert.equal(classifySecuredParty('CORPORATION SERVICE COMPANY, AS REPRESENTATIVE'), 'mca_representative');
  assert.equal(classifySecuredParty('C T Corporation System, as representative'), 'mca_representative');
  assert.equal(classifySecuredParty('U.S. Small Business Administration'), 'sba');
  assert.equal(classifySecuredParty('IRS Hartford Connecticut'), 'tax');
  assert.equal(classifySecuredParty('CITY OF BRIDGEPORT TAX COLLECTOR'), 'tax');
  assert.equal(classifySecuredParty('Kubota Credit Corporation, U.S.A.'), 'equipment');
  assert.equal(classifySecuredParty('GOODLEAP, LLC'), 'consumer');
  assert.equal(classifySecuredParty('WEBSTER BANK, N.A.'), 'bank');
});

test('scores real opportunities and disqualifies non-opportunities', () => {
  const stack = scoreLead({ signal_type: 'mca_stack', company: { name: 'Acme LLC', state: 'CT' }, facts: { recentMca: 3, funders: 3, latest: new Date().toISOString().slice(0, 10) } });
  assert.ok(stack.score >= 85, `stack score ${stack.score}`);
  const fund = scoreLead({ signal_type: 'formd_raise', company: { name: 'X Fund LP', state: 'NY' }, facts: { pooled: true } });
  assert.ok(fund.disqualify);
  const tiny = scoreLead({ signal_type: 'formd_raise', company: { name: 'Tiny Inc', state: 'CA' }, facts: { offering: 150000, noAgent: true } });
  assert.match(tiny.disqualify, /too small/);
  const raise = scoreLead({ signal_type: 'formd_raise', company: { name: 'Nahlia Inc', state: 'CA' }, facts: { offering: 25e6, sold: 3e6, noAgent: true } });
  assert.ok(raise.score >= 65 && !raise.disqualify); // Form D is a secondary source (D-01)
  const foreign = scoreLead({ signal_type: 'form144_sale', company: { name: 'Aura', state: 'D8' }, facts: { value: 9e6 } });
  assert.match(foreign.disqualify, /non-U.S./);
});

test('robots.txt rules', () => {
  const rules = parseRobots('User-agent: *\nDisallow: /private\nAllow: /private/contact\n\nUser-agent: badbot\nDisallow: /');
  assert.equal(robotsAllows(rules, '/team'), true);
  assert.equal(robotsAllows(rules, '/private/x'), false);
  assert.equal(robotsAllows(rules, '/private/contact'), true);
});

test('email syntax and placeholder filter', () => {
  assert.ok(syntaxOk('jane.smith@acme.com'));
  assert.ok(!syntaxOk('name@example.com'));
  assert.ok(!syntaxOk('logo@2x.png'));
  assert.ok(!syntaxOk('bad@@acme.com'));
});

test('templates merge with fallbacks and drop empty lines', () => {
  const out = render('Hi {{first_name|there}},\n\n{{ai_line}}\n\nWe help {{company}}.', { first_name: '', company: 'Acme', ai_line: '' });
  assert.equal(out, 'Hi there,\n\nWe help Acme.');
});

test('send window respects desk time zone and days', () => {
  const desk = { timezone: 'America/New_York', send_start: '09:00', send_end: '17:00', send_days: '1,2,3,4,5' };
  assert.equal(inWindow(desk, new Date('2026-12-01T15:00:00Z')), true); // Tue 10:00 ET
  assert.equal(inWindow(desk, new Date('2026-12-01T23:00:00Z')), false); // Tue 18:00 ET
  assert.equal(inWindow(desk, new Date('2026-11-29T15:00:00Z')), false); // Sunday
});

test('person names from SEC filings', () => {
  assert.deepEqual(splitPersonName('BENTLEY, GREGORY S'), { first: 'Gregory', last: 'Bentley' });
  assert.deepEqual(splitPersonName('Gregory Q Brown'), { first: 'Gregory', last: 'Brown' });
});

test('parses a Form D', () => {
  const xml = `<edgarSubmission><primaryIssuer><entityName>Nahlia Inc.</entityName><issuerAddress><street1>1 Main</street1><city>LOS ALTOS</city><stateOrCountry>CA</stateOrCountry><zipCode>94022</zipCode></issuerAddress><issuerPhoneNumber>650-555-0101</issuerPhoneNumber></primaryIssuer>
    <relatedPersonsList><relatedPersonInfo><relatedPersonName><firstName>JANE</firstName><lastName>DOE</lastName></relatedPersonName><relatedPersonRelationshipList><relationship>Executive Officer</relationship></relatedPersonRelationshipList><relationshipClarification>CEO</relationshipClarification></relatedPersonInfo></relatedPersonsList>
    <offeringData><industryGroup><industryGroupType>Biotechnology</industryGroupType></industryGroup><issuerSize><revenueRange>Decline to Disclose</revenueRange></issuerSize>
    <salesCompensationList></salesCompensationList><offeringSalesAmounts><totalOfferingAmount>5000000</totalOfferingAmount><totalAmountSold>300000</totalAmountSold><totalRemaining>4700000</totalRemaining></offeringSalesAmounts></offeringData></edgarSubmission>`;
  const d = parseFormD(xml);
  assert.equal(d.name, 'Nahlia Inc.');
  assert.equal(d.city, 'Los Altos');
  assert.equal(d.totalOffering, 5000000);
  assert.deepEqual(d.recipients, []);
  assert.equal(d.persons[0].first_name, 'Jane');
  assert.equal(d.persons[0].clarification, 'CEO');
});

test('reply classification', async () => {
  const human = await simpleParser('From: Jane <jane@acme.com>\r\nTo: rep@desk.com\r\nSubject: Re: Capital\r\nIn-Reply-To: <a@desk.com>\r\n\r\nSure, call me Tuesday.\r\n\r\nOn Mon, Nov 30, 2026 at 9:00 AM Rep wrote:\r\n> Hi Jane, unsubscribe link here\r\n');
  assert.equal(classify(human), 'human');
  assert.equal(newText(human.text), 'Sure, call me Tuesday.');
  const ooo = await simpleParser('From: jane@acme.com\r\nSubject: Automatic reply: Capital\r\nAuto-Submitted: auto-replied\r\n\r\nI am out of the office.');
  assert.equal(classify(ooo), 'auto_reply');
  const unsub = await simpleParser('From: jane@acme.com\r\nSubject: Re: Capital\r\n\r\nPlease remove me from your list.');
  assert.equal(classify(unsub), 'unsubscribe');
  const bounce = await simpleParser('From: Mail Delivery Subsystem <mailer-daemon@googlemail.com>\r\nSubject: Delivery Status Notification (Failure)\r\n\r\nYour message wasn\'t delivered to bob@acme.com because the address couldn\'t be found.\r\nFinal-Recipient: rfc822; bob@acme.com\r\n');
  assert.equal(classify(bounce), 'bounce');
  assert.equal(bouncedAddress(bounce, []), 'bob@acme.com');
});

import { fromPPP, sizeSignals } from '../src/size.js';
import { resolveColumns } from '../src/sources/bulk.js';
test('size estimates and website signals', () => {
  const s = fromPPP({ loan: 769358, jobs: 62, naics: '325510' });
  assert.equal(s.band, 'lmm'); assert.match(s.reason, /PPP loan/);
  assert.equal(fromPPP({ loan: 160000, jobs: 0, naics: '722511' }).band, 'below');
  assert.deepEqual(sizeSignals('Family-owned since 1962. Third generation. Over 120 employees across 4 locations. Smith & Sons.'), { founded: 1962, employees: 120, locations: 4, familyOwned: true, generation: 3, andSons: true });
  assert.ok(sizeSignals('a portfolio company of XYZ Capital').notIndependent);
  assert.throws(() => resolveColumns(['FOO', 'BAR']), /layout changed/);
  assert.equal(resolveColumns(['SPONSOR_DFE_NAME', 'SPONS_DFE_MAIL_US_STATE', 'TOT_ACTIVE_PARTCP_CNT']).active, 'TOT_ACTIVE_PARTCP_CNT');
});
test('middle-market scoring: band priority and disqualifiers', () => {
  const lmm = scoreLead({ signal_type: 'mm_company', company: { name: 'Sumter Coatings Inc', state: 'SC' }, facts: { size: { band: 'lmm' }, siteSignals: { founded: 1980 } } });
  assert.ok(lmm.score >= 80, `lmm ${lmm.score}`);
  assert.match(scoreLead({ signal_type: 'mm_company', company: { name: 'Tiny LLC', state: 'SC' }, facts: { size: { band: 'below' } } }).disqualify, /under \$2.5M/);
});
