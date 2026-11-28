#!/usr/bin/env node
// prospector all            supervisor: the three desk engines + the UI, each its own process, restarted if they exit
// prospector ui             web UI only
// prospector desk <id>      one desk engine (alt_finance | hnw | ib)
// prospector run-source <id>  run one source once and exit
// prospector verify <email>   check an address
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { open, get } from './db.js';
import { seed } from './seed.js';
import { DESK_IDS, DATA_DIR } from './config.js';

const [cmd, arg] = process.argv.slice(2);
open(); seed();

if (cmd === 'ui') {
  (await import('./server.js')).startServer();
} else if (cmd === 'desk') {
  if (!DESK_IDS.includes(arg)) { console.error(`desk must be one of ${DESK_IDS.join(', ')}`); process.exit(1); }
  await (await import('./desk.js')).runDesk(arg);
} else if (cmd === 'run-source') {
  const s = get('SELECT * FROM sources WHERE id = ?', Number(arg));
  if (!s) { console.error('No such source'); process.exit(1); }
  console.log(await (await import('./sources/index.js')).runSource(s));
} else if (cmd === 'verify') {
  console.log(await (await import('./verify.js')).verifyEmail(arg, { useCache: false }));
} else if (cmd === 'all' || !cmd) {
  const self = fileURLToPath(import.meta.url);
  const procs = new Map();
  const start = (name, args) => {
    const child = spawn(process.execPath, ['--no-warnings', self, ...args], { stdio: 'inherit', env: process.env });
    procs.set(name, { child, args, started: Date.now() });
    child.on('exit', (code) => {
      const p = procs.get(name);
      if (p?.stopping) return start(name, args);
      const quick = Date.now() - (p?.started || 0) < 10000;
      console.log(`[supervisor] ${name} exited (${code}); restarting${quick ? ' in 10s' : ''}`);
      setTimeout(() => start(name, args), quick ? 10000 : 1000);
    });
  };
  const restart = (name) => { const p = procs.get(name); if (p) { p.stopping = true; p.child.kill('SIGTERM'); } };
  start('ui', ['ui']);
  for (const d of DESK_IDS) start(d, ['desk', d]);
  // Restart requests from the Claude panel (after code changes).
  setInterval(() => {
    for (const what of ['desks', 'all']) {
      const f = path.join(DATA_DIR, `restart-${what}.flag`);
      if (fs.existsSync(f)) {
        fs.unlinkSync(f);
        console.log(`[supervisor] restarting ${what}`);
        for (const d of DESK_IDS) restart(d);
        if (what === 'all') fs.writeFileSync(path.join(DATA_DIR, 'restart-ui.flag'), '1');
      }
    }
  }, 3000);
  const stopAll = () => { for (const p of procs.values()) { p.child.removeAllListeners('exit'); p.child.kill('SIGTERM'); } process.exit(0); };
  process.on('SIGTERM', stopAll); process.on('SIGINT', stopAll);
} else {
  console.log('Usage: node src/cli.js [all | ui | desk <alt_finance|hnw|ib> | run-source <id> | verify <email>]');
}
