// Sending: SMTP per inbox, rotation and caps, send windows, threading of follow-ups, unsubscribe link + header.
import nodemailer from 'nodemailer';
import crypto from 'node:crypto';
import { ImapFlow } from 'imapflow';
import { get, all, run, json, now, log, setting, setSetting, isSuppressed } from './db.js';
import { PUBLIC_URL } from './config.js';
import { verifyEmail, sendable } from './verify.js';

const transports = new Map();
export function transportFor(inbox) {
  const key = `${inbox.id}:${inbox.smtp_host}:${inbox.smtp_user}:${inbox.smtp_pass}`;
  if (!transports.has(key)) {
    transports.set(key, nodemailer.createTransport({
      host: inbox.smtp_host, port: Number(inbox.smtp_port || 465), secure: !!inbox.smtp_secure,
      auth: { user: inbox.smtp_user || inbox.email, pass: inbox.smtp_pass }, pool: false, connectionTimeout: 20000,
      ...(process.env.PROSPECTOR_SMTP_INSECURE === '1' ? { tls: { rejectUnauthorized: false } } : {}),
    }));
  }
  return transports.get(key);
}

export function imapClient(inbox) {
  return new ImapFlow({
    host: inbox.imap_host, port: Number(inbox.imap_port || 993), secure: Number(inbox.imap_port || 993) === 993,
    auth: { user: inbox.imap_user || inbox.smtp_user || inbox.email, pass: inbox.imap_pass || inbox.smtp_pass }, logger: false,
    ...(process.env.PROSPECTOR_SMTP_INSECURE === '1' ? { tls: { rejectUnauthorized: false } } : {}),
  });
}

// Check an inbox can log in to SMTP and IMAP before it is allowed to send. Optionally send a test message.
export async function testInbox(inbox, sendTo = '') {
  const problems = [];
  try { await transportFor(inbox).verify(); } catch (e) { problems.push(`SMTP: ${e.message}`); }
  if (inbox.imap_host) {
    const c = imapClient(inbox);
    try { await c.connect(); await c.logout(); } catch (e) { problems.push(`IMAP: ${e.message}`); }
  } else problems.push('IMAP: no host set (replies will not be detected)');
  if (!problems.length && sendTo) {
    try {
      await transportFor(inbox).sendMail({ from: fmtFrom(inbox), to: sendTo, subject: 'Prospector test message', text: `This is a test from ${inbox.email}. If you can read this, sending works.` });
    } catch (e) { problems.push(`Test send: ${e.message}`); }
  }
  const status = problems.some((p) => p.startsWith('SMTP') || p.startsWith('Test')) ? 'error' : 'ok';
  run('UPDATE inboxes SET status = ?, last_error = ?, last_tested_at = ? WHERE id = ?', status, problems.join(' | '), now(), inbox.id);
  return { status, problems };
}

const fmtFrom = (inbox) => inbox.from_name ? `"${inbox.from_name.replace(/"/g, '')}" <${inbox.email}>` : inbox.email;

// ---------- unsubscribe ----------
function unsubSecret() {
  let s = setting('unsub_secret', '');
  if (!s) { s = crypto.randomBytes(24).toString('hex'); setSetting('unsub_secret', s); }
  return s;
}
export function unsubToken(email) {
  const e = Buffer.from(email.toLowerCase()).toString('base64url');
  return `${e}.${crypto.createHmac('sha256', unsubSecret()).update(email.toLowerCase()).digest('base64url').slice(0, 22)}`;
}
export function readUnsubToken(token) {
  const [e, sig] = String(token).split('.');
  if (!e || !sig) return null;
  const email = Buffer.from(e, 'base64url').toString();
  return unsubToken(email) === token ? email : null;
}
export const unsubUrl = (email) => `${PUBLIC_URL}/u/${unsubToken(email)}`;
// Without a public address (e.g. running on a home PC) recipients can't reach a link, so only reply/mailto unsubscribe is offered.
export const hasPublicUrl = () => /^https?:\/\//.test(PUBLIC_URL) && !/\/\/(localhost|127\.|10\.|192\.168\.|0\.0\.0\.0)/.test(PUBLIC_URL);

// ---------- templates ----------
export function mergeVars(lead, desk, inbox) {
  const company = get('SELECT * FROM companies WHERE id = ?', lead.company_id) || {};
  const first = (lead.contact_name || '').split(' ')[0];
  return {
    first_name: first, full_name: lead.contact_name, title: lead.contact_title, company: company.name, city: company.city, state: company.state,
    signal: lead.signal_summary, ai_line: lead.ai_line, sender_name: inbox?.from_name || desk.from_name, sender_first: (inbox?.from_name || desk.from_name || '').split(' ')[0],
    firm: desk.company_name, desk: desk.name, website: company.domain,
  };
}
// {{name}} or {{name|fallback}}; lines that end up empty after merge are dropped.
export function render(text, vars) {
  return String(text || '').replace(/\{\{\s*(\w+)\s*(?:\|\s*([^}]*))?\}\}/g, (_, k, fb) => (vars[k] ? String(vars[k]) : (fb ?? '').trim()))
    .split('\n').filter((l, i, arr) => !(l.trim() === '' && arr[i - 1]?.trim() === '')).join('\n').trim();
}

export function footer(desk, email) {
  const lines = [];
  if (desk.signature) lines.push(desk.signature);
  const id = [desk.company_name, desk.physical_address].filter(Boolean).join(' · ');
  if (id) lines.push(id);
  lines.push(hasPublicUrl() ? `Not interested? Reply "unsubscribe" or click ${unsubUrl(email)}` : 'Not interested? Just reply "unsubscribe" and you won\'t hear from us again.');
  return '\n\n--\n' + lines.join('\n');
}

// ---------- scheduling ----------
export function localParts(tz, d = new Date()) {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hour12: false, weekday: 'short', hour: '2-digit', minute: '2-digit' });
  const p = Object.fromEntries(f.formatToParts(d).map((x) => [x.type, x.value]));
  const dow = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday);
  return { dow, minutes: (Number(p.hour) % 24) * 60 + Number(p.minute) };
}
export function inWindow(desk, d = new Date()) {
  const { dow, minutes } = localParts(desk.timezone || 'America/New_York', d);
  const daysOk = String(desk.send_days || '1,2,3,4,5').split(',').map(Number).includes(dow);
  const toMin = (s) => { const [h, m] = String(s).split(':').map(Number); return h * 60 + (m || 0); };
  return daysOk && minutes >= toMin(desk.send_start) && minutes < toMin(desk.send_end);
}
const today = () => new Date().toISOString().slice(0, 10);

export function sentToday(deskId) {
  return get("SELECT count(*) n FROM messages WHERE desk_id = ? AND direction = 'out' AND created_at >= date('now')", deskId).n;
}

function pickInbox(desk, enrollment) {
  const ok = all("SELECT * FROM inboxes WHERE desk_id = ? AND enabled = 1 AND status = 'ok'", desk.id)
    .map((i) => ({ ...i, sent_today: i.sent_day === today() ? i.sent_today : 0 }))
    .filter((i) => i.sent_today < i.daily_cap && (!i.next_send_at || i.next_send_at <= now()));
  if (enrollment.inbox_id) return ok.find((i) => i.id === enrollment.inbox_id) || null; // follow-ups stay in the same thread/inbox
  return ok.sort((a, b) => a.sent_today - b.sent_today)[0] || null;
}

// Minutes to wait before an inbox sends again: spread its daily cap over the window, with jitter.
function spacingMs(desk, inbox) {
  const toMin = (s) => { const [h, m] = String(s).split(':').map(Number); return h * 60 + (m || 0); };
  const windowMin = Math.max(60, toMin(desk.send_end) - toMin(desk.send_start));
  const base = (windowMin / Math.max(1, inbox.daily_cap)) * 60000;
  return Math.round(base * (0.6 + Math.random() * 0.8));
}

// Send the next step of one enrollment. Returns true if a message went out.
export async function sendStep(enrollment, desk) {
  const lead = get('SELECT * FROM leads WHERE id = ?', enrollment.lead_id);
  const stop = (reason, status = 'stopped') => { run('UPDATE enrollments SET status = ?, stop_reason = ? WHERE id = ?', status, reason, enrollment.id); return false; };
  if (!lead || !['enrolled', 'contacted'].includes(lead.status)) return stop(`lead is ${lead?.status}`);
  if (isSuppressed(enrollment.email)) { run("UPDATE leads SET status = 'suppressed' WHERE id = ?", lead.id); return stop('suppressed'); }
  const tpl = get('SELECT * FROM templates WHERE campaign_id = ? AND step = ? AND enabled = 1', enrollment.campaign_id, enrollment.step);
  if (!tpl) { run("UPDATE leads SET status = 'sequence_done' WHERE id = ? AND status = 'contacted'", lead.id); return stop('sequence complete', 'completed'); }

  // Final check that the address still works (re-verified if the last check is over 30 days old).
  const v = await verifyEmail(enrollment.email);
  if (!sendable(v.status, desk)) { run("UPDATE leads SET status = 'no_contact', status_reason = ? WHERE id = ?", `email ${v.status}: ${v.detail}`, lead.id); return stop(`email ${v.status}`); }

  const inbox = pickInbox(desk, enrollment);
  if (!inbox) return false; // nothing available right now; try next tick

  const vars = mergeVars(lead, desk, inbox);
  const subject = enrollment.step > 1 && enrollment.thread_subject ? (/^re:/i.test(enrollment.thread_subject) ? enrollment.thread_subject : `Re: ${enrollment.thread_subject}`) : render(tpl.subject, vars);
  const body = render(tpl.body, vars) + footer(desk, enrollment.email);
  const domain = inbox.email.split('@')[1];
  const messageId = `<${crypto.randomUUID()}@${domain}>`;
  const headers = hasPublicUrl()
    ? { 'List-Unsubscribe': `<${unsubUrl(enrollment.email)}>, <mailto:${inbox.email}?subject=unsubscribe>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' }
    : { 'List-Unsubscribe': `<mailto:${inbox.email}?subject=unsubscribe>` };
  const mail = { from: fmtFrom(inbox), to: enrollment.email, subject, text: body, messageId, headers };
  if (enrollment.last_message_id) { mail.inReplyTo = enrollment.last_message_id; mail.references = enrollment.last_message_id; }

  // Reserve the slot first so a crash can't cause a double send.
  run('UPDATE inboxes SET sent_day = ?, sent_today = CASE WHEN sent_day = ? THEN sent_today + 1 ELSE 1 END, next_send_at = ? WHERE id = ?', today(), today(), new Date(Date.now() + spacingMs(desk, inbox)).toISOString(), inbox.id);
  try {
    await transportFor(inbox).sendMail(mail);
  } catch (e) {
    log(desk.id, 'send_error', `${inbox.email} -> ${enrollment.email}: ${e.message}`, 'error');
    if (e.responseCode >= 500 && e.responseCode < 600 && /recipient|mailbox|user unknown|does not exist/i.test(e.message)) {
      run("UPDATE leads SET status = 'bounced' WHERE id = ?", lead.id);
      return stop('rejected by server');
    }
    if (e.responseCode === 535 || /auth/i.test(e.message)) run("UPDATE inboxes SET status = 'error', last_error = ? WHERE id = ?", e.message, inbox.id);
    return false;
  }
  run(`INSERT INTO messages (desk_id, direction, enrollment_id, lead_id, inbox_id, message_id, in_reply_to, from_addr, to_addr, subject, body, step)
       VALUES (?, 'out', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, desk.id, enrollment.id, lead.id, inbox.id, messageId, enrollment.last_message_id || '', inbox.email, enrollment.email, subject, body, enrollment.step);
  const next = get('SELECT delay_days FROM templates WHERE campaign_id = ? AND step = ? AND enabled = 1', enrollment.campaign_id, enrollment.step + 1);
  run('UPDATE enrollments SET step = step + 1, inbox_id = ?, thread_subject = CASE WHEN step = 1 THEN ? ELSE thread_subject END, last_message_id = ?, next_send_at = ?, status = ? WHERE id = ?',
    inbox.id, subject, messageId, next ? new Date(Date.now() + next.delay_days * 86400000).toISOString() : null, next ? 'active' : 'completed', enrollment.id);
  run("UPDATE leads SET status = 'contacted', updated_at = ? WHERE id = ?", now(), lead.id);
  log(desk.id, 'sent', `step ${enrollment.step} to ${enrollment.email} from ${inbox.email}: "${subject}"`);
  return true;
}
