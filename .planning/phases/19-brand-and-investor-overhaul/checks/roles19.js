// gate: browser
// last "ROLES19: PASS (parts run: 2)"
// Plan 19-05 (BR-28, BR-15): every new phase 19 action is guarded, and the two new routes exist. The page is diy.html in
// lib18.framedAt (the sandboxed frame that refuses every connection) with lib10's sample firm, Kestrel Bay, at 1280.
// Parts:
//   table  read from the loaded app (NS.app.roleRule): every configure key of 19-05's interfaces block is in
//          ACTION_PERMISSION as 'configure', every navigation key is in READ_ONLY_SAFE and in neither list twice;
//          app.js's OWNER_ONLY holds 'console-page'; roles.js gives 'console-page' to the Owner and the Admin only;
//          with stand-in views registered in the page, '#p-about' opens view 'custom-page' with param 'about' and
//          '#console-page-home' opens view 'console-page' with param 'home' (PREFIXED)
//   roles  a stand-in page (the Overview, drawn by its own render with one button per configure key and one per
//          navigation key appended) as each of the five roles: the Owner and the Admin have every button enabled;
//          Staff, Read-only and the Accountant have every configure button disabled with the table's sentence
//          (REFUSALS[refusalOf(key)], Staff 'configure', Read-only and the Accountant 'operate') and every navigation
//          button enabled; one configure button reached anyway shows the same sentence and its
//          (stand-in) handler does not run, while it runs for the Owner and the Admin; '#console-page-home' (stand-in
//          console view) opens for the Owner and the Admin and shows REFUSALS.view to Staff, Read-only and the Accountant
//   NODE_PATH=$(npm root -g) node roles19.js [--part table,roles]
// The last line is "ROLES19: PASS (parts run: N)" or "ROLES19: FAIL (parts run: N) - <failed parts>".
process.env.GATE_FRESH = '1'; // every part runs each time
const fs = require('fs');
const path = require('path');
const X = require('../../18-ui-overhaul/checks/lib18.js');

const L = X.L;
const T = X.T;
const ROOT = X.ROOT;

// 19-05-PLAN.md interfaces block, "Route and action keys (app.js)", word for word
const CONFIGURE = ['studio-set', 'studio-publish', 'studio-discard', 'studio-discard-yes', 'logo-mark-file', 'logo-dark-file', 'logo-icon-file',
  'logo-suggest', 'pic-upload', 'pic-alt', 'pic-decorative', 'pic-focal', 'pic-remove', 'pic-remove-yes', 'footer-link-add', 'footer-link-del', 'nav-set',
  'pc-add', 'pc-move-up', 'pc-move-down', 'pc-duplicate', 'pc-delete', 'pc-undo', 'pc-redo', 'pc-set', 'pc-save', 'pc-publish', 'pc-revert', 'pc-revert-yes',
  'pc-template', 'page-add', 'page-del', 'page-del-yes', 'tm-add', 'tm-del', 'off-pic-add', 'off-pic-del', 'off-pic-move', 'email-header', 'signin-picture', 'post-picture'];
const SAFE = ['studio-tab', 'pc-width', 'pc-select', 'pc-page', 'preview-as', 'preview-open', 'preview-close', 'gallery-prev', 'gallery-next', 'gallery-thumb'];
const ROLES = ['owner', 'admin', 'team', 'readonly', 'accountant'];
const LEADS = ['owner', 'admin'];
// the refusal app.js's rule gives a configure key on a page the role opens: Staff lacks 'configure', the other two 'operate'
const EXPECT = { team: 'configure', readonly: 'operate', accountant: 'operate' };

async function open(S) {
  const { A, fr } = await X.framedAt(S, 'desktop', { page: 'diy.html' });
  return { A, fr };
}

/** Stand-in views for the two new routes (their bodies are built by 19-13 and 19-17). */
const standIns = (fr) =>
  fr.evaluate(() => {
    const NS = window.CVPortal;
    // always the stand-in: this part tests app.js's routing, not 19-13's page (the real view sends an unknown slug such as 'about' Home)
    NS.views['custom-page'] = { title: 'Page', render: (p) => `<main id="main"><p id="r19-custom">custom ${String(p)}</p></main>` };
    // 19-17: always the stand-in here too (the real page creator is checked by EDITOR19, Staff refused included)
    NS.views['console-page'] = { mode: 'console', title: 'Pages', render: (p) => `<main id="main"><p id="r19-console-page">console-page ${String(p)}</p></main>` };
  });

async function routeTo(fr, hash) {
  // the app may move on from the address (a page the role does not open goes home), so the state is read after a pause
  await fr.evaluate((h) => { location.hash = h; }, hash);
  await fr.waitForTimeout(400);
  return fr.evaluate(() => ({ route: window.CVPortal.state.route, param: window.CVPortal.state.param, text: (document.getElementById('view') || document.body).innerText }));
}

const parts = {
  async table({ check, S }) {
    const { A, fr } = await open(S);
    try {
      await T.sample(fr, { role: 'owner' });
      const got = await fr.evaluate(() => {
        const r = window.CVPortal.app.roleRule;
        return { safe: Array.from(r.READ_ONLY_SAFE), perm: Object.assign({}, r.ACTION_PERMISSION) };
      });
      const notConf = CONFIGURE.filter((k) => got.perm[k] !== 'configure');
      check(`${CONFIGURE.length} configure keys of the interfaces block are 'configure' in ACTION_PERMISSION`, CONFIGURE.length === 41 && notConf.length === 0, notConf.map((k) => `${k}=${got.perm[k]}`));
      const notSafe = SAFE.filter((k) => got.safe.indexOf(k) < 0);
      check(`${SAFE.length} navigation keys are in READ_ONLY_SAFE`, SAFE.length === 10 && notSafe.length === 0, notSafe);
      const both = CONFIGURE.filter((k) => got.safe.indexOf(k) >= 0).concat(SAFE.filter((k) => got.perm[k]));
      check('no new key is both guarded and read-only safe', both.length === 0, both);
      const twice = got.safe.filter((k, i) => got.safe.indexOf(k) !== i);
      check('READ_ONLY_SAFE holds no key twice', twice.length === 0, twice);
      const src = fs.readFileSync(path.join(ROOT, 'assets/js/app.js'), 'utf8');
      const owner = (src.match(/const OWNER_ONLY = \[([^\]]*)\]/) || [])[1] || '';
      check("app.js's OWNER_ONLY holds 'console-page'", /'console-page'/.test(owner), owner);
      check("app.js's PREFIXED holds ['p-', 'custom-page'] and ['console-page-', 'console-page']", src.indexOf("['p-', 'custom-page']") >= 0 && src.indexOf("['console-page-', 'console-page']") >= 0);
      const access = await fr.evaluate((roles) => roles.map((r) => window.CVPortal.roles.pageAccess(r, 'console-page')), ROLES);
      check(`roles.js gives console-page act/act/hidden/hidden/hidden (${access.join('/')})`, access.join('/') === 'act/act/hidden/hidden/hidden', access);
      await standIns(fr);
      const c = await routeTo(fr, 'p-about');
      check(`'#p-about' opens view custom-page with param 'about' (${c.route}, ${c.param})`, c.route === 'custom-page' && c.param === 'about' && /custom about/.test(c.text), c);
      const p = await routeTo(fr, 'console-page-home');
      check(`'#console-page-home' opens view console-page with param 'home' (${p.route}, ${p.param})`, p.route === 'console-page' && p.param === 'home' && /console-page home/.test(p.text), p);
      await routeTo(fr, 'console');
      await T.quiet(check, A, fr);
    } finally {
      await A.context.close();
    }
  },

  async roles({ check, S }) {
    const { A, fr } = await open(S);
    try {
      await T.sample(fr, { role: 'owner' });
      // the stand-in page: the Overview's own drawing with one button per key appended
      await fr.evaluate(({ conf, safe }) => {
        const NS = window.CVPortal;
        const base = NS.views.console.render;
        // stand-in handlers (the dispatcher refuses only keys that have one): each records that it ran
        window.__r19ran = [];
        // (19-11: a key that has its real handler now is wrapped, so the record shows the handler ran)
        conf.concat(safe).forEach((k) => {
          const real = NS.actions[k];
          NS.actions[k] = function () {
            window.__r19ran.push(k);
            return real ? real.apply(this, arguments) : undefined;
          };
        });
        const btn = (k, c) => `<button type="button" class="cs-btn" data-r19="${c}" data-action="${k}">${k}</button>`;
        NS.views.console.render = function () {
          return base.apply(this, arguments) + `<section id="r19-standin">${conf.map((k) => btn(k, 'conf')).join('')}${safe.map((k) => btn(k, 'safe')).join('')}</section>`;
        };
      }, { conf: CONFIGURE, safe: SAFE });
      await standIns(fr);
      const R = await fr.evaluate(() => Object.assign({}, window.CVPortal.roles.REFUSALS));
      for (const role of ROLES) {
        await T.sample(fr, { role });
        await routeTo(fr, 'console');
        await fr.evaluate(() => window.CVPortal.app.render());
        await fr.waitForSelector('#r19-standin');
        const got = await fr.evaluate(() =>
          Array.from(document.querySelectorAll('#r19-standin button')).map((b) => ({ k: b.getAttribute('data-action'), c: b.getAttribute('data-r19'), off: b.disabled, title: b.getAttribute('title') || '' }))
        );
        const conf = got.filter((g) => g.c === 'conf');
        const safe = got.filter((g) => g.c === 'safe');
        check(`${role}: the stand-in page drew ${CONFIGURE.length} configure and ${SAFE.length} navigation buttons`, conf.length === CONFIGURE.length && safe.length === SAFE.length, [conf.length, safe.length]);
        const safeOff = safe.filter((g) => g.off).map((g) => g.k);
        check(`${role}: every navigation button is enabled`, safeOff.length === 0, safeOff);
        if (LEADS.indexOf(role) >= 0) {
          const off = conf.filter((g) => g.off).map((g) => g.k);
          check(`${role}: every configure button is enabled`, off.length === 0, off);
          const ran = await fr.evaluate(() => {
            window.__r19ran = [];
            document.querySelector('#r19-standin [data-action="studio-publish"]').click();
            return window.__r19ran.slice();
          });
          check(`${role}: studio-publish runs`, JSON.stringify(ran) === '["studio-publish"]', ran);
        } else {
          const say = R[EXPECT[role]];
          const wrong = conf.filter((g) => !g.off || g.title !== say).map((g) => `${g.k} off=${g.off} title=${g.title}`);
          check(`${role}: every configure button is disabled with "${say}"`, !!say && wrong.length === 0, wrong);
          await fr.waitForFunction(() => !document.querySelector('#toasts > *'), null, { timeout: 12000 }).catch(() => {});
          const hit = await fr.evaluate(() => {
            window.__r19ran = [];
            const b = document.querySelector('#r19-standin [data-action="studio-publish"]');
            b.disabled = false;
            b.click();
            return { toast: Array.from(document.querySelectorAll('#toasts > *')).map((t) => t.textContent.trim()).join(' | '), ran: window.__r19ran.slice() };
          });
          check(`${role}: studio-publish reached anyway shows the same sentence and does not run`, hit.toast.indexOf(say) >= 0 && hit.ran.length === 0, hit);
        }
        const page = await routeTo(fr, 'console-page-home');
        if (LEADS.indexOf(role) >= 0) check(`${role}: '#console-page-home' opens the page`, page.route === 'console-page' && /console-page home/.test(page.text), page);
        else check(`${role}: '#console-page-home' shows "${R.view}"`, page.route === 'console-page' && page.text.indexOf(R.view) >= 0 && !/console-page home/.test(page.text), page.text.slice(0, 200));
      }
      await T.quiet(check, A, fr);
    } finally {
      await A.context.close();
    }
  }
};

L.runParts(parts, { name: 'ROLES19', unit: 'parts', flag: '--part', browser: true });
