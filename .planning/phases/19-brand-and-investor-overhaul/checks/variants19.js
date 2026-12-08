// gate: browser
// last "VARIANTS19: PASS (parts run: 6)"
// VARIANTS19 (plan 19-48; 19-16 BR-11 adapted onto the ten layouts): the fixed areas' layout variants of Home and one
// investment, every value read from this tree's pageSchema.FIXED_VARIANTS at run time (names exactly as 19-07).
// Parts:
//   settings   the page creator (#console-page-home, #console-page-investment, as the Owner of Kestrel Bay): a fixed area
//              of Home with variants and the investment heading show "Layout" with exactly FIXED_VARIANTS' values; pressing
//              one stores it on the draft's fixed block, aria-pressed follows, validate accepts the draft; Latest offerings
//              (no variants) shows no Layout; the Documents page's fixed area shows none (19-50's); a page with no stored
//              document starts with no fixed-area variant (the template's are not copied in), so nothing changes until the
//              sponsor chooses
//   default    each layout, Home at 1280, photos 'mock': a published document of the fixed areas with no variant, and one
//              with every 'stacked' and 'with-ladder', draw main's HTML byte for byte as with no document
//   home       each layout, Home, photos 'mock', at 1280 and 390, one published document per value: main's words equal the
//              words with no document (as a set; named exemptions for investments: Gallery's track counter "01 of 03",
//              and the figure labels Invested / Distributions / Value / Time to exit a layout hides on its own table); at 1280 investments rows / plates / cards each differ in the area's
//              geometry from the layout's own and from each other; latest-updates beside and recent-documents beside differ
//              from the layout's own; account-notices beside differs where the layout has a cover picture, and with photos
//              'none' draws exactly as the layout's own; without-ladder draws no .pf-bars and every model figure; at both
//              widths: overflow 0, lib19.floors empty, no script error; a screenshot of each value
//   investment each layout: the heading's gallery-above / gallery-below set data-variant on the heading section; a stub
//              [data-part="gallery"] in the heading stays there for above and is moved right after the Your investment
//              section for below (the offering gallery itself is the gallery builder's)
//   figs       (fix-vit) each layout, Home, photos 'mock', investments rows / plates / cards at 1280 and 390: in every
//              item no two figure boxes (.ip-vit-figs > div) overlap, and no figure's text runs outside its box
//   mono       (fix-vit) Monolith, Home, photos 'mock', 1280: with rows / plates / cards the investment photos carry the
//              computed filter of Monolith's own Home list (.ip-inv-pic img), which is not 'none'
// Env: P6_OUT, P6_SHOTS as every phase 19 check. NODE_PATH=$(npm root -g) node variants19.js [--only <parts>] [--layouts a,b]
// The last line is "VARIANTS19: PASS (parts run: N)" or "VARIANTS19: FAIL (parts run: N) - <failed parts>".
const fs = require('fs');
const path = require('path');
const Z = require('./layoutlib19.js');

const Y = Z.Y;
const X = Z.X;
const L = X.L;
const T = X.T;

const argv = process.argv.slice(2);
const arg = (k) => (argv.indexOf(k) >= 0 ? argv[argv.indexOf(k) + 1] || '' : '');
const list = (s) => String(s || '').split(',').map((x) => x.trim()).filter(Boolean);
const KEYS = list(arg('--layouts')).length ? list(arg('--layouts')) : Z.KEYS.slice();
const OUT = () => {
  const d = path.join(L.OUT, 'variants19');
  fs.mkdirSync(d, { recursive: true });
  return d;
};
L.describeShots([[/^.*\.png$/, 'The fixed areas\' layout variants (plan 19-48 VARIANTS19): layout, area, value and width']]);
console.log('NOTE WebKit not run: Chromium with the iPhone profile stands in; the owner\'s iPhone check covers Safari');

const ev = (fr, fn, a) => fr.evaluate(fn, a === undefined ? null : a);
const close = (A) => A.context.close().catch(() => {});
const errs = (A) => A.errors.slice(0, 3);
async function go(fr, h, wait) {
  await fr.evaluate((h) => (location.hash = h), h);
  await fr.waitForTimeout(wait || 600);
  await fr.evaluate(() => (document.fonts ? document.fonts.ready : null)).catch(() => {});
}
const setTenant = (fr, fn, a) =>
  fr.evaluate(
    ({ src, a }) => {
      const NS = window.CVPortal;
      const f = new Function('t', 'a', `return (${src})(t, a);`);
      f(NS.state.ws.tenant, a);
      NS.app.save(true);
      NS.app.render();
    },
    { src: fn.toString(), a: a === undefined ? null : a }
  );
const publish = (fr, key, doc) =>
  setTenant(fr, (t, a) => {
    t.pages = Object.assign({}, t.pages);
    t.pages.published = Object.assign({}, t.pages.published);
    if (a.doc) t.pages.published[a.key] = a.doc;
    else delete t.pages.published[a.key];
  }, { key, doc: doc || null });
/** A document of page's fixed areas alone, in order, with the variants given ({ area: value }). */
const fixedDoc = (fr, page, vs) =>
  ev(fr, ({ page, vs }) => {
    const PS = window.CVPortal.pageSchema;
    return { version: 1, page, blocks: PS.PAGES[page.split(':')[0]].areas.map((a) => Object.assign({ id: `f-${a}`, type: 'fixed', area: a }, vs[a] ? { variant: vs[a] } : {})) };
  }, { page, vs: vs || {} });
const mainHTML = (fr) => ev(fr, () => (document.querySelector('main') || {}).innerHTML || '');
const words = (fr) => ev(fr, () => Array.from(new Set(((document.querySelector('main') || {}).innerText || '').split(/\s+/).filter(Boolean))).sort());
/** The geometry of an area: every outermost [data-area] element of it (and the variant rows holding it), rounded rects. */
const geom = (fr, area) =>
  ev(fr, (area) => {
    const main = document.querySelector('main');
    const els = Array.from(main.querySelectorAll(`[data-area="${area}"]`)).filter((e) => !e.closest('.ip-block') && !(e.parentElement && e.parentElement.closest(`[data-area="${area}"]`)));
    const m0 = main.getBoundingClientRect();
    return els.map((e) => {
      const r = e.getBoundingClientRect();
      return [r.x - m0.x, r.y - m0.y, r.width, r.height].map((v) => Math.round(v)).join(',');
    }).join(' | ');
  }, area);
async function redraw(fr) {
  await go(fr, 'documents', 250);
  await go(fr, 'overview', 900);
  await fr.evaluate(() => (window.CVPortal.layout && window.CVPortal.layout.after ? window.CVPortal.layout.after() : null)).catch(() => {});
  await fr.waitForTimeout(300);
}
/** A screenshot of the area: the variant row holding it, else its first outermost element. */
async function shotOf(A, fr, area, file) {
  const ok = await ev(fr, (area) => {
    document.querySelectorAll('[data-v19shot]').forEach((e) => e.removeAttribute('data-v19shot'));
    const main = document.querySelector('main');
    const el = Array.from(main.querySelectorAll(`[data-area="${area}"]`)).find((e) => !e.closest('.ip-block'));
    if (!el) return false;
    const row = el.closest('.ip-vrow, .ip-vacct, .ip-vinv');
    let t = row || el;
    while (t.parentElement && t.parentElement.getAttribute('data-area') === area) t = t.parentElement;
    t.setAttribute('data-v19shot', '1');
    return true;
  }, area);
  if (!ok) return;
  // the frame is as tall as the area for the shot, then as it was
  const vp = A.page.viewportSize();
  const h = await ev(fr, () => Math.ceil(document.querySelector('[data-v19shot]').getBoundingClientRect().height));
  if (h + 120 > vp.height) await A.page.setViewportSize({ width: vp.width, height: Math.min(h + 160, 6000) });
  await fr.waitForTimeout(200);
  await fr.locator('[data-v19shot]').screenshot({ path: file }).catch(() => {});
  if (h + 120 > vp.height) await A.page.setViewportSize(vp);
  await fr.waitForTimeout(150);
}
/** Every investment item of the variant: figure boxes that overlap, figure text outside its box. */
const figFaults = (fr) =>
  ev(fr, () => {
    const bad = [];
    const items = Array.from(document.querySelectorAll('main .ip-vinv .ip-vit'));
    const tol = 0.5;
    items.forEach((it) => {
      const name = ((it.querySelector('.ip-vit-name') || {}).textContent || '').trim();
      const figs = Array.from(it.querySelectorAll('.ip-vit-figs > div')).filter((d) => d.getBoundingClientRect().width > 0);
      const R = figs.map((d) => d.getBoundingClientRect());
      const lab = (d) => ((d.querySelector('dt') || {}).textContent || '').trim();
      for (let a = 0; a < figs.length; a++)
        for (let b = a + 1; b < figs.length; b++) {
          const w = Math.min(R[a].right, R[b].right) - Math.max(R[a].left, R[b].left);
          const h = Math.min(R[a].bottom, R[b].bottom) - Math.max(R[a].top, R[b].top);
          if (w > tol && h > tol) bad.push(`${name}: ${lab(figs[a])} overlaps ${lab(figs[b])}`);
        }
      figs.forEach((d, j) => {
        const rg = document.createRange();
        rg.selectNodeContents(d);
        const out = Array.from(rg.getClientRects()).filter((t) => t.width > 0 && (t.left < R[j].left - tol || t.right > R[j].right + tol));
        const dd = d.querySelector('dd');
        if (out.length || (dd && dd.scrollWidth > dd.clientWidth + 1)) bad.push(`${name}: ${lab(d)} "${((dd || {}).textContent || '').trim()}" runs outside its box (${Math.round(R[j].width)}px)`);
      });
    });
    return { n: items.length, bad };
  });
const diff = (a, b) => {
  const A1 = new Set(a);
  const B1 = new Set(b);
  return { missing: a.filter((w) => !B1.has(w)), extra: b.filter((w) => !A1.has(w)) };
};

const parts = {
  async settings({ check, S }) {
    const { A, fr } = await X.framedAt(S, 'desktop', { page: 'diy.html', freeze: '2026-12-07' });
    try {
      await fr.evaluate((id) => window.CVPortal.app.setClient(id, 'console'), Y.FIRM);
      await fr.waitForFunction((id) => !!(window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === id), Y.FIRM);
      await fr.waitForSelector('#demo-role', { state: 'attached' });
      await fr.evaluate(() => {
        const el = document.getElementById('demo-role');
        el.value = 'owner';
        el.dispatchEvent(new Event('change', { bubbles: true }));
      });
      await fr.waitForFunction(() => window.CVPortal.state.role === 'owner');
      const FV = await ev(fr, () => window.CVPortal.pageSchema.FIXED_VARIANTS);
      for (const page of ['home', 'investment']) {
        await fr.evaluate(() => {
          const t = window.CVPortal.state.ws.tenant;
          if (t.draft && t.draft.pages) t.draft.pages = {};
          if (t.pages && t.pages.published) t.pages.published = {};
        });
        await fr.evaluate((p) => (location.hash = 'console-page-' + p), page);
        await fr.waitForSelector('#view .pc', { timeout: 8000 });
        await fr.waitForFunction(() => document.querySelectorAll('#view .pc-ov .pc-blk').length > 0, null, { timeout: 15000 });
        await fr.waitForTimeout(400);
        const start = await ev(fr, () => window.CVPortal.pageCreator.state().doc.blocks.filter((b) => b.type === 'fixed' && b.variant).map((b) => `${b.area}=${b.variant}`));
        check(`${page}: a page with no stored document starts with no fixed-area variant (${start.join(', ') || 'none'})`, start.length === 0, start);
        for (const [area, vals] of Object.entries(FV[page])) {
          const id = `f-${area}`;
          const has = await ev(fr, (id) => window.CVPortal.pageCreator.state().doc.blocks.some((b) => b.id === id), id);
          if (!has) {
            check(`${page} ${area}: the fixed area is on the page`, false);
            continue;
          }
          await fr.evaluate((id) => window.CVPortal.pageCreator.select(id), id);
          await fr.waitForTimeout(200);
          const shown = await ev(fr, (id) => Array.from(document.querySelectorAll(`.pc-set [data-action="pc-set"][data-block="${id}"][data-field="variant"]`)).map((b) => b.getAttribute('data-value')), id);
          const legend = await ev(fr, () => Array.from(document.querySelectorAll('.pc-set .ps-group legend')).map((l) => l.textContent.trim()));
          if (!vals.length) {
            check(`${page} ${area}: no variants, no Layout control (${shown.length})`, shown.length === 0, shown);
            continue;
          }
          check(`${page} ${area}: Layout shows exactly ${vals.join(' / ')} (${shown.join(' / ')})`, JSON.stringify(shown) === JSON.stringify(vals) && legend.indexOf('Layout') >= 0, { shown, legend });
          for (const v of vals) {
            await T.press(fr, `.pc-set [data-action="pc-set"][data-block="${id}"][data-field="variant"][data-value="${v}"]`);
            await fr.waitForTimeout(250);
            const r = await ev(fr, ({ id, page }) => {
              const NS = window.CVPortal;
              const s = NS.pageCreator.state();
              const b = s.doc.blocks.find((x) => x.id === id);
              const d = NS.state.ws.tenant.draft && NS.state.ws.tenant.draft.pages && NS.state.ws.tenant.draft.pages[s.page];
              const btn = document.querySelector(`.pc-set [data-block="${id}"][data-field="variant"][aria-pressed="true"]`);
              return { v: b && b.variant, draft: d ? (d.blocks.find((x) => x.id === id) || {}).variant : '', pressed: btn ? btn.getAttribute('data-value') : '', valid: NS.pageSchema.validate(d || s.doc, { offerings: [] }) };
            }, { id, page });
            check(`${page} ${area} ${v}: stored on the block and the draft, pressed, valid (${r.v} / ${r.draft} / ${r.pressed} / ${JSON.stringify(r.valid)})`, r.v === v && r.draft === v && r.pressed === v && r.valid.ok === true, r);
          }
        }
      }
      // Documents' fixed area: 19-50 released it (merged into w12); this plan adds nothing to it, so the Layout control
      // shows exactly 19-50's two choices and no Home/investment value leaks onto it
      await fr.evaluate(() => (location.hash = 'console-page-documents'));
      await fr.waitForTimeout(1200);
      await fr.evaluate(() => window.CVPortal.pageCreator.select('f-content'));
      await fr.waitForTimeout(200);
      const docShown = await ev(fr, () => Array.from(document.querySelectorAll('.pc-set [data-field="variant"]')).map((b) => b.getAttribute('data-value')));
      check(`documents content: Layout shows only 19-50's Table / Grouped by year (${docShown.join(' / ')})`, JSON.stringify(docShown) === JSON.stringify(['table', 'by-year']), docShown);
      check('settings: no script error', A.errors.length === 0, errs(A));
    } finally {
      await close(A);
    }
  },

  async default({ check, S }) {
    for (const k of KEYS) {
      const { A, fr } = await Z.open(S, { layout: k, screen: 'home', size: 'desktop', photos: 'mock' });
      try {
        await redraw(fr);
        const base = await mainHTML(fr);
        await publish(fr, 'home', await fixedDoc(fr, 'home', {}));
        await redraw(fr);
        const none = await mainHTML(fr);
        await publish(fr, 'home', await fixedDoc(fr, 'home', { 'account-notices': 'stacked', portfolio: 'with-ladder', 'latest-updates': 'stacked', 'recent-documents': 'stacked' }));
        await redraw(fr);
        const st = await mainHTML(fr);
        check(`${k}: no variant draws Home byte for byte as with no document (${none.length} / ${base.length})`, none === base && base.length > 0);
        check(`${k}: stacked and with-ladder draw Home byte for byte as with no document (${st.length} / ${base.length})`, st === base);
        check(`${k}: no script error`, A.errors.length === 0, errs(A));
      } finally {
        await close(A);
      }
    }
  },

  async home({ check, S }) {
    for (const k of KEYS) {
      const FV = {};
      for (const size of ['desktop', 'phone']) {
        const { A, fr } = await Z.open(S, { layout: k, screen: 'home', size, photos: 'mock' });
        try {
          Object.assign(FV, await ev(fr, () => window.CVPortal.pageSchema.FIXED_VARIANTS.home));
          await redraw(fr);
          const baseWords = await words(fr);
          const hasCover = await ev(fr, () => {
            const NS = window.CVPortal;
            const v = NS.investorView && NS.state.investor ? null : null;
            return !!document.querySelector('main [data-slot="home-cover"] img[src]') || !!(NS.state.ws.tenant.home || {}).hero;
          });
          const baseGeom = {};
          for (const area of Object.keys(FV)) baseGeom[area] = await geom(fr, area);
          const seen = {};
          for (const [area, vals] of Object.entries(FV)) {
            for (const v of vals) {
              const label = `${k} ${size} ${area} ${v}`;
              await publish(fr, 'home', await fixedDoc(fr, 'home', { [area]: v }));
              await redraw(fr);
              await shotOf(A, fr, area, path.join(OUT(), `${k}-${area}-${v}-${size}.png`));
              const w = await words(fr);
              const d = diff(baseWords, w);
              if (area === 'investments') {
                // named exemptions: Gallery's sideways-track counter ("01 of 03") belongs to its track; the figure labels
                // a layout hides on its own table (Night Desk on phones) are shown by the variants
                if (k === 'gallery') d.missing = d.missing.filter((x) => !/^\d\d$/.test(x));
                d.extra = d.extra.filter((x) => ['Invested', 'Distributions', 'Value', 'Time', 'to', 'exit'].indexOf(x) < 0);
              }
              check(`${label}: the same words as the layout's own Home (missing ${d.missing.slice(0, 4).join(' ') || 'none'}; extra ${d.extra.slice(0, 4).join(' ') || 'none'})`, !d.missing.length && !d.extra.length, d);
              const f = await Y.floors(fr, { current: true, focus: false, motion: false });
              check(`${label}: floors (${f.length ? f.slice(0, 3).join(' | ') : 'none failed'})`, f.length === 0, f);
              const o = await Z.overflow(fr);
              check(`${label}: no sideways overflow (${o})`, o <= 0, o);
              const g = await geom(fr, area);
              seen[`${area} ${v}`] = g;
              if (size === 'desktop') {
                if (area === 'investments') check(`${label}: the area's geometry differs from the layout's own`, g !== baseGeom[area], { g, base: baseGeom[area] });
                if ((area === 'latest-updates' || area === 'recent-documents') && v === 'beside') check(`${label}: the area's geometry differs from the layout's own`, g !== baseGeom[area], { g, base: baseGeom[area] });
                if (area === 'account-notices' && v === 'beside' && hasCover) check(`${label}: with a cover, the account's geometry differs from the layout's own`, g !== baseGeom[area], { g, base: baseGeom[area] });
                if (v === 'stacked' || v === 'with-ladder') check(`${label}: the layout's own geometry`, g === baseGeom[area], { g, base: baseGeom[area] });
              }
              if (area === 'portfolio' && v === 'without-ladder') {
                const r = await ev(fr, () => {
                  const NS = window.CVPortal;
                  const text = document.querySelector('main').innerText;
                  const tmp = document.createElement('div');
                  const figs = Array.from(document.querySelectorAll('main dl.kpis dd')).map((d) => d.textContent.trim());
                  tmp.remove();
                  return { bars: document.querySelectorAll('main .pf-bars').length, figs, all: figs.every((x) => text.indexOf(x) >= 0) };
                });
                check(`${label}: no ladder (${r.bars}) and every figure (${r.figs.length})`, r.bars === 0 && r.figs.length >= 4 && r.all, r);
              }
            }
          }
          if (size === 'desktop') {
            const iv = (FV.investments || []).map((v) => seen[`investments ${v}`]);
            check(`${k}: investments ${FV.investments.join(' / ')} each draw a different geometry`, new Set(iv).size === iv.length, iv);
          }
          check(`${k} ${size}: no script error`, A.errors.length === 0, errs(A));
        } finally {
          await close(A);
        }
      }
      // no cover picture: beside draws exactly as the layout's own
      const { A, fr } = await Z.open(S, { layout: k, screen: 'home', size: 'desktop', photos: 'none' });
      try {
        await redraw(fr);
        const g0 = await geom(fr, 'account-notices');
        await publish(fr, 'home', await fixedDoc(fr, 'home', { 'account-notices': 'beside' }));
        await redraw(fr);
        const g1 = await geom(fr, 'account-notices');
        check(`${k}: account-notices beside with no cover draws as the layout's own (${g1 === g0 ? 'same' : 'differs'})`, g1 === g0, { g0, g1 });
      } finally {
        await close(A);
      }
    }
  },

  async figs({ check, S }) {
    for (const k of KEYS) {
      for (const size of ['desktop', 'phone']) {
        const { A, fr } = await Z.open(S, { layout: k, screen: 'home', size, photos: 'mock' });
        try {
          const vals = await ev(fr, () => window.CVPortal.pageSchema.FIXED_VARIANTS.home.investments);
          for (const v of vals) {
            await publish(fr, 'home', await fixedDoc(fr, 'home', { investments: v }));
            await redraw(fr);
            const r = await figFaults(fr);
            check(`${k} ${size} investments ${v}: ${r.n} items, every figure in its own box (${r.bad.length ? r.bad.slice(0, 3).join(' | ') : 'none overlap or overflow'})`, r.n > 0 && r.bad.length === 0, r.bad);
          }
          check(`${k} ${size} figs: no script error`, A.errors.length === 0, errs(A));
        } finally {
          await close(A);
        }
      }
    }
  },

  async mono({ check, S }) {
    const { A, fr } = await Z.open(S, { layout: 'monolith', screen: 'home', size: 'desktop', photos: 'mock' });
    try {
      await redraw(fr);
      const own = await ev(fr, () => {
        const i = document.querySelector('main .ip-inv > .ip-inv-pic img');
        return i ? getComputedStyle(i).filter : '';
      });
      check(`monolith: its own Home list's photos have a filter (${own || 'no photo'})`, !!own && own !== 'none', own);
      const vals = await ev(fr, () => window.CVPortal.pageSchema.FIXED_VARIANTS.home.investments);
      for (const v of vals) {
        await publish(fr, 'home', await fixedDoc(fr, 'home', { investments: v }));
        await redraw(fr);
        const f = await ev(fr, () => Array.from(document.querySelectorAll('main .ip-vinv .ip-vit-pic img')).map((i) => getComputedStyle(i).filter));
        check(`monolith investments ${v}: ${f.length} photos, filter ${Array.from(new Set(f)).join(' / ') || 'none drawn'} (own list: ${own})`, f.length > 0 && f.every((x) => x === own), f);
      }
      check('monolith mono: no script error', A.errors.length === 0, errs(A));
    } finally {
      await close(A);
    }
  },

  async investment({ check, S }) {
    for (const k of KEYS) {
      const { A, fr } = await Z.open(S, { layout: k, screen: 'investments', size: 'desktop' });
      try {
        const ids = await ev(fr, () => Array.from(document.querySelectorAll('main a[href^="#investment-"]')).map((a) => a.getAttribute('href').slice(12)));
        const vals = await ev(fr, () => window.CVPortal.pageSchema.FIXED_VARIANTS.investment.heading);
        for (const v of vals) {
          await publish(fr, 'investment', await fixedDoc(fr, 'investment', { heading: v }));
          await go(fr, 'overview', 300);
          await go(fr, `investment-${ids[0]}`, 900);
          const r = await ev(fr, (v) => {
            const NS = window.CVPortal;
            const head = document.querySelector('main section.ip-sec[data-area="heading"]');
            // the gallery builder's gallery stands in as a stub in the heading
            const html = `<section class="ip-sec" data-area="heading"><h1>T</h1><div data-part="gallery">G</div></section><section class="ip-sec" data-area="your-investment">F</section><section class="ip-sec" data-area="capital-account">C</section>`;
            const host = document.createElement('div');
            const t = NS.state.ws.tenant;
            const keep = t.pages;
            host.innerHTML = NS.layout.renderPage('investment:x', [{ area: 'heading', html: '<h1>T</h1><div data-part="gallery">G</div>' }, { area: 'your-investment', html: 'F' }, { area: 'capital-account', html: 'C' }]);
            const gal = host.querySelector('[data-part="gallery"]');
            const where = gal ? (gal.closest('[data-area="heading"]') ? 'heading' : gal.previousElementSibling && gal.previousElementSibling.getAttribute('data-area')) : 'none';
            return { attr: head ? head.getAttribute('data-variant') : null, where, html: html.length };
          }, v);
          const want = v === 'gallery-below' ? 'your-investment' : 'heading';
          check(`${k} investment heading ${v}: data-variant on the heading (${r.attr}); the gallery sits ${r.where === 'heading' ? 'in the heading, above the figures' : 'after ' + r.where}`, r.attr === v && r.where === want, r);
        }
        await publish(fr, 'investment', null);
        check(`${k} investment: no script error`, A.errors.length === 0, errs(A));
      } finally {
        await close(A);
      }
    }
  }
};

L.runParts(parts, { name: 'VARIANTS19', unit: 'parts', flag: '--only', browser: true });
