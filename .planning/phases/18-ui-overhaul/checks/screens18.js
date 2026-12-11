// gate: none
// SAME SCREENS' comparison (plan 18-01, D-02): a screen recorded on the base tree and on this tree must be the same, apart
// from the changes 18-UI-SPEC.md lists, each written here as an exact transform of the base record.
//   normalize(raw)        a raw record (lib18.readScreen) made comparable: ID_RE matches -> <id>, link tokens -> ~
//   ID_RE, HASH_TOKEN_RE, ORIGIN_RE, TIME_RE  the named patterns for the random parts of a screen (ids from Date.now()/Math.random(), and the
//                         tokens of invitation and sign-in links, made by crypto, which the seeded random leaves alone)
//   RULES                 C1..C7 and M: { id, why, when(base, ctx), apply(base, ctx) -> the expected plan record }; plan 19-02's
//                         P19-AREA, P19-BLOCK, plan 19-28's P19-LAYOUT, P19-FRAME, P19-OQ4, P19-STUDIO, P19-SIGNIN (self-serve only; they read the record's
//                         p19 part, same-screens.js readP19, and the joined studio record, joinStudio); P15-11-TEAM (plan
//                         15-11's one Team hint sentence, merged after PRE19; added 2026-12-08)
//   chartsSame(b, p)      §7.11 (CH): each chart's label identical; each note on the plan either a note of the base, a label
//                         shown in the same section outside the chart, an amount shown there or named in the chart's own
//                         label (in full, in cents or in charts.js compact form), or such a label followed by such an amount
//   compare(base, plan, opts) -> { ok, diffs[], applied[] }: ok when plan equals base, or equals base with some of the
//                         rules whose when() holds applied in the table's order (a later plan lands its rules one at a
//                         time; every difference must still be one of them). A record with 0 content lines or 0 actions
//                         on either tree is never ok (empty record). opts: { rules: ids enabled (default all), ctx }
//   layouts19(dir)        plan 19-28: NS.brand.LAYOUTS of the tree at dir (default this tree), its assets/js/brand.js run in a
//                         vm (self-serve edition); null before 19-26 lands
//   DIALOGS               one row per `U.dialog(` call site (same-screens.js compares the table with the grep at run time)
//   line(part, key, d)    a diff as one printable line (through mask)
const path = require('path');
const L = require('../../06-onboarding-forms-w-9-and-w-8-collected-in-the-investor-onboa/checks/lib.js');

/* ---------- normalization ---------- */
// ids made from Date.now() and Math.random() (inv-, off-, env- …): the two trees run at different moments. The plan's
// prefixes, the others the portal's id makers use (uid(), newId('tb'), 'c_' connections, "-' + Date.now()"), and any prefix
// followed by a 13-digit Date.now(); co- only with a digit in it, so "co-investor" and "co-investment" stay words
const ID_RE = /\b(?:(?:inv|invt|off|env|tok|ik|run|call|req|doc|tpl|rec|tx|tm|fd|ntf|tf|sg|n|mail|dep|aml|tb)-[a-z0-9]{6,}|c_[a-z0-9]{8,}|co-(?=[a-z]*\d)[a-z0-9]{6,}|[a-z]{1,8}-\d{13})\b/g;
// a route or link that carries a token (invitation, sign-in, room, tax document, co-investor sign-in): the token part -> ~
const HASH_TOKEN_RE = /([#/](?:invite|sign-?in|room|taxdoc|co)[-/=])[A-Za-z0-9_-]{8,}/gi;
// the check servers' own address (each tree is served on its own free port): http://127.0.0.1:<port> -> <origin>
const ORIGIN_RE = /\bhttps?:\/\/127\.0\.0\.1:\d+/g;
// the same inside a mailto: or a URL-encoded link (http%3A%2F%2F127.0.0.1%3A<port>)
const ORIGIN_ENC_RE = /\bhttps?%3A%2F%2F127\.0\.0\.1%3A\d+/gi;
// the time of day a step happened at (an envelope's history, a sent log): the clock is frozen to the day and runs on from
// noon, so the two trees' walks reach a step some seconds apart; the day and the date stay compared
const TIME_RE = /\b\d{1,2}:\d{2}(?::\d{2})?\s?(?:AM|PM)\b/g;
const ISO_TIME_RE = /\b(\d{4}-\d{2}-\d{2})T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z\b/g;
const DIGITS_RE = /\d{6,}/g;
const mask = (s) => String(s === undefined || s === null ? '' : s).replace(DIGITS_RE, '[digits]');
const norm = (s) => L.stripLinkTokens(String(s).replace(ORIGIN_RE, 'http://origin.example').replace(ORIGIN_ENC_RE, 'http%3A%2F%2Forigin.example')).replace(HASH_TOKEN_RE, '$1~').replace(ID_RE, '<id>').replace(TIME_RE, '<time>').replace(ISO_TIME_RE, '$1T<time>');
// a mailto: link is compared decoded (its body holds the same links and times the screen does)
const decodeMail = (v) => {
  if (!/^mailto:/i.test(v)) return v;
  try {
    return decodeURIComponent(v);
  } catch (e) {
    return v;
  }
};
const normAction = (a) => {
  const x = {};
  if (typeof a.href === 'string') a = Object.assign({}, a, { href: decodeMail(a.href) });
  Object.keys(a).forEach((k) => {
    const v = a[k];
    if (typeof v === 'string') x[k] = norm(v);
    else if (Array.isArray(v)) x[k] = v.map((y) => (typeof y === 'string' ? norm(y) : y));
    else if (v && typeof v === 'object') {
      x[k] = {};
      Object.keys(v).forEach((j) => (x[k][j] = typeof v[j] === 'string' ? norm(v[j]) : v[j]));
    } else x[k] = v;
  });
  return x;
};
function normalize(raw) {
  const r = JSON.parse(JSON.stringify(raw));
  ['frame', 'content'].forEach((g) => {
    r[g].lines = r[g].lines.map(norm);
    r[g].actions = r[g].actions.map(normAction);
  });
  r.heads = r.heads.map((x) => ({ level: x.level, text: norm(x.text) }));
  r.charts = r.charts.map((c) => ({ label: norm(c.label), notes: c.notes.map(norm), context: c.context.map(norm) }));
  r.meta.hash = norm(r.meta.hash);
  return r;
}
const clone = (x) => JSON.parse(JSON.stringify(x));
const A = (a) => JSON.stringify(a);

/* ---------- phase 19 (plan 19-02): what the P19 rules read ---------- */
// The self-serve pages the P19 rules apply to (never index.html: the managed screens compare as before, BR-01)
const P19_PAGES = ['diy.html', 'portal.html'];
const P19_DIR = path.join(__dirname, '..', '..', '19-brand-and-investor-overhaul');
const STUDIO_SECTIONS = ['Brand assets', 'Theme', 'Pages', 'Preview'];
// 19-UI-SPEC §8's panel names (today's kept, new ones), allowed as studio headings beside the §14 strings
const STUDIO_PANELS = ['Identity', 'Logo', 'Color', 'Pictures', 'Type and layout', 'Header and navigation', 'Footer and links', 'Buttons, corners and density', 'Investor home page', 'Offering pages', 'Every investor page', 'Custom pages', 'Sign-in and invitations', 'Investor onboarding', 'E-sign signer view', 'Emails', 'Support and disclosures', 'Across the portal', 'Configuration'];
const NUM_SLOTS = ['n', 'i', 'w', 'x', 'y', 'rec', 'min', 'r', 'used'];
const reEsc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** One §14 piece as an anchored RegExp: {n}-style number slots as numbers, other slots ({name}, {block}, {short name}) as text. */
function pieceRe(piece) {
  let src = '';
  let at = 0;
  piece.replace(/\{([^}]+)\}/g, (m, k, i) => {
    src += reEsc(piece.slice(at, i)) + (NUM_SLOTS.indexOf(k) >= 0 ? '\\d[\\d,.]*' : '.+?');
    at = i + m.length;
    return m;
  });
  return new RegExp('^' + src + reEsc(piece.slice(at)) + '$');
}
/**
 * 19-UI-SPEC §14 read by line: { rows: [{ element, pieces: [RegExp] }] }. A row's copy is split at "; ", " / " and around
 * "[Button]" labels, bold marks dropped; a piece ending in a "(note)" also counts without it (the table's notes, such as
 * "(slideshow)"); for the studio, pieces are split again at ", " and ": " (the Theme row's option lists).
 */
let copyCache = null;
function copyTable() {
  if (copyCache) return copyCache;
  const fs = require('fs');
  const text = fs.readFileSync(path.join(P19_DIR, '19-UI-SPEC.md'), 'utf8');
  const sec = text.slice(text.indexOf('## 14.'), text.indexOf('## 15.'));
  const rows = [];
  sec.split('\n').forEach((ln) => {
    const m = /^\|\s*([^|]+?)\s*\|\s*(.+?)\s*\|\s*$/.exec(ln);
    if (!m || /^-+$/.test(m[1]) || m[1] === 'Element') return;
    const raw = m[2].replace(/\*\*/g, '');
    const pieces = [];
    const add = (p) => {
      p = p.trim();
      if (!p) return;
      pieces.push(p);
      const bare = p.replace(/\s*\([^()]*\)$/, '').trim();
      if (bare && bare !== p) pieces.push(bare);
    };
    add(raw);
    raw.split(/\[([^\]]+)\]/).forEach((chunk, i) => {
      if (i % 2) return add(chunk);
      chunk.split(/;\s+/).forEach((a) => {
        add(a);
        a.split(/\s+\/\s+/).forEach(add);
      });
    });
    const wide = [];
    pieces.forEach((p) => p.split(/,\s+|:\s+/).forEach((q) => q.trim() && wide.push(q.trim())));
    // a piece must hold a word of its own: a bare slot ("{name}") would match any text
    const worded = (p) => /[A-Za-z]{2,}/.test(p.replace(/\{[^}]+\}/g, ''));
    rows.push({ element: m[1], raw: pieces, pieces: pieces.filter(worded).map(pieceRe), wide: wide.concat(pieces).filter(worded).map(pieceRe) });
  });
  copyCache = { rows };
  return copyCache;
}
/** lib19.copy (19-01) when it is on this tree, else null. */
function lib19Copy() {
  try {
    const lib = require(path.join(P19_DIR, 'checks', 'lib19.js'));
    return lib && lib.copy && typeof lib.copy === 'object' ? lib.copy : null;
  } catch (e) {
    return null;
  }
}
const fullMatch = (v, text) => (v instanceof RegExp ? new RegExp('^(?:' + v.source + ')$', v.flags.replace('g', '')).test(text) : typeof v === 'string' && v === text);
/**
 * copy19.investor(text): an investor string of §14 exactly (the "Investor (new)" row); copy19.any(text): any §14 string
 * (the studio's new lines). lib19.copy is used when present: its investor strings are the keys whose template
 * (copy.TEMPLATES) is one piece of that row (chosen by the text, not the key's name: a key such as previewAsInvestor is a
 * sponsor string); without lib19, the table read here from 19-UI-SPEC §14 by line.
 */
const investorRows = () => copyTable().rows.filter((r) => /^Investor/.test(r.element));
const copy19 = {
  investor(text) {
    const lib = lib19Copy();
    const tpl = lib && lib.TEMPLATES;
    if (lib && tpl) {
      const raw = [].concat(...investorRows().map((r) => r.raw));
      const ks = Object.keys(tpl).filter((k) => raw.indexOf(tpl[k]) >= 0);
      if (ks.length) return ks.some((k) => fullMatch(lib[k], text));
    }
    return investorRows().some((r) => r.pieces.some((re) => re.test(text)));
  },
  any(text) {
    const lib = lib19Copy();
    if (lib && Object.keys(lib).some((k) => fullMatch(lib[k], text))) return true;
    return copyTable().rows.some((r) => r.wide.some((re) => re.test(text)));
  }
};
const P19_VENDOR = /pdf-lib|pdf\.js|Carrow|\bVale\b|DocuSign|SignNow|Adobe|HelloSign|Dropbox|PandaDoc|Powered by|onnx|microsoft|pytorch|scikit|sklearn|anthropic|claude|\bopus\b|\bsonnet\b|\bhaiku\b|hallmark|ui ux pro max|unsplash|pexels|shutterstock|getty/i;
const sq19 = (s) => String(s || '').replace(/\s+/g, ' ').trim();
/** A sponsor-entered string of the tenant JSON or ws.offerings (r.p19.strings): the whole string, or one of its paragraphs. */
function sponsorText(text, strings) {
  const t = sq19(text);
  if (!t) return true;
  return (strings || []).some((s) => sq19(s) === t || String(s).split(/\n+/).some((p) => sq19(p) === t));
}
const isInvestor19 = (b, ctx) => !b.dialog && !b.meta.console && b.meta.edition === 'diy' && P19_PAGES.indexOf(b.meta.page) >= 0 && !!(ctx && ctx.plan && ctx.plan.p19 && ctx.plan.meta.page === b.meta.page);
const key19 = (x) => (typeof x === 'string' ? x : A(x));
/** Remove each run (a block's own items, contiguous in DOM order) from list; null when a run is not found in order. */
function cutRuns(list, runs) {
  const out = list.slice();
  let from = 0;
  for (const run of runs) {
    if (!run.length) continue;
    const ks = run.map(key19);
    let hit = -1;
    for (let i = from; i + ks.length <= out.length && hit < 0; i++) if (ks.every((k, j) => key19(out[i + j]) === k)) hit = i;
    if (hit < 0) return null;
    out.splice(hit, ks.length);
    from = hit;
  }
  return out;
}
/** The plan record without its [data-block] sections' lines, actions, heads and charts; null when they cannot be cut out. */
function outsideBlocks(p) {
  const bl = (p.p19 && p.p19.blocks) || [];
  const lines = cutRuns(p.content.lines, bl.map((x) => x.lines));
  const actions = cutRuns(p.content.actions, bl.map((x) => x.actions));
  const heads = cutRuns(p.heads, bl.map((x) => x.heads));
  const charts = cutRuns(p.charts, bl.map((x) => x.charts.map((c) => c))) || null;
  if (!lines || !actions || !heads || !charts) return null;
  return { lines, actions, heads, charts };
}
const sameMulti = (a, b) => multiDiff('', a, b).length === 0;
/** Every item of sub, in sub's order, in list (a subsequence; duplicates consumed once each). */
function inOrder(sub, list) {
  let i = 0;
  const ks = list.map(key19);
  for (const x of sub) {
    const k = key19(x);
    while (i < ks.length && ks[i] !== k) i++;
    if (i >= ks.length) return false;
    i++;
  }
  return true;
}
/** Base charts in the plan's order (matched by label), or null when the labels are not the same multiset. */
function chartsInOrder(base, plan) {
  if (!sameMulti(base.map((c) => c.label), plan.map((c) => c.label))) return null;
  const left = base.slice();
  return plan.map((c) => left.splice(left.findIndex((x) => x.label === c.label), 1)[0]);
}
/**
 * P19-STUDIO's record (same-screens.js studioRec): the four `<key> › <section>` records of this tree joined under `<key>`
 * when the base tree has `<key>` and this tree only the sections: frame of the first section, content, heads and charts in
 * section order; the sections kept as p19studio for the relocation list.
 */
function joinStudio(baseRecs, planRecs) {
  Object.keys(baseRecs).forEach((k) => {
    if (planRecs[k]) return;
    const secs = STUDIO_SECTIONS.map((n) => planRecs[`${k} › ${n}`]);
    if (!secs.every(Boolean)) return;
    const j = clone(secs[0]);
    j.content = { lines: [].concat(...secs.map((r) => r.content.lines)), actions: [].concat(...secs.map((r) => r.content.actions)) };
    j.heads = [].concat(...secs.map((r) => r.heads));
    j.charts = [].concat(...secs.map((r) => r.charts));
    j.key = k;
    j.p19studio = {};
    STUDIO_SECTIONS.forEach((n, i) => {
      j.p19studio[n] = secs[i];
      delete planRecs[`${k} › ${n}`];
    });
    planRecs[k] = j;
  });
}

// 19-03 (19-UI-SPEC §3, §14 "New pair", OQ-5): brand.js FONTS.bonanova, self-serve only
const NEW_FONT_19 = { key: 'bonanova', label: 'Bona Nova & Hanken' };
const isMenu19 = (a) => a.tag === 'button' && a.action === 'nav-toggle' && a.name === 'Menu';
/**
 * P19-OQ4's strip: the base tree's investor menu items (r.p19.navLinks: the links of the nav holding the tabs, in order),
 * each label replaced by its stored tenant.theme.navItems label when one is stored (a count after it kept).
 */
function stripWant(baseLinks, stored) {
  return baseLinks.map((l) => {
    const st = (stored || []).find((x) => x.route && '#' + x.route === l.href && x.label && x.label.trim());
    if (!st) return l;
    const count = / \d+$/.exec(l.name);
    return Object.assign({}, l, { name: st.label.trim().slice(0, 24) + (count ? count[0] : '') });
  });
}
const blockText19 = (t, p) => !L.VENDORS.test(t) && !L.VENDOR_RE.test(t) && !L.WORD_RE.test(t) && (copy19.investor(t) || sponsorText(t, p.p19.strings));
/*
 * P19-STUDIO's relocation list: today's Portal and brand controls (console.js 4380-4454 at a47c2ba3) and the section and
 * panel each moves to (19-UI-SPEC §8; panels by their §8 names). A control is matched by its record (data-bind, data-action,
 * data-change, its data-*), and must be found unchanged (the same record, its label included) in the named section, whose
 * headings hold one of the named panels. The hero controls are listed apart (HERO_19); Configuration stays last.
 * Plan 19-28: control is the entry's name in 19-26 L4's honours lists (NS.brand.LAYOUTS[key].honours); an entry without one
 * is never admitted absent. Header shape (19-11, theme.header) is listed so a layout may set it (19-26 L4).
 */
const bind19 = (...ps) => (a) => ps.some((p) => a.bind === 'tenant:' + p);
const RELOCATE_19 = [
  { what: 'Identity: firm name, short name, logo tagline, legal entity, portal name, custom domain', control: 'identity', section: 'Brand assets', panels: ['Identity'], match: bind19('name', 'shortName', 'tagline', 'legalName', 'portalName', 'domain') },
  { what: 'Logo: the marks, monogram letters, logo file, white tile', control: 'logo', section: 'Brand assets', panels: ['Logo'], match: (a) => a.action === 'mark' || a.change === 'logo-file' || bind19('logo.letters', 'logo.plate')(a) },
  { what: 'Color: primary, accent, the presets', control: 'color', section: 'Brand assets', panels: ['Color'], match: (a) => a.action === 'preset' || bind19('colors.primary', 'colors.accent')(a) },
  { what: 'Typeface', control: 'type', section: 'Theme', panels: ['Type and layout'], match: bind19('font') },
  { what: 'Header style (White, Brand color)', control: 'headerColor', legend: 'Header color', section: 'Theme', panels: ['Header and navigation'], match: bind19('nav') },
  { what: 'Header shape (Side rail, Band, Top bar, Centered)', control: 'headerShape', legend: 'Header', section: 'Theme', panels: ['Header and navigation'], match: (a) => a.change === 'studio-set' && !!a.data && a.data.path === 'theme.header' },
  { what: 'Corners', control: 'corners', section: 'Theme', panels: ['Buttons, corners and density'], match: bind19('radius') },
  { what: 'Appearance', control: 'appearance', section: 'Theme', panels: ['Type and layout'], match: bind19('appearance') },
  { what: 'About your firm and the headline figures', section: 'Pages', panels: ['Investor home page'], match: bind19('home.about', 'home.m1v', 'home.m1l', 'home.m2v', 'home.m2l', 'home.m3v', 'home.m3l') },
  { what: 'Investor onboarding switches', section: 'Pages', panels: ['Investor onboarding'], match: (a) => typeof a.bind === 'string' && a.bind.indexOf('tenant:onboarding.') === 0 },
  { what: 'Support team, email, phone, hours', section: 'Pages', panels: ['Support and disclosures'], match: bind19('support.team', 'support.email', 'support.phone', 'support.hours') },
  { what: 'Sign-in heading and text', section: 'Pages', panels: ['Support and disclosures', 'Sign-in and invitations'], match: bind19('signin.headline', 'signin.sub') },
  { what: 'Footer disclosure, postal address, Powered by', control: 'footer', section: 'Pages', panels: ['Support and disclosures'], match: bind19('disclaimer', 'postalAddress', 'showPoweredBy') }
];
const isHero19 = (a) => a.change === 'hero-file' || a.action === 'hero-remove';
const isCfg19 = (a) => a.action === 'cfg-copy' || a.action === 'cfg-reset';
const HERO_HINT_OLD = /^A wide photo across the top of each investor’s home page and beside the sign-in form\./;
/** Count of each key in list. */
const tally19 = (l) => l.reduce((m, x) => ((m[key19(x)] = (m[key19(x)] || 0) + 1), m), {});
/** null when the joined studio record j keeps Portal and brand as P19-STUDIO says, else the first reason it does not. */
/*
 * 19-11 (orchestrator ruling 2026-12-08, owner list): the legacy stored header colour tenant.nav 'light' was the old default
 * (the sample tenants store it). With no theme.nav stored, lookOf resolves it under direction B to Graphite, and the studio
 * shows lookOf's colour as chosen. Exactly this is accepted: the base's checked White (tenant:nav light) is expected
 * unchecked, and lookOf's colour (graphite) checked. Any other colour shown for legacy 'light' under B (White included) is
 * refused. Returns { b } (b with that one action mapped, or unchanged when the case does not arise) or { why }.
 * fix-gate19a: 19-31 retired the looks A and B (fca0d076): lookOf's direction is '' unless a legacy 'a' or 'b' is stored, and
 * with no theme.nav its colour is the fixed fallback, Graphite, as under B before. The same mapping holds for direction ''.
 */
const isNav19 = (a) => a.tag === 'input' && a.type === 'radio' && a.bind === 'tenant:nav';
function navLegacy19(b, j) {
  const white = b.content.actions.find((a) => isNav19(a) && a.value === 'light' && a.checked === true);
  const n = j.p19nav;
  if (!white || !n || n.legacy !== 'light' || n.themeNav !== null || (n.direction !== 'b' && n.direction !== '')) return { b };
  const shown = j.content.actions.filter((a) => isNav19(a) && a.checked === true).map((a) => a.value);
  const uniq = shown.filter((v, i) => shown.indexOf(v) === i);
  if (n.look !== 'graphite' || uniq.length !== 1 || uniq[0] !== n.look) return { why: `Header color: the legacy 'light' header under direction ${n.direction ? n.direction.toUpperCase() : 'B or none (19-31)'} must show lookOf's ${n.look} as chosen, not ${uniq.join(', ') || 'nothing'}` };
  const off = Object.assign({}, white, { checked: false });
  const b2 = clone(b);
  b2.content.actions = b.content.actions.map((a) => (a === white ? off : a));
  return { b: b2 };
}
/** The stand-ins of the mapping (no browser): one control that must pass and three faults that must fail. */
function navLegacySelftest19(check) {
  const act = (value, name, checked) => ({ tag: 'input', type: 'radio', bind: 'tenant:nav', name, checked, value });
  const rec = (actions, heads) => ({ content: { lines: [], actions }, heads: (heads || []).map((text) => ({ text })), charts: [] });
  const base = rec([act('light', 'White', true), act('brand', 'Brand color', false)], ['Header and navigation']);
  const plan = (checked, nav) => {
    const acts = [act('light', 'White', checked === 'light'), act('brand', 'Brand color', checked === 'brand'), act('graphite', 'Graphite', checked === 'graphite')];
    const secs = {};
    STUDIO_SECTIONS.forEach((n) => (secs[n] = rec(n === 'Theme' ? acts : [], n === 'Theme' ? ['Header and navigation'] : [])));
    return Object.assign(rec(acts, ['Header and navigation']), { p19studio: secs, p19nav: Object.assign({ legacy: 'light', themeNav: null, direction: 'b', look: 'graphite' }, nav || {}) });
  };
  const ok = studioWhyNot(base, plan('graphite'));
  check(`control nav-legacy-graphite passes (P19-STUDIO): legacy 'light' under B shown as Graphite ${ok === null ? 'accepted' : `refused: ${ok}`}`, ok === null);
  // fix-gate19a: after 19-31, no stored direction (lookOf's direction '') with the Graphite fallback
  const ok0 = studioWhyNot(base, plan('graphite', { direction: '' }));
  check(`control nav-legacy-graphite-no-direction passes (P19-STUDIO): legacy 'light' with no direction (19-31) shown as Graphite ${ok0 === null ? 'accepted' : `refused: ${ok0}`}`, ok0 === null);
  [
    ['fault nav-legacy-brand', plan('brand')],
    ['fault nav-legacy-white', plan('light')],
    ['fault nav-legacy-no-direction-white', plan('light', { direction: '' })],
    ['fault nav-legacy-no-direction-brand', plan('brand', { direction: '' })],
    ['fault nav-legacy-direction-a', plan('graphite', { direction: 'a', look: 'light' })]
  ].forEach(([name, p]) => {
    const why = studioWhyNot(base, p);
    check(`${name} caught: ${why || 'nothing failed'}`, !!why);
  });
}
/** fix-gate19a: the stand-ins of P19-NOTICE-PIC and P14-11-DOT (no browser): a control each that passes, faults that fail. */
function noticeDotSelftest19(check) {
  const rec = (lines, actions, o) => Object.assign({ dialog: false, meta: { console: true, edition: 'diy', hash: '#console-notices', page: 'diy.html' }, frame: { lines: ['Notices'], actions: [] }, content: { lines, actions }, heads: [{ level: 1, text: 'Notices' }], charts: [] }, o || {});
  const label = 'MessagePersonalized for each investor: {first_name}';
  const body = { tag: 'textarea', bind: 'notice:body', id: 'nt-body', name: label, value: 'Dear {first_name},' };
  const send = { tag: 'button', type: 'button', action: 'notice-send', name: 'Send to 14 investors' };
  const base = rec(['Subject', label, 'Send to 14 investors'], [body, send]);
  const plan = (lines, acts) => rec(lines || ['Subject', label].concat(NOTICE_PIC_19, ['Send to 14 investors']), acts || [body, clone(NOTICE_PIC_ACT_19), send]);
  const res = (b, p) => compare(b, p, { rules: ['P19-NOTICE-PIC', 'P14-11-DOT'] });
  const ok = res(base, plan());
  check(`control notice-pic passes (P19-NOTICE-PIC): ${ok.ok ? ok.applied.join(', ') : line('', '', ok)}`, ok.ok && ok.applied.indexOf('P19-NOTICE-PIC') >= 0);
  [
    ['fault notice-pic-other-change', plan(['Subject', label].concat(NOTICE_PIC_19, ['Send to 13 investors']))],
    ['fault notice-pic-other-hint', plan(['Subject', label].concat(NOTICE_PIC_19.slice(0, 3), ['Shown on Home.'], ['Send to 14 investors']))],
    ['fault notice-pic-moved', plan(['Subject', label, 'Send to 14 investors'].concat(NOTICE_PIC_19))],
    ['fault notice-pic-send-gone', plan(undefined, [body, clone(NOTICE_PIC_ACT_19)])]
  ].forEach(([name, p]) => {
    const r = res(base, p);
    check(`${name} caught: ${r.ok ? 'nothing failed' : line('', '', r)}`, !r.ok);
  });
  const dlg = (t) => rec(['Data room', `Kestrel Bay Capital invited you to review the documents for ${t}`], [{ tag: 'button', type: 'button', action: 'close-dialog', name: 'Close' }], { dialog: true });
  const d0 = res(dlg('Kestrel Bay Fund II, L.P..'), dlg('Kestrel Bay Fund II, L.P.'));
  check(`control dot-14-11 passes (P14-11-DOT): ${d0.ok ? d0.applied.join(', ') : line('', '', d0)}`, d0.ok && d0.applied.indexOf('P14-11-DOT') >= 0);
  [
    ['fault dot-other-change', dlg('Kestrel Bay Fund III, L.P.')],
    ['fault dot-period-gone', dlg('Kestrel Bay Fund II, L.P')],
    ['fault dot-ellipsis', [dlg('Kestrel Bay Fund II...'), dlg('Kestrel Bay Fund II.')]]
  ].forEach(([name, p]) => {
    const r = Array.isArray(p) ? res(p[0], p[1]) : res(dlg('Kestrel Bay Fund II, L.P..'), p);
    check(`${name} caught: ${r.ok ? 'nothing failed' : line('', '', r)}`, !r.ok);
  });
}
/** fix-p17-records: the stand-ins of P17-CRM (no browser): a control that passes, faults that fail. */
function crmSelftest17(check) {
  const rec = (lines, actions, heads) => ({ dialog: false, meta: { console: true, edition: 'diy', hash: '#console-integrations', page: 'diy.html' }, frame: { lines: ['Integrations'], actions: [] }, content: { lines, actions }, heads: heads.map((text) => ({ level: 2, text })), charts: [] });
  const chk = { tag: 'button', type: 'button', action: 'iv-check', name: 'Check connection' };
  const before = ['Email sending', 'Sending from your own domain needs your integration server.'];
  const after = [CRM_NEXT_17, 'Nothing yet. Activity appears as investors onboard.'];
  const heads = ['Integration server', 'Email sending', CRM_NEXT_17];
  const base = rec(before.concat(after), [chk], heads);
  const block = (mode) => ['CRM', mode || CRM_LINE_17[0], CRM_ACT_17.name, CRM_HINT_17];
  const plan = (lines, acts, hs) => rec(lines || before.concat(block(), after), acts || [chk, clone(CRM_ACT_17)], hs || ['Integration server', 'Email sending', 'CRM', CRM_NEXT_17]);
  const res = (b, p) => compare(b, p, { rules: ['P17-CRM'] });
  const ok = res(base, plan());
  check(`control crm-17 passes (P17-CRM): ${ok.ok ? ok.applied.join(', ') : line('', '', ok)}`, ok.ok && ok.applied.indexOf('P17-CRM') >= 0);
  const ok2 = res(base, plan(before.concat(block(CRM_LINE_17[1]), after)));
  check(`control crm-17-token passes (P17-CRM): the shared-token sentence ${ok2.ok ? ok2.applied.join(', ') : line('', '', ok2)}`, ok2.ok && ok2.applied.indexOf('P17-CRM') >= 0);
  [
    ['fault crm-17-other-change', plan(before.concat(block(), [CRM_NEXT_17, 'Nothing yet.']))],
    ['fault crm-17-other-sentence', plan(before.concat(block('Connect your CRM.'), after))],
    ['fault crm-17-both-sentences', plan(before.concat(['CRM', CRM_LINE_17[0], CRM_LINE_17[1], CRM_ACT_17.name, CRM_HINT_17], after))],
    ['fault crm-17-moved', plan(block().concat(before, after))],
    ['fault crm-17-vendor', plan(before.concat(block(), ['Connected to HubSpot account 1234567.'], after))],
    ['fault crm-17-extra-control', plan(undefined, [chk, clone(CRM_ACT_17), { tag: 'button', type: 'button', action: 'crm-disconnect', name: 'Disconnect' }])],
    ['fault crm-17-control-gone', plan(undefined, [clone(CRM_ACT_17)])],
    ['fault crm-17-no-heading', plan(undefined, undefined, heads)]
  ].forEach(([name, p]) => {
    const r = res(base, p);
    check(`${name} caught: ${r.ok ? 'nothing failed' : line('', '', r)}`, !r.ok);
  });
}
/** fix-letterbox-records: the stand-ins of P01.4-19-COMB (no browser): a control that passes, faults that fail. */
function combSelftest014(check) {
  const ft = (v) => ({ tag: 'select', change: 'es-fprop', data: { k: 'type' }, id: 'es-ft', name: 'Type', value: v || 'text', options: ['text=Text', 'name=Name', 'date=Date signed'] });
  const fl = { tag: 'input', type: 'text', data: { input: 'es-fprop', k: 'label' }, id: 'es-fl', name: 'Label (shown to the signer)', value: 'Commitment amount' };
  const fp = { tag: 'select', change: 'es-fprop', data: { k: 'prefill' }, id: 'es-fp', name: 'Filled in from onboarding', options: ['=No: the investor types it'] };
  const fw = { tag: 'select', change: 'es-fprop', data: { k: 'forType' }, id: 'es-fw', name: 'Who gets this field', options: ['=All investors'] };
  const dup = { tag: 'button', type: 'button', action: 'fe-dup', name: 'Duplicate' };
  const rec = (lines, actions, hash) => ({ dialog: false, meta: { console: true, edition: 'diy', hash: hash || '#console-envelope-<id>', page: 'diy.html' }, frame: { lines: ['Subscription agreement'], actions: [] }, content: { lines, actions }, heads: [{ level: 2, text: 'Text field' }], charts: [] });
  const opt = 'Optional: investors can finish signing without completing this field.';
  const L = COMB_ACT_014.name;
  const C = () => clone(COMB_ACT_014);
  const head = ['Text field', 'Type', 'Signer', 'Label (shown to the signer)', opt];
  const tail = ['Filled in from onboarding', 'Who gets this field', 'Duplicate'];
  const base = rec(head.concat(tail), [ft(), fl, fp, fw, dup]);
  const plan = (lines, acts, hash) => rec(lines || head.concat([L], tail), acts || [ft(), fl, C(), fp, fw, dup], hash);
  const res = (b, p) => compare(b, p, { rules: ['P01.4-19-COMB'] });
  const ok = res(base, plan());
  check(`control comb-014 passes (P01.4-19-COMB): ${ok.ok ? ok.applied.join(', ') : line('', '', ok)}`, ok.ok && ok.applied.indexOf('P01.4-19-COMB') >= 0);
  const nb = rec(head.concat(['Who gets this field', 'Duplicate']), [ft('name'), fl, fw, dup]);
  const ok2 = res(nb, rec(head.concat([L, 'Who gets this field', 'Duplicate']), [ft('name'), fl, C(), fw, dup]));
  check(`control comb-014-name passes (P01.4-19-COMB): a name field, before "Who gets this field" ${ok2.ok ? ok2.applied.join(', ') : line('', '', ok2)}`, ok2.ok && ok2.applied.indexOf('P01.4-19-COMB') >= 0);
  [
    ['fault comb-014-other-change', plan(head.concat([L, 'Filled in from onboarding', 'Who gets this', 'Duplicate']))],
    ['fault comb-014-other-words', plan(head.concat(['Letter boxes'], tail))],
    ['fault comb-014-moved', plan(head.concat(tail.slice(0, 1), [L], tail.slice(1)))],
    ['fault comb-014-moved-control', plan(undefined, [ft(), fl, fp, C(), fw, dup])],
    ['fault comb-014-value', plan(undefined, [ft(), fl, Object.assign(C(), { value: '9' }), fp, fw, dup])],
    ['fault comb-014-two-rows', plan(head.concat([L, L], tail), [ft(), fl, C(), C(), fp, fw, dup])],
    ['fault comb-014-parts-too', plan(head.concat([L, 'Printed in parts'], tail))],
    ['fault comb-014-control-gone', plan(undefined, [ft(), fl, C(), fp, dup])],
    ['fault comb-014-date-field', rec(head.concat([L], tail), [ft('date'), fl, C(), fp, fw, dup])],
    ['fault comb-014-other-screen', plan(undefined, undefined, '#console-integrations')]
  ].forEach(([name, p]) => {
    const b = name === 'fault comb-014-date-field' ? rec(head.concat(tail), [ft('date'), fl, fp, fw, dup]) : name === 'fault comb-014-other-screen' ? rec(head.concat(tail), [ft(), fl, fp, fw, dup], '#console-integrations') : base;
    const r = res(b, p);
    check(`${name} caught: ${r.ok ? 'nothing failed' : line('', '', r)}`, !r.ok);
  });
}
/*
 * Plan 19-28's stand-ins of the layout amendment (no browser): the Header shape control (19-11, theme.header; set by every
 * layout, 19-26 L4) absent from Theme with the line "Bento sets this." under layout bento must pass; absent without the line
 * must fail. LAYOUTS from this tree's brand.js once 19-26 lands; before, 19-26 L2/L4's bento entry as a record stand-in.
 */
function studioHonourSelftest19(check) {
  const real = layouts19();
  const lays = real && real.bento ? real : { bento: { label: 'Bento', honours: ['identity', 'logo', 'color', 'type', 'corners', 'buttons', 'density', 'phoneNav', 'navItems', 'footer', 'photos', 'appearance', 'headerColor'] } };
  const from = real && real.bento ? "this tree's brand.js" : "19-26 L2/L4 (this tree's brand.js has no LAYOUTS yet)";
  const shape = (value, name, checked) => ({ tag: 'input', type: 'radio', change: 'studio-set', data: { path: 'theme.header' }, name, checked, value });
  const rec = (lines, actions, heads) => ({ content: { lines, actions }, heads: heads.map((text) => ({ level: 3, text })), charts: [], meta: {} });
  const base = rec(['Header and navigation', 'Side rail', 'Band'], [shape('rail', 'Side rail', true), shape('band', 'Band', false)], ['Header and navigation']);
  const plan = (line) => {
    const secs = {};
    STUDIO_SECTIONS.forEach((n) => (secs[n] = n === 'Theme' ? rec(['Header and navigation'].concat(line ? [line] : []), [], ['Header and navigation']) : rec([], [], [])));
    const j = rec([].concat(...STUDIO_SECTIONS.map((n) => secs[n].content.lines)), [], ['Header and navigation']);
    return Object.assign(j, { p19studio: secs, meta: { layout: 'bento' } });
  };
  const ok = studioWhyNot(base, plan(`${lays.bento.label} sets this.`), lays);
  check(`control studio-honour-control passes (P19-STUDIO): Header shape absent under bento with "${lays.bento.label} sets this." (layouts: ${from}) ${ok === null ? 'accepted' : `refused: ${ok}`}`, ok === null);
  const why = studioWhyNot(base, plan(null), lays);
  check(`fault studio-honour-fault caught: ${why || 'nothing failed'}`, !!why);
}
/**
 * Plan 19-28: the line that admits a RELOCATE_19 control absent from its section: "{Layout} sets this." shown in that section,
 * when the joined record's layout (meta.layout) is a key of layouts (this tree's NS.brand.LAYOUTS) whose honours does not
 * list the entry's control; else null.
 */
function setByLayout19(r, j, layouts) {
  const key = j.meta && j.meta.layout;
  const L = r.control && key && layouts && Object.prototype.hasOwnProperty.call(layouts, key) ? layouts[key] : null;
  if (!L || (L.honours || []).indexOf(r.control) >= 0) return null;
  const said = `${L.label} sets this.`;
  return j.p19studio[r.section].content.lines.indexOf(said) >= 0 ? said : null;
}
/*
 * Plan 19-15 (19-UI-SPEC §13.2, BR-22; admitted by the orchestrator fix task of 2026-12-08 on tree 8c207297, base PRE19
 * bd6a7ed0): Preview › See it across the portal shows one tile per investor-facing surface, its name then "Open"
 * (data-action preview-open, data-surface <key>). §13.2 names the surfaces; 19-15-SUMMARY "Tile names not in §14" lists
 * the names preview19.js gives them. A tile name is admitted only at its own place: the line just before each "Open" of
 * the Preview section, paired in order with that section's preview-open buttons, and only when it is the name of that
 * button's surface: a fixed name below, or, for offering-<id>, a line the base tree already shows on some screen (the
 * sponsor's offering name). Custom-page tiles (custom-<slug>) are not admitted: no sample has one, so none was proved.
 */
const TILES_19 = { 'sign-in': 'Sign-in', home: 'Home', documents: 'Documents', distributions: 'Distributions', messages: 'Messages', account: 'Account and security', email: 'Invitation email', esign: 'E-sign signer view', updates: 'Updates', room: 'Data room', activation: 'Account activation' };
/** The indexes in j.content.lines of the Preview tile names P19-STUDIO admits (an empty set when the tiles do not pair). */
function previewTiles19(j, ctx) {
  const out = new Set();
  const secs = j.p19studio || {};
  const pv = secs.Preview;
  if (!pv) return out;
  const offset = STUDIO_SECTIONS.slice(0, STUDIO_SECTIONS.indexOf('Preview')).reduce((n, k) => n + (secs[k] ? secs[k].content.lines.length : 0), 0);
  const opens = pv.content.actions.filter((a) => a.action === 'preview-open' && a.data && typeof a.data.surface === 'string');
  const at = [];
  pv.content.lines.forEach((t, i) => t === 'Open' && i > 0 && at.push(i - 1));
  if (!opens.length || at.length !== opens.length) return out;
  const baseLines = new Set();
  Object.values((ctx && ctx.baseByKey) || {}).forEach((r) => r && r.content && r.content.lines.forEach((t) => baseLines.add(t)));
  const ok = opens.every((a, n) => {
    const name = pv.content.lines[at[n]];
    const k = a.data.surface;
    return TILES_19[k] ? TILES_19[k] === name : /^offering-/.test(k) ? baseLines.has(name) : false;
  });
  if (ok) at.forEach((i) => out.add(offset + i));
  return out;
}
function studioWhyNot(b, j, layouts, ctx) {
  if (layouts === undefined) layouts = layouts19();
  // 19-11: P19-STUDIO compares the whole joined page, so 19-02's P19-FONT (the Typeface radios' one added pair and the
  // stored-pair switch) is applied to the base first, by its own when() and apply(), unchanged
  const font = RULES.find((r) => r.id === 'P19-FONT');
  if (font && b.meta && j.meta && font.when(b, { plan: j })) b = font.apply(b, { plan: j });
  const mapped = navLegacy19(b, j);
  if (mapped.why) return mapped.why;
  b = mapped.b;
  const secs = j.p19studio;
  const heads = (n) => secs[n].heads.map((x) => x.text);
  const want = { lines: b.content.lines.slice(), actions: b.content.actions.slice(), heads: b.heads.slice() };
  // the hero: relocated unchanged into Brand assets (19-11), or replaced by the Pictures library and the Hero block (19-14)
  const hero = b.content.actions.filter(isHero19);
  const heroMoved = hero.every((a) => secs['Brand assets'].content.actions.some((x) => A(x) === A(a)));
  if (hero.length && !heroMoved) {
    if (j.content.actions.some(isHero19)) return 'the hero controls changed (neither moved unchanged into Brand assets nor replaced)';
    if (heads('Brand assets').indexOf('Pictures') < 0) return 'the hero controls are gone but Brand assets has no Pictures panel';
    if (!j.content.lines.some((t) => copy19.any(t) && /^A wide photo across the top/.test(t))) return 'the hero controls are gone but the Hero hint of §14 is not shown';
    want.actions = want.actions.filter((a) => !isHero19(a));
    const drop = ['Hero image', b.content.actions.some((a) => a.action === 'hero-remove') ? 'Replace image' : 'Upload image'];
    if (b.content.actions.some((a) => a.action === 'hero-remove')) drop.push('Remove');
    drop.forEach((t) => {
      const i = want.lines.indexOf(t);
      if (i >= 0) want.lines.splice(i, 1);
    });
    want.lines = want.lines.filter((t) => !HERO_HINT_OLD.test(t));
  }
  // plan 19-28: a RELOCATE_19 control absent from its section is admitted only when the layout does not honour it and the
  // section shows "{Layout} sets this."; its name and description lines go with it. Under a layout, any other absent listed
  // control is "control <id> missing".
  const admitted = [];
  const setLines = [];
  const legends = [];
  for (const r of RELOCATE_19) {
    const sec = secs[r.section];
    const absent = b.content.actions.filter(r.match).filter((a) => !sec.content.actions.some((x) => A(x) === A(a)));
    if (!absent.length) continue;
    const said = setByLayout19(r, j, layouts);
    if (!said) {
      if (r.control && j.meta && j.meta.layout) return `control ${r.control} missing`;
      continue;
    }
    admitted.push(...absent);
    setLines.push(said);
    // plan 19-30: the control's group legend goes with it (one per absent control group)
    if (r.legend) legends.push(r.legend);
  }
  if (admitted.length) {
    legends.forEach((t) => {
      const i = want.lines.indexOf(t);
      if (i >= 0) want.lines.splice(i, 1);
    });
    want.actions = want.actions.filter((a) => admitted.indexOf(a) < 0);
    admitted.forEach((a) =>
      [a.name, a.described].forEach((t) => {
        const i = t ? want.lines.indexOf(t) : -1;
        if (i >= 0) want.lines.splice(i, 1);
      })
    );
  }
  // plan 19-30: today's Header colour group was legended "Header" (console.js before 19-11); 19-11 renamed it "Header color"
  // (§14 Theme row) and the Header shape group's own legend "Header" matched it until 19-30 drew that group as its layout
  // line. The legacy legend is read as "Header color" when the Theme section shows it, or goes with the control when the
  // layout sets it.
  if (b.content.actions.some((a) => a.bind === 'tenant:nav') && want.lines.filter((t) => t === 'Header').length > j.content.lines.filter((t) => t === 'Header').length) {
    const i = want.lines.indexOf('Header');
    const colorAdmitted = legends.indexOf('Header color') >= 0;
    if (colorAdmitted) want.lines.splice(i, 1);
    else if (secs.Theme.content.lines.indexOf('Header color') >= 0) want.lines[i] = 'Header color';
  }
  // every base line, action and heading is still there
  for (const g of ['lines', 'actions', 'heads']) {
    const have = tally19(g === 'lines' ? j.content.lines : g === 'actions' ? j.content.actions : j.heads);
    const need = tally19(want[g]);
    const gone = Object.keys(need).find((k) => (have[k] || 0) < need[k]);
    if (gone) return `a base ${g === 'heads' ? 'heading' : g.slice(0, -1)} is missing: ${gone.slice(0, 160)}`;
  }
  // what is new is a repeat of a base item, or a §14 string, or a §8 section or panel name
  // plan 19-30: an offering's name (sponsor data, the Investment photos rows; same-screens.js studioRec records them)
  const offers = (j.p19offers || []).concat(...STUDIO_SECTIONS.map((n) => (secs[n] && secs[n].p19offers) || []));
  const known = (t) => copy19.any(t) || STUDIO_PANELS.indexOf(t) >= 0 || STUDIO_SECTIONS.indexOf(t) >= 0 || setLines.indexOf(t) >= 0 || offers.indexOf(t) >= 0;
  const baseKeys = { lines: tally19(b.content.lines), actions: tally19(b.content.actions), heads: tally19(b.heads) };
  const tiles = previewTiles19(j, ctx);
  const newLine = j.content.lines.find((t, i) => !baseKeys.lines[key19(t)] && !known(t) && !tiles.has(i));
  if (newLine) return `a new line not in §14: ${newLine.slice(0, 160)}`;
  const newHead = j.heads.find((x) => !baseKeys.heads[key19(x)] && !known(x.text));
  if (newHead) return `a new heading not in §14 or §8: ${newHead.text}`;
  const newAct = j.content.actions.find((a) => !baseKeys.actions[key19(a)] && !(a.name && known(a.name)));
  if (newAct) return `a new control whose name is not in §14: ${A(newAct).slice(0, 160)}`;
  // each listed relocation, exactly
  for (const r of RELOCATE_19) {
    const mine = b.content.actions.filter(r.match);
    if (!mine.length) continue;
    const sec = secs[r.section];
    const lost = mine.find((a) => admitted.indexOf(a) < 0 && !sec.content.actions.some((x) => A(x) === A(a)));
    if (lost) return `${r.what}: ${lost.name || lost.bind || lost.action} is not in ${r.section} unchanged`;
    if (!r.panels.some((pn) => heads(r.section).indexOf(pn) >= 0)) return `${r.what}: ${r.section} has no panel ${r.panels.join(' or ')}`;
  }
  // Configuration last: in the section holding it, after every relocated control
  for (const a of b.content.actions.filter(isCfg19)) {
    const n = STUDIO_SECTIONS.find((x) => secs[x].content.actions.some((y) => A(y) === A(a)));
    if (!n) return `Configuration: ${a.action} is in no section`;
    const list = secs[n].content.actions;
    const at = list.findIndex((y) => A(y) === A(a));
    const after = list.slice(at + 1).find((y) => RELOCATE_19.some((r) => r.match(y)) || isHero19(y));
    if (after) return `Configuration is not last in ${n}: ${after.name || after.bind || after.action} follows it`;
  }
  return null;
}

/* ---------- the rules (18-UI-SPEC Copywriting Contract C1..C7, §6.4 D-05, §7.11) ---------- */
const ASK = 'Ask me anything';
const isHelpButton = (a) => a.tag === 'button' && a.action === 'help-open' && a.name === 'Help';
function renameHelp(b) {
  const e = clone(b);
  const i = e.frame.actions.findIndex(isHelpButton);
  e.frame.actions[i].name = ASK;
  const j = e.frame.lines.indexOf('Help');
  if (j >= 0) e.frame.lines[j] = ASK;
  return e;
}
const helpButtons = (b) => b.frame.actions.filter(isHelpButton).length;
const isHelpField = (a) => a.tag === 'input' && a.placeholder === 'Ask a question' && a.name === 'Ask a question';
const isIntakeLink = (a) => a.tag === 'a' && a.href === '#console-intake' && a.name === 'Offering intake';
// brand.js FONTS labels (the Typeface radios' names end with them)
const FONT_LABELS = { funnel: 'Funnel', hanken: 'Hanken Grotesk', serif: 'Source Serif & Sans', plex: 'IBM Plex Sans', franklin: 'Public Sans', manrope: 'Manrope' };
const NEW_FONT = { key: 'brygada', label: 'Brygada & Ysabeau' };
const isFontRadio = (a) => a.tag === 'input' && a.type === 'radio' && a.bind === 'tenant:font';
/*
 * Plan 19-30 (19-26 L4, §14 "The layout's own type"): the Typeface radios gain one more option, first in the list: value
 * 'layout', named "The layout's own type" after the same "Aa" as the pairs, checked only when the record's font is 'layout';
 * nothing else. layoutFontWanted19: the base has no such radio and the plan's first Typeface radio is it.
 */
const LAYOUT_FONT_19 = { key: 'layout', label: "The layout's own type" };
function layoutFontWanted19(b, ctx) {
  if (b.content.actions.some((a) => isFontRadio(a) && a.value === LAYOUT_FONT_19.key)) return false;
  const first = ctx && ctx.plan ? ctx.plan.content.actions.find(isFontRadio) : null;
  return !!first && first.value === LAYOUT_FONT_19.key;
}
function addLayoutFont19(b, ctx) {
  if (!layoutFontWanted19(b, ctx)) return b;
  const e = clone(b);
  const radios = e.content.actions.filter(isFontRadio);
  const first = radios[0];
  const old = FONT_LABELS[first.value] || (first.value === NEW_FONT.key ? NEW_FONT.label : first.value === NEW_FONT_19.key ? NEW_FONT_19.label : '');
  if (!old || !first.name.endsWith(old)) return b;
  const on = !!(ctx.plan.meta && ctx.plan.meta.font === LAYOUT_FONT_19.key);
  const add = Object.assign(clone(first), { value: LAYOUT_FONT_19.key, name: first.name.slice(0, first.name.length - old.length) + LAYOUT_FONT_19.label, checked: on });
  if (on) radios.forEach((a) => (a.checked = false));
  e.content.actions.splice(e.content.actions.indexOf(first), 0, add);
  const j = e.content.lines.indexOf(first.name);
  if (j < 0) return b;
  e.content.lines.splice(j, 0, add.name);
  if (on) e.meta.font = LAYOUT_FONT_19.key;
  return e;
}
// §8: the 24 marks in order, and the five old keys' new marks
const MARKS24 = [
  ['crest', 'Crest'], ['escutcheon', 'Escutcheon'], ['seal', 'Seal'], ['cartouche', 'Cartouche'], ['keystone', 'Keystone'], ['portico', 'Portico'],
  ['column', 'Column'], ['tower', 'Tower'], ['laurel', 'Laurel'], ['crown', 'Crown'], ['key', 'Key'], ['compass', 'Compass'],
  ['quatrefoil', 'Quatrefoil'], ['lozenge', 'Lozenge'], ['chevrons', 'Chevrons'], ['sunburst', 'Sunburst'], ['bastion', 'Bastion'], ['rosette', 'Rosette'],
  ['banner', 'Banner'], ['obelisk', 'Obelisk'], ['gate', 'Gate'], ['balance', 'Balance'], ['acorn', 'Acorn'], ['ledger', 'Ledger']
];
const OLD_MARKS = [['monogram', 'Monogram'], ['wing', 'Wing'], ['ridge', 'Ridge'], ['wave', 'Wave'], ['arch', 'Arch']];
const MARK_MAP = { monogram: 'cartouche', wing: 'chevrons', ridge: 'sunburst', wave: 'rosette', arch: 'portico' };
const isOldMark = (a) => a.action === 'mark' && a.data && OLD_MARKS.some(([k]) => k === a.data.mark);

/** C5: inside the merged page's intake panel, h1 -> h2 and each h2 of the step's own panels -> h3, every text unchanged. */
const c5 = (heads) => heads.map((x) => ({ level: x.level === 1 ? 2 : x.level === 2 ? 3 : x.level, text: x.text }));

// plan 15-11's Team hint (rule P15-11-TEAM)
const TEAM_HINT_OLD_15 = 'Simulated in this demo: a live portal emails them a link to set a password and turn on two-step sign-in.';
const TEAM_HINT_NEW_15 = 'A live portal emails them a link to set a password and turn on two-step sign-in (simulated in this demo).';
// fix-gate19a, plan 19-47 (19-22 BR-18, O29): the notice composer's optional picture field, unset (console.js noticePicField):
// exactly these four lines right after the Message field's label, and its one button right after the Message textarea
const NOTICE_PIC_19 = ['Picture Optional', 'Not set', 'Choose from your pictures', "Shown with this notice on the investor's Updates page and Home."];
const NOTICE_PIC_ACT_19 = { tag: 'button', type: 'button', action: 'post-picture', data: { op: 'choose' }, name: 'Choose from your pictures' };
const isNoticeBody19 = (a) => a.tag === 'textarea' && a.bind === 'notice:body';
const isMessageLabel19 = (t) => /^MessagePersonalized for each investor: /.test(t);
/** The base Notices record with 19-47's unset picture field added where it is drawn; null when the base has no Message field. */
function noticePic19(b) {
  const li = b.content.lines.findIndex(isMessageLabel19);
  const ai = b.content.actions.findIndex(isNoticeBody19);
  if (li < 0 || ai < 0) return null;
  const e = clone(b);
  e.content.lines.splice(li + 1, 0, ...NOTICE_PIC_19);
  e.content.actions.splice(ai + 1, 0, clone(NOTICE_PIC_ACT_19));
  return e;
}
// fix-gate19a, plan 14-11 (63c9451a, merged after PRE19 bd6a7ed0): no second period after a name that ends in one
// ("Fund II, L.P.." -> "Fund II, L.P."). Exactly a letter's period followed by one more, never an ellipsis.
const DOT2_RE_14 = /([A-Za-z]\.)\.(?!\.)/g;
const undot14 = (t) => (typeof t === 'string' ? t.replace(DOT2_RE_14, '$1') : t);
const hasDot2_14 = (r) => r.frame.lines.concat(r.content.lines).some((t) => DOT2_RE_14.test(t) && !(DOT2_RE_14.lastIndex = 0));
// fix-p17-records, plans 17-05 (9667b4bb, crmPanel) and 17-04 (a7c26977, Download CRM file), merged after PRE19 bd6a7ed0: the
// self-serve Integrations page gains the CRM panel, unserved (no server, or a shared token: PD-20): its heading, exactly one
// of its two mode sentences, the Download CRM file button and its hint, right before "Recent verification activity" (the
// panel after it, which has no control), the button after every control of the page
const CRM_LINE_17 = ['Connecting your CRM needs your integration server.', 'Connecting your CRM needs the portal opened from your integration server, with your own sign-in.'];
const CRM_ACT_17 = { tag: 'button', type: 'button', action: 'crm-export', name: 'Download CRM file' };
const CRM_HINT_17 = 'A spreadsheet file of the same fields, for any CRM.';
const CRM_NEXT_17 = 'Recent verification activity';
const isCrm17 = (a) => a.action === 'crm-export';
/** The base Integrations record with 17-05's unserved CRM panel added where it is drawn (the mode sentence the plan shows); null when it cannot be placed. */
function crm17(b, plan) {
  const mode = CRM_LINE_17.filter((t) => plan.content.lines.indexOf(t) >= 0);
  const li = b.content.lines.lastIndexOf(CRM_NEXT_17);
  const hi = b.heads.map((x) => x.text).lastIndexOf(CRM_NEXT_17);
  if (mode.length !== 1 || li < 0 || hi < 0) return null;
  const e = clone(b);
  e.content.lines.splice(li, 0, 'CRM', mode[0], CRM_ACT_17.name, CRM_HINT_17);
  e.content.actions.push(clone(CRM_ACT_17));
  e.heads.splice(hi, 0, { level: b.heads[hi].level, text: 'CRM' });
  return e;
}
// fix-letterbox-records, plan 01.4-19 (D-20; 34a48ece, "dates in parts and letter boxes through the editor"), merged after
// PRE19 bd6a7ed0: the field editor's properties of a text or name field gain the "Letter boxes (0 for none)" number input
// (esign.js shapeControlsHTML, es-fcomb), right after Label and the Required row, before the placement controls ("Filled
// in from onboarding", then "Who gets this field"). A field with no letter boxes shows 0. Nothing else.
const COMB_ACT_014 = { tag: 'input', type: 'number', change: 'es-fprop', data: { k: 'comb' }, id: 'es-fcomb', name: 'Letter boxes (0 for none)', value: '0' };
const isComb014 = (a) => a.id === 'es-fcomb';
/** The base record of a marked field's properties with 01.4-19's Letter boxes row added where it is drawn; null when it cannot be placed. */
function comb014(b) {
  const acts = b.content.actions;
  const type = acts.filter((a) => a.id === 'es-ft');
  if (type.length !== 1 || (type[0].value !== 'text' && type[0].value !== 'name') || !acts.some((a) => a.id === 'es-fl')) return null;
  const ai = acts.findIndex((a) => a.id === 'es-fp' || a.id === 'es-fw');
  if (ai < 0) return null;
  const li = b.content.lines.lastIndexOf(acts[ai].name);
  if (li < 0) return null;
  const e = clone(b);
  e.content.lines.splice(li, 0, COMB_ACT_014.name);
  e.content.actions.splice(ai, 0, clone(COMB_ACT_014));
  return e;
}
const RULES = [
  {
    id: 'C1',
    why: '18-UI-SPEC Copywriting C1, §6.1, §6.3 (D-04): the console bar\'s Help button becomes the Ask control "Ask me anything"',
    when: (b) => !b.dialog && b.meta.edition === 'diy' && b.meta.console && helpButtons(b) === 1,
    apply: (b) => renameHelp(b)
  },
  {
    id: 'C2',
    why: '18-UI-SPEC Copywriting C2, §6.2, §6.3 (D-04, D-16): the investor and invitation footer\'s Help button becomes one header Ask control "Ask me anything" (frame multiset: it may move)',
    when: (b) => !b.dialog && b.meta.edition === 'diy' && !b.meta.console && helpButtons(b) === 1,
    apply: (b) => renameHelp(b)
  },
  {
    id: 'C3',
    why: '18-UI-SPEC Copywriting C3: the help dialog\'s field placeholder and aria-label "Ask a question" -> "Ask me anything"; nothing else',
    when: (b) => b.dialog && b.content.actions.filter(isHelpField).length === 1,
    apply: (b) => {
      const e = clone(b);
      const f = e.content.actions.find(isHelpField);
      f.placeholder = ASK;
      f.name = ASK;
      return e;
    }
  },
  {
    id: 'C4',
    why: '18-UI-SPEC Copywriting C4, §6.4 (D-05): the console menu entry "Offering intake" is removed; "Offerings" is the one entry',
    when: (b) => !b.dialog && b.meta.console && b.frame.actions.filter(isIntakeLink).length === 1,
    apply: (b) => {
      const e = clone(b);
      e.frame.actions.splice(e.frame.actions.findIndex(isIntakeLink), 1);
      const j = e.frame.lines.indexOf('Offering intake');
      if (j >= 0) e.frame.lines.splice(j, 1);
      return e;
    }
  },
  {
    id: 'C5',
    why: '18-UI-SPEC Copywriting C5 (D-05): the intake step\'s headings one level down inside the merged page (applied only inside M)',
    when: () => false,
    apply: (b) => b
  },
  {
    id: 'C6',
    why: '18-UI-SPEC Copywriting C6 (Q4, D-14, PC-18-03-1): Portal and brand gains the type pair "Brygada & Ysabeau" first; a firm whose stored font the plan tree switched from funnel to brygada shows it checked',
    when: (b) => !b.dialog && b.meta.hash === '#console-brand' && b.content.actions.some(isFontRadio) && !b.content.actions.some((a) => isFontRadio(a) && a.value === NEW_FONT.key),
    apply: (b, ctx) => {
      const e = clone(b);
      const i = e.content.actions.findIndex(isFontRadio);
      const first = e.content.actions[i];
      const old = FONT_LABELS[first.value] || '';
      const stem = old && first.name.endsWith(old) ? first.name.slice(0, first.name.length - old.length) : '';
      const q4 = !!(ctx && ctx.plan && ctx.plan.meta.font === NEW_FONT.key && b.meta.font === 'funnel');
      const add = Object.assign(clone(first), { value: NEW_FONT.key, name: stem + NEW_FONT.label, checked: q4 });
      if (q4)
        e.content.actions.forEach((a) => {
          if (isFontRadio(a) && a.value === 'funnel') a.checked = false;
        });
      e.content.actions.splice(i, 0, add);
      const j = e.content.lines.indexOf(first.name);
      if (j >= 0) e.content.lines.splice(j, 0, add.name);
      e.meta.font = q4 ? NEW_FONT.key : b.meta.font;
      return e;
    }
  },
  {
    id: 'C7',
    why: '18-UI-SPEC Copywriting C7, §8 (D-10): the five mark buttons become the 24 marks in §8\'s order; the pressed one is the stored key\'s new mark',
    when: (b) => !b.dialog && b.meta.hash === '#console-brand' && b.content.actions.filter(isOldMark).length === OLD_MARKS.length,
    apply: (b) => {
      const e = clone(b);
      const i = e.content.actions.findIndex(isOldMark);
      const first = e.content.actions[i];
      const stored = MARK_MAP[b.meta.mark] || b.meta.mark;
      const marks = MARKS24.map(([k, label]) => Object.assign(clone(first), { data: Object.assign({}, first.data, { mark: k }), name: label, pressed: String(stored === k) }));
      e.content.actions = e.content.actions.filter((a) => !isOldMark(a));
      e.content.actions.splice(i, 0, ...marks);
      const j = e.content.lines.indexOf(OLD_MARKS[0][1]);
      if (j >= 0 && OLD_MARKS.every(([, l], k) => e.content.lines[j + k] === l)) e.content.lines.splice(j, OLD_MARKS.length, ...MARKS24.map(([, l]) => l));
      return e;
    }
  },
  {
    id: 'M',
    why: '18-UI-SPEC §6.4 (D-05): for a role allowed Offering intake, Offerings and Offering intake are one page: the Offerings content, then the intake content (C5), the Offerings link current on both routes',
    when: (b, ctx) => !b.dialog && b.meta.console && (b.meta.hash === '#console-offerings' || b.meta.hash === '#console-intake') && !!(ctx && ctx.baseByKey && mergeParts(b, ctx)),
    apply: (b, ctx) => {
      const { off, ik } = mergeParts(b, ctx);
      const e = clone(b);
      e.content = { lines: off.content.lines.concat(ik.content.lines), actions: off.content.actions.concat(ik.content.actions) };
      e.heads = off.heads.concat(c5(ik.heads));
      e.charts = off.charts.concat(ik.charts);
      e.frame.actions.forEach((a) => {
        if (a.tag === 'a' && a.href === '#console-offerings') a.current = 'page';
        else if (a.current === 'page' && a.href === '#console-intake') delete a.current;
      });
      return e;
    }
  }
  ,
  /* ---------- phase 19 (plan 19-02): 19-UI-SPEC §7, §8, §11, §12, §14; self-serve only (never index.html) ---------- */
  {
    id: 'P19-AREA',
    why: '19-UI-SPEC §7, §11.1, §12 (BR-11, BR-17): on a self-serve investor page the fixed areas ([data-area]) move freely; the lines, actions and headings outside [data-block] equal the base\'s as a multiset, and inside each area keep the base\'s order',
    when: (b, ctx) => isInvestor19(b, ctx) && ctx.plan.p19.areas.length > 0,
    apply: (b, ctx) => {
      const p = ctx.plan;
      const out = outsideBlocks(p);
      if (!out) return b;
      if (!sameMulti(b.content.lines, out.lines) || !sameMulti(b.content.actions, out.actions) || !sameMulti(b.heads, out.heads)) return b;
      if (!p.p19.areas.every((a) => inOrder(a.lines, b.content.lines) && inOrder(a.actions, b.content.actions) && inOrder(a.heads, b.heads))) return b;
      const charts = chartsInOrder(b.charts, out.charts);
      if (!charts) return b;
      const e = clone(b);
      e.content = { lines: out.lines.slice(), actions: clone(out.actions) };
      e.heads = clone(out.heads);
      e.charts = clone(charts);
      return e;
    }
  },
  {
    id: 'P19-BLOCK',
    why: '19-UI-SPEC §6, §11.2, §12, §14 (BR-25): each line, heading and control name inside a sponsor block ([data-block]) is a sponsor-entered string of the tenant JSON the screen was drawn from or of ws.offerings (names, picture captions, terms, summaries), or an investor string of §14 exactly; never a vendor name or the forbidden word',
    when: (b, ctx) => isInvestor19(b, ctx) && ctx.plan.p19.blocks.length > 0,
    apply: (e0, ctx) => {
      const p = ctx.plan;
      const out = outsideBlocks(p);
      if (!out) return e0;
      const ok = (t) => blockText19(t, p);
      const fine = p.p19.blocks.every((x) => x.lines.every(ok) && x.heads.every((hd) => ok(hd.text)) && x.charts.every((c) => ok(c.label)) && x.actions.every((a) => ['name', 'title', 'alt', 'placeholder'].every((k) => !a[k] || ok(a[k]))));
      if (!fine) return e0;
      // the page without its blocks is what the base (or the rules before this one) gives
      if (A(e0.content.lines) !== A(out.lines) || A(e0.content.actions) !== A(out.actions) || A(e0.heads) !== A(out.heads) || chartsSame(e0.charts, out.charts).length) return e0;
      const e = clone(e0);
      e.content = clone(p.content);
      e.heads = clone(p.heads);
      e.charts = clone(p.charts);
      return e;
    }
  },
  {
    id: 'P19-LAYOUT',
    why: '19-26 Layout rules L7 (words) and 19-CONTEXT.md\'s limit "figures, documents, required steps and legal text can be moved and restyled but not removed or altered" (plan 19-28, BR-27): on a self-serve investor page drawn under a layout (body lay-<key>), the content may move, split and restyle when (1) every base action (tag, href, data-action, data-id, name) is there at least as often, (2) every base figure at least as often, (3) every word of this tree a word of the base page, of a sponsor string or of a §14 string, and (4) every base text line there, whole or split across adjacent lines (a column heading: each of its words anywhere); a counter "NN of NN" allowed',
    when: (b, ctx) => isInvestor19(b, ctx) && !!ctx.plan.meta.layout,
    whyNot: (b, ctx) => layoutWhyNot19(b, ctx.plan),
    apply: (b, ctx) => {
      if (layoutWhyNot19(b, ctx.plan)) return b;
      const e = clone(b);
      e.content = clone(ctx.plan.content);
      e.heads = clone(ctx.plan.heads);
      e.charts = clone(ctx.plan.charts);
      return e;
    }
  },
  {
    id: 'P19-FRAME',
    why: '19-UI-SPEC §7 Frame, §13.3 (BR-02): the frame\'s items stay a multiset of the base\'s; a repeated frame link with the same href and name (A\'s phone tab bar) and a link #p-<slug> to a published custom page (its name) are allowed',
    when: (b, ctx) => isInvestor19(b, ctx),
    apply: (b, ctx) => {
      const p = ctx.plan;
      const left = tally19(b.frame.actions);
      const added = [];
      p.frame.actions.forEach((a) => {
        const k = key19(a);
        if (left[k]) return void left[k]--;
        const dup = a.tag === 'a' && typeof a.href === 'string' && b.frame.actions.some((x) => x.tag === 'a' && x.href === a.href && x.name === a.name);
        const m = a.tag === 'a' && /^#p-([a-z0-9-]+)$/.exec(a.href || '');
        const page = m && (p.p19.custom || []).some((c) => c.slug === m[1] && sq19(c.name) === a.name);
        if (dup || page) added.push(a);
      });
      if (!added.length) return b;
      const e = clone(b);
      added.forEach((a) => {
        e.frame.actions.push(clone(a));
        if (a.name) e.frame.lines.push(a.name);
      });
      return e;
    }
  },
  {
    id: 'P19-OQ4',
    why: '19-UI-SPEC §7 Frame (phone, OQ-4, direction B): only when the page draws the tab strip (NS.brand.lookOf(tenant).phoneNav "strip", stored or the direction\'s default), exactly two changes from the base: the Menu button (nav-toggle) is gone and the strip\'s links are shown, equal to the base tree\'s investor menu items in order (labels from theme.navItems when stored) with Sign out last; and the compact phone lockup: the logo tagline dropped, the firm name kept',
    when: (b, ctx) => isInvestor19(b, ctx) && ctx.plan.p19.phoneNav === 'strip' && b.frame.actions.some(isMenu19) && !ctx.plan.frame.actions.some(isMenu19) && !!(b.p19 && (b.p19.navLinks || []).length),
    apply: (b, ctx) => {
      const p = ctx.plan.p19;
      const want = stripWant(b.p19.navLinks, p.storedNav);
      const end = want[want.length - 1];
      if (end.href !== '#sign-in' || end.name !== 'Sign out') return b;
      const pair = (l) => (l || []).map((x) => [x.href, x.name, x.current || '']);
      if (A(pair(p.navLinks)) !== A(pair(want))) return b;
      const e = clone(b);
      e.frame.actions = e.frame.actions.filter((a) => !isMenu19(a));
      const j = e.frame.lines.indexOf('Menu');
      if (j >= 0) e.frame.lines.splice(j, 1);
      // the strip's links: those the base frame does not show already (its open menu shows them)
      const left = tally19(e.frame.actions);
      want.forEach((w) => {
        const a = { tag: 'a', href: w.href, name: w.name };
        if (w.current) a.current = w.current;
        const k = key19(a);
        if (left[k]) return void left[k]--;
        e.frame.actions.push(a);
        e.frame.lines.push(w.name);
      });
      // the compact lockup: the line "<name><tagline>" becomes "<name>" (the name kept), when this tree shows it so
      const lk = p.lock || {};
      if (lk.tagline)
        [lk.short, lk.name].filter(Boolean).forEach((n) => {
          const full = n + lk.tagline;
          const i = e.frame.lines.indexOf(full);
          if (i >= 0 && ctx.plan.frame.lines.indexOf(full) < 0 && ctx.plan.frame.lines.indexOf(n) >= 0) e.frame.lines[i] = n;
        });
      return e;
    }
  },
  {
    id: 'P19-STUDIO',
    why: '19-UI-SPEC §8, §9 O25, §14 (BR-21): diy.html Portal and brand in four sections: the union of the sections\' records holds every base line, action and heading; each control of RELOCATE_19 is in its section and panel unchanged; the hero controls moved unchanged into Brand assets (19-11) or replaced by the Pictures library and the Hero hint (19-14); Configuration last; every new line, heading and control name a §14 string or a §8 name',
    when: (b, ctx) => !b.dialog && b.meta.console && b.meta.edition === 'diy' && b.meta.hash === '#console-brand' && P19_PAGES.indexOf(b.meta.page) >= 0 && !!(ctx && ctx.plan && ctx.plan.p19studio),
    apply: (b, ctx) => (studioWhyNot(b, ctx.plan, undefined, ctx) ? b : clone(ctx.plan))
  },
  {
    // Added by the orchestrator fix task of 2026-12-08 (tree 8c207297): phase 19's SAME SCREENS compares with PRE19
    // bd6a7ed0, and plan 15-11 (merged to main after PRE19, commit 2773d09c; 15-11-SUMMARY deviation 4, phase 13's C-18
    // marker) rewrote this one Team hint on purpose. Exactly that sentence, nothing else on the page.
    id: 'P15-11-TEAM',
    why: '15-11-SUMMARY deviation 4 (C-18): self-serve Team, the preview hint "Simulated in this demo: a live portal emails them a link to set a password and turn on two-step sign-in." becomes "A live portal emails them a link to set a password and turn on two-step sign-in (simulated in this demo)."',
    when: (b, ctx) => !b.dialog && b.meta.console && b.meta.edition === 'diy' && b.meta.hash === '#console-team' && b.content.lines.indexOf(TEAM_HINT_OLD_15) >= 0 && !!(ctx && ctx.plan) && ctx.plan.content.lines.indexOf(TEAM_HINT_OLD_15) < 0,
    apply: (b) => {
      const e = clone(b);
      e.content.lines = e.content.lines.map((t) => (t === TEAM_HINT_OLD_15 ? TEAM_HINT_NEW_15 : t));
      e.content.actions.forEach((a) => {
        if (a.described === TEAM_HINT_OLD_15) a.described = TEAM_HINT_NEW_15;
      });
      return e;
    }
  },
  {
    id: 'P19-NOTICE-PIC',
    why: '19-47 (19-22 BR-18, O29; owner: more pictures from the sponsor): self-serve Notices, the composer gains the optional picture field, unset: "Picture Optional", "Not set", "Choose from your pictures" (post-picture, op choose) and its hint, right after the Message field; nothing else',
    when: (b, ctx) => !b.dialog && b.meta.console && b.meta.edition === 'diy' && b.meta.hash === '#console-notices' && !b.content.actions.some((a) => a.action === 'post-picture') && !!(ctx && ctx.plan) && ctx.plan.content.actions.some((a) => a.action === 'post-picture') && !!noticePic19(b),
    apply: (b) => noticePic19(b)
  },
  {
    // fix-p17-records: phase 17's CRM panel on the self-serve Integrations page (plans 17-05 and 17-04), merged after PRE19
    id: 'P17-CRM',
    why: '17-05 (CRM-01, PD-20; 9667b4bb) with 17-04 (D-04, PD-29; a7c26977): self-serve Integrations gains the CRM panel as drawn with no server or a shared token: heading "CRM", one mode sentence, the "Download CRM file" button (crm-export) and its hint, right before "Recent verification activity"; nothing else',
    when: (b, ctx) => !b.dialog && b.meta.console && b.meta.edition === 'diy' && b.meta.hash === '#console-integrations' && !b.content.actions.some(isCrm17) && !!(ctx && ctx.plan) && ctx.plan.content.actions.some(isCrm17) && !!crm17(b, ctx.plan),
    apply: (b, ctx) => crm17(b, ctx.plan)
  },
  {
    // fix-letterbox-records: plan 01.4-19's Letter boxes row in the field editor's properties, merged after PRE19
    id: 'P01.4-19-COMB',
    why: '01.4-19 (D-20; 34a48ece): the field editor\'s properties of a text or name field gain the "Letter boxes (0 for none)" number input (es-fcomb, 0 for a field without letter boxes), right before "Filled in from onboarding" (or "Who gets this field"); nothing else',
    when: (b, ctx) => !b.dialog && b.meta.console && /^#console-envelope-/.test(b.meta.hash || '') && !b.content.actions.some(isComb014) && !!(ctx && ctx.plan) && ctx.plan.content.actions.some(isComb014) && !!comb014(b),
    apply: (b) => comb014(b)
  },
  {
    id: 'P14-11-DOT',
    why: '14-11 (63c9451a): no second period after a name that ends in one ("Kestrel Bay Fund II, L.P.." becomes "Kestrel Bay Fund II, L.P."); every line, name and description, nothing else',
    when: (b, ctx) => hasDot2_14(b) && !!(ctx && ctx.plan) && !hasDot2_14(ctx.plan),
    apply: (b) => {
      const e = clone(b);
      ['frame', 'content'].forEach((k) => {
        e[k].lines = e[k].lines.map(undot14);
        (e[k].actions || []).forEach((a) => ['name', 'described', 'value'].forEach((f) => (a[f] = undot14(a[f]))));
      });
      e.heads = e.heads.map((x) => Object.assign({}, x, { text: undot14(x.text) }));
      return e;
    }
  },
  {
    id: 'P19-FONT',
    why: '19-UI-SPEC §3, §11.6, §14 New pair (OQ-5, plan 19-03): on self-serve Portal and brand the Typeface radios gain exactly one option, "Bona Nova & Hanken" (value bonanova), after the last pair; it is checked (and Brygada & Ysabeau unchecked) only when the firm stored brygada on the base tree and bonanova on this one (19-03 tenants.js selfServeDefaults); and (plan 19-30, 19-26 L4) one more, first in the list: value \'layout\', "The layout\'s own type" (§14), checked only when the record\'s font is \'layout\'; nothing else',
    when: (b, ctx) => !b.dialog && b.meta.console && b.meta.edition === 'diy' && b.meta.hash === '#console-brand' && P19_PAGES.indexOf(b.meta.page) >= 0 && b.content.actions.some(isFontRadio) && (!b.content.actions.some((a) => isFontRadio(a) && a.value === NEW_FONT_19.key) || layoutFontWanted19(b, ctx)),
    apply: (b, ctx) => {
      if (b.content.actions.some((a) => isFontRadio(a) && a.value === NEW_FONT_19.key)) return addLayoutFont19(b, ctx);
      const e = clone(b);
      const sw = !!(ctx && ctx.plan && ctx.plan.meta.font === NEW_FONT_19.key && b.meta.font === NEW_FONT.key);
      const radios = e.content.actions.filter(isFontRadio);
      const last = radios[radios.length - 1];
      const old = FONT_LABELS[last.value] || (last.value === NEW_FONT.key ? NEW_FONT.label : '');
      if (!old || !last.name.endsWith(old)) return b;
      const add = Object.assign(clone(last), { value: NEW_FONT_19.key, name: last.name.slice(0, last.name.length - old.length) + NEW_FONT_19.label, checked: sw });
      if (sw)
        e.content.actions.forEach((a) => {
          if (isFontRadio(a) && a.value === NEW_FONT.key) a.checked = false;
        });
      e.content.actions.splice(e.content.actions.lastIndexOf(last) + 1, 0, add);
      const j = e.content.lines.lastIndexOf(last.name);
      if (j < 0) return b;
      e.content.lines.splice(j + 1, 0, add.name);
      e.meta.font = sw ? NEW_FONT_19.key : b.meta.font;
      return addLayoutFont19(e, ctx);
    }
  },
  {
    id: 'P19-SIGNIN',
    why: '19-UI-SPEC §7 Sign-in row, §15 Pictures: the sponsor\'s sign-in picture shown where today it is hidden (phones): an added picture whose alt is the tenant\'s sign-in picture alt, or empty',
    when: (b, ctx) => isInvestor19(b, ctx) && /^#sign-in/.test(b.meta.hash) && !!(b.p19 && b.p19.signinImgs && ctx.plan.p19.signinImgs),
    apply: (b, ctx) => {
      const p = ctx.plan.p19;
      const left = b.p19.signinImgs.slice();
      const extra = [];
      p.signinImgs.forEach((alt) => {
        const i = left.indexOf(alt);
        if (i >= 0) left.splice(i, 1);
        else extra.push(alt);
      });
      if (!extra.length || !extra.every((alt) => alt === '' || alt === (p.signinAlt || ''))) return b;
      const e = clone(b);
      e.p19.signinImgs = b.p19.signinImgs.concat(extra);
      return e;
    }
  }
];
/** The base records M joins: the same role's Offerings and Offering intake (the intake page drawn, its upload field there). */
function mergeParts(b, ctx) {
  const at = (h) => Object.values(ctx.baseByKey).find((r) => r.meta.hash === h && r.meta.role === b.meta.role && r.meta.page === b.meta.page && r.size === b.size);
  const off = at('#console-offerings');
  const ik = at('#console-intake');
  if (!off || !ik || !ik.content.actions.some((a) => a.id === 'ik-files')) return null;
  return { off, ik };
}

/* ---------- charts (§7.11, CH) ---------- */
const AMOUNT_RE = /\$\s?\d[\d,]*(?:\.\d+)?\s?[KMB]?\b|\d+(?:\.\d+)?%/g;
const trim2 = (n) => String(Number(n.toFixed(2)));
const compact = (v) => (v >= 1e6 ? '$' + trim2(v / 1e6) + 'M' : v >= 1e3 ? '$' + trim2(v / 1e3) + 'K' : '$' + Math.round(v));
function amountValue(s) {
  const t = String(s).replace(/[\s$,]/g, '');
  if (/%$/.test(t)) return { pct: Number(t.slice(0, -1)) };
  const m = /^([\d.]+)([KMB]?)$/.exec(t);
  if (!m) return null;
  return { v: Number(m[1]) * ({ K: 1e3, M: 1e6, B: 1e9 }[m[2]] || 1), compact: !!m[2] };
}
function amountShown(a, texts) {
  const x = amountValue(a);
  if (!x) return false;
  const known = texts.flatMap((t) => (String(t).match(AMOUNT_RE) || []).map(amountValue)).filter(Boolean);
  if (x.pct !== undefined) return known.some((k) => k.pct === x.pct);
  return known.some((k) => k.v !== undefined && (Math.abs(k.v - x.v) < 0.005 || (x.compact && compact(k.v) === String(a).replace(/\s/g, '')) || Math.abs(k.v * 100 - x.v) < 0.5));
}
function noteOk(note, base, plan) {
  if (base.notes.indexOf(note) >= 0) return true;
  const texts = plan.context.concat([plan.label]);
  if (plan.context.indexOf(note) >= 0) return true;
  const amounts = note.match(AMOUNT_RE) || [];
  const words = note.replace(AMOUNT_RE, ' ').replace(/\s+/g, ' ').trim();
  const hay = texts.join('\n').toLowerCase();
  if (!amounts.length) return !!words && hay.indexOf(words.toLowerCase()) >= 0;
  return amounts.every((a) => amountShown(a, texts)) && (!words || hay.indexOf(words.toLowerCase()) >= 0);
}
function chartsSame(b, p) {
  const out = [];
  if (b.length !== p.length) return [{ region: 'charts', at: 'count', base: b.length, plan: p.length }];
  b.forEach((c, i) => {
    if (c.label !== p[i].label) out.push({ region: 'charts', at: `#${i + 1} label`, base: c.label, plan: p[i].label });
    p[i].notes.forEach((n) => {
      if (!noteOk(n, c, p[i])) out.push({ region: 'charts', at: `#${i + 1} note`, base: c.notes.join(' | '), plan: n });
    });
  });
  return out;
}

/* ---------- plan 19-28: P19-LAYOUT (19-26 L7, 19-CONTEXT.md's limit) ---------- */
// a figure: an amount or percentage (AMOUNT_RE), a multiple (1.40x), a date (Nov 27, 2026; November 2026; 11/27/2026; 2026-11-27)
const MONTH19 = '(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\\.?';
const FIGURE_RE = new RegExp([AMOUNT_RE.source, '\\b\\d+(?:\\.\\d+)?x\\b', `\\b${MONTH19} \\d{1,2}, \\d{4}\\b`, `\\b${MONTH19} \\d{4}\\b`, '\\b\\d{1,2}/\\d{1,2}/\\d{2,4}\\b', '\\b\\d{4}-\\d{2}-\\d{2}\\b'].join('|'), 'g');
// a counter of §14 "{i} of {n}" with two-digit numbers (Gallery 19-39): its numbers are not figures, its "of" is §14's
const COUNTER_RE = /\b\d{2} of \d{2}\b/g;
const figures19 = (texts) => [].concat(...texts.map((t) => String(t).replace(COUNTER_RE, ' ').match(FIGURE_RE) || [])).map((f) => f.replace(/\s+/g, ' ').trim());
const words19 = (t) => String(t || '').replace(COUNTER_RE, ' ').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
const actKey19 = (a) => A({ tag: a.tag, href: a.href, action: a.action, id: a.data && a.data.id, name: a.name });
const isFigureOnly19 = (t) => !/[\p{L}\p{N}]/u.test(String(t).replace(FIGURE_RE, ' '));
const flat19 = (t) => String(t).replace(/\s+/g, '');
let copyWords19 = null;
/** Every word of a §14 string: lib19.copy's templates when lib19 is on this tree, and 19-UI-SPEC §14 read by line ({slots} dropped). */
function copyWordSet19() {
  if (copyWords19) return copyWords19;
  const out = new Set();
  const add = (t) => words19(String(t).replace(/\{[^}]+\}/g, ' ')).forEach((w) => out.add(w));
  const lib = lib19Copy();
  if (lib && lib.TEMPLATES) Object.keys(lib.TEMPLATES).forEach((k) => add(lib.TEMPLATES[k]));
  copyTable().rows.forEach((r) => r.raw.forEach(add));
  copyWords19 = out;
  return out;
}
/** The texts a record shows in its content: lines, headings, action names, alts, titles, placeholders, chart labels and the text drawn in charts. */
const shown19 = (r) => r.content.lines.concat(r.heads.map((x) => x.text), ...r.content.actions.map((a) => ['name', 'alt', 'title', 'placeholder'].map((k) => a[k] || '')), r.charts.map((c) => c.label), ...r.charts.map((c) => c.notes));
/** null when the plan record p keeps the base b's actions, figures, words and lines (P19-LAYOUT (1)-(4)), else { at, base, plan } naming the first. */
function layoutWhyNot19(b, p) {
  // (1) every base action, at least as often
  const haveA = tally19(p.content.actions.map(actKey19));
  const needA = tally19(b.content.actions.map(actKey19));
  const goneA = Object.keys(needA).find((k) => (haveA[k] || 0) < needA[k]);
  if (goneA) return { at: 'condition (1) a base action is missing', base: goneA, plan: `${haveA[goneA] || 0} of ${needA[goneA]}` };
  // (2) every base figure (content lines, chart labels and the text drawn in charts, such as Home's ladder), at least as often
  const figs = (r) => figures19(r.content.lines.concat(r.charts.map((c) => c.label), ...r.charts.map((c) => c.notes)));
  const haveF = tally19(figs(p));
  const needF = tally19(figs(b));
  const goneF = Object.keys(needF).find((k) => (haveF[k] || 0) < needF[k]);
  if (goneF) return { at: 'condition (2) a base figure is missing', base: goneF, plan: `${haveF[goneF] || 0} of ${needF[goneF]}` };
  // (3) every word of this tree: a word of the base page, of a sponsor string or of a §14 string
  const known = new Set(words19(shown19(b).concat((b.p19 && b.p19.colHeads) || []).join(' ')));
  words19(((p.p19 && p.p19.strings) || []).join(' ')).forEach((w) => known.add(w));
  const copyW = copyWordSet19();
  for (const t of shown19(p)) {
    const w = words19(t).find((x) => !known.has(x) && !copyW.has(x));
    if (w) return { at: 'condition (3) a word not on the base page, in a sponsor string or in §14', base: w, plan: t };
  }
  // (4) every base text line (not an action name, not a figure): whole, or split across adjacent lines; a column heading
  // (thead th) when each of its words appears anywhere on this tree's page
  const names = new Set(b.content.actions.map((a) => a.name).filter(Boolean));
  const cols = new Set(((b.p19 && b.p19.colHeads) || []).map(norm));
  const pl = p.content.lines.map(flat19);
  const everywhere = new Set(words19(shown19(p).join(' ')));
  const there = (line) => {
    const want = flat19(line);
    for (let i = 0; i < pl.length; i++) {
      if (!pl[i] || want.indexOf(pl[i]) !== 0) continue;
      let acc = '';
      for (let j = i; j < pl.length && acc.length < want.length; j++) {
        acc += pl[j];
        if (acc === want) return true;
        if (want.indexOf(acc) !== 0) break;
      }
    }
    return false;
  };
  for (const line of b.content.lines) {
    if (names.has(line) || isFigureOnly19(line)) continue;
    if (cols.has(line) ? words19(line).every((w) => everywhere.has(w)) : there(line)) continue;
    return { at: 'condition (4) a base text line is missing', base: line, plan: '(none)' };
  }
  return null;
}

/* ---------- the comparison ---------- */
function listDiff(region, a, b) {
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i++) {
    const x = a[i] === undefined ? undefined : typeof a[i] === 'string' ? a[i] : A(a[i]);
    const y = b[i] === undefined ? undefined : typeof b[i] === 'string' ? b[i] : A(b[i]);
    if (x !== y) return [{ region, at: `#${i + 1} of ${a.length}/${b.length}`, base: x === undefined ? '(none)' : x, plan: y === undefined ? '(none)' : y }];
  }
  return [];
}
function multiDiff(region, a, b) {
  const s = (x) => (typeof x === 'string' ? x : A(x));
  const count = (l) => l.reduce((m, x) => ((m[s(x)] = (m[s(x)] || 0) + 1), m), {});
  const ca = count(a);
  const cb = count(b);
  const gone = Object.keys(ca).filter((k) => (cb[k] || 0) < ca[k]);
  const added = Object.keys(cb).filter((k) => (ca[k] || 0) < cb[k]);
  if (!gone.length && !added.length) return [];
  return [{ region, at: `${gone.length} gone, ${added.length} added`, base: gone[0] || '(none)', plan: added[0] || '(none)' }];
}
function diff(e, p) {
  return [].concat(
    e.dialog !== p.dialog ? [{ region: 'dialog', at: 'open', base: String(e.dialog), plan: String(p.dialog) }] : [],
    multiDiff('frame lines', e.frame.lines, p.frame.lines),
    multiDiff('frame actions', e.frame.actions, p.frame.actions),
    listDiff('content lines', e.content.lines, p.content.lines),
    listDiff('content actions', e.content.actions, p.content.actions),
    listDiff('heads', e.heads, p.heads),
    chartsSame(e.charts, p.charts),
    // plan 19-02 (P19-SIGNIN): the pictures shown on a self-serve sign-in screen, by alt, when both records carry them
    e.p19 && p.p19 && e.p19.signinImgs && p.p19.signinImgs ? multiDiff('sign-in pictures', e.p19.signinImgs, p.p19.signinImgs) : []
  );
}
const empty = (r) => !r || !r.content.lines.length || r.frame.actions.length + r.content.actions.length === 0;
function subsets(list) {
  const out = [[]];
  list.forEach((x) => out.slice().forEach((s) => out.push(s.concat([x]))));
  return out.sort((p, q) => p.length - q.length).map((s) => list.filter((x) => s.indexOf(x) >= 0));
}
function compare(base, plan, opts) {
  opts = opts || {};
  if (empty(base) || empty(plan)) return { ok: false, diffs: [{ region: 'empty record', at: '', base: empty(base) ? 'empty' : 'ok', plan: empty(plan) ? 'empty' : 'ok', empty: true }], applied: [] };
  const ctx = Object.assign({}, opts.ctx || {}, { plan });
  const on = opts.rules ? RULES.filter((r) => opts.rules.indexOf(r.id) >= 0) : RULES;
  const live = on.filter((r) => r.when(base, ctx));
  let best = null;
  for (const set of subsets(live)) {
    let e = base;
    set.forEach((r) => (e = r.apply(e, ctx)));
    const d = diff(e, plan);
    if (!d.length) return { ok: true, diffs: [], applied: set.map((r) => r.id) };
    if (!best || d.length < best.d.length) best = { d, set };
  }
  // a rule that can say why it did not hold (plan 19-28 P19-LAYOUT) names its condition and first offending item first
  const said = live.filter((r) => r.whyNot).map((r) => ({ r, why: r.whyNot(base, ctx) })).filter((x) => x.why);
  const named = said.map((x) => ({ region: x.r.id, at: x.why.at, base: x.why.base, plan: x.why.plan }));
  return { ok: false, diffs: named.concat(best.d), applied: [], tried: best.set.map((r) => r.id) };
}
/** One printable line for a comparison's first difference: "FAIL <part> <key>: <region> <at>: base "…" plan "…"" (masked). */
function line(part, key, res) {
  if (res.ok) return `PASS ${part} ${key}${res.applied.length ? ` (${res.applied.join(', ')})` : ''}`;
  const d = res.diffs[0];
  if (d.empty) return mask(`FAIL ${part} ${key}: empty record`);
  const cut = (s) => (String(s).length > 300 ? String(s).slice(0, 300) + '…' : String(s));
  return mask(`FAIL ${part} ${key}: ${d.region} ${d.at}: base ${JSON.stringify(cut(d.base))} plan ${JSON.stringify(cut(d.plan))}${res.tried && res.tried.length ? ` (rules tried: ${res.tried.join(', ')})` : ''}`);
}

/* ---------- the dialogs ---------- */
/*
 * One row per `U.dialog(` call site (34 at d36521b, 47 at cf01e44e, 50 at 42989bce, 51 at 75688c41; same-screens.js compares the rows with `grep -o "U.dialog("` at run
 * time, per file, so a dialog added later fails the dialogs parts until it has a row). file: the script; nth: which call in
 * that file, in file order (line: where it stood at d36521b; the run prints today's line); what: the dialog; editions: the
 * pages it is recorded on ('diy' = diy.html, 'managed' = index.html), both where its opener exists on index.html; role: the
 * role signed in per edition; setup: the named state step (same-screens.js SETUP; never a click that sends, deletes or
 * saves, except the named state helpers listed in the SUMMARY); open: the steps that open it ({ route }, { press: selector
 * by data-action or id }, { fill: [selector, value] }; {inv}, {invited}, {raising}, {plain}, {newInv}, {it}, {draft},
 * {conn}, {wireInv}, {nocInv}, {room}, {prospect}, {roomDoc}, {thread}, {red}, {redWire} are the ids the setups leave). The rows run in this order in one session per edition and size (rows marked early
 * first, on the sample as it is; then the agreement state of P6 setupPortal); each dialog is recorded (root = the open
 * dialog) and closed by its X. A served row { file, nth, what, served: { check, part, words } } is counted with the call sites
 * and not walked: same-screens.js checks that the check file defines the part and that the part's source holds the words.
 */
const D = (file, nth, line, what, editions, setup, open) => ({ file, nth, line, what, editions, setup, open });
const DIALOGS = [
  // recorded twice: with no server (the one sentence), then with the preview's stand-in for the server (the field and Send)
  Object.assign(D('help.js', 1, 171, 'Help', ['diy'], 'helpPreview', [{ route: 'console' }, { press: '[data-action="help-open"]' }]), { first: ['none', ' (no server)'] }),
  D('invitations.js', 5, 2949, 'Notifications (the bell)', ['diy'], 'none', [{ route: 'console' }, { press: '[data-action="inv8-bell"]' }]),
  D('console.js', 1, 1047, 'Invitation email (an investor invited before invitations were recorded)', ['diy', 'managed'], 'none', [{ route: 'console-investors' }, { press: '[data-action="invite-preview"][data-id="{invited}"]' }]),
  D('coinvestor.js', 3, 270, 'Account (an investor on file)', ['diy', 'managed'], 'none', [{ route: 'console-investors' }, { press: '[data-action="co-record"][data-id="{inv}"]' }]),
  D('coinvestor.js', 4, 295, 'Add co-investor', ['diy', 'managed'], 'none', [{ route: 'console-investors' }, { press: '[data-action="co-record"][data-id="{inv}"]' }, { press: '#dlg [data-action="co-add"]' }]),
  D('coinvestor.js', 5, 306, 'Add co-investor with its field messages (an empty form submitted: nothing is saved)', ['diy', 'managed'], 'none', [{ route: 'console-investors' }, { press: '[data-action="co-record"][data-id="{inv}"]' }, { press: '#dlg [data-action="co-add"]' }, { fill: ['#co-first', ''] }, { fill: ['#co-last', ''] }, { fill: ['#co-email', ''] }, { press: '#dlg [data-form="co-save"] button[type="submit"]' }]),
  D('coinvestor.js', 2, 130, 'Co-investor sign-in email', ['diy'], 'coSignIn', [{ route: 'console-investors' }, { press: '[data-action="co-record"][data-id="{inv}"]' }, { press: '#dlg [data-action="co-link"]' }]),
  D('coinvestor.js', 6, 355, 'Remove the co-investor?', ['diy', 'managed'], 'coSignIn', [{ route: 'console-investors' }, { press: '[data-action="co-record"][data-id="{inv}"]' }, { press: '#dlg [data-action="co-remove"]' }]),
  D('coinvestor.js', 1, 122, 'Co-investor sign-in email, the link expired', ['diy'], 'coExpired', [{ route: 'console-investors' }, { press: '[data-action="co-record"][data-id="{inv}"]' }, { press: '#dlg [data-action="co-link"]' }]),
  Object.assign(D('console.js', 3, 1677, 'Cancel this distribution', ['diy', 'managed'], 'none', [{ route: 'console-distributions' }, { press: '[data-action="dist-cancel"]' }]), { early: true }),
  Object.assign(D('console.js', 2, 1505, 'Build the file again (a distribution whose NACHA file was downloaded)', ['diy', 'managed'], 'nachaReleased', [{ press: '[data-action="nacha-again"]' }]), { early: true }),
  D('diy.js', 1, 162, 'Investor sign-up link', ['diy'], 'none', [{ route: 'console-offering-{raising}' }, { press: '[data-action="join-link"]' }]),
  D('esign.js', 11, 4484, 'Remove the subscription agreement?', ['diy', 'managed'], 'none', [{ route: 'console-offering-{raising}' }, { press: '[data-action="es-agreement-remove"]' }]),
  D('esign.js', 10, 4170, 'Subscription agreement (an offering without one)', ['diy', 'managed'], 'none', [{ route: 'console-offering-{plain}' }, { press: '[data-action="es-agreement-new"]' }]),
  D('invitations.js', 3, 2669, 'Ask to re-verify', ['diy'], 'none', [{ route: 'console-investors' }, { press: '[data-action="reverify-request"]' }]),
  // fix-p17-records: 17-05's CRM confirm (crmAsk, now integrations.js#2 in file order) moved these two to #3 and #4
  D('integrations.js', 3, 1627, 'Add a connection', ['diy'], 'none', [{ route: 'console-integrations' }, { press: '[data-action="iv-conn-add"]' }]),
  D('integrations.js', 4, 1734, 'Remove a connection?', ['diy'], 'connection', [{ route: 'console-integrations' }, { press: '[data-action="iv-conn-remove"][data-id="{conn}"]' }]),
  D('invitations.js', 2, 2591, 'Invitation email (an open invitation)', ['diy'], 'invitation', [{ route: 'console-investors' }, { press: '[data-action="invite-preview"][data-id="{newInv}"]' }]),
  D('invitations.js', 4, 2780, 'Cancel this invitation?', ['diy'], 'none', [{ route: 'console-investors' }, { press: '[data-action="inv8-cancel"][data-id="{it}"]' }]),
  D('invitations.js', 1, 2575, 'Invitation cancelled (a closed invitation)', ['diy'], 'invitationClosed', [{ route: 'console-investors' }, { press: '[data-action="invite-preview"][data-id="{newInv}"]' }]),
  D('esign.js', 1, 1726, 'Delete this template?', ['diy', 'managed'], 'templatesTab', [{ press: '[data-action="es-tpl-del"]' }]),
  D('esign.js', 3, 2182, 'Read the PDF again?', ['diy', 'managed'], 'editorRead', [{ press: '[data-action="es-reread"]:visible' }]),
  D('esign.js', 4, 2480, 'Delete this draft?', ['diy', 'managed'], 'draft', [{ route: 'console-envelope-{draft}' }, { press: '[data-action="es-delete"]' }]),
  D('esign.js', 5, 2506, 'Review and send', ['diy', 'managed'], 'draftFields', [{ route: 'console-envelope-{draft}' }, { press: '[data-action="es-review"]' }]),
  D('esign.js', 6, 2543, 'Save as template', ['diy', 'managed'], 'none', [{ route: 'console-envelope-{draft}' }, { press: '[data-action="es-save-tpl"]' }]),
  D('taxdocs-ui.js', 1, 537, 'Tax document pages (View pages on an imported K-1 file)', ['diy'], 'taxImport', [{ press: '[data-action="tx-view"]' }]),
  D('integrations.js', 1, 914, 'Verification (the investor\'s Verify now; the managed Account page has no Verify now)', ['diy'], 'asInvestor', [{ route: 'account' }, { press: '#main [data-action="iv-start"]' }]),
  D('portal.js', 2, 1160, 'A document (the investor\'s Documents)', ['diy', 'managed'], 'asInvestor', [{ route: 'documents' }, { press: '[data-action="open-doc"]' }]),
  D('portal.js', 1, 1102, 'An uploaded document (the investor\'s Documents)', ['diy', 'managed'], 'uploadedDoc', [{ route: 'documents' }, { press: '[data-action="open-doc"][data-id="doc-p18-upload"]' }]),
  D('esign.js', 7, 2890, 'Decline to sign (the W-9 signing view of a new invitation)', ['diy'], 'w9View', [{ press: '[data-action="es-decline"]' }]),
  D('signature.js', 1, 673, 'Adopt your signature (the W-9 signing view)', ['diy'], 'w9Consent', [{ press: '#main [data-fid="{sigField}"]' }]),
  D('esign.js', 9, 3465, 'An agreement signed by the investor, waiting for countersignature (the investor\'s Documents)', ['diy'], 'onboarded', [{ route: 'documents' }, { press: '[data-action="es-open-mine"]' }]),
  D('esign.js', 8, 3040, 'A signed document with its certificate (the investor\'s Documents)', ['diy'], 'signedDoc', [{ route: 'documents' }, { press: '[data-action="es-open-doc"]' }]),
  D('esign.js', 2, 1915, 'Void the agreement? (the sponsor\'s envelope page)', ['diy'], 'asAdminEnvelope', [{ route: 'console-envelope-{agrEnv}' }, { press: '[data-action="es-void"]' }]),
  // rows added at cf01e44e for the call sites of phases 14, 15 and 16 (line: where it stands at cf01e44e); every opener is in the
  // self-serve edition only (ach-ui.js, inbox-ui.js, dataroom-ui.js and signin.js do not load on index.html; the redemption payments
  // and Wires panels are drawn on diy.html only)
  D('console.js', 6, 3083, 'Mark sent (a wire of a recorded distribution, Distributions\' Wires)', ['diy'], 'wireDue', [{ route: 'console-distributions' }, { press: '#ds-wires [data-action="wire-sent"][data-inv="{wireInv}"]' }]),
  D('ach-ui.js', 4, 567, 'Enter a return by hand (Distributions\' Returns)', ['diy'], 'recordedRun', [{ route: 'console-distributions' }, { press: '#ach-returns [data-action="ar-hand"]' }]),
  D('ach-ui.js', 1, 341, 'Confirm match (a return entered by hand, found by investor, amount and date)', ['diy'], 'returnByHand', [{ route: 'console-distributions' }, { press: '#ach-returns [data-action="ar-confirm"]' }]),
  D('ach-ui.js', 3, 405, 'Pay by check (a returned payment under Owed again)', ['diy'], 'returnedLine', [{ route: 'console-distributions' }, { press: '#ar-owed [data-action="ar-repay-check"]' }]),
  D('ach-ui.js', 2, 371, 'Reject the bank change (a change waiting for an admin)', ['diy'], 'bankChange', [{ route: 'console-distributions' }, { press: '#ar-pending [data-action="ar-noc-no"][data-id="{nocInv}"]' }]),
  D('dataroom-ui.js', 3, 1333, 'A data room document (the prospect\'s room page, Open as this prospect)', ['diy'], 'roomDoc', [{ route: 'console-dataroom' }, { press: '[data-action="dr-room"][data-id="{room}"]' }, { press: '[data-action="dr-as"][data-id="{prospect}"]' }, { press: '[data-action="dr-doc-open"][data-id="{roomDoc}"]' }]),
  D('inbox-ui.js', 2, 908, 'A PDF file of a message (the console\'s Messages)', ['diy'], 'messageFiles', [{ route: 'console-messages' }, { press: '[data-action="msg-open"][data-id="{thread}"]' }, { press: '[data-action="msg-file"][data-aid="msg-p18-letter"]' }]),
  D('inbox-ui.js', 3, 915, 'An image file of a message (the console\'s Messages)', ['diy'], 'messageFiles', [{ route: 'console-messages' }, { press: '[data-action="msg-open"][data-id="{thread}"]' }, { press: '[data-action="msg-file"][data-aid="msg-p18-photo"]' }]),
  // rows added at 42989bce (line: where it stands there), placed after the rows whose state they build on: the preview's simulated emails of 14-09 and 14-12
  D('dataroom-ui.js', 1, 131, 'See the email (the simulated invitation of a prospect, the console\'s Data room)', ['diy'], 'roomInviteMail', [{ press: '[data-action="dr-see-mail"]' }]),
  D('inbox-ui.js', 1, 699, 'See the email (the simulated notice of a message the firm sent, the console\'s Messages)', ['diy'], 'messageMail', [{ press: '[data-action="msg-see-mail"]' }]),
  // row added at 75688c41 (plan 14-10's message record; line: where it stands there)
  D('inbox-ui.js', 4, 939, 'Download the message record (the console\'s Messages, from its list)', ['diy'], 'messageFiles', [{ route: 'console-messages' }, { press: '[data-action="msg-record"]' }]),
  D('console.js', 4, 2968, 'Build the file again (a redemption in a sent file, Investor requests; the Pellbrook sample)', ['diy'], 'redemptionFile', [{ route: 'console-requests' }, { press: '#red-pay [data-action="red-again"][data-id="{red}"]' }]),
  D('console.js', 5, 3019, 'Record payment (a wire payee\'s redemption, Investor requests; the Pellbrook sample)', ['diy'], 'redemptionWire', [{ route: 'console-requests' }, { press: '[data-action="req-paid"][data-id="{redWire}"]' }]),
  D('signin.js', 1, 1024, 'Close this portal (the Owner\'s section on Sign-in and security; a portal signed up on this device)', ['diy'], 'ownerPortal', [{ route: 'console-security' }, { press: '.cs-main [data-action="close-open"]' }]),
  // fix-gate19a: phase 19's own confirm dialogs (19-17 page creator, 19-18 Pages panel). New pages with no counterpart on
  // the base tree: walked and measured like every row, on this tree only (fresh). SAME SCREENS records each and requires
  // its words exactly (fresh.words: the title and every button); FLOWS LOOK measures its look, Escape and focus, and its
  // width against this tree's width of the row fresh.widthLike (an existing confirm dialog of the same kind).
  Object.assign(D('pagecreator.js', 1, 1018, 'Your last change is not saved yet. (the page creator, leaving while the last change could not be saved)', ['diy'], 'pcUnsaved', [{ press: '#view [data-action="pc-back"]' }]), { fresh: { since: '19-17', words: ['Your last change is not saved yet.', 'Leave without saving', 'Stay'], widthLike: 'coinvestor.js#6' } }),
  Object.assign(D('pagecreator.js', 2, 1106, 'Revert Home to the published version? (the page creator with a draft of Home)', ['diy'], 'pcDraft', [{ press: '#pc-revert' }]), { fresh: { since: '19-17', words: ['Revert Home to the published version? Your draft changes to Home are removed.', 'Revert Home', 'Keep draft'], widthLike: 'coinvestor.js#6' } }),
  Object.assign(D('pagesadmin.js', 1, 377, 'Delete the page About us? (Portal and brand, Pages, a custom page)', ['diy'], 'customPage', [{ route: 'console-brand' }, { press: '#view [data-action="studio-tab"][data-section="pages"]' }, { press: '#view [data-action="page-del"][data-slug="about-us"]' }]), { fresh: { since: '19-18', words: ['Delete the page About us? It is removed from the investor menu when you publish.', 'Delete page', 'Keep page'], widthLike: 'coinvestor.js#6' } }),
  // fix-gate19a (orchestrator, round 3): the Brand Studio's Discard dialog, a served-style row until now, measured as a fresh
  // row (its draft set to exactly one change so the title is fixed)
  Object.assign(D('studio.js', 1, 758, 'Discard 1 change? (the Brand Studio with one unpublished change)', ['diy'], 'studioDraft', [{ route: 'console-brand' }, { press: '#view [data-action="studio-discard"]' }]), { fresh: { since: '19-11', words: ['Discard 1 change?', 'Your published portal stays as it is.', 'Discard changes', 'Keep editing'], widthLike: 'coinvestor.js#6' } }),
  // fix-p17-records: plan 17-05's CRM confirm (integrations.js crmAsk: Disconnect, and Forget with the same call), merged
  // after PRE19 bd6a7ed0 (9667b4bb), so no base-tree counterpart: a fresh row. Its opener exists only on a served page with
  // a CRM connected; setup crmConnected stands in for the server inside the page (same-screens.js SETUP). Last of the
  // walked rows, so the stand-in session never reaches another row. Width like Remove a connection? (the same dlg-iv).
  Object.assign(D('integrations.js', 2, 1812, 'Disconnect your CRM? (Integrations, CRM, a connected CRM; the server stood in for)', ['diy'], 'crmConnected', [{ route: 'console-integrations' }, { press: '#iv-crm [data-action="crm-disconnect"]' }]), { fresh: { since: '17-05', words: ['Disconnect your CRM?', 'The access key is deleted now; what was synced stays in HubSpot.', 'Cancel', 'Disconnect'], widthLike: 'integrations.js#4' } }),
  // served rows: dialogs whose openers exist only with a server; not recorded by the static walk, they name the
  // server-backed check part that opens them and the dialog's words (title or button text) that part's source must hold
  { file: 'diy.js', nth: 2, what: 'The Team page\'s confirm step (Make Owner, Reset two-step; served only)', served: { check: '.planning/phases/15-security/checks/security-flow.js', part: 'team-server', words: ['Make Owner', 'Reset two-step'] } },
  { file: 'signin.js', nth: 2, what: 'The idle question (signed out in 2 minutes; served only)', served: { check: '.planning/phases/15-security/checks/security-flow.js', part: 'idle', words: ['Stay signed in'] } },
  // 19-11: the Brand Studio's Discard dialog. It has no counterpart on the base tree (the studio is new), so the static walk
  // cannot compare it; like the served rows it names the check part that opens it and checks its words exactly (STUDIO19
  // draft: "Discard 1 change? Your published portal stays as it is." with Discard changes and Keep editing)
  // 19-14: the Pictures library's three dialogs, new pages with no base-tree counterpart; like the Studio's Discard row they
  // name the ASSETS19 part that opens them and checks their words
  { file: 'studio-assets.js', nth: 1, what: 'Remove picture? (a picture used on a page; opened by ASSETS19 pictures)', served: { check: '.planning/phases/19-brand-and-investor-overhaul/checks/assets19.js', part: 'pictures', words: ['Remove picture', 'Keep picture'] } },
  { file: 'studio-assets.js', nth: 2, what: 'Choose from your pictures (the picture chooser; opened by ASSETS19 chooser)', served: { check: '.planning/phases/19-brand-and-investor-overhaul/checks/assets19.js', part: 'chooser', words: ['Choose from your pictures'] } },
  { file: 'studio-assets.js', nth: 3, what: 'Picture {n}, its editor (focal point, Describe this picture; opened by ASSETS19 chooser)', served: { check: '.planning/phases/19-brand-and-investor-overhaul/checks/assets19.js', part: 'chooser', words: ['Describe this picture'] } },
  { file: 'dataroom-ui.js', nth: 2, what: 'A data room document on the prospect\'s own device (the room page through the server; served only)', served: { check: '.planning/phases/14-portal-messaging-and-data-room/checks/room-server-flow.js', part: 'tracer', words: ['Confidential copy'] } }
];

/* ---------- plan 19-28: this tree's layouts ---------- */
const layoutsCache19 = {};
/** NS.brand.LAYOUTS of the tree at dir (default this tree): its assets/js/brand.js run in a vm, self-serve edition; null without LAYOUTS. */
function layouts19(dir) {
  const fs = require('fs');
  const vm = require('vm');
  dir = dir || path.join(__dirname, '..', '..', '..', '..');
  if (dir in layoutsCache19) return layoutsCache19[dir];
  let out = null;
  try {
    const sb = { console, setTimeout, clearTimeout, TextEncoder, TextDecoder };
    sb.window = sb;
    sb.CVPortal = { EDITION: Object.freeze({ id: 'diy', diy: true, managed: false }) };
    vm.createContext(sb);
    vm.runInContext(fs.readFileSync(path.join(dir, 'assets/js/brand.js'), 'utf8'), sb, { filename: 'brand.js' });
    const L = sb.CVPortal.brand && sb.CVPortal.brand.LAYOUTS;
    out = L && typeof L === 'object' && Object.keys(L).length ? JSON.parse(JSON.stringify(L)) : null;
  } catch (e) {
    out = null;
  }
  layoutsCache19[dir] = out;
  return out;
}

module.exports = { combSelftest014, crmSelftest17, noticeDotSelftest19, studioHonourSelftest19, layouts19, layoutWhyNot19, FIGURE_RE, RELOCATE_19, studioWhyNot, navLegacySelftest19, P19_PAGES, STUDIO_SECTIONS, STUDIO_PANELS, copy19, copyTable, joinStudio, outsideBlocks, normalize, ID_RE, HASH_TOKEN_RE, ORIGIN_RE, TIME_RE, ISO_TIME_RE, RULES, compare, diff, chartsSame, line, mask, DIALOGS, MARKS24, MARK_MAP, FONT_LABELS, NEW_FONT, c5, empty, path };
