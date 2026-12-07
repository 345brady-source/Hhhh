// gate: browser
// last "OFFERINGS PAGE: PASS (parts run: 5)"
// Plan 18-08 (UI-06, UI-10, UI-11; D-05, C4, C5; 18-UI-SPEC §6.4): Offerings and Offering intake on one page, measured in the
// portal itself, in the sandboxed frame that refuses every connection (lib18.framedAt), at 1280 and on the iPhone profile
// (Chromium stands in for WebKit: the NOTE line says so).
// Parts:
//   admin-desktop  diy.html as an admin at 1280: location.hash 'console-intake' shows one h1 (Offerings), the Offerings panel
//                  (the ledger or the empty sentence), then a panel whose h2 is Offering intake holding #ik-files (still an
//                  input type=file), the paste field, the two sample buttons, Apply to, the publish checkbox and Read
//                  documents; that h2 has tabindex -1, is document.activeElement and its top lies within 8px under the top of
//                  the viewport; the menu has no link to #console-intake and the Offerings link has aria-current page on both
//                  routes; #console-offerings shows the same page at its top; the page is no wider than the screen
//   admin-phone    the iPhone profile, diy.html admin: the same; the focused heading's top is at or below the pinned menu's
//                  bottom (--cs-nav-pin, and the menu row's own box) and within 8px of it; document scrollWidth 390
//   roles          diy.html at 1280 with the role set explicitly to team, readonly and accountant (roles.js hides
//                  console-intake for all three) and to admin and owner (it allows them): for the three, #console-offerings and
//                  #console-intake both show the head with today's read-only sentence and the Offerings panel, no intake panel,
//                  no Set up from documents and no Add offering, the Offerings link current; admin and owner see the intake
//                  panel; a team member of a firm with no offerings sees "No offerings yet. An admin on your team adds each
//                  offering."
//   steps          diy.html admin at 1280: the hedge sample read inside the panel (h2 Reading the documents, the documents list,
//                  the progress line, Stop) without leaving the page, then the review (h2 the review heading; its panel head
//                  holds the ik-restart button then the ik-apply button; every field, quote, chip and button of the base tree's
//                  review in the same order; the subscription agreement, when found, a ruled section), each step change
//                  scrolling the heading to the top and focusing it; Investors and back to #console-offerings shows the review
//                  still (ikState); applying shows the done step (h2 "<name> is set up", Set up another then Open the offering
//                  in its panel head) on the merged page; while the agreement reading runs, its line on the done step updates on
//                  #console-offerings as on #console-intake (intake.js readPart's re-render names both routes)
//   managed        index.html at 1280: Carrow & Vale staff see the intake panel as the admin does; sponsor staff (role-sponsor)
//                  see the head, the Offerings panel and no intake panel on both routes
// LOOK18_DOM=<folder>: each part also saves the page (page.content()) of every screen it measures, at its size, as
// <folder>/<edition>-<screen>-<size>.html, for sloplint18.
//   NODE_PATH=$(npm root -g) node offerings-page.js [--only admin-desktop,admin-phone,roles,steps,managed]
// The last line is "OFFERINGS PAGE: PASS (parts run: N)" or "OFFERINGS PAGE: FAIL (parts run: N) - <failed parts>".
const fs = require('fs');
const path = require('path');
const X = require('./lib18.js');

const L = X.L;
const T = X.T;

L.describeShots([
  [/^offerings-intake-reading-1280\.png$/, 'The intake panel at its reading step (Reading the documents, the documents list, the progress line, Stop), still on the Offerings page.'],
  [/^offerings-intake-review-(1280|390)\.png$/, 'The intake panel at its review step: Review the setup with Start over and Create the offering in its head, its sections ruled inside the one panel.'],
  [/^offerings-intake-done-(1280|390)\.png$/, 'The intake panel at its done step: "<name> is set up" with Set up another and Open the offering, on the Offerings page.'],
  [/^offerings-team-(1280|390)\.png$/, 'A team member on Offerings: the read-only sentence and the ledger, no intake panel and no intake buttons.'],
  [/^offerings-intake-upload-(1280|390)\.png$/, 'The one Offerings page opened at #console-intake: the head, the Offerings ledger, then the Offering intake panel at its upload step, its heading at the top and focused.'],
  [/^offerings-top-(1280|390)\.png$/, 'The same page opened at #console-offerings: its top, the Offerings link current in the menu.']
]);

/** Signs in on the console of `page` as `role`, opens `route` and waits for the frame. */
async function consoleAt(S, size, o) {
  o = o || {};
  const page = o.page || 'diy.html';
  const { A, fr, origin } = await X.framedAt(S, size, { page });
  await T.sample(fr, { role: o.role || (page === 'index.html' ? 'staff' : 'admin') });
  await fr.evaluate((r) => window.CVPortal.app.go(r), o.route || 'console');
  await fr.waitForSelector('.cs > .cs-nav nav a', { timeout: 15000 });
  await fr.evaluate(() => document.fonts.ready);
  if (size === 'desktop') await A.page.mouse.move(700, 500);
  await fr.waitForTimeout(300);
  return { A, fr, origin };
}

/** Opens `route` from wherever the page is and waits for its drawing (and the focus that follows it). */
async function routeTo(fr, route, sel) {
  await fr.evaluate((r) => (location.hash = r), route);
  await fr.waitForFunction((r) => window.CVPortal.state.route === r, route, { timeout: 15000 });
  if (sel) await fr.waitForSelector(sel, { timeout: 15000 });
  await fr.waitForTimeout(400);
}

/** The merged page as the check reads it: heads, panels in order, the intake panel's controls, the focus and the menu. */
const pageOf = (fr) =>
  fr.evaluate(() => {
    const main = document.querySelector('#main');
    const txt = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
    const h1 = Array.from(main.querySelectorAll('h1')).map(txt);
    const ikHead = Array.from(main.querySelectorAll('h2')).find((h) => /^(Offering intake|Reading the documents|Review the setup|Structure: .+|.+ is set up)$/.test(txt(h)) && !!h.closest('.cs-panel, section'));
    const ikPanel = ikHead ? ikHead.closest('.cs-panel, section') : null;
    const ledger = main.querySelector('table.cs-tbl th[scope="col"]');
    const offPanel = Array.from(main.querySelectorAll('.cs-panel, section')).find((s) => (s.querySelector('table.cs-tbl') && /^Offering$/.test(txt(s.querySelector('table.cs-tbl th[scope="col"]')))) || /^No offerings yet\./.test(txt(s.querySelector('.cs-muted'))));
    const before = (a, b) => !!(a && b && a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
    const headP = main.querySelector('.cs-head p');
    const headBtns = Array.from(main.querySelectorAll('.cs-head .cs-actions a, .cs-head .cs-actions button')).map(txt);
    const files = ikPanel && ikPanel.querySelector('#ik-files');
    const read = ikPanel && ikPanel.querySelector('[data-action=ik-read]');
    const a = document.activeElement;
    const r = ikHead ? ikHead.getBoundingClientRect() : null;
    const row = document.querySelector('.cs > .cs-nav > nav');
    const rr = row ? row.getBoundingClientRect() : null;
    const navPos = row ? getComputedStyle(document.querySelector('.cs > .cs-nav')).position : '';
    const menu = Array.from(document.querySelectorAll('.cs > .cs-nav nav a'));
    return {
      route: window.CVPortal.state.route,
      h1,
      headSub: txt(headP),
      headBtns,
      ikHead: txt(ikHead),
      ikTab: ikHead ? ikHead.getAttribute('tabindex') : null,
      ikLevel: ikHead ? ikHead.tagName : '',
      ikPanel: !!ikPanel,
      ikPanels: main.querySelectorAll('#ik-files').length,
      offPanel: !!offPanel,
      offFirst: before(offPanel, ikPanel),
      ledger: !!ledger,
      empty: txt(main.querySelector('.cs-muted')),
      nested: ikPanel ? ikPanel.querySelectorAll('.cs-panel').length : -1,
      controls: ikPanel
        ? {
            files: !!files && files.tagName === 'INPUT' && files.type === 'file' && files.id === 'ik-files',
            paste: !!ikPanel.querySelector('textarea#ik-paste'),
            samples: ikPanel.querySelectorAll('[data-action=ik-sample]').length,
            target: !!ikPanel.querySelector('select#ik-target'),
            publish: !!ikPanel.querySelector('input#ik-publish[type=checkbox]'),
            read: txt(read)
          }
        : null,
      focused: !!ikHead && a === ikHead,
      active: a ? a.tagName + (a.id ? '#' + a.id : '') + (a.className && typeof a.className === 'string' ? '.' + a.className.split(/\s+/)[0] : '') : '',
      top: r ? Math.round(r.top * 10) / 10 : null,
      pinVar: parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--cs-nav-pin')) || 0,
      navBottom: rr ? Math.round(rr.bottom * 10) / 10 : null,
      navPos,
      scrollY: Math.round(window.scrollY),
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      intakeLinks: menu.filter((x) => x.getAttribute('href') === '#console-intake').length,
      current: menu.filter((x) => x.getAttribute('aria-current') === 'page').map((x) => x.getAttribute('href')),
      menuWords: menu.map(txt)
    };
  });

async function saveDom(fr, edition, screen, size) {
  const dir = process.env.LOOK18_DOM;
  if (!dir) return;
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `${edition}-${screen}-${size}.html`), await fr.content());
}

async function shot(A, name) {
  await A.page.screenshot({ path: path.join(L.OUT, name) });
}

/** The admin's merged page on both routes, at `size`. */
async function adminPart(check, S, size) {
  const px = size === 'phone' ? '390' : '1280';
  const { A, fr } = await consoleAt(S, size, { route: 'console' });
  try {
    await routeTo(fr, 'console-intake', '#ik-files');
    const p = await pageOf(fr);
    check(`#console-intake shows one h1, Offerings (${JSON.stringify(p.h1)})`, p.h1.length === 1 && p.h1[0] === 'Offerings', p.h1);
    check(`the head keeps today's sub-sentence and actions Set up from documents, Add offering (${p.headBtns.join(', ')})`, /^Each investment is configured separately/.test(p.headSub) && JSON.stringify(p.headBtns) === JSON.stringify(['Set up from documents', 'Add offering']), { sub: p.headSub, btns: p.headBtns });
    check('the Offerings panel (today\'s ledger) comes first', p.offPanel && p.ledger && p.offFirst, { offPanel: p.offPanel, ledger: p.ledger, offFirst: p.offFirst });
    check(`then a panel whose h2 is Offering intake (${p.ikLevel} "${p.ikHead}")`, p.ikPanel && p.ikLevel === 'H2' && p.ikHead === 'Offering intake', { level: p.ikLevel, head: p.ikHead });
    check('the intake panel holds no panel inside it (ruled sections only)', p.nested === 0, p.nested);
    check('it holds #ik-files (input type=file), the paste field, two sample buttons, Apply to, the publish checkbox and Read documents', !!p.controls && p.controls.files && p.controls.paste && p.controls.samples === 2 && p.controls.target && p.controls.publish && p.controls.read === 'Read documents' && p.ikPanels === 1, p.controls);
    check(`the intake heading has tabindex -1 and is focused (active ${p.active})`, p.ikTab === '-1' && p.focused, { tab: p.ikTab, active: p.active });
    if (size === 'phone') {
      const pin = Math.max(p.pinVar, p.navBottom || 0);
      check(`the focused heading's top (${p.top}) is at or below the pinned menu's bottom (--cs-nav-pin ${p.pinVar}, menu row ${p.navBottom}) and within 8px of it`, p.top != null && p.top >= pin - 0.5 && p.top <= pin + 8, { top: p.top, pinVar: p.pinVar, navBottom: p.navBottom });
      check(`the page is exactly 390 wide (scrollWidth ${p.scrollWidth})`, p.scrollWidth === 390, p.scrollWidth);
    } else {
      check(`the focused heading's top (${p.top}) lies within 8px under the top of the viewport`, p.top != null && p.top >= 0 && p.top <= 8, p.top);
      check(`the page is no wider than the screen (scrollWidth ${p.scrollWidth})`, p.scrollWidth <= p.innerWidth, { sw: p.scrollWidth, w: p.innerWidth });
    }
    check(`the menu has no link to #console-intake (${p.menuWords.join(' | ')})`, p.intakeLinks === 0 && p.menuWords.indexOf('Offering intake') < 0, p.menuWords);
    check(`on #console-intake the Offerings link is the current item (${p.current.join(', ')})`, JSON.stringify(p.current) === JSON.stringify(['#console-offerings']), p.current);
    await shot(A, `offerings-intake-upload-${px}.png`);
    await saveDom(fr, 'diy', 'offerings-intake-upload', px);

    await routeTo(fr, 'console', '.cs-main');
    await routeTo(fr, 'console-offerings', '#ik-files');
    const q = await pageOf(fr);
    check(`#console-offerings shows the same page: one h1 Offerings, the Offerings panel, then the Offering intake panel (${JSON.stringify(q.h1)}, "${q.ikHead}")`, q.h1.length === 1 && q.h1[0] === 'Offerings' && q.offPanel && q.offFirst && q.ikHead === 'Offering intake' && q.ikLevel === 'H2' && !!q.controls && q.controls.files, { h1: q.h1, ik: q.ikHead, off: q.offPanel });
    check(`#console-offerings opens at its top (scrollY ${q.scrollY}), the intake heading not focused`, q.scrollY === 0 && !q.focused, { y: q.scrollY, active: q.active });
    check(`on #console-offerings the Offerings link is current and there is no Offering intake entry (${q.current.join(', ')})`, JSON.stringify(q.current) === JSON.stringify(['#console-offerings']) && q.intakeLinks === 0, q.current);
    if (size === 'phone') check(`#console-offerings is exactly 390 wide (scrollWidth ${q.scrollWidth})`, q.scrollWidth === 390, q.scrollWidth);
    await shot(A, `offerings-top-${px}.png`);
    await saveDom(fr, 'diy', 'offerings-top', px);
    check('no script error', A.errors.length === 0, A.errors.slice(0, 3));
    check('zero requests left the origin', A.p10.outside.length === 0 && A.net.external.length === 0, A.p10.outside.concat(A.net.external).slice(0, 5));
  } finally {
    await A.context.close();
  }
}

/* ---------- the intake walk (steps) ---------- */
const DAY = '2026-11-27';
/** The tree this check was written on: the parent of the commit that added it (used when neither P18_BASE nor P18_BASE_COMMIT is set). */
function addedOn() {
  const cp = require('child_process');
  try {
    const rel = path.relative(X.ROOT, __filename);
    const added = cp.execFileSync('git', ['-C', X.ROOT, 'log', '--diff-filter=A', '--format=%H', '--', rel], { encoding: 'utf8' }).trim().split('\n').pop();
    return added ? cp.execFileSync('git', ['-C', X.ROOT, 'rev-parse', `${added}^`], { encoding: 'utf8' }).trim() : '';
  } catch (e) {
    return '';
  }
}
function startTree() {
  if (!process.env.P18_BASE && !process.env.P18_BASE_COMMIT) {
    const c = addedOn();
    if (c) {
      process.env.P18_BASE_COMMIT = c;
      console.log(`NOTE start tree: commit ${c} (the parent of the commit that added this check; neither P18_BASE nor P18_BASE_COMMIT set)`);
    }
  } else console.log(`NOTE start tree: ${process.env.P18_BASE ? 'P18_BASE ' + process.env.P18_BASE : 'commit ' + process.env.P18_BASE_COMMIT}`);
  return X.baseRoot();
}

/**
 * A reading server stood in for in the page (the frame refuses every connection): serverSample names one and readWithServer
 * waits until the check releases it, then answers with the built-in reader's answer for the same text. Same on both trees.
 */
const holdReading = (fr) =>
  fr.evaluate(() => {
    const I = window.CVPortal.intake;
    I.serverSample = async () => ({ url: 'https://reading.check.invalid', token: '' });
    I.readWithServer = (sample, text) => new Promise((res) => (window.__ikRelease = () => res(I.readWithRules(text))));
  });

/** Opens the intake (route), reads the hedge sample through the held reading and stops at the reading step. */
async function startRead(fr, route, sel) {
  await routeTo(fr, route, '#ik-files');
  await holdReading(fr);
  await T.press(fr, '[data-action=ik-sample][data-s=hedge]');
  await fr.waitForFunction(() => window.CVPortal.state.ui.intake.samples.length === 1, null, { timeout: 10000 });
  await T.press(fr, '[data-action=ik-read]');
  await fr.waitForSelector(sel, { timeout: 15000 });
  await fr.waitForTimeout(400);
}
async function releaseRead(fr) {
  await fr.evaluate(() => window.__ikRelease());
  await fr.waitForSelector('[data-action=ik-apply]', { timeout: 30000 });
  await fr.waitForTimeout(500);
}

/** The intake panel's head as the steps part reads it. */
const ikHeadOf = (fr) =>
  fr.evaluate(() => {
    const hd = document.getElementById('ik-panel-head');
    const txt = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
    const head = hd ? hd.closest('.cs-panel-head') : null;
    const acts = head ? Array.from(head.querySelectorAll('.cs-actions a, .cs-actions button')).map((b) => ({ action: b.getAttribute('data-action') || '', text: txt(b), href: b.getAttribute('href') || '' })) : [];
    const panel = hd ? hd.closest('.cs-panel') : null;
    const r = hd ? hd.getBoundingClientRect() : null;
    const row = document.querySelector('.cs > .cs-nav > nav');
    return {
      route: window.CVPortal.state.route,
      title: txt(hd),
      level: hd ? hd.tagName : '',
      focused: !!hd && document.activeElement === hd,
      top: r ? Math.round(r.top * 10) / 10 : null,
      navBottom: row ? Math.round(row.getBoundingClientRect().bottom * 10) / 10 : null,
      pinVar: parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--cs-nav-pin')) || 0,
      acts,
      h1: Array.from(document.querySelectorAll('#main h1')).map(txt),
      nested: panel ? panel.querySelectorAll('.cs-panel').length : -1,
      h2InPanel: panel ? Array.from(panel.querySelectorAll('h2')).length : -1,
      secHeads: panel ? Array.from(panel.querySelectorAll('.ik-sec > .ik-sec-head > h3')).map(txt) : [],
      docs: panel ? Array.from(panel.querySelectorAll('ul.cs-list li')).map(txt) : [],
      progress: txt(panel && panel.querySelector('#ik-progress')),
      stop: txt(panel && panel.querySelector('[data-action=ik-stop]')),
      agreement: panel ? txt(panel.querySelector('#agreement')) : '',
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth
    };
  });

/** At the top (desktop: within 8px under the screen's top; phone: at or below the pinned menu and within 8px of it) and focused. */
function placed(check, what, k, size) {
  if (size === 'phone') {
    const pin = Math.max(k.pinVar, k.navBottom || 0);
    check(`${what}: its heading is focused and its top (${k.top}) is at or below the pinned menu (${pin}) and within 8px of it`, k.focused && k.top != null && k.top >= pin - 0.5 && k.top <= pin + 8, { focused: k.focused, top: k.top, pinVar: k.pinVar, navBottom: k.navBottom });
  } else check(`${what}: its heading is focused and its top (${k.top}) lies within 8px under the top of the screen`, k.focused && k.top != null && k.top >= 0 && k.top <= 8, { focused: k.focused, top: k.top });
}

/** Starts a background reading of an agreement found in the done offering's documents, held until the check releases it. */
const holdAgreement = (fr, tag) =>
  fr.evaluate((tag) => {
    const NS = window.CVPortal;
    const ws = NS.state.ws;
    const o = ws.offerings.find((x) => x.id === NS.state.ui.intake.done);
    const name = `check-agreement-${tag}.pdf`;
    ws.docs = ws.docs || [];
    ws.docs.push({ id: `doc-check-${tag}`, title: name, fileName: name, type: 'application/pdf', size: 10, sha256: `check-${tag}`, cat: 'Legal', offeringId: o.id, audience: 'fund', investors: [], date: '', taxYear: '', offeringDoc: true, hidden: true });
    NS.esign.agreementDraft = () => new Promise((res) => (window.__agrRelease = () => res(null)));
    NS.intake.prepareAgreement(ws, o, { agreement: { name, pages: 3, firstPage: 1, lastPage: 3 }, docs: [{ name, file: new Blob(['x']), pages: 3, sha256: `check-${tag}` }], publish: false });
    return name;
  }, tag);
const agreementLine = (fr) => fr.evaluate(() => ((document.querySelector('#main #agreement') || {}).textContent || '').replace(/\s+/g, ' ').trim());

/** Fills the offering's name on review when the reading left it empty (ik-apply asks for one). */
async function nameIt(fr) {
  const v = await fr.evaluate(() => (document.getElementById('ik-offering-name') || {}).value || '');
  if (!v.trim()) {
    await fr.fill('#ik-offering-name', 'Check Hedge Fund');
    await fr.waitForTimeout(200);
  }
}

/** The base tree's review screen for the same read: the record of its #main. */
async function baseReview(S, base) {
  const srv = await X.serveDir(base.dir);
  try {
    const { A, fr } = await X.framedAt(S, 'desktop', { root: base.dir, origin: srv.origin, page: 'diy.html', freeze: DAY });
    try {
      await T.sample(fr, { role: 'admin' });
      await startRead(fr, 'console-intake', '[data-action=ik-stop]');
      await releaseRead(fr);
      return await X.record(fr, { root: '#main', key: 'base review', size: 'desktop' });
    } finally {
      await A.context.close();
    }
  } finally {
    srv.close();
  }
}

const parts = {
  async 'admin-desktop'({ check, S }) {
    await adminPart(check, S, 'desktop');
  },
  async 'admin-phone'({ check, S }) {
    await adminPart(check, S, 'phone');
  },

  async roles({ check, S }) {
    const READ_ONLY = 'Your offerings as your admins have set them up. Only admins can add an offering or change how one is shown to investors.';
    for (const size of ['desktop', 'phone']) {
      const px = size === 'phone' ? '390' : '1280';
      const { A, fr } = await consoleAt(S, size, { route: 'console' });
      try {
        const roles = size === 'phone' ? ['team'] : ['team', 'readonly', 'accountant', 'admin', 'owner'];
        for (const role of roles) {
          // set explicitly: the demo control offers admin and team; the others are set on the state as sign-in would
          await fr.evaluate((r) => {
            window.CVPortal.state.role = r;
          }, role);
          const rule = await fr.evaluate(() => window.CVPortal.app.can('configure') && window.CVPortal.app.allowed('console-intake'));
          await routeTo(fr, 'console', '.cs-main');
          await routeTo(fr, 'console-offerings', '.cs-main h1');
          const p = await pageOf(fr);
          const heads = { h1: p.h1, btns: p.headBtns, ik: p.ikHead, files: p.ikPanels };
          if (role === 'admin' || (role === 'owner' && rule)) {
            check(`${size} ${role} (configure and Offering intake allowed: ${rule}): #console-offerings shows the head, the Offerings panel and the intake panel`, rule && p.h1.length === 1 && p.h1[0] === 'Offerings' && p.offPanel && p.ikPanel && p.ikPanels === 1 && JSON.stringify(p.headBtns) === JSON.stringify(['Set up from documents', 'Add offering']), heads);
          } else {
            if (role === 'owner') console.log(`NOTE owner set explicitly: this browser's role rule (app.can('configure'), true only for the edition's owner role 'admin') gives ${rule}, as on the start tree; roles.js is not loaded by diy.html`);
            check(`${size} ${role} (configure and Offering intake allowed: ${rule}): #console-offerings shows the head with today's read-only sentence and the Offerings panel only`, !rule && p.h1.length === 1 && p.h1[0] === 'Offerings' && p.headSub === READ_ONLY && p.offPanel && !p.ikPanel && p.ikPanels === 0, Object.assign({ sub: p.headSub }, heads));
            check(`${size} ${role}: no Set up from documents, no Add offering, no intake button`, p.headBtns.length === 0 && !(await fr.locator('#main [data-action=off-add], #main a[href="#console-intake"], #main [data-action^=ik-]').count()), p.headBtns);
            check(`${size} ${role}: Offerings is the current menu item and the menu has no Offering intake`, JSON.stringify(p.current) === JSON.stringify(['#console-offerings']) && p.intakeLinks === 0, p.current);
            if (role === 'team') {
              await shot(A, `offerings-team-${px}.png`);
              await saveDom(fr, 'diy', 'offerings-team', px);
            }
            // #console-intake is not open to this role (OWNER_ONLY, unchanged): the router sends it home, as on the start tree
            await fr.evaluate(() => (location.hash = 'console-intake'));
            await fr.waitForTimeout(800);
            const q = await pageOf(fr);
            // plan 15-08: the self-serve console shows a page the role does not open as the role table's sentence instead
            const barred = await fr.evaluate(() => !!window.CVPortal.roles && document.getElementById('view').innerText.indexOf(window.CVPortal.roles.REFUSALS.view) >= 0);
            check(`${size} ${role}: #console-intake shows no intake panel (sent home, or the role table's sentence: ${q.route}${barred ? ', sentence' : ''})`, (q.route === 'console' || (q.route === 'console-intake' && barred)) && !q.ikPanel && q.ikPanels === 0, { route: q.route, ik: q.ikHead, barred });
          }
        }
        if (size === 'desktop') {
          // a team member of a firm with no offerings
          await fr.evaluate(() => {
            window.CVPortal.state.role = 'team';
            window.CVPortal.state.ws.offerings = [];
          });
          await routeTo(fr, 'console', '.cs-main');
          await routeTo(fr, 'console-offerings', '.cs-main h1');
          const e = await pageOf(fr);
          check(`a team member of a firm with no offerings sees today's empty sentence ("${e.empty}")`, e.empty === 'No offerings yet. An admin on your team adds each offering.' && !e.ikPanel, e.empty);
        }
        check(`${size}: no script error`, A.errors.length === 0, A.errors.slice(0, 3));
      } finally {
        await A.context.close();
      }
    }
  },

  async steps({ check, S }) {
    const base = startTree();
    let was;
    try {
      was = await baseReview(S, base);
    } finally {
      X.removeTree(base);
    }
    const { A, fr } = await X.framedAt(S, 'desktop', { page: 'diy.html', freeze: DAY });
    try {
      await T.sample(fr, { role: 'admin' });
      await fr.evaluate(() => window.CVPortal.app.go('console'));
      await fr.waitForSelector('.cs > .cs-nav nav a', { timeout: 15000 });
      await A.page.mouse.move(700, 500);
      await startRead(fr, 'console-intake', '[data-action=ik-stop]');
      const r = await ikHeadOf(fr);
      check(`the reading step is inside the panel without leaving the page (${r.route}; h1 ${JSON.stringify(r.h1)}; ${r.level} "${r.title}")`, r.route === 'console-intake' && r.h1.length === 1 && r.h1[0] === 'Offerings' && r.level === 'H2' && r.title === 'Reading the documents', r);
      check(`it shows the documents list, the progress line and Stop (${r.docs.length} document(s); "${r.progress}"; "${r.stop}")`, r.docs.length >= 1 && !!r.progress && r.stop === 'Stop', { docs: r.docs, progress: r.progress, stop: r.stop });
      placed(check, 'reading step', r, 'desktop');
      await shot(A, 'offerings-intake-reading-1280.png');

      await releaseRead(fr);
      const v = await ikHeadOf(fr);
      check(`the review step is inside the panel (${v.level} "${v.title}"; h1 ${JSON.stringify(v.h1)})`, v.level === 'H2' && v.title === 'Review the setup' && v.h1.length === 1 && v.h1[0] === 'Offerings' && v.route === 'console-intake', v);
      placed(check, 'review step', v, 'desktop');
      check(`its panel head holds the ik-restart button then the ik-apply button (${v.acts.map((a) => a.action + ' ' + a.text).join(', ')})`, v.acts.length === 2 && v.acts[0].action === 'ik-restart' && v.acts[1].action === 'ik-apply', v.acts);
      check(`its own sections are ruled sections with h3 headings, never a panel in a panel (${v.secHeads.length} sections, ${v.nested} nested panels, ${v.h2InPanel} h2)`, v.nested === 0 && v.h2InPanel === 1 && v.secHeads.length >= 8, v.secHeads);
      if (v.agreement) check('the subscription agreement section is a ruled section of the panel', await fr.evaluate(() => !!document.querySelector('.ik-panel .ik-sec #agreement, .ik-panel .ik-sec #ika-found')), v.agreement.slice(0, 80));
      const now = await X.record(fr, { root: '.ik-panel', key: 'plan review', size: 'desktop' });
      const diff = (a, b) => {
        const n = Math.max(a.length, b.length);
        for (let i = 0; i < n; i++) if (JSON.stringify(a[i]) !== JSON.stringify(b[i])) return { at: i, base: a[i], plan: b[i] };
        return null;
      };
      const ld = diff(was.content.lines, now.content.lines);
      const ad = diff(was.content.actions, now.content.actions);
      check(`every line of the start tree's review (fields, quotes, chips) is in the panel in the same order (${was.content.lines.length} base, ${now.content.lines.length} here)`, !ld && was.content.lines.length > 50, ld ? { at: ld.at, base: X.mask(JSON.stringify(ld.base)), plan: X.mask(JSON.stringify(ld.plan)) } : null);
      check(`every field and button of the start tree's review is in the panel in the same order (${was.content.actions.length} base, ${now.content.actions.length} here)`, !ad && was.content.actions.length > 50, ad ? { at: ad.at, base: X.mask(JSON.stringify(ad.base)), plan: X.mask(JSON.stringify(ad.plan)) } : null);
      const c5 = was.heads.map((x) => ({ level: x.level === 1 ? 2 : x.level === 2 ? 3 : x.level, text: x.text }));
      check(`its headings are the start tree's one level down (C5: ${was.heads.length} headings)`, JSON.stringify(c5) === JSON.stringify(now.heads), { base: c5.slice(0, 4), plan: now.heads.slice(0, 4) });
      await shot(A, 'offerings-intake-review-1280.png');
      await saveDom(fr, 'diy', 'offerings-intake-review', '1280');

      await routeTo(fr, 'console-investors', '.cs-main h1');
      await routeTo(fr, 'console-offerings', '#ik-panel-head');
      const back = await ikHeadOf(fr);
      check(`Investors and back to #console-offerings shows the review still (ikState): "${back.title}"`, back.title === 'Review the setup' && back.route === 'console-offerings', back.title);

      await nameIt(fr);
      await T.press(fr, '.ik-panel-head [data-action=ik-apply]');
      await fr.waitForFunction(() => /is set up$/.test(((document.getElementById('ik-panel-head') || {}).textContent || '').trim()), null, { timeout: 30000 });
      await fr.waitForTimeout(500);
      const d = await ikHeadOf(fr);
      check(`applying shows the done step on the merged page (${d.route}; h1 ${JSON.stringify(d.h1)}; ${d.level} "${d.title}")`, d.route === 'console-offerings' && d.h1.length === 1 && d.h1[0] === 'Offerings' && d.level === 'H2' && /is set up$/.test(d.title), d);
      placed(check, 'done step', d, 'desktop');
      check(`its panel head holds Set up another then Open the offering (${d.acts.map((a) => a.text).join(', ')})`, d.acts.length === 2 && d.acts[0].text === 'Set up another' && d.acts[0].action === 'ik-restart' && d.acts[1].text === 'Open the offering' && /^#console-offering-/.test(d.acts[1].href), d.acts);
      check(`the done step holds no panel in a panel (${d.secHeads.join(', ')})`, d.nested === 0 && d.h2InPanel === 1 && d.secHeads.indexOf('What was applied') >= 0, d.secHeads);
      await shot(A, 'offerings-intake-done-1280.png');
      await saveDom(fr, 'diy', 'offerings-intake-done', '1280');

      // the agreement reading's line on the done step follows the reading on both routes (intake.js readPart)
      for (const route of ['console-intake', 'console-offerings']) {
        await routeTo(fr, route, '#ik-panel-head');
        const name = await holdAgreement(fr, route);
        await fr.evaluate(() => window.CVPortal.app.render());
        await fr.waitForTimeout(300);
        const during = await agreementLine(fr);
        check(`${route}: while the agreement reading runs, the done step says so ("${during.slice(0, 70)}…")`, during.indexOf(`Reading the subscription agreement found on pages 1 to 3 of ${name}`) === 0, during.slice(0, 120));
        await fr.evaluate(() => window.__agrRelease());
        const moved = await fr.waitForFunction(() => !/^Reading the subscription agreement/.test(((document.querySelector('#main #agreement') || {}).textContent || '').trim()), null, { timeout: 5000 }).then(() => true, () => false);
        const after = await agreementLine(fr);
        check(`${route}: when it ends the done step's line updates by itself ("${after.slice(0, 60)}…")`, moved && (await fr.evaluate(() => window.CVPortal.state.route)) === route, after.slice(0, 120));
      }
      check('no script error', A.errors.length === 0, A.errors.slice(0, 3));
      check('zero requests left the origin', A.p10.outside.length === 0 && A.net.external.length === 0, A.p10.outside.concat(A.net.external).slice(0, 5));
    } finally {
      await A.context.close();
    }

    // the same walk on the iPhone profile: each step's heading under the pinned menu and focused, nothing wider than the screen
    const ph = await X.framedAt(S, 'phone', { page: 'diy.html', freeze: DAY });
    try {
      const pf = ph.fr;
      await T.sample(pf, { role: 'admin' });
      await pf.evaluate(() => window.CVPortal.app.go('console'));
      await pf.waitForSelector('.cs > .cs-nav nav a', { timeout: 15000 });
      await startRead(pf, 'console-intake', '[data-action=ik-stop]');
      placed(check, 'phone reading step', await ikHeadOf(pf), 'phone');
      await releaseRead(pf);
      const v = await ikHeadOf(pf);
      placed(check, 'phone review step', v, 'phone');
      check(`phone review: the page is exactly 390 wide (scrollWidth ${v.scrollWidth})`, v.scrollWidth === 390, v.scrollWidth);
      await shot(ph.A, 'offerings-intake-review-390.png');
      await saveDom(pf, 'diy', 'offerings-intake-review', '390');
      await nameIt(pf);
      await T.press(pf, '.ik-panel-head [data-action=ik-apply]');
      await pf.waitForFunction(() => /is set up$/.test(((document.getElementById('ik-panel-head') || {}).textContent || '').trim()), null, { timeout: 30000 });
      await pf.waitForTimeout(500);
      const d = await ikHeadOf(pf);
      placed(check, 'phone done step', d, 'phone');
      check(`phone done: the page is exactly 390 wide (scrollWidth ${d.scrollWidth})`, d.scrollWidth === 390, d.scrollWidth);
      await shot(ph.A, 'offerings-intake-done-390.png');
      await saveDom(pf, 'diy', 'offerings-intake-done', '390');
      check('phone: no script error', ph.A.errors.length === 0, ph.A.errors.slice(0, 3));
    } finally {
      await ph.A.context.close();
    }
  },

  async managed({ check, S }) {
    const { A, fr } = await consoleAt(S, 'desktop', { page: 'index.html', role: 'staff', route: 'console' });
    try {
      await routeTo(fr, 'console-intake', '#ik-files');
      const p = await pageOf(fr);
      check(`Carrow & Vale staff: #console-intake shows the one Offerings page with the intake panel, its heading focused (${JSON.stringify(p.h1)}, "${p.ikHead}")`, p.h1.length === 1 && p.h1[0] === 'Offerings' && p.offPanel && p.offFirst && p.ikHead === 'Offering intake' && !!p.controls && p.controls.files && p.focused, { h1: p.h1, ik: p.ikHead, focused: p.focused });
      check(`staff: Offerings current, no Offering intake menu entry (${p.current.join(', ')})`, JSON.stringify(p.current) === JSON.stringify(['#console-offerings']) && p.intakeLinks === 0, p.current);
      await routeTo(fr, 'console-offerings', '#ik-files');
      const q = await pageOf(fr);
      check('staff: #console-offerings shows the same page with the intake panel', q.h1.length === 1 && q.h1[0] === 'Offerings' && q.ikHead === 'Offering intake' && q.ikPanels === 1, { h1: q.h1, ik: q.ikHead });
      await saveDom(fr, 'managed', 'offerings-staff', '1280');

      await T.sample(fr, { role: 'sponsor' });
      await routeTo(fr, 'console', '.cs-main');
      await routeTo(fr, 'console-offerings', '.cs-main h1');
      const s = await pageOf(fr);
      check(`sponsor staff: the head with today's read-only sentence and the Offerings panel, no intake panel ("${s.headSub.slice(0, 40)}…")`, s.h1.length === 1 && s.h1[0] === 'Offerings' && /^Your offerings as Carrow (&|&amp;) Vale has set them up\./.test(s.headSub) && s.offPanel && !s.ikPanel && s.ikPanels === 0 && s.headBtns.length === 0, { sub: s.headSub, btns: s.headBtns, ik: s.ikHead });
      check('sponsor staff: Offerings current, no Offering intake menu entry', JSON.stringify(s.current) === JSON.stringify(['#console-offerings']) && s.intakeLinks === 0, s.current);
      await fr.evaluate(() => (location.hash = 'console-intake'));
      await fr.waitForTimeout(800);
      const t = await pageOf(fr);
      check(`sponsor staff: #console-intake shows no intake panel (sent home as today: ${t.route})`, t.route === 'console' && !t.ikPanel && t.ikPanels === 0, { route: t.route });
      await saveDom(fr, 'managed', 'offerings-sponsor', '1280');
      check('no script error', A.errors.length === 0, A.errors.slice(0, 3));
      check('zero requests left the origin', A.p10.outside.length === 0 && A.net.external.length === 0, A.p10.outside.concat(A.net.external).slice(0, 5));
    } finally {
      await A.context.close();
    }
  }
};

L.runParts(parts, { name: 'OFFERINGS PAGE', unit: 'parts', flag: '--only', browser: true });
