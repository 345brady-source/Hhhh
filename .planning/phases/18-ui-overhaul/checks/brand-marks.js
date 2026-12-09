// gate: browser
// last "BRAND MARKS: PASS (cases run: 10)"
// Plan 18-03 (UI-08, UI-09, UI-02, UI-10; D-07, D-10, C6, C7, Q4): the sponsor's brand on the regal frame.
// brand.js is loaded in a vm as mobile-sync.js loads it (window = the context's global, CVPortal {}, no document);
// the browser cases use lib18.framedAt (the sandboxed frame that refuses every connection) and lib10's sample firm,
// Kestrel Bay, at 1280 and on the iPhone profile (Chromium stands in for WebKit: the NOTE line says so).
// The start tree (for old, radii, pair and report) is P18_BASE (a folder holding assets/js), else the commit
// P18_BASE_COMMIT, else the parent of the commit that added this file (the tree plan 18-03 started from); the line
// "NOTE start tree: ..." says which, and a run that can name none fails. The five old designs are always read from
// `git show 639df18:assets/js/brand.js`.
// Cases:
//   marks     MARKS holds the 24 keys of 18-UI-SPEC §8 in its order with its labels; every body is well-formed SVG that
//             uses only the three colours it is given
//   letters   escutcheon, seal, cartouche, laurel, lozenge and banner draw the initials as escaped, upper-cased text of
//             at most 3 letters ('KB', 'HRX') in the face given; the other 18 draw no text
//   old       markBody(old key) equals markBody(its mapped mark) for monogram, wing, ridge, wave and arch;
//             markKey('no-such-mark') is 'cartouche' and its body cartouche's (PC-18-03-3); tenants.js stores the start
//             tree's logo keys
//   new       none of the 24 bodies equals or contains an element or path of the five old bodies
//   contrast  --mark-p of Kestrel Bay and Harbor Ridge: light against #F3F5F8 and dark against #0D1B2A, each >= 3:1
//   fill      --brand-fill and --brand-fill-ink for the nine examples of 18-UI-SPEC "Keeping a garish colour regal",
//             each the spec's hex exactly; ink >= 4.5:1 on its fill; hue kept within 2 degrees; dark = light
//   radii     RADII soft, sharp and round gain panel and control, every existing key unchanged; apply() writes
//             --radius-panel and --radius-inner on the page; the console (.cs) keeps 22px and 10px
//   pair      FONTS' first key is brygada (C6 label and note, the three stylesheets), apply()'s fallback is brygada;
//             TENANT_TEMPLATE and the samples that stored 'funnel' store 'brygada', the others the start tree's font;
//             Kestrel Bay's investor Home at 1280 and on the phone computes Ysabeau Office and Brygada 1918, loaded
//             from <origin>/assets/fonts/files/ (PC-18-02-1); on index.html since plan 19-03 (the self-serve edition
//             shows the standard direction's pair, OQ-5)
//   report    for the nine example primaries and the four samples, derive's report rows and every token the tree before
//             plan 18-03 derives (its start commit e6e89912, always, whatever P18_BASE names) are equal; only brand-fill
//             and brand-fill-ink are new. Pinned so a later plan's gate, whose base already holds 18-03's brand.js, still
//             proves the same thing: a later tree that adds or changes any other token fails here. Plan 19-03 (19-UI-SPEC
//             §5.4, §17, Q15): the same firms in the self-serve edition (derive(t, { diy: true })) add exactly brand-fill,
//             brand-fill-ink and brand-on-band, band, band-2, band-rule, on-band, on-band-2, band-photo, brand-tint, every
//             other token unchanged; white ink at least 4.5:1 on the self-serve --brand-fill for the nine console presets,
//             the nine FILLS examples and 2,000 seeded random primaries (SEED below, the generator brand19.js uses), the
//             worst ratio and its primary printed; the managed --brand-fill is phase 18's rule for all of them
//   picker    Portal and brand (diy.html, 1280 and the phone): 24 mark buttons with the §8 labels in order; Kestrel Bay
//             (stored 'wing') has exactly one pressed, Chevrons, and its console lockup draws Chevrons; the stored key
//             stays 'wing'; pressing Crest puts 'crest' in the Brand Studio draft (stored key still 'wing'), and Publish
//             changes then stores 'crest' (re-based 2026-12-08 for 19-14; see the case)
//   NODE_PATH=$(npm root -g) node brand-marks.js [--case marks,letters,old,new,contrast,fill,radii,pair,report,picker]
// The last line is "BRAND MARKS: PASS (cases run: N)" or "BRAND MARKS: FAIL (cases run: N) - <failed cases>".
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const cp = require('child_process');
const X = require('./lib18.js');

const L = X.L;
const T = X.T;
const ROOT = X.ROOT;
const OLD_COMMIT = '639df18';
// plan 18-03's start commit: the tree before brand-fill and brand-fill-ink (case report compares with it, always)
const PRE_FILL_COMMIT = 'e6e89912e1dd6e9c7e7b37a571d7ac98d887dc52';

// 18-UI-SPEC §8, in its order
const MARKS24 = [
  ['crest', 'Crest'], ['escutcheon', 'Escutcheon'], ['seal', 'Seal'], ['cartouche', 'Cartouche'], ['keystone', 'Keystone'], ['portico', 'Portico'],
  ['column', 'Column'], ['tower', 'Tower'], ['laurel', 'Laurel'], ['crown', 'Crown'], ['key', 'Key'], ['compass', 'Compass'],
  ['quatrefoil', 'Quatrefoil'], ['lozenge', 'Lozenge'], ['chevrons', 'Chevrons'], ['sunburst', 'Sunburst'], ['bastion', 'Bastion'], ['rosette', 'Rosette'],
  ['banner', 'Banner'], ['obelisk', 'Obelisk'], ['gate', 'Gate'], ['balance', 'Balance'], ['acorn', 'Acorn'], ['ledger', 'Ledger']
];
const LETTER_MARKS = ['escutcheon', 'seal', 'cartouche', 'laurel', 'lozenge', 'banner'];
const OLD_MAP = { monogram: 'cartouche', wing: 'chevrons', ridge: 'sunburst', wave: 'rosette', arch: 'portico' };
// 18-UI-SPEC "Keeping a garish colour regal": primary -> --brand-fill (white on each)
const FILLS = [
  ['#006C95', '#006C95'], ['#39FF14', '#377B2F'], ['#FF1493', '#A1446A'], ['#FFD400', '#7D6700'], ['#FF6A00', '#A44B1E'],
  ['#7C3AED', '#6D58AC'], ['#00B3A4', '#007A6F'], ['#0B1F3A', '#0B1F3A'], ['#111111', '#111111']
];
// 18-UI-SPEC §8: the two sample pairs of the marks sheet and their measured mark contrasts (paper, dark frame)
const PAIRS = [
  { name: 'Kestrel Bay', p: '#006C95', a: '#77B6CA', spec: [5.12, 6.03] },
  { name: 'Harbor Ridge', p: '#6B1E2E', a: '#B08D57', spec: [9.9, 5.06] }
];
const PAPER = '#F3F5F8';
const NIGHT = '#0D1B2A';
const C3 = { p: '#123456', a: '#ABCDEF', ink: '#FEDCBA' };
const FACE = "'Brygada 1918', Georgia, serif";

// Plan 19-03: the seeded random primaries of case report (the same seed constant and generator as brand19.js)
const SEED = 1903;
function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function randomPrimaries(n, seed) {
  const r = mulberry32(seed);
  const out = [];
  for (let i = 0; i < n; i++) out.push('#' + Math.floor(r() * 0x1000000).toString(16).padStart(6, '0').toUpperCase());
  return out;
}
/** The console's nine colour presets (console.js PRESETS: [primary, accent, label]). */
function consolePresets() {
  const src = fs.readFileSync(path.join(ROOT, 'assets/js/console.js'), 'utf8');
  const m = src.match(/const PRESETS = \[([\s\S]*?)\n\s*\];/);
  return m ? Array.from(m[1].matchAll(/\[\s*'(#[0-9A-Fa-f]{6})'\s*,\s*'(#[0-9A-Fa-f]{6})'\s*,\s*'([^']*)'/g)).map((x) => ({ p: x[1], a: x[2], label: x[3] })) : [];
}
// Plan 19-03: the tokens the self-serve edition adds (19-UI-SPEC §5.4)
const DIY_TOKENS = ['brand-on-band', 'band', 'band-2', 'band-rule', 'on-band', 'on-band-2', 'band-photo', 'brand-tint'];

/* ---------- the trees ---------- */
let startNote = '';
function startSrc(file) {
  const dir = process.env.P18_BASE;
  if (dir && fs.existsSync(path.join(dir, 'assets/js', file))) {
    startNote = `NOTE start tree: P18_BASE ${dir}`;
    return fs.readFileSync(path.join(dir, 'assets/js', file), 'utf8');
  }
  const commit = process.env.P18_BASE_COMMIT || addedOn();
  if (!commit) throw new Error('no start tree: set P18_BASE or P18_BASE_COMMIT (this check is not committed yet, so the tree it was written on is not known)');
  startNote = `NOTE start tree: commit ${commit}${process.env.P18_BASE_COMMIT ? ' (P18_BASE_COMMIT)' : ' (the parent of the commit that added this check; neither P18_BASE nor P18_BASE_COMMIT set)'}`;
  return gitShow(commit, file);
}
/** The parent of the first commit that added this file: the tree the check was written on (plan 18-03's start commit). */
function addedOn() {
  try {
    const rel = path.relative(ROOT, __filename);
    const added = cp.execFileSync('git', ['-C', ROOT, 'log', '--diff-filter=A', '--format=%H', '--', rel], { encoding: 'utf8' }).trim().split('\n').pop();
    return added ? cp.execFileSync('git', ['-C', ROOT, 'rev-parse', '--short=12', `${added}^`], { encoding: 'utf8' }).trim() : '';
  } catch (e) {
    return '';
  }
}
const gitShow = (commit, file) => cp.execFileSync('git', ['-C', ROOT, 'show', `${commit}:assets/js/${file}`], { encoding: 'utf8', maxBuffer: 1 << 26 });
const treeSrc = (file) => fs.readFileSync(path.join(ROOT, 'assets/js', file), 'utf8');

/** Runs the sources in a fresh context as mobile-sync.js does; returns CVPortal. */
function core(srcs, diy) {
  const sb = { console, setTimeout, clearTimeout, TextEncoder, TextDecoder };
  sb.window = sb;
  sb.CVPortal = diy ? { EDITION: Object.freeze({ id: 'diy', diy: true, managed: false }) } : {};
  vm.createContext(sb);
  srcs.forEach(([name, src]) => vm.runInContext(src, sb, { filename: name }));
  return sb.CVPortal;
}
const planB = () => core([['brand.js', treeSrc('brand.js')]]).brand;
const diyB = () => core([['brand.js', treeSrc('brand.js')]], true).brand;
const planNS = () => core([['brand.js', treeSrc('brand.js')], ['tenants.js', treeSrc('tenants.js')]]);
const startNS = () => core([['brand.js', startSrc('brand.js')], ['tenants.js', startSrc('tenants.js')]]);
function noteStart() {
  if (!startNote) startSrc('brand.js');
  console.log(startNote);
}
const samples = (NS) => (NS.TENANTS || []).filter((t) => t && t.sample);

/* ---------- SVG reading (no DOM in node) ---------- */
/** '' when body is well-formed SVG markup (balanced elements, quoted attributes, no stray '<' or '&'), else why not. */
function malformed(body) {
  const stack = [];
  const TAG = /<(\/?)([a-zA-Z][a-zA-Z0-9-]*)((?:\s+[a-zA-Z][a-zA-Z0-9:-]*="[^"<]*")*)\s*(\/?)>/y;
  let i = 0;
  while (i < body.length) {
    const lt = body.indexOf('<', i);
    const text = body.slice(i, lt < 0 ? body.length : lt);
    if (/&(?!(amp|lt|gt|quot|#39);)/.test(text) || /[<>]/.test(text)) return `stray character in text "${text.slice(0, 30)}"`;
    if (lt < 0) break;
    TAG.lastIndex = lt;
    const m = TAG.exec(body);
    if (!m) return `malformed tag at ${lt}: ${body.slice(lt, lt + 40)}`;
    if (m[1]) {
      if (stack.pop() !== m[2]) return `unbalanced </${m[2]}>`;
    } else if (!m[4]) stack.push(m[2]);
    i = TAG.lastIndex;
  }
  return stack.length ? `unclosed <${stack.join('>, <')}>` : '';
}
/** Every colour the body names (style fill/stroke, fill/stroke attributes, any #hex). */
function colours(body) {
  const out = new Set();
  for (const m of body.matchAll(/(?:fill|stroke)\s*:\s*([^;"]+)/g)) out.add(m[1].trim());
  for (const m of body.matchAll(/\s(?:fill|stroke|color|stop-color)="([^"]*)"/g)) out.add(m[1].trim());
  for (const m of body.matchAll(/#[0-9a-fA-F]{3,8}\b/g)) out.add(m[0]);
  return [...out];
}
/** The drawing elements of a body as text, and their d attributes. */
function pieces(body) {
  const els = Array.from(body.matchAll(/<(path|rect|circle|ellipse|polygon|polyline|line|text)\b[^>]*>/g)).map((m) => m[0].replace(/\s+/g, ' '));
  const ds = Array.from(body.matchAll(/\sd="([^"]+)"/g)).map((m) => m[1].replace(/\s+/g, ' ').trim());
  return { els, ds };
}
const texts = (body) => Array.from(body.matchAll(/<text\b([^>]*)>([^<]*)<\/text>/g)).map((m) => ({ attrs: m[1], text: m[2] }));

/* ---------- browser helpers ---------- */
async function consoleBrand(S, size) {
  const { A, fr, origin } = await X.framedAt(S, size, { page: 'diy.html' });
  await T.sample(fr, { role: 'admin' });
  await fr.evaluate(() => window.CVPortal.app.go('console-brand'));
  await fr.waitForSelector('.cs-marks', { timeout: 15000 });
  await fr.waitForTimeout(300);
  return { A, fr, origin };
}
async function investorHome(S, size, page) {
  const { A, fr, origin } = await X.framedAt(S, size, { page: page || 'diy.html' });
  await T.sample(fr, { role: 'investor' });
  await fr.waitForSelector('.pt', { timeout: 15000 });
  await fr.waitForTimeout(300);
  return { A, fr, origin };
}
const sizeName = (size) => (size === 'phone' ? 'phone' : '1280');

L.describeShots([
  [/^picker-/, "The console's Portal and brand page, Logo mark picker: the 24 new marks in Kestrel Bay's colours; Chevrons is pressed because the firm stored the old Wing mark."],
  [/^home-/, "Kestrel Bay's sample investor's Home in the new standard type pair (Brygada 1918 headings, Ysabeau Office text)."]
]);

const cases = {
  async marks({ check }) {
    const B = planB();
    const keys = Object.keys(B.MARKS || {});
    check(`MARKS holds the 24 keys of §8 in order (${keys.length} now)`, JSON.stringify(keys) === JSON.stringify(MARKS24.map(([k]) => k)), keys);
    const labels = MARKS24.filter(([k, l]) => !(B.MARKS[k] && B.MARKS[k].label === l)).map(([k]) => k);
    check('each mark carries its §8 label', keys.length === 24 && labels.length === 0, labels);
    const bad = [];
    for (const [k] of MARKS24) {
      if (!B.MARKS[k]) continue;
      for (const L1 of ['', 'K', 'KB', 'HRX']) {
        const body = B.markBody(k, L1, C3, FACE);
        const why = malformed(body);
        if (!body || why) bad.push(`${k} '${L1}': ${why || 'empty'}`);
        const other = colours(body).filter((c) => [C3.p, C3.a, C3.ink, 'none'].indexOf(c) < 0);
        if (other.length) bad.push(`${k} '${L1}': other colours ${other.join(', ')}`);
        if (body.indexOf(C3.p) < 0) bad.push(`${k} '${L1}': no silhouette in c.p`);
      }
    }
    check('every body is well-formed SVG drawn in the three colours given only (c.p, c.a, c.ink), with c.p in it', keys.length === 24 && bad.length === 0, bad.slice(0, 6));
  },

  async letters({ check }) {
    const B = planB();
    const bad = [];
    for (const [k] of MARKS24) {
      if (!B.MARKS[k]) {
        bad.push(`${k}: no such mark`);
        continue;
      }
      const isL = LETTER_MARKS.indexOf(k) >= 0;
      if (!!B.MARKS[k].letters !== isL) bad.push(`${k}: letters flag ${!!B.MARKS[k].letters}`);
      for (const [given, want] of [['kb', 'KB'], ['hrxz', 'HRX'], ['<a&', '&lt;A&amp;']]) {
        const t = texts(B.markBody(k, given, C3, FACE));
        if (isL) {
          if (t.length !== 1 || t[0].text !== want) bad.push(`${k} '${given}': text ${JSON.stringify(t.map((x) => x.text))}, want ${want}`);
          else if (t[0].attrs.indexOf(`font-family:${FACE}`) < 0) bad.push(`${k}: the text is not in the face given`);
          else if (t[0].attrs.indexOf(`fill:${C3.p}`) < 0 && t[0].attrs.indexOf(`fill:${C3.ink}`) < 0) bad.push(`${k}: the text is neither c.ink nor c.p`);
        } else if (t.length) bad.push(`${k} '${given}': draws text ${JSON.stringify(t.map((x) => x.text))}`);
      }
    }
    check(`the six letter marks (${LETTER_MARKS.join(', ')}) draw 'KB' and 'HRX' as escaped upper-case text in the face given; the other 18 draw no text`, bad.length === 0, bad.slice(0, 6));
  },

  async old({ check }) {
    noteStart();
    const B = planB();
    check('brand.js exports markKey and a frozen OLD map equal to D-10\'s', typeof B.markKey === 'function' && !!B.OLD && Object.isFrozen(B.OLD) && JSON.stringify(B.OLD) === JSON.stringify(OLD_MAP), B.OLD);
    const diff = Object.keys(OLD_MAP).filter((o) => !(B.MARKS[OLD_MAP[o]] && B.markBody(o, 'KB', C3, FACE) === B.markBody(OLD_MAP[o], 'KB', C3, FACE) && (typeof B.markKey !== 'function' || B.markKey(o) === OLD_MAP[o])));
    check('monogram, wing, ridge, wave and arch draw cartouche, chevrons, sunburst, rosette and portico', diff.length === 0, diff);
    const mk = typeof B.markKey === 'function' ? B.markKey('no-such-mark') : '(no markKey)';
    check("markKey('no-such-mark') is 'cartouche' and its body is cartouche's (PC-18-03-3)", mk === 'cartouche' && !!B.MARKS.cartouche && B.markBody('no-such-mark', 'KB', C3, FACE) === B.markBody('cartouche', 'KB', C3, FACE), mk);
    const keyOf = (NS) => [NS.TENANT_TEMPLATE].concat(NS.TENANTS || []).map((t) => `${t.id}:${t.logo && t.logo.type}`);
    const plan = keyOf(planNS());
    const start = keyOf(startNS());
    console.log(`NOTE stored logo keys: ${plan.join(', ')}`);
    check("tenants.js stores the start tree's logo keys (stored data not rewritten)", JSON.stringify(plan) === JSON.stringify(start), { plan, start });
  },

  async new({ check }) {
    const OB = core([['brand.js@' + OLD_COMMIT, gitShow(OLD_COMMIT, 'brand.js')]]).brand;
    const oldKeys = Object.keys(OB.MARKS);
    check(`the old designs read from ${OLD_COMMIT}: ${oldKeys.join(', ')}`, JSON.stringify(oldKeys) === JSON.stringify(Object.keys(OLD_MAP)), oldKeys);
    const B = planB();
    const hits = [];
    for (const L1 of ['', 'KB', 'HRX']) {
      const old = oldKeys.map((o) => ({ o, body: OB.markBody(o, L1, C3, FACE) }));
      for (const [k] of MARKS24) {
        if (!B.MARKS[k]) {
          hits.push(`${k}: no such mark`);
          continue;
        }
        const body = B.markBody(k, L1, C3, FACE);
        const { els, ds } = pieces(body);
        for (const { o, body: ob } of old) {
          const P = pieces(ob);
          if (body === ob) hits.push(`${k} '${L1}' equals ${o}`);
          P.els.filter((e) => !/^<text\b/.test(e) && els.indexOf(e) >= 0).forEach((e) => hits.push(`${k} contains ${o}'s ${e.slice(0, 50)}`));
          P.ds.filter((d) => ds.some((x) => x === d || x.indexOf(d) >= 0)).forEach((d) => hits.push(`${k} contains ${o}'s path ${d.slice(0, 40)}`));
        }
      }
    }
    check('none of the 24 bodies equals or contains an element or path of the five old bodies', hits.length === 0, [...new Set(hits)].slice(0, 6));
  },

  async contrast({ check }) {
    const B = planB();
    for (const pr of PAIRS) {
      const d = B.derive({ colors: { primary: pr.p, accent: pr.a } });
      const lp = d.light['mark-p'];
      const dp = d.dark['mark-p'];
      const r1 = B.contrast(lp, PAPER);
      const r2 = B.contrast(dp, NIGHT);
      console.log(`MEASURE ${pr.name} ${pr.p}/${pr.a}: --mark-p ${lp} on ${PAPER} ${r1.toFixed(2)}:1 (spec ${pr.spec[0]}), dark --mark-p ${dp} on ${NIGHT} ${r2.toFixed(2)}:1 (spec ${pr.spec[1]})`);
      check(`${pr.name}: --mark-p ${r1.toFixed(2)}:1 on ${PAPER} and dark --mark-p ${r2.toFixed(2)}:1 on ${NIGHT}, each 3:1 or more`, r1 >= 3 && r2 >= 3, { lp, dp, r1, r2 });
    }
  },

  async fill({ check }) {
    const B = planB();
    for (const [hex, want] of FILLS) {
      const d = B.derive({ colors: { primary: hex, accent: '#77B6CA' } });
      const f = d.light['brand-fill'];
      const ink = d.light['brand-fill-ink'];
      const r = f && ink ? B.contrast(ink, f) : 0;
      const dh = f ? Math.abs(((B.toOklch(f).h - B.toOklch(hex).h + 540) % 360) - 180) : 999;
      console.log(`MEASURE ${hex} -> --brand-fill ${f} (spec ${want}), --brand-fill-ink ${ink} ${r.toFixed(2)}:1, hue moved ${dh.toFixed(2)} degrees`);
      check(`${hex}: --brand-fill ${f} is the spec's ${want} exactly`, f === want, f);
      const other = ink ? B.contrast(ink === '#FFFFFF' ? '#0B1622' : '#FFFFFF', f) : 0;
      check(`${hex}: --brand-fill-ink ${ink} on it ${r.toFixed(2)}:1 >= 4.5:1, the better of white and ink`, r >= 4.5 && r >= other && (ink === '#FFFFFF' || ink === '#0B1622'), { ink, r, other });
      check(`${hex}: the hue is kept within 2 degrees (${dh.toFixed(2)})`, f === B.normHex(hex) || dh <= 2, dh);
      check(`${hex}: dark --brand-fill and --brand-fill-ink are the light values`, d.dark['brand-fill'] === f && d.dark['brand-fill-ink'] === ink, [d.dark['brand-fill'], d.dark['brand-fill-ink']]);
    }
  },

  async radii({ check, S }) {
    noteStart();
    const B = planB();
    const SB = startNS().brand;
    const want = { soft: [22, '10px'], sharp: [4, '2px'], round: [22, '999px'] };
    for (const k of Object.keys(want)) {
      const r = B.RADII[k] || {};
      check(`RADII.${k}: panel ${r.panel}, control ${r.control}`, r.panel === want[k][0] && r.control === want[k][1], r);
      const kept = Object.keys(SB.RADII[k]).filter((x) => r[x] !== SB.RADII[k][x]);
      check(`RADII.${k}: every existing key keeps its value`, kept.length === 0, kept);
    }
    const { A, fr } = await investorHome(S, 'desktop');
    try {
      for (const k of ['sharp', 'soft', 'round']) {
        const got = await fr.evaluate((k) => {
          const NS = window.CVPortal;
          NS.state.ws.tenant.radius = k;
          NS.brand.apply(NS.state.ws.tenant);
          const g = (el) => ({ panel: getComputedStyle(el).getPropertyValue('--radius-panel').trim(), inner: getComputedStyle(el).getPropertyValue('--radius-inner').trim() });
          return { root: g(document.documentElement), pt: document.querySelector('.pt') ? g(document.querySelector('.pt')) : null };
        }, k);
        const w = `${want[k][0]}px`;
        check(`${k}: the investor portal's --radius-panel ${got.pt && got.pt.panel} and --radius-inner ${got.pt && got.pt.inner} (want ${w}, ${want[k][1]})`, got.root.panel === w && got.root.inner === want[k][1] && !!got.pt && got.pt.panel === w && got.pt.inner === want[k][1], got);
      }
      check('no script error on the investor side', A.errors.length === 0, A.errors.slice(0, 3));
    } finally {
      await A.context.close();
    }
    const C = await consoleBrand(S, 'desktop');
    try {
      const fr = C.fr;
      for (const k of ['sharp', 'soft', 'round']) {
        const got = await fr.evaluate((k) => {
          const NS = window.CVPortal;
          NS.state.ws.tenant.radius = k;
          NS.brand.apply(NS.state.ws.tenant);
          const cs = getComputedStyle(document.querySelector('.cs'));
          return { panel: cs.getPropertyValue('--radius-panel').trim(), inner: cs.getPropertyValue('--radius-inner').trim() };
        }, k);
        check(`${k}: the console (.cs) keeps --radius-panel 22px and --radius-inner 10px (${got.panel}, ${got.inner})`, got.panel === '22px' && got.inner === '10px', got);
      }
      check('no script error in the console', C.A.errors.length === 0, C.A.errors.slice(0, 3));
    } finally {
      await C.A.context.close();
    }
  },

  async pair({ check, S }) {
    noteStart();
    const NS = planNS();
    const B = NS.brand;
    const keys = Object.keys(B.FONTS);
    const f = B.FONTS.brygada || {};
    check("FONTS' first key is brygada", keys[0] === 'brygada', keys);
    check('FONTS.brygada: label "Brygada & Ysabeau", note "Classic, institutional" (C6)', f.label === 'Brygada & Ysabeau' && f.note === 'Classic, institutional', { label: f.label, note: f.note });
    check('FONTS.brygada: the display and body stacks, the three stylesheets, weight 500, tracking 0', f.display === "'Brygada 1918', Georgia, serif" && f.body === "'Ysabeau Office', 'Segoe UI', system-ui, sans-serif" && JSON.stringify(f.css) === JSON.stringify(['brygada-1918', 'ysabeau-office', 'ysabeau-sc']) && f.weight === 500 && f.tracking === '0', f);
    const SN = startNS();
    check('the other six pairs keep their entries', Object.keys(SN.brand.FONTS).every((k) => JSON.stringify(SN.brand.FONTS[k]) === JSON.stringify(B.FONTS[k])), keys);
    check("TENANT_TEMPLATE.font is 'brygada'", NS.TENANT_TEMPLATE.font === 'brygada', NS.TENANT_TEMPLATE.font);
    const was = Object.fromEntries(samples(SN).map((t) => [t.id, t.font]));
    const now = samples(NS).map((t) => ({ id: t.id, was: was[t.id], now: t.font }));
    console.log(`NOTE sample fonts: ${now.map((x) => `${x.id} ${x.was} -> ${x.now}`).join(', ')}`);
    const off = now.filter((x) => (x.was === 'funnel' ? x.now !== 'brygada' : x.now !== x.was));
    check("the samples that stored 'funnel' store 'brygada'; every other sample keeps the start tree's font", now.length === samples(SN).length && now.length > 0 && off.length === 0, off);
    for (const size of ['desktop', 'phone']) {
      // Plan 19-03 (OQ-5): the self-serve edition shows the standard direction's pair (Bona Nova & Hanken) for the samples
      // that stored 'brygada'; phase 18's pair is proven on the managed edition, where Kestrel Bay keeps it.
      const { A, fr, origin } = await investorHome(S, size, 'index.html');
      try {
        const got = await fr.evaluate(async (origin) => {
          await document.fonts.ready;
          const h1 = document.querySelector('.pt h1');
          const body = getComputedStyle(document.body).fontFamily;
          const pt = getComputedStyle(document.querySelector('.pt')).fontFamily;
          const loaded = (fam) => Array.from(document.fonts).filter((x) => x.family.replace(/["']/g, '') === fam && x.status === 'loaded').length;
          const files = performance.getEntriesByType('resource').map((e) => e.name).filter((n) => n.startsWith(origin + '/assets/fonts/files/')).map((n) => n.slice(origin.length));
          return { body, pt, h1: h1 ? getComputedStyle(h1).fontFamily : '', h1text: h1 ? h1.textContent.trim().slice(0, 40) : '', ys: loaded('Ysabeau Office'), br: loaded('Brygada 1918'), files, font: window.CVPortal.state.ws.tenant.font };
        }, origin);
        const tag = `Kestrel Bay investor Home ${sizeName(size)}`;
        check(`${tag}: the firm's stored font is 'brygada'`, got.font === 'brygada', got.font);
        check(`${tag}: body text computes a font-family starting "Ysabeau Office" (${got.pt})`, /^"?Ysabeau Office"?(,|$)/.test(got.body) && /^"?Ysabeau Office"?(,|$)/.test(got.pt), { body: got.body, pt: got.pt });
        check(`${tag}: the h1 ("${got.h1text}") computes a font-family starting "Brygada 1918"`, /^"?Brygada 1918"?(,|$)/.test(got.h1), got.h1);
        check(`${tag}: Ysabeau Office (${got.ys}) and Brygada 1918 (${got.br}) faces are loaded from <origin>/assets/fonts/files/`, got.ys > 0 && got.br > 0 && got.files.some((x) => /^\/assets\/fonts\/files\/ysabeau-office-latin-/.test(x)) && got.files.some((x) => /^\/assets\/fonts\/files\/brygada-1918-latin-/.test(x)), got.files);
        await A.page.screenshot({ path: path.join(L.OUT, `home-${sizeName(size)}.png`) });
        if (size === 'desktop') {
          const fb = await fr.evaluate(() => {
            const NS = window.CVPortal;
            NS.brand.apply(Object.assign({}, NS.state.ws.tenant, { font: 'no-such-pair' }));
            const css = document.getElementById('cv-brand-tokens').textContent;
            NS.brand.apply(NS.state.ws.tenant);
            return (css.match(/--font-display:([^;]+);--font-body:([^;]+);/) || []).slice(1);
          });
          check("apply() with an unknown pair writes Brygada & Ysabeau's stacks", fb[0] === "'Brygada 1918', Georgia, serif" && fb[1] === "'Ysabeau Office', 'Segoe UI', system-ui, sans-serif", fb);
        }
        await T.quiet(check, A, fr);
      } finally {
        await A.context.close();
      }
    }
  },

  async report({ check }) {
    // the tree before plan 18-03, extracted as the gate extracts a base tree (git archive of the commit)
    const pre = X.archiveTree(PRE_FILL_COMMIT, 'p18-prefill-');
    let SN;
    try {
      SN = core(['brand.js', 'tenants.js'].map((f) => [`${f}@${PRE_FILL_COMMIT.slice(0, 8)}`, fs.readFileSync(path.join(pre.dir, 'assets/js', f), 'utf8')]));
    } finally {
      X.removeTree(pre);
    }
    console.log(`NOTE report compares with the tree before plan 18-03: commit ${PRE_FILL_COMMIT.slice(0, 12)} (not P18_BASE)`);
    const B = planB();
    const SB = SN.brand;
    const firms = FILLS.map(([hex]) => ({ name: hex, colors: { primary: hex, accent: '#77B6CA' } })).concat(samples(SN).map((t) => Object.assign({}, t, { name: t.id })));
    check(`firms compared: the nine examples and ${samples(SN).length} samples`, firms.length === 9 + 4, firms.map((t) => t.name));
    for (const t of firms) {
      const a = B.derive(t);
      const b = SB.derive(t);
      const changed = [];
      for (const side of ['light', 'dark', 'paper']) for (const k of Object.keys(b[side])) if (a[side][k] !== b[side][k]) changed.push(`${side} ${k}: ${b[side][k]} -> ${a[side][k]}`);
      const added = ['light', 'dark', 'paper'].map((side) => `${side}: ${Object.keys(a[side]).filter((k) => !(k in b[side])).join(' ')}`);
      const rows = JSON.stringify(a.report) === JSON.stringify(b.report);
      check(`${t.name}: every token the tree before 18-03 derives keeps its value; report rows (key, label, ratio, target, adjusted, original) equal`, changed.length === 0 && rows && a.primary === b.primary && a.accent === b.accent, changed.slice(0, 4).concat(rows ? [] : ['report rows differ']));
      check(`${t.name}: only brand-fill and brand-fill-ink are new (${added.join('; ')})`, JSON.stringify(added) === JSON.stringify(['light: brand-fill brand-fill-ink', 'dark: brand-fill brand-fill-ink', 'paper: ']), added);
    }
    // Plan 19-03: the self-serve edition
    const DB = diyB();
    const newSet = ['brand-fill', 'brand-fill-ink'].concat(DIY_TOKENS).sort().join(' ');
    for (const t of firms) {
      const a = DB.derive(t, { diy: true });
      const b = SB.derive(t);
      const changed = [];
      for (const side of ['light', 'dark', 'paper']) for (const k of Object.keys(b[side])) if (a[side][k] !== b[side][k]) changed.push(`${side} ${k}: ${b[side][k]} -> ${a[side][k]}`);
      // Re-based 2026-12-08 (orchestrator fix task, tree 8c207297): plan 19-26 (L5) adds the self-serve layout accents
      // lay-accent, lay-accent-2, lay-accent-on-dark and lay-accent-2-on-dark; their values are BRAND19 case layouts'
      // (>= 4.5:1, managed derive carries none). Here they are set aside by name, as brand19.js's 19-03 case does, and
      // the check below proves the lay-* set is exactly those four, so any other new token still fails this case.
      const LAY = ['lay-accent', 'lay-accent-2', 'lay-accent-2-on-dark', 'lay-accent-on-dark'];
      const added = ['light', 'dark', 'paper'].map((side) => `${side}: ${Object.keys(a[side]).filter((k) => !(k in b[side]) && !/^lay-/.test(k)).sort().join(' ')}`);
      const lay = ['light', 'dark', 'paper'].map((side) => `${side}: ${Object.keys(a[side]).filter((k) => /^lay-/.test(k)).sort().join(' ')}`);
      const rows = JSON.stringify(a.report) === JSON.stringify(b.report);
      check(`${t.name} (self-serve): every token the tree before 18-03 derives keeps its value; report rows equal`, changed.length === 0 && rows && a.primary === b.primary && a.accent === b.accent, changed.slice(0, 4).concat(rows ? [] : ['report rows differ']));
      check(`${t.name} (self-serve): only brand-fill, brand-fill-ink and ${DIY_TOKENS.join(', ')} are new`, JSON.stringify(added) === JSON.stringify([`light: ${newSet}`, `dark: ${newSet}`, 'paper: ']), added);
      check(`${t.name} (self-serve): the lay-* tokens are exactly 19-26's four (${LAY.join(', ')}), light and dark`, JSON.stringify(lay) === JSON.stringify([`light: ${LAY.join(' ')}`, `dark: ${LAY.join(' ')}`, 'paper: ']), lay);
    }
    const PR = consolePresets();
    check(`the console's nine colour presets read from console.js (${PR.length})`, PR.length === 9, PR);
    const groups = [
      ['the nine presets', PR.map((x) => ({ p: x.p, a: x.a }))],
      ['the nine FILLS examples', FILLS.map(([h]) => ({ p: h, a: '#77B6CA' }))],
      [`2,000 seeded random primaries (seed ${SEED})`, randomPrimaries(2000, SEED).map((h) => ({ p: h, a: '#77B6CA' }))]
    ];
    for (const [name, list] of groups) {
      let worst = { r: 99, p: '' };
      const low = [];
      const managed = [];
      for (const x of list) {
        const t = { colors: { primary: x.p, accent: x.a } };
        const f = DB.derive(t, { diy: true }).light;
        const r = DB.contrast('#FFFFFF', f['brand-fill']);
        if (r < worst.r) worst = { r, p: x.p, fill: f['brand-fill'] };
        if (r < 4.5 || f['brand-fill-ink'] !== '#FFFFFF') low.push(`${x.p} -> ${f['brand-fill']} ${r.toFixed(3)} ink ${f['brand-fill-ink']}`);
        const o = B.toOklch(x.p);
        const rule = o.c > 0.15 || o.l > 0.6 ? B.oklch(Math.min(0.52, o.l), Math.min(o.c, 0.13), o.h) : B.normHex(x.p);
        const m = B.derive(t).light;
        if (m['brand-fill'] !== rule || m['brand-fill-ink'] !== B.onColor(rule)) managed.push(`${x.p}: ${m['brand-fill']} (rule ${rule})`);
      }
      console.log(`MEASURE ${name}, self-serve: worst white on --brand-fill ${worst.r.toFixed(3)}:1 (${worst.p} -> ${worst.fill})`);
      check(`${name} (self-serve, Q15): white ink at least 4.5:1 on --brand-fill for every one, worst ${worst.r.toFixed(3)}:1 (${worst.p})`, list.length > 0 && low.length === 0, low.slice(0, 4));
      check(`${name} (managed): --brand-fill and --brand-fill-ink are phase 18's rule, unchanged`, list.length > 0 && managed.length === 0, managed.slice(0, 4));
    }
  },

  async picker({ check, S }) {
    for (const size of ['desktop', 'phone']) {
      const { A, fr } = await consoleBrand(S, size);
      const tag = `Portal and brand ${sizeName(size)}`;
      try {
        const got = await fr.evaluate(() => {
          const NS = window.CVPortal;
          const t = NS.state.ws.tenant;
          const btns = Array.from(document.querySelectorAll('.cs-marks .cs-mark[data-action="mark"]'));
          const lock = document.querySelector('.cs-client .lockup svg.mark, .lockup svg.mark');
          const want = NS.brand.markSVG('chevrons', t.logo.letters);
          const tmp = document.createElement('div');
          tmp.innerHTML = want;
          return {
            id: t.id,
            stored: t.logo.type,
            labels: btns.map((b) => b.querySelector('span') && b.querySelector('span').textContent.trim()),
            keys: btns.map((b) => b.getAttribute('data-mark')),
            pressed: btns.filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.getAttribute('data-mark')),
            lockup: lock ? lock.innerHTML : '',
            chevrons: tmp.querySelector('svg').innerHTML
          };
        });
        check(`${tag}: the sample firm is Kestrel Bay and it stores the old key 'wing'`, got.id === 'kestrel-bay' && got.stored === 'wing', [got.id, got.stored]);
        check(`${tag}: 24 mark buttons with the §8 labels in order (${got.labels.length} now)`, JSON.stringify(got.labels) === JSON.stringify(MARKS24.map(([, l]) => l)) && JSON.stringify(got.keys) === JSON.stringify(MARKS24.map(([k]) => k)), got.labels);
        check(`${tag}: exactly one is pressed, Chevrons (${got.pressed.join(', ') || 'none'})`, JSON.stringify(got.pressed) === '["chevrons"]', got.pressed);
        check(`${tag}: the console lockup draws Chevrons`, !!got.lockup && got.lockup === got.chevrons, got.lockup.slice(0, 80));
        await fr.locator('.cs-marks').first().scrollIntoViewIfNeeded();
        await fr.waitForTimeout(200);
        await A.page.screenshot({ path: path.join(L.OUT, `picker-${sizeName(size)}.png`) });
        // Re-based 2026-12-08 (orchestrator fix task, tree 8c207297): since plan 19-14 the self-serve Logo picker writes
        // the Brand Studio draft (NS.studio.draft, 19-11) and the tenant changes only on Publish changes (19-UI-SPEC §8,
        // O34). So pressing Crest must put 'crest' in the draft and leave the stored key 'wing' (investors see nothing
        // yet); pressing Publish changes must then store 'crest'. Same marks, one more step, and the draft leak is caught.
        await T.press(fr, '.cs-mark[data-mark="crest"]');
        await fr.waitForFunction(() => window.CVPortal.studio.draft.get('logo.type') === 'crest', null, { timeout: 5000 }).catch(() => {});
        const drafted = await fr.evaluate(() => ({
          draft: window.CVPortal.studio.draft.get('logo.type'),
          stored: window.CVPortal.state.ws.tenant.logo.type,
          pressed: Array.from(document.querySelectorAll('.cs-mark[aria-pressed="true"]')).map((b) => b.getAttribute('data-mark'))
        }));
        check(`${tag}: pressing Crest puts 'crest' in the Brand Studio draft, presses Crest only, and leaves the stored key 'wing' until Publish`, drafted.draft === 'crest' && drafted.stored === 'wing' && JSON.stringify(drafted.pressed) === '["crest"]', drafted);
        await T.press(fr, '[data-action="studio-publish"]');
        await fr.waitForFunction(() => window.CVPortal.state.ws.tenant.logo.type === 'crest', null, { timeout: 5000 }).catch(() => {});
        const after = await fr.evaluate(() => ({
          stored: window.CVPortal.state.ws.tenant.logo.type,
          draft: window.CVPortal.state.ws.tenant.draft ? Object.keys(window.CVPortal.state.ws.tenant.draft.fields || {}) : [],
          pressed: Array.from(document.querySelectorAll('.cs-mark[aria-pressed="true"]')).map((b) => b.getAttribute('data-mark'))
        }));
        check(`${tag}: Publish changes stores 'crest', empties the draft and presses Crest only`, after.stored === 'crest' && after.draft.length === 0 && JSON.stringify(after.pressed) === '["crest"]', after);
        await T.quiet(check, A, fr);
      } finally {
        await A.context.close();
      }
    }
  }
};

L.runParts(cases, { name: 'BRAND MARKS', unit: 'cases', flag: '--case', browser: true });
