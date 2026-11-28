// End to end: a UCC signal -> website crawl -> verified contact -> email sent -> reply -> warm lead; plus unsubscribe.
import { fakeSmtp, fakeWeb } from './helpers.js';
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { simpleParser } from 'mailparser';
import { open, run, get, setSetting, isSuppressed } from '../src/db.js';
import { seed } from '../src/seed.js';
import { ingest, enrichLead, enroll } from '../src/pipeline.js';
import { sendStep, unsubToken } from '../src/mailer.js';
import { handleMessage } from '../src/replies.js';
import { createServer } from '../src/server.js';

let smtp, web;
const HOME = `<html><head><title>Acme Roofing | Stamford, CT roofers</title></head><body>
  <nav><a href="/our-team">Our Team</a> <a href="/contact">Contact</a> <a href="/gallery">Gallery</a></nav>
  <p>Family-owned roofing in Stamford since 1988. Call (203) 555-0100.</p></body></html>`;
const TEAM = `<html><body><h1>Meet the team</h1>
  <div class="team-member"><h3>Jane Smith</h3><p>Owner &amp; President</p></div>
  <div class="team-member"><h3>Tom Ray</h3><p>Office Manager</p><a href="mailto:tray@acmeroofing.com">tray@acmeroofing.com</a></div></body></html>`;
const CONTACT = `<html><body><p>Email us: info@acmeroofing.com</p></body></html>`;

before(async () => {
  open(); seed();
  smtp = await fakeSmtp({ mailboxes: ['jsmith@acmeroofing.com', 'tray@acmeroofing.com', 'info@acmeroofing.com'] });
  web = fakeWeb({ 'https://acmeroofing.com/': HOME, 'https://acmeroofing.com/our-team': TEAM, 'https://acmeroofing.com/contact': CONTACT, 'https://acmeroofing.com/robots.txt': 'User-agent: *\nDisallow: /admin' });
  setSetting('verify_port', String(smtp.port));
  setSetting('verify_from', 'verify@altdesk.com');
  // Pretend DNS says acmeroofing.com's mail server is our fake one.
  run("INSERT INTO domain_checks (domain, mx, catch_all) VALUES ('acmeroofing.com', '[\"127.0.0.1\"]', NULL)");
  run("UPDATE desks SET enabled = 1, personalize = 0, from_name = 'Sam Rep', company_name = 'Block Equity', physical_address = '1 Main St, Grand Rapids, MI', min_score = 50 WHERE id = 'alt_finance'");
  run(`INSERT INTO inboxes (desk_id, email, from_name, smtp_host, smtp_port, smtp_secure, smtp_user, smtp_pass, status, daily_cap) VALUES ('alt_finance', 'sam@altdesk.com', 'Sam Rep', '127.0.0.1', ?, 0, 'sam@altdesk.com', 'x', 'ok', 40)`, smtp.port);
});
after(() => { smtp.close(); web.restore(); });

const signal = {
  external_key: 'ucc:ct:acmeroofing:06901', signal_type: 'mca_stack',
  signal_summary: 'Acme Roofing LLC (Stamford, CT): stacked merchant cash advances — 3 MCA filings from 2 funders',
  evidence: { filings: [] }, company: { name: 'Acme Roofing LLC', city: 'Stamford', state: 'CT', zip: '06901' }, person: null,
  facts: { recentMca: 3, funders: 2, latest: new Date().toISOString().slice(0, 10) },
};

test('lead is crawled, the owner found, the email inferred from the site pattern and verified', async () => {
  const { id } = ingest('alt_finance', null, signal);
  const desk = get("SELECT * FROM desks WHERE id = 'alt_finance'");
  const found = await enrichLead(get('SELECT * FROM leads WHERE id = ?', id), desk);
  assert.ok(found, 'a contact was found');
  const lead = get('SELECT * FROM leads WHERE id = ?', id);
  assert.equal(lead.status, 'ready');
  assert.equal(lead.contact_email, 'jsmith@acmeroofing.com'); // Owner ranked first; pattern "flast" learned from tray@
  assert.equal(lead.contact_name, 'Jane Smith');
  assert.match(lead.status_reason, /pattern flast/);
  assert.ok(smtp.rcptChecks.includes('jsmith@acmeroofing.com'), 'mailbox was checked over SMTP before use');
  const company = get('SELECT * FROM companies WHERE id = ?', lead.company_id);
  assert.equal(company.domain, 'acmeroofing.com');
  assert.ok(web.hits.some((u) => u.includes('/our-team')));
  assert.ok(!web.hits.some((u) => u.includes('/gallery')), 'only contact/team/about pages are crawled');
});

test('ready lead is enrolled and the first email is sent with unsubscribe link and header', async () => {
  const desk = get("SELECT * FROM desks WHERE id = 'alt_finance'");
  const lead = get("SELECT * FROM leads WHERE contact_email = 'jsmith@acmeroofing.com'");
  const camp = await enroll(lead, desk);
  assert.equal(camp.name, 'MCA consolidation');
  const enr = get('SELECT * FROM enrollments WHERE lead_id = ?', lead.id);
  assert.ok(await sendStep(enr, desk));
  const sent = smtp.messages.at(-1);
  assert.deepEqual(sent.to, ['jsmith@acmeroofing.com']);
  const mail = await simpleParser(sent.data);
  assert.equal(mail.subject, 'Acme Roofing LLC: one payment instead of several');
  assert.match(sent.data, /List-Unsubscribe-Post: List-Unsubscribe=One-Click/);
  assert.match(sent.data, /List-Unsubscribe:\s*<http[^>]+\/u\//);
  assert.match(mail.text, /^Hi Jane,/);
  assert.match(mail.text, /1 Main St, Grand Rapids, MI/);
  assert.match(mail.text, /Not interested\? Reply "unsubscribe" or click http/);
  const after = get('SELECT * FROM enrollments WHERE id = ?', enr.id);
  assert.equal(after.step, 2);
  assert.ok(after.next_send_at > new Date().toISOString(), 'follow-up scheduled days later');
  assert.equal(get('SELECT status FROM leads WHERE id = ?', lead.id).status, 'contacted');
});

test('an out-of-office reply is ignored; a human reply makes a warm lead and queues HubSpot', async () => {
  const msg = get("SELECT * FROM messages WHERE direction = 'out' ORDER BY id DESC LIMIT 1");
  const inbox = get("SELECT * FROM inboxes WHERE email = 'sam@altdesk.com'");
  const ooo = await simpleParser(`From: Jane Smith <jsmith@acmeroofing.com>\r\nTo: sam@altdesk.com\r\nSubject: Automatic reply: ${msg.subject}\r\nAuto-Submitted: auto-replied\r\nIn-Reply-To: ${msg.message_id}\r\n\r\nOut until Monday.`);
  assert.equal(await handleMessage(ooo, inbox), 'auto_reply');
  assert.equal(get('SELECT status FROM enrollments WHERE id = ?', msg.enrollment_id).status, 'active');
  const reply = await simpleParser(`From: Jane Smith <jsmith@acmeroofing.com>\r\nTo: sam@altdesk.com\r\nSubject: Re: ${msg.subject}\r\nIn-Reply-To: ${msg.message_id}\r\nReferences: ${msg.message_id}\r\n\r\nYes, we have three advances right now. Can you call me tomorrow at 10?\r\n\r\nOn Tue, Sam Rep wrote:\r\n> Hi Jane`);
  assert.equal(await handleMessage(reply, inbox), 'human');
  const lead = get('SELECT * FROM leads WHERE id = ?', msg.lead_id);
  assert.equal(lead.status, 'warm');
  assert.equal(get('SELECT status FROM enrollments WHERE id = ?', msg.enrollment_id).status, 'stopped');
  assert.equal(get('SELECT status FROM hubspot_sync WHERE lead_id = ?', lead.id).status, 'pending');
});

test('a person whose mailbox does not exist is not emailed', async () => {
  const { id } = ingest('alt_finance', null, { ...signal, external_key: 'ucc:ct:other', company: { name: 'Acme Roofing LLC', city: 'Stamford', state: 'CT', zip: '06901' }, signal_type: 'tax_lien', person: { first_name: 'Zed', last_name: 'Nobody', full_name: 'Zed Nobody', title: 'Owner' } });
  run("UPDATE leads SET signal_type = 'form144_sale' WHERE id = ?", id); // personal lead: no colleague substitution
  const desk = get("SELECT * FROM desks WHERE id = 'alt_finance'");
  const found = await enrichLead(get('SELECT * FROM leads WHERE id = ?', id), desk);
  assert.equal(found, null);
  const lead = get('SELECT * FROM leads WHERE id = ?', id);
  assert.equal(lead.status, 'no_contact');
  assert.equal(get("SELECT status FROM email_checks WHERE email = 'znobody@acmeroofing.com'").status, 'invalid');
});

test('one-click unsubscribe suppresses the address everywhere', async () => {
  const server = createServer();
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();
  const token = unsubToken('tray@acmeroofing.com');
  const page = await fetch(`http://127.0.0.1:${port}/u/${token}`);
  assert.match(await page.text(), /Stop all emails/);
  const res = await fetch(`http://127.0.0.1:${port}/u/${token}`, { method: 'POST', body: 'List-Unsubscribe=One-Click' });
  assert.equal(res.status, 200);
  assert.ok(isSuppressed('tray@acmeroofing.com'));
  const bad = await fetch(`http://127.0.0.1:${port}/u/${token.slice(0, -2)}xx`);
  assert.equal(bad.status, 400);
  server.close();
});
