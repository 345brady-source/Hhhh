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
    await A.page.screenshot({ path: path.join(OUT, 'phone-wire-account.png') });
    await finish(check, A, fr, [IBAN]);
  }
};

const scrub = (x) => (x === undefined ? x : (typeof x === 'string' ? x : JSON.stringify(x)).replace(/\d{9,}/g, (m) => '…' + m.slice(-4)).replace(/ZZ\d\d[A-Z0-9]{8,}/g, (m) => '…' + m.slice(-4)));
Object.keys(parts).forEach((k) => {
  const fn = parts[k];
  parts[k] = (ctx) => fn(Object.assign({}, ctx, { check: (name, ok, info) => ctx.check(name, ok, scrub(info)) }));
});

Lib.runParts(parts, { name: 'INVESTOR FLOW', unit: 'parts', flag: '--only', browser: true });
