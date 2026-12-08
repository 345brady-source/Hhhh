#!/usr/bin/env node
// An official IRS form filled in the browser and signed through the portal's own e-signature (phase 6, D-04), one case
// per form: NS.taxforms.prepare fills the bundled form through its own fields, NS.esign.createFromPdf makes an envelope for
// one investor with the signature and date at the form's own places, the investor signs it in the portal, and the stored
// signed PDF is read back: Documents category Tax for that investor alone, zero form fields, each value inside its own
// field, the signature ink inside the sign place, the "Signed electronically" caption, the date, the certificate page.
//   NODE_PATH=$(npm root -g) node forms-flow.js [--case toggle-off,sign-w9,sign-w8ben,us-individual,investor-type,unsigned,legacy,empty,tin,backup,foreign,foreign-individual,noftin,edit,editsigned,us-llc,us-ccorp,us-trust,us-disregarded,us-ira,us-joint,foreign-entity,passive-owners,passive-none,ffi-giin,treaty-entity,route,upload,upload-ira,upload-refused,typed-route,tax-request,include-tax,owner-set]
// The last line is "FORMS FLOW: PASS (cases run: N)" or "FORMS FLOW: FAIL (cases run: N) - <failed cases>". Exits 2
// (NOT RUN) when the bundled forms do not match assets/forms/SHA256SUMS.
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { spawnSync } = require('child_process');
const Lib = require('./lib.js');

const ROOT = Lib.ROOT;
const OUT = path.join(Lib.OUT, 'forms-flow');
fs.mkdirSync(OUT, { recursive: true });
const PL = require(path.join(Lib.VENDOR, 'pdflib/package/dist/pdf-lib.min.js'));
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');

Lib.describeShots([
  [/-signing\.png$/, 'Investor portal signing page for the official tax form: the filled form with the Sign place and the date at the form’s own signature line.'],
  [/-signed\.png$/, 'Investor portal after finishing: the tax form signed.']
]);

/** pdftotext -bbox words of one page (points, y from the top). */
function words(file, page) {
  const out = file.replace(/\.pdf$/, `-p${page}.html`);
  const r = spawnSync('pdftotext', ['-f', String(page), '-l', String(page), '-bbox', file, out]);
  if (r.status !== 0) throw new Error('pdftotext failed on ' + file);
  const t = fs.readFileSync(out, 'utf8');
  const list = [];
  const re = /<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([^<]*)<\/word>/g;
  const ent = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'");
  let m;
  while ((m = re.exec(t))) list.push({ t: ent(m[5]), x0: +m[1], y0: +m[2], x1: +m[3], y1: +m[4] });
  return list;
}
function text(file, first, last) {
  const a = ['-layout'];
  if (first) a.push('-f', String(first));
  if (last) a.push('-l', String(last));
  const r = spawnSync('pdftotext', a.concat([file, '-']), { encoding: 'utf8', maxBuffer: 1 << 26 });
  if (r.status !== 0) throw new Error('pdftotext failed on ' + file);
  return r.stdout;
}
/**
 * Plan 06-26: a tax form's certificate names the form it closes ("the last page of the signed Form W-9"), never "the
 * signed agreement". Read from the certificate page's text, line breaks folded.
 */
function certNames(check, file, page, form) {
  const t = text(file, page, page).replace(/\s+/g, ' ');
  check(`the certificate says it is the last page of the signed Form ${form}, and does not call the form an agreement`, t.indexOf(`This certificate is the last page of the signed Form ${form}.`) >= 0 && !/agreement/i.test(t), (t.match(/This certificate[^.]*\./) || [t.slice(-400)])[0]);
}
/** A grey render of one page at dpi: { w, h, px }. */
function gray(file, page, dpi) {
  const pre = file.replace(/\.pdf$/, `-g${page}`);
  const r = spawnSync('pdftoppm', ['-gray', '-r', String(dpi), '-f', String(page), '-l', String(page), '-singlefile', file, pre]);
  if (r.status !== 0) throw new Error('pdftoppm failed on ' + file);
  const b = fs.readFileSync(pre + '.pgm');
  const m = /^P5\s+(\d+)\s+(\d+)\s+(\d+)\s/.exec(b.subarray(0, 64).toString('latin1'));
  return { w: +m[1], h: +m[2], px: b.subarray(m[0].length) };
}
const center = (wd) => [(wd.x0 + wd.x1) / 2, (wd.y0 + wd.y1) / 2];
const inside = (wd, r, tol) => {
  const [cx, cy] = center(wd);
  return cx >= r.x - tol && cx <= r.x + r.w + tol && cy >= r.top - tol && cy <= r.top + r.h + tol;
};
/** The words whose centre lies in a rectangle, in reading order, joined by spaces. */
const wordsIn = (list, r, tol) =>
  list
    .filter((wd) => inside(wd, r, tol))
    .sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0)
    .map((wd) => wd.t)
    .join(' ');
/** An overlay (page fractions) in points with y from the top. */
const pts = (o, pw, ph) => ({ x: o.x * pw, top: o.y * ph, w: o.w * pw, h: o.h * ph });

/** The bundled form's widget rectangle of a field (points, y from the top of page 1) and the page size. */
async function rects(file) {
  const pdf = await PL.PDFDocument.load(fs.readFileSync(path.join(ROOT, file)), { updateMetadata: false });
  const pg = pdf.getPage(0);
  const ph = pg.getHeight();
  const out = { pw: pg.getWidth(), ph, of: {} };
  pdf
    .getForm()
    .getFields()
    .forEach((f) => {
      const r = f.acroField.getWidgets()[0].getRectangle();
      out.of[f.getName()] = { x: r.x, top: ph - r.y - r.height, w: r.width, h: r.height };
    });
  return out;
}

/** Adopt a signature for the field (the dialog's default style accepted as offered); phase 5 flow.js signField. */
async function signField(page, fid) {
  await page.locator(`.es-doc-sign [data-fid="${fid}"]`).scrollIntoViewIfNeeded();
  await page.click(`.es-doc-sign [data-fid="${fid}"]`);
  await page.waitForTimeout(200);
  if (await page.evaluate(() => document.getElementById('dlg').open)) {
    await page.click('[data-action="es-adopt"]');
    await page.waitForFunction(() => !document.getElementById('dlg').open);
  }
}

/**
 * One form, end to end. spec: { id, key (the map's key), answers, title, fileName, values: [[answer text, field name]],
 * combs: [[digits, field name]], exact: [text that must print exactly], dateFmt(today ISO) -> the date expected in the
 * date place, pinCase: also prove the pin refusal }.
 */
function formCase(spec) {
  return async ({ check, S }) => {
    const A = await Lib.open(S);
    const page = A.page;
    const dir = path.join(OUT, spec.id);
    fs.mkdirSync(dir, { recursive: true });
    await Lib.setupPortal(S, A);
    const made = await page.evaluate(
      async ({ key, answers, title, fileName, pinCase }) => {
        const NS = window.CVPortal;
        const ws = NS.state.ws;
        const inv = ws.investors[0];
        const map = NS.taxmaps[key];
        const b64 = async (blob) => {
          const u8 = new Uint8Array(await blob.arrayBuffer());
          let s = '';
          for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
          return btoa(s);
        };
        const r = { invId: inv.id, support: ws.tenant.support.team, today: NS.dates.today() };
        if (pinCase) {
          // a form whose pin does not match its file: one plain sentence naming the support team, no envelope
          const before = (ws.envelopes || []).length;
          NS.taxmaps['pin-test'] = Object.assign({}, map, { sha256: '0'.repeat(64) });
          try {
            await NS.taxforms.prepare('pin-test', answers);
            r.pinError = '(no error)';
          } catch (e) {
            r.pinError = e.message;
          }
          delete NS.taxmaps['pin-test'];
          r.pinEnvelopes = (ws.envelopes || []).length - before;
        }
        const blob = await NS.taxforms.prepare(key, answers);
        r.blobType = blob.type;
        r.filled = await b64(blob);
        const env = await NS.esign.createFromPdf(ws, { blob, title, fileName, investorId: inv.id, taxForm: { form: map.form, revision: map.revision }, overlays: map.overlays });
        r.envId = env.id;
        r.env = JSON.parse(JSON.stringify(env));
        const s = env.signers[0];
        r.sigFid = env.fields.find((f) => f.signerId === s.id && f.type === 'signature').id;
        r.overlays = map.overlays;
        r.blank = map.file;
        // the investor signs in to the portal
        NS.state.role = 'investor';
        NS.state.viewer = inv.id;
        location.hash = 'sign-' + env.id;
        return r;
      },
      { key: spec.key, answers: spec.answers, title: spec.title, fileName: spec.fileName, pinCase: !!spec.pinCase }
    );
    if (spec.pinCase) {
      check('a form failing its pin is refused with one plain sentence naming the support team', made.pinError === `This tax form could not be prepared. Contact ${made.support}.`, made.pinError);
      check('a form failing its pin makes no envelope', made.pinEnvelopes === 0, made.pinEnvelopes);
    }
    const filledFile = path.join(dir, 'filled.pdf');
    const filled = Buffer.from(made.filled, 'base64');
    fs.writeFileSync(filledFile, filled);
    const env0 = made.env;
    check('prepare returns a PDF blob', made.blobType === 'application/pdf' && filled.subarray(0, 5).toString() === '%PDF-', made.blobType);
    check('the envelope is a tax envelope recording the form and revision', env0.kind === 'tax' && env0.taxForm && env0.taxForm.form === spec.form && env0.taxForm.revision === spec.revision, { kind: env0.kind, taxForm: env0.taxForm });
    check('the envelope original is the SHA-256 of the filled form', env0.sha256Original === sha(filled), { env: env0.sha256Original, filled: sha(filled) });
    check('one signer, the investor, and the envelope is sent', env0.signers.length === 1 && env0.signers[0].investorId === made.invId && env0.status === 'sent', env0.signers.map((s) => s.investorId));
    const sigF = env0.fields.find((f) => f.type === 'signature');
    const dateF = env0.fields.find((f) => f.type === 'date');
    const same = (f, o) => f && ['x', 'y', 'w', 'h'].every((k) => Math.abs(f[k] - o[k]) < 1e-9) && f.page === o.page;
    check('a signature field and a date field at the map’s own places', env0.fields.length === 2 && same(sigF, made.overlays.sign) && same(dateF, made.overlays.date), env0.fields);
    check('the date field carries the form’s date format when it has one', (dateF && dateF.fmt) === made.overlays.date.fmt, dateF && dateF.fmt);
    check('both fields are optional for the investor (D-30)', sigF.required === false && dateF.required === false);

    // the investor's signing view
    await page.waitForSelector('#es-consent-box, .es-doc-sign .es-page img', { timeout: 30000 });
    const screens = [];
    if (await page.locator('#es-consent-box').count()) {
      screens.push(await Lib.screenText(page));
      await page.check('#es-consent-box');
      await page.click('[data-action="es-consent"]');
    }
    await page.waitForSelector('.es-doc-sign .es-page img', { timeout: 30000 });
    await page.waitForTimeout(400);
    screens.push(await Lib.screenText(page));
    await page.screenshot({ path: path.join(dir, `${spec.id}-signing.png`), fullPage: true });
    await signField(page, made.sigFid);
    await page.click('.es-finish');
    await page.waitForFunction((id) => {
      const e = (window.CVPortal.state.ws.envelopes || []).find((x) => x.id === id);
      return e && e.status === 'completed';
    }, made.envId, { timeout: 60000 });
    await page.waitForTimeout(400);
    screens.push(await Lib.screenText(page));
    await page.screenshot({ path: path.join(dir, `${spec.id}-signed.png`), fullPage: true });

    const got = await page.evaluate(async (id) => {
      const NS = window.CVPortal;
      const ws = NS.state.ws;
      const env = ws.envelopes.find((x) => x.id === id);
      const docs = (ws.docs || []).filter((d) => d.envelopeId === id);
      const blob = docs.length ? await NS.ops.files.get(docs[0].id) : null;
      let b64 = '';
      if (blob) {
        const u8 = new Uint8Array(await blob.arrayBuffer());
        for (let i = 0; i < u8.length; i += 0x8000) b64 += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
        b64 = btoa(b64);
      }
      return { docs: JSON.parse(JSON.stringify(docs)), pdf: b64, env: JSON.parse(JSON.stringify(env)) };
    }, made.envId);
    const doc = got.docs[0] || {};
    check('one Documents entry for the signed form', got.docs.length === 1, got.docs.length);
    check('the Documents entry has category Tax', doc.cat === 'Tax', doc.cat);
    check('the Documents entry lists exactly that investor', JSON.stringify(doc.investors) === JSON.stringify([made.invId]) && doc.audience === 'investors', { investors: doc.investors, audience: doc.audience });
    const signedFile = path.join(dir, 'signed.pdf');
    const signed = Buffer.from(got.pdf, 'base64');
    fs.writeFileSync(signedFile, signed);
    check('the stored file is the sealed signed copy', got.env.sha256Signed === sha(signed) && got.env.signedDocId === doc.id, { env: got.env.sha256Signed, file: sha(signed) });

    const sPdf = await PL.PDFDocument.load(signed, { updateMetadata: false });
    const fPdf = await PL.PDFDocument.load(filled, { updateMetadata: false });
    check('zero form fields in the signed copy', sPdf.getForm().getFields().length === 0, sPdf.getForm().getFields().length);
    const formPages = fPdf.getPageCount();
    check('the certificate page is appended after the form pages', sPdf.getPageCount() > formPages && /Certificate of completion/.test(text(signedFile, formPages + 1)), { signed: sPdf.getPageCount(), form: formPages });
    certNames(check, signedFile, formPages + 1, spec.form);

    // every value inside its own field rectangle (read from the bundled form)
    const R = await rects(made.blank);
    const W1 = words(signedFile, 1);
    spec.values.forEach(([want, name]) => {
      const r = R.of[name];
      const at = r ? wordsIn(W1, r, 1) : '(no such field)';
      check(`"${want}" prints inside its own field`, at === want, { field: name, inside: at });
    });
    (spec.combs || []).forEach(([want, name]) => {
      const at = wordsIn(W1, R.of[name], 1).replace(/\s+/g, '');
      check(`the digits ${want} print inside their own comb field`, at === want, { field: name, inside: at });
    });
    const allSigned = text(signedFile);
    (spec.exact || []).forEach((s) => check(`"${s}" prints exactly`, allSigned.indexOf(s) >= 0));

    // the date in the date place
    const dPlace = pts(made.overlays.date, R.pw, R.ph);
    const wantDate = spec.dateFmt(made.today);
    const dateAt = wordsIn(W1, dPlace, 1);
    check(`the date place reads ${wantDate}`, dateAt === wantDate, dateAt);
    if (spec.dateField) {
      const at = wordsIn(W1, R.of[spec.dateField], 1);
      check(`the form's own date rectangle reads ${wantDate}`, at === wantDate, { field: spec.dateField, inside: at });
    }

    // the caption in the caption place: the time the investor signed, in UTC
    const signedAt = got.env.signers[0].signedAt || '';
    const cap = `Signed electronically ${signedAt.slice(0, 10)} ${signedAt.slice(11, 16)} UTC`;
    const cPlace = pts(made.overlays.caption, R.pw, R.ph);
    const capAt = wordsIn(W1, cPlace, 1.5);
    check('"Signed electronically <date time> UTC" in the caption place', capAt === cap, { want: cap, got: capAt });
    check('the caption date is today (UTC)', signedAt.slice(0, 10) === new Date().toISOString().slice(0, 10), signedAt);

    // the signature ink: new dark pixels against the filled unsigned form, inside the sign place
    const DPI = 100;
    const k = DPI / 72;
    const a = gray(filledFile, 1, DPI);
    const b = gray(signedFile, 1, DPI);
    const sPlace = pts(made.overlays.sign, R.pw, R.ph);
    const inR = (x, y, r, tol) => x >= (r.x - tol) * k && x <= (r.x + r.w + tol) * k && y >= (r.top - tol) * k && y <= (r.top + r.h + tol) * k;
    let inSign = 0;
    let stray = 0;
    const strayAt = [];
    if (a.w === b.w && a.h === b.h) {
      for (let y = 0; y < a.h; y++)
        for (let x = 0; x < a.w; x++) {
          const i = y * a.w + x;
          if (a.px[i] - b.px[i] <= 80) continue;
          if (inR(x, y, sPlace, 0)) inSign++;
          else if (!inR(x, y, sPlace, 1) && !inR(x, y, dPlace, 1) && !inR(x, y, cPlace, 1.5)) {
            stray++;
            if (strayAt.length < 5) strayAt.push([+(x / k).toFixed(1), +(y / k).toFixed(1)]);
          }
        }
    }
    check('page 1 renders the same size signed and unsigned', a.w === b.w && a.h === b.h, { a: [a.w, a.h], b: [b.w, b.h] });
    check('the signature ink lies inside the sign place', inSign > 60, inSign);
    if (spec.signField) {
      const f = R.of[spec.signField];
      const near = ['x', 'top', 'w', 'h'].every((q) => Math.abs(f[q] - sPlace[q]) < 0.5);
      check('the sign place is the form’s own signature rectangle', near, { field: f, place: sPlace });
    }
    check('no new ink outside the sign, date and caption places', stray === 0, { stray, at: strayAt });

    // white label: the signing screens, and the signed PDF's words that are not already printed on the blank form
    const blankText = text(path.join(ROOT, made.blank));
    const known = new Set(blankText.split(/\s+/).filter(Boolean));
    const own = allSigned
      .split('\n')
      .map((l) => l.split(/\s+/).filter((t) => t && !known.has(t)).join(' '))
      .filter(Boolean)
      .join('\n');
    const scr = Lib.leakCheck(screens.join('\n'));
    check('white label: no vendor name or forbidden word on the signing screens', scr.ok, scr.hits);
    const pl = Lib.leakCheck(own);
    check('white label: no vendor name or forbidden word added to the PDF', pl.ok, pl.hits);
    check('no script error in the browser', A.errors.length === 0, A.errors);
    check('no request left the check server', A.net.external.length === 0, A.net.external);
    await A.context.close();
  };
}

/**
 * Plan 06-16 (D-01, D-04, D-06, D-09): a U.S. individual invited by the sponsor walks the onboarding (the SSN typed at
 * the profile step) to the tax step, which asks nothing: one sentence and the button. Continue builds the official W-9
 * from what onboarding knows and shows it to sign on the page; the investor adopts a signature, finishes and reaches the
 * next step. The stored signed copy is read back, and the sponsor's investor list shows "W-9 signed" with a download of
 * the same bytes.
 */
// spec (plan 06-24, so the owner set runs every check of this case on its own answers): { id, name, email, tin (nine
// digits), profile: { street, city, st, zip, dob } for Investor information }; the defaults are this case's own answers.
const usIndividual = usIndividualCase({ id: 'us-individual', name: 'Renée Zoë Ångström', email: 'renee.angstrom@example.com' });
function usIndividualCase(spec) {
  return async ({ check, S }) => {
  const A = await Lib.open(S, { context: { acceptDownloads: true } });
  const page = A.page;
  const dir = path.join(OUT, spec.id);
  fs.mkdirSync(dir, { recursive: true });
  const portal = await Lib.setupPortal(S, A);
  const name = spec.name;
  const email = spec.email;
  const tin = spec.tin || '123456789';
  const pf = Object.assign({ street: '12 Elm Street', city: 'Austin', st: 'TX', zip: '78701' }, spec.profile || {});
  const tinRe = new RegExp(`${tin.slice(0, 3)}-?${tin.slice(3, 5)}-?${tin.slice(5)}`);
  const inv = await Lib.createInvitation(page, { name, email, type: 'individual', offeringId: portal.offeringId });
  await page.evaluate((t) => (location.hash = 'invite-' + t), inv.token);
  const w = await Lib.walk(page, { name, acc: 'yes', basis: 0, until: /Tax certification/, tin, profile: spec.profile });
  check('the invited U.S. individual reaches the tax step', w.reached && w.at === 'Tax certification', w.seen);
  const screens = [];
  const ask = await page.evaluate(() => {
    const f = document.querySelector('.ivf-form');
    const vis = (el) => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
    const inputs = Array.from(f.querySelectorAll('input, select, textarea')).filter((el) => el.type !== 'hidden' && vis(el));
    return { inputs: inputs.map((el) => el.id || el.name), submit: (f.querySelector('button[type=submit]') || {}).innerText || '', lede: Array.from(f.querySelectorAll('p.lede')).map((x) => x.innerText) };
  });
  screens.push(await Lib.screenText(page));
  await page.screenshot({ path: path.join(dir, `${spec.id}-answers.png`), fullPage: true });
  check('the tax step asks no question (nothing missing)', ask.inputs.length === 0, ask.inputs);
  check('the tax step is one sentence and the button to the form', ask.lede.length === 1 && /Continue to the form/.test(ask.submit), ask);
  await Lib.submit(page);
  await page.waitForSelector('.ivf-tax-sign .es-doc-sign .es-page img', { timeout: 60000 });
  await page.waitForTimeout(400);
  check('the signing view keeps the step heading', (await Lib.heading(page)) === 'Tax certification', await Lib.heading(page));
  const made = await page.evaluate((em) => {
    const NS = window.CVPortal;
    const ws = NS.state.ws;
    const i = ws.investors.find((x) => x.email === em);
    const fl = i.onboarding.flow;
    const env = (ws.envelopes || []).find((e) => e.id === fl.taxEnvelopeId);
    const map = NS.taxmaps['W-9 2024-03'];
    return { invId: i.id, envId: env && env.id, env: env && JSON.parse(JSON.stringify(env)), overlays: map.overlays, blank: map.file, firm: ws.tenant.legalName || ws.tenant.name, title: i.title };
  }, email);
  check('Continue made a tax envelope for the W-9 with this investor as its one signer', !!made.env && made.env.kind === 'tax' && made.env.taxForm.form === 'W-9' && made.env.signers.length === 1 && made.env.signers[0].investorId === made.invId, made.env && { kind: made.env.kind, taxForm: made.env.taxForm });
  check('the envelope title names the account', !!made.env && made.env.title === `Form W-9 - ${made.title}`, made.env && made.env.title);
  screens.push(await Lib.screenText(page));
  await page.screenshot({ path: path.join(dir, `${spec.id}-signing.png`), fullPage: true });
  const sigFid = made.env.fields.find((f) => f.type === 'signature').id;
  await Lib.finishTaxForm(page, async (pg) => {
    if (await pg.locator('#es-consent-box').count()) {
      await pg.check('#es-consent-box');
      await pg.click('[data-action="es-consent"]');
      await pg.waitForSelector('.ivf-tax-sign .es-doc-sign .es-page img', { timeout: 30000 });
    }
    await signField(pg, sigFid);
  });
  const next = await Lib.heading(page);
  check('finishing moves on to the next step', next === 'Distribution payments', next);
  screens.push(await Lib.screenText(page));

  const got = await page.evaluate(
    async ({ id, invId }) => {
      const NS = window.CVPortal;
      const ws = NS.state.ws;
      const env = ws.envelopes.find((x) => x.id === id);
      const i = ws.investors.find((x) => x.id === invId);
      const docs = (ws.docs || []).filter((d) => d.envelopeId === id);
      const b64 = async (blob) => {
        if (!blob) return '';
        const u8 = new Uint8Array(await blob.arrayBuffer());
        let s = '';
        for (let k = 0; k < u8.length; k += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(k, k + 0x8000));
        return btoa(s);
      };
      const log = (ws.audit || []).filter((e) => e.record === invId).map((e) => `${e.action} :: ${e.detail}`);
      return {
        docs: JSON.parse(JSON.stringify(docs)),
        pdf: await b64(docs[0] ? await NS.ops.files.get(docs[0].id) : null),
        filled: await b64(await NS.ops.files.get(env.docId)),
        env: JSON.parse(JSON.stringify(env)),
        taxForm: i.taxForm,
        taxCert: JSON.parse(JSON.stringify(i.taxCert || null)),
        log,
        all: JSON.stringify(ws) + JSON.stringify(Object.keys(localStorage).map((k) => localStorage.getItem(k)))
      };
    },
    { id: made.envId, invId: made.invId }
  );
  const tc = got.taxCert || {};
  check('investor.taxForm is W-9', got.taxForm === 'W-9', got.taxForm);
  check('investor.taxCert records the form, revision, envelope, time, signature, signer, last four digits and no backup withholding', tc.form === 'W-9' && tc.revision === 'Rev. March 2024' && tc.envelopeId === made.envId && /^\d{4}-\d{2}-\d{2}T/.test(tc.at || '') && tc.signed === true && tc.signedBy === name && tc.tinLast4 === tin.slice(5) && tc.backupWithholding === false, tc);
  check('the change log says the tax form was signed', got.log.some((l) => /^Tax form signed :: /.test(l)), got.log.slice(-4));
  check('no change-log entry holds the taxpayer ID', !got.log.some((l) => tinRe.test(l)), got.log.filter((l) => l.indexOf(tin.slice(5)) >= 0));
  check('the saved workspace and local storage hold no full taxpayer ID', !tinRe.test(got.all));
  const doc = got.docs[0] || {};
  check('one Documents entry for the signed W-9, category Tax, for this investor alone', got.docs.length === 1 && doc.cat === 'Tax' && JSON.stringify(doc.investors) === JSON.stringify([made.invId]), got.docs);
  const signedFile = path.join(dir, 'signed.pdf');
  const filledFile = path.join(dir, 'filled.pdf');
  const signed = Buffer.from(got.pdf, 'base64');
  fs.writeFileSync(signedFile, signed);
  fs.writeFileSync(filledFile, Buffer.from(got.filled, 'base64'));
  check('the stored file is the sealed signed copy', got.env.sha256Signed === sha(signed), { env: got.env.sha256Signed, file: sha(signed) });
  const sPdf = await PL.PDFDocument.load(signed, { updateMetadata: false });
  check('zero form fields in the signed copy', sPdf.getForm().getFields().length === 0, sPdf.getForm().getFields().length);
  check('the certificate page follows the 6 form pages', sPdf.getPageCount() > 6 && /Certificate of completion/.test(text(signedFile, 7)), sPdf.getPageCount());
  certNames(check, signedFile, 7, 'W-9');
  const R = await rects(made.blank);
  const W1 = words(signedFile, 1);
  [
    [name, W9 + 'f1_01[0]'],
    [pf.street, W9 + 'Address_ReadOrder[0].f1_07[0]'],
    [`${pf.city}, ${pf.st} ${pf.zip}`, W9 + 'Address_ReadOrder[0].f1_08[0]'],
    [made.firm, W9 + 'f1_09[0]']
  ].forEach(([want, fname]) => {
    const at = wordsIn(W1, R.of[fname], 1);
    check(`"${want}" prints inside its own field`, at === want, { field: fname, inside: at });
  });
  [
    [tin.slice(0, 3), W9 + 'f1_11[0]'],
    [tin.slice(3, 5), W9 + 'f1_12[0]'],
    [tin.slice(5), W9 + 'f1_13[0]']
  ].forEach(([want, fname]) => {
    const at = wordsIn(W1, R.of[fname], 1).replace(/\s+/g, '');
    check(`the SSN ${want.length}-digit group prints inside its own comb field`, at === want, { field: fname, inside: at });
  });
  const empty = ['f1_14[0]', 'f1_15[0]', 'f1_10[0]', 'f1_02[0]', 'f1_05[0]', 'f1_06[0]'].filter((f) => wordsIn(W1, R.of[W9 + f], 0.5) !== '');
  check('nothing prints in the EIN, account numbers, business name or exemption fields', empty.length === 0, empty);
  // the classification boxes: new ink against the blank form inside the individual box only
  const DPI = 100;
  const k = DPI / 72;
  // rendered from a copy in the case folder (the render's image file goes beside the PDF, never into the repository)
  const blankFile = path.join(dir, 'blank.pdf');
  fs.copyFileSync(path.join(ROOT, made.blank), blankFile);
  const blankG = gray(blankFile, 1, DPI);
  const signedG = gray(signedFile, 1, DPI);
  const inkIn = (a, b, r) => {
    let n = 0;
    for (let y = Math.floor(r.top * k); y < Math.ceil((r.top + r.h) * k); y++)
      for (let x = Math.floor(r.x * k); x < Math.ceil((r.x + r.w) * k); x++) if (a.px[y * a.w + x] - b.px[y * b.w + x] > 80) n++;
    return n;
  };
  // the inner part of each box (2 pt in from its edge): the tick, not the frame the blank form draws a little differently
  const box = (n) => {
    const r = R.of[`${W9}Boxes3a-b_ReadOrder[0].c1_1[${n}]`];
    return { x: r.x + 2, top: r.top + 2, w: r.w - 4, h: r.h - 4 };
  };
  const ticks = [0, 1, 2, 3, 4, 5, 6].map((n) => inkIn(blankG, signedG, box(n)));
  check('the individual or sole proprietor box is ticked, no other classification box', ticks[0] > 10 && ticks.slice(1).every((n) => n === 0), ticks);
  // the signature ink inside the sign place, against the filled unsigned form
  const filledG = gray(filledFile, 1, DPI);
  const ink = inkIn(filledG, signedG, pts(made.overlays.sign, R.pw, R.ph));
  check('the signature ink lies inside the sign place', ink > 60, ink);
  const signedAt = got.env.signers[0].signedAt || '';
  const cap = `Signed electronically ${signedAt.slice(0, 10)} ${signedAt.slice(11, 16)} UTC`;
  const capAt = wordsIn(W1, pts(made.overlays.caption, R.pw, R.ph), 1.5);
  check('"Signed electronically <date time> UTC" in the caption place, dated today (UTC)', capAt === cap && signedAt.slice(0, 10) === new Date().toISOString().slice(0, 10), { want: cap, got: capAt });

  if (spec.finish) await spec.finish({ page, check, dir, id: spec.id });
  // the sponsor's investor list: one line under Activation, and the download of the stored copy
  await page.evaluate(() => {
    window.CVPortal.state.role = 'sponsor';
  });
  await Lib.consoleRoute(page, 'console-investors', '.cs-tbl');
  const row = page.locator('table.cs-tbl:has(th:text-is("Paid by")) tbody tr', { hasText: email }).first();
  const rowText = (await row.innerText().catch(() => '')).replace(/\s+/g, ' ');
  await row.scrollIntoViewIfNeeded().catch(() => {});
  check('the console row reads "W-9 signed <date>"', /W-9 signed [A-Z][a-z]+ \d{1,2}, \d{4}/.test(rowText), rowText.slice(0, 300));
  await page.screenshot({ path: path.join(dir, `${spec.id}-console.png`), fullPage: false });
  let dlSha = '';
  try {
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), row.locator('[data-action="kyc-iv-file"]').first().click()]);
    dlSha = sha(fs.readFileSync(await dl.path()));
  } catch (e) {
    dlSha = String(e.message || e).slice(0, 200);
  }
  check('the console download is the stored signed copy (same SHA-256)', dlSha === sha(signed), { download: dlSha, stored: sha(signed) });
  const scr = Lib.leakCheck(screens.join('\n'));
  check('white label: no vendor name or forbidden word on the tax screens', scr.ok, scr.hits);
  check('no script error in the browser', A.errors.length === 0, A.errors);
  check('no request left the check server', A.net.external.length === 0, A.net.external);
  await A.context.close();
  };
}

/**
 * D-09 (owner, plan 06-16): the sponsor picks the investor type where investors are created (the invite form, an imported
 * list, an investor added manually). It is kept on the record with the matching account type; the onboarding pre-selects
 * the account from it and shows the tax form for that type, with one plain line to correct it.
 */
async function investorType({ check, S }) {
  const A = await Lib.open(S);
  const page = A.page;
  const portal = await Lib.setupPortal(S, A);
  await page.evaluate((a) => { window.CVPortal.state.ws.tenant.postalAddress = a; window.CVPortal.app.save(true); }, '1 Harbor Way, Boston, MA 02110'); // plan 13-09 (B1b): the firm's postal address (emails.js SAMPLE_ADDRESS), so the C-06 stop, now on, lets an invitation to a new offering go
  await Lib.consoleRoute(page, 'console-investors', '[data-action=invite-toggle]');
  if ((await page.locator('#iv-email').count()) === 0) await page.click('[data-action=invite-toggle]');
  await page.waitForSelector('#iv-email', { timeout: 10000 });
  const form = await page.evaluate(() => {
    const sel = document.getElementById('iv-type');
    const lab = sel && sel.closest('label');
    return {
      visible: !!sel && !sel.closest('details:not([open])'),
      label: lab ? lab.querySelector('span').innerText : '',
      chosen: sel ? sel.value : '',
      options: sel ? Array.from(sel.querySelectorAll('option')).map((o) => `${o.parentElement.tagName === 'OPTGROUP' ? o.parentElement.label + ': ' : ''}${o.textContent}`) : []
    };
  });
  check('the invite form shows "Investor type" with the name and email (not under More options)', form.visible && form.label === 'Investor type', form);
  check('the types offered: U.S. individual, U.S. entity (LLC or corporation, trust, IRA, joint), foreign individual, foreign entity', JSON.stringify(form.options) === JSON.stringify(['U.S. individual', 'U.S. entity: LLC or corporation', 'U.S. entity: Trust', 'U.S. entity: IRA', 'U.S. entity: Joint account', 'Foreign individual', 'Foreign entity']), form.options);
  check('with nothing chosen the invitation is for a U.S. individual', form.chosen === 'individual', form.chosen);
  // the portal prepares the email itself when no integration server is connected: its dialog is closed to go on
  const closeDlg = async () => {
    await page.waitForTimeout(300);
    if (await page.evaluate(() => !!(document.getElementById('dlg') || {}).open)) {
      await page.click('#dlg [data-action="close-dialog"] >> nth=0').catch(() => page.evaluate(() => document.getElementById('dlg').close()));
      await page.waitForTimeout(200);
    }
  };
  const rec = (email) =>
    page.evaluate((em) => {
      const i = window.CVPortal.state.ws.investors.find((x) => x.email === em);
      const it = i && (window.CVPortal.state.ws.invitations || []).filter((x) => x.investorId === i.id).pop();
      return i ? { type: i.type, taxType: i.taxType, token: it ? it.token : '' } : null;
    }, email);
  // one investor, a foreign individual, from the form
  await page.fill('#iv-contact', 'Zoë');
  await page.fill('#iv-last', 'Müller');
  await page.fill('#iv-email', 'zoe.muller@example.com');
  await page.selectOption('#iv-type', 'foreign-individual');
  await page.click('.inv8-form[data-form="invite-one"] button[type=submit]');
  await page.waitForFunction(() => window.CVPortal.state.ws.investors.some((x) => x.email === 'zoe.muller@example.com'), null, { timeout: 15000 });
  await closeDlg();
  const zoe = await rec('zoe.muller@example.com');
  check('the invite form keeps the foreign individual: account type individual, investor type foreign-individual', zoe && zoe.type === 'individual' && zoe.taxType === 'foreign-individual', zoe);
  // an imported list: the type column takes the owner's four types and the earlier words
  await page.evaluate(() => {
    window.CVPortal.state.ui.inviteOpen = true;
    window.CVPortal.state.ui.inviteTab = 'bulk';
    window.CVPortal.app.render();
  });
  await page.waitForSelector('#iv-csv', { timeout: 10000 });
  await page.fill('#iv-csv', ['first name,last name,email,offering,commitment,investor type', 'Hiro,Tanaka,hiro.tanaka@example.com,,,Foreign entity', 'Ana,Silva,ana.silva@example.com,,,"U.S. entity (LLC, corporation, trust, IRA, joint)"', 'Lee,Park,lee.park@example.com,,,trust', 'Sam,Ode,sam.ode@example.com,,,'].join('\n'));
  await page.click('form[data-form="invite-bulk"] button[type=submit]');
  await page.waitForSelector('[data-action="invite-bulk-add"]', { timeout: 10000 });
  const preview = (await Lib.screenText(page)).replace(/\s+/g, ' ');
  check('the list preview names each type', /Foreign entity/.test(preview) && /U\.S\. entity: LLC or corporation/.test(preview) && /U\.S\. entity: Trust/.test(preview), preview.slice(0, 400));
  await page.click('[data-action="invite-bulk-add"]');
  await page.waitForFunction(() => window.CVPortal.state.ws.investors.some((x) => x.email === 'sam.ode@example.com'), null, { timeout: 15000 });
  await closeDlg();
  const got = {};
  for (const em of ['hiro.tanaka@example.com', 'ana.silva@example.com', 'lee.park@example.com', 'sam.ode@example.com']) got[em] = await rec(em);
  check('the imported list keeps each type (foreign entity; U.S. entity; trust; none: U.S. individual)', got['hiro.tanaka@example.com'].taxType === 'foreign-entity' && got['hiro.tanaka@example.com'].type === 'entity' && got['ana.silva@example.com'].taxType === 'us-entity' && got['ana.silva@example.com'].type === 'entity' && got['lee.park@example.com'].taxType === 'us-entity' && got['lee.park@example.com'].type === 'trust' && got['sam.ode@example.com'].taxType === 'us-individual' && got['sam.ode@example.com'].type === 'individual', got);
  // an investor added manually
  await page.evaluate(() => {
    window.CVPortal.state.ui.inviteOpen = true;
    window.CVPortal.state.ui.inviteTab = 'manual';
    window.CVPortal.app.render();
  });
  await page.waitForSelector('#im-type', { timeout: 10000 });
  await page.fill('#im-first', 'Ines');
  await page.fill('#im-last', 'Duarte');
  await page.fill('#im-email', 'ines.duarte@example.com');
  await page.selectOption('#im-type', 'foreign-entity');
  await page.click('form[data-form="invite-manual"] button[type=submit]');
  await page.waitForFunction(() => window.CVPortal.state.ws.investors.some((x) => x.email === 'ines.duarte@example.com'), null, { timeout: 15000 });
  const ines = await rec('ines.duarte@example.com');
  check('an investor added manually keeps the foreign entity type', ines && ines.type === 'entity' && ines.taxType === 'foreign-entity', ines);

  // the foreign individual's onboarding: the account pre-selected from the type, the foreign tax form, one line to correct it
  let profile = null;
  await page.evaluate((t) => (location.hash = 'invite-' + t), zoe.token || '');
  if (!zoe.token) {
    const tok = await page.evaluate(() => {
      const ws = window.CVPortal.state.ws;
      const i = ws.investors.find((x) => x.email === 'zoe.muller@example.com');
      return (ws.invitations || []).filter((x) => x.investorId === i.id).pop().token;
    });
    await page.evaluate((t) => (location.hash = 'invite-' + t), tok);
  }
  const w = await Lib.walk(page, {
    name: 'Zoë Müller',
    acc: 'yes',
    basis: 0,
    until: /Tax certification/,
    onStep: async (hd) => {
      if (!/Investor information/.test(hd)) return;
      profile = await page.evaluate(() => ({ citizen: (document.querySelector('input[name="ob-citizen"]:checked') || {}).value || '', country: window.CVPortal.state.ui.ob.d.country, type: window.CVPortal.state.ui.ob.d.type }));
      await page.selectOption('#ob-country', 'Germany');
      await page.waitForTimeout(200);
    }
  });
  check('Investor information starts as an individual with another citizenship and no country chosen', !!profile && profile.type === 'individual' && profile.citizen === 'other' && profile.country === '', profile);
  check('the foreign individual reaches the tax step', w.reached && w.at === 'Tax certification', w.seen);
  const view = () =>
    page.evaluate(() => {
      const f = document.querySelector('.ivf-form');
      // plan 06-18: the foreign individual's tax step leads to the official W-8BEN (before it, the typed certification)
      return { text: f.innerText, w8: /Your Form W-8BEN is filled in from your answers/.test(f.innerText), usPerson: document.querySelectorAll('input[name="ob-usPerson"]').length, submit: (f.querySelector('button[type=submit]') || {}).innerText || '' };
    });
  const v1 = await view();
  check('the foreign individual is shown the foreign form (W-8BEN), with no question about U.S. status', v1.w8 && v1.usPerson === 0, v1.text.slice(0, 300));
  check('one plain line corrects the type: "A U.S. citizen or resident, or a U.S. entity? Use Form W-9"', /A U\.S\. citizen or resident, or a U\.S\. entity\? Use Form W-9/.test(v1.text), v1.text);
  await page.click('[data-action="ivf-taxwho"]');
  await page.waitForTimeout(200);
  const v2 = await view();
  check('the correction shows the W-9 instead, asking nothing (the taxpayer ID from Investor information is in memory)', /Your Form W-9 is filled in from your answers\./.test(v2.text) && !v2.w8 && /Continue to the form/.test(v2.submit) && /Use the form for foreign investors/.test(v2.text), v2.text);
  await page.click('[data-action="ivf-taxwho"]');
  await page.waitForTimeout(200);
  const v3 = await view();
  check('the same line takes them back to the foreign form', v3.w8, v3.text.slice(0, 200));
  await page.screenshot({ path: path.join(OUT, 'investor-type-foreign-tax.png'), fullPage: true });
  const scr = Lib.leakCheck([v1.text, v2.text, v3.text].join('\n'));
  check('white label: no vendor name or forbidden word on these screens', scr.ok, scr.hits);
  check('no script error in the browser', A.errors.length === 0, A.errors);
  check('no request left the check server', A.net.external.length === 0, A.net.external);
  void portal;
  await A.context.close();
}

/* ---------- Plan 06-17: the unsigned state everywhere, and a legacy record ---------- */

/**
 * The readers of an investor's tax form, read from the page: the investor's Account page row, the console row, and the
 * audit package (the tax-forms check and the register's Tax form column) with the record placed on an investor holding
 * capital in a fund (the audit reads only investors with capital). rec: { taxForm, taxCert }, or null for this investor's own.
 */
async function taxReaders(page, invId, rec) {
  await page.evaluate((id) => {
    window.CVPortal.state.viewer = id;
    location.hash = 'account';
  }, invId);
  await page.waitForFunction(() => Array.from(document.querySelectorAll('dl.terms dt')).some((x) => x.innerText.trim() === 'Tax form'), null, { timeout: 20000 });
  const account = await page.evaluate(() => {
    const dt = Array.from(document.querySelectorAll('dl.terms dt')).find((x) => x.innerText.trim() === 'Tax form');
    return dt ? dt.nextElementSibling.innerText.trim() : '';
  });
  await page.evaluate(() => {
    window.CVPortal.state.role = 'sponsor';
  });
  await Lib.consoleRoute(page, 'console-investors', '.cs-tbl');
  const email = await page.evaluate((id) => window.CVPortal.state.ws.investors.find((x) => x.id === id).email, invId);
  const row = page.locator('table.cs-tbl:has(th:text-is("Paid by")) tbody tr', { hasText: email }).first();
  const consoleRow = (await row.innerText().catch(() => '')).replace(/\s+/g, ' ');
  const consoleDownload = await row.locator('[data-action="kyc-iv-file"]').count();
  const audit = await page.evaluate(
    ({ id, rec }) => {
      const NS = window.CVPortal;
      const ws = NS.state.ws;
      const me = ws.investors.find((x) => x.id === id);
      const liveOf = (B) => B.P.inv.filter((a) => a.end > 0 || a.contrib > 0 || a.dist > 0);
      // the offering with the most investors holding capital, over its whole life
      const pick = ws.offerings
        .map((o) => {
          const pre = NS.audit.presets(ws, o).find((x) => x.id === 'itd');
          return { o, pre, n: liveOf(NS.audit.build(ws, o, pre.from, pre.to)).length };
        })
        .sort((a, b) => b.n - a.n)[0];
      if (!pick || !pick.n) return { error: 'no offering with investors holding capital', items: [] };
      const B0 = NS.audit.build(ws, pick.o, pick.pre.from, pick.pre.to);
      // the first holder with a form on file before (a sample record), so the count can only move by the record under test
      const holder = liveOf(B0).map((a) => a.investor).filter((i) => i.taxForm && !i.taxCert)[0] || liveOf(B0)[0].investor;
      const before = B0.chk.find((c) => c.id === 'tax').detail;
      const src = rec || { taxForm: me.taxForm, taxCert: me.taxCert };
      holder.taxForm = src.taxForm;
      if (src.taxCert) holder.taxCert = JSON.parse(JSON.stringify(src.taxCert));
      else delete holder.taxCert;
      const B = NS.audit.build(ws, pick.o, pick.pre.from, pick.pre.to);
      const chk = B.chk.find((c) => c.id === 'tax');
      const reg = B.list.find((s) => s.id === 'register');
      const col = reg.cols.findIndex((c) => c.h === 'Tax form');
      const r = reg.rows.find((x) => x[0] === holder.id);
      return { holder: { id: holder.id, title: holder.title }, status: chk.status, before, detail: chk.detail, items: chk.items, cell: r ? r[col] : '(no register row)' };
    },
    { id: invId, rec }
  );
  return { account, consoleRow, consoleDownload, audit };
}

/** Render a page of a PDF and count new ink against another inside a rectangle (points, y from the top). */
function inkBetween(fileA, fileB, r, dpi) {
  const k = dpi / 72;
  const a = gray(fileA, 1, dpi);
  const b = gray(fileB, 1, dpi);
  let n = 0;
  for (let y = Math.floor(r.top * k); y < Math.ceil((r.top + r.h) * k); y++) for (let x = Math.floor(r.x * k); x < Math.ceil((r.x + r.w) * k); x++) if (a.px[y * a.w + x] - b.px[y * b.w + x] > 80) n++;
  return n;
}

/** Base64 of a stored file, read in the page. */
const B64_IN_PAGE = `async (blob) => {
  if (!blob) return '';
  const u8 = new Uint8Array(await blob.arrayBuffer());
  let s = '';
  for (let k = 0; k < u8.length; k += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(k, k + 0x8000));
  return btoa(s);
}`;

/**
 * D-30 and research Pitfall 1: an investor finishes the official W-9 without signing it. The flow goes on, the record says
 * not signed, the PDF carries no signature and no caption, and every reader says "W-9 not signed"; the audit's tax-forms
 * check counts the investor as missing (the planner's choice: the sponsor sees it in the same list as no form).
 */
async function unsignedCase({ check, S }) {
  const A = await Lib.open(S);
  const page = A.page;
  const dir = path.join(OUT, 'unsigned');
  fs.mkdirSync(dir, { recursive: true });
  const portal = await Lib.setupPortal(S, A);
  const name = 'Marisol Okafor-Brandt';
  const email = 'marisol.okafor@example.com';
  const inv = await Lib.createInvitation(page, { name, email, type: 'individual', offeringId: portal.offeringId });
  await page.evaluate((t) => (location.hash = 'invite-' + t), inv.token);
  const w = await Lib.walk(page, { name, acc: 'yes', basis: 0, until: /Tax certification/ });
  check('the invited investor reaches the tax step', w.reached && w.at === 'Tax certification', w.seen);
  await Lib.submit(page);
  await page.waitForSelector('.ivf-tax-sign .es-doc-sign .es-page img', { timeout: 60000 });
  await Lib.finishTaxForm(page);
  const next = await Lib.heading(page);
  check('finishing the form without a signature moves on to the next step (D-30)', next === 'Distribution payments', next);
  const got = await page.evaluate(
    async ({ invId, b64src }) => {
      const NS = window.CVPortal;
      const ws = NS.state.ws;
      const b64 = eval(b64src);
      const i = ws.investors.find((x) => x.id === invId);
      const env = (ws.envelopes || []).find((e) => i.taxCert && e.id === i.taxCert.envelopeId);
      const docs = env ? (ws.docs || []).filter((d) => d.envelopeId === env.id) : [];
      return {
        taxForm: i.taxForm,
        taxCert: JSON.parse(JSON.stringify(i.taxCert || null)),
        overlays: NS.taxmaps['W-9 2024-03'].overlays,
        blank: NS.taxmaps['W-9 2024-03'].file,
        ndocs: docs.length,
        // plan 06-34: the finished form stays with its envelope (its completed copy), not as a Documents entry
        pdf: await b64(env && env.signedDocId ? await NS.ops.files.get(env.signedDocId) : null),
        filled: await b64(env ? await NS.ops.files.get(env.docId) : null),
        log: (ws.audit || []).filter((e) => e.record === invId).map((e) => `${e.action} :: ${e.detail}`)
      };
    },
    { invId: inv.investorId, b64src: B64_IN_PAGE }
  );
  const tc = got.taxCert || {};
  check('the record says W-9, not signed, no signer (taxCert.signed false)', got.taxForm === 'W-9' && tc.form === 'W-9' && tc.signed === false && tc.signedBy === '', { taxForm: got.taxForm, taxCert: tc });
  check('the change log says the form was completed without a signature', got.log.some((l) => /^Tax form completed without a signature :: /.test(l)), got.log.slice(-4));
  // Plan 06-34 (walkthrough-2 N1): this used to require one Documents entry, which listed the form under "Signed documents"
  // with a "_signed" file name although nobody signed it (the duplicate the walkthrough reported). A form finished without a
  // signature is not a signed document: it is not listed, and its finished copy stays with its envelope.
  check('the finished form is not listed in Documents (not signed), and its finished copy is kept with its envelope', got.ndocs === 0 && !!got.pdf, { ndocs: got.ndocs, pdf: !!got.pdf });
  if (got.pdf && got.filled) {
    const finFile = path.join(dir, 'finished.pdf');
    const filledFile = path.join(dir, 'filled.pdf');
    fs.writeFileSync(finFile, Buffer.from(got.pdf, 'base64'));
    fs.writeFileSync(filledFile, Buffer.from(got.filled, 'base64'));
    const R = await rects(got.blank);
    const capAt = wordsIn(words(finFile, 1), pts(got.overlays.caption, R.pw, R.ph), 1.5);
    check('no "Signed electronically" caption on the form', capAt === '' && !/Signed electronically/.test(text(finFile, 1, 1)), capAt);
    const ink = inkBetween(filledFile, finFile, pts(got.overlays.sign, R.pw, R.ph), 100);
    check('no signature ink in the sign place', ink === 0, ink);
  }
  const w2 = await Lib.walk(page, { name, acc: 'yes', basis: 0 });
  check('the rest of the onboarding goes on to the agreement', w2.reached, w2.seen);
  const done = await Lib.finishAgreement(page);
  check('the done screen does not say the W-9 is on file or signed', !/W-9 (on file|signed)/.test(done), done.slice(0, 400));
  await page.screenshot({ path: path.join(dir, 'unsigned-done.png'), fullPage: true });
  const R = await taxReaders(page, inv.investorId, null);
  await page.screenshot({ path: path.join(dir, 'unsigned-console.png'), fullPage: false });
  check('the investor’s Account page reads "W-9 not signed"', R.account === 'W-9 not signed', R.account);
  check('the console row reads "W-9 not signed", with no download', /W-9 not signed/.test(R.consoleRow) && !/W-9 signed/.test(R.consoleRow) && R.consoleDownload === 0, R.consoleRow.slice(0, 300));
  const au = R.audit;
  check('the audit register’s Tax form column reads "W-9 not signed"', au.cell === 'W-9 not signed', au);
  check('the audit’s tax-forms check lists the investor as missing: "W-9 not signed"', au.status === 'exception' && au.items.some((x) => x.indexOf(`${au.holder.title} (${au.holder.id}): W-9 not signed.`) === 0), au);
  const cnt = (t) => Number((/^W-9 or W-8 on file for (\d+) of \d+ investors\.$/.exec(t || '') || [])[1]);
  check('the check’s on-file count drops by one when the unsigned form replaces a form on file', cnt(au.detail) === cnt(au.before) - 1, { before: au.before, after: au.detail });
  check('no script error in the browser', A.errors.length === 0, A.errors);
  check('no request left the check server', A.net.external.length === 0, A.net.external);
  await A.context.close();
}

/** A legacy record (taxForm set, taxCert without a signed flag: the typed substitute certification) still reads as on file. */
async function legacyCase({ check, S }) {
  const A = await Lib.open(S);
  const page = A.page;
  await Lib.setupPortal(S, A);
  const id = await page.evaluate(() => {
    const ws = window.CVPortal.state.ws;
    const i = ws.investors.find((x) => x.onboarding.status === 'complete' && x.positions.length);
    return i ? i.id : '';
  });
  check('a sample investor holding a position', !!id, id);
  const rec = { taxForm: 'W-9', taxCert: { form: 'W-9', at: '2025-03-02T15:04:05.000Z', signedBy: 'Legacy Signer', tinLast4: '4321', backupWithholding: false } };
  await page.evaluate(
    ({ id, rec }) => {
      const NS = window.CVPortal;
      const i = NS.state.ws.investors.find((x) => x.id === id);
      i.taxForm = rec.taxForm;
      i.taxCert = rec.taxCert;
      NS.app.save(true);
    },
    { id, rec }
  );
  const R = await taxReaders(page, id, rec);
  check('the Account page reads "W-9 on file"', R.account === 'W-9 on file', R.account);
  check('the console row does not say not signed', !/not signed/.test(R.consoleRow), R.consoleRow.slice(0, 300));
  check('the audit register reads "W-9 on file"', R.audit.cell === 'W-9 on file', R.audit);
  check('the audit’s tax-forms check does not list the investor', !R.audit.items.some((x) => x.indexOf(`(${R.audit.holder.id})`) >= 0), R.audit.items);
  check('the check’s on-file count is unchanged', !!R.audit.detail && R.audit.detail === R.audit.before, { before: R.audit.before, after: R.audit.detail });
  check('no script error in the browser', A.errors.length === 0, A.errors);
  check('no request left the check server', A.net.external.length === 0, A.net.external);
  await A.context.close();
}

/* ---------- Plan 06-17 Task 2: empty answers, the taxpayer ID, backup withholding, the foreign path ---------- */

/** The W-9 page 1 fields an investor's answers go into (the requester is the firm, never an answer). */
const W9_ANSWER_FIELDS = ['f1_01[0]', 'f1_02[0]', 'f1_05[0]', 'f1_06[0]', 'Address_ReadOrder[0].f1_07[0]', 'Address_ReadOrder[0].f1_08[0]', 'f1_10[0]', 'f1_11[0]', 'f1_12[0]', 'f1_13[0]', 'f1_14[0]', 'f1_15[0]'];

/** The flow's current W-9 envelope and its filled form, read in the page: { envId, docId, filled (base64), taxCert, taxForm }. */
async function flowTaxEnv(page, invId) {
  return page.evaluate(
    async ({ invId, b64src }) => {
      const NS = window.CVPortal;
      const ws = NS.state.ws;
      const b64 = eval(b64src);
      const i = ws.investors.find((x) => x.id === invId);
      const fl = i.onboarding.flow || {};
      const id = fl.taxEnvelopeId || (i.taxCert && i.taxCert.envelopeId);
      const env = (ws.envelopes || []).find((e) => e.id === id);
      const doc = env ? (ws.docs || []).find((d) => d.envelopeId === env.id) : null;
      return {
        envId: env ? env.id : '',
        docId: env ? env.docId : '',
        filled: await b64(env ? await NS.ops.files.get(env.docId) : null),
        // plan 06-34: the finished copy is read from its envelope (a form finished without a signature is not listed in
        // Documents any more; a signed form's listing shares this same file)
        finished: await b64(env && env.signedDocId ? await NS.ops.files.get(env.signedDocId) : doc ? await NS.ops.files.get(doc.id) : null),
        debug: env ? { status: env.status, signedDocId: env.signedDocId || '', voidReason: env.voidReason || '', fl: fl.taxEnvelopeId || '' } : { none: id },
        taxForm: i.taxForm || '',
        taxCert: JSON.parse(JSON.stringify(i.taxCert || null)),
        blank: NS.taxmaps['W-9 2024-03'].file,
        overlays: NS.taxmaps['W-9 2024-03'].overlays
      };
    },
    { invId, b64src: B64_IN_PAGE }
  );
}

/** The visible inputs of the step form, by id. */
const visibleInputs = (page) =>
  page.evaluate(() => {
    const f = document.querySelector('.ivf-form');
    const vis = (el) => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
    return f ? Array.from(f.querySelectorAll('input, select, textarea')).filter((el) => el.type !== 'hidden' && vis(el)).map((el) => el.id || el.name) : [];
  });

/** A fresh portal with an invited investor at the tax step (answers: extra walk answers). */
async function toTaxStep(S, A, who, answers) {
  const page = A.page;
  const portal = await Lib.setupPortal(S, A);
  const inv = await Lib.createInvitation(page, { name: who.name, email: who.email, type: 'individual', offeringId: portal.offeringId });
  if (who.taxType) {
    await page.evaluate(
      ({ id, t }) => {
        const NS = window.CVPortal;
        NS.state.ws.investors.find((x) => x.id === id).taxType = t;
        NS.app.save(true);
      },
      { id: inv.investorId, t: who.taxType }
    );
  }
  await page.evaluate((t) => (location.hash = 'invite-' + t), inv.token);
  const w = await Lib.walk(page, Object.assign({ name: who.name, acc: 'yes', basis: 0, until: /Tax certification/ }, answers || {}));
  return { inv, w, portal };
}

/**
 * D-30: every tax answer emptied ("Change your answers"), Continue and Finish still move on, and the form's answer fields
 * stay empty.
 */
async function emptyCase({ check, S }) {
  const A = await Lib.open(S);
  const page = A.page;
  const dir = path.join(OUT, 'empty');
  fs.mkdirSync(dir, { recursive: true });
  const name = 'Tomasz Ellery-Nakamura';
  const { inv, w } = await toTaxStep(S, A, { name, email: 'tomasz.ellery@example.com' });
  check('the investor reaches the tax step', w.reached && w.at === 'Tax certification' && w.errors.length === 0, { seen: w.seen, errors: w.errors });
  // a reload between the steps: the taxpayer ID typed at Investor information is no longer in memory (T-06-35), so the
  // number field is empty like every other answer (with the number in memory, its field says "Leave empty to keep it")
  await page.reload();
  await page.waitForSelector('[data-action="ivf-taxedit"]', { timeout: 30000 });
  await page.click('[data-action="ivf-taxedit"]');
  await page.waitForSelector('#ob-w9Name', { timeout: 10000 });
  const shown = await visibleInputs(page);
  for (const id of ['ob-w9Name', 'ob-w9Street', 'ob-w9City', 'ob-tin', 'ob-w9Exempt', 'ob-w9Fatca']) if (await page.locator('#' + id).count()) await page.fill('#' + id, '');
  if (await page.locator('#ob-backup').count()) await page.uncheck('#ob-backup');
  await page.screenshot({ path: path.join(dir, 'empty-answers.png'), fullPage: true });
  await Lib.submit(page);
  const errs = await Lib.fieldErrors(page);
  check('Continue with every answer empty shows no error', errs.length === 0, { errs, shown });
  await page.waitForSelector('.ivf-tax-sign .es-doc-sign .es-page img', { timeout: 60000 }).catch(() => {});
  const made = await flowTaxEnv(page, inv.investorId);
  check('Continue built the form to sign', !!made.envId && !!made.filled, made.envId);
  if (made.filled) {
    const filledFile = path.join(dir, 'filled.pdf');
    fs.writeFileSync(filledFile, Buffer.from(made.filled, 'base64'));
    const R = await rects(made.blank);
    const W1 = words(filledFile, 1);
    const printed = W9_ANSWER_FIELDS.map((f) => [f, wordsIn(W1, R.of[W9 + f], 0.5)]).filter((x) => x[1] !== '');
    check('every answer field of the form stays empty (name, business name, exemptions, address, city, accounts, SSN, EIN)', printed.length === 0, printed);
  }
  if (made.envId) await Lib.finishTaxForm(page);
  const next = await Lib.heading(page);
  check('Finish without a signature moves on to the next step', next === 'Distribution payments', next);
  const after = await flowTaxEnv(page, inv.investorId);
  check('the record says W-9 not signed, no taxpayer ID digits', after.taxForm === 'W-9' && after.taxCert && after.taxCert.signed === false && after.taxCert.tinLast4 === '', after.taxCert);
  check('no script error in the browser', A.errors.length === 0, A.errors);
  check('no request left the check server', A.net.external.length === 0, A.net.external);
  await A.context.close();
}

/**
 * Research Pitfall 2, T-06-38: the full taxpayer ID lives in this page's memory from Investor information until the form is
 * built, then only inside the form. Same session: the number fills the form. Back from the form, and after a reload, the
 * tax step asks for it again (not required). Afterwards no saved answer, record field, envelope field, change-log entry,
 * console message, local or session storage entry holds more than its last four digits.
 */
async function tinCase({ check, S }) {
  const A = await Lib.open(S);
  const page = A.page;
  const dir = path.join(OUT, 'tin');
  fs.mkdirSync(dir, { recursive: true });
  const msgs = [];
  page.on('console', (m) => msgs.push(m.text()));
  const SSN = '468023917';
  // the number in every way it can be written, and every piece of it longer than its last four digits
  const forbidden = [/468[-\s.]?02[-\s.]?3917/, /468[-\s.]?02/, /02[-\s.]?3917/, /8023917/, /680239/];
  const dump = () =>
    page.evaluate(() => {
      const ls = Object.keys(localStorage).map((k) => `${k}=${localStorage.getItem(k)}`);
      const ss = Object.keys(sessionStorage).map((k) => `${k}=${sessionStorage.getItem(k)}`);
      return { ws: JSON.stringify(window.CVPortal.state.ws), ls: ls.join('\n'), ss: ss.join('\n') };
    });
  const hits = (t) => forbidden.filter((re) => re.test(t)).map(String);
  const name = 'Ingrid Solberg-Achebe';
  const portalPre = await Lib.setupPortal(S, A);
  const pre = await dump();
  check('before anything is typed, no piece of the test number is in the workspace or storage (the search is meaningful)', hits(pre.ws + pre.ls + pre.ss).length === 0, hits(pre.ws + pre.ls + pre.ss));
  const inv = await Lib.createInvitation(page, { name, email: 'ingrid.solberg@example.com', type: 'individual', offeringId: portalPre.offeringId });
  await page.evaluate((t) => (location.hash = 'invite-' + t), inv.token);
  const w = await Lib.walk(page, {
    name,
    acc: 'yes',
    basis: 0,
    until: /Tax certification/,
    onFilled: async (hd) => {
      if (/Investor information/.test(hd)) await page.fill('#ob-tin', '468-02-3917');
    }
  });
  check('the investor reaches the tax step', w.reached && w.at === 'Tax certification', w.seen);
  const mid = await dump();
  check('between the steps nothing saved holds more than the last four digits', hits(mid.ws + mid.ls + mid.ss).length === 0, hits(mid.ws + mid.ls + mid.ss));
  check('in the same session the tax step does not ask for the number (it is in memory)', (await visibleInputs(page)).indexOf('ob-tin') < 0, await visibleInputs(page));
  await Lib.submit(page);
  await page.waitForSelector('.ivf-tax-sign .es-doc-sign .es-page img', { timeout: 60000 });
  const first = await flowTaxEnv(page, inv.investorId);
  const R = await rects(first.blank);
  if (first.filled) {
    const f1 = path.join(dir, 'same-session.pdf');
    fs.writeFileSync(f1, Buffer.from(first.filled, 'base64'));
    const W1 = words(f1, 1);
    const ssn = ['f1_11[0]', 'f1_12[0]', 'f1_13[0]'].map((f) => wordsIn(W1, R.of[W9 + f], 1).replace(/\s+/g, '')).join('/');
    check('the number typed at Investor information fills the form in the same session', ssn === '468/02/3917', ssn);
  } else check('the number typed at Investor information fills the form in the same session', false, 'no form');
  const built = await dump();
  check('once the form is built nothing saved holds more than the last four digits', hits(built.ws + built.ls + built.ss).length === 0, hits(built.ws + built.ls + built.ss));
  await page.click('.ivf-tax-sign [data-action="ivf-taxanswers"]');
  await page.waitForSelector('.ivf-form h1', { timeout: 10000 });
  await page.waitForTimeout(300);
  check('Back from the form: the number left memory when the form was built, so the step asks for it', (await visibleInputs(page)).indexOf('ob-tin') >= 0, await visibleInputs(page));
  await page.reload();
  await page.waitForSelector('.ivf-form h1', { timeout: 30000 });
  await page.waitForTimeout(400);
  const hd = await Lib.heading(page);
  check('after a reload the flow is back on the tax step and asks for the number', hd === 'Tax certification' && (await visibleInputs(page)).indexOf('ob-tin') >= 0, { hd, inputs: await visibleInputs(page) });
  await page.screenshot({ path: path.join(dir, 'tin-asked-again.png'), fullPage: true });
  await Lib.submit(page);
  const errs = await Lib.fieldErrors(page);
  check('the number is not required: Continue with it empty builds the form', errs.length === 0, errs);
  await page.waitForSelector('.ivf-tax-sign .es-doc-sign .es-page img', { timeout: 60000 });
  const second = await flowTaxEnv(page, inv.investorId);
  if (second.filled) {
    const f2 = path.join(dir, 'after-reload.pdf');
    fs.writeFileSync(f2, Buffer.from(second.filled, 'base64'));
    const W2 = words(f2, 1);
    const ssn2 = ['f1_11[0]', 'f1_12[0]', 'f1_13[0]'].map((f) => wordsIn(W2, R.of[W9 + f], 1)).join('');
    check('the form built after the reload has no SSN', ssn2 === '', ssn2);
  }
  const gone = await page.evaluate(async (id) => !(await window.CVPortal.ops.files.get(id)), first.docId);
  check('the earlier unsigned form that held the number is deleted from the file store', second.envId !== first.envId && gone, { first: first.envId, second: second.envId, gone });
  await Lib.finishTaxForm(page);
  check('finishing moves on', (await Lib.heading(page)) === 'Distribution payments', await Lib.heading(page));
  const end = await dump();
  const log = await page.evaluate((id) => (window.CVPortal.state.ws.audit || []).filter((e) => e.record === id).map((e) => `${e.action} :: ${e.detail}`), inv.investorId);
  check('afterwards the whole workspace JSON holds no piece of the number longer than its last four digits', hits(end.ws).length === 0, hits(end.ws));
  check('afterwards local and session storage hold none', hits(end.ls + end.ss).length === 0, hits(end.ls + end.ss));
  check('no change-log entry holds it', hits(log.join('\n')).length === 0, log.filter((l) => /3917/.test(l)));
  check('no console message held it', hits(msgs.join('\n')).length === 0, msgs.filter((m) => hits(m).length));
  check('the record keeps the last four digits only', /"tinLast4":"3917"/.test(end.ws), (end.ws.match(/"tinLast4":"[^"]*"/g) || []).slice(0, 5));
  void SSN;
  check('no script error in the browser', A.errors.length === 0, A.errors);
  check('no request left the check server', A.net.external.length === 0, A.net.external);
  await A.context.close();
}

/**
 * Backup withholding: the tick ("Change your answers") crosses out certification item 2 with a drawn line along each
 * printed line at the map's strike2 strokes (ink there against the blank form; none there in a form built without it),
 * and the record keeps taxCert.backupWithholding true.
 */
async function backupCase({ check, S }) {
  const A = await Lib.open(S);
  const page = A.page;
  const dir = path.join(OUT, 'backup');
  fs.mkdirSync(dir, { recursive: true });
  const name = 'Odalys Varga-Whitcombe';
  const { inv, w } = await toTaxStep(S, A, { name, email: 'odalys.varga@example.com' });
  check('the investor reaches the tax step', w.reached && w.at === 'Tax certification', w.seen);
  await page.click('[data-action="ivf-taxedit"]');
  await page.waitForSelector('#ob-backup', { timeout: 10000 });
  await page.check('#ob-backup');
  await Lib.submit(page);
  await page.waitForSelector('.ivf-tax-sign .es-doc-sign .es-page img', { timeout: 60000 });
  await page.screenshot({ path: path.join(dir, 'backup-signing.png'), fullPage: true });
  const made = await flowTaxEnv(page, inv.investorId);
  // the same form without the tick, built by the portal's own fill
  const plain = await page.evaluate(
    async ({ b64src }) => {
      const NS = window.CVPortal;
      const b64 = eval(b64src);
      return b64(await NS.taxforms.prepare('W-9 2024-03', { name: 'Odalys Varga-Whitcombe', individual: true }));
    },
    { b64src: B64_IN_PAGE }
  );
  const R = await rects(made.blank);
  const blankFile = path.join(dir, 'blank.pdf');
  fs.copyFileSync(path.join(ROOT, made.blank), blankFile);
  const withFile = path.join(dir, 'with-backup.pdf');
  const plainFile = path.join(dir, 'without-backup.pdf');
  fs.writeFileSync(withFile, Buffer.from(made.filled || '', 'base64'));
  fs.writeFileSync(plainFile, Buffer.from(plain || '', 'base64'));
  const st = made.overlays.strike2;
  const DPI = 100;
  const band = (s) => ({ x: s.x0 * R.pw, top: s.y * R.ph - 1.2, w: (s.x1 - s.x0) * R.pw, h: 2.4 });
  const lenPx = (s) => (s.x1 - s.x0) * R.pw * (DPI / 72);
  const withInk = st.lines.map((s) => inkBetween(blankFile, withFile, band(s), DPI));
  const plainInk = st.lines.map((s) => inkBetween(blankFile, plainFile, band(s), DPI));
  check('a line is drawn along each printed line of item 2 at the strike2 strokes', st.lines.every((s, n) => withInk[n] > 0.25 * lenPx(s)), { ink: withInk, lengthsPx: st.lines.map((s) => Math.round(lenPx(s))) });
  check('a form without the tick has no ink there', plainInk.every((n) => n === 0), plainInk);
  // nothing drawn between the strokes (the cross-out is lines, not a box)
  const gaps = [0, 1].map((n) => ({ x0: Math.max(st.lines[n].x0, st.lines[n + 1].x0), x1: Math.min(st.lines[n].x1, st.lines[n + 1].x1), y: (st.lines[n].y + st.lines[n + 1].y) / 2 }));
  const gapInk = gaps.map((g) => inkBetween(blankFile, withFile, { x: g.x0 * R.pw, top: g.y * R.ph - 0.6, w: (g.x1 - g.x0) * R.pw, h: 1.2 }, DPI));
  check('no ink between the strokes', gapInk.every((n) => n < 5), gapInk);
  await Lib.finishTaxForm(page);
  const after = await flowTaxEnv(page, inv.investorId);
  check('the record keeps taxCert.backupWithholding true', !!after.taxCert && after.taxCert.backupWithholding === true, after.taxCert);
  if (after.finished) {
    const finFile = path.join(dir, 'finished.pdf');
    fs.writeFileSync(finFile, Buffer.from(after.finished, 'base64'));
    const finInk = st.lines.map((s) => inkBetween(blankFile, finFile, band(s), DPI));
    check('the stored finished form keeps the cross-out', st.lines.every((s, n) => finInk[n] > 0.25 * lenPx(s)), finInk);
  } else check('the stored finished form keeps the cross-out', false, { stored: 'none', envId: after.envId, docId: after.docId, taxCert: after.taxCert, debug: after.debug });
  check('no script error in the browser', A.errors.length === 0, A.errors);
  check('no request left the check server', A.net.external.length === 0, A.net.external);
  await A.context.close();
}

/* ---------- Plan 06-18: the official W-8BEN for a foreign individual (D-01, D-04, D-06, D-09) ---------- */

/** A foreign individual invited by the sponsor, walked to the tax step with a German home address (at: extra answers). */
async function toW8Step(S, A, who, at) {
  const page = A.page;
  return toTaxStep(S, A, Object.assign({ taxType: 'foreign-individual' }, who), {
    profile: at && at.dob ? { dob: at.dob } : undefined,
    onFilled: async (hd) => {
      if (!/Investor information/.test(hd)) return;
      await page.selectOption('#ob-country', (at && at.country) || 'Germany');
      await page.waitForTimeout(200);
      if (await page.locator('input[name="ob-citizen"][value="other"]').count()) await page.check('input[name="ob-citizen"][value="other"]');
      await page.fill('#ob-street', (at && at.street) || 'Königsallee 27');
      await page.fill('#ob-city', (at && at.city) || 'Düsseldorf');
      await page.fill('#ob-st', '');
      await page.fill('#ob-zip', (at && at.zip) || '40212');
    }
  });
}

/** The flow's current W-8BEN envelope and the investor record, read in the page. */
async function flowW8(page, invId) {
  return page.evaluate(
    async ({ invId, b64src }) => {
      const NS = window.CVPortal;
      const ws = NS.state.ws;
      const b64 = eval(b64src);
      const i = ws.investors.find((x) => x.id === invId);
      const fl = i.onboarding.flow || {};
      const env = (ws.envelopes || []).find((e) => e.id === fl.taxEnvelopeId);
      const doc = env ? (ws.docs || []).find((d) => d.envelopeId === env.id) : null;
      const map = NS.taxmaps['W-8BEN 2021-10'];
      return {
        envId: env ? env.id : '',
        env: env ? JSON.parse(JSON.stringify(env)) : null,
        docId: env ? env.docId : '',
        filled: await b64(env ? await NS.ops.files.get(env.docId) : null),
        finished: await b64(doc ? await NS.ops.files.get(doc.id) : null),
        docs: env ? JSON.parse(JSON.stringify((ws.docs || []).filter((d) => d.envelopeId === env.id))) : [],
        taxForm: i.taxForm || '',
        taxCert: JSON.parse(JSON.stringify(i.taxCert || null)),
        title: i.title,
        blank: map.file,
        overlays: map.overlays,
        today: NS.dates.today(),
        log: (ws.audit || []).filter((e) => e.record === invId).map((e) => `${e.action} :: ${e.detail}`),
        all: JSON.stringify(ws) + JSON.stringify(Object.keys(localStorage).map((k) => localStorage.getItem(k))) + JSON.stringify(Object.keys(sessionStorage).map((k) => sessionStorage.getItem(k)))
      };
    },
    { invId, b64src: B64_IN_PAGE }
  );
}

/** Adopt a signature on the tax step's embedded form (consent first when it is asked). */
const signTaxForm = (sigFid) => async (pg) => {
  if (await pg.locator('#es-consent-box').count()) {
    await pg.check('#es-consent-box');
    await pg.click('[data-action="es-consent"]');
    await pg.waitForSelector('.ivf-tax-sign .es-doc-sign .es-page img', { timeout: 30000 });
  }
  await signField(pg, sigFid);
};

/** Each W-8BEN field (by its last name part) and what prints inside its own rectangle on page 1. */
const w8Printed = (W1, R, names) => names.map((f) => [f, wordsIn(W1, R.of[W8 + f], 1)]);

/**
 * D-01, D-04, D-06 (plan 06-18): "Zoë Müller-Łukasz", citizen and resident of Germany, invited as a foreign individual,
 * walks to the tax step, which asks only for her foreign tax ID (or the not-required tick). Continue fills the official
 * W-8BEN from what onboarding knows; she signs it on the page and moves on. The signed copy is read back field by field.
 */
// spec (plan 06-24, so the owner set runs every check of this case on its own answers): { id, name, email, ftin, at:
// { country (a treaty country of the list), street, city, zip, dob, citizenship (plan 06-26: chosen on the tax step; the
// country of residence when not given) } }; the defaults are this case's own answers. Plan 06-26: this case's own investor
// lives in Germany and is a citizen of Austria, so line 2 carries the country she chose, never the one where she lives,
// and line 9 (the treaty country) still follows her residence.
const foreignIndividual = foreignIndividualCase({ id: 'foreign-individual', name: 'Zoë Müller-Łukasz', email: 'zoe.muller-lukasz@example.com', ftin: '12345678901', at: { citizenship: 'Austria' } });
function foreignIndividualCase(spec) {
  return async ({ check, S }) => {
  const A = await Lib.open(S, { context: { acceptDownloads: true } });
  const page = A.page;
  const dir = path.join(OUT, spec.id);
  fs.mkdirSync(dir, { recursive: true });
  const name = spec.name;
  const email = spec.email;
  const FTIN = spec.ftin;
  const at = Object.assign({ country: 'Germany', street: 'Königsallee 27', city: 'Düsseldorf', zip: '40212', dob: '1980-04-02' }, spec.at || {});
  const C = at.country;
  const CIT = at.citizenship || C;
  const { inv, w } = await toW8Step(S, A, { name, email }, at);
  check('the invited foreign individual reaches the tax step', w.reached && w.at === 'Tax certification' && w.errors.length === 0, { seen: w.seen, errors: w.errors });
  const screens = [await Lib.screenText(page)];
  const shown = await visibleInputs(page);
  const lede = await page.evaluate(() => Array.from(document.querySelectorAll('.ivf-form p.lede')).map((x) => x.innerText).join(' '));
  await page.screenshot({ path: path.join(dir, `${spec.id}-answers.png`), fullPage: true });
  // plan 06-26 (owner decision on the verification's human item 2): the citizenship is asked, never copied from the residence
  const citPick = await page.locator('#ob-w8Citizen').inputValue().catch(() => '(no country of citizenship asked)');
  check('the tax step asks the country of citizenship (one country choice, nothing chosen: the investor gave none earlier), then the foreign tax ID or its tick', JSON.stringify(shown) === JSON.stringify(['ob-w8Citizen', 'ob-ftin', 'ob-noFtin']) && citPick === '', { shown, citPick });
  check('the step says the form is the W-8BEN, filled in from the answers, and no sentence takes the country where the investor lives as the citizenship', /Form W-8BEN is filled in from your answers/.test(lede) && !/where you live, as your country of citizenship/.test(lede), lede);
  if (citPick === '') await page.selectOption('#ob-w8Citizen', CIT);
  check('the button goes to the form', /Continue to the form/.test(await page.locator('.ivf-form button[type=submit]').innerText()), await page.locator('.ivf-form button[type=submit]').innerText());
  await page.fill('#ob-ftin', FTIN);
  await Lib.submit(page);
  await page.waitForSelector('.ivf-tax-sign .es-doc-sign .es-page img', { timeout: 60000 });
  await page.waitForTimeout(400);
  check('the signing view keeps the step heading', (await Lib.heading(page)) === 'Tax certification', await Lib.heading(page));
  const made = await flowW8(page, inv.investorId);
  check('Continue made a tax envelope for the W-8BEN (Rev. October 2021) with this investor as its one signer', !!made.env && made.env.kind === 'tax' && made.env.taxForm.form === 'W-8BEN' && made.env.taxForm.revision === 'Rev. October 2021' && made.env.signers.length === 1 && made.env.signers[0].investorId === inv.investorId, made.env && { kind: made.env.kind, taxForm: made.env.taxForm });
  check('the envelope title is "Form W-8BEN - <name>"', !!made.env && made.env.title === `Form W-8BEN - ${name}`, made.env && made.env.title);
  check('the full foreign tax ID is not saved anywhere once the form is built', made.all.indexOf(FTIN) < 0);
  screens.push(await Lib.screenText(page));
  await page.screenshot({ path: path.join(dir, `${spec.id}-signing.png`), fullPage: true });
  const sigFid = made.env.fields.find((f) => f.type === 'signature').id;
  await Lib.finishTaxForm(page, signTaxForm(sigFid));
  const next = await Lib.heading(page);
  check('finishing moves on to the next step', next === 'Distribution payments', next);
  screens.push(await Lib.screenText(page));

  const got = await flowW8(page, inv.investorId);
  const tc = got.taxCert || {};
  const year = Number(got.today.slice(0, 4));
  check('investor.taxForm is W-8BEN', got.taxForm === 'W-8BEN', got.taxForm);
  check(
    'investor.taxCert keeps form, revision, envelope, time, signed, signer, tax residence, FTIN last four, treaty country and validUntil',
    tc.form === 'W-8BEN' && tc.revision === 'Rev. October 2021' && tc.envelopeId === made.envId && /^\d{4}-\d{2}-\d{2}T/.test(tc.at || '') && tc.signed === true && tc.signedBy === name && tc.country === C && tc.ftinLast4 === FTIN.slice(-4) && tc.noFtin === false && tc.treatyCountry === C,
    tc
  );
  check(`investor.taxCert keeps the country of citizenship the investor chose (${CIT}), so a later W-8BEN starts from it`, tc.citizenship === CIT, tc.citizenship);
  check(`validUntil is 31 December of the third calendar year after signing (${year + 3}-12-31)`, tc.validUntil === `${year + 3}-12-31`, tc.validUntil);
  check('the change log says the tax form was signed', got.log.some((l) => /^Tax form signed :: .*W-8BEN/.test(l)), got.log.slice(-4));
  check('no saved workspace, storage or change-log entry holds the full foreign tax ID', got.all.indexOf(FTIN) < 0 && !got.log.some((l) => l.indexOf(FTIN) >= 0));
  const doc = got.docs[0] || {};
  check('one Documents entry for the signed W-8BEN, category Tax, for this investor alone', got.docs.length === 1 && doc.cat === 'Tax' && JSON.stringify(doc.investors) === JSON.stringify([inv.investorId]), got.docs);
  const signedFile = path.join(dir, 'signed.pdf');
  const filledFile = path.join(dir, 'filled.pdf');
  const signed = Buffer.from(got.finished || '', 'base64');
  fs.writeFileSync(signedFile, signed);
  fs.writeFileSync(filledFile, Buffer.from(got.filled || '', 'base64'));
  check('the stored file is the sealed signed copy', !!got.env && got.env.sha256Signed === sha(signed), { env: got.env && got.env.sha256Signed, file: sha(signed) });
  if (!signed.length) {
    check('the signed copy could be read', false, 'no stored file');
    await A.context.close();
    return;
  }
  const sPdf = await PL.PDFDocument.load(signed, { updateMetadata: false });
  check('zero form fields in the signed copy', sPdf.getForm().getFields().length === 0, sPdf.getForm().getFields().length);
  check('the certificate page follows the one form page', sPdf.getPageCount() > 1 && /Certificate of completion/.test(text(signedFile, 2)), sPdf.getPageCount());
  certNames(check, signedFile, 2, 'W-8BEN');
  const R = await rects(got.blank);
  const W1 = words(signedFile, 1);
  [
    [name, 'f_1[0]', 'line 1 name'],
    [CIT, 'f_2[0]', 'line 2 country of citizenship (the country chosen)'],
    [at.street, 'f_3[0]', 'line 3 street'],
    [`${at.city} ${at.zip}`, 'f_4[0]', 'line 3 city line'],
    [C, 'f_5[0]', 'line 3 country'],
    [FTIN, 'f_10[0]', 'line 6a foreign tax ID'],
    [mmddyyyy(at.dob), 'f_12[0]', 'line 8 date of birth (MM-DD-YYYY)'],
    [C, 'f_13[0]', 'line 9 treaty country (the country of residence)'],
    [name, 'f_21[0]', 'Part III print name']
  ].forEach(([want, f, what]) => {
    const at = wordsIn(W1, R.of[W8 + f], 1);
    check(`${what}: "${want}" prints inside its own field`, at === want, { field: f, inside: at });
  });
  const empty = w8Printed(W1, R, ['f_6[0]', 'f_7[0]', 'f_8[0]', 'f_9[0]', 'f_11[0]', 'f_14[0]', 'f_15[0]', 'f_16[0]', 'f_17[0]', 'f_18[0]']).filter((x) => x[1] !== '');
  check('nothing prints in the mailing address, U.S. TIN, reference or line 10 fields (only under "Change your answers")', empty.length === 0, empty);
  check(`"${name}" prints exactly`, text(signedFile, 1, 1).indexOf(name) >= 0);
  const blankFile = path.join(dir, 'blank.pdf');
  fs.copyFileSync(path.join(ROOT, got.blank), blankFile);
  const inner = (f) => {
    const r = R.of[W8 + f];
    return { x: r.x + 2, top: r.top + 2, w: r.w - 4, h: r.h - 4 };
  };
  const boxes = ['c1_01[0]', 'c1_02[0]'].map((f) => inkBetween(blankFile, signedFile, inner(f), 100));
  check('the 6b (FTIN not required) box and the capacity box stay unticked', boxes.every((n) => n === 0), boxes);
  const wantDate = mmddyyyy(got.today);
  check(`the date at the form's Date place reads today as MM-DD-YYYY (${wantDate})`, wordsIn(W1, R.of[W8 + 'Date[0]'], 1) === wantDate, wordsIn(W1, R.of[W8 + 'Date[0]'], 1));
  const signedAt = got.env.signers[0].signedAt || '';
  const cap = `Signed electronically ${signedAt.slice(0, 10)} ${signedAt.slice(11, 16)} UTC`;
  const capAt = wordsIn(W1, pts(got.overlays.caption, R.pw, R.ph), 1.5);
  check('"Signed electronically <date time> UTC" in the caption place, dated today (UTC)', capAt === cap && signedAt.slice(0, 10) === new Date().toISOString().slice(0, 10), { want: cap, got: capAt });
  const ink = inkBetween(filledFile, signedFile, pts(got.overlays.sign, R.pw, R.ph), 100);
  check('the signature ink lies inside the sign place', ink > 60, ink);

  if (spec.finish) await spec.finish({ page, check, dir, id: spec.id });
  // the sponsor's investor list: "W-8BEN signed <date>, valid until <date>"
  await page.evaluate(() => {
    window.CVPortal.state.role = 'sponsor';
  });
  await Lib.consoleRoute(page, 'console-investors', '.cs-tbl');
  const row = page.locator('table.cs-tbl:has(th:text-is("Paid by")) tbody tr', { hasText: email }).first();
  const rowText = (await row.innerText().catch(() => '')).replace(/\s+/g, ' ');
  await row.scrollIntoViewIfNeeded().catch(() => {});
  await page.screenshot({ path: path.join(dir, `${spec.id}-console.png`), fullPage: false });
  const typeCell = (await row.locator('td').first().innerText().catch(() => '')).trim();
  check('the console type column shows the investor type the sponsor chose (D-09): "Foreign individual", not "Individual"', typeCell === 'Foreign individual', typeCell);
  check(`the console row reads "W-8BEN signed <date>, valid until Dec 31, ${year + 3}"`, new RegExp(`W-8BEN signed [A-Z][a-z]+ \\d{1,2}, ${year}, valid until Dec 31, ${year + 3}`).test(rowText), rowText.slice(0, 300));
  let dlSha = '';
  try {
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), row.locator('[data-action="kyc-iv-file"]').first().click()]);
    dlSha = sha(fs.readFileSync(await dl.path()));
  } catch (e) {
    dlSha = String(e.message || e).slice(0, 200);
  }
  check('the console download is the stored signed copy (same SHA-256)', dlSha === sha(signed), { download: dlSha, stored: sha(signed) });
  const scr = Lib.leakCheck(screens.join('\n'));
  check('white label: no vendor name or forbidden word on the tax screens', scr.ok, scr.hits);
  check('no script error in the browser', A.errors.length === 0, A.errors);
  check('no request left the check server', A.net.external.length === 0, A.net.external);
  await A.context.close();
  };
}

/**
 * D-30 (plan 06-17, met by plan 06-18): a foreign individual now reaches the official W-8BEN; Continue with nothing filled
 * builds the form, Finish without a signature moves on, and the record says W-8BEN not signed.
 */
async function foreignCase({ check, S }) {
  const A = await Lib.open(S);
  const page = A.page;
  const name = 'Zoë Albrecht-Moreau';
  const { inv, w } = await toW8Step(S, A, { name, email: 'zoe.albrecht@example.com' });
  check('the foreign individual reaches the tax step', w.reached && w.at === 'Tax certification', { seen: w.seen, errors: w.errors });
  const v = await page.evaluate(() => document.querySelector('.ivf-form').innerText);
  check('the step leads to the official W-8BEN', /Form W-8BEN is filled in from your answers/.test(v), v.slice(0, 200));
  await Lib.submit(page);
  const errs = await Lib.fieldErrors(page);
  check('Continue with nothing filled shows no error and builds the form', errs.length === 0, errs);
  await page.waitForSelector('.ivf-tax-sign .es-finish', { timeout: 60000 }).catch(() => {});
  if (await page.locator('.ivf-tax-sign .es-finish').count()) await Lib.finishTaxForm(page);
  const hd = await Lib.heading(page);
  check('Finish without a signature moves on', hd === 'Distribution payments', hd);
  const rec = await page.evaluate((id) => {
    const i = window.CVPortal.state.ws.investors.find((x) => x.id === id);
    return { taxForm: i.taxForm, taxCert: JSON.parse(JSON.stringify(i.taxCert || null)), log: (window.CVPortal.state.ws.audit || []).filter((e) => e.record === id).map((e) => `${e.action} :: ${e.detail}`) };
  }, inv.investorId);
  check('the record says W-8BEN, not signed, no validity date', rec.taxForm === 'W-8BEN' && !!rec.taxCert && rec.taxCert.signed === false && rec.taxCert.signedBy === '' && !!rec.taxCert.envelopeId && !rec.taxCert.validUntil, rec.taxCert);
  check('the change log says it was completed without a signature', !rec.log.some((l) => /^Tax form signed/.test(l)) && rec.log.some((l) => /^Tax form completed without a signature :: .*W-8BEN/.test(l)), rec.log.slice(-3));
  check('no script error in the browser', A.errors.length === 0, A.errors);
  check('no request left the check server', A.net.external.length === 0, A.net.external);
  await A.context.close();
}

/* ---------- Plan 06-18 Task 2: the not-required tick, and an edited answer always reaching the form ---------- */

/** The flow's tax envelopes for one investor (kind tax, that investor the signer), oldest first, read in the page. */
async function taxEnvelopes(page, invId) {
  return page.evaluate(async (invId) => {
    const NS = window.CVPortal;
    const ws = NS.state.ws;
    const i = ws.investors.find((x) => x.id === invId);
    const list = (ws.envelopes || []).filter((e) => e.kind === 'tax' && e.signers.some((s) => s.investorId === invId));
    const out = [];
    for (const e of list) {
      const docs = [];
      for (const d of (ws.docs || []).filter((x) => x.envelopeId === e.id)) docs.push({ id: d.id, cat: d.cat, file: !!(d.id && (await NS.ops.files.get(d.id).catch(() => null))) });
      out.push({
        id: e.id,
        status: e.status,
        voidReason: e.voidReason || '',
        files: { doc: !!(e.docId && (await NS.ops.files.get(e.docId).catch(() => null))), work: e.workDocId ? !!(await NS.ops.files.get(e.workDocId).catch(() => null)) : null },
        docs
      });
    }
    return { list: out, taxCert: JSON.parse(JSON.stringify(i.taxCert || null)), flowEnv: (i.onboarding.flow || {}).taxEnvelopeId || '' };
  }, invId);
}

/** The words printed inside one field of page 1 of a stored filled form (base64), by the field's full name. */
async function printedIn(b64, dir, file, blank, fieldName) {
  const f = path.join(dir, file);
  fs.writeFileSync(f, Buffer.from(b64 || '', 'base64'));
  if (!b64) return '(no form)';
  const R = await rects(blank);
  return wordsIn(words(f, 1), R.of[fieldName], 1);
}

/** Line 6b: the foreign individual ticks "not legally required"; the form has the 6b box ticked and no FTIN. */
async function noFtinCase({ check, S }) {
  const A = await Lib.open(S);
  const page = A.page;
  const dir = path.join(OUT, 'noftin');
  fs.mkdirSync(dir, { recursive: true });
  const { inv, w } = await toW8Step(S, A, { name: 'Kaito Brennan-Sato', email: 'kaito.brennan@example.com' });
  check('the foreign individual reaches the tax step', w.reached && w.at === 'Tax certification', w.seen);
  await page.check('#ob-noFtin');
  await page.waitForTimeout(250);
  const shown = await visibleInputs(page);
  check('with the tick, the foreign tax ID field is no longer asked', shown.indexOf('ob-ftin') < 0 && shown.indexOf('ob-noFtin') >= 0, shown);
  await Lib.submit(page);
  await page.waitForSelector('.ivf-tax-sign .es-doc-sign .es-page img', { timeout: 60000 });
  const made = await flowW8(page, inv.investorId);
  const filledFile = path.join(dir, 'filled.pdf');
  fs.writeFileSync(filledFile, Buffer.from(made.filled || '', 'base64'));
  const R = await rects(made.blank);
  const blankFile = path.join(dir, 'blank.pdf');
  fs.copyFileSync(path.join(ROOT, made.blank), blankFile);
  const r = R.of[W8 + 'c1_01[0]'];
  const tick = inkBetween(blankFile, filledFile, { x: r.x + 2, top: r.top + 2, w: r.w - 4, h: r.h - 4 }, 100);
  check('the 6b box is ticked on the form', tick > 10, tick);
  check('no foreign tax ID prints on line 6a', wordsIn(words(filledFile, 1), R.of[W8 + 'f_10[0]'], 1) === '', wordsIn(words(filledFile, 1), R.of[W8 + 'f_10[0]'], 1));
  await Lib.finishTaxForm(page);
  const got = await flowW8(page, inv.investorId);
  check('the record keeps noFtin true and no FTIN digits', !!got.taxCert && got.taxCert.noFtin === true && got.taxCert.ftinLast4 === '', got.taxCert);
  check('no script error in the browser', A.errors.length === 0, A.errors);
  check('no request left the check server', A.net.external.length === 0, A.net.external);
  await A.context.close();
}

/**
 * Research FORM-07, T-06-41: on the form view the investor goes Back, changes the street and continues. The first envelope
 * is voided ("answers changed before signing") and its files are gone; the new form carries the new street (and the foreign
 * tax ID typed before); one tax envelope of the flow is not voided. Back and Continue with nothing changed keeps that form.
 */
async function editCase({ check, S }) {
  const A = await Lib.open(S);
  const page = A.page;
  const dir = path.join(OUT, 'edit');
  fs.mkdirSync(dir, { recursive: true });
  const FTIN = '98765432109';
  const { inv, w } = await toW8Step(S, A, { name: 'Linnea Haugen-Ortiz', email: 'linnea.haugen@example.com' });
  check('the foreign individual reaches the tax step', w.reached && w.at === 'Tax certification', w.seen);
  await page.fill('#ob-ftin', FTIN);
  await Lib.submit(page);
  await page.waitForSelector('.ivf-tax-sign .es-doc-sign .es-page img', { timeout: 60000 });
  const first = await flowW8(page, inv.investorId);
  await page.click('.ivf-tax-sign [data-action="ivf-taxanswers"]');
  await page.waitForSelector('[data-action="ivf-taxedit"]', { timeout: 10000 });
  await page.click('[data-action="ivf-taxedit"]');
  await page.waitForSelector('#ob-w8Street', { timeout: 10000 });
  const was = await page.inputValue('#ob-w8Street');
  check('"Change your answers" shows the street the form carries', was === 'Königsallee 27', was);
  await page.fill('#ob-w8Street', 'Kaiserswerther Straße 115');
  await Lib.submit(page);
  await page.waitForFunction((id) => {
    const i = window.CVPortal.state.ws.investors.find((x) => x.id === id);
    return document.querySelector('.ivf-tax-sign .es-doc-sign .es-page img') && (i.onboarding.flow || {}).taxEnvelopeId;
  }, inv.investorId, { timeout: 60000 });
  await page.waitForTimeout(300);
  const second = await flowW8(page, inv.investorId);
  const E = await taxEnvelopes(page, inv.investorId);
  const e1 = E.list.find((e) => e.id === first.envId) || {};
  check('Continue built a new form', !!second.envId && second.envId !== first.envId, { first: first.envId, second: second.envId });
  check('the first envelope is voided with the reason "answers changed before signing"', e1.status === 'voided' && /answers changed before signing/i.test(e1.voidReason), e1);
  check('the first form’s work files are gone from storage', e1.files && e1.files.doc === false && e1.files.work !== true, e1.files);
  check('exactly one tax envelope of the flow is not voided', E.list.filter((e) => e.status !== 'voided').length === 1, E.list.map((e) => [e.id, e.status]));
  const street = await printedIn(second.filled, dir, 'second.pdf', second.blank, W8 + 'f_3[0]');
  check('the new form shows the new street', street === 'Kaiserswerther Straße 115', street);
  const ftin = await printedIn(second.filled, dir, 'second.pdf', second.blank, W8 + 'f_10[0]');
  check('the new form still carries the foreign tax ID typed before (held in memory, not typed again)', ftin === FTIN, ftin);
  // Back and Continue with nothing changed: the same unsigned form is shown again, nothing voided
  await page.click('.ivf-tax-sign [data-action="ivf-taxanswers"]');
  await page.waitForSelector('.ivf-form button[type=submit]', { timeout: 10000 });
  await Lib.submit(page);
  await page.waitForSelector('.ivf-tax-sign .es-doc-sign .es-page img', { timeout: 60000 });
  const E2 = await taxEnvelopes(page, inv.investorId);
  check('Back and Continue with nothing changed keeps the same form (no new envelope, nothing voided)', E2.flowEnv === second.envId && E2.list.length === E.list.length && E2.list.filter((e) => e.status === 'voided').length === 1, E2.list.map((e) => [e.id, e.status]));
  await Lib.finishTaxForm(page);
  const all = (await flowW8(page, inv.investorId)).all;
  check('the foreign tax ID is not saved anywhere', all.indexOf(FTIN) < 0);
  check('no script error in the browser', A.errors.length === 0, A.errors);
  check('no request left the check server', A.net.external.length === 0, A.net.external);
  await A.context.close();
}

/**
 * Research FORM-07 after signing (on the W-9): Back from the next step shows the answers; Continue with no change keeps the
 * signed form (nothing new, nothing voided); a change builds a new form to sign, and the earlier signed form stays in the
 * record (until the new one is finished) and in Documents.
 */
async function editSignedCase({ check, S }) {
  const A = await Lib.open(S);
  const page = A.page;
  const dir = path.join(OUT, 'editsigned');
  fs.mkdirSync(dir, { recursive: true });
  const name = 'Aurelio Brandt-Kowalski';
  const { inv, w } = await toTaxStep(S, A, { name, email: 'aurelio.brandt@example.com' });
  check('the investor reaches the tax step', w.reached && w.at === 'Tax certification', w.seen);
  await Lib.submit(page);
  await page.waitForSelector('.ivf-tax-sign .es-doc-sign .es-page img', { timeout: 60000 });
  const first = await flowTaxEnv(page, inv.investorId);
  const env1 = await page.evaluate((id) => JSON.parse(JSON.stringify(window.CVPortal.state.ws.envelopes.find((e) => e.id === id))), first.envId);
  await Lib.finishTaxForm(page, signTaxForm(env1.fields.find((f) => f.type === 'signature').id));
  check('the signed form moves the flow on', (await Lib.heading(page)) === 'Distribution payments', await Lib.heading(page));
  const signed1 = await taxEnvelopes(page, inv.investorId);
  check('the record holds the signed W-9', !!signed1.taxCert && signed1.taxCert.envelopeId === first.envId && signed1.taxCert.signed === true, signed1.taxCert);
  // Back to the tax step: the answers, not the signed form
  await page.click('[data-action="ivf-back"]');
  await page.waitForFunction(() => document.querySelector('.ivf-form h1') && document.querySelector('.ivf-form h1').innerText === 'Tax certification', null, { timeout: 15000 });
  await page.waitForTimeout(300);
  check('Back shows the tax answers (not the form)', (await page.locator('.ivf-tax-sign').count()) === 0 && (await page.locator('.ivf-form button[type=submit]').count()) === 1);
  await Lib.submit(page);
  await page.waitForFunction(() => document.querySelector('.ivf-form h1') && document.querySelector('.ivf-form h1').innerText !== 'Tax certification', null, { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(300);
  const kept = await taxEnvelopes(page, inv.investorId);
  check('Continue with no change keeps the signed form and moves on', (await Lib.heading(page)) === 'Distribution payments' && kept.list.length === 1 && kept.list[0].status === 'completed' && kept.taxCert.envelopeId === first.envId, { heading: await Lib.heading(page), list: kept.list.map((e) => [e.id, e.status]) });
  check('nothing was voided', kept.list.every((e) => e.status !== 'voided'), kept.list.map((e) => [e.id, e.status]));
  // Back again and a change: a new form to sign; the signed one stays
  if ((await Lib.heading(page)) !== 'Tax certification') {
    await page.click('[data-action="ivf-back"]');
    await page.waitForFunction(() => document.querySelector('.ivf-form h1') && document.querySelector('.ivf-form h1').innerText === 'Tax certification', null, { timeout: 15000 });
  }
  await page.click('[data-action="ivf-taxedit"]');
  await page.waitForSelector('#ob-w9Street', { timeout: 10000 });
  await page.fill('#ob-w9Street', '480 Canal Street Apt 9');
  await Lib.submit(page);
  await page.waitForSelector('.ivf-tax-sign .es-doc-sign .es-page img', { timeout: 60000 });
  const second = await flowTaxEnv(page, inv.investorId);
  const E = await taxEnvelopes(page, inv.investorId);
  const e1 = E.list.find((e) => e.id === first.envId) || {};
  check('a change builds a new form to sign', !!second.envId && second.envId !== first.envId && (await page.locator('.ivf-tax-sign').count()) === 1, { first: first.envId, second: second.envId });
  check('the new form shows the new street', (await printedIn(second.filled, dir, 'second.pdf', second.blank, W9 + 'Address_ReadOrder[0].f1_07[0]')) === '480 Canal Street Apt 9');
  check('the earlier signed form is not voided and stays in the record until the new one is finished', e1.status === 'completed' && !!E.taxCert && E.taxCert.envelopeId === first.envId && E.taxCert.signed === true, { e1, taxCert: E.taxCert });
  check('the earlier signed form stays in Documents (Tax, file present)', (e1.docs || []).length === 1 && e1.docs[0].cat === 'Tax' && e1.docs[0].file === true, e1.docs);
  await Lib.finishTaxForm(page);
  // Plan 06-34 (walkthrough-2 N1, the orchestrator's rule "one tax form per investor, the signed one"): these two checks used
  // to require both forms to stay (the signed one listed beside the new one, nothing voided), which is the duplicate the
  // walkthrough reported. The new form is finished without a signature, and a form finished without a signature never
  // replaces a signed one on file: the record and Documents keep the earlier signed form, and the new unsigned envelope is
  // voided with the reason and its files (which hold the taxpayer ID) deleted.
  await page.waitForFunction(async (id) => !(await window.CVPortal.ops.files.get(id + '-orig').catch(() => null)), second.envId, { timeout: 10000 }).catch(() => {});
  const end = await taxEnvelopes(page, inv.investorId);
  const e1b = end.list.find((e) => e.id === first.envId) || {};
  const e2b = end.list.find((e) => e.id === second.envId) || {};
  const signedGone = await page.evaluate(async (id) => !(await window.CVPortal.ops.files.get(id + '-signed').catch(() => null)), second.envId);
  check('after the new form is finished without a signature, the record still points at the earlier signed form (signed true), which is completed and still in Documents with its file', !!end.taxCert && end.taxCert.envelopeId === first.envId && end.taxCert.signed === true && e1b.status === 'completed' && (e1b.docs || []).length === 1 && e1b.docs[0].file === true, { taxCert: end.taxCert, e1b });
  check('the new unsigned form is voided with "Finished without a signature; the signed Form W-9 on file stays" and its files are gone', e2b.status === 'voided' && e2b.voidReason === 'Finished without a signature; the signed Form W-9 on file stays' && e2b.files && e2b.files.doc === false && e2b.files.work !== true && signedGone && (e2b.docs || []).length === 0, { e2b, signedGone });
  check('no script error in the browser', A.errors.length === 0, A.errors);
  check('no request left the check server', A.net.external.length === 0, A.net.external);
  await A.context.close();
}

/* ---------- Plan 06-19: the W-9 for every U.S. account type (D-01, D-04, D-06, D-09, D-30) ---------- */

/** The W-9's text fields by the portal's key (last part of the field's name in the bundled file). */
const W9F = {
  name: 'f1_01[0]',
  business: 'f1_02[0]',
  llcLetter: 'Boxes3a-b_ReadOrder[0].f1_03[0]',
  otherText: 'Boxes3a-b_ReadOrder[0].f1_04[0]',
  exemptPayee: 'f1_05[0]',
  fatcaCode: 'f1_06[0]',
  address: 'Address_ReadOrder[0].f1_07[0]',
  cityStateZip: 'Address_ReadOrder[0].f1_08[0]',
  requester: 'f1_09[0]',
  accounts: 'f1_10[0]',
  ssn1: 'f1_11[0]',
  ssn2: 'f1_12[0]',
  ssn3: 'f1_13[0]',
  ein1: 'f1_14[0]',
  ein2: 'f1_15[0]'
};
/** The W-9's boxes: line 3a in printed order, then line 3b. */
const W9BOX = { individual: 'c1_1[0]', ccorp: 'c1_1[1]', scorp: 'c1_1[2]', partnership: 'c1_1[3]', trust: 'c1_1[4]', llc: 'c1_1[5]', other: 'c1_1[6]', foreignOwners: 'c1_2[0]' };
const boxField = (k) => `${W9}Boxes3a-b_ReadOrder[0].${W9BOX[k]}`;

/**
 * What one W-9 on file prints: { text: { key: words inside that field, with the blank form's own words taken out },
 * ticks: { box: new ink px against the blank form, 2 pt inside the box } }.
 */
async function w9Read(pdfFile, dir, blank) {
  const R = await rects(blank);
  const blankFile = path.join(dir, 'blank.pdf');
  if (!fs.existsSync(blankFile)) fs.copyFileSync(path.join(ROOT, blank), blankFile);
  const WB = words(blankFile, 1);
  const fresh = words(pdfFile, 1).filter((w) => !WB.some((b) => b.t === w.t && Math.abs(b.x0 - w.x0) < 0.5 && Math.abs(b.y0 - w.y0) < 0.5));
  const text = {};
  Object.keys(W9F).forEach((k) => (text[k] = wordsIn(fresh, R.of[W9 + W9F[k]], 1)));
  const ticks = {};
  Object.keys(W9BOX).forEach((k) => {
    const r = R.of[boxField(k)];
    ticks[k] = inkBetween(blankFile, pdfFile, { x: r.x + 2, top: r.top + 2, w: r.w - 4, h: r.h - 4 }, 100);
  });
  return { R, text, ticks };
}

/** The expected text of each W-9 field from { name, business, llcLetter, otherText, exemptPayee, ssn, ein, ... }. */
function w9Want(want, firm) {
  const t = { address: want.address || '12 Elm Street', cityStateZip: want.cityStateZip || 'Austin, TX 78701', requester: firm };
  ['name', 'business', 'llcLetter', 'otherText', 'exemptPayee'].forEach((k) => want[k] && (t[k] = want[k]));
  if (want.ssn) Object.assign(t, { ssn1: want.ssn.slice(0, 3), ssn2: want.ssn.slice(3, 5), ssn3: want.ssn.slice(5) });
  if (want.ein) Object.assign(t, { ein1: want.ein.slice(0, 2), ein2: want.ein.slice(2) });
  return t;
}

/**
 * Checks one read W-9 against what it must print: every expected value inside its own field, every other field empty,
 * exactly the expected boxes ticked.
 */
function w9Expect(check, label, got, want, firm) {
  const t = w9Want(want, firm);
  Object.keys(t).forEach((k) => {
    const at = /^(ssn|ein)\d$/.test(k) ? got.text[k].replace(/\s+/g, '') : got.text[k];
    check(`${label}: "${t[k]}" prints inside its own field (${k})`, at === t[k], { field: W9F[k], inside: at });
  });
  const extra = Object.keys(W9F).filter((k) => !(k in t) && got.text[k] !== '').map((k) => [k, got.text[k]]);
  check(`${label}: nothing else is filled`, extra.length === 0, extra);
  const on = Object.keys(W9BOX).filter((k) => got.ticks[k] > 10);
  const stray = Object.keys(W9BOX).filter((k) => got.ticks[k] > 0 && got.ticks[k] <= 10);
  check(`${label}: ticked boxes are exactly ${JSON.stringify(want.boxes)}`, JSON.stringify(on) === JSON.stringify(want.boxes) && stray.length === 0, got.ticks);
}

/**
 * One U.S. account type end to end (D-01, D-04, D-06): the sponsor invites it with its investor type (D-09), the walk
 * reaches the tax step, spec.atTax answers what the step asks (and checks what it shows), Continue builds the official
 * W-9, the investor signs it and finishes, and the stored signed copy is read back: zero fields, every value inside its
 * own field, nothing else filled, exactly the expected boxes, signature ink and caption on page 1.
 * spec: { id, name, email, type, account, atTax({ page, check, shown, lede }), want: { name, business, llcLetter,
 * otherText, exemptPayee, ssn, ein, boxes }, tinLast4, after({ page, check, dir, made, inv }) }.
 */
function w9AccountCase(spec) {
  return async ({ check, S }) => {
    const A = await Lib.open(S, spec.console ? { context: { acceptDownloads: true } } : undefined);
    const page = A.page;
    const dir = path.join(OUT, spec.id);
    fs.mkdirSync(dir, { recursive: true });
    const portal = await Lib.setupPortal(S, A);
    const inv = await Lib.createInvitation(page, { name: spec.name, email: spec.email, type: spec.type, account: spec.account || '', offeringId: portal.offeringId });
    await page.evaluate((t) => (location.hash = 'invite-' + t), inv.token);
    const w = await Lib.walk(page, Object.assign({ name: spec.name, acc: 'yes', basis: 0, until: /Tax certification/ }, spec.walk || {}));
    check(`the ${spec.id} investor reaches the tax step`, w.reached && w.at === 'Tax certification' && w.errors.length === 0, { seen: w.seen, errors: w.errors });
    if (!w.reached) return A.context.close();
    const screens = [await Lib.screenText(page)];
    const shown = await visibleInputs(page);
    const lede = await page.evaluate(() => Array.from(document.querySelectorAll('.ivf-form p.lede, .ivf-form p.meta')).map((x) => x.innerText).join(' '));
    await page.screenshot({ path: path.join(dir, `${spec.id}-answers.png`), fullPage: true });
    await spec.atTax({ page, check, shown, lede });
    await page.screenshot({ path: path.join(dir, `${spec.id}-answered.png`), fullPage: true });
    await Lib.submit(page);
    const errs = await Lib.fieldErrors(page);
    check('Continue shows no error', errs.length === 0, errs);
    await page.waitForSelector('.ivf-tax-sign .es-doc-sign .es-page img', { timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(300);
    screens.push(await Lib.screenText(page));
    const made = await page.evaluate((invId) => {
      const NS = window.CVPortal;
      const ws = NS.state.ws;
      const i = ws.investors.find((x) => x.id === invId);
      const env = (ws.envelopes || []).find((e) => e.id === (i.onboarding.flow || {}).taxEnvelopeId);
      const map = NS.taxmaps['W-9 2024-03'];
      return { env: env ? JSON.parse(JSON.stringify(env)) : null, overlays: map.overlays, blank: map.file, firm: ws.tenant.legalName || ws.tenant.name, title: i.title };
    }, inv.investorId);
    check('Continue made a W-9 tax envelope with this investor as its one signer', !!made.env && made.env.kind === 'tax' && made.env.taxForm.form === 'W-9' && made.env.signers.length === 1 && made.env.signers[0].investorId === inv.investorId, made.env && { kind: made.env.kind, taxForm: made.env.taxForm });
    if (!made.env) return A.context.close();
    await page.screenshot({ path: path.join(dir, `${spec.id}-signing.png`), fullPage: true });
    await Lib.finishTaxForm(page, signTaxForm(made.env.fields.find((f) => f.type === 'signature').id));
    const next = await Lib.heading(page);
    check('signing and Finish move on to the next step', next === 'Distribution payments', next);
    const got = await page.evaluate(
      async ({ id, invId, b64src }) => {
        const NS = window.CVPortal;
        const ws = NS.state.ws;
        const b64 = eval(b64src);
        const env = ws.envelopes.find((x) => x.id === id);
        const i = ws.investors.find((x) => x.id === invId);
        const docs = (ws.docs || []).filter((d) => d.envelopeId === id);
        return {
          docs: JSON.parse(JSON.stringify(docs)),
          pdf: await b64(docs[0] ? await NS.ops.files.get(docs[0].id) : null),
          filled: await b64(await NS.ops.files.get(env.docId)),
          env: JSON.parse(JSON.stringify(env)),
          taxForm: i.taxForm,
          taxCert: JSON.parse(JSON.stringify(i.taxCert || null)),
          all: JSON.stringify(ws) + JSON.stringify(Object.keys(localStorage).map((k) => localStorage.getItem(k)))
        };
      },
      { id: made.env.id, invId: inv.investorId, b64src: B64_IN_PAGE }
    );
    const tc = got.taxCert || {};
    check('the record keeps the signed W-9 and the last four digits only', got.taxForm === 'W-9' && tc.form === 'W-9' && tc.envelopeId === made.env.id && tc.signed === true && tc.signedBy === spec.name && tc.tinLast4 === spec.tinLast4, tc);
    const full = [spec.want.ssn, spec.want.ein].filter(Boolean);
    check('the saved workspace and local storage hold no full taxpayer ID', full.every((n) => got.all.indexOf(n) < 0));
    const doc = got.docs[0] || {};
    check('one Documents entry, category Tax, for this investor alone', got.docs.length === 1 && doc.cat === 'Tax' && JSON.stringify(doc.investors) === JSON.stringify([inv.investorId]), got.docs);
    const signedFile = path.join(dir, 'signed.pdf');
    const filledFile = path.join(dir, 'filled.pdf');
    const signed = Buffer.from(got.pdf || '', 'base64');
    fs.writeFileSync(signedFile, signed);
    fs.writeFileSync(filledFile, Buffer.from(got.filled || '', 'base64'));
    check('the stored file is the sealed signed copy', got.env.sha256Signed === sha(signed), { env: got.env.sha256Signed, file: sha(signed) });
    const sPdf = await PL.PDFDocument.load(signed, { updateMetadata: false });
    check('zero form fields in the signed copy', sPdf.getForm().getFields().length === 0, sPdf.getForm().getFields().length);
    const read = await w9Read(signedFile, dir, made.blank);
    w9Expect(check, 'signed W-9', read, spec.want, made.firm);
    const ink = inkBetween(filledFile, signedFile, pts(made.overlays.sign, read.R.pw, read.R.ph), 100);
    check('the signature ink lies inside the sign place on page 1', ink > 60, ink);
    const signedAt = got.env.signers[0].signedAt || '';
    const cap = `Signed electronically ${signedAt.slice(0, 10)} ${signedAt.slice(11, 16)} UTC`;
    const capAt = wordsIn(words(signedFile, 1), pts(made.overlays.caption, read.R.pw, read.R.ph), 1.5);
    check('"Signed electronically <date time> UTC" in the caption place on page 1', capAt === cap, { want: cap, got: capAt });
    if (spec.finish) await spec.finish({ page, check, dir, id: spec.id });
    // spec.console (plan 06-24's owner set): the sponsor's investor row and its download, as us-individual checks them
    if (spec.console) {
      await page.evaluate(() => {
        window.CVPortal.state.role = 'sponsor';
      });
      await Lib.consoleRoute(page, 'console-investors', '.cs-tbl');
      const row = page.locator('table.cs-tbl:has(th:text-is("Paid by")) tbody tr', { hasText: spec.email }).first();
      const rowText = (await row.innerText().catch(() => '')).replace(/\s+/g, ' ');
      await row.scrollIntoViewIfNeeded().catch(() => {});
      await page.screenshot({ path: path.join(dir, `${spec.id}-console.png`), fullPage: false });
      check('the console row reads "W-9 signed <date>"', /W-9 signed [A-Z][a-z]+ \d{1,2}, \d{4}/.test(rowText), rowText.slice(0, 300));
      let dlSha = '';
      try {
        const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), row.locator('[data-action="kyc-iv-file"]').first().click()]);
        dlSha = sha(fs.readFileSync(await dl.path()));
      } catch (e) {
        dlSha = String(e.message || e).slice(0, 200);
      }
      check('the console download is the stored signed copy (same SHA-256)', dlSha === sha(signed), { download: dlSha, stored: sha(signed) });
    }
    if (spec.after) await spec.after({ page, check, dir, made, inv });
    const scr = Lib.leakCheck(screens.join('\n'));
    check('white label: no vendor name or forbidden word on the tax screens', scr.ok, scr.hits);
    check('no script error in the browser', A.errors.length === 0, A.errors);
    check('no request left the check server', A.net.external.length === 0, A.net.external);
    await A.context.close();
  };
}

/** The radios of one question on the step: their values, and the one chosen. */
const radioState = (page, name) =>
  page.evaluate((n) => {
    const list = Array.from(document.querySelectorAll(`.ivf-form input[type=radio][name="${n}"]`));
    return { values: list.map((r) => r.value), chosen: (list.find((r) => r.checked) || {}).value || '' };
  }, name);

/**
 * us-llc (the tracer): an LLC taxed as a partnership with foreign partners. The step asks the classification once, as
 * radios; LLC is chosen (its name says LLC), the tax letter P is picked, line 3b is offered for it and ticked; the EIN
 * typed at Investor information goes into the EIN boxes; line 1 is the LLC's name.
 */
const US_LLC = {
  id: 'us-llc',
  name: 'Søren Ibáñez-Holt',
  email: 'soren.ibanez@example.com',
  type: 'entity',
  account: 'Lakeshore Ridge Holdings LLC',
  tinLast4: '6789',
  async atTax({ page, check, shown }) {
    const cls = await radioState(page, 'ob-w9Class');
    check('the step asks the federal tax classification once, as radios (individual, C corp, S corp, partnership, trust or estate, LLC, other)', JSON.stringify(cls.values) === JSON.stringify(['individual', 'ccorp', 'scorp', 'partnership', 'trust', 'llc', 'other']), cls);
    check('LLC is chosen already, because the account’s name ends in LLC', cls.chosen === 'llc', cls.chosen);
    check('the step asks only about the classification (the EIN given at Investor information is known)', shown.length > 0 && shown.every((x) => ['ob-w9Class', 'ob-w9Disregarded', 'ob-w9Llc'].indexOf(x) >= 0), shown);
    await page.check('input[name="ob-w9Class"][value="llc"]');
    await page.waitForTimeout(200);
    const llc = await radioState(page, 'ob-w9Llc');
    check('for an LLC the step asks its tax letter (C, S or P)', JSON.stringify(llc.values) === JSON.stringify(['C', 'S', 'P']), llc);
    check('line 3b is not offered before the letter says partnership', (await page.locator('#ob-w9Foreign').count()) === 0);
    await page.check('input[name="ob-w9Llc"][value="P"]');
    await page.waitForTimeout(200);
    check('line 3b is offered for an LLC taxed as a partnership', (await page.locator('#ob-w9Foreign').count()) === 1);
    await page.check('#ob-w9Foreign');
  },
  want: { name: 'Lakeshore Ridge Holdings LLC', llcLetter: 'P', ein: '123456789', boxes: ['llc', 'foreignOwners'] }
};
const usLlc = w9AccountCase(US_LLC);

/** us-ccorp: a corporation (its name does not say how it is taxed): nothing is chosen for it; C corporation and its EIN. */
const usCcorp = w9AccountCase({
  id: 'us-ccorp',
  name: 'Hélène Vasquez-Adeyemi',
  email: 'helene.vasquez@example.com',
  type: 'entity',
  account: 'Northgate Precision Tools, Inc.',
  tinLast4: '6789',
  async atTax({ page, check }) {
    const cls = await radioState(page, 'ob-w9Class');
    check('the classification is asked, with nothing chosen for a corporation (C or S is not known)', cls.values.length === 7 && cls.chosen === '', cls);
    await page.check('input[name="ob-w9Class"][value="ccorp"]');
    await page.waitForTimeout(200);
    const shown = await visibleInputs(page);
    check('a C corporation is asked nothing more: no LLC letter, no line 3b', shown.every((x) => x === 'ob-w9Class'), shown);
  },
  want: { name: 'Northgate Precision Tools, Inc.', ein: '123456789', boxes: ['ccorp'] }
});

/** us-trust: trust or estate is ticked without a question; line 3b is offered and left unticked; the trust's EIN. */
const usTrust = w9AccountCase({
  id: 'us-trust',
  name: 'Ingrid Castellanos-Moore',
  email: 'ingrid.castellanos@example.com',
  type: 'trust',
  account: 'Castellanos-Moore Family Trust',
  tinLast4: '6789',
  async atTax({ page, check, shown, lede }) {
    check('no classification question for a trust', (await page.locator('input[name="ob-w9Class"]').count()) === 0, shown);
    check('the step offers line 3b for the trust, and only that', JSON.stringify(shown) === JSON.stringify(['ob-w9Foreign']), shown);
    check('line 3b starts unticked', !(await page.isChecked('#ob-w9Foreign').catch(() => true)));
    check('the step says the form is filled in from the answers', /Form W-9 is filled in from your answers/.test(lede), lede);
  },
  want: { name: 'Castellanos-Moore Family Trust', ein: '123456789', boxes: ['trust'] }
});

/**
 * us-disregarded: an LLC answered as disregarded for U.S. tax. Line 1 is the owner (the controlling person on file), line
 * 2 the LLC, the individual box, and the owner's SSN (asked on the step; the LLC's EIN is not used); no letter, no 3b.
 */
const usDisregarded = w9AccountCase({
  id: 'us-disregarded',
  name: 'Mireille Østergaard-Nwosu',
  email: 'mireille.ostergaard@example.com',
  type: 'entity',
  account: 'Brightwater Studio LLC',
  tinLast4: '7386',
  async atTax({ page, check }) {
    check('"disregarded for U.S. tax?" is asked for the LLC', (await page.locator('#ob-w9Disregarded').count()) === 1);
    await page.check('#ob-w9Disregarded');
    await page.waitForTimeout(200);
    const shown = await visibleInputs(page);
    check('disregarded: no LLC letter, no line 3b; the owner’s SSN is asked', shown.indexOf('ob-w9Llc') < 0 && shown.indexOf('ob-w9Foreign') < 0 && shown.indexOf('ob-ownerTin') >= 0, shown);
    const label = await page.locator('label[for="ob-ownerTin"] > span').first().innerText().catch(() => '');
    check('the SSN field names the owner on file', /Social Security number/.test(label) && label.indexOf('Mireille Østergaard-Nwosu') >= 0, label);
    await page.fill('#ob-ownerTin', '512407386');
    // the disregarded question is asked only for an LLC
    await page.check('input[name="ob-w9Class"][value="scorp"]');
    await page.waitForTimeout(200);
    check('the disregarded question is asked only for an LLC', (await page.locator('#ob-w9Disregarded').count()) === 0);
    await page.check('input[name="ob-w9Class"][value="llc"]');
    await page.waitForTimeout(200);
    check('back on LLC the disregarded answer and the owner’s SSN are as given', (await page.isChecked('#ob-w9Disregarded').catch(() => false)) && (await page.inputValue('#ob-ownerTin').catch(() => '')) === '512407386');
  },
  want: { name: 'Mireille Østergaard-Nwosu', business: 'Brightwater Studio LLC', ssn: '512407386', boxes: ['individual'] }
});

/**
 * us-ira: the IRA's W-9 (planner's choice, research A5): the classification is asked like an entity's, trust or estate
 * chosen to start; exempt payee code 1 is pre-filled and printed on line 4; emptied under "Change your answers", it prints
 * nothing.
 */
const usIra = w9AccountCase({
  id: 'us-ira',
  name: 'Thandiwe Abernathy-Ruiz',
  email: 'thandiwe.abernathy@example.com',
  type: 'ira',
  account: 'Harbor Trust Company Custodian FBO Thandiwe Abernathy-Ruiz IRA',
  tinLast4: '6789',
  async atTax({ page, check, shown }) {
    const cls = await radioState(page, 'ob-w9Class');
    check('the IRA’s classification is asked as radios, trust or estate chosen to start', cls.values.length === 7 && cls.chosen === 'trust', cls);
    check('no line 3b for an IRA, nothing else asked', shown.every((x) => x === 'ob-w9Class'), shown);
  },
  want: { name: 'Harbor Trust Company Custodian FBO Thandiwe Abernathy-Ruiz IRA', exemptPayee: '1', ein: '123456789', boxes: ['trust'] },
  async after({ page, check, dir, made, inv }) {
    await page.click('[data-action="ivf-back"]');
    await page.waitForFunction(() => document.querySelector('.ivf-form h1') && document.querySelector('.ivf-form h1').innerText === 'Tax certification', null, { timeout: 15000 });
    await page.click('[data-action="ivf-taxedit"]');
    await page.waitForSelector('#ob-w9Exempt', { timeout: 10000 });
    const was = await page.inputValue('#ob-w9Exempt');
    check('"Change your answers" shows exempt payee code 1, editable', was === '1', was);
    await page.fill('#ob-w9Exempt', '');
    // the EIN left this page's memory once it was in the signed form (T-06-35); typed again here
    await page.fill('#ob-tin', '123456789');
    await Lib.submit(page);
    await page.waitForFunction((id) => {
      const i = window.CVPortal.state.ws.investors.find((x) => x.id === id);
      return document.querySelector('.ivf-tax-sign .es-doc-sign .es-page img') && (i.onboarding.flow || {}).taxEnvelopeId;
    }, inv.investorId, { timeout: 60000 });
    const second = await flowTaxEnv(page, inv.investorId);
    check('Continue built a new form', !!second.envId && second.envId !== made.env.id, { first: made.env.id, second: second.envId });
    const f2 = path.join(dir, 'emptied.pdf');
    fs.writeFileSync(f2, Buffer.from(second.filled || '', 'base64'));
    const r2 = await w9Read(f2, dir, made.blank);
    w9Expect(check, 'exempt code emptied', r2, { name: 'Harbor Trust Company Custodian FBO Thandiwe Abernathy-Ruiz IRA', ein: '123456789', boxes: ['trust'] }, made.firm);
    await Lib.finishTaxForm(page);
    check('Finish moves on', (await Lib.heading(page)) === 'Distribution payments', await Lib.heading(page));
  }
});

/** us-joint: the W-9 of the holder whose SSN is given (planner's choice): line 1 the first holder; one line says whose form it is. */
const usJoint = w9AccountCase({
  id: 'us-joint',
  name: 'Joaquín Ferreira-Lund',
  email: 'joaquin.ferreira@example.com',
  type: 'joint',
  account: 'Joaquín Ferreira-Lund and Maëlle Ferreira-Lund, JTWROS',
  tinLast4: '6789',
  async atTax({ page, check, shown, lede }) {
    check('a joint account is asked nothing on the tax step', shown.length === 0, shown);
    check('one line says the form is the first holder’s', /This is the form of Joaquín Ferreira-Lund, the first holder of the account/.test(lede), lede);
  },
  want: { name: 'Joaquín Ferreira-Lund', ssn: '123456789', boxes: ['individual'] }
});

/* ---------- Plan 06-20: the W-8BEN-E for a foreign entity or trust ---------- */

const E8KEY = 'W-8BEN-E 2021-10';

/** Every widget of a bundled form: { of: name -> { page (1 = first), x, top, w, h } (points, y from the top), pw, ph }. */
async function pagedRects(file) {
  const pdf = await PL.PDFDocument.load(fs.readFileSync(path.join(ROOT, file)), { updateMetadata: false });
  const pages = pdf.getPages();
  const onPage = new Map();
  pages.forEach((pg, n) => {
    const an = pg.node.Annots();
    if (an) for (let k = 0; k < an.size(); k++) onPage.set(String(an.get(k)), n + 1);
  });
  const ph = pages[0].getHeight();
  const out = { pw: pages[0].getWidth(), ph, of: {} };
  pdf
    .getForm()
    .getFields()
    .forEach((f) => {
      const wd = f.acroField.getWidgets()[0];
      const r = wd.getRectangle();
      out.of[f.getName()] = { page: onPage.get(String(pdf.context.getObjectRef(wd.dict))) || 0, x: r.x, top: ph - r.y - r.height, w: r.width, h: r.height };
    });
  return out;
}

/**
 * What a filled or signed W-8BEN-E prints, field by field over all 8 pages: { R, text: { key: the words inside that field
 * with the blank form's own printed words taken out }, ticks: { key: new ink px against the blank form, 2 pt inside the
 * box } } for every key of the map. fields: the map's fields ({ key: { name, kind } }).
 */
async function e8Read(pdfFile, dir, blank, fields) {
  const R = await pagedRects(blank);
  const blankFile = path.join(dir, 'blank-e.pdf');
  if (!fs.existsSync(blankFile)) fs.copyFileSync(path.join(ROOT, blank), blankFile);
  const fresh = {};
  const freshOn = (p) => {
    if (!fresh[p]) {
      const WB = words(blankFile, p);
      fresh[p] = words(pdfFile, p).filter((w) => !WB.some((b) => b.t === w.t && Math.abs(b.x0 - w.x0) < 0.5 && Math.abs(b.y0 - w.y0) < 0.5));
    }
    return fresh[p];
  };
  const g = {};
  const G = (f, p) => g[f + p] || (g[f + p] = gray(f, p, 100));
  const ink = (p, r) => {
    const k = 100 / 72;
    const a = G(blankFile, p);
    const b = G(pdfFile, p);
    let n = 0;
    for (let y = Math.floor(r.top * k); y < Math.ceil((r.top + r.h) * k); y++) for (let x = Math.floor(r.x * k); x < Math.ceil((r.x + r.w) * k); x++) if (a.px[y * a.w + x] - b.px[y * b.w + x] > 80) n++;
    return n;
  };
  const text = {};
  const ticks = {};
  Object.keys(fields).forEach((key) => {
    const r = R.of[fields[key].name];
    if (fields[key].kind === 'check') ticks[key] = ink(r.page, { x: r.x + 2, top: r.top + 2, w: r.w - 4, h: r.h - 4 });
    else text[key] = wordsIn(freshOn(r.page), r, 1);
  });
  return { R, text, ticks, ink, freshOn };
}

/**
 * Checks one read W-8BEN-E against what it must print: every expected value inside its own field, every other mapped text
 * field empty, exactly the expected boxes ticked (and no stray ink in any other box).
 */
function e8Expect(check, label, got, want) {
  Object.keys(want.text).forEach((k) => check(`${label}: "${want.text[k]}" prints inside its own field (${k})`, got.text[k] === want.text[k], { key: k, inside: got.text[k] }));
  const extra = Object.keys(got.text).filter((k) => !(k in want.text) && got.text[k] !== '').map((k) => [k, got.text[k]]);
  check(`${label}: no other field prints anything`, extra.length === 0, extra);
  const on = Object.keys(got.ticks).filter((k) => got.ticks[k] > 10);
  const stray = Object.keys(got.ticks).filter((k) => got.ticks[k] > 0 && got.ticks[k] <= 10);
  check(`${label}: ticked boxes are exactly ${JSON.stringify(want.boxes)}`, JSON.stringify(on.slice().sort()) === JSON.stringify(want.boxes.slice().sort()) && stray.length === 0, { on, stray });
}

/** A fresh portal with a foreign entity invited by the sponsor (D-09), walked to the tax step; spec.profile fills Investor information. */
async function toE8Step(S, A, spec) {
  const page = A.page;
  const portal = await Lib.setupPortal(S, A);
  const inv = await Lib.createInvitation(page, { name: spec.name, email: spec.email, type: 'foreign-entity', account: spec.account, offeringId: portal.offeringId });
  await page.evaluate((t) => (location.hash = 'invite-' + t), inv.token);
  const p = Object.assign({ country: 'Cayman Islands', street: '94 Solaris Avenue', city: 'Camana Bay', st: 'Grand Cayman', zip: 'KY1-1108', formation: 'Cayman Islands' }, spec.profile || {});
  const w = await Lib.walk(page, {
    name: spec.name,
    acc: 'yes',
    basis: 0,
    until: /Tax certification/,
    onFilled: async (hd) => {
      if (!/Investor information/.test(hd)) return;
      await page.selectOption('#ob-country', p.country);
      await page.waitForTimeout(200);
      await page.fill('#ob-street', p.street);
      await page.fill('#ob-city', p.city);
      await page.fill('#ob-st', p.st);
      await page.fill('#ob-zip', p.zip);
      await page.fill('#ob-formation', p.formation);
      // a foreign entity gives a U.S. taxpayer ID only when it has one
      await page.fill('#ob-tin', p.tin || '');
      if (p.owner2) {
        await page.fill('#ob-owner1pct', String(p.owner1pct || 50));
        await page.fill('#ob-owner2', p.owner2[0]);
        await page.fill('#ob-owner2Last', p.owner2[1]);
        await page.fill('#ob-owner2pct', String(p.owner2pct || 50));
      }
    }
  });
  return { inv, w, portal, p };
}

/**
 * One foreign entity end to end on the official W-8BEN-E (D-01, D-04, D-06, D-09): the sponsor invites it as a foreign
 * entity, the walk reaches the tax step, spec.atTax answers what the step asks (and checks what it shows), Continue builds
 * the form, the controlling person signs it on page 8 and finishes, and the stored signed copy is read back over all 8
 * pages: zero fields, every value inside its own field, nothing else printed, exactly the expected boxes, signature ink,
 * the date (MM-DD-YYYY) and the caption on page 8; the record and the console row.
 * spec: { id, name, email, account, profile, atTax({ page, check, shown, lede, radios }), want: { text, boxes }, cert,
 * secrets: [full numbers that must be saved nowhere], console: true to check the sponsor's row, after({ page, check }) }.
 */
function w8eCase(spec) {
  return async ({ check, S }) => {
    const A = await Lib.open(S, { context: { acceptDownloads: true } });
    const page = A.page;
    const dir = path.join(OUT, spec.id);
    fs.mkdirSync(dir, { recursive: true });
    const { inv, w } = await toE8Step(S, A, spec);
    check(`the invited foreign entity (${spec.id}) reaches the tax step`, w.reached && w.at === 'Tax certification' && w.errors.length === 0, { seen: w.seen, errors: w.errors });
    if (!w.reached) return A.context.close();
    const screens = [await Lib.screenText(page)];
    const shown = await visibleInputs(page);
    const lede = await page.evaluate(() => Array.from(document.querySelectorAll('.ivf-form p.lede, .ivf-form p.meta')).map((x) => x.innerText).join(' '));
    await page.screenshot({ path: path.join(dir, `${spec.id}-answers.png`), fullPage: true });
    check('the step says the form is the W-8BEN-E, filled in from the answers', /Form W-8BEN-E is filled in from your answers/.test(lede), lede.slice(0, 200));
    await spec.atTax({ page, check, shown, lede, radios: { ch3: await radioState(page, 'ob-e8Ch3'), ch4: await radioState(page, 'ob-e8Ch4') } });
    await page.screenshot({ path: path.join(dir, `${spec.id}-answered.png`), fullPage: true });
    screens.push(await Lib.screenText(page));
    check('the button goes to the form', /Continue to the form/.test(await page.locator('.ivf-form button[type=submit]').innerText()), await page.locator('.ivf-form button[type=submit]').innerText());
    await Lib.submit(page);
    const errs = await Lib.fieldErrors(page);
    check('Continue shows no error', errs.length === 0, errs);
    await page.waitForSelector('.ivf-tax-sign .es-doc-sign .es-page img', { timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(400);
    check('the signing view keeps the step heading', (await Lib.heading(page)) === 'Tax certification', await Lib.heading(page));
    const made = await page.evaluate((invId) => {
      const NS = window.CVPortal;
      const ws = NS.state.ws;
      const i = ws.investors.find((x) => x.id === invId);
      const env = (ws.envelopes || []).find((e) => e.id === (i.onboarding.flow || {}).taxEnvelopeId);
      const map = NS.taxmaps['W-8BEN-E 2021-10'];
      return { env: env ? JSON.parse(JSON.stringify(env)) : null, fields: map.fields, overlays: map.overlays, blank: map.file, all: JSON.stringify(ws) + JSON.stringify(Object.keys(localStorage).map((k) => localStorage.getItem(k))) + JSON.stringify(Object.keys(sessionStorage).map((k) => sessionStorage.getItem(k))) };
    }, inv.investorId);
    check('Continue made a tax envelope for the W-8BEN-E (Rev. October 2021) with this investor as its one signer', !!made.env && made.env.kind === 'tax' && made.env.taxForm.form === 'W-8BEN-E' && made.env.taxForm.revision === 'Rev. October 2021' && made.env.signers.length === 1 && made.env.signers[0].investorId === inv.investorId, made.env && { kind: made.env.kind, taxForm: made.env.taxForm });
    if (!made.env) return A.context.close();
    check(`the envelope title is "Form W-8BEN-E - ${spec.account}"`, made.env.title === `Form W-8BEN-E - ${spec.account}`, made.env.title);
    const sigField = made.env.fields.find((f) => f.type === 'signature');
    const dateField = made.env.fields.find((f) => f.type === 'date');
    check('the signature and the date are placed on page 8', !!sigField && sigField.page === 8 && !!dateField && dateField.page === 8, made.env.fields.map((f) => [f.type, f.page]));
    check('no typed tax number is saved anywhere once the form is built', (spec.secrets || []).every((n) => made.all.indexOf(n) < 0), spec.secrets);
    await page.screenshot({ path: path.join(dir, `${spec.id}-signing.png`), fullPage: false });
    screens.push(await Lib.screenText(page));
    await Lib.finishTaxForm(page, signTaxForm(sigField.id));
    const next = await Lib.heading(page);
    check('signing and Finish move on to the next step', next === 'Distribution payments', next);
    screens.push(await Lib.screenText(page));
    const got = await page.evaluate(
      async ({ id, invId, b64src }) => {
        const NS = window.CVPortal;
        const ws = NS.state.ws;
        const b64 = eval(b64src);
        const env = ws.envelopes.find((x) => x.id === id);
        const i = ws.investors.find((x) => x.id === invId);
        const docs = (ws.docs || []).filter((d) => d.envelopeId === id);
        return {
          docs: JSON.parse(JSON.stringify(docs)),
          pdf: await b64(docs[0] ? await NS.ops.files.get(docs[0].id) : null),
          filled: await b64(await NS.ops.files.get(env.docId)),
          env: JSON.parse(JSON.stringify(env)),
          taxForm: i.taxForm,
          taxType: i.taxType,
          taxCert: JSON.parse(JSON.stringify(i.taxCert || null)),
          today: NS.dates.today(),
          log: (ws.audit || []).filter((e) => e.record === invId).map((e) => `${e.action} :: ${e.detail}`),
          all: JSON.stringify(ws) + JSON.stringify(Object.keys(localStorage).map((k) => localStorage.getItem(k))) + JSON.stringify(Object.keys(sessionStorage).map((k) => sessionStorage.getItem(k)))
        };
      },
      { id: made.env.id, invId: inv.investorId, b64src: B64_IN_PAGE }
    );
    const tc = got.taxCert || {};
    const year = Number(got.today.slice(0, 4));
    check('investor.taxForm is W-8BEN-E and the investor type stays foreign entity', got.taxForm === 'W-8BEN-E' && got.taxType === 'foreign-entity', { taxForm: got.taxForm, taxType: got.taxType });
    const c = spec.cert;
    check(
      `investor.taxCert keeps form, revision, envelope, time, signed, signer, chapter 3 "${c.chapter3}", chapter 4 "${c.chapter4}", country "${c.country}", ${c.noFtin ? 'noFtin' : `FTIN last four ${c.ftinLast4}`}`,
      tc.form === 'W-8BEN-E' && tc.revision === 'Rev. October 2021' && tc.envelopeId === made.env.id && /^\d{4}-\d{2}-\d{2}T/.test(tc.at || '') && tc.signed === true && tc.signedBy === spec.name && tc.chapter3 === c.chapter3 && tc.chapter4 === c.chapter4 && tc.country === c.country && tc.ftinLast4 === (c.ftinLast4 || '') && tc.noFtin === !!c.noFtin,
      tc
    );
    check(`validUntil is 31 December of the third calendar year after signing (${year + 3}-12-31)`, tc.validUntil === `${year + 3}-12-31`, tc.validUntil);
    check('the change log says the W-8BEN-E was signed', got.log.some((l) => /^Tax form signed :: .*W-8BEN-E/.test(l)), got.log.slice(-4));
    check('no saved workspace, storage or change-log entry holds a full typed tax number', (spec.secrets || []).every((n) => got.all.indexOf(n) < 0 && !got.log.some((l) => l.indexOf(n) >= 0)), spec.secrets);
    const doc = got.docs[0] || {};
    check('one Documents entry for the signed W-8BEN-E, category Tax, for this investor alone', got.docs.length === 1 && doc.cat === 'Tax' && JSON.stringify(doc.investors) === JSON.stringify([inv.investorId]), got.docs);
    const signedFile = path.join(dir, 'signed.pdf');
    const filledFile = path.join(dir, 'filled.pdf');
    const signed = Buffer.from(got.pdf || '', 'base64');
    fs.writeFileSync(signedFile, signed);
    fs.writeFileSync(filledFile, Buffer.from(got.filled || '', 'base64'));
    check('the stored file is the sealed signed copy', got.env.sha256Signed === sha(signed), { env: got.env.sha256Signed, file: sha(signed) });
    if (!signed.length) {
      check('the signed copy could be read', false, 'no stored file');
      return A.context.close();
    }
    const sPdf = await PL.PDFDocument.load(signed, { updateMetadata: false });
    check('zero form fields in the signed copy', sPdf.getForm().getFields().length === 0, sPdf.getForm().getFields().length);
    check('the certificate page follows the 8 form pages', sPdf.getPageCount() === 9 && /Certificate of completion/.test(text(signedFile, 9, 9)), sPdf.getPageCount());
    certNames(check, signedFile, 9, 'W-8BEN-E');
    const read = await e8Read(signedFile, dir, made.blank, made.fields);
    e8Expect(check, 'signed W-8BEN-E', read, spec.want);
    if (spec.exact) spec.exact.forEach((s) => check(`"${s}" prints exactly`, text(signedFile, 1, 8).indexOf(s) >= 0));
    const wantDate = mmddyyyy(got.today);
    const at8 = (o, tol) => wordsIn(read.freshOn(8), pts(o, read.R.pw, read.R.ph), tol);
    check(`the date at page 8's date place reads today as MM-DD-YYYY (${wantDate})`, at8(made.overlays.date, 1) === wantDate, at8(made.overlays.date, 1));
    const signedAt = got.env.signers[0].signedAt || '';
    const cap = `Signed electronically ${signedAt.slice(0, 10)} ${signedAt.slice(11, 16)} UTC`;
    check('"Signed electronically <date time> UTC" in the caption place on page 8', at8(made.overlays.caption, 1.5) === cap, { want: cap, got: at8(made.overlays.caption, 1.5) });
    const k = 100 / 72;
    const sp = pts(made.overlays.sign, read.R.pw, read.R.ph);
    const fA = gray(filledFile, 8, 100);
    const fB = gray(signedFile, 8, 100);
    let ink = 0;
    for (let y = Math.floor(sp.top * k); y < Math.ceil((sp.top + sp.h) * k); y++) for (let x = Math.floor(sp.x * k); x < Math.ceil((sp.x + sp.w) * k); x++) if (fA.px[y * fA.w + x] - fB.px[y * fB.w + x] > 80) ink++;
    check('the signature ink lies inside the sign place on page 8', ink > 60, ink);
    if (spec.finish) await spec.finish({ page, check, dir, id: spec.id });
    if (spec.console) {
      await page.evaluate(() => {
        window.CVPortal.state.role = 'sponsor';
      });
      await Lib.consoleRoute(page, 'console-investors', '.cs-tbl');
      const row = page.locator('table.cs-tbl:has(th:text-is("Paid by")) tbody tr', { hasText: spec.email }).first();
      const rowText = (await row.innerText().catch(() => '')).replace(/\s+/g, ' ');
      await row.scrollIntoViewIfNeeded().catch(() => {});
      await page.screenshot({ path: path.join(dir, `${spec.id}-console.png`), fullPage: false });
      check(`the console row reads "W-8BEN-E signed <date>, valid until Dec 31, ${year + 3}"`, new RegExp(`W-8BEN-E signed [A-Z][a-z]+ \\d{1,2}, ${year}, valid until Dec 31, ${year + 3}`).test(rowText), rowText.slice(0, 300));
      let dlSha = '';
      try {
        const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), row.locator('[data-action="kyc-iv-file"]').first().click()]);
        dlSha = sha(fs.readFileSync(await dl.path()));
      } catch (e) {
        dlSha = String(e.message || e).slice(0, 200);
      }
      check('the console download is the stored signed copy (same SHA-256)', dlSha === sha(signed), { download: dlSha, stored: sha(signed) });
    }
    if (spec.after) await spec.after({ page, check, dir, inv, got, read });
    const scr = Lib.leakCheck(screens.join('\n'));
    check('white label: no vendor name or forbidden word on the tax screens', scr.ok, scr.hits);
    check('no script error in the browser', A.errors.length === 0, A.errors);
    check('no request left the check server', A.net.external.length === 0, A.net.external);
    await A.context.close();
  };
}

/** The radios on the step answered by value, and the visible inputs after (each change redraws the step). */
async function pickRadio(page, name, value) {
  await page.check(`input[name="${name}"][value="${value}"]`);
  await page.waitForTimeout(200);
}

/**
 * foreign-entity (the tracer): Coral Reef Capital Ltd., a Cayman Islands corporation that is an Active NFFE. The step asks
 * only the two statuses (one answer each) and the foreign tax ID; everything else comes from onboarding: line 1 the account,
 * line 2 the country named by the formation answer, line 6 the address, and the controlling person as print name with the
 * capacity box ticked. Part XXV is ticked for the Active NFFE.
 */
const FOREIGN_ENTITY = {
  id: 'foreign-entity',
  name: 'Annika Lindqvist-Barros',
  email: 'annika.lindqvist@example.com',
  account: 'Coral Reef Capital Ltd.',
  console: true,
  ftin: 'KY48213907',
  secrets: ['KY48213907'],
  // this: the spec (w8eCase calls spec.atTax), so a copy with another ftin types its own
  async atTax({ page, check, shown, radios }) {
    check('the step asks only the two statuses (as one group of radios each) and the foreign tax ID or its tick', JSON.stringify(shown.filter((x) => x !== 'ob-e8Ch3' && x !== 'ob-e8Ch4')) === JSON.stringify(['ob-ftin', 'ob-noFtin']) && radios.ch3.values.length >= 4 && radios.ch4.values.length >= 5, shown);
    check('the chapter 3 radios offer corporation, simple trust, complex trust and estate, in the form’s order, nothing chosen', JSON.stringify(radios.ch3.values.slice(0, 4)) === JSON.stringify(['corporation', 'simpleTrust', 'complexTrust', 'estate']) && radios.ch3.chosen === '', radios.ch3);
    check('the chapter 4 radios offer Active NFFE, Passive NFFE, Participating FFI, Reporting Model 1 FFI and Reporting Model 2 FFI, nothing chosen', JSON.stringify(radios.ch4.values.slice(0, 5)) === JSON.stringify(['activeNffe', 'passiveNffe', 'participatingFfi', 'model1Ffi', 'model2Ffi']) && radios.ch4.chosen === '', radios.ch4);
    await pickRadio(page, 'ob-e8Ch3', 'corporation');
    await pickRadio(page, 'ob-e8Ch4', 'activeNffe');
    const after = await visibleInputs(page);
    check('an Active NFFE is asked nothing more', JSON.stringify(after.filter((x) => x !== 'ob-e8Ch3' && x !== 'ob-e8Ch4')) === JSON.stringify(['ob-ftin', 'ob-noFtin']), after);
    await page.fill('#ob-ftin', this.ftin);
  },
  want: {
    text: { name: 'Coral Reef Capital Ltd.', country: 'Cayman Islands', street: '94 Solaris Avenue', cityLine: 'Camana Bay, Grand Cayman KY1-1108', residenceCountry: 'Cayman Islands', ftin: 'KY48213907', printName: 'Annika Lindqvist-Barros' },
    boxes: ['ch3Corporation', 'ch4ActiveNffe', 'activeNffe', 'capacity']
  },
  exact: ['Annika Lindqvist-Barros'],
  cert: { chapter3: 'Corporation', chapter4: 'Active NFFE', country: 'Cayman Islands', ftinLast4: '3907' }
};
const foreignEntity = w8eCase(FOREIGN_ENTITY);

/* ---------- Plan 06-20 Task 2: Passive NFFEs, FFIs, the treaty lines, and routing what the form cannot cover ---------- */

const without = (list, names) => list.filter((x) => names.indexOf(x) < 0);

/**
 * passive-owners: Maison Verdier Holding SAS, a French company that is a Passive NFFE with two substantial U.S. owners.
 * The owners statement is asked; "listed" shows one row per beneficial owner onboarding collected, each name pre-filled
 * (editable), the address and U.S. TIN typed. Part XXVI's box, the owners-listed box and two Part XXIX rows are filled;
 * the owners' TINs are saved nowhere (T-06-44).
 */
const passiveOwners = w8eCase({
  id: 'passive-owners',
  name: 'Élodie Verdier-Lambert',
  email: 'elodie.verdier@example.com',
  account: 'Maison Verdier Holding SAS',
  profile: { country: 'France', street: '17 Rue du Faubourg Saint-Honoré', city: 'Paris', st: '', zip: '75008', formation: 'France', owner2: ['Thomas', 'Okafor-Reyes'], owner1pct: 60, owner2pct: 40 },
  secrets: ['FR40303265045', '987654321', '987-65-4321', '876543219', '876-54-3219'],
  async atTax({ page, check }) {
    await pickRadio(page, 'ob-e8Ch3', 'corporation');
    await pickRadio(page, 'ob-e8Ch4', 'passiveNffe');
    const st = await radioState(page, 'ob-e8Owners');
    check('a Passive NFFE is asked the owners statement: none, or listed', JSON.stringify(st.values) === JSON.stringify(['none', 'listed']) && st.chosen === '', st);
    await pickRadio(page, 'ob-e8Owners', 'listed');
    const shown = await visibleInputs(page);
    const rows = without(shown, ['ob-e8Ch3', 'ob-e8Ch4', 'ob-e8Owners', 'ob-ftin', 'ob-noFtin']);
    check('"listed" shows one row per beneficial owner from onboarding: name, address, U.S. TIN', JSON.stringify(rows) === JSON.stringify(['ob-e8Owner1Name', 'ob-e8Owner1Addr', 'ob-e8Owner1Tin', 'ob-e8Owner2Name', 'ob-e8Owner2Addr', 'ob-e8Owner2Tin']), shown);
    const pre = [await page.inputValue('#ob-e8Owner1Name'), await page.inputValue('#ob-e8Owner2Name')];
    check('the owners’ names are pre-filled from the beneficial owners onboarding collected', JSON.stringify(pre) === JSON.stringify(['Élodie Verdier-Lambert', 'Thomas Okafor-Reyes']), pre);
    check('the rows’ addresses and U.S. TINs start empty', (await page.inputValue('#ob-e8Owner1Addr')) === '' && (await page.inputValue('#ob-e8Owner1Tin')) === '');
    await page.fill('#ob-e8Owner1Addr', '221 Pine Street, Seattle, WA 98101');
    await page.fill('#ob-e8Owner1Tin', '987654321');
    await page.fill('#ob-e8Owner2Name', 'Thomas A. Okafor-Reyes');
    await page.fill('#ob-e8Owner2Addr', '88 Beacon Street, Boston, MA 02108');
    await page.fill('#ob-e8Owner2Tin', '876-54-3219');
    await page.fill('#ob-ftin', 'FR40303265045');
  },
  want: {
    text: {
      name: 'Maison Verdier Holding SAS',
      country: 'France',
      street: '17 Rue du Faubourg Saint-Honoré',
      cityLine: 'Paris 75008',
      residenceCountry: 'France',
      ftin: 'FR40303265045',
      owner1Name: 'Élodie Verdier-Lambert',
      owner1Address: '221 Pine Street, Seattle, WA 98101',
      owner1Tin: '987-65-4321',
      owner2Name: 'Thomas A. Okafor-Reyes',
      owner2Address: '88 Beacon Street, Boston, MA 02108',
      owner2Tin: '876-54-3219',
      printName: 'Élodie Verdier-Lambert'
    },
    boxes: ['ch3Corporation', 'ch4PassiveNffe', 'passiveNffe', 'passiveOwnersListed', 'capacity']
  },
  exact: ['Maison Verdier Holding SAS', '17 Rue du Faubourg Saint-Honoré'],
  cert: { chapter3: 'Corporation', chapter4: 'Passive NFFE', country: 'France', ftinLast4: '5045' }
});

/**
 * passive-none: Tanjong Pagar Family Trust, a Singapore simple trust that is a Passive NFFE with no substantial U.S.
 * owners and no foreign tax ID required. Part XXVI and the no-owners box are ticked, Part XXIX stays empty, line 9c is
 * ticked, and line 4's hybrid question is answered No (a simple trust making no treaty claim).
 */
const passiveNone = w8eCase({
  id: 'passive-none',
  name: 'Wei Ling Tan-Abdullah',
  email: 'weiling.tan@example.com',
  account: 'Tanjong Pagar Family Trust',
  profile: { country: 'Singapore', street: '8 Marina View, #40-01', city: 'Singapore', st: '', zip: '018960', formation: 'Singapore' },
  async atTax({ page, check }) {
    await pickRadio(page, 'ob-e8Ch3', 'simpleTrust');
    await pickRadio(page, 'ob-e8Ch4', 'passiveNffe');
    await pickRadio(page, 'ob-e8Owners', 'none');
    await page.check('#ob-noFtin');
    await page.waitForTimeout(200);
    const shown = await visibleInputs(page);
    check('"none" asks no owner rows, and the tick takes the foreign tax ID off the step', JSON.stringify(without(shown, ['ob-e8Ch3', 'ob-e8Ch4', 'ob-e8Owners'])) === JSON.stringify(['ob-noFtin']), shown);
  },
  want: {
    text: { name: 'Tanjong Pagar Family Trust', country: 'Singapore', street: '8 Marina View, #40-01', cityLine: 'Singapore 018960', residenceCountry: 'Singapore', printName: 'Wei Ling Tan-Abdullah' },
    boxes: ['ch3SimpleTrust', 'hybridNo', 'ch4PassiveNffe', 'passiveNffe', 'passiveNoOwners', 'noFtin', 'capacity']
  },
  cert: { chapter3: 'Simple trust', chapter4: 'Passive NFFE', country: 'Singapore', noFtin: true }
});

/**
 * ffi-giin: Nordhavn Kapital A/S, a Danish Reporting Model 1 FFI. The GIIN is asked (only for an FFI); a GIIN typed in
 * part is pointed out with one sentence; the full GIIN prints on line 9a, the line 5 box is ticked, and no NFFE part is.
 */
const ffiGiin = w8eCase({
  id: 'ffi-giin',
  name: 'Mads Østergaard-Holm',
  email: 'mads.ostergaard@example.com',
  account: 'Nordhavn Kapital A/S',
  profile: { country: 'Denmark', street: 'Strandvejen 70', city: 'Hellerup', st: '', zip: '2900', formation: 'Denmark' },
  secrets: ['DK31415926'],
  async atTax({ page, check }) {
    await pickRadio(page, 'ob-e8Ch3', 'corporation');
    await pickRadio(page, 'ob-e8Ch4', 'activeNffe');
    check('the GIIN is not asked of an NFFE', (await page.locator('#ob-e8Giin').count()) === 0);
    await pickRadio(page, 'ob-e8Ch4', 'model1Ffi');
    const shown = await visibleInputs(page);
    check('a Reporting Model 1 FFI is asked the GIIN, and nothing about owners', JSON.stringify(without(shown, ['ob-e8Ch3', 'ob-e8Ch4'])) === JSON.stringify(['ob-e8Giin', 'ob-ftin', 'ob-noFtin']), shown);
    await page.fill('#ob-e8Giin', '98Q96B.000');
    await page.fill('#ob-ftin', 'DK31415926');
    await Lib.submit(page);
    const errs = await Lib.fieldErrors(page);
    check('a GIIN typed in part is pointed out in one sentence, and the step stays', errs.length === 1 && /GIIN/.test(errs[0]) && (await page.locator('#ob-e8Giin').count()) === 1, errs);
    await page.fill('#ob-e8Giin', '98Q96B.00000.LE.250');
    if (!(await page.inputValue('#ob-ftin'))) await page.fill('#ob-ftin', 'DK31415926');
  },
  want: {
    text: { name: 'Nordhavn Kapital A/S', country: 'Denmark', street: 'Strandvejen 70', cityLine: 'Hellerup 2900', residenceCountry: 'Denmark', giin: '98Q96B.00000.LE.250', ftin: 'DK31415926', printName: 'Mads Østergaard-Holm' },
    boxes: ['ch3Corporation', 'ch4ReportingModel1Ffi', 'capacity']
  },
  cert: { chapter3: 'Corporation', chapter4: 'Reporting Model 1 FFI', country: 'Denmark', ftinLast4: '5926' }
});

/**
 * treaty-entity: Rheinwerk Beteiligungen GmbH, a German corporation (formation "Düsseldorf, Germany") that is an Active
 * NFFE and claims treaty benefits. Part III is only under "Change your answers": the treaty country (14a), one
 * limitation-on-benefits box (14b, one answer), and the line 15 article, rate, income type and conditions.
 */
const treatyEntity = w8eCase({
  id: 'treaty-entity',
  name: 'Jürgen Weiß-Albrecht',
  email: 'jurgen.weiss@example.com',
  account: 'Rheinwerk Beteiligungen GmbH',
  profile: { country: 'Germany', street: 'Königsallee 92a', city: 'Düsseldorf', st: '', zip: '40212', formation: 'Düsseldorf, Germany' },
  secrets: ['DE5133081508'],
  async atTax({ page, check }) {
    await pickRadio(page, 'ob-e8Ch3', 'corporation');
    await pickRadio(page, 'ob-e8Ch4', 'activeNffe');
    check('no treaty question on the first view', (await page.locator('#ob-e8Treaty').count()) === 0);
    await page.fill('#ob-ftin', 'DE5133081508');
    await page.click('[data-action="ivf-taxedit"]');
    await page.waitForTimeout(300);
    const pre = { name: await page.inputValue('#ob-e8Name'), country: await page.inputValue('#ob-e8Country'), street: await page.inputValue('#ob-e8Street'), print: await page.inputValue('#ob-e8Print'), cap: await page.isChecked('#ob-e8Capacity'), treaty: await page.inputValue('#ob-e8Treaty') };
    check('"Change your answers" shows every answer as the form would carry it, the treaty claim empty', pre.name === 'Rheinwerk Beteiligungen GmbH' && pre.country === 'Germany' && pre.street === 'Königsallee 92a' && pre.print === 'Jürgen Weiß-Albrecht' && pre.cap === true && pre.treaty === '', pre);
    check('the limitation-on-benefits question appears only with a treaty country', (await page.locator('input[name="ob-e8Lob"]').count()) === 0);
    await page.selectOption('#ob-e8Treaty', 'Germany');
    await page.waitForTimeout(300);
    const lob = await radioState(page, 'ob-e8Lob');
    check('the limitation-on-benefits provision is one answer of eleven', lob.values.length === 11 && lob.chosen === '', lob);
    await pickRadio(page, 'ob-e8Lob', 'activeTrade');
    await page.fill('#ob-e8Article', '10(2)(a)');
    await page.fill('#ob-e8Rate', '5');
    await page.fill('#ob-e8Income', 'Dividends');
    await page.fill('#ob-e8Explain1', 'Art. 28(4)');
    await page.fill('#ob-e8Explain2', 'Owns at least 10 percent of the voting stock of the company paying the dividends');
    if (!(await page.inputValue('#ob-ftin'))) await page.fill('#ob-ftin', 'DE5133081508');
  },
  want: {
    text: {
      name: 'Rheinwerk Beteiligungen GmbH',
      country: 'Germany',
      street: 'Königsallee 92a',
      cityLine: 'Düsseldorf 40212',
      residenceCountry: 'Germany',
      ftin: 'DE5133081508',
      treatyCountry: 'Germany',
      treatyArticle: '10(2)(a)',
      treatyRate: '5',
      treatyIncome: 'Dividends',
      treatyExplain1: 'Art. 28(4)',
      treatyExplain2: 'Owns at least 10 percent of the voting stock of the company paying the dividends',
      printName: 'Jürgen Weiß-Albrecht'
    },
    boxes: ['ch3Corporation', 'ch4ActiveNffe', 'activeNffe', 'treatyResident', 'treatyLob', 'lobActiveTrade', 'capacity']
  },
  exact: ['Rheinwerk Beteiligungen GmbH', 'Jürgen Weiß-Albrecht'],
  cert: { chapter3: 'Corporation', chapter4: 'Active NFFE', country: 'Germany', ftinLast4: '1508' }
});

/**
 * route (T-06-43): "Something else" on either status builds no W-8BEN-E. One line names the form that usually applies
 * (W-8IMY, W-8ECI, W-8EXP) and how to give it; the rest of the questions go. An unsigned W-8BEN-E built before is voided;
 * Continue moves on with no tax envelope live and nothing on file.
 */
async function routeCase({ check, S }) {
  const A = await Lib.open(S);
  const page = A.page;
  const dir = path.join(OUT, 'route');
  fs.mkdirSync(dir, { recursive: true });
  const spec = { name: 'Rafael Quintero-Haas', email: 'rafael.quintero@example.com', account: 'Halcyon Ridge Partners LP' };
  const { inv, w } = await toE8Step(S, A, spec);
  check('the invited foreign entity reaches the tax step', w.reached && w.at === 'Tax certification' && w.errors.length === 0, { seen: w.seen, errors: w.errors });
  if (!w.reached) return A.context.close();
  const ch3 = await radioState(page, 'ob-e8Ch3');
  const ch4 = await radioState(page, 'ob-e8Ch4');
  check('chapter 3 offers exactly corporation, simple trust, complex trust, estate, or something else', JSON.stringify(ch3.values) === JSON.stringify(['corporation', 'simpleTrust', 'complexTrust', 'estate', 'other']), ch3);
  check('chapter 4 offers exactly Active NFFE, Passive NFFE, Participating FFI, Reporting Model 1 FFI, Reporting Model 2 FFI, or something else', JSON.stringify(ch4.values) === JSON.stringify(['activeNffe', 'passiveNffe', 'participatingFfi', 'model1Ffi', 'model2Ffi', 'other']), ch4);
  // first an unsigned W-8BEN-E: a corporation and Active NFFE, built and left unsigned
  await pickRadio(page, 'ob-e8Ch3', 'corporation');
  await pickRadio(page, 'ob-e8Ch4', 'activeNffe');
  check('no routing line while both statuses are supported', (await page.locator('.ivf-taxroute').count()) === 0);
  await Lib.submit(page);
  await page.waitForSelector('.ivf-tax-sign .es-doc-sign .es-page img', { timeout: 60000 }).catch(() => {});
  const first = await taxEnvelopes(page, inv.investorId);
  check('a W-8BEN-E was built to sign', first.list.length === 1 && first.list[0].status === 'sent', first.list);
  await page.click('[data-action="ivf-taxanswers"]');
  await page.waitForSelector('input[name="ob-e8Ch4"]', { timeout: 20000 });
  // chapter 4 "something else"
  await pickRadio(page, 'ob-e8Ch4', 'other');
  const line4 = await page.locator('.ivf-taxroute').allInnerTexts();
  const shown4 = await visibleInputs(page);
  check('chapter 4 "something else" shows one line naming the usual forms (W-8IMY, W-8ECI, W-8EXP)', line4.length === 1 && /W-8IMY/.test(line4[0]) && /W-8ECI/.test(line4[0]) && /W-8EXP/.test(line4[0]), line4);
  // plan 06-21 (D-01): the line offers the upload of the completed form instead of an address to send it to
  check('the routing line offers the upload of the completed form, or continuing without it', line4.length === 1 && /Upload the completed form, or continue without it now\./.test(line4[0]) && !/@/.test(line4[0]), line4);
  check('nothing else is asked once the status is routed (no FTIN, no "Change your answers")', JSON.stringify(without(shown4, ['ob-e8Ch3', 'ob-e8Ch4'])) === '[]' && (await page.locator('[data-action="ivf-taxedit"]').count()) === 0, shown4);
  // chapter 3 "something else" (a partnership), chapter 4 back on a supported status: still routed
  await pickRadio(page, 'ob-e8Ch4', 'activeNffe');
  check('back on two supported statuses, the line goes', (await page.locator('.ivf-taxroute').count()) === 0);
  await pickRadio(page, 'ob-e8Ch3', 'other');
  const line3 = await page.locator('.ivf-taxroute').allInnerTexts();
  check('chapter 3 "something else" shows the same one line', line3.length === 1 && /W-8IMY/.test(line3[0]), line3);
  await page.screenshot({ path: path.join(dir, 'route-answers.png'), fullPage: true });
  const btn = await page.locator('.ivf-form button[type=submit]').innerText();
  check('the button reads Continue (no form to go to)', btn.trim() === 'Continue', btn);
  const screens = [await Lib.screenText(page)];
  await Lib.submit(page);
  const hd = await Lib.heading(page);
  check('Continue moves on to the next step', hd === 'Distribution payments', hd);
  const after = await taxEnvelopes(page, inv.investorId);
  check('no W-8BEN-E envelope was created, and the unsigned one is voided', after.list.length === 1 && after.list[0].status === 'voided', after.list);
  const rec = await page.evaluate((id) => {
    const ws = window.CVPortal.state.ws;
    const i = ws.investors.find((x) => x.id === id);
    return { taxForm: i.taxForm || '', taxCert: i.taxCert || null, taxType: i.taxType, log: (ws.audit || []).filter((e) => e.record === id).map((e) => `${e.action} :: ${e.detail}`), flowEnv: (i.onboarding.flow || {}).taxEnvelopeId || '' };
  }, inv.investorId);
  check('nothing is on file: no taxForm, no taxCert; the investor type stays foreign entity', rec.taxForm === '' && !rec.taxCert && rec.taxType === 'foreign-entity', rec);
  check('the change log names the forms that usually apply', rec.log.some((l) => /^Tax form not completed :: .*W-8IMY/.test(l)), rec.log.slice(-3));
  const scr = Lib.leakCheck(screens.join('\n'));
  check('white label: no vendor name or forbidden word on the tax screen', scr.ok, scr.hits);
  check('no script error in the browser', A.errors.length === 0, A.errors);
  check('no request left the check server', A.net.external.length === 0, A.net.external);
  await A.context.close();
}

/*
 * Plan 06-21 (D-01): a completed form uploaded instead. Helpers shared by the cases upload, upload-ira and upload-refused.
 */
/** A real one-page PDF with one line of text (pdf-lib), as bytes. */
async function samplePdf(line) {
  const doc = await PL.PDFDocument.create();
  const pg = doc.addPage([612, 792]);
  pg.drawText(line, { x: 72, y: 700, size: 14, font: await doc.embedFont(PL.StandardFonts.Helvetica) });
  return Buffer.from(await doc.save({ useObjectStreams: false }));
}
/** Every id in the browser's file store (the portal's own IndexedDB store "files"). */
const storedIds = (page) =>
  page.evaluate(
    () =>
      new Promise((res) => {
        const r = indexedDB.open('cvp-documents', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('files');
        r.onerror = () => res(['(store not readable)']);
        r.onsuccess = () => {
          const q = r.result.transaction('files', 'readonly').objectStore('files').getAllKeys();
          q.onsuccess = () => res(q.result.map(String));
          q.onerror = () => res(['(store not readable)']);
        };
      })
  );
/** The investor's tax record, the stored upload's bytes (base64), the tax log entries and whether the one on-file rule holds. */
async function uploadRecord(page, invId) {
  return page.evaluate(
    async ({ invId, b64src }) => {
      const NS = window.CVPortal;
      const ws = NS.state.ws;
      const b64 = eval(b64src);
      const i = ws.investors.find((x) => x.id === invId);
      const tc = i.taxCert || null;
      const blob = tc && tc.fileId ? await NS.ops.files.get(tc.fileId) : null;
      return {
        taxForm: i.taxForm || '',
        taxCert: tc ? JSON.parse(JSON.stringify(tc)) : null,
        taxType: i.taxType || '',
        onFile: NS.inviteFlow.taxOnFile(i),
        stored: await b64(blob || null),
        log: (ws.audit || []).filter((e) => e.record === invId && /^Tax form/.test(e.action)).map((e) => `${e.action} :: ${e.detail}`)
      };
    },
    { invId, b64src: B64_IN_PAGE }
  );
}
/** The sponsor's investor row for the email (from the console's investor list) and the bytes its Download gives. */
async function consoleTaxRow(page, email, dir, shot) {
  await page.evaluate(() => {
    window.CVPortal.state.role = 'sponsor';
  });
  await Lib.consoleRoute(page, 'console-investors', '.cs-tbl');
  const row = page.locator('table.cs-tbl:has(th:text-is("Paid by")) tbody tr', { hasText: email }).first();
  const text = (await row.innerText().catch(() => '')).replace(/\s+/g, ' ');
  await row.scrollIntoViewIfNeeded().catch(() => {});
  await row.screenshot({ path: path.join(dir, shot) }).catch(() => {});
  const downloads = await row.locator('[data-action="kyc-iv-file"]').count();
  let bytes = null;
  let error = downloads ? '' : 'no Download in the row';
  if (downloads) try {
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), row.locator('[data-action="kyc-iv-file"]').first().click()]);
    bytes = fs.readFileSync(await dl.path());
  } catch (e) {
    error = String(e.message || e).slice(0, 200);
  }
  return { text, bytes, error, downloads };
}
/** The file chosen on the upload view, then what the view shows. */
async function chooseFile(page, file) {
  await page.setInputFiles('#ob-taxUpFile', file);
  await page.waitForTimeout(400);
  return {
    hint: await page.locator('#hint-taxUpFile').innerText().catch(() => ''),
    // the step form's messages only (a signing dialog used earlier leaves its own empty alert in the page)
    errors: (await page.locator('.ivf-form .field-error').allInnerTexts().catch(() => [])).filter((x) => x.trim())
  };
}
const idPattern = (invId) => new RegExp('^tax-' + invId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '-[a-z0-9]+$');

/**
 * upload (the tracer): Kittiwake Point Partners LP, a foreign partnership invited as a foreign entity. It first builds a
 * W-8BEN-E (corporation, Active NFFE) and goes Back without signing; then chapter 3 "Something else" routes it; the routing
 * line's link opens the upload view; Back returns to the answers; the W-8IMY PDF is chosen and Continue stores it under
 * tax-<investor id>-<time>. The record: taxForm W-8IMY, taxCert { form, uploaded, fileId, fileName, at } and nothing else
 * (no review mark: removed after the owner's legal review); the unsigned W-8BEN-E is voided; the readers say on file; the
 * sponsor's row reads "W-8IMY uploaded <date>" and its Download gives the same bytes.
 */
async function uploadCase({ check, S }) {
  const A = await Lib.open(S, { context: { acceptDownloads: true } });
  const page = A.page;
  const dir = path.join(OUT, 'upload');
  fs.mkdirSync(dir, { recursive: true });
  const spec = { name: 'Kalani Brightwater-Osei', email: 'kalani.brightwater@example.com', account: 'Kittiwake Point Partners LP' };
  const { inv, w } = await toE8Step(S, A, spec);
  check('the invited foreign partnership reaches the tax step', w.reached && w.at === 'Tax certification' && w.errors.length === 0, { seen: w.seen, errors: w.errors });
  if (!w.reached) return A.context.close();
  const invId = inv.investorId;
  const screens = [await Lib.screenText(page)];
  const link0 = await page.locator('[data-action="ivf-taxupload"]').allInnerTexts();
  check('the answers view has one link to upload a completed form instead', link0.length === 1 && /Upload it instead/.test(link0[0]), link0);
  // a W-8BEN-E built first and left unsigned: the upload voids it
  await pickRadio(page, 'ob-e8Ch3', 'corporation');
  await pickRadio(page, 'ob-e8Ch4', 'activeNffe');
  await Lib.submit(page);
  await page.waitForSelector('.ivf-tax-sign .es-doc-sign .es-page img', { timeout: 60000 }).catch(() => {});
  const first = await taxEnvelopes(page, invId);
  check('a W-8BEN-E was built to sign first', first.list.length === 1 && first.list[0].status === 'sent', first.list);
  await page.click('[data-action="ivf-taxanswers"]');
  await page.waitForSelector('input[name="ob-e8Ch3"]', { timeout: 20000 });
  // a partnership: chapter 3 "Something else" routes it
  await pickRadio(page, 'ob-e8Ch3', 'other');
  const line = await page.locator('.ivf-taxroute').allInnerTexts();
  const links = await page.locator('[data-action="ivf-taxupload"]').count();
  const inLine = await page.locator('.ivf-taxroute [data-action="ivf-taxupload"]').count();
  check('the routing line offers the upload of the completed form: one link, no address to send it to', line.length === 1 && /Upload the completed form, or continue without it now\./.test(line[0]) && !/@/.test(line[0]) && links === 1 && inLine === 1, { line, links, inLine });
  await page.screenshot({ path: path.join(dir, 'upload-route.png'), fullPage: true });
  await page.click('.ivf-taxroute [data-action="ivf-taxupload"]', { timeout: 5000 }).catch(() => {});
  await page.waitForSelector('#ob-taxUpFile', { timeout: 20000 }).catch(() => {});
  if (!(await page.locator('#ob-taxUpFile').count())) {
    check('the link opens the upload view', false, (await Lib.screenText(page)).slice(0, 300));
    return A.context.close();
  }
  const hd1 = await Lib.heading(page);
  const forms = await radioState(page, 'ob-taxUpForm');
  const shown = await visibleInputs(page);
  const btn = await page.locator('.ivf-form button[type=submit]').innerText();
  check('the upload view is the tax step with two questions: which form it is, and the file', hd1 === 'Tax certification' && JSON.stringify(without(shown, ['ob-taxUpForm'])) === '["ob-taxUpFile"]' && btn.trim() === 'Continue', { hd1, shown, btn });
  check('the forms offered to a foreign entity: W-8BEN-E, W-8IMY, W-8ECI, W-8EXP or another, nothing chosen for a routed status', JSON.stringify(forms.values) === JSON.stringify(['W-8BEN-E', 'W-8IMY', 'W-8ECI', 'W-8EXP', 'other']) && forms.chosen === '', forms);
  const accept = await page.getAttribute('#ob-taxUpFile', 'accept');
  check('the file input takes a PDF, PNG or JPEG', accept === 'application/pdf,image/png,image/jpeg', accept);
  screens.push(await Lib.screenText(page));
  // Back returns to the answers, with the routing answer kept
  await page.click('.ivf-form [data-action="ivf-taxanswers"]');
  await page.waitForSelector('input[name="ob-e8Ch3"]', { timeout: 20000 }).catch(() => {});
  const back = { hd: await Lib.heading(page), ch3: (await radioState(page, 'ob-e8Ch3')).chosen, route: await page.locator('.ivf-taxroute').count() };
  check('Back returns to the answers (chapter 3 still "Something else", the routing line shown)', back.hd === 'Tax certification' && back.ch3 === 'other' && back.route === 1, back);
  await page.click('.ivf-taxroute [data-action="ivf-taxupload"]');
  await page.waitForSelector('#ob-taxUpFile', { timeout: 20000 });
  await pickRadio(page, 'ob-taxUpForm', 'W-8IMY');
  const pdf = await samplePdf('Form W-8IMY - Kittiwake Point Partners LP (completed outside the portal)');
  const before = await storedIds(page);
  const chosen = await chooseFile(page, { name: 'W-8IMY Kittiwake Point.pdf', mimeType: 'application/pdf', buffer: pdf });
  check('the chosen PDF is shown as attached, with no message', /Attached: W-8IMY Kittiwake Point\.pdf/.test(chosen.hint) && chosen.errors.length === 0, chosen);
  const held = await storedIds(page);
  check('nothing is stored before Continue', JSON.stringify(held) === JSON.stringify(before), { before: before.length, now: held.length });
  await page.screenshot({ path: path.join(dir, 'upload-view.png'), fullPage: true });
  await Lib.submit(page);
  const hd2 = await Lib.heading(page);
  check('Continue moves on to the next step', hd2 === 'Distribution payments', hd2);
  const R = await uploadRecord(page, invId);
  const after = await storedIds(page);
  const added = after.filter((x) => before.indexOf(x) < 0);
  check('one file is stored, under the investor’s own id tax-<investor id>-<time in base 36>', added.length === 1 && idPattern(invId).test(added[0]), added);
  const tc = R.taxCert || {};
  check('taxForm is W-8IMY and taxCert is { form, uploaded true, fileId, fileName, at }, with no review mark', R.taxForm === 'W-8IMY' && JSON.stringify(Object.keys(tc).sort()) === JSON.stringify(['at', 'fileId', 'fileName', 'form', 'uploaded']) && tc.form === 'W-8IMY' && tc.uploaded === true && tc.fileId === added[0] && tc.fileName === 'W-8IMY Kittiwake Point.pdf' && /^\d{4}-\d{2}-\d{2}T/.test(tc.at || ''), R.taxCert);
  check('the stored file has the same bytes as the file chosen', !!R.stored && sha(Buffer.from(R.stored, 'base64')) === sha(pdf), { stored: R.stored ? sha(Buffer.from(R.stored, 'base64')) : '', chosen: sha(pdf) });
  check('the uploaded form counts as on file (the one on-file rule)', R.onFile === true && R.taxType === 'foreign-entity', { onFile: R.onFile, taxType: R.taxType });
  check('the change log reads "Tax form uploaded" naming W-8IMY', R.log.some((l) => /^Tax form uploaded :: .*W-8IMY/.test(l)) && !R.log.some((l) => /^Tax form not completed/.test(l)), R.log);
  const envs = await taxEnvelopes(page, invId);
  check('the unsigned W-8BEN-E is voided and its files deleted; no new envelope', envs.list.length === 1 && envs.list[0].status === 'voided' && !envs.list[0].files.doc && envs.flowEnv === '', envs.list);
  const T = await taxReaders(page, invId);
  check('the Account page reads "W-8IMY on file"', T.account === 'W-8IMY on file', T.account);
  check('the audit register reads "W-8IMY on file" and the tax-forms check does not list it as missing', T.audit.cell === 'W-8IMY on file' && !(T.audit.items || []).some((x) => x.indexOf(T.audit.holder.id) >= 0), T.audit);
  // taxReaders put a copy of this record on a sample holder for the audit: its file id is not that holder's own, so its row
  // names the form but offers no Download (T-06-45: the console downloads only a file under the investor's own tax- id)
  const holderEmail = await page.evaluate((id) => window.CVPortal.state.ws.investors.find((x) => x.id === id).email, T.audit.holder.id);
  const H = await consoleTaxRow(page, holderEmail, dir, 'upload-console-other.png');
  check('a record holding another investor’s tax- file id gets no Download', /W-8IMY uploaded/.test(H.text) && H.downloads === 0, { text: H.text.slice(0, 200), downloads: H.downloads });
  const C = await consoleTaxRow(page, spec.email, dir, 'upload-console.png');
  check('the sponsor’s row reads "W-8IMY uploaded <date>" with one Download', /W-8IMY uploaded [A-Z][a-z]+ \d{1,2}, \d{4}/.test(C.text) && !/W-8IMY signed/.test(C.text) && C.downloads === 1, C.text.slice(0, 300));
  check('the Download gives the same bytes as the file chosen', !!C.bytes && sha(C.bytes) === sha(pdf), { download: C.bytes ? sha(C.bytes) : C.error, chosen: sha(pdf) });
  const scr = Lib.leakCheck(screens.join('\n'));
  check('white label: no vendor name or forbidden word on the tax screens', scr.ok, scr.hits);
  check('no script error in the browser', A.errors.length === 0, A.errors);
  check('no request left the check server', A.net.external.length === 0, A.net.external);
  await A.context.close();
}

/** A real PNG: page 1 of a one-page PDF rendered by pdftoppm. */
async function samplePng(dir, line) {
  const src = path.join(dir, 'sample-src.pdf');
  fs.writeFileSync(src, await samplePdf(line));
  const pre = path.join(dir, 'sample-scan');
  const r = spawnSync('pdftoppm', ['-png', '-r', '40', '-singlefile', src, pre]);
  if (r.status !== 0) throw new Error('pdftoppm failed on ' + src);
  return fs.readFileSync(pre + '.png');
}

/**
 * upload-ira: an IRA (Harbor Trust Company Custodian FBO Bartholomew Achebe-Lindgren IRA) signs the W-9 the portal fills
 * in, goes Back to the tax step and uploads its custodian's own W-9 as a PNG instead. The upload view offers the custodian's
 * W-9 (chosen to start) or another form; Continue stores the PNG; the record names W-9 (uploaded); the W-9 signed earlier
 * stays completed with its Documents entry and file (an upload replaces nothing signed earlier); the sponsor's row reads
 * "W-9 uploaded <date>" and its Download gives the same bytes.
 */
async function uploadIraCase({ check, S }) {
  const A = await Lib.open(S, { context: { acceptDownloads: true } });
  const page = A.page;
  const dir = path.join(OUT, 'upload-ira');
  fs.mkdirSync(dir, { recursive: true });
  const spec = { name: 'Bartholomew Achebe-Lindgren', email: 'bartholomew.achebe@example.com', account: 'Harbor Trust Company Custodian FBO Bartholomew Achebe-Lindgren IRA' };
  const portal = await Lib.setupPortal(S, A);
  const inv = await Lib.createInvitation(page, { name: spec.name, email: spec.email, type: 'ira', account: spec.account, offeringId: portal.offeringId });
  await page.evaluate((t) => (location.hash = 'invite-' + t), inv.token);
  const w = await Lib.walk(page, { name: spec.name, acc: 'yes', basis: 0, until: /Tax certification/ });
  check('the invited IRA reaches the tax step', w.reached && w.at === 'Tax certification' && w.errors.length === 0, { seen: w.seen, errors: w.errors });
  if (!w.reached) return A.context.close();
  const invId = inv.investorId;
  const screens = [await Lib.screenText(page)];
  // first the W-9 the portal fills in, signed
  await Lib.submit(page);
  await page.waitForSelector('.ivf-tax-sign .es-doc-sign .es-page img', { timeout: 60000 }).catch(() => {});
  const made = await page.evaluate((id) => {
    const ws = window.CVPortal.state.ws;
    const i = ws.investors.find((x) => x.id === id);
    const env = (ws.envelopes || []).find((e) => e.id === (i.onboarding.flow || {}).taxEnvelopeId);
    return { env: env ? JSON.parse(JSON.stringify(env)) : null };
  }, invId);
  check('a W-9 was built to sign', !!made && !!made.env && made.env.taxForm.form === 'W-9', made && made.env && made.env.taxForm);
  if (!made || !made.env) return A.context.close();
  await Lib.finishTaxForm(page, signTaxForm(made.env.fields.find((f) => f.type === 'signature').id));
  const signed = await uploadRecord(page, invId);
  check('the W-9 is signed and on file', (await Lib.heading(page)) === 'Distribution payments' && signed.taxCert && signed.taxCert.signed === true && signed.taxCert.envelopeId === made.env.id, signed.taxCert);
  // Back to the tax step: the custodian's own W-9 uploaded instead
  await page.click('[data-action="ivf-back"]');
  await page.waitForFunction(() => document.querySelector('.ivf-form h1') && document.querySelector('.ivf-form h1').innerText === 'Tax certification', null, { timeout: 15000 });
  const link = await page.locator('[data-action="ivf-taxupload"]').allInnerTexts();
  check('the W-9 answers view has one link to upload a completed form instead', link.length === 1 && /Upload it instead/.test(link[0]), link);
  await page.click('[data-action="ivf-taxupload"]').catch(() => {});
  await page.waitForSelector('#ob-taxUpFile', { timeout: 20000 }).catch(() => {});
  if (!(await page.locator('#ob-taxUpFile').count())) {
    check('the link opens the upload view', false, (await Lib.screenText(page)).slice(0, 300));
    return A.context.close();
  }
  const forms = await radioState(page, 'ob-taxUpForm');
  const labels = await page.locator('.ivf-form fieldset:has(input[name="ob-taxUpForm"]) .choice-row strong').allInnerTexts();
  check('an IRA is offered the custodian’s Form W-9 (chosen to start) or another tax form', JSON.stringify(forms.values) === JSON.stringify(['W-9', 'other']) && forms.chosen === 'W-9' && labels[0] === 'The custodian’s Form W-9' && labels[1] === 'Another tax form', { forms, labels });
  screens.push(await Lib.screenText(page));
  await pickRadio(page, 'ob-taxUpForm', 'W-9');
  const png = await samplePng(dir, 'Form W-9 - Harbor Trust Company, custodian (completed outside the portal)');
  check('the sample is a PNG by its first bytes', png.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), png.subarray(0, 8).toString('hex'));
  const before = await storedIds(page);
  const chosen = await chooseFile(page, { name: 'custodian-w9.png', mimeType: 'image/png', buffer: png });
  check('the chosen PNG is shown as attached, with no message', /Attached: custodian-w9\.png/.test(chosen.hint) && chosen.errors.length === 0, chosen);
  await page.screenshot({ path: path.join(dir, 'upload-ira-view.png'), fullPage: true });
  await Lib.submit(page);
  const hd = await Lib.heading(page);
  check('Continue moves on to the next step', hd === 'Distribution payments', hd);
  const R = await uploadRecord(page, invId);
  const added = (await storedIds(page)).filter((x) => before.indexOf(x) < 0);
  const tc = R.taxCert || {};
  check('one file is stored, under tax-<investor id>-<time in base 36>', added.length === 1 && idPattern(invId).test(added[0]), added);
  check('taxForm is W-9 and taxCert is { form W-9, uploaded true, fileId, fileName, at }', R.taxForm === 'W-9' && JSON.stringify(Object.keys(tc).sort()) === JSON.stringify(['at', 'fileId', 'fileName', 'form', 'uploaded']) && tc.form === 'W-9' && tc.uploaded === true && tc.fileId === added[0] && tc.fileName === 'custodian-w9.png', R.taxCert);
  check('the stored file has the same bytes as the PNG chosen', !!R.stored && sha(Buffer.from(R.stored, 'base64')) === sha(png));
  check('the upload counts as on file; the log reads "Tax form uploaded" naming W-9', R.onFile === true && R.log.some((l) => /^Tax form uploaded :: .*: Form W-9, /.test(l)), { onFile: R.onFile, log: R.log });
  const envs = await taxEnvelopes(page, invId);
  const e1 = envs.list.find((e) => e.id === made.env.id);
  check('the W-9 signed earlier stays completed, with its Documents entry and its file', !!e1 && e1.status === 'completed' && e1.docs.length === 1 && e1.docs[0].file === true && envs.list.length === 1, envs.list);
  const C = await consoleTaxRow(page, spec.email, dir, 'upload-ira-console.png');
  check('the sponsor’s row reads "W-9 uploaded <date>" with one Download (not the signed W-9)', /W-9 uploaded [A-Z][a-z]+ \d{1,2}, \d{4}/.test(C.text) && !/W-9 signed/.test(C.text) && C.downloads === 1, C.text.slice(0, 300));
  check('the Download gives the same bytes as the PNG chosen', !!C.bytes && sha(C.bytes) === sha(png), { download: C.bytes ? sha(C.bytes) : C.error, chosen: sha(png) });
  const scr = Lib.leakCheck(screens.join('\n'));
  check('white label: no vendor name or forbidden word on the tax screens', scr.ok, scr.hits);
  check('no script error in the browser', A.errors.length === 0, A.errors);
  check('no request left the check server', A.net.external.length === 0, A.net.external);
  await A.context.close();
}

/**
 * upload-refused (T-06-45, D-30): a U.S. individual builds the W-9, goes Back without signing and opens the upload. A text
 * file named .pdf and a 26 MB PDF are each refused with one plain sentence and nothing is held or stored; a refused file
 * leaves a PDF attached before it in place; Back drops what was attached; Continue without a file moves on with nothing on
 * file, the unsigned W-9 left as it was, and "Tax form not completed" in the log.
 */
async function uploadRefusedCase({ check, S }) {
  const A = await Lib.open(S);
  const page = A.page;
  const dir = path.join(OUT, 'upload-refused');
  fs.mkdirSync(dir, { recursive: true });
  const who = { name: 'Ottoline Varga-Mbeki', email: 'ottoline.varga@example.com' };
  const { inv, w } = await toTaxStep(S, A, who);
  check('the invited U.S. individual reaches the tax step', w.reached && w.at === 'Tax certification' && w.errors.length === 0, { seen: w.seen, errors: w.errors });
  if (!w.reached) return A.context.close();
  const invId = inv.investorId;
  await Lib.submit(page);
  await page.waitForSelector('.ivf-tax-sign .es-doc-sign .es-page img', { timeout: 60000 }).catch(() => {});
  const first = await taxEnvelopes(page, invId);
  check('a W-9 was built to sign', first.list.length === 1 && first.list[0].status === 'sent', first.list);
  await page.click('[data-action="ivf-taxanswers"]');
  await page.waitForSelector('[data-action="ivf-taxupload"]', { timeout: 20000 }).catch(() => {});
  await page.click('[data-action="ivf-taxupload"]').catch(() => {});
  await page.waitForSelector('#ob-taxUpFile', { timeout: 20000 }).catch(() => {});
  if (!(await page.locator('#ob-taxUpFile').count())) {
    check('the link opens the upload view', false, (await Lib.screenText(page)).slice(0, 300));
    return A.context.close();
  }
  const forms = await radioState(page, 'ob-taxUpForm');
  check('a U.S. individual is offered Form W-9 (chosen to start) or another tax form', JSON.stringify(forms.values) === JSON.stringify(['W-9', 'other']) && forms.chosen === 'W-9', forms);
  const empty = 'PDF, PNG or JPEG, up to 25 MB.';
  const NOT_PDF = 'This file is not a PDF, PNG or JPEG, so it was not added.';
  const TOO_BIG = 'This file is 26 MB, more than the 25 MB this page accepts, so it was not added.';
  const before = await storedIds(page);
  const text = Buffer.from('Form W-9\nThis is a plain text file that was renamed to end in .pdf.\n', 'utf8');
  const t1 = await chooseFile(page, { name: 'my-w9.pdf', mimeType: 'application/pdf', buffer: text });
  check('a text file named .pdf is refused with one plain sentence, nothing attached', JSON.stringify(t1.errors) === JSON.stringify([NOT_PDF]) && t1.hint === empty, t1);
  await page.screenshot({ path: path.join(dir, 'upload-refused-text.png'), fullPage: true });
  const big = Buffer.alloc(26 * 1048576, 0x20);
  Buffer.from('%PDF-1.4\n', 'latin1').copy(big, 0);
  const t2 = await chooseFile(page, { name: 'scan-w9.pdf', mimeType: 'application/pdf', buffer: big });
  check('a 26 MB PDF is refused with one plain sentence, nothing attached', JSON.stringify(t2.errors) === JSON.stringify([TOO_BIG]) && t2.hint === empty, t2);
  await page.screenshot({ path: path.join(dir, 'upload-refused-big.png'), fullPage: true });
  const mid = await storedIds(page);
  check('nothing was stored for either refused file', JSON.stringify(mid) === JSON.stringify(before), { before: before.length, now: mid.length });
  // a good PDF, then a refused file: the PDF stays attached ("not added" means nothing changed)
  const pdf = await samplePdf('Form W-9 - Ottoline Varga-Mbeki (completed outside the portal)');
  const t3 = await chooseFile(page, { name: 'signed-w9.pdf', mimeType: 'application/pdf', buffer: pdf });
  check('a PDF is attached', /Attached: signed-w9\.pdf/.test(t3.hint) && t3.errors.length === 0, t3);
  const t4 = await chooseFile(page, { name: 'notes.pdf', mimeType: 'application/pdf', buffer: text });
  check('a refused file after it leaves the PDF attached, with the one sentence', JSON.stringify(t4.errors) === JSON.stringify([NOT_PDF]) && /Attached: signed-w9\.pdf/.test(t4.hint), t4);
  // Back drops what was attached; Continue without a file moves on (D-30)
  await page.click('.ivf-form [data-action="ivf-taxanswers"]');
  await page.waitForSelector('[data-action="ivf-taxupload"]', { timeout: 20000 });
  await page.click('[data-action="ivf-taxupload"]');
  await page.waitForSelector('#ob-taxUpFile', { timeout: 20000 });
  const again = { hint: await page.locator('#hint-taxUpFile').innerText(), errors: await Lib.fieldErrors(page) };
  check('after Back and the link again, nothing is attached and no message shows', again.hint === empty && again.errors.length === 0, again);
  await Lib.submit(page);
  const hd = await Lib.heading(page);
  const errs = await Lib.fieldErrors(page);
  check('Continue without a file moves on with no error', hd === 'Distribution payments' && errs.length === 0, { hd, errs });
  const R = await uploadRecord(page, invId);
  const after = await storedIds(page);
  check('nothing is on file: no taxForm, no taxCert; no tax- file stored', R.taxForm === '' && !R.taxCert && !after.some((x) => /^tax-/.test(x)), { taxForm: R.taxForm, taxCert: R.taxCert, tax: after.filter((x) => /^tax-/.test(x)) });
  check('the log reads "Tax form not completed", nothing uploaded', R.log.some((l) => /^Tax form not completed :: .*without a file/.test(l)) && !R.log.some((l) => /^Tax form uploaded/.test(l)), R.log);
  const envs = await taxEnvelopes(page, invId);
  check('the unsigned W-9 is left as it was (continuing without a file changes nothing)', envs.list.length === 1 && envs.list[0].status === 'sent' && envs.list[0].files.doc === true, envs.list);
  check('no script error in the browser', A.errors.length === 0, A.errors);
  check('no request left the check server', A.net.external.length === 0, A.net.external);
  await A.context.close();
}

const mmddyyyy = (iso) => {
  const [y, m, d] = String(iso).split('-');
  return `${m}-${d}-${y}`;
};
const usDate = (iso) => {
  const [y, m, d] = String(iso).split('-');
  return `${m}/${d}/${y}`;
};
const W9 = 'topmostSubform[0].Page1[0].';
const W8 = 'topmostSubform[0].Page1[0].';

/**
 * Plan 06-24 (owner-accepted removal, 2026-11-16; C-03): the self-serve edition has no on/off switch for the tax step.
 * Every investor needs a W-9 or a W-8 before distributions, so the console's "Collect a substitute W-9 certification"
 * toggle is gone from the self-serve settings, and a firm saved earlier with it off (tenant.onboarding.taxForm false) still
 * gets the tax step in every invitation, with every other step the same, and the certification in the typed activation
 * used when an investor has no open invitation. The accreditation toggle's hint says which offerings always ask. The
 * managed edition keeps its toggle, its hint and its behavior (the certification follows the toggle there).
 */
async function toggleOffCase({ check, S }) {
  const dir = path.join(OUT, 'toggle-off');
  fs.mkdirSync(dir, { recursive: true });
  const panelText = (page) =>
    page.evaluate(() => {
      const s = Array.from(document.querySelectorAll('section.cs-panel')).find((x) => /^Investor onboarding$/.test(((x.querySelector('.cs-panel-head h2') || {}).textContent || '').trim()));
      return s ? s.innerText.replace(/\s+/g, ' ').trim() : '(no Investor onboarding panel)';
    });
  // plan 06-25: accurate under every "Require verified accreditation" rule (Rule 506(c) under "Never" asks too)
  const HINT = 'Rule 506(b), Rule 506(c) and Regulation A Tier 2 offerings always ask: through a verification where your Integrations rules require one, otherwise as the investor’s own answer. Turn this on to ask in every other invitation too.';
  // the typed activation (no open invitation), resumed at its last step: Review and sign
  const typedReview = async (page, who) => {
    await page.evaluate((who) => {
      const NS = window.CVPortal;
      const ws = NS.state.ws;
      ws.tenant.onboarding.taxForm = who.taxForm;
      let i = ws.investors.find((x) => x.email === who.email);
      if (!i) {
        i = { id: `${ws.tenant.idPrefix}-${who.n}`, contact: who.name, title: who.name, type: 'individual', email: who.email, phone: '', address: '', tinLast4: '', accreditation: { basis: '', date: '' }, taxForm: '', edelivery: false, onboarding: { status: 'in_progress', step: 99, invited: NS.dates.today(), completed: '', source: 'manual' }, payment: { method: 'check', bank: null }, positions: [] };
        ws.investors.push(i);
      }
      NS.app.save(true);
      NS.state.role = 'investor';
      NS.store.set('role', 'investor');
      NS.startOnboarding(i.id);
    }, who);
    await page.waitForFunction(() => /Review and sign/.test(document.body.innerText), null, { timeout: 20000 });
    await page.waitForTimeout(300);
    return { text: await Lib.screenText(page), w9: await page.locator('#ob-w9').count() };
  };

  // Self-serve: the settings, then two invitations walked to the tax step, one with the old switch off and one with it on.
  {
    const A = await Lib.open(S);
    const page = A.page;
    const portal = await Lib.setupPortal(S, A);
    await Lib.consoleRoute(page, 'console-brand', 'section.cs-panel');
    // 19-11 re-base: Investor onboarding is in the Brand Studio's Pages section
    await page.locator('#view [data-action="studio-tab"][data-section="pages"]').click();
    await page.waitForTimeout(300);
    const pt = await panelText(page);
    await page.locator('section.cs-panel', { has: page.locator('.cs-panel-head h2', { hasText: 'Investor onboarding' }) }).first().screenshot({ path: path.join(dir, 'toggle-off-selfserve-settings.png') });
    check('self-serve settings: no "Collect a substitute W-9 certification" toggle and no switch bound to onboarding.taxForm', !/substitute W-9/i.test(pt) && (await page.locator('[data-bind="tenant:onboarding.taxForm"]').count()) === 0, pt);
    check('self-serve settings: no other tax-form switch in the Investor onboarding panel', !/W-9|W-8|tax form/i.test(pt), pt);
    check(`self-serve settings: the accreditation toggle's hint reads "${HINT}"`, pt.indexOf(`Ask for accreditation${HINT}`) >= 0 || pt.indexOf(`Ask for accreditation ${HINT}`) >= 0, pt);
    check('self-serve settings: the electronic delivery toggle and the direct deposit choice are still there', /Require consent to electronic delivery/.test(pt) && /Direct deposit/.test(pt), pt);
    const walkTo = async (taxForm, name, email) => {
      await page.evaluate((v) => {
        const NS = window.CVPortal;
        NS.state.ws.tenant.onboarding.taxForm = v;
        NS.state.role = 'investor';
        NS.app.save(true);
      }, taxForm);
      const inv = await Lib.createInvitation(page, { name, email, type: 'individual', offeringId: portal.offeringId });
      await page.evaluate((t) => (location.hash = 'invite-' + t), inv.token);
      const w = await Lib.walk(page, { name, acc: 'yes', basis: 0, until: /Tax certification/ });
      // the whole step list of the invitation (NS.inviteFlow.steps: the flow's own list, after the tax step too)
      const steps = await page.evaluate((id) => {
        const NS = window.CVPortal;
        const ws = NS.state.ws;
        return NS.inviteFlow.steps(ws, (ws.invitations || []).find((x) => x.id === id));
      }, inv.invitationId);
      return { w, steps, inv };
    };
    const off = await walkTo(false, 'Marisol Quennell-Achebe', 'marisol.quennell@example.com');
    await page.screenshot({ path: path.join(dir, 'toggle-off-tax-step.png'), fullPage: true });
    check('switch saved off: the invited U.S. individual still reaches the tax step (Tax certification)', off.w.reached && off.w.at === 'Tax certification' && off.w.errors.length === 0, { seen: off.w.seen, errors: off.w.errors });
    const offView = await page.evaluate(() => (document.querySelector('.ivf-form') || {}).innerText || '');
    check('switch saved off: the tax step leads to the official Form W-9', /Continue to the form/.test(offView), offView.slice(0, 300));
    const on = await walkTo(true, 'Desmond Okonkwo-Varga', 'desmond.okonkwo@example.com');
    check('switch on: the tax step is there too', on.w.reached && on.w.at === 'Tax certification', on.w.seen);
    // the progress line of each screen ("Step 3 of 10: Investor information"); the headings differ only by the welcomed name
    const bar = (seen) => seen.map((x) => x.replace(/ \|.*$/, ''));
    check('the screens walked to the tax step, with their step numbers, labels and totals, are the same with the switch saved off as on', bar(off.w.seen).length > 1 && JSON.stringify(bar(off.w.seen)) === JSON.stringify(bar(on.w.seen)), { off: off.w.seen, on: on.w.seen });
    check('the invitation\u2019s whole step list has the tax step and is the same with the switch saved off as on', Array.isArray(off.steps) && off.steps.indexOf('tax') >= 0 && JSON.stringify(off.steps) === JSON.stringify(on.steps), { off: off.steps, on: on.steps });
    // Plan 06-25 (gap 1 of 06-24): with no open invitation the self-serve investor goes through the guided invitation flow
    // and its tax step, never the typed activation's U.S.-only certification (the case typed-route walks it to the end).
    await page.evaluate(() => {
      const NS = window.CVPortal;
      const ws = NS.state.ws;
      ws.tenant.onboarding.taxForm = false;
      const i = { id: `${ws.tenant.idPrefix}-9871`, contact: 'Odile Brennan-Sato', title: 'Odile Brennan-Sato', type: 'individual', email: 'odile.brennan@example.com', phone: '', address: '', tinLast4: '', accreditation: { basis: '', date: '' }, taxForm: '', edelivery: false, onboarding: { status: 'in_progress', step: 99, invited: NS.dates.today(), completed: '', source: 'manual' }, payment: { method: 'check', bank: null }, positions: [] };
      ws.investors.push(i);
      NS.app.save(true);
      NS.state.role = 'investor';
      NS.store.set('role', 'investor');
      NS.startOnboarding(i.id);
    });
    await page.waitForTimeout(800);
    const typed = await page.evaluate(() => {
      const NS = window.CVPortal;
      const ws = NS.state.ws;
      const it = (ws.invitations || []).filter((x) => x.investorId === `${ws.tenant.idPrefix}-9871`).pop();
      return { hash: location.hash, text: document.body.innerText, w9: document.querySelectorAll('#ob-w9').length, steps: it ? NS.inviteFlow.steps(ws, it) : null };
    });
    await page.screenshot({ path: path.join(dir, 'toggle-off-selfserve-typed-route.png'), fullPage: true });
    check('switch saved off: an investor with no open invitation goes to the guided invitation flow with its tax step, not the typed W-9 certification', /^#invite-/.test(typed.hash) && Array.isArray(typed.steps) && typed.steps.indexOf('tax') >= 0 && !/Substitute Form W-9 certification/.test(typed.text) && typed.w9 === 0, { hash: typed.hash, steps: typed.steps, text: typed.text.slice(0, 600) });
    check('self-serve: no script error in the browser', A.errors.length === 0, A.errors);
    check('self-serve: no request left the check server', A.net.external.length === 0, A.net.external);
    await A.context.close();
  }

  // Managed (C-03): the toggle, its label and hint, and the certification following it, as before.
  {
    const A = await Lib.open(S);
    const page = A.page;
    await page.goto(`${S.origin}/index.html`);
    await page.evaluate(() => Object.keys(localStorage).forEach((k) => localStorage.removeItem(k)));
    await page.goto(`${S.origin}/index.html`);
    await page.waitForFunction(() => window.CVPortal && window.CVPortal.state && window.CVPortal.state.ws, null, { timeout: 20000 });
    const ed = await page.evaluate(() => {
      const NS = window.CVPortal;
      NS.state.role = NS.EDITION.owner;
      NS.store.set('role', NS.EDITION.owner);
      NS.app.go('console-brand');
      return NS.EDITION.id;
    });
    await page.waitForSelector('section.cs-panel', { timeout: 20000 });
    await page.waitForTimeout(300);
    const pt = await panelText(page);
    await page.locator('section.cs-panel', { has: page.locator('.cs-panel-head h2', { hasText: 'Investor onboarding' }) }).first().screenshot({ path: path.join(dir, 'toggle-off-managed-settings.png') }).catch(() => {});
    check('managed: the edition is managed and its settings keep "Collect a substitute W-9 certification" bound to onboarding.taxForm', ed === 'managed' && /Collect a substitute W-9 certification/.test(pt) && (await page.locator('[data-bind="tenant:onboarding.taxForm"]').count()) === 1, { ed, pt });
    check('managed: the accreditation hint is unchanged ("Regulation D 506(b) and 506(c) offerings.")', /Ask for accreditation ?Regulation D 506\(b\) and 506\(c\) offerings\./.test(pt), pt);
    const offT = await typedReview(page, { taxForm: false, n: 9872, name: 'Odile Brennan-Sato', email: 'odile.brennan@example.com' });
    check('managed: with the toggle off the review step has no W-9 certification (as before)', !/Substitute Form W-9 certification/.test(offT.text) && offT.w9 === 0, offT.text.slice(0, 900));
    const onT = await typedReview(page, { taxForm: true, n: 9872, name: 'Odile Brennan-Sato', email: 'odile.brennan@example.com' });
    check('managed: with the toggle on the review step has the W-9 certification (as before)', /Substitute Form W-9 certification/.test(onT.text) && onT.w9 === 1, onT.text.slice(0, 900));
    check('managed: no script error in the browser', A.errors.length === 0, A.errors);
    check('managed: no request left the check server', A.net.external.length === 0, A.net.external);
    await A.context.close();
  }
}

/**
 * Plan 06-25 (gap 1 of 06-24, D-09, D-30, C-03): a self-serve investor with no open invitation, who activates from the
 * portal (sign-in, the console's "Open activation", the role switch: every entry point calls NS.startOnboarding), is sent
 * through the guided invitation flow, as the offering link (selfInvite) and the portal subscribe entry points (plan 06-08)
 * already are, never the older typed activation with its U.S.-only substitute W-9 certification. Two investors:
 *  - a foreign individual whose invitation was cancelled: a new invitation of their own for the account only (the
 *    cancelled one is not reopened, no offering is added), the tax step's official W-8BEN, pre-filled, signed, read back;
 *    then the rest of the flow to the done screen;
 *  - a foreign entity the sponsor added by hand, never invited: the tax step's W-8BEN-E and its upload option.
 * The managed edition's typed activation is unchanged (toggle-off's managed part).
 */
async function typedRouteCase({ check, S }) {
  const A = await Lib.open(S, { context: { acceptDownloads: true } });
  const page = A.page;
  const dir = path.join(OUT, 'typed-route');
  fs.mkdirSync(dir, { recursive: true });
  const portal = await Lib.setupPortal(S, A);
  const screens = [];
  /** NS.startOnboarding as the portal's entry points call it, then where the investor landed. */
  const activate = async (investorId) => {
    const before = await page.evaluate((id) => {
      const NS = window.CVPortal;
      const ws = NS.state.ws;
      const i = ws.investors.find((x) => x.id === id);
      return { open: !!NS.inviteFlow.openFor(ws, i), ids: (ws.invitations || []).map((x) => x.id) };
    }, investorId);
    await page.evaluate((id) => {
      const NS = window.CVPortal;
      NS.state.role = 'investor';
      NS.store.set('role', 'investor');
      NS.startOnboarding(id);
    }, investorId);
    await page.waitForFunction(() => /^#(invite-|onboarding)/.test(location.hash) && (document.querySelector('.ivf-form h1') || document.querySelector('.ob-form h1')), null, { timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(400);
    const after = await page.evaluate(
      ({ id, ids }) => {
        const NS = window.CVPortal;
        const ws = NS.state.ws;
        const fresh = (ws.invitations || []).filter((x) => x.investorId === id && ids.indexOf(x.id) < 0);
        return { hash: location.hash, text: document.body.innerText, typed: !!document.querySelector('.ob-form[data-form="ob-step"]') && !document.querySelector('.ivf-form'), w9: document.querySelectorAll('#ob-w9').length, fresh: JSON.parse(JSON.stringify(fresh)), steps: fresh[0] ? NS.inviteFlow.steps(ws, fresh[0]) : null };
      },
      { id: investorId, ids: before.ids }
    );
    screens.push(after.text);
    return { before, after };
  };

  // 1. A foreign individual invited as one, whose invitation the sponsor then cancelled.
  const name = 'Ilse Vandermeulen-Okafor';
  const email = 'ilse.vandermeulen@example.org';
  const FTIN = '82047719536';
  const at = { country: 'Belgium', street: 'Rue des Tanneurs 14', city: 'Bruxelles', zip: '1000', dob: '1976-09-14' };
  const inv = await Lib.createInvitation(page, { name, email, type: 'foreign-individual', offeringId: portal.offeringId });
  await page.evaluate((id) => {
    const NS = window.CVPortal;
    const it = NS.state.ws.invitations.find((x) => x.id === id);
    it.status = 'cancelled';
    NS.app.save(true);
  }, inv.invitationId);
  const r1 = await activate(inv.investorId);
  await page.screenshot({ path: path.join(dir, 'typed-route-w8ben-welcome.png'), fullPage: true });
  check('the foreign individual has no open invitation before activating (the one sent was cancelled)', r1.before.open === false, r1.before);
  check('self-serve: with no open invitation the investor is sent to the guided invitation flow, not the typed activation', /^#invite-/.test(r1.after.hash) && !r1.after.typed, { hash: r1.after.hash, text: r1.after.text.slice(0, 400) });
  check('no "Substitute Form W-9 certification" and no #ob-w9 on the screen the investor lands on', !/Substitute Form W-9/i.test(r1.after.text) && r1.after.w9 === 0, r1.after.text.slice(0, 400));
  const it1 = r1.after.fresh[0] || {};
  check('one new invitation of the investor’s own, for the account only: no offering added, the cancelled one not reopened', r1.after.fresh.length === 1 && it1.offeringId === '' && it1.status !== 'cancelled' && !it1.existing && !!it1.token, r1.after.fresh);
  check('the new invitation’s steps are the account steps with the tax step, and no subscription', Array.isArray(r1.after.steps) && r1.after.steps.indexOf('tax') >= 0 && r1.after.steps.indexOf('subscribe') < 0 && r1.after.steps[0] === 'welcome' && r1.after.steps[r1.after.steps.length - 1] === 'done', r1.after.steps);
  const w = await Lib.walk(page, {
    name,
    until: /Tax certification/,
    profile: { dob: at.dob },
    onFilled: async (hd) => {
      if (!/Investor information/.test(hd)) return;
      await page.selectOption('#ob-country', at.country);
      await page.waitForTimeout(200);
      if (await page.locator('input[name="ob-citizen"][value="other"]').count()) await page.check('input[name="ob-citizen"][value="other"]');
      await page.fill('#ob-street', at.street);
      await page.fill('#ob-city', at.city);
      await page.fill('#ob-st', '');
      await page.fill('#ob-zip', at.zip);
      await page.fill('#ob-tin', '');
    }
  });
  check('the investor walks the guided flow to the tax step with no field error', w.reached && w.at === 'Tax certification' && w.errors.length === 0, { seen: w.seen, errors: w.errors });
  const lede = await page.evaluate(() => Array.from(document.querySelectorAll('.ivf-form p.lede')).map((x) => x.innerText).join(' '));
  screens.push(await Lib.screenText(page));
  await page.screenshot({ path: path.join(dir, 'typed-route-w8ben-tax-step.png'), fullPage: true });
  const citPick = await page.locator('#ob-w8Citizen').inputValue().catch(() => '(no country of citizenship asked)');
  check(`the tax step is the invitation's: the official Form W-8BEN, filled in from the answers, asking the country of citizenship (nothing chosen), not taking ${at.country} where she lives`, /Form W-8BEN is filled in from your answers/.test(lede) && !/where you live, as your country of citizenship/.test(lede) && citPick === '', { lede, citPick });
  if (citPick === '') await page.selectOption('#ob-w8Citizen', at.country);
  check('the tax step offers the upload of a completed form instead', (await page.locator('[data-action="ivf-taxupload"]').count()) >= 1);
  if (!w.reached) {
    await A.context.close();
    return;
  }
  await page.fill('#ob-ftin', FTIN);
  await Lib.submit(page);
  await page.waitForSelector('.ivf-tax-sign .es-doc-sign .es-page img', { timeout: 60000 });
  await page.waitForTimeout(400);
  const made = await flowW8(page, inv.investorId);
  check('Continue built the official W-8BEN (Rev. October 2021) for this investor to sign', !!made.env && made.env.kind === 'tax' && made.env.taxForm.form === 'W-8BEN' && made.env.taxForm.revision === 'Rev. October 2021' && made.env.signers.length === 1 && made.env.signers[0].investorId === inv.investorId, made.env && made.env.taxForm);
  await page.screenshot({ path: path.join(dir, 'typed-route-w8ben-signing.png'), fullPage: true });
  await Lib.finishTaxForm(page, signTaxForm(made.env.fields.find((f) => f.type === 'signature').id));
  check('signing moves on to Distribution payments', (await Lib.heading(page)) === 'Distribution payments', await Lib.heading(page));
  const got = await flowW8(page, inv.investorId);
  const tc = got.taxCert || {};
  check('investor.taxForm is W-8BEN and taxCert says signed by the investor, with the tax residence and the FTIN last four', got.taxForm === 'W-8BEN' && tc.form === 'W-8BEN' && tc.signed === true && tc.signedBy === name && tc.country === at.country && tc.ftinLast4 === FTIN.slice(-4), { taxForm: got.taxForm, tc });
  check('the full foreign tax ID is saved nowhere', got.all.indexOf(FTIN) < 0);
  const signed = Buffer.from(got.finished || '', 'base64');
  const signedFile = path.join(dir, 'typed-route-w8ben-signed.pdf');
  fs.writeFileSync(signedFile, signed);
  check('the stored file is the sealed signed copy', !!got.env && signed.length > 0 && got.env.sha256Signed === sha(signed), got.env && got.env.sha256Signed);
  if (signed.length) {
    const R = await rects(got.blank);
    const W1 = words(signedFile, 1);
    [
      [name, 'f_1[0]', 'line 1 name'],
      [at.country, 'f_2[0]', 'line 2 country of citizenship'],
      [at.street, 'f_3[0]', 'line 3 street'],
      [`${at.city} ${at.zip}`, 'f_4[0]', 'line 3 city line'],
      [FTIN, 'f_10[0]', 'line 6a foreign tax ID'],
      [mmddyyyy(at.dob), 'f_12[0]', 'line 8 date of birth (MM-DD-YYYY)']
    ].forEach(([want, f, what]) => {
      const inside = wordsIn(W1, R.of[W8 + f], 1);
      check(`signed W-8BEN ${what}: "${want}" prints inside its own field`, inside === want, { field: f, inside });
    });
  }
  const rest = await Lib.walk(page, { name, until: /all set|paperwork is complete/i });
  screens.push(await Lib.screenText(page));
  await page.screenshot({ path: path.join(dir, 'typed-route-w8ben-done.png'), fullPage: true });
  check('the investor finishes the flow (payments, then the done screen) with no field error', rest.reached && rest.errors.length === 0, { seen: rest.seen, errors: rest.errors });
  const fin = await page.evaluate((id) => {
    const i = window.CVPortal.state.ws.investors.find((x) => x.id === id);
    return { status: i.onboarding.status, taxForm: i.taxForm };
  }, inv.investorId);
  check('the account is activated with the W-8BEN on file (not "W-9")', fin.status === 'complete' && fin.taxForm === 'W-8BEN', fin);

  // 2. A foreign entity the sponsor added by hand: no invitation was ever sent.
  const ent = await page.evaluate(() => {
    const NS = window.CVPortal;
    const ws = NS.state.ws;
    const i = { id: `${ws.tenant.idPrefix}-9925`, contact: 'Matthias Oyelowo-Lindgren', title: 'Brightwater Holdings Ltd.', type: 'entity', taxType: 'foreign-entity', email: 'matthias.oyelowo@example.org', phone: '', address: '', tinLast4: '', accreditation: { basis: '', date: '' }, taxForm: '', edelivery: false, onboarding: { status: 'invited', step: 0, invited: NS.dates.today(), completed: '', source: 'manual' }, payment: { method: 'check', bank: null }, positions: [] };
    ws.investors.push(i);
    NS.app.save(true);
    return i.id;
  });
  const r2 = await activate(ent);
  check('the foreign entity (never invited) is sent to the guided invitation flow too', /^#invite-/.test(r2.after.hash) && !r2.after.typed && r2.after.fresh.length === 1 && r2.after.fresh[0].offeringId === '', { hash: r2.after.hash, fresh: r2.after.fresh });
  const w2 = await Lib.walk(page, {
    name: 'Matthias Oyelowo-Lindgren',
    until: /Tax certification/,
    onFilled: async (hd) => {
      if (!/Investor information/.test(hd)) return;
      await page.selectOption('#ob-country', 'Bermuda');
      await page.waitForTimeout(200);
      await page.fill('#ob-street', '7 Par-la-Ville Road');
      await page.fill('#ob-city', 'Hamilton');
      await page.fill('#ob-st', '');
      await page.fill('#ob-zip', 'HM 11');
      await page.fill('#ob-formation', 'Bermuda');
      await page.fill('#ob-tin', '');
    }
  });
  check('the foreign entity reaches the tax step with no field error', w2.reached && w2.at === 'Tax certification' && w2.errors.length === 0, { seen: w2.seen, errors: w2.errors });
  const lede2 = await page.evaluate(() => Array.from(document.querySelectorAll('.ivf-form p.lede')).map((x) => x.innerText).join(' '));
  screens.push(await Lib.screenText(page));
  await page.screenshot({ path: path.join(dir, 'typed-route-w8bene-tax-step.png'), fullPage: true });
  check('its tax step is the official Form W-8BEN-E, with the upload option', /W-8BEN-E/.test(lede2) && (await page.locator('[data-action="ivf-taxupload"]').count()) >= 1, lede2);
  check('no screen of either investor shows the typed substitute W-9 certification', !screens.some((x) => /Substitute Form W-9|I certify the statements above/i.test(x)), '');
  const lk = Lib.leakCheck(screens.join('\n'));
  check('white label: the screens pass the leak check', lk.ok, lk.hits);
  check('no script error in the browser', A.errors.length === 0, A.errors);
  check('no request left the check server', A.net.external.length === 0, A.net.external);
  await A.context.close();
}

/* ---------- Plan 06-26: the sponsor requests a tax form again (owner decision on the verification's human item 3) ---------- */

/** The console's investor row for one email: its text, its type cell, whether it offers "Request tax form". */
async function investorRow(page, email) {
  await page.evaluate(() => {
    window.CVPortal.state.role = 'sponsor';
  });
  await Lib.consoleRoute(page, 'console-investors', '.cs-tbl');
  const row = page.locator('table.cs-tbl:has(th:text-is("Paid by")) tbody tr', { hasText: email }).first();
  await row.scrollIntoViewIfNeeded().catch(() => {});
  return { row, text: (await row.innerText().catch(() => '')).replace(/\s+/g, ' '), request: await row.locator('[data-action="tax-request"]').count() };
}
/** The tax-form request invitations of one investor, the investor's tax record and their change-log entries. */
const taxRequests = (page, id) =>
  page.evaluate((iid) => {
    const NS = window.CVPortal;
    const ws = NS.state.ws;
    const i = ws.investors.find((x) => x.id === iid) || {};
    const its = (ws.invitations || []).filter((x) => x.investorId === iid && x.taxRequest);
    return {
      its: its.map((x) => ({ id: x.id, token: x.token, status: x.status, existing: !!x.existing, offeringId: x.offeringId, cents: x.cents, link: x.link, steps: NS.inviteFlow.steps(ws, x) })),
      taxForm: i.taxForm || '',
      taxCert: JSON.parse(JSON.stringify(i.taxCert || null)),
      onFile: NS.inviteFlow.taxOnFile(i),
      keep: { address: i.address, payment: JSON.parse(JSON.stringify(i.payment || null)), positions: (i.positions || []).length, status: i.onboarding.status, accreditation: JSON.parse(JSON.stringify(i.accreditation || null)) },
      log: (ws.audit || []).filter((e) => e.record === iid).map((e) => `${e.action} :: ${e.detail}`)
    };
  }, id);

/**
 * Plan 06-26 (local mode; D-01, D-09, D-30, C-03). On the sponsor's Investors page an investor on file whose tax form is
 * missing, not signed, or whose signed copy was not received has a "Request tax form" action; one with a form on file has
 * none. The action makes an invitation for that investor holding the tax step and the done screen only (a second click
 * reuses it), logs the request, and shows the email to send. The investor opens it: the official form for their type,
 * pre-filled from the record (a U.S. individual's W-9 asks only the taxpayer ID; a foreign individual's W-8BEN has the
 * citizenship they gave before chosen), signed on the page, or finished without a signature (nothing required). The row
 * then reads "W-9 signed <date>" with the download of the signed copy, and the rest of the record is as it was. The
 * managed edition's Investors page has no such action.
 */
async function taxRequestCase({ check, S }) {
  const A = await Lib.open(S, { context: { acceptDownloads: true } });
  const page = A.page;
  const dir = path.join(OUT, 'tax-request');
  fs.mkdirSync(dir, { recursive: true });
  await Lib.setupPortal(S, A);
  const SSN = '468023917';
  // Three active investors of the sample portal: a U.S. individual whose W-9 was finished without a signature, a foreign
  // individual whose signed W-8BEN never reached the console, and one with a W-9 on file.
  const who = await page.evaluate(() => {
    const NS = window.CVPortal;
    const ws = NS.state.ws;
    const done = ws.investors.filter((x) => x.onboarding && x.onboarding.status === 'complete' && x.type === 'individual' && x.email);
    const [a, b, c, d] = done;
    const at = new Date().toISOString();
    // a and b onboarded through the portal: their consent to electronic records and signatures is on the record
    [a, b].forEach((x) => (x.esignConsent = { at: '2026-03-02T15:04:05Z', scope: 'Electronic records and signatures (ESIGN Act, UETA)' }));
    delete d.esignConsent;
    Object.assign(d, { taxForm: '' });
    delete d.taxCert;
    Object.assign(a, { contact: 'Theodora Kowalczyk-Brandt', title: 'Theodora Kowalczyk-Brandt', taxType: 'us-individual', address: '2287 Willow Bend Drive, Boise, ID 83706', country: 'United States', citizenship: 'us', taxForm: 'W-9', taxCert: { form: 'W-9', revision: 'Rev. March 2024', envelopeId: 'env-old-unsigned', at, signed: false, signedBy: '' } });
    Object.assign(b, { contact: 'Zoë Müller-Łukasz', title: 'Zoë Müller-Łukasz', taxType: 'foreign-individual', address: 'Königsallee 27, Düsseldorf, 40212, Germany', country: 'Germany', citizenship: 'other', taxForm: 'W-8BEN', taxCert: { form: 'W-8BEN', revision: 'Rev. October 2021', envelopeId: 'env-never-came', at, signed: true, signedBy: 'Zoë Müller-Łukasz', country: 'Germany', citizenship: 'Austria', ftinLast4: '8901', noFtin: false, treatyCountry: 'Germany', validUntil: '2029-12-31', received: false } });
    Object.assign(c, { taxForm: 'W-9' });
    delete c.taxCert;
    NS.app.save(true);
    return [a, b, c, d].map((x) => ({ id: x.id, email: x.email, name: x.contact }));
  });
  const [us, fr, ok, nc] = who;
  const screens = [];

  // The Investors page.
  let r = await investorRow(page, us.email);
  check('the row of an investor whose W-9 is not signed reads "W-9 not signed" and offers "Request tax form"', /W-9 not signed/.test(r.text) && r.request === 1, { text: r.text.slice(0, 300), request: r.request });
  const rf = await investorRow(page, fr.email);
  check('the row of an investor whose signed W-8BEN was not received offers "Request tax form"', /copy not received/.test(rf.text) && rf.request === 1, { text: rf.text.slice(0, 300), request: rf.request });
  check('the row of a foreign individual shows the type "Foreign individual"', /Foreign individual/.test(rf.text), rf.text.slice(0, 200));
  const ro = await investorRow(page, ok.email);
  check('an investor with a tax form on file has no "Request tax form"', ro.request === 0, ro.text.slice(0, 300));
  await page.screenshot({ path: path.join(dir, 'tax-request-console-before.png'), fullPage: false });
  if (!r.request) {
    await A.context.close();
    return;
  }

  // Request it: one invitation for the tax step and the done screen, logged, its email shown.
  await r.row.locator('[data-action="tax-request"]').click();
  await page.waitForSelector('#dlg[open] .inv8-email', { timeout: 15000 });
  const dlg = (await page.locator('#dlg').innerText()).replace(/\s+/g, ' ');
  await page.screenshot({ path: path.join(dir, 'tax-request-email.png'), fullPage: false });
  check('the email to send asks for the Form W-9 only (no onboarding, ID or bank details, no subscription)', /your Form W-9/.test(dlg) && /complete your Form W-9/.test(dlg) && !/photo ID|bank account details|10 to 15 minutes|subscri/i.test(dlg), dlg.slice(0, 700));
  screens.push(dlg);
  await page.click('#dlg [data-action="close-dialog"]').catch(() => {});
  let q = await taxRequests(page, us.id);
  const it = q.its[0] || {};
  check('one invitation for this investor, marked as a tax-form request for an investor on file, with no offering or commitment', q.its.length === 1 && it.existing === true && it.offeringId === '' && !it.cents && !!it.token, q.its);
  check('its steps are the tax step and the done screen only (the investor’s consent to electronic signatures is on the record)', JSON.stringify(it.steps) === JSON.stringify(['tax', 'done']), it.steps);
  check('the change log records the request: "Tax form requested", naming the Form W-9', q.log.some((l) => /^Tax form requested :: .*Form W-9/.test(l)), q.log.slice(-3));
  r = await investorRow(page, us.email);
  check('the row says the tax form was requested, with the date', /Tax form requested [A-Z][a-z]+ \d{1,2}, \d{4}/.test(r.text), r.text.slice(0, 300));
  await r.row.locator('[data-action="tax-request"]').click();
  await page.waitForSelector('#dlg[open] .inv8-email', { timeout: 15000 });
  await page.click('#dlg [data-action="close-dialog"]').catch(() => {});
  q = await taxRequests(page, us.id);
  check('a second "Request tax form" reuses the open request (still one invitation)', q.its.length === 1 && q.its[0].id === it.id, q.its.map((x) => x.id));

  // The investor opens it.
  await page.evaluate((t) => (location.hash = 'invite-' + t), it.token);
  await page.waitForSelector('.ivf-form h1', { timeout: 30000 });
  const head = await Lib.heading(page);
  const count = await page.locator('.ivf-progress .ob-count').innerText().catch(() => '');
  const shown = await visibleInputs(page);
  const step = await page.locator('.ivf-form').innerText();
  screens.push(step);
  await page.screenshot({ path: path.join(dir, 'tax-request-w9-step.png'), fullPage: true });
  check('the link opens on the tax step: "Step 1 of 2: Tax certification"', head === 'Tax certification' && /Step 1 of 2/.test(count), { head, count });
  check('the step says the firm asked for the tax form and that this link covers that form only', /asked you for your tax form/.test(step) && /this link covers that form only/i.test(step), step.slice(0, 400));
  check('the W-9 is pre-filled from the record: only the taxpayer ID is asked (name and address known)', JSON.stringify(shown) === JSON.stringify(['ob-tin']), shown);
  await page.fill('#ob-tin', SSN);
  await Lib.submit(page);
  await page.waitForSelector('.ivf-tax-sign .es-finish', { timeout: 60000 });
  const env = await page.evaluate((iid) => {
    const ws = window.CVPortal.state.ws;
    const i = ws.investors.find((x) => x.id === iid);
    const e = (ws.envelopes || []).find((x) => x.id === (i.onboarding.flow || {}).taxEnvelopeId);
    return e ? { id: e.id, form: e.taxForm.form, sig: (e.fields.find((f) => f.type === 'signature') || {}).id } : null;
  }, us.id);
  check('Continue builds the official W-9 for this investor', !!env && env.form === 'W-9', env);
  await page.screenshot({ path: path.join(dir, 'tax-request-w9-signing.png'), fullPage: true });
  await Lib.finishTaxForm(page, signTaxForm(env && env.sig));
  await page.waitForSelector('.ivf-done', { timeout: 30000 });
  const done = await page.locator('.ivf-done').innerText();
  screens.push(done);
  await page.screenshot({ path: path.join(dir, 'tax-request-w9-done.png'), fullPage: true });
  check('the done screen follows: the Form W-9 is signed and a copy is in the investor’s Documents; nothing about a subscription or an account', /Your Form W-9 is signed/.test(done) && /Documents/.test(done) && !/subscri|account is active|You’re all set/i.test(done), done.slice(0, 500));

  // Back in the console.
  q = await taxRequests(page, us.id);
  check('the record now holds the signed W-9 from this request (on file)', q.taxForm === 'W-9' && !!q.taxCert && q.taxCert.signed === true && q.taxCert.envelopeId === (env && env.id) && q.onFile === true, q.taxCert);
  check('the request is completed', q.its[0] && q.its[0].status === 'completed', q.its[0]);
  check('the rest of the record is as it was (address, bank, positions, status, accreditation)', q.keep.address === '2287 Willow Bend Drive, Boise, ID 83706' && q.keep.status === 'complete' && q.keep.positions > 0, q.keep);
  check('the change log records the request finished, with the form signed', q.log.some((l) => /^Tax form request finished :: .*Form W-9 signed/.test(l)), q.log.slice(-4));
  check('no saved workspace or change-log entry holds the full taxpayer ID', !(await page.evaluate((s) => JSON.stringify(window.CVPortal.state.ws).indexOf(s) >= 0 || Object.keys(localStorage).some((k) => String(localStorage.getItem(k)).indexOf(s) >= 0), SSN)));
  r = await investorRow(page, us.email);
  check('the row reads "W-9 signed <date>" with a Download, and no longer offers "Request tax form"', /W-9 signed [A-Z][a-z]+ \d{1,2}, \d{4}/.test(r.text) && r.request === 0 && !/Tax form requested/.test(r.text), r.text.slice(0, 300));
  await page.screenshot({ path: path.join(dir, 'tax-request-console-after.png'), fullPage: false });
  let dl = '';
  try {
    const [d] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), r.row.locator('[data-action="kyc-iv-file"]').first().click()]);
    dl = fs.readFileSync(await d.path());
  } catch (e) {
    dl = '';
  }
  const stored = await page.evaluate(async (id) => {
    const NS = window.CVPortal;
    const e = NS.state.ws.envelopes.find((x) => x.id === id);
    const b = e && e.signedDocId ? await NS.ops.files.get(e.signedDocId) : null;
    return b ? Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', await b.arrayBuffer())), (x) => x.toString(16).padStart(2, '0')).join('') : '';
  }, env && env.id);
  check('the Download is the signed copy stored for this request (same SHA-256)', !!dl.length && sha(dl) === stored, { download: dl.length ? sha(dl) : 'none', stored });
  if (dl.length) {
    const f = path.join(dir, 'w9-signed.pdf');
    fs.writeFileSync(f, dl);
    certNames(check, f, 7, 'W-9');
  }

  // The foreign individual: the W-8BEN, citizenship chosen from her earlier answer; finished without a signature (D-30).
  const rf2 = await investorRow(page, fr.email);
  await rf2.row.locator('[data-action="tax-request"]').click();
  await page.waitForSelector('#dlg[open] .inv8-email', { timeout: 15000 });
  const dlg2 = (await page.locator('#dlg').innerText()).replace(/\s+/g, ' ');
  check('the foreign individual’s request names the Form W-8BEN', /your Form W-8BEN/.test(dlg2), dlg2.slice(0, 300));
  await page.click('#dlg [data-action="close-dialog"]').catch(() => {});
  const qf = await taxRequests(page, fr.id);
  await page.evaluate((t) => (location.hash = 'invite-' + t), (qf.its[0] || {}).token);
  await page.waitForSelector('.ivf-form h1', { timeout: 30000 });
  const w8 = await page.evaluate(() => ({ text: document.querySelector('.ivf-form').innerText, cit: (document.getElementById('ob-w8Citizen') || {}).value || '' }));
  const shown8 = await visibleInputs(page);
  screens.push(w8.text);
  await page.screenshot({ path: path.join(dir, 'tax-request-w8ben-step.png'), fullPage: true });
  check('her request opens on the W-8BEN with the country of citizenship she gave before (Austria) chosen, and asks the foreign tax ID; street and city come from the record', /Form W-8BEN/.test(w8.text) && w8.cit === 'Austria' && JSON.stringify(shown8) === JSON.stringify(['ob-w8Citizen', 'ob-ftin', 'ob-noFtin']), { cit: w8.cit, shown: shown8 });
  await Lib.submit(page);
  await page.waitForSelector('.ivf-tax-sign .es-finish', { timeout: 60000 });
  const made8 = await flowW8(page, fr.id);
  const f8 = path.join(dir, 'w8ben-filled.pdf');
  fs.writeFileSync(f8, Buffer.from(made8.filled || '', 'base64'));
  const R8 = await rects(made8.blank);
  const W8w = words(f8, 1);
  check('the W-8BEN carries her name, Austria on line 2, her street and city line from the record, Germany as residence and treaty country', wordsIn(W8w, R8.of[W8 + 'f_1[0]'], 1) === 'Zoë Müller-Łukasz' && wordsIn(W8w, R8.of[W8 + 'f_2[0]'], 1) === 'Austria' && wordsIn(W8w, R8.of[W8 + 'f_3[0]'], 1) === 'Königsallee 27' && wordsIn(W8w, R8.of[W8 + 'f_4[0]'], 1) === 'Düsseldorf 40212' && wordsIn(W8w, R8.of[W8 + 'f_5[0]'], 1) === 'Germany' && wordsIn(W8w, R8.of[W8 + 'f_13[0]'], 1) === 'Germany', ['f_1[0]', 'f_2[0]', 'f_3[0]', 'f_4[0]', 'f_5[0]', 'f_13[0]'].map((x) => wordsIn(W8w, R8.of[W8 + x], 1)));
  await Lib.finishTaxForm(page);
  await page.waitForSelector('.ivf-done', { timeout: 30000 });
  const done8 = await page.locator('.ivf-done').innerText();
  check('finishing without a signature reaches the done screen (nothing required), which says the form is not signed and the firm may ask again', /without signing/.test(done8) && /may ask you for it again/.test(done8), done8.slice(0, 400));
  const qf2 = await taxRequests(page, fr.id);
  check('her record says W-8BEN not signed', qf2.taxForm === 'W-8BEN' && !!qf2.taxCert && qf2.taxCert.signed === false && qf2.onFile === false, qf2.taxCert);
  const rf3 = await investorRow(page, fr.email);
  check('her row reads "W-8BEN not signed" and offers "Request tax form" again', /W-8BEN not signed/.test(rf3.text) && rf3.request === 1, rf3.text.slice(0, 300));

  // An investor with no tax form and no consent to electronic signatures on the record (added by hand, say): the request
  // asks that consent first (the welcome screen), then the tax step and the done screen.
  const rn = await investorRow(page, nc.email);
  check('an investor on file with no tax form offers "Request tax form"', rn.request === 1, rn.text.slice(0, 300));
  if (rn.request) {
    await rn.row.locator('[data-action="tax-request"]').click();
    await page.waitForSelector('#dlg[open] .inv8-email', { timeout: 15000 });
    await page.click('#dlg [data-action="close-dialog"]').catch(() => {});
  }
  const qn = await taxRequests(page, nc.id);
  check('with no consent on the record its steps are the consent (welcome) screen, the tax step and the done screen', qn.its.length === 1 && JSON.stringify(qn.its[0].steps) === JSON.stringify(['welcome', 'tax', 'done']), qn.its.map((x) => x.steps));
  if (qn.its[0]) {
    await page.evaluate((t) => (location.hash = 'invite-' + t), qn.its[0].token);
    await page.waitForSelector('.ivf-form h1', { timeout: 30000 });
    const wl = await page.locator('.ivf-form').innerText();
    screens.push(wl);
    await page.screenshot({ path: path.join(dir, 'tax-request-welcome.png'), fullPage: true });
    check('its welcome screen says the firm asks for the tax form and asks the consent to electronic records and signatures', /asks you for your tax form/.test(wl) && /Consent to electronic records and signatures/.test(wl) && !/subscribe|open an investor account/i.test(wl), wl.slice(0, 400));
  }

  const scr = Lib.leakCheck(screens.join('\n'));
  check('white label: no vendor name or forbidden word on these screens', scr.ok, scr.hits);
  check('no script error in the browser', A.errors.length === 0, A.errors);
  check('no request left the check server', A.net.external.length === 0, A.net.external);
  await A.context.close();

  // C-03: the managed edition's Investors page has no such action, even for an investor whose tax form is not signed.
  const M = await Lib.open(S);
  const mp = M.page;
  await mp.goto(`${S.origin}/index.html`);
  await mp.evaluate(() => Object.keys(localStorage).forEach((k) => localStorage.removeItem(k)));
  await mp.goto(`${S.origin}/index.html`);
  await mp.waitForFunction(() => window.CVPortal && window.CVPortal.state && window.CVPortal.state.ws, null, { timeout: 20000 });
  const m = await mp.evaluate(() => {
    const NS = window.CVPortal;
    const ws = NS.state.ws;
    const i = ws.investors.find((x) => x.onboarding && x.onboarding.status === 'complete');
    Object.assign(i, { taxForm: 'W-9', taxCert: { form: 'W-9', envelopeId: 'env-x', signed: false, signedBy: '' } });
    NS.app.save(true);
    NS.state.role = NS.EDITION.owner;
    NS.store.set('role', NS.EDITION.owner);
    NS.app.go('console-investors');
    return { ed: NS.EDITION.id, email: i.email };
  });
  await mp.waitForSelector('.cs-tbl', { timeout: 20000 });
  await mp.waitForTimeout(300);
  check('managed (C-03): the Investors page has no "Request tax form", even for an investor whose W-9 is not signed', m.ed === 'managed' && (await mp.locator('[data-action="tax-request"]').count()) === 0, m);
  check('managed: no script error in the browser', M.errors.length === 0, M.errors);
  await M.context.close();
}

/* ---------- Plan 06-27 (D-10): the sponsor chooses to include the tax form when inviting an investor on file ---------- */

/** The console's invite panel open on one tab ('single' or 'bulk'). */
async function openInvite(page, tab) {
  await Lib.consoleRoute(page, 'console-investors', '[data-action=invite-toggle]');
  if ((await page.locator('.inv8-form, [data-form="invite-bulk"]').count()) === 0) await page.click('[data-action=invite-toggle]');
  await page.waitForSelector('[data-action="invite-tab"]', { timeout: 10000 });
  await page.click(`[data-action="invite-tab"][data-t="${tab}"]`);
  await page.waitForTimeout(250);
}
/** The visible controls of the console's single invite form, by id, and whether the "Include tax form" box is visible and ticked. */
const inviteControls = (page) =>
  page.evaluate(() => {
    const f = document.querySelector('.inv8-form[data-form="invite-one"]');
    const vis = (el) => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
    const box = document.getElementById('iv-includeTax');
    const lab = box ? box.closest('label') : null;
    return { ids: f ? Array.from(f.querySelectorAll('input, select, textarea')).filter((el) => el.type !== 'hidden' && vis(el)).map((el) => el.id || el.name) : [], box: !!box && vis(box), checked: !!box && box.checked, label: lab ? lab.innerText.replace(/\s+/g, ' ').trim() : '' };
  });
/** The invitations of one investor: flags, steps and token. */
const invitesOf = (page, id) =>
  page.evaluate((iid) => {
    const NS = window.CVPortal;
    const ws = NS.state.ws;
    return (ws.invitations || []).filter((x) => x.investorId === iid).map((x) => ({ id: x.id, token: x.token, status: x.status, existing: !!x.existing, includeTax: x.includeTax === true, taxRequest: !!x.taxRequest, offeringId: x.offeringId, steps: NS.inviteFlow.steps(ws, x) }));
  }, id);

/**
 * Plan 06-27 (local mode; D-10, D-09, D-30, D-06, C-03). Inviting an investor already on file, the sponsor gets one choice,
 * "Include tax form", unticked by default and shown only for an investor on file. Ticked, the short flow is welcome, status,
 * tax, subscribe, agreement, done: the tax step is the official form for the investor's type, pre-filled from the record
 * (a U.S. individual's W-9 asks only the taxpayer ID), signed on the page; the signed form reaches the record and the row.
 * Not ticked, the flow is unchanged. The same choice on a list import that reaches an investor on file, carried by "Invite
 * again"; never added to the investor's own portal subscribe entry point; absent from the managed edition.
 */
async function includeTaxCase({ check, S }) {
  const A = await Lib.open(S, { context: { acceptDownloads: true } });
  const page = A.page;
  const dir = path.join(OUT, 'include-tax');
  fs.mkdirSync(dir, { recursive: true });
  const off = await Lib.setupPortal(S, A);
  await page.evaluate((a) => { window.CVPortal.state.ws.tenant.postalAddress = a; window.CVPortal.app.save(true); }, '1 Harbor Way, Boston, MA 02110'); // plan 13-09 (B1b): the firm's postal address (emails.js SAMPLE_ADDRESS), so the C-06 stop, now on, lets an invitation to a new offering go
  const SSN = '529047318';
  const screens = [];
  // Five active investors on file, none with an open invitation: a (invited with the box ticked, walks it), b (not ticked),
  // c (a list import with the box ticked), e (subscribes from the portal on their own).
  const who = await page.evaluate((oid) => {
    const NS = window.CVPortal;
    const ws = NS.state.ws;
    const OPEN = ['sent', 'opened', 'in_progress', 'expired'];
    const free = ws.investors.filter((x) => x.onboarding && x.onboarding.status === 'complete' && x.type === 'individual' && x.email && !(ws.invitations || []).some((y) => y.investorId === x.id && OPEN.indexOf(y.status) >= 0) && !(ws.requests || []).some((r) => r.investorId === x.id && r.offeringId === oid && r.status === 'pending'));
    const [a, b, c, e] = free;
    if (!e) return null;
    const consent = { at: '2026-03-02T15:04:05Z', scope: 'Electronic records and signatures (ESIGN Act, UETA)' };
    Object.assign(a, { contact: 'Ingrid Achterberg-Sowell', title: 'Ingrid Achterberg-Sowell', taxType: 'us-individual', address: '1418 Juniper Hollow Road, Missoula, MT 59801', country: 'United States', citizenship: 'us', esignConsent: consent, taxForm: 'W-9', taxCert: { form: 'W-9', revision: 'Rev. March 2024', envelopeId: 'env-old-unsigned', at: '2025-02-01T10:00:00Z', signed: false, signedBy: '' } });
    [b, c, e].forEach((x) => (x.esignConsent = consent));
    NS.app.save(true);
    return [a, b, c, e].map((x) => {
      const parts = String(x.contact).trim().split(/\s+/);
      return { id: x.id, email: x.email, name: x.contact, first: parts[0], last: parts.slice(1).join(' ') || parts[0] };
    });
  }, off.offeringId);
  check('four active investors on file with no open invitation', !!who, who);
  if (!who) return A.context.close();
  const [a, b, c, e] = who;

  // The single invite form: the box shows only for an investor on file, unticked; nothing else is added.
  await openInvite(page, 'single');
  if (!(await page.locator('#iv-more[open]').count())) await page.click('#iv-more summary');
  await page.selectOption('#iv-off', off.offeringId);
  await page.waitForTimeout(250);
  await page.fill('#iv-contact', 'Wilhelmina');
  await page.fill('#iv-last', 'Okonkwo-Brandt');
  await page.fill('#iv-email', 'wilhelmina.okonkwo@example.net');
  await page.waitForTimeout(150);
  const fresh = await inviteControls(page);
  await page.fill('#iv-contact', a.first);
  await page.fill('#iv-last', a.last);
  await page.fill('#iv-email', a.email);
  await page.waitForTimeout(150);
  const onFile = await inviteControls(page);
  await page.screenshot({ path: path.join(dir, 'include-tax-invite-form.png'), fullPage: false });
  check('a new investor’s email shows no "Include tax form" box (their onboarding has the tax step anyway)', !fresh.box, fresh);
  check('an investor on file shows one "Include tax form" box, unticked by default', onFile.box && !onFile.checked && onFile.label === 'Include tax form', onFile);
  const added = onFile.ids.filter((x) => fresh.ids.indexOf(x) < 0);
  // Plan 06-29 (the owner's deferred item from 06-27): "Investor type" does not apply to an investor on file and is hidden for their email.
  const removed = fresh.ids.filter((x) => onFile.ids.indexOf(x) < 0);
  check('D-06 (the 06-15 standard): the only control added for an investor on file is that one box; the only one taken away is "Investor type" (plan 06-29)', JSON.stringify(added) === JSON.stringify(['iv-includeTax']) && JSON.stringify(removed) === JSON.stringify(['iv-type']), { fresh: fresh.ids, onFile: onFile.ids });
  if (!onFile.box) {
    await A.context.close();
    return;
  }
  await page.check('#iv-includeTax');
  await page.click('.inv8-form[data-form="invite-one"] button[type=submit]');
  await page.waitForSelector('#dlg[open] .inv8-email', { timeout: 15000 });
  const mail = (await page.locator('#dlg').innerText()).replace(/\s+/g, ' ');
  screens.push(mail);
  await page.screenshot({ path: path.join(dir, 'include-tax-email.png'), fullPage: false });
  check('the email to send names the tax form among what the link takes them through', /subscribe to/.test(mail) && /your tax form/.test(mail) && !/photo ID|bank account details/i.test(mail), mail.slice(0, 700));
  await page.click('#dlg [data-action="close-dialog"]').catch(() => {});
  const ia = (await invitesOf(page, a.id)).pop() || {};
  check('ticked: one invitation to subscribe for the investor on file, marked to include the tax form', ia.existing && ia.includeTax && !ia.taxRequest && ia.offeringId === off.offeringId, ia);
  check('ticked: the short flow is welcome, status, tax, subscribe, agreement, done', JSON.stringify(ia.steps) === JSON.stringify(['welcome', 'status', 'tax', 'subscribe', 'agreement', 'done']), ia.steps);
  const lg = await page.evaluate((iid) => (window.CVPortal.state.ws.audit || []).filter((x) => x.record === iid).map((x) => `${x.action} :: ${x.detail}`), a.id);
  check('the change log says the invitation includes the tax form', lg.some((l) => /^Investor invited to subscribe :: .*tax form/.test(l)), lg.slice(-3));

  // Not ticked: the flow is unchanged.
  await openInvite(page, 'single');
  if (!(await page.locator('#iv-more[open]').count())) await page.click('#iv-more summary');
  await page.selectOption('#iv-off', off.offeringId);
  await page.waitForTimeout(250);
  await page.fill('#iv-contact', b.first);
  await page.fill('#iv-last', b.last);
  await page.fill('#iv-email', b.email);
  await page.waitForTimeout(150);
  const bForm = await inviteControls(page);
  check('the box starts unticked on the next invitation too', bForm.box && !bForm.checked, bForm);
  await page.click('.inv8-form[data-form="invite-one"] button[type=submit]');
  await page.waitForSelector('#dlg[open] .inv8-email', { timeout: 15000 });
  const mailB = (await page.locator('#dlg').innerText()).replace(/\s+/g, ' ');
  await page.click('#dlg [data-action="close-dialog"]').catch(() => {});
  const ib = (await invitesOf(page, b.id)).pop() || {};
  check('not ticked: the invitation is to subscribe, with no tax form, and its flow is welcome, status, subscribe, agreement, done', ib.existing && !ib.includeTax && JSON.stringify(ib.steps) === JSON.stringify(['welcome', 'status', 'subscribe', 'agreement', 'done']) && !/tax form/.test(mailB), { it: ib, mail: mailB.slice(0, 300) });

  // The investor opens the ticked invitation and walks it.
  await page.evaluate((t) => (location.hash = 'invite-' + t), ia.token);
  let tax = null;
  const w = await Lib.walk(page, {
    name: a.name,
    amount: 75000,
    taxStep: async (pg) => {
      const count = await pg.locator('.ivf-progress .ob-count').innerText().catch(() => '');
      tax = { count, shown: await visibleInputs(pg), text: await pg.locator('.ivf-form').innerText() };
      screens.push(tax.text);
      await pg.screenshot({ path: path.join(dir, 'include-tax-w9-step.png'), fullPage: true });
      await pg.fill('#ob-tin', SSN);
      await Lib.submit(pg);
      await pg.waitForSelector('.ivf-tax-sign .es-finish', { timeout: 60000 });
      tax.env = await pg.evaluate((iid) => {
        const ws = window.CVPortal.state.ws;
        const i = ws.investors.find((x) => x.id === iid);
        const en = (ws.envelopes || []).find((x) => x.id === (i.onboarding.flow || {}).taxEnvelopeId);
        return en ? { id: en.id, form: en.taxForm.form, sig: (en.fields.find((f) => f.type === 'signature') || {}).id } : null;
      }, a.id);
      await pg.screenshot({ path: path.join(dir, 'include-tax-w9-signing.png'), fullPage: true });
      await Lib.finishTaxForm(pg, signTaxForm(tax.env && tax.env.sig));
    }
  });
  const heads = w.seen.map((s) => s.split(' | ').pop());
  check('the investor walks welcome, status, tax, subscription to the agreement with no field error, six steps in all', w.reached && w.errors.length === 0 && /^Welcome/.test(heads[0]) && heads.slice(1).join(',') === 'Investor status,Tax certification,Subscription,Subscription agreement' && w.seen.every((s) => /^Step \d of 6/.test(s)), { seen: w.seen, errors: w.errors });
  check('the tax step is the official W-9 pre-filled from the record: only the taxpayer ID is asked', !!tax && JSON.stringify(tax.shown) === JSON.stringify(['ob-tin']) && /Form W-9/.test(tax.text), tax && { shown: tax.shown, text: tax.text.slice(0, 300) });
  check('Continue builds the official W-9 for this investor', !!tax && !!tax.env && tax.env.form === 'W-9', tax && tax.env);
  const done = w.reached ? await Lib.finishAgreement(page).catch((x) => `(not finished: ${x.message})`) : '';
  screens.push(done);
  await page.screenshot({ path: path.join(dir, 'include-tax-done.png'), fullPage: true });
  check('the investor finishes: the subscription is submitted', /Your subscription to .* is submitted/.test(done), String(done).slice(0, 400));
  const rec = await page.evaluate((iid) => {
    const NS = window.CVPortal;
    const ws = NS.state.ws;
    const i = ws.investors.find((x) => x.id === iid);
    return { taxForm: i.taxForm || '', taxCert: JSON.parse(JSON.stringify(i.taxCert || null)), onFile: NS.inviteFlow.taxOnFile(i), address: i.address, status: i.onboarding.status, reqs: (ws.requests || []).filter((r) => r.investorId === iid && r.type === 'subscription' && r.status === 'pending').length, log: (ws.audit || []).filter((x) => x.record === iid).map((x) => `${x.action} :: ${x.detail}`) };
  }, a.id);
  check('the record now holds the W-9 signed on this invitation (on file); address and status unchanged; the subscription is pending', rec.taxForm === 'W-9' && !!rec.taxCert && rec.taxCert.signed === true && rec.taxCert.envelopeId === (tax && tax.env && tax.env.id) && rec.onFile === true && rec.address === '1418 Juniper Hollow Road, Missoula, MT 59801' && rec.status === 'complete' && rec.reqs === 1, rec);
  check('the change log records the subscription finished with the Form W-9 signed', rec.log.some((l) => /^Invitation to subscribe finished :: .*subscription of .*Form W-9 signed/.test(l)), rec.log.slice(-4));
  check('no saved workspace or change-log entry holds the full taxpayer ID', !(await page.evaluate((s) => JSON.stringify(window.CVPortal.state.ws).indexOf(s) >= 0 || Object.keys(localStorage).some((k) => String(localStorage.getItem(k)).indexOf(s) >= 0), SSN)));
  const row = await investorRow(page, a.email);
  check('the console row reads "W-9 signed <date>" with a Download', /W-9 signed [A-Z][a-z]+ \d{1,2}, \d{4}/.test(row.text) && (await row.row.locator('[data-action="kyc-iv-file"]').count()) >= 1, row.text.slice(0, 300));
  await page.screenshot({ path: path.join(dir, 'include-tax-console-after.png'), fullPage: false });
  let dl = '';
  try {
    const [d] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), row.row.locator('[data-action="kyc-iv-file"]').first().click()]);
    dl = fs.readFileSync(await d.path());
  } catch (x) {
    dl = '';
  }
  const stored = await page.evaluate(async (id) => {
    const NS = window.CVPortal;
    const en = NS.state.ws.envelopes.find((x) => x.id === id);
    const bl = en && en.signedDocId ? await NS.ops.files.get(en.signedDocId) : null;
    return bl ? Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', await bl.arrayBuffer())), (x) => x.toString(16).padStart(2, '0')).join('') : '';
  }, tax && tax.env && tax.env.id);
  check('the Download is the signed W-9 stored for this invitation (same SHA-256)', !!dl.length && sha(dl) === stored, { download: dl.length ? sha(dl) : 'none', stored });

  // A list import: the box shows only when the list reaches an investor on file, unticked; ticked, it applies to them.
  await openInvite(page, 'bulk');
  await page.fill('#iv-csv', `first name,last name,email,offering\nPerpetua,Lindqvist-Amadi,perpetua.lindqvist@example.net,"${off.offeringName}"`);
  await page.click('[data-form="invite-bulk"] button[type=submit]');
  await page.waitForTimeout(300);
  const noBox = await page.locator('#iv-bulkTax').count();
  check('a list of new investors only shows no "Include tax form" box', noBox === 0, noBox);
  await page.fill('#iv-csv', `first name,last name,email,offering\n${c.first},${c.last},${c.email},"${off.offeringName}"\nPerpetua,Lindqvist-Amadi,perpetua.lindqvist@example.net,"${off.offeringName}"`);
  await page.click('[data-form="invite-bulk"] button[type=submit]');
  await page.waitForTimeout(300);
  const bulk = await page.evaluate(() => {
    const box = document.getElementById('iv-bulkTax');
    const lab = box ? box.closest('label') : null;
    return { box: !!box, checked: !!box && box.checked, label: lab ? lab.innerText.replace(/\s+/g, ' ').trim() : '' };
  });
  await page.screenshot({ path: path.join(dir, 'include-tax-list.png'), fullPage: false });
  check('a list that reaches an investor on file shows one "Include tax form" box, unticked', bulk.box && !bulk.checked && bulk.label === 'Include tax form', bulk);
  if (bulk.box) {
    await page.check('#iv-bulkTax');
    await page.click('[data-action="invite-bulk-add"]');
    await page.waitForFunction((iid) => (window.CVPortal.state.ws.invitations || []).some((x) => x.investorId === iid && x.status === 'sent'), c.id, { timeout: 15000 }).catch(() => {});
  }
  const ic = (await invitesOf(page, c.id)).pop() || {};
  const np = await page.evaluate(() => {
    const ws = window.CVPortal.state.ws;
    const i = ws.investors.find((x) => x.email === 'perpetua.lindqvist@example.net');
    const it = i && (ws.invitations || []).filter((x) => x.investorId === i.id).pop();
    return it ? { existing: !!it.existing, includeTax: it.includeTax === true } : null;
  });
  check('ticked on the list: the investor on file’s invitation includes the tax form (tax step before subscribe)', ic.existing && ic.includeTax && JSON.stringify(ic.steps) === JSON.stringify(['welcome', 'status', 'tax', 'subscribe', 'agreement', 'done']), ic);
  check('the new investor on the same list gets the usual onboarding, not marked', !!np && !np.existing && !np.includeTax, np);

  // "Invite again" after a cancelled invitation keeps the choice made on it.
  const again = await page.evaluate(async (ids) => {
    const NS = window.CVPortal;
    const ws = NS.state.ws;
    const out = {};
    for (const iid of ids) {
      const it = (ws.invitations || []).filter((x) => x.investorId === iid).pop();
      await NS.invitations.cancel(ws, it);
      const el = document.createElement('button');
      el.setAttribute('data-id', it.id);
      await NS.actions['inv8-reinvite'](el);
      const nx = (ws.invitations || []).filter((x) => x.investorId === iid).pop();
      out[iid] = { fresh: nx.id !== it.id, status: nx.status, includeTax: nx.includeTax === true, steps: NS.inviteFlow.steps(ws, nx) };
    }
    return out;
  }, [c.id, b.id]);
  await page.click('#dlg [data-action="close-dialog"]').catch(() => {});
  check('"Invite again" for a cancelled invitation that included the tax form includes it again', !!again[c.id] && again[c.id].fresh && again[c.id].includeTax && again[c.id].steps.indexOf('tax') >= 0, again[c.id]);
  check('"Invite again" for one that did not, does not', !!again[b.id] && again[b.id].fresh && !again[b.id].includeTax && again[b.id].steps.indexOf('tax') < 0, again[b.id]);

  // The investor's own subscribe entry point in the portal (plan 06-08) is unchanged: no tax step.
  const own = await page.evaluate(({ eid, oid }) => {
    const NS = window.CVPortal;
    const ws = NS.state.ws;
    const i = ws.investors.find((x) => x.id === eid);
    const it = NS.inviteFlow.selfInvite(ws, i, ws.offerings.find((x) => x.id === oid), { existing: true });
    return { existing: !!it.existing, includeTax: it.includeTax === true, steps: NS.inviteFlow.steps(ws, it) };
  }, { eid: e.id, oid: off.offeringId });
  check('the investor’s own portal subscribe entry point has no tax step (only the sponsor’s choice adds it)', own.existing && !own.includeTax && own.steps.indexOf('tax') < 0, own);

  const lk = Lib.leakCheck(screens.join('\n'));
  check('white label: no vendor name or forbidden word on these screens', lk.ok, lk.hits);
  check('no script error in the browser', A.errors.length === 0, A.errors);
  check('no request left the check server', A.net.external.length === 0, A.net.external);
  await A.context.close();

  // C-03: the managed edition's invite form has no such choice.
  const M = await Lib.open(S);
  const mp = M.page;
  await mp.goto(`${S.origin}/index.html`);
  await mp.evaluate(() => Object.keys(localStorage).forEach((k) => localStorage.removeItem(k)));
  await mp.goto(`${S.origin}/index.html`);
  await mp.waitForFunction(() => window.CVPortal && window.CVPortal.state && window.CVPortal.state.ws, null, { timeout: 20000 });
  const m = await mp.evaluate(() => {
    const NS = window.CVPortal;
    NS.state.role = NS.EDITION.owner;
    NS.store.set('role', NS.EDITION.owner);
    NS.state.ui.inviteOpen = true;
    NS.app.go('console-investors');
    return { ed: NS.EDITION.id, email: (NS.state.ws.investors.find((x) => x.onboarding && x.onboarding.status === 'complete' && x.email) || {}).email };
  });
  await mp.waitForSelector('.cs-tbl', { timeout: 20000 });
  await mp.waitForTimeout(300);
  if (await mp.locator('[data-form="invite-one"] input[type=email], [data-form="invite-one"] input[name=email]').count()) await mp.locator('[data-form="invite-one"] input[type=email], [data-form="invite-one"] input[name=email]').first().fill(m.email || '');
  await mp.waitForTimeout(200);
  const mt = await mp.evaluate(() => document.body.innerText);
  check('managed (C-03): no "Include tax form" choice on its invite form', m.ed === 'managed' && (await mp.locator('[data-form="invite-one"]').count()) > 0 && (await mp.locator('#iv-includeTax, #iv-bulkTax').count()) === 0 && !/Include tax form/.test(mt), m);
  check('managed: no script error in the browser', M.errors.length === 0, M.errors);
  await M.context.close();
}

/**
 * Plan 06-24, the owner's check (CLAUDE.md: tested on answers the code has never seen, shown plainly, failures first).
 * Four new investors, with names, addresses, taxpayer IDs and dates written for this run only and used by no earlier
 * check, each walk the full invitation and sign their official form: a U.S. individual (W-9), a U.S. LLC taxed as a
 * partnership with foreign partners (W-9), a foreign individual with an accented name (W-8BEN) and a foreign Active NFFE
 * corporation (W-8BEN-E). Every check of the matching case (us-individual, us-llc, foreign-individual, foreign-entity)
 * runs on these outputs. The signed PDFs, page images of their form pages and certificate, and screenshots of each tax
 * step and of the console's investor list are copied to the owner's folder (P6_OWNER, else "owner" beside P6_OUT) with
 * index.txt: failures first, then each file and what it shows, then the answers each form must carry.
 */
async function ownerSetCase({ check, S }) {
  const OWNER = process.env.P6_OWNER || path.join(path.dirname(Lib.OUT), 'owner');
  fs.rmSync(OWNER, { recursive: true, force: true });
  fs.mkdirSync(OWNER, { recursive: true });
  // After the tax form: the rest of the invitation (payments, subscription, agreement) to the done screen, so the console
  // row the owner sees is a finished investor.
  const finish = async ({ page, check, dir, id }) => {
    const w = await Lib.walk(page, { acc: 'yes', basis: 0 });
    check('the investor walks on from the tax step through payments and the subscription to the agreement', w.reached && w.errors.length === 0, { seen: w.seen, errors: w.errors });
    if (!w.reached) return;
    const done = await Lib.finishAgreement(page).catch((e) => `(not finished: ${e.message})`);
    await page.screenshot({ path: path.join(dir, `${id}-done.png`), fullPage: true });
    check('the investor finishes the invitation (the done screen)', /all set|Thank you|submitted/i.test(done), String(done).slice(0, 400));
  };
  const runs = [
    {
      n: 1,
      key: 'W-9-us-individual',
      label: 'Form W-9, U.S. individual',
      id: 'owner-w9-individual',
      pages: [1],
      answers: ['Invited as: U.S. individual', 'Name: Theodora Kowalczyk-Brandt', 'Email: theodora.kowalczyk@example.net', 'Address: 2287 Willow Bend Drive, Boise, ID 83706', 'Phone: +1 208 555 0143', 'Date of birth: 1967-11-08 (not on the W-9)', 'SSN typed at Investor information: 987-65-4326 (a number the SSA reserves for examples, never issued)', 'Expected on the W-9: line 1 the name; box "Individual/sole proprietor" ticked; lines 5 and 6 the address; requester the firm; SSN 987 65 4326; signed and dated today'],
      run: usIndividualCase({ finish, id: 'owner-w9-individual', name: 'Theodora Kowalczyk-Brandt', email: 'theodora.kowalczyk@example.net', tin: '987654326', profile: { street: '2287 Willow Bend Drive', city: 'Boise', st: 'ID', zip: '83706', phone: '+1 208 555 0143', dob: '1967-11-08' } })
    },
    {
      n: 2,
      key: 'W-9-us-llc-partnership',
      label: 'Form W-9, U.S. LLC taxed as a partnership with foreign partners',
      id: 'owner-w9-llc',
      pages: [1],
      answers: ['Invited as: U.S. entity (LLC or corporation)', 'Account: Cedar Hollow Ventures LLC', 'Controlling person who signs: Rafael Oyelaran-Whitcombe (rafael.oyelaran@example.net)', 'Address: 960 Quarry Road Suite 300, Burlington, VT 05401', 'Formed in: Vermont', 'EIN typed at Investor information: 47-3810562', 'Tax step answers: classification LLC, taxed as P (partnership), line 3b ticked (foreign partners)', 'Expected on the W-9: line 1 Cedar Hollow Ventures LLC; LLC box ticked with P; line 3b ticked; the address; requester the firm; EIN 47 3810562; signed and dated today'],
      run: w9AccountCase(Object.assign({}, US_LLC, { finish, id: 'owner-w9-llc', name: 'Rafael Oyelaran-Whitcombe', email: 'rafael.oyelaran@example.net', account: 'Cedar Hollow Ventures LLC', tinLast4: '0562', console: true, walk: { tin: '473810562', profile: { street: '960 Quarry Road Suite 300', city: 'Burlington', st: 'VT', zip: '05401', phone: '+1 802 555 0177', formation: 'Vermont' } }, want: { name: 'Cedar Hollow Ventures LLC', llcLetter: 'P', ein: '473810562', boxes: ['llc', 'foreignOwners'], address: '960 Quarry Road Suite 300', cityStateZip: 'Burlington, VT 05401' } }))
    },
    {
      n: 3,
      key: 'W-8BEN-foreign-individual',
      label: 'Form W-8BEN, foreign individual with an accented name',
      id: 'owner-w8ben',
      pages: [1],
      answers: ['Invited as: foreign individual', 'Name: Joaquín Peñalosa Ibáñez (joaquin.penalosa@example.net)', 'Lives in: Spain, Calle de Zurbarán 18, Madrid 28010 (citizenship "another country")', 'Date of birth: 1974-09-23', 'Foreign tax ID typed on the tax step: 50738214K', 'Expected on the W-8BEN: line 1 the name exactly as typed; line 2 Spain; line 3 Calle de Zurbarán 18 / Madrid 28010 / Spain; line 6a 50738214K; line 8 09-23-1974; line 9 Spain (treaty); print name the same; signed, dated today as MM-DD-YYYY'],
      run: foreignIndividualCase({ finish, id: 'owner-w8ben', name: 'Joaquín Peñalosa Ibáñez', email: 'joaquin.penalosa@example.net', ftin: '50738214K', at: { country: 'Spain', street: 'Calle de Zurbarán 18', city: 'Madrid', zip: '28010', dob: '1974-09-23' } })
    },
    {
      n: 4,
      key: 'W-8BEN-E-active-nffe',
      label: 'Form W-8BEN-E, foreign Active NFFE corporation',
      id: 'owner-w8bene',
      pages: [1, 2, 3, 4, 5, 6, 7, 8],
      answers: ['Invited as: foreign entity', 'Account: Glenmara Logistics Holdings Limited', 'Controlling person who signs: Fionnuala Ní Bhriain (fionnuala.nibhriain@example.net)', 'Address: 41 Fitzwilliam Lane, Dublin, Co. Dublin D02 YX88, Ireland', 'Formed in: Ireland', 'Tax step answers: chapter 3 Corporation, chapter 4 Active NFFE, foreign tax ID 3814207TH', 'Expected on the W-8BEN-E: line 1 the company; line 2 Ireland; line 4 Corporation; line 5 Active NFFE; line 6 the address with Ireland; line 9b 3814207TH; Part XXV ticked; page 8 print name Fionnuala Ní Bhriain, capacity box ticked, signed, dated today as MM-DD-YYYY'],
      run: w8eCase(Object.assign({}, FOREIGN_ENTITY, { finish, id: 'owner-w8bene', name: 'Fionnuala Ní Bhriain', email: 'fionnuala.nibhriain@example.net', account: 'Glenmara Logistics Holdings Limited', ftin: '3814207TH', secrets: ['3814207TH'], profile: { country: 'Ireland', street: '41 Fitzwilliam Lane', city: 'Dublin', st: 'Co. Dublin', zip: 'D02 YX88', formation: 'Ireland' }, want: { text: { name: 'Glenmara Logistics Holdings Limited', country: 'Ireland', street: '41 Fitzwilliam Lane', cityLine: 'Dublin, Co. Dublin D02 YX88', residenceCountry: 'Ireland', ftin: '3814207TH', printName: 'Fionnuala Ní Bhriain' }, boxes: ['ch3Corporation', 'ch4ActiveNffe', 'activeNffe', 'capacity'] }, exact: ['Fionnuala Ní Bhriain', 'Glenmara Logistics Holdings Limited'], cert: { chapter3: 'Corporation', chapter4: 'Active NFFE', country: 'Ireland', ftinLast4: '07TH' } }))
    }
  ];
  const lines = { fail: [], files: [], answers: [], counts: [] };
  for (const r of runs) {
    const res = { pass: 0, fail: [] };
    const ck = (name, ok, info) => {
      if (ok) res.pass++;
      else res.fail.push(name);
      check(`${r.label}: ${name}`, ok, info);
    };
    try {
      await r.run({ check: ck, S });
    } catch (e) {
      ck('ran to the end', false, String(e && e.stack ? e.stack : e).slice(0, 1500));
    }
    const src = path.join(OUT, r.id);
    const pre = `${r.n}-${r.key}`;
    const copy = (from, to, what) => {
      const f = path.join(src, from);
      if (fs.existsSync(f) && fs.statSync(f).size > 0) {
        fs.copyFileSync(f, path.join(OWNER, to));
        lines.files.push(`${to}\n    ${what}`);
        return true;
      }
      lines.fail.push(`${r.label}: file not produced: ${from} (${what})`);
      return false;
    };
    if (copy('signed.pdf', `${pre}-signed.pdf`, `${r.label}: the signed official form exactly as stored for the sponsor (the console's Download gives the same bytes), with the certificate of completion as its last page`)) {
      const pdf = await PL.PDFDocument.load(fs.readFileSync(path.join(OWNER, `${pre}-signed.pdf`)), { updateMetadata: false });
      const last = pdf.getPageCount();
      r.pages.concat([last]).forEach((pg) => {
        const out = path.join(OWNER, `${pre}-page-${pg}`);
        const x = spawnSync('pdftoppm', ['-png', '-r', '110', '-f', String(pg), '-l', String(pg), '-singlefile', path.join(OWNER, `${pre}-signed.pdf`), out]);
        const name = `${pre}-page-${pg}.png`;
        if (x.status === 0 && fs.existsSync(out + '.png')) lines.files.push(`${name}\n    ${pg === last ? 'the certificate of completion page (who signed, when, the document fingerprint)' : `page ${pg} of the signed form`}, as an image`);
        else lines.fail.push(`${r.label}: page ${pg} could not be rendered`);
      });
    }
    copy(`${r.id}-answers.png`, `${pre}-tax-step.png`, `${r.label}: the tax step as the investor first sees it`);
    if (fs.existsSync(path.join(src, `${r.id}-answered.png`))) copy(`${r.id}-answered.png`, `${pre}-tax-step-answered.png`, `${r.label}: the tax step with its answers given, before Continue`);
    copy(`${r.id}-signing.png`, `${pre}-signing.png`, `${r.label}: the official form on the page, ready to sign`);
    copy(`${r.id}-done.png`, `${pre}-done.png`, `${r.label}: the investor's last screen once the whole invitation is finished`);
    copy(`${r.id}-console.png`, `${pre}-console.png`, `${r.label}: the sponsor console's investor list with this investor's row (form, date signed, Download)`);
    res.fail.forEach((f) => lines.fail.push(`${r.label}: check failed: ${f}`));
    lines.counts.push(`${r.label}: ${res.pass} checks passed, ${res.fail.length} failed`);
    lines.answers.push(`${r.n}. ${r.label}\n${r.answers.map((a) => `    ${a}`).join('\n')}`);
  }
  const idx = [
    'The owner’s check, plan 06-24: four official tax forms signed through the real invitation flow on answers written for this run only.',
    'Nothing here is called ready until the owner has looked at each form.',
    '',
    'FAILURES FIRST',
    lines.fail.length ? lines.fail.map((f) => `  ${f}`).join('\n') : '  None: every check of the four forms passed and every file below was produced.',
    '',
    'CHECKS RUN ON EACH FORM (every check of the matching case: us-individual, us-llc, foreign-individual, foreign-entity)',
    lines.counts.map((c) => `  ${c}`).join('\n'),
    '',
    'WHAT TO LOOK AT',
    '  For each form: is every answer below in the right box of the official form, are the signature, the date and the',
    '  "Signed electronically" caption in the right place, and do the tax step and the console screens read plainly?',
    '  After the tax form each investor finishes the whole invitation. The bank account (ending 6789) and the $100,000',
    '  subscription are the check walker\u2019s usual answers; they appear on no tax form. The subscription is pending, so the',
    '  console row shows 0 investments until the sponsor accepts it.',
    '',
    'FILES',
    lines.files.map((f) => `  ${f}`).join('\n'),
    '',
    'THE ANSWERS EACH FORM MUST CARRY (invented for this run; used by no earlier check)',
    lines.answers.join('\n'),
    ''
  ].join('\n');
  fs.writeFileSync(path.join(OWNER, 'index.txt'), idx);
  check('the owner’s folder has the four signed forms and index.txt, failures first', runs.every((r) => fs.existsSync(path.join(OWNER, `${r.n}-${r.key}-signed.pdf`))) && /^FAILURES FIRST$/m.test(idx), { owner: OWNER, files: fs.readdirSync(OWNER) });
}

const cases = {
  'toggle-off': toggleOffCase,
  'sign-w9': formCase({
    id: 'sign-w9',
    key: 'W-9 2024-03',
    form: 'W-9',
    revision: 'Rev. March 2024',
    title: 'Form W-9',
    fileName: 'Form_W-9.pdf',
    pinCase: true,
    answers: { name: 'Renée Zoë Ångström', individual: true, address: '1450 Harbor View Rd Apt 12', cityStateZip: 'Portland, OR 97201', ssn: '123-45-6789' },
    values: [
      ['Renée Zoë Ångström', W9 + 'f1_01[0]'],
      ['1450 Harbor View Rd Apt 12', W9 + 'Address_ReadOrder[0].f1_07[0]'],
      ['Portland, OR 97201', W9 + 'Address_ReadOrder[0].f1_08[0]']
    ],
    combs: [
      ['123', W9 + 'f1_11[0]'],
      ['45', W9 + 'f1_12[0]'],
      ['6789', W9 + 'f1_13[0]']
    ],
    exact: ['Renée Zoë Ångström'],
    // the W-9 has no date format of its own: the portal's usual date
    dateFmt: usDate
  }),
  'sign-w8ben': formCase({
    id: 'sign-w8ben',
    key: 'W-8BEN 2021-10',
    form: 'W-8BEN',
    revision: 'Rev. October 2021',
    title: 'Form W-8BEN',
    fileName: 'Form_W-8BEN.pdf',
    answers: { name: 'Zoë Müller-Łukasz', citizenship: 'Germany', street: 'Königsallee 27', cityLine: 'Düsseldorf 40212', country: 'Germany', ftin: '12345678901', birthDate: '04-12-1985', printName: 'Zoë Müller-Łukasz' },
    values: [
      ['Zoë Müller-Łukasz', W8 + 'f_1[0]'],
      ['Germany', W8 + 'f_2[0]'],
      ['Königsallee 27', W8 + 'f_3[0]'],
      ['Düsseldorf 40212', W8 + 'f_4[0]'],
      ['Zoë Müller-Łukasz', W8 + 'f_21[0]']
    ],
    exact: ['Zoë Müller-Łukasz', 'Königsallee 27', 'Düsseldorf 40212'],
    // the W-8 forms ask for month-day-year with hyphens, stamped on the day of signing in the form's own date rectangle
    dateFmt: mmddyyyy,
    dateField: W8 + 'Date[0]',
    signField: W8 + 'f_20[0]'
  }),
  'us-individual': usIndividual,
  'investor-type': investorType,
  unsigned: unsignedCase,
  legacy: legacyCase,
  empty: emptyCase,
  tin: tinCase,
  backup: backupCase,
  foreign: foreignCase,
  'foreign-individual': foreignIndividual,
  noftin: noFtinCase,
  edit: editCase,
  editsigned: editSignedCase,
  'us-llc': usLlc,
  'us-ccorp': usCcorp,
  'us-trust': usTrust,
  'us-disregarded': usDisregarded,
  'us-ira': usIra,
  'us-joint': usJoint,
  'foreign-entity': foreignEntity,
  'passive-owners': passiveOwners,
  'passive-none': passiveNone,
  'ffi-giin': ffiGiin,
  'treaty-entity': treatyEntity,
  route: routeCase,
  upload: uploadCase,
  'upload-ira': uploadIraCase,
  'upload-refused': uploadRefusedCase,
  'typed-route': typedRouteCase,
  'tax-request': taxRequestCase,
  'include-tax': includeTaxCase,
  'owner-set': ownerSetCase
};

// The bundled forms must match their pins before anything runs.
const pins = spawnSync('sha256sum', ['-c', 'SHA256SUMS'], { cwd: path.join(ROOT, 'assets/forms'), encoding: 'utf8' });
if (pins.status !== 0) {
  console.log(`NOT RUN: the bundled forms do not match assets/forms/SHA256SUMS\n${(pins.stdout || '') + (pins.stderr || '')}`);
  process.exit(2);
}
Lib.runParts(cases, { name: 'FORMS FLOW', unit: 'cases', flag: '--case', browser: true });
