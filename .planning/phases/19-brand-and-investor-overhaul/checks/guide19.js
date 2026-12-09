// gate: node
// last "GUIDE19: PASS (parts run: 4)"
// Plan 19-23 (BR-26, BR-25): the help guide (server/help/guide.md) describes the Brand Studio and the page creator as built,
// within its caps, with no fact of the start guide lost. Reads files only (and runs the two generators' --verify).
// Parts:
//   studio   the console-brand entry names the title line, the draft bar, the four sections, every panel registered in
//            each (with 19-26's amendment: Theme › Layout and its ten layouts, "{Layout} sets this.", Brand assets ›
//            Investment photos; no Start from a template), "Shows on", "See it across the portal" and Configuration; each
//            name is found in the studio's JS files
//   creator  a console-page entry exists, no console-page skip line, the custom-page skip line kept, and it names every
//            control of the page creator (each found in pagecreator.js / pagesettings.js), with the keyboard's four keys
//   facts    every quoted name of the sponsor guide at $P19_BASE_COMMIT is in the sponsor guide now, or is a REPLACED row
//            whose old name is absent from the self-serve file it was looked up in and whose new name is present there
//   caps     the generated module is in sync (build.mjs --verify); sponsor <= 48,000 bytes, investor <= 20,000, rules
//            <= 6,000; make-help-data.mjs --verify exits 0
//   NODE_PATH=$(npm root -g) P19_BASE_COMMIT=<commit> node guide19.js [--only studio,creator,facts,caps]
//   node guide19.js --sizes                 the sponsor guide's entries by size, largest first
//   NODE_PATH=$(npm root -g) node guide19.js --capture <dir>
//            an authoring helper (not a part): opens the studio in each of its four sections and the page creator
//            (desktop, a block chosen, and the phone sheet) and writes what each screen says to <dir>/<key>.txt
// The last line is "GUIDE19: PASS (parts run: N)" or "GUIDE19: FAIL (parts run: N) - <failed parts>".
process.env.GATE_FRESH = '1';
const fs = require('fs');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '../../../..');
const P6 = '.planning/phases/06-onboarding-forms-w-9-and-w-8-collected-in-the-investor-onboa/checks/lib.js';
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const JS = (f) => read(path.join('assets/js', f));
const argv = process.argv.slice(2);

/* ---------- guide.md, parsed as server/help/build.mjs parses it ---------- */
function entries(src) {
  const out = [];
  let skip = '';
  for (const sec of String(src).replace(/\r\n/g, '\n').split(/^## +/m).slice(1)) {
    const nl = sec.indexOf('\n');
    const key = sec.slice(0, nl).trim();
    const body = sec.slice(nl + 1);
    if (key === 'skip') {
      skip = body;
      continue;
    }
    const lines = body.split('\n');
    const fields = {};
    let i = 0;
    for (; i < lines.length && lines[i].trim(); i++) {
      const m = /^([a-z]+):\s*(.*)$/.exec(lines[i]);
      if (m) fields[m[1]] = m[2];
    }
    out.push({ key, audience: fields.audience, text: lines.slice(i).join('\n').trim() });
  }
  return { list: out, skip };
}
const quoted = (text) => [...String(text).matchAll(/"([^"\n]*)"/g)].map((m) => m[1]);
const entryOf = (g, k) => g.list.find((e) => e.key === k);

/* ---------- the names each entry must give ---------- */
const STUDIO_FILES = ['studio.js', 'studio-assets.js', 'pagesadmin.js', 'preview19.js', 'brand.js'];
const STUDIO_NAMES = [
  // the title line and the draft bar
  'Portal and brand', 'Brand Studio', 'Preview as an investor', 'Discard changes', 'Publish changes',
  // the four sections
  'Brand assets', 'Theme', 'Pages', 'Preview',
  // Brand assets
  'Identity', 'Logo', 'Color', 'Pictures', 'Investment photos',
  // Theme (19-26 amendment: Layout and the ten layouts, "{Layout} sets this.")
  'Layout', 'sets this.', 'Private Office', 'Cinematic', 'Bento', 'Quarterly', 'Split Screen', 'Monolith', 'Atrium', 'Gallery', 'Night Desk', 'Timeline',
  'Type and layout', 'Header and navigation', 'Footer and links', 'Buttons, corners and density',
  // Pages (the page list, its panels)
  'Arrange this page', 'Every investor page', 'Custom pages', 'Sign-in and invitations', 'Investor home page', 'Investor onboarding', 'E-sign signer view', 'Emails', 'Offering pages', 'Support and disclosures',
  // Preview
  'See it across the portal', 'Shows on', 'Configuration'
];
// 19-26 amendment: the Templates panel and the A/B templates are not written
const STUDIO_NOT = ['Start from a template'];
const CREATOR_FILES = ['pagecreator.js', 'pagesettings.js'];
const CREATOR_NAMES = [
  'Add a block', 'Pictures', 'Text', 'People', 'Layout', 'Actions', 'Required on this page',
  'Move up', 'Move down', 'Duplicate', 'Delete block', 'Undo', 'Redo', 'Save draft', 'Preview as an investor', 'Publish', 'Revert to published',
  'Background', 'Spacing', 'Width', 'Alignment', 'Show on', 'Choose from your pictures', 'Focal point and description', 'Text on this background',
  'Add block'
];
const CREATOR_WORDS = [/\bSpace\b[^.\n]*\blift/i, /\bArrow keys?\b[^.\n]*\bmove/i, /\bSpace\b[^.\n]*\bdrop/i, /\bEscape\b[^.\n]*\bcancel/i, /\bphones?\b[^\n]*\bsheet\b/i];

/*
 * REPLACED: a quoted name of the start guide that phase 19's screens replaced, with the name that replaced it, and the
 * self-serve file it was looked up in (the old name is gone from that file and the new name is there).
 */
const REPLACED = [
  // [old name, new name, file]
  // 19-14: the Pictures panel's library and hero hint replaced 19-11's relocated "Hero image" field (studio-assets.js picturesPanel)
  ['Hero image', 'Pictures', 'studio-assets.js']
];

/* ---------- the parts ---------- */
function studioPart({ check }) {
  const g = entries(read('server/help/guide.md'));
  const e = entryOf(g, 'console-brand');
  check('a console-brand entry exists', !!e);
  const text = e ? e.text : '';
  const src = STUDIO_FILES.map(JS).join('\n');
  const notInSrc = STUDIO_NAMES.filter((n) => src.indexOf(n) < 0);
  check('every studio name is text the studio\'s JS files hold', !notInSrc.length, notInSrc);
  const missing = STUDIO_NAMES.filter((n) => text.indexOf(`"${n}"`) < 0);
  check(`the console-brand entry names every section, panel and control (${STUDIO_NAMES.length} names, each quoted)`, !missing.length, missing);
  const extra = STUDIO_NOT.filter((n) => text.indexOf(n) >= 0);
  check('the console-brand entry writes no Start from a template (19-26 amendment)', !extra.length, extra);
}
function creatorPart({ check }) {
  const g = entries(read('server/help/guide.md'));
  const e = entryOf(g, 'console-page');
  check('a console-page entry exists', !!e);
  check('no console-page skip line', !/^console-page:/m.test(g.skip));
  check('the custom-page skip line is kept', /^custom-page: /m.test(g.skip));
  const text = e ? e.text : '';
  const src = CREATOR_FILES.map(JS).join('\n');
  const notInSrc = CREATOR_NAMES.filter((n) => src.indexOf(n) < 0);
  check('every page creator name is text pagecreator.js or pagesettings.js holds', !notInSrc.length, notInSrc);
  const missing = CREATOR_NAMES.filter((n) => text.indexOf(`"${n}"`) < 0);
  check(`the console-page entry names every control (${CREATOR_NAMES.length} names, each quoted)`, !missing.length, missing);
  const words = CREATOR_WORDS.filter((re) => !re.test(text)).map(String);
  check('the console-page entry gives the keyboard (Space lifts, Arrow keys move, Space drops, Escape cancels) and the phone sheet', !words.length, words);
}
function factsPart({ check }) {
  const base = process.env.P19_BASE_COMMIT;
  check('P19_BASE_COMMIT is set', !!base);
  if (!base) return;
  let old = '';
  try {
    old = execFileSync('git', ['show', `${base}:server/help/guide.md`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 24 });
  } catch (e) {
    check(`git show ${base}:server/help/guide.md`, false, String(e.message).slice(0, 200));
    return;
  }
  const now = entries(read('server/help/guide.md'));
  // the sponsor guide holds every entry (sponsor, investor and both)
  const nowText = now.list.map((e) => e.text).join('\n');
  const names = [...new Set(entries(old).list.reduce((a, e) => a.concat(quoted(e.text)), []))];
  check(`the start guide has quoted names (${names.length})`, names.length > 100, names.length);
  const rep = new Map(REPLACED.map((r) => [r[0], r]));
  const lost = names.filter((n) => nowText.indexOf(`"${n}"`) < 0 && !rep.has(n));
  check('every quoted name of the start guide is in the sponsor guide or in REPLACED', !lost.length, lost);
  const bad = REPLACED.filter(([o, n, f]) => {
    const s = JS(f);
    return s.indexOf(o) >= 0 || s.indexOf(n) < 0 || nowText.indexOf(`"${n}"`) < 0;
  });
  check(`each REPLACED row (${REPLACED.length}): the old name is gone from its file, the new name is there and in the guide`, !bad.length, bad);
}
function capsPart({ check }) {
  const b = spawnSync(process.execPath, ['server/help/build.mjs', '--verify'], { cwd: ROOT, encoding: 'utf8' });
  check('server/lib/help-guide.mjs is what build.mjs writes now', b.status === 0, (b.stdout + b.stderr).trim().split('\n').slice(-2));
  const sizes = spawnSync(process.execPath, ['--input-type=module', '-e', "import('./server/lib/help-guide.mjs').then((m)=>{const b=(s)=>Buffer.byteLength(s,'utf8');console.log(JSON.stringify({sponsor:b(m.GUIDE.sponsor),investor:b(m.GUIDE.investor),rules:b(m.RULES)}))})"], { cwd: ROOT, encoding: 'utf8' });
  let z = null;
  try {
    z = JSON.parse(sizes.stdout.trim());
  } catch (e) {
    z = null;
  }
  check('the guide sizes were read', !!z, sizes.stderr);
  if (z) {
    console.log(`NOTE sizes: sponsor ${z.sponsor} bytes, investor ${z.investor}, rules ${z.rules}`);
    check(`sponsor guide ${z.sponsor} <= 48,000 bytes`, z.sponsor <= 48000);
    check(`investor guide ${z.investor} <= 20,000 bytes`, z.investor <= 20000);
    check(`rules ${z.rules} <= 6,000 bytes`, z.rules <= 6000);
  }
  const h = spawnSync(process.execPath, ['.planning/tools/preview/make-help-data.mjs', '--verify'], { cwd: ROOT, encoding: 'utf8' });
  check('make-help-data.mjs --verify exits 0 (the preview help is current)', h.status === 0, (h.stdout + h.stderr).trim().split('\n').slice(-2));
}

/* ---------- --sizes: the sponsor guide's entries by size ---------- */
if (argv.indexOf('--sizes') >= 0) {
  const g = entries(read('server/help/guide.md'));
  g.list
    .map((e) => [Buffer.byteLength(e.text, 'utf8'), e.key])
    .sort((a, b) => b[0] - a[0])
    .forEach(([n, k]) => console.log(`${String(n).padStart(6)} ${k}`));
  process.exit(0);
}

/* ---------- --capture <dir>: the screens' texts for the author ---------- */
async function capturePart({ check, S }) {
  const dir = path.resolve(argv[argv.indexOf('--capture') + 1] || '');
  fs.mkdirSync(dir, { recursive: true });
  const lib19 = require('./lib19.js');
  const X = lib19.X;
  const grab = (fr, sel) =>
    fr.evaluate((sel) => {
      document.querySelectorAll('details:not([open])').forEach((d) => (d.open = true));
      const el = document.querySelector(sel) || document.getElementById('view') || document.body;
      return el.innerText.split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n');
    }, sel || '#view');
  const put = (k, t) => {
    fs.writeFileSync(path.join(dir, `${k}.txt`), t + '\n');
    check(`wrote ${k}.txt (${t.length} characters)`, t.length > 40);
  };
  async function owner(size) {
    const { A, fr } = await X.framedAt(S, size, { page: 'diy.html', freeze: '2026-12-07' });
    await fr.evaluate((id) => window.CVPortal.app.setClient(id, 'console'), lib19.FIRM);
    await fr.waitForFunction((id) => !!(window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === id), lib19.FIRM);
    await fr.waitForSelector('#demo-role', { state: 'attached' });
    await fr.evaluate(() => {
      const el = document.getElementById('demo-role');
      el.value = 'owner';
      el.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await fr.waitForFunction(() => window.CVPortal.state.role === 'owner');
    return { A, fr };
  }
  const D = await owner('desktop');
  const fr = D.fr;
  await fr.evaluate(() => (location.hash = 'console-brand'));
  await fr.waitForSelector('#view .st-tabs', { timeout: 8000 });
  for (const sec of ['assets', 'theme', 'pages', 'preview']) {
    await fr.evaluate((s) => window.CVPortal.studio.open(s), sec);
    await fr.waitForTimeout(800);
    put(`studio-${sec}`, await grab(fr));
  }
  await fr.evaluate(() => (location.hash = 'console-page-home'));
  await fr.waitForSelector('#view .pc', { timeout: 8000 });
  await fr.waitForFunction(() => document.querySelectorAll('#view .pc-ov .pc-blk').length > 0, null, { timeout: 15000 });
  await fr.waitForTimeout(400);
  put('page-creator', await grab(fr));
  // a block chosen: each block type the library adds, one after another, and its settings
  const types = await fr.evaluate(() => Object.keys(window.CVPortal.pageCreator.state().doc.blocks.reduce((a, b) => ((a[b.type] = 1), a), {})));
  const chosen = [];
  for (const t of ['hero', 'gallery', 'picture', 'picture-text', 'text', 'quote', 'facts', 'team', 'logos', 'map', 'divider', 'spacer', 'cta']) {
    await fr.evaluate((t) => window.CVPortal.pageCreator.add(t), t);
    await fr.waitForTimeout(300);
    chosen.push(`--- ${t} chosen ---\n${await grab(fr, '#view .pc-set, #view .pc-right, #view aside')}`);
  }
  put('page-creator-blocks', chosen.join('\n'));
  const fixed = await fr.evaluate(() => {
    const s = window.CVPortal.pageCreator.state();
    const b = s.doc.blocks.find((x) => x.fixed || /^area/.test(x.type) || x.locked);
    if (b) window.CVPortal.pageCreator.select(b.id);
    return b ? b.type : '';
  });
  await fr.waitForTimeout(300);
  put('page-creator-required', `types on the page: ${types.join(', ')}; required block chosen: ${fixed}\n${await grab(fr)}`);
  await D.A.context.close();
  const P = await owner('phone');
  await P.fr.evaluate(() => (location.hash = 'console-page-home'));
  await P.fr.waitForSelector('#view .pc', { timeout: 8000 });
  await P.fr.waitForTimeout(600);
  put('page-creator-phone', await grab(P.fr));
  await P.fr.evaluate(() => {
    const s = window.CVPortal.pageCreator.state();
    window.CVPortal.pageCreator.select(s.doc.blocks[0].id);
  });
  await P.fr.waitForTimeout(500);
  put('page-creator-phone-sheet', await grab(P.fr));
  await P.A.context.close();
}

const L = require(path.join(ROOT, P6));
if (argv.indexOf('--capture') >= 0) {
  L.runParts({ capture: capturePart }, { name: 'GUIDE19 CAPTURE', unit: 'parts', flag: '--only', browser: true });
} else {
  L.runParts({ studio: studioPart, creator: creatorPart, facts: factsPart, caps: capsPart }, { name: 'GUIDE19', unit: 'parts', flag: '--only' });
}
