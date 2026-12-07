// Plan 13-10 (EM-05, EM-13, EM-14): one message of each kind the integration server sends, to each test inbox, as the
// sponsor. The orchestrator runs it once the owner has set up the sending account and a test domain (Task 3, RUNBOOK.md).
//
//   node .planning/phases/13-email-overhaul/live/send-each.mjs --server <url> --workspace <id> --to <a,b,c>
//        --portal <the portal page's address> --postal "<the firm's postal address>" [--firm "<the firm's name>"]
//   node .planning/phases/13-email-overhaul/live/send-each.mjs --dry-run --workspace <id> --to <a,b,c>
//
// The server's access token is read from the environment variable SEND_EACH_TOKEN only (never from a file or an
// argument); it is never printed. To each address it sends, in this order:
//   invitation        an invitation to invest in an offering (a new investor)
//   invitation-new    an invitation to a new offering for an investor on file (possibly commercial: stop link, postal
//                     address)
//   notice-quarterly  a quarterly-report notice
//   notice-news       an offering-news notice (possibly commercial)
//   capital-call      a capital call
//   esign-request     an e-sign signature request
// and prints one line per message: the kind, the address with its local part masked, and the server's emailStatus
// (sent, outbox, held, failed, suppressed, unsubscribed), or "refused <status>: <the server's sentence>". The last line is
// "SEND EACH: <n> sent of <m>".
//
// --dry-run starts the real integration server (server/index.mjs) in a child process of its own, with plan 13-02's
// stand-ins: the provider's API (server/test/ses-fake.mjs, MAIL_PROVIDER=ses) and the mail relay (server/test/
// smtp-fake.mjs). The child makes a sponsor account for the workspace, sets up and checks its From address (the provider
// stand-in reports it verified) and hands the server's address and the account's token to this process over the child's
// IPC channel (never on a screen). Every message then goes through exactly the code a live run uses. Nothing leaves this
// machine. A dry run must print every status as sent, the relay stand-in must have received each message from the
// firm's own address, and the possibly commercial ones (invitation-new, notice-news) must carry the one-click stop headers.
//
// The firm in the messages: --firm, else the name the server holds for the workspace (GET /v1/workspace/brand), with the
// colours, logo and support details that answer carries; the postal address is --postal (the brand answer holds none).
import { fork } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../../../..');
const require = createRequire(import.meta.url);
const E = require(path.join(ROOT, 'assets/js/emails.js'));
const DAY = 864e5;

/* ---------- arguments ---------- */
function args(argv) {
  const o = { dryRun: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--dry-run') o.dryRun = true;
    else if (a === '--serve-stand-ins') o.serve = true;
    else if (/^--(server|workspace|to|portal|postal|firm)$/.test(a)) o[a.slice(2)] = argv[++i] || '';
    else throw new Error(`Unknown argument: ${a}`);
  }
  return o;
}
/** The address with its local part masked: a***@example.com. */
const mask = (email) => {
  const s = String(email);
  const at = s.lastIndexOf('@');
  return at > 0 ? `${s[0]}***${s.slice(at)}` : '***';
};
/** A line never carries the token or a full address (the server's sentence is checked too). */
function safe(line, token, addresses) {
  let s = String(line);
  if (token) s = s.split(token).join('[token]');
  for (const a of addresses) s = s.split(a).join(mask(a));
  return s;
}

/* ---------- the stand-in server (child process of a dry run) ---------- */
async function serveStandIns(o) {
  const mod = (rel) => import(pathToFileURL(path.join(ROOT, rel)).href);
  const crypto = await import('node:crypto');
  const fs = await import('node:fs');
  const os = await import('node:os');
  const fakes = await mod('server/test/ses-fake.mjs');
  const smtp = await mod('server/test/smtp-fake.mjs');
  const { httpsTransport } = await mod('server/mailers/ses.mjs');
  const { createServer } = await mod('server/index.mjs');
  const ses = await fakes.fakeSes();
  const relay = await smtp.fakeSmtp({});
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'send-each-'));
  const admin = crypto.randomBytes(24).toString('hex');
  const portal = 'http://127.0.0.1:9/portal.html';
  const env = {
    NODE_ENV: 'test',
    STORE_FILE: path.join(dir, 'store.json'),
    DATA_KEY: crypto.randomBytes(32).toString('base64'),
    ADMIN_TOKEN: admin,
    PORTAL_ORIGIN: 'http://127.0.0.1:9',
    MAIL_FROM: 'notices@platform-mail.example',
    MAIL_PROVIDER: 'ses',
    SES_REGION: 'us-east-1',
    SES_ACCESS_KEY_ID: 'AKIDSTANDIN0001310',
    SES_SECRET_ACCESS_KEY: 'standin-secret-for-send-each-dry-run',
    SES_API_HOST: ses.host,
    SMTP_HOST: '127.0.0.1',
    SMTP_PORT: String(relay.port),
    SMTP_ALLOW_PLAIN: '1'
  };
  const server = createServer({ env, mailCtx: { transport: httpsTransport({ ca: ses.ca }), resolver: fakes.fakeResolver({}) } });
  await new Promise((r, j) => {
    server.once('error', j);
    server.listen(0, '127.0.0.1', r);
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  env.PUBLIC_URL = base;
  const call = async (bearer, method, p, body) => {
    const res = await fetch(base + p, { method, headers: Object.assign({ Authorization: `Bearer ${bearer}` }, body !== undefined ? { 'Content-Type': 'application/json' } : {}), body: body !== undefined ? JSON.stringify(body) : undefined });
    return { status: res.status, body: await res.json().catch(() => null) };
  };
  const close = async () => {
    server.closeAllConnections();
    await new Promise((r) => server.close(r));
    await relay.close();
    await ses.close();
    fs.rmSync(dir, { recursive: true, force: true });
  };
  try {
    // A signed-up firm has a sponsor account: its mail goes only from its own ready domain (C-11), as on the live server.
    const acct = await call(admin, 'POST', '/v1/admin/accounts', { workspace: o.workspace, name: 'Kestrel Bay Capital' });
    if (acct.status !== 200 || !acct.body || !acct.body.token) throw new Error(`the stand-in sponsor account was not made (${acct.status})`);
    const token = acct.body.token;
    const from = 'notices@kestrel-bay.example';
    const set = await call(token, 'PUT', '/v1/mail/sender', { workspace: o.workspace, address: from });
    if (set.status !== 200) throw new Error(`the stand-in From address was not set up (${set.status})`);
    ses.status.set('kestrel-bay.example', 'SUCCESS');
    const chk = await call(token, 'POST', '/v1/mail/sender/check', { workspace: o.workspace });
    if (!chk.body || chk.body.status !== 'ready') throw new Error(`the stand-in From address is not ready (${chk.body && chk.body.status})`);
    process.send({ base, token, portal, from });
    process.on('message', async (m) => {
      if (m && m.relayed) process.send({ relayed: relay.messages.length, from: relay.messages.map((x) => x.from), stop: relay.messages.filter((x) => /\r\nList-Unsubscribe: <https?:\/\/[^>]+>\r\n/i.test(String(x.data).replace(/\r\n[ \t]+/g, ' ')) && /\r\nList-Unsubscribe-Post: List-Unsubscribe=One-Click\r\n/i.test(String(x.data))).length });
      if (m && m.stop) {
        await close();
        process.exit(0);
      }
    });
  } catch (e) {
    process.send({ error: String(e && e.message) });
    await close();
    process.exit(1);
  }
}

/** Starts the stand-in server child; resolves to { base, token, portal, child }. */
function startStandIns(workspace) {
  return new Promise((resolve, reject) => {
    const child = fork(fileURLToPath(import.meta.url), ['--serve-stand-ins', '--workspace', workspace], { stdio: ['ignore', 'ignore', 'ignore', 'ipc'] });
    child.once('message', (m) => (m && m.error ? reject(new Error(m.error)) : resolve(Object.assign({ child }, m))));
    child.once('exit', (c) => reject(new Error(`the stand-in server stopped (${c})`)));
  });
}
const ask = (child, msg) =>
  new Promise((r) => {
    child.once('message', r);
    child.send(msg);
  });

/* ---------- the sends ---------- */
async function sendEach(o) {
  const token = o.token;
  const addresses = o.to;
  const call = async (method, p, body) => {
    const res = await fetch(o.server + p, { method, headers: Object.assign({ Authorization: `Bearer ${token}` }, body !== undefined ? { 'Content-Type': 'application/json' } : {}), body: body !== undefined ? JSON.stringify(body) : undefined });
    const text = await res.text();
    let data = null;
    try {
      data = JSON.parse(text);
    } catch (e) {
      data = text;
    }
    return { status: res.status, body: data };
  };
  // The firm: --firm, else the server's brand answer for the workspace; --postal is its postal address.
  const brand = await fetch(`${o.server}/v1/workspace/brand?workspace=${encodeURIComponent(o.workspace)}`).then((r) => (r.ok ? r.json() : null), () => null);
  const firm = E.firmFromTenant(Object.assign({}, brand || {}, { name: o.firm || (brand && brand.name) || '', postalAddress: o.postal || '' }));
  if (!firm.name) throw new Error('The firm has no name: pass --firm "<the firm\'s name>" (the server holds no firm for this workspace).');
  if (!firm.postalAddress) throw new Error('Pass --postal "<the firm\'s postal address>": invitations to a new offering and offering news need it.');
  const offering = { id: 'send-each-offering', name: `${firm.shortName || firm.name} Test Offering`, currency: 'USD' };
  const expiresAt = new Date(Date.now() + 30 * DAY).toISOString();
  const stamp = Date.now().toString(36);
  const lines = [];
  const say = (kind, email, status) => {
    const l = safe(`${kind.padEnd(17)} ${mask(email)} ${status}`, token, addresses);
    lines.push(l);
    console.log(l);
  };
  const statusOf = (r, get) => (r.status === 200 ? get(r.body) || 'no status' : `refused ${r.status}: ${(r.body && r.body.error) || r.body}`);
  const people = addresses.map((email, n) => ({ id: `send-each-${stamp}-${n + 1}`, name: `Test Recipient ${n + 1}`, email }));

  for (const p of people) {
    const investor = { id: p.id, contact: p.name, title: p.name, type: 'individual', email: p.email };
    const a = await call('POST', '/v1/invitations', { workspace: o.workspace, sendEmail: true, portalUrl: o.portal, firm, investor, offering, invitation: { cents: 5000000, expiresAt } });
    say('invitation', p.email, statusOf(a, (b) => b.emailStatus));
    const b = await call('POST', '/v1/invitations', { workspace: o.workspace, sendEmail: true, portalUrl: o.portal, firm, investor: Object.assign({}, investor, { id: `${p.id}-on-file`, existing: { accredited: true } }), offering: Object.assign({}, offering, { id: 'send-each-new-offering', name: `${firm.shortName || firm.name} Second Test Offering` }), invitation: { cents: 5000000, existing: true, expiresAt } });
    say('invitation-new', p.email, statusOf(b, (x) => x.emailStatus));
  }
  const recipients = (extra) => people.map((p) => Object.assign({ investorId: p.id, name: p.name, email: p.email }, extra(p)));
  const batch = async (label, body) => {
    const r = await call('POST', '/v1/messages', Object.assign({ workspace: o.workspace, firm, portalUrl: o.portal }, body));
    for (const p of people) {
      const one = r.status === 200 && r.body && Array.isArray(r.body.results) ? r.body.results.find((x) => x.investorId === p.id) : null;
      say(label, p.email, r.status === 200 ? (one ? one.emailStatus : 'no status') : statusOf(r, () => ''));
    }
  };
  await batch('notice-quarterly', { kind: 'notice', variant: 'quarterly', recipients: recipients((p) => ({ subject: `${firm.name}: quarterly report available`, body: `Dear ${p.name},\n\nThe quarterly report for ${offering.name} is now in your portal.\n\n${firm.name}`, data: { activated: true } })) });
  await batch('notice-news', { kind: 'notice', variant: 'custom', offeringNews: true, recipients: recipients((p) => ({ subject: `${firm.name}: a new offering is open`, body: `Dear ${p.name},\n\nOur next offering is open for subscriptions. Details are in your portal.\n\n${firm.name}`, data: { activated: true } })) });
  await batch('capital-call', { kind: 'capital_call', variant: 'call', recipients: recipients((p) => ({ subject: `${firm.name}: capital call 1 for ${offering.name}`, body: `Dear ${p.name},\n\nCapital call 1 for ${offering.name}: $25,000.00 is due ${E.longDate(new Date(Date.now() + 14 * DAY).toISOString().slice(0, 10))}. The amount and wire instructions are in your portal. We never change wire instructions by email.\n\n${firm.name}`, data: { activated: true } })) });
  await batch('esign-request', { kind: 'esign_request', variant: 'portal', recipients: recipients((p) => ({ data: { activated: true, envelope: { title: 'Test side letter' }, signer: { name: p.name } } })) });
  const sent = lines.filter((l) => / sent$/.test(l)).length;
  return { sent, total: lines.length };
}

/* ---------- main ---------- */
async function main() {
  const o = args(process.argv.slice(2));
  if (o.serve) return serveStandIns(o);
  o.to = String(o.to || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (!o.workspace) throw new Error('Pass --workspace <id>.');
  if (!o.to.length || o.to.length > 10 || o.to.some((a) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(a))) throw new Error('Pass --to with one to ten addresses, separated by commas.');
  if (o.dryRun) {
    const st = await startStandIns(o.workspace);
    try {
      console.log('DRY RUN: the integration server with the provider and relay stand-ins, on this machine; nothing leaves it.');
      const r = await sendEach(Object.assign({}, o, { server: st.base, token: st.token, portal: st.portal, firm: o.firm || 'Kestrel Bay Capital', postal: o.postal || '1 Harbor Way, Boston, MA 02110' }));
      const relay = await ask(st.child, { relayed: true });
      const own = relay.from.every((f) => /@kestrel-bay\.example$/.test(String(f)));
      console.log(`DRY RUN: the relay stand-in received ${relay.relayed} message${relay.relayed === 1 ? '' : 's'}${own ? ", each from the firm's own address" : ', NOT all from the firm’s own address'}`);
      const want = 2 * o.to.length; // invitation-new and notice-news: possibly commercial
      console.log(`DRY RUN: ${relay.stop} of them carry the one-click stop headers (List-Unsubscribe and List-Unsubscribe-Post); ${want} expected (invitation-new, notice-news)`);
      console.log(`SEND EACH: ${r.sent} sent of ${r.total}`);
      if (r.sent !== r.total || relay.relayed !== r.total || !own || relay.stop !== want) process.exitCode = 1;
    } finally {
      st.child.send({ stop: true });
    }
    return;
  }
  o.token = process.env.SEND_EACH_TOKEN || '';
  if (!o.token) throw new Error('Set SEND_EACH_TOKEN in this shell to the server’s access token (never in a file or a chat).');
  if (!/^https:\/\//.test(o.server || '')) throw new Error('Pass --server https://<the deployed integration server>.');
  if (!/^https:\/\//.test(o.portal || '')) throw new Error('Pass --portal https://<the portal page’s address on PORTAL_ORIGIN>.');
  const r = await sendEach(o);
  console.log(`SEND EACH: ${r.sent} sent of ${r.total}`);
  if (r.sent !== r.total) process.exitCode = 1;
}

main().catch((e) => {
  console.log(`SEND EACH: stopped: ${String(e && e.message)}`);
  process.exitCode = 1;
});
