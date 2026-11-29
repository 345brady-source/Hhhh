// Lead pipeline: ingest -> qualify -> enrich (website + contacts) -> verify email -> enroll in a campaign.
import { get, all, run, json, now, log, isSuppressed, tx } from './db.js';
import { scoreLead, parseStates } from './qualify.js';
import { discoverWebsite, crawlSite, detectPattern, applyPattern, candidateEmails, domainOf, nameTokens } from './crawl.js';
import { verifyEmail, sendable, ROLE } from './verify.js';
import { personalLine } from './ai.js';
import { sizeSignals, fromEmployees } from './size.js';

export const normName = (s) => nameTokens(s).join(' ') || String(s || '').toLowerCase().trim();

function upsertCompany(c) {
  const norm = normName(c.name); const state = String(c.state || '').trim().toUpperCase();
  const existing = get('SELECT * FROM companies WHERE norm_name = ? AND state = ?', norm, state);
  if (existing) {
    // Fill blanks with new data, never overwrite.
    const fields = ['address', 'city', 'zip', 'phone', 'website', 'cik'];
    const upd = fields.filter((f) => !existing[f] && c[f]);
    if (upd.length) run(`UPDATE companies SET ${upd.map((f) => `${f} = ?`).join(', ')} WHERE id = ?`, ...upd.map((f) => String(c[f])), existing.id);
    return existing.id;
  }
  return Number(run('INSERT INTO companies (name, norm_name, address, city, state, zip, phone, website, cik) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    c.name, norm, c.address || '', c.city || '', state, String(c.zip || ''), c.phone || '', c.website || '', c.cik || '').lastInsertRowid);
}

function upsertPerson(companyId, p, source) {
  if (!p?.full_name) return null;
  const ex = get('SELECT * FROM people WHERE company_id = ? AND lower(full_name) = lower(?)', companyId, p.full_name);
  if (ex) {
    if (!ex.title && p.title) run('UPDATE people SET title = ? WHERE id = ?', p.title, ex.id);
    if (!ex.email && p.email) run('UPDATE people SET email = ?, email_source = ? WHERE id = ?', p.email.toLowerCase(), source, ex.id);
    return ex.id;
  }
  return Number(run('INSERT INTO people (company_id, first_name, last_name, full_name, title, email, email_source, phone, source) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    companyId, p.first_name || '', p.last_name || '', p.full_name, p.title || '', (p.email || '').toLowerCase(), p.email ? source : '', p.phone || '', source).lastInsertRowid);
}

export const excludedStates = (deskId) => parseStates(get('SELECT excluded_states FROM desks WHERE id = ?', deskId)?.excluded_states || '');
const REOPENABLE = ['new', 'below_threshold', 'no_contact', 'ready'];

// Store one connector result as a lead (or refresh the signal on an existing one).
export function ingest(deskId, sourceId, c) {
  let { score, parts, disqualify } = scoreLead(c);
  const st = String(c.company?.state || '').trim().toUpperCase();
  if (!disqualify && st && excludedStates(deskId).includes(st)) { disqualify = `excluded state (${st}) by operator`; parts = [...parts, [0, disqualify]]; }
  return tx(() => {
    const companyId = upsertCompany(c.company);
    const personId = c.person ? upsertPerson(companyId, c.person, 'signal') : null;
    const existing = get('SELECT id, status FROM leads WHERE desk_id = ? AND external_key = ?', deskId, c.external_key);
    if (existing) {
      run('UPDATE leads SET signal_summary = ?, evidence = ?, score = ?, score_detail = ?, facts = ?, updated_at = ? WHERE id = ?', c.signal_summary, JSON.stringify(c.evidence || {}), score, JSON.stringify(parts), JSON.stringify(c.facts || {}), now(), existing.id);
      if (disqualify && REOPENABLE.includes(existing.status)) run("UPDATE leads SET status = 'disqualified', status_reason = ? WHERE id = ?", disqualify, existing.id);
      return { id: existing.id, created: false };
    }
    const status = disqualify ? 'disqualified' : 'new';
    if (c.facts?.size) run('UPDATE companies SET size = ?, naics = COALESCE(NULLIF(naics, \'\'), ?) WHERE id = ?', JSON.stringify(c.facts.size), String(c.facts.naics || ''), companyId);
    const id = Number(run(`INSERT INTO leads (desk_id, source_id, external_key, company_id, person_id, signal_type, signal_summary, evidence, score, score_detail, status, status_reason, facts)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, deskId, sourceId, c.external_key, companyId, personId, c.signal_type, c.signal_summary || '', JSON.stringify(c.evidence || {}), score, JSON.stringify(parts), status, disqualify || '', JSON.stringify(c.facts || {})).lastInsertRowid);
    return { id, created: true, status };
  });
}

// Re-apply a desk's excluded states to leads not yet contacted.
export function applyExcludedStates(deskId) {
  let n = 0;
  for (const st of excludedStates(deskId)) {
    n += Number(run(`UPDATE leads SET status = 'disqualified', status_reason = ?, updated_at = ? WHERE desk_id = ? AND status IN ('new','below_threshold','no_contact','ready')
      AND company_id IN (SELECT id FROM companies WHERE upper(trim(state)) = ?)`, `excluded state (${st}) by operator`, now(), deskId, st).changes);
  }
  if (n) log(deskId, 'config', `excluded states applied: ${n} leads disqualified`);
  return n;
}

const TITLE_RANK = [/owner|founder|ceo|chief executive|president|principal|managing (partner|member|director)|proprietor/i, /cfo|chief financial|controller|treasurer|finance/i, /coo|chief operating|general manager/i, /partner|chair|member/i, /director|vice president|\bvp\b/i, /manager/i];
const rankTitle = (t) => { const i = TITLE_RANK.findIndex((re) => re.test(t || '')); return i < 0 ? 99 : i; };

// Website discovery + deep crawl for a company (cached for 60 days).
export async function enrichCompany(company, extraDomains = []) {
  if (company.crawl_status === 'done' && company.crawled_at && Date.now() - new Date(company.crawled_at) < 60 * 86400000) return company;
  if (company.crawl_status === 'no_site' && company.crawled_at && Date.now() - new Date(company.crawled_at) < 30 * 86400000) return company;
  const site = await discoverWebsite(company, extraDomains);
  if (!site) {
    run("UPDATE companies SET crawl_status = 'no_site', crawled_at = ? WHERE id = ?", now(), company.id);
    return get('SELECT * FROM companies WHERE id = ?', company.id);
  }
  const crawl = await crawlSite(site.url, { homepageHtml: site.html });
  for (const p of crawl.people) upsertPerson(company.id, p, p.source?.startsWith('claude') ? p.source : 'website');
  const people = all('SELECT * FROM people WHERE company_id = ?', company.id);
  const pattern = detectPattern(people, crawl.domain);
  const sig = sizeSignals(crawl.text);
  run('UPDATE companies SET size_signals = ? WHERE id = ?', JSON.stringify(sig), company.id);
  if (sig.employees && !company.size) { const est = fromEmployees(sig.employees, company.naics, 'website', `website says ${sig.employees} employees`); if (est) run('UPDATE companies SET size = ? WHERE id = ?', JSON.stringify(est), company.id); }
  run(`UPDATE companies SET website = ?, domain = ?, domain_evidence = ?, crawl_status = 'done', crawled_at = ?, site_emails = ?, site_phones = ?, email_pattern = ?,
       phone = CASE WHEN phone = '' THEN ? ELSE phone END WHERE id = ?`,
    site.url, crawl.domain, `${site.evidence}; crawled ${crawl.pages.length} pages`, now(), JSON.stringify(crawl.emails), JSON.stringify(crawl.phones), pattern, crawl.phones[0] || '', company.id);
  return get('SELECT * FROM companies WHERE id = ?', company.id);
}

// Find a deliverable address for a person at a domain.
async function emailForPerson(person, company, desk) {
  const domain = company.domain;
  const tries = [];
  if (person.email) tries.push([person.email, person.email_source || 'source']);
  if (domain) {
    const siteEmails = json(company.site_emails, []);
    const byName = siteEmails.find((e) => { const l = e.split('@')[0]; const f = (person.first_name || '').toLowerCase(), la = (person.last_name || '').toLowerCase(); return la && l.includes(la) && (l.includes(f) || l.startsWith(f[0])); });
    if (byName) tries.push([byName, 'found on website']);
    if (company.email_pattern) tries.push([applyPattern(company.email_pattern, person, domain), `pattern ${company.email_pattern} seen on website`]);
    else for (const c of candidateEmails(person, domain)) tries.push([c, 'common pattern']);
  }
  const seen = new Set();
  for (const [email, how] of tries) {
    if (!email || seen.has(email)) continue; seen.add(email);
    if (isSuppressed(email)) continue;
    const v = await verifyEmail(email);
    run('UPDATE people SET email_status = ?, email_checked_at = ? WHERE id = ? AND (email = ? OR email = \'\')', v.status, now(), person.id, email);
    // A guessed address on a catch-all domain proves nothing; only accept it if it came from real evidence.
    if (v.status === 'catch_all' && how === 'common pattern') continue;
    if (sendable(v.status, desk)) {
      run('UPDATE people SET email = ?, email_status = ?, email_source = ? WHERE id = ?', email, v.status, how, person.id);
      return { email, how, status: v.status, detail: v.detail };
    }
    if (v.status === 'invalid' && how === 'common pattern' && v.detail.includes('no MX')) break;
  }
  return null;
}

// Re-score a lead with what the crawl learned (website size signals, website-based size).
export function rescoreLead(leadId) {
  const lead = get('SELECT * FROM leads WHERE id = ?', leadId);
  const company = get('SELECT * FROM companies WHERE id = ?', lead.company_id) || {};
  const facts = { ...json(lead.facts, {}), siteSignals: json(company.size_signals, {}) };
  if (lead.person_id) {
    const p = get('SELECT * FROM people WHERE id = ?', lead.person_id);
    const onSite = p && get("SELECT title FROM people WHERE company_id = ? AND lower(last_name) = lower(?) AND source NOT IN ('signal') AND title != '' ORDER BY id LIMIT 1", lead.company_id, p.last_name);
    if (onSite) facts.siteTitle = onSite.title;
  }
  facts.alsoLien = !!get("SELECT 1 FROM leads WHERE company_id = ? AND id != ? AND signal_type IN ('mca_stack','mca_position','tax_lien','sba_loan')", lead.company_id, leadId);
  if (!facts.size && company.size) facts.size = json(company.size, null);
  const { score, parts, disqualify } = scoreLead({ signal_type: lead.signal_type, company, facts, evidence: json(lead.evidence, {}) });
  run('UPDATE leads SET score = ?, score_detail = ?, facts = ? WHERE id = ?', score, JSON.stringify(parts), JSON.stringify(facts), leadId);
  if (disqualify) run("UPDATE leads SET status = 'disqualified', status_reason = ? WHERE id = ? AND status IN ('new','enriching','ready','no_contact')", disqualify, leadId);
  return { score, disqualify };
}

// Enrich one lead and decide whether it can be emailed.
export async function enrichLead(lead, desk) {
  run("UPDATE leads SET status = 'enriching', updated_at = ? WHERE id = ?", now(), lead.id);
  let company = get('SELECT * FROM companies WHERE id = ?', lead.company_id);
  const signalPerson = lead.person_id ? get('SELECT * FROM people WHERE id = ?', lead.person_id) : null;
  company = await enrichCompany(company, signalPerson?.email ? [signalPerson.email.split('@')[1]] : []);
  const re = rescoreLead(lead.id);
  if (re.disqualify) return null;
  const people = all('SELECT * FROM people WHERE company_id = ?', company.id);

  // Who to email, best first: the person in the signal, then decision makers from the website.
  const order = [];
  if (signalPerson) order.push(signalPerson);
  for (const p of people.filter((p) => p.id !== signalPerson?.id).sort((a, b) => rankTitle(a.title) - rankTitle(b.title))) if (rankTitle(p.title) < 99) order.push(p);
  // HNW leads are about one person: don't substitute a colleague.
  const personal = ['form144_sale', 'formd_executive', 'formd_fund_principal', 'professional'].includes(lead.signal_type) || lead.signal_type.startsWith('retiree_');
  const needsNamed = lead.signal_type === 'small_business'; // D-12: own website + named owner/manager with a verified email
  const pool = personal ? order.slice(0, 1) : order.slice(0, 4);

  for (const p of pool) {
    const found = await emailForPerson(p, company, desk);
    if (found) return markReady(lead, p, found);
  }
  // Fall back to the firm's own address for company-level leads.
  if (!personal && !needsNamed && company.domain) {
    const firm = json(company.site_emails, []).filter((e) => e.endsWith('@' + company.domain)).sort((a, b) => Number(ROLE.test(a)) - Number(ROLE.test(b)));
    for (const e of firm.slice(0, 3)) {
      if (isSuppressed(e)) continue;
      const v = await verifyEmail(e);
      if (sendable(v.status, desk) || (v.status === 'catch_all' && desk.allow_catch_all)) return markReady(lead, null, { email: e, how: 'firm address on website', status: v.status, detail: v.detail });
    }
  }
  const why = company.crawl_status === 'no_site' ? 'no website found for the company' : needsNamed ? 'no named owner or manager with a verified email on the website' : 'no deliverable email found';
  run("UPDATE leads SET status = 'no_contact', status_reason = ?, updated_at = ? WHERE id = ?", why, now(), lead.id);
  return null;
}

function markReady(lead, person, found) {
  run(`UPDATE leads SET status = 'ready', status_reason = ?, contact_email = ?, contact_name = ?, contact_title = ?, person_id = COALESCE(?, person_id), updated_at = ? WHERE id = ?`,
    `${found.how}; email ${found.status}: ${found.detail}`, found.email, person?.full_name || '', person?.title || '', person?.id ?? null, now(), lead.id);
  return found;
}

// Put a ready lead into the best matching campaign for its desk.
export async function enroll(lead, desk) {
  if (lead.score < desk.min_score) { run("UPDATE leads SET status = 'below_threshold', updated_at = ? WHERE id = ?", now(), lead.id); return null; }
  if (isSuppressed(lead.contact_email)) { run("UPDATE leads SET status = 'suppressed', updated_at = ? WHERE id = ?", now(), lead.id); return null; }
  const dup = get("SELECT id FROM enrollments WHERE desk_id = ? AND email = ? AND lead_id != ?", desk.id, lead.contact_email, lead.id);
  if (dup) { run("UPDATE leads SET status = 'duplicate', status_reason = 'already contacted from this desk', updated_at = ? WHERE id = ?", now(), lead.id); return null; }
  const campaigns = all('SELECT * FROM campaigns WHERE desk_id = ? AND enabled = 1 ORDER BY id', desk.id);
  const camp = campaigns.find((c) => { const types = json(c.signal_types, []); return (!types.length || types.includes(lead.signal_type)) && lead.score >= c.min_score; });
  if (!camp) { run("UPDATE leads SET status = 'no_campaign', status_reason = 'no enabled campaign matches this signal', updated_at = ? WHERE id = ?", now(), lead.id); return null; }
  if (!get('SELECT 1 FROM templates WHERE campaign_id = ? AND step = 1 AND enabled = 1', camp.id)) return null;
  let line = '';
  if (desk.personalize) {
    const company = get('SELECT name FROM companies WHERE id = ?', lead.company_id);
    line = await personalLine({ desk: desk.name, signal: lead.signal_summary, company: company?.name, person: lead.contact_name, evidence: json(lead.evidence, {}) });
  }
  run('INSERT INTO enrollments (lead_id, campaign_id, desk_id, email, step, status, next_send_at) VALUES (?, ?, ?, ?, 1, \'active\', ?) ON CONFLICT(lead_id) DO NOTHING', lead.id, camp.id, desk.id, lead.contact_email, now());
  run("UPDATE leads SET status = 'enrolled', ai_line = ?, updated_at = ? WHERE id = ?", line, now(), lead.id);
  log(desk.id, 'enrolled', `${lead.contact_email} (${lead.signal_type}, score ${lead.score}) in "${camp.name}"`);
  return camp;
}

export { domainOf };
