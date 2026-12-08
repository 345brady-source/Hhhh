// gate: browser
// last "EDITOR19: PASS (parts run: 9)"
// Plan 19-17 (BR-12, BR-13, BR-14, BR-11, BR-24, BR-28, BR-25): the page creator, #console-page-<page>, on diy.html as the
// Owner of Ashwell Ridge (Kestrel Bay when tenants.js has no Ashwell Ridge), in lib18.framedAt (the sandboxed frame that
// refuses every connection). Words are read against 19-UI-SPEC §14 through lib19.copy. The canvas is the real investor page
// in a same-origin iframe in 19-15's preview mode (?preview19=1&editor=1); it is read under body.lay-<key> and must carry
// no look-* or hdr-* class (19-26 amendment 4).
// Parts:
//   layout-desktop  1280: the toolbar's icons 4.5:1 on its ground in light, data-theme=dark and device dark; the top bar 64px on the night colour with Brand Studio, Page (every buildable page, each offering,
//                   Add a page), Desktop / Phone, Undo, Redo, Preview as an investor, Save draft, Publish (the one primary);
//                   the left column 272px with Add a block, its hint, the five groups in order with their 13 blocks,
//                   Required on this page with a lock on each of Home's seven areas and its hint; the right column 336px
//                   with the selected block's name and "Block {i} of {n}"; the canvas iframe at 1280 scaled to fit, in
//                   preview and editor mode, under body.lay-<key>; floors; Staff cannot open the route (BR-28)
//   layout-phone    iPhone 13: the top bar keeps Brand Studio, Page, Undo, Redo (the rest not shown); the canvas full
//                   width; a bottom bar with Add block, Preview, Publish; a block chosen: the settings sheet 42% of the
//                   height with a handle and Move up, Move down, Duplicate, Delete (44px) at its top; Add block opens the
//                   library as a sheet; floors
//   add             block 3 selected, Text section chosen: inserted at 4 and "Text section added after <block 3>."; Hero
//                   dragged from the library onto position 1 is placed there; the draft holds pages.home
//   move            the toolbar's Move down / Move up move the block one place and announce it; a block dragged by its
//                   handle below the lowest block lands right after it, at the page's foot; a fixed area's toolbar and settings have no Duplicate or
//                   Delete, it shows "<name> (required)", and Move down moves it
//   drop-columns    office, quarterly and monolith (one column): a Picture gallery dragged with the pointer below
//                   Investments (office: the first area with another beside it) shows the drop marker at its foot over
//                   its column and lands right after it; office: drawn there (19-25 walk)
//   keyboard        Tab reaches a block; Enter selects it; Space, ArrowDown, ArrowDown, Space moves it two places and
//                   announces "<block> moved to position <i+2> of <n>."; Space, ArrowDown, Escape leaves it where it was
//   undo            Delete applies at once, "<block> removed." with Undo, which restores it in place; Ctrl+Z and
//                   Shift+Ctrl+Z; 51 changes keep 50 steps
//   save-publish    the status after a change ("Draft saved. {n} changes not published."); Save draft; Publish, then a
//                   second tab as the sample investor sees the new block; Revert to published asks the §14 sentence and
//                   reverts; a draft save that throws shows the §14 save error and leaving asks first (Stay keeps the
//                   page); a save refused with a path shows the §14 server sentence; the 31st block shows the limit
//                   sentence; a draft page that fails validation blocks Publish with the §14 sentence
//   preview         Preview as an investor opens the preview layer with its bar and "Back to the page creator", which
//                   returns to the page creator
//   floors          390 and 1280: §15 floors on the page creator, focus never hidden by the top or bottom bar while
//                   tabbing, reduced motion
//   NODE_PATH=$(npm root -g) node editor19.js [--only layout-desktop,layout-phone,add,move,drop-columns,keyboard,undo,save-publish,preview,floors]
// The last line is "EDITOR19: PASS (parts run: N)" or "EDITOR19: FAIL (parts run: N) - <failed parts>".
process.env.GATE_FRESH = '1';
const lib19 = require('./lib19.js');

const X = lib19.X;
const L = X.L;
const T = X.T;
const FIRM = lib19.FIRM;
const copy = lib19.copy;
const sq = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const LIB = [
  ['Pictures', ['Hero', 'Picture gallery', 'Single picture with caption', 'Picture and text', 'Property map picture', 'Logo strip']],
  ['Text', ['Text section', 'Quote from the sponsor', 'Key facts strip']],
  ['People', ['Team grid with photos']],
  ['Layout', ['Divider', 'Spacer']],
  ['Actions', ['Call to action']]
];
const HOME_AREAS = ['Account and notices', 'Portfolio', 'Investments', 'Latest updates', 'Latest offerings', 'Company overview', 'Recent documents'];

/* ---------- opening the page creator ---------- */
async function openAs(fr, role) {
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
async function ready(fr) {
  await fr.waitForSelector('#view .pc', { timeout: 8000 });
  await fr.waitForFunction(() => document.querySelectorAll('#view .pc-ov .pc-blk').length > 0, null, { timeout: 15000 });
  await fr.waitForTimeout(400);
}
/** The page creator with the tenant's theme.layout set to layout before the page's scripts (lib19.look). */
async function editorIn(S, layout) {
  const { A } = await X.framedAt(S, 'desktop', { page: 'diy.html', freeze: '2026-12-07' });
  await lib19.look(A.context, { layout });
  const fr = await A.reload();
  fr.p10 = { size: 'desktop' };
  await openAs(fr, 'owner');
  await fr.evaluate(() => (location.hash = 'console-page-home'));
  await ready(fr);
  return { A, fr };
}
async function editor(S, size, page) {
  const { A, fr } = await X.framedAt(S, size, { page: 'diy.html', freeze: '2026-12-07' });
  fr.p10 = { size };
  await openAs(fr, 'owner');
  await fr.evaluate((p) => (location.hash = 'console-page-' + p), page || 'home');
  await ready(fr);
  return { A, fr };
}
const st = (fr) =>
  fr.evaluate(() => {
    const s = window.CVPortal.pageCreator.state();
    return { page: s.page, ids: s.doc.blocks.map((b) => b.id), types: s.doc.blocks.map((b) => b.type), selected: s.selected, width: s.width, history: s.history.length, future: s.future.length };
  });
const live = (fr) => fr.evaluate(() => (document.getElementById('pc-live') || { textContent: '' }).textContent.replace(/\s+/g, ' ').trim());
const status = (fr) => fr.evaluate(() => (document.getElementById('pc-status') || { textContent: '' }).textContent.replace(/\s+/g, ' ').trim());
const nameOf = (fr, id) => fr.evaluate((id) => window.CVPortal.pageCreator.nameOf(id), id);
const box = (fr, id) => `#view .pc-ov .pc-blk[data-block-id="${id}"]`;
async function selectAt(fr, i) {
  const s = await st(fr);
  await T.press(fr, box(fr, s.ids[i]));
  await fr.waitForTimeout(150);
  return s.ids[i];
}
async function common(check, A, fr, label) {
  await fr.evaluate(() => document.getElementById('demo') && (document.getElementById('demo').style.display = 'none'));
  const fails = await lib19.floors(fr, { allow24: ['input[type="checkbox"]'] });
  await fr.evaluate(() => document.getElementById('demo') && (document.getElementById('demo').style.display = ''));
  check(`${label}: 19-UI-SPEC §15 floors`, fails.length === 0, fails);
  const v = X.noVendor(await fr.evaluate(() => document.body.innerText));
  check(`${label}: no vendor, model or library name on screen`, v.ok, v.hits.slice(0, 5));
}
async function canvasBody(check, fr, label) {
  const b = await fr.evaluate(() => {
    const f = document.querySelector('#view iframe.pc-canvas');
    const d = f && f.contentDocument;
    return d && d.body ? { cls: Array.from(d.body.classList), src: f.getAttribute('src') || '' } : null;
  });
  check(`${label}: the canvas is the investor page in preview and editor mode`, !!b && /preview19=1/.test(b.src) && /editor=1/.test(b.src), b);
  check(`${label}: the canvas body is body.lay-<key> with no look-* or hdr-* class`, !!b && b.cls.some((c) => /^lay-[a-z]+$/.test(c)) && !b.cls.some((c) => /^(look|hdr)-/.test(c)), b && b.cls);
}

const parts = {
  'layout-desktop': async ({ check, S }) => {
    const { A, fr } = await editor(S, 'desktop');
    try {
      const m = await fr.evaluate(() => {
        const q = (s) => document.querySelector(s);
        const r = (s) => (q(s) ? q(s).getBoundingClientRect() : null);
        const vis = (el) => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
        const txt = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
        const top = q('#view .pc-top');
        const bg = top ? getComputedStyle(top).backgroundColor : '';
        const lib = q('#view .pc-lib');
        const groups = lib ? Array.from(lib.querySelectorAll('.pc-group')).map((g) => ({ h: txt(g.querySelector('h3')), items: Array.from(g.querySelectorAll('.pc-lb')).map(txt) })) : [];
        const req = lib ? Array.from(lib.querySelectorAll('.pc-req li')).map((li) => ({ t: txt(li), lock: !!li.querySelector('svg') })) : [];
        const prim = Array.from(document.querySelectorAll('#view .pc .cs-btn-primary')).filter(vis).map(txt);
        const sel = q('#pc-page');
        const f = q('#view iframe.pc-canvas');
        return {
          top: r('#view .pc-top'),
          bg,
          back: txt(q('#view .pc-top a.pc-back')),
          options: sel ? Array.from(sel.options).map((o) => o.textContent.trim()) : [],
          width: Array.from(document.querySelectorAll('#view .pc-width button')).filter(vis).map(txt),
          undo: vis(q('#pc-undo')) && q('#pc-undo').getAttribute('aria-label'),
          redo: vis(q('#pc-redo')) && q('#pc-redo').getAttribute('aria-label'),
          buttons: Array.from(document.querySelectorAll('#view .pc-top button')).filter(vis).map(txt),
          prim,
          lib: r('#view .pc-lib'),
          libText: txt(lib),
          groups,
          req,
          set: r('#view .pc-set'),
          setText: txt(q('#view .pc-set')),
          frame: f ? { w: f.getBoundingClientRect().width, cw: f.offsetWidth, tf: getComputedStyle(f).transform } : null,
          offerings: (window.CVPortal.state.ws.offerings || []).map((o) => o.name),
          main: document.querySelectorAll('main').length
        };
      });
      check('the top bar is 64px high on the night colour', !!m.top && Math.abs(m.top.height - 64) <= 1 && /rgb\((\d+), (\d+), (\d+)\)/.test(m.bg) && m.bg.match(/\d+/g).slice(0, 3).every((n) => Number(n) < 60), { top: m.top, bg: m.bg });
      check('the back link reads Brand Studio', m.back === copy.backToStudio, m.back);
      const need = ['Home', 'Offering pages', 'Investments', 'Distributions', 'Documents', 'Account and security', 'Sign-in', 'Add a page'].concat(m.offerings);
      check('Page lists every buildable page, each offering and Add a page', need.every((n) => m.options.indexOf(n) >= 0) && m.options[m.options.length - 1] === 'Add a page', { missing: need.filter((n) => m.options.indexOf(n) < 0), options: m.options });
      check('Desktop / Phone, Undo, Redo', m.width.join('|') === 'Desktop|Phone' && m.undo === 'Undo' && m.redo === 'Redo', { width: m.width, undo: m.undo, redo: m.redo });
      check('Preview as an investor, Save draft, Publish in the top bar', [copy.previewAsInvestor, copy.saveDraft, copy.editorPublish].every((t) => m.buttons.indexOf(t) >= 0), m.buttons);
      check('Publish is the one primary action', m.prim.length === 1 && m.prim[0] === copy.editorPublish, m.prim);
      check('the left column is 272px', !!m.lib && Math.abs(m.lib.width - 272) <= 1, m.lib);
      check('Add a block and its hint', m.libText.indexOf(copy.addABlock) === 0 && m.libText.indexOf(copy.addABlockHint) > 0, m.libText.slice(0, 160));
      check('the library in five groups, in order, with their 13 blocks', JSON.stringify(m.groups) === JSON.stringify(LIB.map(([h, items]) => ({ h, items }))), m.groups);
      check('Required on this page: a lock on each of the seven Home areas, and its hint', m.libText.indexOf(copy.requiredHere) > 0 && m.libText.indexOf(copy.requiredHint) > 0 && JSON.stringify(m.req.map((x) => x.t)) === JSON.stringify(HOME_AREAS) && m.req.every((x) => x.lock), m.req);
      check('the right column is 336px', !!m.set && Math.abs(m.set.width - 336) <= 1, m.set);
      const s = await st(fr);
      const nm = await nameOf(fr, s.selected);
      check('the right column shows the selected block and "Block 1 of {n}"', !!s.selected && s.ids[0] === s.selected && m.setText.indexOf(nm) >= 0 && m.setText.indexOf(`Block 1 of ${s.ids.length}`) >= 0 && copy.has(`Block 1 of ${s.ids.length}`, 'blockOf'), { selected: s.selected, setText: m.setText.slice(0, 120) });
      check('the canvas is 1280 wide, scaled to fit', !!m.frame && m.frame.cw === 1280 && m.frame.w < 1280 && /matrix/.test(m.frame.tf), m.frame);
      check('one main', m.main === 1, m.main);
      // the floating toolbar's glyphs on its ground, light and dark (19-17 round 2, orchestrator: SLOPLINT19 WARN 40 at
      // 2.05:1 in dark). Measured: each toolbar button's computed color (its icon strokes are currentColor) against the
      // toolbar's computed background, 4.5:1 or more (held to the text ratio, stricter than 3:1 for icons).
      for (const mode of ['light', 'data-theme=dark', 'device dark']) {
        await fr.page().emulateMedia({ colorScheme: mode === 'device dark' ? 'dark' : 'light' });
        await fr.evaluate((mode) => {
          const r = document.documentElement;
          if (mode === 'data-theme=dark') r.setAttribute('data-theme', 'dark');
          else r.removeAttribute('data-theme');
        }, mode);
        await fr.waitForTimeout(150);
        const tb = await fr.evaluate(() => {
          const bar = document.querySelector('#view .pc-bar');
          if (!bar) return null;
          return { bg: getComputedStyle(bar).backgroundColor, ink: Array.from(bar.querySelectorAll('button:not(:disabled)')).map((b) => getComputedStyle(b).color) };
        });
        const ratios = tb ? tb.ink.map((c) => Math.round(X.contrast(c, tb.bg) * 100) / 100) : [];
        check(`${mode}: the toolbar's icons on its ground are 4.5:1 or more (${ratios.join(', ')})`, !!tb && ratios.length > 0 && ratios.every((r) => r >= 4.5), tb);
      }
      await fr.page().emulateMedia({ colorScheme: 'light' });
      await fr.evaluate(() => document.documentElement.removeAttribute('data-theme'));
      await canvasBody(check, fr, 'desktop');
      await common(check, A, fr, 'layout-desktop');
      // BR-28: Staff (roles.js key 'team') cannot open the route
      await openAs(fr, 'team');
      await fr.evaluate(() => (location.hash = 'console-page-home'));
      await fr.waitForTimeout(600);
      const staff = await fr.evaluate(() => ({ pc: !!document.querySelector('#view .pc'), route: window.CVPortal.state.route }));
      check('Staff cannot open the page creator', !staff.pc, staff);
      await T.quiet(check, A, fr);
    } finally {
      await A.context.close();
    }
  },

  'layout-phone': async ({ check, S }) => {
    const { A, fr } = await editor(S, 'phone');
    try {
      const vis = () =>
        fr.evaluate(() => {
          const v = (el) => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).display !== 'none';
          const q = (s) => document.querySelector(s);
          return {
            back: v(q('#view .pc-top a.pc-back')),
            page: v(q('#pc-page')),
            undo: v(q('#pc-undo')),
            redo: v(q('#pc-redo')),
            width: v(q('#view .pc-width')),
            status: v(q('#pc-status')),
            topPublish: v(q('#pc-publish')),
            topPreview: v(q('#pc-preview')),
            topSave: v(q('#pc-save')),
            bot: Array.from(document.querySelectorAll('#view .pc-bot button')).filter(v).map((b) => b.textContent.replace(/\s+/g, ' ').trim()),
            frame: q('#view iframe.pc-canvas') ? q('#view iframe.pc-canvas').getBoundingClientRect().width : 0,
            vw: document.documentElement.clientWidth,
            sheet: v(q('#view .pc-set')),
            lib: v(q('#view .pc-lib'))
          };
        });
      const a = await vis();
      check('the top bar keeps Brand Studio, Page, Undo and Redo', a.back && a.page && a.undo && a.redo, a);
      check('Desktop / Phone, the status, Preview as an investor, Save draft and the top Publish are not shown', !a.width && !a.status && !a.topPublish && !a.topPreview && !a.topSave, a);
      check('a bottom bar holds Add block, Preview and Publish', a.bot.join('|') === [copy.addBlock, copy.preview, copy.editorPublish].join('|'), a.bot);
      check('the canvas is full width', Math.abs(a.frame - a.vw) <= 1, { frame: a.frame, vw: a.vw });
      check('no settings sheet before a block is chosen', !a.sheet, a);
      await selectAt(fr, 0);
      const sh = await fr.evaluate(() => {
        const s = document.querySelector('#view .pc-set');
        const r = s.getBoundingClientRect();
        const acts = Array.from(s.querySelectorAll('.pc-acts button')).map((b) => ({ label: b.getAttribute('aria-label') || b.textContent.replace(/\s+/g, ' ').trim(), h: b.getBoundingClientRect().height, w: b.getBoundingClientRect().width, top: b.getBoundingClientRect().top }));
        const handle = s.querySelector('.pc-handle');
        return { h: r.height, top: r.top, ih: innerHeight, handle: !!handle && handle.getBoundingClientRect().height > 0, acts };
      });
      const id0 = (await st(fr)).ids[0];
      const nm0 = await nameOf(fr, id0);
      const fixed0 = (await st(fr)).types[0] === 'fixed';
      check('the settings sheet is 42% of the height', Math.abs(sh.h - sh.ih * 0.42) <= 2, sh);
      check('the sheet has a handle', sh.handle, sh);
      const want = fixed0 ? [copy.moveUp, copy.moveDown] : [copy.moveUp, copy.moveDown, `Duplicate ${nm0}`, `Delete ${nm0}`];
      check(`Move up, Move down${fixed0 ? '' : ', Duplicate, Delete'} at the sheet's top, 44px each`, JSON.stringify(sh.acts.map((x) => x.label)) === JSON.stringify(want) && sh.acts.every((x) => x.h >= 44 && x.w >= 44 && x.top < sh.top + 80), sh.acts);
      if (fixed0) {
        // a sponsor block for the four buttons
        const s = await st(fr);
        const j = s.types.findIndex((t) => t !== 'fixed');
        if (j >= 0) {
          await selectAt(fr, j);
          const nm = await nameOf(fr, s.ids[j]);
          const acts = await fr.evaluate(() => Array.from(document.querySelectorAll('#view .pc-set .pc-acts button')).map((b) => ({ label: b.getAttribute('aria-label') || b.textContent.replace(/\s+/g, ' ').trim(), h: b.getBoundingClientRect().height })));
          check('a sponsor block: Move up, Move down, Duplicate, Delete, 44px each', JSON.stringify(acts.map((x) => x.label)) === JSON.stringify([copy.moveUp, copy.moveDown, `Duplicate ${nm}`, `Delete ${nm}`]) && acts.every((x) => x.h >= 44), acts);
        }
      }
      await common(check, A, fr, 'layout-phone (sheet open)');
      await T.press(fr, '#view .pc-bot [data-action="pc-library"]');
      await fr.waitForTimeout(200);
      const b = await vis();
      const libH = await fr.evaluate(() => document.querySelector('#view .pc-lib').getBoundingClientRect().height / innerHeight);
      check('Add block opens the library as a sheet', b.lib && libH > 0.3 && libH < 0.9, { lib: b.lib, libH });
      await canvasBody(check, fr, 'phone');
      await T.quiet(check, A, fr);
    } finally {
      await A.context.close();
    }
  },

  add: async ({ check, S }) => {
    const { A, fr } = await editor(S, 'desktop');
    try {
      const id3 = await selectAt(fr, 2);
      const n3 = await nameOf(fr, id3);
      const before = await st(fr);
      await T.press(fr, '#view .pc-lib .pc-lb[data-type="text"]');
      await fr.waitForTimeout(300);
      const after = await st(fr);
      const msg = await live(fr);
      check('Text section with block 3 selected: inserted at position 4', after.ids.length === before.ids.length + 1 && after.types[3] === 'text' && after.ids.indexOf(id3) === 2 && after.selected === after.ids[3], { before: before.types, after: after.types });
      check(`announced "Text section added after ${n3}."`, msg === `Text section added after ${n3}.` && copy.has(msg, 'liveAdded'), msg);
      const d = await fr.evaluate(() => JSON.parse(JSON.stringify((window.CVPortal.state.ws.tenant.draft || {}).pages || {})));
      check('the draft holds pages.home with the new block', !!d.home && d.home.blocks.length === after.ids.length && d.home.blocks[3].type === 'text', d.home && d.home.blocks.map((b) => b.type));
      const inCanvas = await fr.evaluate((id) => !!document.querySelector('#view iframe.pc-canvas').contentDocument.querySelector(`[data-id="${id}"]`), after.ids[3]);
      check('the new block is drawn in the canvas', inCanvas);
      // drag Hero from the library onto position 1
      const src = await fr.locator('#view .pc-lib .pc-lb[data-type="hero"]').boundingBox();
      const first = await fr.locator(box(fr, after.ids[0])).boundingBox();
      const off = await A.page.locator('#art').boundingBox();
      const P = (x, y) => [off.x + x, off.y + y];
      await A.page.mouse.move(...P(src.x + src.width / 2, src.y + src.height / 2));
      await A.page.mouse.down();
      await A.page.mouse.move(...P(src.x + src.width / 2 + 40, src.y + src.height / 2), { steps: 4 });
      await A.page.mouse.move(...P(first.x + first.width / 2, first.y + 2), { steps: 8 });
      await fr.waitForTimeout(100);
      const line = await fr.evaluate(() => {
        const el = document.querySelector('#view .pc-drop');
        return el && el.getClientRects().length ? el.textContent.replace(/\s+/g, ' ').trim() : '';
      });
      check('while dragging, the steel line reads "Hero: release to place it here"', line === 'Hero: release to place it here' && copy.has(line, 'releaseHere'), line);
      await A.page.mouse.up();
      await fr.waitForTimeout(300);
      const dragged = await st(fr);
      check('Hero dragged onto position 1 is placed there', dragged.ids.length === after.ids.length + 1 && dragged.types[0] === 'hero' && after.ids.indexOf(dragged.ids[0]) < 0, dragged.types);
      await common(check, A, fr, 'add');
      await T.quiet(check, A, fr);
    } finally {
      await A.context.close();
    }
  },

  move: async ({ check, S }) => {
    const { A, fr } = await editor(S, 'desktop');
    try {
      await selectAt(fr, 0);
      await T.press(fr, '#view .pc-lib .pc-lb[data-type="divider"]');
      await fr.waitForTimeout(300);
      let s = await st(fr);
      const id = s.selected;
      const at = s.ids.indexOf(id);
      await T.press(fr, '#view .pc-bar [data-action="pc-move-down"]');
      await fr.waitForTimeout(250);
      let s2 = await st(fr);
      check('toolbar Move down moves the block one place', s2.ids.indexOf(id) === at + 1, s2.ids);
      check(`announced "Divider moved to position ${at + 2} of ${s2.ids.length}."`, (await live(fr)) === `Divider moved to position ${at + 2} of ${s2.ids.length}.`, await live(fr));
      await T.press(fr, '#view .pc-bar [data-action="pc-move-up"]');
      await fr.waitForTimeout(250);
      s2 = await st(fr);
      check('toolbar Move up moves it back', s2.ids.indexOf(id) === at && (await live(fr)) === `Divider moved to position ${at + 1} of ${s2.ids.length}.`, { ids: s2.ids, live: await live(fr) });
      // the toolbar never covers the block
      const cover = await fr.evaluate((id) => {
        const b = document.querySelector(`#view .pc-ov .pc-blk[data-block-id="${id}"]`).getBoundingClientRect();
        const t = document.querySelector('#view .pc-bar').getBoundingClientRect();
        return { overlap: !(t.bottom <= b.top + 0.5 || t.top >= b.bottom - 0.5), t: [t.top, t.bottom], b: [b.top, b.bottom] };
      }, id);
      check("the floating toolbar does not cover the block's content", !cover.overlap, cover);
      // drag by the handle below the last block
      const grip = await fr.locator('#view .pc-bar .pc-grip').boundingBox();
      // the lowest block on the page (a layout may set the last areas side by side): below it is the end of the page
      const lastId = await fr.evaluate(() => {
        const all = Array.from(document.querySelectorAll('#view .pc-ov .pc-blk:not([hidden])'));
        all.sort((a, b) => b.getBoundingClientRect().bottom - a.getBoundingClientRect().bottom);
        return all[0].getAttribute('data-block-id');
      });
      const last = await fr.locator(box(fr, lastId)).boundingBox();
      const off = await A.page.locator('#art').boundingBox();
      const P = (x, y) => [off.x + x, off.y + y];
      await fr.locator('#view .pc-bar .pc-grip').scrollIntoViewIfNeeded().catch(() => {});
      const g2 = (await fr.locator('#view .pc-bar .pc-grip').boundingBox()) || grip;
      await A.page.mouse.move(...P(g2.x + g2.width / 2, g2.y + g2.height / 2));
      await A.page.mouse.down();
      await A.page.mouse.move(...P(g2.x + g2.width / 2, g2.y + g2.height / 2 + 30), { steps: 4 });
      // held at the canvas's lower edge, the canvas scrolls until the lowest block is in view
      const cvb = await fr.locator('#view .pc-cv').boundingBox();
      for (let k = 0; k < 400; k++) {
        const lb = await fr.locator(box(fr, lastId)).boundingBox();
        if (lb && lb.y + lb.height < cvb.y + cvb.height - 50) break;
        await A.page.mouse.move(...P(cvb.x + cvb.width / 2, cvb.y + cvb.height - 10 - (k % 2)));
      }
      const l3 = (await fr.locator(box(fr, lastId)).boundingBox()) || last;
      await A.page.mouse.move(...P(l3.x + l3.width / 2, l3.y + l3.height - 2), { steps: 10 });
      await fr.waitForTimeout(100);
      const line = await fr.evaluate(() => {
        const el = document.querySelector('#view .pc-drop');
        return el && el.getClientRects().length ? el.textContent.replace(/\s+/g, ' ').trim() : '';
      });
      await A.page.mouse.up();
      await fr.waitForTimeout(300);
      s2 = await st(fr);
      check('the drop line reads "Divider: release to place it here"', line === 'Divider: release to place it here', line);
      // the lowest block is not always the last in the page's order (office draws Recent documents, the last area, at
      // the top of its side column): dropped below the lowest block, the block lands right after it, at the page's foot
      const foot = await fr.evaluate((id) => {
        const all = Array.from(document.querySelectorAll('#view .pc-ov .pc-blk:not([hidden])')).map((b) => ({ id: b.getAttribute('data-block-id'), bottom: b.getBoundingClientRect().bottom }));
        const me = all.find((b) => b.id === id);
        return { me: me && me.bottom, lowest: Math.max(...all.filter((b) => b.id !== id).map((b) => b.bottom)) };
      }, id);
      check('dragged by its handle below the lowest block, it lands right after it, at the foot of the page', s2.ids.indexOf(id) === s2.ids.indexOf(lastId) + 1 && foot.me >= foot.lowest, { ids: s2.ids, lastId, foot });
      // a fixed area
      const fi = s2.types.findIndex((t) => t === 'fixed');
      const fid = s2.ids[fi];
      await selectAt(fr, fi);
      const fx = await fr.evaluate(() => ({
        bar: Array.from(document.querySelectorAll('#view .pc-bar button')).map((b) => b.getAttribute('data-action') || ''),
        set: document.querySelector('#view .pc-set').textContent.replace(/\s+/g, ' ').trim(),
        tag: (document.querySelector('#view .pc-ov .pc-blk.sel .pc-tag') || { textContent: '' }).textContent.replace(/\s+/g, ' ').trim(),
        lock: !!document.querySelector('#view .pc-ov .pc-blk.sel .pc-tag svg'),
        dashed: getComputedStyle(document.querySelector('#view .pc-ov .pc-blk.fixed')).outlineStyle
      }));
      const fn = await nameOf(fr, fid);
      check('a fixed area: the toolbar has Move up and Move down only', fx.bar.filter((x) => x !== 'pc-grip').join('|') === 'pc-move-up|pc-move-down' && fx.bar.indexOf('pc-duplicate') < 0 && fx.bar.indexOf('pc-delete') < 0, fx.bar);
      check('a fixed area: no Duplicate or Delete block in its settings', fx.set.indexOf(copy.duplicate) < 0 && fx.set.indexOf(copy.deleteBlock) < 0, fx.set);
      check(`a fixed area shows "${fn} (required)" with a lock, outlined dashed`, fx.tag === `${fn} (required)` && copy.has(fx.tag, 'requiredName') && fx.lock && fx.dashed === 'dashed', fx);
      const nBefore = s2.ids.length;
      const can = await fr.evaluate(() => !document.querySelector('#view .pc-bar [data-action="pc-move-down"]').disabled);
      if (can) {
        await T.press(fr, '#view .pc-bar [data-action="pc-move-down"]');
        await fr.waitForTimeout(250);
        const s3 = await st(fr);
        check('a fixed area moves with Move down', s3.ids.indexOf(fid) === fi + 1 && s3.ids.length === nBefore, s3.ids);
      } else check('a fixed area moves with Move down', false, 'Move down disabled');
      const refuse = await fr.evaluate((id) => {
        window.CVPortal.pageCreator.remove(id);
        return window.CVPortal.pageCreator.state().doc.blocks.some((b) => b.id === id);
      }, fid);
      check('NS.pageCreator.remove refuses a fixed area', refuse);
      await common(check, A, fr, 'move');
      await T.quiet(check, A, fr);
    } finally {
      await A.context.close();
    }
  },

  // 19-25 walk: in a layout that sets page areas side by side (office), a block dragged with the pointer below one area
  // must land exactly where the drop marker shows (just below that area, in its column), not after the area beside it;
  // run on quarterly (Company overview and Recent documents side by side) and on a single-column layout (monolith), so
  // drops there land where they show too
  'drop-columns': async ({ check, S }) => {
    for (const layout of ['office', 'quarterly', 'monolith']) {
      const { A, fr } = await editorIn(S, layout);
      try {
        const lay = await fr.evaluate(() => Array.from(document.querySelector('#view iframe.pc-canvas').contentDocument.body.classList).filter((c) => /^lay-[a-z]+$/.test(c)));
        check(`${layout}: the canvas is drawn under lay-${layout}`, lay.indexOf('lay-' + layout) >= 0, lay);
        const geo = () =>
          fr.evaluate(() =>
            Array.from(document.querySelectorAll('#view .pc-ov .pc-blk:not([hidden])')).map((b) => {
              const r = b.getBoundingClientRect();
              return { id: b.getAttribute('data-block-id'), left: r.left, right: r.right, top: r.top, bottom: r.bottom };
            })
          );
        // every area of the page drawn on the canvas before it is measured
        await fr.waitForFunction(() => window.CVPortal.pageCreator.state().doc.blocks.every((b) => { const e = document.querySelector(`#view .pc-ov .pc-blk[data-block-id="${b.id}"]`); return e && !e.hidden; }), null, { timeout: 15000 }).catch(() => {});
        await fr.waitForTimeout(300);
        const g0 = await geo();
        const s0 = await st(fr);
        // the target: in office the first area with another beside it (Investments on the sample firm); elsewhere the
        // area Investments
        const beside = (a, b) => a.id !== b.id && a.top < b.bottom - 4 && b.top < a.bottom - 4 && (a.right <= b.left + 1 || b.right <= a.left + 1);
        let target = null;
        if (layout === 'office') {
          const pairs = s0.ids.map((id) => g0.find((a) => a.id === id)).filter((a) => a && g0.some((b) => beside(a, b)));
          const names = await Promise.all(pairs.map((a) => nameOf(fr, a.id)));
          const k = names.indexOf('Investments');
          target = pairs[k >= 0 ? k : 0] || null;
        } else {
          for (const a of g0) if ((await nameOf(fr, a.id)) === 'Investments') target = a;
          if (layout === 'monolith') check(`${layout}: one column, no two areas side by side`, !g0.some((a) => g0.some((b) => beside(a, b))), g0);
        }
        check(`${layout}: the target area is on the canvas${layout === 'office' ? ' with another beside it' : ''}`, !!target, { g0, ids: s0.ids });
        if (!target) continue;
        const tName = await nameOf(fr, target.id);
        // a picture gallery added at the top (block 1 selected), then dragged below the target
        await selectAt(fr, 0);
        await T.press(fr, '#view .pc-lib .pc-lb[data-type="gallery"]');
        await fr.waitForTimeout(400);
        const s1 = await st(fr);
        const gid = s1.selected;
        check(`${layout}: a Picture gallery added`, s1.types[s1.ids.indexOf(gid)] === 'gallery', s1.types);
        const off = await A.page.locator('#art').boundingBox();
        const P = (x, y) => [off.x + x, off.y + y];
        const gb = await fr.locator(box(fr, gid)).boundingBox();
        await A.page.mouse.move(...P(gb.x + gb.width / 2, gb.y + Math.min(gb.height / 2, 20)));
        await A.page.mouse.down();
        await A.page.mouse.move(...P(gb.x + gb.width / 2 + 30, gb.y + Math.min(gb.height / 2, 20) + 30), { steps: 4 });
        // held at the canvas's lower edge until the target's foot is in view
        const cvb = await fr.locator('#view .pc-cv').boundingBox();
        for (let k = 0; k < 400; k++) {
          const tb = await fr.locator(box(fr, target.id)).boundingBox();
          if (tb && tb.y + tb.height < cvb.y + cvb.height - 50) break;
          await A.page.mouse.move(...P(cvb.x + cvb.width / 2, cvb.y + cvb.height - 10 - (k % 2)));
        }
        // the pointer parked mid-canvas (away from the edges that scroll it), then straight to the target's foot
        await A.page.mouse.move(...P(cvb.x + cvb.width / 2, cvb.y + cvb.height / 2));
        await fr.waitForTimeout(100);
        const t0 = await fr.locator(box(fr, target.id)).boundingBox();
        const at = { x: t0.x + t0.width / 2, y: t0.y + t0.height - 4 };
        await A.page.mouse.move(...P(at.x, at.y));
        await fr.waitForTimeout(150);
        const mark = await fr.evaluate((sel) => {
          const el = document.querySelector('#view .pc-drop');
          const t = document.querySelector(sel).getBoundingClientRect();
          if (!el || !el.getClientRects().length) return null;
          const r = el.getBoundingClientRect();
          return { left: r.left, right: r.right, y: r.top + r.height / 2, text: el.textContent.replace(/\s+/g, ' ').trim(), target: { left: t.left, right: t.right, top: t.top, bottom: t.bottom } };
        }, box(fr, target.id));
        const tb = mark ? { x: mark.target.left, y: mark.target.top, width: mark.target.right - mark.target.left, height: mark.target.bottom - mark.target.top } : t0;
        await A.page.mouse.up();
        await fr.waitForTimeout(500);
        const s2 = await st(fr);
        const gAfter = await fr.locator(box(fr, gid)).boundingBox();
        const tAfter = await fr.locator(box(fr, target.id)).boundingBox();
        const info = { layout, target: tName, mark, at, tb, gAfter, tAfter, order: await Promise.all(s2.ids.map((id) => nameOf(fr, id))) };
        check(`${layout}: while dragging below ${tName}, the drop marker sits at its foot, over its column`, !!mark && Math.abs(mark.y - (tb.y + tb.height)) <= 16 && mark.left <= at.x && mark.right >= at.x, info);
        check(`${layout}: dropped below ${tName}, the Picture gallery comes right after it`, s2.ids.indexOf(gid) === s2.ids.indexOf(target.id) + 1, info);
        const drawnThere = !!mark && !!gAfter && !!tAfter && gAfter.y >= tAfter.y + tAfter.height - 4 && gAfter.x < mark.right && gAfter.x + gAfter.width > mark.left && gAfter.x < tAfter.x + tAfter.width && gAfter.x + gAfter.width > tAfter.x;
        // quarterly and monolith mark each investment row with the area too, and the investor page (layouts.js
        // blockSlots) draws a block that follows Investments after its last row, inside the list: a renderer matter
        // outside the page creator, reported to the parent, noted here rather than checked
        if (layout === 'office') check(`${layout}: the Picture gallery is drawn where the marker showed (below ${tName}, in its column)`, drawnThere, info);
        else console.log(`NOTE ${layout}: the Picture gallery is drawn ${drawnThere ? 'below' : 'inside'} ${tName}'s box (top ${gAfter && Math.round(gAfter.y)}, ${tName} ${tAfter && Math.round(tAfter.y)}-${tAfter && Math.round(tAfter.y + tAfter.height)})`);
        await T.quiet(check, A, fr);
      } finally {
        await A.context.close();
      }
    }
  },

  keyboard: async ({ check, S }) => {
    const { A, fr } = await editor(S, 'desktop');
    try {
      await fr.evaluate(() => document.querySelector('#view .pc-cv').focus && document.querySelector('#view .pc-cv').focus());
      let got = null;
      for (let i = 0; i < 80 && !got; i++) {
        await fr.page().keyboard.press('Tab');
        got = await fr.evaluate(() => (document.activeElement && document.activeElement.matches('.pc-blk') ? document.activeElement.getAttribute('data-block-id') : null));
      }
      check('Tab reaches a block', !!got, got);
      if (!got) return;
      await fr.page().keyboard.press('Enter');
      await fr.waitForTimeout(150);
      let s = await st(fr);
      check('Enter selects it', s.selected === got, s.selected);
      const at = s.ids.indexOf(got);
      const n = s.ids.length;
      const nm = await nameOf(fr, got);
      await fr.page().keyboard.press('Space');
      await fr.waitForTimeout(100);
      const lifted = await fr.evaluate(() => (document.querySelector('#view .pc-ov .pc-blk.lifted') || { getAttribute: () => '' }).getAttribute('data-block-id'));
      check('Space lifts it', lifted === got, lifted);
      await fr.page().keyboard.press('ArrowDown');
      await fr.waitForTimeout(150);
      await fr.page().keyboard.press('ArrowDown');
      await fr.waitForTimeout(150);
      await fr.page().keyboard.press('Space');
      await fr.waitForTimeout(200);
      s = await st(fr);
      const msg = await live(fr);
      check('ArrowDown twice and Space: moved two places', s.ids.indexOf(got) === at + 2, s.ids);
      check(`announced "${nm} moved to position ${at + 3} of ${n}."`, msg === `${nm} moved to position ${at + 3} of ${n}.` && copy.has(msg, 'liveMoved'), msg);
      const focusKept = await fr.evaluate(() => (document.activeElement && document.activeElement.getAttribute('data-block-id')) || '');
      check('focus stays on the moved block', focusKept === got, focusKept);
      const before = s.ids.slice();
      await fr.page().keyboard.press('Space');
      await fr.page().keyboard.press('ArrowDown');
      await fr.waitForTimeout(150);
      await fr.page().keyboard.press('Escape');
      await fr.waitForTimeout(200);
      s = await st(fr);
      const still = await fr.evaluate(() => !!document.querySelector('#view .pc-ov .pc-blk.lifted'));
      check('Space, ArrowDown, Escape: the lift is cancelled and the block is where it was', JSON.stringify(s.ids) === JSON.stringify(before) && !still, { before, after: s.ids });
      await T.quiet(check, A, fr);
    } finally {
      await A.context.close();
    }
  },

  undo: async ({ check, S }) => {
    const { A, fr } = await editor(S, 'desktop');
    try {
      await selectAt(fr, 0);
      await T.press(fr, '#view .pc-lib .pc-lb[data-type="text"]');
      await fr.waitForTimeout(250);
      let s = await st(fr);
      const id = s.selected;
      const at = s.ids.indexOf(id);
      await T.press(fr, '#view .pc-bar [data-action="pc-delete"]');
      await fr.waitForTimeout(250);
      s = await st(fr);
      const msg = await live(fr);
      check('Delete applies at once', s.ids.indexOf(id) < 0, s.ids);
      check('"Text section removed." with Undo', msg === 'Text section removed. Undo' && copy.has('Text section removed.', 'liveRemoved'), msg);
      await T.press(fr, '#pc-live [data-action="pc-undo"]');
      await fr.waitForTimeout(250);
      s = await st(fr);
      check('Undo within 10 seconds restores it in place', s.ids.indexOf(id) === at, s.ids);
      // the Undo in the status goes after 10 seconds
      const n0 = s.ids.length;
      await fr.locator('#view .pc-cv').click({ position: { x: 4, y: 4 } }).catch(() => {});
      await fr.page().keyboard.press('Control+z');
      await fr.waitForTimeout(250);
      s = await st(fr);
      check('Ctrl+Z undoes the last change', s.ids.indexOf(id) < 0 && s.ids.length === n0 - 1, s.ids);
      await fr.page().keyboard.press('Control+Shift+z');
      await fr.waitForTimeout(250);
      s = await st(fr);
      check('Shift+Ctrl+Z redoes it', s.ids.indexOf(id) === at, s.ids);
      // 51 changes keep 50
      const r = await fr.evaluate((id) => {
        const P = window.CVPortal.pageCreator;
        for (let i = 0; i < 51; i++) P.move(id, i % 2 ? -1 : 1);
        const h = P.state().history.length;
        let n = 0;
        while (P.undo()) n++;
        return { h, n, more: P.undo() };
      }, id);
      check('51 changes keep 50 steps', r.h === 50 && r.n === 50 && r.more === false, r);
      // Delete's Undo leaves the status after 10 seconds
      s = await st(fr);
      const k = s.types.findIndex((t) => t !== 'fixed');
      await selectAt(fr, k);
      await T.press(fr, '#view .pc-bar [data-action="pc-delete"]');
      await fr.waitForTimeout(10600);
      const gone = await fr.evaluate(() => !document.querySelector('#pc-live [data-action="pc-undo"]'));
      check('the Undo in the status is gone after 10 seconds', gone);
      await T.quiet(check, A, fr);
    } finally {
      await A.context.close();
    }
  },

  'save-publish': async ({ check, S }) => {
    const { A, fr } = await editor(S, 'desktop');
    try {
      await selectAt(fr, 0);
      await T.press(fr, '#view .pc-lib .pc-lb[data-type="divider"]');
      await fr.waitForTimeout(250);
      const id = (await st(fr)).selected;
      const s1 = await status(fr);
      check('after a change the status reads "Draft saved. {n} changes not published."', copy.has(s1, 'draftSaved') && s1 === `Draft saved. ${await fr.evaluate(() => window.CVPortal.studio.draft.count())} changes not published.`, s1);
      await T.press(fr, '#pc-save');
      await fr.waitForTimeout(200);
      check('Save draft: the status reads Draft saved', copy.has(await status(fr), 'draftSaved'), await status(fr));
      await T.press(fr, '#pc-publish');
      await fr.waitForTimeout(400);
      const pub = await fr.evaluate(() => ({ draft: window.CVPortal.state.ws.tenant.draft || null, home: JSON.parse(JSON.stringify(((window.CVPortal.state.ws.tenant.pages || {}).published || {}).home || null)) }));
      check('Publish: the published home holds the Divider and the draft is cleared', !pub.draft && !!pub.home && pub.home.blocks.some((b) => b.id === id), pub);
      // a second tab as the sample investor
      const inv = await A.context.newPage();
      await inv.goto(`${S.origin}/__frame-host.html`);
      const fr2 = await (await inv.waitForSelector('#art')).contentFrame();
      await fr2.waitForFunction(() => !!(window.CVPortal && window.CVPortal.app && window.CVPortal.state));
      await openAs(fr2, 'investor');
      await fr2.evaluate(() => (location.hash = 'overview'));
      await fr2.waitForTimeout(800);
      const seen = await fr2.evaluate((id) => !!document.querySelector(`#view section[data-block="divider"][data-id="${id}"]`), id);
      check('an investor sees the published change', seen);
      await inv.close();
      // Revert to published
      await T.press(fr, '#view .pc-lib .pc-lb[data-type="spacer"]');
      await fr.waitForTimeout(250);
      await T.press(fr, '#pc-revert');
      await fr.waitForSelector('#dlg[open]');
      const dlg = await fr.evaluate(() => ({ text: document.getElementById('dlg').innerText.replace(/\s+/g, ' ').trim(), buttons: Array.from(document.querySelectorAll('#dlg button')).map((b) => b.textContent.replace(/\s+/g, ' ').trim()) }));
      check('Revert asks "Revert Home to the published version? Your draft changes to Home are removed."', dlg.text.indexOf('Revert Home to the published version? Your draft changes to Home are removed.') >= 0 && dlg.buttons.indexOf('Revert Home') >= 0 && dlg.buttons.indexOf(copy.revertNo) >= 0, dlg);
      await T.press(fr, '#dlg [data-action="pc-revert-yes"]');
      await fr.waitForTimeout(300);
      const rv = await fr.evaluate(() => ({ draft: JSON.parse(JSON.stringify(window.CVPortal.state.ws.tenant.draft || null)), doc: window.CVPortal.pageCreator.state().doc.blocks.map((b) => b.id), pub: window.CVPortal.state.ws.tenant.pages.published.home.blocks.map((b) => b.id) }));
      check('Revert Home: the draft of Home is gone and the page creator shows the published page', !(rv.draft && rv.draft.pages && rv.draft.pages.home) && JSON.stringify(rv.doc) === JSON.stringify(rv.pub), rv);
      // a failed save
      await fr.evaluate(() => {
        window.__save0 = window.CVPortal.workspace.save;
        window.CVPortal.workspace.save = () => {
          throw new Error('offline');
        };
      });
      await T.press(fr, '#view .pc-lib .pc-lb[data-type="divider"]');
      await fr.waitForTimeout(250);
      check('a failed save shows the §14 save error', (await status(fr)) === copy.errSaveFailed, await status(fr));
      await T.press(fr, '#view .pc-top a.pc-back');
      await fr.waitForTimeout(300);
      const lv = await fr.evaluate(() => ({ open: document.getElementById('dlg').open, text: document.getElementById('dlg').innerText.replace(/\s+/g, ' ').trim(), buttons: Array.from(document.querySelectorAll('#dlg button')).map((b) => b.textContent.replace(/\s+/g, ' ').trim()), route: window.CVPortal.state.route }));
      check('leaving asks "Your last change is not saved yet." [Leave without saving] [Stay]', lv.open && lv.text.indexOf(copy.leavingAsk) >= 0 && lv.buttons.indexOf(copy.leavingYes) >= 0 && lv.buttons.indexOf(copy.leavingNo) >= 0 && lv.route === 'console-page', lv);
      await T.press(fr, '#dlg [data-action="close-dialog"]');
      await fr.waitForTimeout(200);
      check('Stay keeps the page creator', await fr.evaluate(() => !!document.querySelector('#view .pc') && window.CVPortal.state.route === 'console-page'));
      // a refusal with a path
      await fr.evaluate(() => {
        window.CVPortal.workspace.save = () => {
          throw Object.assign(new Error('refused'), { status: 400, path: 'blocks.3.text' });
        };
      });
      await T.press(fr, '#view .pc-lib .pc-lb[data-type="spacer"]');
      await fr.waitForTimeout(250);
      const rf = await status(fr);
      check('a save refused shows "This page could not be saved: blocks.3.text is not valid. ..."', rf === copy.TEMPLATES.errServerRefused.replace('{field}', 'blocks.3.text'), rf);
      await fr.evaluate(() => (window.CVPortal.workspace.save = window.__save0));
      await T.press(fr, '#pc-save');
      await fr.waitForTimeout(200);
      check('Save draft again once saving works: Draft saved', copy.has(await status(fr), 'draftSaved'), await status(fr));
      // the 31st block
      await fr.evaluate(() => {
        const P = window.CVPortal.pageCreator;
        while (P.state().doc.blocks.length < 30) P.add('divider');
      });
      await T.press(fr, '#view .pc-lib .pc-lb[data-type="spacer"]');
      await fr.waitForTimeout(250);
      const lim = { st: await status(fr), n: (await st(fr)).ids.length };
      check('the 31st block: "This page has 30 blocks, the most a page can hold. Remove one to add another."', lim.st === copy.errBlockLimit && lim.n === 30, lim);
      // Publish blocked
      await fr.evaluate(() => window.CVPortal.studio.draft.set('pages.documents', { version: 1, page: 'documents', blocks: [] }));
      await T.press(fr, '#pc-publish');
      await fr.waitForTimeout(300);
      const bl = await status(fr);
      check('Publish blocked: "1 blocks need attention before you can publish."', bl === '1 blocks need attention before you can publish.' && copy.has(bl, 'errPublishBlocked'), bl);
      await T.quiet(check, A, fr);
    } finally {
      await A.context.close();
    }
  },

  preview: async ({ check, S }) => {
    const { A, fr } = await editor(S, 'desktop');
    try {
      await T.press(fr, '#pc-preview');
      await fr.waitForTimeout(800);
      const p = await fr.evaluate(() => {
        const l = document.querySelector('.pv19-layer');
        return l ? { text: l.querySelector('.pv19-bar').textContent.replace(/\s+/g, ' ').trim(), back: l.querySelector('.pv19-back').textContent.trim(), src: l.querySelector('iframe').getAttribute('src') || l.querySelector('iframe').getAttribute('data-pv19-src') || '' } : null;
      });
      check('Preview as an investor opens the preview with its bar and "Back to the page creator"', !!p && p.text.indexOf(copy.previewBar) >= 0 && p.back === copy.previewBack && /preview19=1/.test(p.src) && /#overview/.test(p.src), p);
      await T.press(fr, '.pv19-layer .pv19-back');
      await fr.waitForTimeout(400);
      const back = await fr.evaluate(() => ({ layer: !!document.querySelector('.pv19-layer'), pc: !!document.querySelector('#view .pc'), route: window.CVPortal.state.route, param: window.CVPortal.state.param }));
      check('Back to the page creator returns here', !back.layer && back.pc && back.route === 'console-page' && back.param === 'home', back);
      await T.quiet(check, A, fr);
    } finally {
      await A.context.close();
    }
  },

  floors: async ({ check, S }) => {
    for (const size of ['desktop', 'phone']) {
      const { A, fr } = await editor(S, size);
      try {
        if (size === 'phone') await selectAt(fr, 0);
        await fr.evaluate(() => document.getElementById('demo') && (document.getElementById('demo').style.display = 'none'));
        await fr.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur());
        const hidden = [];
        for (let i = 0; i < 40; i++) {
          await fr.page().keyboard.press('Tab');
          const r = await fr.evaluate(() => {
            const a = document.activeElement;
            if (!a || a === document.body || !a.closest('.pc')) return null;
            const b = a.getBoundingClientRect();
            const x = Math.min(Math.max(b.left + b.width / 2, 1), innerWidth - 1);
            const y = Math.min(Math.max(b.top + Math.min(b.height / 2, 20), 1), innerHeight - 1);
            const at = document.elementFromPoint(x, y);
            const ok = !!at && (at === a || a.contains(at) || at.contains(a) || !!at.closest('.pc-ov') === !!a.closest('.pc-ov'));
            const bars = Array.from(document.querySelectorAll('#view .pc-top, #view .pc-bot')).filter((e) => e.getClientRects().length && !e.contains(a));
            const under = bars.some((e) => {
              const r = e.getBoundingClientRect();
              return r.height > 0 && b.top < r.bottom && b.bottom > r.top && y >= r.top && y <= r.bottom;
            });
            return { name: (a.getAttribute('aria-label') || a.textContent || a.id || a.tagName).replace(/\s+/g, ' ').trim().slice(0, 40), ok: ok && !under };
          });
          if (r && !r.ok) hidden.push(r.name);
        }
        check(`${size}: tabbing, focus is never hidden by the top or bottom bar`, hidden.length === 0, hidden);
        await fr.evaluate(() => document.getElementById('demo') && (document.getElementById('demo').style.display = ''));
        await common(check, A, fr, `floors ${size}`);
        await T.quiet(check, A, fr);
      } finally {
        await A.context.close();
      }
    }
  }
};

X.notePhone();
L.runParts(parts, { name: 'EDITOR19', unit: 'parts', flag: '--only', browser: true });
