// gate: browser
// last "GALLERY19: PASS (parts run: 5)"
// GALLERY19 (plan 19-45; 19-16 BR-18 re-planned onto the ten layouts): the offering gallery. Every screen is opened by
// layoutlib19.open (diy.html, Kestrel Bay as Davis Family Trust, clock 2026-12-07, photos 'gallery': six described photos on
// every offering, placed through NS.pictures.accept).
// Parts:
//   investment  each layout at 1280 and 390, light (and dark at 1280): one investment's page draws its offering's gallery.
//               Mosaic (offering.gallery 'grid') at 1280: the gallery sits before the first .figs (no variant = gallery-above)
//               and, with the 'investment:<id>' document's heading variant gallery-below, after it; 'View all 6 photos'
//               (>= 44px) opens a modal dialog with focus inside, '1 of 6'; ArrowRight '2 of 6', End '6 of 6', Home '1 of 6';
//               a pointer swipe left on the picture '2 of 6'; Escape closes it and focus is back on the button. 390: the
//               swipe strip shown (a focusable region, scroll-snap x mandatory), the mosaic hidden. Slideshow
//               ('slideshow'): Next picture shown at 1280 and not at 390, a swipe left moves '1 of 6' to '2 of 6' at both.
//               Every size: lib19.floors empty, no sideways scroll, no script error.
//   offerings   with an offering open for investment: its row on Investments carries a 3:2 cover (within 1%) holding its
//               first photo; the Investments table's holding rows carry a 56px cover; the subscribe page draws the gallery;
//               an offering with no photo draws no cover.
//   alt         a photo with no description (alt '' and not decorative, or decorative) is not drawn in the gallery: six placed,
//               one undescribed -> five drawn, 'View all 5 photos'.
//   studio      Brand assets › Investment photos: three pictures uploaded at once for one investment land in the draft;
//               Move up on the third puts it second; Publish is refused while one lacks a description; with each described
//               and the gallery set to Slideshow, Publish makes offering.pictures that order and offering.gallery 'slideshow'.
//   managed     index.html's one investment page draws no gallery and no cover (the managed edition is untouched).
//   NODE_PATH=$(npm root -g) node gallery19.js [--only investment,offerings,alt,studio,managed] [--layouts k1,k2]
// The last line is "GALLERY19: PASS (parts run: N)" or "GALLERY19: FAIL (parts run: N) - <failed parts>".
const fs = require('fs');
const path = require('path');
const Z = require('./layoutlib19.js');

const Y = Z.Y;
const X = Z.X;
const L = X.L;

const argv = process.argv.slice(2);
const arg = (k) => (argv.indexOf(k) >= 0 ? argv[argv.indexOf(k) + 1] || '' : '');
const list = (s) => String(s || '').split(',').map((x) => x.trim()).filter(Boolean);
const KEYS = list(arg('--layouts')).length ? list(arg('--layouts')) : Z.KEYS.slice();
const OUT = () => {
  const d = path.join(L.OUT, 'gallery19');
  fs.mkdirSync(d, { recursive: true });
  return d;
};
L.describeShots([[/^.*\.png$/, 'The offering gallery (plan 19-45 GALLERY19): layout, mode and width in the name']]);
const ev = (fr, fn, a) => fr.evaluate(fn, a);
const close = async (A) => A.context.close().catch(() => {});
const errs = (A) => A.errors.slice(0, 3).map((e) => String(e).split('\n')[0]);

/** The open investment's offering id, its mode set and the page drawn again. */
async function setMode(fr, mode, variant) {
  await ev(
    fr,
    ({ mode, variant }) => {
      const NS = window.CVPortal;
      const id = location.hash.replace('#investment-', '');
      const o = NS.state.ws.offerings.find((x) => x.id === id);
      if (!o) return;
      o.gallery = mode;
      const t = NS.state.ws.tenant;
      t.pages = t.pages || {};
      t.pages.published = t.pages.published || {};
      if (variant) t.pages.published['investment:' + id] = { blocks: NS.pageSchema.fixedAreas('investment').map((a) => Object.assign({ id: 'f-' + a, type: 'fixed', area: a }, a === 'heading' ? { variant } : {})) };
      else delete t.pages.published['investment:' + id];
      NS.app.render();
    },
    { mode, variant }
  );
  await fr.waitForTimeout(500);
}
const state = (fr) =>
  ev(fr, () => {
    const vis = (e) => !!e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0;
    const main = document.querySelector('main');
    const g = main && main.querySelector('.ipg-offering');
    const figs = main && main.querySelector('.figs');
    const all = main && main.querySelector('.ipg-offering .ipg-all > button');
    const dlg = document.querySelector('dialog.ipg-viewer[open]');
    const strip = main && main.querySelector('.ipg-offering .ipg-strip');
    const st = strip ? getComputedStyle(strip) : null;
    const count = (dlg || main || document).querySelector(dlg ? '.ipg-count' : '.ipg-offering .ipg-count');
    return {
      gallery: !!g,
      // 19-48's contract: the gallery carries data-part="gallery"; drawn in the heading section, moved by gallery-below
      part: !!(g && g.getAttribute('data-part') === 'gallery'),
      inHead: !!(g && g.closest('section.ip-sec[data-area="heading"]')),
      afterYI: !!(g && g.previousElementSibling && g.previousElementSibling.matches('section.ip-sec[data-area="your-investment"]')),
      mode: g ? (g.classList.contains('ipg-offering--slideshow') ? 'slideshow' : 'grid') : '',
      before: !!(g && figs && g.compareDocumentPosition(figs) & Node.DOCUMENT_POSITION_FOLLOWING),
      after: !!(g && figs && g.compareDocumentPosition(figs) & Node.DOCUMENT_POSITION_PRECEDING),
      all: all && vis(all) ? all.textContent.trim() : '',
      allH: all ? all.getBoundingClientRect().height : 0,
      open: !!dlg,
      focusIn: !!(dlg && dlg.contains(document.activeElement)),
      focusAll: !!(all && document.activeElement === all),
      count: count ? count.textContent.trim() : '',
      mosaic: vis(main && main.querySelector('.ipg-offering .ipg-mosaic')),
      strip: vis(strip),
      stripTab: strip ? strip.getAttribute('tabindex') : null,
      snap: st ? st.scrollSnapType : '',
      next: vis(main && main.querySelector('.ipg-offering button[aria-label="Next picture"]')),
      imgs: g ? Array.from(g.querySelectorAll('.ipg-mosaic img, .ipg-slide img')).map((i) => i.getAttribute('alt')) : []
    };
  });
/** A sideways pointer swipe (right to left) on the shown picture of the open viewer, else of the page's slideshow. */
async function swipe(fr) {
  await ev(fr, () => {
    const root = document.querySelector('dialog.ipg-viewer[open] .ipg-stage') || document.querySelector('main .ipg-offering .ipg-stage');
    if (!root) return;
    const r = root.getBoundingClientRect();
    const y = r.top + r.height / 2;
    const opt = (x) => ({ bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 7, pointerType: 'touch', isPrimary: true });
    root.dispatchEvent(new PointerEvent('pointerdown', opt(r.left + r.width * 0.8)));
    root.dispatchEvent(new PointerEvent('pointerup', opt(r.left + r.width * 0.2)));
  });
  await fr.waitForTimeout(200);
}

const parts = {
  async investment({ check, S }) {
    for (const k of KEYS) {
      for (const size of ['desktop', 'phone']) {
        const w = size === 'desktop' ? 1280 : 390;
        for (const appearance of size === 'desktop' ? ['light', 'dark'] : ['light']) {
          const label = `${k} ${w} ${appearance}`;
          let A;
          let fr;
          try {
            ({ A, fr } = await Z.open(S, { layout: k, screen: 'investment', size, appearance, photos: 'gallery' }));
          } catch (e) {
            check(`${label}: opened`, false, String(e && e.message).split('\n')[0]);
            continue;
          }
          try {
            await setMode(fr, 'grid');
            await Z.settle(fr, A, size);
            let s = await state(fr);
            check(`${label}: mosaic: the gallery is drawn above the figures (no variant), in the heading area with data-part="gallery", every picture described`, s.gallery && s.mode === 'grid' && s.before && s.part && s.inHead && s.imgs.every((a) => !!a), s);
            await A.page.screenshot({ path: path.join(OUT(), `${k}-mosaic-${w}-${appearance}.png`) });
            if (size === 'desktop') {
              check(`${label}: 'View all 6 photos' shown, ${Math.round(s.allH)}px >= 44`, s.all === 'View all 6 photos' && s.allH >= 44 && Y.copy.has(s.all, 'viewAllPhotos'), s.all);
              await fr.click('main .ipg-offering .ipg-all > button');
              await fr.waitForTimeout(400);
              s = await state(fr);
              check(`${label}: the viewer opens as a modal dialog, focus inside, '${s.count}' (1 of 6)`, s.open && s.focusIn && s.count === '1 of 6', s);
              await A.page.screenshot({ path: path.join(OUT(), `${k}-viewer-${w}-${appearance}.png`) });
              const f = await Y.floors(fr, { focus: true });
              check(`${label}: viewer open: floors (${f.length ? f.slice(0, 3).join(' | ') : 'none failed'})`, f.length === 0, f);
              // Tab 14 times: focus never leaves the open viewer
              await ev(fr, () => document.querySelector('dialog.ipg-viewer[open] .ipg-slides').focus());
              let inside = 0;
              for (let t = 0; t < 14; t++) {
                await A.page.keyboard.press('Tab');
                if (await ev(fr, () => !!document.activeElement.closest('dialog.ipg-viewer[open]'))) inside++;
              }
              check(`${label}: Tab stays inside the open viewer (${inside} of 14)`, inside === 14, inside);
              await ev(fr, () => document.querySelector('dialog.ipg-viewer[open] .ipg-slides').focus());
              await A.page.keyboard.press('ArrowRight');
              await fr.waitForTimeout(150);
              const c1 = (await state(fr)).count;
              await A.page.keyboard.press('End');
              await fr.waitForTimeout(150);
              const c2 = (await state(fr)).count;
              await A.page.keyboard.press('Home');
              await fr.waitForTimeout(150);
              const c3 = (await state(fr)).count;
              check(`${label}: keys: ArrowRight '${c1}', End '${c2}', Home '${c3}'`, c1 === '2 of 6' && c2 === '6 of 6' && c3 === '1 of 6', [c1, c2, c3]);
              await swipe(fr);
              const c4 = (await state(fr)).count;
              check(`${label}: a swipe left in the viewer: '${c4}' (2 of 6)`, c4 === '2 of 6', c4);
              await A.page.keyboard.press('Escape');
              await fr.waitForTimeout(300);
              s = await state(fr);
              check(`${label}: Escape closes the viewer and focus is back on 'View all 6 photos'`, !s.open && s.focusAll, s);
              await setMode(fr, 'grid', 'gallery-below');
              s = await state(fr);
              check(`${label}: heading variant gallery-below: the gallery moved right after the Your investment section`, s.gallery && s.after && !s.before && s.part && !s.inHead && s.afterYI, s);
            } else {
              check(`${label}: the swipe strip shown, a focusable region, scroll-snap '${s.snap}', the mosaic hidden`, s.strip && s.stripTab === '0' && /x mandatory/.test(s.snap) && !s.mosaic, s);
            }
            const o1 = await Z.overflow(fr);
            check(`${label}: mosaic: no sideways scroll (${o1})`, o1 <= 0, o1);
            await setMode(fr, 'slideshow');
            await Z.settle(fr, A, size);
            s = await state(fr);
            check(`${label}: slideshow drawn, '${s.count}', Next picture ${size === 'desktop' ? 'shown' : 'hidden'}`, s.gallery && s.mode === 'slideshow' && s.count === '1 of 6' && s.next === (size === 'desktop'), s);
            await swipe(fr);
            const c5 = (await state(fr)).count;
            check(`${label}: slideshow: a swipe left '${c5}' (2 of 6)`, c5 === '2 of 6', c5);
            await A.page.screenshot({ path: path.join(OUT(), `${k}-slideshow-${w}-${appearance}.png`) });
            const f = await Y.floors(fr, { focus: size === 'desktop' });
            check(`${label}: slideshow: floors (${f.length ? f.slice(0, 3).join(' | ') : 'none failed'})`, f.length === 0, f);
            const o2 = await Z.overflow(fr);
            check(`${label}: slideshow: no sideways scroll (${o2})`, o2 <= 0, o2);
            check(`${label}: no script error`, A.errors.length === 0, errs(A));
          } finally {
            await close(A);
          }
        }
      }
    }
  },

  async offerings({ check, S }) {
    for (const k of KEYS.slice(0, 3)) {
      for (const size of ['desktop', 'phone']) {
        const label = `${k} ${size === 'desktop' ? 1280 : 390}`;
        const { A, fr } = await Z.open(S, { layout: k, screen: 'investments', size, photos: 'gallery' });
        try {
          const id = await ev(fr, () => {
            const NS = window.CVPortal;
            const w = NS.state.ws;
            // an offering open for investment the investor does not hold, and a second one without photos
            const held = new Set((w.investors.find((i) => i.title === 'Davis Family Trust') || { positions: [] }).positions.map((p) => p.offeringId || (p.offering && p.offering.id)));
            const free = w.offerings.filter((o) => !held.has(o.id));
            // the sample investor holds every sample offering: two more offerings are copied from the first (new ids)
            while (free.length < 2) {
              const c = JSON.parse(JSON.stringify(w.offerings[0]));
              c.id = c.id + '-g' + free.length;
              c.name = c.name + (free.length ? ' (second)' : ' (open)');
              w.offerings.push(c);
              free.push(c);
            }
            const o = free[0];
            o.status = 'Raising';
            if (free[1]) {
              free[1].status = 'Raising';
              free[1].pictures = [];
            }
            NS.app.render();
            return o.id;
          });
          await fr.waitForTimeout(600);
          await Z.settle(fr, A, size);
          const r = await ev(fr, (id) => {
            const rows = Array.from(document.querySelectorAll('main .offer'));
            const pics = rows.map((row) => {
              const im = row.querySelector('.offer-pic img');
              if (!im) return null;
              const b = im.getBoundingClientRect();
              return { ratio: b.width / b.height, loaded: im.naturalWidth > 0, alt: im.getAttribute('alt') };
            });
            // Current investments: the table whose rows carry an Invested cell; a cover anywhere else is wrong
            const covers = Array.from(document.querySelectorAll('main tbody tr:has(> td[data-label="Invested"]) > th .inv-pic img')).map((i) => ({ w: Math.round(i.getBoundingClientRect().width), loaded: i.naturalWidth > 0 }));
            const all = document.querySelectorAll('main .inv-pic').length;
            return { rows: rows.length, pics, covers, all };
          }, id);
          const withPic = r.pics.filter(Boolean);
          check(`${label}: the open offering's row carries a 3:2 cover, loaded and described (${JSON.stringify(withPic[0] || null)})`, withPic.length >= 1 && Math.abs(withPic[0].ratio - 1.5) <= 0.015 && withPic[0].loaded && !!withPic[0].alt, r);
          if (r.rows > 1) check(`${label}: the open offering with no photo has no cover`, r.pics.filter((x) => !x).length >= 1, r);
          check(`${label}: each holding in Current investments carries a 56px cover (${r.covers.map((c) => c.w).join(', ')}), and no other table does (${r.all} drawn)`, r.covers.length >= 1 && r.covers.every((c) => c.w === 56 && c.loaded) && r.all === r.covers.length, r);
          await A.page.screenshot({ path: path.join(OUT(), `${k}-offerings-${size}.png`), fullPage: true });
          await ev(fr, (id) => window.CVPortal.app.go('subscribe-' + id), id);
          await fr.waitForTimeout(600);
          await Z.settle(fr, A, size);
          const g = await ev(fr, () => !!document.querySelector('main .ipg-offering img[data-pic]'));
          check(`${label}: the subscribe page draws the offering's gallery`, g, g);
          const f = await Y.floors(fr, { focus: size === 'desktop' });
          check(`${label}: subscribe: floors (${f.length ? f.slice(0, 3).join(' | ') : 'none failed'})`, f.length === 0, f);
          check(`${label}: no script error`, A.errors.length === 0, errs(A));
        } finally {
          await close(A);
        }
      }
    }
  },

  async alt({ check, S }) {
    const { A, fr } = await Z.open(S, { layout: KEYS[0], screen: 'investment', size: 'desktop', photos: 'gallery' });
    try {
      await ev(fr, () => {
        const NS = window.CVPortal;
        const id = location.hash.replace('#investment-', '');
        const o = NS.state.ws.offerings.find((x) => x.id === id);
        const t = NS.state.ws.tenant;
        const ids = o.pictures.map((p) => (typeof p === 'string' ? p : p.id));
        const r = t.pictures.find((p) => p.id === ids[2]);
        // a copy of the third picture's record with no description
        const bare = Object.assign({}, r, { id: r.id.replace(/.$/, (c) => (c === 'a' ? 'b' : 'a')), alt: '', decorative: false });
        t.pictures.push(bare);
        o.pictures = ids.slice(0, 5).concat([bare.id]);
        o.gallery = 'grid';
        NS.app.render();
      });
      await fr.waitForTimeout(500);
      const s = await state(fr);
      check(`a photo with no description is not drawn: '${s.all}' (View all 5 photos), every drawn picture described`, s.all === 'View all 5 photos' && s.imgs.every((a) => !!a), s);
    } finally {
      await close(A);
    }
  },

  async studio({ check, S }) {
    const dir = path.join(L.OUT, 'gallery19-pictures');
    fs.mkdirSync(dir, { recursive: true });
    const P = await Y.pictures(dir);
    const file = (f, n) => ({ name: `p${n}.jpg`, mimeType: 'image/jpeg', buffer: fs.readFileSync(f) });
    const { A, fr } = await Z.open(S, { layout: KEYS[0], screen: 'studio-assets', size: 'desktop' });
    try {
      const o = await ev(fr, () => (window.CVPortal.state.ws.offerings || [])[0]);
      const inp = `#st-assets-investment-photos input[type="file"][data-id="${o.id}"]`;
      const before = (o.pictures || []).length;
      await fr.setInputFiles(inp, [file(P.wide, 1), file(P.gps, 2), file(P.soft, 3)]);
      await fr.waitForFunction(({ id, n }) => ((window.CVPortal.studio.draft.get('offerings.' + id) || {}).pictures || []).length >= n, { id: o.id, n: Math.min(12, before + 3) }, { timeout: 20000 }).catch(() => {});
      await fr.waitForTimeout(400);
      const d1 = await ev(fr, (id) => ((window.CVPortal.studio.draft.get('offerings.' + id) || {}).pictures || []).map((p) => (typeof p === 'string' ? p : p.id)), o.id);
      check(`three pictures uploaded at once land in the draft (${before} -> ${d1.length})`, d1.length === Math.min(12, before + 3), d1);
      await fr.click(`#st-assets-investment-photos [data-action="offering-photo-move"][data-id="${o.id}"][data-i="2"][data-by="-1"]`);
      await fr.waitForTimeout(300);
      const d2 = await ev(fr, (id) => ((window.CVPortal.studio.draft.get('offerings.' + id) || {}).pictures || []).map((p) => (typeof p === 'string' ? p : p.id)), o.id);
      check('Move up on the third puts it second', d2[1] === d1[2] && d2[2] === d1[1] && d2[0] === d1[0], { d1, d2 });
      const req = await ev(fr, (id) => document.querySelectorAll(`#st-assets-investment-photos [data-row="${id}"] textarea[aria-invalid="true"]`).length, o.id);
      check(`each undescribed photo is marked (${req})`, req >= 3, req);
      await fr.click('[data-action="studio-publish"]');
      await fr.waitForTimeout(400);
      const refused = await ev(fr, (id) => ((window.CVPortal.state.ws.offerings.find((x) => x.id === id) || {}).pictures || []).length, o.id);
      check(`Publish is refused while a photo lacks its description (live photos ${refused}, was ${before})`, refused === before, refused);
      for (const pid of d2) {
        await fr.fill(`#st-assets-investment-photos [data-row="${o.id}"] textarea[data-input="pic-alt"][data-id="${pid}"]`, 'A test building by the water').catch(() => {});
      }
      await fr.click(`#st-assets-investment-photos [data-action="offering-gallery"][data-id="${o.id}"][data-v="slideshow"]`);
      await fr.waitForTimeout(300);
      await Y.shot(A.page, OUT(), 'studio-investment-photos-1280');
      await fr.click('[data-action="studio-publish"]');
      await fr.waitForTimeout(600);
      const live = await ev(fr, (id) => {
        const x = window.CVPortal.state.ws.offerings.find((y) => y.id === id) || {};
        return { pics: (x.pictures || []).map((p) => (typeof p === 'string' ? p : p.id)), gallery: x.gallery || '' };
      }, o.id);
      check(`Publish: the investment's photos in the order set, gallery 'slideshow' (${live.gallery})`, JSON.stringify(live.pics) === JSON.stringify(d2) && live.gallery === 'slideshow', live);
      check('no script error', A.errors.length === 0, errs(A));
    } finally {
      await close(A);
    }
  },

  async managed({ check, S }) {
    const { A } = await X.framedAt(S, 'desktop', { page: 'index.html', freeze: Z.DAY });
    try {
      const fr = await A.reload();
      const r = await ev(fr, async () => {
        const NS = window.CVPortal;
        const w = NS.state && NS.state.ws;
        if (!w || !w.offerings || !w.offerings.length) return { skip: true };
        return { skip: false, gallery: typeof NS.blocks === 'object' && !!NS.blocks.offeringGallery };
      });
      check(`index.html loads no offering gallery (blocks.js absent: ${!r.gallery})`, !r.skip && !r.gallery, r);
    } finally {
      await close(A);
    }
  }
};

L.runParts(parts, { name: 'GALLERY19', unit: 'parts', flag: '--only', browser: true });
