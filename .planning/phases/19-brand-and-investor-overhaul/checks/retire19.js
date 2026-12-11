// gate: browser
// last "RETIRE19: PASS (parts run: 2)"
// RETIRE19 (plan 19-31; BR-02, BR-27, BR-01, BR-29): looks A and B are retired; the ten layouts replace them (recorded
// decision, 19-CONTEXT.md, 2026-12-08 05:08 UTC). A stored theme.direction keeps working through brand.js LEGACY_LAYOUT
// ('a' -> quarterly, 'b' -> office); a tenant with nothing stored opens NS.DEFAULT_LAYOUT.
// Parts:
//   code    (no page) none of the retired names is in assets/css/*.css or assets/js/*.js: look-a, look-b, dir-a, dir-b,
//           hdr-rail, hdr-band, hdr-top, hdr-centered, ip-hc-<anything> (a template's ip-hc-${...} counts), --ip-a-*, --ip-b-*,
//           DIRECTIONS, DEFAULT_DIRECTION. Comments count, except in assets/css/layout-*.css (the layouts' own notes may
//           name what they replace). brand.js LEGACY_LAYOUT is present with its two keys a -> quarterly and b -> office.
//           A negative case: the same scan over a string holding each name finds every one.
//   pages   Kestrel Bay with tenant.theme.direction 'a', 'b' and nothing stored (theme.layout never set): Home, sign-in and
//           the activation flow at 1280x800 and 390x844 (layoutlib19.open) carry body classes lay and lay-quarterly,
//           lay-office and lay-office (NS.DEFAULT_LAYOUT) and no other lay-<key>; NS.brand.layoutOf(tenant).layout says the
//           same; no element of the page (body included) carries a look-*, dir-*, hdr-* or ip-hc-* class.
//   NODE_PATH=$(npm root -g) node retire19.js [--only code,pages]
// The last line is "RETIRE19: PASS (parts run: N)" or "RETIRE19: FAIL (parts run: N) - <failed parts>".
const fs = require('fs');
const path = require('path');
const Z = require('./layoutlib19.js');

const X = Z.X;
const L = X.L;
const ROOT = X.ROOT;

const RETIRED = /(?<![\w-])(ip-hc-(?:[a-z]+|\$\{[^}]*\})|(?:look-[ab]|dir-[ab]|hdr-(?:rail|band|top|centered)|--ip-[ab]-[a-z0-9-]+|DIRECTIONS|DEFAULT_DIRECTION)(?![\w]))/g;
const stripComments = (s) => String(s).replace(/\/\*[\s\S]*?\*\//g, ' ');
/** [{ file, line, name }] of every retired name in src. */
function scan(file, src) {
  const out = [];
  String(src)
    .split('\n')
    .forEach((ln, i) => {
      let m;
      RETIRED.lastIndex = 0;
      while ((m = RETIRED.exec(ln))) out.push({ file, line: i + 1, name: m[1] });
    });
  return out;
}

const parts = {
  async code({ check }) {
    const neg = 'look-a look-b dir-a dir-b hdr-rail hdr-band hdr-top hdr-centered ip-hc-light ip-hc-${nav} --ip-a-paper --ip-b-ink DIRECTIONS DEFAULT_DIRECTION';
    const found = scan('negative', neg).map((x) => x.name);
    check(`negative case: the scan finds each of the 14 names in a string holding them (${found.length} found)`, found.length === 14, found);
    const okNames = scan('ok', 'lay-hc-light lay-office --lay-bg direction lookOf theme.direction look-at hdr-tops').length === 0;
    check('the scan does not match lay-hc-*, lay-<key>, --lay-*, the word direction, look-at or hdr-tops', okNames);
    const hits = [];
    const cssDir = path.join(ROOT, 'assets/css');
    fs.readdirSync(cssDir)
      .filter((f) => /\.css$/.test(f))
      .forEach((f) => {
        const src = fs.readFileSync(path.join(cssDir, f), 'utf8');
        // a layout's own stylesheet may name what it replaces in a comment; its comments are blanked line for line
        const body = /^layout-/.test(f) ? src.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' ')) : src;
        scan('assets/css/' + f, body).forEach((x) => hits.push(x));
      });
    const jsDir = path.join(ROOT, 'assets/js');
    fs.readdirSync(jsDir)
      .filter((f) => /\.js$/.test(f))
      .forEach((f) => scan('assets/js/' + f, fs.readFileSync(path.join(jsDir, f), 'utf8')).forEach((x) => hits.push(x)));
    const byFile = {};
    hits.forEach((x) => (byFile[x.file] = (byFile[x.file] || 0) + 1));
    check(`no retired name in assets/css/*.css or assets/js/*.js (${hits.length} found${hits.length ? ': ' + Object.keys(byFile).map((f) => `${f} ${byFile[f]}`).join(', ') : ''})`, hits.length === 0, hits.slice(0, 12).map((x) => `${x.file}:${x.line} ${x.name}`));
    const brand = fs.readFileSync(path.join(ROOT, 'assets/js/brand.js'), 'utf8');
    check("brand.js LEGACY_LAYOUT maps a -> quarterly and b -> office", /const LEGACY_LAYOUT = Object\.freeze\(\{\s*a: 'quarterly', b: 'office'\s*\}\)/.test(stripComments(brand)));
  },

  async pages({ check, S }) {
    const cases = [['a', 'quarterly'], ['b', 'office'], ['', 'office']];
    for (const [dir, want] of cases) {
      for (const screen of ['home', 'signin', 'activation']) {
        for (const size of ['desktop', 'phone']) {
          const label = `direction ${dir ? "'" + dir + "'" : 'not stored'} ${screen} ${size === 'desktop' ? '1280' : '390'}`;
          const tenant = dir ? { theme: { direction: dir } } : null;
          let A = null;
          try {
            const o = await Z.open(S, { screen, size, tenant });
            A = o.A;
            const got = await o.fr.evaluate((keys) => {
              const NS = window.CVPortal;
              const t = NS.state && NS.state.ws ? NS.state.ws.tenant : {};
              const th = t && t.theme && typeof t.theme === 'object' ? t.theme : {};
              const cl = Array.from(document.body.classList);
              const retired = [];
              [document.body].concat(Array.from(document.body.querySelectorAll('[class]'))).forEach((el) => {
                const c = typeof el.className === 'string' ? el.className : el.getAttribute('class') || '';
                c.split(/\s+/).filter((x) => /^(look-|dir-|hdr-|ip-hc-)/.test(x)).forEach((x) => retired.push(`${el.tagName.toLowerCase()}.${x}`));
              });
              return {
                lay: cl.indexOf('lay') >= 0,
                keys: keys.filter((k) => cl.indexOf('lay-' + k) >= 0),
                resolved: NS.brand && NS.brand.layoutOf ? NS.brand.layoutOf(t).layout : '',
                storedDir: th.direction === undefined ? '' : String(th.direction),
                storedLayout: th.layout === undefined ? '' : String(th.layout),
                retired: Array.from(new Set(retired))
              };
            }, Z.KEYS);
            check(`${label}: stored direction ${got.storedDir || 'none'}, stored layout ${got.storedLayout || 'none'}`, got.storedDir === dir && got.storedLayout === '', got);
            check(`${label}: body lay and lay-${want} only (${got.lay ? 'lay' : 'no lay'}; ${got.keys.map((k) => 'lay-' + k).join(' ') || 'no lay-<key>'}); layoutOf ${got.resolved}`, got.lay && got.keys.length === 1 && got.keys[0] === want && got.resolved === want, got);
            check(`${label}: no look-*, dir-*, hdr-* or ip-hc-* class on the page (${got.retired.length}${got.retired.length ? ': ' + got.retired.slice(0, 4).join(', ') : ''})`, got.retired.length === 0, got.retired);
          } catch (e) {
            check(`${label}: opens`, false, String(e && e.stack ? e.stack : e).slice(0, 400));
          } finally {
            if (A) await A.context.close().catch(() => {});
          }
        }
      }
    }
  }
};

L.runParts(parts, { name: 'RETIRE19', unit: 'parts', flag: '--only', browser: true });
