// One desk engine. Each desk (alt_finance, hnw, ib) runs this in its own process, independently:
// sources -> enrichment/verification -> enrollment -> sending -> reply polling -> HubSpot.
import { get, all, run, now, log } from './db.js';
import { runSource } from './sources/index.js';
import { enrichLead, enroll } from './pipeline.js';
import { sendStep, inWindow, sentToday, testInbox } from './mailer.js';
import { pollInbox } from './replies.js';
import { syncPending } from './hubspot.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const desk = (id) => get('SELECT * FROM desks WHERE id = ?', id);

async function lane(name, deskId, fn, idleMs) {
  for (;;) {
    let worked = false;
    try { worked = await fn(); } catch (e) { log(deskId, `${name}_error`, e.stack?.split('\n').slice(0, 2).join(' ') || e.message, 'error'); }
    await sleep(worked ? 200 : idleMs);
  }
}

// Sources due to run (or "run now" from the UI).
async function sourcesTick(deskId) {
  const d = desk(deskId); if (!d.enabled) return false;
  const s = get(`SELECT * FROM sources WHERE desk_id = ? AND enabled = 1 AND (run_now = 1 OR last_run_at IS NULL OR datetime(last_run_at, '+' || CAST(interval_hours * 60 AS INTEGER) || ' minutes') <= datetime('now')) AND last_status NOT LIKE 'running%' ORDER BY run_now DESC, last_run_at LIMIT 1`, deskId);
  if (!s) return false;
  await runSource(s);
  return true;
}

// Enrich the best new leads, then enroll the ones with a verified contact.
async function enrichTick(deskId) {
  const d = desk(deskId); if (!d.enabled) return false;
  run("UPDATE leads SET status = 'below_threshold', updated_at = ? WHERE desk_id = ? AND status = 'new' AND score < ?", now(), deskId, d.min_score);
  const ready = get("SELECT * FROM leads WHERE desk_id = ? AND status = 'ready' ORDER BY score DESC LIMIT 1", deskId);
  if (ready) { await enroll(ready, d); return true; }
  const lead = get("SELECT * FROM leads WHERE desk_id = ? AND status = 'new' ORDER BY score DESC, id DESC LIMIT 1", deskId);
  if (!lead) return false;
  const found = await enrichLead(lead, d);
  if (found) await enroll(get('SELECT * FROM leads WHERE id = ?', lead.id), d);
  return true;
}

// Bounce guard: pause the desk if more than 5% of its last 60 sends bounced.
function checkBounces(d) {
  const sent = get("SELECT count(*) n FROM (SELECT id FROM messages WHERE desk_id = ? AND direction = 'out' ORDER BY id DESC LIMIT 60)", d.id).n;
  if (sent < 30) return false;
  const bounced = get("SELECT count(*) n FROM leads WHERE desk_id = ? AND status = 'bounced' AND updated_at > datetime('now', '-3 days')", d.id).n;
  if (bounced / sent > 0.05) {
    run('UPDATE desks SET paused_reason = ? WHERE id = ?', `Paused automatically: ${bounced} bounces in the last ${sent} sends. Check sources and verification, then resume.`, d.id);
    log(d.id, 'paused', `bounce rate ${(100 * bounced / sent).toFixed(1)}%`, 'warn');
    return true;
  }
  return false;
}

async function sendTick(deskId) {
  const d = desk(deskId);
  if (!d.enabled || d.paused_reason || !inWindow(d)) return false;
  if (sentToday(deskId) >= d.daily_cap) return false;
  if (checkBounces(d)) return false;
  const due = all("SELECT * FROM enrollments WHERE desk_id = ? AND status = 'active' AND next_send_at <= ? ORDER BY step DESC, next_send_at LIMIT 10", deskId, now());
  let sent = false;
  for (const e of due) {
    if (sentToday(deskId) >= d.daily_cap) break;
    if (await sendStep(e, d)) sent = true;
  }
  return sent;
}

async function replyTick(deskId) {
  const d = desk(deskId); if (!d.enabled) return false;
  for (const inbox of all("SELECT * FROM inboxes WHERE desk_id = ? AND enabled = 1 AND imap_host IS NOT NULL AND imap_host != ''", deskId)) {
    try { await pollInbox(inbox); } catch (e) { log(deskId, 'imap_error', `${inbox.email}: ${e.message}`, 'error'); }
  }
  await syncPending(deskId);
  return false;
}

// Test inboxes that haven't been checked yet, so only working ones send.
async function inboxTick(deskId) {
  for (const i of all("SELECT * FROM inboxes WHERE desk_id = ? AND enabled = 1 AND (status = 'untested' OR (status = 'error' AND last_tested_at < datetime('now', '-30 minutes')))", deskId)) {
    const r = await testInbox(i);
    log(deskId, 'inbox_test', `${i.email}: ${r.status}${r.problems.length ? ' — ' + r.problems.join('; ') : ''}`, r.status === 'ok' ? 'info' : 'warn');
  }
  return false;
}

export async function runDesk(deskId) {
  if (!desk(deskId)) throw new Error(`No desk ${deskId}`);
  // Sources left "running" by a crash are reset.
  run("UPDATE sources SET last_status = 'interrupted' WHERE desk_id = ? AND last_status LIKE 'running%'", deskId);
  run("UPDATE leads SET status = 'new' WHERE desk_id = ? AND status = 'enriching'", deskId);
  log(deskId, 'start', `desk engine started (pid ${process.pid})`);
  setInterval(() => run('UPDATE desks SET heartbeat_at = ? WHERE id = ?', now(), deskId), 15000).unref();
  run('UPDATE desks SET heartbeat_at = ? WHERE id = ?', now(), deskId);
  await Promise.all([
    lane('sources', deskId, () => sourcesTick(deskId), 30000),
    lane('enrich', deskId, () => enrichTick(deskId), 10000),
    lane('send', deskId, () => sendTick(deskId), 30000),
    lane('replies', deskId, () => replyTick(deskId), 120000),
    lane('inboxes', deskId, () => inboxTick(deskId), 60000),
  ]);
}
