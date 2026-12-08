// gate: browser
// last "SETTINGS19: PASS (parts run: 5)"
// Plan 19-21 (BR-10, BR-08, BR-11, BR-24, BR-25, BR-28): the block settings in the page creator's right column and phone
// sheet (NS.pageCreator.settings, assets/js/pagesettings.js), on diy.html as the Owner of Ashwell Ridge (Kestrel Bay when
// tenants.js has no Ashwell Ridge), #console-page-home, in lib18.framedAt. Words are read against 19-UI-SPEC §14 through
// lib19.copy. Amended 2026-12-08 (19-26): the Offering pages panel is dropped (19-30 owns Investment photos); the Team people
// editor and the fixed areas' FIXED_VARIANTS choices were held until the owner answers 19-42's open question 3, so the
// plan's parts "offerings", "team" and "fixed" are not in this check (8 - 3 = 5 parts). Amended 2026-12-08 (19-48, 19-50,
// 19-49): the fixed areas' variants are no longer held: pagesettings.js releases them through one fixed-area branch (19-48
// Home and one investment, 19-50 Documents and Distributions content, 19-49 the Sign-in form). They are checked by
// VARIANTS19 (Home, investment), CONTENT19 (Documents, Distributions) and SIGNIN19 'settings' (Sign-in), not here; the
// Team people editor stays held. This check's five parts are unchanged.
// Parts:
//   fields    for each of the 13 block types added in turn: Layout's options equal pageSchema.BLOCKS[type].variants in
//             order; Background None / Color / Picture / Tint, Spacing Compact / Standard / Generous, Width Page / Wide /
//             Full, Alignment Left / Center, Show on Phones and Desktops, with §14's labels; each text field's maxlength
//             equals its BLOCKS limit (a heading is "Heading (optional)"); choosing a Layout and a Spacing option and typing
//             a text field change the saved block (pages.home in the draft); a text past its limit is cut at the limit;
//             turning off Phones and then Desktops leaves one of them on
//   contrast  under layouts office and quarterly: for a Text section on None, each Color role (paper, plate, rail, tint,
//             band, brand) and Tint, the panel reads "Text on this background {r}:1 Pass" with r = NS.blocks.guard(block,
//             {}).ratio floored to one decimal, run on the investor page in the canvas (the layout's own tokens: under
//             Quarterly the paper ground is not the console's); a Picture background with a light
//             picture reads Pass and the guard lays its tint (scrim) under the text; a forced failing role shows §14's
//             contrast error (role alert) and Publish shows "1 blocks need attention before you can publish."
//   pictures  Hero: Choose from your pictures opens the library and fills the block (the canvas draws that picture);
//             Focal point and description opens the picture's editor; a fresh Single picture block shows §14's stand-in
//             on the canvas; Picture gallery: each picture has a caption field (maxlength 120), at 12 pictures Choose is
//             disabled and a 13th is refused; Logo strip: each logo has a company name field (maxlength 60, required)
//             that reads invalid while empty and valid once filled
//   cta       Call to action: the Action list is exactly CTA_ACTIONS' labels in order, with "Review and subscribe" once per
//             offering open for investment (Raising) and never for another; no free link field (no url input, no field
//             other than the line of text and the action); choosing View documents saves action 'documents'
//   floors    lib19.floors on the settings column at 1280 (a Picture gallery selected) and on the phone sheet at 390 and
//             375; Staff (role team) is refused the settings key pc-set by click and by change, and nothing changes
//   NODE_PATH=$(npm root -g) node settings19.js [--only fields,contrast,pictures,cta,floors]
// The last line is "SETTINGS19: PASS (parts run: N)" or "SETTINGS19: FAIL (parts run: N) - <failed parts>".
process.env.GATE_FRESH = '1';
const fs = require('fs');
const os = require('os');
const path = require('path');
const lib19 = require('./lib19.js');

const X = lib19.X;
const L = X.L;
const T = X.T;
const FIRM = lib19.FIRM;
const copy = lib19.copy;
const sq = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const TYPES = ['hero', 'gallery', 'picture', 'picture-text', 'map', 'logos', 'text', 'quote', 'facts', 'team', 'divider', 'spacer', 'cta'];
const SET = '#view .pc-set';

let files = null;
async function pics() {
  if (!files) files = await lib19.pictures(fs.mkdtempSync(path.join(os.tmpdir(), 'p19-21-pics-')));
  return files;
}

/* ---------- opening the page creator ---------- */
async function setRole(fr, role) {
  await fr.waitForSelector('#demo-role', { state: 'attached' });
  await fr.evaluate((role) => {
    const el = document.getElementById('demo-role');
    if (!Array.from(el.options).some((o) => o.value === role)) throw new Error(`this page has no role ${role}`);
    el.value = role;
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }, role);
  await fr.waitForFunction((role) => window.CVPortal.state.role === role, role);
}
async function editor(S, size, o) {
  o = o || {};
  const { A } = await X.framedAt(S, size, { page: 'diy.html', freeze: '2026-12-07' });
  if (o.viewport) await A.page.setViewportSize(o.viewport);
  if (o.layout) await lib19.look(A.context, { layout: o.layout });
  const fr = await A.reload();
  fr.p10 = { size };
  await fr.evaluate((id) => window.CVPortal.app.setClient(id, 'console'), FIRM);
  await fr.waitForFunction((id) => !!(window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === id), FIRM);
  await setRole(fr, 'owner');
  await fr.evaluate(() => (location.hash = 'console-page-home'));
  await fr.waitForSelector('#view .pc', { timeout: 8000 });
  await fr.waitForFunction(() => document.querySelectorAll('#view .pc-ov .pc-blk').length > 0, null, { timeout: 15000 });
  await fr.waitForTimeout(400);
  return { A, fr };
}
/** Adds a block of the type after the selected one through the library button; resolves to its id (selected). */
async function addBlock(fr, type) {
  const before = await fr.evaluate(() => window.CVPortal.pageCreator.state().doc.blocks.map((b) => b.id));
  const sel = `#view .pc-lib .pc-lb[data-type="${type}"]`;
  // the phone library is a sheet: open it first, as the sponsor does with Add block
  if (!(await fr.evaluate((s) => document.querySelector(s).getClientRects().length > 0, sel))) await T.press(fr, '#view .pc-bot [data-action="pc-library"]');
  await fr.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'center' }), sel);
  await T.press(fr, sel);
  await fr.waitForTimeout(250);
  const s = await fr.evaluate(() => {
    const st = window.CVPortal.pageCreator.state();
    return { ids: st.doc.blocks.map((b) => b.id), selected: st.selected };
  });
  const id = s.ids.find((x) => before.indexOf(x) < 0);
  if (!id || s.selected !== id) throw new Error(`adding ${type}: no new selected block`);
  return id;
}
const blockNow = (fr, id) => fr.evaluate((id) => window.CVPortal.pageCreator.state().doc.blocks.find((b) => b.id === id) || null, id);
const draftBlock = (fr, id) =>
  fr.evaluate((id) => {
    const d = window.CVPortal.studio.draft.get('pages.home');
    return d && Array.isArray(d.blocks) ? d.blocks.find((b) => b.id === id) || null : null;
  }, id);
/** The settings panel read: fieldsets by legend, their options, the text fields and the contrast line. */
const panel = (fr) =>
  fr.evaluate((SET) => {
    const root = document.querySelector(SET);
    if (!root) return null;
    const txt = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
    const groups = {};
    root.querySelectorAll('fieldset').forEach((f) => {
      const lg = txt(f.querySelector('legend'));
      groups[lg] = {
        values: Array.from(f.querySelectorAll('button[data-value]')).map((b) => b.getAttribute('data-value')),
        labels: Array.from(f.querySelectorAll('button[data-value]')).map(txt),
        pressed: Array.from(f.querySelectorAll('button[aria-pressed="true"]')).map((b) => b.getAttribute('data-value')),
        checks: Array.from(f.querySelectorAll('input[type="checkbox"]')).map((c) => ({ label: txt(c.closest('label')), checked: c.checked, field: c.getAttribute('data-field') }))
      };
    });
    const fields = Array.from(root.querySelectorAll('input[data-field], textarea[data-field], select[data-field]'))
      .filter((e) => e.type !== 'checkbox')
      .map((e) => {
        const lab = e.id ? root.querySelector(`label[for="${CSS.escape(e.id)}"]`) : null;
        return { field: e.getAttribute('data-field'), tag: e.tagName.toLowerCase(), type: e.type, max: e.getAttribute('maxlength'), label: txt(lab), required: e.required, invalid: e.getAttribute('aria-invalid') === 'true' };
      });
    const c = root.querySelector('.ps-contrast');
    const buttons = Array.from(root.querySelectorAll('button')).map((b) => ({ t: txt(b), disabled: b.disabled, field: b.getAttribute('data-field') || '' }));
    return { groups, fields, contrast: txt(c), alert: !!(c && c.querySelector('[role="alert"]')), buttons };
  }, SET);
async function press(fr, sel) {
  await fr.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) throw new Error(`no ${sel}`);
    el.scrollIntoView({ block: 'center' });
  }, sel);
  await T.press(fr, sel);
  await fr.waitForTimeout(200);
}
const opt = (field, value) => `${SET} button[data-field="${field}"][data-value="${value}"]`;
/** The check's own reading of the panel's ratio: NS.blocks.guard on the investor page in the canvas (the layout's own
 *  tokens), floored to one decimal. */
const expected = (fr, id) =>
  fr.evaluate((id) => {
    const NS = window.CVPortal;
    const b = NS.pageCreator.state().doc.blocks.find((x) => x.id === id);
    const w = document.querySelector('#view iframe.pc-canvas').contentWindow;
    const g = w.CVPortal.blocks.guard(JSON.parse(JSON.stringify(b)), {});
    return { ok: g.ok, ratio: g.ratio, r: (Math.floor(g.ratio * 10) / 10).toFixed(1), scrim: g.scrim == null ? null : g.scrim, role: g.role };
  }, id);
async function upload(fr, list) {
  await fr.evaluate(() => {
    if (document.getElementById('p19-file')) return;
    const i = document.createElement('input');
    i.type = 'file';
    i.id = 'p19-file';
    i.hidden = true;
    document.body.appendChild(i);
  });
  const ids = [];
  for (const [file, slot] of list) {
    await fr.setInputFiles('#p19-file', file);
    const r = await fr.evaluate(async (slot) => {
      try {
        const rec = await window.CVPortal.pictures.accept(document.getElementById('p19-file').files[0], slot);
        return { id: rec.id };
      } catch (e) {
        return { msg: String((e && e.message) || e) };
      }
    }, slot);
    if (!r.id) throw new Error(`a picture was refused: ${r.msg}`);
    ids.push(r.id);
  }
  return ids;
}
/** A light picture (pure white, 1600 x 1067) accepted for the gallery slot; resolves to its id. */
const lightPicture = (fr) =>
  fr.evaluate(async () => {
    const cv = document.createElement('canvas');
    cv.width = 1600;
    cv.height = 1067;
    const x = cv.getContext('2d');
    x.fillStyle = '#ffffff';
    x.fillRect(0, 0, 1600, 1067);
    x.fillStyle = '#f2f2f2';
    x.fillRect(200, 200, 400, 400);
    const blob = await new Promise((ok) => cv.toBlob(ok, 'image/png'));
    const rec = await window.CVPortal.pictures.accept(new File([blob], 'light.png', { type: 'image/png' }), 'gallery');
    return rec.id;
  });
async function pick(fr, id) {
  await fr.waitForSelector(`#dlg [data-action="pic-pick"][data-id="${id}"]`, { timeout: 5000 });
  await fr.evaluate((id) => document.querySelector(`#dlg [data-action="pic-pick"][data-id="${id}"]`).click(), id);
  await fr.waitForTimeout(400);
}
const canvasBlock = (fr, id) =>
  fr.evaluate((id) => {
    const f = document.querySelector('#view iframe.pc-canvas');
    const d = f && f.contentDocument;
    const el = d && d.querySelector(`[data-id="${CSS.escape(id)}"]`);
    return el ? { text: el.textContent.replace(/\s+/g, ' ').trim(), pics: Array.from(el.querySelectorAll('img[data-pic]')).map((i) => i.getAttribute('data-pic')), cls: el.className } : null;
  }, id);
async function common(check, A, fr, label) {
  await fr.evaluate(() => document.getElementById('demo') && (document.getElementById('demo').style.display = 'none'));
  const fails = await lib19.floors(fr, { allow24: ['input[type="checkbox"]'] });
  await fr.evaluate(() => document.getElementById('demo') && (document.getElementById('demo').style.display = ''));
  check(`${label}: 19-UI-SPEC §15 floors`, fails.length === 0, fails);
  const v = X.noVendor(await fr.evaluate(() => document.body.innerText));
  check(`${label}: no vendor, model or library name on screen`, v.ok, v.hits.slice(0, 5));
}

const parts = {
  fields: async ({ check, S }) => {
    const { A, fr } = await editor(S, 'desktop');
    try {
      const BLOCKS = await fr.evaluate(() => JSON.parse(JSON.stringify(window.CVPortal.pageSchema.BLOCKS)));
      for (const type of TYPES) {
        const spec = BLOCKS[type];
        const id = await addBlock(fr, type);
        const p = await panel(fr);
        const g = (p && p.groups) || {};
        check(`${type}: Layout offers exactly BLOCKS' variants in order`, !!g[copy.layout] && JSON.stringify(g[copy.layout].values) === JSON.stringify(spec.variants), g[copy.layout] || p);
        check(`${type}: Background None / Color / Picture / Tint`, !!g[copy.background] && JSON.stringify(g[copy.background].labels) === JSON.stringify(['None', 'Color', 'Picture', 'Tint']), g[copy.background]);
        check(`${type}: Spacing Compact / Standard / Generous`, !!g[copy.spacing] && JSON.stringify(g[copy.spacing].labels) === JSON.stringify(['Compact', 'Standard', 'Generous']), g[copy.spacing]);
        check(`${type}: Width Page / Wide / Full`, !!g[copy.width] && JSON.stringify(g[copy.width].labels) === JSON.stringify(['Page', 'Wide', 'Full']), g[copy.width]);
        check(`${type}: Alignment Left / Center`, !!g[copy.alignment] && JSON.stringify(g[copy.alignment].labels) === JSON.stringify(['Left', 'Center']), g[copy.alignment]);
        check(`${type}: Show on Phones and Desktops`, !!g[copy.showOn] && JSON.stringify(g[copy.showOn].checks.map((c) => c.label)) === JSON.stringify([copy.phones, copy.desktops]), g[copy.showOn]);
        const texts = Object.keys(spec.fields).filter((k) => spec.fields[k].kind === 'text');
        const bad = texts.filter((k) => {
          const f = (p.fields || []).find((x) => x.field === k);
          return !f || Number(f.max) !== spec.fields[k].max || (k === 'heading' && f.label !== copy.headingOptional);
        });
        check(`${type}: each text field's maxlength is its limit (${texts.join(', ') || 'none'})`, bad.length === 0, { bad, fields: p.fields });
        if (spec.pictures > 0) check(`${type}: "${copy.chooseFromPictures}" offered`, p.buttons.some((b) => b.t === copy.chooseFromPictures), p.buttons);
        // a change of each kind is saved
        const last = spec.variants[spec.variants.length - 1];
        await press(fr, opt('variant', last));
        await press(fr, opt('spacing', 'generous'));
        let b = await draftBlock(fr, id);
        const pr = (await panel(fr)).groups;
        check(`${type}: choosing Layout "${last}" and Spacing Generous saves them and shows them pressed`, !!b && b.variant === last && b.spacing === 'generous' && pr[copy.layout].pressed[0] === last && pr[copy.spacing].pressed[0] === 'generous', { b, pr: pr && pr[copy.layout] });
        if (texts.length) {
          const k = texts[0];
          const max = spec.fields[k].max;
          await fr.fill(`${SET} [data-field="${k}"]`, 'x'.repeat(max + 5));
          await fr.evaluate((s) => document.querySelector(s).dispatchEvent(new Event('change', { bubbles: true })), `${SET} [data-field="${k}"]`);
          await fr.waitForTimeout(200);
          b = await draftBlock(fr, id);
          check(`${type}: typing ${k} saves it, cut at ${max}`, !!b && typeof b[k] === 'string' && b[k].length === max, b && b[k] && b[k].length);
        }
        // Show on: never both off
        await press(fr, `${SET} input[data-field="show.phone"]`);
        await press(fr, `${SET} input[data-field="show.desktop"]`);
        b = await draftBlock(fr, id);
        const so = (await panel(fr)).groups[copy.showOn];
        check(`${type}: turning off Phones then Desktops leaves one on`, !!b && !!b.show && b.show.phone === false && b.show.desktop === true && so && so.checks[0].checked === false && so.checks[1].checked === true, { show: b && b.show, so });
      }
      await T.quiet(check, A, fr);
    } finally {
      await A.context.close();
    }
  },

  contrast: async ({ check, S }) => {
    for (const layout of ['office', 'quarterly']) {
      const { A, fr } = await editor(S, 'desktop', { layout });
      try {
        const id = await addBlock(fr, 'text');
        const cases = [['none', null]].concat(['paper', 'plate', 'rail', 'tint', 'band', 'brand'].map((r) => ['color', r]), [['tint', null]]);
        for (const [kind, role] of cases) {
          await press(fr, opt('background.kind', kind));
          if (role) await press(fr, opt('background.role', role));
          const b = await blockNow(fr, id);
          const e = await expected(fr, id);
          const p = await panel(fr);
          const want = e.ok ? `${copy.textOnBackground} ${e.r}:1 Pass` : copy.TEMPLATES.errContrast.replace('{r}', e.r);
          check(`${layout}: ${kind}${role ? ' ' + role : ''}: "${want}"`, p.contrast === want && !!b.background && b.background.kind === kind && (!role || b.background.role === role), { got: p.contrast, e, bg: b.background });
        }
        // a light picture behind the text
        const light = await lightPicture(fr);
        await press(fr, opt('background.kind', 'picture'));
        await pick(fr, light);
        const b = await blockNow(fr, id);
        const e = await expected(fr, id);
        const p = await panel(fr);
        check(`${layout}: a light picture behind the text: Pass with the guard's tint laid under the text`, !!b.background && b.background.kind === 'picture' && b.background.picture === light && e.ok && e.scrim != null && p.contrast === `${copy.textOnBackground} ${e.r}:1 Pass`, { bg: b.background, e, got: p.contrast });
        if (layout === 'office') {
          // a forced failing role: the guard says band fails for this block, in the console (Publish) and in the canvas
          await fr.evaluate((id) => {
            const force = (B) => {
              const real = B.guard;
              B.guard = (blk, ctx) => {
                const r = real(blk, ctx);
                if (blk && blk.id === id && blk.background && blk.background.role === 'band') return Object.assign({}, r, { ok: false, ratio: 3.14 });
                return r;
              };
            };
            force(window.CVPortal.blocks);
            force(document.querySelector('#view iframe.pc-canvas').contentWindow.CVPortal.blocks);
          }, id);
          await press(fr, opt('background.kind', 'color'));
          await press(fr, opt('background.role', 'band'));
          const f = await panel(fr);
          const err = copy.TEMPLATES.errContrast.replace('{r}', '3.1');
          check(`a failing background shows §14's contrast error as an alert: "${err}"`, f.contrast === err && copy.has(f.contrast, 'errContrast') && f.alert, f.contrast);
          await press(fr, '#pc-publish');
          await fr.waitForTimeout(300);
          const stx = await fr.evaluate(() => document.getElementById('pc-status').textContent.replace(/\s+/g, ' ').trim());
          check('Publish is blocked: "1 blocks need attention before you can publish."', stx === '1 blocks need attention before you can publish.' && copy.has(stx, 'errPublishBlocked'), stx);
        }
        await T.quiet(check, A, fr);
      } finally {
        await A.context.close();
      }
    }
  },

  pictures: async ({ check, S }) => {
    const { A, fr } = await editor(S, 'desktop');
    try {
      const P = await pics();
      const ids = await upload(fr, [[P.wide, 'cover'], [P.webp, 'gallery'], [P.gps, 'gallery']]);
      // Hero
      const hero = await addBlock(fr, 'hero');
      await press(fr, `${SET} button[data-field="pictures.add"]`);
      const dlg = await fr.evaluate(() => !!document.querySelector('#dlg[open] [data-action="pic-pick"]'));
      check('Hero: Choose from your pictures opens the picture library', dlg, dlg);
      await pick(fr, ids[0]);
      await fr.waitForTimeout(500);
      const hb = await blockNow(fr, hero);
      const cb = await canvasBlock(fr, hero);
      check('Hero: the chosen picture fills the block and the canvas draws it', !!hb && JSON.stringify(hb.pictures) === JSON.stringify([ids[0]]) && !!cb && cb.pics.indexOf(ids[0]) >= 0, { hb, cb });
      await press(fr, `${SET} button[data-field="focal"][data-value="${ids[0]}"]`);
      const fe = await fr.evaluate(() => {
        const d = document.querySelector('#dlg[open]');
        return d ? d.textContent.replace(/\s+/g, ' ').trim().slice(0, 300) : '';
      });
      check('Focal point and description opens the picture\'s editor', /Describe this picture/.test(fe) && /Focal point/.test(fe), fe);
      await fr.evaluate(() => window.CVPortal.ui.closeDialog());
      await fr.waitForTimeout(300);
      // a fresh pictured block: the stand-in on the canvas
      const single = await addBlock(fr, 'picture');
      await fr.waitForTimeout(500);
      const sb = await canvasBlock(fr, single);
      check(`a Single picture block with no picture shows "${copy.emptyBlock}" on the canvas`, !!sb && sb.text.indexOf(copy.emptyBlock) >= 0, sb);
      // gallery
      const gal = await addBlock(fr, 'gallery');
      for (let i = 0; i < 11; i++) await fr.evaluate(([id, pic]) => window.CVPortal.pageCreator.update(id, 'pictures.add', pic), [gal, ids[i % 3]]);
      await fr.waitForTimeout(200);
      let gp = await panel(fr);
      const caps = gp.fields.filter((f) => /^captions\.\d+$/.test(f.field));
      check('Picture gallery: one caption field per picture, maxlength 120', caps.length === 11 && caps.every((c) => Number(c.max) === 120), caps.length);
      await press(fr, `${SET} button[data-field="pictures.add"]`);
      await pick(fr, ids[1]);
      gp = await panel(fr);
      const choose = gp.buttons.find((b) => b.field === 'pictures.add');
      const n12 = (await blockNow(fr, gal)).pictures.length;
      const took = await fr.evaluate(([id, pic]) => window.CVPortal.pageCreator.update(id, 'pictures.add', pic), [gal, ids[2]]);
      const n13 = (await blockNow(fr, gal)).pictures.length;
      check('Picture gallery: at 12 pictures Choose is disabled and a 13th is refused', n12 === 12 && !!choose && choose.disabled && n13 === 12 && took === false, { n12, choose, n13, took });
      await fr.fill(`${SET} [data-field="captions.0"]`, 'The lobby');
      await fr.evaluate((s) => document.querySelector(s).dispatchEvent(new Event('change', { bubbles: true })), `${SET} [data-field="captions.0"]`);
      await fr.waitForTimeout(200);
      check('Picture gallery: a caption is saved', ((await draftBlock(fr, gal)) || {}).captions[0] === 'The lobby', (await draftBlock(fr, gal)).captions);
      // logo strip
      const logos = await addBlock(fr, 'logos');
      await fr.evaluate(([id, pic]) => window.CVPortal.pageCreator.update(id, 'pictures.add', pic), [logos, ids[1]]);
      await fr.waitForTimeout(200);
      let lp = await panel(fr);
      let nm = lp.fields.find((f) => f.field === 'names.0');
      check('Logo strip: the logo has a company name field, maxlength 60, required, invalid while empty', !!nm && Number(nm.max) === 60 && nm.required && nm.invalid, nm);
      await fr.fill(`${SET} [data-field="names.0"]`, 'Harbor Trust');
      await fr.evaluate((s) => document.querySelector(s).dispatchEvent(new Event('change', { bubbles: true })), `${SET} [data-field="names.0"]`);
      await fr.waitForTimeout(200);
      lp = await panel(fr);
      nm = lp.fields.find((f) => f.field === 'names.0');
      const lb = await draftBlock(fr, logos);
      check('Logo strip: a filled name is saved and reads valid', !!nm && !nm.invalid && !!lb && lb.names[0] === 'Harbor Trust', { nm, names: lb && lb.names });
      await T.quiet(check, A, fr);
    } finally {
      await A.context.close();
    }
  },

  cta: async ({ check, S }) => {
    const { A, fr } = await editor(S, 'desktop');
    try {
      const id = await addBlock(fr, 'cta');
      const want = await fr.evaluate(() => {
        const NS = window.CVPortal;
        const out = [];
        NS.pageSchema.CTA_ACTIONS.forEach((a) => {
          if (!a.offering) out.push({ v: a.key, t: a.label });
          else (NS.state.ws.offerings || []).filter((o) => o && o.status === 'Raising').forEach((o) => out.push({ v: 'subscribe:' + o.id, t: `${a.label}: ${o.name}` }));
        });
        return { out, other: (NS.state.ws.offerings || []).filter((o) => o && o.status !== 'Raising').map((o) => o.id) };
      });
      const got = await fr.evaluate((SET) => {
        const s = document.querySelector(`${SET} select[data-field="action"]`);
        return s ? Array.from(s.options).map((o) => ({ v: o.value, t: o.textContent.trim() })) : null;
      }, SET);
      check('the Action list is exactly CTA_ACTIONS, "Review and subscribe" once per Raising offering', JSON.stringify(got) === JSON.stringify(want.out), { got, want: want.out });
      check('no offering that is not Raising is offered', !!got && !got.some((o) => want.other.some((x) => o.v === 'subscribe:' + x)), want.other);
      const p = await panel(fr);
      const free = await fr.evaluate((SET) => document.querySelectorAll(`${SET} input[type="url"], ${SET} input[data-field="href"], ${SET} input[data-field="link"]`).length, SET);
      const fieldsOk = p.fields.map((f) => f.field).sort().join(',') === 'action,line';
      check('no free link field: the only fields are the line of text and the action', free === 0 && fieldsOk, p.fields);
      await fr.selectOption(`${SET} select[data-field="action"]`, 'documents');
      await fr.waitForTimeout(200);
      check('choosing View documents saves action documents', ((await draftBlock(fr, id)) || {}).action === 'documents', await draftBlock(fr, id));
      await T.quiet(check, A, fr);
    } finally {
      await A.context.close();
    }
  },

  floors: async ({ check, S }) => {
    for (const [size, vp, label] of [['desktop', null, '1280'], ['phone', null, '390'], ['phone', { width: 375, height: 667 }, '375']]) {
      const { A, fr } = await editor(S, size, { viewport: vp });
      try {
        await addBlock(fr, 'gallery');
        await fr.waitForTimeout(300);
        const shown = await fr.evaluate((SET) => {
          const s = document.querySelector(SET);
          return !!s && s.getClientRects().length > 0 && !!s.querySelector('fieldset');
        }, SET);
        check(`${label}: the settings ${size === 'phone' ? 'sheet' : 'column'} shows the block's settings`, shown, shown);
        await common(check, A, fr, `${label} settings`);
        await T.quiet(check, A, fr);
      } finally {
        await A.context.close();
      }
    }
    // Staff: the settings key refused by click and by change
    const { A, fr } = await editor(S, 'desktop');
    try {
      const id = await addBlock(fr, 'text');
      const before = JSON.stringify(await blockNow(fr, id));
      await setRole(fr, 'team');
      await fr.waitForTimeout(300);
      const r = await fr.evaluate((id) => {
        const NS = window.CVPortal;
        const toasts = () => Array.from(document.querySelectorAll('#toasts .toast')).map((t) => t.textContent.trim());
        const n0 = toasts().length;
        const b = document.createElement('button');
        b.setAttribute('data-action', 'pc-set');
        b.setAttribute('data-block', id);
        b.setAttribute('data-field', 'spacing');
        b.setAttribute('data-value', 'generous');
        document.body.appendChild(b);
        b.click();
        const s = document.createElement('select');
        s.setAttribute('data-change', 'pc-set');
        s.setAttribute('data-block', id);
        s.setAttribute('data-field', 'align');
        s.innerHTML = '<option value="center">c</option>';
        document.body.appendChild(s);
        s.dispatchEvent(new Event('change', { bubbles: true }));
        b.remove();
        s.remove();
        return { refusals: toasts().length - n0, toasts: toasts(), role: NS.state.role };
      }, id);
      await setRole(fr, 'owner');
      const after = await fr.evaluate((id) => {
        const d = window.CVPortal.studio.draft.get('pages.home');
        const b = d && d.blocks ? d.blocks.find((x) => x.id === id) : null;
        return b ? JSON.stringify(b) : '';
      }, id);
      const changed = !!after && (JSON.parse(after).spacing === 'generous' || JSON.parse(after).align === 'center');
      check('Staff is refused pc-set by click and by change, and the block is unchanged', r.role === 'team' && r.refusals >= 2 && !changed, { r, before, after });
    } finally {
      await A.context.close();
    }
  }
};

X.notePhone();
L.runParts(parts, { name: 'SETTINGS19', unit: 'parts', flag: '--only', browser: true });
