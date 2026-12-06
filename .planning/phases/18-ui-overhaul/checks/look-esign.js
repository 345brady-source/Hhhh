// gate: browser
// last "ESIGN LOOK: PASS (parts run: 4)"
// Plan 18-04 (UI-01, UI-07, UI-10, UI-11; D-02, D-03, D-15; 18-UI-SPEC §7.4, §7.5, §7.7, §7.8, §11 rows E-sign (sender),
// Field editor, Signer view): the e-signature screens in the regal look, measured in the portal itself, in the sandboxed
// frame that refuses every connection (lib18.framedAt), on diy.html with the Kestrel Bay sample and phase 4's subscription
// agreement (P6 lib.setupPortal), clock 2026-11-27 and seeded random numbers on both trees. Chromium with the iPhone 13
// profile stands in for WebKit on the phone (the NOTE line says so).
// One walk per size and tree (kept for the process, so the parts share it): an invitation (invented investor) walked to its
// W-9 signing view, the W-9 signed, the subscription agreement's signing view, Finish; the sender's E-sign list
// (console-esign) while the agreement waits for the firm; the subscription approved on Requests and Countersign pressed (the
// firm's countersign view); Back to envelope, then the envelope page (console-envelope-<id>) with its Document preview open.
// On every signing view and on the envelope page's preview, every field box drawn on a page (.es-f on the signing views and
// the preview, .es-fld in the field editor) and every Review marker (.es-fld-flag) is measured against its page (.es-page):
// the base tree (P18_BASE, else P18_BASE_COMMIT) and this tree must draw the same pages at the same size and the same boxes
// at the same place and size within 0.5px. Each view prints "BOXES <view> <size> <n>" (n boxes on this tree); 0 is a FAIL.
// Parts (each at 1280x800 and on the phone profile):
//   sender     console-esign and the envelope page: every top-level panel in #main is a complete panel (lib18.panelOk);
//              table heads compute the font family "Ysabeau SC" with a 1px solid --color-ink rule under them; body rows sit
//              on 1px dotted --color-rule-dot rules (none under the last row); numeric cells right-aligned with tabular
//              figures; every status badge carries its word, a 1px solid border in its text colour and a tinted background
//              (never colour alone)
//   signer     the investor's agreement signing view: the signing bar's surface is --color-panel with a 1px solid
//              --color-rule edge; its primary (Start/Next/Finish) fills with --brand-fill and its text with --brand-fill-ink;
//              the W-9 view, the agreement view, the countersign view and the envelope page's preview each draw the base
//              tree's boxes (above); at 1280 relative to the drawn page (D-orch-18-06-2: the console column of 18-UI-SPEC
//              §6.1 sets the envelope preview's width): the page's aspect ratio and each box's position and size as a fraction
//              of the page, within the equivalent of 0.5px at the size drawn on this tree; on the phone as above
//   editor     the field editor on a draft of phase 4's agreement: side sheets and toolbars use --color-panel, --color-rule,
//              --radius-inner (10px) and Ysabeau Office; every field box and Review marker equals the base tree's within
//              0.5px; "Confirm this field" present with the same words (Task 2)
//   signature  the adoption dialog (CVPortal.signature.open): a panel at elevation 2 (radius --radius-panel, --shadow-pop),
//              its controls 44px tall on the phone, the six styles in the faces named by --es-hand-*, the two inks
//              #15357E and #17191D as on the base tree (Task 2)
// Every part also checks: no script error, zero requests left the origin.
// Screenshots (P6_SHOTS, and P6_OUT/look-esign): the E-sign list, the envelope page, the agreement signing view, the
// countersign view, the signature dialog and the field editor at each size, on this tree. With LOOK18_DOM=<folder> set,
// every screen measured on this tree is also saved there as esign-<size>-<screen>.html (page.content()), for sloplint18.
//   P18_BASE_COMMIT=<commit> NODE_PATH=$(npm root -g) node look-esign.js [--only sender,signer,editor,signature]
// The last line is "ESIGN LOOK: PASS (parts run: N)" or "ESIGN LOOK: FAIL (parts run: N) - <failed parts>".
const fs = require('fs');
const path = require('path');
const X = require('./lib18.js');

const L = X.L;
const DAY = '2026-11-27';
const TOL = 0.5;
const OUT = () => {
  const d = path.join(L.OUT, 'look-esign');
  fs.mkdirSync(d, { recursive: true });
  return d;
};

L.describeShots([
  [/^desktop-esign-list\.png$/, 'E-sign at 1280x800: the envelope list as a ledger panel (this tree)'],
  [/^desktop-envelope\.png$/, 'An envelope page at 1280 wide, full length: Recipients, Details, Document preview and its record (this tree)'],
  [/^desktop-agreement\.png$/, 'The investor signing the subscription agreement at 1280x800: the signing bar and the page (this tree)'],
  [/^desktop-countersign\.png$/, 'The firm countersigning at 1280x800 (this tree)'],
  [/^phone-esign-list\.png$/, 'E-sign on the phone (390x844): the envelope list (this tree)'],
  [/^phone-envelope\.png$/, 'An envelope page on the phone, full length (this tree)'],
  [/^phone-agreement\.png$/, 'The investor signing the agreement on the phone (390x844): the signing bar at the bottom (this tree)'],
  [/^phone-countersign\.png$/, 'The firm countersigning on the phone (this tree)'],
  [/^desktop-editor\.png$/, 'The field editor at 1280x800 with a Review field selected (this tree)'],
  [/^phone-editor\.png$/, 'The field editor on the phone with a Review field selected (this tree)'],
  [/^desktop-signature\.png$/, 'The signature adoption dialog at 1280x800 (this tree)'],
  [/^phone-signature\.png$/, 'The signature adoption dialog on the phone (this tree)']
]);

/* ---------- trees ---------- */
let baseP = null;
const made = [];
function base() {
  if (!baseP)
    baseP = (async () => {
      const t = X.baseRoot();
      made.push(t);
      const srv = await X.serveDir(t.dir);
      return { name: 'base', dir: t.dir, origin: srv.origin, srv };
    })();
  return baseP;
}
const here = (S) => ({ name: 'here', dir: X.ROOT, origin: S.origin });

/* ---------- the walk (P6 screen-edges.js's investor and firm path) ---------- */
async function press(fr, sel) {
  const l = fr.locator(sel).first();
  if (!(await l.count())) return false;
  await l.scrollIntoViewIfNeeded({ timeout: 5000 }).catch(() => {});
  await l.click({ timeout: 8000 });
  await fr.waitForTimeout(350);
  return true;
}
async function consent(fr) {
  if (await fr.locator('#es-consent-box').count()) {
    await fr.check('#es-consent-box');
    await fr.click('[data-action="es-consent"]');
    await fr.waitForTimeout(500);
  }
}
/** Every page of the signing view or preview drawn (no blank sheet, every image loaded). */
async function pagesDrawn(fr) {
  await fr
    .waitForFunction(
      () => {
        const pages = Array.from(document.querySelectorAll('.es-page'));
        return pages.length > 0 && !document.querySelector('.es-page-blank') && pages.every((p) => !p.querySelector('img') || Array.from(p.querySelectorAll('img')).every((i) => i.complete && i.naturalWidth > 0));
      },
      null,
      { timeout: 30000 }
    )
    .catch(() => {});
  await fr.waitForTimeout(400);
}
/** Every page and, against its page, every field box and Review marker on it (runs in the frame). */
function measureBoxes() {
  const vis = (el) => el.getClientRects().length > 0;
  const r1 = (v) => Math.round(v * 100) / 100;
  const pages = Array.from(document.querySelectorAll('.es-page')).filter(vis);
  return pages.map((pg) => {
    const r = pg.getBoundingClientRect();
    const at = (el, kind) => {
      const q = el.getBoundingClientRect();
      return { kind, cls: (String(el.className).match(/\bes-f(ld)?-(sig|mine|other|done|blank|text|check|checkbox|auto|signature|initials|name|date|title|company)\b/g) || []).join(' '), x: r1(q.left - r.left), y: r1(q.top - r.top), w: r1(q.width), h: r1(q.height) };
    };
    return {
      w: r1(r.width),
      h: r1(r.height),
      boxes: Array.from(pg.querySelectorAll('.es-f, .es-fld')).filter(vis).map((el) => at(el, 'box')),
      markers: Array.from(pg.querySelectorAll('.es-fld-flag')).filter(vis).map((el) => at(el, 'marker'))
    };
  });
}
/** The look of the signing bar and its primary (runs in the frame). */
function measureBar() {
  const bar = document.querySelector('.sf-bar');
  if (!bar) return null;
  const tok = (n, prop) => {
    const i = document.createElement('i');
    bar.appendChild(i);
    i.style.setProperty(prop || 'color', `var(${n})`);
    const v = getComputedStyle(i).getPropertyValue(prop || 'color');
    i.remove();
    return v;
  };
  const s = getComputedStyle(bar);
  const k4 = ['top', 'right', 'bottom', 'left'];
  const prim = Array.from(bar.querySelectorAll('.btn-primary, .cs-btn-primary')).filter((b) => b.getClientRects().length > 0 && !b.hidden);
  return {
    want: { panel: tok('--color-panel'), rule: tok('--color-rule'), fill: tok('--brand-fill'), ink: tok('--brand-fill-ink') },
    bg: s.backgroundColor,
    edge: k4.map((k) => `${s.getPropertyValue(`border-${k}-width`)} ${s.getPropertyValue(`border-${k}-style`)} ${s.getPropertyValue(`border-${k}-color`)}`),
    primary: prim.map((b) => {
      const bs = getComputedStyle(b);
      return { text: b.innerText.trim(), bg: bs.backgroundColor, color: bs.color };
    })
  };
}
/** The sender's look on the screen now open (runs in the frame). */
function measureSender() {
  const cs = document.querySelector('.cs') || document.body;
  const tok = (n) => {
    const i = document.createElement('i');
    cs.appendChild(i);
    i.style.color = `var(${n})`;
    const v = getComputedStyle(i).color;
    i.remove();
    return v;
  };
  const want = { ink: tok('--color-ink'), dot: tok('--color-rule-dot'), rule: tok('--color-rule'), panel: tok('--color-panel') };
  const vis = (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  const main = document.querySelector('#main');
  const panels = main
    ? Array.from(main.querySelectorAll('.cs-panel'))
        .filter(vis)
        .filter((p) => !p.parentElement.closest('.cs-panel'))
        .map((p) => {
          const s = getComputedStyle(p);
          const sides = ['top', 'right', 'bottom', 'left'].map((k) => `${s.getPropertyValue(`border-${k}-width`)} ${s.getPropertyValue(`border-${k}-style`)}`);
          const head = p.querySelector('.cs-panel-head h2');
          return { head: head ? head.innerText.trim().slice(0, 30) : '', sides, radius: s.borderTopLeftRadius, shadow: s.boxShadow, ok: sides.every((x) => /^1px (?!none)/.test(x)) && parseFloat(s.borderTopLeftRadius) > 0 && s.boxShadow !== 'none' };
        })
    : [];
  const tables = main ? Array.from(main.querySelectorAll('.cs-tbl')).filter(vis) : [];
  const heads = [];
  const rows = [];
  const nums = [];
  tables.forEach((t) => {
    t.querySelectorAll('thead th').forEach((th) => {
      const s = getComputedStyle(th);
      heads.push({ text: th.innerText.trim().slice(0, 20), family: s.fontFamily, rule: `${s.borderBottomWidth} ${s.borderBottomStyle} ${s.borderBottomColor}` });
    });
    const trs = Array.from(t.querySelectorAll('tbody tr')).filter(vis);
    trs.forEach((tr, i) => {
      const cells = Array.from(tr.children).filter(vis);
      const last = i === trs.length - 1;
      const edges = cells.map((c) => {
        const s = getComputedStyle(c);
        return `${s.borderBottomWidth} ${s.borderBottomStyle} ${s.borderBottomColor}`;
      });
      rows.push({ table: (t.querySelector('thead th') || {}).innerText || '', row: i, last, edges });
    });
    t.querySelectorAll('.num').forEach((c) => {
      const s = getComputedStyle(c);
      nums.push({ text: c.innerText.trim().slice(0, 16), align: s.textAlign, figures: s.fontVariantNumeric });
    });
  });
  const badges = main
    ? Array.from(main.querySelectorAll('.cs-badge'))
        .filter(vis)
        .map((b) => {
          const s = getComputedStyle(b);
          return { text: b.innerText.trim(), color: s.color, bg: s.backgroundColor, border: ['top', 'right', 'bottom', 'left'].map((k) => `${s.getPropertyValue(`border-${k}-width`)} ${s.getPropertyValue(`border-${k}-style`)} ${s.getPropertyValue(`border-${k}-color`)}`) };
        })
    : [];
  return { want, panels, heads, rows, nums, badges, tables: tables.length };
}

/** The signature adoption dialog (runs in the frame): its surface, its controls' heights (a hit area drawn by ::after counted
 * in, on the control or on its label), the face of each of the six styles and the two inks. */
function measureSignature() {
  const dlg = document.querySelector('#dlg[open]');
  if (!dlg || !dlg.querySelector('.sg')) return null;
  const probe = (prop, v) => {
    const i = document.createElement('i');
    dlg.appendChild(i);
    i.style.setProperty(prop, v);
    const out = getComputedStyle(i).getPropertyValue(prop);
    i.remove();
    return out;
  };
  const want = { panel: probe('color', 'var(--color-panel)'), rule: probe('color', 'var(--color-rule)'), radius: probe('border-top-left-radius', 'var(--radius-panel)'), shadow: probe('box-shadow', 'var(--shadow-pop)') };
  const s = getComputedStyle(dlg);
  const r = dlg.getBoundingClientRect();
  const vis = (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  const ext = (el) => {
    const a = getComputedStyle(el, '::after');
    if (!a || a.content === 'none' || a.position !== 'absolute') return 0;
    const t = parseFloat(a.top);
    const b = parseFloat(a.bottom);
    return (isNaN(t) ? 0 : Math.max(0, -t)) + (isNaN(b) ? 0 : Math.max(0, -b));
  };
  const controls = Array.from(dlg.querySelectorAll('button, input:not([type=hidden]), select, textarea'))
    .filter(vis)
    .map((el) => {
      const h = el.getBoundingClientRect().height;
      const host = el.parentElement && /^(LABEL|SPAN|DIV)$/.test(el.parentElement.tagName) && getComputedStyle(el).opacity === '0' ? el.parentElement : null;
      const hit = h + Math.max(ext(el), host ? ext(host) : 0);
      return { el: `${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/)[0] : ''}${el.getAttribute('aria-label') ? ' "' + el.getAttribute('aria-label') + '"' : el.innerText ? ' "' + el.innerText.trim().slice(0, 20) + '"' : el.value ? ' "' + String(el.value).slice(0, 20) + '"' : ''}`, h: Math.round(h * 10) / 10, hit: Math.round(hit * 10) / 10 };
    });
  const root = getComputedStyle(document.documentElement);
  const faces = Array.from(dlg.querySelectorAll('.sg-style')).map((st) => {
    const input = st.querySelector('input');
    const ink = st.querySelector('.sg-hand-ink');
    return { id: input ? input.value : '', family: ink ? getComputedStyle(ink).fontFamily : '', token: input ? root.getPropertyValue(`--es-hand-${input.value}`).trim() : '' };
  });
  const dot = (k) => {
    const d = dlg.querySelector(`.sg-dot[data-ink="${k}"]`) || (k === 'blue' ? dlg.querySelector('.sg-dot:not([data-ink])') : null);
    return d ? getComputedStyle(d).backgroundColor : '';
  };
  return {
    want,
    bg: s.backgroundColor,
    edge: ['top', 'right', 'bottom', 'left'].map((k) => `${s.getPropertyValue(`border-${k}-width`)} ${s.getPropertyValue(`border-${k}-style`)} ${s.getPropertyValue(`border-${k}-color`)}`),
    radius: s.borderTopLeftRadius,
    shadow: s.boxShadow,
    rect: { left: Math.round(r.left * 10) / 10, width: Math.round(r.width * 10) / 10 },
    controls,
    faces,
    inks: { blue: root.getPropertyValue('--es-ink-blue').trim(), black: root.getPropertyValue('--es-ink-black').trim(), dotBlue: dot('blue'), dotBlack: dot('black') }
  };
}
/** The field editor's sheets, toolbars and controls (runs in the frame). */
function measureEditor() {
  const fe = document.querySelector('.es-editor.fe');
  if (!fe) return null;
  const tok = (prop, v) => {
    const i = document.createElement('i');
    fe.appendChild(i);
    i.style.setProperty(prop, v);
    const out = getComputedStyle(i).getPropertyValue(prop);
    i.remove();
    return out;
  };
  const want = { panel: tok('color', 'var(--color-panel)'), rule: tok('color', 'var(--color-rule)'), inner: tok('border-top-left-radius', 'var(--radius-inner)') };
  const vis = (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).display !== 'none';
  const name = (el) => `${el.tagName.toLowerCase()}.${String(el.className).trim().split(/\s+/).slice(0, 2).join('.')}${el.innerText ? ' "' + el.innerText.trim().slice(0, 18) + '"' : ''}`;
  const surf = (el) => {
    const s = getComputedStyle(el);
    return { el: name(el).slice(0, 40), bg: s.backgroundColor, edge: ['top', 'right', 'bottom', 'left'].map((k) => `${s.getPropertyValue(`border-${k}-width`)} ${s.getPropertyValue(`border-${k}-style`)} ${s.getPropertyValue(`border-${k}-color`)}`), family: s.fontFamily, radius: s.borderTopLeftRadius };
  };
  const sheets = Array.from(fe.querySelectorAll('.fe-rail, .fe-stage, .fe-props')).filter(vis).map(surf);
  const bars = Array.from(document.querySelectorAll('.fe-bar, .fe-tools')).filter(vis).map(surf);
  const controls = Array.from(fe.querySelectorAll('.es-signer, .es-tool, .fe-well, .cs-btn, .cs-icon, .es-review button'))
    .filter(vis)
    .filter((el) => !el.closest('.es-page'))
    .map((el) => ({ el: name(el).slice(0, 50), radius: getComputedStyle(el).borderTopLeftRadius }));
  const confirm = Array.from(fe.querySelectorAll('[data-action="es-flag-ok"]')).map((b) => b.textContent.replace(/\s+/g, ' ').trim());
  return { want, sheets, bars, controls, confirm };
}

/** LOOK18_DOM set: the page as it stands (this tree's screens only), for sloplint18 (plan 18-04 Task 3). */
async function saveDom(fr, name) {
  const dir = process.env.LOOK18_DOM;
  if (!dir) return;
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `esign-${name}.html`), await fr.content());
}

async function shot(A, fr, name, full) {
  const p = path.join(OUT(), `${name}.png`);
  if (!full) return A.page.screenshot({ path: p });
  const vp = A.page.viewportSize();
  await fr.evaluate(() => window.scrollTo(0, 0));
  const h = await fr.evaluate(() => Math.max(document.documentElement.scrollHeight, document.body.scrollHeight));
  await A.page.setViewportSize({ width: vp.width, height: Math.min(Math.max(h, vp.height), 8000) });
  await fr.waitForTimeout(300);
  await A.page.screenshot({ path: p });
  await A.page.setViewportSize(vp);
  await fr.waitForTimeout(300);
}

const walks = {};
/** The walk on one tree at one size, once per process: { steps, boxes: { view: pages }, bar, sender: { list, envelope }, errors, outside }. */
function walk(S, size, tree) {
  const key = `${tree.name}-${size}`;
  if (!walks[key]) walks[key] = walkOnce(S, size, tree);
  return walks[key];
}
async function walkOnce(S, size, tree) {
  const R = { steps: [], boxes: {}, bar: null, sender: {}, errors: [], outside: [] };
  const step = (k, ok, info) => R.steps.push({ k, ok: !!ok, info });
  const { A, fr } = await X.framedAt(S, size, { page: 'diy.html', root: tree.dir, origin: tree.origin, freeze: DAY });
  const mine = tree.name === 'here';
  try {
    const SX = Object.assign({}, S, { origin: tree.origin, base: `${tree.origin}/diy.html` });
    const portal = await L.setupPortal(SX, { page: fr, context: A.context });
    step('the sample firm with phase 4\'s subscription agreement', portal && portal.ready, portal);
    const who = { name: 'Leontyne Ashgrove-Mbeki', email: 'leontyne.ashgrove@example.com' };
    const inv = await L.createInvitation(fr, { name: who.name, email: who.email, type: 'individual', account: '', offeringId: portal.offeringId });
    await fr.evaluate((h) => (location.hash = h), 'invite-' + inv.token);
    await fr.waitForTimeout(700);
    let w = await L.walk(fr, { name: who.name, acc: 'yes', basis: 0, until: /Tax certification/ });
    step('the investor reaches the tax step', w.reached, w.seen);
    if (!w.reached) return R;
    await L.submit(fr);
    const w9 = await fr.waitForSelector('.ivf-tax-sign .es-doc-sign .es-page img', { timeout: 60000 }).then(() => true, () => false);
    await consent(fr);
    step('the W-9 signing view opens', w9);
    if (!w9) return R;
    await pagesDrawn(fr);
    R.boxes.w9 = await fr.evaluate(measureBoxes);
    if (mine) await saveDom(fr, `${size}-w9`);
    await L.finishTaxForm(fr);
    w = await L.walk(fr, { name: who.name, acc: 'yes', basis: 0 });
    step('the investor reaches the subscription agreement', w.reached, w.seen);
    if (!w.reached) return R;
    await fr.waitForSelector('.es-doc-sign .es-page img', { timeout: 60000 }).catch(() => {});
    await consent(fr);
    await pagesDrawn(fr);
    R.boxes.agreement = await fr.evaluate(measureBoxes);
    R.bar = await fr.evaluate(measureBar);
    if (mine) {
      await fr.evaluate(() => window.scrollTo(0, 0));
      await shot(A, fr, `${size}-agreement`);
      await saveDom(fr, `${size}-agreement`);
    }
    // the signature adoption dialog, opened as the agreement's signature field opens it (signature.open), then closed
    await fr.evaluate((name) => window.CVPortal.signature.open({ key: 'look-esign', name }), who.name);
    const sg = await fr.waitForFunction(() => !!document.querySelector('#dlg[open] .sg') && !document.querySelector('#dlg[open] .sg.is-loading'), null, { timeout: 20000 }).then(() => true, () => false);
    step('the signature adoption dialog opens with its faces loaded', sg);
    await fr.waitForTimeout(400);
    R.signature = await fr.evaluate(measureSignature);
    if (mine) {
      await shot(A, fr, `${size}-signature`);
      await saveDom(fr, `${size}-signature`);
    }
    await A.page.keyboard.press('Escape');
    await fr.waitForFunction(() => !(document.getElementById('dlg') || {}).open, null, { timeout: 10000 }).catch(() => {});
    await fr.waitForTimeout(300);
    const done = await L.finishAgreement(fr);
    step('Finish on the agreement leads to the done screen', !!done);
    // the sender's list while the agreement waits for the firm
    await fr.click('.ivf-done a[href="#overview"]').catch(() => {});
    await fr.waitForFunction(() => location.hash === '#overview', null, { timeout: 15000 }).catch(() => {});
    await L.consoleRoute(fr, 'console-esign', '[data-action="es-tab"]');
    await fr.waitForTimeout(400);
    R.sender.list = await fr.evaluate(measureSender);
    if (mine) {
      await shot(A, fr, `${size}-esign-list`);
      await saveDom(fr, `${size}-esign-list`);
    }
    // approve and countersign
    await L.consoleRoute(fr, 'console-requests', 'table [data-action=req-approve]');
    await fr.click('table [data-action=req-approve]');
    await fr.waitForTimeout(600);
    if (await fr.locator('table [data-action=req-approve]').count()) {
      await fr.click('table [data-action=req-approve]');
      await fr.waitForTimeout(600);
    }
    await fr.waitForSelector('table [data-action=req-funded]', { timeout: 15000 });
    await fr.click('table [data-action=req-funded]');
    await fr.waitForTimeout(900);
    await consent(fr);
    const cs = await fr.waitForSelector('.es-sign-console .es-doc-sign .es-page img', { timeout: 30000 }).then(() => true, () => false);
    step('Countersign opens the firm\'s signing view', cs);
    if (!cs) return R;
    await pagesDrawn(fr);
    R.boxes.countersign = await fr.evaluate(measureBoxes);
    if (mine) {
      await fr.evaluate(() => window.scrollTo(0, 0));
      await shot(A, fr, `${size}-countersign`);
      await saveDom(fr, `${size}-countersign`);
    }
    // back to the envelope page, its Document preview open
    const env = await fr.evaluate(() => location.hash.replace(/^#console-envelope-/, ''));
    await press(fr, '[data-action="es-sign-exit"]');
    await fr.waitForSelector('[data-action="es-preview"]', { timeout: 15000 }).catch(() => {});
    const pv = await press(fr, `[data-action="es-preview"][data-id="${env}"]`);
    step('the envelope page opens its Document preview', pv, env);
    await pagesDrawn(fr);
    R.boxes.envelope = await fr.evaluate(measureBoxes);
    R.sender.envelope = await fr.evaluate(measureSender);
    if (mine) {
      await shot(A, fr, `${size}-envelope`, true);
      await saveDom(fr, `${size}-envelope`);
    }
  } catch (e) {
    step('the walk ran to its end', false, String(e && e.stack ? e.stack : e).slice(0, 600));
  } finally {
    R.errors = A.errors.slice();
    R.outside = A.p10.outside.concat(A.net.external);
    await A.context.close();
  }
  return R;
}

const editors = {};
// Review marks on two stored fields (P2 editor.js EXTRA's tf-name, plus the signature line, whose box is tall and wide
// enough for the word to be drawn in it), so the editor draws a marker and "Confirm this field"
const EXTRA = {
  'tf-name': { review: 'Placed by the portal: check that it sits on the line', confidence: 'low', audience: 'individual' },
  'tf-sig': { review: 'Placed by the portal: check that it sits on the line', confidence: 'low' }
};
/** The field editor on a draft of phase 4's agreement (the offering page's "Edit fields"), once per process and tree. */
function editorWalk(S, size, tree) {
  const key = `${tree.name}-${size}`;
  if (!editors[key]) editors[key] = editorOnce(S, size, tree);
  return editors[key];
}
async function editorOnce(S, size, tree) {
  const R = { steps: [], boxes: null, look: null, errors: [], outside: [] };
  const step = (k, ok, info) => R.steps.push({ k, ok: !!ok, info });
  const { A, fr } = await X.framedAt(S, size, { page: 'diy.html', root: tree.dir, origin: tree.origin, freeze: DAY });
  try {
    const SX = Object.assign({}, S, { origin: tree.origin, base: `${tree.origin}/diy.html` });
    const portal = await L.setupPortal(SX, { page: fr, context: A.context });
    step("the sample firm with phase 4's subscription agreement", portal && portal.ready, portal);
    await fr.evaluate((extra) => {
      const NS = window.CVPortal;
      const tpl = NS.state.ws.esignTemplates.find((t) => t.id === 'tpl-sub-test');
      tpl.fields.forEach((f) => extra[f.id] && Object.assign(f, extra[f.id]));
      NS.app.save(true);
    }, EXTRA);
    await fr.evaluate((oid) => (location.hash = '#console-offering-' + oid), portal.offeringId);
    await fr.waitForSelector('[data-action="es-agreement-edit"]', { timeout: 20000 });
    await press(fr, '[data-action="es-agreement-edit"]');
    const open = await fr.waitForSelector('.es-editor.fe .fe-doc .es-page img[src]', { timeout: 30000 }).then(() => true, () => false);
    step('Edit fields opens the field editor', open);
    if (!open) return R;
    await fr.waitForFunction(() => Array.from(document.querySelectorAll('.fe-doc .es-page img[src]')).every((i) => i.complete && i.naturalWidth > 0), null, { timeout: 30000 }).catch(() => {});
    await fr.waitForTimeout(500);
    R.boxes = await fr.evaluate(measureBoxes);
    // the marked field selected: its properties hold "Confirm this field", and its toolbar shows
    const flag = fr.locator('.es-fld.is-flag').first();
    const has = (await flag.count()) > 0;
    step('the editor marks a field Review', has);
    if (has) {
      await flag.scrollIntoViewIfNeeded().catch(() => {});
      if (size === 'phone') await flag.tap();
      else await flag.click();
      await fr.waitForTimeout(500);
    }
    R.look = await fr.evaluate(measureEditor);
    if (tree.name === 'here') {
      await shot(A, fr, `${size}-editor`);
      await saveDom(fr, `${size}-editor`);
    }
  } catch (e) {
    step('the editor walk ran to its end', false, String(e && e.stack ? e.stack : e).slice(0, 600));
  } finally {
    R.errors = A.errors.slice();
    R.outside = A.p10.outside.concat(A.net.external);
    await A.context.close();
  }
  return R;
}

/* ---------- comparisons ---------- */
const near = (a, b) => Math.abs(a - b) <= TOL;
function sameBoxes(b, h) {
  const diffs = [];
  if (!b || !h) return { ok: false, n: 0, diffs: ['not measured on ' + (!b ? 'the base tree' : 'this tree')] };
  if (b.length !== h.length) diffs.push(`pages: base ${b.length}, this tree ${h.length}`);
  let n = 0;
  h.forEach((pg, i) => {
    const bp = b[i];
    n += pg.boxes.length + pg.markers.length;
    if (!bp) return;
    if (!near(pg.w, bp.w) || !near(pg.h, bp.h)) diffs.push(`page ${i + 1}: base ${bp.w}x${bp.h}, this tree ${pg.w}x${pg.h}`);
    for (const k of ['boxes', 'markers']) {
      if (pg[k].length !== bp[k].length) diffs.push(`page ${i + 1} ${k}: base ${bp[k].length}, this tree ${pg[k].length}`);
      pg[k].forEach((x, j) => {
        const y = bp[k][j];
        if (!y) return;
        if (!(near(x.x, y.x) && near(x.y, y.y) && near(x.w, y.w) && near(x.h, y.h))) diffs.push(`page ${i + 1} ${k} ${j + 1} (${x.cls}): base ${[y.x, y.y, y.w, y.h].join(',')} this tree ${[x.x, x.y, x.w, x.h].join(',')}`);
      });
    }
  });
  return { ok: diffs.length === 0 && n > 0, n, diffs };
}
/**
 * sameBoxes relative to the drawn page (D-orch-18-06-2): the page keeps the base tree's aspect ratio (its height within 0.5px
 * of the base's ratio at this tree's width) and each box's x and width as a fraction of the page's width, y and height as
 * a fraction of its height, equal the base's within the equivalent of 0.5px at the size drawn here.
 */
function samePlaces(b, h) {
  const diffs = [];
  if (!b || !h) return { ok: false, n: 0, diffs: ['not measured on ' + (!b ? 'the base tree' : 'this tree')] };
  if (b.length !== h.length) diffs.push(`pages: base ${b.length}, this tree ${h.length}`);
  let n = 0;
  h.forEach((pg, i) => {
    const bp = b[i];
    n += pg.boxes.length + pg.markers.length;
    if (!bp) return;
    if (!(bp.w > 0 && bp.h > 0 && pg.w > 0) || !near(pg.h, (pg.w * bp.h) / bp.w)) diffs.push(`page ${i + 1}: base ${bp.w}x${bp.h}, this tree ${pg.w}x${pg.h} (not the same shape)`);
    const sx = pg.w / bp.w;
    const sy = pg.h / bp.h;
    for (const k of ['boxes', 'markers']) {
      if (pg[k].length !== bp[k].length) diffs.push(`page ${i + 1} ${k}: base ${bp[k].length}, this tree ${pg[k].length}`);
      pg[k].forEach((x, j) => {
        const y = bp[k][j];
        if (!y) return;
        if (!(near(x.x, y.x * sx) && near(x.y, y.y * sy) && near(x.w, y.w * sx) && near(x.h, y.h * sy))) diffs.push(`page ${i + 1} ${k} ${j + 1} (${x.cls}): base ${[y.x, y.y, y.w, y.h].join(',')} on ${bp.w}x${bp.h}, this tree ${[x.x, x.y, x.w, x.h].join(',')} on ${pg.w}x${pg.h}`);
      });
    }
  });
  return { ok: diffs.length === 0 && n > 0, n, diffs };
}
function walkSteps(check, tag, R, who, min) {
  const bad = R.steps.filter((s) => !s.ok);
  check(`${tag}: the walk on ${who} reached every screen (${R.steps.map((s) => s.k).join('; ')})`, R.steps.length >= (min || 6) && bad.length === 0, bad.map((s) => ({ step: s.k, info: s.info })).slice(0, 3));
}
function common(check, tag, R) {
  check(`${tag}: no script error`, R.errors.length === 0, R.errors.slice(0, 3));
  check(`${tag}: zero requests left the origin`, R.outside.length === 0, R.outside.slice(0, 4));
}

function senderLook(check, tag, what, M) {
  if (!M) return check(`${tag} ${what}: measured`, false, 'the screen was not reached');
  const badP = M.panels.filter((p) => !p.ok);
  check(`${tag} ${what}: every top-level panel in #main (${M.panels.length}) is a complete panel (four 1px borders, a radius, a shadow)`, M.panels.length >= 1 && badP.length === 0, badP.slice(0, 3));
  const badH = M.heads.filter((x) => !(/^"?Ysabeau SC"?(,|$)/.test(x.family) && x.rule === `1px solid ${M.want.ink}`));
  check(`${tag} ${what}: table heads (${M.heads.length}) in Ysabeau SC on a 1px solid --color-ink rule (${M.want.ink})`, M.heads.length >= 3 && badH.length === 0, badH.slice(0, 4));
  const dotted = `1px dotted ${M.want.dot}`;
  const badR = M.rows.filter((r) => (r.last ? !r.edges.every((e) => /^0px|none/.test(e)) : !r.edges.every((e) => e === dotted)));
  check(`${tag} ${what}: body rows (${M.rows.length}) on 1px dotted --color-rule-dot rules (${M.want.dot}), none under the last row`, M.rows.length >= 1 && badR.length === 0, badR.slice(0, 3));
  const badN = M.nums.filter((x) => !(x.align === 'right' && /tabular-nums/.test(x.figures)));
  check(`${tag} ${what}: numeric cells (${M.nums.length}) right-aligned with tabular figures`, badN.length === 0, badN.slice(0, 3));
  const badB = M.badges.filter((b) => {
    const edge = b.border.every((e) => e === `1px solid ${b.color}`);
    const tint = b.bg !== 'rgba(0, 0, 0, 0)' && b.bg !== M.want.panel && b.bg !== b.color;
    return !(b.text && edge && tint);
  });
  check(`${tag} ${what}: status badges (${M.badges.length}: ${Array.from(new Set(M.badges.map((b) => b.text))).join(', ')}) carry their word, a 1px border in their colour and a tint`, M.badges.length >= 1 && badB.length === 0, badB.slice(0, 3));
}

/* ---------- parts ---------- */
async function sender(check, S, size) {
  const R = await walk(S, size, here(S));
  walkSteps(check, size, R, 'this tree');
  senderLook(check, size, 'E-sign list (console-esign)', R.sender.list);
  senderLook(check, size, 'envelope page (console-envelope-<id>)', R.sender.envelope);
  common(check, size, R);
}
async function signer(check, S, size) {
  const B = await base();
  const Rb = await walk(S, size, B);
  const R = await walk(S, size, here(S));
  walkSteps(check, size, Rb, 'the base tree');
  walkSteps(check, size, R, 'this tree');
  const b = R.bar;
  check(
    `${size}: the agreement's signing bar is --color-panel (${b && b.want.panel}) with a 1px solid --color-rule edge (${b && b.want.rule})`,
    !!b && b.bg === b.want.panel && b.edge.every((e) => e === `1px solid ${b.want.rule}`),
    b && { bg: b.bg, edge: b.edge }
  );
  check(
    `${size}: the bar's primary (${b ? b.primary.map((p) => p.text).join(', ') : ''}) fills with --brand-fill (${b && b.want.fill}), its text --brand-fill-ink (${b && b.want.ink})`,
    !!b && b.primary.length >= 1 && b.primary.every((p) => p.bg === b.want.fill && p.color === b.want.ink),
    b && b.primary
  );
  for (const [view, label] of [['w9', 'the W-9 signing view'], ['agreement', 'the agreement signing view'], ['countersign', "the firm's countersign view"], ['envelope', "the envelope page's Document preview"]]) {
    const rel = size === 'desktop';
    const c = rel ? samePlaces(Rb.boxes[view], R.boxes[view]) : sameBoxes(Rb.boxes[view], R.boxes[view]);
    console.log(`BOXES ${view} ${size} ${c.n}`);
    check(
      rel
        ? `${size}: ${label}: ${c.n} field boxes and Review markers, each where the base tree draws it relative to its page (within the equivalent of ${TOL}px at the size drawn), the page the same shape`
        : `${size}: ${label}: ${c.n} field boxes and Review markers, each where the base tree draws it (within ${TOL}px of its page), the pages the same size`,
      c.ok,
      c.diffs.slice(0, 6)
    );
  }
  common(check, `${size} (base tree)`, Rb);
  common(check, size, R);
}

async function editor(check, S, size) {
  const B = await base();
  const Rb = await editorWalk(S, size, B);
  const R = await editorWalk(S, size, here(S));
  walkSteps(check, size, Rb, 'the base tree', 3);
  walkSteps(check, size, R, 'this tree', 3);
  const E = R.look;
  const want = E && E.want;
  const edge = want ? `1px solid ${want.rule}` : '';
  const office = (f) => /^"?Ysabeau Office"?(,|$)/.test(f);
  const badS = E ? E.sheets.filter((x) => !(x.bg === want.panel && x.edge.every((e) => e === edge) && office(x.family))) : [];
  check(`${size}: the editor's side sheets (${E ? E.sheets.map((x) => x.el.split(' ')[0]).join(', ') : ''}) are --color-panel with a 1px solid --color-rule edge, in Ysabeau Office`, !!E && E.sheets.length >= 2 && badS.length === 0, badS.slice(0, 3));
  const badT = E ? E.bars.filter((x) => !office(x.family) || (/fe-tools/.test(x.el) && !(x.bg === want.panel && x.edge.every((e) => e === edge) && x.radius === want.inner))) : [];
  check(`${size}: the toolbars (${E ? E.bars.map((x) => x.el.split(' ')[0]).join(', ') : ''}) in Ysabeau Office; the selected field's toolbar --color-panel, a --color-rule edge, --radius-inner`, !!E && E.bars.length >= 2 && badT.length === 0, badT.slice(0, 3));
  const badC = E ? E.controls.filter((c) => c.radius !== want.inner) : [];
  check(`${size}: the editor's controls (${E ? E.controls.length : 0}) take --radius-inner (${want && want.inner})`, !!E && E.controls.length >= 6 && badC.length === 0, badC.slice(0, 5));
  const cb = Rb.look ? Rb.look.confirm : [];
  check(`${size}: "Confirm this field" present with the base tree's words (${JSON.stringify(E ? E.confirm : [])})`, !!E && E.confirm.length >= 1 && E.confirm.every((t) => t === 'Confirm this field') && JSON.stringify(E.confirm) === JSON.stringify(cb), { here: E && E.confirm, base: cb });
  const c = sameBoxes(Rb.boxes, R.boxes);
  const markers = (R.boxes || []).reduce((n, pg) => n + pg.markers.length, 0);
  console.log(`BOXES editor ${size} ${c.n}`);
  check(`${size}: the editor's ${c.n} field boxes and Review markers (${markers} markers) each where the base tree draws them (within ${TOL}px of its page)`, c.ok && markers >= 1, c.diffs.slice(0, 6));
  common(check, `${size} (base tree)`, Rb);
  common(check, size, R);
}
async function signature(check, S, size) {
  const B = await base();
  const Rb = await walk(S, size, B);
  const R = await walk(S, size, here(S));
  const g = R.signature;
  const gb = Rb.signature;
  check(`${size}: the signature adoption dialog opened on both trees`, !!g && !!gb, { here: !!g, base: !!gb });
  if (!g || !gb) return;
  check(
    `${size}: the dialog is a panel at elevation 2: --color-panel, a 1px solid --color-rule edge, --radius-panel (${g.want.radius}), --shadow-pop`,
    g.bg === g.want.panel && g.edge.every((e) => e === `1px solid ${g.want.rule}`) && g.radius === g.want.radius && g.shadow === g.want.shadow,
    { bg: g.bg, edge: g.edge, radius: g.radius, shadow: g.shadow, want: g.want }
  );
  check(`${size}: the dialog's width and place are the base tree's (${g.rect.width}px at ${g.rect.left})`, near(g.rect.width, gb.rect.width) && near(g.rect.left, gb.rect.left), { here: g.rect, base: gb.rect });
  if (size === 'phone') {
    const small = g.controls.filter((c) => c.hit < 44 - 0.05);
    check(`phone: every control in the dialog (${g.controls.length}) is 44px tall or more (a hit area drawn round it counted in)`, g.controls.length >= 8 && small.length === 0, small.slice(0, 6));
  }
  const ids = ['formal', 'flowing', 'casual', 'quick', 'neat', 'bold'];
  const first = (f) => String(f || '').split(',')[0].trim().replace(/^["']|["']$/g, '');
  const badF = ids.filter((id) => {
    const a = g.faces.find((x) => x.id === id);
    const b = gb.faces.find((x) => x.id === id);
    return !(a && b && a.family === b.family && first(a.family) === first(a.token) && a.token === b.token);
  });
  check(`${size}: the six styles (${g.faces.map((x) => `${x.id} ${first(x.family)}`).join(', ')}) in the faces --es-hand-* names, as on the base tree`, g.faces.length === 6 && badF.length === 0, { bad: badF, here: g.faces, base: gb.faces });
  const inks = g.inks;
  check(
    `${size}: the two inks are #15357E and #17191D as on the base tree (${inks.dotBlue}, ${inks.dotBlack})`,
    /^#15357e$/i.test(inks.blue) && /^#17191d$/i.test(inks.black) && inks.dotBlue === 'rgb(21, 53, 126)' && inks.dotBlack === 'rgb(23, 25, 29)' && JSON.stringify(inks) === JSON.stringify(gb.inks),
    { here: inks, base: gb.inks }
  );
}

const parts = {
  async sender({ check, S }) {
    await sender(check, S, 'desktop');
    await sender(check, S, 'phone');
  },
  async signer({ check, S }) {
    await signer(check, S, 'desktop');
    await signer(check, S, 'phone');
  },
  async editor({ check, S }) {
    await editor(check, S, 'desktop');
    await editor(check, S, 'phone');
  },
  async signature({ check, S }) {
    await signature(check, S, 'desktop');
    await signature(check, S, 'phone');
  }
};

process.on('exit', () => made.forEach((t) => X.removeTree(t)));
// the phone parts' NOTE, printed on every run (a part kept from an earlier run on this tree replays its lines only)
X.notePhone();
L.runParts(parts, { name: 'ESIGN LOOK', unit: 'parts', flag: '--only', browser: true });
