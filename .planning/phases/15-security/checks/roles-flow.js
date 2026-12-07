// gate: browser
// last "ROLES FLOW: PASS (parts run: 7)"
// Plan 15-08 (SE-05, SE-06, SE-13): the self-serve console by role. Each preview part opens diy.html (the no-server
// preview) with the Kestrel Bay sample, one invented investor paid by ACH (routing 500000005, account 000123456789), and
// walks the console as each role the demo bar's 'Signed in as' offers. Nothing typed is printed.
// Parts:
//   menus      each role at 1280 x 800 (and one role at 390 x 844 with touch): the menu's pages equal the pages
//              NS.roles.pageAccess gives the role (every page the Owner's menu has, less the hidden ones); edition.js's
//              labels equal roles.js's LABELS; a page the role only reads shows 'You can look at this page but not change
//              it.' once and no enabled action (each disabled one carries a sentence of REFUSALS); a page the role acts
//              on shows no such line
//   refused    Read-only and the Accountant: the first action of Investors, Notices and Offerings (where the role opens
//              the page) is disabled with REFUSALS.operate and, reached anyway, shows that sentence with nothing changed
//              in the workspace; Staff: the payment file's download (REFUSALS.pay) and an offering edit
//              (REFUSALS.configure); the Admin: billing's card (REFUSALS.account); the Owner: Investors' first action runs
//   masked     Staff, Read-only and the Accountant see the investor's account as '****6789' on the Investors page and in
//              the distribution's payment preview, and no page holds '000123456789'; the Owner builds the payment file and
//              its preview shows the full number
//   accountant the Accountant's menu is Overview, Offerings, Investors, Capital calls, Distributions, Documents, Tax
//              documents, Accounting, Reports, Audit and Filings; the Investors page shows no investor's email or phone; a
//              hidden page reached by its address shows REFUSALS.view
//   (refused, masked and accountant also run once at 390 x 844 with touch)
//   NODE_PATH=$(npm root -g) node roles-flow.js [--part menus,refused,masked,accountant] [--role owner,admin,team,readonly,accountant]
// The last line is "ROLES FLOW: PASS (parts run: N)" or "ROLES FLOW: FAIL (parts run: N) - <failed parts>".
process.env.GATE_FRESH = '1'; // every part runs each time
const path = require('path');
const fs = require('fs');
const Lib = require('../../06-onboarding-forms-w-9-and-w-8-collected-in-the-investor-onboa/checks/lib.js');
const { ROOT } = require('./lib15.js');

const R = require(path.join(ROOT, 'assets/js/roles.js'));
const ALL = ['owner', 'admin', 'team', 'readonly', 'accountant'];
const argv = process.argv.slice(2);
const ri = argv.indexOf('--role');
const ROLES = ri >= 0 ? String(argv[ri + 1] || '').split(',').map((x) => x.trim()).filter(Boolean) : ALL;
const BANNER = 'You can look at this page but not change it.';
const ROUTING = '500000005';
const ACCOUNT = '000123456789';
const DESK = { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 };
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true };
const OUT = path.join(Lib.OUT, 'roles-flow');
fs.mkdirSync(OUT, { recursive: true });
Lib.describeShots([[/\.png$/, 'A console page as the role in its name sees it.']]);

const wait = (page, ms) => page.waitForTimeout(ms || 300);
async function until(page, fn, arg, ms) {
  try {
    await page.waitForFunction(fn, arg, { timeout: ms || 15000 });
    return true;
  } catch (e) {
    return false;
  }
}

/** The preview with the Kestrel Bay sample and the invented ACH investor; the page signed in as the Owner. */
async function preview(S, ctx) {
  const A = await Lib.open(S, { context: ctx || DESK });
  const page = A.page;
  await page.goto(S.base);
  await page.evaluate(() => Object.keys(localStorage).forEach((k) => localStorage.removeItem(k)));
  await page.goto(S.base);
  await page.waitForSelector('[data-action=diy-sample][data-id=kestrel-bay]');
  await page.click('[data-action=diy-sample][data-id=kestrel-bay] >> nth=0');
  await page.waitForFunction(() => window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === 'kestrel-bay');
  const inv = await page.evaluate(
    ({ routing, account }) => {
      const NS = window.CVPortal;
      const ws = NS.state.ws;
      const inv = ws.investors.find((i) => i.onboarding && i.onboarding.status === 'complete') || ws.investors[0];
      inv.payment = { method: 'ach', bank: { holder: inv.title, routing, account, type: 'checking' } };
      NS.app.save(true);
      return { id: inv.id, title: inv.title, email: inv.email, phone: inv.phone || '' };
    },
    { routing: ROUTING, account: ACCOUNT }
  );
  await page.evaluate(() => (location.hash = 'console'));
  await wait(page, 500);
  return Object.assign(A, { inv });
}
/** 'Signed in as' in the demo bar. */
async function asRole(page, role) {
  await page.evaluate(() => (location.hash = 'console'));
  await page.waitForSelector('#demo-role', { timeout: 10000 });
  await page.selectOption('#demo-role', role);
  await wait(page, 500);
  await page.evaluate(() => document.querySelectorAll('#toasts .toast').forEach((n) => n.remove()));
}
async function openPage(page, key) {
  await page.evaluate((k) => (location.hash = k), key);
  await until(page, (k) => window.CVPortal.app.state.route === k && !!document.querySelector('#view .cs-main'), key, 8000);
  await wait(page, 400);
}
const menuKeys = (page) => page.evaluate(() => Array.from(document.querySelectorAll('.cs-nav nav a[href^="#"]')).map((a) => a.getAttribute('href').slice(1)));
const stateOf = (page) => page.evaluate(() => JSON.stringify(window.CVPortal.state.ws));
const toasts = (page) => page.evaluate(() => Array.from(document.querySelectorAll('#toasts .toast')).map((n) => n.textContent));
const clearToasts = (page) => page.evaluate(() => document.querySelectorAll('#toasts .toast').forEach((n) => n.remove()));

/** The controls of the view that change something: [data-action], [data-change], [data-bind] and form submit buttons. */
function controlsOf(page) {
  return page.evaluate(() => {
    const NS = window.CVPortal;
    const rule = (NS.app && NS.app.roleRule) || null;
    const safe = rule ? rule.READ_ONLY_SAFE.slice() : [];
    // a key that needs only a permission that reads, which the role has, only looks too
    const reads = ['view', 'personal', 'audit', 'reports'];
    if (rule) Object.keys(rule.ACTION_PERMISSION).forEach((k) => reads.indexOf(rule.ACTION_PERMISSION[k]) >= 0 && NS.roles.allows(NS.app.state.role, rule.ACTION_PERMISSION[k]) && safe.push(k));
    const out = [];
    const main = document.querySelector('#view .cs-main') || document.getElementById('view');
    main.querySelectorAll('[data-action],[data-change],[data-input],[data-bind],form[data-form] [type=submit],form[data-form] button:not([type])').forEach((el) => {
      const form = el.closest('form[data-form]');
      const key = el.getAttribute('data-action') || el.getAttribute('data-change') || el.getAttribute('data-input') || (el.hasAttribute('data-bind') ? 'bind:' + el.getAttribute('data-bind').split(':')[0] : '') || (form ? form.getAttribute('data-form') : '');
      const off = el.disabled || el.getAttribute('aria-disabled') === 'true' || !!el.closest('fieldset[disabled]');
      out.push({ key, safe: safe.indexOf(key) >= 0 || safe.indexOf(key.replace(/^bind:/, '')) >= 0, off, title: el.getAttribute('title') || '', tag: el.tagName });
    });
    return out;
  });
}
const SENTENCES = Object.values(R.REFUSALS);

/* ---------- menus ---------- */
async function menusFor(S, check, role, ctx, tag) {
  const A = await preview(S, ctx);
  const page = A.page;
  try {
    await asRole(page, 'owner');
    await openPage(page, 'console');
    const full = await menuKeys(page);
    check(`${tag} the Owner's menu lists the console's pages`, full.length >= 15, full);
    const labels = await page.evaluate(() => ({ e: window.CVPortal.EDITION.roleLabel, r: window.CVPortal.roles && window.CVPortal.roles.LABELS }));
    check(`${tag} edition.js's labels equal roles.js's LABELS`, !!labels.r && R.ROLES.every((k) => labels.e[k] === R.LABELS[k]), labels);
    await asRole(page, role);
    const now = await page.evaluate(() => window.CVPortal.app.state.role);
    check(`${tag} 'Signed in as' offers ${R.LABELS[role]} and signs in as it`, now === role, now);
    await openPage(page, 'console');
    const menu = await menuKeys(page);
    const want = full.filter((k) => R.pageAccess(role, k) !== 'hidden');
    check(`${tag} ${role}: the menu's pages equal pageAccess's non-hidden pages`, JSON.stringify(menu) === JSON.stringify(want), { menu, want });
    for (const k of menu) {
      await openPage(page, k);
      const mode = R.pageAccess(role, k);
      const text = await page.evaluate(() => document.getElementById('view').innerText);
      const n = text.split(BANNER).length - 1;
      const route = await page.evaluate(() => window.CVPortal.app.state.route);
      if (route !== k) {
        check(`${tag} ${role} ${k}: the page opens`, false, route);
        continue;
      }
      if (mode === 'read') {
        check(`${tag} ${role} ${k}: read page shows the line once`, n === 1, n);
        const cs = await controlsOf(page);
        const on = cs.filter((c) => !c.safe && !c.off);
        check(`${tag} ${role} ${k}: no enabled action (${cs.filter((c) => !c.safe).length} disabled)`, on.length === 0, on.slice(0, 8));
        const bad = cs.filter((c) => !c.safe && c.off && c.tag !== 'FORM' && SENTENCES.indexOf(c.title) < 0 && c.title !== '');
        check(`${tag} ${role} ${k}: each disabled action carries a sentence of the table`, bad.length === 0, bad.slice(0, 5));
      } else check(`${tag} ${role} ${k}: an act page shows no read-only line`, n === 0, n);
    }
    await page.screenshot({ path: path.join(OUT, `menus-${role}-${tag}.png`) });
    check(`${tag} ${role}: no page error`, A.errors.length === 0, A.errors);
  } finally {
    await A.context.close();
  }
}
async function menus({ check, S }) {
  for (const role of ROLES) await menusFor(S, check, role, DESK, 'desk');
  await menusFor(S, check, ROLES.indexOf('readonly') >= 0 ? 'readonly' : ROLES[0], PHONE, 'phone');
}

/* ---------- refused ---------- */
/**
 * The first action of the view that changes something (not read-only-safe and not one that needs a permission that only
 * reads): disabled with the sentence; forced, refused with it. With none on the page, plant (when given) is put on the page.
 */
async function firstRefused(page, check, label, sentence, plant) {
  const info = await page.evaluate(() => {
    const NS = window.CVPortal;
    const rule = NS.app.roleRule || { READ_ONLY_SAFE: [], ACTION_PERMISSION: {} };
    const reads = ['view', 'personal', 'audit', 'reports'];
    const main = document.querySelector('#view .cs-main');
    const el = Array.from(main.querySelectorAll('[data-action]')).find((x) => rule.READ_ONLY_SAFE.indexOf(x.getAttribute('data-action')) < 0 && reads.indexOf(rule.ACTION_PERMISSION[x.getAttribute('data-action')]) < 0);
    if (!el) return null;
    el.setAttribute('data-rf-pick', '1');
    return { key: el.getAttribute('data-action'), off: el.disabled || el.getAttribute('aria-disabled') === 'true', title: el.getAttribute('title') || '' };
  });
  if (!info && plant) {
    check(`${label}: the page offers this role no action that changes anything`, true);
    return planted(page, check, `${label}: '${plant}' put on the page`, plant, sentence);
  }
  if (!info) return check(`${label}: the page has an action`, false);
  check(`${label}: '${info.key}' is disabled with "${sentence}"`, info.off && info.title === sentence, info);
  await forced(page, check, `${label}: '${info.key}' reached anyway`, sentence, '[data-rf-pick]');
}
/** Clicks the control even though it is disabled; the sentence shows and the workspace and the page stay as they were. */
async function forced(page, check, label, sentence, sel) {
  await clearToasts(page);
  const before = await stateOf(page);
  const route = await page.evaluate(() => window.CVPortal.app.state.route);
  await page.evaluate((s) => {
    const el = document.querySelector(s);
    el.removeAttribute('disabled');
    el.removeAttribute('aria-disabled');
    el.click();
  }, sel);
  await wait(page, 500);
  const t = await toasts(page);
  const after = await stateOf(page);
  const route2 = await page.evaluate(() => window.CVPortal.app.state.route);
  check(`${label} shows "${sentence}"`, t.indexOf(sentence) >= 0, t);
  check(`${label} changes nothing`, before === after && route === route2, { route, route2, same: before === after });
}
/** A control the page does not offer this role, put on the page and clicked (as a page built later might offer it). */
async function planted(page, check, label, key, sentence) {
  await page.evaluate((k) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('data-action', k);
    b.setAttribute('data-rf-plant', '1');
    document.querySelector('#view .cs-main').appendChild(b);
  }, key);
  await forced(page, check, label, sentence, '[data-rf-plant]');
}
async function refusedFor(S, check, role, ctx, tag) {
  tag = tag || '';
  const A = await preview(S, ctx || DESK);
  const page = A.page;
  try {
    await asRole(page, role);
    const now = await page.evaluate(() => window.CVPortal.app.state.role);
    check(`${tag}${role}: signed in as ${R.LABELS[role]}`, now === role, now);
    if (role === 'readonly' || role === 'accountant') {
      for (const k of ['console-investors', 'console-notices', 'console-offerings']) {
        if (R.pageAccess(role, k) === 'hidden') continue;
        await openPage(page, k);
        await firstRefused(page, check, `${tag}${role} ${k}`, R.REFUSALS.operate, k === 'console-offerings' ? 'off-add' : '');
      }
    } else if (role === 'team') {
      await openPage(page, 'console-distributions');
      await planted(page, check, 'team the payment file download', 'nacha-download', R.REFUSALS.pay);
      await openPage(page, 'console-offerings');
      await firstRefused(page, check, 'team an offering edit', R.REFUSALS.configure, 'off-add');
    } else if (role === 'admin') {
      await openPage(page, 'console-brand');
      await planted(page, check, "admin billing's card", 'pkg-card', R.REFUSALS.account);
    } else {
      await openPage(page, 'console-investors');
      await clearToasts(page);
      const key = await page.evaluate(() => {
        const safe = (window.CVPortal.app.roleRule && window.CVPortal.app.roleRule.READ_ONLY_SAFE) || [];
        const el = Array.from(document.querySelectorAll('#view .cs-main [data-action]')).find((x) => safe.indexOf(x.getAttribute('data-action')) < 0);
        if (!el) return '';
        const k = el.getAttribute('data-action');
        el.click();
        return k + (el.disabled ? ' (disabled)' : '');
      });
      await wait(page, 400);
      const t = await toasts(page);
      check(`owner: Investors' first action '${key}' runs with no refusal`, !!key && !/disabled/.test(key) && !t.some((x) => SENTENCES.indexOf(x) >= 0), { key, t });
    }
    check(`${tag}${role}: no page error`, A.errors.length === 0, A.errors);
  } finally {
    await A.context.close();
  }
}
async function refused({ check, S }) {
  for (const role of ROLES) await refusedFor(S, check, role, DESK);
  await refusedFor(S, check, ROLES.indexOf('readonly') >= 0 ? 'readonly' : ROLES[0], PHONE, 'phone ');
}

/* ---------- masked ---------- */
const MASKED = '****' + ACCOUNT.slice(-4);
const html = (page) => page.evaluate(() => document.documentElement.outerHTML);
/** The text of the table row naming the investor on the current page. */
const rowOf = (page, title) =>
  page.evaluate((t) => {
    const rows = Array.from(document.querySelectorAll('#view tr')).filter((r) => r.innerText.indexOf(t) >= 0);
    return (rows.find((r) => r.querySelector('[data-label="Paid by"]')) || rows[0] || { innerText: '' }).innerText;
  }, title);
async function maskedFor(S, check, role, ctx, tag) {
  const A = await preview(S, ctx);
  const page = A.page;
  try {
    await asRole(page, role);
    await openPage(page, 'console-investors');
    const row = await rowOf(page, A.inv.title);
    check(`${tag}${role}: the investor's row on Investors shows ${MASKED}`, row.indexOf(MASKED) >= 0, row);
    check(`${tag}${role}: the Investors page holds no full account number`, (await html(page)).indexOf(ACCOUNT) < 0);
    if (ctx === DESK) {
      await openPage(page, 'console-distributions');
      const r2 = await rowOf(page, A.inv.title);
      check(`${tag}${role}: the distribution's payment preview shows ${MASKED}`, r2.indexOf(MASKED) >= 0, r2);
      check(`${tag}${role}: the Distributions page holds no full account number`, (await html(page)).indexOf(ACCOUNT) < 0);
      const b = await page.evaluate(() => {
        const el = document.querySelector('#view [data-action="nacha-build"]');
        return el ? { off: el.disabled || el.getAttribute('aria-disabled') === 'true', title: el.getAttribute('title') || '' } : null;
      });
      check(`${tag}${role}: Build file is disabled with "${R.REFUSALS[role === 'team' ? 'pay' : 'operate']}"`, !!b && b.off && b.title === R.REFUSALS[role === 'team' ? 'pay' : 'operate'], b);
    }
    check(`${tag}${role}: no page error`, A.errors.length === 0, A.errors);
  } finally {
    await A.context.close();
  }
}
async function maskedOwner(S, check) {
  const A = await preview(S, DESK);
  const page = A.page;
  try {
    await asRole(page, 'owner');
    await openPage(page, 'console-investors');
    const row = await rowOf(page, A.inv.title);
    check(`owner: the investor's row on Investors shows the last four (not masked as ${MASKED})`, row.indexOf('6789') >= 0 && row.indexOf(MASKED) < 0, row);
    await openPage(page, 'console-distributions');
    await page.fill('#view [data-bind="dist:total"]', '10000');
    await wait(page, 400);
    await page.click('#view [data-action="nacha-build"]');
    await until(page, () => !!document.querySelector('#view .nacha-wrap'), null, 8000);
    check("owner: the payment file's preview shows the full account number", (await html(page)).indexOf(ACCOUNT) >= 0);
    check('owner: no page error', A.errors.length === 0, A.errors);
  } finally {
    await A.context.close();
  }
}
async function masked({ check, S }) {
  for (const role of ROLES.filter((r) => ['team', 'readonly', 'accountant'].indexOf(r) >= 0)) await maskedFor(S, check, role, DESK, '');
  if (ROLES.indexOf('owner') >= 0) await maskedOwner(S, check);
  await maskedFor(S, check, ROLES.indexOf('team') >= 0 ? 'team' : 'readonly', PHONE, 'phone ');
}

/* ---------- accountant ---------- */
const ACCOUNTANT_MENU = ['console', 'console-offerings', 'console-investors', 'console-calls', 'console-distributions', 'console-docs', 'console-taxdocs', 'console-books', 'console-reports', 'console-audit', 'console-filings'];
async function accountantIn(S, check, ctx, tag) {
  const A = await preview(S, ctx);
  const page = A.page;
  try {
    const people = await page.evaluate(() => window.CVPortal.state.ws.investors.map((i) => ({ email: i.email, phone: i.phone || '' })));
    await asRole(page, 'accountant');
    await openPage(page, 'console');
    const menu = await menuKeys(page);
    check(`${tag}the Accountant's menu is Overview, the report pages, Audit, Documents, Tax documents, Capital calls, Distributions, Offerings, Investors and Filings`, JSON.stringify(menu.slice().sort()) === JSON.stringify(ACCOUNTANT_MENU.slice().sort()), menu);
    await openPage(page, 'console-investors');
    const text = await html(page);
    const shown = people.filter((p) => (p.email && text.indexOf(p.email) >= 0) || (p.phone && text.indexOf(p.phone) >= 0));
    check(`${tag}the Investors page shows no investor's email or phone (${people.length} investors)`, shown.length === 0, shown.length);
    const row = await rowOf(page, A.inv.title);
    check(`${tag}the Investors page still names the investor`, row.indexOf(A.inv.title) >= 0, row);
    await page.evaluate(() => (location.hash = 'console-kyc'));
    await wait(page, 600);
    const v = await page.evaluate(() => document.getElementById('view').innerText);
    check(`${tag}AML/KYC reached by its address shows "${R.REFUSALS.view}"`, v.indexOf(R.REFUSALS.view) >= 0, v.slice(0, 200));
    await page.screenshot({ path: path.join(OUT, `accountant-${tag.trim() || 'desk'}.png`) });
    check(`${tag}no page error`, A.errors.length === 0, A.errors);
  } finally {
    await A.context.close();
  }
}
async function accountant({ check, S }) {
  await accountantIn(S, check, DESK, '');
  await accountantIn(S, check, PHONE, 'phone ');
}

Lib.runParts({ menus, refused, masked, accountant }, { name: 'ROLES FLOW', unit: 'parts', flag: '--part', browser: true });
