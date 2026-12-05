// gate: browser
// last "REPORTS LOOK: PASS (parts run: 2)"
// Plan 18-05 (UI-01, UI-10, UI-11; D-03, D-15; 18-UI-SPEC §7.2, §7.5, §7.6, §11 row Reports): the report builder
// (console-reports, tab Investor reports, reports-ui.js) in the regal look, measured in the portal itself, in the sandboxed
// frame that refuses every connection (lib18.framedAt), Kestrel Bay admin on diy.html, clock 2027-01-20. Chromium with the
// iPhone 13 profile stands in for WebKit on the phone (the NOTE line says so).
// On this tree: the error line of New report (Chosen offerings with none chosen, then Create), two reports created from the
// first starter of the first type, the list of saved reports, then the first one opened in the editor with its preview. On
// the base tree (P18_BASE, else P18_BASE_COMMIT): one report created the same way, for the paper preview's computed values.
// Parts (each at its size; both carry the common assertions):
//   desktop  1280x800: the form (the editor's panel holding the sections) and the preview (.rb-pv) are each a complete
//            panel (lib18.panelOk; 1px --color-rule on four sides, --radius-panel) and neither sits inside another panel,
//            nor holds one; the paper preview's .rb-doc and .rb-cover compute the base tree's background and ink; option
//            checkboxes and radios take accent-color navy (--color-night); labels 14px 600 --color-ink-2; the error line
//            in --color-bad; the saved reports on 1px dotted --color-rule-dot rules; actions per §7.5 (primary navy fill and
//            on-night text, 600; secondary clear with a 1px ink border; radius --radius-inner) and fields per §7.6 (1px
//            --color-edge, radius --radius-inner, white); every rb- rule of reports.css outside the paper preview takes its
//            colours from tokens (no literal colour, no literal fallback)
//   phone    the iPhone 13 profile (390x844, touch): the same, plus one column (the forms single-track, the form panel
//            above the preview panel); every button, link, select and option row in .rb 44px tall or more; every text
//            field 16px; the document's scrollWidth 390
// Screenshots (P6_SHOTS, and P6_OUT/look-reports): the list and the editor at each size, on this tree and the base tree.
//   P18_BASE_COMMIT=<commit> NODE_PATH=$(npm root -g) node look-reports.js [--only desktop,phone]
// The last line is "REPORTS LOOK: PASS (parts run: N)" or "REPORTS LOOK: FAIL (parts run: N) - <failed parts>".
const fs = require('fs');
const path = require('path');
const X = require('./lib18.js');

const L = X.L;
const T = X.T;
const CLOCK = '2027-01-20';
const OUT = () => {
  const d = path.join(L.OUT, 'look-reports');
  fs.mkdirSync(d, { recursive: true });
  return d;
};
const PANEL_SEL = '.panel, .cs-panel, .sec, .sheet, .rb-pv';
const FORM_SEL = '.rb-edit > .cs-panel:has(.rb-secs)';
const PREVIEW_SEL = '.rb-edit > .rb-pv';
// classes drawn only inside the on-screen paper preview (#rb-preview .rb-doc) or on a PDF page: these rules keep the
// paper's own literal colours (18-UI-SPEC §11: "the on-screen paper preview keeps the paper tokens")
const PAPER = ['rb-doc', 'rb-cover', 'rb-cover-plain', 'rb-cover-photo', 'rb-head', 'rb-h1', 'rb-h2', 'rb-note', 'rb-break', 'rb-tiles', 'rb-tile', 'rb-tile-l', 'rb-tile-v', 'rb-tblwrap', 'rb-tbl', 'rb-nw', 'rb-chart', 'rb-svg', 'rb-legend', 'rb-key', 'rb-photo', 'doc-page'];
const LITERAL = /#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(|\boklch\(|\boklab\(|\b(white|black)\b/i;

L.describeShots([
  [/^desktop-list\.png$/, 'Report builder at 1280x800: the 506 line, New report and the two saved reports on dotted rules (this tree)'],
  [/^desktop-list-full\.png$/, 'The same list screen at 1280 wide, full length (this tree)'],
  [/^desktop-editor\.png$/, 'The first saved report opened in the editor at 1280x800: the form panel (this tree)'],
  [/^desktop-editor-full\.png$/, 'The editor at 1280 wide, full length: the form panel, Preview for, and the preview panel with the paper page (this tree)'],
  [/^phone-list\.png$/, 'Report builder on the phone (390x844): New report and the saved reports (this tree)'],
  [/^phone-list-full\.png$/, 'The list screen on the phone, full length (this tree)'],
  [/^phone-editor\.png$/, 'The editor on the phone (390x844): the top of the form panel (this tree)'],
  [/^phone-editor-full\.png$/, 'The editor on the phone, full length: form panel, Preview for, preview panel with the paper page (this tree)'],
  [/^base-desktop-editor-full\.png$/, 'The editor at 1280 wide, full length, on the start commit (before this plan)'],
  [/^base-phone-editor-full\.png$/, 'The editor on the phone, full length, on the start commit (before this plan)']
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
      return { name: 'base tree', dir: t.dir, origin: srv.origin, srv };
    })();
  return baseP;
}
const here = (S) => ({ name: 'this tree', dir: X.ROOT, origin: S.origin });

/* ---------- the walk ---------- */
async function openTab(S, size, tree) {
  const { A, fr } = await X.framedAt(S, size, { page: 'diy.html', root: tree.dir, origin: tree.origin, clock: CLOCK });
  await T.sample(fr, { role: 'admin' });
  await fr.evaluate(() => (location.hash = '#console-reports'));
  await fr.waitForSelector('[data-action=rep-tab][data-t=investor]', { timeout: 20000 });
  await T.press(fr, '[data-action=rep-tab][data-t=investor]');
  await fr.waitForSelector('.rb [data-action=rb-create]', { timeout: 20000 });
  await fr.waitForTimeout(300);
  return { A, fr };
}
/** New report: the first type, its first starter, a name, then Create; waits for the editor. */
async function create(fr, name) {
  const type = await fr.evaluate(() => (Array.from(document.querySelectorAll('#rb-type option')).find((o) => o.value) || {}).value || '');
  if (type) await fr.selectOption('#rb-type', type);
  await fr.waitForTimeout(150);
  const start = await fr.evaluate(() => (Array.from(document.querySelectorAll('#rb-start option')).find((o) => o.value) || {}).value || '');
  if (start) await fr.selectOption('#rb-start', start);
  await fr.fill('#rb-name', name);
  await T.press(fr, '[data-action=rb-create]');
  await fr.waitForSelector('.rb-edit', { timeout: 15000 });
}
async function settle(fr) {
  await fr.waitForFunction(() => {
    const p = document.querySelector('#rb-preview');
    return p && !p.querySelector('.rb-wait');
  }, null, { timeout: 20000 });
  await fr.waitForTimeout(300);
}
async function back(fr) {
  await T.press(fr, '[data-action=rb-back]');
  await fr.waitForTimeout(200);
  if (await fr.locator('[data-action=rb-leave]').count()) await T.press(fr, '[data-action=rb-leave]');
  await fr.waitForSelector('.rb-home', { timeout: 15000 });
  await fr.waitForTimeout(200);
}

/** The viewport, then the whole frame's length, as two screenshots. */
async function shots(A, fr, name) {
  await fr.evaluate(() => window.scrollTo(0, 0));
  await fr.waitForTimeout(150);
  await A.page.screenshot({ path: path.join(OUT(), `${name}.png`) });
  const vp = A.page.viewportSize();
  const h = await fr.evaluate(() => Math.max(document.documentElement.scrollHeight, document.body.scrollHeight));
  await A.page.setViewportSize({ width: vp.width, height: Math.min(Math.max(h, vp.height), 8000) });
  await fr.waitForTimeout(300);
  await A.page.screenshot({ path: path.join(OUT(), `${name}-full.png`) });
  await A.page.setViewportSize(vp);
  await fr.waitForTimeout(300);
}
async function saveDom(fr, name) {
  const dir = process.env.LOOK18_DOM;
  if (!dir) return;
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `reports-${name}.html`), await fr.content());
}

/* ---------- measures (run in the frame) ---------- */
/** Computed colours of tokens, read inside .rb (the console's token scope). */
const tokens = (fr, names) =>
  fr.evaluate((names) => {
    const host = document.querySelector('.rb') || document.body;
    const p = document.createElement('i');
    host.appendChild(p);
    const out = {};
    for (const n of names) {
      p.style.color = '';
      p.style.color = `var(${n})`;
      out[n] = getComputedStyle(p).color;
    }
    p.style.borderRadius = 'var(--radius-panel)';
    out.radiusPanel = getComputedStyle(p).borderTopLeftRadius;
    p.style.borderRadius = 'var(--radius-inner)';
    out.radiusInner = getComputedStyle(p).borderTopLeftRadius;
    p.remove();
    return out;
  }, names);

function measurePanels(arg) {
  const { sels, panelSel } = arg;
  const name = (el) => `${el.tagName.toLowerCase()}${typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : ''}`;
  const boxed = (s) => ['top', 'right', 'bottom', 'left'].every((k) => parseFloat(s.getPropertyValue(`border-${k}-width`)) > 0 && s.getPropertyValue(`border-${k}-style`) !== 'none');
  const out = {};
  for (const [key, sel] of Object.entries(sels)) {
    const el = document.querySelector(sel);
    if (!el) {
      out[key] = null;
      continue;
    }
    const s = getComputedStyle(el);
    const k4 = ['top', 'right', 'bottom', 'left'];
    const r = el.getBoundingClientRect();
    const outer = el.parentElement.closest(panelSel);
    // a panel inside: an element of a panel class drawing any edge or shadow, or a block drawing four edges and a shadow
    const inner = Array.from(el.querySelectorAll('*')).filter((d) => {
      if (!d.getClientRects().length) return false;
      const ds = getComputedStyle(d);
      const shadow = ds.boxShadow && ds.boxShadow !== 'none';
      if (d.matches(panelSel)) return shadow || k4.some((k) => parseFloat(ds.getPropertyValue(`border-${k}-width`)) > 0 && ds.getPropertyValue(`border-${k}-style`) !== 'none');
      return /^(DIV|SECTION|ARTICLE|ASIDE|UL|OL|LI|FIELDSET|FIGURE|FORM)$/.test(d.tagName) && boxed(ds) && shadow;
    });
    out[key] = {
      el: name(el),
      widths: k4.map((k) => s.getPropertyValue(`border-${k}-width`)),
      styles: k4.map((k) => s.getPropertyValue(`border-${k}-style`)),
      colors: k4.map((k) => s.getPropertyValue(`border-${k}-color`)),
      radius: s.borderTopLeftRadius,
      shadow: s.boxShadow,
      background: s.backgroundColor,
      outer: outer ? name(outer) : '',
      inner: inner.slice(0, 4).map(name),
      innerCount: inner.length,
      rect: { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width }
    };
  }
  return out;
}

function measureLook() {
  const vis = (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  const name = (el) => `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : ''}`;
  const rb = document.querySelector('.rb');
  const q = (sel) => (rb ? Array.from(rb.querySelectorAll(sel)).filter(vis) : []);
  const labels = q('.cs-field > span:first-child, .cs-field > legend').map((el) => {
    const s = getComputedStyle(el);
    return { el: `${name(el)} "${el.textContent.trim().slice(0, 24)}"`, size: s.fontSize, weight: s.fontWeight, color: s.color };
  });
  const choices = q('input[type=checkbox], input[type=radio]').map((el) => ({ el: name(el), accent: getComputedStyle(el).accentColor }));
  const btn = (el) => {
    const s = getComputedStyle(el);
    return { el: `${name(el)} "${el.textContent.trim().slice(0, 24)}"`, bg: s.backgroundColor, color: s.color, weight: s.fontWeight, radius: s.borderTopLeftRadius, bw: s.borderTopWidth, bc: s.borderTopColor, bs: s.borderTopStyle };
  };
  const primary = q('.cs-btn.cs-btn-primary').map(btn);
  const secondary = q('.cs-btn:not(.cs-btn-primary)').map(btn);
  const fields = q('input[type=text], input:not([type]), input[type=email], input[type=number], input[type=date], input[type=tel], input[type=search], select, textarea').map((el) => {
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return { el: name(el), size: s.fontSize, h: Math.round(r.height * 10) / 10, bw: s.borderTopWidth, bc: s.borderTopColor, radius: s.borderTopLeftRadius, bg: s.backgroundColor };
  });
  return { labels, choices, primary, secondary, fields };
}

/** The phone's sizes: targets, text fields, columns, width. */
function measurePhone(arg) {
  const vis = (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden' && parseFloat(getComputedStyle(el).opacity) > 0;
  const name = (el) => `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : ''}`;
  const rb = document.querySelector('.rb');
  const q = (sel) => (rb ? Array.from(rb.querySelectorAll(sel)).filter(vis) : []);
  const targets = q('button, a[href], select, .rb-opt, .rb-switch, input[type=color]').map((el) => {
    const r = el.getBoundingClientRect();
    return { el: `${name(el)} "${(el.textContent || '').trim().slice(0, 24)}"`, h: Math.round(r.height * 10) / 10 };
  });
  const texts = q('input[type=text], input:not([type]), input[type=email], input[type=number], input[type=date], input[type=tel], input[type=search], select, textarea, [contenteditable=true]').map((el) => ({ el: name(el), size: getComputedStyle(el).fontSize }));
  const forms = q('.rb-form').map((el) => ({ el: name(el), cols: getComputedStyle(el).gridTemplateColumns.trim().split(/\s+/).length }));
  const f = document.querySelector(arg.form);
  const p = document.querySelector(arg.preview);
  const rf = f ? f.getBoundingClientRect() : null;
  const rp = p ? p.getBoundingClientRect() : null;
  return {
    targets,
    texts,
    forms,
    stacked: !!(rf && rp) && rp.top >= rf.bottom - 0.5 && Math.abs(rp.left - rf.left) < 1,
    rects: { form: rf && { left: rf.left, right: rf.right, top: rf.top, bottom: rf.bottom }, preview: rp && { left: rp.left, right: rp.right, top: rp.top, bottom: rp.bottom } },
    sw: document.documentElement.scrollWidth,
    cw: document.documentElement.clientWidth
  };
}

const paperOf = (fr) =>
  fr.evaluate(() => {
    const one = (sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const s = getComputedStyle(el);
      return { background: s.backgroundColor, color: s.color };
    };
    return { doc: one('#rb-preview .rb-doc'), cover: one('#rb-preview .rb-cover') };
  });

/* ---------- reports.css: rb- rules outside the paper preview take their colours from tokens ---------- */
function cssRules(css) {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const out = [];
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(text))) {
    const sel = m[1].replace(/^[\s\S]*\{/, '').trim();
    if (!sel || /^@/.test(sel)) continue;
    out.push({ sel: sel.replace(/\s+/g, ' '), decls: m[2].trim() });
  }
  return out;
}
const isPaper = (sel) => PAPER.some((c) => new RegExp(`\\.${c}(?![a-z0-9-])`).test(sel));
function literalRules(css) {
  return cssRules(css)
    .filter((r) => /\.rb/.test(r.sel))
    .filter((r) => !r.sel.split(',').every((s) => isPaper(s.trim())))
    .filter((r) => LITERAL.test(r.decls))
    .map((r) => `${r.sel} { ${(r.decls.match(new RegExp(`[^;]*(${LITERAL.source})[^;]*`, 'i')) || [''])[0].trim()} }`);
}

/* ---------- the part ---------- */
async function part(check, S, size) {
  const tag = size;
  // the base tree: one report created, its paper preview's computed values
  const B = await base();
  let was = null;
  {
    const { A, fr } = await openTab(S, size, B);
    try {
      await create(fr, 'Quarterly letter');
      await settle(fr);
      was = await paperOf(fr);
      await fr.evaluate(() => window.scrollTo(0, 0));
      const vp = A.page.viewportSize();
      const h = await fr.evaluate(() => document.documentElement.scrollHeight);
      await A.page.setViewportSize({ width: vp.width, height: Math.min(Math.max(h, vp.height), 8000) });
      await fr.waitForTimeout(300);
      await A.page.screenshot({ path: path.join(OUT(), `base-${size}-editor-full.png`) });
    } finally {
      await A.context.close();
    }
  }
  check(`${tag}: the base tree's builder drew its paper preview (.rb-doc)`, !!(was && was.doc), was);

  const { A, fr } = await openTab(S, size, here(S));
  try {
    const want = await tokens(fr, ['--color-rule', '--color-rule-dot', '--color-ink', '--color-ink-2', '--color-bad', '--color-night', '--color-on-night', '--color-edge', '--color-panel']);
    // the error line: Chosen offerings with none chosen, then Create
    await T.press(fr, 'input[name=rb-scope][value=some]');
    await fr.waitForTimeout(200);
    await T.press(fr, '[data-action=rb-create]');
    await fr.waitForSelector('.rb .rb-msg', { timeout: 10000 });
    const msg = await fr.evaluate(() => {
      const el = document.querySelector('.rb .rb-msg');
      return { text: el.textContent.trim(), color: getComputedStyle(el).color };
    });
    check(`${tag}: the error line ("${msg.text}") is drawn in --color-bad (${want['--color-bad']})`, msg.color === want['--color-bad'], msg);
    const listChoices = (await fr.evaluate(measureLook)).choices;
    await T.press(fr, 'input[name=rb-scope][value=firm]');
    await fr.waitForTimeout(200);
    // two saved reports, then the list
    await create(fr, 'Quarterly letter');
    await back(fr);
    await create(fr, 'Annual letter');
    await back(fr);
    await shots(A, fr, `${size}-list`);
    await saveDom(fr, `${size}-list`);
    const list = await fr.evaluate(() =>
      Array.from(document.querySelectorAll('.rb-list > .rb-item')).map((el) => {
        const s = getComputedStyle(el);
        return { top: `${s.borderTopWidth} ${s.borderTopStyle}`, color: s.borderTopColor, bottom: `${s.borderBottomWidth} ${s.borderBottomStyle}` };
      })
    );
    const noEdge = (e) => /^0px /.test(e) || / none$/.test(e);
    check(
      `${tag}: the saved reports (${list.length}) sit on 1px dotted --color-rule-dot rules (${want['--color-rule-dot']}), none above the first or under the last`,
      list.length >= 2 && noEdge(list[0].top) && list.slice(1).every((x) => x.top === '1px dotted' && x.color === want['--color-rule-dot']) && list.every((x) => noEdge(x.bottom)),
      list
    );
    const listLook = await fr.evaluate(measureLook);
    const listPhone = size === 'phone' ? await fr.evaluate(measurePhone, { form: FORM_SEL, preview: PREVIEW_SEL }) : null;
    // the first saved report opened in the editor
    await T.press(fr, '.rb-item [data-action=rb-open]');
    await fr.waitForSelector('.rb-edit', { timeout: 15000 });
    await settle(fr);
    await shots(A, fr, `${size}-editor`);
    await saveDom(fr, `${size}-editor`);
    const P = await fr.evaluate(measurePanels, { sels: { form: FORM_SEL, preview: PREVIEW_SEL }, panelSel: PANEL_SEL });
    for (const [key, label] of [['form', 'the form (the editor panel holding the sections)'], ['preview', 'the preview (.rb-pv)']]) {
      const p = P[key];
      const ok = await X.panelOk(fr, key === 'form' ? FORM_SEL : PREVIEW_SEL);
      const edge = !!p && p.widths.every((w) => w === '1px') && p.styles.every((x) => x === 'solid') && p.colors.every((c) => c === want['--color-rule']) && p.radius === want.radiusPanel && p.background === want['--color-panel'];
      check(`${tag}: ${label} is one complete panel (lib18.panelOk; 1px --color-rule on four sides, --radius-panel ${want.radiusPanel}, the panel surface)`, !!p && ok.ok && edge, { panelOk: ok, measured: p });
      check(`${tag}: ${label} sits inside no other panel and holds none`, !!p && !p.outer && p.innerCount === 0, p && { outer: p.outer, inner: p.inner, innerCount: p.innerCount });
    }
    const now = await paperOf(fr);
    check(`${tag}: the paper preview (.rb-doc) computes the base tree's background and ink`, !!(now.doc && was && was.doc) && now.doc.background === was.doc.background && now.doc.color === was.doc.color, { base: was && was.doc, now: now.doc });
    check(`${tag}: the paper's cover (.rb-cover) computes the base tree's background and ink`, JSON.stringify(now.cover) === JSON.stringify(was && was.cover), { base: was && was.cover, now: now.cover });
    const look = await fr.evaluate(measureLook);
    const choices = listChoices.concat(look.choices);
    check(`${tag}: option checkboxes and radios (${choices.length}) take accent-color navy (--color-night ${want['--color-night']})`, choices.length >= 3 && choices.every((c) => c.accent === want['--color-night']), choices.filter((c) => c.accent !== want['--color-night']).slice(0, 4));
    const labels = listLook.labels.concat(look.labels);
    const badL = labels.filter((l) => !(l.size === '14px' && l.weight === '600' && l.color === want['--color-ink-2']));
    check(`${tag}: field labels (${labels.length}) are 14px 600 --color-ink-2`, labels.length >= 4 && badL.length === 0, badL.slice(0, 4));
    const prim = listLook.primary.concat(look.primary);
    const sec = listLook.secondary.concat(look.secondary);
    const badP = prim.filter((b) => !(b.bg === want['--color-night'] && b.color === want['--color-on-night'] && b.weight === '600' && b.radius === want.radiusInner));
    const badS = sec.filter((b) => !(b.bg === 'rgba(0, 0, 0, 0)' && b.bw === '1px' && b.bs === 'solid' && b.bc === want['--color-ink'] && b.color === want['--color-ink'] && b.radius === want.radiusInner));
    check(`${tag}: primary actions (${prim.length}) per §7.5: navy fill, on-night text, 600, radius --radius-inner`, prim.length >= 2 && badP.length === 0, badP.slice(0, 3));
    check(`${tag}: secondary actions (${sec.length}) per §7.5: clear, 1px ink border, ink text, radius --radius-inner`, sec.length >= 2 && badS.length === 0, badS.slice(0, 3));
    const fields = listLook.fields.concat(look.fields);
    const badF = fields.filter((f) => !(f.bw === '1px' && f.bc === want['--color-edge'] && f.radius === want.radiusInner && f.bg === want['--color-panel'] && f.h >= (size === 'phone' ? 44 : 40) - 0.5));
    check(`${tag}: fields (${fields.length}) per §7.6: 1px --color-edge, radius --radius-inner, white, ${size === 'phone' ? 44 : 40}px or taller`, fields.length >= 3 && badF.length === 0, badF.slice(0, 4));
    const lit = literalRules(fs.readFileSync(path.join(X.ROOT, 'assets/css/reports.css'), 'utf8'));
    check(`${tag}: every rb- rule of reports.css outside the paper preview takes its colours from tokens (no literal colour or literal fallback)`, lit.length === 0, lit);
    if (size === 'phone') {
      const ed = await fr.evaluate(measurePhone, { form: FORM_SEL, preview: PREVIEW_SEL });
      const targets = listPhone.targets.concat(ed.targets);
      const small = targets.filter((t) => t.h < 44 - 0.05);
      check(`phone: every button, link, select and option row in .rb (${targets.length}, list and editor) is 44px tall or more`, targets.length >= 10 && small.length === 0, small.slice(0, 6));
      const texts = listPhone.texts.concat(ed.texts);
      const notSixteen = texts.filter((t) => t.size !== '16px');
      check(`phone: every text field in .rb (${texts.length}) is 16px`, texts.length >= 3 && notSixteen.length === 0, notSixteen.slice(0, 6));
      const forms = listPhone.forms.concat(ed.forms);
      check(`phone: one column: every .rb-form (${forms.length}) has one track, and the form panel sits above the preview panel`, forms.length >= 2 && forms.every((f) => f.cols === 1) && ed.stacked, { forms, rects: ed.rects });
      check('phone: the document is 390px wide (scrollWidth 390) on the list and in the editor', listPhone.sw === 390 && ed.sw === 390 && ed.cw === 390, { list: listPhone.sw, editor: ed.sw, client: ed.cw });
    }
    check(`${tag}: no script error`, A.errors.length === 0, A.errors.slice(0, 3));
    check(`${tag}: zero requests left the origin`, A.p10.outside.length === 0 && A.net.external.length === 0, A.p10.outside.concat(A.net.external).slice(0, 4));
  } finally {
    await A.context.close();
  }
}

const parts = {
  async desktop({ check, S }) {
    await part(check, S, 'desktop');
  },
  async phone({ check, S }) {
    await part(check, S, 'phone');
  }
};

process.on('exit', () => made.forEach((t) => X.removeTree(t)));
// the phone part's NOTE, printed on every run (a part kept from an earlier run on this tree replays its lines only)
X.notePhone();
L.runParts(parts, { name: 'REPORTS LOOK', unit: 'parts', flag: '--only', browser: true });
