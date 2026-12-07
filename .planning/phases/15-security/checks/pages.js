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
//   NODE_PATH=$(npm root -g) node pages.js [--part sync,evidence]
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
    const declares = new RegExp(`(^|[\\s{,])(['"]?)${c[2]}\\2\\s*:\\s*(async\\s*)?\\(`, 'm').test(fs.readFileSync(file, 'utf8'));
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

Lib.runParts(PARTS, { name: 'PAGES', unit: 'parts', flag: '--part', browser: true });
