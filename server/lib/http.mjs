// Small HTTP helpers: raw bodies (webhook signatures are computed over the exact bytes), JSON replies and CORS.

/** Bytes past the limit that are read and dropped so the 413 reply reaches the client; beyond this the connection is cut. */
const DRAIN_BYTES = 64 * 1024 * 1024;

/** The request body exactly as received; 413 when it is larger than limit. */
export function readRaw(req, limit = 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const tooLarge = () => Object.assign(new Error('Request body too large'), { status: 413 });
    const declared = Number(req.headers['content-length']);
    if (Number.isFinite(declared) && declared > limit + DRAIN_BYTES) {
      reject(tooLarge());
      req.destroy();
      return;
    }
    const chunks = [];
    let size = 0;
    let over = Number.isFinite(declared) && declared > limit;
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) over = true;
      if (over) {
        chunks.length = 0;
        if (size > limit + DRAIN_BYTES) {
          reject(tooLarge());
          req.destroy();
        }
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => (over ? reject(tooLarge()) : resolve(Buffer.concat(chunks))));
    req.on('error', reject);
  });
}

export function parseJson(raw) {
  if (!raw || !raw.length) return {};
  try {
    return JSON.parse(raw.toString('utf8'));
  } catch {
    throw Object.assign(new Error('Body is not valid JSON'), { status: 400 });
  }
}

/** Headers every answer carries (W-07), unless the caller set its own value. */
export const SECURITY_HEADERS = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Cross-Origin-Resource-Policy': 'same-site' };
/** The policy of a JSON or plain-text answer: nothing in it may run or be framed. */
export const DATA_POLICY = "default-src 'none'; frame-ancestors 'none'";

/** Merge header objects with names compared case-insensitively; a later object wins. */
function mergeHeaders(...objs) {
  const out = {};
  const names = {};
  for (const o of objs) for (const [k, v] of Object.entries(o || {})) {
    const low = k.toLowerCase();
    if (names[low] && names[low] !== k) delete out[names[low]];
    names[low] = k;
    out[k] = v;
  }
  return out;
}

export function send(res, status, body, headers = {}) {
  const data = typeof body === 'string' ? body : JSON.stringify(body);
  const h = mergeHeaders({ 'Content-Type': typeof body === 'string' ? 'text/plain; charset=utf-8' : 'application/json', 'Cache-Control': 'no-store' }, SECURITY_HEADERS, headers);
  const get = (name) => Object.keys(h).find((k) => k.toLowerCase() === name);
  if (/^(application\/json|text\/plain)\b/i.test(String(h[get('content-type')] || '')) && !get('content-security-policy')) h['Content-Security-Policy'] = DATA_POLICY;
  res.writeHead(status, h);
  res.end(data);
}

/**
 * CORS (W-04): no Origin → true. An Origin listed in `allowed` (exact; '*' is ignored), or equal to ownOrigin when nothing
 * is listed, is reflected with Vary: Origin. Never '*', never Access-Control-Allow-Credentials (the cookie is first-party
 * only). Anything else → false (the caller answers 403).
 */
export function cors(req, res, allowed, ownOrigin) {
  const origin = req.headers.origin;
  if (!origin) return true;
  const list = String(allowed || '').split(',').map((s) => s.trim()).filter((s) => s && s !== '*');
  const ok = list.length ? list.includes(origin) : !!ownOrigin && origin === ownOrigin;
  if (ok) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Invite-Token, X-Doc-Token');
    res.setHeader('Access-Control-Max-Age', '600');
    // A letter's file name: the console reads it from another origin.
    res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition');
  }
  return ok;
}

/** Lower-cased header lookup that tolerates arrays. */
export function header(headers, name) {
  const v = headers[String(name).toLowerCase()];
  return Array.isArray(v) ? v[0] : v;
}
