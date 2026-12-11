// gate: browser
// last "SAME SCREENS: PASS (parts run: 11)"
// Plan 18-01 (UI-10, D-02): every screen and dialog of 18-UI-SPEC §11 recorded on the base tree and on this tree, under the
// same frozen clock and seeded random numbers, and compared (screens18.compare): the words, the actions (links, buttons,
// fields and what they hold), the headings and the charts must be the same, apart from the C1..C7 changes, the D-05 merge
// (M) and the §7.11 chart rule (CH), each an exact transform in screens18.js. The base is P18_BASE (the gate's base tree),
// else `git archive P18_BASE_COMMIT`; with neither the check FAILs.
//   selftest          stand-in trees with one fault each must FAIL naming the screen; stand-ins applying a rule correctly
//                     must PASS (built from P18_SELFTEST_COMMIT, default this plan's start commit, so they stay true while
//                     later plans change this tree); each stand-in runs only the screens its change touches
//   console-desktop   diy.html, Kestrel Bay as admin: every console menu page in menu order (read from the page), one
//                     offering, the first envelope when the sample has one, the intake upload step; then role team:
//                     Overview and Offerings (1280x800)
//   console-phone     the same on the iPhone 13 profile
//   managed-desktop   index.html as Carrow & Vale staff: every menu page; then the sponsor staff role: Overview, Offerings
//   managed-phone     the same on the phone
//   investor-desktop  diy.html and index.html as the sample investor: every tab, one investment, portfolio, preferences,
//                     subscribe-<id> for an open offering, sign-in; on diy.html also taxdoc-<token> (no server: its
//                     message page) and co-<token> (the sample investor given a co-investor sign-in link) (18-07), and
//                     unsubscribe-<token> with no server (its message page) and as the email's link opens it (18-09)
//   investor-phone    the same on the phone, with the menu opened
//   flows-desktop     diy-start; join-<id> for an open offering; the field editor on the sample agreement; the report builder
//                     with a starter template; a new invitation walked step by step (each step recorded before it is
//                     filled, filled the same way on both trees), the W-9 signing view, the agreement signing view and
//                     the done page; the activation page; the bank update page; the e-sign sender list and the envelope;
//                     the investor's own portal signing view (sign-<id>) for a later agreement from the firm (18-04)
//   flows-phone       the same on the phone
//   dialogs-desktop   every DIALOGS row (screens18.js) on every edition it names: set up, opened, recorded, closed by its
//                     X; the table is compared with `grep -o "U.dialog(" assets/js/*.js` at run time
//   dialogs-phone     the same on the phone
// Plan 19-28: P19_LAYOUT=<key> opens this tree's self-serve investor walks (diy.html) with tenant.theme.layout = key (the
// base tree is opened as it is); key must be one of this tree's NS.brand.LAYOUTS (assets/js/brand.js read in a vm), else
// the run stops with "P19_LAYOUT must be one of ...". Unset, the walks are unchanged.
// Every part also checks, on each screen of this tree, no vendor, model or library name and no forbidden word that the
// base tree's screen does not have, and no request outside the page's origin.
//   P18_BASE=<dir> | P18_BASE_COMMIT=<commit> NODE_PATH=$(npm root -g) node same-screens.js [--only selftest,...]
//   (P18_DIALOGS_ONLY=<file#nth,...> runs some DIALOGS rows only, for debugging; such a run always fails)
// The last line is "SAME SCREENS: PASS (parts run: N)" or "SAME SCREENS: FAIL (parts run: N) - <failed parts>".
const fs = require('fs');
const os = require('os');
const path = require('path');
const X = require('./lib18.js');
const S18 = X.S18;
const L = X.L;
const T = X.T;

const DAY = '2026-11-27';
const SELFTEST_COMMIT = process.env.P18_SELFTEST_COMMIT || 'd36521bc4a0a9bf259dc67324c8802985d78bd5c';
// plan 19-02's stand-ins are built from its own start commit (the P19 rules read the phase 19 markup injected into today's Home)
const SELFTEST_COMMIT_19 = process.env.P19_SELFTEST_COMMIT || 'a47c2ba34e6ba5cb818e589281041cfaf483ec65';
// plan 19-28: the layout this tree's self-serve investor walks open under (P19_LAYOUT), checked against this tree's LAYOUTS
const P19_LAYOUT = process.env.P19_LAYOUT || '';
if (P19_LAYOUT) {
  const lays = S18.layouts19();
  const keys = lays ? Object.keys(lays) : [];
  if (keys.indexOf(P19_LAYOUT) < 0) {
    console.log(`P19_LAYOUT must be one of ${keys.length ? keys.join(', ') : "this tree's NS.brand.LAYOUTS keys (assets/js/brand.js has no LAYOUTS)"}, not ${P19_LAYOUT}`);
    process.exit(1);
  }
}
/** Runs in the page before its own scripts: every seeded workspace's tenant.theme.layout = key (lib19.look's mechanism). */
function layoutScript(key) {
  const NS = (window.CVPortal = window.CVPortal || {});
  let fn;
  Object.defineProperty(NS, 'seedWorkspace', {
    configurable: true,
    enumerable: true,
    get: () => fn,
    set: (orig) => {
      fn = function () {
        const ws = orig.apply(this, arguments);
        if (ws && ws.tenant) {
          const th = ws.tenant.theme;
          ws.tenant.theme = th && typeof th === 'object' && !Array.isArray(th) ? th : {};
          ws.tenant.theme.layout = key;
        }
        return ws;
      };
    }
  });
}
const made = [];
process.on('exit', () => made.forEach((t) => X.removeTree(t)));
let p4 = null;
/** Phase 4's helpers (the agreement PDF and its fields), as P6 lib.js loads them. */
function P4() {
  if (!p4) {
    if (!process.env.SIGN_OUT) process.env.SIGN_OUT = path.join(L.OUT, 'p4');
    p4 = require(path.join(X.ROOT, '.planning/phases/04-signing-inside-onboarding/checks/lib.js'));
  }
  return p4;
}

/* ---------- trees ---------- */
let baseP = null;
/** The base tree and a server on it, once per process. */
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

/* ---------- steps of a walk ---------- */
const route = async (W, h, wait) => {
  await W.fr.evaluate((h) => (location.hash = h), h);
  await W.fr.waitForTimeout(wait || 500);
};
async function press(W, sel, o) {
  const l = typeof sel === 'string' ? W.fr.locator(sel).first() : sel;
  try {
    if (!(await l.count())) return false;
    await l.scrollIntoViewIfNeeded({ timeout: 5000 });
    if (W.size === 'phone') await l.tap({ timeout: (o && o.timeout) || 8000 });
    else await l.click({ timeout: (o && o.timeout) || 8000 });
    await W.fr.waitForTimeout((o && o.wait) || 400);
    return true;
  } catch (e) {
    return false;
  }
}
/** Record the screen as it stands under `key` (a failure to read it is kept as the screen's error). */
async function rec(W, key, o) {
  if (W.records[key]) {
    let n = 2;
    while (W.records[`${key} (${n})`]) n++;
    key = `${key} (${n})`;
  }
  try {
    // a page still drawing (reports' preview, a reading in progress) is read once it has settled
    await W.fr.waitForFunction(() => !document.querySelector('#view .rb-wait, #view [aria-busy="true"]'), null, { timeout: 15000 }).catch(() => {});
    const r = await X.record(W.fr, Object.assign({ key, size: W.size }, o || {}));
    if (!r.dialog && !r.meta.console && r.meta.edition === 'diy' && S18.P19_PAGES.indexOf(r.meta.page) >= 0) {
      r.p19 = await readP19(W);
      // plan 19-28 (P19-LAYOUT): the layout the page is drawn under (body class lay-<key>), when it carries one
      if (r.p19.layout) r.meta.layout = r.p19.layout;
    }
    W.records[key] = r;
  } catch (e) {
    W.errors[key] = String(e && e.message ? e.message : e).split('\n')[0].slice(0, 200);
  }
}
/**
 * Plan 19-02: what the P19 rules (screens18.js) read on a self-serve investor screen, kept beside the record as r.p19 (the
 * comparison of lines, actions, heads and charts is unchanged). Each top-level [data-area] and [data-block] section of #view
 * (19-05 markup contract) is read as its own record (lib18.readScreen with that section as root, normalized the same way);
 * then tenant.theme.phoneNav, the last link of the nav holding the investor's tabs (stripEnd), the published custom pages,
 * on a screen with blocks the sponsor-entered strings (every string of the tenant JSON, and the names, picture captions,
 * terms and summaries of ws.offerings), and on #sign-in the alt of every visible picture outside the frame.
 */
async function readP19(W) {
  // fix-gate19a: moved to lib18.readP19 unchanged, so PHONE LAYOUT reads the same (phone-layout.js)
  return X.readP19(W.fr);
}
const miss = (W, key, why) => (W.errors[key] = why);
const ev = (W, fn, arg) => W.fr.evaluate(fn, arg === undefined ? null : arg);
/** The pages of the console's own menu, in its order (phone-layout.js menu()). */
const menu = (W) => ev(W, () => Array.from(document.querySelectorAll('.cs-nav nav a[href^="#console"]')).map((a) => a.getAttribute('href').slice(1)).filter((h, i, a) => a.indexOf(h) === i));

/** Open `page` on `tree` at `size` with the frozen clock, run walk(W), and resolve to { records, errors, outside }. */
async function onTree(S, tree, size, page, walk) {
  const { A, fr } = await X.framedAt(S, size, { root: tree.dir, origin: tree.origin, page, freeze: DAY });
  const W = { S, A, fr, size, page, tree, records: {}, errors: {}, ctx: {} };
  try {
    await walk(W);
  } catch (e) {
    W.errors['(walk)'] = String(e && e.message ? e.message : e).split('\n')[0].slice(0, 300);
  } finally {
    W.outside = A.p10.outside.concat(A.net.external);
    W.pageErrors = A.errors.slice();
    await A.context.close().catch(() => {});
  }
  return W;
}

/**
 * The same walk on the base tree and on this tree, every screen compared. walks: [{ page, walk }] (each its own fresh page).
 * Prints one PASS or FAIL line per screen; this tree's screens are also checked for new vendor names and outside requests.
 */
async function sameWalk(check, S, part, size, walks, o) {
  o = o || {};
  const B = o.base || (await base());
  const P = o.plan || here(S);
  const got = { base: { records: {}, errors: {}, outside: [], pageErrors: [] }, plan: { records: {}, errors: {}, outside: [], pageErrors: [] } };
  for (const w of walks) {
    for (const [side, tree] of [['base', B], ['plan', P]]) {
      const W = await onTree(S, tree, size, w.page || 'diy.html', w.walk);
      Object.assign(got[side].records, W.records);
      Object.assign(got[side].errors, W.errors);
      got[side].outside.push(...W.outside);
      got[side].pageErrors.push(...W.pageErrors);
    }
  }
  if (o.pre) o.pre(got);
  return judge(o.quiet ? null : check, part, got, o);
}
const vendorNotes = {};
/** Compare the records of the two sides; resolves to the list of { key, res, line }. */
function judge(check, part, got, o) {
  o = o || {};
  S18.joinStudio(got.base.records, got.plan.records);
  const keys = Object.keys(got.base.records).concat(Object.keys(got.plan.records).filter((k) => !got.base.records[k]));
  const errKeys = Object.keys(got.base.errors).concat(Object.keys(got.plan.errors)).filter((k, i, a) => a.indexOf(k) === i);
  const out = [];
  const say = (ok, text) => check && check(text, ok);
  for (const k of errKeys) {
    const t = X.mask(`${k}: not recorded (base tree: ${got.base.errors[k] || 'recorded'}; this tree: ${got.plan.errors[k] || 'recorded'})`);
    out.push({ key: k, res: { ok: false }, line: `FAIL ${part} ${t}` });
    say(false, t);
  }
  for (const k of keys) {
    if (errKeys.indexOf(k) >= 0) continue;
    const b = got.base.records[k];
    const p = got.plan.records[k];
    if (!b || !p) {
      const t = `${k}: recorded on ${b ? 'the base tree' : 'this tree'} only`;
      out.push({ key: k, res: { ok: false }, line: `FAIL ${part} ${t}` });
      say(false, t);
      continue;
    }
    const res = S18.compare(b, p, { ctx: { baseByKey: got.base.records }, rules: o.rules });
    const line = S18.line(part, k, res);
    out.push({ key: k, res, line });
    say(res.ok, line.replace(/^(PASS|FAIL) \S+ /, ''));
    if (!o.noVendorCheck && check) {
      const nb = X.noVendor(b.frame.lines.concat(b.content.lines).join('\n')).hits;
      const np = X.noVendor(p.frame.lines.concat(p.content.lines).join('\n')).hits;
      const fresh = np.filter((x) => nb.indexOf(x) < 0);
      if (fresh.length) say(false, X.mask(`${k}: a vendor, model or library name or the forbidden word this tree adds: ${JSON.stringify(fresh.slice(0, 4))}`));
      else if (np.length) vendorNotes[np.join('|')] = X.mask(`NOTE ${part} vendor or product words the base tree shows too, on ${k} and others (white label is SCREEN EDGES' check; nothing new here): ${JSON.stringify(np.slice(0, 3))}`);
    }
  }
  if (check && !o.noVendorCheck) {
    Object.values(vendorNotes).forEach((n) => console.log(n));
    Object.keys(vendorNotes).forEach((k) => delete vendorNotes[k]);
    // a request the base tree makes too is the product's own (the signature faces' font sheet, answered empty by the check
    // browser); one this tree adds fails
    const nurl = (u) => String(u).replace(S18.ORIGIN_RE, 'http://origin.example');
    const baseOut = got.base.outside.map(nurl);
    const newOut = got.plan.outside.map(nurl).filter((u) => baseOut.indexOf(u) < 0);
    const oldOut = got.plan.outside.map(nurl).filter((u, i, a) => baseOut.indexOf(u) >= 0 && a.indexOf(u) === i);
    if (oldOut.length) console.log(`NOTE ${part} requests outside the page's origin that the base tree makes too (the product's own; the check browser answers or refuses them): ${JSON.stringify(oldOut.slice(0, 3))}`);
    check(`no request outside the page's origin on this tree that the base tree does not make (${keys.length} screens)`, newOut.length === 0, newOut.slice(0, 6));
    const nerr = (e) => String(e).replace(S18.ORIGIN_RE, 'http://origin.example').replace(S18.ID_RE, '<id>');
    const baseErr = got.base.pageErrors.map(nerr);
    const fresh = got.plan.pageErrors.map(nerr).filter((e) => baseErr.indexOf(e) < 0);
    check('no script error on this tree that the base tree does not have', fresh.length === 0, fresh.slice(0, 4));
    check(`screens recorded on both trees: ${keys.length}`, keys.length > 0 && (o.min === undefined || keys.length >= o.min), { min: o.min, keys: keys.length });
  }
  return out;
}

/* ---------- state helpers (the phase 6 and phase 10 helpers' steps; nothing sent, deleted or saved by a click) ---------- */
/** setupPortal's state (P6 lib.js) without its reload: a raising offering whose subscription agreement is stored with phase 4's fields. */
async function agreementState(W, exemption) {
  const offName = await ev(W, () => {
    const ws = window.CVPortal.state.ws;
    return (ws.offerings.find((x) => x.status === 'Raising') || ws.offerings[0]).name;
  });
  const b64 = await P4().agreementPdf(W.A.context, offName);
  const r = await W.fr.evaluate(
    async ({ b64, fields, exemption }) => {
      const NS = window.CVPortal;
      const ws = NS.state.ws;
      let o = ws.offerings.find((x) => x.status === 'Raising');
      if (!o) {
        o = ws.offerings[0];
        o.status = 'Raising';
      }
      o.structure = Object.assign({}, o.structure, { exemption });
      o.minimum = 50000;
      NS.integrations.ensure(ws).configured = true;
      const docId = 'doc-ppm-test';
      await NS.ops.files.put(docId, new Blob(['%PDF-1.4 test memorandum'], { type: 'application/pdf' }));
      ws.docs = ws.docs || [];
      if (!ws.docs.some((d) => d.id === docId)) ws.docs.push({ id: docId, title: 'Private placement memorandum', fileName: 'PPM.pdf', type: 'application/pdf', size: 24, sha256: '', cat: 'Legal', offeringId: o.id, audience: 'fund', investors: [], date: NS.dates.today(), taxYear: '', publishedAt: new Date().toISOString(), publishedBy: 'test', offeringDoc: true, hidden: false });
      const bin = atob(b64);
      const u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      await NS.ops.files.put('tpl-doc-test', new Blob([u8], { type: 'application/pdf' }));
      ws.esignTemplates = (ws.esignTemplates || []).filter((t) => t.offeringId !== o.id);
      const size = { w: 612, h: 792 };
      ws.esignTemplates.push({ id: 'tpl-sub-test', title: 'Subscription Agreement', fileName: 'Subscription_Agreement.pdf', docId: 'tpl-doc-test', pages: 3, pageSizes: [size, size, size], sha256: NS.audit.sha256(u8), roles: ['Investor', 'Sponsor'], message: 'Please sign your subscription agreement.', subscription: true, offeringId: o.id, createdAt: new Date().toISOString(), fields });
      NS.app.save(true);
      NS.app.render();
      return { offeringId: o.id, offeringName: o.name };
    },
    { b64, fields: P4().TEMPLATE_FIELDS, exemption: exemption || 'Rule 506(b)' }
  );
  await W.fr.waitForTimeout(300);
  return r;
}
/** The ids the walks and dialogs use, read from the sample. */
const sampleIds = (W) =>
  ev(W, () => {
    const w = window.CVPortal.state.ws;
    const done = w.investors.filter((i) => i.onboarding && i.onboarding.status === 'complete' && i.type === 'individual' && i.email && !i.coInvestor);
    const invited = w.investors.find((i) => i.onboarding && i.onboarding.status === 'invited' && !(w.invitations || []).some((x) => x.investorId === i.id));
    const notDone = w.investors.find((i) => i.onboarding && i.onboarding.status !== 'complete');
    const raising = w.offerings.find((o) => o.status === 'Raising');
    const plain = w.offerings.find((o) => o.status !== 'Raising' && !(w.esignTemplates || []).some((t) => t.offeringId === o.id));
    return { inv: done[0] ? done[0].id : '', invited: invited ? invited.id : '', notDone: notDone ? notDone.id : '', raising: raising ? raising.id : '', plain: plain ? plain.id : '', firstOffering: w.offerings[0].id };
  });
/** An invited investor walked to the tax step, the step submitted: the W-9 signing view on screen. */
async function toW9(W, who, onStep) {
  await route(W, 'invite-' + who.token, 700);
  const w = await L.walk(W.fr, { name: who.name, acc: 'yes', basis: 0, until: /Tax certification/, onStep });
  if (!w.reached) throw new Error(`the invitation did not reach the tax step: ${w.seen.join(' > ')}`);
  if (onStep) await onStep('Tax certification');
  await L.submit(W.fr);
  await W.fr.waitForSelector('.ivf-tax-sign', { timeout: 60000 });
  await W.fr.waitForTimeout(600);
}
/** The W-9's consent screen continued: the form's page on screen. Resolves to its signature field's id ('' when none). */
async function w9Consent(W, investorId) {
  if (await W.fr.locator('#es-consent-box').count()) {
    await W.fr.check('#es-consent-box');
    await press(W, '[data-action="es-consent"]');
  }
  await W.fr.waitForSelector('.ivf-tax-sign .es-doc-sign .es-page img', { timeout: 60000 });
  await W.fr.waitForTimeout(500);
  return ev(
    W,
    (id) => {
      const ws = window.CVPortal.state.ws;
      const i = ws.investors.find((x) => x.id === id);
      const env = (ws.envelopes || []).find((e) => e.id === ((i.onboarding || {}).flow || {}).taxEnvelopeId);
      const f = env && env.fields.find((x) => x.type === 'signature');
      return f ? f.id : '';
    },
    investorId
  );
}
/** From the W-9's page: finished as it stands (nothing on it is required, D-30), then on to the agreement, finished. */
async function finishOnboarding(W, who, onStep) {
  await L.finishTaxForm(W.fr);
  const w = await L.walk(W.fr, { name: who.name, acc: 'yes', basis: 0, onStep });
  if (!w.reached) throw new Error(`the invitation did not reach the agreement: ${w.seen.join(' > ')}`);
  await W.fr.waitForTimeout(500);
}
const newInvitation = (W, o) => L.createInvitation(W.fr, o);
/** lib10 sample() from any page: a standalone page (an invitation, a sign-up link) has no demo bar, so the console is opened first. */
async function asRole(W, role, investor) {
  if (!(await W.fr.locator('#demo-role').count())) await route(W, 'console', 700);
  return T.sample(W.fr, investor ? { role, investor } : { role });
}

/* ---------- the walks ---------- */
/** Every console menu page as `role`, the menu read from the page. */
async function consolePages(W, role) {
  const pages = await menu(W);
  if (!pages.length) miss(W, `${role} console menu`, 'the console menu lists no page');
  for (const h of pages) {
    await route(W, h);
    if (h === 'console-brand' && W.page === 'diy.html') await studioRec(W, `${role} ${h}`);
    else await rec(W, `${role} ${h}`);
  }
  return pages;
}
/**
 * Plan 19-02 (P19-STUDIO): Portal and brand on diy.html. When the page shows the Brand Studio's four section tabs (19-11,
 * 19-UI-SPEC §8: [data-action="studio-tab"] named Brand assets, Theme, Pages, Preview), each section is opened by its tab
 * and recorded as `<key> › <section>`; judge() joins them into one record for P19-STUDIO. Otherwise recorded as today.
 */
async function studioRec(W, key) {
  const tabs = await ev(W, (names) => Array.from(document.querySelectorAll('#view [data-action="studio-tab"]')).map((b) => b.textContent.replace(/\s+/g, ' ').trim()).map((t) => names.find((n) => t === n || t.indexOf(n + ' ') === 0) || ''), S18.STUDIO_SECTIONS);
  if (tabs.length !== 4 || S18.STUDIO_SECTIONS.some((n) => tabs.indexOf(n) < 0)) return rec(W, key);
  for (const n of S18.STUDIO_SECTIONS) {
    await press(W, W.fr.locator('#view [data-action="studio-tab"]').nth(tabs.indexOf(n)));
    await rec(W, `${key} › ${n}`);
  }
  // 19-11 (orchestrator ruling 2026-12-08): the Header color line is read through lookOf; P19-STUDIO's legacy-nav mapping
  // reads the stored header colour, theme.nav, the direction and lookOf's colour from the page
  const first = W.records[`${key} › ${S18.STUDIO_SECTIONS[0]}`];
  // plan 19-28 (P19-STUDIO): the layout the studio is set to (brand.js layoutOf once 19-26 lands, else the stored key)
  if (first) {
    const lay = await ev(W, () => {
      const NS = window.CVPortal;
      const t = NS.state.ws.tenant;
      if (NS.brand && typeof NS.brand.layoutOf === 'function') return NS.brand.layoutOf(t).layout || '';
      return t.theme && typeof t.theme.layout === 'string' ? t.theme.layout : '';
    });
    if (lay) first.meta.layout = lay;
  }
  // plan 19-30 (P19-STUDIO): the offerings' names, sponsor data that Brand assets › Investment photos shows, one row each
  if (first) first.p19offers = await ev(W, () => ((window.CVPortal.state.ws || {}).offerings || []).map((o) => String(o.name || '').replace(/\s+/g, ' ').trim()).filter(Boolean));
  if (first)
    first.p19nav = await ev(W, () => {
      const t = window.CVPortal.state.ws.tenant;
      const look = window.CVPortal.brand.lookOf(t);
      return { legacy: t.nav === undefined ? null : t.nav, themeNav: t.theme && t.theme.nav !== undefined ? t.theme.nav : null, direction: look.direction, look: look.nav };
    });
}
const CONSOLE = {
  page: 'diy.html',
  walk: async (W) => {
    await T.sample(W.fr, { role: 'admin' });
    const pages = await consolePages(W, 'admin');
    const ids = await sampleIds(W);
    await route(W, `console-offering-${ids.firstOffering}`);
    await rec(W, 'admin one offering');
    const env = await ev(W, () => ((window.CVPortal.state.ws.envelopes || [])[0] || {}).id || '');
    if (env) {
      await route(W, `console-envelope-${env}`);
      await rec(W, 'admin the first envelope');
    }
    if (pages.indexOf('console-intake') < 0) {
      await route(W, 'console-intake');
      await rec(W, 'admin console-intake');
    }
    await T.sample(W.fr, { role: 'team' });
    await route(W, 'console');
    await rec(W, 'team console');
    await route(W, 'console-offerings');
    await rec(W, 'team console-offerings');
  }
};
const MANAGED = {
  page: 'index.html',
  walk: async (W) => {
    await T.sample(W.fr, { role: 'staff' });
    const pages = await consolePages(W, 'staff');
    // plan 18-08 (C4): Offering intake left the menu; its route is recorded as the self-serve walk records it
    if (pages.indexOf('console-intake') < 0) {
      await route(W, 'console-intake');
      await rec(W, 'staff console-intake');
    }
    await T.sample(W.fr, { role: 'sponsor' });
    await route(W, 'console');
    await rec(W, 'sponsor console');
    await route(W, 'console-offerings');
    await rec(W, 'sponsor console-offerings');
  }
};
function investorWalk(page) {
  const ed = page === 'index.html' ? 'managed' : 'diy';
  return {
    page,
    walk: async (W) => {
      // plan 19-28: P19_LAYOUT opens this tree's self-serve walk under the layout (the base tree as it is)
      if (P19_LAYOUT && page === 'diy.html' && W.tree.name === 'this tree') {
        await W.A.context.addInitScript(`(${layoutScript.toString()})(${JSON.stringify(P19_LAYOUT)});`);
        W.fr = await W.A.reload();
      }
      await T.sample(W.fr, { role: 'investor' });
      await route(W, 'overview');
      const tabs = await ev(W, () => Array.from(document.querySelectorAll('.pt-nav a[href^="#"]')).map((a) => a.getAttribute('href').slice(1)).filter((h, i, a) => h && !/^(sign-in|sign-out)$/.test(h) && a.indexOf(h) === i));
      if (tabs.length < 5) miss(W, `${ed} investor tabs`, `the investor menu lists ${tabs.length} tabs: ${tabs.join(', ')}`);
      for (const h of tabs) {
        await route(W, h);
        await rec(W, `${ed} investor ${h}`);
      }
      await route(W, 'investments');
      const one = await ev(W, () => (document.querySelector('#main a[href^="#investment-"]') || { getAttribute: () => '' }).getAttribute('href').slice(1));
      if (one) {
        await route(W, one);
        await rec(W, `${ed} investor one investment`);
      } else miss(W, `${ed} investor one investment`, 'no investment link on Investments');
      for (const h of ['portfolio', 'preferences']) {
        if (tabs.indexOf(h) >= 0) continue;
        const has = await ev(W, (h) => !!window.CVPortal.views[h], h);
        if (!has) continue;
        await route(W, h);
        await rec(W, `${ed} investor ${h}`);
      }
      if (W.size === 'phone') {
        await route(W, 'overview');
        if (await press(W, '[data-action="nav-toggle"]')) await rec(W, `${ed} investor menu open`);
        // plan 19-02 (P19-OQ4): a phone tab strip (lookOf's phoneNav 'strip') has no Menu; its links are on screen, so the
        // screen is recorded as it stands and compared with the base tree's open menu
        else if (await ev(W, () => { const NS = window.CVPortal; const t = NS.state.ws.tenant; return !!(NS.brand && NS.brand.lookOf && NS.brand.lookOf(t).phoneNav === 'strip'); })) await rec(W, `${ed} investor menu open`);
        else miss(W, `${ed} investor menu open`, 'the Menu button could not be pressed');
        await press(W, '[data-action="nav-toggle"]');
      }
      // an offering open for subscription (the sample has none: the first offering is set to raising, on both trees)
      const oid = await T.ws(W.fr, (w) => {
        const o = w.offerings.find((x) => x.status === 'Raising') || w.offerings[0];
        o.status = 'Raising';
        return o.id;
      });
      await route(W, `subscribe-${oid}`);
      await rec(W, `${ed} investor subscribe`);
      await route(W, 'sign-in');
      await rec(W, `${ed} sign-in`);
      // 18-07 (18-CONTEXT "After 18-01" (a)): the tax document link and the co-investor link, self-serve only. With no
      // server the tax document link shows its message page (taxlink.js loads after the page). The co-investor link: the
      // sample investor given a co-investor with a sign-in link (as the DIALOGS setup coSignIn does), then opened.
      if (ed === 'diy') {
        await route(W, 'taxdoc-p18TaxDocTokenAbc123', 2000);
        await rec(W, `${ed} taxdoc-<token>`);
        const tok = await T.ws(W.fr, (w, a, NS) => {
          const inv = w.investors.find((i) => i.id === NS.state.viewer) || w.investors[0];
          const now = new Date();
          const token = 'p18CoLinkTokenAbc123XyZ';
          inv.coInvestor = { first: 'Ravi', last: 'Shah', name: 'Ravi Shah', email: 'ravi.shah@investor.example', added: now.toISOString(), signIn: { token, link: `${location.origin}${location.pathname}?tenant=${encodeURIComponent(w.tenant.id)}#co-${token}`, createdAt: now.toISOString(), expiresAt: new Date(now.getTime() + 14 * 864e5).toISOString(), sentAt: '', openedAt: '' } };
          return token;
        });
        await route(W, `co-${tok}`, 1500);
        await rec(W, `${ed} co-<token>`);
        // 18-09 (18-CONTEXT "After 18-01" (a)): the page an unsubscribe link opens (portal.js, self-serve only). With no
        // integration server: its message page. Then as the link opens it (?server= accepted: state.remote set, here to
        // the tree's own origin, so nothing leaves the page's origin): the page with its one button, nothing pressed.
        await route(W, 'unsubscribe-p18UnsubTokenAbc123.p18Sig', 1000);
        await rec(W, `${ed} unsubscribe-<token>`);
        await ev(W, (o) => {
          window.CVPortal.state.remote = { server: o };
          window.CVPortal.app.render();
        }, W.tree.origin);
        await W.fr.waitForTimeout(1000);
        await rec(W, `${ed} unsubscribe-<token>, from the email`);
      }
    }
  };
}
function flowsWalk() {
  return {
    page: 'diy.html',
    walk: async (W) => {
      // the sponsor sign-up page, as a new visitor sees it
      await W.fr.waitForSelector('#sd-firm', { timeout: 20000 }).catch(() => {});
      await rec(W, 'diy-start');
      await T.sample(W.fr, { role: 'admin' });
      const ag = await agreementState(W, 'Rule 506(b)');
      const ids = await sampleIds(W);
      await route(W, `join-${ag.offeringId}`);
      await rec(W, 'join, an open offering');
      // the field editor on the sample agreement
      await asRole(W, 'admin');
      await route(W, `console-offering-${ag.offeringId}`);
      if (await press(W, '[data-action="es-agreement-edit"]')) {
        const opened = await W.fr.waitForSelector('.fe .es-fld', { timeout: 60000 }).then(() => true, () => false);
        await W.fr.waitForTimeout(900);
        if (opened) await rec(W, 'field editor');
        else miss(W, 'field editor', 'the editor showed no field');
      } else miss(W, 'field editor', 'no Edit fields button');
      // the report builder with a starter template open (Create keeps the new report: the one state step it needs)
      await route(W, 'console-reports');
      await W.fr.waitForSelector('[data-action=rep-tab][data-t=investor]', { timeout: 20000 }).catch(() => {});
      await press(W, '[data-action=rep-tab][data-t=investor]');
      const can = await W.fr.waitForSelector('.rb [data-action=rb-create]', { timeout: 20000 }).then(() => true, () => false);
      if (can) {
        await rec(W, 'report builder list');
        const starts = await ev(W, () => ({ type: (document.querySelector('#rb-type option[value]:not([value=""])') || {}).value || '', start: '' }));
        if (starts.type) await W.fr.selectOption('#rb-type', starts.type);
        await W.fr.waitForTimeout(200);
        const start = await ev(W, () => (Array.from(document.querySelectorAll('#rb-start option')).find((o) => o.value) || {}).value || '');
        if (start) await W.fr.selectOption('#rb-start', start);
        await W.fr.fill('#rb-name', 'Quarterly letter');
        await press(W, '[data-action=rb-create]');
        const ed = await W.fr.waitForSelector('.rb-edit', { timeout: 15000 }).then(() => true, () => false);
        await W.fr.waitForTimeout(800);
        if (ed) await rec(W, 'report builder, a starter template open');
        else miss(W, 'report builder, a starter template open', 'Create did not open the editor');
      } else miss(W, 'report builder list', 'no New report form');
      // a new invitation, step by step: each step recorded before it is filled
      const name = W.size === 'phone' ? 'Ottoline Varga-Mbeki' : 'Leopold Asante-Ferreira';
      const email = W.size === 'phone' ? 'ottoline.varga@example.com' : 'leopold.asante@example.com';
      const who = Object.assign({ name }, await newInvitation(W, { name, email, type: 'individual', offeringId: ag.offeringId }));
      const step = (hd) => rec(W, `invitation step: ${hd}`, { wait: 150 });
      await toW9(W, who, step);
      await rec(W, 'invitation: the W-9 signing view');
      await w9Consent(W, who.investorId);
      await rec(W, 'invitation: the W-9 page to sign');
      await finishOnboarding(W, who, step);
      await rec(W, 'invitation: the agreement signing view');
      await L.finishAgreement(W.fr);
      await rec(W, 'invitation: done');
      // the activation page (an investor on file who has not activated) and the bank update page
      if (ids.notDone) {
        await asRole(W, 'investor', ids.notDone);
        await W.fr.waitForTimeout(500);
        await rec(W, 'activation');
      } else miss(W, 'activation', 'the sample has no investor still to activate');
      await asRole(W, 'investor', ids.inv);
      await route(W, 'account');
      if (await press(W, '[data-action="update-bank"]', { wait: 700 })) await rec(W, 'bank update');
      else miss(W, 'bank update', 'no Update bank account button');
      // the e-sign sender list and the envelope the invitation made
      await asRole(W, 'admin');
      await route(W, 'console-esign');
      await rec(W, 'e-sign list');
      const env = await ev(W, (id) => (() => {
        const ws = window.CVPortal.state.ws;
        const i = ws.investors.find((x) => x.id === id) || { onboarding: {} };
        const tax = ((i.onboarding || {}).flow || {}).taxEnvelopeId;
        const mine = (ws.envelopes || []).filter((e) => e.id !== tax && (e.signers || []).some((s) => s.investorId === id));
        return (mine.pop() || {}).id || '';
      })(), who.investorId);
      if (env) {
        await route(W, `console-envelope-${env}`);
        await rec(W, 'e-sign envelope');
      } else miss(W, 'e-sign envelope', 'the invitation left no agreement envelope');
      // the investor's own signing view in the portal (sign-<id>; plan 18-04, 18-CONTEXT "After 18-01" (a)): a later
      // agreement from the firm for the investor the invitation made, as phase 4's signing-step.js makes it
      await asRole(W, 'investor', who.investorId);
      const env2 = await ev(W, (a) => (() => {
        const NS = window.CVPortal;
        const ws = NS.state.ws;
        const tpl = NS.esign.subscriptionTemplate(ws, a.off);
        if (!tpl) return '';
        const e = NS.esign.createFromTemplate(ws, tpl.id, { investorId: a.inv, offeringId: a.off, title: 'Subscription Agreement - additional commitment', prefill: {}, quiet: true });
        NS.app.save(true);
        return (e || {}).id || '';
      })(), { inv: who.investorId, off: ag.offeringId });
      if (env2) {
        await route(W, `sign-${env2}`);
        const drawn = await W.fr.waitForSelector('.es-doc-sign .es-page img', { timeout: 30000 }).then(() => true, () => false);
        if (drawn) await rec(W, 'investor sign-<id>');
        else miss(W, 'investor sign-<id>', 'the portal signing view drew no page');
      } else miss(W, 'investor sign-<id>', 'no envelope could be made from the subscription template');
    }
  };
}

/* ---------- the dialogs ---------- */
/** The DIALOGS table against the call sites today: { calls, rows, perFile: [{ file, calls, rows, lines }] }. */
function dialogSites() {
  const dir = path.join(X.ROOT, 'assets/js');
  const perFile = [];
  fs.readdirSync(dir)
    .filter((f) => f.endsWith('.js'))
    .sort()
    .forEach((f) => {
      const lines = fs.readFileSync(path.join(dir, f), 'utf8').split('\n');
      const at = [];
      lines.forEach((l, i) => {
        const n = l.split('U.dialog(').length - 1;
        for (let k = 0; k < n; k++) at.push(i + 1);
      });
      const rows = S18.DIALOGS.filter((r) => r.file === f).length;
      if (at.length || rows) perFile.push({ file: f, calls: at.length, rows, lines: at });
    });
  const calls = perFile.reduce((a, x) => a + x.calls, 0);
  return { calls, rows: S18.DIALOGS.length, perFile };
}
/**
 * A served row: { file, nth, what, served: { check, part, words } }. ok when the call site exists, every word (the dialog's
 * title or button text) is in the call site's file, the check file exists, its runParts table names the part, and the
 * part's function source holds every word.
 */
function servedRowCheck(r) {
  const s = r.served || {};
  const words = Array.isArray(s.words) ? s.words.filter(Boolean) : [];
  if (!words.length) return { ok: false, why: 'the row names none of the dialog\'s words' };
  const site = path.join(X.ROOT, 'assets/js', r.file);
  if (!fs.existsSync(site)) return { ok: false, why: `no file assets/js/${r.file}` };
  const siteText = fs.readFileSync(site, 'utf8');
  if (siteText.split('U.dialog(').length - 1 < r.nth) return { ok: false, why: `assets/js/${r.file} has fewer than ${r.nth} U.dialog( calls` };
  const notAtSite = words.filter((w) => siteText.indexOf(w) < 0);
  if (notAtSite.length) return { ok: false, why: `assets/js/${r.file} does not hold ${JSON.stringify(notAtSite)}` };
  const file = path.join(X.ROOT, String(s.check || ''));
  if (!s.check || !fs.existsSync(file) || !fs.statSync(file).isFile()) return { ok: false, why: `no check file ${s.check}` };
  const src = fs.readFileSync(file, 'utf8');
  const at = src.lastIndexOf('runParts(');
  if (at < 0) return { ok: false, why: `${s.check} has no runParts table` };
  const table = src.slice(at, src.indexOf('}', at) + 1);
  const key = String(s.part || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = new RegExp(`(?:^|[{,\\s])(?:'${key}'|"${key}"|${key})\\s*(?::\\s*([A-Za-z_$][\\w$]*)|(?=[,}\\s]))`).exec(table);
  // 19-14: runParts(parts, ...) with the table an object of methods: the part is a method `  async <part>(` of that object
  const tableVar = /^runParts\(\s*(?:[\w$]+\.)*?([A-Za-z_$][\w$]*)\s*,/.exec(table.replace(/^L\./, ''));
  const asMethod = !m && tableVar && new RegExp(`const\\s+${tableVar[1]}\\s*=\\s*\\{`).test(src) && new RegExp(`\\n  (?:async\\s+)?${key}\\s*\\(`).test(src);
  if (!s.part || (!m && !asMethod)) return { ok: false, why: `${s.check} defines no part ${s.part}` };
  const fn = (m && m[1]) || s.part;
  let start = src.search(new RegExp(`(?:async\\s+)?function\\s+${fn.replace(/\$/g, '\\$')}\\s*\\(`));
  let close = '\n}\n';
  if (start < 0) {
    // 19-14: a part written as a method of the parts object (`  async pictures({ check, S }) {`); its body ends at its own
    // two-space closing brace, never the whole table's
    start = src.search(new RegExp(`\\n  (?:async\\s+)?${fn.replace(/\$/g, '\\$')}\\s*\\(`));
    close = '\n  }';
  }
  if (start < 0) return { ok: false, why: `${s.check} has no function ${fn} for part ${s.part}` };
  const end = src.indexOf(close, start + 1);
  const body = src.slice(start, end < 0 ? src.length : end + close.length);
  const missing = words.filter((w) => body.indexOf(w) < 0);
  if (missing.length) return { ok: false, why: `part ${s.part} (${fn}) does not mention ${JSON.stringify(missing)}` };
  return { ok: true };
}
const fillIds = (s, c) => String(s).replace(/\{(\w+)\}/g, (m, k) => (c[k] === undefined ? m : c[k]));
const dlgOpen = (W) => ev(W, () => !!(document.getElementById('dlg') || {}).open);
async function closeByX(W) {
  if (!(await dlgOpen(W))) return 'closed';
  if (await press(W, '#dlg [data-action="close-dialog"][aria-label="Close"]')) {
    if (!(await dlgOpen(W))) return 'X';
  }
  await ev(W, () => window.CVPortal.ui.closeDialog());
  await W.fr.waitForTimeout(200);
  return 'no X';
}
/* the rows added after phase 16 and 14 (wires, returns, redemption files, the data room, message files): their state */
let memoB64 = null;
/** Phase 14's invented two-page memorandum (fixtures/room-pdf.js, the shipped writer, the same bytes every run), base64. */
async function memoPdf() {
  if (!memoB64) {
    const F = require(path.join(X.ROOT, '.planning/phases/14-portal-messaging-and-data-room/checks/fixtures/room-pdf.js'));
    const Wr = require(path.join(X.ROOT, 'assets/vendor/pdfwrite/write.js'));
    memoB64 = Buffer.from(await F.memo(Wr, { pages: 2, label: 'Fund II' })).toString('base64');
  }
  return memoB64;
}
/** A 48x32 one-colour PNG made here (the same bytes every run), base64. */
function smallPng() {
  const zlib = require('zlib');
  const crcT = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (b) => {
    let c = 0xffffffff;
    for (const x of b) c = crcT[(c ^ x) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const c = Buffer.alloc(4);
    c.writeUInt32BE(crc(td));
    return Buffer.concat([len, td, c]);
  };
  const w = 48;
  const hgt = 32;
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(hgt, 4);
  ihdr.set([8, 2, 0, 0, 0], 8);
  const raw = Buffer.concat(Array.from({ length: hgt }, () => Buffer.concat([Buffer.from([0]), Buffer.from(Array.from({ length: w }, () => [46, 92, 138]).flat())])));
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]).toString('base64');
}
// payouts-flow.js's wire payee shape (16-12) and its never-issued IBAN ('ZZ': no country has it)
const P18_IBAN = (() => {
  const body = 'CHKB9912345678904417';
  const num = (x) => x.replace(/[A-Z]/g, (ch) => String(ch.charCodeAt(0) - 55));
  const mod = (x) => x.split('').reduce((a, d) => (a * 10 + Number(d)) % 97, 0);
  return 'ZZ' + String(98 - mod(num(body + 'ZZ00'))).padStart(2, '0') + body;
})();
const wirePayee = (W, id) =>
  T.ws(
    W.fr,
    (w, a) => {
      const inv = w.investors.find((i) => i.id === a.id);
      inv.payment = { method: 'wire', bank: null, wire: { beneficiary: inv.title, address: '1 Check Street, Testville', bankName: 'Check Test Bank', country: 'Germany', bic: 'ZZBKZZ22', iban: a.iban, account: '', intermediary: null, at: '2026-11-01T15:00:00.000Z' } };
    },
    { id, iban: P18_IBAN }
  );
/** A distribution recorded today with its lines (NS.data.recordRun, the page's own step; the sample's runs keep none), once. */
async function recordedRun(W, c) {
  if (c.p18Run) return;
  await asRole(W, 'admin');
  c.p18Run = await T.ws(
    W.fr,
    (w, a, NS) => {
      if (w.runs.some((r) => r.id === a.id)) return a.id;
      const inv = w.investors.find((i) => i.id === a.inv);
      const o = w.offerings.find((x) => inv.positions.some((p) => p.offeringId === x.id && p.date <= a.today));
      return NS.data.recordRun(w, { offeringId: o.id, date: a.today, type: o.distribution.type, total: 1000000 }, { by: NS.app.actor(), today: a.today, id: a.id }).id;
    },
    { id: 'kb-p18-run', inv: 'KBC-1004', today: DAY }
  );
}
/** The ACH payees of the recorded run's lines, in line order (the Returns rows each take their own). */
const runAchPayees = (W, c) =>
  ev(
    W,
    (id) => {
      const NS = window.CVPortal;
      const w = NS.state.ws;
      const run = w.runs.find((r) => r.id === id);
      return run.lines
        .map((l) => w.investors.find((i) => i.id === l.investorId))
        .filter((i) => i && i.payment && i.payment.method !== 'wire' && i.payment.method !== 'check' && i.payment.bank && typeof i.payment.bank === 'object' && !i.payment.bank.pending)
        .map((i) => i.id);
    },
    c.p18Run
  );
/** One return or change entered as the hand form makes it (NS.achReturns.byHand) and applied as Apply does after Confirm (NS.achMatch.apply). */
const applyByHand = (W, spec) =>
  T.ws(
    W.fr,
    (w, s, NS) => {
      const run = s.runId ? w.runs.find((r) => r.id === s.runId) : null;
      const line = run ? run.lines.find((l) => l.investorId === s.inv) : null;
      const it = NS.achReturns.byHand({ code: s.code, date: s.date, investorId: s.inv, cents: line ? line.netCents : 0, runId: s.runId || null, requestId: null, corrected: s.corrected, name: (w.investors.find((i) => i.id === s.inv) || {}).title || '' });
      const p = NS.achMatch.propose(w, [it], { today: s.date })[0];
      NS.achMatch.apply(w, p, { by: NS.app.actor(), at: new Date().toISOString(), confirmed: true });
    },
    spec
  );
/** payouts-flow.js firm(): the Pellbrook sample (open-ended funds: its redemptions are payable), signed in as `role`. */
async function pellbrook(W, role) {
  const open = () => ev(W, () => !!(window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === 'pellbrook'));
  if (!(await open())) {
    await route(W, 'console', 700);
    await ev(W, () => window.CVPortal.app.setClient('pellbrook', 'console'));
    await W.fr.waitForFunction(() => !!(window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === 'pellbrook'), null, { timeout: 20000 });
  }
  await W.fr.waitForSelector('#demo-role', { state: 'attached' });
  await ev(W, (role) => {
    const el = document.getElementById('demo-role');
    el.value = role;
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }, role);
  await W.fr.waitForFunction((role) => window.CVPortal.state.role === role, role);
  await W.fr.waitForTimeout(300);
}
/** payouts-flow.js approved(): an approved redemption at the 2026-10-31 dealing date for the n-th ACH holder of pb-long-short (or the investor given). */
const approvedRedemption = (W, id, cents, pick) =>
  T.ws(
    W.fr,
    (w, a) => {
      if (w.requests.some((r) => r.id === a.id)) return w.requests.find((r) => r.id === a.id).investorId;
      const inv = a.investorId
        ? w.investors.find((i) => i.id === a.investorId)
        : w.investors.filter((i) => i.onboarding.status === 'complete' && i.payment && i.payment.method === 'ach' && i.payment.bank && i.positions.some((p) => p.offeringId === a.fund && p.date < '2025-10-01' && !p.redeemed))[a.n];
      w.requests.push({ id: a.id, type: 'redemption', offeringId: a.fund, investorId: inv.id, submitted: '2026-09-01', dealing: '2026-10-31', full: false, cents: a.cents, status: 'approved', decided: '2026-09-03', signedBy: inv.contact, signedAt: '2026-09-01T15:12:00Z' });
      return inv.id;
    },
    { id, cents, fund: 'pb-long-short', n: (pick && pick.n) || 0, investorId: (pick && pick.investorId) || '' }
  );
/** The named state steps of the DIALOGS rows (screens18.js); c holds the ids they leave for the rows' steps. */
/** fix-gate19a: a fresh row's page must exist (NS[name]); on the base tree it does not, and the row records nothing there. */
async function need19(W, name) {
  if (!(await ev(W, (n) => !!(window.CVPortal && window.CVPortal[n]), name))) throw new Error(`not on this tree (NS.${name}, new in phase 19)`);
}
const SETUP = {
  none: async () => {},
  // fix-gate19a: the fresh rows' state (screens18 DIALOGS, fresh). Each first requires the phase 19 page (so the base tree,
  // which has none, records nothing for the row). pcUnsaved: the page creator on Home with its draft store refusing one
  // change (the state the leave dialog asks about: the last change could not be saved), the store restored after the add.
  pcUnsaved: async (W) => {
    await need19(W, 'pageCreator');
    await route(W, 'console-page-home');
    await ev(W, () => {
      const d = window.CVPortal.studio.draft;
      window.__p19set = d.set;
      d.set = function () {
        d.set = window.__p19set;
        throw new Error('refused (fix-gate19a stand-in)');
      };
    });
    // the library's own add (pc-add calls NS.pageCreator.add; on a phone the library is a closed sheet)
    const added = await ev(W, () => {
      try {
        window.CVPortal.pageCreator.add('divider');
        return true;
      } catch (e) {
        return false;
      } finally {
        window.CVPortal.studio.draft.set = window.__p19set;
      }
    });
    await W.fr.waitForTimeout(300);
    if (!added) throw new Error('could not add a Divider');
  },
  // pcDraft: the page creator on Home with one block added by the library's own add (the draft of Home; nothing published)
  pcDraft: async (W) => {
    await need19(W, 'pageCreator');
    await route(W, 'console-page-home');
    const added = await ev(W, () => {
      try {
        window.CVPortal.pageCreator.add('divider');
        return true;
      } catch (e) {
        return false;
      }
    });
    await W.fr.waitForTimeout(300);
    if (!added) throw new Error('could not add a Divider');
    // on a phone, Revert sits in the library sheet that "Add a block" in the bottom bar opens (editor19.css: .pc-lib is a
    // sheet shown with .pc.lib-open); on a desktop the library is a column and the bar is not shown
    const sheet = await ev(W, () => {
      const bar = document.querySelector('#view .pc-bot');
      return !!bar && getComputedStyle(bar).display !== 'none' && bar.getClientRects().length > 0;
    });
    if (sheet && !(await press(W, '#view .pc-bot [data-action="pc-library"]'))) throw new Error('could not open the library sheet');
  },
  // studioDraft: the Studio's draft holds exactly one change (Density, Compact), any earlier draft discarded first
  studioDraft: async (W) => {
    await need19(W, 'studio');
    await ev(W, () => {
      const d = window.CVPortal.studio.draft;
      d.discard();
      d.set('theme.density', 'compact');
    });
  },
  // customPage: the draft holds one custom page, About us (as Add a page leaves it, PAGESADMIN19 custom-add)
  customPage: async (W) => {
    await need19(W, 'pagesAdmin');
    await ev(W, () => window.CVPortal.studio.draft.set('pages.custom', [{ slug: 'about-us', name: 'About us' }]));
  },
  // fix-p17-records: crmConnected, 17-05's CRM panel as a served page with a CRM connected draws it (Connected to ...,
  // Disconnect). Needs 17-05's action (the base tree has none, so it records nothing there). The page's session becomes a
  // stand-in: on, a full admin session holding the open workspace (nothing saved), and its api answers the three reads crmLoad makes (GET /v1/crm connected and ok, /v1/crm/pipelines with
  // none, /v1/crm/log empty); any other call is refused, and the page's direct reads of its server answered 404. Nothing is sent, saved or deleted. Then the Integrations page,
  // drawn again and waited on until Disconnect is drawn.
  crmConnected: async (W) => {
    if (!(await ev(W, () => !!(window.CVPortal.actions && window.CVPortal.actions['crm-disconnect'])))) throw new Error('not on this tree (the crm-disconnect action, new in 17-05)');
    await ev(W, () => {
      const NS = window.CVPortal;
      const crm = { connected: true, status: 'ok', label: 'HubSpot', account: { id: '1234567', domain: 'kestrelbay.example' }, settings: { pipelineId: '', stages: {}, on: false }, counts: { contacts: 0, deals: 0, removed: 0, failed: 0 }, lastRunAt: '' };
      const answers = { 'GET /v1/crm': crm, 'GET /v1/crm/pipelines': { pipelines: [], suggested: {} }, 'GET /v1/crm/log': { entries: [] } };
      const ws = NS.app.ws();
      NS.session = Object.assign({}, NS.session, {
        on: true,
        // the served sign-in gate (signin.js gate) lets a full session holding its workspace through: this admin, this firm
        me: () => ({ stage: 'full', idleMinutes: 60 }),
        role: () => 'admin',
        person: () => ({ id: 'p17-standin', kind: 'team', role: 'admin', name: 'Stand-in' }),
        workspaceId: () => ws.tenant.id,
        load: () => ws,
        unsaved: () => false,
        save: () => Promise.resolve(),
        lastCall: () => Date.now(),
        confirmPassword: async () => false,
        api: async (method, path) => {
          const k = `${method} ${path}`;
          if (answers[k]) return JSON.parse(JSON.stringify(answers[k]));
          const e = new Error('refused (fix-p17-records stand-in)');
          e.status = 403;
          throw e;
        }
      });
      // the page's own reads of the server for its other panels (package.js /v1/billing, the Email sending panel's
      // /v1/mail/sender, both on location.origin once the page is served): answered 404 here, so no request leaves the page
      const real = window.fetch;
      window.fetch = (u, o) => (String((u && u.url) || u).indexOf(`${location.origin}/v1/`) === 0 ? Promise.resolve(new Response(JSON.stringify({ error: 'Not on this stand-in.' }), { status: 404, headers: { 'Content-Type': 'application/json' } })) : real(u, o));
    });
    await route(W, 'console-integrations');
    // drawn again with the stand-in (the page may already be on Integrations, where a route to it draws nothing new)
    await ev(W, () => window.CVPortal.app.render());
    await W.fr.waitForSelector('#iv-crm [data-action="crm-disconnect"]', { timeout: 10000 }).catch(() => {});
  },
  helpPreview: (W) => ev(W, () => (window.CVPortalConfig = Object.assign(window.CVPortalConfig || {}, { helpAsk: () => new Promise(() => {}) }))),
  coSignIn: (W, c) =>
    T.ws(
      W.fr,
      (w, id) => {
        const inv = w.investors.find((i) => i.id === id);
        const now = new Date();
        const token = 'p18SignInTokenAbc123XyZ';
        inv.coInvestor = { first: 'Ravi', last: 'Shah', name: 'Ravi Shah', email: 'ravi.shah@investor.example', added: now.toISOString(), signIn: { token, link: `${location.origin}${location.pathname}?tenant=${encodeURIComponent(w.tenant.id)}#co-${token}`, createdAt: now.toISOString(), expiresAt: new Date(now.getTime() + 14 * 864e5).toISOString(), sentAt: '', openedAt: '' } };
      },
      c.inv
    ),
  coExpired: (W, c) =>
    T.ws(
      W.fr,
      (w, id) => {
        const si = w.investors.find((i) => i.id === id).coInvestor.signIn;
        si.expiresAt = new Date(Date.now() - 864e5).toISOString();
        si.openedAt = '';
      },
      c.inv
    ),
  // a recorded distribution whose ACH file was sent (the sample holds such runs): loaded, its sent file's record offers
  // Build again. Only when no run has one is a run's file built and downloaded (the download marks it sent: the one state
  // step this dialog would need then)
  nachaReleased: async (W, c) => {
    await route(W, 'console-distributions');
    const runs = await ev(W, () => Array.from(document.querySelectorAll('[data-action="dist-load"]')).map((b) => b.getAttribute('data-id')));
    const load = async (id) => {
      await route(W, 'console');
      await route(W, 'console-distributions');
      return press(W, `[data-action="dist-load"][data-id="${id}"]`, { wait: 700 });
    };
    for (const id of runs) {
      if (!(await load(id))) continue;
      if (await W.fr.locator('[data-action="nacha-again"]').count()) return (c.run = id);
    }
    for (const id of runs) {
      if (!(await load(id))) continue;
      if (!(await press(W, '[data-action=nacha-build]:not([disabled])', { wait: 900 }))) continue;
      const got = W.A.page.waitForEvent('download', { timeout: 15000 }).catch(() => null);
      if (!(await press(W, '[data-action=nacha-download]:not([disabled])', { wait: 700 }))) continue;
      await got;
      if ((await load(id)) && (await W.fr.locator('[data-action="nacha-again"]').count())) return (c.run = id);
    }
    throw new Error(`none of the ${runs.length} recorded distributions offers Build again, and none builds a file`);
  },
  connection: async (W, c) => {
    c.conn = 'conn-p18-link';
    await T.ws(W.fr, (w, id, NS) => {
      const x = NS.integrations.ensure(w);
      if (!x.connections.some((y) => y.id === id)) x.connections.push({ id, name: 'Harbor Verify', type: 'link', link: 'https://verify.harbor.example/start', checks: ['identity'], note: '' });
    }, c.conn);
  },
  invitation: async (W, c) => {
    const r = await newInvitation(W, { name: 'Mira Castell', email: 'mira.castell@investor.example', type: 'individual', offeringId: c.raising });
    c.newInv = r.investorId;
    c.it = r.invitationId;
    await ev(W, () => window.CVPortal.app.render());
  },
  invitationClosed: (W, c) =>
    T.ws(
      W.fr,
      (w, id) => {
        const it = w.invitations.find((x) => x.id === id);
        it.status = 'cancelled';
        it.cancelledAt = new Date().toISOString();
      },
      c.it
    ),
  templatesTab: async (W) => {
    await route(W, 'console-esign');
    await press(W, '[data-action="es-tab"][data-t="templates"]');
  },
  draft: async (W, c) => {
    await route(W, 'console-esign');
    await press(W, '[data-action="es-tab"][data-t="templates"]');
    if (!(await press(W, '[data-action="es-tpl-use"][data-id="tpl-sub-test"]'))) throw new Error('no Use on the agreement template');
    await W.fr.waitForSelector('[data-change="es-pick"]', { timeout: 10000 });
    await W.fr.locator('[data-change="es-pick"]').first().check({ force: true });
    await W.fr.waitForTimeout(300);
    // the template has a Sponsor role: its countersigner is named (the form's own fields)
    if (await W.fr.locator('#es-csn').count()) {
      await W.fr.fill('#es-csn', 'Dana');
      await W.fr.fill('#es-csl', 'Whitcombe');
      await W.fr.fill('#es-cse', 'dana.whitcombe@sponsor.example');
      await W.fr.waitForTimeout(200);
    }
    await press(W, '[data-action="es-create"]', { wait: 600 });
    await W.fr.waitForFunction(() => /^#console-envelope-/.test(location.hash), null, { timeout: 30000 });
    c.draft = await ev(W, () => location.hash.replace('#console-envelope-', ''));
    await W.fr.waitForTimeout(800);
  },
  draftFields: async () => {},
  editorRead: async (W, c) => {
    await route(W, `console-offering-${c.raising}`);
    if (!(await press(W, '[data-action="es-agreement-edit"]'))) throw new Error('no Edit fields on the offering');
    await W.fr.waitForSelector('.fe .es-fld', { timeout: 60000 });
    await W.fr.waitForTimeout(600);
    await ev(W, () => {
      const NS = window.CVPortal;
      const env = (NS.state.ws.envelopes || []).find((e) => e.agreementFor && e.status === 'draft');
      env.read = { ok: true, error: '', pages: env.pages, scanned: [], failed: [], places: 0, left: [], boxes: 0, blanks: 2, signatures: 1, initials: 0, investorPages: [], firmPages: [], firmLeft: 0, firmLeftPages: [], pictured: [] };
      // what an agreement uploaded on the offering keeps: the file it was read from (the stand-in agreement's file)
      env.docId = env.docId || 'tpl-doc-test';
      NS.app.render();
    });
    // the button stands in the left column on a desktop and at the end of the read summary on narrower screens (one shown)
    const rr = await W.fr.waitForSelector('[data-action="es-reread"]:visible', { timeout: 20000 }).then(() => true, () => false);
    if (!rr) {
      const why = await ev(W, () => {
        const ws = window.CVPortal.state.ws;
        return JSON.stringify({ hash: location.hash, fe: !!document.querySelector('.fe'), envs: (ws.envelopes || []).map((e) => `${e.id}:${e.status}:${e.agreementFor || ''}:${e.docId || ''}:${e.read ? 'read' : ''}`) });
      });
      throw new Error(`no Read the PDF again in the editor ${why}`);
    }
    await W.fr.waitForTimeout(600);
  },
  taxImport: async (W, c) => {
    await route(W, 'console-taxdocs');
    await W.fr.waitForSelector('#tx-files', { timeout: 20000 });
    await W.fr.selectOption('#tx-fund', c.firstOffering);
    await W.fr.selectOption('#tx-kind', 'k1-1065');
    await W.fr.fill('#tx-year', '2025');
    const file = path.join(X.P10, 'fixtures', 'f1065sk1-2025.pdf');
    await W.fr.locator('#tx-files').setInputFiles([{ name: 'f1065sk1-2025.pdf', mimeType: 'application/pdf', buffer: fs.readFileSync(file) }]);
    await W.fr.waitForTimeout(300);
    await press(W, '[data-action=tx-import]');
    await W.fr.waitForFunction(() => {
      const NS = window.CVPortal;
      const u = (NS.state.ui || {}).tx || {};
      return !u.busy && ((NS.state.ws.taxdocs || {}).batches || []).length >= 1;
    }, null, { timeout: 120000, polling: 250 });
    // the imported file's own page (the list links to it)
    await W.fr.waitForTimeout(500);
    if (!(await press(W, '#main a[href^="#console-taxdocs-batch-"]', { wait: 700 }))) throw new Error('the imported file is not listed');
    await W.fr.waitForSelector('[data-action="tx-view"]', { timeout: 30000 });
    await W.fr.waitForTimeout(500);
  },
  asInvestor: async (W, c) => {
    const r = await asRole(W, 'investor', c.inv);
    c.viewer = r.viewer;
  },
  uploadedDoc: async (W, c) => {
    await W.fr.evaluate(async (id) => {
      const NS = window.CVPortal;
      const ws = NS.state.ws;
      await NS.ops.files.put('doc-p18-upload', new Blob(['%PDF-1.4 side letter'], { type: 'application/pdf' }));
      ws.docs = ws.docs || [];
      if (!ws.docs.some((d) => d.id === 'doc-p18-upload')) ws.docs.push({ id: 'doc-p18-upload', title: 'Side letter', fileName: 'Side_letter.pdf', type: 'application/pdf', size: 20, sha256: '', cat: 'Legal', offeringId: '', audience: 'investors', investors: [id], date: NS.dates.today(), taxYear: '', publishedAt: new Date().toISOString(), publishedBy: 'test', hidden: false });
      NS.app.save(true);
      NS.app.render();
    }, c.viewer);
    await W.fr.waitForTimeout(300);
  },
  w9View: async (W, c) => {
    await asRole(W, 'admin');
    // the re-verify row needed Rule 506(c); this invitation is walked as the flows parts walk it (Rule 506(b))
    await T.ws(W.fr, (w, id) => (w.offerings.find((o) => o.id === id).structure.exemption = 'Rule 506(b)'), c.raising);
    const name = W.size === 'phone' ? 'Ines Okafor-Lind' : 'Tomas Ruiz-Hallam';
    const who = Object.assign({ name }, await newInvitation(W, { name, email: W.size === 'phone' ? 'ines.okafor@example.com' : 'tomas.ruiz@example.com', type: 'individual', offeringId: c.raising }));
    c.who = who;
    await toW9(W, who);
  },
  w9Consent: async (W, c) => {
    c.sigField = await w9Consent(W, c.who.investorId);
    if (!c.sigField) throw new Error('the W-9 has no signature field');
  },
  onboarded: async (W, c) => {
    await finishOnboarding(W, c.who);
    await L.finishAgreement(W.fr);
    await asRole(W, 'investor', c.who.investorId);
  },
  // the fully signed copy an investor is given once the agreement completes (published by the portal then): its record, so
  // the investor's Documents list it with its certificate (the state helper this dialog needs; nothing is signed)
  signedDoc: async (W, c) => {
    await W.fr.evaluate(async (id) => {
      const NS = window.CVPortal;
      const ws = NS.state.ws;
      const i = ws.investors.find((x) => x.id === id);
      const tax = ((i.onboarding || {}).flow || {}).taxEnvelopeId;
      const env = (ws.envelopes || []).filter((e) => e.id !== tax && (e.signers || []).some((s) => s.investorId === id)).pop();
      await NS.ops.files.put('doc-p18-signed', new Blob(['%PDF-1.4 signed agreement'], { type: 'application/pdf' }));
      ws.docs = ws.docs || [];
      if (!ws.docs.some((d) => d.id === 'doc-p18-signed')) ws.docs.push({ id: 'doc-p18-signed', title: 'Subscription Agreement', fileName: 'Subscription_Agreement_signed.pdf', type: 'application/pdf', size: 25, sha256: '', cat: 'Legal', offeringId: env ? env.offeringId || '' : '', audience: 'investors', investors: [id], envelopeId: env ? env.id : 'env-p18', date: NS.dates.today(), taxYear: '', publishedAt: new Date().toISOString(), publishedBy: 'test', hidden: false });
      NS.app.save(true);
      NS.app.render();
    }, c.who.investorId);
    await W.fr.waitForTimeout(300);
  },
  asAdminEnvelope: async (W, c) => {
    await asRole(W, 'admin');
    c.agrEnv = await ev(W, (id) => (() => {
        const ws = window.CVPortal.state.ws;
        const i = ws.investors.find((x) => x.id === id) || { onboarding: {} };
        const tax = ((i.onboarding || {}).flow || {}).taxEnvelopeId;
        const mine = (ws.envelopes || []).filter((e) => e.id !== tax && (e.signers || []).some((s) => s.investorId === id));
        return (mine.pop() || {}).id || '';
      })(), c.who.investorId);
  },
  // payouts-flow wires-phone's state: KBC-1004 a wire payee, and a distribution recorded with its lines (its wire unsent)
  wireDue: async (W, c) => {
    await asRole(W, 'admin');
    c.wireInv = 'KBC-1004';
    await wirePayee(W, c.wireInv);
    await recordedRun(W, c);
  },
  recordedRun: (W, c) => recordedRun(W, c),
  // the hand form (Returns, Enter a return by hand) filled as it opens on the recorded run's first ACH payee, and Add: the
  // item is listed, found by investor, amount and date (Confirm match); nothing is applied or saved
  returnByHand: async (W, c) => {
    await recordedRun(W, c);
    const ids = await runAchPayees(W, c);
    await route(W, 'console-distributions');
    if (!(await press(W, '#ach-returns [data-action="ar-hand"]'))) throw new Error('no Enter a return by hand');
    await W.fr.waitForSelector('#dlg[open] #ar-h-off', { timeout: 10000 });
    const off = await ev(W, (id) => window.CVPortal.state.ws.runs.find((r) => r.id === id).offeringId, c.p18Run);
    if ((await W.fr.inputValue('#ar-h-off')) !== off) {
      await W.fr.selectOption('#ar-h-off', off);
      await W.fr.waitForTimeout(300);
    }
    await W.fr.selectOption('#ar-h-pay', `run:${c.p18Run}`);
    await W.fr.waitForTimeout(300);
    await W.fr.selectOption('#ar-h-inv', ids[0]);
    if (!(await press(W, '#dlg [data-action="ar-hand-go"]'))) throw new Error('no Add on the hand form');
    if (!(await W.fr.locator('#ach-returns [data-action="ar-confirm"]').count())) throw new Error('the item entered by hand offers no Confirm match');
  },
  // the run's second ACH payee's payment returned (R02, account closed), as Apply after Confirm match writes it: listed under Owed again
  returnedLine: async (W, c) => {
    await recordedRun(W, c);
    const ids = await runAchPayees(W, c);
    await applyByHand(W, { code: 'R02', date: DAY, inv: ids[1], runId: c.p18Run });
  },
  // a C01 change from the bank on the run's third ACH payee, applied: it waits for an admin under "Waiting for an admin"
  bankChange: async (W, c) => {
    await recordedRun(W, c);
    const ids = await runAchPayees(W, c);
    c.nocInv = ids[2];
    await applyByHand(W, { code: 'C01', date: DAY, inv: c.nocInv, corrected: '000123456789' });
  },
  // dataroom-flow's state through NS.dataroom (open, add a document, invite, the prospect agrees): a room on the raising
  // offering with phase 14's invented memorandum, a prospect who agreed to the NDA
  roomDoc: async (W, c) => {
    await asRole(W, 'admin');
    const b64 = await memoPdf();
    const r = await W.fr.evaluate(
      async ({ b64, off }) => {
        const NS = window.CVPortal;
        if (NS.inbox && NS.inbox.ready) await NS.inbox.ready;
        const D = NS.dataroom;
        const ws = NS.state.ws;
        const by = NS.app.actor();
        const bin = atob(b64);
        const u8 = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
        let room = (ws.rooms || []).find((x) => x.offeringId === off);
        if (!room) room = D.open(ws, off, { by, ndaText: 'The prospect keeps the documents of this data room confidential.', download: 'off' });
        let doc = room.docs.find((d) => d.id === 'rd-p18-memo');
        if (!doc) {
          await NS.ops.files.put('rd-p18-memo', new Blob([u8], { type: 'application/pdf' }));
          doc = D.addDoc(ws, room.id, { id: 'rd-p18-memo', by, title: 'Private placement memorandum', fileName: 'Memorandum.pdf', type: 'application/pdf', size: u8.length, sha256: NS.audit.sha256(u8), pages: 2 });
        }
        let p = room.prospects.find((x) => x.email === 'prospect.one@example.com');
        if (!p) {
          D.addProspect(ws, room.id, { by, name: 'Prospect One', email: 'prospect.one@example.com', basis: { kind: 'relationship', since: '2024-03-01', enough: true } });
          p = room.prospects.find((x) => x.email === 'prospect.one@example.com');
          D.agree(ws, room.id, p.id, { name: 'Prospect One', ticked: true });
        }
        NS.app.save(true);
        NS.app.render();
        return { room: room.id, prospect: p.id, doc: doc.id };
      },
      { b64, off: c.raising }
    );
    c.room = r.room;
    c.prospect = r.prospect;
    c.roomDoc = r.doc;
    await W.fr.waitForTimeout(300);
  },
  // a message from the firm to the sample investor carrying a PDF (phase 14's memorandum) and a PNG, sent through
  // NS.inbox.send (messages-flow's files, made here), once; each row starts from the Messages list
  messageFiles: async (W, c) => {
    await asRole(W, 'admin');
    const r = await W.fr.evaluate(
      async ({ pdf, png, inv }) => {
        const NS = window.CVPortal;
        if (NS.inbox && NS.inbox.ready) await NS.inbox.ready;
        const I = NS.inbox;
        const ws = NS.state.ws;
        const bytes = (b64) => {
          const bin = atob(b64);
          const u8 = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
          return u8;
        };
        const t = I.threadFor(ws, { kind: 'investor', id: inv }, '');
        const files = [
          { id: 'msg-p18-letter', name: 'Quarterly_letter.pdf', bytes: bytes(pdf), type: 'application/pdf' },
          { id: 'msg-p18-photo', name: 'Site_photo.png', bytes: bytes(png), type: 'image/png' }
        ];
        if (!I.messagesOf(ws, t.id).some((m) => m.attachments.some((a) => a.id === 'msg-p18-letter'))) {
          for (const f of files) await NS.ops.files.put(f.id, new Blob([f.bytes], { type: f.type }));
          I.send(ws, { threadId: t.id, from: 'firm', author: NS.app.actor(), body: 'The quarterly letter and a photo of the site.', attachments: files.map((f) => ({ id: f.id, name: f.name, bytes: f.bytes })) });
        }
        // the Messages page from its list (the page's own state, never saved; on a phone an open conversation hides the list)
        NS.state.ui.msg = null;
        NS.app.save(true);
        NS.app.render();
        return t.id;
      },
      { pdf: await memoPdf(), png: smallPng(), inv: c.inv }
    );
    c.thread = r;
    await W.fr.waitForTimeout(300);
  },
  // payouts-flow again-phone's state (Pellbrook): an approved redemption of an ACH holder, its file generated and
  // downloaded (the download records the file as sent: the one state step this dialog needs, as nachaReleased's)
  redemptionFile: async (W, c) => {
    await pellbrook(W, 'admin');
    c.red = 'req-p18-again';
    await approvedRedemption(W, c.red, 2000000);
    await route(W, 'console-requests', 700);
    if (await W.fr.locator(`#red-pay [data-action="red-again"][data-id="${c.red}"]`).count()) return;
    if (!(await press(W, '#red-pay [data-action=red-build]:not([disabled])', { wait: 900 }))) throw new Error('no Generate NACHA file for the redemption');
    const got = W.A.page.waitForEvent('download', { timeout: 15000 }).catch(() => null);
    if (!(await press(W, '#red-pay [data-action=red-download]:not([disabled])', { wait: 700 }))) throw new Error('no Download for the redemption file');
    await got;
    await route(W, 'console');
    await route(W, 'console-requests', 700);
    if (!(await W.fr.locator(`#red-pay [data-action="red-again"][data-id="${c.red}"]`).count())) throw new Error('the downloaded redemption file offers no Build again');
  },
  // a message the firm sends from the console's Messages (typed and Send, as messages-flow sends one): in the preview the
  // investor's email notice is simulated, nothing leaves the page, and the line under it offers 'See the email'
  messageMail: async (W, c) => {
    await asRole(W, 'admin');
    await ev(W, async () => {
      const NS = window.CVPortal;
      if (NS.inbox && NS.inbox.ready) await NS.inbox.ready;
      NS.state.ui.msg = null;
    });
    if (!c.thread) c.thread = await T.ws(W.fr, (w, inv, NS) => NS.inbox.threadFor(w, { kind: 'investor', id: inv }, '').id, c.inv);
    await route(W, 'console-messages', 700);
    if (!(await press(W, `[data-action="msg-open"][data-id="${c.thread}"]`))) throw new Error('no conversation to open');
    await W.fr.fill('#msg-body', 'The capital account statements are on the Documents page.');
    if (!(await press(W, '[data-action="msg-send"]', { wait: 900 }))) throw new Error('no Send');
    if (!(await W.fr.locator('[data-action="msg-see-mail"]').count())) throw new Error('no See the email after the message was sent');
  },
  // a prospect invited from the console's Data room (the invite form filled as dataroom-flow fills it, and Invite): in
  // the preview the invitation email is simulated, and the line under it offers 'See the email'
  roomInviteMail: async (W, c) => {
    if (!c.room) await SETUP.roomDoc(W, c);
    await asRole(W, 'admin');
    await route(W, 'console-dataroom', 700);
    if (!(await W.fr.locator('.dr-room').count())) await press(W, `[data-action="dr-room"][data-id="${c.room}"]`);
    if (!(await W.fr.locator('#dr-p-name').count())) await press(W, '[data-action="dr-invite-form"]');
    await W.fr.waitForSelector('#dr-p-name', { timeout: 10000 });
    await W.fr.fill('#dr-p-name', 'Prospect Two');
    await W.fr.fill('#dr-p-email', 'prospect.two@example.com');
    if (await W.fr.locator('#dr-p-how').count()) {
      await W.fr.selectOption('#dr-p-how', 'relationship');
      await W.fr.fill('#dr-p-since', '2024-03-01');
      await W.fr.setChecked('#dr-p-enough', true);
    }
    await W.fr.waitForTimeout(200);
    if (!(await press(W, '[data-action="dr-invite"]', { wait: 900 }))) throw new Error('no Invite');
    if (!(await W.fr.locator('[data-action="dr-see-mail"]').count())) throw new Error('no See the email after the invitation');
  },
  // closing-flow preview's state: a portal signed up on this device and its Owner enrolled with two-step (the code worked
  // out in the page from the key it shows, on the page's clock): the console, with the Owner's section 'Your portal'
  ownerPortal: async (W) => {
    await route(W, 'diy-start', 700);
    if (!(await W.fr.waitForSelector('#sd-firm', { timeout: 20000 }).then(() => true, () => false))) throw new Error('no sign-up page');
    await W.fr.fill('#sd-firm', 'Harbor Ridge Capital');
    await W.fr.fill('#sd-name', 'Pat');
    await W.fr.fill('#sd-last', 'Owner');
    await W.fr.fill('#sd-email', 'pat@harborridge.example');
    await W.fr.fill('#sd-password', 'QwmRtzPlkVbnHgSx');
    await press(W, 'form[data-form=diy-signup] button[type=submit]', { wait: 700 });
    await W.fr.waitForSelector('#sg-key', { timeout: 20000 });
    const code = await ev(W, async () => {
      const TT = window.CVPortal.totp;
      const key = document.getElementById('sg-key').innerText.trim();
      return TT.totp({ key: TT.base32Decode(key.replace(/\s+/g, '')), time: Date.now(), hmac: TT.browserHmac });
    });
    await W.fr.fill('#sg-code', String(code));
    await press(W, 'form[data-form=signin-setup] button[type=submit]', { wait: 700 });
    await W.fr.waitForFunction(() => document.querySelectorAll('#sg-codes li').length === 10, null, { timeout: 20000 });
    await press(W, 'button[data-action=signin-codes-done]', { wait: 700 });
    await W.fr.waitForFunction(() => !!(window.CVPortal.state.ws && /^#console/.test(location.hash) && document.querySelector('.cs-main')), null, { timeout: 20000 });
  },
  // payouts-flow payees-desktop's state (Pellbrook): an approved redemption of the fund's second ACH holder, made a wire payee
  redemptionWire: async (W, c) => {
    await pellbrook(W, 'admin');
    c.redWire = 'req-p18-wire';
    const inv = await approvedRedemption(W, c.redWire, 1500000, { n: 1 });
    await wirePayee(W, inv);
  }
};
/** Every DIALOGS row of `edition`, in the table's order, in one session. */
function dialogsWalk(edition, only) {
  return {
    page: edition === 'managed' ? 'index.html' : 'diy.html',
    walk: async (W) => {
      const c = W.ctx;
      await T.sample(W.fr, { role: edition === 'managed' ? 'staff' : 'admin' });
      Object.assign(c, await sampleIds(W));
      const rows = S18.DIALOGS.filter((r) => !r.served && r.editions.indexOf(edition) >= 0 && (!only || only.indexOf(`${r.file}#${r.nth}`) >= 0));
      // rows marked early run on the sample as it is, before the agreement state (the NACHA file needs the sample's own
      // offerings as they are); then the agreement state every other row starts from
      const order = rows.filter((r) => r.early).concat([null], rows.filter((r) => !r.early));
      for (const r of order) {
        if (r === null) {
          const ag = await agreementState(W, 'Rule 506(c)');
          Object.assign(c, await sampleIds(W));
          c.raising = ag.offeringId;
          continue;
        }
        const key = `${r.file}#${r.nth} ${edition}`;
        const states = (r.first ? [[r.first[0], r.first[1]]] : []).concat([[r.setup, '']]);
        for (const [setup, suffix] of states) {
          const k = key + suffix;
          try {
            if (!SETUP[setup]) throw new Error(`no setup named ${setup}`);
            await SETUP[setup](W, c);
            for (const s of r.open) {
              if (s.route) await route(W, fillIds(s.route, c));
              else if (s.fill) await W.fr.fill(fillIds(s.fill[0], c), s.fill[1]);
              else if (s.press && !(await press(W, fillIds(s.press, c), { wait: 500 }))) throw new Error(`could not press ${fillIds(s.press, c)}`);
            }
            const open = await W.fr.waitForSelector('#dlg[open]', { timeout: 10000 }).then(() => true, () => false);
            if (!open) throw new Error(`the dialog did not open (${r.what})`);
            // a dialog still drawing its file ("Loading…" in its body) is read once it has drawn
            await W.fr.waitForFunction(() => !Array.from(document.querySelectorAll('#dlg[open] .dlg-body p.empty')).some((p) => p.textContent.trim() === 'Loading…'), null, { timeout: 30000 }).catch(() => {});
            await W.fr.waitForTimeout(r.file === 'taxdocs-ui.js' ? 1500 : 500);
            await rec(W, k);
            const how = await closeByX(W);
            if (how === 'no X') W.noX = (W.noX || []).concat([k]);
          } catch (e) {
            miss(W, k, String(e && e.message ? e.message : e).split('\n')[0].slice(0, 200));
            await closeByX(W).catch(() => {});
          }
        }
      }
    }
  };
}
async function dialogsPart(check, S, size, only) {
  const part = `dialogs-${size}`;
  const d = dialogSites();
  const without = d.perFile.filter((x) => x.calls > x.rows);
  const extra = d.perFile.filter((x) => x.rows > x.calls);
  check(`the DIALOGS table names every call site: ${d.rows} rows for ${d.calls} call sites`, d.rows === d.calls && !without.length && !extra.length, { without, extra });
  if (without.length) check(`call sites without a row: ${without.reduce((a, x) => a + x.calls - x.rows, 0)}`, false, without.map((x) => `${x.file}: ${x.calls} calls, ${x.rows} rows`));
  d.perFile.forEach((x) => console.log(`NOTE ${part} ${x.file}: ${x.calls} U.dialog( call${x.calls === 1 ? '' : 's'} at line${x.calls === 1 ? '' : 's'} ${x.lines.join(', ')}; ${x.rows} row${x.rows === 1 ? '' : 's'}`));
  // a row opened only with a server names the server-backed check part that opens it (screens18.js served rows)
  S18.DIALOGS.filter((r) => r.served).forEach((r) => {
    const v = servedRowCheck(r);
    check(`served row ${r.file}#${r.nth} (${r.what}): ${r.served.check} part ${r.served.part} opens it${v.ok ? '' : `: ${v.why}`}`, v.ok);
  });
  if (!S18.DIALOGS.length) return;
  const out = [];
  // fix-gate19a: a fresh row (screens18 DIALOGS, new in phase 19) has no base-tree counterpart: it must be recorded on this
  // tree with its words exactly (each of fresh.words a line or a control name of the dialog) and nothing on the base tree;
  // it is then left out of the base comparison
  const fresh = [];
  const pre = (got) =>
    S18.DIALOGS.filter((r) => r.fresh && !r.served).forEach((r) =>
      r.editions.forEach((ed) => {
        const k = `${r.file}#${r.nth} ${ed}`;
        if (!(k in got.plan.records) && !(k in got.plan.errors) && !(k in got.base.records) && !(k in got.base.errors)) return;
        const p = got.plan.records[k];
        const have = p ? p.frame.lines.concat(p.content.lines, p.content.actions.map((a) => a.name || '')) : [];
        const lost = p ? r.fresh.words.filter((w) => have.indexOf(w) < 0) : r.fresh.words;
        fresh.push({ k, r, ok: !!p && !lost.length && !got.base.records[k], why: p ? (lost.length ? `words missing: ${JSON.stringify(lost)}` : got.base.records[k] ? 'recorded on the base tree too' : '') : `not recorded on this tree: ${got.plan.errors[k] || '?'}` });
        [got.plan.records, got.plan.errors, got.base.records, got.base.errors].forEach((m) => delete m[k]);
      })
    );
  for (const ed of ['diy', 'managed']) {
    if (!S18.DIALOGS.some((r) => !r.served && r.editions.indexOf(ed) >= 0)) continue;
    out.push(...(await sameWalk(check, S, part, size, [dialogsWalk(ed, only)], { min: 1, pre })));
  }
  fresh.forEach((x) => check(`fresh row ${x.k} (${x.r.what}, new in ${x.r.fresh.since}): recorded on this tree only, with its words ${JSON.stringify(x.r.fresh.words)}${x.why ? `: ${x.why}` : ''}`, x.ok));
  const freshWant = S18.DIALOGS.filter((r) => r.fresh && !r.served && (!only || only.indexOf(`${r.file}#${r.nth}`) >= 0)).flatMap((r) => r.editions.map((ed) => `${r.file}#${r.nth} ${ed}`));
  const freshOk = freshWant.filter((k) => fresh.some((x) => x.k === k && x.ok));
  check(`every fresh DIALOGS row was recorded on this tree with its words (${freshOk.length} of ${freshWant.length} at ${size})`, freshOk.length === freshWant.length, freshWant.filter((k) => freshOk.indexOf(k) < 0));
  // every row on every edition it names was opened and recorded on both trees
  const want = S18.DIALOGS.filter((r) => !r.served && !r.fresh && (!only || only.indexOf(`${r.file}#${r.nth}`) >= 0)).flatMap((r) => r.editions.map((ed) => `${r.file}#${r.nth} ${ed}`));
  const seen = out.filter((x) => x.res.ok).map((x) => x.key);
  const missing = want.filter((k) => seen.indexOf(k) < 0);
  check(`every DIALOGS row was recorded and is the same on every edition it names (${want.length - missing.length} of ${want.length} row x edition at ${size})`, !missing.length, missing.slice(0, 12));
}

/* ---------- selftest ---------- */
const W1 = (page, walk) => ({ page, walk });
const at = (role, hash, page) =>
  W1(page || 'diy.html', async (W) => {
    await T.sample(W.fr, { role });
    await route(W, hash);
    await rec(W, `${role} ${hash}`);
  });
const BRAND_PLEX = W1('diy.html', async (W) => {
  await T.sample(W.fr, { role: 'admin' });
  await T.ws(W.fr, (w) => (w.tenant.font = 'plex'));
  await route(W, 'console-brand');
  await rec(W, 'admin console-brand');
});
/** The selftest tree's Offering intake view (console.js), and the same view drawing the merged page (M) for the stand-ins. */
const IK_VIEW = "  NS.views['console-intake'] = {\n    mode: 'console',\n    render() {\n      const st = ikState();\n      if (st.step === 'reading') return ikReading();\n      if (st.step === 'review' && st.profile) return ikReview();\n      if (st.step === 'done') return ikDone();\n      return ikUpload();\n    }\n  };\n";
const IK_MERGED = (down) =>
  "  NS.views['console-intake'] = {\n    mode: 'console',\n    render() {\n      const st = ikState();\n" +
  "      const step = st.step === 'reading' ? ikReading() : st.step === 'review' && st.profile ? ikReview() : st.step === 'done' ? ikDone() : ikUpload();\n" +
  "      const off = NS.views['console-offerings'].render();\n" +
  "      let ik = step.slice(step.indexOf('>', step.indexOf('<main')) + 1, step.lastIndexOf('</main>'));\n" +
  (down ? "      ik = ik.split('<h2').join('<h3').split('</h2>').join('</h3>').split('<h1').join('<h2').split('</h1>').join('</h2>');\n" : '') +
  "      const at = off.lastIndexOf('</main>');\n      return off.slice(0, at) + '<section class=\"cs-panel\">' + ik + '</section>' + off.slice(at);\n    }\n  };\n";
/**
 * Stand-ins: a copy of the selftest tree with literal replaces (each must match exactly once). fault: the comparison must
 * FAIL (and name the screen); control: it must PASS with its rule applied. part: the part whose walk the stand-in runs
 * (its FAIL line names it); each stand-in runs only the screens its change touches.
 */
const E1 = (file, from, to) => ({ file, from, to });
const STANDINS = [
  { name: 'word', kind: 'fault', edits: [E1('assets/js/console.js', 'Each investment is configured separately', 'Each investment is set up separately')], part: 'console-desktop', size: 'desktop', walks: [at('admin', 'console-offerings')] },
  { name: 'c1-help', kind: 'control', rule: 'C1', edits: [E1('assets/js/help.js', 'aria-haspopup="dialog">Help</button>\')', 'aria-haspopup="dialog">Ask me anything</button>\')')], part: 'console-desktop', size: 'desktop', walks: [at('admin', 'console')] },
  { name: 'c1-wrong', kind: 'fault', edits: [E1('assets/js/console.js', 'data-action="off-add">Add offering</button>\')', 'data-action="off-add">Ask me anything</button>\')')], part: 'console-desktop', size: 'desktop', walks: [at('admin', 'console-offerings')] },
  { name: 'action', kind: 'fault', edits: [E1('assets/js/console.js', 'data-action="off-add">Add offering</button>\')', 'data-action="off-add2">Add offering</button>\')')], part: 'console-desktop', size: 'desktop', walks: [at('admin', 'console-offerings')] },
  { name: 'href', kind: 'fault', edits: [E1('assets/js/console.js', 'return `<a href="#${k}"${active === k', 'return `<a href="#${k}${k === \'console-team\' ? \'-x\' : \'\'}"${active === k')], part: 'console-desktop', size: 'desktop', walks: [at('admin', 'console')] },
  { name: 'line', kind: 'fault', edits: [E1('assets/js/console.js', 'const head = (title, sub, actions) => `<div class="cs-head"><div><h1>${title}</h1>', 'const head = (title, sub, actions) => `<div class="cs-head"><div><h1>${title}</h1><p>One more sentence on the page.</p>')], part: 'console-desktop', size: 'desktop', walks: [at('admin', 'console-offerings')] },
  { name: 'menu', kind: 'fault', edits: [E1('assets/js/console.js', "    ['console-investors', 'Investors'],\n", '')], part: 'console-desktop', size: 'desktop', walks: [at('admin', 'console')] },
  { name: 'chart', kind: 'fault', edits: [E1('assets/js/charts.js', "compact(cfg.values[n - 1]), 'c-cap', 'middle');", "compact(cfg.values[n - 1]) + ' of $987,654', 'c-cap', 'middle');")], part: 'investor-desktop', size: 'desktop', walks: [at('investor', 'distributions')] },
  { name: 'placeholder', kind: 'fault', edits: [E1('assets/js/console.js', ": []) : 'Q3 2026 Investor Update')}\"", ": []) : 'Q3 2026 Investor Letter')}\"")], part: 'console-desktop', size: 'desktop', walks: [at('admin', 'console-docs')] },
  { name: 'value', kind: 'fault', edits: [E1('assets/js/console.js', 'data-bind="dist:desc" value="${h(d.desc)}"', 'data-bind="dist:desc" value="${h(d.desc)}X"')], part: 'console-desktop', size: 'desktop', walks: [at('admin', 'console-distributions')] },
  { name: 'dialog-word', kind: 'fault', edits: [E1('assets/js/esign.js', 'Investors sign it during onboarding; you place the fields once.', 'Investors sign it during onboarding; you set the fields once.')], part: 'dialogs-desktop', size: 'desktop', dialogs: ['esign.js#10'] },
  { name: 'dialog-word', kind: 'fault', edits: [E1('assets/js/esign.js', 'Investors sign it during onboarding; you place the fields once.', 'Investors sign it during onboarding; you set the fields once.')], part: 'dialogs-phone', size: 'phone', dialogs: ['esign.js#10'] },
  { name: 'phone-only', kind: 'fault', edits: [E1('assets/css/console.css', '@media (max-width: 900px) {', '@media (max-width: 900px) {\n  .cs-head [data-action="off-add"] { display: none; }')], part: 'console-phone', size: 'phone', walks: [at('admin', 'console-offerings')], once: true },
  { name: 'managed', kind: 'fault', edits: [E1('assets/js/app.js', '<option value="__new">Add a client…</option>', '<option value="__new">Add a new client…</option>')], part: 'managed-desktop', size: 'desktop', walks: [at('staff', 'console', 'index.html')] },
  { name: 'c6-wrong', kind: 'fault', edits: [E1('assets/js/brand.js', '  const FONTS = {\n', "  const FONTS = {\n    brygada: { label: 'Brygada & Ysabeau', note: 'Classic, institutional', display: \"'Brygada 1918', Georgia, serif\", body: \"'Ysabeau Office', system-ui, sans-serif\", href: '' },\n"), E1('assets/js/console.js', "data-bind=\"tenant:font\"${t.font === k ? ' checked' : ''}", "data-bind=\"tenant:font\"${(t.font === 'plex' ? 'brygada' : t.font) === k ? ' checked' : ''}")], part: 'console-desktop', size: 'desktop', walks: [BRAND_PLEX] },
  { name: 'empty', kind: 'fault', edits: [E1('assets/js/console.js', '<main class="cs-main" id="main" tabindex="-1">${inner}</main>', '<main class="cs-main" id="main" tabindex="-1"></main>')], part: 'console-desktop', size: 'desktop', walks: [at('admin', 'console')] },
  { name: 'c3', kind: 'control', rule: 'C3', edits: [E1('assets/js/help.js', 'aria-label="Ask a question" placeholder="Ask a question"', 'aria-label="Ask me anything" placeholder="Ask me anything"')], part: 'dialogs-desktop', size: 'desktop', dialogs: ['help.js#1'] },
  { name: 'c4', kind: 'control', rule: 'C4', edits: [E1('assets/js/console.js', "    ['console-intake', 'Offering intake'],\n", '')], part: 'console-desktop', size: 'desktop', walks: [at('admin', 'console')] },
  // plan 18-08 (18-CONTEXT after 18-01 (b)): the first plan to apply C2, C5 and M gives each a control stand-in. M (with C5
  // inside it): #console-intake draws the Offerings page and then the intake step's content with its headings one level
  // down; c5-wrong draws the same without the headings moved down and must FAIL. C2: the investor footer's Help button
  // named "Ask me anything".
  { name: 'm-c5', kind: 'control', rule: 'M', edits: [E1('assets/js/console.js', IK_VIEW, IK_MERGED(true))], part: 'console-desktop', size: 'desktop', walks: [at('admin', 'console-offerings'), at('admin', 'console-intake')] },
  { name: 'c5-wrong', kind: 'fault', edits: [E1('assets/js/console.js', IK_VIEW, IK_MERGED(false))], part: 'console-desktop', size: 'desktop', walks: [at('admin', 'console-offerings'), at('admin', 'console-intake')] },
  { name: 'c2', kind: 'control', rule: 'C2', edits: [E1('assets/js/portal.js', 'data-action="help-open" aria-haspopup="dialog">Help</button>', 'data-action="help-open" aria-haspopup="dialog">Ask me anything</button>')], part: 'investor-desktop', size: 'desktop', walks: [at('investor', 'overview')] },
  { name: 'c6-q4', kind: 'control', rule: 'C6', edits: [E1('assets/js/brand.js', '  const FONTS = {\n', "  const FONTS = {\n    brygada: { label: 'Brygada & Ysabeau', note: 'Classic, institutional', display: \"'Brygada 1918', Georgia, serif\", body: \"'Ysabeau Office', system-ui, sans-serif\", href: '' },\n"), E1('assets/js/tenants.js', "      colors: { primary: '#006C95', accent: '#77B6CA' },\n      font: 'funnel',", "      colors: { primary: '#006C95', accent: '#77B6CA' },\n      font: 'brygada',")], part: 'console-desktop', size: 'desktop', walks: [at('admin', 'console-brand')] }
];
/*
 * Plan 19-02's stand-ins (P19 rules, 19-05's markup contract injected into today's Home, which draws the same words):
 * HOME_19 wraps each fixed area of the overview's render output in <section class="ip-area" data-area="<area>">, in the
 * order given, and puts the sponsor blocks given before the Portfolio area as <section class="ip-block" ...>. Each runs
 * only Home (one screen) on the size its rule needs; built from SELFTEST_COMMIT_19.
 */
const HOME_TODAY =
  "            ${offerHTML(inv)}${callsDueHTML(inv)}${noticesHTML(inv)}${NS.runHooks('investmentsTop', inv)}\n            ${portfolioHTML(v, x)}\n            ${investmentsHTML(v, x)}\n            ${updatesHTML(inv, v)}\n          </div>\n          <aside class=\"hm-side\">\n            ${openOfferingsHTML(inv, 'Latest offerings')}\n            ${overviewHTML()}\n            ${recentDocsHTML(v)}\n          </aside>";
const AREA_HTML = {
  'account-notices': "${offerHTML(inv)}${callsDueHTML(inv)}${noticesHTML(inv)}${NS.runHooks('investmentsTop', inv)}",
  portfolio: '${portfolioHTML(v, x)}',
  investments: '${investmentsHTML(v, x)}',
  'latest-updates': '${updatesHTML(inv, v)}',
  'latest-offerings': "${openOfferingsHTML(inv, 'Latest offerings')}",
  'company-overview': '${overviewHTML()}',
  'recent-documents': '${recentDocsHTML(v)}'
};
const area19 = (a) => `<section class="ip-area" data-area="${a}">${AREA_HTML[a]}</section>`;
const block19 = (type, id, inner) => `<section class="ip-block" data-block="${type}" data-id="${id}">${inner}</section>`;
const HOME_19 = (o) => {
  o = o || {};
  const main = o.main || ['account-notices', 'portfolio', 'investments', 'latest-updates'];
  const side = o.side || ['latest-offerings', 'company-overview', 'recent-documents'];
  const blocks = (o.blocks || []).join('');
  return E1('assets/js/portal.js', HOME_TODAY, `            ${main.map((a) => (a === 'portfolio' ? blocks : '') + area19(a)).join('\n            ')}\n          </div>\n          <aside class="hm-side">\n            ${side.map(area19).join('\n            ')}\n          </aside>`);
};
const MENU_BUTTON = '\n          <button class="pt-menu" type="button" data-action="nav-toggle" aria-controls="pt-nav" aria-expanded="${S().navOpen}">${icon(\'menu\')}<span>Menu</span></button>';
const PHONE_NAV = (v) => E1('assets/js/portal.js', "    const banner = (opts && opts.banner) || '';\n", `    t.theme = Object.assign({}, t.theme, { phoneNav: '${v}' });\n    const banner = (opts && opts.banner) || '';\n`);
// an offering picture's caption stored in ws.offerings (19-05 data contract: offering.pictures [{ id, caption }]) while Home draws
const CAPTION = "${h((W().offerings[0].pictures = [{ id: 'pic-0123456789abcdef', caption: 'North elevation at dusk' }])[0].caption)}";
const HOME = at('investor', 'overview');
/** The strip on the selftest tree: phoneNav 'strip' stored, no Menu, the menu's nav always open, the compact lockup (o.lock replaces it), o.nav one more edit. */
const STRIP_19 = (o) => {
  o = o || {};
  const edits = [
    HOME_19(),
    E1('assets/js/portal.js', MENU_BUTTON, ''),
    PHONE_NAV('strip'),
    E1('assets/js/portal.js', "    return `<div class=\"pt${S().navOpen ? ' nav-open' : ''}\">", '    return `<div class="pt nav-open">'),
    E1('assets/js/portal.js', 'aria-label="${h(t.name)} ${h(t.portalName)}">${B.lockup(t)}</a>', `aria-label="\${h(t.name)} \${h(t.portalName)}">${o.lock || '${B.lockup(t, { compact: true })}'}</a>`)
  ];
  return o.nav ? edits.concat([o.nav]) : edits;
};
/** The Kestrel Bay sample's stored type pair (brygada at the selftest commit) changed to key. */
const KESTREL_FONT = (key) => E1('assets/js/tenants.js', "      colors: { primary: '#006C95', accent: '#77B6CA' },\n      font: 'brygada',", `      colors: { primary: '#006C95', accent: '#77B6CA' },\n      font: '${key}',`);
/** A type pair added to brand.js FONTS after the last one, on the self-serve edition only (as 19-03 adds bonanova). */
const FONT_19 = (key, label) =>
  E1('assets/js/brand.js', "  // panel and control: the panel system's --radius-panel and --radius-inner", `  if (NS.EDITION && NS.EDITION.diy) FONTS.${key} = { label: '${label}', note: 'Stand-in', display: 'Georgia, serif', body: 'system-ui, sans-serif', css: [] };\n  // panel and control: the panel system's --radius-panel and --radius-inner`);
const ST19 = (name, kind, edits, o) => Object.assign({ name, kind, edits, part: 'investor-desktop', size: 'desktop', walks: [HOME], commit: SELFTEST_COMMIT_19 }, o || {});
const STANDINS_19 = [
  ST19('fault-area-figure', 'fault', [HOME_19(), E1('assets/js/portal.js', 'Contributed <b>${amt(x.paid)}</b>', 'Contributed <b>${amt(x.paid + 100)}</b>')]),
  ST19('fault-area-removed', 'fault', [HOME_19({ side: ['latest-offerings', 'company-overview'] })]),
  ST19('fault-block-invented', 'fault', [HOME_19({ blocks: [block19('text', 'b-text', '<p>Award-winning sponsor</p>')] })]),
  ST19('fault-block-vendor', 'fault', [HOME_19({ blocks: [block19('text', 'b-text', '<p>Signed with DocuSign</p>')] })]),
  ST19('fault-copy', 'fault', [HOME_19({ blocks: [block19('gallery', 'b-gal', `<figure><figcaption>${CAPTION}</figcaption></figure><button type="button" class="link-btn">See all 9 photos</button>`)] })]),
  ST19('fault-menu-tabs', 'fault', [HOME_19(), E1('assets/js/portal.js', MENU_BUTTON, ''), PHONE_NAV('tabs')], { part: 'investor-phone', size: 'phone' }),
  ST19('fault-managed', 'fault', [HOME_19({ blocks: [block19('gallery', 'b-gal', '<button type="button" class="link-btn">View all 9 photos</button>')] })], { walks: [at('investor', 'overview', 'index.html')] }),
  ST19('pass-reorder', 'control', [HOME_19({ main: ['account-notices', 'latest-updates', 'portfolio', 'investments'], side: ['company-overview', 'recent-documents', 'latest-offerings'] })], { rule: 'P19-AREA' }),
  ST19('pass-block', 'control', [HOME_19({ blocks: [block19('text', 'b-about', '<h2>Team</h2><p>${h(t.home.about)}</p>'), block19('gallery', 'b-gal', `<figure><figcaption>${CAPTION}</figcaption></figure><button type="button" class="link-btn">View all 9 photos</button><p>1 of 9</p>`)] })], { rule: 'P19-BLOCK' }),
  // B's phone tab strip (19-09 draws it from lookOf's default; here stored): no Menu, the menu's links on screen, Sign out
  // last, the compact lockup (name kept, tagline dropped). Faults: a link added, a link missing, the links reordered, a
  // lockup without the firm name.
  ST19('pass-oq4', 'control', STRIP_19(), { part: 'investor-phone', size: 'phone', rule: 'P19-OQ4' }),
  ST19('fault-strip-extra', 'fault', STRIP_19({ nav: E1('assets/js/portal.js', '${links}<a class="pt-nav-out" href="#sign-in">Sign out</a></nav>', '${links}<a href="#documents">Tax documents</a><a class="pt-nav-out" href="#sign-in">Sign out</a></nav>') }), { part: 'investor-phone', size: 'phone' }),
  ST19('fault-strip-missing', 'fault', STRIP_19({ nav: E1('assets/js/portal.js', '    const links = NAV.filter(([k]) => NS.views[k]).map(', "    const links = NAV.filter(([k]) => NS.views[k] && k !== 'updates').map(") }), { part: 'investor-phone', size: 'phone' }),
  ST19('fault-strip-order', 'fault', STRIP_19({ nav: E1('assets/js/portal.js', '    const links = NAV.filter(([k]) => NS.views[k]).map(', '    const links = NAV.filter(([k]) => NS.views[k]).reverse().map(') }), { part: 'investor-phone', size: 'phone' }),
  ST19('fault-lockup-name', 'fault', STRIP_19({ lock: '<span class="lockup"><span class="wm"><span class="wm-tag">${h(t.tagline)}</span></span></span>' }), { part: 'investor-phone', size: 'phone' }),
  // P19-FONT (19-03's one added type pair): the pair added after the last, self-serve only, PASSes; any other pair FAILs
  ST19('pass-font', 'control', [FONT_19('bonanova', 'Bona Nova & Hanken')], { part: 'console-desktop', walks: [at('admin', 'console-brand')], rule: 'P19-FONT' }),
  ST19('fault-font-other', 'fault', [FONT_19('lora', 'Lora & Inter')], { part: 'console-desktop', walks: [at('admin', 'console-brand')] }),
  // 19-03 also moves a firm that stored brygada to bonanova (self-serve): PASSes; moved to any other pair it FAILs
  ST19('pass-font-switch', 'control', [FONT_19('bonanova', 'Bona Nova & Hanken'), KESTREL_FONT('bonanova')], { part: 'console-desktop', walks: [at('admin', 'console-brand')], rule: 'P19-FONT' }),
  ST19('fault-font-switch-other', 'fault', [FONT_19('bonanova', 'Bona Nova & Hanken'), KESTREL_FONT('manrope')], { part: 'console-desktop', walks: [at('admin', 'console-brand')] })
];
/*
 * Plan 19-28's stand-ins (P19-LAYOUT). No layout exists at SELFTEST_COMMIT_19, so the control draws Home as a layout would:
 * body classes 'lay lay-cinematic', Home's sections reordered (main: Portfolio, Investments, the account notices, updates;
 * side: Recent documents, the company overview, Latest offerings), so the account heading (header.hm-head, part of the
 * frame record) stands apart from its notices, and a counter "01 of 03" beside the first investment; every figure and
 * action kept. Each fault is that control plus one more edit. layout-rows draws the Home investments table as labelled rows
 * (ruling B5): each investment under the label "Investment", then "Invested" and "Distributions" each on one line with its
 * figure, "Value" and "Time to exit" each beside its cell; the same figures and links.
 */
const LAY_HOME = E1(
  'assets/js/portal.js',
  HOME_TODAY,
  `            \${(document.body.classList.add('lay', 'lay-cinematic'), '')}${['portfolio', 'investments', 'account-notices', 'latest-updates'].map((a) => AREA_HTML[a]).join('\n            ')}\n          </div>\n          <aside class="hm-side">\n            ${['recent-documents', 'company-overview', 'latest-offerings'].map((a) => AREA_HTML[a]).join('\n            ')}\n          </aside>`
);
const HOME_ROW = '                (p) => `<tr>\n                <th scope="row"><a href';
const LAY_COUNTER = E1('assets/js/portal.js', HOME_ROW, '                (p, i) => `<tr>\n                <th scope="row">${i === 0 ? \'<p class="ip-count">01 of 03</p>\' : \'\'}<a href');
const LAY_CONTROL = [LAY_HOME, LAY_COUNTER];
const HOME_TABLE =
  "          ? `<div class=\"tbl-scroll\"><table class=\"tbl tbl-stack\">\n" +
  '            <thead><tr><th scope="col">Investment</th><th scope="col" class="num">Invested</th><th scope="col" class="num">Distributions</th><th scope="col" class="num">Value</th><th scope="col">Time to exit</th></tr></thead>\n' +
  '            <tbody>${v.active\n' +
  '              .map(\n' +
  '                (p) => `<tr>\n' +
  '                <th scope="row"><a href="#investment-${h(p.offering.id)}">${h(p.offering.name)}</a><span class="sub">${h(p.offering.type)}</span></th>\n' +
  '                <td class="num" data-label="Invested">${money(p.invested, p.offering)}</td>\n' +
  '                <td class="num" data-label="Distributions">${moneyc(p.received, p.offering)}</td>\n' +
  '                <td class="num" data-label="Value">${valueCell(p)}</td>\n' +
  '                <td class="col-hold" data-label="Time to exit">${holdBar(p.exit)}</td>\n' +
  '              </tr>`\n' +
  '              )\n' +
  "              .join('')}</tbody></table></div>`\n";
const HOME_ROWS =
  '          ? `<div class="ip-rows">${v.active\n' +
  '              .map(\n' +
  '                (p) => `<div class="ip-row">\n' +
  '                <p class="ip-lab">Investment</p><a href="#investment-${h(p.offering.id)}">${h(p.offering.name)}</a><span class="sub">${h(p.offering.type)}</span>\n' +
  '                <p>Invested <b>${money(p.invested, p.offering)}</b></p>\n' +
  '                <p>Distributions <b>${moneyc(p.received, p.offering)}</b></p>\n' +
  '                <p class="ip-lab">Value</p><div>${valueCell(p)}</div>\n' +
  '                <p class="ip-lab">Time to exit</p><div>${holdBar(p.exit)}</div>\n' +
  '              </div>`\n' +
  '              )\n' +
  "              .join('')}</div>`\n";
const LAY = (name, kind, more, o) => ST19(name, kind, LAY_CONTROL.concat(more || []), o);
const STANDINS_28 = [
  LAY('layout-control', 'control', [], { rule: 'P19-LAYOUT' }),
  ST19('layout-rows', 'control', [LAY_HOME, E1('assets/js/portal.js', HOME_TABLE, HOME_ROWS)], { rule: 'P19-LAYOUT' }),
  LAY('layout-figure', 'fault', [E1('assets/js/portal.js', 'Contributed <b>${amt(x.paid)}</b>', 'Contributed <b>${amt(x.paid + 100)}</b>')]),
  LAY('layout-action', 'fault', [E1('assets/js/portal.js', '<button class="link-btn notice-dismiss" type="button" data-action="notice-dismiss" data-id="${h(n.id)}">Dismiss</button>', '')]),
  LAY('layout-dropfig', 'fault', [E1('assets/js/portal.js', 'Distributed <b>${amt(x.dist)}</b>', 'Distributed')]),
  // the word on a line of its own inside the Portfolio heading, so only condition (3) catches it
  LAY('layout-word', 'fault', [E1('assets/js/portal.js', "${sec('Portfolio', '<a class=\"sec-link\" href=\"#investments\">View investments</a>')}", "${sec('Portfolio<br>Wealth', '<a class=\"sec-link\" href=\"#investments\">View investments</a>')}")]),
  LAY('layout-dropword', 'fault', [E1('assets/js/portal.js', "${sec('Recent documents', '<a class=\"sec-link\" href=\"#documents\">All documents</a>')}", '<a class="sec-link" href="#documents">All documents</a>')])
];
const stCache = {};
async function selftestTree(commit) {
  commit = commit || SELFTEST_COMMIT;
  if (!stCache[commit]) {
    const t = X.archiveTree(commit, 'p18-selftest-');
    made.push(t);
    const srv = await X.serveDir(t.dir);
    stCache[commit] = { name: 'selftest tree', dir: t.dir, origin: srv.origin, srv };
  }
  return stCache[commit];
}
async function standIn(st) {
  const src = await selftestTree(st.commit);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `p18-standin-${st.name}-`));
  const t = { dir, made: true };
  made.push(t);
  fs.cpSync(src.dir, dir, { recursive: true });
  for (const e of st.edits) {
    const f = path.join(dir, e.file);
    const text = fs.readFileSync(f, 'utf8');
    const n = text.split(e.from).length - 1;
    if (n !== 1 && !(st.once && n > 1)) throw new Error(`stand-in ${st.name}: "${e.from.slice(0, 60)}" is in ${e.file} ${n} times, not once`);
    fs.writeFileSync(f, text.replace(e.from, e.to));
  }
  const srv = await X.serveDir(dir);
  return {
    tree: { name: `stand-in ${st.name}`, dir, origin: srv.origin },
    close: async () => {
      await srv.close();
      X.removeTree(t);
    }
  };
}
async function selftest({ check, S }) {
  S18.navLegacySelftest19(check);
  // fix-gate19a: P19-NOTICE-PIC (19-47) and P14-11-DOT (14-11) stand-ins
  S18.noticeDotSelftest19(check);
  // fix-p17-records: P17-CRM (17-05, 17-04) stand-ins
  S18.crmSelftest17(check);
  // fix-letterbox-records: P01.4-19-COMB (01.4-19) stand-ins
  S18.combSelftest014(check);
  S18.studioHonourSelftest19(check);
  for (const st of STANDINS.concat(STANDINS_19, STANDINS_28)) {
    let si = null;
    try {
      const src = await selftestTree(st.commit);
      si = await standIn(st);
      const walks = st.dialogs ? [dialogsWalk('diy', st.dialogs)] : st.walks;
      const res = await sameWalk(check, S, st.part, st.size, walks, { base: src, plan: si.tree, quiet: true, noVendorCheck: true });
      const failed = res.filter((r) => !r.res.ok);
      if (st.kind === 'fault') check(`fault ${st.name} caught${st.dialogs ? ` in ${st.part}` : ''}: ${failed.length ? failed[0].line : `nothing failed (${res.map((r) => r.line).join(' / ')})`}`, failed.length > 0 && res.length > 0);
      else {
        const used = res.some((r) => r.res.ok && (r.res.applied || []).indexOf(st.rule) >= 0);
        check(`control ${st.name} passes (${st.rule}): ${res.map((r) => r.line).join(' / ')}`, res.length > 0 && !failed.length && used);
      }
    } catch (e) {
      check(`stand-in ${st.name} ran`, false, String(e && e.message ? e.message : e));
    } finally {
      if (si) await si.close();
    }
  }
}

/* ---------- parts ---------- */
/** P18_DIALOGS_ONLY=<file#nth,...>: a debugging run of some rows only; such a run can never pass. */
function debugRows(check) {
  const v = process.env.P18_DIALOGS_ONLY;
  if (!v) return undefined;
  check(`a run restricted to the DIALOGS rows ${v} (P18_DIALOGS_ONLY) is for debugging and never passes`, false);
  return v.split(',').map((x) => x.trim());
}
L.runParts(
  {
    selftest,
    'console-desktop': ({ check, S }) => sameWalk(check, S, 'console-desktop', 'desktop', [CONSOLE], { min: 20 }),
    'console-phone': ({ check, S }) => sameWalk(check, S, 'console-phone', 'phone', [CONSOLE], { min: 20 }),
    'managed-desktop': ({ check, S }) => sameWalk(check, S, 'managed-desktop', 'desktop', [MANAGED], { min: 10 }),
    'managed-phone': ({ check, S }) => sameWalk(check, S, 'managed-phone', 'phone', [MANAGED], { min: 10 }),
    'investor-desktop': ({ check, S }) => sameWalk(check, S, 'investor-desktop', 'desktop', [investorWalk('diy.html'), investorWalk('index.html')], { min: 16 }),
    'investor-phone': ({ check, S }) => sameWalk(check, S, 'investor-phone', 'phone', [investorWalk('diy.html'), investorWalk('index.html')], { min: 18 }),
    'flows-desktop': ({ check, S }) => sameWalk(check, S, 'flows-desktop', 'desktop', [flowsWalk()], { min: 15 }),
    'flows-phone': ({ check, S }) => sameWalk(check, S, 'flows-phone', 'phone', [flowsWalk()], { min: 15 }),
    'dialogs-desktop': ({ check, S }) => dialogsPart(check, S, 'desktop', debugRows(check)),
    'dialogs-phone': ({ check, S }) => dialogsPart(check, S, 'phone', debugRows(check))
  },
  { name: 'SAME SCREENS', unit: 'parts', flag: '--only', browser: true }
);
