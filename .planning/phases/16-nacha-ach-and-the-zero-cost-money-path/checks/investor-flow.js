// gate: browser
// last "INVESTOR FLOW: PASS (parts run: 6)"
// The investor's side of the $0 money path (plan 16-10: AC-11, AC-12, AC-14; D-04, F-14, F-15, C-03, C-12), the way an
// investor sees it: the portal inside a sandboxed iframe that refuses every connection (phase 10's lib10), at 390x844 with
// touch and at 1280x800, on the Kestrel Bay sample with the page's clock on 19 November 2026.
//   wire-phone       portal.html, Account -> Update bank account -> International wire: a wrong IBAN is refused with its
//                    sentence; good details are saved (the wire shape), Account shows 'International wire' and 'ending NNNN',
//                    the payee rules read 'wire', the change log names the last four only
//   invite-desktop   diy.html, an invited investor's activation chooses International wire on the payment step: the errors for
//                    an empty form, then the wire shape saved and 'Distribution account added' logged with the last four
//   newbank-phone    portal.html, new U.S. bank details: the stored bank's check is 'new' (self-serve); the done page as today
//   returned-phone   portal.html, a line the bank returned: Distributions reads 'Returned by your bank' with the date; Account
//                    shows the returned sentence; new details remove it and make the account 'new'
//   repaid-desktop   portal.html, the same line paid again: 'Paid' with 'Paid again on <date>'; a wire payee's Distributions
//                    page reads 'Paid by wire to the account ending NNNN'; a returned redemption reads 'Returned by your bank'
//   managed-phone    index.html as an investor: no wire option, the done page as the managed slice writes it, Account as
//                    before, no check written to the bank record
// Every part: no request left the frame, no vendor name or forbidden word and no full account number or IBAN on screen,
// a way out on screen (lib10.wayOut).
//   NODE_PATH=$(npm root -g) node investor-flow.js [--only part1,part2]
// The last line is "INVESTOR FLOW: PASS (parts run: N)" or "INVESTOR FLOW: FAIL (parts run: N) - <failed parts>".
'use strict';
const path = require('path');
const fs = require('fs');
const T = require('../../10-investor-tax-documents-and-withholding/checks/lib10.js');
const L16 = require('./lib16.js');
const Lib = T.Lib;

const OUT = path.join(Lib.OUT, 'investor-flow');
fs.mkdirSync(OUT, { recursive: true });

const TODAY = '2026-11-19';
const BIC = 'ZZBKZZ22';
const longDay = (iso) => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

/** An IBAN of the country code 'ZZ' (no country has it) with correct ISO 13616 mod 97 check digits. */
function zzIban(bban) {
  const num = (s) => s.replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
  const moved = num(bban + 'ZZ00');
  let mod = 0;
  for (const ch of moved) mod = (mod * 10 + Number(ch)) % 97;
  return 'ZZ' + String(98 - mod).padStart(2, '0') + bban;
}
const IBAN = zzIban('BANK0012345678');
const BAD_IBAN = IBAN.slice(0, -1) + (IBAN.slice(-1) === '1' ? '2' : '1');
const IBAN_BAD_WORDS = 'This IBAN is not valid. Check the characters.';

async function go(fr, route, sel) {
  await fr.evaluate((r) => (location.hash = '#' + r), route);
  await fr.waitForSelector(sel, { timeout: 15000 });
  await fr.waitForTimeout(300);
}
const toastText = (fr) => fr.evaluate(() => ((document.getElementById('toasts') || {}).innerText || '').trim());
const text = (fr) => fr.evaluate(() => document.body.innerText);
const investorOf = (fr, id) => fr.evaluate((id) => JSON.parse(JSON.stringify(window.CVPortal.state.ws.investors.find((i) => i.id === id))), id);
const auditOf = (fr) => fr.evaluate(() => JSON.parse(JSON.stringify(window.CVPortal.state.ws.audit || [])));
async function fill(fr, sel, v) {
  await fr.locator(sel).first().scrollIntoViewIfNeeded();
  await fr.fill(sel, v);
}
async function chooseWire(fr) {
  await T.press(fr, 'input[name=ob-method][value=wire]');
  await fr.waitForSelector('#ob-bic', { timeout: 10000 });
}
/** The wire fields of the interfaces block, filled as a person does. */
async function fillWire(fr, iban, opts) {
  const o = opts || {};
  await fill(fr, '#ob-beneficiary', 'Ada Wire');
  await fill(fr, '#ob-beneficiaryAddress', '1 Check Street, Check Town, ZZ 0000');
  await fill(fr, '#ob-wireBank', 'Check Bank');
  await fr.selectOption('#ob-wireCountry', 'Switzerland');
  await fill(fr, '#ob-bic', BIC);
  await fill(fr, '#ob-iban', iban);
  await fill(fr, '#ob-iban2', o.iban2 || iban);
  if (!(await fr.locator('#ob-wireAuth').isChecked())) await T.press(fr, '#ob-wireAuth');
}
const submit = (fr) => T.press(fr, 'form[data-form] [type=submit]');
/** No full IBAN or account number of this investor's on the page. */
async function noFull(check, fr, nums, label) {
  const t = await text(fr);
  const html = await fr.evaluate(() => document.body.innerHTML);
  const hit = nums.filter(Boolean).filter((n) => t.indexOf(n) >= 0 || html.indexOf(n) >= 0);
  check(`no full IBAN or account number on the page (${label})`, hit.length === 0, hit.map((x) => '…' + x.slice(-4)));
}
async function finish(check, A, fr, nums) {
  await noFull(check, fr, nums, 'at the end');
  await T.wayOut(check, fr);
  await T.leak(check, fr);
  await T.quiet(check, A, fr);
  await A.context.close();
}

const RET = '2026-11-10';
const REPAID = '2026-11-17';
const stateOf = (fr, id) => fr.evaluate((id) => {
  const NS = window.CVPortal;
  return NS.achRecord.checkOf(NS.state.ws, NS.state.ws.investors.find((i) => i.id === id), '2026-11-19').state;
}, id);
/** U.S. bank details (lib16's never-issued routing number) typed into the bank step. */
async function fillUs(fr, acct) {
  if (await fr.locator('#ob-holder').count()) { if (!(await fr.inputValue('#ob-holder'))) await fill(fr, '#ob-holder', 'Check Holder'); }
  if (await fr.locator('#ob-holderFirst').count()) { if (!(await fr.inputValue('#ob-holderFirst'))) await fill(fr, '#ob-holderFirst', 'Check'); if (!(await fr.inputValue('#ob-holderLast'))) await fill(fr, '#ob-holderLast', 'Holder'); }
  await fill(fr, '#ob-routing', L16.NEVER.rdfi[0]);
  await fill(fr, '#ob-account', acct);
  await fill(fr, '#ob-account2', acct);
  if (!(await fr.locator('#ob-achAuth').isChecked())) await T.press(fr, '#ob-achAuth');
}
/** Account -> Update bank account -> new U.S. details saved; resolves on the done page. */
async function updateUs(fr, acct) {
  await go(fr, 'account', '[data-action=update-bank]');
  await T.press(fr, '[data-action=update-bank]');
  await fr.waitForSelector('#ob-routing', { timeout: 10000 });
  await fillUs(fr, acct);
  await submit(fr);
  await fr.waitForFunction(() => /Bank account updated/.test(document.body.innerText), null, { timeout: 10000 }).catch(() => {});
}
/**
 * The investor's latest paid distribution line given 16-04's returned ach block (repaidOn: also paid again that day), its
 * lines stored on the run; the account set 'returned' through NS.achRecord.setCheck when not repaid. Resolves to { id, date }.
 */
function returnLine(fr, investorId, repaidOn) {
  return T.ws(fr, (ws, a, NS) => {
    const runs = (ws.runs || []).filter((r) => !r.cancelled && r.date <= '2026-11-19').sort((x, y) => (x.date < y.date ? 1 : -1));
    for (const run of runs) {
      const got = NS.data.runLines(ws, run);
      const line = got.lines.find((l) => l.investorId === a.id && (l.grossCents || l.netCents || 0) > 0);
      if (!line) continue;
      if (!Array.isArray(run.lines)) run.lines = JSON.parse(JSON.stringify(got.lines));
      const l = run.lines.find((x) => x.investorId === a.id);
      l.ach = { status: a.repaidOn ? 'repaid' : 'returned', code: 'R03', date: '2026-11-10', cents: l.netCents, trace: '', by: 'check', at: '2026-11-10T15:00:00.000Z', source: 'check', repaid: a.repaidOn ? { how: 'ach', on: a.repaidOn, by: 'check', at: a.repaidOn + 'T15:00:00.000Z', fileId: '' } : null };
      const inv = ws.investors.find((i) => i.id === a.id);
      if (!a.repaidOn) NS.achRecord.setCheck(ws, inv, 'returned', { code: 'R03', date: '2026-11-10', by: 'check' });
      return { id: run.id, date: run.date };
    }
    return null;
  }, { id: investorId, repaidOn: repaidOn || '' });
}
/** The text of the Distributions row of a payment date. */
const rowOf = (fr, day) => fr.evaluate((d) => {
  const want = d ? new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }) : '';
  const r = Array.from(document.querySelectorAll('tbody tr')).find((tr) => (tr.querySelector('td') || {}).innerText === want);
  if (r) r.scrollIntoView({ block: 'center' });
  return r ? r.innerText.replace(/\s+/g, ' ') : '';
}, day);

const parts = {
  async 'wire-phone'({ check, S }) {
    const { A, fr } = await T.framed(S, 'phone', { page: 'portal.html', clock: TODAY });
    await T.proveRefused(check, A, fr);
    const { viewer } = await T.sample(fr, { role: 'investor' });
    await go(fr, 'account', '[data-action=update-bank]');
    await T.press(fr, '[data-action=update-bank]');
    await fr.waitForSelector('#ob-routing, input[name=ob-method]', { timeout: 10000 });
    const opts = await fr.evaluate(() => Array.from(document.querySelectorAll('input[name=ob-method]')).map((x) => x.value));
    check('Update bank account offers Direct deposit (ACH) and International wire', opts.indexOf('ach') >= 0 && opts.indexOf('wire') >= 0, opts);
    if (opts.indexOf('wire') < 0) return finish(check, A, fr, [IBAN]);
    await chooseWire(fr);
    const labels = await fr.evaluate(() => Array.from(document.querySelectorAll('#main label, #main legend')).map((x) => x.innerText.trim().split('\n')[0]));
    check('the wire fields are asked: name, address, bank, country, SWIFT/BIC, IBAN twice, intermediary bank, authorization', ['Name on the account', 'Bank name', 'SWIFT/BIC', 'IBAN or account number', 'Confirm IBAN or account number'].every((l) => labels.some((x) => x.indexOf(l) === 0)) && labels.some((x) => /Intermediary bank/.test(x)) && labels.some((x) => /by international wire/.test(x)), labels);
    const countries = await fr.evaluate(() => Array.from(document.querySelectorAll('#ob-wireCountry option')).map((o) => o.value));
    check('the bank country list leaves out the United States', countries.length > 10 && countries.indexOf('United States') < 0, countries.length);
    await fillWire(fr, BAD_IBAN);
    const live = await fr.evaluate(() => (document.getElementById('iban-status') || {}).innerText || '');
    check('an IBAN with one changed character is pointed out as typed', live.indexOf(IBAN_BAD_WORDS) >= 0, live);
    await submit(fr);
    await fr.waitForTimeout(500);
    const refused = await fr.evaluate(() => ({ still: !!document.getElementById('ob-iban'), text: document.body.innerText }));
    const inv0 = await investorOf(fr, viewer);
    check('saving with that IBAN is refused with its sentence, nothing stored', refused.still && refused.text.indexOf(IBAN_BAD_WORDS) >= 0 && inv0.payment.method !== 'wire', { still: refused.still, method: inv0.payment.method });
    await fill(fr, '#ob-iban', IBAN);
    await fill(fr, '#ob-iban2', IBAN);
    const ok = await fr.evaluate(() => ({ iban: (document.getElementById('iban-status') || {}).innerText || '', bic: (document.getElementById('bic-status') || {}).innerText || '' }));
    check('the good IBAN and BIC read valid as typed', /Valid IBAN/.test(ok.iban) && /Valid SWIFT\/BIC/.test(ok.bic), ok);
    const audit0 = (await auditOf(fr)).length;
    await submit(fr);
    await fr.waitForFunction(() => location.hash === '#account', null, { timeout: 10000 }).catch(() => {});
    await fr.waitForTimeout(300);
    const toast = await toastText(fr);
    check('saved: back on Account with the toast "Bank details saved"', (await fr.evaluate(() => location.hash)) === '#account' && toast.indexOf('Bank details saved') >= 0, toast);
    const t = await text(fr);
    check('Account shows Method "International wire" and "ending ' + IBAN.slice(-4) + '"', t.indexOf('International wire') >= 0 && t.indexOf('ending ' + IBAN.slice(-4)) >= 0 && t.indexOf('Check Bank, Switzerland') >= 0, t.slice(t.indexOf('Distribution payments'), t.indexOf('Distribution payments') + 300));
    const inv = await investorOf(fr, viewer);
    const w = inv.payment.wire || {};
    check('the stored payment has the wire shape', inv.payment.method === 'wire' && inv.payment.bank === null && w.beneficiary === 'Ada Wire' && w.bankName === 'Check Bank' && w.country === 'Switzerland' && w.bic === BIC && w.iban === IBAN && w.intermediary === null && !!w.at, { method: inv.payment.method, keys: Object.keys(w) });
    const st = await fr.evaluate((id) => {
      const NS = window.CVPortal;
      return NS.achRecord.checkOf(NS.state.ws, NS.state.ws.investors.find((i) => i.id === id), '2026-11-19').state;
    }, viewer);
    check('NS.achRecord.checkOf reads "wire"', st === 'wire', st);
    const log = (await auditOf(fr)).slice(audit0);
    const line = log.find((e) => e.action === 'Distribution account changed');
    check('the change log says "International wire, account ending NNNN" with the last four only', !!line && line.detail === 'International wire, account ending ' + IBAN.slice(-4) && JSON.stringify(log).indexOf(IBAN) < 0 && /\(investor\)$/.test(line.actor), log);
    await fr.evaluate(() => { const x = document.querySelector('[data-action=update-bank]'); if (x) x.scrollIntoView({ block: 'start' }); });
    await fr.waitForTimeout(300);
    await A.page.screenshot({ path: path.join(OUT, 'phone-wire-account.png') });
    await finish(check, A, fr, [IBAN]);
  },

  async 'invite-desktop'({ check, S }) {
    const { A, fr } = await T.framed(S, 'desktop', { page: 'diy.html', clock: TODAY });
    await T.proveRefused(check, A, fr);
    await T.sample(fr, { role: 'admin' });
    const it = await fr.evaluate(() => {
      const NS = window.CVPortal;
      const ws = NS.state.ws;
      if (NS.integrations && NS.integrations.ensure) NS.integrations.ensure(ws).configured = true;
      const r = NS.invitations.create(ws, { name: 'Ada Wire', email: 'ada.wire@example.org', type: 'individual', account: '', offeringId: '', cents: 0, cls: '', note: '' });
      const x = r.invitation;
      if (!x.token) x.token = 'check-' + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
      x.status = 'sent';
      NS.app.save(true);
      return { token: x.token, investorId: r.investor.id };
    });
    await fr.evaluate((t) => (location.hash = 'invite-' + t), it.token);
    const w = await Lib.walk(fr, { name: 'Ada Wire', acc: 'yes', basis: 0, until: /Distribution payments/ });
    check('the invited investor reaches Distribution payments', w.reached, w.seen);
    if (!w.reached) return finish(check, A, fr, [IBAN]);
    const opts = await fr.evaluate(() => Array.from(document.querySelectorAll('input[name=ob-method]')).map((x) => x.value));
    check('the payment step offers International wire', opts.indexOf('wire') >= 0, opts);
    if (opts.indexOf('wire') < 0) return finish(check, A, fr, [IBAN]);
    await chooseWire(fr);
    await fill(fr, '#ob-beneficiary', '');
    await fill(fr, '#ob-beneficiaryAddress', '');
    await Lib.submit(fr);
    const errs = await Lib.fieldErrors(fr);
    const want = ['Enter the name on the account.', 'Enter the address of the account holder.', 'Enter the bank name.', 'Choose the country of the bank.', 'Enter the 8- or 11-character SWIFT/BIC.', 'Enter the IBAN or account number (4 to 34 letters and digits).', 'Authorize the wire to continue, or choose another way to be paid.'];
    check('an empty wire form is refused with each field’s sentence, and the step stays', want.every((x) => errs.indexOf(x) >= 0) && /Distribution payments/.test(await Lib.heading(fr)), errs);
    const audit0 = (await auditOf(fr)).length;
    await fillWire(fr, IBAN);
    await Lib.submit(fr);
    await fr.waitForFunction(() => !/Distribution payments/.test((document.querySelector('.ivf-form h1') || {}).innerText || ''), null, { timeout: 20000 }).catch(() => {});
    const inv = await investorOf(fr, it.investorId);
    const wd = (inv.payment && inv.payment.wire) || {};
    check('the wire shape is saved on the investor', inv.payment.method === 'wire' && inv.payment.bank === null && wd.iban === IBAN && wd.bic === BIC && wd.country === 'Switzerland' && wd.bankName === 'Check Bank', { method: inv.payment.method, keys: Object.keys(wd) });
    const flowD = (inv.onboarding && inv.onboarding.flow && inv.onboarding.flow.d) || {};
    check('the full IBAN is kept in the investor’s payment only (not in the flow’s saved answers)', !flowD.iban && !flowD.iban2 && JSON.stringify(inv).split(IBAN).length === 2);
    const log = (await auditOf(fr)).slice(audit0);
    const line = log.find((e) => e.action === 'Distribution account added');
    check('"Distribution account added" is logged with "International wire, account ending NNNN"', !!line && line.detail.indexOf('International wire, account ending ' + IBAN.slice(-4)) >= 0 && JSON.stringify(log).indexOf(IBAN) < 0, log.map((e) => [e.action, e.detail]));
    await A.page.screenshot({ path: path.join(OUT, 'desktop-invite-next.png') });
    await go(fr, 'account', '[data-action=update-bank]');
    await finish(check, A, fr, [IBAN]);
  },

  async 'newbank-phone'({ check, S }) {
    const { A, fr } = await T.framed(S, 'phone', { page: 'portal.html', clock: TODAY });
    await T.proveRefused(check, A, fr);
    const { viewer } = await T.sample(fr, { role: 'investor' });
    const acct = L16.account(5);
    await updateUs(fr, acct);
    const t = await text(fr);
    const inv = await investorOf(fr, viewer);
    check('the done page reads as today', t.indexOf('Bank account updated') >= 0 && t.indexOf(`Future distributions will be paid by ACH to the checking account ending ${acct.slice(-4)}.`) >= 0, t.slice(0, 400));
    check('the stored bank’s check is "new" (self-serve: a pre-note follows)', inv.payment.method === 'ach' && inv.payment.bank && inv.payment.bank.account === acct && inv.payment.bank.check && inv.payment.bank.check.state === 'new', inv.payment.bank && inv.payment.bank.check);
    check('the payee rules read "new"', (await stateOf(fr, viewer)) === 'new');
    await go(fr, 'account', '[data-action=update-bank]');
    await finish(check, A, fr, [acct]);
  },

  async 'returned-phone'({ check, S }) {
    const { A, fr } = await T.framed(S, 'phone', { page: 'portal.html', clock: TODAY });
    await T.proveRefused(check, A, fr);
    const { viewer } = await T.sample(fr, { role: 'investor' });
    const run = await returnLine(fr, viewer, null);
    check('a paid run line of the investor is given a returned ach block and the account set returned', !!run && (await stateOf(fr, viewer)) === 'returned', run);
    await go(fr, 'distributions', '.tbl');
    const row = await rowOf(fr, run && run.date);
    check(`Distributions shows "Returned by your bank" with the date (${longDay(RET)})`, /Returned by your bank/.test(row) && row.indexOf(longDay(RET)) >= 0, row);
    await A.page.screenshot({ path: path.join(OUT, 'phone-returned-line.png') });
    await go(fr, 'account', '[data-action=update-bank]');
    const sentence = `Your bank returned a payment on ${longDay(RET)}. Update your bank account so it can be sent again.`;
    check('Account says the bank returned a payment, with the date, beside Update bank account', (await text(fr)).indexOf(sentence) >= 0 && (await fr.locator('[data-action=update-bank]').count()) === 1);
    await fr.evaluate(() => { const b = document.querySelector('.iv-banner'); if (b) b.scrollIntoView({ block: 'center' }); });
    await A.page.screenshot({ path: path.join(OUT, 'phone-returned-account.png') });
    const acct = L16.account(6);
    await updateUs(fr, acct);
    await go(fr, 'account', '[data-action=update-bank]');
    check('after new details the sentence is gone and the account is "new"', (await text(fr)).indexOf(sentence) < 0 && (await stateOf(fr, viewer)) === 'new');
    await finish(check, A, fr, [acct]);
  },

  async 'repaid-desktop'({ check, S }) {
    const { A, fr } = await T.framed(S, 'desktop', { page: 'portal.html', clock: TODAY });
    await T.proveRefused(check, A, fr);
    const { viewer } = await T.sample(fr, { role: 'investor' });
    const run = await returnLine(fr, viewer, REPAID);
    await go(fr, 'distributions', '.tbl');
    const row = await rowOf(fr, run && run.date);
    check(`the line paid again reads "Paid" with "Paid again on ${longDay(REPAID)}"`, !!run && /\bPaid\b/.test(row) && row.indexOf('Paid again on ' + longDay(REPAID)) >= 0 && !/Returned by your bank/.test(row), row);
    await A.page.screenshot({ path: path.join(OUT, 'desktop-repaid-line.png') });
    await T.ws(fr, (ws, a) => {
      const inv = ws.investors.find((i) => i.id === a.id);
      inv.payment = { method: 'wire', bank: null, wire: { beneficiary: inv.title, address: 'Check address', bankName: 'Check Bank', country: 'Switzerland', bic: a.bic, iban: a.iban, account: '', intermediary: null, at: '2026-11-18T12:00:00.000Z' } };
    }, { id: viewer, bic: BIC, iban: IBAN });
    await go(fr, 'distributions', '.tbl');
    const head = await fr.evaluate(() => (document.querySelector('#main') || document.body).innerText.slice(0, 600));
    check('a wire payee’s Distributions page reads "Paid by wire to the account ending NNNN"', head.indexOf('Paid by wire to the account ending ' + IBAN.slice(-4)) >= 0, head.slice(0, 200));
    const req = await T.ws(fr, (ws, a) => {
      const inv = ws.investors.find((i) => i.id === a.id);
      const off = inv.positions[0].offeringId;
      const r = { id: 'req-check-ret', type: 'redemption', investorId: a.id, offeringId: off, status: 'paid', submitted: '2026-11-02', dealing: '2026-11-15', cents: 1000000, paidCents: 1000000, full: false, ach: { status: 'returned', code: 'R01', date: '2026-11-18', cents: 1000000 } };
      ws.requests = (ws.requests || []).concat([r]);
      return r.id;
    }, { id: viewer });
    let seen = '';
    for (const route of ['overview', 'investments', 'home']) {
      await fr.evaluate((r) => (location.hash = '#' + r), route);
      await fr.waitForTimeout(500);
      const rows = await fr.evaluate(() => Array.from(document.querySelectorAll('tr')).map((r) => r.innerText.replace(/\s+/g, ' ')).filter((t) => /Redemption/.test(t)));
      if (rows.length) {
        seen = rows.join(' | ');
        break;
      }
    }
    check('a redemption request with a returned payment reads "Returned by your bank" in the request list', !!req && /Returned by your bank/.test(seen), seen);
    await A.page.screenshot({ path: path.join(OUT, 'desktop-returned-redemption.png') });
    await finish(check, A, fr, [IBAN]);
  },

  async 'managed-phone'({ check, S }) {
    const { A, fr } = await T.framed(S, 'phone', { page: 'index.html', clock: TODAY });
    await T.proveRefused(check, A, fr);
    const { viewer } = await T.sample(fr, { role: 'investor' });
    await go(fr, 'account', '[data-action=update-bank]');
    const before = await fr.evaluate(() => (document.querySelector('#main') || document.body).innerText);
    await T.press(fr, '[data-action=update-bank]');
    await fr.waitForSelector('#ob-routing', { timeout: 10000 });
    const methods = await fr.evaluate(() => Array.from(document.querySelectorAll('input[name=ob-method]')).map((x) => x.value));
    const t0 = await text(fr);
    check('Update bank account offers no wire option and no method choice', methods.length === 0 && !/International wire/.test(t0), methods);
    const acct = L16.account(7);
    await fillUs(fr, acct);
    await submit(fr);
    await fr.waitForFunction(() => /Bank account updated/.test(document.body.innerText), null, { timeout: 10000 }).catch(() => {});
    const t = await text(fr);
    const inv = await investorOf(fr, viewer);
    check('the done page reads "Future distributions will be paid by ACH to the <type> account ending NNNN." as the managed slice writes it', t.indexOf(`Future distributions will be paid by ACH to the ${inv.payment.bank && inv.payment.bank.type} account ending ${acct.slice(-4)}.`) >= 0, t.slice(0, 400));
    check('no check is written to the bank record', !!inv.payment.bank && inv.payment.bank.check === undefined, inv.payment.bank && inv.payment.bank.check);
    await go(fr, 'account', '[data-action=update-bank]');
    const after = await fr.evaluate(() => (document.querySelector('#main') || document.body).innerText);
    const norm = (s) => s.replace(/ending \d{4}/g, 'ending NNNN');
    check('Account reads as before (only the account ending changed)', norm(after) === norm(before) && /Direct deposit \(ACH\)/.test(after) && !/International wire|returned a payment/.test(after));
    await noFull(check, fr, [acct], 'Account');
    await T.wayOut(check, fr);
    const page = await text(fr);
    const hits = page.split('\n').map((l) => l.replace(/Carrow\s*&\s*Vale/gi, '')).filter((l) => Lib.VENDORS.test(l) || Lib.VENDOR_RE.test(l) || Lib.WORD_RE.test(l));
    check('no vendor, model or library name other than the managed firm’s own, and no forbidden word, on screen', hits.length === 0, hits.map((l) => l.trim().slice(0, 160)));
    await T.quiet(check, A, fr);
    await A.context.close();
  }

};

const scrub = (x) => (x === undefined ? x : (typeof x === 'string' ? x : JSON.stringify(x)).replace(/\d{9,}/g, (m) => '…' + m.slice(-4)).replace(/ZZ\d\d[A-Z0-9]{8,}/g, (m) => '…' + m.slice(-4)));
Object.keys(parts).forEach((k) => {
  const fn = parts[k];
  parts[k] = (ctx) => fn(Object.assign({}, ctx, { check: (name, ok, info) => ctx.check(name, ok, scrub(info)) }));
});

Lib.runParts(parts, { name: 'INVESTOR FLOW', unit: 'parts', flag: '--only', browser: true });
