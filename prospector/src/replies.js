// Reply polling over IMAP: bounces, out-of-office and auto-replies are filtered out,
// unsubscribes are suppressed, and every human reply becomes a warm lead.
import { simpleParser } from 'mailparser';
import { get, all, run, now, log, suppress } from './db.js';
import { imapClient } from './mailer.js';
import { classifyReplyWithClaude } from './ai.js';
import { queueHubspot } from './hubspot.js';

const BOUNCE_FROM = /mailer-daemon|postmaster|mail delivery (sub)?system|microsoftexchange/i;
const BOUNCE_SUBJECT = /undeliver|delivery (status notification|has failed|failure)|returned mail|failure notice|mail delivery failed|could not be delivered|delivery incomplete/i;
const AUTO_SUBJECT = /out of (the )?office|automatic reply|auto(matic)?[- ]?(reply|response)|^auto:|away from (the )?office|on vacation|on leave|currently unavailable|thank you for (your email|contacting)|ticket #|we('| ha)ve received your (message|email|request)/i;
const UNSUB = /\b(unsubscribe|remove me|take me off|stop (emailing|contacting|sending)|opt[- ]?out|do not (email|contact)|don'?t (email|contact)|not interested,? (please )?remove|no more emails|leave me alone|cease)\b/i;

// Strip quoted history and signatures so we classify only what the person wrote.
export function newText(text) {
  const lines = String(text || '').split(/\r?\n/);
  const out = [];
  for (const l of lines) {
    if (/^\s*>/.test(l)) continue;
    if (/^\s*On .{5,200}wrote:\s*$/i.test(l) || /^-{2,}\s*Original Message/i.test(l) || /^\s*From: .+/i.test(l) || /^_{5,}/.test(l)) break;
    out.push(l);
  }
  return out.join('\n').trim();
}

export function classify(parsed) {
  const h = parsed.headers;
  const from = parsed.from?.value?.[0]?.address || '';
  const subject = parsed.subject || '';
  const ct = String(h.get('content-type')?.value || '');
  const auto = String(h.get('auto-submitted') || '').toLowerCase();
  if (BOUNCE_FROM.test(from) || BOUNCE_FROM.test(parsed.from?.text || '') || /report/i.test(ct) && /delivery-status/i.test(String(h.get('content-type')?.params?.['report-type'] || '')) || BOUNCE_SUBJECT.test(subject)) return 'bounce';
  const body = newText(parsed.text || '');
  if (UNSUB.test(body.slice(0, 600)) || /^\s*unsubscribe\s*$/i.test(subject)) return 'unsubscribe';
  if ((auto && auto !== 'no') || h.has('x-autoreply') || h.has('x-autorespond') || /auto_reply|auto-reply/i.test(String(h.get('x-auto-response-suppress') || '') + String(h.get('precedence') || '')) || AUTO_SUBJECT.test(subject)) return 'auto_reply';
  if (/^(bulk|junk|list)$/i.test(String(h.get('precedence') || ''))) return 'auto_reply';
  return 'human';
}

// Recipient that bounced, from a DSN or from the bounce text.
export function bouncedAddress(parsed, knownRecipients) {
  const text = (parsed.text || '') + '\n' + (parsed.attachments || []).map((a) => a.content?.toString?.() || '').join('\n');
  const m = text.match(/Final-Recipient:\s*rfc822;\s*<?([^\s>]+)>?/i) || text.match(/Original-Recipient:\s*rfc822;\s*<?([^\s>]+)>?/i);
  if (m) return m[1].toLowerCase();
  const lower = text.toLowerCase();
  return knownRecipients.find((r) => lower.includes(r.toLowerCase())) || '';
}

function matchEnrollment(parsed, fromAddr) {
  const refs = [parsed.inReplyTo, ...(Array.isArray(parsed.references) ? parsed.references : [parsed.references])].filter(Boolean);
  for (const id of refs) {
    const m = get("SELECT * FROM messages WHERE direction = 'out' AND message_id = ?", id);
    if (m) return get('SELECT * FROM enrollments WHERE id = ?', m.enrollment_id);
  }
  return fromAddr ? get('SELECT * FROM enrollments WHERE email = ? ORDER BY id DESC', fromAddr.toLowerCase()) : null;
}

export async function handleMessage(parsed, inbox) {
  const fromAddr = (parsed.from?.value?.[0]?.address || '').toLowerCase();
  if (fromAddr === inbox.email.toLowerCase()) return 'own';
  let kind = classify(parsed);
  if (kind === 'bounce') {
    const sentTo = all("SELECT DISTINCT to_addr FROM messages WHERE inbox_id = ? AND direction = 'out' AND created_at > datetime('now', '-14 days')", inbox.id).map((r) => r.to_addr);
    const addr = bouncedAddress(parsed, sentTo);
    if (addr) {
      suppress(addr, 'hard bounce', inbox.email);
      run("UPDATE email_checks SET status = 'invalid', detail = 'bounced', checked_at = CURRENT_TIMESTAMP WHERE email = ?", addr);
      const enr = get('SELECT * FROM enrollments WHERE email = ? ORDER BY id DESC', addr);
      if (enr) { run("UPDATE enrollments SET status = 'stopped', stop_reason = 'bounced' WHERE id = ?", enr.id); run("UPDATE leads SET status = 'bounced' WHERE id = ?", enr.lead_id); }
      log(inbox.desk_id, 'bounce', `${addr} bounced (seen in ${inbox.email})`, 'warn');
    }
    return 'bounce';
  }
  const enr = matchEnrollment(parsed, fromAddr);
  if (!enr) return 'unmatched';
  const body = newText(parsed.text || '') || (parsed.text || '').slice(0, 2000);
  if (kind === 'human' && body.length < 400) {
    // Short, ambiguous replies: let Claude double-check auto-reply vs opt-out vs a real answer.
    const c = await classifyReplyWithClaude(`Subject: ${parsed.subject}\n\n${body}`);
    if (c) kind = c.kind;
  }
  run(`INSERT INTO messages (desk_id, direction, enrollment_id, lead_id, inbox_id, message_id, in_reply_to, from_addr, to_addr, subject, body, classification)
       VALUES (?, 'in', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, enr.desk_id, enr.id, enr.lead_id, inbox.id, parsed.messageId || '', parsed.inReplyTo || '', fromAddr, inbox.email, parsed.subject || '', body.slice(0, 20000), kind);
  if (kind === 'auto_reply') return kind; // sequence continues
  run("UPDATE enrollments SET status = 'stopped', stop_reason = ? WHERE id = ?", kind === 'unsubscribe' ? 'unsubscribed' : 'replied', enr.id);
  if (kind === 'unsubscribe') {
    suppress(enr.email, 'unsubscribed by reply', inbox.email);
    if (fromAddr && fromAddr !== enr.email) suppress(fromAddr, 'unsubscribed by reply', inbox.email);
    run("UPDATE leads SET status = 'unsubscribed', updated_at = ? WHERE id = ?", now(), enr.lead_id);
    log(enr.desk_id, 'unsubscribe', `${fromAddr} asked to be removed`);
    return kind;
  }
  run("UPDATE leads SET status = 'warm', status_reason = ?, updated_at = ? WHERE id = ?", `replied: ${body.slice(0, 160)}`, now(), enr.lead_id);
  queueHubspot(enr.lead_id);
  log(enr.desk_id, 'warm_lead', `${fromAddr} replied: "${body.slice(0, 120).replace(/\s+/g, ' ')}"`);
  return 'human';
}

// Poll one inbox for new mail since the last seen UID.
export async function pollInbox(inbox) {
  if (!inbox.imap_host) return 0;
  const client = imapClient(inbox);
  let count = 0;
  await client.connect();
  try {
    const lock = await client.getMailboxLock('INBOX');
    try {
      const status = await client.status('INBOX', { uidNext: true });
      let last = inbox.imap_last_uid || 0;
      if (!last) last = Math.max(0, status.uidNext - 50); // first run: only look at recent mail
      for await (const msg of client.fetch({ uid: `${last + 1}:*` }, { uid: true, source: true }, { uid: true })) {
        if (msg.uid <= last) continue;
        try {
          const parsed = await simpleParser(msg.source);
          await handleMessage(parsed, inbox);
          count++;
        } catch (e) { log(inbox.desk_id, 'reply_error', `${inbox.email} uid ${msg.uid}: ${e.message}`, 'error'); }
        run('UPDATE inboxes SET imap_last_uid = ? WHERE id = ?', msg.uid, inbox.id);
      }
    } finally { lock.release(); }
  } finally { await client.logout().catch(() => {}); }
  return count;
}
