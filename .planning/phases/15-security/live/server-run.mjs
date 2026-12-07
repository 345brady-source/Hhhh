// Plan 15-11 (SE-15): the local proof run of phase 15's security story, for the owner.
//   node .planning/phases/15-security/live/server-run.mjs --out <dir> [--fail-at <step number>]
// Runs server/index.mjs in-process (createServer) on a free loopback port with SERVE_PORTAL=1 and the SMTP stand-in
// (server/test/smtp-fake.mjs), in a fresh temporary store under <dir>, and prints one line per step with its result.
// Every request is made as the portal's own page makes it (JSON, the server's Origin). Two-step codes are computed here
// from the key the server returned (assets/js/totp.js with node:crypto's HMAC-SHA-1), waiting for the next 30-second step
// where a code must not be reused. The key rotation, the backup and the restore are the operator's own tools
// (server/tools/reseal.mjs and backup.mjs), run as child processes on the stopped server's store, as an operator runs them.
// Secrets: DATA_KEY, the next DATA_KEY, BACKUP_KEY and every password are made here; none of them, no token, no code, no
// recovery code, no email body and no bank number is printed (each step prints counts, names of steps and yes/no). The
// test investors and their bank numbers are invented (routing 500000005, accounts 000123456789 and 000987654321).
// --fail-at <n> forces step n to fail (the proof that the run stops at the first failing step with exit 1).
// The last line is "SERVER RUN: <n> of <n> steps passed", or "SERVER RUN: FAILED at step <k> of <n> (<step>): <why>" and
// exit 1. The transcript is also written to <dir>/transcript.txt.
import { createRequire } from 'node:module';
import { randomBytes, createHmac } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createServer as netServer } from 'node:net';

const require = createRequire(import.meta.url);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const totp = require(join(ROOT, 'assets/js/totp.js'));
const { REFUSALS } = await import(pathToFileURL(join(ROOT, 'server/lib/roles.mjs')).href);
const { fakeSmtp, parts } = await import(pathToFileURL(join(ROOT, 'server/test/smtp-fake.mjs')).href);
const { createServer } = await import(pathToFileURL(join(ROOT, 'server/index.mjs')).href);

const argv = process.argv.slice(2);
const at = (f) => (argv.indexOf(f) >= 0 ? argv[argv.indexOf(f) + 1] : '');
const OUT = at('--out');
const FAIL_AT = Number(at('--fail-at') || 0);
if (!OUT) {
  console.log('Use: node server-run.mjs --out <dir> [--fail-at <step number>]');
  process.exit(2);
}
mkdirSync(OUT, { recursive: true });
const WORK = mkdtempSync(join(resolve(OUT), 'run-'));

const ABC = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const letters = (n) => Array.from(randomBytes(n), (b) => ABC[b % 52]).join('');
const newKey = () => randomBytes(32).toString('base64');
const hmac = (k, m) => createHmac('sha1', Buffer.from(k)).update(Buffer.from(m)).digest();
const codeFor = (key) => totp.totp({ key: totp.base32Decode(String(key).replace(/\s+/g, '')), time: Date.now(), hmac });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
/** The next 30-second step's code (a code already used is refused, as an authenticator app's next code would be). */
async function nextCode(key) {
  const step = Math.floor(Date.now() / 30000);
  await wait((step + 1) * 30000 - Date.now() + 300);
  return codeFor(key);
}
const freePort = () =>
  new Promise((r, j) => {
    const s = netServer();
    s.once('error', j);
    s.listen(0, '127.0.0.1', () => {
      const p = s.address().port;
      s.close(() => r(p));
    });
  });

const FIRM = 'Harbor Ridge Capital';
const OWNER = 'pat@harborridge.example';
const STAFF = 'sky.staff@harborridge.example';
const ROUTING = '500000005';
const ACCOUNT = '000123456789';
const ACCOUNT_NEW = '000987654321';
const ACCOUNT_TWO = '000555512345';
const NAMES = ['Marisol Quenby', 'Theodor Vallance'];
const investorRecord = (id, name, account) => ({
  id,
  title: name,
  contact: name,
  type: 'individual',
  email: `${name.toLowerCase().replace(/\s+/g, '.')}@investor.example`,
  phone: '(212) 555-0100',
  address: '1 Example Street, New York, NY 10001',
  positions: [{ offeringId: 'HRC-F1', amount: 100000, date: '2025-01-15' }],
  payment: { method: 'ach', bank: { holder: name, routing: ROUTING, account, type: 'checking' } }
});
const WORKSPACE = () => ({
  v: 4,
  tenant: { id: 'harbor-ridge-capital', name: FIRM, shortName: 'Harbor Ridge', support: { team: 'Investor Relations', email: 'ir@harborridge.example' } },
  offerings: [{ id: 'HRC-F1', name: 'Harbor Ridge Fund I', shortName: 'Fund I', type: 'Fund', status: 'Active' }],
  investors: [investorRecord('inv-1', NAMES[0], ACCOUNT), investorRecord('inv-2', NAMES[1], ACCOUNT_TWO)],
  notices: [],
  docs: [],
  requests: [],
  runs: [],
  calls: []
});

/* ---------- the transcript ---------- */
const lines = [];
const say = (l) => {
  lines.push(l);
  console.log(l);
};
const STEPS = [];
const step = (name, fn) => STEPS.push({ name, fn });
const must = (ok, why) => {
  if (!ok) throw new Error(why);
};

/* ---------- the server ---------- */
let relay = null;
let srv = null;
let base = '';
const keys = { data: newKey(), dataNext: newKey(), backup: newKey() };
const storeDir = join(WORK, 'store');
mkdirSync(storeDir);
const storeFile = join(storeDir, 'store.json');
async function start(file, dataKey) {
  const port = await freePort();
  base = `http://127.0.0.1:${port}`;
  const env = { NODE_ENV: 'test', SERVE_PORTAL: '1', PUBLIC_URL: base, DATA_KEY: dataKey, STORE_FILE: file, RATE_LIMIT_PER_MIN: '0', AUTH_SIGNIN_PER_15MIN: '1000', MAIL_FROM: 'notices@platform-mail.example', SMTP_HOST: '127.0.0.1', SMTP_PORT: String(relay.port), SMTP_ALLOW_PLAIN: '1' };
  const s = createServer({ env });
  await new Promise((r, j) => {
    s.once('error', j);
    s.listen(port, '127.0.0.1', r);
  });
  return s;
}
async function stop() {
  if (!srv) return;
  srv.closeAllConnections();
  await new Promise((r) => srv.close(r));
  srv.store.close(); // writes what is pending and releases the store's lock, as on exit
  srv = null;
}
async function call(method, p, { body, cookie, headers } = {}) {
  const h = Object.assign({ Origin: base }, headers || {});
  if (body !== undefined) h['Content-Type'] = 'application/json';
  if (cookie) h.Cookie = cookie;
  const res = await fetch(base + p, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* not JSON */
  }
  const set = res.headers.getSetCookie();
  return { status: res.status, body: json, text, cookie: set.length ? set[0].split(';')[0] : '' };
}
const ok2xx = (r, what) => must(r.status >= 200 && r.status < 300, `${what}: the server answered ${r.status} (${String((r.body && r.body.error) || '').slice(0, 120)})`);
/** The messages the stand-in received since index `from`, decoded: { to, subject, text }. Never printed. */
async function mailSince(from) {
  if (srv && srv.signin && srv.signin.settled) await srv.signin.settled();
  return relay.messages.slice(from).map((m) => {
    const head = m.data.split('\r\n\r\n')[0].replace(/\r\n[ \t]+/g, ' ');
    return { to: m.to, subject: (/^Subject: (.*)$/m.exec(head) || [])[1] || '', text: parts(m.data).text || '' };
  });
}
async function linkToken(from, kind, to, tries = 40) {
  const re = new RegExp(`#${kind}-([A-Za-z0-9_-]{43})(?![A-Za-z0-9_-])`);
  for (let i = 0; i < tries; i++) {
    const m = (await mailSince(from)).find((x) => (!to || x.to.includes(to)) && re.test(x.text));
    if (m) return re.exec(m.text)[1];
    await wait(250);
  }
  return '';
}
/** Two-step set up for a session at the setup stage: the key from the server, the code computed here. */
async function setUpTwoStep(cookie, what) {
  const st = await call('POST', '/v1/auth/two-step/start', { body: {}, cookie });
  ok2xx(st, `${what}: two-step start`);
  const cf = await call('POST', '/v1/auth/two-step/confirm', { body: { code: await codeFor(st.body.key) }, cookie });
  ok2xx(cf, `${what}: two-step confirm`);
  return { key: st.body.key, cookie: cf.cookie || cookie, codes: (cf.body && cf.body.recoveryCodes) || [] };
}

/* ---------- the steps ---------- */
const S = {}; // what the run carries between steps (never printed)

step('sign-up', async () => {
  S.ownerPassword = letters(16);
  const from = relay.messages.length;
  const r = await call('POST', '/v1/auth/signup', { body: { firm: FIRM, name: 'Pat Owner', email: OWNER, password: S.ownerPassword } });
  ok2xx(r, 'sign-up');
  S.ws = r.body.workspace.id;
  S.ownerCookie = r.cookie;
  const me = await call('GET', '/v1/auth/me', { cookie: S.ownerCookie });
  const token = await linkToken(from, 'confirm', OWNER);
  must(token, 'the confirmation email did not reach the mail stand-in');
  const cf = await call('POST', '/v1/auth/confirm-email', { body: { token } });
  ok2xx(cf, 'confirm the email address');
  return `firm and Owner created (${r.status}); stage before two-step: ${(me.body && me.body.stage) || r.body.stage || 'setup'}; the confirmation email reached the stand-in and its link confirmed the address`;
});

step('two-step set-up with a code computed from the key', async () => {
  const blocked = await call('GET', '/v1/workspace', { cookie: S.ownerCookie });
  const t = await setUpTwoStep(S.ownerCookie, 'Owner');
  S.ownerKey = t.key;
  S.ownerCookie = t.cookie;
  must(t.codes.length === 10, `recovery codes: ${t.codes.length}`);
  const open = await call('GET', '/v1/workspace', { cookie: S.ownerCookie });
  must(open.status === 200 || open.status === 404, `the workspace after two-step: ${open.status}`);
  return `before the code the workspace answered ${blocked.status}; the code turned two-step on; recovery codes shown: ${t.codes.length}`;
});

step('sign-in with the next code', async () => {
  ok2xx(await call('POST', '/v1/auth/signout', { body: {}, cookie: S.ownerCookie }), 'sign out');
  const old = await call('GET', '/v1/auth/me', { cookie: S.ownerCookie });
  must(old.status === 401, `the old session after sign-out: ${old.status}`);
  const wrong = await call('POST', '/v1/auth/signin', { body: { email: OWNER, password: letters(16) } });
  must(wrong.status === 401, `a wrong password: ${wrong.status}`);
  const si = await call('POST', '/v1/auth/signin', { body: { email: OWNER, password: S.ownerPassword } });
  ok2xx(si, 'sign-in');
  must(si.body.stage === 'code', `the stage after the password: ${si.body.stage}`);
  const half = await call('GET', '/v1/workspace', { cookie: si.cookie });
  const c = await call('POST', '/v1/auth/code', { body: { code: await nextCode(S.ownerKey) }, cookie: si.cookie });
  ok2xx(c, 'the code');
  S.ownerCookie = c.cookie || si.cookie;
  const me = await call('GET', '/v1/auth/me', { cookie: S.ownerCookie });
  ok2xx(me, 'me');
  return `old session ended (401); wrong password refused (401); the password asked for the code (the workspace answered ${half.status} meanwhile); the next code signed in`;
});

step('the workspace saved with two test investors', async () => {
  const r = await call('PUT', '/v1/workspace', { body: { version: 0, ws: WORKSPACE() }, cookie: S.ownerCookie });
  ok2xx(r, 'save');
  return `saved (version ${r.body.version}); investors: ${WORKSPACE().investors.length}`;
});

step('Staff invited, accepted, two-step set', async () => {
  const from = relay.messages.length;
  const inv = await call('POST', '/v1/team/invite', { body: { kind: 'team', name: 'Sky Staff', email: STAFF, role: 'team' }, cookie: S.ownerCookie });
  ok2xx(inv, 'invite Staff');
  const emailed = inv.body.sent !== false && !inv.body.link;
  const token = inv.body.link ? inv.body.link.split('#accept-')[1] : await linkToken(from, 'accept', STAFF);
  must(token, 'no acceptance link (neither in the answer nor at the mail stand-in)');
  S.staffPassword = letters(16);
  const acc = await call('POST', '/v1/team/accept', { body: { token, password: S.staffPassword } });
  ok2xx(acc, 'accept');
  const t = await setUpTwoStep(acc.cookie, 'Staff');
  S.staffCookie = t.cookie;
  const me = await call('GET', '/v1/auth/me', { cookie: S.staffCookie });
  ok2xx(me, 'Staff me');
  const role = (me.body.person && me.body.person.role) || me.body.role || '';
  must(role === 'team', `Staff's role: ${role}`);
  return `invited (${emailed ? 'the invitation email reached the stand-in' : 'link returned once'}); accepted (stage ${acc.body.stage}); two-step set; role: Staff`;
});

step("Staff's bank change refused", async () => {
  const r = await call('GET', '/v1/workspace', { cookie: S.staffCookie });
  ok2xx(r, 'Staff reads');
  const masked = r.body.ws.investors.every((i) => !JSON.stringify(i.payment).includes(ACCOUNT) && !JSON.stringify(i.payment).includes(ACCOUNT_TWO));
  const ws = JSON.parse(JSON.stringify(r.body.ws));
  ws.investors[0].payment.bank.routing = '500000018';
  ws.investors[0].payment.bank.account = ACCOUNT_NEW;
  const no = await call('PUT', '/v1/workspace', { body: { version: r.body.version, ws }, cookie: S.staffCookie });
  must(no.status === 403 && no.body.error === REFUSALS.pay, `Staff's change: ${no.status} ${no.body && no.body.error}`);
  return `bank numbers Staff reads are masked: ${masked ? 'yes' : 'no'}; refused ${no.status}: "${no.body.error}"`;
});

step("the Owner's bank change after a fresh sign-in", async () => {
  const cp = await call('POST', '/v1/auth/confirm-password', { body: { password: S.ownerPassword }, cookie: S.ownerCookie });
  ok2xx(cp, 'the password again');
  const r = await call('GET', '/v1/workspace', { cookie: S.ownerCookie });
  const ws = JSON.parse(JSON.stringify(r.body.ws));
  ws.investors[0].payment.bank.account = ACCOUNT_NEW;
  const yes = await call('PUT', '/v1/workspace', { body: { version: r.body.version, ws }, cookie: S.ownerCookie });
  ok2xx(yes, "the Owner's change");
  const now = await call('GET', '/v1/workspace', { cookie: S.ownerCookie });
  must(now.body.ws.investors[0].payment.bank.account === ACCOUNT_NEW, 'the stored account is not the new one');
  const log = await call('GET', '/v1/audit', { cookie: S.ownerCookie });
  const bank = (log.body.entries || []).filter((e) => e.action === 'Bank account changed');
  const digits = [ACCOUNT, ACCOUNT_NEW, ROUTING].some((n) => log.text.includes(n));
  must(bank.length === 1 && !digits, `change log: ${bank.length} bank entries, digits in it: ${digits}`);
  return `password confirmed; accepted (version ${yes.body.version}); change log: 1 'Bank account changed' entry, no bank digits in it`;
});

step('the store file and blob folder searched', async () => {
  srv.store.flush();
  const files = [storeFile].concat(existsSync(`${storeFile}.blobs`) ? readdirSync(`${storeFile}.blobs`).map((n) => join(`${storeFile}.blobs`, n)) : []);
  const wanted = NAMES.concat([ACCOUNT, ACCOUNT_NEW, ACCOUNT_TWO, OWNER, STAFF]);
  let found = 0;
  for (const f of files) {
    const buf = readFileSync(f);
    for (const w of wanted) if (buf.includes(Buffer.from(w))) found++;
  }
  must(found === 0, `found: ${found}`);
  return `files searched: ${files.length}; test investors' names, account numbers and people's email addresses found: ${found}`;
});

step("an investor's sign-in at the onboarding login step and their own part", async () => {
  const body = { workspace: S.ws, sendEmail: false, portalUrl: `${base}/`, firm: { name: FIRM, supportEmail: 'ir@harborridge.example' }, investor: { id: 'inv-1', contact: NAMES[0], title: NAMES[0], type: 'individual', email: 'marisol.quenby@investor.example' }, offering: null, invitation: { cents: 0 } };
  const made = await call('POST', '/v1/invitations', { body, cookie: S.ownerCookie });
  ok2xx(made, 'the invitation');
  S.inviteToken = made.body.token;
  must(S.inviteToken, 'no invitation token');
  const login = await call('POST', '/v1/invite/login', { body: { password: letters(16) }, headers: { 'X-Invite-Token': S.inviteToken } });
  ok2xx(login, 'the login step');
  const part = await call('GET', '/v1/workspace', { cookie: login.cookie });
  ok2xx(part, "the investor's part");
  const ids = part.body.ws.investors.map((i) => i.id);
  const others = ids.filter((id) => id !== 'inv-1').length + (JSON.stringify(part.body.ws).includes(NAMES[1]) ? 1 : 0);
  must(ids.length === 1 && ids[0] === 'inv-1' && others === 0, `the part holds ${ids.length} investors, others: ${others}`);
  return `invitation made; login step created the investor's sign-in (${login.status}, stage ${login.body.stage}); their part: their own record; other investors in it: ${others}`;
});

step('reset requested, the mail stand-in received it, new password set with a code', async () => {
  const from = relay.messages.length;
  const rq = await call('POST', '/v1/auth/reset/request', { body: { email: OWNER } });
  ok2xx(rq, 'reset request');
  const unknown = await call('POST', '/v1/auth/reset/request', { body: { email: 'nobody@harborridge.example' } });
  const same = JSON.stringify(unknown.body) === JSON.stringify(rq.body);
  const token = await linkToken(from, 'reset', OWNER);
  must(token, 'the reset email did not reach the stand-in');
  const ck = await call('POST', '/v1/auth/reset/check', { body: { token } });
  ok2xx(ck, 'reset check');
  const next = letters(16);
  const cf = await call('POST', '/v1/auth/reset/confirm', { body: { token, password: next, code: await nextCode(S.ownerKey) } });
  ok2xx(cf, 'reset confirm');
  const oldPw = await call('POST', '/v1/auth/signin', { body: { email: OWNER, password: S.ownerPassword } });
  const newPw = await call('POST', '/v1/auth/signin', { body: { email: OWNER, password: next } });
  ok2xx(newPw, 'sign-in with the new password');
  const oldSession = await call('GET', '/v1/auth/me', { cookie: S.ownerCookie });
  must(oldPw.status === 401 && newPw.body.stage === 'code' && oldSession.status === 401, `old password ${oldPw.status}, new stage ${newPw.body.stage}, old session ${oldSession.status}`);
  S.ownerPassword = next;
  return `same answer for an unknown address: ${same ? 'yes' : 'no'}; the reset email reached the stand-in; the link asked for two-step (${ck.body.twoStep ? 'yes' : 'no'}); new password set with a code; old password refused (401); the new one asks for the code; the earlier session ended (401)`;
});

step('DATA_KEY rotated with the re-seal tool', async () => {
  await stop();
  const r = spawnSync(process.execPath, [join(ROOT, 'server/tools/reseal.mjs'), '--store', storeFile], { env: Object.assign({}, process.env, { DATA_KEY: keys.dataNext, DATA_KEY_PREVIOUS: keys.data }), encoding: 'utf8' });
  const out = (r.stdout || '').trim().split('\n').filter(Boolean);
  must(r.status === 0 && out.some((l) => /^Done\./.test(l)), `re-seal exit ${r.status}: ${(r.stderr || out.join(' ')).slice(0, 200)}`);
  return out.filter((l) => /^resealed /.test(l)).map((l) => l.replace(/^resealed /, '')).join('; ');
});

step('backup created and verified', async () => {
  S.backupDir = join(WORK, 'backups');
  mkdirSync(S.backupDir);
  const env = Object.assign({}, process.env, { BACKUP_KEY: keys.backup, DATA_KEY: keys.dataNext });
  const c = spawnSync(process.execPath, [join(ROOT, 'server/tools/backup.mjs'), 'create', '--out', S.backupDir, '--store', storeFile], { env, encoding: 'utf8' });
  must(c.status === 0, `create exit ${c.status}: ${(c.stderr || '').slice(0, 200)}`);
  const made = readdirSync(S.backupDir).filter((n) => !n.startsWith('.'));
  must(made.length === 1, `archives: ${made.length}`);
  S.archive = join(S.backupDir, made[0]);
  const v = spawnSync(process.execPath, [join(ROOT, 'server/tools/backup.mjs'), 'verify', S.archive], { env, encoding: 'utf8' });
  must(v.status === 0, `verify exit ${v.status}: ${(v.stderr || '').slice(0, 200)}`);
  const said = (v.stdout || '').trim().split('\n').filter(Boolean).pop() || '';
  return `one archive created; verify: ${said.slice(0, 160)}`;
});

step('the test store wiped', async () => {
  rmSync(storeDir, { recursive: true, force: true });
  must(!existsSync(storeFile) && !existsSync(`${storeFile}.blobs`), 'the store is still there');
  return 'store file and blob folder deleted';
});

step('restored into an empty folder', async () => {
  S.restored = join(WORK, 'restored');
  mkdirSync(S.restored);
  const r = spawnSync(process.execPath, [join(ROOT, 'server/tools/backup.mjs'), 'restore', S.archive, '--to', S.restored], { env: Object.assign({}, process.env, { BACKUP_KEY: keys.backup }), encoding: 'utf8' });
  must(r.status === 0 && existsSync(join(S.restored, 'store.json')), `restore exit ${r.status}: ${(r.stderr || '').slice(0, 200)}`);
  const blobs = existsSync(join(S.restored, 'store.json.blobs')) ? readdirSync(join(S.restored, 'store.json.blobs')).length : 0;
  return `store.json and ${blobs} blob(s) restored`;
});

step('a server on the restored store opens the sealed invitation and the workspace', async () => {
  srv = await start(join(S.restored, 'store.json'), keys.dataNext);
  const iv = await call('GET', '/v1/invite', { headers: { 'X-Invite-Token': S.inviteToken } });
  const invitation = iv.status === 200 && JSON.stringify(iv.body).includes(NAMES[0]);
  const w = srv.workspaces.get(S.ws);
  const workspace = !!(w && w.ws && w.ws.investors && w.ws.investors.length === 2 && w.ws.investors[0].payment.bank.account === ACCOUNT_NEW);
  const si = await call('POST', '/v1/auth/signin', { body: { email: OWNER, password: S.ownerPassword } });
  must(invitation && workspace && si.status === 200, `invitation ${invitation} (${iv.status}), workspace ${workspace}, sign-in ${si.status}`);
  return `sealed invitation opened: yes; workspace opened: yes (2 investors, the changed bank account); the Owner's password signs in (stage ${si.body.stage})`;
});

step('the change log verified', async () => {
  const v = srv.audit.verify(S.ws);
  must(v && v.ok === true && v.count > 0, `verify: ${JSON.stringify(v)}`);
  return `ok: ${v.ok}; entries: ${v.count}`;
});

/* ---------- run ---------- */
let failed = null;
try {
  relay = await fakeSmtp({});
  srv = await start(storeFile, keys.data);
  say(`Local server run (plan 15-11), ${new Date().toISOString().slice(0, 10)}: server/index.mjs in-process with SERVE_PORTAL=1, a fresh temporary store, the SMTP stand-in.`);
  for (let i = 0; i < STEPS.length; i++) {
    const n = i + 1;
    try {
      if (n === FAIL_AT) throw new Error('stand-in failure forced by --fail-at');
      const got = await STEPS[i].fn();
      say(`${String(n).padStart(2)}. ${STEPS[i].name}: PASS - ${got}`);
    } catch (e) {
      failed = { n, name: STEPS[i].name, why: String((e && e.message) || e).split('\n')[0].slice(0, 300) };
      say(`${String(n).padStart(2)}. ${STEPS[i].name}: FAIL - ${failed.why}`);
      break;
    }
  }
} catch (e) {
  failed = failed || { n: 0, name: 'start', why: String((e && e.message) || e).split('\n')[0] };
} finally {
  await stop().catch(() => {});
  if (relay) await relay.close().catch(() => {});
  rmSync(WORK, { recursive: true, force: true }); // the temporary store, the archive and the restored copy
}
say(failed ? `SERVER RUN: FAILED at step ${failed.n} of ${STEPS.length} (${failed.name}): ${failed.why}` : `SERVER RUN: ${STEPS.length} of ${STEPS.length} steps passed`);
writeFileSync(join(OUT, 'transcript.txt'), lines.join('\n') + '\n');
process.exit(failed ? 1 : 0);
