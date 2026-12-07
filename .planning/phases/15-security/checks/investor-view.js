// gate: node
// last "INVESTOR VIEW: PASS (cases run: 3)"
// The signed-in investor's part of the workspace (plan 15-15, SE-03, SE-07, D-03) against the portal as it really
// loads. No browser.
//   node investor-view.js [--case equal,alone,co] [--drop <section>]
// The portal's own scripts run in Node through phase 11's loader (load11.js, edition 'diy', today 2026-12-01);
// assets/js/investor-view.js is the file the server itself uses.
// Cases:
//   equal  for every sample firm (sampleWorkspaces(NS)) and every investor of it: with state.role 'investor' and
//          state.viewer the investor, the text of every portal view's render() (tags removed, whitespace collapsed) is
//          the same with NS.state.ws the whole workspace and with project(ws, { investorId }). The views are the routes
//          portal.js registers (read from its text); 'investment' is rendered for each offering the investor holds and
//          'subscribe' for each Raising offering, the others with no parameter. 'sign-in' is the page before anyone signs
//          in: it reads the whole register (the demo's "Activate your account" names the first investor whose onboarding
//          is not complete), so it is never rendered from a part and is listed, not compared (BEFORE_SIGN_IN).
//   alone  for every sample investor's part: the values at the keys keysDeep finds that hold ids (id, investorId and
//          any key ending in Id) include no other investor's id, compared as exact values; no string value anywhere in
//          the part equals another investor's name, email, routing or account number (a value the investor's own record
//          also holds, such as a bank's routing number both use, is the investor's own). Never a substring test.
//   co     a sample account given a co-investor and a signed W-9 (a Tax document from a completed tax envelope, and the
//          record's taxCert): the co-investor's part has a { taxFormOnFile: true } entry and no file id of the W-9 at any
//          id-holding key or as any string; the main investor's part keeps the document.
// --drop <section> leaves that section out of every part this check makes (the proof that "equal" can fail).
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const L6 = require('../../06-onboarding-forms-w-9-and-w-8-collected-in-the-investor-onboa/checks/lib.js');
// The loader is required inside each case, so a missing or broken loader is a FAIL line of that case.
const LD = () => require('../../11-fund-accounting-and-cpa-year-end-package/checks/load11.js');

const ROOT = path.resolve(__dirname, '..', '..', '..', '..');
const TODAY = '2026-12-01';
const argv = process.argv.slice(2);
const DROP = argv.indexOf('--drop') >= 0 ? String(argv[argv.indexOf('--drop') + 1] || '') : '';

/** Views shown before anyone signs in: never rendered from an investor's part. */
const BEFORE_SIGN_IN = ['sign-in'];

let loaded = null;
/** The portal in Node, the part's file and the server test helpers, loaded once for all cases. */
async function portal() {
  if (!loaded) {
    const ld = LD();
    const NS = ld.loadPortal(ROOT, { today: TODAY, edition: 'diy' });
    const V = require(path.join(ROOT, 'assets/js/investor-view.js'));
    const H = await import(pathToFileURL(path.join(ROOT, 'server/test/helpers.mjs')).href);
    loaded = { NS, ld, V, H };
  }
  return loaded;
}
const clone = (x) => JSON.parse(JSON.stringify(x));
/** The part, with the --drop section left out. */
function partOf(V, ws, opts) {
  const p = V.project(ws, opts);
  if (DROP) delete p[DROP];
  return p;
}
/** The routes portal.js registers, read from its text. */
function portalViews() {
  const src = fs.readFileSync(path.join(ROOT, 'assets/js/portal.js'), 'utf8');
  const out = [];
  for (const m of src.matchAll(/\bNS\.views(?:\.([A-Za-z_$][\w$]*)|\[\s*['"]([\w-]+)['"]\s*\])\s*=(?!=)/g)) {
    const name = m[1] || m[2];
    if (out.indexOf(name) < 0) out.push(name);
  }
  return out;
}
const text = (html) =>
  String(html == null ? '' : html)
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
/** The values at the id-holding keys keysDeep finds (id, investorId, any key ending in Id). */
function idValues(v, out = []) {
  if (Array.isArray(v)) v.forEach((x) => idValues(x, out));
  else if (v && typeof v === 'object')
    for (const [k, x] of Object.entries(v)) {
      if ((k === 'id' || /Id$/.test(k)) && (typeof x === 'string' || typeof x === 'number')) out.push(String(x));
      idValues(x, out);
    }
  return out;
}
function strings(v, out = []) {
  if (Array.isArray(v)) v.forEach((x) => strings(x, out));
  else if (v && typeof v === 'object') Object.values(v).forEach((x) => strings(x, out));
  else if (typeof v === 'string') out.push(v);
  return out;
}
const personal = (inv) => {
  const bank = inv.payment && inv.payment.bank ? inv.payment.bank : {};
  return [inv.title, inv.contact, inv.email, bank.routing, bank.account].filter((x) => typeof x === 'string' && x);
};

const parts = {
  async equal({ check }) {
    const { NS, ld, V } = await portal();
    const views = portalViews().filter((n) => BEFORE_SIGN_IN.indexOf(n) < 0);
    check('portal.js registers views', views.length > 0, `${views.join(', ')}; not compared (shown before sign-in): ${BEFORE_SIGN_IN.join(', ')}`);
    const unknown = views.filter((n) => !NS.views[n] || typeof NS.views[n].render !== 'function');
    check('every registered view has a render()', !unknown.length, unknown.join(', '));
    const S = NS.state;
    const keep = { ws: S.ws, role: S.role, viewer: S.viewer, route: S.route, param: S.param };
    let compared = 0;
    const diffs = [];
    try {
      for (const ws of ld.sampleWorkspaces(NS)) {
        for (const inv of ws.investors) {
          const part = partOf(V, ws, { investorId: inv.id });
          const runs = [];
          for (const name of views) {
            if (name === 'investment') (inv.positions || []).forEach((p) => runs.push([name, p.offeringId]));
            else if (name === 'subscribe') ws.offerings.filter((o) => o.status === 'Raising').forEach((o) => runs.push([name, o.id]));
            else runs.push([name, undefined]);
          }
          for (const [name, param] of runs) {
            const render = (w) => {
              S.ws = clone(w);
              S.role = 'investor';
              S.viewer = inv.id;
              S.route = name;
              S.param = param;
              try {
                return text(NS.views[name].render(param));
              } catch (e) {
                return `THREW ${e && e.message}`;
              }
            };
            const whole = render(ws);
            const own = render(part);
            compared += 1;
            if (whole !== own) {
              let at = 0;
              while (at < whole.length && whole[at] === own[at]) at += 1;
              diffs.push(`${ws.tenant.id} ${inv.id} #${name}${param ? `/${param}` : ''}: "${whole.slice(Math.max(0, at - 40), at + 60)}" vs "${own.slice(Math.max(0, at - 40), at + 60)}"`);
            }
          }
        }
      }
    } finally {
      Object.assign(S, keep);
    }
    check(`every investor page reads the same from the part (${compared} renders)`, compared > 0 && !diffs.length, diffs.slice(0, 5).join(' | ') + (diffs.length > 5 ? ` (and ${diffs.length - 5} more)` : ''));
  },
  async alone({ check }) {
    const { NS, ld, V, H } = await portal();
    let n = 0;
    const bad = [];
    for (const ws of ld.sampleWorkspaces(NS)) {
      for (const inv of ws.investors) {
        const part = partOf(V, ws, { investorId: inv.id });
        n += 1;
        if (!H.keysDeep(part).length) bad.push(`${ws.tenant.id} ${inv.id}: keysDeep finds no key`);
        const ids = new Set(idValues(part));
        const vals = new Set(strings(part));
        const mine = new Set(personal(inv));
        for (const other of ws.investors) {
          if (other.id === inv.id) continue;
          if (ids.has(String(other.id))) bad.push(`${ws.tenant.id} ${inv.id}: holds the id ${other.id}`);
          for (const v of personal(other)) if (!mine.has(v) && vals.has(v)) bad.push(`${ws.tenant.id} ${inv.id}: holds a value of ${other.id}`);
        }
      }
    }
    check(`no part holds another investor's id, name, email, routing or account (${n} parts)`, n > 0 && !bad.length, bad.slice(0, 5).join(' | '));
  },
  async co({ check }) {
    const { NS, ld, V } = await portal();
    const ws = clone(ld.sampleWorkspaces(NS)[0]);
    const inv = ws.investors[0];
    inv.coInvestor = { first: 'Casey', last: 'Co', name: 'Casey Co', email: 'casey.co@investor.example', added: '2026-11-01' };
    ws.docs = (ws.docs || []).concat([{ id: 'doc-w9-check', title: 'Form W-9', cat: 'tax', date: '2026-10-01', envelopeId: 'env-w9-check', audience: 'investors', investors: [inv.id] }]);
    ws.envelopes = (ws.envelopes || []).concat([{ id: 'env-w9-check', kind: 'tax', status: 'completed', signers: [{ investorId: inv.id, name: inv.title }], signedDocId: 'doc-w9-check' }]);
    inv.taxCert = { form: 'W-9', fileId: 'doc-w9-check', envelopeId: 'env-w9-check' };
    const co = partOf(V, ws, { investorId: inv.id, co: true });
    const main = partOf(V, ws, { investorId: inv.id });
    check("the co-investor's part has the W-9 on file", (co.docs || []).some((d) => d && d.taxFormOnFile === true), '');
    check("the co-investor's part holds no file id of the W-9", !idValues(co).includes('doc-w9-check') && !strings(co).includes('doc-w9-check'), '');
    check("the main investor's part keeps the W-9", (main.docs || []).some((d) => d && d.id === 'doc-w9-check') && main.investors[0].taxCert.fileId === 'doc-w9-check', '');
  }
};

L6.runParts(parts, { name: 'INVESTOR VIEW', unit: 'cases', flag: '--case' });
