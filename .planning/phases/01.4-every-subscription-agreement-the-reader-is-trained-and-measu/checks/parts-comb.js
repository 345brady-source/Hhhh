#!/usr/bin/env node
/*
 * Plan 01.4-19 (D-20): a date printed in parts and a row of letter boxes, from the editor to the finished PDF.
 *
 *   NODE_PATH=$(npm root -g) node parts-comb.js
 *
 * A made-up one-page agreement (invented words): a date printed in three blanks ("Signed this __ day of ____, 20__"),
 * a row of nine drawn letter boxes after a tax-number caption, and a signature line. The sample firm's sponsor uploads
 * it on an offering; the draft's fields are set as a reading with parts and comb gives them (a date field whose parts
 * are its three blanks, a text field with nine letter boxes, a signature field).
 *
 *   editor   the date field shows three part outlines and the letter-box field eight cell dividers; "Letter boxes" 0
 *            makes a plain text field and "Printed in parts" off removes the parts, each one undo step; moving the date
 *            field 20 pt moves its parts with it, resizing keeps them inside it; undo puts each change back
 *   signing  an invited investor reaches the agreement in onboarding: the date is one control (filled automatically),
 *            the letter boxes one input that takes nine characters (a tenth is refused), letter-spaced over the boxes;
 *            each is counted once by the guide; the investor signs and finishes
 *   pdf      the finished PDF read back: each of the nine digits lies inside its own box, and the day, month and year of
 *            the signing date each inside its own blank; a field without parts or comb is printed as before
 *
 * One PASS or FAIL line per check, then "PARTS COMB: PASS" or "PARTS COMB: FAIL - (stages)". Without Chromium (or the
 * check browser's libraries): "NOT RUN: (what)" and exit 2.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..', '..', '..');
const OUT = process.env.PARTS_OUT || path.join(os.tmpdir(), 'parts-comb');
fs.mkdirSync(OUT, { recursive: true });
process.env.SIGN_OUT = process.env.SIGN_OUT || path.join(OUT, 'phase4');
const notRun = (what) => (console.log('NOT RUN: ' + what), process.exit(2));
try {
  require.resolve('playwright');
} catch (e) {
  try {
    process.env.NODE_PATH = [execFileSync('npm', ['root', '-g'], { encoding: 'utf8' }).trim(), process.env.NODE_PATH].filter(Boolean).join(path.delimiter);
    require('module').Module._initPaths();
    require.resolve('playwright');
  } catch (e2) {
    notRun('Playwright (Chromium) is not installed');
  }
}
const HARNESS = path.join(ROOT, '.planning/phases/01-accurate-field-placement/checks/harness.js');
const LIB = path.join(ROOT, '.planning/phases/04-signing-inside-onboarding/checks/lib.js');
[HARNESS, LIB].forEach((f) => fs.existsSync(f) || notRun('a check library is missing (' + f + ')'));
const H = require(HARNESS);
const F = require(LIB);

const stages = { editor: [], signing: [], pdf: [] };
const check = (stage, name, ok, info) => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${stage}: ${name}${!ok && info !== undefined ? ' :: ' + (typeof info === 'string' ? info : JSON.stringify(info)).slice(0, 900) : ''}`);
  if (!ok) stages[stage].push(name);
  return ok;
};

/* ---------- The made-up agreement (PDF points from the page's top-left) ---------- */
const PW = 612;
const PH = 792;
const DAY = { x0: 130, x1: 160 };
const MONTH = { x0: 200, x1: 290 };
const YY = { x0: 312, x1: 330 };
const DATE_LINE = 182;
const CELL = 18;
const COMB = { x: 150, top: 228, n: 9 };
const SIG = { x0: 130, x1: 330, y: 322 };
const SPEC = {
  size: [PW, PH],
  pages: 1,
  ops: [
    ['text', 1, 72, 90, 14, 'HB', 'EXECUTION PAGE'],
    ['text', 1, 72, 130, 11, 'T', 'The undersigned member signs this form as of the date written below.'],
    ['text', 1, 72, 180, 11, 'T', 'Signed this'],
    ['line', 1, DAY.x0, DAY.x1, DATE_LINE, 0.75],
    ['text', 1, 164, 180, 11, 'T', 'day of'],
    ['line', 1, MONTH.x0, MONTH.x1, DATE_LINE, 0.75],
    ['text', 1, 293, 180, 11, 'T', ', 20'],
    ['line', 1, YY.x0, YY.x1, DATE_LINE, 0.75],
    ['text', 1, 72, 241, 10, 'T', 'Tax number']
  ]
    .concat(Array.from({ length: COMB.n }, (_, i) => ['rect', 1, COMB.x + i * CELL, COMB.top, CELL, CELL, 0.75]))
    .concat([
      ['text', 1, 72, 320, 11, 'T', 'Signature:'],
      ['line', 1, SIG.x0, SIG.x1, SIG.y, 0.75]
    ])
};
const PART_BOXES = [
  { x: DAY.x0, y: DATE_LINE - 14, w: DAY.x1 - DAY.x0, h: 14, role: 'day' },
  { x: MONTH.x0, y: DATE_LINE - 14, w: MONTH.x1 - MONTH.x0, h: 14, role: 'month' },
  { x: YY.x0, y: DATE_LINE - 14, w: YY.x1 - YY.x0, h: 14, role: 'yy' }
];
const DATE_BOX = { x: DAY.x0, y: DATE_LINE - 14, w: YY.x1 - DAY.x0, h: 14 };
const COMB_BOX = { x: COMB.x, y: COMB.top, w: CELL * COMB.n, h: CELL };
const SIG_BOX = { x: SIG.x0, y: SIG.y - 22, w: SIG.x1 - SIG.x0, h: 22 };

const INV = { name: 'Morgan Blake', email: 'morgan.blake@example.org' };
const DIGITS = '123456789';

(async () => {
  let h;
  try {
    h = await H.start();
  } catch (e) {
    notRun('Chromium could not start: ' + String(e && e.message).split('\n')[0]);
  }
  try {
    /* ---- The sponsor: sample firm, an offering that is raising, the agreement uploaded ---- */
    const page = await h.context.newPage();
    page.on('pageerror', (e) => h.errors.push(String(e)));
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto(h.base + '/diy.html');
    await page.waitForSelector('[data-action=diy-sample][data-id=kestrel-bay]');
    await page.click('[data-action=diy-sample][data-id=kestrel-bay] >> nth=0');
    await page.waitForFunction(() => window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === 'kestrel-bay');
    const drawn = await H.drawPdf(page, SPEC);
    const made = await page.evaluate(
      async ({ arr, parts, dateBox, combBox, sigBox, n }) => {
        const NS = window.CVPortal;
        const ws = NS.state.ws;
        let o = ws.offerings.find((x) => x.status === 'Raising');
        if (!o) {
          o = ws.offerings[0];
          o.status = 'Raising';
        }
        o.structure = Object.assign({}, o.structure, { exemption: 'Rule 506(c)' });
        o.minimum = 50000;
        NS.integrations.ensure(ws).configured = true;
        await NS.ops.files.put('doc-ppm-parts', new Blob(['%PDF-1.4 test memorandum'], { type: 'application/pdf' }));
        ws.docs = ws.docs || [];
        ws.docs.push({ id: 'doc-ppm-parts', title: 'Private placement memorandum', fileName: 'PPM.pdf', type: 'application/pdf', size: 24, sha256: '', cat: 'Legal', offeringId: o.id, audience: 'fund', investors: [], date: NS.dates.today(), taxYear: '', publishedAt: new Date().toISOString(), publishedBy: 'test', offeringDoc: true, hidden: false });
        ws.esignTemplates = (ws.esignTemplates || []).filter((t) => t.offeringId !== o.id);
        const file = new File([new Uint8Array(arr)], 'Member_Form.pdf', { type: 'application/pdf' });
        const env = await NS.esign.agreementDraft(ws, o.id, { file, title: 'Member Form' });
        const inv = env.signers.find((s) => s.role === 'investor');
        const ps = env.pageSizes[0];
        const frac = (b) => ({ x: b.x / ps.w, y: b.y / ps.h, w: b.w / ps.w, h: b.h / ps.h });
        const base = (id, type, b, more) => Object.assign({ id, signerId: inv.id, type, page: 1, required: false, label: '', value: '' }, frac(b), more || {});
        const date = base('fd-parts-date', 'date', dateBox, { label: 'Date' });
        date.parts = parts.map((q) => ({ x: (q.x - dateBox.x) / dateBox.w, y: (q.y - dateBox.y) / dateBox.h, w: q.w / dateBox.w, h: q.h / dateBox.h, role: q.role }));
        env.fields = [base('fd-parts-sig', 'signature', sigBox, { label: 'Signature' }), date, base('fd-parts-comb', 'text', combBox, { label: 'Tax number', comb: n })];
        NS.app.save(true);
        return { envId: env.id, offId: o.id, todo: NS.esign.agreementTodo ? NS.esign.agreementTodo(env) : '' };
      },
      { arr: drawn.bytes, parts: PART_BOXES, dateBox: DATE_BOX, combBox: COMB_BOX, sigBox: SIG_BOX, n: COMB.n }
    );

    /* ---- editor ---- */
    await page.evaluate((id) => (location.hash = 'console-envelope-' + id), made.envId);
    await page.waitForSelector('.es-editor .es-fld[data-fid="fd-parts-comb"]', { timeout: 30000 });
    await page.waitForTimeout(400);
    const shape = () =>
      page.evaluate(() => {
        const one = (id) => {
          const el = document.querySelector(`.es-editor .es-fld[data-fid="${id}"]`);
          if (!el) return null;
          const r = el.getBoundingClientRect();
          const rect = (x) => {
            const b = x.getBoundingClientRect();
            return { x0: b.left, x1: b.right, y0: b.top, y1: b.bottom };
          };
          return { box: { x0: r.left, x1: r.right, y0: r.top, y1: r.bottom }, parts: Array.from(el.querySelectorAll('.fe-part')).map((p) => Object.assign(rect(p), { role: p.getAttribute('data-role') })), cells: Array.from(el.querySelectorAll('.fe-cell')).map(rect) };
        };
        const NS = window.CVPortal;
        const env = NS.state.ws.envelopes.find((e) => e.id === NS.state.param);
        const f = (id) => env.fields.find((x) => x.id === id) || null;
        const pg = document.querySelector('.es-editor .es-page[data-page="1"]').getBoundingClientRect();
        return { date: one('fd-parts-date'), comb: one('fd-parts-comb'), sig: one('fd-parts-sig'), fd: f('fd-parts-date'), fc: f('fd-parts-comb'), fs: f('fd-parts-sig'), scale: pg.width / env.pageSizes[0].w };
      });
    const inside = (a, b, slack) => a.x0 >= b.x0 - slack && a.x1 <= b.x1 + slack && a.y0 >= b.y0 - slack && a.y1 <= b.y1 + slack;
    let s0 = await shape();
    check('editor', 'the date field shows three part outlines, day, month and year, inside it', s0.date && s0.date.parts.length === 3 && s0.date.parts.map((p) => p.role).join() === 'day,month,yy' && s0.date.parts.every((p) => inside(p, s0.date.box, 1.5)), s0.date && s0.date.parts);
    check('editor', 'the letter-box field shows eight cell dividers, evenly spaced', s0.comb && s0.comb.cells.length === 8 && s0.comb.cells.every((c, i) => Math.abs(c.x0 - (s0.comb.box.x0 + ((i + 1) * (s0.comb.box.x1 - s0.comb.box.x0)) / 9)) <= 1.5), s0.comb && s0.comb.cells.length);
    check('editor', 'the signature field has neither parts nor dividers', s0.sig && !s0.sig.parts.length && !s0.sig.cells.length);
    // Each outline where the page prints its blank (within 2 pt at this zoom).
    const sc = s0.scale;
    const pgEl = await page.evaluate(() => {
      const r = document.querySelector('.es-editor .es-page[data-page="1"]').getBoundingClientRect();
      return { x: r.left, y: r.top };
    });
    const toPt = (r) => ({ x0: (r.x0 - pgEl.x) / sc, x1: (r.x1 - pgEl.x) / sc });
    check('editor', 'each part outline lies over its own printed blank', s0.date.parts.every((p, i) => Math.abs(toPt(p).x0 - PART_BOXES[i].x) <= 2 && Math.abs(toPt(p).x1 - (PART_BOXES[i].x + PART_BOXES[i].w)) <= 2), s0.date.parts.map(toPt));
    await page.screenshot({ path: path.join(OUT, '1-editor-parts-comb.png') });

    // "Letter boxes" 0, then undo: one step each way.
    await page.click('.es-editor .es-fld[data-fid="fd-parts-comb"]');
    await page.waitForSelector('#es-fcomb');
    await page.fill('#es-fcomb', '0');
    await page.dispatchEvent('#es-fcomb', 'change');
    await page.waitForTimeout(200);
    let s1 = await shape();
    check('editor', '"Letter boxes" 0 makes a plain text field (no comb, no dividers)', !('comb' in s1.fc) && s1.comb.cells.length === 0 && s1.fc.type === 'text', s1.fc);
    await page.click('[data-action="fe-undo"]');
    await page.waitForTimeout(200);
    s1 = await shape();
    check('editor', 'one undo puts the nine letter boxes back', s1.fc.comb === 9 && s1.comb.cells.length === 8, s1.fc);
    // Set to 6 through the panel: six boxes, five dividers.
    await page.click('.es-editor .es-fld[data-fid="fd-parts-comb"]');
    await page.waitForSelector('#es-fcomb');
    await page.fill('#es-fcomb', '6');
    await page.dispatchEvent('#es-fcomb', 'change');
    await page.waitForTimeout(200);
    s1 = await shape();
    check('editor', 'the sponsor sets the number of letter boxes (6: five dividers)', s1.fc.comb === 6 && s1.comb.cells.length === 5, s1.fc);
    await page.click('[data-action="fe-undo"]');
    await page.waitForTimeout(200);

    // "Printed in parts" off, then undo.
    await page.click('.es-editor .es-fld[data-fid="fd-parts-date"]');
    await page.waitForSelector('#es-fparts');
    check('editor', 'the date field offers "Printed in parts", ticked', await page.isChecked('#es-fparts'));
    await page.click('#es-fparts');
    await page.waitForTimeout(200);
    let s2 = await shape();
    check('editor', '"Printed in parts" off removes the parts', !('parts' in s2.fd) && s2.date.parts.length === 0, s2.fd);
    await page.click('[data-action="fe-undo"]');
    await page.waitForTimeout(200);
    s2 = await shape();
    check('editor', 'one undo puts the three parts back', Array.isArray(s2.fd.parts) && s2.fd.parts.length === 3 && s2.date.parts.length === 3, s2.fd);

    // Move the date field 20 pt to the right (no snapping), then resize it: the parts go with it.
    const before = await shape();
    const c = { x: (before.date.box.x0 + before.date.box.x1) / 2, y: (before.date.box.y0 + before.date.box.y1) / 2 };
    const dx = 20 * before.scale;
    await page.keyboard.down('Alt');
    await page.mouse.move(c.x, c.y);
    await page.mouse.down();
    for (let i = 1; i <= 8; i++) await page.mouse.move(c.x + (dx * i) / 8, c.y, { steps: 2 });
    await page.mouse.up();
    await page.keyboard.up('Alt');
    await page.waitForTimeout(300);
    const moved = await shape();
    const ptMoved = (moved.fd.x - before.fd.x) * 612;
    const shift = moved.date.parts.map((p, i) => p.x0 - before.date.parts[i].x0);
    check('editor', 'moving the date field 20 pt moves its parts with it', Math.abs(ptMoved - 20) <= 1.5 && shift.every((d) => Math.abs(d - (moved.date.box.x0 - before.date.box.x0)) <= 1) && JSON.stringify(moved.fd.parts) === JSON.stringify(before.fd.parts), { ptMoved, shift, box: moved.date.box.x0 - before.date.box.x0 });
    await page.click('[data-action="fe-undo"]');
    await page.waitForTimeout(200);
    const back = await shape();
    check('editor', 'undo puts the date field and its parts back where they were', Math.abs(back.fd.x - before.fd.x) < 1e-6 && back.date.parts.every((p, i) => Math.abs(p.x0 - before.date.parts[i].x0) <= 1));
    await page.click('.es-editor .es-fld[data-fid="fd-parts-date"]');
    for (let i = 0; i < 6; i++) await page.keyboard.press('Alt+ArrowRight');
    await page.waitForTimeout(300);
    const grown = await shape();
    const ratio = (s) => s.date.parts.map((p) => ((p.x0 - s.date.box.x0) / (s.date.box.x1 - s.date.box.x0)).toFixed(2)).join();
    check('editor', 'resizing the date field keeps its parts inside it, in proportion', grown.date.box.x1 - grown.date.box.x0 > back.date.box.x1 - back.date.box.x0 + 2 && grown.date.parts.every((p) => inside(p, grown.date.box, 1.5)) && ratio(grown) === ratio(back), { before: ratio(back), after: ratio(grown) });
    // The editor may keep several presses of the same key as one step: undo until the size is back (at most six steps).
    let restored = grown;
    for (let i = 0; i < 6 && Math.abs(restored.fd.w - before.fd.w) > 1e-6; i++) {
      await page.click('[data-action="fe-undo"]');
      await page.waitForTimeout(200);
      restored = await shape();
    }
    check('editor', 'undo puts the size back, the parts with it', Math.abs(restored.fd.w - before.fd.w) < 1e-6 && Math.abs(restored.fd.x - before.fd.x) < 1e-6 && restored.date.parts.every((q, i) => Math.abs(q.x0 - before.date.parts[i].x0) <= 1), { w: restored.fd.w, was: before.fd.w });

    // Save the agreement for onboarding.
    await page.click('[data-action="es-agreement-save"]');
    await page.waitForFunction(() => /^#console-offering-/.test(location.hash), null, { timeout: 15000 }).catch(() => {});
    const saved = await page.evaluate((id) => {
      const NS = window.CVPortal;
      const tpl = NS.esign.subscriptionTemplate(NS.state.ws, id);
      return tpl ? tpl.fields.map((f) => ({ type: f.type, parts: (f.parts || []).length, comb: f.comb || 0 })) : null;
    }, made.offId);
    check('editor', 'the saved agreement keeps the parts and the letter boxes', !!saved && saved.some((f) => f.type === 'date' && f.parts === 3) && saved.some((f) => f.type === 'text' && f.comb === 9), saved || (await page.evaluate(() => (document.querySelector('.es-todo') || {}).textContent || '')));

    /* ---- signing ---- */
    const inv = await F.createInvitation(page, { name: INV.name, email: INV.email, offeringId: made.offId, cents: 7500000 });
    const p = await h.context.newPage();
    p.on('pageerror', (e) => h.errors.push(String(e)));
    await p.goto(`${h.base}/diy.html?tenant=${inv.tenant}#invite-${inv.token}`);
    const walk = await F.walkToAgreement(p, { name: INV.name });
    check('signing', 'the investor reaches the agreement as a step of onboarding', walk.reached, walk.seen);
    await p.waitForTimeout(800);
    const sign = await p.evaluate(() => {
      const NS = window.CVPortal;
      const bar = document.querySelector('.sf-bar');
      const env = NS.esignKit.env(bar.getAttribute('data-id'));
      const s = NS.esignKit.signer(env, bar.getAttribute('data-sid'));
      const mine = NS.esignKit.fieldsOf(env, s);
      const comb = mine.find((f) => f.comb);
      const date = mine.find((f) => f.type === 'date');
      const input = comb && document.querySelector(`.es-doc-sign input[data-fid="${comb.id}"]`);
      const dateEls = date ? document.querySelectorAll('.es-doc-sign .es-f-auto').length : 0;
      return { envId: env.id, fields: mine.length, comb: comb ? { id: comb.id, n: comb.comb, max: input ? input.maxLength : -1, spacing: input ? parseFloat(input.style.letterSpacing || '0') : 0, inputs: document.querySelectorAll(`.es-doc-sign [data-fid="${comb.id}"]`).length } : null, date: date ? { parts: (date.parts || []).length, value: NS.esignKit.state(env, s.id).vals[date.id], els: dateEls } : null, controls: document.querySelectorAll('.es-doc-sign [data-fid]').length };
    });
    check('signing', 'the date in parts is one control, filled automatically with the signing date', sign.date && sign.date.parts === 3 && sign.date.els === 1 && /^\d{2}\/\d{2}\/\d{4}$/.test(sign.date.value || ''), sign.date);
    check('signing', 'the letter boxes are one input that takes nine characters, letter-spaced over the boxes', sign.comb && sign.comb.n === 9 && sign.comb.max === 9 && sign.comb.inputs === 1 && sign.comb.spacing > 1, sign.comb);
    check('signing', 'the investor has three fields: two controls to complete (signature, letter boxes) and the date', sign.fields === 3 && sign.controls === 2, sign);
    await p.click(`.es-doc-sign input[data-fid="${sign.comb.id}"]`);
    await p.keyboard.type(DIGITS + '0');
    const typed = await p.inputValue(`.es-doc-sign input[data-fid="${sign.comb.id}"]`);
    check('signing', 'a tenth character is refused: the value is the nine digits', typed === DIGITS, typed);
    await p.click('.es-doc-sign .es-f-sig');
    await p.waitForTimeout(250);
    if (await p.evaluate(() => document.getElementById('dlg').open)) {
      await p.click('[data-action="es-adopt"]');
      await p.waitForFunction(() => !document.getElementById('dlg').open);
    }
    await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(OUT, '2-signing-step.png') });
    await p.click('.es-finish');
    const finished = await p
      .waitForFunction((id) => {
        const NS = window.CVPortal;
        const e = NS.esignKit.env(id);
        return e && e.signers.some((s) => s.investorId && s.status === 'signed');
      }, sign.envId, { timeout: 30000 })
      .then(() => true, () => false);
    check('signing', 'the investor finishes signing', finished, await p.evaluate(() => Array.from(document.querySelectorAll('#toasts .toast, .field-error')).map((n) => n.textContent)));

    /* ---- pdf ---- */
    const got = await p.evaluate(async (id) => {
      const NS = window.CVPortal;
      const env = NS.esignKit.env(id);
      const s = env.signers.find((x) => x.investorId);
      const date = env.fields.find((f) => f.signerId === s.id && f.type === 'date');
      const blob = await NS.ops.files.get(env.workDocId);
      if (!blob) return { error: 'no work copy' };
      const lib = await NS.pdfLib();
      const doc = await lib.getDocument({ data: new Uint8Array(await blob.arrayBuffer()), isEvalSupported: false }).promise;
      const pg = await doc.getPage(1);
      const vp = pg.getViewport({ scale: 1 });
      const tc = await pg.getTextContent();
      const items = tc.items.filter((it) => it.str && it.str.trim()).map((it) => ({ s: it.str, x0: it.transform[4], x1: it.transform[4] + it.width, base: vp.height - it.transform[5], size: Math.hypot(it.transform[2], it.transform[3]) }));
      doc.destroy();
      return { items, date: date && date.value, comb: (env.fields.find((f) => f.signerId === s.id && f.comb) || {}).value };
    }, sign.envId);
    if (got.error) check('pdf', 'the finished PDF can be read back', false, got.error);
    else {
      const cells = Array.from({ length: COMB.n }, (_, i) => ({ x0: COMB.x + i * CELL, x1: COMB.x + (i + 1) * CELL, y0: COMB.top, y1: COMB.top + CELL }));
      const inCell = (it, c) => it.x0 >= c.x0 - 0.5 && it.x1 <= c.x1 + 0.5 && it.base > c.y0 && it.base - it.size * 0.75 >= c.y0 - 1 && it.base <= c.y1 + 0.5;
      const digitAt = cells.map((c, i) => got.items.filter((it) => it.s.trim() === DIGITS[i] && inCell(it, c)).length === 1);
      check('pdf', 'each of the nine digits lies inside its own box', got.comb === DIGITS && digitAt.every(Boolean), { comb: got.comb, digitAt, items: got.items.filter((it) => /^\d$/.test(it.s.trim())) });
      const [mm, dd, yyyy] = String(got.date).split('/');
      const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
      const want = [
        { s: String(+dd), b: DAY },
        { s: MONTHS[+mm - 1], b: MONTH },
        { s: yyyy.slice(-2), b: YY }
      ];
      const inBlank = (it, b) => it.x0 >= b.x0 - 0.5 && it.x1 <= b.x1 + 0.5 && it.base <= DATE_LINE + 0.5 && it.base >= DATE_LINE - 14;
      const at = want.map((w) => got.items.filter((it) => it.s.trim() === w.s && inBlank(it, w.b)).length === 1);
      check('pdf', `the signing date ${got.date} is written ${want.map((w) => w.s).join(', ')} inside the day, month and year blanks`, at.every(Boolean), { at, items: got.items.filter((it) => it.base > DATE_LINE - 20 && it.base < DATE_LINE + 4) });
      check('pdf', 'the whole date is not written anywhere as one string', !got.items.some((it) => it.s.indexOf(got.date) >= 0));
    }
    check('pdf', 'no page errors', h.errors.length === 0, h.errors);
  } catch (e) {
    console.log('FAIL the check broke: ' + String(e && e.stack ? e.stack : e).slice(0, 900));
    stages.editor.push('broke');
  } finally {
    await h.stop();
  }
  const bad = Object.keys(stages).filter((k) => stages[k].length);
  console.log(`  screenshots: ${OUT}`);
  console.log(bad.length ? `PARTS COMB: FAIL - ${bad.join(', ')}` : 'PARTS COMB: PASS');
  process.exit(bad.length ? 1 : 0);
})();
