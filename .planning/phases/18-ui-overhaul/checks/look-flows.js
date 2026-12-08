// gate: browser
// last "FLOWS LOOK: PASS (parts run: 6)"
// Phase 19 (19-19) re-base: expected values changed by name, old -> new (19-UI-SPEC §5, §7 row "Invitation, activation,
// join, onboarding steps"; structure, role, 44px, focus order, 16px, width and dialog assertions unchanged):
//   1. the step numbers' face (invitation steps 1 and 2, activation): "Brygada 1918" -> the theme's display face
//      (the computed font-family of var(--font-display) on the page; Bona Nova in the standard direction B since 19-09)
//   2. "the form is one panel" (invitation steps 1 and 2, activation, join at 1280 and 390): a panel with a box-shadow ->
//      the self-serve plate (19-09 / 19-19 direction B: a 1px border on every side and the panel corners, no shadow);
//      lib18.panelOk's borders and radius results, its shadow result no longer required
// Phase 19 (19-43): the samples' pair is 'layout', so the expected face is the one brand.js fontOf applies; the Brygada
// stand-in is kept. The step numbers' face (re-base 1) is now NS.brand.fontOf(tenant).display as the page computes it inside
// the same root (stepFace), not var(--font-display); the dialog title's line is unchanged.
// Phase 19 (19-32, orchestrator ruling 2026-12-08: check faults from the layouts in general, old -> new):
//   3. "the form is one panel": the panel's corners "rounded (radius > 0)" -> "the layout's own --lay-panel-radius" when the
//      page is drawn under a layout (body.lay and the token set: 0 for a square layout such as Private Office); with no
//      layout, radius > 0 as before. Negative case (invitation step 1): the same panel with a radius 7px off
//      --lay-panel-radius is refused.
//   4. toasts: the colours "--color-night / --color-on-night read on the console page before the role switch" -> "read on
//      body when the toast is measured" (the toast sits on the investor page, where a layout maps --color-night onto its own
//      --lay-dark). Negative case: the same toast given another background is refused.
// Plan 18-11 (UI-01, UI-09, UI-10, UI-11; 18-UI-SPEC §7.5, §7.6, §7.8, §7.9, §7.10, §11 onboarding and dialog rows): the
// investor's onboarding and invitations, the sponsor sign-up and join pages, every U.dialog call site and the toasts in
// the regal look, measured in the portal itself in the sandboxed frame that refuses every connection (lib18.framedAt),
// Kestrel Bay on diy.html as the sample (lib10), clock 2026-11-27. Chromium with the iPhone 13 profile stands in for
// WebKit on the phone (the NOTE line says so).
// Parts:
//   invitation-desktop  1280x800: a new invitation's first step (Welcome), its second step after Welcome is filled, and the
//               activation page (an investor's Update bank account in full mode): the step list (.ob-steps) 240px wide with
//               numbers in Brygada 1918, done items in --color-ink, the current number ringed (2px border) in --brand-fill;
//               "Step n of m" over a 2px rule (.ivf-bar) filled in --brand-fill with role=progressbar, aria-valuenow n;
//               the form (.ivf-form / .ob-form) a panel (lib18.panelOk) with 40px padding; the actions row (.ob-actions)
//               with a 1px --color-rule top border, Back at its left and the primary at its right, the primary filled
//               --brand-fill with --brand-fill-ink text; "Your progress is saved" under the actions
//   invitation-phone   the iPhone profile, the same two invitation steps: the step list hidden; the form panel padding 16px;
//               every action 44px tall and as wide as the actions row, in DOM order top to bottom (focus order = visual
//               order); the saved line under them; the document as wide as the screen; text fields 16px
//   signup      1280 and 390: diy-start's form (.sd-card) a panel with 40px padding at 1280 (16px at 390), its fields 1px
//               --color-edge with --radius-inner, the primary in --color-night; join-<id> for a raising offering: its body
//               (.ob-form) a panel; no page wider than the screen
//   dialogs-desktop, dialogs-phone  every DIALOGS row of screens18.js (the same setups and openers as SAME SCREENS, loaded
//               from same-screens.js) on this tree and on the base tree (P18_BASE_COMMIT): #dlg on --color-panel with a
//               1px --color-rule border, radius 22px from the console (body.mode-console) and the firm's --radius-panel
//               on investor pages, a box-shadow, the backdrop navy at 55%; the head's h2 24px Brygada 1918 with the close
//               X 44x44 on its row (its top above the title's bottom); the width equal to the base tree's for the row
//               within 1px; the dialog inside the viewport (its body scrolls); each destructive confirmation of the spec's
//               list fills its confirm button with --color-bad and --color-on-bad text; Escape closes it and focus returns
//               to its opener. Prints "PASS dialogs-<size> every U.dialog call site measured: N of N"
//   toasts      1280: the toast the demo role switch raises: --color-night background, --color-on-night 14px text,
//               --radius-inner, centred at the bottom; present at 3.5s, gone by 4.4s
// LOOK18_DOM=<folder>: each part also saves page.content() of every screen it measures as <folder>/flows-<screen>-<w>.html.
//   NODE_PATH=$(npm root -g) node look-flows.js [--only invitation-desktop,invitation-phone,signup,dialogs-desktop,dialogs-phone,toasts]
// The last line is "FLOWS LOOK: PASS (parts run: N)" or "FLOWS LOOK: FAIL (parts run: N) - <failed parts>".
const fs = require('fs');
const path = require('path');
const Module = require('module');
const X = require('./lib18.js');
const S18 = require('./screens18.js');

const L = X.L;
const T = X.T;
const DAY = '2026-11-27';
const OUT = () => {
  const d = path.join(L.OUT, 'look-flows');
  fs.mkdirSync(d, { recursive: true });
  return d;
};
L.describeShots([
  [/^invite-(1|2)-(1280|390)\.png$/, 'An invitation step at 1280 / on the phone: step list, the progress rule, the form panel, the actions row (this tree)'],
  [/^activation-1280\.png$/, 'The activation page (Update bank account, full) at 1280 (this tree)'],
  [/^(signup|join)-(1280|390)\.png$/, 'The sponsor sign-up page / the join page at 1280 / on the phone (this tree)'],
  [/^dlg-.*\.png$/, 'A dialog open on the shared #dlg (this tree)'],
  [/^toast-1280\.png$/, 'A toast at the bottom centre (this tree)']
]);
const near = (a, b, d) => Math.abs(a - b) <= (d === undefined ? 0.5 : d);
// Phase 19 (19-19) re-base 1: the theme's display face, as the page computes var(--font-display) inside `within`.
const displayFace = (fr, within) =>
  fr.evaluate((within) => {
    const p = document.createElement('i');
    (document.querySelector(within || 'body') || document.body).appendChild(p);
    p.style.fontFamily = 'var(--font-display)';
    const f = getComputedStyle(p).fontFamily;
    p.remove();
    return f;
  }, within || '');
// Phase 19 (19-43): the step numbers' expected face: brand.js fontOf(tenant).display (the pair the portal applies), computed
// inside `within` so its string compares with the step number's computed font-family.
const stepFace = (fr, within) =>
  fr.evaluate((within) => {
    const NS = window.CVPortal;
    const t = (NS.state && NS.state.ws && NS.state.ws.tenant) || {};
    const p = document.createElement('i');
    (document.querySelector(within || 'body') || document.body).appendChild(p);
    p.style.fontFamily = NS.brand.fontOf(t).display;
    const f = getComputedStyle(p).fontFamily;
    p.remove();
    return f;
  }, within || '');
// Phase 19 (19-19) re-base 2: the self-serve plate (1px border on every side, the panel corners; no shadow required).
// Phase 19 (19-32) re-base 3: under a layout the corners are the layout's own --lay-panel-radius (old: radius > 0 always).
const plateOk = async (fr, sel) => {
  const p = await X.panelOk(fr, sel);
  const lay = await fr.evaluate((sel) => {
    const el = document.querySelector(sel);
    const set = getComputedStyle(document.body).getPropertyValue('--lay-panel-radius').trim();
    if (!el || !document.body.classList.contains('lay') || !set) return null;
    const probe = document.createElement('i');
    probe.style.cssText = 'position:absolute;width:10px;height:10px;border-radius:var(--lay-panel-radius)';
    el.parentElement.appendChild(probe);
    const want = getComputedStyle(probe).borderTopLeftRadius;
    probe.remove();
    return { want, got: getComputedStyle(el).borderTopLeftRadius };
  }, sel);
  const radius = lay ? lay.got === lay.want : !!p.radius;
  return Object.assign({}, p, { lay, radius, ok: !!p.borders && radius });
};
async function go(fr, h, wait) {
  await fr.evaluate((h) => (location.hash = h), h);
  await fr.waitForTimeout(wait || 700);
  await fr.evaluate(() => document.fonts.ready);
}
async function shot(A, name) {
  await A.page.screenshot({ path: path.join(OUT(), `${name}.png`) });
}
async function saveDom(fr, screen, w) {
  const dir = process.env.LOOK18_DOM;
  if (!dir) return;
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `flows-${screen}-${w}.html`);
  fs.writeFileSync(file, await fr.content());
  console.log(`NOTE LOOK18_DOM saved ${file}`);
}
/** The computed rgb() of each custom property, resolved inside `within` (a selector) or the body. */
const tokens = (fr, names, within) =>
  fr.evaluate(
    ({ names, within }) => {
      const p = document.createElement('i');
      (document.querySelector(within || 'body') || document.body).appendChild(p);
      const o = {};
      names.forEach((n) => {
        p.style.color = `var(${n})`;
        o[n] = getComputedStyle(p).color;
      });
      p.remove();
      return o;
    },
    { names, within: within || '' }
  );
/** The investor flow's step on screen, measured. */
const stepOf = (fr) =>
  fr.evaluate(() => {
    const box = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) };
    };
    const cs = (el) => (el ? getComputedStyle(el) : null);
    const q = (s) => document.querySelector(s);
    const steps = q('.ob-steps');
    const cur = q('.ob-steps li.current .ob-num');
    const done = q('.ob-steps li.done');
    const bar = q('.ivf-bar');
    const fill = bar ? bar.firstElementChild : null;
    const form = q('.ivf-form') || q('.ob-form');
    const acts = form ? form.querySelector('.ob-actions') : null;
    const btns = acts ? Array.from(acts.querySelectorAll('button, a.btn')).filter((b) => b.offsetWidth) : [];
    const prim = acts ? acts.querySelector('.btn-primary') : null;
    const saved = Array.from(document.querySelectorAll('.ivf-form .meta, .ob-form .meta, .ivf-saved')).find((p) => /Your progress is saved/.test(p.textContent));
    const count = q('.ivf-progress .ob-count');
    const fields = form ? Array.from(form.querySelectorAll('input[type=text], input[type=email], input[type=password], input[type=tel], input:not([type]), select, textarea')).filter((x) => x.offsetWidth) : [];
    return {
      steps: steps ? { display: cs(steps).display, w: box(steps).w } : null,
      num: cur ? { font: cs(cur).fontFamily, border: cs(cur).borderTopWidth, borderColor: cs(cur).borderTopColor } : null,
      doneColor: done ? cs(done).color : null,
      bar: bar ? { h: box(bar).h, role: bar.getAttribute('role'), now: bar.getAttribute('aria-valuenow'), max: bar.getAttribute('aria-valuemax'), fill: fill ? cs(fill).backgroundColor : null } : null,
      count: count ? count.innerText.replace(/\s+/g, ' ') : '',
      form: form ? { pad: [cs(form).paddingTop, cs(form).paddingLeft], cls: form.className } : null,
      acts: acts ? { borderTop: cs(acts).borderTopWidth, borderColor: cs(acts).borderTopColor, box: box(acts) } : null,
      btns: btns.map((b) => ({ text: b.textContent.trim(), box: box(b), primary: b.classList.contains('btn-primary') })),
      prim: prim ? { bg: cs(prim).backgroundColor, fg: cs(prim).color } : null,
      saved: saved && acts ? { top: box(saved).t, actsBottom: box(acts).b } : null,
      fieldSizes: fields.map((x) => cs(x).fontSize),
      sw: document.documentElement.scrollWidth,
      w: innerWidth
    };
  });

/* ---------- the invitation and activation ---------- */
async function invitationAt(S, size, check) {
  const w = size === 'phone' ? 390 : 1280;
  const { A, fr } = await X.framedAt(S, size, { page: 'diy.html', freeze: DAY });
  try {
    await T.sample(fr, { role: 'admin' });
    await go(fr, 'console');
    const off = await T.ws(fr, (ws) => {
      const o = ws.offerings.find((x) => x.status === 'Raising') || ws.offerings[0];
      o.status = 'Raising';
      return o.id;
    });
    const inv = await L.createInvitation(fr, { name: 'Leopold Asante-Ferreira', email: 'leopold.asante@example.com', type: 'individual', offeringId: off });
    await go(fr, 'invite-' + inv.token);
    await fr.waitForSelector('.ivf-form', { timeout: 20000 });
    const brand = await tokens(fr, ['--brand-fill', '--brand-fill-ink', '--color-rule', '--color-ink'], '.ivf');
    const out = [];
    for (const n of [1, 2]) {
      if (n === 2) {
        if (await fr.locator('#ob-esignConsent').count()) await fr.check('#ob-esignConsent');
        if (await fr.locator('#ob-edelivery').count()) await fr.check('#ob-edelivery');
        await fr.click('.ivf-form .ob-actions button[type=submit]');
        await fr.waitForTimeout(800);
      }
      await fr.evaluate(() => window.scrollTo(0, 0));
      const s = await stepOf(fr);
      await shot(A, `invite-${n}-${w}`);
      await saveDom(fr, `invite-${n}`, w);
      out.push(s);
      const stepN = (/Step (\d+) of (\d+)/.exec(s.count) || [])[1];
      if (size === 'desktop') {
        const face = await stepFace(fr, '.ivf');
        check(`1280 invitation step ${n}: the step list 240px wide, numbers in the theme's display face, the current one ringed 2px in --brand-fill`, !!s.steps && s.steps.display !== 'none' && near(s.steps.w, 240, 1) && !!s.num && s.num.font === face && s.num.border === '2px' && s.num.borderColor === brand['--brand-fill'], { steps: s.steps, num: s.num, face, brand: brand['--brand-fill'] });
        if (n === 2) check('1280 invitation step 2: the done step in --color-ink', s.doneColor === brand['--color-ink'], { done: s.doneColor, ink: brand['--color-ink'] });
        check(`1280 invitation step ${n}: "${s.count}" over a 2px progress rule filled in --brand-fill, role=progressbar, aria-valuenow ${stepN}`, !!s.bar && near(s.bar.h, 2) && s.bar.role === 'progressbar' && s.bar.now === stepN && s.bar.fill === brand['--brand-fill'], s.bar);
        const p = await plateOk(fr, '.ivf-form');
        check(`1280 invitation step ${n}: the form is one panel with 40px padding`, p.ok && !!s.form && s.form.pad[0] === '40px' && s.form.pad[1] === '40px', { p, pad: s.form && s.form.pad });
        if (n === 1 && p.lay) {
          // re-base 3's negative case: a radius 7px off the layout's --lay-panel-radius must still be refused
          const was = await fr.evaluate((want) => {
            const el = document.querySelector('.ivf-form');
            const old = el.style.borderRadius;
            el.style.borderRadius = `${(parseFloat(want) || 0) + 7}px`;
            return old;
          }, p.lay.want);
          const neg = await plateOk(fr, '.ivf-form');
          await fr.evaluate((old) => (document.querySelector('.ivf-form').style.borderRadius = old), was);
          check(`1280 invitation step 1: negative case: a panel radius other than --lay-panel-radius is refused (${neg.lay && neg.lay.got} vs ${neg.lay && neg.lay.want})`, !neg.ok, neg);
        }
        const prim = s.btns.find((b) => b.primary);
        const back = s.btns.find((b) => b.text === 'Back');
        const order = !back || (back.box.l < prim.box.l && near(prim.box.r, s.acts.box.r, 1) && near(back.box.l, s.acts.box.l, 1));
        check(`1280 invitation step ${n}: the actions on a 1px --color-rule hairline, ${back ? 'Back at the left, ' : ''}the primary at the right, filled --brand-fill with --brand-fill-ink text`, !!s.acts && s.acts.borderTop === '1px' && s.acts.borderColor === brand['--color-rule'] && !!prim && near(prim.box.r, s.acts.box.r, 1) && order && !!s.prim && s.prim.bg === brand['--brand-fill'] && s.prim.fg === brand['--brand-fill-ink'], { acts: s.acts, btns: s.btns, prim: s.prim, brand });
        // Welcome has no saved line today (onboarding.js); every later step has it
        if (n > 1) check(`1280 invitation step ${n}: "Your progress is saved" under the actions`, !!s.saved && s.saved.top >= s.saved.actsBottom, s.saved);
      } else {
        check(`390 invitation step ${n}: the step list hidden`, !s.steps || s.steps.display === 'none', s.steps);
        check(`390 invitation step ${n}: the form panel padding 16px`, !!s.form && s.form.pad[0] === '16px' && s.form.pad[1] === '16px', s.form);
        const full = s.btns.length > 0 && s.btns.every((b) => b.box.h >= 44 && near(b.box.w, s.acts.box.w, 1));
        const ordered = s.btns.every((b, i) => i === 0 || b.box.t >= s.btns[i - 1].box.b);
        check(`390 invitation step ${n}: every action 44px tall and full width, in DOM order top to bottom (${s.btns.map((b) => b.text).join(', ')})`, full && ordered, s.btns);
        check(`390 invitation step ${n}: ${n > 1 ? 'the saved line under the actions; ' : ''}the page as wide as the screen; text fields 16px`, (n === 1 || (!!s.saved && s.saved.top >= s.saved.actsBottom)) && s.sw === s.w && s.fieldSizes.every((f) => f === '16px'), { saved: s.saved, sw: s.sw, w: s.w, fields: s.fieldSizes });
      }
    }
    if (size === 'desktop') {
      // the activation page: an investor's Update bank account, in full mode (the account activation steps)
      await go(fr, 'console');
      await T.sample(fr, { role: 'investor' });
      await go(fr, 'account');
      await fr.locator('[data-action="update-bank"]').first().click();
      await fr.waitForTimeout(700);
      await fr.evaluate(() => {
        Object.assign(window.CVPortal.state.ui.ob, { mode: 'full', done: false, step: 0 });
        window.CVPortal.app.render();
      });
      await fr.waitForTimeout(500);
      const s = await stepOf(fr);
      await shot(A, 'activation-1280');
      await saveDom(fr, 'activation', 1280);
      const p = await plateOk(fr, '.ob-form');
      const face = await stepFace(fr, '.pt-auth');
      check("1280 activation page: the step list 240px wide with numbers in the theme's display face, the form one panel with 40px padding, the actions on a 1px hairline", !!s.steps && near(s.steps.w, 240, 1) && !!s.num && s.num.font === face && p.ok && s.form.pad[0] === '40px' && !!s.acts && s.acts.borderTop === '1px', { steps: s.steps, num: s.num, p, form: s.form, acts: s.acts });
    }
    check(`${w}: no page error`, A.errors.length === 0, A.errors);
    return out;
  } finally {
    await A.context.close().catch(() => {});
  }
}

/* ---------- sign-up and join ---------- */
async function signupAt(S, size, check) {
  const w = size === 'phone' ? 390 : 1280;
  const { A, fr } = await X.framedAt(S, size, { page: 'diy.html', freeze: DAY });
  try {
    await go(fr, 'diy-start', 900);
    await fr.waitForSelector('.sd-card', { timeout: 15000 });
    const tk = await tokens(fr, ['--color-edge', '--color-night', '--color-on-night', '--radius-inner']);
    const sd = await fr.evaluate(() => {
      const f = document.querySelector('.sd-card');
      const cs = getComputedStyle(f);
      const inp = document.getElementById('sd-firm');
      const ic = getComputedStyle(inp);
      const b = document.querySelector('.sd-submit');
      return { pad: cs.paddingTop, border: ic.borderTopWidth, borderColor: ic.borderTopColor, radius: ic.borderTopLeftRadius, inputSize: ic.fontSize, btnBg: getComputedStyle(b).backgroundColor, btnFg: getComputedStyle(b).color, sw: document.documentElement.scrollWidth, w: innerWidth };
    });
    const p = await X.panelOk(fr, '.sd-card');
    await shot(A, `signup-${w}`);
    await saveDom(fr, 'signup', w);
    check(`${w} diy-start: the form one panel with ${w === 390 ? 16 : 40}px padding; fields 1px --color-edge, 10px radius, 16px text; the primary on --color-night; no page wider than the screen`, p.ok && sd.pad === (w === 390 ? '16px' : '40px') && sd.border === '1px' && sd.borderColor === tk['--color-edge'] && sd.radius === '10px' && sd.inputSize === '16px' && sd.btnBg === tk['--color-night'] && sd.btnFg === tk['--color-on-night'] && sd.sw === sd.w, { p, sd, tk });
    // join-<id> for a raising offering
    await T.sample(fr, { role: 'admin' });
    const off = await T.ws(fr, (ws) => {
      const o = ws.offerings.find((x) => x.status === 'Raising') || ws.offerings[0];
      o.status = 'Raising';
      return o.id;
    });
    await go(fr, 'join-' + off);
    await fr.waitForSelector('form[data-form="join"]', { timeout: 15000 });
    const pj = await plateOk(fr, '.ob-form');
    const jw = await fr.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: innerWidth }));
    await shot(A, `join-${w}`);
    await saveDom(fr, 'join', w);
    check(`${w} join: the body one panel; no page wider than the screen`, pj.ok && jw.sw === jw.w, { pj, jw });
    check(`${w} sign-up and join: no page error`, A.errors.length === 0, A.errors);
  } finally {
    await A.context.close().catch(() => {});
  }
}

/* ---------- the dialogs ---------- */
/**
 * same-screens.js's own setups and helpers for the DIALOGS rows, loaded without running its parts (its last statement,
 * the L.runParts call, is left out), so this check opens every dialog exactly as SAME SCREENS does.
 */
function sameScreens() {
  const file = path.join(__dirname, 'same-screens.js');
  const src = fs.readFileSync(file, 'utf8');
  const i = src.lastIndexOf('\nL.runParts(');
  if (i < 0) throw new Error('same-screens.js: its runParts call was not found');
  const m = new Module(file, module);
  m.filename = file;
  m.paths = Module._nodeModulePaths(__dirname);
  m._compile(`${src.slice(0, i)}\nmodule.exports = { SETUP, fillIds, route, press, closeByX, sampleIds, agreementState, dialogSites, onTree, here, base, servedRowCheck };\n`, file);
  return m.exports;
}
const DESTRUCTIVE = [/^Cancel this distribution/, /^Delete this draft\?/, /^Delete this template\?/, /^Void /, /^Remove the subscription agreement\?/, /^Remove the co-investor\?/, /^Cancel this invitation\?/, /^Remove .*\?$/, /^Decline to sign/, /^Read the PDF again\?/];
const CONFIRM_WORDS = /^(Cancel distribution|Cancel the distribution|Delete( draft| template| this draft| this template)?|Void( agreement| envelope| the agreement)?|Remove( agreement| the agreement| co-investor| the co-investor| connection)?|Cancel invitation|Cancel the invitation|Decline( to sign)?|Read( the PDF)? again|Yes,? .*)$/i;
/** The open dialog, measured. */
const dlgOf = (fr) =>
  fr.evaluate(() => {
    const d = document.getElementById('dlg');
    if (!d || !d.open) return null;
    const r = d.getBoundingClientRect();
    const cs = getComputedStyle(d);
    const h2 = d.querySelector('.dlg-head h2, h2');
    const x = d.querySelector('[data-action="close-dialog"][aria-label="Close"]');
    const hb = h2 ? h2.getBoundingClientRect() : null;
    const xb = x ? x.getBoundingClientRect() : null;
    const btns = Array.from(d.querySelectorAll('button')).filter((b) => b.offsetWidth && b !== x).map((b) => ({ text: b.textContent.trim().replace(/\s+/g, ' '), cls: b.className, action: b.getAttribute('data-action') || '', bg: getComputedStyle(b).backgroundColor, fg: getComputedStyle(b).color }));
    return {
      title: h2 ? h2.textContent.trim() : '',
      console: document.body.classList.contains('mode-console'),
      bg: cs.backgroundColor,
      border: cs.borderTopWidth,
      borderColor: cs.borderTopColor,
      radius: cs.borderTopLeftRadius,
      shadow: cs.boxShadow,
      backdrop: getComputedStyle(d, '::backdrop').backgroundColor,
      w: Math.round(r.width),
      top: Math.round(r.top),
      bottom: Math.round(r.bottom),
      vh: innerHeight,
      h2: h2 ? { size: getComputedStyle(h2).fontSize, font: getComputedStyle(h2).fontFamily, b: Math.round(hb.bottom) } : null,
      x: xb ? { w: Math.round(xb.width), h: Math.round(xb.height), t: Math.round(xb.top) } : null,
      btns,
      cls: d.className
    };
  });
async function dialogsPart(check, S, size) {
  const part = `dialogs-${size}`;
  const SS = sameScreens();
  const d = SS.dialogSites();
  const calls = d.calls;
  const results = {};
  // fix-gate19a: a fresh row (screens18 DIALOGS, new in phase 19) has no base-tree counterpart and is not walked there
  const run = async (tree, measure, onBase) => {
    for (const ed of ['diy', 'managed']) {
      // P18_FLOWS_ONLY=<file#nth,...>: some rows only, for debugging (such a run fails its count line)
      const only = process.env.P18_FLOWS_ONLY ? process.env.P18_FLOWS_ONLY.split(',') : null;
      const rows = S18.DIALOGS.filter((r) => !r.served && !(onBase && r.fresh) && r.editions.indexOf(ed) >= 0 && (!only || only.indexOf(`${r.file}#${r.nth}`) >= 0));
      if (!rows.length) continue;
      await SS.onTree(S, tree, size, ed === 'managed' ? 'index.html' : 'diy.html', async (W) => {
        const c = W.ctx;
        await T.sample(W.fr, { role: ed === 'managed' ? 'staff' : 'admin' });
        Object.assign(c, await SS.sampleIds(W));
        const order = rows.filter((r) => r.early).concat([null], rows.filter((r) => !r.early));
        for (const r of order) {
          if (r === null) {
            const ag = await SS.agreementState(W, 'Rule 506(c)');
            Object.assign(c, await SS.sampleIds(W));
            c.raising = ag.offeringId;
            continue;
          }
          const key = `${r.file}#${r.nth} ${ed}`;
          let opener = '';
          try {
            await SS.SETUP[r.setup](W, c);
            for (const s of r.open) {
              if (s.route) await SS.route(W, SS.fillIds(s.route, c));
              else if (s.fill) await W.fr.fill(SS.fillIds(s.fill[0], c), s.fill[1]);
              else if (s.press) {
                opener = SS.fillIds(s.press, c);
                if (!(await SS.press(W, opener, { wait: 500 }))) throw new Error(`could not press ${opener}`);
              }
            }
            const open = await W.fr.waitForSelector('#dlg[open]', { timeout: 10000 }).then(() => true, () => false);
            if (!open) throw new Error(`the dialog did not open (${r.what})`);
            await W.fr.waitForTimeout(r.file === 'taxdocs-ui.js' ? 1500 : 500);
            await measure(W, key, r, opener);
          } catch (e) {
            results[key] = Object.assign(results[key] || {}, { error: String(e && e.message ? e.message : e).split('\n')[0].slice(0, 200) });
          }
          await SS.closeByX(W).catch(() => {});
        }
      });
    }
  };
  // the base tree: each row's width
  if (process.env.P18_BASE_COMMIT) {
    await run(await SS.base(), async (W, key, r, opener) => {
      const m = await dlgOf(W.fr);
      const esc = await escape(W, opener);
      results[key] = Object.assign(results[key] || {}, { baseW: m ? m.w : null, baseX: !!(m && m.x), baseEsc: esc });
    }, true);
  } else check(`${part}: P18_BASE_COMMIT is set (the base tree's widths)`, false);
  // this tree: the look, then Escape and the focus return
  let n = 0;
  await run(SS.here(S), async (W, key, r, opener) => {
    const tk = await tokens(W.fr, ['--color-panel', '--color-rule', '--color-bad', '--color-on-bad'], '#dlg');
    // the firm's panel radius as a length, and the spec's scrim colour, each resolved by the page itself
    Object.assign(
      tk,
      await W.fr.evaluate(() => {
        const p = document.createElement('i');
        p.style.cssText = 'position:absolute;border-radius:var(--radius-panel);background:color-mix(in oklab, var(--color-night) 55%, transparent)';
        (document.getElementById('dlg') || document.body).appendChild(p);
        const cs = getComputedStyle(p);
        const o = { '--radius-panel': cs.borderTopLeftRadius, scrim: cs.backgroundColor };
        p.remove();
        return o;
      })
    );
    // Phase 19 re-base (orchestrator, after 19-19): the dialog title's face is the theme's display face (19-09 made it the
    // firm's chosen face; the sample's is Bona Nova), measured inside the dialog as re-base 1 does for the step numbers
    tk.face = await displayFace(W.fr, '#dlg');
    const m = await dlgOf(W.fr);
    const safe = key.replace(/[^\w]+/g, '-');
    // scale: 'css' (wave esign7-focus): a screenshot at the device's scale on the emulated phone makes Playwright change the
    // device metrics while it is taken; done with a text field focused in an open dialog (Help, Subscription agreement), it
    // left Chromium skipping the dialog's own focus restore on a later dialog (esign.js#7 on the phone, full runs only). The
    // base tree's pass takes no screenshot, so only this tree was affected: a harness artifact, not the portal's behaviour.
    if (n < 6 || DESTRUCTIVE.some((re) => re.test((m && m.title) || ''))) await W.A.page.screenshot({ path: path.join(OUT(), `dlg-${size}-${safe}.png`), scale: 'css' }).catch(() => {});
    if (process.env.LOOK18_DOM && n < 8) await saveDom(W.fr, `dlg-${safe}`, size === 'phone' ? 390 : 1280);
    const radius = m && m.console ? '22px' : tk['--radius-panel'];
    const destructive = !!m && DESTRUCTIVE.some((re) => re.test(m.title));
    const confirm = destructive ? m.btns.find((b) => CONFIRM_WORDS.test(b.text)) : null;
    const escOk = await escape(W, opener);
    results[key] = Object.assign(results[key] || {}, { m, tk, radius, destructive, confirm, esc: escOk });
    n++;
  });
  // judge every row x edition
  const want = S18.DIALOGS.filter((r) => !r.served).flatMap((r) => r.editions.map((ed) => ({ key: `${r.file}#${r.nth} ${ed}`, r })));
  JUDGE(check, part, want, results, calls);
}
/** Escape on the open dialog: is it closed, and where is focus (compared with the base tree's: unchanged behaviour)? */
async function escape(W, opener) {
  const sel = opener && !/:visible/.test(opener) ? opener : '';
  // the opener element as it is while the dialog is open (to tell a page re-drawn meanwhile from a lost focus)
  const before = await W.fr.evaluate((sel) => {
    const el = sel ? document.querySelector(sel) : null;
    if (el) el.__p18opener = 1;
    const a = document.activeElement;
    const r = el ? el.getBoundingClientRect() : null;
    return { atOpen: a ? `${a.tagName}${a.getAttribute('data-action') ? `[${a.getAttribute('data-action')}]` : ''}` : '', y: Math.round(scrollY), opener: r ? [Math.round(r.top), Math.round(r.bottom), innerHeight] : null };
  }, sel);
  await W.A.page.keyboard.press('Escape');
  await W.fr.waitForTimeout(300);
  return W.fr.evaluate(({ sel, B }) => {
    const d = document.getElementById('dlg');
    let ret = false;
    try {
      const want = sel ? document.querySelector(sel) : null;
      ret = !!want && document.activeElement === want;
    } catch (e) {
      ret = false;
    }
    const a = document.activeElement;
    let same = null;
    try {
      const el = sel ? document.querySelector(sel) : null;
      same = el ? el.__p18opener === 1 : null;
    } catch (e) {
      same = null;
    }
    return { closed: !d.open, ret, openerKept: same, before: B, active: a ? `${a.tagName}${a.getAttribute('data-action') ? `[${a.getAttribute('data-action')}]` : ''}${a.id ? '#' + a.id : ''}` : '' };
  }, { sel, B: before });
}
function JUDGE(check, part, want, results, calls) {
  let measured = 0;
  for (const { key, r } of want) {
    const x = results[key] || {};
    if (!x.m) {
      check(`${part} ${key} (${r.what}): opened and measured`, false, x.error || 'not opened');
      continue;
    }
    measured++;
    const m = x.m;
    const look = m.bg === x.tk['--color-panel'] && m.border === '1px' && m.borderColor === x.tk['--color-rule'] && m.radius === x.radius && m.shadow && m.shadow !== 'none' && m.backdrop === x.tk.scrim;
    check(`${part} ${key} "${m.title}": panel at elevation 2 (--color-panel, 1px --color-rule, radius ${x.radius}, shadow, navy scrim 55%)`, look, { bg: m.bg, border: m.border, borderColor: m.borderColor, radius: m.radius, shadow: m.shadow && m.shadow.slice(0, 60), backdrop: m.backdrop, tk: x.tk });
    // a dialog with no close X on the base tree has none here either (adding one is markup, not this plan's CSS): its
    // title is still measured and the row is named
    if (!m.x && x.baseX === false) console.log(`NOTE ${part} ${key} "${m.title}": no close X on the base tree either (closes by its own buttons, Escape and back)`);
    // owner, 2026-12-08 ("just keep it that way"): on a phone the message and room viewer dialogs (14-11's wrap rule, whole
    // words) put the 44x44 close X on its own row directly under the title; every other dialog keeps it on the title's row
    check(`${part} ${key}: title 24px in the theme's display face${m.x || x.baseX !== false ? ' with the 44x44 close X on its row (message and room dialogs on a phone: directly under the title)' : ''}`, !!m.h2 && m.h2.size === '24px' && !!x.tk.face && m.h2.font === x.tk.face && (m.x ? m.x.w === 44 && m.x.h === 44 && (m.x.t < m.h2.b || (/\bphone\b/.test(part) && /\b(msg-dlg|dr-dlg)\b/.test(m.cls || '') && m.x.t >= m.h2.b - 2 && m.x.t <= m.h2.b + 48)) : x.baseX === false), { h2: m.h2, face: x.tk.face, cls: m.cls, x: m.x, baseX: x.baseX });
    if (r.fresh) {
      // fix-gate19a: a fresh row's width is this tree's width of the row it is drawn like (fresh.widthLike, same edition)
      const like = results[`${r.fresh.widthLike} ${key.split(' ').pop()}`];
      const lw = like && like.m ? like.m.w : null;
      check(`${part} ${key}: width ${m.w}px equals this tree's ${r.fresh.widthLike} (${lw}) within 1px (new in ${r.fresh.since}, no base-tree counterpart); the dialog inside the viewport`, lw !== null && near(m.w, lw, 1) && m.top >= 0 && m.bottom <= m.vh + 1, { w: m.w, like: lw, top: m.top, bottom: m.bottom, vh: m.vh });
    } else check(`${part} ${key}: width ${m.w}px equals the base tree's (${x.baseW}) within 1px; the dialog inside the viewport`, x.baseW !== undefined && x.baseW !== null && near(m.w, x.baseW, 1) && m.top >= 0 && m.bottom <= m.vh + 1, { w: m.w, base: x.baseW, top: m.top, bottom: m.bottom, vh: m.vh });
    if (x.destructive) check(`${part} ${key} "${m.title}": the confirm button "${x.confirm ? x.confirm.text : '(none found)'}" filled --color-bad with --color-on-bad text`, !!x.confirm && x.confirm.bg === x.tk['--color-bad'] && x.confirm.fg === x.tk['--color-on-bad'], { confirm: x.confirm, btns: m.btns, tk: x.tk });
    // focus after Escape: on the opener, or where the base tree puts it for the same row (unchanged behaviour: a dialog
    // opened from another dialog returns focus to the page control that opened the first)
    const same = !!x.baseEsc && x.baseEsc.active === x.esc.active;
    check(`${part} ${key}: Escape closes it and focus returns ${x.esc && x.esc.ret ? 'to its opener' : `where the base tree returns it (${x.esc && x.esc.active})`}`, !!x.esc && x.esc.closed && (x.esc.ret || same), { esc: x.esc, base: x.baseEsc });
  }
  // a served row (opened only with a server) is not measured here: it counts when its server-backed check part is
  // named as SAME SCREENS requires (same-screens.js servedRowCheck), else it fails
  const SS = sameScreens();
  const served = S18.DIALOGS.filter((r) => r.served);
  const servedBad = served.filter((r) => !SS.servedRowCheck(r).ok);
  served.forEach((r) => {
    const v = SS.servedRowCheck(r);
    check(`${part} ${r.file}#${r.nth} (${r.what}): served only, not measured here; ${r.served.check} part ${r.served.part} opens it${v.ok ? '' : `: ${v.why}`}`, v.ok);
  });
  const sites = new Set(want.filter((x) => results[x.key] && results[x.key].m).map((x) => x.r.file + '#' + x.r.nth)).size + served.length - servedBad.length;
  check(`${part} every U.dialog call site measured: ${sites} of ${calls}${served.length ? ` (${served.length - servedBad.length} served only, named by their server-backed check)` : ''}`, S18.DIALOGS.length === calls && measured === want.length && !servedBad.length, { calls, rows: S18.DIALOGS.length, measured, want: want.length, servedBad: servedBad.map((r) => r.file + '#' + r.nth) });
}

/* ---------- toasts ---------- */
async function toastsPart(check, S) {
  const { A, fr } = await X.framedAt(S, 'desktop', { page: 'diy.html', freeze: DAY });
  try {
    await T.sample(fr, { role: 'admin' });
    await go(fr, 'console');
    const tk = await tokens(fr, ['--color-night', '--color-on-night']);
    await fr.evaluate(() => (document.getElementById('toasts') || {}).innerHTML = '');
    const t0 = Date.now();
    await fr.selectOption('#demo-role', 'investor');
    await fr.waitForSelector('#toasts .toast', { timeout: 5000 });
    await fr.waitForTimeout(400);
    const measure = () =>
      fr.evaluate(() => {
        const t = Array.from(document.querySelectorAll('#toasts .toast')).pop();
        const cs = getComputedStyle(t);
        const r = t.getBoundingClientRect();
        return { bg: cs.backgroundColor, fg: cs.color, size: cs.fontSize, radius: cs.borderTopLeftRadius, mid: (r.left + r.right) / 2, w: innerWidth, bottom: innerHeight - r.bottom, text: t.textContent };
      });
    const m = await measure();
    // re-base 4: the colours read on body when the toast is measured (old: on the console page, before the role switch)
    const tb = await tokens(fr, ['--color-night', '--color-on-night']);
    const toastOk = (m) => m.bg === tb['--color-night'] && m.fg === tb['--color-on-night'] && m.size === '14px' && m.radius === '10px' && near(m.mid, m.w / 2, 2) && m.bottom >= 0 && m.bottom <= 64;
    await shot(A, 'toast-1280');
    check('toast: --color-night background, --color-on-night 14px text, 10px radius, centred at the bottom', toastOk(m), { m, tb, before: tk });
    // re-base 4's negative case: the same toast on another background must still be refused
    await fr.evaluate(() => (Array.from(document.querySelectorAll('#toasts .toast')).pop().style.background = 'rgb(1, 2, 3)'));
    const neg = await measure();
    await fr.evaluate(() => (Array.from(document.querySelectorAll('#toasts .toast')).pop().style.background = ''));
    check(`toast: negative case: a background other than body's --color-night is refused (${neg.bg})`, !toastOk(neg), neg);
    const at = async (ms) => {
      const wait = t0 + ms - Date.now();
      if (wait > 0) await fr.waitForTimeout(wait);
      return fr.evaluate(() => Array.from(document.querySelectorAll('#toasts .toast')).filter((t) => !t.classList.contains('out')).length);
    };
    const n35 = await at(3500);
    const n44 = await fr.waitForTimeout(Math.max(0, t0 + 4400 - Date.now())).then(() => fr.evaluate(() => document.querySelectorAll('#toasts .toast').length));
    check(`toast timing as today: present at 3.5s (${n35}), gone by 4.4s (${n44})`, n35 >= 1 && n44 === 0, { n35, n44 });
  } finally {
    await A.context.close().catch(() => {});
  }
}

X.notePhone();
L.runParts(
  {
    'invitation-desktop': ({ check, S }) => invitationAt(S, 'desktop', check),
    'invitation-phone': ({ check, S }) => invitationAt(S, 'phone', check),
    signup: async ({ check, S }) => {
      await signupAt(S, 'desktop', check);
      await signupAt(S, 'phone', check);
    },
    'dialogs-desktop': ({ check, S }) => dialogsPart(check, S, 'desktop'),
    'dialogs-phone': ({ check, S }) => dialogsPart(check, S, 'phone'),
    toasts: ({ check, S }) => toastsPart(check, S)
  },
  { name: 'FLOWS LOOK', unit: 'parts', flag: '--only', browser: true }
);
