// gate: none
// Helpers for the phase 14 browser checks (plan 14-04), over lib10's framed page: the portal inside a sandboxed iframe whose
// policy refuses every connection, at 390x844 with touch or at 1280x800.
//   framed, sample, ws, press, proveRefused, quiet, leak, wayOut   re-exported from P10/checks/lib10.js
//   asInvestor(fr, investorId)   the console's View portal route: the preview shows that investor's portal (S().viewer)
//   seedMessages(fr, spec)       messages written through NS.inbox in the page, saved; resolves to the messages' ids
//   text(fr, selector)           the visible text of the first match ('' when there is none)
//   go(fr, route, selector)      the address set, then the selector waited for
const T = require('../../10-investor-tax-documents-and-withholding/checks/lib10.js');

/** The address #route, then `selector` on screen. */
async function go(fr, route, selector) {
  await fr.evaluate((r) => (location.hash = '#' + r), route);
  if (selector) await fr.waitForSelector(selector, { timeout: 20000 });
  await fr.waitForTimeout(300);
}

/** The console's View portal: the preview of one investor's portal, as console.js's view-as action does it. */
async function asInvestor(fr, investorId) {
  await fr.evaluate((id) => {
    const NS = window.CVPortal;
    NS.state.co = false;
    NS.state.viewer = id;
    NS.app.go('overview');
  }, investorId);
  await fr.waitForSelector('.pt-nav', { state: 'attached', timeout: 20000 });
  await fr.waitForTimeout(300);
}

/**
 * spec: [{ investor, offeringId ('' for General), from ('firm' or 'party'), author, body, at }]. Each is sent with
 * NS.inbox.send into the (party, offering) thread; the page saves and draws again. Resolves to the new message ids.
 */
async function seedMessages(fr, spec) {
  await fr.waitForFunction(() => !!(window.CVPortal.inbox && window.CVPortal.inbox.ready), null, { timeout: 20000 });
  return T.ws(
    fr,
    (w, list, NS) =>
      list.map((x) => {
        const t = NS.inbox.threadFor(w, { kind: 'investor', id: x.investor }, x.offeringId || '', x.at);
        return NS.inbox.send(w, { threadId: t.id, from: x.from || 'firm', author: x.author || 'Check', body: x.body, at: x.at, anyway: !!x.anyway }).id;
      }),
    spec
  );
}

/** The visible text of the first element matching selector, or ''. */
async function text(fr, selector) {
  const el = fr.locator(selector).first();
  if (!(await el.count())) return '';
  return (await el.innerText()).trim();
}

module.exports = Object.assign({}, T, { asInvestor, seedMessages, text, go });
