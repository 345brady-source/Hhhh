// Web UI + JSON API + public unsubscribe endpoint + Claude chat stream.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import * as api from './api.js';
import { suppress, setting, setSetting, log, get, run } from './db.js';
import { readUnsubToken } from './mailer.js';
import { ROOT, PORT, HOST, DATA_DIR } from './config.js';

const PUBLIC = path.join(ROOT, 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml' };
let activeChats = 0;

// ---------- auth (single operator) ----------
function sessionSecret() {
  let s = setting('session_secret', '');
  if (!s) { s = crypto.randomBytes(32).toString('hex'); setSetting('session_secret', s); }
  return s;
}
const password = () => process.env.UI_PASSWORD || '';
const sign = (v) => crypto.createHmac('sha256', sessionSecret()).update(v).digest('base64url');
function authed(req) {
  if (!password()) return true; // no password set: only reachable on localhost (see config)
  const c = Object.fromEntries((req.headers.cookie || '').split(';').map((x) => x.trim().split('=')));
  const [exp, sig] = String(c.ps || '').split('.');
  return exp && sig && Number(exp) > Date.now() && sign(exp) === sig;
}

const send = (res, status, body, type = 'application/json') => {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(type === 'application/json' ? JSON.stringify(body) : body);
};
async function readBody(req, limit = 50 * 1024 * 1024) {
  const chunks = []; let size = 0;
  for await (const c of req) { size += c.length; if (size > limit) throw new Error('body too large'); chunks.push(c); }
  return Buffer.concat(chunks);
}
const jsonBody = async (req) => { const b = await readBody(req); return b.length ? JSON.parse(b.toString()) : {}; };

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const page = (title, body) => `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><body style="font:16px/1.5 system-ui,sans-serif;max-width:520px;margin:12vh auto;padding:0 20px;color:#222">${body}</body>`;

// ---------- routes ----------
const routes = [];
const route = (method, pattern, fn) => routes.push({ method, re: new RegExp('^' + pattern.replace(/:(\w+)/g, '(?<$1>[^/]+)') + '$'), fn });

route('GET', '/api/overview', () => api.overview());
route('GET', '/api/desks', () => api.listDesks());
route('PUT', '/api/desks/:id', async (req, p) => api.updateDesk(p.id, await jsonBody(req)));
route('GET', '/api/inboxes', (req, p, q) => api.listInboxes(q.get('desk')));
route('POST', '/api/inboxes', async (req) => api.addInbox(await jsonBody(req)));
route('PUT', '/api/inboxes/:id', async (req, p) => api.updateInbox(Number(p.id), await jsonBody(req)));
route('DELETE', '/api/inboxes/:id', (req, p) => api.deleteInbox(Number(p.id)));
route('POST', '/api/inboxes/:id/test', async (req, p) => api.testInboxById(Number(p.id), (await jsonBody(req)).send_to));
route('GET', '/api/source-types', () => api.sourceTypes());
route('GET', '/api/ucc-coverage', () => api.uccCoverageView());
route('GET', '/api/sources', (req, p, q) => api.listSources(q.get('desk')));
route('POST', '/api/sources', async (req) => api.addSource(await jsonBody(req)));
route('PUT', '/api/sources/:id', async (req, p) => api.updateSource(Number(p.id), await jsonBody(req)));
route('DELETE', '/api/sources/:id', (req, p) => api.deleteSource(Number(p.id)));
route('POST', '/api/sources/:id/run', (req, p) => api.runSourceNow(Number(p.id)));
route('POST', '/api/sources/:id/upload', async (req, p, q) => api.saveUpload(Number(p.id), q.get('name'), await readBody(req)));
route('GET', '/api/campaigns', (req, p, q) => api.listCampaigns(q.get('desk')));
route('POST', '/api/campaigns', async (req) => api.addCampaign(await jsonBody(req)));
route('PUT', '/api/campaigns/:id', async (req, p) => api.updateCampaign(Number(p.id), await jsonBody(req)));
route('DELETE', '/api/campaigns/:id', (req, p) => api.deleteCampaign(Number(p.id)));
route('POST', '/api/templates', async (req) => api.upsertTemplate(await jsonBody(req)));
route('PUT', '/api/templates/:id', async (req, p) => api.upsertTemplate({ ...(await jsonBody(req)), id: Number(p.id) }));
route('DELETE', '/api/templates/:id', (req, p) => api.deleteTemplate(Number(p.id)));
route('GET', '/api/templates/:id/preview', (req, p, q) => api.previewTemplate(Number(p.id), q.get('lead') ? Number(q.get('lead')) : undefined));
route('GET', '/api/leads', (req, p, q) => api.listLeads(Object.fromEntries(q)));
route('GET', '/api/leads/:id', (req, p) => api.leadDetail(Number(p.id)));
route('POST', '/api/leads/:id/:action', async (req, p) => api.leadAction(Number(p.id), p.action, await jsonBody(req)));
route('GET', '/api/warm', (req, p, q) => api.warmLeads(q.get('desk')));
route('GET', '/api/messages', (req, p, q) => api.listMessages(Object.fromEntries(q)));
route('GET', '/api/queue', (req, p, q) => api.queue(q.get('desk')));
route('GET', '/api/suppressions', () => api.listSuppressions());
route('POST', '/api/suppressions', async (req) => { const b = await jsonBody(req); return api.addSuppression(b.email, b.reason); });
route('DELETE', '/api/suppressions/:email', (req, p) => api.removeSuppression(decodeURIComponent(p.email)));
route('GET', '/api/settings', () => api.getSettings());
route('PUT', '/api/settings', async (req) => api.updateSettings(await jsonBody(req)));
route('POST', '/api/verify', async (req) => api.checkEmail((await jsonBody(req)).email));
route('GET', '/api/events', (req, p, q) => api.events(Object.fromEntries(q)));
route('GET', '/api/claude/conversations', async () => (await import('./claude.js')).conversations());
route('GET', '/api/claude/conversations/:id', async (req, p) => (await import('./claude.js')).conversation(Number(p.id)));

async function claudeStream(req, res) {
  const { conversation_id, message } = await jsonBody(req);
  res.writeHead(200, { 'Content-Type': 'application/x-ndjson', 'Cache-Control': 'no-store' });
  const emit = (e) => res.write(JSON.stringify(e) + '\n');
  activeChats++;
  try {
    const { chat } = await import('./claude.js');
    await chat(conversation_id, String(message || '').slice(0, 20000), emit);
  } catch (e) {
    emit({ type: 'error', error: e.message });
  } finally {
    activeChats--;
    res.end();
    // A UI restart requested by Claude waits until its reply has finished streaming.
    const flag = path.join(DATA_DIR, 'restart-ui.flag');
    if (!activeChats && fs.existsSync(flag)) { fs.unlinkSync(flag); setTimeout(() => process.exit(0), 300); }
  }
}

// One-click unsubscribe (RFC 8058 POST) and the link in the email footer (GET shows a confirm button).
async function unsubscribe(req, res, token) {
  const email = readUnsubToken(token);
  if (!email) return send(res, 400, page('Link not valid', '<p>This unsubscribe link is not valid.</p>'), 'text/html; charset=utf-8');
  if (req.method === 'POST') {
    suppress(email, 'unsubscribed (link)', 'web');
    run("UPDATE enrollments SET status = 'stopped', stop_reason = 'unsubscribed' WHERE email = ? AND status = 'active'", email);
    run("UPDATE leads SET status = 'unsubscribed' WHERE contact_email = ? AND status NOT IN ('warm')", email);
    log(null, 'unsubscribe', `${email} unsubscribed via link`);
    return send(res, 200, page('Unsubscribed', `<h2>You're unsubscribed</h2><p>${esc(email)} won't receive any more emails from us.</p>`), 'text/html; charset=utf-8');
  }
  send(res, 200, page('Unsubscribe', `<h2>Unsubscribe</h2><p>Stop all emails to <b>${esc(email)}</b>?</p><form method="post"><button style="font:inherit;padding:10px 18px;border-radius:8px;border:1px solid #888;background:#222;color:#fff;cursor:pointer">Unsubscribe</button></form>`), 'text/html; charset=utf-8');
}

function login(req, res, body) {
  const pw = new URLSearchParams(body).get('password') || '';
  const a = Buffer.from(pw), b = Buffer.from(password());
  if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
    const exp = String(Date.now() + 30 * 86400000);
    res.writeHead(302, { 'Set-Cookie': `ps=${exp}.${sign(exp)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=2592000${process.env.PUBLIC_URL?.startsWith('https') ? '; Secure' : ''}`, Location: '/' });
    return res.end();
  }
  send(res, 401, loginPage('Wrong password'), 'text/html; charset=utf-8');
}
const loginPage = (err = '') => page('Prospector', `<h2>Prospector</h2>${err ? `<p style="color:#b00">${err}</p>` : ''}<form method="post" action="/login"><input type="password" name="password" placeholder="Password" autofocus style="font:inherit;padding:10px;width:100%;box-sizing:border-box;border:1px solid #aaa;border-radius:8px"><button style="margin-top:12px;font:inherit;padding:10px 18px;border-radius:8px;border:0;background:#222;color:#fff">Sign in</button></form>`);

export function createServer() {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x');
    try {
      const u = url.pathname.match(/^\/u\/([\w.-]+)$/);
      if (u) return await unsubscribe(req, res, u[1]);
      if (url.pathname === '/health') return send(res, 200, { ok: true });
      if (url.pathname === '/login' && req.method === 'POST') return login(req, res, (await readBody(req, 10000)).toString());
      if (!authed(req)) return url.pathname.startsWith('/api/') ? send(res, 401, { error: 'sign in' }) : send(res, 200, loginPage(), 'text/html; charset=utf-8');

      if (url.pathname === '/api/claude/chat' && req.method === 'POST') return await claudeStream(req, res);
      if (url.pathname.startsWith('/api/')) {
        for (const r of routes) {
          const m = r.method === req.method && url.pathname.match(r.re);
          if (m) return send(res, 200, await r.fn(req, m.groups || {}, url.searchParams));
        }
        return send(res, 404, { error: 'not found' });
      }
      // static UI
      const file = path.join(PUBLIC, url.pathname === '/' ? 'index.html' : path.normalize(url.pathname).replace(/^(\.\.[/\\])+/, ''));
      if (file.startsWith(PUBLIC) && fs.existsSync(file) && fs.statSync(file).isFile()) return send(res, 200, fs.readFileSync(file), TYPES[path.extname(file)] || 'application/octet-stream');
      send(res, 200, fs.readFileSync(path.join(PUBLIC, 'index.html')), TYPES['.html']);
    } catch (e) {
      if (!res.headersSent) send(res, 400, { error: e.message });
      else res.end();
    }
  });
}

export function startServer() {
  const host = password() ? (process.env.HOST || '0.0.0.0') : HOST;
  const s = createServer();
  s.listen(PORT, host, () => console.log(`Prospector UI on http://${host}:${PORT}${password() ? '' : ' (no UI_PASSWORD set: localhost only)'}`));
  return s;
}
