// gate: browser
// last "PAGES: PASS (parts run: 5)"
// Plan 15-10 (SE-12, SE-14, D-01, W-20, C-12, C-13): the public security page, the disclosure page and the investors'
// firm-branded Security page, all built from assets/js/security-facts.js (the one source).
// Parts:
//   sync      node server/tools/security-pages.mjs --verify passes (security.html and disclosure.html are exactly what the
//             facts write); with a copy of the facts with one word of a claim changed (--facts <copy>) it fails.
//   evidence  every CLAIMS entry and every RETENTION row names evidence, and each evidence names a test that exists in its
//             server test file (server/test/<file>.test.mjs::<test name>, the name exact or the part before its first
//             ':') or a part a phase check declares (.planning/phases/<phase>/checks/<file>.js:<part>); a stand-in claim
//             naming server/test/nowhere.test.mjs::nothing is refused; no LATER row is on security.html.
//   banned    security.html, disclosure.html and the investors' Security page as the portal draws it hold none of the
//             banned claims of 15-RESEARCH 6.1 (case-insensitive) and nothing P6/lib.js VENDORS, VENDOR_RE or WORD_RE
//             finds; on the two public pages the platform's own name is taken out first (they are in its brand), the
//             investors' page is scanned as it is (no platform name). A planted sentence proves the scan finds a claim.
//   open      the two pages served by 15-13's pages.mjs (SERVE_PORTAL=1) and opened as files, at 1280x800 and at 390x844
//             (Chromium; WebKit is not installed here, one NOTE line says so): every link answers, a way out on each,
//             no horizontal scroll, no page error, no policy refusal; then the investors' Security page reached from the
//             portal's footer in the preview's sandboxed frame (connect-src 'none') on a phone, with no request.
//   txt       security-pages.mjs --txt with test values writes the five RFC 9116 fields (exactly 15-13's
//             buildSecurityTxt) into a test folder and refuses when the contact, the date or the address is missing;
//             no .well-known/security.txt is in the tree.
//   NODE_PATH=$(npm root -g) node pages.js [--part sync,evidence,banned,open,txt]
// The last line is "PAGES: PASS (parts run: N)" or "PAGES: FAIL (parts run: N) - <failed parts>".
process.env.GATE_FRESH = '1'; // every part runs each time (a run takes seconds)
const path = require('path');
const fs = require('fs');
const os = require('os');
const { spawnSync } = require('child_process');
const L10 = require('../../10-investor-tax-documents-and-withholding/checks/lib10.js');
const Lib = L10.Lib;

const ROOT = path.resolve(__dirname, '..', '..', '..', '..');
const FACTS = path.join(ROOT, 'assets/js/security-facts.js');
const GEN = path.join(ROOT, 'server/tools/security-pages.mjs');

/** The generator with these arguments: { code, out }. */
function gen(args) {
  const r = spawnSync(process.execPath, [GEN].concat(args || []), { cwd: ROOT, encoding: 'utf8' });
  return { code: r.status, out: `${r.stdout || ''}${r.stderr || ''}`.trim().slice(0, 600) };
}
/** The facts module, read fresh. */
function facts(file) {
  const f = file || FACTS;
  delete require.cache[require.resolve(f)];
  return require(f);
}
/** The test titles of a server test file: test('<title>' ...). */
function testTitles(file) {
  const src = fs.readFileSync(file, 'utf8');
  const out = [];
  const re = /\btest\(\s*(['"`])((?:\\.|(?!\1)[^\\])*)\1/g;
  let m;
  while ((m = re.exec(src))) out.push(m[2].replace(/\\(.)/g, '$1'));
  return out;
}
/** '' when the evidence exists in the tree, else why not. */
function evidenceProblem(ev) {
  const t = String(ev || '').match(/^server\/test\/([\w.-]+\.test\.mjs)::(.+)$/);
  if (t) {
    const file = path.join(ROOT, 'server/test', t[1]);
    if (!fs.existsSync(file)) return `${ev}: no file server/test/${t[1]}`;
    const titles = testTitles(file);
    return titles.some((x) => x === t[2] || x.split(':')[0] === t[2]) ? '' : `${ev}: no test named "${t[2]}" in ${t[1]}`;
  }
  const c = String(ev || '').match(/^(\.planning\/phases\/[\w.-]+\/checks\/[\w.-]+\.js):([\w-]+)$/);
  if (c) {
    const file = path.join(ROOT, c[1]);
    if (!fs.existsSync(file)) return `${ev}: no file ${c[1]}`;
    // a part is a key of the object the check gives runParts: 'name': fn, name: async (...) => or the shorthand { name }
    const src = fs.readFileSync(file, 'utf8');
    const declares = /\bLib\.runParts\(|\brunParts\(/.test(src) && (new RegExp(`(^|[\\s{,])(['"]?)${c[2]}\\2\\s*:`, 'm').test(src) || new RegExp(`[{,]\\s*${c[2]}\\s*[,}]`).test(src));
    return declares ? '' : `${ev}: ${c[1]} declares no part ${c[2]}`;
  }
  return `${ev}: neither server/test/<file>.test.mjs::<test> nor .planning/phases/<phase>/checks/<file>.js:<part>`;
}
/** Every problem of a list of claims or rows (each must name at least one evidence, and each must exist). */
function problems(rows) {
  const out = [];
  for (const r of rows || []) {
    const ev = Array.isArray(r.evidence) ? r.evidence : [];
    if (!ev.length) out.push(`${r.id || r.record || '?'}: names no evidence`);
    for (const e of ev) {
      const p = evidenceProblem(e);
      if (p) out.push(`${r.id || r.record || '?'}: ${p}`);
    }
  }
  return out;
}

// 15-RESEARCH 6.1: never on any of these pages. 'audited' and 'certified' as words (the change log is not 'audited').
const BANNED = [/\bSOC\s*-?\s*2\b/i, /\bISO\s*-?\s*27001\b/i, /\bcertified\b/i, /\baudited\b/i, /\bbank[\s-]level\b/i, /\bbank[\s-]grade\b/i, /\bmilitary[\s-]grade\b/i, /\bunhackable\b/i, /\b100\s*%\s*secure\b/i, /\bfully compliant\b/i, /\bcompliant with\b/i, /\bapproved by\b/i, /\bpenetration[\s-]tested\b/i, /\binsurance\b/i, /\binsured\b/i];
const PRODUCT = /Carrow\s*(&amp;|&)\s*Vale/g;
/** The lines of a text that hold a banned claim, a vendor or library name or the forbidden word. */
function bannedHits(text, keepProduct) {
  const t = keepProduct ? String(text) : String(text).replace(PRODUCT, '');
  return t
    .split('\n')
    .filter((l) => BANNED.some((re) => re.test(l)) || Lib.VENDORS.test(l) || Lib.VENDOR_RE.test(l) || Lib.WORD_RE.test(l))
    .map((l) => l.trim().slice(0, 200));
}
/** A static page's text: tags removed, entities decoded. */
const pageText = (html) =>
  String(html)
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, '\n')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"');
const PUBLIC = ['security.html', 'disclosure.html'];

/** The investors' Security page reached from the portal footer in the preview's sandboxed frame: { A, fr, firm }. */
async function investorPage(S, size) {
  const { A, fr } = await L10.framed(S, size);
  await L10.sample(fr, { role: 'investor' });
  const firm = await fr.evaluate(() => {
    const t = window.CVPortal.state.ws.tenant;
    return { name: t.name, short: t.shortName || t.name, email: (t.support || {}).email || '' };
  });
  return { A, fr, firm };
}
/** The served pages (15-13's pages.mjs through server/index.mjs createServer, SERVE_PORTAL=1) on a free port. */
async function served() {
  const { pathToFileURL } = require('url');
  const { createServer } = await import(pathToFileURL(path.join(ROOT, 'server/index.mjs')).href);
  const { openStore } = await import(pathToFileURL(path.join(ROOT, 'server/lib/store.mjs')).href);
  const port = await Lib.freePort();
  const origin = `http://127.0.0.1:${port}`;
  const server = createServer({ env: { NODE_ENV: 'test', SERVE_PORTAL: '1', PUBLIC_URL: origin, RATE_LIMIT_PER_MIN: '0' }, store: openStore(null) });
  await new Promise((r) => server.listen(port, '127.0.0.1', r));
  return {
    origin,
    stop: () =>
      new Promise((r) => {
        server.closeAllConnections();
        server.close(r);
      })
  };
}
const SIZES = { desktop: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 }, phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } };
/** One public page open in a page: what a person can check on it. */
const readPage = (page) =>
  page.evaluate(() => {
    const vis = (el) => !!(el.offsetWidth || el.offsetHeight);
    const links = Array.from(document.querySelectorAll('a[href]')).map((a) => ({ href: a.getAttribute('href'), abs: a.href, text: a.innerText.trim(), shown: vis(a) }));
    return {
      title: document.title,
      h1: (document.querySelector('h1') || {}).innerText || '',
      links,
      scripts: document.scripts.length,
      sheets: Array.from(document.styleSheets).filter((s) => s.href).length,
      wide: document.documentElement.scrollWidth - innerWidth,
      font: getComputedStyle(document.querySelector('h1') || document.body).fontFamily
    };
  });

const PARTS = {
  sync: async ({ check }) => {
    check('assets/js/security-facts.js and server/tools/security-pages.mjs exist', fs.existsSync(FACTS) && fs.existsSync(GEN), { facts: fs.existsSync(FACTS), gen: fs.existsSync(GEN) });
    if (!fs.existsSync(FACTS) || !fs.existsSync(GEN)) return;
    const v = gen(['--verify']);
    check('security-pages.mjs --verify passes (the two pages are what the facts write)', v.code === 0, v);
    const F = facts();
    const claim = (F.CLAIMS || [])[0];
    const src = fs.readFileSync(FACTS, 'utf8');
    check('the first claim’s text is written once, as it is, in the facts file', !!claim && src.split(claim.text).length === 2, claim && claim.text);
    if (!claim) return;
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'p15-pages-'));
    try {
      const copy = path.join(dir, 'security-facts.js');
      const changed = claim.text.replace(/(\w+)(\W*)$/, 'changed$2');
      fs.writeFileSync(copy, src.replace(claim.text, changed));
      const w = gen(['--verify', '--facts', copy]);
      check('with one word of a claim changed in a copy of the facts, --verify fails', changed !== claim.text && w.code === 1, w);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  },
  evidence: async ({ check }) => {
    check('assets/js/security-facts.js exists', fs.existsSync(FACTS));
    if (!fs.existsSync(FACTS)) return;
    const F = facts();
    check('CLAIMS and RETENTION are not empty', (F.CLAIMS || []).length > 0 && (F.RETENTION || []).length > 0, { claims: (F.CLAIMS || []).length, retention: (F.RETENTION || []).length });
    check('every claim names evidence the tree holds', problems(F.CLAIMS).length === 0, problems(F.CLAIMS));
    check('every retention row names evidence the tree holds', problems(F.RETENTION).length === 0, problems(F.RETENTION));
    const standIn = problems([{ id: 'stand-in', text: 'A claim nothing proves.', evidence: ['server/test/nowhere.test.mjs::nothing'] }]);
    check('a stand-in claim naming server/test/nowhere.test.mjs::nothing is refused', standIn.length === 1, standIn);
    const html = fs.existsSync(path.join(ROOT, 'security.html')) ? fs.readFileSync(path.join(ROOT, 'security.html'), 'utf8') : '';
    const later = (F.LATER || []).filter((r) => html.includes(r.text));
    check('no LATER row is on security.html', (F.LATER || []).length > 0 && later.length === 0, later.map((r) => r.id));
  }
};

PARTS.banned = async ({ check, S }) => {
  check('the scan finds a planted claim (SOC 2, bank-grade, a library name)', bannedHits('We are SOC 2 ready.\nBank-grade safety.\nBuilt on pdf-lib.').length === 3);
  for (const f of PUBLIC) {
    const file = path.join(ROOT, f);
    check(`${f} exists`, fs.existsSync(file));
    if (!fs.existsSync(file)) continue;
    const html = fs.readFileSync(file, 'utf8');
    const hits = bannedHits(pageText(html)).concat(bannedHits(html));
    check(`${f}: no banned claim, vendor or library name or forbidden word`, hits.length === 0, hits);
  }
  const { A, fr, firm } = await investorPage(S, 'desktop');
  try {
    await L10.press(fr, '.pt-foot a[href="#security"]');
    await fr.waitForSelector('.sec-page', { timeout: 15000 }).catch(() => {});
    const text = await fr.evaluate(() => (document.querySelector('#main') || document.body).innerText);
    check("the investors' Security page is drawn", /protects your account/.test(text), text.slice(0, 300));
    const hits = bannedHits(text, true);
    check("the investors' page: no banned claim, no platform, vendor or library name, no forbidden word", hits.length === 0 && !/Carrow|\bVale\b/i.test(text), hits);
    check("the investors' page names the firm and its own support address", text.includes(firm.short) && !!firm.email && text.includes(firm.email), firm);
  } finally {
    await A.context.close().catch(() => {});
  }
};

PARTS.open = async ({ check, S }) => {
  console.log("NOTE WebKit not installed here: the owner's iPhone check covers the two pages and the investors' Security page in Safari; Chromium with a 390x844 touch screen stands in");
  const srv = await served();
  try {
    for (const f of PUBLIC) {
      const r = await fetch(`${srv.origin}/${f}`);
      check(`/${f} is served (200, HTML, with the policy)`, r.status === 200 && /^text\/html/.test(r.headers.get('content-type') || '') && /default-src/.test(r.headers.get('content-security-policy') || ''), r.status);
    }
    for (const [size, ctx] of Object.entries(SIZES)) {
      for (const how of ['served', 'file']) {
        const A = how === 'served' ? await Lib.open(S, { allow: [srv.origin], context: ctx }) : { context: await S.browser.newContext(ctx), errors: [], net: { external: [] } };
        if (how === 'file') {
          A.page = await A.context.newPage();
          A.page.on('pageerror', (e) => A.errors.push(String(e)));
        }
        const refused = [];
        A.page.on('console', (m) => /Content Security Policy|Refused to/i.test(m.text()) && refused.push(m.text().slice(0, 200)));
        const failed = [];
        A.page.on('requestfailed', (q) => failed.push(q.url()));
        try {
          for (const f of PUBLIC) {
            const url = how === 'served' ? `${srv.origin}/${f}` : require('url').pathToFileURL(path.join(ROOT, f)).href;
            await A.page.goto(url, { waitUntil: 'load' });
            const p = await readPage(A.page);
            const tag = `${f} ${how} ${size}`;
            check(`${tag}: opens with its heading, no script, the stylesheets loaded`, !!p.h1 && p.scripts === 0 && p.sheets >= 6 && /Brygada/.test(p.font), { h1: p.h1, scripts: p.scripts, sheets: p.sheets, font: p.font });
            check(`${tag}: no horizontal scroll`, p.wide <= 0, p.wide);
            const out = p.links.filter((l) => l.shown && /^(portal\.html|security\.html|disclosure\.html)/.test(l.href));
            check(`${tag}: a way out (a link to the sign-up page and the other page, shown)`, out.some((l) => /^portal\.html/.test(l.href)) && out.some((l) => l.href !== f && /^(security|disclosure)\.html/.test(l.href)), p.links);
            const bad = [];
            for (const l of p.links.filter((x) => !/^mailto:|^#/.test(x.href))) {
              const target = l.abs.split('#')[0];
              if (how === 'served') {
                const r = await fetch(target);
                if (r.status !== 200) bad.push(`${l.href} ${r.status}`);
              } else if (!fs.existsSync(require('url').fileURLToPath(target))) bad.push(`${l.href} missing`);
            }
            check(`${tag}: every link answers`, bad.length === 0 && p.links.length > 0, bad);
          }
          check(`${how} ${size}: no page error, no policy refusal, no failed request`, A.errors.length === 0 && refused.length === 0 && failed.length === 0, { errors: A.errors, refused, failed });
          if (how === 'served') check(`served ${size}: no request left this machine`, A.net.external.length === 0, A.net.external);
        } finally {
          await A.context.close().catch(() => {});
        }
      }
    }
  } finally {
    await srv.stop();
  }
  const { A, fr, firm } = await investorPage(S, 'phone');
  try {
    await L10.proveRefused(check, A, fr);
    const foot = fr.locator('.pt-foot a[href="#security"]');
    check("the portal's footer has a Security link", (await foot.count()) === 1 && (await foot.innerText()).trim() === 'Security');
    await L10.press(fr, '.pt-foot a[href="#security"]');
    await fr.waitForSelector('.sec-page', { timeout: 15000 }).catch(() => {});
    const h1 = await fr.evaluate(() => (document.querySelector('.pt-title h1') || {}).innerText || '');
    check(`the page is titled "How ${firm.short} protects your account"`, h1 === `How ${firm.short} protects your account`, h1);
    const wide = await fr.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    check("the investors' page: no horizontal scroll at 390", wide <= 0, wide);
    await L10.wayOut(check, fr);
    await L10.quiet(check, A, fr);
  } finally {
    await A.context.close().catch(() => {});
  }
};

PARTS.txt = async ({ check }) => {
  check('no .well-known/security.txt is in the tree', !fs.existsSync(path.join(ROOT, '.well-known/security.txt')));
  const { pathToFileURL } = require('url');
  const { buildSecurityTxt } = await import(pathToFileURL(path.join(ROOT, 'server/lib/pages.mjs')).href);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'p15-txt-'));
  try {
    const expires = new Date(Date.now() + 180 * 864e5).toISOString().slice(0, 10) + 'T00:00:00Z';
    const V = { '--contact': 'mailto:security@harborridge.example', '--expires': expires, '--url': 'https://portal.harborridge.example' };
    const args = (drop) => ['--txt', '--root', dir].concat(...Object.entries(V).filter(([k]) => k !== drop));
    const file = path.join(dir, '.well-known/security.txt');
    for (const k of Object.keys(V)) {
      const r = gen(args(k));
      check(`--txt without ${k} is refused and writes nothing`, r.code !== 0 && !fs.existsSync(file), r);
    }
    const r = gen(args(''));
    const body = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
    check('--txt with the three values writes .well-known/security.txt', r.code === 0 && !!body, r);
    const fields = body.split('\n').filter(Boolean).map((l) => l.split(':')[0]);
    check('the five RFC 9116 fields, in order', JSON.stringify(fields) === JSON.stringify(['Contact', 'Expires', 'Policy', 'Preferred-Languages', 'Canonical']), fields);
    const want = buildSecurityTxt({ contact: V['--contact'], expires: V['--expires'], publicUrl: V['--url'] });
    check("exactly what the server's route serves (15-13's buildSecurityTxt)", !!want && body === want, { body, want });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  check('still no .well-known/security.txt in the tree', !fs.existsSync(path.join(ROOT, '.well-known/security.txt')));
};

Lib.runParts({ sync: PARTS.sync, evidence: PARTS.evidence, banned: PARTS.banned, open: PARTS.open, txt: PARTS.txt }, { name: 'PAGES', unit: 'parts', flag: '--part', browser: true });
