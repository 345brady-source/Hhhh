// gate: browser
// last "PAGESADMIN19: PASS (parts run: 8)"
// Plan 19-18 (BR-15, BR-16, BR-17, BR-19, BR-20, BR-24, BR-25, BR-28): the Pages section's own panels of the self-serve Brand
// Studio (Portal and brand on diy.html), as the Owner of Ashwell Ridge (Kestrel Bay when tenants.js has no Ashwell Ridge), in
// lib18.framedAt (the sandboxed frame that refuses every connection). The sample investor is a second tab of the same
// browser context (the workspace is the context's storage, as STUDIO19's draft part reads it). Words are read against
// 19-UI-SPEC §14 through lib19.copy.
// Amended by 19-26 ("Supersedes and amends", 2026-12-08): the Templates panel is replaced by Brand Studio › Theme › Layout
// (19-30) and is not built here; part template checks that it is not drawn and that the Layout panel holds the choice.
// Parts:
//   template       no "Start from a template" panel and no pc-template control in any studio section; Theme › Layout holds
//                  the ten layout cards (19-30); the Pages panels in plan order: Every investor page, Custom pages, Sign-in
//                  and invitations, Investor home page, Investor onboarding, E-sign signer view, Emails, Support and
//                  disclosures (the page list first, untitled, still §8's nine entries)
//   nav            Every investor page lists the investor menu in today's order; Home first with its Shown fixed on and no
//                  Move up or Move down; no remove control; every label field maxlength 24 (typing 25 keeps 24; 25 forced
//                  is refused with the field's error and nothing stored); rename Distributions to 'Payments', move
//                  Documents above Investments, hide Updates: draft theme.navItems holds them, theme.nav stays a string, the
//                  investor's menu is unchanged before Publish and reads the new order, 'Payments' and no Updates after
//   custom-add     the §14 empty state; Add a page 'About us': draft.custom [{ slug: 'about-us', name: 'About us' }], an
//                  empty PageDoc custom:about-us, a menu entry p-about-us, the page creator opens on
//                  #console-page-custom-about-us; 'About Us' again is refused in the name field's error line with the §14
//                  server sentence ({field} = Page name); Preview › Across the portal shows one About us tile; at 8 pages
//                  Add a page is disabled
//   custom-delete  'About us' added and published: the investor's menu lists it; Delete asks the §14 sentence with Delete page
//                  and Keep page; Keep page keeps it; Delete page removes it from draft.custom and the menu list; after
//                  Publish the investor's menu has no About us and #p-about-us goes to Home
//   signin         'Not set' before a picture; the two 'Arrange this page' links; today's sign-in heading and text fields stay
//                  in Support and disclosures; a picture uploaded and chosen through the chooser: the draft holds its id,
//                  the published tenant does not; Focal point and description opens its editor (alt written); Preview as 'a
//                  new investor, before sign-in' shows the draft picture while a second tab, signed out, shows the published
//                  one; after Publish the signed-out sign-in page shows it with its alt; Remove and Publish: the Home cover
//   emails         the invitation thumbnail with neither set equals emails.js's output for the published firm; an email
//                  header chosen and the accent on: the draft holds both, the thumbnail has the header img and the accent
//                  rule; both unset again: the thumbnail equals the published firm's email again
//   esign          E-sign signer view lists Typeface, Header color, Corners, Color (§8's panel name), each with Shows on including E-sign
//                  signer view and See it across the portal; no field, switch or button of its own
//   floors         §15 floors on the Pages section at 375, 390, 1280, 1440; no vendor name; Staff: the panels are absent
//                  and every key of this plan is refused (the draft unchanged)
//   NODE_PATH=$(npm root -g) node pagesadmin19.js [--only template,nav,custom-add,custom-delete,signin,emails,esign,floors]
// The last line is "PAGESADMIN19: PASS (parts run: N)" or "PAGESADMIN19: FAIL (parts run: N) - <failed parts>".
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
const HEADS = ['Every investor page', 'Custom pages', 'Sign-in and invitations', 'Investor home page', 'Investor onboarding', 'E-sign signer view', 'Emails', 'Support and disclosures'];
const PAGES8 = ['Investor home page', 'Offering pages', 'Every investor page', 'Custom pages', 'Sign-in and invitations', 'Investor onboarding', 'E-sign signer view', 'Emails', 'Support and disclosures'];
const KEYS = ['nav-set', 'page-add', 'page-del', 'page-del-yes', 'signin-picture', 'email-header', 'studio-set'];
const refusedSentence = (field) => copy.TEMPLATES.errServerRefused.replace('{field}', field);

let FILES = null;
async function files() {
  if (!FILES) FILES = await lib19.pictures(fs.mkdtempSync(path.join(os.tmpdir(), 'pagesadmin19-')));
  return FILES;
}

/* ---------- opening ---------- */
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
  if (role === 'investor') return;
  await fr.evaluate(() => (location.hash = 'console-brand'));
  await fr.waitForTimeout(400);
}
const tab = async (fr, key) => {
  await T.press(fr, `#view [data-action="studio-tab"][data-section="${key}"]`);
  await fr.waitForTimeout(250);
};
async function studio(S, size, role) {
  const { A, fr } = await X.framedAt(S, size, { page: 'diy.html', freeze: '2026-12-07' });
  await openAs(fr, role || 'owner');
  if ((role || 'owner') === 'owner') {
    await fr.waitForSelector('#view .st-tabs', { timeout: 8000 }).catch(() => {});
    await tab(fr, 'pages');
  }
  return { A, fr };
}
async function backToPages(fr) {
  await fr.evaluate(() => (location.hash = 'console-brand'));
  await fr.waitForSelector('#view .st-tabs', { timeout: 8000 }).catch(() => {});
  await tab(fr, 'pages');
}
/** A second tab of the same context, as the sample investor. */
async function investor(A, S) {
  const page = await A.context.newPage();
  await page.goto(`${S.origin}/__frame-host.html`);
  const fr = await (await page.waitForSelector('#art')).contentFrame();
  await fr.waitForFunction(() => !!(window.CVPortal && window.CVPortal.app && window.CVPortal.state));
  await openAs(fr, 'investor');
  await fr.waitForTimeout(300);
  return { page, fr };
}
async function reopen(inv) {
  await inv.page.reload();
  const fr = await (await inv.page.waitForSelector('#art')).contentFrame();
  await fr.waitForFunction(() => !!(window.CVPortal && window.CVPortal.app && window.CVPortal.state));
  await openAs(fr, 'investor');
  await fr.evaluate(() => (location.hash = 'overview'));
  await fr.waitForTimeout(400);
  inv.fr = fr;
  return fr;
}
const menu = (fr) => fr.evaluate(() => Array.from(document.querySelectorAll('#pt-nav a:not(.pt-nav-out)')).map((a) => (a.querySelector('.ip-tab-label') || a).textContent.replace(/\s+/g, ' ').trim()));
const draftOf = (fr) => fr.evaluate(() => JSON.parse(JSON.stringify(window.CVPortal.state.ws.tenant.draft || null)));
const dget = (fr, p) => fr.evaluate((p) => window.CVPortal.studio.draft.get(p), p);
const live = (fr, p) => fr.evaluate((p) => { const v = window.CVPortal.app.getPath(window.CVPortal.state.ws.tenant, p); return v === undefined ? null : JSON.parse(JSON.stringify(v)); }, p);
const textOf = (fr, sel) => fr.evaluate((s) => Array.from(document.querySelectorAll(s)).map((e) => e.innerText.replace(/\s+/g, ' ').trim()).join('\n'), sel);
const has = (fr, sel) => fr.locator(sel).count().then((n) => n > 0);
async function publish(fr) {
  await T.press(fr, '#view [data-action="studio-publish"]');
  await fr.waitForTimeout(300);
}
async function common(check, A, fr, label) {
  await fr.evaluate(() => document.getElementById('demo') && (document.getElementById('demo').style.display = 'none'));
  const fails = await lib19.floors(fr, { allow24: ['input[type="checkbox"]'] });
  await fr.evaluate(() => document.getElementById('demo') && (document.getElementById('demo').style.display = ''));
  check(`${label}: 19-UI-SPEC §15 floors`, fails.length === 0, fails.slice(0, 8));
  const v = X.noVendor(await fr.evaluate(() => document.body.innerText));
  check(`${label}: no vendor, model or library name on screen`, v.ok, v.hits.slice(0, 5));
}
const quiet = (check, A, fr) => T.quiet(check, A, fr);
const picIds = (fr) => fr.evaluate(() => (window.CVPortal.studio.draft.get('pictures') || []).map((p) => p && p.id).filter(Boolean));
/** Opens the chooser with the key's button, uploads file there and chooses the new picture; resolves its id. */
async function chooseNew(fr, key, file) {
  const before = await picIds(fr);
  await T.press(fr, `#view [data-action="${key}"][data-op="choose"]`);
  await fr.waitForSelector('#dlg[open] #as-dl-file', { state: 'attached', timeout: 5000 });
  await fr.setInputFiles('#dlg #as-dl-file', [{ name: path.basename(file), mimeType: 'image/png', buffer: fs.readFileSync(file) }]);
  await fr.waitForFunction((n) => (window.CVPortal.studio.draft.get('pictures') || []).length > n, before.length, { timeout: 10000 }).catch(() => {});
  const id = (await picIds(fr)).find((x) => before.indexOf(x) < 0) || '';
  await fr.waitForSelector(`#dlg[open] [data-action="pic-pick"][data-id="${id}"]`, { timeout: 5000 }).catch(() => {});
  if (id && (await has(fr, `#dlg[open] [data-action="pic-pick"][data-id="${id}"]`))) await T.press(fr, `#dlg[open] [data-action="pic-pick"][data-id="${id}"]`);
  await fr.waitForTimeout(400);
  return id;
}

/* ---------- parts ---------- */
async function templatePart({ check, S }) {
  const { A, fr } = await studio(S, 'desktop');
  try {
    const found = [];
    for (const sec of ['assets', 'theme', 'pages', 'preview']) {
      await tab(fr, sec);
      const t = await fr.evaluate(() => ({ text: document.getElementById('view').innerText, keys: document.querySelectorAll('#view [data-action="pc-template"], #view [data-change="pc-template"]').length, panel: !!document.getElementById('st-pages-template') }));
      if (/Start from a template/.test(t.text) || t.keys || t.panel) found.push(sec);
    }
    check('no "Start from a template" panel and no pc-template control in any section (19-26: replaced by Theme › Layout)', found.length === 0, found);
    await tab(fr, 'theme');
    const lays = await fr.locator('#view #st-theme-layout input[type="radio"][name="st-layout"]').count();
    check('Theme › Layout holds the ten layout cards (19-30)', lays === 10, lays);
    await tab(fr, 'pages');
    const heads = await fr.evaluate(() => Array.from(document.querySelectorAll('#view .st-section[data-section="pages"] > .st-panel > .cs-panel-head h2')).map((x) => x.textContent.replace(/\s+/g, ' ').trim()));
    const first = await fr.evaluate(() => { const p = document.querySelector('#view .st-section[data-section="pages"] > .st-panel'); return p ? p.getAttribute('data-panel') : ''; });
    check('the Pages panels in plan order, the page list first', first === 'list' && JSON.stringify(heads) === JSON.stringify(HEADS), { first, heads });
    // the section's page list (19-11) stays §8's nine: this plan's own lists are not read as entries of it
    const list = await fr.evaluate(() => Array.from(document.querySelectorAll('#view .st-pagelist li')).map((li) => (li.querySelector('.st-pagelist-name') || {}).textContent));
    check("the page list is still §8's nine entries", JSON.stringify(list) === JSON.stringify(PAGES8), list);
    await common(check, A, fr, 'template');
    await quiet(check, A, fr);
  } finally {
    await A.context.close();
  }
}

async function navPart({ check, S }) {
  const { A, fr } = await studio(S, 'desktop');
  try {
    const panel = '#view #st-pages-nav';
    check('Pages has the Every investor page panel', await has(fr, panel));
    const routes = () => fr.evaluate(() => Array.from(document.querySelectorAll('#view #st-pages-nav li[data-route]')).map((li) => li.getAttribute('data-route')));
    const want = await fr.evaluate(() => ['overview', 'investments', 'distributions', 'documents', 'updates', 'messages', 'account'].filter((k) => window.CVPortal.views[k]));
    check("the menu in today's order", JSON.stringify(await routes()) === JSON.stringify(want), { got: await routes(), want });
    const home = await fr.evaluate(() => {
      const li = document.querySelector('#view #st-pages-nav li[data-route="overview"]');
      if (!li) return null;
      const shown = li.querySelector('input[type="checkbox"]');
      return { shownEnabled: !!shown && !shown.disabled, shownOn: !!shown && shown.checked, up: !!li.querySelector('[data-dir="up"]:not([disabled])'), down: !!li.querySelector('[data-dir="down"]:not([disabled])') };
    });
    check('Home: Shown fixed on, no Move up or Move down', !!home && !home.shownEnabled && home.shownOn && !home.up && !home.down, home);
    const removers = await fr.evaluate(() => Array.from(document.querySelectorAll('#view #st-pages-nav button')).map((b) => b.textContent.replace(/\s+/g, ' ').trim()).filter((t) => /remove|delete/i.test(t)));
    check('no remove control on a fixed route', removers.length === 0, removers);
    const words = await textOf(fr, panel);
    check('Move up, Move down and Shown on the rows', /Move up/.test(words) && /Move down/.test(words) && /Shown/.test(words), words.slice(0, 300));
    const max = await fr.evaluate(() => Array.from(document.querySelectorAll('#view #st-pages-nav input[type="text"]')).map((i) => i.maxLength));
    check('every label field takes up to 24 characters', max.length === want.length && max.every((m) => m === 24), max);
    // a 25-character label typed: the field keeps 24
    const f = fr.locator('#view #st-pages-nav li[data-route="account"] input[type="text"]');
    await f.fill('');
    await f.pressSequentially('A'.repeat(25));
    const typed = await f.inputValue();
    check('typing 25 characters keeps 24', typed.length === 24, typed.length);
    await fr.evaluate(() => document.activeElement && document.activeElement.blur());
    await fr.waitForTimeout(200);
    // forced past the limit: refused with the field's error, nothing stored
    const forced = await fr.evaluate(() => {
      const el = document.querySelector('#view #st-pages-nav li[data-route="account"] input[type="text"]');
      el.removeAttribute('maxlength');
      el.value = 'B'.repeat(25);
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    });
    await fr.waitForTimeout(250);
    const bad = await fr.evaluate(() => {
      const el = document.querySelector('#view #st-pages-nav li[data-route="account"] input[type="text"]');
      const items = window.CVPortal.studio.draft.get('theme.navItems') || [];
      const acc = items.find((x) => x.route === 'account');
      const err = el && document.getElementById(el.getAttribute('aria-describedby') || '-');
      return { invalid: el && el.getAttribute('aria-invalid'), err: err ? err.textContent.trim() : '', stored: acc ? acc.label : null };
    });
    check('a 25-character label forced in is refused with the field error and not stored', forced && bad.invalid === 'true' && !!bad.err && bad.stored !== 'B'.repeat(25), bad);
    // reset the account label to its default
    const acc = fr.locator('#view #st-pages-nav li[data-route="account"] input[type="text"]');
    await acc.fill('Account');
    await acc.dispatchEvent('change');
    await fr.waitForTimeout(200);
    const inv = await investor(A, S);
    const menu0 = await menu(inv.fr);
    // rename, move, hide
    const dist = fr.locator('#view #st-pages-nav li[data-route="distributions"] input[type="text"]');
    await dist.fill('Payments');
    await dist.dispatchEvent('change');
    await fr.waitForTimeout(200);
    for (let i = 0; i < 2; i++) {
      await T.press(fr, '#view #st-pages-nav li[data-route="documents"] [data-dir="up"]');
      await fr.waitForTimeout(150);
    }
    await T.press(fr, '#view #st-pages-nav li[data-route="updates"] input[type="checkbox"]');
    await fr.waitForTimeout(200);
    const items = await dget(fr, 'theme.navItems');
    const order = (items || []).map((x) => x.route);
    const lab = (r) => ((items || []).find((x) => x.route === r) || {}).label;
    const shown = (r) => ((items || []).find((x) => x.route === r) || {}).shown;
    check("draft theme.navItems: Home, Documents, Investments first; 'Payments'; Updates hidden", JSON.stringify(order.slice(0, 3)) === JSON.stringify(['overview', 'documents', 'investments']) && lab('distributions') === 'Payments' && shown('updates') === false && shown('overview') === true, items);
    check('the rows read in the new order', JSON.stringify((await routes()).slice(0, 3)) === JSON.stringify(['overview', 'documents', 'investments']), await routes());
    const navStr = await dget(fr, 'theme.nav');
    check('theme.nav (the Header color) stays a string', navStr == null || typeof navStr === 'string', navStr);
    check('the published tenant holds no navItems change', JSON.stringify(await live(fr, 'theme.navItems')) !== JSON.stringify(items));
    const menu1 = await menu(inv.fr);
    check("before Publish the investor's menu is unchanged", JSON.stringify(menu1) === JSON.stringify(menu0) && menu1.indexOf('Payments') < 0, { menu0, menu1 });
    await publish(fr);
    const fr2 = await reopen(inv);
    const menu2 = await menu(fr2);
    const expect = ['Home', 'Documents', 'Investments', 'Payments'];
    check("after Publish the investor's menu reads Home, Documents, Investments, Payments, with no Updates", JSON.stringify(menu2.slice(0, 4)) === JSON.stringify(expect) && menu2.indexOf('Updates') < 0, menu2);
    const v = X.noVendor(await fr2.evaluate(() => document.body.innerText));
    check('investor home: no vendor or template name', v.ok, v.hits.slice(0, 5));
    await inv.page.close();
    await common(check, A, fr, 'nav');
    await quiet(check, A, fr);
  } finally {
    await A.context.close();
  }
}

async function addPage(fr, name) {
  const f = fr.locator('#view #pa-page-name');
  await f.fill(name);
  await T.press(fr, '#view [data-action="page-add"]');
  await fr.waitForTimeout(350);
}

async function customAddPart({ check, S }) {
  const { A, fr } = await studio(S, 'desktop');
  try {
    const panel = '#view #st-pages-custom';
    check('Pages has the Custom pages panel', await has(fr, panel));
    const words = await textOf(fr, panel);
    check('the §14 empty state, word for word', words.indexOf(copy.TEMPLATES.emptyPages) >= 0, words.slice(0, 300));
    const max = await fr.evaluate(() => (document.getElementById('pa-page-name') || {}).maxLength);
    check('the page name takes up to 40 characters', max === 40, max);
    await addPage(fr, 'About us');
    const d = await fr.evaluate(() => ({ custom: window.CVPortal.studio.draft.get('pages.custom'), doc: window.CVPortal.studio.draft.get('pages.custom:about-us'), nav: window.CVPortal.studio.draft.get('theme.navItems'), hash: location.hash }));
    check("Add a page 'About us': draft.custom [{ slug: 'about-us', name: 'About us' }]", JSON.stringify(d.custom) === JSON.stringify([{ slug: 'about-us', name: 'About us' }]), d.custom);
    check('an empty PageDoc custom:about-us in the draft', !!d.doc && d.doc.version === 1 && d.doc.page === 'custom:about-us' && Array.isArray(d.doc.blocks) && d.doc.blocks.length === 0, d.doc);
    check('a menu entry p-about-us (About us, shown)', Array.isArray(d.nav) && d.nav.some((x) => x.route === 'p-about-us' && x.label === 'About us' && x.shown === true), d.nav);
    check('the page creator opens on #console-page-custom-about-us', d.hash === '#console-page-custom-about-us', d.hash);
    await fr.waitForSelector('#view .pc', { timeout: 8000 }).catch(() => {});
    check('the page creator is drawn', await has(fr, '#view .pc'));
    check('the published tenant has no custom page yet', !(await live(fr, 'pages.custom')));
    await backToPages(fr);
    await addPage(fr, 'About Us');
    const r = await fr.evaluate(() => {
      const el = document.getElementById('pa-page-name');
      const err = document.getElementById('pa-page-name-err');
      return { invalid: el && el.getAttribute('aria-invalid'), err: err && !err.hidden ? err.textContent.trim() : '', custom: window.CVPortal.studio.draft.get('pages.custom'), hash: location.hash };
    });
    check("'About Us' again: refused in the name field's error line with the §14 server sentence", r.invalid === 'true' && r.err === refusedSentence('Page name') && r.custom.length === 1 && r.hash === '#console-brand', r);
    // Preview › Across the portal: one tile for the new page
    await tab(fr, 'preview');
    await fr.waitForTimeout(400);
    const tiles = await fr.evaluate(() => Array.from(document.querySelectorAll('#view li.pv19-tile')).filter((li) => (li.querySelector('.pv19-name') || {}).textContent === 'About us').length);
    check('Preview › Across the portal shows one About us tile', tiles === 1, tiles);
    await tab(fr, 'pages');
    for (const n of ['Track record', 'Team', 'FAQ', 'Our approach', 'Press', 'Careers', 'Contact']) {
      await addPage(fr, n);
      await backToPages(fr);
    }
    const eight = await fr.evaluate(() => ({ n: (window.CVPortal.studio.draft.get('pages.custom') || []).length, disabled: !!(document.querySelector('#view [data-action="page-add"]') || {}).disabled }));
    check('at 8 pages Add a page is disabled', eight.n === 8 && eight.disabled, eight);
    await common(check, A, fr, 'custom-add');
    await quiet(check, A, fr);
  } finally {
    await A.context.close();
  }
}

async function customDeletePart({ check, S }) {
  const { A, fr } = await studio(S, 'desktop');
  try {
    await addPage(fr, 'About us');
    await backToPages(fr);
    await publish(fr);
    check('published: tenant.pages.custom holds About us', JSON.stringify(await live(fr, 'pages.custom')) === JSON.stringify([{ slug: 'about-us', name: 'About us' }]), await live(fr, 'pages.custom'));
    const inv = await investor(A, S);
    await inv.fr.evaluate(() => (location.hash = 'overview'));
    await inv.fr.waitForTimeout(300);
    check("the investor's menu lists About us", (await menu(inv.fr)).indexOf('About us') >= 0, await menu(inv.fr));
    const del = '#view #st-pages-custom [data-action="page-del"][data-slug="about-us"]';
    check('a Delete control on the page row', await has(fr, del));
    await T.press(fr, del);
    await fr.waitForSelector('#dlg[open]', { timeout: 4000 }).catch(() => {});
    const dlg = await fr.evaluate(() => ({ text: document.getElementById('dlg').innerText.replace(/\s+/g, ' ').trim(), buttons: Array.from(document.querySelectorAll('#dlg button')).map((b) => b.textContent.replace(/\s+/g, ' ').trim()) }));
    const ask = copy.TEMPLATES.deletePageAsk.replace('{name}', 'About us');
    check('the dialog: "' + ask + '" [Delete page] [Keep page]', dlg.text.indexOf(ask) >= 0 && dlg.buttons.indexOf(copy.TEMPLATES.deletePageYes) >= 0 && dlg.buttons.indexOf(copy.TEMPLATES.deletePageNo) >= 0, dlg);
    await T.press(fr, `#dlg button:has-text("${copy.TEMPLATES.deletePageNo}")`);
    await fr.waitForTimeout(200);
    check('Keep page keeps it', !(await fr.evaluate(() => document.getElementById('dlg').open)) && (await dget(fr, 'pages.custom')).length === 1);
    await T.press(fr, del);
    await fr.waitForSelector('#dlg[open]', { timeout: 4000 }).catch(() => {});
    await T.press(fr, '#dlg [data-action="page-del-yes"]');
    await fr.waitForTimeout(300);
    const after = await fr.evaluate(() => ({ custom: window.CVPortal.studio.draft.get('pages.custom'), nav: (window.CVPortal.studio.draft.get('theme.navItems') || []).map((x) => x.route) }));
    check('Delete page removes it from draft.custom and the menu list', Array.isArray(after.custom) && after.custom.length === 0 && after.nav.indexOf('p-about-us') < 0, after);
    check("before Publish the investor's menu still lists About us", (await menu(inv.fr)).indexOf('About us') >= 0);
    await publish(fr);
    const fr2 = await reopen(inv);
    check("after Publish the investor's menu has no About us", (await menu(fr2)).indexOf('About us') < 0, await menu(fr2));
    await fr2.evaluate(() => (location.hash = 'p-about-us'));
    await fr2.waitForTimeout(500);
    const hash = await fr2.evaluate(() => location.hash);
    check('#p-about-us goes to Home', hash === '#overview', hash);
    await inv.page.close();
    await common(check, A, fr, 'custom-delete');
    await quiet(check, A, fr);
  } finally {
    await A.context.close();
  }
}

/** The data-pic of the signed-out sign-in page's picture in a tab ('' when none). */
async function signinPic(fr) {
  await fr.evaluate(() => (location.hash = 'sign-in'));
  await fr.waitForTimeout(500);
  return fr.evaluate(() => {
    const i = document.querySelector('img.si-img');
    return i ? { id: i.getAttribute('data-pic') || '', alt: i.getAttribute('alt') || '' } : { id: '', alt: '' };
  });
}

async function signinPart({ check, S }) {
  const F = await files();
  const { A, fr } = await studio(S, 'desktop');
  try {
    const panel = '#view #st-pages-signin';
    check('Pages has the Sign-in and invitations panel', await has(fr, panel));
    check("'Not set' before a sign-in picture", /Not set/.test(await textOf(fr, panel)));
    const links = await fr.evaluate(() => Array.from(document.querySelectorAll('#view #st-pages-signin a')).map((a) => [a.getAttribute('href'), a.textContent.trim()]));
    check("'Arrange this page' to #console-page-signin and #console-page-invitation", ['#console-page-signin', '#console-page-invitation'].every((h) => links.some((l) => l[0] === h && l[1] === 'Arrange this page')), links);
    check("today's sign-in heading and text stay in Support and disclosures", (await has(fr, '#view #st-pages-support [data-bind="tenant:signin.headline"]')) && (await has(fr, '#view #st-pages-support [data-bind="tenant:signin.sub"]')));
    const published = await live(fr, 'signin.picture');
    const inv = await investor(A, S);
    const before = await signinPic(inv.fr);
    const id = await chooseNew(fr, 'signin-picture', F.wide);
    check('a picture uploaded and chosen in the chooser', !!id, id);
    check('the draft holds its id; the published tenant does not', (await dget(fr, 'signin.picture')) === id && (await live(fr, 'signin.picture')) === published, { draft: await dget(fr, 'signin.picture'), published });
    // Focal point and description: the picture's editor; its description written
    await T.press(fr, '#view [data-action="signin-picture"][data-op="focal"]');
    await fr.waitForSelector('#dlg[open] #as-dl-alt', { timeout: 4000 }).catch(() => {});
    check('Focal point and description opens the picture editor', await has(fr, '#dlg[open] #as-dl-alt'));
    if (await has(fr, '#dlg[open] #as-dl-alt')) {
      await fr.fill('#dlg #as-dl-alt', 'The lobby of the Cedar Row building');
      await fr.waitForTimeout(250);
      await T.press(fr, '#dlg [data-action="close-dialog"]');
      await fr.waitForTimeout(250);
    }
    // Preview as a new investor shows the draft picture
    await fr.selectOption('#st-preview-as', 'new');
    await fr.waitForSelector('.pv19-layer iframe.pv19-full', { timeout: 6000 }).catch(() => {});
    const pv = await fr.evaluate(async () => {
      const f = document.querySelector('.pv19-layer iframe.pv19-full');
      for (let i = 0; i < 40; i++) {
        const d = f && f.contentDocument;
        const img = d && d.querySelector('img.si-img');
        if (img) return img.getAttribute('data-pic') || '';
        await new Promise((r) => setTimeout(r, 150));
      }
      return '';
    });
    check("Preview as 'a new investor, before sign-in' shows the draft sign-in picture", pv === id, pv);
    if (await has(fr, '.pv19-layer [data-action="preview-close"]')) await T.press(fr, '.pv19-layer [data-action="preview-close"]');
    await fr.waitForTimeout(250);
    const still = await signinPic(inv.fr);
    check('a second tab, signed out, still sees the published sign-in picture', still.id !== id && still.id === before.id, { before, still });
    await publish(fr);
    const fr2 = await reopen(inv);
    const now = await signinPic(fr2);
    check('after Publish the signed-out sign-in page shows it with its alt', now.id === id && now.alt === 'The lobby of the Cedar Row building', now);
    // Remove: 'Not set', and the Home cover after Publish
    await T.press(fr, '#view [data-action="signin-picture"][data-op="remove"]');
    await fr.waitForTimeout(250);
    check("Remove: the panel reads 'Not set' again", /Not set/.test(await textOf(fr, panel)));
    await publish(fr);
    const fr3 = await reopen(inv);
    const cover = await fr3.evaluate(() => {
      const t = window.CVPortal.state.ws.tenant;
      const home = t.pages && t.pages.published && t.pages.published.home;
      if (home && typeof home === 'object') {
        const hero = Array.isArray(home.blocks) ? home.blocks.find((b) => b && b.type === 'hero') : null;
        const p = hero && Array.isArray(hero.pictures) ? hero.pictures[0] : '';
        return typeof p === 'string' ? p : (p && p.id) || '';
      }
      return (t.home || {}).hero ? 'hero' : '';
    });
    const back = await signinPic(fr3);
    check("'Not set' falls back to the Home cover", back.id === cover && back.id !== id, { back, cover });
    await inv.page.close();
    await backToPages(fr);
    await common(check, A, fr, 'signin');
    await quiet(check, A, fr);
  } finally {
    await A.context.close();
  }
}

/**
 * The thumbnail's HTML once the frame has a blob: address: the HTML that address was made from (pagesadmin.js keeps it with
 * the address; the page's policy refuses a fetch of blob:), and '' unless the frame shows exactly that address and its
 * document has the email's body.
 */
async function thumb(fr) {
  await fr.waitForFunction(() => { const f = document.querySelector('#view #pa-mail'); const m = window.CVPortal.pagesAdmin && window.CVPortal.pagesAdmin.mail(); return !!f && !!m && /^blob:/.test(f.getAttribute('src') || '') && f.getAttribute('src') === m.url; }, null, { timeout: 8000 }).catch(() => {});
  await fr.waitForTimeout(300);
  return fr.evaluate(() => {
    const f = document.querySelector('#view #pa-mail');
    const m = window.CVPortal.pagesAdmin && window.CVPortal.pagesAdmin.mail();
    const doc = f && f.contentDocument;
    if (!f || !m || f.getAttribute('src') !== m.url || !doc || !doc.body || !doc.body.textContent.trim()) return '';
    return m.html;
  });
}
const publishedMail = (fr) =>
  fr.evaluate(() => {
    const EM = window.CVPortal.emails;
    const d = EM.KINDS.invitation.sample('new-account');
    d.firm = EM.firmFromTenant(window.CVPortal.state.ws.tenant);
    return EM.render('invitation', d, { preview: true }).html;
  });

async function emailsPart({ check, S }) {
  const F = await files();
  const { A, fr } = await studio(S, 'desktop');
  try {
    const panel = '#view #st-pages-emails';
    check('Pages has the Emails panel', await has(fr, panel));
    const h0 = await thumb(fr);
    const want = await publishedMail(fr);
    check("with neither set the thumbnail equals emails.js's output for the published firm", !!h0 && h0 === want, { len: h0.length, want: want.length });
    const id = await chooseNew(fr, 'email-header', F.wide);
    check('an email header chosen: the draft holds its id', !!id && (await dget(fr, 'email.header')) === id && !(await live(fr, 'email.header')), id);
    await T.press(fr, '#view #pa-accent');
    await fr.waitForTimeout(300);
    check('the accent switch on: the draft holds email.accent true', (await dget(fr, 'email.accent')) === true && (await live(fr, 'email.accent')) !== true);
    await fr.waitForFunction((was) => { const f = document.querySelector('#view #pa-mail'); return !!f && /^blob:/.test(f.getAttribute('src') || '') && f.getAttribute('src') !== was; }, null, { timeout: 8000 }).catch(() => {});
    await fr.waitForTimeout(600);
    const h1 = await thumb(fr);
    const rule = await fr.evaluate(() => window.CVPortal.emails.firmFromTenant(window.CVPortal.studio.draft.applied()).accentRule || '');
    check('the thumbnail has the header img (inlined) and the accent rule', /<img[^>]+src="data:image\//.test(h1) && !!rule && h1.toLowerCase().indexOf(rule.toLowerCase()) >= 0 && h1 !== want, { rule, img: /<img[^>]+src="data:image\//.test(h1) });
    // both unset again
    await T.press(fr, '#view #pa-accent');
    await fr.waitForTimeout(200);
    await T.press(fr, '#view [data-action="email-header"][data-op="remove"]');
    await fr.waitForTimeout(800);
    const h2 = await thumb(fr);
    check("both unset: the thumbnail equals the published firm's email again", h2 === want, h2.length);
    await common(check, A, fr, 'emails');
    await quiet(check, A, fr);
  } finally {
    await A.context.close();
  }
}

async function esignPart({ check, S }) {
  const { A, fr } = await studio(S, 'desktop');
  try {
    const got = await fr.evaluate(() => {
      const p = document.querySelector('#view #st-pages-esign');
      if (!p) return null;
      const rows = Array.from(p.querySelectorAll('.pa-esign > li')).map((li) => ({
        name: (li.querySelector('h3') || {}).textContent,
        on: Array.from(li.querySelectorAll('.st-shows li')).map((x) => x.textContent.trim()),
        see: !!li.querySelector('.st-see')
      }));
      const controls = Array.from(p.querySelectorAll('input, select, textarea, button, [data-action]')).length;
      return { rows, controls };
    });
    check('Pages has the E-sign signer view panel', !!got);
    if (got) {
      check('Typeface, Header color, Corners, Color in that order', JSON.stringify(got.rows.map((r) => r.name)) === JSON.stringify(['Typeface', 'Header color', 'Corners', 'Color']), got.rows.map((r) => r.name));
      check('each with Shows on including E-sign signer view and See it across the portal', got.rows.length === 4 && got.rows.every((r) => r.on.indexOf('E-sign signer view') >= 0 && r.see), got.rows);
      check('no field, switch or button of its own', got.controls === 0, got.controls);
    }
    await common(check, A, fr, 'esign');
    await quiet(check, A, fr);
  } finally {
    await A.context.close();
  }
}

async function floorsPart({ check, S }) {
  for (const [size, w] of [['phone', 375], ['phone', 390], ['desktop', 1280], ['desktop', 1440]]) {
    const { A, fr } = await studio(S, size);
    try {
      if ((size === 'phone' && w !== 390) || (size === 'desktop' && w !== 1280)) {
        const vp = A.page.viewportSize();
        await A.page.setViewportSize({ width: w, height: vp.height });
        await fr.waitForTimeout(300);
      }
      const n = await fr.locator('#view #st-pages-nav, #view #st-pages-custom, #view #st-pages-signin, #view #st-pages-emails, #view #st-pages-esign').count();
      check(`${w}: the five panels are drawn`, n === 5, n);
      await common(check, A, fr, `floors ${w}`);
      await quiet(check, A, fr);
    } finally {
      await A.context.close();
    }
  }
  const { A, fr } = await studio(S, 'desktop', 'team');
  try {
    await fr.waitForTimeout(300);
    const n = await fr.locator('#view #st-pages-nav, #view #st-pages-custom, #view #st-pages-signin, #view #st-pages-emails, #view #st-pages-esign').count();
    check('Staff: the panels are absent', n === 0, n);
    const before = JSON.stringify(await draftOf(fr));
    for (const k of KEYS) {
      await fr.evaluate((k) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.id = 'pa-probe';
        b.setAttribute('data-action', k);
        b.setAttribute('data-path', 'theme.navItems');
        b.setAttribute('data-value', 'x');
        b.setAttribute('data-slug', 'about-us');
        b.textContent = k;
        document.getElementById('view').appendChild(b);
      }, k);
      await fr.evaluate(() => { const b = document.getElementById('pa-probe'); if (b) b.click(); });
      await fr.waitForTimeout(150);
      await fr.evaluate(() => { const b = document.getElementById('pa-probe'); if (b) b.remove(); const d = document.getElementById('dlg'); if (d && d.open) d.close(); });
    }
    const after = JSON.stringify(await draftOf(fr));
    check(`Staff: every key refused, the draft unchanged (${KEYS.join(', ')})`, before === after, { before, after });
  } finally {
    await A.context.close();
  }
}

X.notePhone();
L.runParts({ template: templatePart, nav: navPart, 'custom-add': customAddPart, 'custom-delete': customDeletePart, signin: signinPart, emails: emailsPart, esign: esignPart, floors: floorsPart }, { name: 'PAGESADMIN19', unit: 'parts', flag: '--only', browser: true });
