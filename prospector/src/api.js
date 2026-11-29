// The engine's control API. The web UI and the Claude panel both call these functions.
import fs from 'node:fs';
import path from 'node:path';
import { get, all, run, json, now, setting, setSetting, suppress, log } from './db.js';
import { DATA_DIR, DESK_IDS } from './config.js';
import { testInbox, render, mergeVars, footer, inWindow, sentToday } from './mailer.js';
import { verifyEmail } from './verify.js';
import { SOURCE_TYPES } from './sources/index.js';
import { enrichLead, enroll, applyExcludedStates } from './pipeline.js';
import { parseStates } from './qualify.js';
import { queueHubspot } from './hubspot.js';

const pick = (obj, keys) => Object.fromEntries(Object.entries(obj || {}).filter(([k, v]) => keys.includes(k) && v !== undefined));
function update(table, id, data, keys, idCol = 'id') {
  const d = pick(data, keys);
  if (!Object.keys(d).length) return get(`SELECT * FROM ${table} WHERE ${idCol} = ?`, id);
  for (const k of Object.keys(d)) if (typeof d[k] === 'boolean') d[k] = d[k] ? 1 : 0; else if (d[k] !== null && typeof d[k] === 'object') d[k] = JSON.stringify(d[k]);
  run(`UPDATE ${table} SET ${Object.keys(d).map((k) => `${k} = ?`).join(', ')} WHERE ${idCol} = ?`, ...Object.values(d), id);
  return get(`SELECT * FROM ${table} WHERE ${idCol} = ?`, id);
}
const SECRET = /pass|token|key|secret/i;
const mask = (row) => row && Object.fromEntries(Object.entries(row).map(([k, v]) => [k, SECRET.test(k) && v ? '••••••' : v]));

// ---------- overview ----------
export function overview() {
  const desks = all('SELECT * FROM desks ORDER BY rowid').map((d) => {
    const counts = Object.fromEntries(all('SELECT status, count(*) n FROM leads WHERE desk_id = ? GROUP BY status', d.id).map((r) => [r.status, r.n]));
    return {
      ...d,
      running: !!d.heartbeat_at && Date.now() - new Date(d.heartbeat_at) < 60000,
      in_window: inWindow(d),
      sent_today: sentToday(d.id),
      sent_7d: get("SELECT count(*) n FROM messages WHERE desk_id = ? AND direction = 'out' AND created_at > datetime('now', '-7 days')", d.id).n,
      replies_7d: get("SELECT count(*) n FROM messages WHERE desk_id = ? AND direction = 'in' AND classification = 'human' AND created_at > datetime('now', '-7 days')", d.id).n,
      warm_total: counts.warm || 0,
      bounced_total: counts.bounced || 0,
      active_sequences: get("SELECT count(*) n FROM enrollments WHERE desk_id = ? AND status = 'active'", d.id).n,
      inboxes_ok: get("SELECT count(*) n FROM inboxes WHERE desk_id = ? AND enabled = 1 AND status = 'ok'", d.id).n,
      inboxes_total: get('SELECT count(*) n FROM inboxes WHERE desk_id = ?', d.id).n,
      lead_counts: counts,
    };
  });
  const events = all('SELECT * FROM events ORDER BY id DESC LIMIT 60');
  return { desks, events, hubspot: !!setting('hubspot_token', ''), claude: true, claude_auth: setting('anthropic_api_key', process.env.ANTHROPIC_API_KEY || '') ? 'api_key' : 'claude_login' };
}

// ---------- desks ----------
const DESK_FIELDS = ['name', 'enabled', 'daily_cap', 'send_start', 'send_end', 'timezone', 'send_days', 'min_score', 'from_name', 'company_name', 'physical_address', 'signature', 'personalize', 'allow_catch_all', 'allow_unverified', 'paused_reason', 'excluded_states'];
export const listDesks = () => all('SELECT * FROM desks ORDER BY rowid');
export function updateDesk(id, data) {
  if (!DESK_IDS.includes(id)) throw new Error(`Unknown desk ${id}`);
  if (data.excluded_states !== undefined) data = { ...data, excluded_states: parseStates(data.excluded_states).join(',') };
  const d = update('desks', id, { ...data, updated_at: now() }, [...DESK_FIELDS, 'updated_at']);
  const n = data.excluded_states !== undefined ? applyExcludedStates(id) : 0;
  log(id, 'config', `desk settings changed: ${Object.keys(pick(data, DESK_FIELDS)).join(', ')}${n ? ` (${n} leads in excluded states disqualified)` : ''}`);
  return d;
}

// ---------- inboxes ----------
const INBOX_FIELDS = ['desk_id', 'email', 'from_name', 'smtp_host', 'smtp_port', 'smtp_secure', 'smtp_user', 'smtp_pass', 'imap_host', 'imap_port', 'imap_user', 'imap_pass', 'daily_cap', 'enabled'];
const PRESETS = {
  google: { smtp_host: 'smtp.gmail.com', smtp_port: 465, smtp_secure: 1, imap_host: 'imap.gmail.com', imap_port: 993 },
  microsoft: { smtp_host: 'smtp.office365.com', smtp_port: 587, smtp_secure: 0, imap_host: 'outlook.office365.com', imap_port: 993 },
  zoho: { smtp_host: 'smtp.zoho.com', smtp_port: 465, smtp_secure: 1, imap_host: 'imap.zoho.com', imap_port: 993 },
};
export const listInboxes = (deskId) => all(`SELECT * FROM inboxes ${deskId ? 'WHERE desk_id = ?' : ''} ORDER BY desk_id, email`, ...(deskId ? [deskId] : [])).map(mask);
export function addInbox(data) {
  const d = { ...(PRESETS[data.provider] || {}), ...pick(data, INBOX_FIELDS) };
  if (!d.email || !d.desk_id) throw new Error('email and desk_id are required');
  if (!DESK_IDS.includes(d.desk_id)) throw new Error(`Unknown desk ${d.desk_id}`);
  if (!d.smtp_host) throw new Error('smtp_host (or provider: google | microsoft | zoho) is required');
  d.smtp_user ||= d.email; d.imap_user ||= d.smtp_user; d.imap_pass ||= d.smtp_pass;
  const keys = Object.keys(d);
  const id = Number(run(`INSERT INTO inboxes (${keys.join(', ')}) VALUES (${keys.map(() => '?').join(', ')})`, ...keys.map((k) => d[k] === true ? 1 : d[k] === false ? 0 : d[k])).lastInsertRowid);
  log(d.desk_id, 'config', `inbox ${d.email} added`);
  return mask(get('SELECT * FROM inboxes WHERE id = ?', id));
}
export function updateInbox(id, data) {
  const clean = { ...data };
  for (const k of ['smtp_pass', 'imap_pass']) if (!clean[k] || clean[k] === '••••••') delete clean[k];
  const reset = ['smtp_host', 'smtp_port', 'smtp_user', 'smtp_pass', 'imap_host', 'imap_pass', 'smtp_secure'].some((k) => k in clean);
  const r = update('inboxes', id, reset ? { ...clean, status: 'untested' } : clean, [...INBOX_FIELDS, 'status']);
  return mask(r);
}
export function deleteInbox(id) { run('UPDATE enrollments SET inbox_id = NULL WHERE inbox_id = ?', id); run('DELETE FROM inboxes WHERE id = ?', id); return { ok: true }; }
export async function testInboxById(id, sendTo = '') {
  const i = get('SELECT * FROM inboxes WHERE id = ?', id);
  if (!i) throw new Error('No such inbox');
  return testInbox(i, sendTo);
}

// ---------- sources ----------
export const sourceTypes = () => Object.fromEntries(Object.entries(SOURCE_TYPES).map(([k, v]) => [k, { label: v.label, params: v.params }]));
export const listSources = (deskId) => all(`SELECT * FROM sources ${deskId ? 'WHERE desk_id = ?' : ''} ORDER BY desk_id, id`, ...(deskId ? [deskId] : [])).map((s) => ({ ...s, params: json(s.params, {}), cursor: json(s.cursor, {}) }));
export function addSource(data) {
  if (!SOURCE_TYPES[data.type]) throw new Error(`Unknown source type ${data.type}. Types: ${Object.keys(SOURCE_TYPES).join(', ')}`);
  if (!DESK_IDS.includes(data.desk_id)) throw new Error(`Unknown desk ${data.desk_id}`);
  const id = Number(run('INSERT INTO sources (desk_id, type, name, params, interval_hours, enabled) VALUES (?, ?, ?, ?, ?, ?)', data.desk_id, data.type, data.name || SOURCE_TYPES[data.type].label, JSON.stringify(data.params || {}), Number(data.interval_hours || 24), data.enabled === false ? 0 : 1).lastInsertRowid);
  log(data.desk_id, 'config', `source added: ${data.name || data.type}`);
  return listSources().find((s) => s.id === id);
}
export function updateSource(id, data) {
  const d = { ...data };
  if (d.reset_cursor) { d.cursor = {}; delete d.reset_cursor; }
  update('sources', id, d, ['name', 'params', 'interval_hours', 'enabled', 'cursor', 'desk_id']);
  return listSources().find((s) => s.id === Number(id));
}
export function deleteSource(id) { run('DELETE FROM sources WHERE id = ?', id); return { ok: true }; }
export function runSourceNow(id) { run('UPDATE sources SET run_now = 1 WHERE id = ?', id); return { ok: true, note: 'The desk engine picks it up within 30 seconds.' }; }
export function saveUpload(sourceId, filename, buffer) {
  const dir = path.join(DATA_DIR, 'uploads'); fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${Date.now()}-${String(filename || 'upload.csv').replace(/[^\w.-]/g, '_')}`);
  fs.writeFileSync(file, buffer);
  const s = get('SELECT * FROM sources WHERE id = ?', sourceId);
  const params = { ...json(s.params, {}), file }; delete params.url;
  run("UPDATE sources SET params = ?, cursor = '{}', run_now = 1 WHERE id = ?", JSON.stringify(params), sourceId);
  return { ok: true, file };
}

// ---------- campaigns & templates ----------
export const listCampaigns = (deskId) => all(`SELECT * FROM campaigns ${deskId ? 'WHERE desk_id = ?' : ''} ORDER BY desk_id, id`, ...(deskId ? [deskId] : []))
  .map((c) => ({ ...c, signal_types: json(c.signal_types, []), templates: all('SELECT * FROM templates WHERE campaign_id = ? ORDER BY step', c.id),
    active: get("SELECT count(*) n FROM enrollments WHERE campaign_id = ? AND status = 'active'", c.id).n }));
export function addCampaign(data) {
  if (!DESK_IDS.includes(data.desk_id)) throw new Error(`Unknown desk ${data.desk_id}`);
  const id = Number(run('INSERT INTO campaigns (desk_id, name, signal_types, min_score, enabled) VALUES (?, ?, ?, ?, ?)', data.desk_id, data.name || 'New campaign', JSON.stringify(data.signal_types || []), Number(data.min_score || 0), data.enabled === false ? 0 : 1).lastInsertRowid);
  (data.templates || []).forEach((t, i) => upsertTemplate({ campaign_id: id, step: t.step || i + 1, ...t }));
  return listCampaigns().find((c) => c.id === id);
}
export function updateCampaign(id, data) { update('campaigns', id, data, ['name', 'signal_types', 'min_score', 'enabled']); return listCampaigns().find((c) => c.id === Number(id)); }
export function deleteCampaign(id) {
  run("UPDATE enrollments SET status = 'stopped', stop_reason = 'campaign deleted' WHERE campaign_id = ? AND status = 'active'", id);
  run('DELETE FROM templates WHERE campaign_id = ?', id); run('UPDATE campaigns SET enabled = 0, name = name || \' (deleted)\' WHERE id = ?', id);
  return { ok: true };
}
export function upsertTemplate(data) {
  if (data.id) return update('templates', data.id, data, ['subject', 'body', 'delay_days', 'enabled', 'step']);
  const id = Number(run('INSERT INTO templates (campaign_id, step, delay_days, subject, body, enabled) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(campaign_id, step) DO UPDATE SET subject = excluded.subject, body = excluded.body, delay_days = excluded.delay_days',
    data.campaign_id, Number(data.step), Number(data.delay_days || 0), data.subject || '(follow-up: same thread)', data.body || '', data.enabled === false ? 0 : 1).lastInsertRowid);
  return get('SELECT * FROM templates WHERE campaign_id = ? AND step = ?', data.campaign_id, data.step) || get('SELECT * FROM templates WHERE id = ?', id);
}
export function deleteTemplate(id) { run('DELETE FROM templates WHERE id = ?', id); return { ok: true }; }
export function previewTemplate(templateId, leadId) {
  const t = get('SELECT * FROM templates WHERE id = ?', templateId);
  const c = get('SELECT * FROM campaigns WHERE id = ?', t.campaign_id);
  const d = get('SELECT * FROM desks WHERE id = ?', c.desk_id);
  const lead = leadId ? get('SELECT * FROM leads WHERE id = ?', leadId) : get("SELECT * FROM leads WHERE desk_id = ? AND contact_email != '' ORDER BY score DESC LIMIT 1", c.desk_id);
  const inbox = get('SELECT * FROM inboxes WHERE desk_id = ? LIMIT 1', c.desk_id);
  const vars = lead ? mergeVars(lead, d, inbox) : { first_name: 'Jane', company: 'Example Co', ai_line: '', sender_name: d.from_name, firm: d.company_name };
  return { to: lead?.contact_email || 'jane@example.com', subject: render(t.subject, vars), body: render(t.body, vars) + footer(d, lead?.contact_email || 'jane@example.com'), lead_id: lead?.id || null };
}

// ---------- leads ----------
export function listLeads({ desk, status, q, signal, limit = 100, offset = 0 } = {}) {
  const where = []; const p = [];
  if (desk) { where.push('l.desk_id = ?'); p.push(desk); }
  if (status) { where.push('l.status = ?'); p.push(status); }
  if (signal) { where.push('l.signal_type = ?'); p.push(signal); }
  if (q) { where.push('(c.name LIKE ? OR l.contact_email LIKE ? OR l.contact_name LIKE ? OR l.signal_summary LIKE ?)'); p.push(...Array(4).fill(`%${q}%`)); }
  const sql = `FROM leads l LEFT JOIN companies c ON c.id = l.company_id ${where.length ? 'WHERE ' + where.join(' AND ') : ''}`;
  return {
    total: get(`SELECT count(*) n ${sql}`, ...p).n,
    rows: all(`SELECT l.id, l.desk_id, l.signal_type, l.signal_summary, l.score, l.status, l.status_reason, l.contact_email, l.contact_name, l.contact_title, l.created_at, l.updated_at, c.name company, c.city, c.state, c.domain ${sql} ORDER BY l.updated_at DESC LIMIT ? OFFSET ?`, ...p, Number(limit), Number(offset)),
  };
}
export function leadDetail(id) {
  const l = get('SELECT * FROM leads WHERE id = ?', id); if (!l) throw new Error('No such lead');
  const company = get('SELECT * FROM companies WHERE id = ?', l.company_id);
  return {
    ...l, evidence: json(l.evidence, {}), score_detail: json(l.score_detail, []), facts: json(l.facts, {}),
    company: company && { ...company, site_emails: json(company.site_emails, []), site_phones: json(company.site_phones, []) },
    people: all('SELECT * FROM people WHERE company_id = ?', l.company_id),
    enrollment: get('SELECT * FROM enrollments WHERE lead_id = ?', id),
    messages: all('SELECT * FROM messages WHERE lead_id = ? ORDER BY id', id),
    hubspot: get('SELECT * FROM hubspot_sync WHERE lead_id = ?', id),
  };
}
export async function leadAction(id, action, data = {}) {
  const lead = get('SELECT * FROM leads WHERE id = ?', id); if (!lead) throw new Error('No such lead');
  const desk = get('SELECT * FROM desks WHERE id = ?', lead.desk_id);
  switch (action) {
    case 'requeue': run("UPDATE leads SET status = 'new', status_reason = 'requeued' WHERE id = ?", id); run("UPDATE companies SET crawl_status = 'pending' WHERE id = ?", lead.company_id); return leadDetail(id);
    case 'enrich': await enrichLead(lead, desk); return leadDetail(id);
    case 'enroll': await enroll(get('SELECT * FROM leads WHERE id = ?', id), { ...desk, min_score: 0 }); return leadDetail(id);
    case 'disqualify': run("UPDATE leads SET status = 'disqualified', status_reason = ? WHERE id = ?", data.reason || 'by operator', id); run("UPDATE enrollments SET status = 'stopped', stop_reason = 'disqualified' WHERE lead_id = ?", id); return leadDetail(id);
    case 'mark_warm': run("UPDATE leads SET status = 'warm' WHERE id = ?", id); queueHubspot(id); return leadDetail(id);
    case 'set_contact': run("UPDATE leads SET contact_email = ?, contact_name = COALESCE(?, contact_name), status = 'ready' WHERE id = ?", String(data.email).toLowerCase(), data.name ?? null, id); return leadDetail(id);
    default: throw new Error(`Unknown action ${action}`);
  }
}
export const warmLeads = (desk) => all(`SELECT l.*, c.name company, c.domain, h.status hubspot_status, h.error hubspot_error,
  (SELECT body FROM messages m WHERE m.lead_id = l.id AND m.direction = 'in' ORDER BY m.id DESC LIMIT 1) reply,
  (SELECT created_at FROM messages m WHERE m.lead_id = l.id AND m.direction = 'in' ORDER BY m.id DESC LIMIT 1) replied_at
  FROM leads l LEFT JOIN companies c ON c.id = l.company_id LEFT JOIN hubspot_sync h ON h.lead_id = l.id WHERE l.status = 'warm' ${desk ? 'AND l.desk_id = ?' : ''} ORDER BY replied_at DESC LIMIT 300`, ...(desk ? [desk] : []));
export const listMessages = ({ desk, direction, limit = 100 } = {}) => all(`SELECT m.*, i.email inbox FROM messages m LEFT JOIN inboxes i ON i.id = m.inbox_id WHERE 1=1 ${desk ? 'AND m.desk_id = ?' : ''} ${direction ? 'AND m.direction = ?' : ''} ORDER BY m.id DESC LIMIT ?`, ...[desk, direction].filter(Boolean), Number(limit));
export const queue = (desk) => all(`SELECT e.*, l.signal_summary, l.score, c.name company FROM enrollments e JOIN leads l ON l.id = e.lead_id LEFT JOIN companies c ON c.id = l.company_id WHERE e.status = 'active' ${desk ? 'AND e.desk_id = ?' : ''} ORDER BY e.next_send_at LIMIT 200`, ...(desk ? [desk] : []));

// ---------- suppression ----------
export const listSuppressions = () => all('SELECT * FROM suppressions ORDER BY created_at DESC LIMIT 2000');
export function addSuppression(email, reason = 'added by operator') { suppress(email, reason, 'operator'); return { ok: true }; }
export function removeSuppression(email) { run('DELETE FROM suppressions WHERE email = ?', email.toLowerCase()); return { ok: true }; }

// ---------- settings ----------
const SETTING_KEYS = ['sec_user_agent', 'crawler_user_agent', 'verify_from', 'verify_helo', 'verify_smtp', 'hubspot_token', 'anthropic_api_key', 'claude_login_background', 'claude_fast_model', 'claude_operator_model', 'brave_api_key', 'socrata_app_token', 'millionverifier_api_key', 'ib_min_raise', 'mca_funders', 'scoring_overrides'];
export const getSettings = () => Object.fromEntries(SETTING_KEYS.map((k) => { const v = setting(k, ''); return [k, SECRET.test(k) && v ? '••••••' : v]; }));
export function updateSettings(data) {
  for (const [k, v] of Object.entries(data || {})) if (SETTING_KEYS.includes(k) && v !== '••••••') setSetting(k, typeof v === 'object' ? JSON.stringify(v) : v);
  log(null, 'config', `settings changed: ${Object.keys(data || {}).filter((k) => SETTING_KEYS.includes(k)).join(', ')}`);
  return getSettings();
}

export async function uccCoverageView() {
  const { uccCoverage } = await import('./ucc-states.js');
  return uccCoverage(listSources(), json(setting('ucc_probe', '{}'), {}));
}

export const checkEmail = (email) => verifyEmail(email, { useCache: false });
export const events = ({ desk, limit = 100 } = {}) => all(`SELECT * FROM events ${desk ? 'WHERE desk_id = ?' : ''} ORDER BY id DESC LIMIT ?`, ...(desk ? [desk] : []), Number(limit));
