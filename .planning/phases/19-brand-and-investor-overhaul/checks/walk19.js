// gate: none
// last "WALK19: PASS (parts run: 8)"
// WALK19 (plan 19-25, BR-30, BR-01, BR-02, BR-07, BR-12, BR-19, BR-22, BR-24, BR-25, BR-27): the owner's own path, walked
// through the real controls of diy.html in lib18.framedAt (the sandboxed frame that refuses every connection), Kestrel Bay
// as its Owner and as Davis Family Trust (19-26 L9), clock 2026-12-07, at 1280x800 and 390x844 (Chromium with the iPhone 13
// profile; the WebKit NOTE line). Not run by gate19 ('// gate: none'): plan 19-25 runs it, with WALK19_PREVIEW for the
// preview part. Pictures come from lib19.pictures (generated in a temporary folder, nothing from the internet, nothing in
// assets/).
// 19-26 "Supersedes and amends" (2026-12-08): "in both directions" runs over the ten layouts (lib19.LAYOUT_KEYS); the plan's
// part names are kept, the two halves of the ten layouts standing where the two directions stood:
//   B (the standard side) = office, cinematic, bento, quarterly, split; A = monolith, atrium, gallery, nightdesk, timeline.
// Parts:
//   sponsor-b, sponsor-a  for each layout of the half, at 1280 and at 390, the sponsor path (sponsorPath below): Brand assets
//             › Logo (full logo and the dark logo through their file inputs), Pictures (gps.jpg, wide.png, webp.webp,
//             soft.jpg through the library's file input, each described), Investment photos (small.jpg and the others,
//             one per investment), Color (a preset); Theme (Header color Graphite, a Typeface, Layout: Quarterly, Publish
//             changes, then the walked layout); Pages › Investor home page › Arrange this page (add a Hero with one picture
//             and a Picture gallery with two, move a block by drag, by Move up and by keyboard, Undo, Preview as an
//             investor and Back to the page creator, Publish); Pages › Custom pages: "About us" with a Text section and a
//             gallery, Publish; the sign-in picture and the email header chosen from the library; Preview as an investor
//             (the draft bar's Preview as) and back; Publish changes: the tenant holds the walked layout and no draft
//   investor-b, investor-a  for each layout of the half, at 1280 and at 390, the sponsor path run first (its checks not
//             counted), then the investor path (investorPath below): sign-in signed out with the sponsor's sign-in picture
//             and its alt, Home with the sponsor's Hero picture and gallery (alt), Investments with each investment's photo
//             (alt), one investment (its gallery: see the note under investorPath), Offerings, Subscribe, Distributions,
//             Documents, Updates, Messages, Account, the About us page from the tab strip with its gallery, Sign out at the
//             end of the strip, an invitation to its first steps, the signer view of a subscription agreement
//   dark      office and nightdesk, at 1280 and 390: the sponsor path with Theme › Appearance Dark, then the investor path
//   garish    every layout at 1280 and 390: Brand assets › Color, #FF00FF typed as Primary, the layout chosen, Publish changes
//             (not blocked: the draft is gone); on the investor's screens every text node measures >= 4.5:1 on its ground
//             and every text box over a photo >= 4.5:1 on the photo's pixels (the plan's floor, for every size of text)
//   uploads   1280: every stored picture's bytes (IndexedDB cvp-documents, both renditions) carry no Exif or GPS
//             (lib19.hasExif false, no 'CameraKit' bytes); heic.heic refused with §14's sentence (errHeic); huge.jpg (20 MB
//             + 1 byte) refused with errTooLarge; no picture file (jpg, jpeg, png, webp, heic, heif, gif, avif) added under
//             assets/ since PRE19 (.planning/AUTOPILOT.md "PRE19 = ...")
//   preview   with WALK19_PREVIEW=<the folder build.py wrote>: the built preview page (diy-portal.html) served on its own
//             origin and opened directly (no frame), the sponsor path run in it at 1280 and 390 (layout office), 0 requests
//             to any outside origin, no script error; without WALK19_PREVIEW: 'NOTE preview not given' and FAIL
// Every walked screen: noVendor on its text, no uploaded file's name on screen (BR-25), its DOM saved to $O/dom/<name>.html
// and its viewport to $O/walk-shots/<name>.png (O = WALK19_OUT, else the folder holding P6_OUT, else a temporary folder);
// every walk ends with lib10.quiet: the policy refused nothing, no script error, 0 requests outside the page's origin.
//   NODE_PATH=$(npm root -g) node walk19.js [--only sponsor-b,sponsor-a,investor-b,investor-a,dark,garish,uploads,preview]
// The last line is "WALK19: PASS (parts run: N)" or "WALK19: FAIL (parts run: N) - <failed parts>".
'use strict';
process.env.GATE_FRESH = '1'; // every part runs each time
const fs = require('fs');
const os = require('os');
const path = require('path');
const cp = require('child_process');
const Y = require('./lib19.js');

const X = Y.X;
const L = X.L;
const T = X.T;
const ROOT = X.ROOT;
const copy = Y.copy;
const FIRM = 'kestrel-bay';
const INVESTOR = 'Davis Family Trust';
const DAY = '2026-12-07';
const HALF_B = ['office', 'cinematic', 'bento', 'quarterly', 'split'];
const HALF_A = ['monolith', 'atrium', 'gallery', 'nightdesk', 'timeline'];
const SIZES = ['desktop', 'phone'];
const ALTS = {
  gps: 'The Harbor Point building from the street',
  wide: 'The lobby of the Harbor Point building',
  webp: 'The courtyard at Harbor Point',
  soft: 'The leasing office at dusk'
};
const NAMES = /\b(gps|wide|soft|small|webp|heic|huge|logo|icon|notimage)\.(jpe?g|png|webp|svg|heic)\b/i;
const O = process.env.WALK19_OUT || (process.env.P6_OUT ? path.dirname(path.resolve(process.env.P6_OUT)) : fs.mkdtempSync(path.join(os.tmpdir(), 'walk19-')));
const DOM = path.join(O, 'dom');
const SHOTS = path.join(O, 'walk-shots');
const fill = (key, v) => Y.copy.TEMPLATES[key].replace(/\*\*/g, '').replace(/\{(\w+)\}/g, (m, k) => String(v[k]));
const sq = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const ev = (fr, fn, a) => fr.evaluate(fn, a === undefined ? null : a);
const wait = (fr, ms) => fr.waitForTimeout(ms);
const SH = () => require('./shots19.js');

let files = null;
async function pics() {
  if (!files) files = await Y.pictures(fs.mkdtempSync(path.join(os.tmpdir(), 'walk19-pics-')));
  return files;
}
const mime = (f) => ({ '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.heic': 'image/heic' })[path.extname(f).toLowerCase()] || 'application/octet-stream';
const asFiles = (list) => (Array.isArray(list) ? list : [list]).map((f) => ({ name: path.basename(f), mimeType: mime(f), buffer: fs.readFileSync(f) }));

/* ---------- the record of every screen ---------- */
async function screen(check, A, fr, name) {
  fs.mkdirSync(DOM, { recursive: true });
  fs.mkdirSync(SHOTS, { recursive: true });
  const file = name.replace(/[^a-z0-9-]+/gi, '-').toLowerCase();
  try {
    fs.writeFileSync(path.join(DOM, `${file}.html`), await fr.content());
    await A.page.screenshot({ path: path.join(SHOTS, `${file}.png`) });
  } catch (e) {
    check(`${name}: the screen is recorded`, false, String(e && e.message));
  }
  const text = await ev(fr, () => (document.body ? document.body.innerText : ''));
  const v = X.noVendor(text);
  check(`${name}: no vendor, model or library name on screen`, v.ok, v.hits.slice(0, 5));
  const shown = await ev(fr, () => (document.body ? document.body.innerText : '') + ' ' + Array.from(document.querySelectorAll('[aria-label], [alt], [title]')).map((e) => [e.getAttribute('aria-label'), e.getAttribute('alt'), e.getAttribute('title')].join(' ')).join(' '));
  const m = NAMES.exec(shown);
  check(`${name}: no uploaded file's name on screen (BR-25)`, !m, m && m[0]);
}

/* ---------- opening ---------- */
async function setRole(fr, role) {
  await fr.evaluate((id) => window.CVPortal.app.setClient(id, 'console'), FIRM);
  await fr.waitForFunction((id) => !!(window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === id), FIRM);
  await fr.waitForSelector('#demo-role', { state: 'attached' });
  await fr.evaluate((role) => {
    const el = document.getElementById('demo-role');
    if (!Array.from(el.options).some((o) => o.value === role)) throw new Error(`this page has no role ${role}`);
    el.value = role;
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }, role);
  await fr.waitForFunction((role) => window.CVPortal.state.role === role, role);
}
async function toStudio(fr) {
  await setRole(fr, 'owner');
  await ev(fr, () => (location.hash = 'console-brand'));
  await fr.waitForSelector('#view .st-tabs', { timeout: 10000 });
  await wait(fr, 300);
}
async function tab(fr, key) {
  if (!(await fr.locator('#view .st-tabs').count())) {
    await ev(fr, () => (location.hash = 'console-brand'));
    await fr.waitForSelector('#view .st-tabs', { timeout: 10000 });
  }
  await T.press(fr, `#view [data-action="studio-tab"][data-section="${key}"]`);
  await wait(fr, 300);
}
async function press(fr, sel) {
  await fr.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) throw new Error(`no ${sel}`);
    el.scrollIntoView({ block: 'center' });
  }, sel);
  await T.press(fr, sel);
  await wait(fr, 250);
}
/** The first of the selectors that is shown. */
async function shownOf(fr, sels) {
  for (const s of sels) {
    const ok = await ev(fr, (s) => {
      const el = document.querySelector(s);
      return !!el && el.getClientRects().length > 0 && !el.disabled;
    }, s);
    if (ok) return s;
  }
  return '';
}
const dget = (fr, p) => ev(fr, (p) => window.CVPortal.studio.draft.get(p), p);
const tenantAt = (fr, p) => ev(fr, (p) => {
  const v = window.CVPortal.app.getPath(window.CVPortal.state.ws.tenant, p);
  return v === undefined ? null : JSON.parse(JSON.stringify(v));
}, p);
async function studioPublish(fr) {
  await press(fr, '#view [data-action="studio-publish"]');
  await wait(fr, 400);
}
const frameOffset = async (A) => ((await A.page.locator('#art').count()) ? A.page.locator('#art').boundingBox() : { x: 0, y: 0 });
async function framed(S, size, o) {
  o = o || {};
  const { A, fr } = await X.framedAt(S, size, { page: 'diy.html', freeze: DAY });
  fr.p10 = { size, A };
  return { A, fr };
}

/* ---------- the sponsor path ---------- */
async function uploadInto(fr, sel, list, until, arg) {
  await fr.setInputFiles(sel, asFiles(list));
  if (until) await fr.waitForFunction(until, arg === undefined ? null : arg, { timeout: 15000 }).catch(() => {});
  await wait(fr, 400);
}
const picCount = (fr) => ev(fr, () => (window.CVPortal.studio.draft.get('pictures') || window.CVPortal.state.ws.tenant.pictures || []).length);
const picIds = (fr) => ev(fr, () => (window.CVPortal.studio.draft.get('pictures') || window.CVPortal.state.ws.tenant.pictures || []).map((p) => p && p.id).filter(Boolean));

async function addBlock(fr, type) {
  const before = await ev(fr, () => window.CVPortal.pageCreator.state().doc.blocks.map((b) => b.id));
  const sel = `#view .pc-lib .pc-lb[data-type="${type}"]`;
  if (!(await ev(fr, (s) => !!document.querySelector(s) && document.querySelector(s).getClientRects().length > 0, sel))) await press(fr, '#view .pc-bot [data-action="pc-library"]');
  await ev(fr, (s) => document.querySelector(s).scrollIntoView({ block: 'center' }), sel);
  await T.press(fr, sel);
  await wait(fr, 300);
  const s = await ev(fr, () => {
    const st = window.CVPortal.pageCreator.state();
    return { ids: st.doc.blocks.map((b) => b.id), selected: st.selected };
  });
  const id = s.ids.find((x) => before.indexOf(x) < 0);
  if (!id || s.selected !== id) throw new Error(`adding ${type}: no new selected block`);
  return id;
}
async function choosePic(fr, id) {
  await press(fr, '#view .pc-set button[data-field="pictures.add"]');
  await fr.waitForSelector(`#dlg[open] [data-action="pic-pick"][data-id="${id}"]`, { timeout: 6000 });
  await ev(fr, (id) => document.querySelector(`#dlg [data-action="pic-pick"][data-id="${id}"]`).click(), id);
  await wait(fr, 400);
}
const order = (fr) => ev(fr, () => window.CVPortal.pageCreator.state().doc.blocks.map((b) => b.id));
const blockNow = (fr, id) => ev(fr, (id) => JSON.parse(JSON.stringify(window.CVPortal.pageCreator.state().doc.blocks.find((b) => b.id === id) || null)), id);
async function select(fr, id) {
  // on the phone the settings sheet can lie over the block: the block's own click (data-action pc-select) selects it there
  if (fr.p10 && fr.p10.size === 'phone') await ev(fr, (id) => document.querySelector(`#view .pc-ov .pc-blk[data-block-id="${id}"]`).click(), id);
  else await T.press(fr, `#view .pc-ov .pc-blk[data-block-id="${id}"]`);
  await wait(fr, 200);
}
async function creatorReady(fr) {
  await fr.waitForSelector('#view .pc', { timeout: 10000 });
  await wait(fr, 500);
}
async function creatorPublish(fr, size) {
  await press(fr, size === 'phone' ? '#view .pc-bot #pc-publish-2' : '#pc-publish');
  await wait(fr, 500);
}

/** Drag block `id` with the pointer and drop it at the bottom edge of block `before` (so after it). */
async function dragBlock(A, fr, id, before) {
  const off = await frameOffset(A);
  const P = (x, y) => [off.x + x, off.y + y];
  // the selected block's grip in the floating bar (desktop); on the phone (no bar) the block itself
  await select(fr, id);
  const grip = (await shownOf(fr, ['#view .pc-bar .pc-grip'])) || `#view .pc-ov .pc-blk[data-block-id="${id}"]`;
  await fr.locator(grip).scrollIntoViewIfNeeded();
  if (fr.p10 && fr.p10.size === 'phone') await ev(fr, (id) => document.querySelector(`#view .pc-ov .pc-blk[data-block-id="${id}"]`).scrollIntoView({ block: 'start' }), id);
  await wait(fr, 200);
  const src = await fr.locator(grip).boundingBox();
  await A.page.mouse.move(...P(src.x + src.width / 2, src.y + src.height / 2));
  await A.page.mouse.down();
  await A.page.mouse.move(...P(src.x + src.width / 2, src.y + src.height / 2 + 30), { steps: 4 });
  // held at the canvas's lower edge, the canvas scrolls until the target block's bottom is in view
  const cvb = await fr.locator('#view .pc-cv').boundingBox();
  for (let k = 0; k < 800; k++) {
    const tb = await fr.locator(`#view .pc-ov .pc-blk[data-block-id="${before}"]`).boundingBox();
    if (tb && tb.y + tb.height < cvb.y + cvb.height - 50) break;
    await A.page.mouse.move(...P(cvb.x + cvb.width / 2, cvb.y + cvb.height - 10 - (k % 2)));
  }
  const t = await fr.locator(`#view .pc-ov .pc-blk[data-block-id="${before}"]`).boundingBox();
  await A.page.mouse.move(...P(t.x + t.width / 2, t.y + t.height - 2), { steps: 10 });
  await wait(fr, 120);
  dragBlock.line = await ev(fr, () => {
    const el = document.querySelector('#view .pc-drop');
    return el && el.getClientRects().length ? el.textContent.replace(/\s+/g, ' ').trim() : '';
  });
  await A.page.mouse.up();
  await wait(fr, 400);
}
/** Keyboard: Tab to block `id` on the canvas, Enter, Space, ArrowUp, Space. */
async function keyMoveUp(fr, id) {
  const page = fr.page();
  await ev(fr, () => {
    const c = document.querySelector('#view .pc-cv');
    if (c && c.focus) c.focus();
  });
  let got = null;
  for (let i = 0; i < 120 && got !== id; i++) {
    await page.keyboard.press('Tab');
    got = await ev(fr, () => (document.activeElement && document.activeElement.matches('.pc-blk') ? document.activeElement.getAttribute('data-block-id') : null));
  }
  if (got !== id) return false;
  await page.keyboard.press('Enter');
  await wait(fr, 150);
  await page.keyboard.press('Space');
  await wait(fr, 120);
  await page.keyboard.press('ArrowUp');
  await wait(fr, 150);
  await page.keyboard.press('Space');
  await wait(fr, 250);
  return true;
}

/**
 * The sponsor's whole path in the studio, through its controls. o: { layout, size, appearance ('dark' for the dark part) }.
 * Resolves to { pics: { gps, wide, webp, soft } (ids), offerings: { id: picId }, hero, gallery, about, signin }.
 */
async function sponsorPath(check, A, fr, o) {
  const P = await pics();
  const L0 = `${o.label}`;
  const out = { pics: {}, offerings: {} };
  await toStudio(fr);
  const tabs = await ev(fr, () => Array.from(document.querySelectorAll('#view [data-action="studio-tab"]')).map((b) => b.getAttribute('data-section')));
  check(`${L0}: the Brand Studio opens with its four tabs (${tabs.join(', ')})`, tabs.join() === 'assets,theme,pages,preview', tabs);
  await screen(check, A, fr, `${L0}-studio`);

  /* Brand assets › Logo */
  await tab(fr, 'assets');
  const logo0 = await dget(fr, 'logo.image');
  await uploadInto(fr, '#view #tb-logo', P.logoPng, (p) => { const v = window.CVPortal.studio.draft.get('logo.image'); return !!v && v !== p; }, logo0);
  check(`${L0}: Full logo uploaded through its file input (draft logo.image a PNG data URL)`, /^data:image\/png;base64,/.test((await dget(fr, 'logo.image')) || ''));
  await uploadInto(fr, '#view [data-change="logo-dark-file"]', P.logoPng, () => !!window.CVPortal.studio.draft.get('logo.darkImage'));
  check(`${L0}: Logo for dark backgrounds uploaded through its file input`, /^data:image\/png;base64,/.test((await dget(fr, 'logo.darkImage')) || ''));

  /* Brand assets › Pictures: four through the library's input, each described */
  const n0 = await picCount(fr);
  const libIn = '#view [data-change="pic-upload"]';
  await uploadInto(fr, libIn, [P.gps, P.wide, P.webp, P.soft], (n) => (window.CVPortal.studio.draft.get('pictures') || window.CVPortal.state.ws.tenant.pictures || []).length >= n, n0 + 4);
  const ids = (await picIds(fr)).slice(n0);
  check(`${L0}: four pictures uploaded at once through the Pictures input (${ids.length} in the library)`, ids.length === 4, ids);
  ['gps', 'wide', 'webp', 'soft'].forEach((k, i) => (out.pics[k] = ids[i] || ''));
  for (const k of Object.keys(ALTS)) {
    const id = out.pics[k];
    if (!id) continue;
    await press(fr, `#view [data-action="pic-edit"][data-id="${id}"]`);
    await fr.fill('#view [data-input="pic-alt"]', ALTS[k]);
    await ev(fr, () => document.querySelector('#view [data-input="pic-alt"]').dispatchEvent(new Event('change', { bubbles: true })));
    await wait(fr, 250);
  }
  const alts = await ev(fr, (ids) => ids.map((id) => ((window.CVPortal.studio.draft.get('pictures') || []).find((p) => p.id === id) || {}).alt || ''), ids);
  check(`${L0}: each picture described in the editor (Describe this picture)`, ids.length === 4 && alts.join('|') === Object.keys(ALTS).map((k) => ALTS[k]).join('|'), alts);
  await screen(check, A, fr, `${L0}-assets-pictures`);

  /* Brand assets › Investment photos: small.jpg first, then the library's others, one per investment */
  const offs = await ev(fr, () => (window.CVPortal.state.ws.offerings || []).map((o) => o.id));
  const photoFiles = [P.soft, P.gps, P.wide, P.webp];
  // small.jpg (700 px) first: an investment photo is shown wide, so it is refused with §14's too-small sentence
  if (offs[0] && (await fr.locator(`#view [data-change="offering-photo"][data-id="${offs[0]}"]`).count())) {
    await uploadInto(fr, `#view [data-change="offering-photo"][data-id="${offs[0]}"]`, P.small, () => !!document.querySelector('#view .st-photos .cs-error:not([hidden])'));
    const e0 = sq(await ev(fr, () => Array.from(document.querySelectorAll('#view .st-photos .cs-error:not([hidden])')).map((e) => e.textContent).join(' | ')));
    check(`${L0}: Investment photos: small.jpg (700 px) refused with §14's too-small sentence ("${e0}")`, copy.has(e0, 'errTooSmall') && /700 pixels wide/.test(e0), e0);
  }
  for (let i = 0; i < offs.length; i++) {
    const sel = `#view [data-change="offering-photo"][data-id="${offs[i]}"]`;
    if (!(await fr.locator(sel).count())) continue;
    await uploadInto(fr, sel, photoFiles[i % photoFiles.length], (id) => { const v = window.CVPortal.studio.draft.get('offerings.' + id); return !!v && Array.isArray(v.pictures) && v.pictures.length > 0; }, offs[i]);
    const v = await dget(fr, 'offerings.' + offs[i]);
    const first = v && v.pictures && v.pictures[0];
    out.offerings[offs[i]] = (first && typeof first === 'object' ? first.id : first) || '';
  }
  const placed = Object.keys(out.offerings).filter((k) => out.offerings[k]);
  const err = sq(await ev(fr, () => Array.from(document.querySelectorAll('#view .st-photos .cs-error:not([hidden])')).map((e) => e.textContent).join(' | ')));
  check(`${L0}: Investment photos: a photo for each of the ${offs.length} investments through their file inputs`, offs.length > 0 && placed.length === offs.length, { placed: placed.length, offerings: offs.length, errors: err });

  /* Brand assets › Color: a preset */
  if (await fr.locator('#view #st-assets-color [data-action="preset"]').count()) {
    const want = await ev(fr, () => document.querySelectorAll('#view #st-assets-color [data-action="preset"]')[2].getAttribute('data-p'));
    await T.press(fr, '#view #st-assets-color [data-action="preset"] >> nth=2');
    await wait(fr, 200);
    check(`${L0}: Color: a preset writes the primary to the draft`, String(await dget(fr, 'colors.primary')).toUpperCase() === String(want).toUpperCase(), [want, await dget(fr, 'colors.primary')]);
  } else check(`${L0}: Color: the presets are there`, false);

  /* Theme: Header color, Typeface, Appearance, Layout Quarterly -> Publish -> the walked layout */
  await tab(fr, 'theme');
  await press(fr, '#view input[type="radio"][name="st-layout"][value="office"]');
  // Header color: Brand color, then Graphite (the radio is drawn when the layout honours it; a checked radio is not pressed)
  const navNow = () => ev(fr, () => window.CVPortal.brand.lookOf(window.CVPortal.studio.draft.applied()).nav);
  const navs = [];
  for (const v of ['brand', 'graphite']) {
    await fr.locator(`#view label:has(input[data-bind="tenant:nav"][value="${v}"])`).first().click();
    await wait(fr, 300);
    navs.push(await navNow());
  }
  check(`${L0}: Theme › Header color: Brand color, then Graphite, in the draft (${navs.join(', ')})`, navs.join() === 'brand,graphite', navs);
  const font = await ev(fr, () => {
    const r = Array.from(document.querySelectorAll('#view input[data-bind="tenant:font"]')).find((x) => x.value !== 'layout');
    return r ? r.value : '';
  });
  if (font) await press(fr, `#view input[data-bind="tenant:font"][value="${font}"]`);
  check(`${L0}: Theme › Typeface ${font} in the draft`, !!font && (await dget(fr, 'font')) === font, await dget(fr, 'font'));
  if (o.appearance) {
    await press(fr, `#view input[data-bind="tenant:appearance"][value="${o.appearance}"]`);
    check(`${L0}: Theme › Appearance ${o.appearance} in the draft`, (await dget(fr, 'appearance')) === o.appearance, await dget(fr, 'appearance'));
  }
  await press(fr, '#view input[type="radio"][name="st-layout"][value="quarterly"]');
  check(`${L0}: Theme › Layout: Quarterly chosen`, (await dget(fr, 'theme.layout')) === 'quarterly', await dget(fr, 'theme.layout'));
  await screen(check, A, fr, `${L0}-theme`);
  await studioPublish(fr);
  const q = await ev(fr, () => ({ layout: (window.CVPortal.state.ws.tenant.theme || {}).layout, draft: !!window.CVPortal.state.ws.tenant.draft, nav: window.CVPortal.brand.lookOf(window.CVPortal.state.ws.tenant).nav }));
  check(`${L0}: Publish changes: the tenant is on Quarterly with the Graphite header, no draft left`, q.layout === 'quarterly' && q.nav === 'graphite' && !q.draft, q);
  const then = o.layout === 'quarterly' ? 'office' : o.layout;
  await tab(fr, 'theme');
  await press(fr, `#view input[type="radio"][name="st-layout"][value="${then}"]`);
  check(`${L0}: Theme › Layout: ${then} chosen after Quarterly`, (await dget(fr, 'theme.layout')) === then, await dget(fr, 'theme.layout'));

  /* Pages › Investor home page › Arrange this page */
  await tab(fr, 'pages');
  await press(fr, '#view .st-pagelist a[href="#console-page-home"]');
  await creatorReady(fr);
  check(`${L0}: Pages › Investor home page › Arrange this page opens the page creator`, (await ev(fr, () => window.CVPortal.state.route)) === 'console-page' && (await ev(fr, () => window.CVPortal.state.param)) === 'home');
  const firstBlock = (await order(fr))[0];
  if (firstBlock) await select(fr, firstBlock);
  const hero = await addBlock(fr, 'hero');
  await choosePic(fr, out.pics.gps);
  const gallery = await addBlock(fr, 'gallery');
  await choosePic(fr, out.pics.wide);
  await choosePic(fr, out.pics.webp);
  const hb = await blockNow(fr, hero);
  const gb = await blockNow(fr, gallery);
  const pid = (x) => (x && typeof x === 'object' ? x.id : x);
  check(`${L0}: a Hero with one picture and a Picture gallery with two added`, !!hb && (hb.pictures || []).map(pid).join() === out.pics.gps && !!gb && (gb.pictures || []).map(pid).join() === [out.pics.wide, out.pics.webp].join(), { hero: hb && hb.pictures, gallery: gb && gb.pictures });
  out.hero = hero;
  out.gallery = gallery;
  await screen(check, A, fr, `${L0}-creator`);
  // by drag: the gallery dragged by the pointer below the lowest block on the page (a layout may set areas side by side:
  // below the lowest one is the end of the page), so it lands last
  let o1 = await order(fr);
  // the lowest drawn block other than the gallery and the block just before it (after that one the gallery already is)
  const prev = o1[o1.indexOf(gallery) - 1] || '';
  const lowest = await ev(fr, ([g, p]) => {
    const all = Array.from(document.querySelectorAll('#view .pc-ov .pc-blk:not([hidden])')).filter((b) => b.getAttribute('data-block-id') !== g && b.getAttribute('data-block-id') !== p && b.getBoundingClientRect().height > 1);
    all.sort((a, b) => b.getBoundingClientRect().bottom - a.getBoundingClientRect().bottom);
    return all[0] ? all[0].getAttribute('data-block-id') : '';
  }, [gallery, prev]);
  if (lowest) await dragBlock(A, fr, gallery, lowest);
  let o2 = await order(fr);
  // dropped at the bottom edge of the lowest drawn block, it lands next to it where the drop line shows (at the canvas's very
  // end a short empty area takes the line above it: measured 2026-12-09, the line and the result agree)
  check(`${L0}: drag: the gallery dragged by the pointer to the lowest block (${lowest}) moves and lands next to it (the drop line read "${dragBlock.line || ''}")`, !!lowest && /release to place it here/.test(dragBlock.line || '') && Math.abs(o2.indexOf(gallery) - o2.indexOf(lowest)) === 1 && o2.indexOf(gallery) !== o1.indexOf(gallery) && o2.length === o1.length, { before: o1, after: o2 });
  // Move up: one place up
  await select(fr, gallery);
  const up0 = await shownOf(fr, fr.p10 && fr.p10.size === 'phone' ? ['#view .pc-set [data-action="pc-move-up"]', '#view .pc-bar [data-action="pc-move-up"]'] : ['#view .pc-bar [data-action="pc-move-up"]', '#view .pc-set [data-action="pc-move-up"]']);
  if (up0) await press(fr, up0);
  const o2b = await order(fr);
  check(`${L0}: Move up: the gallery moved up one place`, !!up0 && o2b.indexOf(gallery) === o2.indexOf(gallery) - 1 && o2b.length === o2.length, { up: up0, before: o2, after: o2b });
  // keyboard: the gallery up one place
  o1 = await order(fr);
  const kb = await keyMoveUp(fr, gallery);
  o2 = await order(fr);
  check(`${L0}: keyboard (Tab, Enter, Space, ArrowUp, Space): the gallery moved up one place`, kb && o2.indexOf(gallery) === o1.indexOf(gallery) - 1, { reached: kb, before: o1, after: o2 });
  // Undo puts the keyboard move back
  await press(fr, '#pc-undo');
  const o3 = await order(fr);
  check(`${L0}: Undo puts the last move back`, o3.join() === o1.join(), { want: o1, got: o3 });
  // Preview as an investor from the creator, and back
  const pv = await shownOf(fr, ['#pc-preview', '#view .pc-bot [data-action="pc-preview"]']);
  if (pv) await press(fr, pv);
  const layer = await fr.waitForSelector('.pv19-layer iframe', { timeout: 10000 }).then(() => true, () => false);
  let inner = null;
  if (layer) {
    inner = await (await fr.$('.pv19-layer iframe')).contentFrame();
    await inner.waitForFunction(() => !!(window.CVPortal && window.CVPortal.state && document.querySelector('#view main')), null, { timeout: 15000 }).catch(() => {});
    await wait(inner, 600);
  }
  const seen = inner ? await ev(inner, (id) => ({ role: window.CVPortal.state.role, hero: !!document.querySelector(`#view img[data-pic="${id}"]`), blocks: Array.from(document.querySelectorAll('#view [data-block]')).map((b) => b.getAttribute('data-block') + ':' + Array.from(b.querySelectorAll('img')).map((i) => i.getAttribute('data-pic') || (i.getAttribute('src') || '').slice(0, 10)).join('+')) }), out.pics.gps) : {};
  check(`${L0}: the creator's Preview shows the draft Home as an investor, with the Hero's picture (as the layout's cover or the Hero block)`, layer && seen.role === 'investor' && seen.hero, seen);
  await screen(check, A, fr, `${L0}-creator-preview`);
  if (layer) await press(fr, '.pv19-layer .pv19-back');
  const backOk = await ev(fr, () => !document.querySelector('.pv19-layer') && !!document.querySelector('#view .pc') && window.CVPortal.state.param === 'home');
  check(`${L0}: Back to the page creator`, backOk);
  await creatorPublish(fr, o.size);
  const pub = await ev(fr, () => JSON.parse(JSON.stringify((((window.CVPortal.state.ws.tenant.pages || {}).published || {}).home) || null)));
  check(`${L0}: Publish in the creator: the published Home holds the hero and the gallery`, !!pub && pub.blocks.some((b) => b.id === hero) && pub.blocks.some((b) => b.id === gallery), pub && pub.blocks.map((b) => b.type));

  /* Pages › Custom pages: About us */
  await ev(fr, () => (location.hash = 'console-brand'));
  await fr.waitForSelector('#view .st-tabs', { timeout: 10000 });
  await tab(fr, 'pages');
  await fr.fill('#view #pa-page-name', 'About us');
  await press(fr, '#view [data-action="page-add"]');
  await creatorReady(fr);
  check(`${L0}: Custom pages: "About us" added and its page creator opened`, (await ev(fr, () => location.hash)) === '#console-page-custom-about-us', await ev(fr, () => location.hash));
  const txt = await addBlock(fr, 'text');
  const SET = '#view .pc-set';
  if (await fr.locator(`${SET} [data-field="heading"]`).count()) {
    await fr.fill(`${SET} [data-field="heading"]`, 'Who we are');
    await ev(fr, (s) => document.querySelector(s).dispatchEvent(new Event('change', { bubbles: true })), `${SET} [data-field="heading"]`);
  }
  if (await fr.locator(`${SET} [data-field="text"]`).count()) {
    await fr.fill(`${SET} [data-field="text"]`, 'A family-run firm that has owned and managed apartments on the harbor since 1998.');
    await ev(fr, (s) => document.querySelector(s).dispatchEvent(new Event('change', { bubbles: true })), `${SET} [data-field="text"]`);
  }
  await wait(fr, 300);
  const g2 = await addBlock(fr, 'gallery');
  await choosePic(fr, out.pics.webp);
  await choosePic(fr, out.pics.soft);
  const ab = await ev(fr, () => JSON.parse(JSON.stringify(window.CVPortal.pageCreator.state().doc.blocks)));
  check(`${L0}: About us holds a Text section and a gallery of two`, ab.some((b) => b.id === txt && b.type === 'text' && /harbor/.test(b.text || '')) && ab.some((b) => b.id === g2 && (b.pictures || []).length === 2), ab.map((b) => b.type));
  out.about = g2;
  await creatorPublish(fr, o.size);
  const pa = await ev(fr, () => ({ custom: (window.CVPortal.state.ws.tenant.pages || {}).custom || [], doc: JSON.parse(JSON.stringify((((window.CVPortal.state.ws.tenant.pages || {}).published || {})['custom:about-us']) || null)) }));
  check(`${L0}: Publish: About us is published`, pa.custom.some((c) => c.slug === 'about-us') && !!pa.doc && pa.doc.blocks.length >= 2, pa);

  /* the sign-in picture and the email header, chosen from the library */
  await ev(fr, () => (location.hash = 'console-brand'));
  await fr.waitForSelector('#view .st-tabs', { timeout: 10000 });
  await tab(fr, 'pages');
  for (const [key, id, p] of [['signin-picture', out.pics.soft, 'signin.picture'], ['email-header', out.pics.wide, 'email.header']]) {
    await press(fr, `#view [data-action="${key}"][data-op="choose"]`);
    const okPick = await fr.waitForSelector(`#dlg[open] [data-action="pic-pick"][data-id="${id}"]`, { timeout: 6000 }).then(() => true, () => false);
    if (okPick) await ev(fr, (id) => document.querySelector(`#dlg [data-action="pic-pick"][data-id="${id}"]`).click(), id);
    await wait(fr, 400);
    check(`${L0}: ${key === 'signin-picture' ? 'the sign-in picture' : 'the email header'} chosen from the library (draft ${p})`, (await dget(fr, p)) === id, await dget(fr, p));
  }
  out.signin = out.pics.soft;
  await screen(check, A, fr, `${L0}-pages`);

  /* Preview as an investor (the draft bar) and back */
  const davis = await ev(fr, (t) => (window.CVPortal.state.ws.investors.find((i) => i.title === t) || {}).id || '', INVESTOR);
  if (await fr.locator('#view #st-preview-as').count()) {
    await fr.selectOption('#view #st-preview-as', davis);
    const ok = await fr.waitForSelector('.pv19-layer iframe', { timeout: 10000 }).then(() => true, () => false);
    let s2 = {};
    if (ok) {
      const inn = await (await fr.$('.pv19-layer iframe')).contentFrame();
      await inn.waitForFunction(() => !!(window.CVPortal && window.CVPortal.state && document.querySelector('#view main')), null, { timeout: 15000 }).catch(() => {});
      await wait(inn, 500);
      s2 = await ev(inn, (lay) => ({ role: window.CVPortal.state.role, viewer: window.CVPortal.state.viewer, layout: window.CVPortal.brand.layoutOf(window.CVPortal.state.ws.tenant).layout, want: lay }), then);
    }
    check(`${L0}: Preview as ${INVESTOR}: the draft in the walked layout, as that investor`, ok && s2.role === 'investor' && s2.viewer === davis && s2.layout === then, s2);
    await screen(check, A, fr, `${L0}-preview-as`);
    if (ok) await press(fr, '.pv19-layer [data-action="preview-close"]');
    check(`${L0}: back to the Brand Studio from the preview`, await ev(fr, () => !document.querySelector('.pv19-layer') && !!document.querySelector('#view .st-tabs')));
  } else check(`${L0}: the draft bar has Preview as`, false);

  /* Publish changes */
  await studioPublish(fr);
  const fin = await ev(fr, () => {
    const t = window.CVPortal.state.ws.tenant;
    return { layout: (t.theme || {}).layout, draft: !!t.draft, signin: (t.signin || {}).picture, header: (t.email || {}).header, appearance: t.appearance, logo: !!(t.logo || {}).image, dark: !!(t.logo || {}).darkImage };
  });
  check(`${L0}: Publish changes: the tenant holds ${then}, the sign-in picture, the email header and both logos; no draft left`, fin.layout === then && !fin.draft && fin.signin === out.pics.soft && fin.header === out.pics.wide && fin.logo && fin.dark && (!o.appearance || fin.appearance === o.appearance), fin);
  out.layout = then;
  return out;
}

/* ---------- the investor path ---------- */
async function go(fr, h, ms) {
  await ev(fr, (h) => (location.hash = h), h);
  await wait(fr, ms || 700);
  await fr.waitForFunction(() => !document.querySelector('#view .rb-wait, #view [aria-busy="true"]'), null, { timeout: 15000 }).catch(() => {});
  await ev(fr, () => (window.CVPortal.pictures && window.CVPortal.pictures.hydrate ? window.CVPortal.pictures.hydrate(document.body) : null)).catch(() => {});
  await fr.waitForFunction(() => Array.from(document.querySelectorAll('#view img[data-pic]')).every((i) => i.complete), null, { timeout: 8000 }).catch(() => {});
}
/** img[data-pic=id] shown (loaded) with the given alt. */
const picShown = (fr, scope, id, alt) =>
  ev(fr, ({ scope, id, alt }) => {
    // the same picture can be drawn twice (a 56 px investment thumbnail is decorative): the shown one with the alt wins
    const all = Array.from(document.querySelectorAll(`${scope} img[data-pic="${id}"]`));
    const im = all.find((i) => i.getClientRects().length > 0 && (alt === null || i.getAttribute('alt') === alt)) || all.find((i) => i.getClientRects().length > 0) || all[0];
    return { there: !!im, loaded: !!im && im.complete && im.naturalWidth > 0, alt: im ? im.getAttribute('alt') : null, ok: !!im && im.complete && im.naturalWidth > 0 && (alt === null || im.getAttribute('alt') === alt) };
  }, { scope, id, alt: alt === undefined ? null : alt });
const altOf = (fr, id) => ev(fr, (id) => ((window.CVPortal.state.ws.tenant.pictures || []).find((p) => p.id === id) || {}).alt || '', id);
const h1 = (fr) => ev(fr, () => {
  const e = document.querySelector('#view h1') || document.querySelector('#view h2');
  return e ? e.textContent.replace(/\s+/g, ' ').trim() : '';
});

/**
 * The investor's path after the sponsor's. The one investment's gallery: plan 19-25 asks for it; on this tree
 * NS.blocks.offeringGallery is called by no page (offering gallery modes are an open owner question, 19-42 (3)), so the
 * check line names that and fails until it is drawn.
 */
async function investorPath(check, A, fr, o, sp) {
  const L0 = o.label;
  SH().use({ firm: FIRM, investor: INVESTOR });
  // the sample data: one offering open for subscriptions (as shots19's subscribe opener sets one Raising), one the
  // investor does not hold when there is one
  const raisingId = await T.ws(fr, (w, title) => {
    const inv = w.investors.find((i) => i.title === title) || {};
    const held = (inv.positions || []).map((p) => p.offeringId);
    const o = w.offerings.find((x) => x.status === 'Raising' && held.indexOf(x.id) < 0) || w.offerings.find((x) => held.indexOf(x.id) < 0) || w.offerings.find((x) => x.status === 'Raising') || w.offerings[0];
    o.status = 'Raising';
    return o.id;
  }, INVESTOR);
  const viewer = await SH().sample(fr, 'investor');
  check(`${L0}: signed in as ${INVESTOR}`, !!viewer, viewer);
  // sign-in, signed out
  await go(fr, 'sign-in', 900);
  await fr.waitForSelector('form[data-form="sign-in"]', { timeout: 15000 }).catch(() => {});
  const si = await picShown(fr, '', sp.signin, ALTS.soft);
  check(`${L0}: sign-in (signed out): the form and the sponsor's sign-in picture with its alt`, (await fr.locator('form[data-form="sign-in"]').count()) > 0 && si.ok, si);
  await screen(check, A, fr, `${L0}-signin`);
  await SH().sample(fr, 'investor', viewer);
  // Home
  await go(fr, 'overview', 900);
  const hh = await picShown(fr, '#view', sp.pics.gps, ALTS.gps);
  const gg = await ev(fr, (ids) => ids.map((id) => !!document.querySelector(`#view [data-block="gallery"] img[data-pic="${id}"]`)), [sp.pics.wide, sp.pics.webp]);
  check(`${L0}: Home: the sponsor's Hero picture with its alt (as the layout's cover or the Hero block)`, hh.ok, hh);
  check(`${L0}: Home: the sponsor's gallery with both pictures`, gg.every(Boolean), gg);
  await screen(check, A, fr, `${L0}-home`);
  // Investments: each held investment's photo
  // the investments' photos (Brand assets › Investment photos: "shown with it on your investors' home page"), on Home and
  // on Investments where the layout draws them there
  const photos = () => ev(fr, () => Array.from(document.querySelectorAll('#view [data-slot="investment"] img[data-pic]')).map((i) => ({ id: i.getAttribute('data-pic'), alt: i.getAttribute('alt'), loaded: i.complete && i.naturalWidth > 0 })));
  const onHome = await photos();
  const offerRow = await ev(fr, () => {
    const b = document.querySelector('#view [data-action="sub-start"], #view a[href^="#subscribe-"]');
    return b ? b.textContent.replace(/\s+/g, ' ').trim() : '';
  });
  await go(fr, 'investments', 900);
  const onInv = await photos();
  const inv = onHome.concat(onInv);
  const want = Object.keys(sp.offerings).map((k) => sp.offerings[k]);
  const badInv = inv.filter((x) => want.indexOf(x.id) < 0 || !x.loaded);
  // a layout whose approved mockup has no investment photo (layoutlib19.mockSlots: investment '') may draw none
  const slotKind = require('./layoutlib19.js').mockSlots(sp.layout).investment;
  if (!inv.length && !slotKind) console.log(`NOTE ${L0}: the ${sp.layout} layout draws no investment photo on Home or Investments (its approved mockup has none), though Brand assets › Investment photos says "shown with it on your investors' home page"`);
  else check(`${L0}: the investments' photos placed by the sponsor (${onHome.length} on Home, ${onInv.length} on Investments; each loaded, with an alt attribute)`, inv.length > 0 && badInv.length === 0 && inv.every((x) => x.alt !== null), { inv, badInv });
  await screen(check, A, fr, `${L0}-investments`);
  // one investment
  const one = await ev(fr, () => (document.querySelector('#view a[href^="#investment-"], #main a[href^="#investment-"]') || { getAttribute: () => '' }).getAttribute('href').slice(1));
  check(`${L0}: Investments links to one investment`, !!one, one);
  if (one) {
    await go(fr, one, 900);
    check(`${L0}: one investment opens (${await h1(fr)})`, (await ev(fr, () => window.CVPortal.state.route)) === 'investment' && !!(await h1(fr)));
    const gal = await ev(fr, () => ({ gallery: !!document.querySelector('#view .ipg-offering'), imgs: document.querySelectorAll('#view img[data-pic]').length }));
    check(`${L0}: one investment: its gallery is drawn (offering gallery modes: open owner question 19-42 (3); not drawn on this tree)`, gal.gallery, gal);
    await screen(check, A, fr, `${L0}-investment`);
  }
  // Offerings (the investor's offerings are on Home: Latest offerings, "Review and subscribe"), Subscribe
  // Home's Latest offerings lists offerings the investor does not hold; Davis Family Trust holds all three of the sample's,
  // so it is drawn only when an offering is left (the sample has none)
  if (offerRow) check(`${L0}: Home's Latest offerings has its subscribe control ("${offerRow}")`, /subscribe/i.test(offerRow), offerRow);
  else if (!(await ev(fr, (t) => { const w = window.CVPortal.state.ws; const i = w.investors.find((x) => x.title === t) || {}; const held = (i.positions || []).map((p) => p.offeringId); return w.offerings.some((o) => held.indexOf(o.id) < 0); }, INVESTOR))) console.log(`NOTE ${L0}: ${INVESTOR} holds every offering of the sample, so Home lists no open offering; Subscribe is walked by its route`);
  else check(`${L0}: Home's Latest offerings lists the open offering`, false, offerRow);
  const sub = raisingId;
  if (sub) {
    await go(fr, 'subscribe-' + sub, 900);
    check(`${L0}: Subscribe opens on the raising offering (${await h1(fr)})`, /^subscribe/.test(await ev(fr, () => window.CVPortal.state.route)) && !!(await h1(fr)), await ev(fr, () => window.CVPortal.state.route));
    await screen(check, A, fr, `${L0}-subscribe`);
  } else check(`${L0}: a raising offering to subscribe to`, false);
  // the account's pages
  for (const [h, name] of [['distributions', 'Distributions'], ['documents', 'Documents'], ['updates', 'Updates'], ['messages', 'Messages'], ['account', 'Account']]) {
    await go(fr, h, 800);
    const r = await ev(fr, () => window.CVPortal.state.route);
    check(`${L0}: ${name} opens (${await h1(fr)})`, r === h && !!(await h1(fr)), r);
    await screen(check, A, fr, `${L0}-${h}`);
  }
  // About us from the tab strip; Sign out at its end
  await go(fr, 'overview', 600);
  const strip = await ev(fr, () => {
    const links = Array.from(document.querySelectorAll('#pt-nav a'));
    return { about: links.some((a) => a.getAttribute('href') === '#p-about-us'), last: links.length ? links[links.length - 1].textContent.replace(/\s+/g, ' ').trim() : '', out: !!document.querySelector('#pt-nav a.pt-nav-out') };
  });
  check(`${L0}: the tab strip holds About us and ends with Sign out`, strip.about && strip.out && /Sign out/.test(strip.last), strip);
  if (strip.about) {
    await T.press(fr, '#pt-nav a[href="#p-about-us"]').catch(() => go(fr, 'p-about-us'));
    await go(fr, 'p-about-us', 600);
    const ag = await ev(fr, (ids) => ({ text: /harbor since 1998/.test(document.querySelector('#view') ? document.querySelector('#view').innerText : ''), pics: ids.map((id) => { const i = document.querySelector(`#view img[data-pic="${id}"]`); return !!i && i.complete && i.naturalWidth > 0; }) }), [sp.pics.webp, sp.pics.soft]);
    check(`${L0}: About us shows its text and its gallery of two`, ag.text && ag.pics.every(Boolean), ag);
    await screen(check, A, fr, `${L0}-about-us`);
  }
  await T.quiet(check, A, fr);
  // an invitation to its first steps
  await SH().OPEN.invite(fr, A);
  const ivf = await ev(fr, () => ({ form: !!document.querySelector('.ivf-form'), route: window.CVPortal.state.route }));
  check(`${L0}: an invitation link opens on its first steps`, ivf.form, ivf);
  await screen(check, A, fr, `${L0}-invite`);
  // the signer view
  await SH().OPEN.esign(fr, A);
  const es = await ev(fr, () => ({ doc: !!document.querySelector('.es-doc-sign .es-page img'), route: window.CVPortal.state.route }));
  check(`${L0}: the signer view of a subscription agreement`, es.doc, es);
  await screen(check, A, fr, `${L0}-esign`);
  await T.quiet(check, A, fr);
}

/* ---------- contrast (garish) ---------- */
/** Every text node not over a photo: its colour against its effective ground (layouts19.js textGrounds, copied). */
const textGrounds = (fr) =>
  ev(fr, () => {
    const out = [];
    const pics = Array.from(document.querySelectorAll('[data-slot] img, img[data-pic]')).map((i) => i.getBoundingClientRect());
    const over = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    const cv0 = document.createElement('canvas');
    cv0.width = cv0.height = 1;
    const cx = cv0.getContext('2d', { willReadFrequently: true });
    const ground = (el) => {
      let e = el;
      while (e) {
        const s = getComputedStyle(e);
        if (s.backgroundImage && s.backgroundImage !== 'none' && !/gradient/.test(s.backgroundImage)) return null;
        cx.clearRect(0, 0, 1, 1);
        cx.fillStyle = 'rgba(0, 0, 0, 0)';
        cx.fillStyle = s.backgroundColor;
        cx.fillRect(0, 0, 1, 1);
        if (cx.getImageData(0, 0, 1, 1).data[3] > 242) return s.backgroundColor;
        e = e.parentElement;
      }
      return getComputedStyle(document.documentElement).backgroundColor || 'rgb(255, 255, 255)';
    };
    const rgb = (v) => {
      cx.clearRect(0, 0, 1, 1);
      cx.fillStyle = '#000';
      cx.fillStyle = v;
      cx.fillRect(0, 0, 1, 1);
      const d = cx.getImageData(0, 0, 1, 1).data;
      return `rgb(${d[0]}, ${d[1]}, ${d[2]})`;
    };
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      if (!n.nodeValue.trim()) continue;
      const el = n.parentElement;
      if (!el || el.closest('script, style, #demo, .sr-only, [aria-hidden="true"]')) continue;
      const s = getComputedStyle(el);
      if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1 || r.bottom < 0 || r.right < 0) continue;
      if (pics.some((p) => over(r, p))) continue;
      const g = ground(el);
      if (!g) continue;
      out.push({ text: n.nodeValue.trim().slice(0, 40), color: rgb(s.color), ground: rgb(g) });
    }
    return out;
  });
const ratio = (a, b) => {
  try {
    return Math.round(X.contrast(a, b) * 100) / 100;
  } catch (e) {
    return 0;
  }
};

/* ---------- running a walk ---------- */
async function walkOne(check, S, o, withInvestor) {
  const { A, fr } = await framed(S, o.size);
  try {
    const silent = () => {};
    const sp = await sponsorPath(withInvestor ? silent : check, A, fr, o);
    if (!withInvestor) {
      await T.quiet(check, A, fr);
      return;
    }
    check(`${o.label}: the sponsor path ran (its own checks are counted in the sponsor parts)`, !!sp && !!sp.pics.gps && sp.layout === (o.layout === 'quarterly' ? 'office' : o.layout), sp && { layout: sp.layout, pics: sp.pics });
    await investorPath(check, A, fr, o, sp);
  } finally {
    await A.context.close();
  }
}
const label = (part, k, size, extra) => `${part} ${k}${extra ? ' ' + extra : ''} ${size === 'phone' ? '390' : '1280'}`;
const sponsorPart = (keys) => async ({ check, S }) => {
  for (const k of keys) for (const size of SIZES) await walkOne(check, S, { layout: k, size, label: label('sponsor', k, size) }, false);
};
const investorPart = (keys) => async ({ check, S }) => {
  for (const k of keys) for (const size of SIZES) await walkOne(check, S, { layout: k, size, label: label('investor', k, size) }, true);
};

/** Opens the studio and stores IndexedDB cvp-documents' bytes for an id: { b64 } or null. */
const storedB64 = (fr, id) =>
  ev(fr, async (id) => {
    const d = await new Promise((ok) => {
      const r = indexedDB.open('cvp-documents', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('files');
      r.onsuccess = () => ok(r.result);
      r.onerror = () => ok(null);
    });
    if (!d || !d.objectStoreNames.contains('files')) return null;
    const v = await new Promise((ok) => {
      const q = d.transaction('files', 'readonly').objectStore('files').get(id);
      q.onsuccess = () => ok(q.result);
      q.onerror = () => ok(null);
    });
    d.close();
    if (!v) return null;
    const blob = v instanceof Blob ? v : new Blob([v.bytes], { type: v.type });
    const u = new Uint8Array(await blob.arrayBuffer());
    let s = '';
    for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
    return btoa(s);
  }, id);

const parts = {
  'sponsor-b': sponsorPart(HALF_B),
  'sponsor-a': sponsorPart(HALF_A),
  'investor-b': investorPart(HALF_B),
  'investor-a': investorPart(HALF_A),

  async dark({ check, S }) {
    for (const k of ['office', 'nightdesk']) {
      for (const size of SIZES) {
        const o = { layout: k, size, appearance: 'dark', label: label('dark', k, size) };
        const { A, fr } = await framed(S, size);
        try {
          const sp = await sponsorPath(() => {}, A, fr, o);
          check(`${o.label}: the sponsor path with Theme › Appearance Dark published`, (await tenantAt(fr, 'appearance')) === 'dark' && sp.layout === k, await tenantAt(fr, 'appearance'));
          await investorPath(check, A, fr, o, sp);
          const th = await ev(fr, () => document.documentElement.getAttribute('data-theme') || (document.querySelector('.ip') || document.body).getAttribute('data-theme') || '');
          check(`${o.label}: the investor's page is drawn dark (data-theme dark)`, th === 'dark', th);
        } finally {
          await A.context.close();
        }
      }
    }
  },

  async garish({ check, S }) {
    const screens = ['sign-in', 'overview', 'investments', 'distributions', 'documents', 'updates', 'messages', 'account'];
    for (const k of Y.LAYOUT_KEYS) {
      for (const size of SIZES) {
        const L0 = label('garish', k, size);
        const { A, fr } = await framed(S, size);
        try {
          await toStudio(fr);
          await tab(fr, 'assets');
          await fr.fill('#view #tb-color-primary', '');
          await fr.type('#view #tb-color-primary', '#FF00FF', { delay: 20 });
          await ev(fr, () => document.querySelector('#view #tb-color-primary').dispatchEvent(new Event('change', { bubbles: true })));
          await wait(fr, 300);
          check(`${L0}: #FF00FF typed as Primary is in the draft`, String(await dget(fr, 'colors.primary')).toUpperCase() === '#FF00FF', await dget(fr, 'colors.primary'));
          await tab(fr, 'theme');
          await press(fr, `#view input[type="radio"][name="st-layout"][value="${k}"]`);
          await studioPublish(fr);
          const t = await ev(fr, () => ({ p: String((window.CVPortal.state.ws.tenant.colors || {}).primary || '').toUpperCase(), layout: window.CVPortal.brand.layoutOf(window.CVPortal.state.ws.tenant).layout, draft: !!window.CVPortal.state.ws.tenant.draft, err: (document.querySelector('#view .st-publish-err') || { textContent: '' }).textContent.trim() }));
          check(`${L0}: Publish is not blocked: the tenant holds #FF00FF and ${k}, no draft left`, t.p === '#FF00FF' && t.layout === k && !t.draft && !t.err, t);
          SH().use({ firm: FIRM, investor: INVESTOR });
          const viewer = await SH().sample(fr, 'investor');
          for (const h of screens) {
            await go(fr, h, 800);
            if (h !== 'sign-in') await SH().sample(fr, 'investor', viewer).catch(() => {});
            const tg = await textGrounds(fr);
            const low = tg.map((x) => Object.assign(x, { ratio: ratio(x.color, x.ground) })).filter((x) => x.ratio < 4.5);
            check(`${L0} ${h}: every text node >= 4.5:1 on its ground (${tg.length} measured, ${low.length} under${low.length ? ': ' + low.slice(0, 3).map((x) => `"${x.text}" ${x.ratio}:1`).join(', ') : ''})`, tg.length > 0 && low.length === 0, low.slice(0, 8));
            const ov = await require('./layoutlib19.js').textOverPhoto(fr, A);
            const weak = ov.filter((x) => x.ratio < 4.5);
            check(`${L0} ${h}: every text box over a photo >= 4.5:1 (${ov.length} measured, ${weak.length} under)`, weak.length === 0, weak.slice(0, 5));
            await screen(check, A, fr, `${L0}-${h}`);
            if (h === 'sign-in') await SH().sample(fr, 'investor', viewer);
          }
          await T.quiet(check, A, fr);
        } finally {
          await A.context.close();
        }
      }
    }
  },

  async uploads({ check, S }) {
    const P = await pics();
    const { A, fr } = await framed(S, 'desktop');
    try {
      await toStudio(fr);
      await tab(fr, 'assets');
      const n0 = await picCount(fr);
      await uploadInto(fr, '#view [data-change="pic-upload"]', [P.gps, P.wide, P.webp, P.soft], (n) => (window.CVPortal.studio.draft.get('pictures') || window.CVPortal.state.ws.tenant.pictures || []).length >= n, n0 + 4);
      const offs = await ev(fr, () => (window.CVPortal.state.ws.offerings || []).map((o) => o.id));
      // the fifth, small.jpg (700 px), through an investment's photo input: refused there with §14's too-small sentence
      if (offs[0]) await uploadInto(fr, `#view [data-change="offering-photo"][data-id="${offs[0]}"]`, P.small, () => !!document.querySelector('#view .st-photos .cs-error:not([hidden])'));
      const e0 = sq(await ev(fr, () => Array.from(document.querySelectorAll('#view .st-photos .cs-error:not([hidden])')).map((e) => e.textContent).join(' | ')));
      check(`small.jpg (700 px) as an investment photo: refused with §14's too-small sentence ("${e0}")`, copy.has(e0, 'errTooSmall'), e0);
      if (!(await ev(fr, () => { const b = document.querySelector('#view [data-action="studio-publish"]'); return !b || b.disabled; }))) await studioPublish(fr);
      const recs = await ev(fr, () => (window.CVPortal.studio.draft.get('pictures') || window.CVPortal.state.ws.tenant.pictures || []).map((p) => ({ id: p.id, small: p.small })));
      check(`the four accepted pictures are stored (${recs.length})`, recs.length >= 4, recs.length);
      const bad = [];
      let n = 0;
      for (const r of recs) {
        for (const id of [r.id, r.small].filter(Boolean)) {
          const b64 = await storedB64(fr, id);
          if (!b64) {
            bad.push(`${id}: not stored`);
            continue;
          }
          n++;
          const b = Buffer.from(b64, 'base64');
          if (Y.hasExif(b) || b.indexOf('CameraKit') >= 0) bad.push(`${id}: Exif or GPS kept`);
        }
      }
      check(`BR-07: every stored picture's bytes carry no Exif or GPS (${n} files read: each picture and its 800 px rendition)`, n >= 8 && bad.length === 0, bad);
      const logos = await ev(fr, () => [(window.CVPortal.state.ws.tenant.logo || {}).image, (window.CVPortal.state.ws.tenant.logo || {}).darkImage].filter(Boolean));
      check('the logos stored carry no Exif', logos.every((u) => !Y.hasExif(Buffer.from(String(u).split(',')[1] || '', 'base64'))), logos.length);
      // HEIC and 20 MB + 1 byte, through the same input
      await tab(fr, 'assets');
      await uploadInto(fr, '#view [data-change="pic-upload"]', P.heic);
      await wait(fr, 600);
      const e1 = sq(await ev(fr, () => (document.querySelector('#view #st-assets-pictures') || document.body).innerText));
      check(`HEIC refused in Chromium with §14's sentence ("${fill('errHeic', {})}")`, copy.has(e1, 'errHeic'), e1.slice(0, 300));
      await uploadInto(fr, '#view [data-change="pic-upload"]', P.huge);
      await wait(fr, 800);
      const e2 = sq(await ev(fr, () => (document.querySelector('#view #st-assets-pictures') || document.body).innerText));
      check(`20 MB + 1 byte refused with §14's sentence ("${fill('errTooLarge', {})}")`, copy.has(e2, 'errTooLarge'), e2.slice(0, 300));
      check('the refused files added no picture', (await ev(fr, () => (window.CVPortal.studio.draft.get('pictures') || window.CVPortal.state.ws.tenant.pictures || []).length)) === recs.length);
      check('the four pictures were uploaded with camera and location details (gps.jpg carries Exif with GPS before upload)', Y.hasExif(fs.readFileSync(P.gps)));
      await screen(check, A, fr, 'uploads-refused');
      await T.quiet(check, A, fr);
    } finally {
      await A.context.close();
    }
    // no picture file added under assets/ since PRE19
    let pre = '';
    try {
      pre = (/PRE19 = ([0-9a-f]+)/.exec(fs.readFileSync(path.join(ROOT, '.planning/AUTOPILOT.md'), 'utf8').match(/PRE19 = [0-9a-f]+/g).slice(-1)[0]) || [])[1] || '';
    } catch (e) {
      pre = '';
    }
    let added = null;
    try {
      added = cp.execSync(`git -C ${JSON.stringify(ROOT)} diff --name-only --diff-filter=A ${pre} -- assets`, { encoding: 'utf8' }).split('\n').filter((f) => /\.(jpe?g|png|webp|heic|heif|gif|avif)$/i.test(f));
    } catch (e) {
      added = null;
    }
    check(`no picture file added under assets/ since PRE19 ${pre}`, !!pre && Array.isArray(added) && added.length === 0, added);
  },

  async preview({ check, S }) {
    const dir = process.env.WALK19_PREVIEW;
    if (!dir || !fs.existsSync(path.join(dir, 'diy-portal.html'))) {
      console.log('NOTE preview not given');
      check('the built preview (WALK19_PREVIEW, a folder holding diy-portal.html)', false, dir || 'WALK19_PREVIEW not set');
      return;
    }
    const srv = await X.serveDir(dir);
    try {
      for (const size of SIZES) {
        const SX = Object.assign({}, S, { origin: srv.origin });
        const A = await L.open(SX, { context: Object.assign({ acceptDownloads: true }, size === 'phone' ? X.PHONE : T.VIEW.desktop) });
        A.p10 = { size, outside: [] };
        A.context.on('request', (r) => {
          const u = r.url();
          if (!(u.startsWith(srv.origin + '/') || u.startsWith('blob:') || u.startsWith('data:') || u.startsWith('about:'))) A.p10.outside.push(u);
        });
        A.page.on('dialog', (d) => d.accept().catch(() => {}));
        try {
          await A.page.goto(`${srv.origin}/diy-portal.html`);
          const fr = A.page.mainFrame();
          fr.p10 = { size, A };
          await fr.waitForFunction(() => !!(window.CVPortal && window.CVPortal.app && window.CVPortal.state), null, { timeout: 20000 });
          const o = { layout: 'office', size, label: label('preview', 'office', size) };
          const sp = await sponsorPath(check, A, fr, o);
          check(`${o.label}: the sponsor path ran in the built preview`, !!sp && sp.layout === 'office');
          check(`${o.label}: 0 requests to any outside origin`, A.p10.outside.length === 0 && A.net.external.length === 0, A.p10.outside.concat(A.net.external).slice(0, 5));
          check(`${o.label}: no script error`, A.errors.length === 0, A.errors.slice(0, 5));
        } finally {
          await A.context.close();
        }
      }
    } finally {
      await srv.close();
    }
  }
};

X.notePhone();
L.runParts(parts, { name: 'WALK19', unit: 'parts', flag: '--only', browser: true });
