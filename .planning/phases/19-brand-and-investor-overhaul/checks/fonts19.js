// gate: browser
// last "FONTS19: PASS (parts run: 3)"
// Plan 19-27 (BR-03, BR-25, BR-24; 19-26 Layout rules L2, L8): the type of the ten layouts is served from assets/fonts.
// Parts:
//   pins      (no page) for each of the ten stems of the table: assets/fonts/<stem>.css holds @font-face rules only
//             (font-display swap, the table's weights and styles, relative url(files/<name>.woff2), a unicode-range), every
//             url names a file that is there, every file's SHA-256 equals its SHA256SUMS line, licenses/<stem>.txt names
//             the SIL Open Font License and its first line is a copyright line, SOURCE.txt names the package@version and
//             the integrity of the table; when $O/integrity.txt (recorded at download time from `npm view <pkg>@<ver>
//             dist.integrity`) is there, the table's integrity equals it. source-serif-4-400.css: the six faces of
//             source-serif-4.css (same files, same unicode-range) at font-weight 400, and SOURCE.txt names it.
//   load      diy.html in lib18.framedAt (the sandboxed frame that refuses every connection): the ten stylesheets and
//             source-serif-4.css with source-serif-4-400.css are linked from <origin>/assets/fonts; each family loads for
//             'Aa' at every weight and style of the table, from <origin>/assets/fonts/files/; Source Serif 4 'Aa' at 400
//             differs in width from 600 and from 500 (400 is drawn as 400, not as 500); zero outside requests, no error.
//   digits    each family of the ten layouts' pairs (19-26 L2) with tabular-nums: the widths of '1111' and '8888' compared
//             (equal within 0.5px = tabular yes); one line 'FONTS19 tabular <family> yes|no' per family (kept for the
//             layout plans); fails only when neither face of a layout's pair is tabular. The specimen: a page drawn by the
//             check, one row per layout (its label, "Total value $702,153" in its display face, "Contributed $500,000" in
//             its body face), shot at 1280x800 and 390x844 into $O/fonts19/specimen-desktop.png and specimen-phone.png.
// Chromium only; the NOTE WebKit line says so.
//   NODE_PATH=$(npm root -g) node .planning/phases/19-brand-and-investor-overhaul/checks/fonts19.js [--only pins,load,digits]
// The last line is "FONTS19: PASS (parts run: N)" or "FONTS19: FAIL (parts run: N) - <failed parts>".
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const X = require('../../18-ui-overhaul/checks/lib18.js');

const L = X.L;
const ROOT = X.ROOT;
const F = path.join(ROOT, 'assets/fonts');
const S0 = '/tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad';
const O = process.env.FONTS19_OUT || path.join(S0, 'exec-19-27');
const INTEGRITY_FILE = process.env.FONTS19_INTEGRITY || path.join(O, 'integrity.txt');

// The ten families (19-27-PLAN interfaces: weights and styles from the mockups' rules; static per-weight files). Libre
// Baskerville adds 500 and 600: common.css draws the body at 500 (.menu, .docs a) and 600 (address strong), Quarterly's body.
// subsets: every subset the package ships for those weights (measured from the packages at download time).
const TABLE = [
  { stem: 'cormorant-garamond', family: 'Cormorant Garamond', weights: [300, 400, 500, 600, 700], styles: ['normal'], subsets: ['cyrillic', 'cyrillic-ext', 'latin', 'latin-ext', 'vietnamese'], pkg: '@fontsource/cormorant-garamond@5.3.1', integrity: 'sha512-p4s1hwOL1LRi3yttsa53gytDm1PwcBI7ImJ5K/IRtLOxajZCCaQKLsNPE6VBs4e2YL3WkB6vEMon5ocHqPeO6w==' },
  { stem: 'inter', family: 'Inter', weights: [400, 500, 600, 700, 800, 900], styles: ['normal'], subsets: ['cyrillic', 'cyrillic-ext', 'greek', 'greek-ext', 'latin', 'latin-ext', 'vietnamese'], pkg: '@fontsource/inter@5.3.1', integrity: 'sha512-RaUCOltVCcHt10SO6RK5+93r+TfQkvgqZNetztdxEfEwb/+nLNGrDryDKg3giaDv5w5b9jL3WGFh4PIBUHhRHw==' },
  { stem: 'playfair-display', family: 'Playfair Display', weights: [400, 500, 600, 700], styles: ['normal'], subsets: ['cyrillic', 'latin', 'latin-ext', 'vietnamese'], pkg: '@fontsource/playfair-display@5.3.1', integrity: 'sha512-PiMKXAJBm2zIICOFnOMVF/RR4i3ebwyrS/YSMq6w1qLEkQchKAJjHuDG73ikB0VPQ5yZk/h2K6tUxX+oFrubiQ==' },
  { stem: 'libre-baskerville', family: 'Libre Baskerville', weights: [400, 500, 600, 700], styles: ['normal'], italic: [400], subsets: ['latin', 'latin-ext'], pkg: '@fontsource/libre-baskerville@5.3.1', integrity: 'sha512-U+fZ5mF52rvVFLKxrijvwPV6PBgZ2h5eD1ULvzc16RXnv0d6zX935qkTx0b684VuF04dN/t20WQXGHdr4F4Onw==' },
  { stem: 'cormorant', family: 'Cormorant', weights: [400, 500, 600, 700], styles: ['normal'], subsets: ['cyrillic', 'cyrillic-ext', 'latin', 'latin-ext', 'vietnamese'], pkg: '@fontsource/cormorant@5.3.1', integrity: 'sha512-/HMHhJ30aHzIKfpcvfQNDxc3GLaFvtmVHSCGYGy5ySEw0dfJ4WJWMZdZDyXZDhkm/JOPPv/gxsE7JHdIaf0oZw==' },
  { stem: 'montserrat', family: 'Montserrat', weights: [400, 500, 600], styles: ['normal'], subsets: ['cyrillic', 'cyrillic-ext', 'latin', 'latin-ext', 'vietnamese'], pkg: '@fontsource/montserrat@5.3.1', integrity: 'sha512-VdIu3cnNYsyqT7MNt6IV9vLdSjFnoI+ZoZwSoY6Rs28fWKsd9kZ76JcwE2i9ONC98Tkadvrhjy838WMnGa+NwQ==' },
  { stem: 'cinzel', family: 'Cinzel', weights: [400, 500, 600], styles: ['normal'], subsets: ['latin', 'latin-ext'], pkg: '@fontsource/cinzel@5.3.1', integrity: 'sha512-ufbWVewK5gDCQ2PFu4JX2jQ6IQxXyyLfcLBTHew8DXnF20/sXwewVK/mE1awA4/c03zKSJk5L/YxwEwcBRXmzg==' },
  { stem: 'josefin-sans', family: 'Josefin Sans', weights: [300, 400, 500, 600], styles: ['normal'], subsets: ['latin', 'latin-ext', 'vietnamese'], pkg: '@fontsource/josefin-sans@5.3.1', integrity: 'sha512-wjzZhlR2KVpMXxNiWjF89TpAKiPbz6IRcpJE/7cb9qTb+t8l0dQdLodaLiuTcH5+z/TvqOIHbFIqu5CbuCNXRA==' },
  { stem: 'bodoni-moda', family: 'Bodoni Moda', weights: [400, 500, 600], styles: ['normal'], subsets: ['latin', 'latin-ext', 'math', 'symbols'], pkg: '@fontsource/bodoni-moda@5.3.1', integrity: 'sha512-SeCxAaiOJ9/tiuM1RikmadXwyIoVyGP4oy8g9gWVCnbKn7ZPySLa9m1V7WPClFedTllxQcKPo4ZXG/8XOZnj3A==' },
  { stem: 'geist', family: 'Geist', weights: [400, 500, 600], styles: ['normal'], subsets: ['cyrillic', 'cyrillic-ext', 'latin', 'latin-ext', 'vietnamese'], pkg: '@fontsource/geist@5.3.1', integrity: 'sha512-6qMzazwZ7/0dEGlaMOdLrTa79YpWIEs/OLQ7OOD2K2dSnAguZj08gcVa6/6rviX7Gp+OLMaUYRpA8xnW37A0+w==' }
];
// The (weight, style) keys a family is served at.
const keysOf = (r) => r.weights.map((w) => `${w}|normal`).concat((r.italic || []).map((w) => `${w}|italic`));

// 19-26 L2: each layout's pair (display over body) and the display weight its mockup draws the total in.
const LAYOUTS = [
  { key: 'office', label: 'Private Office', display: 'IBM Plex Sans', body: 'IBM Plex Sans', dw: 600 },
  { key: 'cinematic', label: 'Cinematic', display: 'Cormorant Garamond', body: 'Inter', dw: 500 },
  { key: 'bento', label: 'Bento', display: 'Playfair Display', body: 'Inter', dw: 500 },
  { key: 'quarterly', label: 'Quarterly', display: 'Cormorant Garamond', body: 'Libre Baskerville', dw: 600 },
  { key: 'split', label: 'Split Screen', display: 'Cormorant', body: 'Montserrat', dw: 600 },
  { key: 'monolith', label: 'Monolith', display: 'Inter', body: 'Inter', dw: 900 },
  // figures: Atrium's pair has no tabular figures (19-27); its figures are set in Cormorant Garamond (19-CONTEXT.md, 2026-12-08 06:09 UTC)
  { key: 'atrium', label: 'Atrium', display: 'Cinzel', body: 'Josefin Sans', figures: 'Cormorant Garamond', dw: 500 },
  { key: 'gallery', label: 'Gallery', display: 'Bodoni Moda', body: 'Geist', dw: 500 },
  { key: 'nightdesk', label: 'Night Desk', display: 'IBM Plex Sans', body: 'IBM Plex Sans', dw: 600 },
  { key: 'timeline', label: 'Timeline', display: 'Source Serif 4', body: 'Public Sans', dw: 600 }
];
// The stylesheets each family of the pairs needs (the three existing families, then the ten).
const CSS_OF = Object.assign(
  { 'IBM Plex Sans': ['ibm-plex-sans'], 'Source Serif 4': ['source-serif-4', 'source-serif-4-400'], 'Public Sans': ['public-sans'] },
  Object.fromEntries(TABLE.map((r) => [r.family, [r.stem]]))
);
const ALL_CSS = [...new Set(Object.values(CSS_OF).flat())];

const sha256 = (b) => crypto.createHash('sha256').update(b).digest('hex');
const read = (p) => (fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '');

/** The @font-face rules of a stylesheet as { decl } and the text outside them. */
function faces(css) {
  const rules = [];
  const outside = css.replace(/@font-face\s*\{([^}]*)\}/g, (m, body) => {
    const decl = {};
    for (const d of body.split(';')) {
      const i = d.indexOf(':');
      if (i >= 0) decl[d.slice(0, i).trim()] = d.slice(i + 1).trim();
    }
    rules.push(decl);
    return '';
  });
  return { rules, outside: outside.trim() };
}
const fileOf = (decl) => ((decl.src || '').match(/^url\(files\/([a-z0-9-]+\.woff2)\) format\('woff2'\)$/) || [])[1];

/** Links the stylesheets of stems in the frame and waits until each is loaded. */
async function linkSheets(fr, stems) {
  return fr.evaluate(async (stems) => {
    const out = {};
    for (const st of stems) {
      const href = new URL(`assets/fonts/${st}.css`, location.href).href;
      let l = Array.from(document.querySelectorAll('link[rel="stylesheet"]')).find((x) => x.href === href);
      if (!l) {
        l = document.createElement('link');
        l.rel = 'stylesheet';
        l.href = href;
        document.head.appendChild(l);
      }
      let ok = false;
      for (let i = 0; i < 100 && !ok; i++) {
        try {
          ok = !!(l.sheet && l.sheet.cssRules.length > 0);
        } catch (e) {
          ok = false;
        }
        if (!ok) await new Promise((r) => setTimeout(r, 50));
      }
      out[st] = ok;
    }
    return out;
  }, stems);
}

const parts = {
  /* ---------------- pins ---------------- */
  async pins({ check }) {
    const sums = {};
    for (const l of read(path.join(F, 'SHA256SUMS')).split('\n')) {
      const m = l.match(/^([0-9a-f]{64}) {2}files\/([^/]+)$/);
      if (m) sums[m[2]] = m[1];
    }
    const src = read(path.join(F, 'SOURCE.txt'));
    const rec = {};
    for (const l of read(INTEGRITY_FILE).split('\n')) {
      const m = l.trim().match(/^(\S+)\s+(sha512-\S+)$/);
      if (m) rec[m[1]] = m[2];
    }
    if (!Object.keys(rec).length) console.log(`NOTE ${INTEGRITY_FILE} not found: the table's integrity values are compared with SOURCE.txt only`);
    let bytes = 0;
    for (const r of TABLE) {
      const css = read(path.join(F, `${r.stem}.css`));
      const { rules, outside } = faces(css);
      const faults = [];
      if (!css) faults.push('missing');
      if (outside) faults.push(`text outside @font-face rules: ${outside.slice(0, 60)}`);
      if (/https?:|\/\*/.test(css)) faults.push('an address or a comment');
      const seen = {};
      const files = [];
      for (const d of rules) {
        if (d['font-family'] !== `'${r.family}'`) faults.push(`font-family ${d['font-family']}`);
        if (d['font-display'] !== 'swap') faults.push(`font-display ${d['font-display']}`);
        if (!d['unicode-range']) faults.push('a rule with no unicode-range');
        const f = fileOf(d);
        if (!f) faults.push(`src ${d.src}`);
        else files.push(f);
        const k = `${d['font-weight']}|${d['font-style']}`;
        (seen[k] = seen[k] || []).push(f);
      }
      const want = keysOf(r);
      const got = Object.keys(seen);
      if (JSON.stringify(got.slice().sort()) !== JSON.stringify(want.slice().sort())) faults.push(`weights|styles ${got.join(' ')}, the table has ${want.join(' ')}`);
      if (r.subsets.length) for (const k of want) if ((seen[k] || []).length !== r.subsets.length) faults.push(`${k}: ${(seen[k] || []).length} rules, the table has ${r.subsets.length} subsets`);
      check(`${r.stem}.css: @font-face rules only, swap, ${want.join(' ')}, a unicode-range on each, relative files, no address, no comment`, faults.length === 0 && rules.length > 0, faults.slice(0, 5));
      const missing = files.filter((f) => !fs.existsSync(path.join(F, 'files', f)));
      check(`${r.stem}.css: every url names a file that is there (${files.length})`, files.length > 0 && missing.length === 0, missing.slice(0, 5));
      const wrong = files.filter((f) => !missing.includes(f) && sums[f] !== sha256(fs.readFileSync(path.join(F, 'files', f))));
      check(`${r.stem}: every file's SHA-256 equals its SHA256SUMS line`, files.length > 0 && missing.length === 0 && wrong.length === 0, wrong.slice(0, 5));
      for (const f of files) if (!missing.includes(f)) bytes += fs.statSync(path.join(F, 'files', f)).size;
      const lt = read(path.join(F, 'licenses', `${r.stem}.txt`));
      check(`licenses/${r.stem}.txt: SIL Open Font License, first line a copyright line`, lt.includes('SIL Open Font License') && /^(Copyright|©)/.test(lt.split('\n')[0]), lt ? lt.split('\n')[0] : 'missing');
      check(`SOURCE.txt names ${r.pkg} and its integrity`, !!r.integrity && src.includes(`${r.stem}: ${r.pkg}`) && src.includes(`integrity ${r.integrity}`), r.integrity || 'no integrity in the table');
      if (Object.keys(rec).length) check(`${r.pkg}: the integrity equals the one recorded from npm view at download time`, !!r.integrity && rec[r.pkg] === r.integrity, rec[r.pkg] || 'not recorded');
    }
    console.log(`NOTE the ten families' woff2 files: ${bytes} bytes`);
    // Source Serif 4 at 400: a second stylesheet over the files already served
    const base = faces(read(path.join(F, 'source-serif-4.css'))).rules;
    const four = faces(read(path.join(F, 'source-serif-4-400.css')));
    const pairs = base.map((d) => `${fileOf(d)}|${d['unicode-range']}`).sort();
    const pairs4 = four.rules.map((d) => `${fileOf(d)}|${d['unicode-range']}`).sort();
    const ok4 = four.rules.length === 6 && !four.outside && JSON.stringify(pairs) === JSON.stringify(pairs4) && four.rules.every((d) => d['font-family'] === "'Source Serif 4'" && d['font-weight'] === '400' && d['font-style'] === 'normal' && d['font-display'] === 'swap');
    check('source-serif-4-400.css: the six faces of source-serif-4.css (same files, same unicode-range) at font-weight 400, swap, nothing else', ok4, { rules: four.rules.length, outside: four.outside.slice(0, 60) });
    check('SOURCE.txt names source-serif-4-400.css ("no new file")', /source-serif-4-400\.css[^\n]*no new file/.test(src));
  },

  /* ---------------- load ---------------- */
  async load({ check, S }) {
    const { A, fr, origin } = await X.framedAt(S, 'desktop', { page: 'diy.html' });
    try {
      const linked = await linkSheets(fr, TABLE.map((r) => r.stem).concat(['source-serif-4', 'source-serif-4-400']));
      check('the ten stylesheets, source-serif-4.css and source-serif-4-400.css are linked from <origin>/assets/fonts and loaded', Object.values(linked).every(Boolean), linked);
      const specs = [];
      for (const r of TABLE) for (const k of keysOf(r)) specs.push({ fam: r.family, w: k.split('|')[0], st: k.split('|')[1] });
      const got = await fr.evaluate(async (specs) => {
        const out = [];
        for (const s of specs) {
          let fs = [];
          try {
            fs = await document.fonts.load(`${s.st === 'italic' ? 'italic ' : ''}${s.w} 20px "${s.fam}"`, 'Aa');
          } catch (e) {
            fs = [];
          }
          out.push(Object.assign({}, s, { loaded: fs.filter((f) => f.status === 'loaded' && String(f.weight) === s.w && f.style === s.st).length }));
        }
        return out;
      }, specs);
      for (const r of TABLE) {
        const bad = got.filter((g) => g.fam === r.family && !g.loaded);
        check(`${r.family} loads for 'Aa' at ${keysOf(r).join(' ')}`, got.some((g) => g.fam === r.family) && bad.length === 0, bad.map((b) => `${b.w} ${b.st}`));
      }
      const files = await fr.evaluate((origin) => performance.getEntriesByType('resource').map((e) => e.name).filter((n) => n.startsWith(origin + '/assets/fonts/files/')).map((n) => n.slice(origin.length + '/assets/fonts/files/'.length)), origin);
      const from = TABLE.filter((r) => !files.some((f) => f.startsWith(`${r.stem}-latin-`)));
      check(`each family's latin file came from <origin>/assets/fonts/files/ (${files.length} files)`, from.length === 0, from.map((r) => r.stem));
      const ss = await fr.evaluate(async () => {
        const w = {};
        for (const x of [400, 500, 600]) {
          await document.fonts.load(`${x} 48px "Source Serif 4"`, 'Aa');
          const ctx = document.createElement('canvas').getContext('2d');
          ctx.font = `${x} 48px "Source Serif 4", monospace`;
          w[x] = Math.round(ctx.measureText('Aa').width * 1000) / 1000;
        }
        w.check400 = document.fonts.check('400 48px "Source Serif 4"', 'Aa');
        w.face400 = Array.from(document.fonts).some((f) => f.family.replace(/["']/g, '') === 'Source Serif 4' && f.weight === '400' && f.status === 'loaded');
        return w;
      });
      console.log(`MEASURE Source Serif 4 'Aa' at 48px: 400 ${ss[400]}, 500 ${ss[500]}, 600 ${ss[600]}`);
      check("Source Serif 4 at 400: a 400 face is loaded and 'Aa' at 400 differs in width from 600 and from 500", ss.face400 && ss[400] !== ss[600] && ss[400] !== ss[500], ss);
      check('zero outside requests; no script error', A.p10.outside.length === 0 && A.errors.length === 0, A.p10.outside.concat(A.errors).slice(0, 3));
    } finally {
      await A.context.close();
    }
  },

  /* ---------------- digits (and the specimen) ---------------- */
  async digits({ check, S }) {
    const fams = [...new Set(LAYOUTS.flatMap((l) => [l.display, l.body]))];
    const outDir = path.join(O, 'fonts19');
    fs.mkdirSync(outDir, { recursive: true });
    for (const size of ['desktop', 'phone']) {
      const { A, fr } = await X.framedAt(S, size, { page: 'diy.html' });
      try {
        const linked = await linkSheets(fr, ALL_CSS);
        check(`${size}: the pairs' stylesheets are linked and loaded`, Object.values(linked).every(Boolean), linked);
        if (size === 'desktop') {
          const tab = await fr.evaluate(async (fams) => {
            const out = {};
            for (const f of fams) {
              const loaded = (await document.fonts.load(`400 40px "${f}"`, '0123456789')).filter((x) => x.status === 'loaded').length;
              const w = {};
              for (const t of ['1111', '8888']) {
                const s = document.createElement('span');
                s.textContent = t;
                s.style.cssText = `font-family:"${f}",monospace;font-size:40px;font-weight:400;font-variant-numeric:tabular-nums lining-nums;position:absolute;left:-9999px;white-space:pre`;
                document.body.appendChild(s);
                w[t] = s.getBoundingClientRect().width;
                s.remove();
              }
              out[f] = { loaded, a: Math.round(w['1111'] * 100) / 100, b: Math.round(w['8888'] * 100) / 100 };
            }
            return out;
          }, fams);
          const yes = {};
          for (const f of fams) {
            const t = tab[f];
            yes[f] = t.loaded > 0 && Math.abs(t.a - t.b) <= 0.5;
            console.log(`FONTS19 tabular ${f} ${yes[f] ? 'yes' : 'no'}`);
            console.log(`MEASURE ${f} tabular-nums at 40px: '1111' ${t.a}, '8888' ${t.b}${t.loaded ? '' : ' (not loaded)'}`);
          }
          check('every family of the pairs loaded for the figures', fams.every((f) => tab[f].loaded > 0), fams.filter((f) => !tab[f].loaded));
          for (const l of LAYOUTS) check(`${l.label}: at least one face of ${l.display} / ${l.body}${l.figures ? ` (figures: ${l.figures})` : ''} has tabular figures`, l.figures ? yes[l.figures] : yes[l.display] || yes[l.body], Object.assign({ [l.display]: yes[l.display], [l.body]: yes[l.body] }, l.figures ? { [l.figures]: yes[l.figures] } : {}));
        }
        await fr.evaluate(async (rows) => {
          for (const r of rows) {
            await document.fonts.load(`${r.dw} 28px "${r.display}"`, 'Total value $702,153');
            await document.fonts.load(`400 18px "${r.body}"`, 'Contributed $500,000');
          }
          const d = document.createElement('div');
          d.id = 'fonts19-specimen';
          d.style.cssText = 'position:fixed;inset:0;z-index:2147483647;overflow:auto;background:#fff;color:#111;padding:12px 16px;box-sizing:border-box';
          d.innerHTML = rows
            .map(
              (r) =>
                `<div style="display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 20px;padding:6px 0;border-bottom:1px solid #ddd">` +
                `<span style="flex:0 0 120px;font:400 13px/1.3 system-ui,sans-serif;color:#555">${r.label}</span>` +
                `<span style="font:${r.dw} 26px/1.15 '${r.display}',monospace;font-variant-numeric:tabular-nums lining-nums">Total value $702,153</span>` +
                `<span style="font:400 17px/1.3 '${r.body}',monospace;font-variant-numeric:tabular-nums lining-nums">Contributed $500,000</span></div>`
            )
            .join('');
          document.body.appendChild(d);
        }, LAYOUTS);
        await fr.waitForTimeout(200);
        const shot = path.join(outDir, `specimen-${size}.png`);
        await A.page.screenshot({ path: shot });
        console.log(`NOTE specimen ${shot}`);
        check(`${size}: the specimen picture was made`, fs.existsSync(shot) && fs.statSync(shot).size > 1000);
        check(`${size}: zero outside requests; no script error`, A.p10.outside.length === 0 && A.errors.length === 0, A.p10.outside.concat(A.errors).slice(0, 3));
      } finally {
        await A.context.close();
      }
    }
  }
};

L.runParts(parts, { name: 'FONTS19', unit: 'parts', flag: '--only', browser: true });
