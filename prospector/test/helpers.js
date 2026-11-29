// Test doubles: in-memory DB, a fake SMTP server (mailbox checks + message receipt) and a fake web.
process.env.PROSPECTOR_DB = ':memory:';
process.env.PROSPECTOR_QUIET = '1';
process.env.PROSPECTOR_HTTP_GAP_MS = '0';
process.env.CLAUDE_USE_LOGIN = '0';
process.env.PUBLIC_URL = process.env.PUBLIC_URL || 'https://prospector.example.com';
import net from 'node:net';

// SMTP server: accepts RCPT for `mailboxes` (or everything if catchAll), records DATA.
export function fakeSmtp({ mailboxes = [], catchAll = false } = {}) {
  const messages = []; const rcptChecks = [];
  const server = net.createServer((sock) => {
    let mode = 'cmd'; let data = ''; let cur = { to: [] }; let buf = '';
    const say = (s) => sock.write(s + '\r\n');
    say('220 fake.smtp ESMTP');
    sock.on('data', (chunk) => {
      buf += chunk.toString();
      let i;
      while ((i = buf.indexOf('\r\n')) >= 0) {
        const line = buf.slice(0, i); buf = buf.slice(i + 2);
        if (mode === 'data') {
          if (line === '.') { messages.push({ ...cur, data }); mode = 'cmd'; data = ''; cur = { to: [] }; say('250 OK queued'); }
          else data += (line.startsWith('..') ? line.slice(1) : line) + '\r\n';
          continue;
        }
        const cmd = line.slice(0, 4).toUpperCase();
        if (cmd === 'EHLO' || cmd === 'HELO') { sock.write('250-fake.smtp\r\n250-AUTH PLAIN LOGIN\r\n250 8BITMIME\r\n'); }
        else if (cmd === 'AUTH') say('235 Authentication successful');
        else if (cmd === 'MAIL') { cur.from = line.match(/<([^>]*)>/)?.[1]; say('250 OK'); }
        else if (cmd === 'RCPT') {
          const to = (line.match(/<([^>]*)>/)?.[1] || '').toLowerCase();
          rcptChecks.push(to);
          if (catchAll || mailboxes.includes(to)) { cur.to.push(to); say('250 OK'); } else say('550 5.1.1 No such user');
        } else if (cmd === 'DATA') { mode = 'data'; say('354 End data with <CR><LF>.<CR><LF>'); }
        else if (cmd === 'RSET') { cur = { to: [] }; say('250 OK'); }
        else if (cmd === 'QUIT') { say('221 Bye'); sock.end(); }
        else say('250 OK');
      }
    });
    sock.on('error', () => {});
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({ port: server.address().port, messages, rcptChecks, close: () => server.close() })));
}

// Replace global fetch with a router of fake pages: { 'https://acme.com/': '<html>…', ... }
export function fakeWeb(pages) {
  const real = globalThis.fetch;
  const hits = [];
  globalThis.fetch = async (url, opts = {}) => {
    if (/^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(String(url))) return real(url, opts);
    const u = String(url).replace(/\/$/, '') || String(url);
    hits.push(String(url));
    let key = Object.keys(pages).find((k) => k.replace(/\/$/, '') === u);
    if (key === undefined) key = Object.keys(pages).filter((k) => k.endsWith('*') && String(url).startsWith(k.slice(0, -1))).sort((a, b) => b.length - a.length)[0];
    if (key === undefined) {
      const host = new URL(url).host;
      if (!Object.keys(pages).some((k) => new URL(k).host === host)) { const e = new TypeError('fetch failed'); e.cause = { code: 'ENOTFOUND' }; throw e; }
      return new Response('not found', { status: 404 });
    }
    const body = typeof pages[key] === 'function' ? pages[key](opts, decodeURIComponent(String(url))) : pages[key];
    return new Response(body, { status: 200, headers: { 'content-type': 'text/html' } });
  };
  // Response.url is empty for constructed responses; that's fine (fetchText falls back to the request URL).
  return { hits, restore: () => { globalThis.fetch = real; } };
}
