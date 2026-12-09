// gate: browser
// last "BRAND19: PASS (cases run: 10)"
// Plan 19-03 (BR-03, BR-04, BR-05, BR-06, BR-16, BR-29, BR-01): the brand engine of phase 19.
// brand.js and tenants.js run in node vm contexts as mobile-sync.js runs them (window = the context's global, CVPortal {}
// or CVPortal { EDITION: { diy: true } } for the self-serve edition, no document); the browser parts use lib18.framedAt
// (the sandboxed frame that refuses every connection) on diy.html and index.html in Chromium (WebKit is not run: the NOTE
// line says so).
// The start tree is the commit P19_BASE_COMMIT, else the parent of the commit that added this check, else HEAD (only
// before this check is committed); the line "NOTE start tree: ..." says which.
// Cases:
//   directions  DIRECTIONS a and b as 19-03-PLAN's interfaces; tenants.js NS.DEFAULT_DIRECTION is 'b'; lookOf resolves an
//               empty tenant to B's values with density standard, buttons filled, footer { columns, [] }; theme.direction
//               'a' gives A's; a stored valid value is kept and an invalid one replaced; with DEFAULT_DIRECTION set to 'a'
//               in a vm (self-serve) every default switches to A's (template prospectus, pair brygada, header rail, header
//               colour light, phone navigation tabs, gallery grid) and nothing else changes
//   fill        Q15 (19-UI-SPEC §5.4, §21 OQ-8): self-serve derive gives white --brand-fill-ink at 4.5:1 or more for the
//               nine console presets, phase 18's nine FILLS examples (each its exact hex) and 2,000 seeded random
//               primaries, hue kept within 2 degrees; the managed derive (no opts, and { diy: false }) equals the start
//               commit's for the same 2,000 primaries, the presets and the examples; worst ratios before and after printed
//   tokens      self-serve derive adds exactly brand-on-band, band, band-2, band-rule, on-band, on-band-2, band-photo,
//               brand-tint to light and dark (every other token equals the managed derive except brand-fill and
//               brand-fill-ink); graphite band oklch(23% 0.01 60); #7A2E3A's --brand-on-band 5.95:1 +/- 0.05 on it;
//               --band-rule is the accent; Brand color band = the primary at L 0.25, C <= 0.07, on-band >= 10:1 and
//               brand-on-band >= 4.5:1 for 2,000 primaries; apply() writes the tokens on diy.html and not on index.html
//   scrim       scrim(on-band, graphite) 0.86 and scrim(on-band-2, graphite) 0.923 (+/- 0.01; orchestrator decision 2026-12-08:
//               the spec's 0.95 was a measuring error, the linear-light rule reproduces its 0.86), each the least opacity
//               that keeps 4.5:1 over a white and a black pixel (the band laid over the pixel in linear light); textOn(role, tokens) returns a passing theme text colour or null
//   logo        logoContrast: near-black pixels on graphite below 3, white above 10; lockup(t, { dark }) draws
//               logo.darkImage, lockup(t, { compact }) logo.markImage; without them both equal the start commit's
//               output; setFavicon uses logo.icon on diy.html, and index.html (managed) does not
//   suggest     suggestFromImage: a two-colour picture gives a pair near its colours that passes derive's guard; a grey
//               picture gives null; 60 seeded random pictures give null or a passing pair, never a failing one;
//               the same pixels give the same answer
//   fonts       FONTS.bonanova only in the self-serve edition, exactly as the interfaces; the managed FONTS is the start
//               commit's seven; bona-nova.css, the licence, SOURCE.txt and SHA256SUMS lines; in Chromium on diy.html
//               Bona Nova 400 and italic 400 load from <origin>/assets/fonts/files/ and the figures 0-9 with
//               tabular-nums lining-nums have equal advance widths in Bona Nova, Hanken Grotesk and Ysabeau Office;
//               Brygada 1918 shows exactly its known font defect (its own tabular '7' is 600 units, every other figure
//               620; orchestrator decision 2026-12-08), so any other change fails
//   defaults    self-serve: TENANT_TEMPLATE and the samples that stored 'brygada' (Kestrel Bay, Pellbrook) store the
//               direction's pair; Ashwell Ridge keeps franklin and Greywater plex; Kestrel Bay and Pellbrook start from
//               Statement, Ashwell Ridge and Greywater from the direction's standard; no theme object stored; the managed
//               tenants.js data (TENANT_TEMPLATE and TENANTS) equals the start commit's
//   mobile      mobile/src/core/brand.js and tenants.js are sync-core's header plus the web files, and hold DIRECTIONS and
//               DEFAULT_DIRECTION; the data.js and nacha.js copies are sync-core's header plus their sources too
//   layouts     19-26 (L2-L5): LAYOUTS holds the ten layouts in L2 order with L2's labels; mast 'dark' exactly for office,
//               cinematic, nightdesk; mastSurface exactly for office, cinematic, bento, nightdesk; every honours list holds
//               appearance and none headerShape; DEFAULT_LAYOUT 'office'; each css stem names a file under assets/fonts
//               (not asserted: 19-27 adds them in the same wave; a NOTE lists the missing ones); layoutOf maps the stored
//               layout, the old directions a -> quarterly and b -> office, and junk to the default; fontOf gives a FONTS
//               pair for a FONTS key, else the layout's own; self-serve derive for every sample firm x ten layouts gives
//               --lay-accent, --lay-accent-2 (>= 4.5:1 on the variant's ground) and --lay-accent-on-dark,
//               --lay-accent-2-on-dark (>= 4.5:1 on its dark) in light and dark; the managed derive is byte-identical to
//               the start commit's (and to exec-19-26/derive-managed.json when that file exists)
//   NODE_PATH=$(npm root -g) node brand19.js [--case directions,fill,tokens,scrim,logo,suggest,fonts,defaults,mobile,layouts]
// Phase 19 (19-31) re-base: looks A and B are retired (brand.js DIRECTIONS and tenants.js NS.DEFAULT_DIRECTION removed; the
// ten layouts replace them; a stored theme.direction opens its layout through LEGACY_LAYOUT). Each changed assertion, old -> new:
//   directions  "brand.js exports DIRECTIONS a and b; tenants.js sets NS.DEFAULT_DIRECTION = 'b'" -> "neither exists (brand.js
//               exports no DIRECTIONS, tenants.js and brand.js name no DEFAULT_DIRECTION); LEGACY_LAYOUT is { a: quarterly,
//               b: office }"
//               "lookOf({}) is B's values" -> "lookOf({}) is the fixed fallbacks, equal to B's old values (template
//               private-bank, font bonanova, header band, nav graphite, gallery slideshow; density standard, buttons filled,
//               footer { columns, [] }, phoneNav strip) with direction '' and layout office"
//               "theme.direction 'a' gives A's" -> "direction 'a' is kept as 'a' and opens layout quarterly; every other value is
//               the fallback's" (A's own values are covered by the quarterly layout: LAYOUT QUARTERLY and LAYOUTS19)
//               "invalid values are replaced by the standard direction's (phoneNav strip, direction b)" -> "... by the fallbacks
//               (phoneNav strip, direction '')"
//               "with DEFAULT_DIRECTION 'a' every default switches to A's and nothing else changes" -> "with NS.DEFAULT_LAYOUT
//               'quarterly' (the same tenants.js, its one line changed) a new firm opens quarterly: lookOf differs in layout
//               only, and the stored data not at all"
//   defaults    "TENANT_TEMPLATE.font and Kestrel Bay / Pellbrook show the direction's pair 'bonanova'" -> "... show 'layout'
//               (the layout's own type pair; 19-43 a72d2d1e)"; the rest unchanged
//   mobile      "the copies hold DIRECTIONS and DEFAULT_DIRECTION 'b'" -> "the copies hold lookOf, layoutOf, LEGACY_LAYOUT and
//               NS.DEFAULT_LAYOUT = 'office', and neither DIRECTIONS nor DEFAULT_DIRECTION; the vm copy's DEFAULT_LAYOUT is
//               'office'"
// The last line is "BRAND19: PASS (cases run: N)" or "BRAND19: FAIL (cases run: N) - <failed cases>".
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const cp = require('child_process');
const X = require('../../18-ui-overhaul/checks/lib18.js');

const L = X.L;
const T = X.T;
const ROOT = X.ROOT;

/* ---------- the trees ---------- */
let startNote = '';
let startCommit = '';
function addedOn() {
  try {
    const rel = path.relative(ROOT, __filename);
    const added = cp.execFileSync('git', ['-C', ROOT, 'log', '--diff-filter=A', '--format=%H', '--', rel], { encoding: 'utf8' }).trim().split('\n').pop();
    return added ? cp.execFileSync('git', ['-C', ROOT, 'rev-parse', '--short=12', `${added}^`], { encoding: 'utf8' }).trim() : '';
  } catch (e) {
    return '';
  }
}
function start() {
  if (startCommit) return startCommit;
  if (process.env.P19_BASE_COMMIT) {
    startCommit = process.env.P19_BASE_COMMIT;
    startNote = `NOTE start tree: commit ${startCommit} (P19_BASE_COMMIT)`;
  } else if ((startCommit = addedOn())) {
    startNote = `NOTE start tree: commit ${startCommit} (the parent of the commit that added this check)`;
  } else {
    startCommit = cp.execFileSync('git', ['-C', ROOT, 'rev-parse', '--short=12', 'HEAD'], { encoding: 'utf8' }).trim();
    startNote = `NOTE start tree: HEAD ${startCommit} (this check is not committed yet)`;
  }
  console.log(startNote);
  return startCommit;
}
const gitShow = (commit, file) => cp.execFileSync('git', ['-C', ROOT, 'show', `${commit}:assets/js/${file}`], { encoding: 'utf8', maxBuffer: 1 << 26 });
const treeSrc = (file) => fs.readFileSync(path.join(ROOT, 'assets/js', file), 'utf8');

/** Runs the sources in a fresh context as mobile-sync.js does; diy: CVPortal.EDITION = { diy: true }. Returns CVPortal. */
function core(srcs, diy) {
  const sb = { console, setTimeout, clearTimeout, TextEncoder, TextDecoder };
  sb.window = sb;
  sb.CVPortal = diy ? { EDITION: Object.freeze({ id: 'diy', diy: true, managed: false }) } : {};
  vm.createContext(sb);
  srcs.forEach(([name, src]) => vm.runInContext(src, sb, { filename: name }));
  return sb.CVPortal;
}
const planNS = (diy, tenantsSrc) => core([['brand.js', treeSrc('brand.js')], ['tenants.js', tenantsSrc || treeSrc('tenants.js')]], diy);
const startNS = (diy) => {
  const c = start();
  return core([[`brand.js@${c}`, gitShow(c, 'brand.js')], [`tenants.js@${c}`, gitShow(c, 'tenants.js')]], diy);
};
const J = (o) => JSON.stringify(o);

/* ---------- fixtures ---------- */
// The seeded random primaries (the same seed constant and generator are written into brand-marks.js).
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
const RANDOM = randomPrimaries(2000, SEED);
// 18-UI-SPEC "Keeping a garish colour regal": primary -> --brand-fill (as brand-marks.js FILLS)
const FILLS = [
  ['#006C95', '#006C95'], ['#39FF14', '#377B2F'], ['#FF1493', '#A1446A'], ['#FFD400', '#7D6700'], ['#FF6A00', '#A44B1E'],
  ['#7C3AED', '#6D58AC'], ['#00B3A4', '#007A6F'], ['#0B1F3A', '#0B1F3A'], ['#111111', '#111111']
];
/** The console's colour presets (console.js PRESETS: [primary, accent, label]), read from the file. */
function presets() {
  const src = fs.readFileSync(path.join(ROOT, 'assets/js/console.js'), 'utf8');
  const m = src.match(/const PRESETS = \[([\s\S]*?)\n\s*\];/);
  if (!m) return [];
  return Array.from(m[1].matchAll(/\[\s*'(#[0-9A-Fa-f]{6})'\s*,\s*'(#[0-9A-Fa-f]{6})'\s*,\s*'([^']*)'/g)).map((x) => ({ p: x[1], a: x[2], label: x[3] }));
}
const NEW_TOKENS = ['brand-on-band', 'band', 'band-2', 'band-rule', 'on-band', 'on-band-2', 'band-photo', 'brand-tint'];
const BONANOVA = { label: 'Bona Nova & Hanken', note: 'Engraved, private bank', display: "'Bona Nova', Georgia, serif", body: "'Hanken Grotesk', system-ui, sans-serif", css: ['bona-nova', 'hanken-grotesk'], weight: 400, tracking: '0' };
const INTEGRITY = 'sha512-S49NXHbESYg4SCNJUm7OOhcVtG6R3V7Y9MbV1NYX8SdcYM4WjE5C63fWlVJp6vuVBsfpbN4gRTcj1CUtkSzujA==';
const PNG1 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const PNG2 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const PNG3 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
const fn = (B, k) => !!B && typeof B[k] === 'function';
const hueGap = (B, a, b) => Math.abs(((B.toOklch(a).h - B.toOklch(b).h + 540) % 360) - 180);

/** RGBA pixels: a list of [hex, count] runs, alpha 255 unless given as [hex, count, alpha]. */
function pixels(runs) {
  const n = runs.reduce((s, r) => s + r[1], 0);
  const px = new Uint8ClampedArray(n * 4);
  let i = 0;
  for (const [hex, count, alpha] of runs) {
    const v = [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16));
    for (let j = 0; j < count; j++, i += 4) {
      px[i] = v[0];
      px[i + 1] = v[1];
      px[i + 2] = v[2];
      px[i + 3] = alpha == null ? 255 : alpha;
    }
  }
  return px;
}
/** derive's guard for a suggested pair: every report row at its target and white ink 4.5:1 on the fill (self-serve). */
function passes(B, pair) {
  const d = B.derive({ colors: { primary: pair.primary, accent: pair.accent } }, { diy: true });
  const bad = d.report.filter((r) => (r.ratio != null ? r.ratio < r.target : r.delta < r.target)).map((r) => r.key);
  if (B.contrast('#FFFFFF', d.light['brand-fill']) < 4.5) bad.push('fill');
  return bad;
}

const cases = {
  async directions({ check }) {
    const NS = planNS(true);
    const B = NS.brand || {};
    check('brand.js exports no DIRECTIONS (looks A and B retired, 19-31)', !('DIRECTIONS' in B), Object.keys(B).filter((k) => /DIRECTION/.test(k)));
    check('tenants.js and brand.js name no DEFAULT_DIRECTION', !('DEFAULT_DIRECTION' in NS) && !/DEFAULT_DIRECTION/.test(treeSrc('tenants.js')) && !/DEFAULT_DIRECTION|DIRECTIONS/.test(treeSrc('brand.js')), NS.DEFAULT_DIRECTION);
    check("brand.js LEGACY_LAYOUT is { a: 'quarterly', b: 'office' }", J(B.LEGACY_LAYOUT) === J({ a: 'quarterly', b: 'office' }), B.LEGACY_LAYOUT);
    if (!fn(B, 'lookOf') || !fn(B, 'layoutOf')) return check('brand.js exports lookOf and layoutOf', false);
    const FALL = { template: 'private-bank', font: 'bonanova', header: 'band', nav: 'graphite', phoneNav: 'strip', gallery: 'slideshow' };
    const base = { density: 'standard', buttons: 'filled', footer: { layout: 'columns', links: [] } };
    const want = (direction, layout) => Object.assign({ direction, layout }, FALL, base);
    const norm = (o) => J(Object.keys(o || {}).sort().reduce((a, k) => ((a[k] = o[k]), a), {}));
    const empty = B.lookOf({});
    check("lookOf({}) is the fixed fallbacks (B's old values), density standard, buttons filled, footer { columns, [] }, phoneNav strip, direction '', layout office", norm(empty) === norm(want('', 'office')), empty);
    const a = B.lookOf({ theme: { direction: 'a' } });
    check("lookOf({ theme: { direction: 'a' } }) keeps direction 'a', opens quarterly, every other value the fallback's", norm(a) === norm(want('a', 'quarterly')), a);
    const b = B.lookOf({ theme: { direction: 'b' } });
    check("lookOf({ theme: { direction: 'b' } }) keeps direction 'b', opens office", norm(b) === norm(want('b', 'office')), b);
    const kept = B.lookOf({ theme: { header: 'centered', phoneNav: 'menu', density: 'generous', buttons: 'outlined', gallery: 'grid', footer: { layout: 'single', links: [{ label: 'Terms', href: 'https://example.com/t' }] } }, font: 'plex' });
    check('stored valid values are kept (header centered, phone menu, density generous, buttons outlined, gallery grid, footer single, font plex)', kept.header === 'centered' && kept.phoneNav === 'menu' && kept.density === 'generous' && kept.buttons === 'outlined' && kept.gallery === 'grid' && kept.footer.layout === 'single' && kept.footer.links.length === 1 && kept.font === 'plex', kept);
    const tabs = B.lookOf({ theme: { phoneNav: 'tabs' } });
    check("a stored phoneNav 'tabs' is kept", tabs.phoneNav === 'tabs', tabs);
    const bad = B.lookOf({ theme: { header: 'zigzag', phoneNav: 9, density: 'huge', direction: 'q' }, font: 'nope' });
    check("invalid stored values are replaced by the fallbacks (header band, phoneNav strip, density standard, direction '', layout office, font bonanova)", bad.header === 'band' && bad.phoneNav === 'strip' && bad.density === 'standard' && bad.direction === '' && bad.layout === 'office' && bad.font === 'bonanova', bad);
    // the switch: the same tenants.js with NS.DEFAULT_LAYOUT 'quarterly'
    const src = treeSrc('tenants.js');
    const swapped = src.replace("NS.DEFAULT_LAYOUT = 'office';", "NS.DEFAULT_LAYOUT = 'quarterly';");
    check("tenants.js holds the line NS.DEFAULT_LAYOUT = 'office'; exactly once", swapped !== src && src.split("NS.DEFAULT_LAYOUT = 'office';").length === 2);
    const NA = planNS(true, swapped);
    const tA = NA.TENANT_TEMPLATE;
    const tB = NS.TENANT_TEMPLATE;
    const lA = NA.brand.lookOf(tA);
    const lB = B.lookOf(tB);
    const diff = Object.keys(lB).filter((k) => J(lA[k]) !== J(lB[k])).sort();
    console.log(`MEASURE new firm, office: ${J(lB)}`);
    console.log(`MEASURE new firm, quarterly: ${J(lA)}`);
    check("with DEFAULT_LAYOUT 'quarterly' a new firm opens quarterly (lookOf and layoutOf)", lA.layout === 'quarterly' && NA.brand.layoutOf(tA).layout === 'quarterly' && lB.layout === 'office', lA);
    check('and nothing else in lookOf differs (layout only)', J(diff) === J(['layout']), diff);
    const other = [tA].concat(NA.TENANTS).filter((t, i) => J(t) !== J([tB].concat(NS.TENANTS)[i])).map((t) => t.id);
    check('the stored data does not differ', other.length === 0, other);
  },

  async fill({ check }) {
    const B = planNS(true).brand;
    const SB = startNS(false).brand;
    const PR = presets();
    check(`the console's nine colour presets are read from console.js (${PR.length})`, PR.length === 9, PR);
    const firms = PR.map((p) => ({ name: `preset ${p.label} ${p.p}`, p: p.p, a: p.a })).concat(FILLS.map(([h]) => ({ name: `example ${h}`, p: h, a: '#77B6CA' }))).concat(RANDOM.map((h) => ({ name: h, p: h, a: '#77B6CA' })));
    let worstBefore = { r: 99 };
    let worstBeforeInk = { r: 99 };
    let worstAfter = { r: 99 };
    const fails = [];
    const hue = [];
    const ink = [];
    const managed = [];
    const dk = [];
    for (const f of firms) {
      const t = { colors: { primary: f.p, accent: f.a } };
      const was = SB.derive(t);
      const wr = SB.contrast('#FFFFFF', was.light['brand-fill']);
      if (wr < worstBefore.r) worstBefore = { r: wr, p: f.p, fill: was.light['brand-fill'] };
      const wi = SB.contrast(was.light['brand-fill-ink'], was.light['brand-fill']);
      if (wi < worstBeforeInk.r) worstBeforeInk = { r: wi, p: f.p, fill: was.light['brand-fill'], ink: was.light['brand-fill-ink'] };
      const d = B.derive(t, { diy: true });
      const fill = d.light['brand-fill'];
      const r = B.contrast('#FFFFFF', fill);
      if (r < worstAfter.r) worstAfter = { r, p: f.p, fill };
      if (r < 4.5) fails.push(`${f.name}: ${fill} ${r.toFixed(3)}`);
      if (d.light['brand-fill-ink'] !== '#FFFFFF') ink.push(`${f.name}: ink ${d.light['brand-fill-ink']}`);
      if (B.normHex(fill) !== B.normHex(was.light['brand-fill']) && hueGap(B, fill, was.light['brand-fill']) > 2) hue.push(`${f.name}: ${was.light['brand-fill']} -> ${fill}`);
      if (d.dark['brand-fill'] !== fill || d.dark['brand-fill-ink'] !== d.light['brand-fill-ink']) dk.push(f.name);
      const m = B.derive(t);
      const m2 = B.derive(t, { diy: false });
      const strip = (x) => J({ light: x.light, dark: x.dark, paper: x.paper, report: x.report, primary: x.primary, accent: x.accent });
      if (strip(m) !== strip(was) || strip(m2) !== strip(was)) managed.push(f.name);
    }
    console.log(`MEASURE before (start commit, any edition): worst white on --brand-fill ${worstBefore.r.toFixed(3)}:1 (${worstBefore.p} -> ${worstBefore.fill}); worst --brand-fill-ink on it ${worstBeforeInk.r.toFixed(3)}:1 (${worstBeforeInk.p} -> ${worstBeforeInk.fill}, ink ${worstBeforeInk.ink})`);
    console.log(`MEASURE after (self-serve): worst white on --brand-fill ${worstAfter.r.toFixed(3)}:1 (${worstAfter.p} -> ${worstAfter.fill}) over ${firms.length} primaries`);
    check(`self-serve: white on --brand-fill >= 4.5:1 for the 9 presets, 9 examples and 2,000 seeded primaries (worst ${worstAfter.r.toFixed(3)})`, fails.length === 0 && firms.length === 2018, fails.slice(0, 5));
    check('self-serve: --brand-fill-ink is white for every one', ink.length === 0, ink.slice(0, 5));
    check('self-serve: a darkened fill keeps its hue within 2 degrees', hue.length === 0, hue.slice(0, 5));
    check('self-serve: dark --brand-fill and --brand-fill-ink are the light values', dk.length === 0, dk.slice(0, 5));
    const ex = FILLS.filter(([h, want]) => B.derive({ colors: { primary: h, accent: '#77B6CA' } }, { diy: true }).light['brand-fill'] !== want);
    check("self-serve: phase 18's nine examples keep their exact hex", ex.length === 0, ex);
    check('managed (no opts and { diy: false }): derive equals the start commit\'s for all 2,018 primaries', managed.length === 0, managed.slice(0, 5));
  },

  async tokens({ check, S }) {
    const B = planNS(true).brand;
    const band = B.oklch(0.23, 0.01, 60);
    const t = { colors: { primary: '#7A2E3A', accent: '#B38B59' } };
    const m = B.derive(t);
    const d = B.derive(t, { diy: true });
    // 19-26: the four --lay-accent tokens are case layouts' (L5); this case holds the band and tint tokens of 19-03.
    const added = (side) => Object.keys(d[side]).filter((k) => !(k in m[side]) && !/^lay-/.test(k));
    const changed = (side) => Object.keys(m[side]).filter((k) => d[side][k] !== m[side][k]);
    check(`light gains exactly ${NEW_TOKENS.join(', ')} (${added('light').join(', ')})`, J(added('light').sort()) === J(NEW_TOKENS.slice().sort()), added('light'));
    check(`dark gains exactly the same eight (${added('dark').join(', ')})`, J(added('dark').sort()) === J(NEW_TOKENS.slice().sort()), added('dark'));
    check('paper gains none; the managed derive has none of the eight', added('paper').length === 0 && NEW_TOKENS.every((k) => !(k in m.light) && !(k in m.dark)), added('paper'));
    const ch = changed('light').concat(changed('dark').map((k) => 'dark ' + k)).concat(changed('paper').map((k) => 'paper ' + k)).filter((k) => !/^(dark )?brand-fill(-ink)?$/.test(k));
    check('every other token equals the managed derive (only brand-fill and brand-fill-ink may move)', ch.length === 0, ch);
    for (const nav of [undefined, 'light', 'graphite']) {
      const x = B.derive(Object.assign({}, t, nav ? { theme: { nav } } : {}), { diy: true }).light;
      const r = B.contrast(x['brand-on-band'], x.band);
      console.log(`MEASURE nav ${nav || '(unset, B standard)'}: --band ${x.band}, --brand-on-band ${x['brand-on-band']} ${r.toFixed(3)}:1, --on-band ${B.contrast(x['on-band'], x.band).toFixed(2)}:1, --on-band-2 ${B.contrast(x['on-band-2'], x.band).toFixed(2)}:1, --band-2 ${x['band-2']}, --band-photo ${x['band-photo']}, --band-rule ${x['band-rule']}, --brand-tint ${x['brand-tint']}`);
      check(`nav ${nav || 'unset'}: --band is graphite oklch(23% 0.01 60) ${band} (${x.band})`, x.band === band, x.band);
      check(`nav ${nav || 'unset'}: #7A2E3A's --brand-on-band on graphite ${r.toFixed(3)}:1 is 5.95:1 +/- 0.05`, Math.abs(r - 5.95) <= 0.05, x['brand-on-band']);
      check(`nav ${nav || 'unset'}: --band-rule is the accent #B38B59; --on-band >= 10:1 on the band`, x['band-rule'] === '#B38B59' && B.contrast(x['on-band'], x.band) >= 10, [x['band-rule'], x['on-band']]);
    }
    const bad = [];
    let low = { r: 99 };
    let lowB = { r: 99 };
    for (const p of RANDOM) {
      const x = B.derive({ colors: { primary: p, accent: '#77B6CA' }, theme: { nav: 'brand' } }, { diy: true });
      const o = B.toOklch(p);
      const want = B.oklch(0.25, Math.min(o.c, 0.07), o.h);
      for (const side of ['light', 'dark']) {
        const y = x[side];
        const r = B.contrast(y['on-band'], y.band);
        const rb = B.contrast(y['brand-on-band'], y.band);
        if (r < low.r) low = { r, p };
        if (rb < lowB.r) lowB = { r: rb, p };
        if (y.band !== want || r < 10 || rb < 4.5 || B.contrast(y['on-band-2'], y.band) < 4.5) bad.push(`${p} ${side}: band ${y.band} (want ${want}) on-band ${r.toFixed(2)} brand-on-band ${rb.toFixed(2)}`);
      }
    }
    console.log(`MEASURE Brand color band over 2,000 primaries: worst --on-band ${low.r.toFixed(2)}:1 (${low.p}), worst --brand-on-band ${lowB.r.toFixed(2)}:1 (${lowB.p})`);
    check('Brand color band: the primary at L 0.25, C <= 0.07; on-band >= 10:1, on-band-2 and brand-on-band >= 4.5:1, light and dark, 2,000 primaries', bad.length === 0, bad.slice(0, 4));
    // apply() in the two editions
    for (const page of ['diy.html', 'index.html']) {
      const { A, fr } = await X.framedAt(S, 'desktop', { page });
      try {
        const got = await fr.evaluate(() => {
          const NS = window.CVPortal;
          const t = { name: 'Tokens', colors: { primary: '#7A2E3A', accent: '#B38B59' } };
          NS.brand.apply(t);
          return document.getElementById('cv-brand-tokens').textContent;
        });
        const has = NEW_TOKENS.filter((k) => new RegExp(`--${k}:`).test(got));
        if (page === 'diy.html') check(`diy.html: apply() writes the eight tokens in light and dark (${has.length})`, has.length === 8 && (got.match(/--band:/g) || []).length === 3, has);
        else check(`index.html (managed): apply() writes none of the eight (${has.join(', ') || 'none'})`, has.length === 0, has);
        check(`${page}: no script error`, A.errors.length === 0, A.errors.slice(0, 3));
      } finally {
        await A.context.close();
      }
    }
  },

  async scrim({ check }) {
    const B = planNS(true).brand;
    if (!fn(B, 'scrim') || !fn(B, 'textOn')) return check('brand.js exports scrim and textOn', false);
    const band = B.oklch(0.23, 0.01, 60);
    const tk = B.derive({ colors: { primary: '#7A2E3A', accent: '#B38B59' } }, { diy: true }).light;
    const s1 = B.scrim(tk['on-band'], band);
    const s2 = B.scrim(tk['on-band-2'], band);
    console.log(`MEASURE scrim on graphite: on-band ${s1}, on-band-2 ${s2}`);
    check(`scrim(on-band, graphite) ${s1} is 0.86 +/- 0.01`, Math.abs(s1 - 0.86) <= 0.0101, s1);
    check(`scrim(on-band-2, graphite) ${s2} is 0.923 +/- 0.01 (linear light)`, Math.abs(s2 - 0.923) <= 0.0101, s2);
    // the definition, measured here independently: the band laid over a white and a black pixel in linear light
    // (relative luminance a * band + (1 - a) * pixel), the text's WCAG ratio against each
    const lum = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4))).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
    const ratio = (x, y) => (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
    const holds = (txt, a) => [1, 0].every((px) => ratio(lum(txt), a * lum(band) + (1 - a) * px) >= 4.5);
    check('at the returned opacity the text keeps 4.5:1 over white and black; 0.01 less does not', holds(tk['on-band'], s1) && !holds(tk['on-band'], s1 - 0.01) && holds(tk['on-band-2'], s2) && !holds(tk['on-band-2'], s2 - 0.01), [s1, s2]);
    check('opacity has two decimals', Math.round(s1 * 100) === s1 * 100 && Math.round(s2 * 100) === s2 * 100, [s1, s2]);
    const roles = ['paper', 'plate', 'rail', 'tint', 'band', 'brand'];
    const got = Object.fromEntries(roles.map((r) => [r, B.textOn(r, tk)]));
    console.log(`MEASURE textOn: ${J(got)}`);
    const bgOf = { band: tk.band, brand: tk['brand-fill'] };
    check('textOn(band) and textOn(brand) return a colour at 4.5:1 or more on --band and --brand-fill', !!got.band && !!got.brand && B.contrast(got.band, bgOf.band) >= 4.5 && B.contrast(got.brand, bgOf.brand) >= 4.5, got);
    check('textOn(paper, plate, rail, tint) each return a theme colour', ['paper', 'plate', 'rail', 'tint'].every((r) => /^#[0-9A-F]{6}$/.test(got[r] || '')), got);
    const grey = Object.assign({}, tk, { band: '#777777', 'on-band': '#8A8A8A', 'on-band-2': '#999999', fg: '#6E6E6E', 'fg-2': '#808080', 'brand-fill-ink': '#888888' });
    check('textOn returns null when no theme text colour passes on that role', B.textOn('band', grey) === null, B.textOn('band', grey));
  },

  async logo({ check, S }) {
    const B = planNS(true).brand;
    const SB = startNS(false).brand;
    if (!fn(B, 'logoContrast')) return check('brand.js exports logoContrast', false);
    const band = B.oklch(0.23, 0.01, 60);
    const dark = B.logoContrast(pixels([['#141414', 900], ['#FFFFFF', 300, 0]]), band);
    const white = B.logoContrast(pixels([['#FFFFFF', 900], ['#000000', 300, 40]]), band);
    console.log(`MEASURE logoContrast on graphite: near-black logo ${dark}, white logo ${white}`);
    check(`a near-black logo on graphite measures below 3 (${dark})`, typeof dark === 'number' && dark < 3, dark);
    check(`a white logo on graphite measures above 10 (${white}); transparent pixels are not counted`, typeof white === 'number' && white > 10, white);
    const tenants = [
      { name: 'Ridge Capital', shortName: 'Ridge', tagline: 'Capital', logo: { type: 'crest', letters: 'RC' } },
      { name: 'Ridge Capital', logo: { type: 'image', image: PNG1, plate: true } }
    ];
    const same = [];
    for (const t of tenants) for (const o of [undefined, {}, { compact: true }]) if (B.lockup(t, o) !== SB.lockup(t, o)) same.push(`${t.logo.type} ${J(o)}`);
    check("without darkImage or markImage, lockup equals the start commit's output (no option, {}, { compact })", same.length === 0, same);
    const t = { name: 'Ridge <Capital>', logo: { type: 'image', image: PNG1, darkImage: PNG2, markImage: PNG3 } };
    const dk = B.lockup(t, { dark: true });
    const cm = B.lockup(t, { compact: true });
    check('lockup(t, { dark: true }) draws logo.darkImage', dk.indexOf(PNG2) >= 0 && dk.indexOf(PNG1) < 0 && /alt="Ridge &lt;Capital&gt;"/.test(dk), dk.slice(0, 120));
    check('lockup(t, { compact: true }) draws logo.markImage', cm.indexOf(PNG3) >= 0 && cm.indexOf(PNG1) < 0, cm.slice(0, 120));
    check('lockup(t) without options draws the image as today', B.lockup(t) === SB.lockup(t), B.lockup(t).slice(0, 120));
    const MB = planNS(false).brand;
    check('managed: lockup(t, { dark: true }) ignores darkImage', MB.lockup(t, { dark: true }) === SB.lockup(t, { dark: true }), MB.lockup(t, { dark: true }).slice(0, 120));
    check('a darkImage that is not a picture data URL is not drawn', B.lockup({ name: 'X', logo: { type: 'crest', darkImage: 'javascript:alert(1)' } }, { dark: true }) === SB.lockup({ name: 'X', logo: { type: 'crest', darkImage: 'javascript:alert(1)' } }, { dark: true }));
    for (const page of ['diy.html', 'index.html']) {
      const { A, fr } = await X.framedAt(S, 'desktop', { page });
      try {
        const got = await fr.evaluate((icon) => {
          const NS = window.CVPortal;
          const t = { name: 'Icon Co', colors: { primary: '#7A2E3A', accent: '#B38B59' }, logo: { type: 'crest', letters: 'IC' } };
          NS.brand.apply(t);
          const before = document.querySelector('link[rel="icon"]').href;
          NS.brand.apply(Object.assign({}, t, { logo: Object.assign({}, t.logo, { icon }) }));
          const after = document.querySelector('link[rel="icon"]').href;
          return { before, after };
        }, PNG1);
        if (page === 'diy.html') {
          check('diy.html: setFavicon uses logo.icon when present', got.after === PNG1, got.after.slice(0, 60));
          check('diy.html: without logo.icon the derived mark favicon stays', /^data:image\/svg\+xml,/.test(got.before), got.before.slice(0, 60));
        } else check('index.html (managed): logo.icon is not used', got.after === got.before && /^data:image\/svg\+xml,/.test(got.after), got.after.slice(0, 60));
        check(`${page}: no script error`, A.errors.length === 0, A.errors.slice(0, 3));
      } finally {
        await A.context.close();
      }
    }
  },

  async suggest({ check }) {
    const B = planNS(true).brand;
    if (!fn(B, 'suggestFromImage')) return check('brand.js exports suggestFromImage', false);
    const two = pixels([['#7A2E3A', 5000], ['#B38B59', 2600], ['#F4F1ED', 3000], ['#101010', 800]]);
    const s = B.suggestFromImage(two);
    console.log(`MEASURE two-colour picture -> ${J(s)}`);
    check('a picture of #7A2E3A and #B38B59 (with white and black) suggests a pair', !!s && /^#[0-9A-F]{6}$/.test(s.primary || '') && /^#[0-9A-F]{6}$/.test(s.accent || ''), s);
    if (s) {
      check(`its primary keeps #7A2E3A's hue within 8 degrees (${hueGap(B, s.primary, '#7A2E3A').toFixed(1)})`, hueGap(B, s.primary, '#7A2E3A') <= 8, s.primary);
      check("the pair passes derive's guard (every report row, white on the fill)", passes(B, s).length === 0, passes(B, s));
    }
    check('the same pixels give the same answer', J(B.suggestFromImage(two)) === J(s));
    const grey = pixels([['#808080', 4000], ['#F0F0F0', 3000], ['#202020', 3000]]);
    check('a grey picture gives null', B.suggestFromImage(grey) === null, B.suggestFromImage(grey));
    check('an empty or fully transparent picture gives null', B.suggestFromImage(new Uint8ClampedArray(0)) === null && B.suggestFromImage(pixels([['#7A2E3A', 500, 0]])) === null);
    const r = mulberry32(SEED + 1);
    const failing = [];
    let nulls = 0;
    for (let i = 0; i < 60; i++) {
      const runs = [];
      const k = 2 + Math.floor(r() * 5);
      for (let j = 0; j < k; j++) runs.push(['#' + Math.floor(r() * 0x1000000).toString(16).padStart(6, '0').toUpperCase(), 200 + Math.floor(r() * 3000)]);
      const out = B.suggestFromImage(pixels(runs));
      if (out === null) nulls++;
      else if (passes(B, out).length) failing.push(`${J(runs.map((x) => x[0]))} -> ${J(out)}: ${passes(B, out).join(', ')}`);
    }
    console.log(`MEASURE 60 random pictures: ${60 - nulls} pairs, ${nulls} null`);
    check('60 seeded random pictures: every suggestion passes the guard (null allowed, never a failing pair)', failing.length === 0 && nulls < 60, failing.slice(0, 3));
  },

  async fonts({ check, S }) {
    const B = planNS(true).brand;
    const MB = planNS(false).brand;
    const SB = startNS(false).brand;
    check('self-serve FONTS.bonanova is exactly the interfaces\' entry', J(B.FONTS.bonanova) === J(BONANOVA), B.FONTS.bonanova);
    check('self-serve FONTS: the start commit\'s seven in order, then bonanova', J(Object.keys(B.FONTS)) === J(Object.keys(SB.FONTS).concat(['bonanova'])), Object.keys(B.FONTS));
    check("managed FONTS is the start commit's seven, every entry equal", J(MB.FONTS) === J(SB.FONTS), Object.keys(MB.FONTS));
    const F = path.join(ROOT, 'assets/fonts');
    const css = fs.existsSync(path.join(F, 'bona-nova.css')) ? fs.readFileSync(path.join(F, 'bona-nova.css'), 'utf8') : '';
    const named = Array.from(css.matchAll(/url\(files\/([a-z0-9-]+\.woff2)\)/g)).map((m) => m[1]);
    console.log(`NOTE bona-nova.css names ${named.length} files`);
    check("bona-nova.css: 'Bona Nova' 400 normal and italic, swap, every file present", named.length === 14 && named.every((f) => fs.existsSync(path.join(F, 'files', f))) && /font-family: 'Bona Nova'/.test(css) && /font-style: italic/.test(css) && !/font-weight: (?!400)/.test(css) && !/https?:/.test(css), named);
    const sums = fs.existsSync(path.join(F, 'SHA256SUMS')) ? fs.readFileSync(path.join(F, 'SHA256SUMS'), 'utf8') : '';
    const crypto = require('crypto');
    const wrong = named.filter((f) => sums.indexOf(`${crypto.createHash('sha256').update(fs.readFileSync(path.join(F, 'files', f))).digest('hex')}  files/${f}`) < 0);
    check('SHA256SUMS holds each Bona Nova file with its SHA-256', named.length > 0 && wrong.length === 0, wrong);
    const src = fs.existsSync(path.join(F, 'SOURCE.txt')) ? fs.readFileSync(path.join(F, 'SOURCE.txt'), 'utf8') : '';
    check('SOURCE.txt names @fontsource/bona-nova@5.3.1 with the 19-UI-SPEC §20 integrity', src.indexOf('@fontsource/bona-nova@5.3.1') >= 0 && src.indexOf(INTEGRITY) >= 0);
    const lic = path.join(F, 'licenses', 'bona-nova.txt');
    const lt = fs.existsSync(lic) ? fs.readFileSync(lic, 'utf8') : '';
    check('licenses/bona-nova.txt: the SIL Open Font License, first line a copyright line', lt.includes('SIL Open Font License') && /^(Copyright|©)/.test(lt), lt.split('\n')[0]);
    const { A, fr, origin } = await X.framedAt(S, 'desktop', { page: 'diy.html' });
    try {
      const got = await fr.evaluate(async (origin) => {
        const NS = window.CVPortal;
        NS.brand.apply({ name: 'Fonts', colors: { primary: '#7A2E3A', accent: '#B38B59' }, font: 'bonanova' });
        for (const st of ['bona-nova', 'hanken-grotesk']) {
          const want = new URL(`assets/fonts/${st}.css`, location.href).href;
          for (let i = 0; i < 100; i++) {
            const l = Array.from(document.querySelectorAll('link[rel="stylesheet"]')).find((x) => x.href === want);
            let ok = false;
            try {
              ok = !!(l && l.sheet && l.sheet.cssRules.length);
            } catch (e) {
              ok = false;
            }
            if (ok) break;
            await new Promise((r) => setTimeout(r, 50));
          }
        }
        const fams = ['Bona Nova', 'Hanken Grotesk', 'Brygada 1918', 'Ysabeau Office'];
        const loads = {};
        for (const f of fams) {
          const a = await document.fonts.load(`400 40px "${f}"`, '0123456789');
          loads[f] = a.filter((x) => x.status === 'loaded').length;
        }
        loads['Bona Nova italic'] = (await document.fonts.load(`italic 400 40px "Bona Nova"`, '0123456789')).filter((x) => x.status === 'loaded' && x.style === 'italic').length;
        const widths = {};
        for (const f of fams) {
          widths[f] = '0123456789'.split('').map((d) => {
            const s = document.createElement('span');
            s.textContent = d;
            s.style.cssText = `font-family:"${f}";font-size:40px;font-weight:400;font-variant-numeric:tabular-nums lining-nums;position:absolute;left:-9999px;white-space:pre`;
            document.body.appendChild(s);
            const w = s.getBoundingClientRect().width;
            s.remove();
            return Math.round(w * 1000) / 1000;
          });
        }
        const files = performance.getEntriesByType('resource').map((e) => e.name).filter((n) => n.startsWith(origin + '/assets/fonts/files/bona-nova-')).map((n) => n.slice(origin.length));
        return { loads, widths, files, display: getComputedStyle(document.documentElement).getPropertyValue('--font-display').trim() };
      }, origin);
      console.log(`MEASURE figure widths at 40px: ${Object.entries(got.widths).map(([f, w]) => `${f} ${[...new Set(w)].join('/')}`).join('; ')}`);
      check(`diy.html: apply(bonanova) sets --font-display to Bona Nova (${got.display})`, got.display === BONANOVA.display, got.display);
      check(`Bona Nova 400 and italic 400 load from <origin>/assets/fonts/files/ (${got.files.join(', ')})`, got.loads['Bona Nova'] > 0 && got.loads['Bona Nova italic'] > 0 && got.files.some((f) => /bona-nova-latin-400-normal\.woff2$/.test(f)) && got.files.some((f) => /bona-nova-latin-400-italic\.woff2$/.test(f)), got);
      for (const f of ['Bona Nova', 'Hanken Grotesk', 'Ysabeau Office']) check(`${f}: loaded, and the figures 0-9 have one advance width with tabular-nums lining-nums (${[...new Set(got.widths[f])].join(', ')})`, got.loads[f] > 0 && new Set(got.widths[f]).size === 1, got.widths[f]);
      // Brygada 1918's known font defect: at 40px, '7' is 600/1000 em (24px) and every other figure 620/1000 em (24.8px)
      const bw = got.widths['Brygada 1918'];
      const defect = bw.every((w, i) => Math.abs(w - (i === 7 ? 24 : 24.8)) <= 0.05);
      check(`Brygada 1918: loaded, and its tabular figures show exactly the known font defect ('7' ${bw[7]}, the others ${[...new Set(bw.filter((w, i) => i !== 7))].join(', ')}; want 24 and 24.8 at 40px)`, got.loads['Brygada 1918'] > 0 && defect, bw);
      check('no script error; no outside request', A.errors.length === 0 && A.p10.outside.length === 0, A.errors.concat(A.p10.outside).slice(0, 3));
    } finally {
      await A.context.close();
    }
  },

  async defaults({ check }) {
    const NS = planNS(true);
    const B = NS.brand;
    const SN = startNS(false);
    const MN = planNS(false);
    check("managed: TENANT_TEMPLATE and TENANTS equal the start commit's", J(MN.TENANT_TEMPLATE) === J(SN.TENANT_TEMPLATE) && J(MN.TENANTS) === J(SN.TENANTS));
    const want = 'layout';
    check(`self-serve: TENANT_TEMPLATE.font is the layout's own pair '${want}' (${NS.TENANT_TEMPLATE.font})`, NS.TENANT_TEMPLATE.font === want, NS.TENANT_TEMPLATE.font);
    const was = Object.fromEntries(SN.TENANTS.map((t) => [t.id, t.font]));
    const fonts = NS.TENANTS.filter((t) => t.sample).map((t) => `${t.id} ${was[t.id]} -> ${t.font}`);
    console.log(`NOTE sample fonts (self-serve): ${fonts.join(', ')}`);
    const by = Object.fromEntries(NS.TENANTS.map((t) => [t.id, t]));
    check("self-serve: Kestrel Bay and Pellbrook (stored 'brygada') show 'layout'; Ashwell Ridge keeps franklin, Greywater plex", by['kestrel-bay'] && by['kestrel-bay'].font === 'layout' && by.pellbrook && by.pellbrook.font === 'layout' && by['ashwell-ridge'] && by['ashwell-ridge'].font === 'franklin' && by.greywater && by.greywater.font === 'plex', fonts);
    if (!fn(B, 'lookOf')) return check('brand.js exports lookOf', false);
    const tpl = Object.fromEntries(['kestrel-bay', 'pellbrook', 'ashwell-ridge', 'greywater'].map((id) => [id, by[id] ? B.lookOf(by[id]).template : '(none)']));
    console.log(`NOTE sample templates (self-serve): ${J(tpl)}`);
    check('Kestrel Bay and Pellbrook start from Statement; Ashwell Ridge and Greywater from the fallback (private-bank)', J(tpl) === J({ 'kestrel-bay': 'statement', pellbrook: 'statement', 'ashwell-ridge': 'private-bank', greywater: 'private-bank' }), tpl);
    const themed = [NS.TENANT_TEMPLATE].concat(NS.TENANTS).filter((t) => 'theme' in t).map((t) => t.id);
    check('no theme object is stored by default', themed.length === 0, themed);
    const other = NS.TENANTS.filter((t) => J(Object.assign({}, t, { font: null, pages: null })) !== J(Object.assign({}, SN.TENANTS.find((x) => x.id === t.id), { font: null, pages: null }))).map((t) => t.id);
    check('self-serve: nothing else in the sample data changes', other.length === 0 && NS.TENANTS.length === SN.TENANTS.length, other);
  },

  async layouts({ check }) {
    const NS = planNS(true);
    const B = NS.brand || {};
    const KEYS = ['office', 'cinematic', 'bento', 'quarterly', 'split', 'monolith', 'atrium', 'gallery', 'nightdesk', 'timeline'];
    const LABELS = ['Private Office', 'Cinematic', 'Bento', 'Quarterly', 'Split Screen', 'Monolith', 'Atrium', 'Gallery', 'Night Desk', 'Timeline'];
    const LY = B.LAYOUTS;
    check(`LAYOUTS keys are the L2 order (${LY ? Object.keys(LY).join(',') : 'missing'})`, !!LY && J(Object.keys(LY)) === J(KEYS));
    if (!LY || !fn(B, 'layoutOf') || !fn(B, 'fontOf')) return check('brand.js exports LAYOUTS, layoutOf and fontOf', false);
    check('each label is L2\'s', J(KEYS.map((k) => LY[k] && LY[k].label)) === J(LABELS), KEYS.map((k) => LY[k] && LY[k].label));
    const FIELDS = ['label', 'note', 'mock', 'display', 'body', 'css', 'weight', 'tracking', 'scheme', 'ground', 'dark', 'alt', 'mastSurface', 'mast', 'phoneNav', 'honours'];
    const miss = KEYS.filter((k) => FIELDS.some((f) => !(f in LY[k])));
    check('every layout carries label, note, mock, its type pair, scheme, ground, dark, alt, mastSurface, mast, phoneNav and honours', miss.length === 0, miss);
    check("mast 'dark' exactly for office, cinematic and nightdesk", J(KEYS.filter((k) => LY[k].mast === 'dark')) === J(['office', 'cinematic', 'nightdesk']) && KEYS.every((k) => LY[k].mast === 'dark' || LY[k].mast === 'light'));
    check('mastSurface exactly for office, cinematic, bento and nightdesk', J(KEYS.filter((k) => LY[k].mastSurface === true)) === J(['office', 'cinematic', 'bento', 'nightdesk']));
    check('every honours list holds appearance and none holds headerShape; headerColor exactly where mastSurface', KEYS.every((k) => Array.isArray(LY[k].honours) && LY[k].honours.includes('appearance') && !LY[k].honours.includes('headerShape') && LY[k].honours.includes('headerColor') === LY[k].mastSurface));
    check("scheme 'dark' only for nightdesk; phoneNav 'menu' for all ten", J(KEYS.filter((k) => LY[k].scheme === 'dark')) === J(['nightdesk']) && KEYS.every((k) => LY[k].phoneNav === 'menu'));
    check("NS.DEFAULT_LAYOUT is 'office'", NS.DEFAULT_LAYOUT === 'office', NS.DEFAULT_LAYOUT);
    check("LEGACY_LAYOUT is { a: 'quarterly', b: 'office' }", J(B.LEGACY_LAYOUT) === J({ a: 'quarterly', b: 'office' }), B.LEGACY_LAYOUT);
    const stems = Array.from(new Set(KEYS.flatMap((k) => LY[k].css)));
    const absent = stems.filter((s) => !fs.existsSync(path.join(ROOT, 'assets/fonts', s + '.css')));
    console.log(`NOTE font stylesheets not yet in assets/fonts (19-27 adds them): ${absent.length ? absent.join(', ') : 'none'}`);
    check('every css stem is a plain file stem', stems.every((s) => /^[a-z0-9-]+$/.test(s)), stems);
    const lo = (t) => {
      try {
        return B.layoutOf(t).layout;
      } catch (e) {
        return 'THREW ' + e.message;
      }
    };
    const cases = [
      [{}, 'office'], [{ theme: { layout: 'bento' } }, 'bento'], [{ theme: { direction: 'a' } }, 'quarterly'], [{ theme: { direction: 'b' } }, 'office'],
      [{ theme: { layout: 'x', direction: 'b' } }, 'office'], [{ theme: { layout: 42 } }, 'office'], [null, 'office'], [{ theme: 'junk' }, 'office'], [{ theme: { layout: 'toString' } }, 'office']
    ];
    const wrong = cases.filter(([t, want]) => lo(t) !== want).map(([t, want]) => `${J(t)} -> ${lo(t)} (want ${want})`);
    check('layoutOf: {} default, stored layout kept, direction a -> quarterly, b -> office, junk -> default, never throws', wrong.length === 0, wrong);
    const pairOf = (k) => J([LY[k].display, LY[k].body, LY[k].css, LY[k].weight, LY[k].tracking]);
    const fpair = (f) => J([f.display, f.body, f.css, f.weight, f.tracking]);
    check("fontOf: font 'franklin' gives FONTS.franklin", B.fontOf({ font: 'franklin', theme: { layout: 'bento' } }) === B.FONTS.franklin);
    check("fontOf: font 'layout' and font 'nope' give the layout's pair", fpair(B.fontOf({ font: 'layout', theme: { layout: 'gallery' } })) === pairOf('gallery') && fpair(B.fontOf({ font: 'nope', theme: { layout: 'split' } })) === pairOf('split') && fpair(B.fontOf({})) === pairOf('office'));
    const lf = B.layoutOf({ font: 'layout', theme: { layout: 'atrium', phoneNav: 'tabs' } });
    check("layoutOf gives { layout, font, phoneNav, pair }: font 'layout', phoneNav as stored, the layout's pair", lf.layout === 'atrium' && lf.font === 'layout' && lf.phoneNav === 'tabs' && fpair(lf.pair) === pairOf('atrium') && B.layoutOf({ font: 'plex' }).font === 'plex' && B.layoutOf({}).phoneNav === 'menu', lf);
    // the accent tokens: every sample firm (and the new-firm template) x ten layouts, light and dark
    const firms = [NS.TENANT_TEMPLATE].concat(NS.TENANTS);
    const TOK = ['lay-accent', 'lay-accent-on-dark', 'lay-accent-2', 'lay-accent-2-on-dark'];
    const bad = [];
    let worst = { r: 99 };
    for (const f of firms)
      for (const k of KEYS) {
        const t = Object.assign({}, f, { theme: Object.assign({}, f.theme || {}, { layout: k }) });
        const d = B.derive(t, { diy: true });
        const ly = LY[k];
        const own = ly.scheme === 'dark' ? 'dark' : 'light';
        for (const side of ['light', 'dark']) {
          const g = side === own ? { ground: ly.ground, dark: ly.dark } : ly.alt;
          for (const tk of TOK) {
            const v = d[side][tk];
            const bg = /on-dark/.test(tk) ? g.dark : g.ground;
            const r = v ? B.contrast(v, bg) : 0;
            if (r < worst.r) worst = { r, firm: f.id || 'template', k, side, tk, v, bg };
            if (r < 4.5) bad.push(`${f.id || 'template'} ${k} ${side} --${tk} ${v} on ${bg} ${r.toFixed(2)}`);
          }
        }
      }
    console.log(`MEASURE lowest --lay-accent* ratio: ${worst.r.toFixed(2)}:1 (${J(worst)})`);
    check(`the four --lay-accent tokens exist and measure >= 4.5:1 for ${firms.length} firms x 10 layouts, light and dark`, bad.length === 0, bad.slice(0, 8));
    // the managed edition: byte-identical to the start commit's
    const MB = planNS(false);
    const SB = startNS(false);
    const dump = (N) => {
      const out = {};
      [N.TENANT_TEMPLATE].concat(N.TENANTS).forEach((t) => (out[t.id || 'template'] = N.brand.derive(t)));
      return JSON.stringify(out);
    };
    const mine = dump(MB);
    check("the managed derive output is byte-identical to the start commit's", mine === dump(SB));
    check('the managed derive carries no --lay-* token', !/"lay-/.test(mine));
    const saved = path.join('/tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad', 'exec-19-26', 'derive-managed.json');
    if (fs.existsSync(saved)) check(`the managed derive output equals ${saved}`, mine === fs.readFileSync(saved, 'utf8'));
    else console.log(`NOTE ${saved} not present: compared with the start commit only`);
  },

  async mobile({ check }) {
    const sc = fs.readFileSync(path.join(ROOT, 'mobile/scripts/sync-core.js'), 'utf8');
    const header = (sc.match(/const header = `([^`]*)`;/) || [])[1];
    check('sync-core.js header line found', !!header);
    for (const f of ['brand.js', 'tenants.js', 'data.js', 'nacha.js']) {
      const want = String(header).replace(/\$\{f\}/g, f).replace(/\\n/g, '\n') + treeSrc(f);
      const p = path.join(ROOT, 'mobile/src/core', f);
      const have = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '';
      check(`mobile/src/core/${f} is the header plus assets/js/${f}`, have === want);
    }
    const mb = fs.readFileSync(path.join(ROOT, 'mobile/src/core/brand.js'), 'utf8');
    const mt = fs.readFileSync(path.join(ROOT, 'mobile/src/core/tenants.js'), 'utf8');
    check("the mobile copies hold lookOf, layoutOf, LEGACY_LAYOUT and NS.DEFAULT_LAYOUT = 'office'", /lookOf/.test(mb) && /layoutOf/.test(mb) && /LEGACY_LAYOUT/.test(mb) && /NS\.DEFAULT_LAYOUT = 'office';/.test(mt));
    check('the mobile copies hold neither DIRECTIONS nor DEFAULT_DIRECTION (19-31)', !/DIRECTIONS|DEFAULT_DIRECTION/.test(mb + mt));
    const M = core([['brand.js', mb], ['tenants.js', mt]], false);
    check('the mobile copies load in a vm (managed, no EDITION) with lookOf and the start data', fn(M.brand, 'lookOf') && M.TENANTS.length === 4 && M.DEFAULT_LAYOUT === 'office');
  }
};

L.runParts(cases, { name: 'BRAND19', unit: 'cases', flag: '--case', browser: true });
