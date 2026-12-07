#!/usr/bin/env node
// GATE CHECK: FREE METHODS
// Plan 08-10 (D-04, D-30, C-03): the two free accreditation methods the rule allows, built switched off. Switched on only
// where the page that publishes the portal lists them (window.CVPortalConfig.accreditationMethods) and the firm's rule is on.
//   five-year       1280x800, no server, "representation" published, the firm's rule ticked on Integrations: an active
//                   investor verified by a third party two years ago (lapsed under the 90-day rule) holding a position in a
//                   Rule 506(c) offering subscribes for more: the accreditation step offers "Confirm in writing" with the
//                   sentence and a typed-name field; confirmed, the subscription is submitted; the sponsor's request shows
//                   "Written representation (previously verified <date>)", the sentence, the name and the time; the earlier
//                   verification on the record is unchanged
//   off             the same data, nothing published: subscribeGate refuses with the existing "expired" sentence; no "Confirm
//                   in writing"; Continue is refused; the Approval rules panel holds exactly the base's controls; the saved
//                   workspace holds no repFiveYear or highMinimum key
//   minimum         "minimum" published, rule on: a new individual invited to a Rule 506(c) offering whose minimum is $200,000
//                   with a $250,000 commitment is offered both sentences; one sentence, or no name, stores nothing and does
//                   not continue; confirmed, the request records basis "minimum" with both sentences; an entity needs
//                   $1,000,000 (class minimum and commitment)
//   not-applicable  nine cases, each sent to the existing verification with no "Confirm in writing"
//   one-request     a representation satisfies the gate for its own request only (not a later one, another offering, a
//                   request without it, or one made on another day)
//   server          the real integration server in this process: the investor on file confirms the five-year sentence on
//                   their own device; the console imports the request and its own re-check accepts it
//   forged          the console imports (stand-in server replies) a representation its own records do not support: six-year-old
//                   verification, no position, other words, methods not published on the console's page; each is imported
//                   pending, marked "needs your review", refused by the gate; a supported one is recorded (control)
//   preview         the owner's preview (framed, connect-src none, no server) at 1280x800 and 390x844 with touch: published,
//                   the block fits, the name can be typed, Back is on screen, nothing attempted, no raw error; nothing
//                   published: no trace of the methods
//   NODE_PATH=$(npm root -g) node free-methods.js [--only five-year,off,minimum,not-applicable,one-request,server,forged,preview]
// The last line is "FREE METHODS: PASS (parts run: N)" or "FREE METHODS: FAIL (parts run: N) - <failed parts>".
const fs = require('fs');
const path = require('path');
const F = require('./frame.js');
const Lib = F.Lib;

const SHOTS = path.join(Lib.OUT, 'free-methods-shots');
fs.mkdirSync(SHOTS, { recursive: true });
Lib.describeShots([
  ['five-year-step.png', 'Plan 08-10, 1280x800, "representation" published and the rule on: the accreditation step with "Confirm in writing".'],
  ['five-year-request.png', 'Plan 08-10, 1280x800: the sponsor\'s request row with the written representation.'],
  ['off-step.png', 'Plan 08-10, 1280x800, nothing published: the accreditation step as before, no "Confirm in writing".'],
  ['minimum-step.png', 'Plan 08-10, 1280x800, "minimum" published: a new investor\'s accreditation step with the two sentences.'],
  ['server-device.png', 'Plan 08-10, server mode: the investor\'s own device offers "Confirm in writing".'],
  ['preview-desktop.png', 'Plan 08-10, the owner\'s preview at 1280x800: the block with a typed name.'],
  ['preview-phone.png', 'Plan 08-10, the owner\'s preview at 390x844 with touch: the block with a typed name.']
]);

const DAY = 864e5;
const LAPSED = 'Your accreditation verification expired on';
const S1 = 'I certify that I am an accredited investor as of today.';
const S2 = 'My investment is not financed in whole or in part by any third party for the specific purpose of making this investment.';
const BASE_RULES = ['iv-auto', 'iv-accfor', 'iv-valid', 'iv-rescreen', 'iv-pep'];
const cfg = (methods) => `window.CVPortalConfig = Object.assign({}, window.CVPortalConfig || {}, { accreditationMethods: ${JSON.stringify(methods)} });`;

/**
 * One active individual (or o.type) of the sample portal: verified by a third party (or self-certified, o.self) o.years years
 * ago, lapsed under the 90-day rule; a position in the offering unless o.holds === false; decision o.decision. The firm's
 * rules o.rules are written only when given. The offering's minimum is o.minimum (dollars). Resolves to the ids and texts.
 */
function seed(p, offeringId, o) {
  return p.evaluate(
    ({ offeringId, o, DAY }) => {
      const NS = window.CVPortal;
      const ws = NS.state.ws;
      const c = NS.integrations.ensure(ws);
      c.configured = true;
      c.use.accreditation = ['sandbox'];
      c.rules.accreditationFor = '506c';
      c.rules.validDays = 90;
      delete c.rules.repFiveYear;
      delete c.rules.highMinimum;
      if (o.rules) Object.assign(c.rules, o.rules);
      const off = ws.offerings.find((y) => y.id === offeringId);
      off.status = 'Raising';
      off.structure = Object.assign({}, off.structure, { exemption: 'Rule 506(c)' });
      off.minimum = o.minimum || 50000;
      const a = ws.investors.find((y) => y.id === o.id) || ws.investors.find((y) => y.onboarding && y.onboarding.status === 'complete' && y.type === 'individual' && y.email && y.positions && y.positions.length);
      if (o.type) a.type = o.type;
      const t = Date.now();
      const day = (n) => new Date(t + n * DAY).toISOString().slice(0, 10);
      const vAt = day(-Math.round((o.years || 2) * 365.25));
      const exp = new Date(Date.parse(vAt) + 90 * DAY).toISOString().slice(0, 10);
      const self = !!o.self;
      a.verify = {
        identity: { status: 'passed', connection: 'sandbox', via: 'Sandbox', how: 'sandbox', completedAt: `${day(-800)}T15:00:00Z` },
        aml: { status: 'clear', connection: 'sandbox', via: 'Sandbox', how: 'sandbox', completedAt: `${day(-800)}T15:00:00Z`, screenedAt: day(-1) },
        accreditation: { status: 'verified', connection: self ? 'self' : 'sandbox', via: self ? 'Self-certification' : 'Sandbox', how: self ? 'self' : 'sandbox', method: self ? 'Self-certified: Net worth over $1 million, excluding primary residence' : 'Net worth over $1 million, excluding primary residence', completedAt: `${vAt}T15:00:00Z`, verifiedAt: vAt, expiresAt: exp },
        decision: { status: o.decision || 'approved', at: `${day(-800)}T15:00:00Z`, by: 'Automatic' }
      };
      a.accreditation = Object.assign({}, a.accreditation, { basis: 'Net worth over $1 million, excluding primary residence', date: vAt, verifiedBy: self ? '' : 'Sandbox', expires: exp });
      a.positions = (a.positions || []).filter((y) => y.offeringId !== offeringId);
      if (o.holds !== false) a.positions.push({ offeringId, amount: 100000, date: day(-700) });
      ws.invitations = (ws.invitations || []).filter((y) => y.investorId !== a.id);
      ws.requests = (ws.requests || []).filter((y) => !(y.investorId === a.id && y.offeringId === offeringId));
      delete a.onboarding.flow;
      NS.integrations.syncKyc(ws, a);
      NS.app.save(true);
      return { id: a.id, contact: a.contact, title: a.title, email: a.email, offeringId, vAt, vAtText: NS.ui.date(vAt), firm: ws.tenant.name, acc: JSON.stringify(a.verify.accreditation) };
    },
    { offeringId, o, DAY }
  );
}
/** The investor's guided subscription for more of the offering (the portal's own entry point, plan 06-08), opened. */
async function openFlow(p, x, cents) {
  const tok = await p.evaluate(
    ({ id, off, cents }) => {
      const NS = window.CVPortal;
      const ws = NS.state.ws;
      const inv = ws.investors.find((y) => y.id === id);
      const it = NS.inviteFlow.selfInvite(ws, inv, ws.offerings.find((y) => y.id === off), { existing: true });
      if (cents) it.cents = cents;
      NS.app.save(true);
      return it.token;
    },
    { id: x.id, off: x.offeringId, cents: cents || 0 }
  );
  await p.evaluate((h) => (location.hash = h), `invite-${tok}`);
  await p.waitForSelector('.ivf-form h1', { timeout: 20000 });
}
/** Steps on (Welcome, Investor status, Subscription) until a heading matches stop; resolves to the headings seen. */
async function stepTo(p, stop) {
  const seen = [];
  for (let g = 0; g < 12; g++) {
    await p.waitForSelector('.ivf-form h1, .ivf-done', { timeout: 30000 });
    if (await p.locator('.ivf-done').count()) return seen.concat('done');
    const hd = await Lib.heading(p);
    seen.push(hd);
    if (stop.test(hd)) return seen;
    if (/^Welcome/.test(hd)) {
      if (await p.locator('#ob-esignConsent').count()) await p.check('#ob-esignConsent');
      if (await p.locator('#ob-edelivery').count()) await p.check('#ob-edelivery');
    } else if (/^Subscription$/.test(hd)) {
      if (await p.locator('#ob-amount:not([readonly])').count()) await p.fill('#ob-amount', '100000');
      if (await p.locator('#ob-subAcc').count()) await p.check('#ob-subAcc');
      if (await p.locator('#ob-subDocs').count()) await p.check('#ob-subDocs');
    } else if (!/Investor status/.test(hd)) return seen.concat('UNKNOWN');
    await Lib.submit(p);
    if (seen.length > 1 && seen[seen.length - 1] === seen[seen.length - 2]) return seen.concat('STUCK');
  }
  return seen;
}
/** What the accreditation step shows. */
const stepState = (p) =>
  p.evaluate(() => {
    const f = document.querySelector('.ivf-form');
    const rep = document.getElementById('iv-rep');
    return {
      heading: (f.querySelector('h1') || {}).innerText || '',
      rep: !!rep,
      repText: rep ? rep.innerText.replace(/\s+/g, ' ').trim() : '',
      boxes: rep ? rep.querySelectorAll('input[type=checkbox]').length : 0,
      name: !!document.getElementById('ob-repName'),
      confirm: Array.from(document.querySelectorAll('[data-action="ivf-rep"]')).map((b) => b.textContent.trim()),
      start: document.querySelectorAll('[data-action="iv-start"][data-kind="accreditation"]').length,
      text: f.innerText.replace(/\s+/g, ' '),
      errors: Array.from(f.querySelectorAll('.field-error')).map((e) => e.textContent.trim()).filter(Boolean)
    };
  });
/** The flow's stored representation and the bases that apply now. */
const flowRep = (p, id) =>
  p.evaluate((id) => {
    const inv = window.CVPortal.state.ws.investors.find((y) => y.id === id);
    return inv.onboarding.flow && inv.onboarding.flow.rep ? JSON.parse(JSON.stringify(inv.onboarding.flow.rep)) : null;
  }, id);
/** The Approval rules panel's control ids on the Integrations page. */
async function ruleIds(p) {
  await Lib.consoleRoute(p, 'console-integrations', '#iv-auto');
  return p.evaluate(() => {
    const h = Array.from(document.querySelectorAll('.cs-panel h2, .cs-panel-head h2')).find((x) => x.textContent.trim() === 'Approval rules');
    const panel = h ? h.closest('.cs-panel') : null;
    return panel ? Array.from(panel.querySelectorAll('input, select, textarea')).map((el) => el.id) : null;
  });
}
/** The latest subscription request of the investor for the offering. */
const requestOf = (p, x) =>
  p.evaluate(
    ({ id, off }) => {
      const ws = window.CVPortal.state.ws;
      const r = (ws.requests || []).filter((y) => y.investorId === id && y.offeringId === off).pop();
      return r ? JSON.parse(JSON.stringify(r)) : null;
    },
    { id: x.id, off: x.offeringId }
  );
/** The gate's reason ('' when it allows) for the investor and offering, with the request of this id (or none). */
const gateOf = (p, x, reqId) =>
  p.evaluate(
    ({ id, off, reqId }) => {
      const NS = window.CVPortal;
      const ws = NS.state.ws;
      const inv = ws.investors.find((y) => y.id === id);
      const r = reqId ? (ws.requests || []).find((y) => y.id === reqId) : undefined;
      const g = NS.integrations.subscribeGate(ws, inv, ws.offerings.find((y) => y.id === off), r);
      return g ? g.reason : '';
    },
    { id: x.id, off: x.offeringId, reqId: reqId || '' }
  );
/** A fresh sample portal with a Rule 506(c) offering (and its agreement), in a context at 1280x800 with this init. */
async function portal(S, init, extra) {
  const A = await Lib.open(S, Object.assign({ init, context: Object.assign({ acceptDownloads: true }, F.VIEW.desktop) }, extra || {}));
  const off = await Lib.setupPortal(S, A, { exemption: 'Rule 506(c)' });
  return { A, p: A.page, off };
}
/** Confirms the block: ticks the sentences given (indexes), types name, presses "Confirm in writing". */
async function confirmRep(p, ticks, name) {
  for (const i of ticks) await p.check(`#ob-repW${i}`);
  await p.fill('#ob-repName', name);
  await p.click('[data-action="ivf-rep"]');
  await p.waitForTimeout(300);
}
/** Ticks the step's own statement and presses Continue. */
async function cont(p) {
  if (await p.locator('#ob-accAttest').count()) await p.check('#ob-accAttest');
  await Lib.submit(p);
}

const parts = {
  async 'five-year'({ check, S }) {
    const { A, p, off } = await portal(S, cfg(['representation']));
    const seen = [];
    try {
      // The firm's rule, ticked on the Approval rules panel (shown because the method is published).
      const ids = await ruleIds(p);
      check('published "representation": the Approval rules panel adds its one box to the base\'s controls', JSON.stringify(ids) === JSON.stringify(BASE_RULES.concat('iv-rep5')), ids);
      await p.check('#iv-rep5');
      const on = await p.evaluate(() => {
        window.CVPortal.app.save(true);
        return window.CVPortal.state.ws.integrations.rules.repFiveYear;
      });
      check('ticking it turns the firm\'s rule on', on === true, on);
      const x = await seed(p, off.offeringId, { years: 2, rules: { repFiveYear: true } });
      check('the investor\'s verification by a third party two years ago has lapsed: the gate refuses with the "expired" sentence', (await gateOf(p, x)).indexOf(LAPSED) === 0, await gateOf(p, x));
      await openFlow(p, x);
      const path1 = await stepTo(p, /Accredit/);
      const st = await stepState(p);
      check('subscribing for more: the accreditation step offers "Confirm in writing" with the sentence and a typed-name field', st.rep && st.confirm.join() === 'Confirm in writing' && st.repText.indexOf(S1) >= 0 && st.boxes === 1 && st.name, { path1, st: Object.assign({}, st, { text: undefined }) });
      check('the existing way to verify stays beside it', st.start >= 1, st.start);
      await p.screenshot({ path: path.join(SHOTS, 'five-year-step.png'), fullPage: true });
      seen.push(st.text);
      if (!st.rep) return;
      await confirmRep(p, [0], x.contact);
      const rep = await flowRep(p, x.id);
      check('confirmed: the representation holds the basis, the offering, the exact sentence, the typed name and the time', !!rep && rep.basis === 'five-year' && rep.offeringId === x.offeringId && JSON.stringify(rep.words) === JSON.stringify([S1]) && rep.name === x.contact && /^\d{4}-\d{2}-\d{2}T/.test(rep.at), rep);
      await cont(p);
      const path2 = await stepTo(p, /Subscription agreement/);
      check('the flow continues past the accreditation step to the agreement', /Subscription agreement/.test(path2[path2.length - 1] || ''), path2);
      const r = await requestOf(p, x);
      check('the subscription is submitted and carries the representation', !!r && r.status === 'pending' && !!r.rep && r.rep.basis === 'five-year' && r.rep.name === x.contact && JSON.stringify(r.rep.words) === JSON.stringify([S1]), r);
      check('the gate allows this request (and still refuses without it)', !!r && (await gateOf(p, x, r.id)) === '' && (await gateOf(p, x)).indexOf(LAPSED) === 0);
      const audit = await p.evaluate((id) => (window.CVPortal.state.ws.audit || []).filter((e) => e.record === id && e.action === 'Written representation made').length, x.id);
      check('one change-log entry "Written representation made"', audit === 1, audit);
      const after = await p.evaluate((id) => JSON.stringify(window.CVPortal.state.ws.investors.find((y) => y.id === id).verify.accreditation), x.id);
      check('the investor\'s earlier verification on the record is unchanged', after === x.acc, { before: x.acc, after });
      await Lib.consoleRoute(p, 'console-requests', 'table.cs-tbl');
      const row = await p.locator('table.cs-tbl tbody tr', { hasText: x.title }).first().innerText().catch(() => '');
      const want = `Written representation (previously verified ${x.vAtText})`;
      check(`the sponsor's request shows "${want}", the sentence, the name and the time`, row.indexOf(want) >= 0 && row.indexOf(S1) >= 0 && row.indexOf(x.contact) >= 0 && /\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2} UTC/.test(row), row);
      await p.screenshot({ path: path.join(SHOTS, 'five-year-request.png') });
      seen.push(row);
      seen.push(await F.noRawError(check, p, 'the console', A.errors));
      F.leakFree(check, 'every screen of this part', seen.join('\n'));
    } finally {
      await A.context.close().catch(() => {});
    }
  },

  async off({ check, S }) {
    const { A, p, off } = await portal(S, undefined);
    const seen = [];
    try {
      const x = await seed(p, off.offeringId, { years: 2 });
      const reason = await gateOf(p, x);
      check(`the subscription is refused with the existing "expired" sentence ("${LAPSED} ...")`, reason.indexOf(LAPSED) === 0 && /Rule 506\(c\) offerings need a current verification/.test(reason), reason);
      await openFlow(p, x);
      await stepTo(p, /Accredit/);
      const st = await stepState(p);
      check('no "Confirm in writing" exists; the existing way to verify is offered', !st.rep && st.text.indexOf('Confirm in writing') < 0 && st.confirm.length === 0 && st.start >= 1, Object.assign({}, st, { text: undefined }));
      await p.screenshot({ path: path.join(SHOTS, 'off-step.png'), fullPage: true });
      await cont(p);
      const st2 = await stepState(p);
      check('Continue is refused as before ("Complete the accreditation check to continue.")', /Accredit/.test(st2.heading) && st2.errors.indexOf('Complete the accreditation check to continue.') >= 0, st2.errors);
      seen.push(st.text);
      const ids = await ruleIds(p);
      check(`the Approval rules panel holds exactly the base's controls (${BASE_RULES.join(', ')})`, JSON.stringify(ids) === JSON.stringify(BASE_RULES), ids);
      const keys = await p.evaluate(() => {
        window.CVPortal.app.save(true);
        const all = JSON.stringify(window.CVPortal.state.ws) + Object.keys(localStorage).map((k) => localStorage.getItem(k)).join('');
        return ['repFiveYear', 'highMinimum', 'accreditationMethods'].filter((k) => all.indexOf(k) >= 0);
      });
      check('the saved workspace holds no repFiveYear or highMinimum key', keys.length === 0, keys);
      seen.push(await F.noRawError(check, p, 'the console', A.errors));
      F.leakFree(check, 'every screen of this part', seen.join('\n'));
    } finally {
      await A.context.close().catch(() => {});
    }
  },

  async minimum({ check, S }) {
    const { A, p, off } = await portal(S, cfg(['minimum']));
    const seen = [];
    try {
      const ids = await ruleIds(p);
      check('published "minimum": the Approval rules panel adds its one box', JSON.stringify(ids) === JSON.stringify(BASE_RULES.concat('iv-highmin')), ids);
      await p.evaluate((oid) => {
        const NS = window.CVPortal;
        const ws = NS.state.ws;
        const c = NS.integrations.ensure(ws);
        c.use.accreditation = ['sandbox'];
        c.rules.accreditationFor = '506c';
        c.rules.highMinimum = true;
        ws.offerings.find((y) => y.id === oid).minimum = 200000;
        NS.app.save(true);
      }, off.offeringId);
      const inv = await Lib.createInvitation(p, { name: 'Imogen Castellanos-Whitfield', email: 'imogen.castellanos@example.com', offeringId: off.offeringId, cents: 25000000 });
      await p.evaluate((h) => (location.hash = h), `invite-${inv.token}`);
      const w = await Lib.walk(p, { name: 'Imogen Castellanos-Whitfield', until: /Accredit/ });
      check('the new investor reaches the accreditation step', w.reached, w.seen);
      const st = await stepState(p);
      check('a $200,000 class minimum and a $250,000 commitment: both sentences and a typed name are offered', st.rep && st.boxes === 2 && st.repText.indexOf(S1) >= 0 && st.repText.indexOf(S2) >= 0 && st.name && st.confirm.join() === 'Confirm in writing', Object.assign({}, st, { text: undefined }));
      await p.screenshot({ path: path.join(SHOTS, 'minimum-step.png'), fullPage: true });
      seen.push(st.text);
      if (!st.rep) return;
      const x = { id: inv.investorId, offeringId: off.offeringId };
      // One sentence only: nothing stored, Continue refused.
      await confirmRep(p, [0], 'Imogen Castellanos-Whitfield');
      const one = await stepState(p);
      check('confirming one sentence of two stores nothing and says so', (await flowRep(p, x.id)) === null && one.errors.indexOf('Confirm both statements to continue.') >= 0, one.errors);
      await cont(p);
      const one2 = await stepState(p);
      check('and Continue does not continue', /Accredit/.test(one2.heading) && one2.errors.indexOf('Complete the accreditation check to continue.') >= 0, one2.errors);
      // Both sentences, no name: the field's own error, nothing stored.
      await p.check('#ob-repW0');
      await confirmRep(p, [1], '');
      const nn = await stepState(p);
      const nnErr = await p.locator('#ob-repName ~ .field-error, #err-repName').first().innerText().catch(() => '');
      check('an empty typed name shows the field\'s own error and stores nothing', (await flowRep(p, x.id)) === null && nnErr === 'Type your full name to confirm.' && (await p.getAttribute('#ob-repName', 'aria-invalid')) === 'true', { nnErr, errors: nn.errors });
      await confirmRep(p, [], 'Imogen Castellanos-Whitfield');
      const rep = await flowRep(p, x.id);
      check('confirmed: basis "minimum" with both sentences and the typed name', !!rep && rep.basis === 'minimum' && JSON.stringify(rep.words) === JSON.stringify([S1, S2]) && rep.name === 'Imogen Castellanos-Whitfield', rep);
      await cont(p);
      const w2 = await Lib.walk(p, { name: 'Imogen Castellanos-Whitfield' });
      check('the flow continues to the agreement', w2.reached, w2.seen);
      const r = await requestOf(p, x);
      check('the request records basis "minimum" with both sentences', !!r && !!r.rep && r.rep.basis === 'minimum' && JSON.stringify(r.rep.words) === JSON.stringify([S1, S2]) && r.cents === 25000000, r);
      check('the gate allows that request', !!r && (await gateOf(p, x, r.id)) === '');
      const ent = await p.evaluate(
        ({ id, oid }) => {
          const NS = window.CVPortal;
          const ws = NS.state.ws;
          const inv = ws.investors.find((y) => y.id === id);
          const o = ws.offerings.find((y) => y.id === oid);
          const e = Object.assign({}, inv, { type: 'entity' });
          const t = Object.assign({}, inv, { type: 'trust' });
          const big = Object.assign({}, o, { minimum: 1000000 });
          return {
            entity200: NS.integrations.repBases(ws, e, o, { cents: 25000000 }),
            entity1m: NS.integrations.repBases(ws, e, big, { cents: 100000000 }),
            entity1mLow: NS.integrations.repBases(ws, e, big, { cents: 90000000 }),
            trust1m: NS.integrations.repBases(ws, t, big, { cents: 100000000 }),
            ind: NS.integrations.repBases(ws, inv, o, { cents: 25000000 })
          };
        },
        { id: x.id, oid: off.offeringId }
      );
      check('an entity or trust needs a $1,000,000 class minimum and commitment', ent.entity200.length === 0 && ent.entity1m.join() === 'minimum' && ent.entity1mLow.length === 0 && ent.trust1m.join() === 'minimum' && ent.ind.join() === 'minimum', ent);
      seen.push(await F.noRawError(check, p, 'the flow', A.errors));
      F.leakFree(check, 'every screen of this part', seen.join('\n'));
    } finally {
      await A.context.close().catch(() => {});
    }
  },

  async 'not-applicable'({ check, S }) {
    const both = ['representation', 'minimum'];
    const cases = [
      ['control (the method applies): an individual, a $200,000 class minimum, a $250,000 commitment', both, { minimum: 200000, holds: false, rules: { highMinimum: true } }, 25000000, true],
      ['the class minimum is $150,000 though the commitment is $250,000', both, { minimum: 150000, holds: false, rules: { highMinimum: true } }, 25000000],
      ['the commitment ($150,000) is below the threshold', both, { minimum: 200000, holds: false, rules: { highMinimum: true } }, 15000000],
      ['an entity with a $200,000 minimum', both, { minimum: 200000, holds: false, type: 'entity', rules: { highMinimum: true } }, 25000000],
      ['five-year: the earlier accreditation was a self-certification', both, { years: 2, self: true, rules: { repFiveYear: true } }, 0],
      ['five-year: verified six years ago', both, { years: 6, rules: { repFiveYear: true } }, 0],
      ['five-year: the investor holds no position in this offering', both, { years: 2, holds: false, rules: { repFiveYear: true } }, 0],
      ['five-year: the decision is review', both, { years: 2, decision: 'review', rules: { repFiveYear: true } }, 0],
      ['five-year: the decision is rejected', both, { years: 2, decision: 'rejected', rules: { repFiveYear: true } }, 0],
      ['a method published but the firm\'s rule off', both, { years: 2, minimum: 200000 }, 25000000],
      ['the firm\'s rule on in saved data but the method not published', null, { years: 2, minimum: 200000, rules: { repFiveYear: true, highMinimum: true } }, 25000000]
    ];
    let ctx = null;
    let ctxKey = '';
    let n = 0;
    try {
      for (const [label, methods, o, cents, applies] of cases) {
        const key = JSON.stringify(methods);
        if (!ctx || key !== ctxKey) {
          if (ctx) await ctx.A.context.close().catch(() => {});
          ctx = await portal(S, methods ? cfg(methods) : undefined);
          ctxKey = key;
        }
        const { p, off } = ctx;
        const x = await seed(p, off.offeringId, o);
        await openFlow(p, x, cents);
        const path1 = await stepTo(p, /Accredit/);
        const st = await stepState(p);
        const bases = await p.evaluate(
          ({ id, oid, cents }) => {
            const NS = window.CVPortal;
            const ws = NS.state.ws;
            return NS.integrations.repBases(ws, ws.investors.find((y) => y.id === id), ws.offerings.find((y) => y.id === oid), { cents });
          },
          { id: x.id, oid: off.offeringId, cents }
        );
        if (applies) {
          check(`${label}: "Confirm in writing" is offered in this same harness`, /Accredit/.test(st.heading) && st.rep && st.start >= 1 && bases.join() === 'minimum', { path1, rep: st.rep, bases });
          continue;
        }
        const ok = /Accredit/.test(st.heading) && !st.rep && st.text.indexOf('Confirm in writing') < 0 && st.start >= 1 && bases.length === 0;
        check(`${label}: sent to the existing verification, no "Confirm in writing"`, ok, { path1, rep: st.rep, start: st.start, bases });
        F.leakFree(check, label, st.text);
        n++;
      }
      check('all ten not-applicable cases ran (the plan\'s nine, review and rejected counted apart)', n === 10, n);
      if (ctx) await F.noRawError(check, ctx.p, 'the last case', ctx.A.errors);
    } finally {
      if (ctx) await ctx.A.context.close().catch(() => {});
    }
  },

  async 'one-request'({ check, S }) {
    const { A, p, off } = await portal(S, cfg(['representation']));
    try {
      const x = await seed(p, off.offeringId, { years: 2, rules: { repFiveYear: true } });
      const r = await p.evaluate(
        ({ id, oid, S1, DAY }) => {
          const NS = window.CVPortal;
          const ws = NS.state.ws;
          const inv = ws.investors.find((y) => y.id === id);
          const o = ws.offerings.find((y) => y.id === oid);
          const gate = (req, off) => {
            const g = NS.integrations.subscribeGate(ws, inv, off || o, req);
            return g ? g.reason : '';
          };
          const now = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
          const sub = () => {
            const q = NS.ops.submitSubscription(ws, inv, o, { cents: 10000000, signature: inv.contact });
            if (q.envelopeId) ws.envelopes = (ws.envelopes || []).filter((e) => e.id !== q.envelopeId);
            delete q.envelopeId;
            return q;
          };
          const r1 = sub();
          r1.rep = { basis: 'five-year', offeringId: o.id, words: [S1], name: inv.contact, at: now };
          const r2 = sub();
          // another Rule 506(c) offering the investor also holds
          const o2 = ws.offerings.find((y) => y.id !== o.id);
          o2.status = 'Raising';
          o2.structure = Object.assign({}, o2.structure, { exemption: 'Rule 506(c)' });
          if (!inv.positions.some((y) => y.offeringId === o2.id)) inv.positions.push({ offeringId: o2.id, amount: 100000, date: inv.positions[0].date });
          const r3 = Object.assign({}, r1, { id: 'req-other-offering', offeringId: o2.id, rep: Object.assign({}, r1.rep) });
          const yest = new Date(Date.now() - DAY).toISOString().replace(/\.\d{3}Z$/, 'Z');
          const r4 = Object.assign({}, r1, { id: 'req-yesterday', rep: Object.assign({}, r1.rep, { at: yest }) });
          const r5 = Object.assign({}, r1, { id: 'req-wrong-words', rep: Object.assign({}, r1.rep, { words: ['I am accredited.'] }) });
          const r6 = Object.assign({}, r1, { id: 'req-no-name', rep: Object.assign({}, r1.rep, { name: ' ' }) });
          return { own: gate(r1), none: gate(undefined), later: gate(r2), other: gate(r3, o2), yesterday: gate(r4), words: gate(r5), noName: gate(r6), r2rep: !!r2.rep };
        },
        { id: x.id, oid: off.offeringId, S1, DAY }
      );
      check('the representation satisfies the gate for its own request', r.own === '', r.own);
      check('not without a request', r.none.indexOf(LAPSED) === 0, r.none);
      check('not for a later request of the same offering', r.later.indexOf(LAPSED) === 0 && !r.r2rep, r.later);
      check('not for a request of another offering', r.other.length > 0, r.other);
      check('not when made on another day than its request', r.yesterday.indexOf(LAPSED) === 0, r.yesterday);
      check('not with other words, or with no typed name', r.words.indexOf(LAPSED) === 0 && r.noName.indexOf(LAPSED) === 0, { words: r.words, noName: r.noName });
      await F.noRawError(check, p, 'the page', A.errors);
    } finally {
      await A.context.close().catch(() => {});
    }
  },

  async server({ check, S }) {
    const srv = await Lib.serverPortal(S, {});
    const init = `${srv.init}\n${cfg(['representation'])}`;
    const A = await Lib.open(S, { allow: [srv.base], init, context: Object.assign({ acceptDownloads: true }, F.VIEW.desktop) });
    const p = A.page;
    const closers = [() => A.context.close(), () => srv.close()];
    const seen = [];
    try {
      const off = await Lib.setupPortal(S, A, { exemption: 'Rule 506(c)' });
      const x = await seed(p, off.offeringId, { years: 2, rules: { repFiveYear: true } });
      check('the console uses the integration server in this process', (await srv.configure(p)) === true);
      const it = await p.evaluate(
        async ({ id, oid }) => {
          const NS = window.CVPortal;
          const ws = NS.state.ws;
          const inv = ws.investors.find((y) => y.id === id);
          const r = NS.invitations.create(ws, { name: inv.contact, email: inv.email, type: NS.investorKindOf(inv), account: inv.title, offeringId: oid, cents: 0, cls: '', note: '' });
          const res = await NS.invitations.send(ws, r.invitation);
          return { id: r.invitation.id, serverId: r.invitation.serverId, link: r.invitation.link, existing: !!r.invitation.existing, emailStatus: res.emailStatus };
        },
        { id: x.id, oid: off.offeringId }
      );
      check('the sponsor invites the investor on file to subscribe for more (stored on the server)', /^ivt_/.test(it.serverId || '') && it.existing && !!it.link, it);
      const rec = it.serverId ? srv.server.store.get('invitations', it.serverId) : null;
      const snap = rec ? srv.server.invitations.vault.open(rec.snapshot, `${rec.id}:snapshot`) : null;
      check('the firm\'s rule travels in the snapshot\'s rules, with the lapsed verification\'s date only', !!snap && snap.verification.rules.repFiveYear === true && !!snap.verification.prior && snap.verification.prior.verifiedAt === x.vAt && Object.keys(snap.verification.prior).join() === 'verifiedAt,expiresAt' && !!snap.investor.existing && snap.investor.existing.holds === true, snap && { rules: snap.verification.rules, prior: snap.verification.prior, existing: snap.investor.existing });
      if (!it.serverId) return;
      const B = await Lib.open(S, { allow: [srv.base], init, context: Object.assign({}, F.VIEW.desktop) });
      closers.unshift(() => B.context.close());
      const ip = B.page;
      await ip.goto(it.link);
      await ip.waitForSelector('.ivf-form', { timeout: 30000 });
      const path1 = await stepTo(ip, /Accredit/);
      const st = await stepState(ip);
      check('the investor\'s own device offers "Confirm in writing" with the sentence', st.rep && st.repText.indexOf(S1) >= 0 && st.confirm.join() === 'Confirm in writing', { path1, rep: st.repText });
      await ip.screenshot({ path: path.join(SHOTS, 'server-device.png'), fullPage: true });
      seen.push(st.text);
      if (!st.rep) return;
      await confirmRep(ip, [0], x.contact);
      await cont(ip);
      const path2 = await stepTo(ip, /Subscription agreement/);
      check('the device continues to the agreement', /Subscription agreement/.test(path2[path2.length - 1] || ''), path2);
      const done = await Lib.finishAgreement(ip);
      seen.push(done, await F.noRawError(check, ip, 'the investor\'s device', B.errors));
      await srv.waitCompleted(it.serverId);
      const sub = await srv.submission(it.serverId);
      check('the server passes the request\'s representation through unchanged', !!sub.request && !!sub.request.rep && sub.request.rep.basis === 'five-year' && JSON.stringify(sub.request.rep.words) === JSON.stringify([S1]) && sub.request.rep.name === x.contact, sub.request && sub.request.rep);
      await Lib.importFromConsole(p, it.id);
      const r = await requestOf(p, x);
      const au = await p.evaluate((id) => (window.CVPortal.state.ws.audit || []).filter((e) => e.record === id).map((e) => e.action), r ? r.id : '');
      check('the console imports the request with the representation; its own re-check accepts it', !!r && !!r.rep && !r.repProblem && au.indexOf('Written representation recorded') >= 0 && (await gateOf(p, x, r.id)) === '', { r, au });
      const after = await p.evaluate((id) => JSON.stringify(window.CVPortal.state.ws.investors.find((y) => y.id === id).verify.accreditation), x.id);
      check('the earlier verification on the console\'s record is unchanged', after === x.acc, { before: x.acc, after });
      await Lib.consoleRoute(p, 'console-requests', 'table.cs-tbl');
      const row = await p.locator('table.cs-tbl tbody tr', { hasText: x.title }).first().innerText().catch(() => '');
      check('the sponsor\'s request shows it as in part five-year', row.indexOf(`Written representation (previously verified ${x.vAtText})`) >= 0 && row.indexOf(S1) >= 0 && row.indexOf(x.contact) >= 0, row);
      seen.push(row, await F.noRawError(check, p, 'the console', A.errors));
      F.leakFree(check, 'every screen of this part', seen.join('\n'));
    } finally {
      for (const c of closers) await Promise.resolve().then(c).catch(() => {});
    }
  },

  async forged({ check, S }) {
    // The console imports through its own code; the stand-in server replies with a stored submission the check writes.
    const base = `http://127.0.0.1:${await Lib.freePort()}`;
    const variants = [
      ['control: a representation the console\'s records support', true, {}, null],
      ['the earlier verification is six years old on the console\'s record', true, { years: 6 }, null],
      ['the investor holds no position on the console\'s record', true, { holds: false }, null],
      ['the words differ from the method\'s sentence', true, {}, ['I certify that I am accredited.']],
      ['the methods are not published on the console\'s page', false, {}, null]
    ];
    let ctx = null;
    let pub = null;
    try {
      for (const [label, published, o, words] of variants) {
        if (!ctx || pub !== published) {
          if (ctx) await ctx.A.context.close().catch(() => {});
          ctx = await portal(S, published ? cfg(['representation']) : undefined, { allow: [base] });
          pub = published;
          ctx.stub = await F.stubServer(ctx.A.context, base, {});
          await ctx.p.evaluate((base) => {
            const s = window.CVPortal.integrations.ensure(window.CVPortal.state.ws).server;
            s.url = base;
            s.token = 'stand-in';
            window.CVPortal.app.save(true);
          }, base);
        }
        const { p, off } = ctx;
        const x = await seed(p, off.offeringId, Object.assign({ years: 2, rules: { repFiveYear: true } }, o));
        const sid = `ivt_forged${Math.random().toString(36).slice(2, 10)}`;
        const it = await p.evaluate(
          ({ id, oid, sid }) => {
            const NS = window.CVPortal;
            const ws = NS.state.ws;
            const inv = ws.investors.find((y) => y.id === id);
            const r = NS.invitations.create(ws, { name: inv.contact, email: inv.email, type: NS.investorKindOf(inv), account: inv.title, offeringId: oid, cents: 0, cls: '', note: '' });
            Object.assign(r.invitation, { serverId: sid, status: 'sent', sentAt: new Date().toISOString() });
            NS.app.save(true);
            return { id: r.invitation.id, existing: !!r.invitation.existing, investorId: r.invitation.investorId };
          },
          { id: x.id, oid: off.offeringId, sid }
        );
        const now = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
        const reqId = `req-${sid.slice(-8)}`;
        const submission = {
          investor: { id: x.id, contact: x.contact, title: x.title, email: x.email, verify: { accreditation: { status: 'verified', onFile: true } }, esignConsent: { at: now, scope: 'Electronic records and signatures (ESIGN Act, UETA)' } },
          request: { id: reqId, type: 'subscription', offeringId: off.offeringId, cents: 10000000, submitted: now.slice(0, 10), status: 'pending', signedBy: x.contact, rep: { basis: 'five-year', offeringId: off.offeringId, words: words || [S1], name: x.contact, at: now } },
          envelope: null,
          taxEnvelope: null,
          files: [],
          docs: [],
          audit: [],
          notifications: []
        };
        const row = { id: sid, status: 'completed', hasSubmission: true, completedAt: now, workspace: 'kestrel-bay' };
        ctx.stub.set('GET /v1/invitations', () => ({ body: { invitations: [row] } }));
        ctx.stub.set(`GET /v1/invitations/${sid}/submission`, () => ({ body: submission }));
        ctx.stub.set(`DELETE /v1/invitations/${sid}/submission`, () => ({ body: { deleted: true } }));
        await Lib.importFromConsole(p, it.id);
        const got = await p.evaluate(
          ({ id, reqId }) => {
            const NS = window.CVPortal;
            const ws = NS.state.ws;
            const r = (ws.requests || []).find((y) => y.id === reqId);
            NS.invitations.sweep(ws);
            return { r: r ? JSON.parse(JSON.stringify(r)) : null, audit: (ws.audit || []).filter((e) => e.record === reqId).map((e) => e.action), status: r ? r.status : '', inv: JSON.stringify(ws.investors.find((y) => y.id === id).verify.accreditation) };
          },
          { id: x.id, reqId }
        );
        const g = got.r ? await gateOf(p, x, reqId) : '(no request)';
        if (label.indexOf('control') === 0) {
          check(`${label}: imported with the representation, recorded, allowed`, it.existing && !!got.r && !!got.r.rep && !got.r.repProblem && got.audit.indexOf('Written representation recorded') >= 0 && g === '', { it, got, g });
        } else {
          check(`${label}: imported pending with the "needs your review" problem, not accepted automatically, refused by the gate`, !!got.r && got.status === 'pending' && /^needs your review/.test(got.r.repProblem || '') && got.audit.indexOf('Written representation needs your review') >= 0 && g.length > 0, { got, g });
        }
        check(`${label}: the earlier verification on the record is unchanged`, got.inv === x.acc, { before: x.acc, after: got.inv });
      }
      await Lib.consoleRoute(ctx.p, 'console-requests', 'table.cs-tbl');
      const text = await ctx.p.locator('table.cs-tbl').innerText().catch(() => '');
      check('the sponsor sees the refused representation as needing review', /Not accepted: needs your review/.test(text), text.slice(0, 600));
      F.leakFree(check, 'the requests page', text + (await F.noRawError(check, ctx.p, 'the console', ctx.A.errors)));
    } finally {
      if (ctx) await ctx.A.context.close().catch(() => {});
    }
  },

  async preview({ check, S }) {
    for (const view of ['desktop', 'phone']) {
      const tap = view === 'phone';
      for (const published of [true, false]) {
        const { A, fr } = await F.framed(S, view, published ? { init: cfg(['representation', 'minimum']) } : {});
        const seen = [];
        const label = `${view}, ${published ? 'published' : 'nothing published'}`;
        try {
          await F.proveRefused(check, A, fr);
          await fr.waitForSelector('[data-action=diy-sample][data-id=kestrel-bay]', { timeout: 30000 });
          await fr.click('[data-action=diy-sample][data-id=kestrel-bay] >> nth=0');
          await fr.waitForFunction(() => window.CVPortal && window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === 'kestrel-bay', null, { timeout: 30000 });
          const oid = await fr.evaluate(() => {
            const ws = window.CVPortal.state.ws;
            return (ws.offerings.find((y) => y.status === 'Raising') || ws.offerings[0]).id;
          });
          const x = await seed(fr, oid, Object.assign({ years: 2 }, published ? { rules: { repFiveYear: true } } : {}));
          await openFlow(fr, x);
          await stepTo(fr, /Accredit/);
          const st = await stepState(fr);
          if (published) {
            check(`${label}: "Confirm in writing" is offered`, st.rep && st.confirm.join() === 'Confirm in writing', Object.assign({}, st, { text: undefined }));
            const fit = await fr.evaluate(() => {
              const el = document.getElementById('iv-rep');
              if (!el) return null;
              const r = el.getBoundingClientRect();
              const kids = Array.from(el.querySelectorAll('*')).filter((k) => k.offsetWidth).map((k) => k.getBoundingClientRect());
              return { width: innerWidth, left: Math.round(Math.min(r.left, ...kids.map((k) => k.left))), right: Math.round(Math.max(r.right, ...kids.map((k) => k.right))), page: document.documentElement.scrollWidth };
            });
            check(`${label}: the block fits the width`, !!fit && fit.left >= 0 && fit.right <= fit.width && fit.page <= fit.width + 1, fit);
            if (tap) await fr.tap('#ob-repName');
            await fr.fill('#ob-repName', x.contact);
            check(`${label}: the name can be typed`, (await fr.inputValue('#ob-repName')) === x.contact);
            const back = await fr.evaluate(() => {
              const b = Array.from(document.querySelectorAll('[data-action="ivf-back"], [data-action="ivf-leave"]')).find((y) => y.offsetWidth);
              if (!b) return null;
              b.scrollIntoView({ block: 'center' });
              const r = b.getBoundingClientRect();
              return { text: b.textContent.trim(), ok: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, r: [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom), innerWidth, innerHeight] };
            });
            check(`${label}: Back is on screen`, !!back && back.text === 'Back' && back.ok, back);
            await A.page.screenshot({ path: path.join(SHOTS, `preview-${view}.png`) });
          } else {
            check(`${label}: no trace of the methods on the step`, !st.rep && st.text.indexOf('Confirm in writing') < 0 && st.start >= 1, { rep: st.rep, start: st.start });
            const ids = await ruleIds(fr);
            check(`${label}: the Approval rules panel holds exactly the base's controls`, JSON.stringify(ids) === JSON.stringify(BASE_RULES), ids);
            const keys = await fr.evaluate(() => ['repFiveYear', 'highMinimum'].filter((k) => JSON.stringify(window.CVPortal.state.ws).indexOf(k) >= 0));
            check(`${label}: the workspace holds no rule key of the methods`, keys.length === 0, keys);
          }
          seen.push(st.text, await F.noRawError(check, fr, label));
          check(`${label}: nothing outside the page was asked for`, A.net.external.length === 0 && A.net.allowed.length === 0, A.net);
          F.leakFree(check, label, seen.join('\n'));
        } finally {
          await A.context.close().catch(() => {});
        }
      }
    }
  }
};

Lib.runParts(parts, { name: 'FREE METHODS', unit: 'parts', flag: '--only', browser: true });
