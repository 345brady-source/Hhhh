// Polite HTTP: per-host spacing, timeouts, an honest User-Agent and robots.txt for website crawling.
import { setting } from './db.js';

const lastHit = new Map(); // host -> timestamp of last request
const robotsCache = new Map(); // origin -> { rules, fetchedAt }

const DEFAULT_GAP_MS = Number(process.env.PROSPECTOR_HTTP_GAP_MS || 1500);
// Hosts with their own published limits.
const HOST_GAP_MS = { 'efts.sec.gov': 150, 'www.sec.gov': 150, 'data.sec.gov': 150 };

export function userAgent() {
  return setting('crawler_user_agent', 'ProspectorBot/1.0 (+business contact research)');
}
export function secUserAgent() {
  // The SEC requires "Company Name contact@domain" in the User-Agent.
  return setting('sec_user_agent', '') || userAgent();
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitTurn(host, gap) {
  for (;;) {
    const last = lastHit.get(host) || 0;
    const wait = last + gap - Date.now();
    if (wait <= 0) break;
    await sleep(wait);
  }
  lastHit.set(host, Date.now());
}

export async function fetchText(url, { headers = {}, timeout = 15000, gap, method = 'GET', body, ua, maxBytes = 3_000_000, retries = 2 } = {}) {
  const u = new URL(url);
  await waitTurn(u.host, process.env.PROSPECTOR_HTTP_GAP_MS ? DEFAULT_GAP_MS : (gap ?? HOST_GAP_MS[u.host] ?? DEFAULT_GAP_MS));
  for (let attempt = 0; ; attempt++) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), timeout);
    try {
      const res = await fetch(url, {
        method, body, signal: ctrl.signal, redirect: 'follow',
        headers: { 'User-Agent': ua || userAgent(), 'Accept': 'text/html,application/xhtml+xml,application/json,application/xml;q=0.9,*/*;q=0.8', ...headers },
      });
      if ((res.status === 429 || res.status >= 500) && attempt < retries) {
        await sleep(2000 * (attempt + 1) ** 2);
        continue;
      }
      const reader = res.body?.getReader();
      let size = 0; const chunks = [];
      if (reader) {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          size += value.length;
          if (size > maxBytes) { ctrl.abort(); break; }
          chunks.push(value);
        }
      }
      const text = Buffer.concat(chunks).toString('utf8');
      return { ok: res.ok, status: res.status, url: res.url || url, text, headers: res.headers };
    } catch (e) {
      if (attempt < retries && e.name !== 'AbortError') { await sleep(1500 * (attempt + 1)); continue; }
      return { ok: false, status: 0, url, text: '', error: e.name === 'AbortError' ? 'timeout' : (e.cause?.code || e.message) };
    } finally {
      clearTimeout(t);
    }
  }
}

export async function fetchJson(url, opts = {}) {
  const r = await fetchText(url, { ...opts, headers: { Accept: 'application/json', ...(opts.headers || {}) } });
  if (!r.ok) throw new Error(`${r.status || r.error} from ${new URL(url).host}${r.text ? ': ' + r.text.slice(0, 200) : ''}`);
  try { return JSON.parse(r.text); } catch { throw new Error(`Invalid JSON from ${url}`); }
}

// ---- robots.txt (only for crawling prospects' websites) ----
export function parseRobots(text, agent = 'prospectorbot') {
  const groups = []; let cur = null;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, '').trim();
    const m = line.match(/^([a-z-]+)\s*:\s*(.*)$/i);
    if (!m) continue;
    const k = m[1].toLowerCase(), v = m[2].trim();
    if (k === 'user-agent') {
      if (!cur || cur.rules.length) { cur = { agents: [], rules: [] }; groups.push(cur); }
      cur.agents.push(v.toLowerCase());
    } else if ((k === 'disallow' || k === 'allow') && cur) {
      cur.rules.push({ allow: k === 'allow', path: v });
    }
  }
  const mine = groups.find((g) => g.agents.some((a) => a !== '*' && agent.includes(a)));
  const star = groups.find((g) => g.agents.includes('*'));
  return (mine || star || { rules: [] }).rules;
}

export function robotsAllows(rules, pathname) {
  let best = null;
  for (const r of rules) {
    if (!r.path) continue;
    const re = new RegExp('^' + r.path.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\\\$$/, '$'));
    if (re.test(pathname) && (!best || r.path.length > best.path.length || (r.path.length === best.path.length && r.allow))) best = r;
  }
  return !best || best.allow;
}

export async function allowedByRobots(url) {
  const u = new URL(url);
  let entry = robotsCache.get(u.origin);
  if (!entry || Date.now() - entry.fetchedAt > 86400000) {
    const r = await fetchText(u.origin + '/robots.txt', { timeout: 8000, retries: 0 });
    entry = { rules: r.ok ? parseRobots(r.text) : [], fetchedAt: Date.now() };
    robotsCache.set(u.origin, entry);
  }
  return robotsAllows(entry.rules, u.pathname);
}
