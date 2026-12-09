// gate: browser
// last "PREVIEW19: PASS (parts run: 7)"
// Plan 19-15 (BR-22, BR-14, BR-21, BR-24, BR-25): "See it across the portal" and Preview as an investor, on diy.html as the
// Owner of Ashwell Ridge (Kestrel Bay when tenants.js has no Ashwell Ridge), in lib18.framedAt (the sandboxed frame that
// refuses every connection). The published look is set to Header color White and Corners Rounded (lib19.look), then the
// draft holds Header color Graphite (theme.nav 'graphite') and Corners Square (radius 'sharp'), so the draft and the
// published portal look different on every framed investor page. Words are read against 19-UI-SPEC §14 (lib19.copy).
// Only what exists on this plan's start tree is asserted (the plan's start-tree limit): the draft page content, the draft
// sign-in picture, the custom page tile and the themed signer view and data room are later plans' parts.
// Parts:
//   grid        1280 and the iPhone profile: Preview › the §14 heading and sentence; one tile per surface (Sign-in, Home, each
//               offering the chosen investor holds, Documents, Distributions, Messages, Account and security, Invitation
//               email, Updates; Data room when the page has one; Account activation when an investor is not activated; E-sign
//               signer view when a signature is waiting; one per custom page of the draft), each with its name and Open; 3
//               columns at 1280, 2 at 390; each framed tile (Home, the offerings, Documents, Distributions, Messages, Account,
//               Updates) draws the investor frame with the graphite header and --radius-panel 4px (square); no tile shows a
//               template name (The Prospectus, The Private Bank) or a vendor name
//   open        Open on Home: a layer the size of the window shows Home as the investor chosen in Preview as (state.viewer,
//               role investor), with the draft's graphite header; Back closes it and the studio is there again
//   preview-as  the draft bar's Preview as, Davis Family Trust (else the first investor): the bar reads "Preview of your
//               unpublished changes" with the back link "Brand Studio" (19-UI-SPEC §14, from the studio), the investor's Home
//               with the graphite header; Back returns to the studio; "a new investor, before sign-in" opens the sign-in page
//               (no investor chosen) with the draft header colour; NS.preview19.open({ from: 'editor' }) reads "Back to the
//               page creator"; active() true while open, false after close()
//   readonly    in the browser preview: the stored workspace (every key of this edition's browser storage) is byte-identical
//               before and after interacting in the previews (Dismiss a notice, View documents, a Documents filter, a
//               Distributions filter, the app's own save and storage calls in every tile); tenant.draft and the published
//               pages unchanged in memory. Served (lib15.servedPortal): no PUT /v1/workspace and no other write call while
//               the Preview section and Preview as are open and used, and the stored workspace (GET /v1/workspace) is
//               byte-identical before and after
//   live        a second tab as the sample investor, open while the previews run: the published look (White header,
//               --radius-panel of Rounded), before and after
//   email       a picture uploaded through NS.pictures (slot email) as the draft email header and the draft email accent: the
//               Invitation email tile draws the header picture from a data: URL and the accent rule; the published firm has
//               neither; the tile makes no request
//   floors      lib19.floors on the Preview section and on the preview bar at 390 and 1280
//   NODE_PATH=$(npm root -g) node seeit19.js [--only grid,open,preview-as,readonly,live,email,alltiles,floors]
//   alltiles    the Preview section in a window tall enough to show every tile at once, at 1280 and 390, in the browser
//               preview and served: every tile frame finishes drawing; no request failed, no response at 400 or above, no
//               page error in the page or in any tile frame (Chromium refuses requests past its limit with
//               net::ERR_INSUFFICIENT_RESOURCES when every frame loads at once); prints the time to the last tile drawn
// The last line is "PREVIEW19: PASS (parts run: N)" or "PREVIEW19: FAIL (parts run: N) - <failed parts>".
process.env.GATE_FRESH = '1';
const path = require('path');
const lib19 = require('./lib19.js');

const X = lib19.X;
const L = X.L;
const T = X.T;
const FIRM = lib19.FIRM;
const copy = lib19.copy;
const sq = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const TEMPLATE_NAMES = ['The Prospectus', 'The Private Bank'];
// the published look the draft is compared against
const PUBLISHED = { theme: { nav: 'light' }, radius: 'soft' };
const FRAMED = ['Home', 'Documents', 'Distributions', 'Messages', 'Account and security', 'Updates'];

/* ---------- opening the studio ---------- */
async function openAs(fr, role) {
  await fr.evaluate((id) => window.CVPortal.app.setClient(id, 'console'), FIRM);
  await fr.waitForFunction((id) => !!(window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === id), FIRM);
  await fr.waitForSelector('#demo-role', { state: 'attached' });
  await fr.evaluate((role) => {
    const el = document.getElementById('demo-role');
    el.value = role;
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }, role);
  await fr.waitForFunction((role) => window.CVPortal.state.role === role, role);
  if (role === 'investor') return;
  await fr.evaluate(() => (location.hash = 'console-brand'));
  await fr.waitForSelector('#view .st-tabs', { timeout: 8000 });
}
/** The studio with the published look PUBLISHED and the draft (Graphite, Square). */
async function studio(S, size, A0) {
  const A = A0 || (await X.framedAt(S, size, { page: 'diy.html', freeze: '2026-12-07' })).A;
  await lib19.look(A.context, { tenant: PUBLISHED });
  let fr = await A.reload();
  await fr.evaluate(() => localStorage.clear());
  fr = await A.reload();
  await openAs(fr, 'owner');
  await fr.evaluate(() => {
    const D = window.CVPortal.studio && window.CVPortal.studio.draft;
    if (!D) throw new Error('NS.studio.draft is not on this page');
    D.set('theme.nav', 'graphite');
    D.set('radius', 'sharp');
    window.CVPortal.app.render();
  });
  return { A, fr };
}
const tab = async (fr, key) => {
  await T.press(fr, `#view [data-action="studio-tab"][data-section="${key}"]`);
  await fr.waitForTimeout(250);
};
/** Every key of this edition's browser storage, as stored (a string). */
const stored = (fr) =>
  fr.evaluate(() => {
    const pre = window.CVPortal.EDITION.storagePrefix;
    const out = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k.indexOf(pre) === 0) out[k] = localStorage.getItem(k);
    }
    return JSON.stringify(out, Object.keys(out).sort());
  });
const memory = (fr) => fr.evaluate(() => JSON.stringify({ draft: window.CVPortal.state.ws.tenant.draft || null, pages: window.CVPortal.state.ws.tenant.pages || null }));
/** The preview layer's frame, once its investor page is drawn. */
async function layer(fr) {
  const el = await fr.waitForSelector('.pv19-layer iframe', { timeout: 8000 });
  const inner = await el.contentFrame();
  await inner.waitForFunction(() => !!(window.CVPortal && window.CVPortal.state && window.CVPortal.state.ws && document.querySelector('#view main')), null, { timeout: 15000 });
  await inner.waitForTimeout(300);
  return inner;
}
const layerInfo = (fr) =>
  fr.evaluate(() => {
    const L0 = document.querySelector('.pv19-layer');
    if (!L0) return null;
    const f = L0.querySelector('iframe');
    const r = f.getBoundingClientRect();
    const back = L0.querySelector('[data-action="preview-close"]');
    return { bar: (L0.querySelector('.pv19-bar-text') || { textContent: '' }).textContent.replace(/\s+/g, ' ').trim(), back: back ? back.textContent.replace(/\s+/g, ' ').trim() : '', w: r.width, h: r.height, vw: innerWidth, vh: innerHeight, active: window.CVPortal.preview19 && typeof window.CVPortal.preview19.active === 'function' ? window.CVPortal.preview19.active() : null };
  });
/** What a preview frame shows: role, viewer, route, header colour class, the panel radius, its text. */
const seen = (inner) =>
  inner.evaluate(() => {
    const NS = window.CVPortal;
    const ip = document.querySelector('.ip') || document.querySelector('.pt-auth');
    // the Header color: plans 19-31 and 19-43 moved it from the frame's ip-hc-<nav> to the body's lay-hc-<nav> (frame.js applyBody)
    const hc = Array.from(document.body.classList).find((c) => /^lay-hc-/.test(c)) || '';
    return { role: NS.state.role, viewer: NS.state.viewer, route: NS.state.route, hc, framed: !!document.querySelector('.ip'), radius: ip ? getComputedStyle(ip).getPropertyValue('--radius-panel').trim() : '', text: document.body.innerText };
  });
async function back(fr) {
  await T.press(fr, '.pv19-layer [data-action="preview-close"]');
  await fr.waitForTimeout(300);
}
async function common(check, A, fr, label) {
  await fr.evaluate(() => document.getElementById('demo') && (document.getElementById('demo').style.display = 'none'));
  const fails = await lib19.floors(fr, { allow24: ['input[type="checkbox"]'] });
  await fr.evaluate(() => document.getElementById('demo') && (document.getElementById('demo').style.display = ''));
  check(`${label}: 19-UI-SPEC §15 floors`, fails.length === 0, fails);
  const v = X.noVendor(await fr.evaluate(() => document.body.innerText));
  check(`${label}: no vendor, model or library name on screen`, v.ok, v.hits.slice(0, 5));
}
/** The tiles of the Preview section: [{ name, open, src, mail }]. */
const tiles = (fr) =>
  fr.evaluate(() =>
    Array.from(document.querySelectorAll('#view .pv19-tile')).map((t) => ({
      name: (t.querySelector('.pv19-name') || { textContent: '' }).textContent.replace(/\s+/g, ' ').trim(),
      open: !!t.querySelector('[data-action="preview-open"]') && t.querySelector('[data-action="preview-open"]').textContent.trim(),
      title: (t.querySelector('iframe') || { title: '' }).title,
      mail: !!t.querySelector('iframe[data-pv19-mail]'),
      left: Math.round(t.getBoundingClientRect().left)
    }))
  );
/** Loads tile i (scrolls it into view) and reads it. */
async function tileSeen(fr, i) {
  await fr.evaluate((i) => document.querySelectorAll('#view .pv19-tile')[i].scrollIntoView({ block: 'center' }), i);
  const h = await fr.waitForSelector(`#view .pv19-tile:nth-of-type(${i + 1}) iframe`);
  const inner = await h.contentFrame();
  await inner.waitForFunction(() => !!(window.CVPortal && window.CVPortal.state && window.CVPortal.state.ws && document.querySelector('#view main')), null, { timeout: 20000 });
  await inner.waitForTimeout(250);
  return { inner, s: await seen(inner) };
}
/** What the page expects: the chosen investor, the offerings they hold, whether activation, e-sign and data room exist. */
const expected = (fr) =>
  fr.evaluate(() => {
    const NS = window.CVPortal;
    const ws = NS.state.ws;
    const chosen = (NS.state.ui.previewAs && NS.state.ui.previewAs !== 'new' && NS.state.ui.previewAs) || (ws.investors.find((i) => i.onboarding.status === 'complete') || ws.investors[0]).id;
    const v = NS.investorView ? NS.investorView(ws, chosen) : null;
    const held = v ? v.positions.map((p) => p.offering.name) : [];
    const t = NS.studio.draft.applied();
    const custom = (Array.isArray((t.pages || {}).custom) ? t.pages.custom : []).filter((c) => c && (t.pages.published || {})['custom:' + c.slug]).map((c) => c.name);
    const esign = NS.esign && NS.esign.pendingFor ? ws.investors.some((i) => NS.esign.pendingFor(ws, i.id).length) : false;
    return { chosen, held, custom, pending: ws.investors.some((i) => i.onboarding.status !== 'complete'), room: !!(NS.views.room && NS.views.room.render && NS.views.room.after), esign };
  });

/* ---------- every tile in view at once (fix-pv19-tiles) ---------- */
// Errors inside a tile frame are caught by this init script in every frame (window.__pv19e), next to the page's own pageerror.
const ERR_INIT = () => {
  window.__pv19e = [];
  window.addEventListener('error', (e) => window.__pv19e.push(String((e.error && e.error.message) || e.message)));
  window.addEventListener('unhandledrejection', (e) => window.__pv19e.push('rejection: ' + String(e.reason && e.reason.message ? e.reason.message : e.reason)));
};
// The one answer at 400 or above the served preview gets by design, whatever the loading: the firm has no sign-in picture
// (server/lib/workspace.mjs brandPicture answers 404). The Messages tile no longer asks GET /v1/my-inbox (investor-only,
// server/lib/roles.mjs) with the Owner's session: a preview reads the workspace copy (inbox-ui.js mineOn). Any other
// answer at 400 or above fails.
const DESIGNED = [/^404 \/v1\/workspace\/brand\/picture\?workspace=[a-z0-9-]+$/];
/** Watches a context: every request that failed, every response >= 400 (DESIGNED aside), every page error. */
function watchAll(context, page) {
  const bad = { failed: [], status: [], errors: [] };
  context.on('requestfailed', (r) => bad.failed.push(`${r.failure() ? r.failure().errorText : 'failed'} ${r.url().replace(/^https?:\/\/[^/]+/, '')}`));
  context.on('response', (r) => {
    const u = `${r.status()} ${r.url().replace(/^https?:\/\/[^/]+/, '')}`;
    if (r.status() >= 400 && !DESIGNED.some((re) => re.test(u))) bad.status.push(u);
  });
  page.on('pageerror', (e) => bad.errors.push(String(e && e.message ? e.message : e)));
  return bad;
}
/**
 * Opens Preview > See it across the portal in `fr` (the viewport already tall enough for every tile), waits until every
 * tile frame has drawn (an investor page: CVPortal.state.ws and #view main; the email: its body), and checks every tile
 * was in view, nothing failed and no frame threw. Returns the time from opening the section to the last tile drawn.
 */
async function allTiles(check, page, fr, bad, label) {
  const t0 = Date.now();
  await tab(fr, 'preview');
  const geo = await fr.evaluate(() => Array.from(document.querySelectorAll('#view .pv19-tile')).map((t) => ({ k: t.getAttribute('data-surface'), mail: !!t.querySelector('iframe[data-pv19-mail]'), b: Math.round(t.getBoundingClientRect().bottom), vh: innerHeight })));
  check(`${label}: every tile (${geo.length}) is in view at once`, geo.length >= 10 && geo.every((g) => g.b <= g.vh), geo.filter((g) => g.b > g.vh));
  const n = geo.length;
  const state = {};
  let ms = -1;
  const until = Date.now() + 90000;
  while (Date.now() < until) {
    const hs = await fr.$$('#view .pv19-tile iframe');
    for (let i = 0; i < hs.length && i < n; i++) {
      const key = geo[i].k;
      if (state[key] === true) continue;
      const inner = await hs[i].contentFrame();
      state[key] =
        !!inner &&
        (await inner
          .evaluate((mail) => (mail ? !!(document.body && document.body.children.length) : !!(window.CVPortal && window.CVPortal.state && window.CVPortal.state.ws && document.querySelector('#view main'))), geo[i].mail)
          .catch(() => false));
    }
    if (hs.length === n && Object.keys(state).length === n && Object.values(state).every(Boolean)) {
      ms = Date.now() - t0;
      break;
    }
    await fr.waitForTimeout(100);
  }
  check(`${label}: every tile frame finished drawing`, ms >= 0, Object.keys(state).filter((k) => !state[k]));
  await fr.waitForTimeout(500);
  const inside = [];
  for (const h of await fr.$$('#view .pv19-tile iframe')) {
    const inner = await h.contentFrame();
    const e = inner ? await inner.evaluate(() => (window.__pv19e || []).slice()).catch(() => []) : [];
    e.forEach((x) => inside.push(x));
  }
  check(`${label}: no request failed`, bad.failed.length === 0, bad.failed.slice(0, 15));
  check(`${label}: no response at 400 or above`, bad.status.length === 0, bad.status.slice(0, 15));
  check(`${label}: no page error in the page or its tile frames`, bad.errors.length === 0 && inside.length === 0, bad.errors.concat(inside).slice(0, 15));
  console.log(`MEASURED ${label}: last tile drawn ${ms} ms after the section opened (${n} tiles; failed ${bad.failed.length}, errors ${bad.errors.length + inside.length})`);
  return ms;
}
const TALL = { desktop: { width: 1280, height: 4000 }, phone: { width: 390, height: 6000 } };

const parts = {
  async grid({ check, S }) {
    for (const size of ['desktop', 'phone']) {
      const { A, fr } = await studio(S, size);
      try {
        await tab(fr, 'preview');
        const head = await fr.evaluate(() => {
          const p = document.querySelector('#view #st-preview-across');
          return p ? { h2: (p.querySelector('h2') || { textContent: '' }).textContent.trim(), hint: (p.querySelector('.cs-hint') || { textContent: '' }).textContent.trim() } : null;
        });
        check(`${size}: Preview › the heading "${copy.seeAcross}" and "${copy.previewSub}"`, !!head && head.h2 === copy.seeAcross && head.hint === copy.previewSub, head);
        const e = await expected(fr);
        const want = ['Sign-in', 'Home'].concat(e.held, ['Documents', 'Distributions', 'Messages', 'Account and security', 'Invitation email', 'Updates'], e.room ? ['Data room'] : [], e.pending ? ['Account activation'] : [], e.esign ? ['E-sign signer view'] : [], e.custom);
        const got = await tiles(fr);
        const names = got.map((t) => t.name);
        check(`${size}: one tile per surface (${want.length})`, JSON.stringify(names.slice().sort()) === JSON.stringify(want.slice().sort()), { got: names, want });
        check(`${size}: each tile has its name, "Open" and a frame titled by its surface`, got.length > 0 && got.every((t) => t.open === copy.open && t.title.indexOf(t.name) === 0), got);
        const cols = new Set(got.map((t) => t.left)).size;
        check(`${size}: ${size === 'phone' ? 2 : 3} columns`, cols === (size === 'phone' ? 2 : 3), cols);
        // every framed tile shows the draft
        for (let i = 0; i < got.length; i++) {
          const name = got[i].name;
          if (got[i].mail) continue;
          const { s } = await tileSeen(fr, i);
          const tpl = TEMPLATE_NAMES.filter((n) => s.text.indexOf(n) >= 0);
          const v = X.noVendor(s.text);
          check(`${size} ${name}: no template name and no vendor name in the investor surface`, tpl.length === 0 && v.ok, { tpl, vendor: v.hits.slice(0, 3) });
          if (FRAMED.indexOf(name) >= 0 || e.held.indexOf(name) >= 0) check(`${size} ${name}: the investor frame with the draft's graphite header and square corners`, s.framed && s.hc === 'lay-hc-graphite' && s.radius === '4px', { hc: s.hc, radius: s.radius, route: s.route });
          if (name === 'Sign-in') check(`${size} Sign-in: the sign-in page with the draft's graphite header`, s.route === 'sign-in' && s.hc === 'lay-hc-graphite', { route: s.route, hc: s.hc });
        }
        await T.quiet(check, A, fr);
      } finally {
        await A.context.close();
      }
    }
  },

  async open({ check, S }) {
    const { A, fr } = await studio(S, 'desktop');
    try {
      await tab(fr, 'preview');
      const e = await expected(fr);
      await T.press(fr, '#view .pv19-tile[data-surface="home"] [data-action="preview-open"]');
      const inner = await layer(fr);
      const li = await layerInfo(fr);
      check('Open on Home: a layer the size of the window', !!li && Math.abs(li.w - li.vw) <= 1 && li.h >= li.vh - 120, li);
      const s = await seen(inner);
      check(`Home as the investor chosen in Preview as (${e.chosen}), with the draft's graphite header and square corners`, s.role === 'investor' && s.viewer === e.chosen && s.route === 'overview' && s.hc === 'lay-hc-graphite' && s.radius === '4px', { role: s.role, viewer: s.viewer, route: s.route, hc: s.hc, radius: s.radius });
      await back(fr);
      const after = await fr.evaluate(() => ({ layer: !!document.querySelector('.pv19-layer'), route: window.CVPortal.state.route, studio: !!document.querySelector('#view .st-tabs') }));
      check('Back closes the layer; the studio is there', !after.layer && after.route === 'console-brand' && after.studio, after);
      await T.quiet(check, A, fr);
    } finally {
      await A.context.close();
    }
  },

  async 'preview-as'({ check, S }) {
    const { A, fr } = await studio(S, 'desktop');
    try {
      const who = await fr.evaluate(() => {
        const ws = window.CVPortal.state.ws;
        const i = ws.investors.find((x) => x.title === 'Davis Family Trust') || ws.investors[0];
        return { id: i.id, title: i.title };
      });
      await fr.selectOption('#view #st-preview-as', who.id);
      const inner = await layer(fr);
      const li = await layerInfo(fr);
      check(`the bar reads "${copy.previewBar}" with "${copy.backToStudio}"`, !!li && li.bar === copy.previewBar && li.back === copy.backToStudio, li);
      check('NS.preview19.active() is true while it is open', !!li && li.active === true, li && li.active);
      const s = await seen(inner);
      check(`${who.title}'s Home with the draft's graphite header`, s.role === 'investor' && s.viewer === who.id && s.route === 'overview' && s.hc === 'lay-hc-graphite', { role: s.role, viewer: s.viewer, route: s.route, hc: s.hc });
      await back(fr);
      const st = await fr.evaluate(() => ({ layer: !!document.querySelector('.pv19-layer'), route: window.CVPortal.state.route, studio: !!document.querySelector('#view .st-tabs'), active: window.CVPortal.preview19.active() }));
      check('Back returns to the studio', !st.layer && st.route === 'console-brand' && st.studio && st.active === false, st);
      await fr.selectOption('#view #st-preview-as', 'new');
      const inner2 = await layer(fr);
      const s2 = await seen(inner2);
      check('"a new investor, before sign-in": the sign-in page, no investor chosen, the draft header colour', s2.route === 'sign-in' && !s2.viewer && s2.hc === 'lay-hc-graphite', { route: s2.route, viewer: s2.viewer, hc: s2.hc });
      await back(fr);
      await fr.evaluate((id) => window.CVPortal.preview19.open({ investorId: id, route: 'documents', from: 'editor' }), who.id);
      const inner3 = await layer(fr);
      const li3 = await layerInfo(fr);
      const s3 = await seen(inner3);
      check(`from the page creator: "${copy.previewBack}", the chosen route`, !!li3 && li3.back === copy.previewBack && li3.bar === copy.previewBar && s3.route === 'documents', { li3, route: s3.route });
      await fr.evaluate(() => window.CVPortal.preview19.close());
      check('close() closes it; active() false', await fr.evaluate(() => !document.querySelector('.pv19-layer') && window.CVPortal.preview19.active() === false));
      await T.quiet(check, A, fr);
    } finally {
      await A.context.close();
    }
  },

  async readonly({ check, S }) {
    // the browser preview
    const { A, fr } = await studio(S, 'desktop');
    try {
      await fr.waitForTimeout(400);
      const before = await stored(fr);
      const mem0 = await memory(fr);
      const who = await fr.evaluate(() => {
        const ws = window.CVPortal.state.ws;
        const i = ws.investors.find((x) => x.title === 'Davis Family Trust') || ws.investors.find((x) => x.onboarding.status === 'complete');
        return i.id;
      });
      await fr.selectOption('#view #st-preview-as', who);
      const inner = await layer(fr);
      const acted = [];
      if (await inner.locator('[data-action="notice-dismiss"]').count()) {
        await T.press(inner, '[data-action="notice-dismiss"]');
        acted.push('Dismiss');
      }
      if (await inner.locator('[data-action="notice-open"]').count()) {
        await T.press(inner, '[data-action="notice-open"]');
        acted.push('View documents');
      }
      await inner.evaluate(() => (location.hash = 'documents'));
      await inner.waitForTimeout(300);
      const cat = await inner.evaluate(() => {
        const el = document.querySelector('select[data-change="doc-cat"]');
        if (!el || el.options.length < 2) return '';
        el.value = el.options[1].value;
        el.dispatchEvent(new Event('change', { bubbles: true }));
        return el.value;
      });
      if (cat) acted.push('Documents filter');
      await inner.evaluate(() => (location.hash = 'distributions'));
      await inner.waitForTimeout(300);
      const yr = await inner.evaluate(() => {
        const el = document.querySelector('select[data-change="dist-year"], select[data-change="dist-off"]');
        if (!el || el.options.length < 2) return '';
        el.value = el.options[1].value;
        el.dispatchEvent(new Event('change', { bubbles: true }));
        return el.value;
      });
      if (yr) acted.push('Distributions filter');
      // the app's own save and storage calls, as any module would make them
      const calls = await inner.evaluate(async () => {
        const NS = window.CVPortal;
        NS.state.ws.tenant.name = 'Changed in a preview';
        NS.app.save(true);
        NS.app.save();
        NS.workspace.save(NS.state.ws, true);
        NS.store.set('ws:' + NS.state.ws.tenant.id, NS.state.ws);
        NS.store.set('active', 'nobody');
        await new Promise((r) => setTimeout(r, 500));
        return true;
      });
      check(`interacted in Preview as: ${acted.join(', ')}; the app's save and storage calls made`, acted.length >= 3 && calls, acted);
      await back(fr);
      // every tile of the Preview section: the same save and storage calls
      await tab(fr, 'preview');
      const n = await fr.evaluate(() => document.querySelectorAll('#view .pv19-tile iframe:not([data-pv19-mail])').length);
      let ran = 0;
      for (let i = 0; i < (await tiles(fr)).length; i++) {
        const t = (await tiles(fr))[i];
        if (t.mail) continue;
        const { inner: f } = await tileSeen(fr, i);
        await f.evaluate(() => {
          const NS = window.CVPortal;
          NS.state.ws.tenant.name = 'Changed in a tile';
          NS.app.save(true);
          NS.workspace.save(NS.state.ws, true);
          NS.store.set('ws:' + NS.state.ws.tenant.id, NS.state.ws);
        });
        ran++;
      }
      await fr.waitForTimeout(500);
      check(`the save and storage calls made in every tile (${ran} of ${n})`, ran === n && n > 0, { ran, n });
      const after = await stored(fr);
      check("the stored workspace is byte-identical before and after (every key of the edition's storage)", after === before, { before: before.length, after: after.length });
      check('tenant.draft and the published pages are unchanged in memory', (await memory(fr)) === mem0);
      await T.quiet(check, A, fr);
    } finally {
      await A.context.close();
    }
    // served
    const { servedPortal, letters } = require(path.join(X.ROOT, '.planning/phases/15-security/checks/lib15.js'));
    const srv = await servedPortal();
    let B = null;
    try {
      const up = await srv.signUp('Harbor Ridge Capital', 'pat@harborridge.example', letters(16));
      const cookie = await srv.fullSession(up.cookie);
      B = await srv.open(S, cookie);
      const page = B.page;
      await page.goto(srv.base + '/#console');
      await page.waitForFunction((id) => !!(window.CVPortal && window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === id && document.querySelector('#view h1, #view h2')), up.workspace, { timeout: 20000 });
      const inv = await page.evaluate(() => {
        const NS = window.CVPortal;
        const seed = NS.seedWorkspace(NS.TENANTS.find((t) => t.id === 'kestrel-bay'));
        const ws = NS.state.ws;
        ws.offerings = JSON.parse(JSON.stringify(seed.offerings));
        ws.investors.push(JSON.parse(JSON.stringify(seed.investors.find((i) => i.onboarding.status === 'complete'))));
        NS.app.save(true);
        return ws.investors[ws.investors.length - 1].id;
      });
      await page.evaluate(() => (location.hash = 'console-brand'));
      await page.waitForSelector('#view .st-tabs', { timeout: 15000 });
      await page.evaluate(() => {
        window.CVPortal.studio.draft.set('theme.nav', 'graphite');
        window.CVPortal.studio.draft.set('radius', 'sharp');
        window.CVPortal.app.render();
      });
      await page.waitForTimeout(1500);
      const get0 = await srv.call('GET', '/v1/workspace', { cookie });
      const writes = [];
      B.context.on('request', (r) => {
        if (r.url().indexOf(srv.base + '/v1/') === 0 && r.method() !== 'GET' && r.method() !== 'HEAD') writes.push(`${r.method()} ${r.url().slice(srv.base.length)}`);
      });
      await page.selectOption('#view #st-preview-as', inv);
      const inner = await layer(page.mainFrame());
      const s = await seen(inner);
      check('served: Preview as opens the investor with the draft header', s.viewer === inv && s.hc === 'lay-hc-graphite', { viewer: s.viewer, hc: s.hc });
      await inner.evaluate(() => {
        const NS = window.CVPortal;
        NS.state.ws.tenant.name = 'Changed in a served preview';
        NS.app.save(true);
        location.hash = 'documents';
      });
      await inner.waitForTimeout(800);
      await back(page.mainFrame());
      await page.selectOption('#view #st-preview-as', 'new');
      const inner2 = await layer(page.mainFrame());
      const s2 = await seen(inner2);
      check('served: a new investor before sign-in sees the sign-in page with the draft header (the owner stays signed in)', s2.route === 'sign-in' && s2.hc === 'lay-hc-graphite', { route: s2.route, hc: s2.hc });
      await inner2.waitForTimeout(800);
      await back(page.mainFrame());
      await tab(page.mainFrame(), 'preview');
      const tl = await tiles(page.mainFrame());
      for (let i = 0; i < tl.length; i++) if (!tl[i].mail && ['Home', 'Sign-in', 'Documents'].indexOf(tl[i].name) >= 0) await tileSeen(page.mainFrame(), i);
      await page.waitForTimeout(1500);
      const get1 = await srv.call('GET', '/v1/workspace', { cookie });
      check('served: no PUT /v1/workspace and no other write call during the previews', writes.length === 0, writes);
      check('served: the stored workspace is byte-identical before and after', get0.status === 200 && get1.status === 200 && get0.text === get1.text, { before: get0.status, after: get1.status });
      const still = await srv.call('GET', '/v1/auth/me', { cookie });
      check('served: the Owner is still signed in', still.status === 200, still.status);
    } finally {
      if (B) await B.context.close();
      await srv.close();
    }
  },

  async live({ check, S }) {
    const { A, fr } = await studio(S, 'desktop');
    try {
      const inv = await A.context.newPage();
      await inv.goto(`${S.origin}/__frame-host.html`);
      const fr2 = await (await inv.waitForSelector('#art')).contentFrame();
      await fr2.waitForFunction(() => !!(window.CVPortal && window.CVPortal.app && window.CVPortal.state));
      await openAs(fr2, 'investor');
      await fr2.evaluate(() => (location.hash = 'overview'));
      await fr2.waitForSelector('.ip');
      const look = () => fr2.evaluate(() => ({ hc: Array.from(document.body.classList).find((c) => /^lay-hc-/.test(c)), radius: getComputedStyle(document.querySelector('.ip')).getPropertyValue('--radius-panel').trim() }));
      const l0 = await look();
      check('the investor tab, before: the published look (White header, rounded corners)', l0.hc === 'lay-hc-light' && l0.radius !== '4px', l0);
      await fr.selectOption('#view #st-preview-as', await fr.evaluate(() => window.CVPortal.state.ws.investors[0].id));
      await layer(fr);
      const l1 = await look();
      check('the investor tab while Preview as is open: the published look', l1.hc === 'lay-hc-light' && l1.radius === l0.radius, l1);
      await back(fr);
      await tab(fr, 'preview');
      await tileSeen(fr, 1);
      await fr2.evaluate(() => window.CVPortal.app.render());
      const l2 = await look();
      check('the investor tab while the Preview section is open: the published look', l2.hc === 'lay-hc-light' && l2.radius === l0.radius, l2);
      await inv.reload();
      const fr3 = await (await inv.waitForSelector('#art')).contentFrame();
      await fr3.waitForFunction(() => !!(window.CVPortal && window.CVPortal.app && window.CVPortal.state));
      await openAs(fr3, 'investor');
      await fr3.evaluate(() => (location.hash = 'overview'));
      await fr3.waitForSelector('.ip');
      const l3 = await fr3.evaluate(() => ({ hc: Array.from(document.body.classList).find((c) => /^lay-hc-/.test(c)), radius: getComputedStyle(document.querySelector('.ip')).getPropertyValue('--radius-panel').trim(), draft: !!window.CVPortal.state.ws.tenant.draft }));
      check('the investor tab opened again after the previews: the published look', l3.hc === 'lay-hc-light' && l3.radius === l0.radius, l3);
      await inv.close();
      await T.quiet(check, A, fr);
    } finally {
      await A.context.close();
    }
  },

  async email({ check, S }) {
    const { A, fr } = await studio(S, 'desktop');
    try {
      const up = await fr.evaluate(async () => {
        const NS = window.CVPortal;
        const c = document.createElement('canvas');
        c.width = 2400;
        c.height = 800;
        const g = c.getContext('2d');
        g.fillStyle = '#2a4d69';
        g.fillRect(0, 0, 2400, 800);
        g.fillStyle = '#e8d5b7';
        g.fillRect(200, 200, 1200, 400);
        const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.9));
        const rec = await NS.pictures.accept(new File([blob], 'header.jpg', { type: 'image/jpeg' }), 'email');
        NS.studio.draft.set('email.header', rec.id);
        NS.studio.draft.set('email.accent', true);
        const firm = NS.emails.firmFromTenant(NS.studio.draft.applied());
        const live = NS.emails.firmFromTenant(NS.state.ws.tenant);
        NS.app.render();
        return { id: rec.id, rule: firm.accentRule || '', header: !!firm.header, liveHeader: !!live.header, liveRule: live.accentRule || '' };
      });
      check('the draft firm has the header picture and the accent rule; the published firm has neither', up.header && !!up.rule && !up.liveHeader && !up.liveRule, up);
      const reqs = [];
      A.context.on('request', (r) => reqs.push(r.url()));
      await tab(fr, 'preview');
      await fr.waitForFunction(() => {
        const f = document.querySelector('#view iframe[data-pv19-mail]');
        return !!(f && f.contentDocument && f.contentDocument.querySelector('img[width="600"]'));
      }, null, { timeout: 10000 });
      const m = await fr.evaluate(() => {
        const f = document.querySelector('#view iframe[data-pv19-mail]');
        const d = f.contentDocument;
        const img = d.querySelector('img[width="600"]');
        return { src: f.getAttribute('src') || '', head: img ? img.getAttribute('src').slice(0, 30) : '', loaded: img ? img.complete && img.naturalWidth > 0 : false, html: d.documentElement.outerHTML, tile: f.closest('.pv19-tile').querySelector('.pv19-name').textContent.trim() };
      });
      check('the Invitation email tile is an iframe of a blob: URL', m.tile === 'Invitation email' && m.src.indexOf('blob:') === 0, { tile: m.tile, src: m.src.slice(0, 12) });
      check('it draws the draft header picture from a data: URL', /^data:image\/jpeg;base64,/.test(m.head) && m.loaded, { head: m.head, loaded: m.loaded });
      check('it draws the draft accent rule', !!up.rule && m.html.indexOf(up.rule) >= 0, up.rule);
      const v = X.noVendor(await fr.evaluate(() => document.querySelector('#view iframe[data-pv19-mail]').contentDocument.body.innerText));
      check('the email tile names no vendor', v.ok, v.hits.slice(0, 3));
      const pic = reqs.filter((u) => /pic-|\/pictures\//.test(u));
      check('the email tile makes no picture request', pic.length === 0, pic);
      await T.quiet(check, A, fr);
    } finally {
      await A.context.close();
    }
  },

  // every tile in view at once, browser preview and served, at 1280 and 390: nothing refused, every tile drawn
  async alltiles({ check, S }) {
    for (const size of ['desktop', 'phone']) {
      const { A } = await X.framedAt(S, size, { page: 'diy.html', freeze: '2026-12-07' });
      try {
        await A.context.addInitScript(ERR_INIT);
        await A.page.setViewportSize(TALL[size]);
        const { fr } = await studio(S, size, A);
        const bad = watchAll(A.context, A.page);
        await allTiles(check, A.page, fr, bad, `browser preview ${size}`);
      } finally {
        await A.context.close();
      }
    }
    const { servedPortal, letters } = require(path.join(X.ROOT, '.planning/phases/15-security/checks/lib15.js'));
    const srv = await servedPortal();
    try {
      const up = await srv.signUp('Harbor Ridge Capital', 'pat@harborridge.example', letters(16));
      const cookie = await srv.fullSession(up.cookie);
      for (const size of ['desktop', 'phone']) {
        const B = await srv.open(S, cookie, size === 'phone' ? { context: X.PHONE } : {});
        try {
          await B.context.addInitScript(ERR_INIT);
          const page = B.page;
          await page.setViewportSize(TALL[size]);
          const ready = () => page.waitForFunction((id) => !!(window.CVPortal && window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === id && document.querySelector('#view h1, #view h2')), up.workspace, { timeout: 20000 });
          await page.goto(srv.base + '/#console');
          await ready();
          const seeded = await page.evaluate(() => {
            const NS = window.CVPortal;
            const ws = NS.state.ws;
            if (ws.offerings.length) return false;
            const seed = NS.seedWorkspace(NS.TENANTS.find((t) => t.id === 'kestrel-bay'));
            ws.offerings = JSON.parse(JSON.stringify(seed.offerings));
            ws.investors.push(JSON.parse(JSON.stringify(seed.investors.find((i) => i.onboarding.status === 'complete'))));
            NS.app.save(true);
            return true;
          });
          if (seeded) {
            await page.waitForTimeout(1500);
            await page.reload();
            await ready();
          }
          await page.evaluate(() => (location.hash = 'console-brand'));
          await page.waitForSelector('#view .st-tabs', { timeout: 15000 });
          await page.evaluate(() => {
            window.CVPortal.studio.draft.set('theme.nav', 'graphite');
            window.CVPortal.app.render();
          });
          const bad = watchAll(B.context, page);
          await allTiles(check, page, page.mainFrame(), bad, `served ${size}`);
        } finally {
          await B.context.close();
        }
      }
    } finally {
      await srv.close();
    }
  },

  async floors({ check, S }) {
    for (const size of ['desktop', 'phone']) {
      const { A, fr } = await studio(S, size);
      try {
        await tab(fr, 'preview');
        await common(check, A, fr, `Preview section ${size}`);
        await fr.evaluate(() => window.CVPortal.preview19.open({ investorId: window.CVPortal.state.ws.investors[0].id, route: 'overview', from: 'studio' }));
        const inner = await layer(fr);
        // the bar is this document (its one control, Back, and the frame); the previewed page is the frame's document:
        // the page-wide floors on the bar's document, the back link's ring, and every floor on the page shown in the frame
        await fr.evaluate(() => document.getElementById('demo') && (document.getElementById('demo').style.display = 'none'));
        const fails = await lib19.floors(fr, { focus: false });
        const ring = await fr.evaluate(() => {
          const b = document.querySelector('.pv19-layer [data-action="preview-close"]');
          b.blur();
          b.focus();
          const s = getComputedStyle(b);
          const r = b.getBoundingClientRect();
          return { style: s.outlineStyle, width: parseFloat(s.outlineWidth) || 0, h: r.height, w: r.width };
        });
        check(`the preview bar ${size}: 19-UI-SPEC §15 floors on the bar's document`, fails.length === 0, fails);
        check(`the preview bar ${size}: Back shows a 2px focus ring and is at least 44px high`, ring.style !== 'none' && ring.width >= 2 && ring.h >= 44, ring);
        const inFails = await lib19.floors(inner, {});
        check(`the page in the preview ${size}: 19-UI-SPEC §15 floors`, inFails.length === 0, inFails);
        await fr.evaluate(() => document.getElementById('demo') && (document.getElementById('demo').style.display = ''));
        await back(fr);
        await T.quiet(check, A, fr);
      } finally {
        await A.context.close();
      }
    }
  }
};

X.notePhone();
L.runParts(parts, { name: 'PREVIEW19', unit: 'parts', flag: '--only', browser: true });
