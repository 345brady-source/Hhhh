// gate: none
// last "OWNER PACK19: PASS (layouts: 10, pictures: N)"
// OWNER PACK19 (plan 19-42): the owner's pictures of the ten investor layouts on one tree, gathered into one index page.
//   NODE_PATH=$(npm root -g) bash .planning/tools/heavy.sh node owner-pack19.js --out <dir> [--par N] [--layouts k1,k2]
// For each of the ten layouts (lib19.LAYOUT_KEYS, 19-26 L2 order):
//   0. the layout's own Home: Home opened (layoutlib19.open, desktop) must carry the body classes lay and lay-<key> and the
//      layout's own token --lay-key: <key> (set only by the layout's built layout-<key>.css; the 19-43 stub sets nothing).
//      A stub Home is "FAIL <key>: Home is the stub ..." and that layout's pictures are not taken.
//   1. shots19 --screens <the 21 screens of 19-26 L9> --layouts <key> --photos mock          -> <out>/<key>/photos/
//   2. shots19 --screens home,investments,signin --layouts <key> --photos mock --appearance dark -> <out>/<key>/dark/
//   3. shots19 --screens home,signin --layouts <key> --photos none                           -> <out>/<key>/nophoto/
//   4. the approved mockup pictures MOCK/shots/<letter>-desk.png and -phone.png copied to <out>/<key>/mockup/
// Then shots19 --screens studio-theme,studio-assets --layouts office --photos mock -> <out>/studio/ (the Theme tab with the
// Layout picker and Brand assets with the Investment photos panel, both sizes; the index shows their whole-page shots, since
// the viewport cuts the picker and the panel off below the fold).
// <out>/index.html: plain HTML, no script, relative links; a first section "Not approved yet: every screen except Home was
// drawn from the Home mockup"; one section per layout in L2 order with its label, its mockup letter and its pictures in
// screen order (each Home followed by its mockup at the same width), each captioned "<screen>, <width>"; then the Studio.
// FAIL when any expected picture is missing or empty, when a shots19 run fails (its FAIL lines are passed through), or
// when a layout's Home is the stub. --par N runs N shots19 processes at once (default 1).
// Last line "OWNER PACK19: PASS (layouts: 10, pictures: N)" (N = viewport pictures in the index, mockups included) or
// "OWNER PACK19: FAIL (layouts: L, pictures: N) - <reasons>".
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const LIB = require('./layoutlib19.js');

const Y = LIB.Y;
const X = LIB.X;
const L = X.L;
const argv = process.argv.slice(2);
const arg = (k) => (argv.indexOf(k) >= 0 ? argv[argv.indexOf(k) + 1] || '' : '');
const OUT = arg('--out') ? path.resolve(arg('--out')) : '';
const PAR = Math.max(1, Number(arg('--par')) || 1);
const ONLY = String(arg('--layouts') || '').split(',').map((s) => s.trim()).filter(Boolean);
const SHOTS = path.join(__dirname, 'shots19.js');
const MOCKSHOTS = path.join(LIB.MOCK, 'shots');

// 19-26 L9: every investor-facing screen (21)
const SCREENS = ['signin', 'signin-code', 'reset', 'accept', 'home', 'investments', 'investment', 'subscribe', 'distributions', 'documents', 'updates', 'messages', 'account', 'custom-page', 'invite', 'coinvestor', 'activation', 'join', 'esign', 'dataroom', 'taxdoc'];
const DARK = ['home', 'investments', 'signin'];
const NOPHOTO = ['home', 'signin'];
const STUDIO = ['studio-theme', 'studio-assets'];
const SIZES = [
  ['desktop', 1280],
  ['phone', 390]
];
const LABEL = {
  'signin': 'sign-in',
  'signin-code': 'two-step code',
  'reset': 'reset password',
  'accept': 'choosing a password',
  'home': 'Home',
  'investments': 'Investments',
  'investment': 'one investment',
  'subscribe': 'subscribe',
  'distributions': 'Distributions',
  'documents': 'Documents',
  'updates': 'Updates',
  'messages': 'Messages',
  'account': 'Account',
  'custom-page': 'a custom page',
  'invite': 'invite',
  'coinvestor': 'coinvestor',
  'activation': 'activation',
  'join': 'join',
  'esign': 'e-sign',
  'dataroom': 'data room',
  'taxdoc': 'tax document',
  'studio-theme': 'Brand Studio Theme, Layout picker',
  'studio-assets': 'Brand Studio Brand assets, Investment photos'
};

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const nonEmpty = (f) => {
  try {
    return fs.statSync(f).size > 0;
  } catch (e) {
    return false;
  }
};

/** One shots19 run as a child process; resolves to { code, lines }. */
function shots(args, log) {
  return new Promise((resolve) => {
    const t0 = Date.now();
    const p = spawn(process.execPath, [SHOTS].concat(args), { env: process.env, stdio: ['ignore', 'pipe', 'pipe'] });
    let buf = '';
    p.stdout.on('data', (d) => (buf += d));
    p.stderr.on('data', (d) => (buf += d));
    p.on('close', (code) => {
      const lines = buf.split('\n').filter(Boolean);
      fs.appendFileSync(log, `$ shots19 ${args.join(' ')}\n${buf}\n(exit ${code}, ${Math.round((Date.now() - t0) / 1000)} s)\n\n`);
      resolve({ code, lines, secs: Math.round((Date.now() - t0) / 1000) });
    });
  });
}

/** Runs the jobs, at most PAR at once. */
async function pool(jobs) {
  const out = new Array(jobs.length);
  let next = 0;
  const worker = async () => {
    while (next < jobs.length) {
      const i = next++;
      out[i] = await jobs[i]();
    }
  };
  await Promise.all(Array.from({ length: Math.min(PAR, jobs.length) }, worker));
  return out;
}

/** The layout's own Home, or the stub (step 0). */
async function probe(S, key) {
  const { A, fr } = await LIB.open(S, { layout: key, screen: 'home', size: 'desktop' });
  try {
    return await fr.evaluate(() => ({
      classes: Array.from(document.body.classList),
      token: getComputedStyle(document.body).getPropertyValue('--lay-key').trim()
    }));
  } finally {
    await A.context.close().catch(() => {});
  }
}

function pictureList(key, mock) {
  const pics = [];
  for (const s of SCREENS) {
    for (const [size, w] of SIZES) {
      pics.push({ file: `${key}/photos/${s}-${key}-${size}.png`, cap: `${LABEL[s]}, ${w}`, full: `${key}/photos/${s}-${key}-${size}-full.png` });
      if (s === 'home') pics.push({ file: `${key}/mockup/${mock}-${size === 'desktop' ? 'desk' : 'phone'}.png`, cap: `approved mockup ${mock} (Home), ${w}`, full: `${key}/mockup/${mock}-${size === 'desktop' ? 'desk' : 'phone'}-full.png`, mockup: true });
    }
  }
  for (const s of DARK) for (const [size, w] of SIZES) pics.push({ file: `${key}/dark/${s}-${key}-dark-${size}.png`, cap: `${LABEL[s]} in dark appearance, ${w}`, full: `${key}/dark/${s}-${key}-dark-${size}-full.png` });
  for (const s of NOPHOTO) for (const [size, w] of SIZES) pics.push({ file: `${key}/nophoto/${s}-${key}-nophoto-${size}.png`, cap: `${LABEL[s]} without photos, ${w}`, full: `${key}/nophoto/${s}-${key}-nophoto-${size}-full.png` });
  return pics;
}

function writeIndex(sections, studio) {
  const fig = (p) => `<figure><a href="${esc(p.full)}"><img src="${esc(p.file)}" alt="${esc(p.cap)}" loading="lazy"></a><figcaption>${esc(p.cap)}</figcaption></figure>`;
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Ten investor layouts</title>
<style>
:root { --bg: #ffffff; --ink: #111827; --muted: #4b5563; --line: #d1d5db; --warn-bg: #fef3c7; --warn-ink: #78350f; }
@media (prefers-color-scheme: dark) { :root { --bg: #111827; --ink: #f9fafb; --muted: #d1d5db; --line: #374151; --warn-bg: #451a03; --warn-ink: #fde68a; } }
body { margin: 0; background: var(--bg); color: var(--ink); font: 16px/1.5 system-ui, -apple-system, "Segoe UI", sans-serif; }
main { max-width: 1400px; margin: 0 auto; padding: 16px; }
nav ol { padding-left: 1.25rem; }
nav a, a { color: inherit; }
section { border-top: 1px solid var(--line); padding-top: 16px; margin-top: 24px; }
.warn { background: var(--warn-bg); color: var(--warn-ink); border-radius: 8px; padding: 12px 16px; border-top: 0; }
.grid { display: flex; flex-wrap: wrap; gap: 16px; align-items: flex-start; }
figure { margin: 0; max-width: 100%; }
figure img { display: block; max-width: 100%; height: auto; border: 1px solid var(--line); }
figure img[src*="-desktop"], figure img[src*="-desk."] { width: 640px; }
figure img[src*="-phone"] { width: 195px; }
figcaption { color: var(--muted); font-size: 14px; margin-top: 4px; }
</style>
</head>
<body>
<main>
<h1>Ten investor layouts</h1>
<section class="warn">
<h2>Not approved yet: every screen except Home was drawn from the Home mockup</h2>
<p>Only each layout's Home has an approved mockup; every other screen follows that Home. Each Home is shown beside its mockup at the same width. Pictures are the visible part of the screen; tap one for the whole page. Desktop 1280x800, phone 390x844 (iPhone 13).</p>
</section>
<nav><h2>Layouts</h2><ol>${sections.map((s) => `<li><a href="#${s.key}">${esc(s.label)}</a> (mockup ${esc(s.mock)})</li>`).join('')}<li><a href="#studio">Brand Studio</a></li></ol></nav>
${sections
  .map((s) => `<section id="${s.key}">
<h2>${esc(s.label)}, mockup ${esc(s.mock)}</h2>
<div class="grid">
${s.pics.map(fig).join('\n')}
</div>
</section>`)
  .join('\n')}
<section id="studio">
<h2>Brand Studio</h2>
<div class="grid">
${studio.map(fig).join('\n')}
</div>
</section>
</main>
</body>
</html>
`;
  fs.writeFileSync(path.join(OUT, 'index.html'), html);
}

async function main() {
  if (!OUT) {
    console.log('FAIL no --out folder named');
    console.log('OWNER PACK19: FAIL (layouts: 0, pictures: 0) - arguments');
    process.exit(1);
  }
  const keys = ONLY.length ? ONLY : Y.LAYOUT_KEYS.slice();
  const bad = keys.filter((k) => Y.LAYOUT_KEYS.indexOf(k) < 0 || !LIB.LAYOUTS[k]);
  if (bad.length) {
    console.log(`FAIL unknown layouts or not on this tree: ${bad.join(', ')} (this tree: ${LIB.KEYS.join(', ')})`);
    console.log('OWNER PACK19: FAIL (layouts: 0, pictures: 0) - arguments');
    process.exit(1);
  }
  const miss = L.missingVendor();
  if (miss) {
    console.log(`NOT RUN: the vendor file ${miss} is missing`);
    process.exit(2);
  }
  fs.mkdirSync(OUT, { recursive: true });
  const log = path.join(OUT, 'shots-log.txt');
  fs.writeFileSync(log, '');
  const reasons = [];
  const t0 = Date.now();

  // step 0: each layout's own Home
  const own = {};
  const S = await L.start();
  try {
    for (const k of keys) {
      const lab = LIB.LAYOUTS[k].label;
      try {
        const p = await probe(S, k);
        const ok = p.classes.indexOf('lay') >= 0 && p.classes.indexOf(`lay-${k}`) >= 0 && p.token === k;
        own[k] = ok;
        if (ok) console.log(`PASS ${k}: Home is LAYOUT ${lab.toUpperCase()}'s own (body lay lay-${k}, --lay-key ${p.token})`);
        else {
          console.log(`FAIL ${k}: Home is the stub, not LAYOUT ${lab.toUpperCase()}'s own (body ${p.classes.filter((c) => /^lay/.test(c)).join(' ') || 'no lay class'}, --lay-key '${p.token}')`);
          reasons.push(`${k} stub`);
        }
      } catch (e) {
        own[k] = false;
        console.log(X.mask(`FAIL ${k}: Home did not open: ${String(e && e.message ? e.message : e).split('\n')[0].slice(0, 300)}`));
        reasons.push(`${k} home`);
      }
    }
  } finally {
    await S.stop();
  }

  // steps 1-4 and the Studio
  const jobs = [];
  for (const k of keys.filter((k) => own[k])) {
    const d = path.join(OUT, k);
    jobs.push({ what: `${k} photos`, args: ['--screens', SCREENS.join(','), '--layouts', k, '--photos', 'mock', '--out', path.join(d, 'photos')] });
    jobs.push({ what: `${k} dark`, args: ['--screens', DARK.join(','), '--layouts', k, '--photos', 'mock', '--appearance', 'dark', '--out', path.join(d, 'dark')] });
    jobs.push({ what: `${k} nophoto`, args: ['--screens', NOPHOTO.join(','), '--layouts', k, '--photos', 'none', '--out', path.join(d, 'nophoto')] });
  }
  if (keys.some((k) => own[k])) jobs.push({ what: 'studio', args: ['--screens', STUDIO.join(','), '--layouts', 'office', '--photos', 'mock', '--out', path.join(OUT, 'studio')] });
  const res = await pool(
    jobs.map((j) => async () => {
      const r = await shots(j.args, log);
      const last = r.lines[r.lines.length - 1] || '(no output)';
      r.lines.filter((l) => /^(FAIL|NOTE|NOT RUN)/.test(l)).forEach((l) => console.log(`${j.what}: ${l}`));
      console.log(`${r.code === 0 ? 'PASS' : 'FAIL'} ${j.what}: ${last} (${r.secs} s)`);
      if (r.code !== 0) reasons.push(`${j.what} shots`);
      return r;
    })
  );
  void res;

  // the mockups beside each Home, the index, the count
  const sections = [];
  let pictures = 0;
  const missing = [];
  for (const k of keys) {
    const m = LIB.LAYOUTS[k].mock;
    const md = path.join(OUT, k, 'mockup');
    fs.mkdirSync(md, { recursive: true });
    for (const n of ['desk', 'phone', 'desk-full', 'phone-full']) {
      const src = path.join(MOCKSHOTS, `${m}-${n}.png`);
      if (fs.existsSync(src)) fs.copyFileSync(src, path.join(md, `${m}-${n}.png`));
    }
    const pics = pictureList(k, m);
    pics.forEach((p) => (nonEmpty(path.join(OUT, p.file)) ? pictures++ : missing.push(p.file)));
    sections.push({ key: k, label: LIB.LAYOUTS[k].label, mock: m, pics });
  }
  const studio = [];
  for (const s of STUDIO) for (const [size, w] of SIZES) studio.push({ file: `studio/${s}-office-${size}-full.png`, cap: `${LABEL[s]} (whole page), ${w}`, full: `studio/${s}-office-${size}-full.png` });
  studio.forEach((p) => (nonEmpty(path.join(OUT, p.file)) ? pictures++ : missing.push(p.file)));
  writeIndex(sections, studio);
  if (missing.length) {
    console.log(`FAIL pictures missing or empty: ${missing.length} (first: ${missing.slice(0, 5).join(', ')})`);
    reasons.push(`${missing.length} pictures missing`);
  }
  console.log(`index: ${path.join(OUT, 'index.html')}; log: ${log}; ${Math.round((Date.now() - t0) / 60000)} min`);
  const done = keys.filter((k) => own[k]).length;
  if (reasons.length || keys.length !== 10) {
    if (keys.length !== 10 && !reasons.length) reasons.push(`only ${keys.length} layouts asked`);
    console.log(`OWNER PACK19: FAIL (layouts: ${done}, pictures: ${pictures}) - ${Array.from(new Set(reasons)).join(', ')}`);
    process.exit(1);
  }
  console.log(`OWNER PACK19: PASS (layouts: ${done}, pictures: ${pictures})`);
  process.exit(0);
}

main().catch((e) => {
  console.log(`FAIL ${String(e && e.stack ? e.stack : e).slice(0, 500)}`);
  console.log('OWNER PACK19: FAIL (layouts: 0, pictures: 0) - crashed');
  process.exit(1);
});
