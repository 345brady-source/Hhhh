// gate: browser
// last "STUDIO19: PASS (parts run: 10)"
// Plan 19-11 (BR-21, BR-04, BR-14, BR-28, BR-24, BR-25, O34): the self-serve Brand Studio, Portal and brand on diy.html, as
// the Owner of Ashwell Ridge (Kestrel Bay when tenants.js has no Ashwell Ridge), in lib18.framedAt (the sandboxed frame that
// refuses every connection). Words are read against 19-UI-SPEC §14 through lib19.copy, never against the base tree.
// Every part runs lib19.floors (checkboxes as §15's 24px boxes in 44px rows; the demo's own sponsor and signed-in-as pickers,
// #demo, hidden while it measures) and lib18.noVendor on what it opens, and ends with no script error, nothing refused by the
// policy and zero requests leaving the origin.
// Parts:
//   page     (19-11's part "layout", renamed by 19-30 when "layout" became the layout picker) 1280 and the iPhone profile: h1 Portal and brand; the §14 title line in the display italic; today's sentence;
//            the draft bar (§14 Draft bar, Publish changes, Discard changes, Preview as an investor with each investor and
//            "a new investor, before sign-in"); four section tabs with their §14 descriptions in order; the open section's
//            panel headings (Brand assets: Identity, Logo, Color, Pictures); Configuration the last panel and the §14
//            Configuration line after it; on the phone the tabs a strip of 48px tabs scrolling in its own box and the
//            document 390px wide; LOOK18_DOM=<folder> saves diy-brand-studio-<390|1280>.html; as Staff the route is refused
//   draft    Theme › Header color Brand color: the draft holds theme.nav 'brand', the bar reads "1 change not yet
//            published. ..."; a second tab as the sample investor reads the published value (lookOf(its tenant).nav, and the
//            investor's part of the workspace (investor-view.js project, as the server sends it) holds no draft); Publish changes: tenant.theme.nav
//            'brand' in both tabs, lookOf(...).nav 'brand', the draft cleared; White again, Discard changes: the dialog's §14
//            words, Keep editing keeps the change, Discard changes clears it and the published value stays
//   theme    every option of every Theme control: the draft holds it at the storage path of 19-11's interfaces, and after
//            Publish the tenant does (theme.header: since 19-30 set by the layout, not drawn, its line in place; theme.nav as a string, theme.phoneNav, theme.density, theme.buttons,
//            theme.footer.layout, radius, font, appearance); Centered logo stores 'centered', never 'center'; no control
//            writes theme.navItems or an array to theme.nav; lookOf(tenant) returns the chosen header and nav; the type
//            list shows eight pairs, each "Aa" set in its own face (the face loaded), each with its label and note
//   footer   Theme › Footer and links: an http:// address refused with the field's error (aria-invalid, nothing stored); an
//            https:// one stored; four stored; a fifth refused with the field's error; after Publish tenant.theme.footer.links
//            holds the four
//   showson  every panel of Brand assets and Theme has a Shows on box with its surfaces and "See it across the portal";
//            Logo and Color list 19-UI-SPEC §8's surfaces; the link opens the Preview section (its tab current)
//   guard    O34 with stand-ins: NS.pageSchema.validate failing the draft home page blocks Publish with the §14 sentence
//            (n = 1) and nothing is published; validate passing and no NS.blocks.guard: Publish proceeds; a stand-in
//            NS.blocks.guard failing one block of the draft home page blocks it (n = 1); the guard passing: Publish proceeds;
//            then the real NS.blocks.guard (19-13) judges against the investor page's tokens, not the console's (fix
//            19-publish-contrast): Quarterly in the draft with its plate ground planted at #767676 on investor pages only
//            (a layout ground near the line; no sponsor colour reaches it on this tree): the console's tokens pass the plate
//            block, the investor page's fail it, Publish is blocked (n = 1); the sponsor colour #5B6CFF under Quarterly with
//            a block on every role (paper, plate, rail, tint, band, brand), no plant: passes on both, Publish proceeds
//   pages    1280 and the iPhone profile: the Pages section lists §8's nine entries in order; Investor home page, Investor
//            onboarding and Support and disclosures hold today's fields with today's words; a change to Team name and to
//            "Require consent to electronic delivery" goes to the draft and, after Publish, to the tenant
//   layout   (19-30) 1280 and the iPhone profile, Theme: the Layout panel's ten cards in 19-26 L2 order, each a radio
//            name st-layout with its §14 label and note and a drawing (svg), exactly one checked (layoutOf's); desktop:
//            choosing Bento adds one draft change and leaves tenant.theme.layout as it was; Publish makes it 'bento'; under
//            bento Header shape is not drawn and "Bento sets this." shows once, Header color, Appearance and Corners are
//            drawn and each writes its draft; under quarterly Header shape and Header color are not drawn, "Quarterly
//            sets this." shows twice, Appearance drawn; the Typeface list's first radio is value 'layout', "The layout's
//            own type", its 'Aa' in the layout's display family, with the note "{display} over {body}"
//   photos   (19-30) 1280 and the iPhone profile, Brand assets › Investment photos: one row per offering, each file control
//            named "Photo for {name}"; desktop: lib19's wide picture through a row's control puts the new picture first in
//            the draft's offerings.<id>.pictures with a thumbnail; Remove takes it out; uploaded again and Publish: the
//            offering's pictures[0] is that id; small.jpg shows the pipeline's §14 too-small sentence in the row
//   samples  (fix-sample-look) browser-storage mode, every built-in sample firm: Corners Square and Appearance Follow device,
//            Publish, reload: the tenant keeps both and the investor page's --radius-panel is Square's; a sample firm stored
//            without a look by an earlier build keeps Square; a portal older than the look versions still opens Rounded
//   NODE_PATH=$(npm root -g) node studio19.js [--only page,layout,photos,draft,theme,footer,showson,guard,pages,samples] [--plant discard-word]
// The last line is "STUDIO19: PASS (parts run: N)" or "STUDIO19: FAIL (parts run: N) - <failed parts>".
process.env.GATE_FRESH = '1'; // every part runs each time
const fs = require('fs');
const path = require('path');
const lib19 = require('./lib19.js');

const X = lib19.X;
const L = X.L;
const T = X.T;
const FIRM = lib19.FIRM;
const copy = lib19.copy;
const TABS = [
  ['assets', 'Brand assets', 'Logo files, colors, photos'],
  ['theme', 'Theme', 'Type, header, footer, corners'],
  ['pages', 'Pages', 'Arrange every investor page'],
  ['preview', 'Preview', 'See it across the portal']
];
const PAGES8 = ['Investor home page', 'Offering pages', 'Every investor page', 'Custom pages', 'Sign-in and invitations', 'Investor onboarding', 'E-sign signer view', 'Emails', 'Support and disclosures'];
const LOGO_ON = ['Sign-in', 'Every page header', 'Emails', 'Invitations and activation', 'E-sign signer view', 'Data room', 'Browser tab'];
const COLOR_ON = ['Buttons', 'Links', 'Current page in the navigation', 'Charts', 'Email accent', 'E-sign signer view', 'Focus rings'];
const bar = (n) => `${n} ${n === 1 ? 'change' : 'changes'} not yet published. Investors see the published portal until you publish.`;
const sq = (s) => String(s || '').replace(/\s+/g, ' ').trim();

/* ---------- opening the studio ---------- */
async function openAs(fr, role, firm) {
  firm = firm || FIRM;
  await fr.evaluate((id) => window.CVPortal.app.setClient(id, 'console'), firm);
  await fr.waitForFunction((id) => !!(window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === id), firm);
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
// --plant discard-word: studio.js is served with one word of the Discard dialog changed ("Keep editing" -> "Keep going");
// part draft must then FAIL (the proof that it checks the dialog's words, as the DIALOGS row relies on)
const PLANT = process.argv.indexOf('--plant') >= 0 ? process.argv[process.argv.indexOf('--plant') + 1] : '';
async function studio(S, size) {
  let { A, fr } = await X.framedAt(S, size, { page: 'diy.html', freeze: '2026-12-07' });
  if (PLANT === 'discard-word') {
    const src = fs.readFileSync(path.join(X.ROOT, 'assets/js/studio.js'), 'utf8');
    if (src.split('>Keep editing<').length !== 2) throw new Error('plant discard-word: "Keep editing" is not in studio.js once');
    await A.context.route((u) => /\/assets\/js\/studio\.js$/.test(u.pathname), (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: src.replace('>Keep editing<', '>Keep going<') }));
    fr = await A.reload();
    console.log('NOTE plant discard-word: studio.js served with "Keep going" for "Keep editing"');
  }
  await openAs(fr, 'owner');
  await fr.waitForSelector('#view .st-tabs', { timeout: 8000 }).catch(() => {});
  return { A, fr };
}
const tab = async (fr, key) => {
  await T.press(fr, `#view [data-action="studio-tab"][data-section="${key}"]`);
  await fr.waitForTimeout(250);
};
const draftOf = (fr) => fr.evaluate(() => JSON.parse(JSON.stringify(window.CVPortal.state.ws.tenant.draft || null)));
const tenantAt = (fr, p) => fr.evaluate((p) => window.CVPortal.app.getPath(window.CVPortal.state.ws.tenant, p), p);
const barText = (fr) => fr.evaluate(() => (document.querySelector('#view .st-draft-text') || { textContent: '' }).textContent.replace(/\s+/g, ' ').trim());
async function publish(fr) {
  await T.press(fr, '#view [data-action="studio-publish"]');
  await fr.waitForTimeout(300);
}
const has = (fr, sel) => fr.locator(sel).count().then((n) => n > 0);
async function common(check, A, fr, label) {
  // the demo's own controls (#demo: the sample sponsor and signed-in-as pickers) are not part of the page measured
  await fr.evaluate(() => document.getElementById('demo') && (document.getElementById('demo').style.display = 'none'));
  const fails = await lib19.floors(fr, { allow24: ['input[type="checkbox"]'] });
  await fr.evaluate(() => document.getElementById('demo') && (document.getElementById('demo').style.display = ''));
  check(`${label}: 19-UI-SPEC §15 floors`, fails.length === 0, fails);
  const v = X.noVendor(await fr.evaluate(() => document.body.innerText));
  check(`${label}: no vendor, model or library name on screen`, v.ok, v.hits.slice(0, 5));
}
async function quiet(check, A, fr) {
  await T.quiet(check, A, fr);
}

// the draft part (a named function: the SAME SCREENS DIALOGS row for studio.js's Discard dialog names it)
async function draftPart({ check, S }) {
  const { A, fr } = await studio(S, 'desktop');
  try {
    const before = await fr.evaluate(() => window.CVPortal.brand.lookOf(window.CVPortal.state.ws.tenant).nav);
    await tab(fr, 'theme');
    await T.press(fr, '#view input[data-bind="tenant:nav"][value="brand"]');
    const d1 = await draftOf(fr);
    check("Header color Brand color: the draft holds theme.nav 'brand' and nothing else", !!d1 && d1.fields && d1.fields['theme.nav'] === 'brand' && Object.keys(d1.fields).length === 1, d1);
    check("the tenant's published value is unchanged", (await tenantAt(fr, 'theme.nav')) !== 'brand' && (await fr.evaluate(() => window.CVPortal.brand.lookOf(window.CVPortal.state.ws.tenant).nav)) === before, before);
    check('the bar reads "1 change not yet published. ..."', (await barText(fr)) === bar(1), await barText(fr));
    // a second tab, as the sample investor
    const inv = await A.context.newPage();
    await inv.goto(`${S.origin}/__frame-host.html`);
    const fr2 = await (await inv.waitForSelector('#art')).contentFrame();
    await fr2.waitForFunction(() => !!(window.CVPortal && window.CVPortal.app && window.CVPortal.state));
    await openAs(fr2, 'investor');
    // what the server sends this investor: investor-view.js (the module the server uses) on the tab's workspace
    const IV = require(path.join(X.ROOT, 'assets/js/investor-view.js'));
    const seenRaw = await fr2.evaluate(() => {
      const NS = window.CVPortal;
      return { role: NS.state.role, viewer: NS.state.viewer, nav: NS.brand.lookOf(NS.state.ws.tenant).nav, stored: (NS.state.ws.tenant.theme || {}).nav, ws: JSON.parse(JSON.stringify(NS.state.ws)) };
    });
    const part = IV.project(seenRaw.ws, { investorId: seenRaw.viewer });
    const partNav = await fr2.evaluate((t) => window.CVPortal.brand.lookOf(t).nav, part.tenant || {});
    const seen = { role: seenRaw.role, nav: seenRaw.nav, stored: seenRaw.stored, partDraft: Object.prototype.hasOwnProperty.call(part.tenant || {}, 'draft'), partNav };
    check(`the investor's tab reads the published header color (${before})`, seen.role === 'investor' && seen.nav === before && seen.partNav === before && seen.stored !== 'brand', seen);
    check("the investor's part of the workspace holds no draft", seen.partDraft === false, seen);
    await publish(fr);
    const after = await fr.evaluate(() => ({ nav: window.CVPortal.state.ws.tenant.theme && window.CVPortal.state.ws.tenant.theme.nav, look: window.CVPortal.brand.lookOf(window.CVPortal.state.ws.tenant).nav, draft: window.CVPortal.state.ws.tenant.draft || null }));
    check("Publish changes: tenant.theme.nav is 'brand', lookOf says brand, the draft is cleared", after.nav === 'brand' && after.look === 'brand' && !after.draft, after);
    check('the bar reads 0 changes', (await barText(fr)) === bar(0), await barText(fr));
    await inv.reload();
    const fr3 = await (await inv.waitForSelector('#art')).contentFrame();
    await fr3.waitForFunction(() => !!(window.CVPortal && window.CVPortal.app && window.CVPortal.state));
    await openAs(fr3, 'investor');
    const seen2 = await fr3.evaluate(() => ({ nav: (window.CVPortal.state.ws.tenant.theme || {}).nav, look: window.CVPortal.brand.lookOf(window.CVPortal.state.ws.tenant).nav }));
    check("the investor's tab, opened again, reads 'brand'", seen2.nav === 'brand' && seen2.look === 'brand', seen2);
    await inv.close();
    // change again, then Discard
    await T.press(fr, '#view input[data-bind="tenant:nav"][value="light"]');
    check('White: 1 change', (await barText(fr)) === bar(1), await barText(fr));
    await T.press(fr, '#view [data-action="studio-discard"]');
    await fr.waitForSelector('#dlg[open]');
    const dlg = await fr.evaluate(() => ({ text: document.getElementById('dlg').innerText.replace(/\s+/g, ' ').trim(), buttons: Array.from(document.querySelectorAll('#dlg button')).map((b) => b.textContent.replace(/\s+/g, ' ').trim()) }));
    check('the dialog reads "Discard 1 change? Your published portal stays as it is." with Discard changes and Keep editing', dlg.text.indexOf('Discard 1 change? Your published portal stays as it is.') >= 0 && dlg.buttons.indexOf('Discard changes') >= 0 && dlg.buttons.indexOf('Keep editing') >= 0, dlg);
    await T.press(fr, '#dlg [data-action="close-dialog"]:has-text("Keep editing")');
    await fr.waitForTimeout(200);
    const kept = await draftOf(fr);
    check('Keep editing keeps the change', !(await fr.evaluate(() => document.getElementById('dlg').open)) && kept && kept.fields && kept.fields['theme.nav'] === 'light', kept);
    await T.press(fr, '#view [data-action="studio-discard"]');
    await fr.waitForSelector('#dlg[open]');
    await T.press(fr, '#dlg [data-action="studio-discard-yes"]');
    await fr.waitForTimeout(250);
    const gone = await fr.evaluate(() => ({ draft: window.CVPortal.state.ws.tenant.draft || null, nav: window.CVPortal.state.ws.tenant.theme.nav, checked: (document.querySelector('#view input[data-bind="tenant:nav"]:checked') || {}).value }));
    check("Discard changes clears the draft and the published 'brand' stays (and shows as chosen)", !gone.draft && gone.nav === 'brand' && gone.checked === 'brand', gone);
    check('the bar reads 0 changes', (await barText(fr)) === bar(0), await barText(fr));
    await common(check, A, fr, 'draft');
    await quiet(check, A, fr);
  } finally {
    await A.context.close();
  }
}

/* ---------- 19-30: the layout picker and the investment photos ---------- */
const LAYOUT_KEYS = lib19.LAYOUT_KEYS;
const sel19 = {
  card: '#view input[type="radio"][name="st-layout"]',
  shape: '#view input[data-path="theme.header"]',
  color: '#view input[data-bind="tenant:nav"]',
  appearance: '#view input[data-bind="tenant:appearance"]',
  corners: '#view input[data-bind="tenant:radius"]',
  font: '#view input[data-bind="tenant:font"]'
};
const setsLines = (fr) => fr.evaluate(() => Array.from(document.querySelectorAll('#view .st-section p')).map((p) => p.textContent.replace(/\s+/g, ' ').trim()).filter((t) => / sets this\.$/.test(t)));
const count = (fr, s) => fr.locator(s).count();
async function layoutPart({ check, S }) {
  for (const size of ['desktop', 'phone']) {
    const { A, fr } = await studio(S, size);
    try {
      await tab(fr, 'theme');
      const cards = await fr.evaluate((s) =>
        Array.from(document.querySelectorAll(s)).map((i) => {
          const box = i.closest('label') || i.parentElement;
          return { v: i.value, path: i.getAttribute('data-path'), checked: i.checked, text: box.textContent.replace(/\s+/g, ' ').trim(), svg: !!box.querySelector('svg') };
        }),
        sel19.card
      );
      const want = await fr.evaluate(() => window.CVPortal.brand.layoutOf(window.CVPortal.studio.draft.applied()).layout);
      check(`${size}: ten layout cards in the L2 order, each writing theme.layout`, JSON.stringify(cards.map((c) => c.v)) === JSON.stringify(LAYOUT_KEYS) && cards.every((c) => c.path === 'theme.layout'), cards.map((c) => c.v));
      const words = cards.filter((c, i) => c.text.indexOf(copy.layoutLabels[i]) < 0 || c.text.indexOf(copy.layoutNotes[i]) < 0);
      check(`${size}: each card shows its §14 label and note`, cards.length === 10 && words.length === 0, words.map((c) => c.text));
      check(`${size}: each card holds a drawing`, cards.length === 10 && cards.every((c) => c.svg), cards.filter((c) => !c.svg).map((c) => c.v));
      check(`${size}: exactly one card checked, the layout in force (${want})`, cards.filter((c) => c.checked).length === 1 && (cards.find((c) => c.checked) || {}).v === want, cards.filter((c) => c.checked).map((c) => c.v));
      const legend = await fr.evaluate((s) => {
        const f = document.querySelector(s);
        const fs = f && f.closest('fieldset');
        return fs && fs.querySelector('legend') ? fs.querySelector('legend').textContent.trim() : '';
      }, sel19.card);
      check(`${size}: the cards sit under the legend "${copy.layoutPanel}"`, legend === copy.layoutPanel, legend);
      if (size === 'desktop') {
        const was = await tenantAt(fr, 'theme.layout');
        await T.press(fr, `${sel19.card}[value="bento"]`);
        await fr.waitForTimeout(200);
        const d = await draftOf(fr);
        check("choosing Bento: one draft change theme.layout 'bento', the tenant unchanged", !!d && d.fields && d.fields['theme.layout'] === 'bento' && Object.keys(d.fields).length === 1 && (await tenantAt(fr, 'theme.layout')) === was, [d, was]);
        // under bento (draft applied)
        const b = { shape: await count(fr, sel19.shape), color: await count(fr, sel19.color), appearance: await count(fr, sel19.appearance), corners: await count(fr, sel19.corners), sets: await setsLines(fr) };
        check('under Bento: Header shape not drawn, "Bento sets this." once', b.shape === 0 && b.sets.filter((t) => t === 'Bento sets this.').length === 1 && b.sets.length === 1 && copy.has('Bento sets this.', 'layoutSets'), b);
        check('under Bento: Header color, Appearance and Corners drawn', b.color === 3 && b.appearance === 3 && b.corners === 3, b);
        const writes = [];
        for (const [name, at, p] of [
          ['Header color', sel19.color, 'theme.nav'],
          ['Appearance', sel19.appearance, 'appearance'],
          ['Corners', sel19.corners, 'radius']
        ]) {
          // an option not already chosen
          const v = await fr.evaluate((s) => (Array.from(document.querySelectorAll(s)).find((i) => !i.checked) || {}).value, at);
          await T.press(fr, `${at}[value="${v}"]`);
          await fr.waitForTimeout(150);
          const got = await fr.evaluate((p) => window.CVPortal.studio.draft.get(p), p);
          if (got !== v) writes.push(`${name}: draft ${JSON.stringify(got)}`);
        }
        check('under Bento: Header color, Appearance and Corners each write their draft', writes.length === 0, writes);
        await publish(fr);
        const pub = await fr.evaluate(() => ({ layout: (window.CVPortal.state.ws.tenant.theme || {}).layout, of: window.CVPortal.brand.layoutOf(window.CVPortal.state.ws.tenant).layout, draft: window.CVPortal.state.ws.tenant.draft || null }));
        check("Publish: tenant.theme.layout is 'bento', the draft cleared", pub.layout === 'bento' && pub.of === 'bento' && !pub.draft, pub);
        // under quarterly
        await T.press(fr, `${sel19.card}[value="quarterly"]`);
        await fr.waitForTimeout(200);
        const q = { shape: await count(fr, sel19.shape), color: await count(fr, sel19.color), appearance: await count(fr, sel19.appearance), corners: await count(fr, sel19.corners), sets: await setsLines(fr) };
        check('under Quarterly: Header shape and Header color not drawn, "Quarterly sets this." twice', q.shape === 0 && q.color === 0 && q.sets.filter((t) => t === 'Quarterly sets this.').length === 2 && q.sets.length === 2, q);
        check('under Quarterly: Appearance and Corners drawn', q.appearance === 3 && q.corners === 3, q);
        // the layout's own type, first in the Typeface list
        await fr
          .waitForFunction(
            () => {
              const L = window.CVPortal.brand.LAYOUTS.quarterly;
              const fam = L.display.split(',')[0].replace(/["']/g, '').trim();
              return Array.from(document.fonts).some((f) => f.family.replace(/["']/g, '').trim() === fam && f.status === 'loaded');
            },
            null,
            { timeout: 8000 }
          )
          .catch(() => {});
        const first = await fr.evaluate((s) => {
          const i = document.querySelector(s);
          if (!i) return null;
          const box = i.closest('.st-font') || i.parentElement;
          const aa = box.querySelector('.cs-font-aa');
          const L = window.CVPortal.brand.LAYOUTS.quarterly;
          const unq = (x) => x.replace(/["']/g, '').trim();
          const fam = aa ? unq(getComputedStyle(aa).fontFamily.split(',')[0]) : '';
          return { v: i.value, label: (i.closest('label') || box).textContent.replace(/\s+/g, ' ').trim(), aa: aa ? aa.textContent : '', fam, want: unq(L.display.split(',')[0]), body: unq(L.body.split(',')[0]), note: (box.querySelector('.st-font-note') || { textContent: '' }).textContent.trim(), loaded: Array.from(document.fonts).some((f) => unq(f.family) === fam && f.status === 'loaded') };
        }, sel19.font);
        check("the Typeface list's first radio is value 'layout', \"The layout's own type\"", !!first && first.v === 'layout' && first.label.indexOf(copy.layoutOwnType) >= 0, first);
        check("its 'Aa' is set in the layout's display face (loaded), its note '{display} over {body}'", !!first && first.aa === 'Aa' && first.fam === first.want && first.loaded && first.note === `${first.want} over ${first.body}` && copy.has(first.note, 'layoutPairNote'), first);
        await T.press(fr, '#view [data-action="studio-discard"]');
        await fr.waitForSelector('#dlg[open]');
        await T.press(fr, '#dlg [data-action="studio-discard-yes"]');
        await fr.waitForTimeout(200);
      }
      await lib19.shot(A.page, L.OUT, `studio19-layouts-${size}`);
      await common(check, A, fr, `layout ${size}`);
      await quiet(check, A, fr);
    } finally {
      await A.context.close();
    }
  }
}
async function photosPart({ check, S }) {
  const dir = path.join(L.OUT, 'studio19-pictures');
  fs.mkdirSync(dir, { recursive: true });
  const P = await lib19.pictures(dir);
  const file = (f) => ({ name: path.basename(f), mimeType: /\.png$/.test(f) ? 'image/png' : 'image/jpeg', buffer: fs.readFileSync(f) });
  for (const size of ['desktop', 'phone']) {
    const { A, fr } = await studio(S, size);
    try {
      await tab(fr, 'assets');
      const rows = await fr.evaluate(() => {
        const sec = document.getElementById('st-assets-investment-photos');
        return {
          head: sec ? (sec.querySelector('h2') || { textContent: '' }).textContent.trim() : '',
          text: sec ? sec.textContent.replace(/\s+/g, ' ') : '',
          inputs: sec ? Array.from(sec.querySelectorAll('input[type="file"]')).map((i) => ({ id: i.getAttribute('data-id'), name: i.getAttribute('aria-label') })) : [],
          offerings: (window.CVPortal.state.ws.offerings || []).map((o) => ({ id: o.id, name: o.name }))
        };
      });
      check(`${size}: Brand assets has the panel "${copy.investmentPhotos}" with its §14 hint`, rows.head === copy.investmentPhotos && rows.text.indexOf(copy.investmentPhotosHint) >= 0, rows.head);
      check(
        `${size}: one row per offering (${rows.offerings.length}), each control named "Photo for {name}"`,
        rows.offerings.length > 0 && rows.inputs.length === rows.offerings.length && rows.offerings.every((o, i) => rows.inputs[i].id === o.id && rows.inputs[i].name === `Photo for ${o.name}` && copy.has(rows.inputs[i].name, 'photoFor')),
        rows.inputs
      );
      if (size === 'desktop' && rows.offerings.length) {
        const o = rows.offerings[0];
        const inp = `#st-assets-investment-photos input[type="file"][data-id="${o.id}"]`;
        const before = await fr.evaluate((id) => JSON.parse(JSON.stringify(((window.CVPortal.state.ws.offerings || []).find((x) => x.id === id) || {}).pictures || [])), o.id);
        const upload = async (f) => {
          await fr.setInputFiles(inp, file(f));
          await fr.waitForFunction((id) => { const v = window.CVPortal.studio.draft.get('offerings.' + id); return !!(v && Array.isArray(v.pictures) && v.pictures[0]); }, o.id, { timeout: 8000 }).catch(() => {});
          await fr.waitForTimeout(300);
        };
        await upload(P.wide);
        const d1 = await fr.evaluate((id) => {
          const v = window.CVPortal.studio.draft.get('offerings.' + id) || {};
          const row = document.querySelector(`#st-assets-investment-photos [data-row="${id}"]`);
          const img = row && row.querySelector('img[data-pic]');
          const lib = (window.CVPortal.state.ws.tenant.pictures || []).map((p) => p.id);
          return { first: (v.pictures || [])[0] || '', inLib: lib.indexOf((v.pictures || [])[0]) >= 0, thumb: img ? img.getAttribute('data-pic') : '', btn: row ? row.textContent.replace(/\s+/g, ' ') : '' };
        }, o.id);
        check('the wide picture through the row: the draft offering\'s pictures[0] is the new picture, with a thumbnail', !!d1.first && d1.inLib && d1.thumb === d1.first && before.indexOf(d1.first) < 0, d1);
        // 19-45: the control adds another photo to the investment's gallery, so it keeps reading Upload photo
        check('the row still reads Upload photo (19-45: it adds to the gallery)', d1.btn.indexOf(copy.uploadPhoto || 'Upload photo') >= 0 && d1.btn.indexOf(copy.replacePhoto) < 0, d1.btn);
        const live1 = await fr.evaluate((id) => JSON.parse(JSON.stringify(((window.CVPortal.state.ws.offerings || []).find((x) => x.id === id) || {}).pictures || [])), o.id);
        check('nothing live before Publish', JSON.stringify(live1) === JSON.stringify(before), live1);
        await T.press(fr, `#st-assets-investment-photos [data-action="offering-photo-remove"][data-id="${o.id}"]`);
        await fr.waitForTimeout(250);
        const d2 = await fr.evaluate((id) => ((window.CVPortal.studio.draft.get('offerings.' + id) || {}).pictures || [])[0] || '', o.id);
        check('Remove takes it out of the draft', d2 !== d1.first, d2);
        await upload(P.wide);
        const id1 = await fr.evaluate((id) => ((window.CVPortal.studio.draft.get('offerings.' + id) || {}).pictures || [])[0] || '', o.id);
        // 19-45: an investment's photo needs its description before Publish
        await fr.fill(`#st-assets-investment-photos [data-row="${o.id}"] textarea[data-input="pic-alt"][data-id="${id1}"]`, 'A test building').catch(() => {});
        await fr.waitForTimeout(200);
        await publish(fr);
        const live2 = await fr.evaluate((id) => JSON.parse(JSON.stringify(((window.CVPortal.state.ws.offerings || []).find((x) => x.id === id) || {}).pictures || [])), o.id);
        check("Publish: the offering's pictures[0] is that picture", !!id1 && live2[0] === id1, [id1, live2]);
        await fr.setInputFiles(inp, file(P.small));
        await fr.waitForTimeout(800);
        const err = await fr.evaluate((id) => {
          const row = document.querySelector(`#st-assets-investment-photos [data-row="${id}"]`);
          const e = row && row.querySelector('.cs-error');
          return e && !e.hidden ? e.textContent.trim() : '';
        }, o.id);
        check('small.jpg: the pipeline\'s sentence "This picture is 700 pixels wide. Choose one at least 1200 pixels wide."', err === 'This picture is 700 pixels wide. Choose one at least 1200 pixels wide.' && copy.has(err, 'errTooSmall'), err);
      }
      await lib19.shot(A.page, L.OUT, `studio19-photos-${size}`);
      await common(check, A, fr, `photos ${size}`);
      await quiet(check, A, fr);
    } finally {
      await A.context.close();
    }
  }
}

const parts = {
  async page({ check, S }) {
    for (const size of ['desktop', 'phone']) {
      const { A, fr } = await studio(S, size);
      try {
        const w = size === 'phone' ? 390 : 1280;
        const got = await fr.evaluate(() => {
          const q = (s) => document.querySelector(s);
          const t = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
          const title = q('#view .st-title');
          const ts = title ? getComputedStyle(title) : {};
          const tabs = Array.from(document.querySelectorAll('#view .st-tabs [data-action="studio-tab"]')).map((b) => {
            const d = document.getElementById(b.getAttribute('aria-describedby') || '');
            return { key: b.getAttribute('data-section'), name: t(b), sub: t(d), current: b.getAttribute('aria-current'), h: b.getBoundingClientRect().height, subShown: !!(d && d.getClientRects().length) };
          });
          const strip = q('#view .st-tabs');
          const panels = Array.from(document.querySelectorAll('#view .cs-main > .st-body .cs-panel-head h2, #view .st-body .cs-panel-head h2')).map(t);
          const lastPanel = Array.from(document.querySelectorAll('#view .st-body > .cs-panel, #view .st-body > .st-section > .cs-panel')).pop();
          const foot = q('#view .st-foot');
          const sel = q('#view #st-preview-as');
          return {
            route: window.CVPortal.state.route,
            h1: t(q('#view h1')),
            title: t(title),
            titleItalic: ts.fontStyle,
            titleFace: ts.fontFamily,
            display: q('#view h1') ? getComputedStyle(q('#view h1')).fontFamily : '',
            sentence: Array.from(document.querySelectorAll('#view .cs-head p')).map(t),
            bar: t(q('#view .st-draft-text')),
            publish: t(q('#view [data-action="studio-publish"]')),
            discard: t(q('#view [data-action="studio-discard"]')),
            previewLabel: sel && sel.labels && sel.labels[0] ? t(sel.labels[0].querySelector('span')) : '',
            previewOptions: sel ? Array.from(sel.options).map((o) => t(o)) : [],
            investors: window.CVPortal.state.ws.investors.map((i) => i.title || ''),
            tabs,
            studioTabs: document.querySelectorAll('#view [data-action="studio-tab"]').length,
            strip: strip ? { ox: getComputedStyle(strip).overflowX, sw: strip.scrollWidth, cw: strip.clientWidth } : null,
            panels,
            lastPanel: lastPanel ? t(lastPanel.querySelector('h2')) : '',
            footAfter: !!(foot && lastPanel && lastPanel.compareDocumentPosition(foot) & Node.DOCUMENT_POSITION_FOLLOWING),
            foot: t(foot),
            docW: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
            innerW: window.innerWidth
          };
        });
        check(`${size}: the route is console-brand and the h1 is Portal and brand`, got.route === 'console-brand' && got.h1 === 'Portal and brand', [got.route, got.h1]);
        check(`${size}: the title line is §14's, word for word`, copy.has(got.title, 'studioTitle') && got.title === copy.studioTitle, got.title);
        check(`${size}: the title line is set in the display italic (the h1's face)`, got.titleItalic === 'italic' && sq(got.titleFace).split(',')[0] === sq(got.display).split(',')[0], [got.titleItalic, got.titleFace, got.display]);
        check(`${size}: today's sentence stays under it`, got.sentence.indexOf('How your portal looks to investors, and what onboarding asks of them.') >= 0, got.sentence);
        check(`${size}: the draft bar reads §14's sentence (0 changes)`, copy.has(got.bar, 'draftBar') && got.bar === bar(0), got.bar);
        check(`${size}: Publish changes and Discard changes`, got.publish === copy.studioPublish && got.discard === 'Discard changes', [got.publish, got.discard]);
        const wantOpts = got.investors.filter(Boolean).concat(['a new investor, before sign-in']);
        check(`${size}: Preview as an investor lists each investor of the firm and a new investor, before sign-in`, got.previewLabel === copy.previewAsInvestor && JSON.stringify(got.previewOptions) === JSON.stringify(wantOpts), [got.previewLabel, got.previewOptions.slice(0, 4), got.previewOptions.length, wantOpts.length]);
        check(
          `${size}: four section tabs in order with their §14 descriptions`,
          got.tabs.length === 4 && TABS.every(([k, n, d], i) => got.tabs[i].key === k && got.tabs[i].name === n && got.tabs[i].sub === d) && got.tabs[0].current === 'true',
          got.tabs.map((x) => `${x.key}|${x.name}|${x.sub}|${x.current}`)
        );
        check(`${size}: the four tabs are the page's only studio-tab controls`, got.studioTabs === 4, got.studioTabs);
        check(`${size}: Brand assets shows Identity, Logo, Color and Pictures`, ['Identity', 'Logo', 'Color', 'Pictures'].every((p) => got.panels.indexOf(p) >= 0), got.panels);
        check(`${size}: Configuration is the last panel and the §14 Configuration line follows it`, got.lastPanel === 'Configuration' && got.footAfter && got.foot === copy.configuration, [got.lastPanel, got.footAfter, got.foot]);
        if (size === 'phone') {
          check('phone: every tab is 48px tall, its description hidden', got.tabs.every((x) => Math.round(x.h) === 48 && !x.subShown), got.tabs.map((x) => `${x.name} ${x.h} ${x.subShown}`));
          check('phone: the tabs are a strip scrolling in its own box', !!got.strip && /^(auto|scroll)$/.test(got.strip.ox) && got.strip.cw <= w, got.strip);
        } else check('desktop: each tab shows its description', got.tabs.every((x) => x.subShown), got.tabs.map((x) => `${x.name} ${x.subShown}`));
        check(`${size}: the document is ${w}px wide`, got.docW === w && got.innerW === w, [got.docW, got.innerW]);
        if (process.env.LOOK18_DOM) {
          fs.mkdirSync(process.env.LOOK18_DOM, { recursive: true });
          fs.writeFileSync(path.join(process.env.LOOK18_DOM, `diy-brand-studio-${w}.html`), await fr.content());
        }
        await lib19.shot(A.page, L.OUT, `studio19-layout-${size}`);
        await common(check, A, fr, size);
        await quiet(check, A, fr);
        if (size === 'desktop') {
          // the role guard: Staff cannot open the page
          await openAs(fr, 'team');
          const st = await fr.evaluate(() => ({ route: window.CVPortal.state.route, studio: !!document.querySelector('#view .st-tabs'), text: (document.getElementById('view') || document.body).innerText.slice(0, 400), view: window.CVPortal.roles.REFUSALS.view }));
          check('Staff: Portal and brand does not open (no studio drawn)', !st.studio && (st.route !== 'console-brand' || st.text.indexOf(st.view) >= 0), st);
        }
      } finally {
        await A.context.close();
      }
    }
  },

  draft: draftPart,

  async theme({ check, S }) {
    const { A, fr } = await studio(S, 'desktop');
    try {
      await tab(fr, 'theme');
      // control -> [selector of each option, stored path, stored value]
      const sel = (path, v) => `#view [data-path="${path}"][data-value="${v}"]`;
      // 19-30: Header shape is set by every layout (19-26 L4), so it is not drawn: "{Layout} sets this." stands in its place
      // (part layout checks the line); the other controls are honoured by the layout in force (office, the default)
      const shape = await fr.evaluate(() => ({ n: document.querySelectorAll('#view input[data-path="theme.header"]').length, lay: window.CVPortal.brand.LAYOUTS[window.CVPortal.brand.layoutOf(window.CVPortal.studio.draft.applied()).layout].label, text: document.getElementById('view').innerText }));
      check('Header shape: not drawn, "{Layout} sets this." in its place (19-30)', shape.n === 0 && shape.text.indexOf(`${shape.lay} sets this.`) >= 0, [shape.n, shape.lay]);
      const CONTROLS = [
        ['Header color', 'theme.nav', [['White', 'light'], ['Brand color', 'brand'], ['Graphite', 'graphite']], (v) => `#view input[data-bind="tenant:nav"][value="${v}"]`],
        ['Navigation on phones', 'theme.phoneNav', [['Bottom tabs', 'tabs'], ['Tab strip', 'strip'], ['Menu button', 'menu']], (v) => sel('theme.phoneNav', v)],
        ['Corners', 'radius', [['Square', 'sharp'], ['Rounded', 'soft'], ['Round', 'round']], (v) => `#view input[data-bind="tenant:radius"][value="${v}"]`],
        ['Density', 'theme.density', [['Compact', 'compact'], ['Standard', 'standard'], ['Generous', 'generous']], (v) => sel('theme.density', v)],
        ['Buttons', 'theme.buttons', [['Filled', 'filled'], ['Outlined', 'outlined']], (v) => sel('theme.buttons', v)],
        ['Footer layout', 'theme.footer.layout', [['Columns', 'columns'], ['Single line', 'single']], (v) => sel('theme.footer.layout', v)],
        ['Appearance', 'appearance', [['Follow device', 'system'], ['Light', 'light'], ['Dark', 'dark']], (v) => `#view input[data-bind="tenant:appearance"][value="${v}"]`]
      ];
      const fonts = await fr.evaluate(() => Object.keys(window.CVPortal.brand.FONTS));
      CONTROLS.push(['Typeface', 'font', ['layout'].concat(fonts).map((k) => [k, k]), (v) => `#view input[data-bind="tenant:font"][value="${v}"]`]);
      for (const [name, p, opts, at] of CONTROLS) {
        const bad = [];
        for (const [label, v] of opts) {
          if (!(await has(fr, at(v)))) {
            bad.push(`${label}: no control`);
            continue;
          }
          const shown = await fr.evaluate((s) => document.querySelector(s).closest('label, button').textContent.replace(/\s+/g, ' ').trim(), at(v));
          if (name !== 'Typeface' && shown.indexOf(label) !== 0) bad.push(`${label}: reads "${shown}"`);
          await T.press(fr, at(v));
          await fr.waitForTimeout(120);
          const inDraft = await fr.evaluate((p) => window.CVPortal.studio.draft.get(p), p);
          if (inDraft !== v) bad.push(`${label}: draft ${JSON.stringify(inDraft)}`);
          await publish(fr);
          const pub = await tenantAt(fr, p);
          if (pub !== v) bad.push(`${label}: published ${JSON.stringify(pub)}`);
          const look = await fr.evaluate(() => window.CVPortal.brand.lookOf(window.CVPortal.state.ws.tenant));
          if (p === 'theme.header' && look.header !== v) bad.push(`${label}: lookOf header ${look.header}`);
          if (p === 'theme.nav' && look.nav !== v) bad.push(`${label}: lookOf nav ${look.nav}`);
          const chosen = await fr.evaluate((s) => {
            const el = document.querySelector(s);
            const c = el && el.tagName === 'SPAN' ? el.previousElementSibling : el;
            return !!c && (c.checked === true || c.getAttribute('aria-pressed') === 'true');
          }, at(v));
          if (!chosen) bad.push(`${label}: not shown as chosen after Publish`);
        }
        check(`${name}: every option (${opts.length}) stores ${p} in the draft and, after Publish, in the tenant`, bad.length === 0, bad);
      }
      const nav = await fr.evaluate(() => {
        const t = window.CVPortal.state.ws.tenant;
        return { type: typeof (t.theme || {}).nav, items: Object.prototype.hasOwnProperty.call(t.theme || {}, 'navItems'), header: (t.theme || {}).header };
      });
      check("theme.nav is a string, theme.navItems is never written, 'center' never stored", nav.type === 'string' && !nav.items && nav.header !== 'center', nav);
      const centerSrc = fs.readFileSync(path.join(X.ROOT, 'assets/js/studio.js'), 'utf8');
      check("studio.js never stores 'center' nor writes theme.navItems", !/['"]center['"]/.test(centerSrc) && !/navItems/.test(centerSrc));
      // the type list: eight pairs in their own faces, each with its label and note
      const unq = "(s) => s.replace(/[\"']/g, '').trim()";
      // each face is fetched when its "Aa" is drawn: wait (up to 8 seconds) until every one has loaded
      await fr
        .waitForFunction(
          (unqSrc) => {
            const unq = eval(unqSrc);
            const F = window.CVPortal.brand.FONTS;
            return Object.keys(F).every((k) => {
              const fam = unq(F[k].display.split(',')[0]);
              return Array.from(document.fonts).some((ff) => unq(ff.family) === fam && ff.status === 'loaded');
            });
          },
          unq,
          { timeout: 8000 }
        )
        .catch(() => {});
      const types = await fr.evaluate((unqSrc) => {
        const unq = eval(unqSrc);
        const F = window.CVPortal.brand.FONTS;
        // the pairs (FONTS keys); the first option, the layout's own type (19-30), is part layout's
        return Array.from(document.querySelectorAll('#view input[data-bind="tenant:font"]')).filter((i) => !!F[i.value]).map((i) => {
          const box = i.closest('.st-font') || i.parentElement;
          const aa = box.querySelector('.cs-font-aa');
          const first = aa ? unq(getComputedStyle(aa).fontFamily.split(',')[0]) : '';
          const f = F[i.value];
          return { k: i.value, aa: aa ? aa.textContent : '', fam: first, want: unq(f.display.split(',')[0]), loaded: !!first && Array.from(document.fonts).some((ff) => unq(ff.family) === first && ff.status === 'loaded'), text: box.textContent.replace(/\s+/g, ' ').trim(), label: f.label, note: f.note };
        });
      }, unq);
      check(`the type list shows eight pairs (${types.length})`, types.length === 8 && types.some((x) => x.k === 'bonanova'), types.map((x) => x.k));
      const wrong = types.filter((x) => x.aa !== 'Aa' || x.fam !== x.want || !x.loaded || x.text.indexOf(x.label) < 0 || x.text.indexOf(x.note) < 0);
      check("each pair shows 'Aa' in its own face (loaded) with its label and note", wrong.length === 0, wrong);
      await common(check, A, fr, 'theme');
      await quiet(check, A, fr);
    } finally {
      await A.context.close();
    }
  },

  async footer({ check, S }) {
    const { A, fr } = await studio(S, 'desktop');
    try {
      await tab(fr, 'theme');
      const add = async (label, url) => {
        await fr.fill('#st-footer-label', label);
        await fr.fill('#st-footer-url', url);
        await T.press(fr, '#view [data-action="footer-link-add"]');
        await fr.waitForTimeout(150);
        return fr.evaluate(() => {
          const err = document.getElementById('st-footer-url-err');
          return { links: (window.CVPortal.studio.draft.get('theme.footer.links') || []).length, err: err && !err.hidden ? err.textContent.trim() : '', invalid: document.getElementById('st-footer-url').getAttribute('aria-invalid') };
        });
      };
      const r1 = await add('Investor letters', 'http://example.com/letters');
      check('an http:// address is refused with the field error, nothing stored', r1.links === 0 && !!r1.err && r1.invalid === 'true', r1);
      const r2 = await add('Investor letters', 'https://example.com/letters');
      check('an https:// address is stored', r2.links === 1 && !r2.err, r2);
      await add('Track record', 'https://example.com/track');
      await add('Press', 'https://example.com/press');
      const r4 = await add('Careers', 'https://example.com/careers');
      check('four links stored', r4.links === 4 && !r4.err, r4);
      const r5 = await add('Fifth', 'https://example.com/fifth');
      check('a fifth link is refused with the field error', r5.links === 4 && !!r5.err, r5);
      const long = await fr.evaluate(() => document.getElementById('st-footer-label').maxLength);
      check('a label takes up to 32 characters', long === 32, long);
      await publish(fr);
      const pub = await fr.evaluate(() => (window.CVPortal.state.ws.tenant.theme.footer || {}).links || []);
      check('after Publish tenant.theme.footer.links holds the four https links', pub.length === 4 && pub.every((l) => /^https:\/\//.test(l.url) && l.label), pub);
      await common(check, A, fr, 'footer');
      await quiet(check, A, fr);
    } finally {
      await A.context.close();
    }
  },

  async showson({ check, S }) {
    const { A, fr } = await studio(S, 'desktop');
    try {
      for (const key of ['assets', 'theme']) {
        await tab(fr, key);
        const boxes = await fr.evaluate(() =>
          Array.from(document.querySelectorAll('#view .st-section > .cs-panel')).map((p) => {
            const h = (p.querySelector('h2') || { textContent: '' }).textContent.trim();
            const box = p.querySelector('.st-shows');
            return { h, has: !!box, title: box ? (box.querySelector('.st-shows-h') || { textContent: '' }).textContent.trim() : '', list: box ? Array.from(box.querySelectorAll('li')).map((l) => l.textContent.trim()) : [], link: box ? (box.querySelector('[data-studio-go="preview"]') || { textContent: '' }).textContent.trim() : '' };
          })
        );
        const bad = boxes.filter((b) => !b.has || b.title !== copy.showsOn || !b.list.length || b.link !== copy.seeAcross);
        check(`${key}: every setting (${boxes.length}) has Shows on with its surfaces and See it across the portal`, boxes.length >= 4 && bad.length === 0, bad);
        if (key === 'assets') {
          const logo = boxes.find((b) => b.h === 'Logo');
          const color = boxes.find((b) => b.h === 'Color');
          check('Logo shows on §8\'s seven surfaces', !!logo && JSON.stringify(logo.list) === JSON.stringify(LOGO_ON), logo && logo.list);
          check('Color shows on §8\'s seven surfaces', !!color && JSON.stringify(color.list) === JSON.stringify(COLOR_ON), color && color.list);
        }
      }
      await T.press(fr, '#view .st-section .st-shows [data-studio-go="preview"]');
      await fr.waitForTimeout(250);
      const st = await fr.evaluate(() => ({ section: window.CVPortal.state.studioSection, current: (document.querySelector('#view .st-tabs [aria-current="true"]') || { textContent: '' }).textContent.replace(/\s+/g, ' ').trim(), route: window.CVPortal.state.route }));
      check('See it across the portal opens the Preview section', st.section === 'preview' && st.current.indexOf('Preview') === 0 && st.route === 'console-brand', st);
      await common(check, A, fr, 'showson');
      await quiet(check, A, fr);
    } finally {
      await A.context.close();
    }
  },

  async guard({ check, S }) {
    const { A, fr } = await studio(S, 'desktop');
    try {
      const DOC = { version: 1, page: 'home', blocks: [{ id: 'f-portfolio', type: 'fixed', area: 'portfolio' }, { id: 'b-text', type: 'text', variant: 'plain', heading: 'About us', body: 'Text.' }] };
      const stage = (o) =>
        fr.evaluate(
          ({ o, DOC }) => {
            const NS = window.CVPortal;
            window.__g19 = { validated: [], guarded: [] };
            // 19-07's NS.pageSchema is frozen: the stand-in is a copy of it with validate replaced
            window.__realSchema = window.__realSchema || NS.pageSchema || {};
            window.__realGuard = window.__realGuard || (NS.blocks && NS.blocks.guard) || null;
            NS.pageSchema = Object.assign({}, window.__realSchema, {
              validate: (doc) => {
                window.__g19.validated.push(doc && doc.page);
                return o.validate === 'fail' && doc && doc.page === 'home' ? { ok: false, path: 'blocks', code: 'fixed-missing' } : { ok: true };
              }
            });
            NS.blocks = NS.blocks || {};
            if (o.guard === 'absent') delete NS.blocks.guard;
            else
              NS.blocks.guard = (block, ctx) => {
                window.__g19.guarded.push({ id: block && block.id, hasT: !!(ctx && ctx.t) });
                return o.guard === 'fail' && block && block.id === 'b-text' ? { ok: false, ratio: 2.1, need: 4.5 } : { ok: true, ratio: 7, need: 4.5 };
              };
            NS.studio.draft.set('pages.home', JSON.parse(JSON.stringify(DOC)));
            NS.app.render();
          },
          { o, DOC }
        );
      const result = () =>
        fr.evaluate(() => {
          const t = window.CVPortal.state.ws.tenant;
          const err = document.querySelector('#view .st-publish-err');
          return { err: err && !err.hidden ? err.textContent.replace(/\s+/g, ' ').trim() : '', published: !!(t.pages && t.pages.published && t.pages.published.home), draft: !!(t.draft && t.draft.pages && t.draft.pages.home), g: window.__g19 };
        });
      const clearPub = () => fr.evaluate(() => { const t = window.CVPortal.state.ws.tenant; if (t.pages && t.pages.published) delete t.pages.published.home; });
      // the real validator (19-07) first: the template's default home page, put in the draft, publishes
      const real = await fr.evaluate(() => {
        const NS = window.CVPortal;
        if (!NS.pageSchema || typeof NS.pageSchema.validate !== 'function' || typeof NS.pageSchema.defaultsFor !== 'function') return { absent: true };
        const t = NS.state.ws.tenant;
        if (t.pages && t.pages.published) delete t.pages.published.home;
        const doc = NS.pageSchema.defaultsFor(NS.brand.lookOf(t).template, 'home');
        NS.studio.draft.set('pages.home', doc);
        NS.app.render();
        return { absent: false };
      });
      if (!real.absent) {
        await publish(fr);
        const r0 = await result();
        check("the real NS.pageSchema.validate (19-07): the template's default home page publishes", !r0.err && r0.published && !r0.draft, r0);
      } else check('NOTE NS.pageSchema.validate is not on this tree (19-07): the real validator was not exercised', true);
      await clearPub();
      await stage({ validate: 'fail', guard: 'absent' });
      await publish(fr);
      const a = await result();
      check('validate fails the draft home page: Publish blocked with "1 block needs attention before you can publish."', a.err === '1 block needs attention before you can publish.' && copy.has(a.err, 'errPublishBlocked') && !a.published && a.draft && a.g.validated.indexOf('home') >= 0, a);
      await stage({ validate: 'ok', guard: 'absent' });
      await publish(fr);
      const b = await result();
      check('validate passes and no NS.blocks.guard: Publish proceeds', !b.err && b.published && !b.draft, b);
      await clearPub();
      await stage({ validate: 'ok', guard: 'fail' });
      await publish(fr);
      const c = await result();
      check('a stand-in guard fails one block: Publish blocked with n = 1', c.err === '1 block needs attention before you can publish.' && !c.published && c.draft && c.g.guarded.length >= 2 && c.g.guarded.every((x) => x.hasT), c);
      await stage({ validate: 'ok', guard: 'ok' });
      await publish(fr);
      const d = await result();
      check('the guard passes every block: Publish proceeds', !d.err && d.published && !d.draft, d);
      // the real guard: the investor page's tokens (the layout's), not the console's
      const ROLES6 = ['paper', 'plate', 'rail', 'tint', 'band', 'brand'];
      const layoutCase = (o) =>
        fr.evaluate(
          ({ o, ROLES6 }) => {
            const NS = window.CVPortal;
            NS.pageSchema = window.__realSchema;
            const real = window.__realGuard;
            const t = NS.state.ws.tenant;
            if (t.pages && t.pages.published) delete t.pages.published.home;
            delete t.draft;
            const old = document.getElementById('g19-plant');
            if (old) old.remove();
            if (o.plant) {
              const st = document.createElement('style');
              st.id = 'g19-plant';
              st.textContent = `body.edition-diy.lay-quarterly:not(.mode-console) { --lay-surface: ${o.plant}; }`;
              document.head.appendChild(st);
            }
            const roles = o.roles;
            const blocks = roles.map((r) => ({ id: 'b-' + r, type: 'text', variant: 'one-column', heading: 'About us', text: 'Text.', background: r === 'tint' ? { kind: 'tint' } : { kind: 'color', role: r } }));
            if (o.primary) NS.studio.draft.set('colors.primary', o.primary);
            NS.studio.draft.set('theme.layout', 'quarterly');
            // the template's default home page (it passes the real validator) with the blocks after it
            const base = NS.pageSchema.defaultsFor(NS.brand.lookOf(NS.studio.draft.applied()).template, 'home');
            NS.studio.draft.set('pages.home', Object.assign({}, base, { blocks: base.blocks.concat(blocks) }));
            NS.app.render();
            // the console's own judgement of each block (its tokens), and the one Publish makes (recorded, never changed)
            const after = NS.studio.draft.applied();
            const consoleCtx = Object.assign({}, NS.blocks.ctx(after));
            const cons = {};
            blocks.forEach((b) => (cons[b.id] = real(b, consoleCtx).ratio));
            window.__g19 = { pub: {} };
            NS.blocks.guard = (b, ctx) => {
              const r = real(b, ctx);
              if (b && /^b-/.test(b.id)) window.__g19.pub[b.id] = r.ratio;
              return r;
            };
            return cons;
          },
          { o, ROLES6 }
        );
      const layoutResult = () =>
        fr.evaluate(() => {
          const t = window.CVPortal.state.ws.tenant;
          const err = document.querySelector('#view .st-publish-err');
          const out = { err: err && !err.hidden ? err.textContent.replace(/\s+/g, ' ').trim() : '', published: !!(t.pages && t.pages.published && t.pages.published.home), draft: !!(t.draft && t.draft.pages && t.draft.pages.home), layout: window.CVPortal.app.getPath(t, 'theme.layout'), pub: window.__g19.pub, frames: document.querySelectorAll('iframe').length };
          window.CVPortal.blocks.guard = window.__realGuard;
          const p = document.getElementById('g19-plant');
          if (p) p.remove();
          return out;
        });
      await fr.evaluate(() => {
        window.CVPortal.app.render();
      });
      const hasReal = await fr.evaluate(() => typeof window.__realGuard === 'function');
      if (!hasReal) check('the real NS.blocks.guard (19-13) was kept before the stand-ins', false, 'window.__realGuard missing');
      else {
        const frames0 = await fr.evaluate(() => document.querySelectorAll('iframe').length);
        const consE = await layoutCase({ plant: '#767676', roles: ['paper', 'plate'] });
        await publish(fr);
        const e = await layoutResult();
        e.console = consE;
        check(
          'the real guard, Quarterly in the draft, its plate planted at #767676 on investor pages: the console passes the plate block, the investor page fails it, Publish blocked with n = 1',
          consE['b-plate'] >= 4.5 && e.pub['b-plate'] < 4.5 && e.pub['b-paper'] >= 4.5 && e.err === '1 block needs attention before you can publish.' && !e.published && e.draft && e.frames === frames0,
          e
        );
        const consF = await layoutCase({ primary: '#5B6CFF', roles: ROLES6 });
        await publish(fr);
        const g = await layoutResult();
        g.console = consF;
        check(
          'the real guard, the sponsor colour #5B6CFF under Quarterly, a block on every role: passes on the console and the investor page, Publish proceeds',
          ROLES6.every((r) => consF['b-' + r] >= 4.5 && g.pub['b-' + r] >= 4.5) && !g.err && g.published && !g.draft && g.layout === 'quarterly' && g.frames === frames0,
          g
        );
      }
      await common(check, A, fr, 'guard');
      await quiet(check, A, fr);
    } finally {
      await A.context.close();
    }
  },

  async pages({ check, S }) {
    for (const size of ['desktop', 'phone']) {
      const { A, fr } = await studio(S, size);
      try {
        await tab(fr, 'pages');
        const got = await fr.evaluate(() => {
          const t = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
          const list = Array.from(document.querySelectorAll('#view .st-pagelist li')).map((li) => t(li.querySelector('.st-pagelist-name')));
          const lab = (path) => {
            const el = document.querySelector(`#view [data-bind="tenant:${path}"]`);
            if (!el) return null;
            const f = el.type === 'radio' ? el.closest('fieldset') : null;
            if (f) return t(f.querySelector('legend'));
            const l = el.closest('label');
            return l ? t(l.querySelector('span')) : '';
          };
          return {
            list,
            heads: Array.from(document.querySelectorAll('#view .st-section .cs-panel-head h2')).map(t),
            fields: ['home.about', 'home.m1v', 'onboarding.accreditation', 'onboarding.esign', 'onboarding.ach', 'support.team', 'support.email', 'support.phone', 'support.hours', 'signin.headline', 'signin.sub', 'disclaimer', 'postalAddress'].map((p) => [p, lab(p)])
          };
        });
        check(`${size}: the Pages section lists §8's nine entries in order`, JSON.stringify(got.list) === JSON.stringify(PAGES8), got.list);
        check(`${size}: Investor home page, Investor onboarding and Support and disclosures panels`, ['Investor home page', 'Investor onboarding', 'Support and disclosures'].every((h) => got.heads.indexOf(h) >= 0), got.heads);
        const words = { 'home.about': 'About your firm', 'home.m1v': 'Headline figure 1', 'onboarding.accreditation': 'Ask for accreditation', 'onboarding.esign': 'Require consent to electronic delivery', 'onboarding.ach': 'Direct deposit', 'support.team': 'Team name', 'support.email': 'Email', 'support.phone': 'Phone', 'support.hours': 'Hours', 'signin.headline': 'Sign-in heading', 'signin.sub': 'Sign-in text', disclaimer: 'Footer disclosure', postalAddress: 'Postal address' };
        const off = got.fields.filter(([p, l]) => l === null || l.indexOf(words[p]) !== 0);
        check(`${size}: today's fields with today's words`, off.length === 0, off);
        if (size === 'desktop') {
          await fr.fill('#view [data-bind="tenant:support.team"]', 'Investor relations desk');
          await fr.waitForTimeout(150);
          const was = await tenantAt(fr, 'onboarding.esign');
          await T.press(fr, '#view [data-bind="tenant:onboarding.esign"]');
          await fr.waitForTimeout(150);
          const d = await draftOf(fr);
          check('Team name and the e-delivery switch go to the draft', !!d && d.fields['support.team'] === 'Investor relations desk' && d.fields['onboarding.esign'] === !was && (await tenantAt(fr, 'support.team')) !== 'Investor relations desk', d);
          await publish(fr);
          check('after Publish the tenant holds both', (await tenantAt(fr, 'support.team')) === 'Investor relations desk' && (await tenantAt(fr, 'onboarding.esign')) === !was && !(await draftOf(fr)));
        }
        await common(check, A, fr, `pages ${size}`);
        await quiet(check, A, fr);
      } finally {
        await A.context.close();
      }
    }
  }
};

// part samples (fix-sample-look): in the browser-storage mode (diy.html in the frame, no server), for EVERY built-in sample
// firm (NS.TENANTS but the template 'new-client'), as its Owner: Theme › Corners Square and Appearance Follow device (the two
// look fields normalize remaps for a firm older than its look versions), Publish, reload the page; as the sample investor
// the tenant still holds radius 'sharp' and appearance 'system', and the investor page's computed --radius-panel is the
// Square panel radius (RADII.sharp.panel, 4px), not Rounded's.
async function samplesPart({ check, S }) {
  const { A } = await studio(S, 'desktop');
  let fr = A.page.frames().find((f) => f.url().indexOf('diy.html') >= 0);
  try {
    const firms = await fr.evaluate(() => window.CVPortal.TENANTS.map((t) => t.id).filter((id) => id !== 'new-client'));
    check(`built-in sample firms found (${firms.length})`, firms.length >= 2, firms);
    for (const id of firms) {
      await openAs(fr, 'owner', id);
      await fr.waitForSelector('#view .st-tabs', { timeout: 8000 }).catch(() => {});
      await tab(fr, 'theme');
      const sq = '#view input[data-bind="tenant:radius"][value="sharp"]';
      const sys = '#view input[data-bind="tenant:appearance"][value="system"]';
      const drawn = { sq: await has(fr, sq), sys: await has(fr, sys) };
      check(`${id}: Corners Square and Appearance Follow device are drawn`, drawn.sq && drawn.sys, drawn);
      if (!drawn.sq || !drawn.sys) continue;
      await T.press(fr, sq);
      await fr.waitForTimeout(120);
      await T.press(fr, sys);
      await fr.waitForTimeout(120);
      await publish(fr);
      const pub = await fr.evaluate(() => ({ radius: window.CVPortal.state.ws.tenant.radius, appearance: window.CVPortal.state.ws.tenant.appearance }));
      check(`${id}: after Publish the tenant holds radius sharp and appearance system`, pub.radius === 'sharp' && pub.appearance === 'system', pub);
      await fr.waitForTimeout(500); // the store writes 300 ms after a save
      fr = await A.reload();
      await openAs(fr, 'investor', id);
      await fr.waitForTimeout(400);
      const got = await fr.evaluate(() => ({
        radius: window.CVPortal.state.ws.tenant.radius,
        appearance: window.CVPortal.state.ws.tenant.appearance,
        panel: getComputedStyle(document.documentElement).getPropertyValue('--radius-panel').trim(),
        want: window.CVPortal.brand.RADII ? window.CVPortal.brand.RADII.sharp.panel + 'px' : '4px',
        route: window.CVPortal.state.route
      }));
      check(`${id}: after a reload the investor page keeps Square (--radius-panel ${got.want}) and Follow device`, got.radius === 'sharp' && got.appearance === 'system' && got.panel === got.want, got);
    }
    // A sample firm stored by an earlier build (seeded, never reloaded: no tenant.look) with Square set after seeding keeps
    // it; a portal from before the look versions (no look, no home) still opens Rounded once.
    const id = firms[0];
    const cases = [['stored without a look by an earlier build', false, 'sharp'], ['older than the look versions (no home)', true, 'soft']];
    for (const [name, old, want] of cases) {
      await fr.evaluate(
        ([id, old]) => {
          const NS = window.CVPortal;
          const ws = JSON.parse(JSON.stringify(NS.seedWorkspace(NS.TENANTS.find((t) => t.id === id))));
          delete ws.tenant.look;
          if (old) {
            delete ws.tenant.home;
            delete ws.tenant.postalAddress;
          }
          ws.tenant.radius = 'sharp';
          NS.store.set('ws:' + id, ws);
        },
        [id, old]
      );
      fr = await A.reload();
      await openAs(fr, 'investor', id);
      await fr.waitForTimeout(400);
      const got = await fr.evaluate(() => ({ radius: window.CVPortal.state.ws.tenant.radius, look: window.CVPortal.state.ws.tenant.look, panel: getComputedStyle(document.documentElement).getPropertyValue('--radius-panel').trim() }));
      check(`${id} ${name}: opens with radius ${want}`, got.radius === want && got.look === 5, got);
    }
    await quiet(check, A, fr);
  } finally {
    await A.context.close();
  }
}

X.notePhone();
L.runParts({ page: parts.page, layout: layoutPart, photos: photosPart, draft: draftPart, theme: parts.theme, footer: parts.footer, showson: parts.showson, guard: parts.guard, pages: parts.pages, samples: samplesPart }, { name: 'STUDIO19', unit: 'parts', flag: '--only', browser: true });
