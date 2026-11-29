// SQLite storage shared by the three desk engines and the UI.
// Each desk runs in its own process; WAL mode and a busy timeout let them write concurrently.
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { DATA_DIR } from './config.js';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT);

CREATE TABLE IF NOT EXISTS desks (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, enabled INTEGER DEFAULT 0,
  daily_cap INTEGER DEFAULT 100, send_start TEXT DEFAULT '08:30', send_end TEXT DEFAULT '16:30',
  timezone TEXT DEFAULT 'America/New_York', send_days TEXT DEFAULT '1,2,3,4,5',
  min_score INTEGER DEFAULT 50, from_name TEXT DEFAULT '', company_name TEXT DEFAULT '',
  physical_address TEXT DEFAULT '', signature TEXT DEFAULT '', personalize INTEGER DEFAULT 1,
  allow_catch_all INTEGER DEFAULT 0, allow_unverified INTEGER DEFAULT 0,
  paused_reason TEXT DEFAULT '', heartbeat_at TEXT, updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS inboxes (
  id INTEGER PRIMARY KEY, desk_id TEXT NOT NULL REFERENCES desks(id), email TEXT NOT NULL UNIQUE,
  from_name TEXT DEFAULT '', smtp_host TEXT, smtp_port INTEGER DEFAULT 465, smtp_secure INTEGER DEFAULT 1,
  smtp_user TEXT, smtp_pass TEXT, imap_host TEXT, imap_port INTEGER DEFAULT 993, imap_user TEXT, imap_pass TEXT,
  daily_cap INTEGER DEFAULT 40, enabled INTEGER DEFAULT 1, status TEXT DEFAULT 'untested', last_error TEXT DEFAULT '',
  last_tested_at TEXT, sent_day TEXT, sent_today INTEGER DEFAULT 0, next_send_at TEXT, imap_last_uid INTEGER DEFAULT 0,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sources (
  id INTEGER PRIMARY KEY, desk_id TEXT NOT NULL REFERENCES desks(id), type TEXT NOT NULL, name TEXT NOT NULL,
  params TEXT DEFAULT '{}', enabled INTEGER DEFAULT 1, interval_hours REAL DEFAULT 24,
  last_run_at TEXT, last_status TEXT DEFAULT '', last_count INTEGER DEFAULT 0, cursor TEXT DEFAULT '{}',
  run_now INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS companies (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, norm_name TEXT NOT NULL, address TEXT DEFAULT '', city TEXT DEFAULT '',
  state TEXT DEFAULT '', zip TEXT DEFAULT '', phone TEXT DEFAULT '', website TEXT DEFAULT '', domain TEXT DEFAULT '',
  cik TEXT DEFAULT '', domain_evidence TEXT DEFAULT '', crawl_status TEXT DEFAULT 'pending', crawled_at TEXT,
  site_emails TEXT DEFAULT '[]', site_phones TEXT DEFAULT '[]', email_pattern TEXT DEFAULT '',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (norm_name, state)
);

CREATE TABLE IF NOT EXISTS people (
  id INTEGER PRIMARY KEY, company_id INTEGER REFERENCES companies(id), first_name TEXT DEFAULT '', last_name TEXT DEFAULT '',
  full_name TEXT NOT NULL, title TEXT DEFAULT '', email TEXT DEFAULT '', email_status TEXT DEFAULT '',
  email_source TEXT DEFAULT '', email_checked_at TEXT, phone TEXT DEFAULT '', source TEXT DEFAULT '',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (company_id, full_name)
);

CREATE TABLE IF NOT EXISTS leads (
  id INTEGER PRIMARY KEY, desk_id TEXT NOT NULL REFERENCES desks(id), source_id INTEGER, external_key TEXT NOT NULL,
  company_id INTEGER REFERENCES companies(id), person_id INTEGER REFERENCES people(id),
  signal_type TEXT NOT NULL, signal_summary TEXT DEFAULT '', evidence TEXT DEFAULT '{}',
  score INTEGER DEFAULT 0, score_detail TEXT DEFAULT '[]',
  status TEXT DEFAULT 'new', status_reason TEXT DEFAULT '',
  contact_email TEXT DEFAULT '', contact_name TEXT DEFAULT '', contact_title TEXT DEFAULT '',
  ai_line TEXT DEFAULT '', created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (desk_id, external_key)
);
CREATE INDEX IF NOT EXISTS leads_status ON leads (desk_id, status);

CREATE TABLE IF NOT EXISTS campaigns (
  id INTEGER PRIMARY KEY, desk_id TEXT NOT NULL REFERENCES desks(id), name TEXT NOT NULL, enabled INTEGER DEFAULT 1,
  signal_types TEXT DEFAULT '[]', min_score INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS templates (
  id INTEGER PRIMARY KEY, campaign_id INTEGER NOT NULL REFERENCES campaigns(id), step INTEGER NOT NULL,
  delay_days REAL DEFAULT 0, subject TEXT NOT NULL, body TEXT NOT NULL, enabled INTEGER DEFAULT 1,
  UNIQUE (campaign_id, step)
);

CREATE TABLE IF NOT EXISTS enrollments (
  id INTEGER PRIMARY KEY, lead_id INTEGER NOT NULL REFERENCES leads(id), campaign_id INTEGER NOT NULL REFERENCES campaigns(id),
  desk_id TEXT NOT NULL, email TEXT NOT NULL, step INTEGER DEFAULT 1, status TEXT DEFAULT 'active', stop_reason TEXT DEFAULT '',
  inbox_id INTEGER, next_send_at TEXT, thread_subject TEXT DEFAULT '', last_message_id TEXT DEFAULT '',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (lead_id)
);
CREATE INDEX IF NOT EXISTS enr_due ON enrollments (desk_id, status, next_send_at);

CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY, desk_id TEXT, direction TEXT NOT NULL, enrollment_id INTEGER, lead_id INTEGER, inbox_id INTEGER,
  message_id TEXT, in_reply_to TEXT DEFAULT '', from_addr TEXT, to_addr TEXT, subject TEXT, body TEXT,
  classification TEXT DEFAULT '', step INTEGER, created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS msg_mid ON messages (message_id);

CREATE TABLE IF NOT EXISTS suppressions (
  email TEXT PRIMARY KEY, reason TEXT NOT NULL, source TEXT DEFAULT '', created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS hubspot_sync (
  lead_id INTEGER PRIMARY KEY, status TEXT DEFAULT 'pending', contact_id TEXT DEFAULT '', error TEXT DEFAULT '',
  attempts INTEGER DEFAULT 0, updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS email_checks (
  email TEXT PRIMARY KEY, status TEXT NOT NULL, detail TEXT DEFAULT '', checked_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS domain_checks (
  domain TEXT PRIMARY KEY, mx TEXT DEFAULT '[]', catch_all INTEGER, checked_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY, desk_id TEXT, level TEXT DEFAULT 'info', kind TEXT, message TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS events_desk ON events (desk_id, id);

CREATE TABLE IF NOT EXISTS migrations (id TEXT PRIMARY KEY, applied_at TEXT DEFAULT CURRENT_TIMESTAMP);

CREATE TABLE IF NOT EXISTS claude_conversations (
  id INTEGER PRIMARY KEY, sdk_session_id TEXT DEFAULT '', title TEXT DEFAULT '', created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS claude_messages (
  id INTEGER PRIMARY KEY, conversation_id INTEGER NOT NULL, role TEXT NOT NULL, content TEXT NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
`;

let db;

// Columns added after Phase 1; applied to existing databases with ALTER TABLE (names come only from this list).
export const EXTRA_COLUMNS = [
  ['desks', 'excluded_states', "TEXT DEFAULT ''"],
  ['sources', 'seed_key', "TEXT DEFAULT ''"],
  ['companies', 'size', "TEXT DEFAULT ''"],
  ['companies', 'size_signals', "TEXT DEFAULT ''"],
  ['companies', 'naics', "TEXT DEFAULT ''"],
  ['leads', 'facts', "TEXT DEFAULT '{}'"],
];
export function ensureColumn(table, column, ddl) {
  const cols = open().prepare(`PRAGMA table_info(${table})`).all().map((c) => c.name);
  if (!cols.includes(column)) open().exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${ddl}`);
}
export function ensureColumns() { for (const [t, c, d] of EXTRA_COLUMNS) ensureColumn(t, c, d); }
export function migrateOnce(id, fn) {
  if (get('SELECT 1 FROM migrations WHERE id = ?', id)) return false;
  tx(() => { fn(); run('INSERT INTO migrations (id) VALUES (?)', id); });
  return true;
}

export function open(file = process.env.PROSPECTOR_DB || path.join(DATA_DIR, 'prospector.db')) {
  if (db) return db;
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 10000; PRAGMA foreign_keys = ON;');
  db.exec(SCHEMA);
  ensureColumns();
  return db;
}

export function close() {
  if (db) db.close();
  db = undefined;
}

export const all = (sql, ...p) => open().prepare(sql).all(...p);
export const get = (sql, ...p) => open().prepare(sql).get(...p);
export const run = (sql, ...p) => open().prepare(sql).run(...p);

export function tx(fn) {
  const d = open();
  d.exec('BEGIN IMMEDIATE');
  try {
    const r = fn();
    d.exec('COMMIT');
    return r;
  } catch (e) {
    d.exec('ROLLBACK');
    throw e;
  }
}

export const now = () => new Date().toISOString();
export const json = (v, fallback) => {
  try { return v ? JSON.parse(v) : fallback; } catch { return fallback; }
};

export function setting(key, fallback = '') {
  const r = get('SELECT value FROM settings WHERE key = ?', key);
  return r ? r.value : (process.env[key.toUpperCase()] ?? fallback);
}
export function setSetting(key, value) {
  run('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', key, String(value));
}

export function log(desk, kind, message, level = 'info') {
  run('INSERT INTO events (desk_id, level, kind, message) VALUES (?, ?, ?, ?)', desk, level, kind, String(message).slice(0, 2000));
  if (process.env.PROSPECTOR_QUIET !== '1') console.log(`[${desk || 'engine'}] ${kind}: ${message}`);
}

export function isSuppressed(email) {
  if (!email) return true;
  const e = email.toLowerCase();
  const domain = e.split('@')[1] || '';
  return !!get("SELECT 1 FROM suppressions WHERE email = ? OR email = ?", e, '@' + domain);
}
export function suppress(email, reason, source = '') {
  run('INSERT INTO suppressions (email, reason, source) VALUES (?, ?, ?) ON CONFLICT(email) DO NOTHING', email.toLowerCase(), reason, source);
}
