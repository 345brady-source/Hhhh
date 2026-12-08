// gate: browser
// last "MANAGED SAME 19: PASS (parts run: 4)"
// MANAGED SAME 19 (plan 19-01, BR-01): the managed edition (index.html) on the plan's start commit (P19_BASE_COMMIT) and on
// this tree, under the same frozen clock (2026-12-07) and seeded random numbers, screen by screen: the same text (X.record,
// ids and origins masked), the same computed style on every element (every property of getComputedStyle, in DOM order) and
// the same text in style#cv-brand-tokens. Both trees are served in one process (X.serveDir for the base, the check server for
// this tree).
//   files      index.html byte-identical to the base commit's; every file its script and link tags name was already on the
//              base commit (index.html loads no phase 19 file)
//   investor   index.html as the sample investor: every tab, one investment, preferences, the menu opened (phone), sign-in,
//              an invitation's first step, the activation page; 1280x800 and 390x844
//   console    index.html as Carrow & Vale staff: every menu page in menu order, and Portal and brand; 1280x800 and 390x844
//   selftest   stand-ins built from P19_SELFTEST_COMMIT (default this plan's start commit), one change each, compared with
//              that commit: a word in portal.js's managed sign-in, a colour in portal.css used by managed, a new token in the
//              cv-brand-tokens text must each FAIL naming the screen; a body.edition-diy rule must PASS, and the same stand-in
//              compared on diy.html (the --edition diy comparison) must FAIL naming its screen
//   --edition diy  the investor and console parts on diy.html instead (the sample admin for the console); last line
//              "EDITION SAME 19 (diy): PASS (parts run: 2)"
//   P19_BASE_COMMIT=<commit> NODE_PATH=$(npm root -g) node managed-same19.js [--edition diy] [--only files,investor,...]
// Without P19_BASE_COMMIT every comparing part FAILs (a check that cannot name its base never passes).
const fs = require('fs');
const path = require('path');
const cp = require('child_process');
const Y = require('./lib19.js');
const X = Y.X;
const L = X.L;
const T = X.T;
const S18 = X.S18;

const DAY = '2026-12-07';
const SELFTEST_COMMIT = process.env.P19_SELFTEST_COMMIT || 'a47c2ba34e6ba5cb818e589281041cfaf483ec65';
const argv = process.argv.slice(2);
const EDITION = argv.indexOf('--edition') >= 0 ? argv[argv.indexOf('--edition') + 1] : 'managed';
if (['managed', 'diy'].indexOf(EDITION) < 0) {
  console.log(`FAIL --edition must be managed or diy, not ${EDITION}`);
  process.exit(1);
}
const PAGE = EDITION === 'diy' ? 'diy.html' : 'index.html';
const made = [];
process.on('exit', () => made.forEach((t) => X.removeTree(t)));

/* ---------- trees ---------- */
const BASE_COMMIT = process.env.P19_BASE_COMMIT || '';
let baseP = null;
function base() {
  if (!baseP)
    baseP = (async () => {
      if (!BASE_COMMIT) throw new Error('no base: set P19_BASE_COMMIT to the plan\'s start commit');
      delete process.env.P18_BASE;
      process.env.P18_BASE_COMMIT = BASE_COMMIT;
      const t = X.baseRoot();
      made.push(t);
      const srv = await X.serveDir(t.dir);
      return { name: 'base tree', dir: t.dir, origin: srv.origin };
    })();
  return baseP;
}
const here = (S) => ({ name: 'this tree', dir: X.ROOT, origin: S.origin });

/* ---------- steps ---------- */
const ev = (W, fn, arg) => W.fr.evaluate(fn, arg === undefined ? null : arg);
const route = async (W, h, wait) => {
  await W.fr.evaluate((h) => (location.hash = h), h);
  await W.fr.waitForTimeout(wait || 500);
};
async function press(W, sel) {
  const l = W.fr.locator(sel).first();
  try {
    if (!(await l.count())) return false;
    await l.scrollIntoViewIfNeeded({ timeout: 5000 });
    if (W.size === 'phone') await l.tap({ timeout: 8000 });
    else await l.click({ timeout: 8000 });
    await W.fr.waitForTimeout(400);
    return true;
  } catch (e) {
    return false;
  }
}
const miss = (W, key, why) => (W.errors[key] = why);

/* ---------- one screen ---------- */
/** Runs in the frame: every element in DOM order with a hash of all its computed properties, a hash per property across
 *  the elements, and the text of style#cv-brand-tokens. */
function styleDigest() {
  const fnv = (h, s) => {
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h;
  };
  const els = Array.from(document.querySelectorAll('*'));
  const first = getComputedStyle(document.documentElement);
  const props = [];
  for (let i = 0; i < first.length; i++) props.push(first[i]);
  // Chromium lists the custom properties in an order that differs between two loads of the same page: names sorted
  props.sort();
  const per = props.map(() => 2166136261);
  const paths = [];
  const hashes = [];
  const pathOf = new Map();
  for (const el of els) {
    const p = pathOf.get(el.parentElement) || '';
    let tag = el.tagName.toLowerCase();
    if (el.id) tag += '#' + el.id;
    else if (typeof el.className === 'string' && el.className.trim()) tag += '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.');
    const me = p ? p + ' > ' + tag : tag;
    pathOf.set(el, me);
    paths.push(me);
    const s = getComputedStyle(el);
    let h = 2166136261;
    for (let i = 0; i < props.length; i++) {
      let v = s.getPropertyValue(props[i]);
      // each tree is served from its own port: a resolved url() names it
      if (v.indexOf('url(') >= 0) v = v.split(location.origin).join('ORIGIN').replace(/blob:[^)"']+/g, 'blob:');
      h = fnv(h, v + '\u0001');
      per[i] = fnv(per[i], v + '\u0001');
    }
    hashes.push(h);
  }
  const tok = document.getElementById('cv-brand-tokens');
  return { paths, hashes, props, per, tokens: tok ? tok.textContent : null };
}
async function settle(W) {
  await W.fr.waitForFunction(() => !document.querySelector('#view .rb-wait, #view [aria-busy="true"]'), null, { timeout: 15000 }).catch(() => {});
  // a note (app.js toast) fades out by its own timer, so a screen is read once none is showing (each lasts 4.2 s)
  await W.fr.waitForFunction(() => !document.querySelector('#toasts .toast'), null, { timeout: 15000 }).catch(() => {});
  await W.fr
    .evaluate(async () => {
      const t = (ms) => new Promise((r) => setTimeout(r, ms));
      await Promise.race([document.fonts ? document.fonts.ready : null, t(5000)]);
      const imgs = Array.from(document.images).filter((i) => !i.complete);
      await Promise.race([Promise.all(imgs.map((i) => new Promise((r) => (i.onload = i.onerror = r)))), t(5000)]);
      const anims = document.getAnimations().filter((a) => {
        const tm = a.effect && a.effect.getComputedTiming ? a.effect.getComputedTiming() : {};
        return tm.iterations !== Infinity && a.playState === 'running';
      });
      await Promise.race([Promise.all(anims.map((a) => a.finished.catch(() => {}))), t(5000)]);
    })
    .catch(() => {});
}
async function rec(W, key) {
  if (W.records[key]) {
    let n = 2;
    while (W.records[`${key} (${n})`]) n++;
    key = `${key} (${n})`;
  }
  try {
    await settle(W);
    const r = await X.record(W.fr, { key, size: W.size });
    const st = await W.fr.evaluate(styleDigest);
    W.records[key] = { record: r, style: st };
  } catch (e) {
    W.errors[key] = String(e && e.message ? e.message : e).split('\n')[0].slice(0, 200);
  }
}

/* ---------- walks ---------- */
const edOf = (page) => (page === 'index.html' ? 'managed' : 'diy');
function investorWalk(page, only) {
  const ed = edOf(page);
  return async (W) => {
    await T.sample(W.fr, { role: 'investor' });
    await route(W, 'overview');
    if (only) {
      // the selftest's two screens
      await rec(W, `${ed} investor overview`);
      await route(W, 'sign-in');
      await rec(W, `${ed} investor sign-in`);
      return;
    }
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
    if (tabs.indexOf('preferences') < 0 && (await ev(W, () => !!window.CVPortal.views.preferences))) {
      await route(W, 'preferences');
      await rec(W, `${ed} investor preferences`);
    }
    if (W.size === 'phone') {
      await route(W, 'overview');
      if (await press(W, '[data-action="nav-toggle"]')) await rec(W, `${ed} investor menu open`);
      else miss(W, `${ed} investor menu open`, 'the Menu button could not be pressed');
      await press(W, '[data-action="nav-toggle"]');
    }
    await route(W, 'sign-in');
    await rec(W, `${ed} investor sign-in`);
    if (ed === 'diy') {
      // an invitation's first step (self-serve): a new invitation (the same on both trees), opened by its link
      const oid = await ev(W, () => window.CVPortal.state.ws.offerings[0].id);
      const who = await L.createInvitation(W.fr, { name: 'Leopold Asante-Ferreira', email: 'leopold.asante@example.com', type: 'individual', offeringId: oid });
      await route(W, 'invite-' + who.token, 900);
      const form = await W.fr.waitForSelector('.ivf-form', { timeout: 20000 }).then(() => true, () => false);
      if (form) await rec(W, `${ed} invitation first step`);
      else miss(W, `${ed} invitation first step`, 'the invitation link opened no onboarding form');
    } else {
      // an invitation's first step (managed: the invitation link is self-serve only, onboarding.js views.invite): the
      // invited investor's "First time here? Activate your account" on the sign-in page, pressed
      const go = await press(W, '[data-action="activate"]');
      const form = go && (await W.fr.waitForSelector('#view .ob-form', { timeout: 20000 }).then(() => true, () => false));
      if (form) await rec(W, `${ed} invitation first step`);
      else miss(W, `${ed} invitation first step`, go ? 'Activate your account opened no onboarding form' : 'the sign-in page has no Activate your account');
    }
    // the activation page: an investor on file who has not activated
    if (!(await W.fr.locator('#demo-role').count())) await route(W, 'console', 700);
    const notDone = await ev(W, () => (window.CVPortal.state.ws.investors.find((i) => i.onboarding && i.onboarding.status !== 'complete' && !i.invitationId) || window.CVPortal.state.ws.investors.find((i) => i.onboarding && i.onboarding.status !== 'complete') || {}).id || '');
    if (notDone) {
      await T.sample(W.fr, { role: 'investor', investor: notDone });
      await W.fr.waitForTimeout(500);
      await rec(W, `${ed} activation`);
    } else miss(W, `${ed} activation`, 'the sample has no investor still to activate');
  };
}
function consoleWalk(page) {
  const ed = edOf(page);
  const role = ed === 'managed' ? 'staff' : 'admin';
  return async (W) => {
    await T.sample(W.fr, { role });
    const pages = await ev(W, () => Array.from(document.querySelectorAll('.cs-nav nav a[href^="#console"]')).map((a) => a.getAttribute('href').slice(1)).filter((h, i, a) => a.indexOf(h) === i));
    if (!pages.length) miss(W, `${ed} ${role} console menu`, 'the console menu lists no page');
    for (const h of pages) {
      await route(W, h);
      await rec(W, `${ed} ${role} ${h}`);
    }
    if (pages.indexOf('console-brand') < 0) {
      await route(W, 'console-brand');
      await rec(W, `${ed} ${role} console-brand`);
    }
  };
}

/** Open `page` on `tree` at `size` with the frozen clock and run walk(W). */
async function onTree(S, tree, size, page, walk) {
  const { A, fr } = await X.framedAt(S, size, { root: tree.dir, origin: tree.origin, page, freeze: DAY });
  const W = { S, A, fr, size, page, tree, records: {}, errors: {} };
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

/* ---------- comparison ---------- */
const BLOB_RE = /blob:[^\s"')]+/g;
const normText = (s) =>
  String(s)
    .replace(S18.ID_RE, '<id>')
    .replace(S18.HASH_TOKEN_RE, (m) => m.replace(/[A-Za-z0-9_-]{16,}/g, '<token>'))
    .replace(S18.ORIGIN_RE, 'http://origin.example')
    .replace(BLOB_RE, 'blob:<url>');
/** The record as lines to compare: the frame's and the content's lines, then actions, heads and charts. */
function recordLines(r) {
  const out = [];
  (r.frame.lines || []).forEach((l) => out.push('frame line: ' + l));
  (r.content.lines || []).forEach((l) => out.push('line: ' + l));
  (r.frame.actions || []).forEach((a) => out.push('frame action: ' + JSON.stringify(a)));
  (r.content.actions || []).forEach((a) => out.push('action: ' + JSON.stringify(a)));
  (r.heads || []).forEach((h) => out.push('heading: ' + JSON.stringify(h)));
  (r.charts || []).forEach((c) => out.push('chart: ' + JSON.stringify(c)));
  out.push('dialog: ' + JSON.stringify(!!r.dialog));
  return out.map(normText);
}
/** { ok, why } for one screen: text, computed style on every element, and the cv-brand-tokens text. */
function compareScreen(b, p) {
  if (!b || !p) return { ok: false, why: `recorded on ${b ? 'the base tree' : 'this tree'} only` };
  const why = [];
  const lb = recordLines(b.record);
  const lp = recordLines(p.record);
  if (JSON.stringify(lb) !== JSON.stringify(lp)) {
    let i = 0;
    while (i < lb.length && i < lp.length && lb[i] === lp[i]) i++;
    why.push(`text differs at item ${i + 1}: base ${JSON.stringify((lb[i] || '(none)').slice(0, 140))} / this tree ${JSON.stringify((lp[i] || '(none)').slice(0, 140))}`);
  }
  const sb = b.style;
  const sp = p.style;
  if (sb.paths.length !== sp.paths.length || sb.paths.some((x, i) => x !== sp.paths[i])) {
    let i = 0;
    while (i < sb.paths.length && i < sp.paths.length && sb.paths[i] === sp.paths[i]) i++;
    why.push(`elements differ at element ${i + 1} of ${sb.paths.length}/${sp.paths.length}: base ${sb.paths[i] || '(none)'} / this tree ${sp.paths[i] || '(none)'}`);
  } else {
    const i = sb.hashes.findIndex((h, k) => h !== sp.hashes[k]);
    if (i >= 0) {
      const props =
        JSON.stringify(sb.props) === JSON.stringify(sp.props)
          ? sb.props.filter((x, k) => sb.per[k] !== sp.per[k])
          : sp.props.filter((x) => sb.props.indexOf(x) < 0).map((x) => `+${x}`).concat(sb.props.filter((x) => sp.props.indexOf(x) < 0).map((x) => `-${x}`), sb.props.length === sp.props.length && sb.props.every((x) => sp.props.indexOf(x) >= 0) ? ['(the same properties in another order)'] : []);
      const n = sb.hashes.filter((h, k) => h !== sp.hashes[k]).length;
      why.push(`computed style differs on ${n} elements, first ${sb.paths[i]} (properties: ${props.slice(0, 6).join(', ')}${props.length > 6 ? ' …' : ''})`);
    }
  }
  if (sb.tokens !== sp.tokens) why.push(`style#cv-brand-tokens text differs (base ${sb.tokens === null ? 'none' : sb.tokens.length + ' characters'}, this tree ${sp.tokens === null ? 'none' : sp.tokens.length + ' characters'})`);
  return { ok: why.length === 0, why: why.join('; ') };
}
/** The same walk on the base tree and on this tree at `size`; every screen compared, one PASS or FAIL line each. */
async function sameWalk(check, S, size, walk, min) {
  const B = await base();
  const P = here(S);
  const wb = await onTree(S, B, size, PAGE, walk);
  const wp = await onTree(S, P, size, PAGE, walk);
  const errKeys = Object.keys(wb.errors).concat(Object.keys(wp.errors)).filter((k, i, a) => a.indexOf(k) === i);
  errKeys.forEach((k) => check(X.mask(`${size} ${k}: not recorded (base tree: ${wb.errors[k] || 'recorded'}; this tree: ${wp.errors[k] || 'recorded'})`), false));
  const keys = Object.keys(wb.records).concat(Object.keys(wp.records).filter((k) => !wb.records[k]));
  let vendorNote = '';
  for (const k of keys) {
    if (errKeys.indexOf(k) >= 0) continue;
    const r = compareScreen(wb.records[k], wp.records[k]);
    check(X.mask(`${size} ${k}${r.ok ? '' : ': ' + r.why}`), r.ok);
    if (wb.records[k] && wp.records[k]) {
      const txt = (x) => x.record.frame.lines.concat(x.record.content.lines).join('\n');
      const nb = X.noVendor(txt(wb.records[k])).hits;
      const np = X.noVendor(txt(wp.records[k])).hits;
      const fresh = np.filter((x) => nb.indexOf(x) < 0);
      if (fresh.length) check(X.mask(`${size} ${k}: a vendor, model or library name or the forbidden word this tree adds: ${JSON.stringify(fresh.slice(0, 4))}`), false);
      else if (np.length && !vendorNote) vendorNote = X.mask(`NOTE ${size} the base tree shows the same vendor or product words (the managed edition is Carrow & Vale's own; nothing new here), e.g. on ${k}: ${JSON.stringify(np.slice(0, 2))}`);
    }
  }
  if (vendorNote) console.log(vendorNote);
  const nurl = (u) => String(u).replace(S18.ORIGIN_RE, 'http://origin.example');
  const baseOut = wb.outside.map(nurl);
  const newOut = wp.outside.map(nurl).filter((u) => baseOut.indexOf(u) < 0);
  check(`${size} no request outside the page's origin that the base tree does not make (${keys.length} screens)`, newOut.length === 0, newOut.slice(0, 6));
  const nerr = (e) => normText(e);
  const baseErr = wb.pageErrors.map(nerr);
  const freshErr = wp.pageErrors.map(nerr).filter((e) => baseErr.indexOf(e) < 0);
  check(`${size} no script error on this tree that the base tree does not have`, freshErr.length === 0, freshErr.slice(0, 4));
  check(`${size} screens recorded on both trees: ${keys.length} (at least ${min})`, keys.length >= min, keys);
}

/* ---------- parts ---------- */
function applyEdit(dir, file, from, to, after) {
  const p = path.join(dir, file);
  const s = fs.readFileSync(p, 'utf8');
  const at = after ? s.indexOf(after) : 0;
  const i = at < 0 ? -1 : s.indexOf(from, at);
  if (i < 0) throw new Error(`stand-in: ${file} does not hold ${JSON.stringify(from)}${after ? ` after ${JSON.stringify(after)}` : ''}`);
  fs.writeFileSync(p, s.slice(0, i) + to + s.slice(i + from.length));
}
const STANDINS = [
  { key: 'word', what: "a word in portal.js's managed sign-in", edit: (d) => applyEdit(d, 'assets/js/portal.js', 'Need help signing in?', 'Need help signing on?', 'function managedSignIn'), expect: 'fail', screen: /sign-in/ },
  { key: 'colour', what: 'a colour in portal.css used by managed (.pt-nav a)', edit: (d) => applyEdit(d, 'assets/css/portal.css', 'color: var(--nav-fg); text-decoration: none;', 'color: #123456; text-decoration: none;', '.pt-nav a {'), expect: 'fail', screen: /overview/ },
  { key: 'token', what: 'a new token in the cv-brand-tokens text', edit: (d) => applyEdit(d, 'assets/js/brand.js', '--display-weight:${', '--p19-standin:1px;--display-weight:${'), expect: 'fail', screen: /./ },
  { key: 'diy', what: 'a body.edition-diy rule only', edit: (d) => fs.appendFileSync(path.join(d, 'assets/css/portal.css'), '\nbody.edition-diy .pt-nav a { color: #123456; }\n'), expect: 'pass' }
];
async function selftest({ check, S }) {
  const t = X.archiveTree(SELFTEST_COMMIT, 'p19-selftest-base-');
  made.push(t);
  const srv = await X.serveDir(t.dir);
  const B = { name: 'selftest base', dir: t.dir, origin: srv.origin };
  const walkOn = async (tree, page) => onTree(S, tree, 'desktop', page, investorWalk(page, true));
  const baseManaged = await walkOn(B, 'index.html');
  let baseDiy = null;
  for (const sd of STANDINS) {
    const st = X.archiveTree(SELFTEST_COMMIT, `p19-standin-${sd.key}-`);
    made.push(st);
    sd.edit(st.dir);
    const ss = await X.serveDir(st.dir);
    const P = { name: `${sd.key} stand-in`, dir: st.dir, origin: ss.origin };
    const got = await walkOn(P, 'index.html');
    const res = Object.keys(baseManaged.records).map((k) => ({ key: k, r: compareScreen(baseManaged.records[k], got.records[k]) }));
    const failed = res.filter((x) => !x.r.ok);
    const okRun = Object.keys(got.errors).length === 0 && Object.keys(baseManaged.errors).length === 0 && res.length === 2;
    failed.forEach((x) => console.log(`${sd.key} stand-in FAIL ${x.key}: ${x.r.why}`));
    if (sd.expect === 'fail') check(`the ${sd.key} stand-in (${sd.what}) FAILs naming its screen`, okRun && failed.some((x) => sd.screen.test(x.key)), { errors: got.errors, failed: failed.map((x) => x.key) });
    else {
      check(`the ${sd.key} stand-in (${sd.what}) PASSes the managed comparison`, okRun && failed.length === 0, { errors: got.errors, failed: failed.map((x) => x.key) });
      if (!baseDiy) baseDiy = await walkOn(B, 'diy.html');
      const gd = await walkOn(P, 'diy.html');
      const rd = Object.keys(baseDiy.records).map((k) => ({ key: k, r: compareScreen(baseDiy.records[k], gd.records[k]) }));
      const fd = rd.filter((x) => !x.r.ok);
      fd.forEach((x) => console.log(`diy stand-in FAIL ${x.key}`));
      check(`the ${sd.key} stand-in compared with --edition diy FAILs naming its screen`, Object.keys(gd.errors).length === 0 && fd.some((x) => /^diy investor overview/.test(x.key)), { errors: gd.errors, failed: fd.map((x) => x.key) });
    }
  }
}

async function files({ check }) {
  if (!BASE_COMMIT) return check('the base commit is named (P19_BASE_COMMIT)', false);
  const git = (args) => cp.execFileSync('git', ['-C', X.ROOT].concat(args), { maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'pipe'] });
  const now = fs.readFileSync(path.join(X.ROOT, 'index.html'));
  const then = git(['show', `${BASE_COMMIT}:index.html`]);
  check(`index.html byte-identical to the base commit ${BASE_COMMIT.slice(0, 12)} (${now.length} bytes)`, Buffer.compare(now, then) === 0, { now: now.length, base: then.length });
  const refs = [];
  const re = /<(?:script|link)\b[^>]*?\b(?:src|href)\s*=\s*["']([^"']+)["']/gi;
  let m;
  while ((m = re.exec(now.toString('utf8')))) {
    const r = m[1].replace(/[?#].*$/, '');
    if (!/^(?:[a-z]+:|\/\/)/i.test(r) && refs.indexOf(r) < 0) refs.push(r);
  }
  const fresh = refs.filter((r) => {
    try {
      git(['cat-file', '-e', `${BASE_COMMIT}:${r.replace(/^\.?\//, '')}`]);
      return false;
    } catch (e) {
      return true;
    }
  });
  check(`index.html names ${refs.length} files in its script and link tags, every one already on the base commit (no phase 19 file)`, refs.length > 20 && fresh.length === 0, fresh);
}
const investor = ({ check, S }) =>
  (async () => {
    for (const size of ['desktop', 'phone']) await sameWalk(check, S, size, investorWalk(PAGE), 9);
  })();
const consoleP = ({ check, S }) =>
  (async () => {
    for (const size of ['desktop', 'phone']) await sameWalk(check, S, size, consoleWalk(PAGE), 10);
  })();

const NAME = EDITION === 'diy' ? 'EDITION SAME 19 (diy)' : 'MANAGED SAME 19';
const PARTS = EDITION === 'diy' ? { investor, console: consoleP } : { files, investor, console: consoleP, selftest };
L.runParts(PARTS, { name: NAME, browser: true });
