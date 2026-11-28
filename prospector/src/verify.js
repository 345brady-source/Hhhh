// Email verification before anything is sent.
// Ladder: syntax -> known-bad lists -> MX records -> SMTP mailbox check (RCPT TO) -> catch-all test.
// Result statuses: valid | invalid | catch_all | unknown
import dns from 'node:dns/promises';
import net from 'node:net';
import crypto from 'node:crypto';
import { get, run, setting, json } from './db.js';
import { fetchJson } from './http.js';

const SYNTAX = /^[a-z0-9](?:[a-z0-9._%+'-]{0,62}[a-z0-9])?@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/i;
const DISPOSABLE = new Set(['mailinator.com', 'guerrillamail.com', '10minutemail.com', 'tempmail.com', 'yopmail.com', 'trashmail.com', 'sharklasers.com', 'getnada.com', 'dispostable.com', 'maildrop.cc']);
const PLACEHOLDER = /^(?:example|test|sample|domain|email|yourname|name|user|someone)@|@(?:example|domain|yourdomain|email|test)\.|\.(?:png|jpe?g|gif|svg|webp)$|sentry|wixpress|godaddy|squarespace/i;
export const ROLE = /^(?:info|contact|hello|sales|office|admin|support|team|mail|enquiries|inquiries|service|marketing|hr|jobs|careers|billing|accounts|reception|help|general)@/i;
const CHECK_TTL_DAYS = 30;

export function syntaxOk(email) {
  return SYNTAX.test(email) && !email.includes('..') && !PLACEHOLDER.test(email);
}

async function resolveMx(domain) {
  try {
    const mx = await dns.resolveMx(domain);
    if (mx.length) return mx.sort((a, b) => a.priority - b.priority).map((m) => m.exchange);
  } catch (e) {
    if (e.code === 'ENOTFOUND' || e.code === 'ENODATA') {
      // Retry over DNS-over-HTTPS in case local DNS is unavailable, then fall back to an A record (RFC 5321 implicit MX).
      const doh = await mxOverHttps(domain);
      if (doh) return doh;
      try { if ((await dns.resolve4(domain)).length) return [domain]; } catch {}
      return doh === null ? null : [];
    }
  }
  const doh = await mxOverHttps(domain);
  return doh;
}

async function mxOverHttps(domain) {
  try {
    const r = await fetchJson(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(domain)}&type=MX`, { headers: { Accept: 'application/dns-json' }, gap: 50, timeout: 6000, retries: 0 });
    if (r.Status === 3) return []; // NXDOMAIN
    const mx = (r.Answer || []).filter((a) => a.type === 15).map((a) => a.data.split(' ')).sort((a, b) => a[0] - b[0]).map((a) => a[1].replace(/\.$/, ''));
    return mx;
  } catch { return null; } // lookup not possible
}

// One SMTP conversation: EHLO, MAIL FROM, then RCPT TO for each address. Returns the reply code per address.
export function smtpProbe(host, addresses, { from, helo, timeout = 12000, port = 25 } = {}) {
  return new Promise((resolve) => {
    const results = {}; let buf = ''; let stage = 0; let i = 0; let done = false;
    const sock = net.createConnection({ host, port });
    const finish = (err) => {
      if (done) return; done = true;
      try { sock.write('QUIT\r\n'); } catch {}
      sock.destroy();
      resolve({ results, error: err });
    };
    sock.setTimeout(timeout, () => finish('timeout'));
    sock.on('error', (e) => finish(e.code || e.message));
    sock.on('data', (d) => {
      buf += d.toString();
      // Wait for a complete (final) reply line: "250 ..." rather than "250-...".
      const lines = buf.split('\r\n');
      const last = lines.filter(Boolean).pop() || '';
      if (!/^\d{3} /.test(last)) return;
      const code = Number(last.slice(0, 3));
      buf = '';
      if (stage === 0) { if (code !== 220) return finish(`greeting ${code}`); stage = 1; sock.write(`EHLO ${helo}\r\n`); }
      else if (stage === 1) { if (code !== 250) return finish(`ehlo ${code}`); stage = 2; sock.write(`MAIL FROM:<${from}>\r\n`); }
      else if (stage === 2) { if (code !== 250) return finish(`mail from ${code}`); stage = 3; sock.write(`RCPT TO:<${addresses[i]}>\r\n`); }
      else if (stage === 3) {
        results[addresses[i]] = { code, text: last.slice(4, 200) };
        i++;
        if (i < addresses.length) sock.write(`RCPT TO:<${addresses[i]}>\r\n`);
        else finish();
      }
    });
  });
}

function probeFrom() {
  const from = setting('verify_from', '');
  const helo = setting('verify_helo', from.split('@')[1] || 'localhost');
  return { from: from || `verify@${helo}`, helo, port: Number(setting('verify_port', '25')) };
}

// Check a whole domain once: MX hosts and whether it accepts any address (catch-all).
export async function checkDomain(domain, { probe = setting('verify_smtp', '1') === '1' } = {}) {
  const cached = get('SELECT * FROM domain_checks WHERE domain = ? AND checked_at > datetime(\'now\', ?)', domain, `-${CHECK_TTL_DAYS} days`);
  if (cached) return { mx: json(cached.mx, []), catchAll: cached.catch_all };
  const mx = await resolveMx(domain);
  let catchAll = null;
  if (mx && mx.length && probe) {
    const fake = `zz${crypto.randomBytes(6).toString('hex')}@${domain}`;
    const r = await smtpProbe(mx[0], [fake], probeFrom());
    const c = r.results[fake]?.code;
    catchAll = c === 250 || c === 251 ? 1 : (c >= 500 ? 0 : null);
  }
  if (mx !== null) run('INSERT INTO domain_checks (domain, mx, catch_all, checked_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP) ON CONFLICT(domain) DO UPDATE SET mx = excluded.mx, catch_all = excluded.catch_all, checked_at = CURRENT_TIMESTAMP', domain, JSON.stringify(mx), catchAll);
  return { mx, catchAll };
}

// Full verification of one address. Cached for 30 days.
export async function verifyEmail(email, { probe = setting('verify_smtp', '1') === '1', useCache = true } = {}) {
  email = String(email || '').trim().toLowerCase();
  if (useCache) {
    const c = get('SELECT * FROM email_checks WHERE email = ? AND checked_at > datetime(\'now\', ?)', email, `-${CHECK_TTL_DAYS} days`);
    if (c) return { status: c.status, detail: c.detail, cached: true };
  }
  const save = (status, detail) => {
    run('INSERT INTO email_checks (email, status, detail, checked_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP) ON CONFLICT(email) DO UPDATE SET status = excluded.status, detail = excluded.detail, checked_at = CURRENT_TIMESTAMP', email, status, detail);
    return { status, detail };
  };
  if (!syntaxOk(email)) return save('invalid', 'bad syntax or placeholder address');
  const domain = email.split('@')[1];
  if (DISPOSABLE.has(domain)) return save('invalid', 'disposable domain');

  const { mx, catchAll } = await checkDomain(domain, { probe });
  if (mx === null) return { status: 'unknown', detail: 'DNS lookup failed' }; // not cached: retry later
  if (!mx.length) return save('invalid', 'domain has no mail server (no MX)');
  if (!probe) return save('unknown', 'MX ok; mailbox check disabled');
  if (catchAll === 1) return save('catch_all', `MX ok (${mx[0]}); domain accepts every address, mailbox can't be confirmed`);

  const r = await smtpProbe(mx[0], [email], probeFrom());
  const res = r.results[email];
  if (!res) {
    // Port 25 blocked or the server refused the probe: ask the paid verifier if one is configured.
    const paid = await paidVerify(email);
    if (paid) return paid.status === 'unknown' ? paid : save(paid.status, paid.detail);
    return { status: 'unknown', detail: `MX ok; mailbox check failed (${r.error || 'no reply'}). Port 25 may be blocked on this server.` };
  }
  if (res.code === 250 || res.code === 251) return save('valid', `mailbox accepted by ${mx[0]}`);
  if (res.code >= 550 && res.code <= 553) return save('invalid', `mailbox rejected: ${res.code} ${res.text}`);
  return { status: 'unknown', detail: `server answered ${res.code} ${res.text}` };
}

// MillionVerifier (optional, about $0.0005 per check): used only when the server can't check a mailbox itself.
async function paidVerify(email) {
  const key = setting('millionverifier_api_key', '');
  if (!key) return null;
  try {
    const r = await fetchJson(`https://api.millionverifier.com/api/v3/?api=${encodeURIComponent(key)}&email=${encodeURIComponent(email)}&timeout=20`, { gap: 100, timeout: 30000, retries: 1 });
    const map = { ok: 'valid', catch_all: 'catch_all', invalid: 'invalid', disposable: 'invalid', unknown: 'unknown' };
    return { status: map[r.result] || 'unknown', detail: `MillionVerifier: ${r.result}${r.subresult ? ' (' + r.subresult + ')' : ''}` };
  } catch (e) { return { status: 'unknown', detail: `MillionVerifier error: ${e.message}` }; }
}

// Statuses a desk is willing to send to.
export function sendable(status, desk) {
  if (status === 'valid') return true;
  if (status === 'catch_all') return !!desk.allow_catch_all;
  if (status === 'unknown') return !!desk.allow_unverified;
  return false;
}
