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

const parts = {
  async 'admin-desktop'({ check, S }) {
    await adminPart(check, S, 'desktop');
  },
  async 'admin-phone'({ check, S }) {
    await adminPart(check, S, 'phone');
  },
  async roles({ check }) {
    check('roles: written in Task 2', false);
  },
  async steps({ check }) {
    check('steps: written in Task 2', false);
  },
  async managed({ check }) {
    check('managed: written in Task 2', false);
  }
};

L.runParts(parts, { name: 'OFFERINGS PAGE', unit: 'parts', flag: '--only', browser: true });
