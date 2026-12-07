// gate: browser
// last "QR SETUP: PASS (parts run: 3)"
// Plan 15-19 (SE-02, SE-14): the QR code of the two-step set-up address, drawn in the page by the vendored encoder
// (assets/vendor/qr/qr.js, the inspected file of qrcode-generator 2.0.4 with one header line, pinned by SHA-256 here).
// The matrix is read back from what the page drew: the drawn SVG is painted into a canvas in the page and each module's
// centre is sampled; it must equal the matrix the same vendored file gives in Node (type number automatic, level M) for
// the address the server returned (served) or the demo store made (preview). Passwords and codes are made here; nothing
// typed is printed.
// Parts:
//   matrix   served portal (lib15.js) at 1280 x 800: a new Owner signs in; the set-up screen shows the QR code next to the
//            typed key with 'Scan this code with your authenticator app, or type the key.'; the drawn matrix equals the
//            Node matrix of the otpauth address POST /v1/auth/two-step/start returned; quiet zone of 4 modules or more;
//            the encoder came from the shipped path by a script element; no library name on screen; no outside request
//   phone    390 x 844 with touch (WebKit where installed, else Chromium with the iPhone profile and one NOTE line): the
//            typed key first and no QR drawn; 'Show a QR code instead' draws it below the key, the same matrix; the way
//            out (Sign out) on screen, no sideways scroll, the submit button reachable
//   preview  diy.html in the sandboxed frame with every connection refused: the demo set-up shows the QR code of the
//            demo store's address (issuer the firm, label the Owner's email, the key on screen); no request, no refusal
//   NODE_PATH=$(npm root -g) node qr-setup.js [--part matrix,phone,preview]
// The last line is "QR SETUP: PASS (parts run: N)" or "QR SETUP: FAIL (parts run: N) - <failed parts>".
process.env.GATE_FRESH = '1'; // every part runs each time
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const Lib = require('../../06-onboarding-forms-w-9-and-w-8-collected-in-the-investor-onboa/checks/lib.js');
const { servedPortal, letters, ROOT } = require('./lib15.js');

const totp = require(path.join(ROOT, 'assets/js/totp.js'));

const FIRM = 'Harbor Ridge Capital';
const OWNER = 'pat@harborridge.example';
const SCAN = 'Scan this code with your authenticator app, or type the key.';
const SHOW = 'Show a QR code instead';
const QR_FILE = path.join(ROOT, 'assets/vendor/qr/qr.js');
// SHA-256 of package/dist/qrcode.js in qrcode-generator 2.0.4 (registry integrity compared, 15-19 Task 1).
const INSPECTED = '79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c';
// No library, vendor or author name may reach the screen (SE-14).
const NAMES = /qrcode|qr-?code-generator|kazuhiko|arase|d-project|denso/i;
const OUT = path.join(Lib.OUT, 'qr-setup');
fs.mkdirSync(OUT, { recursive: true });
Lib.describeShots([[/\.png$/, 'The two-step set-up screen with its QR code (the file name names the screen).']]);

async function until(page, fn, arg, ms) {
  try {
    await page.waitForFunction(fn, arg, { timeout: ms || 15000 });
    return true;
  } catch (e) {
    return false;
  }
}
const viewText = (page) => page.evaluate(() => ((document.getElementById('view') || document.body).innerText || '').replace(/\s+/g, ' ').trim());
const shot = async (page, name) => {
  try {
    await page.screenshot({ path: path.join(Lib.OWNER_SHOTS || OUT, `qr-${name}.png`), fullPage: true });
  } catch (e) {
    /* a picture for the owner only */
  }
};
const signinShown = (page) => until(page, () => !!document.querySelector('form[data-form=signin] #sg-email'));
async function signIn(page, email, password) {
  await page.fill('#sg-email', email);
  await page.fill('#sg-password', password);
  await page.click('form[data-form=signin] button[type=submit]');
}

/** The vendored encoder: present, its body (below the one header line) the inspected file byte for byte. */
function encoder(check) {
  if (!fs.existsSync(QR_FILE)) {
    check('the vendored encoder assets/vendor/qr/qr.js exists', false, 'missing');
    return null;
  }
  const text = fs.readFileSync(QR_FILE);
  const nl = text.indexOf(10);
  const head = text.slice(0, nl).toString('utf8');
  const body = text.slice(nl + 1);
  const sha = crypto.createHash('sha256').update(body).digest('hex');
  check('qr.js is one header comment line naming SOURCE.txt, then the inspected file byte for byte', /^\/\/.*SOURCE\.txt/.test(head) && sha === INSPECTED, { head, sha });
  delete require.cache[require.resolve(QR_FILE)];
  return require(QR_FILE);
}
/** The matrix the vendored encoder gives in Node for an address: rows of '1' (dark) and '0'. */
function nodeMatrix(qrcode, text) {
  const q = qrcode(0, 'M');
  q.addData(text);
  q.make();
  const n = q.getModuleCount();
  const rows = [];
  for (let r = 0; r < n; r++) {
    let s = '';
    for (let c = 0; c < n; c++) s += q.isDark(r, c) ? '1' : '0';
    rows.push(s);
  }
  return rows;
}
/**
 * The matrix read back from the QR code the page drew: the SVG inside #sg-qr painted into a canvas at 10 px per viewBox
 * unit, the dark area's bounds found, each module's centre sampled. { rows, quiet } or { error }.
 */
function drawnMatrix(page) {
  return page.evaluate(async () => {
    const box = document.getElementById('sg-qr');
    const svg = box && box.querySelector('svg');
    if (!svg) return { error: 'no svg in #sg-qr' };
    const vb = (svg.getAttribute('viewBox') || '').split(/[\s,]+/).map(Number);
    if (vb.length !== 4 || !(vb[2] > 0)) return { error: 'no viewBox' };
    const S = 10;
    const W = Math.round(vb[2] * S);
    const H = Math.round(vb[3] * S);
    const copy = svg.cloneNode(true);
    copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    copy.setAttribute('width', W);
    copy.setAttribute('height', H);
    const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(copy));
    const img = new Image();
    const ok = await new Promise((r) => {
      img.onload = () => r(true);
      img.onerror = () => r(false);
      img.src = url;
    });
    if (!ok) return { error: 'the svg did not paint' };
    const cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    const g = cv.getContext('2d');
    g.fillStyle = '#fff';
    g.fillRect(0, 0, W, H);
    g.drawImage(img, 0, 0, W, H);
    const px = g.getImageData(0, 0, W, H).data;
    const dark = (x, y) => {
      const i = (y * W + x) * 4;
      return 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2] < 128;
    };
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (dark(x, y)) {
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
    if (x1 < 0) return { error: 'nothing dark drawn' };
    const n = Math.round((x1 - x0 + 1) / S);
    const rows = [];
    for (let r = 0; r < n; r++) {
      let s = '';
      for (let c = 0; c < n; c++) s += dark(Math.floor(x0 + c * S + S / 2), Math.floor(y0 + r * S + S / 2)) ? '1' : '0';
      rows.push(s);
    }
    return { rows, quiet: Math.min(x0, y0, W - 1 - x1, H - 1 - y1) / S, square: Math.round((y1 - y0 + 1) / S) === n };
  });
}
function sameMatrix(check, label, drawn, want) {
  const ok = !drawn.error && drawn.square && drawn.rows.length === want.length && drawn.rows.every((r, i) => r === want[i]);
  const diff = drawn.error ? drawn.error : { size: [drawn.rows.length, want.length], differ: drawn.rows.reduce((a, r, i) => a + (r === want[i] ? 0 : 1), 0) };
  check(label, ok, diff);
  return ok;
}
/** The shipped encoder was loaded by a script element (no fetch of it). */
const scriptLoaded = (page) => page.evaluate(() => Array.from(document.scripts).some((s) => /\/assets\/vendor\/qr\/qr\.js$/.test(s.src)));

/* ---------- matrix: the served portal at a desk ---------- */
async function matrixPart({ check, S }) {
  const qrcode = encoder(check);
  const srv = await servedPortal();
  let A = null;
  try {
    const password = letters(16);
    await srv.signUp(FIRM, OWNER, password);
    A = await srv.open(S, null);
    const page = A.page;
    const starts = [];
    page.on('response', async (r) => {
      if (/\/v1\/auth\/two-step\/start$/.test(r.url()) && r.status() === 200) starts.push(await r.json().catch(() => null));
    });
    await page.goto(srv.base + '/#console');
    if (!(await signinShown(page))) return check('the sign-in page is shown', false, await viewText(page));
    await signIn(page, OWNER, password);
    const setup = await until(page, () => !!document.querySelector('#sg-key'));
    check('the right password leads to the set-up screen', setup, await viewText(page));
    if (!setup) return;
    const drawn = await until(page, () => !!document.querySelector('#sg-qr svg'), null, 10000);
    await shot(page, 'desk-setup');
    check('at 1280 x 800 the set-up screen draws the QR code without being asked', drawn, await viewText(page));
    const text = await viewText(page);
    check(`the screen says '${SCAN}' and keeps the typed key`, text.includes(SCAN) && /([A-Z2-7]{4} )+[A-Z2-7]{1,4}/.test(text), text.slice(0, 400));
    check(`at a desk there is no '${SHOW}' button`, !text.includes(SHOW));
    const geo = await page.evaluate(() => {
      const k = document.getElementById('sg-key').getBoundingClientRect();
      const q = document.querySelector('#sg-qr svg');
      const b = q ? q.getBoundingClientRect() : null;
      return b ? { gap: Math.max(b.top - k.bottom, k.top - b.bottom, b.left - k.right, k.left - b.right), w: b.width, h: b.height } : null;
    });
    check('the QR code is next to the typed key (within 120 px) and at least 120 px square', !!geo && geo.gap <= 120 && geo.w >= 120 && Math.abs(geo.w - geo.h) < 1, geo);
    const start = starts[starts.length - 1];
    check('the server returned the set-up address', !!(start && /^otpauth:\/\/totp\//.test(start.otpauth)), starts.length);
    const keyShown = (await page.evaluate(() => document.getElementById('sg-key').innerText)).replace(/\s+/g, '');
    check('the key on screen is the key the server returned', !!start && keyShown === String(start.key).replace(/\s+/g, ''));
    if (qrcode && start && drawn) {
      const got = await drawnMatrix(page);
      sameMatrix(check, 'the drawn matrix equals the vendored encoder’s matrix in Node for the server’s address', got, nodeMatrix(qrcode, start.otpauth));
      check('the code has a quiet zone of at least 4 modules', !got.error && got.quiet >= 4 - 0.05, got.quiet);
    }
    check('the encoder was loaded from the shipped path by a script element', await scriptLoaded(page));
    check('no library, vendor or author name on screen or in the drawn code', !NAMES.test(text) && !NAMES.test(await page.evaluate(() => (document.getElementById('sg-qr') || {}).outerHTML || '')));
    check('no page error', !A.errors.length, A.errors.slice(0, 5));
    check('no request left this machine', !A.net.external.length, A.net.external.slice(0, 5));
  } finally {
    if (A) await A.context.close().catch(() => {});
    await srv.close();
  }
}

/* ---------- phone ---------- */
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148' };
async function webkitBrowser() {
  try {
    const { webkit } = require('playwright');
    return await webkit.launch();
  } catch (e) {
    if (/Executable doesn't exist/.test(String((e && e.message) || e))) return null;
    throw e;
  }
}
async function phonePart({ check, S }) {
  const qrcode = encoder(check);
  const srv = await servedPortal();
  let wk = null;
  let ctx = null;
  try {
    wk = await webkitBrowser();
    if (!wk) console.log('NOTE WebKit not installed here: Chromium with the iPhone profile stands in; the owner’s iPhone check covers WebKit');
    const password = letters(16);
    await srv.signUp(FIRM, OWNER, password);
    ctx = await (wk || S.browser).newContext(PHONE);
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    const starts = [];
    page.on('response', async (r) => {
      if (/\/v1\/auth\/two-step\/start$/.test(r.url()) && r.status() === 200) starts.push(await r.json().catch(() => null));
    });
    await page.goto(srv.base + '/#console');
    if (!(await signinShown(page))) return check('phone: the sign-in page is shown', false);
    await page.locator('#sg-email').tap();
    await page.fill('#sg-email', OWNER);
    await page.locator('#sg-password').tap();
    await page.fill('#sg-password', password);
    await page.locator('form[data-form=signin] button[type=submit]').tap();
    const setup = await until(page, () => !!document.querySelector('#sg-key'));
    check('phone: the set-up screen is shown', setup);
    if (!setup) return;
    await page.waitForTimeout(800);
    const before = await page.evaluate((show) => {
      const k = document.getElementById('sg-key').getBoundingClientRect();
      const b = Array.from(document.querySelectorAll('button')).find((x) => x.innerText.trim() === show);
      return { svg: !!document.querySelector('#sg-qr svg'), button: !!b, keyFirst: !!b && k.top < b.getBoundingClientRect().top };
    }, SHOW);
    await shot(page, 'phone-setup');
    check(`phone: the typed key comes first, no QR code is drawn, and '${SHOW}' is offered under it`, !before.svg && before.button && before.keyFirst, before);
    if (!before.button) return;
    await page.locator('button', { hasText: SHOW }).tap();
    const drawn = await until(page, () => !!document.querySelector('#sg-qr svg'), null, 10000);
    check(`phone: '${SHOW}' draws the QR code`, drawn);
    if (!drawn) return;
    await shot(page, 'phone-qr');
    const below = await page.evaluate(() => document.querySelector('#sg-qr svg').getBoundingClientRect().top >= document.getElementById('sg-key').getBoundingClientRect().bottom - 1);
    check('phone: the QR code is drawn below the key', below);
    const start = starts[starts.length - 1];
    if (qrcode && start) sameMatrix(check, 'phone: the drawn matrix equals the Node matrix for the server’s address', await drawnMatrix(page), nodeMatrix(qrcode, start.otpauth));
    else check('phone: the server returned the set-up address', !!start);
    const r = await page.evaluate(() => {
      window.scrollTo(0, 0);
      const vis = (sel) => {
        const el = document.querySelector(sel);
        if (!el || !(el.offsetWidth || el.offsetHeight)) return false;
        const b = el.getBoundingClientRect();
        if (b.top < 0 || b.left < 0 || b.bottom > innerHeight || b.right > innerWidth) return false;
        const hit = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
        return !!hit && (hit === el || el.contains(hit));
      };
      const top = vis('.sg-out');
      window.scrollTo(0, document.documentElement.scrollHeight);
      const end = vis('form[data-form=signin-setup] button[type=submit]');
      window.scrollTo(0, 0);
      return { top, end, wide: document.documentElement.scrollWidth > innerWidth + 1 };
    });
    check('phone: the way out (Sign out) is on screen, the page fits the width and the submit button is reachable', r.top && r.end && !r.wide, r);
    check('phone: no page error', !errors.length, errors.slice(0, 5));
  } finally {
    if (ctx) await ctx.close().catch(() => {});
    if (wk) await wk.close().catch(() => {});
    await srv.close();
  }
}

/* ---------- preview: the sandboxed frame, connections refused ---------- */
const SANDBOX = 'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals allow-downloads';
const CSP = "connect-src 'none'; script-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com https://cdn.jsdelivr.net; img-src 'self' data: blob:";
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.pdf': 'application/pdf', '.wasm': 'application/wasm', '.txt': 'text/plain' };
async function previewFrame(S) {
  const A = await Lib.open(S, { context: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 } });
  const seen = [];
  A.page.on('request', (r) => ['fetch', 'xhr', 'eventsource', 'websocket'].indexOf(r.resourceType()) >= 0 && seen.push(`${r.method()} ${r.url().replace(/[?#].*$/, '')}`));
  await A.context.addInitScript(() => {
    window.__cspv = [];
    document.addEventListener('securitypolicyviolation', (e) => window.__cspv.push(`${e.violatedDirective} ${e.blockedURI}`));
  });
  await A.context.route(
    (u) => u.origin === S.origin,
    (route) => {
      const u = new URL(route.request().url());
      if (u.pathname === '/__frame-host.html')
        return route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: `<!doctype html><html><head><meta charset="utf-8"><title>host</title></head><body style="margin:0"><iframe id="art" sandbox="${SANDBOX}" src="${S.origin}/diy.html" style="border:0;width:100vw;height:100vh;display:block"></iframe></body></html>` });
      const file = path.join(ROOT, decodeURIComponent(u.pathname));
      if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: '' });
      const headers = { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' };
      if (u.pathname === '/diy.html') headers['content-security-policy'] = CSP;
      return route.fulfill({ status: 200, headers, body: fs.readFileSync(file) });
    }
  );
  await A.page.goto(`${S.origin}/__frame-host.html`);
  const fr = await (await A.page.waitForSelector('#art')).contentFrame();
  return { A, fr, seen };
}

async function previewPart({ check, S }) {
  const qrcode = encoder(check);
  const T = await previewFrame(S);
  const { A, fr } = T;
  try {
    await fr.waitForSelector('#sd-firm', { timeout: 20000 });
    await fr.fill('#sd-firm', FIRM);
    await fr.fill('#sd-name', 'Pat');
    await fr.fill('#sd-last', 'Owner');
    await fr.fill('#sd-email', OWNER);
    await fr.fill('#sd-password', letters(14));
    await fr.click('form[data-form=diy-signup] button[type=submit]');
    const up = await until(fr, () => !!(window.CVPortal.state.ws && ((/console/.test(location.hash) && document.querySelector('.cs-main')) || document.querySelector('#sg-key'))));
    check('the preview’s sign-up opens the console or the two-step set-up', up);
    if (!up) return;
    if (!(await fr.evaluate(() => !!document.querySelector('#sg-key')))) {
      // The console: enroll the Owner on this device, sign out and in, as SIGNIN FLOW preview-demo does.
      const password = letters(16);
      await fr.evaluate(async (pw) => {
        const NS = window.CVPortal;
        const o = NS.state.ws.team.find((m) => m.owner);
        await NS.signin.demo.enroll(o, { email: o.email, password: pw });
        NS.app.render();
      }, password);
      await until(fr, () => !!document.querySelector('.sg-bar [data-action=signin-out]'));
      await fr.click('.sg-bar [data-action=signin-out]');
      await signinShown(fr);
      await signIn(fr, OWNER, password);
    }
    const setup = await until(fr, () => !!document.querySelector('#sg-key'));
    check('the demo set-up screen is shown', setup, await viewText(fr));
    if (!setup) return;
    const drawn = await until(fr, () => !!document.querySelector('#sg-qr svg'), null, 10000);
    await shot(A.page, 'preview-setup');
    check('in the preview at 1280 x 800 the set-up screen draws the QR code', drawn, await viewText(fr));
    const text = await viewText(fr);
    check(`the preview says '${SCAN}'`, text.includes(SCAN));
    const st = await fr.evaluate(() => {
      const w = window.CVPortal.state.ws;
      const o = w.team.find((m) => m.owner);
      return { issuer: w.tenant.name || w.tenant.shortName || '', label: (o && o.email) || '', key: document.getElementById('sg-key').innerText.replace(/\s+/g, '') };
    });
    const address = totp.otpauth(st);
    if (qrcode && drawn) sameMatrix(check, 'the drawn matrix equals the Node matrix for the demo store’s address (firm, Owner email, the key on screen)', await drawnMatrix(fr), nodeMatrix(qrcode, address));
    check('the encoder was loaded from the shipped path by a script element', await scriptLoaded(fr));
    const refused = await fr.evaluate(() => window.__cspv.slice());
    check('no request was made (none sent, none refused)', T.seen.length === 0 && refused.length === 0, { sent: T.seen.slice(0, 5), refused: refused.slice(0, 5) });
    check('no library name on screen', !NAMES.test(text));
    check('no page error', !A.errors.length, A.errors.slice(0, 5));
  } finally {
    await A.context.close().catch(() => {});
  }
}

Lib.runParts({ matrix: matrixPart, phone: phonePart, preview: previewPart }, { name: 'QR SETUP', unit: 'parts', flag: '--part', browser: true });
