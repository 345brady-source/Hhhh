// Paths and environment. Everything else is configured in the UI and stored in the database.
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DATA_DIR = process.env.PROSPECTOR_DATA || path.join(ROOT, 'data');

// Load prospector/.env (KEY=value lines) without a dependency.
const envFile = path.join(ROOT, '.env');
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

export const PORT = Number(process.env.PORT || 8080);
export const HOST = process.env.HOST || '127.0.0.1';
// Public base URL used in unsubscribe links (must be reachable by recipients).
export const PUBLIC_URL = (process.env.PUBLIC_URL || `http://localhost:${PORT}`).replace(/\/$/, '');

export const DESK_IDS = ['alt_finance', 'hnw', 'ib'];
