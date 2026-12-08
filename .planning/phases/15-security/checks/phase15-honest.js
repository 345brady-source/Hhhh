// gate: browser
// last "PHASE15 HONEST: PASS (parts run: 6)"
// Plan 15-11 (SE-13, SE-14): one honesty and white-label sweep over every no-server path phase 15 touched. The preview
// (diy.html) runs in the artifact host's sandboxed frame whose policy refuses every connection (investor-signin.js
// previewFrame, as phase 6's no-network.js), once at 390 x 844 with touch and once at 1280 x 800. One walk per size visits
// every screen of the owner's path (15-11 PLAN, interfaces) and keeps, for each screen, its text, its markup, the requests
// tried so far and its geometry; the parts judge those screens. Passwords are made here; two-step codes are computed here
// from the key the screen shows (assets/js/totp.js, node:crypto); the investor's bank number is the invented one
// (routing 500000005, account 000123456789); nothing typed is printed.
// The walk, per size: a new portal (sign-up -> set-up -> recovery codes -> console -> Sign-in and security -> the close
// dialog -> Team page -> an Accountant invited (simulated) -> sign out -> sign-in -> code -> console); the Kestrel Bay
// sample as each of the five roles of 'Signed in as' (Overview and Investors); an investor (sign-in page, Forgot your
// password?, a sample investor's Account, Activate -> the login step, Home with the offer, Account, two-step set-up,
// recovery codes, the Security page from the footer, sign out -> sign-in -> code); the co-investor's Documents; the
// Owner's change log.
// Parts:
//   sentences    no screen holds 'sample-password', 'A password reset link would be emailed', 'They get an email to set a
//                password' (nothing is sent in the preview), 'Two-step verification' with 'On', 'a 6-digit code from an
//                authenticator app or a text message', or 'Investor login created' (screens and the change log's entries);
//                'You will add a second sign-in step after this.' only on a screen the set-up follows; a sample investor's
//                Account shows no fixed 'On'
//   demo-line    each on-device sign-in, set-up, code, security and Team screen carries a demo line ('Demo: ...' or
//                'Simulated in this demo: ...' or a sentence ending '(simulated in this demo).', phase 13's C-18 marker),
//                and each demo line it carries appears once
//   no-request   no screen of the walk tried a request (none sent, none refused by the frame's policy)
//   white-label  every investor screen (the sign-in pages, the login step, Home, Account, set-up, codes, Security page,
//                Documents) and every investor email kind of 15-14 (assets/js/emails.js security_notice for an investor,
//                portal_access) rendered here: no match of P6/lib.js VENDORS or VENDOR_RE (links' random tokens taken out)
//                and no platform name (Carrow, Vale)
//   word         every file phase 15 added or changed under assets/, server/ and the two public pages (the files_modified
//                lists of the 15-NN plans): no P6/lib.js WORD_RE match outside comments on a line a phase 15 commit wrote
//                (git blame; a commit whose subject names a 15-NN plan). A match on an older line is a NOTE line; a line
//                that cannot be attributed (shallow history) is a FAIL
//   sizes        every screen at 390 x 844 with touch (WebKit where installed, else Chromium with the iPhone profile and one
//                NOTE line) and at 1280 x 800: a way out (a link or button other than the submit) on screen and not
//                covered, no sideways scroll, the screen's submit button reachable by scrolling; an open dialog scrolls
//                to its last button
//   --standin    adds a stand-in screen holding each banned sentence once, a demo line twice, a platform and a library
//                name, a request, no way out and a wide block, and a stand-in file line with the forbidden word: every
//                part must report it and the run ends with a FAIL line (the proof that the sweep can fail)
//   NODE_PATH=$(npm root -g) node phase15-honest.js [--part sentences,demo-line,no-request,white-label,word,sizes] [--standin]
// The last line is "PHASE15 HONEST: PASS (parts run: N)" or "PHASE15 HONEST: FAIL (parts run: N) - <failed parts>".
const path = require('path');
const fs = require('fs');
const { execFileSync } = require('child_process');
const Lib = require('../../06-onboarding-forms-w-9-and-w-8-collected-in-the-investor-onboa/checks/lib.js');
const { letters, ROOT } = require('./lib15.js');
const IS = require('./investor-signin.js');
const { until, typeSignIn, codeFor, previewFrame } = IS;

const STANDIN = process.argv.includes('--standin');
const FIRM = 'Harbor Ridge Capital';
const OWNER = 'pat@harborridge.example';
const ROUTING = '500000005';
const ACCOUNT = '000123456789';
const ROLES = ['owner', 'admin', 'team', 'readonly', 'accountant'];
const PLATFORM = /Carrow|\bVale\b/i;
const DESK = { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 };
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148' };

// 15-RESEARCH W-08 and W-10: the false sentences, each found in a screen's markup or text.
const BANNED = [
  ['sample-password', /sample-password/],
  ['A password reset link would be emailed', /A password reset link would be emailed/i],
  ['They get an email to set a password', /They get an email to set a password/i],
  ["'Two-step verification' with 'On'", /Two-step verification\s*On\b/i],
  ['a 6-digit code from an authenticator app or a text message', /a 6-digit code from an authenticator app or a text message/i],
  ['Investor login created', /Investor login created/]
];
const SECOND_STEP = 'You will add a second sign-in step after this.';
// phase 13's C-18 marker counts as a demo line too: '... (simulated in this demo).'
const DEMO_RE = /(Demo: [^.]*\.|Simulated in this demo[^.]*\.|[A-Z][^.]*\(simulated in this demo\)\.)/g;

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function nextCode(key) {
  const step = Math.floor(Date.now() / 30000);
  await wait((step + 1) * 30000 - Date.now() + 300);
  return codeFor(key);
}
/** A press as a person makes it on this screen: a tap on the phone, a click on the desktop. */
const press = (W, sel) => (W.phone ? W.fr.tap(sel) : W.fr.click(sel));

/* ---------- one screen kept ---------- */
async function capture(W, name, o) {
  const opts = o || {};
  await W.fr.waitForTimeout(350);
  const got = await W.fr.evaluate(() => {
    const view = document.getElementById('view') || document.body;
    const onScreen = (el) => {
      if (!el || !(el.offsetWidth || el.offsetHeight)) return false;
      const st = getComputedStyle(el);
      if (st.visibility === 'hidden' || st.display === 'none') return false;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height || r.top < 0 || r.left < 0 || r.bottom > innerHeight + 1 || r.right > innerWidth + 1) return false;
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return !!hit && (hit === el || el.contains(hit));
    };
    const dlg = Array.from(document.querySelectorAll('#dlg, dialog[open], .dlg')).find((d) => d.offsetWidth || d.offsetHeight) || null;
    const scope = dlg || document;
    window.scrollTo(0, 0);
    const outs = Array.from(scope.querySelectorAll('a[href], button')).filter((n) => n.type !== 'submit' && onScreen(n)).map((n) => (n.innerText || '').trim() || n.getAttribute('aria-label') || n.getAttribute('href') || '');
    const wide = document.documentElement.scrollWidth > innerWidth + 1;
    // The screen's submit button, reached by scrolling the page (or the dialog's body) the way a person does.
    let primary = null;
    if (dlg) {
      const body = dlg.querySelector('.dlg-body') || dlg;
      const btns = Array.from(dlg.querySelectorAll('button')).filter((b) => b.offsetWidth || b.offsetHeight);
      const last = btns[btns.length - 1] || null;
      let seen = false;
      for (let y = 0; y <= body.scrollHeight + 50 && !seen; y += Math.max(40, Math.floor(body.clientHeight / 2))) {
        body.scrollTop = y;
        seen = onScreen(last);
      }
      body.scrollTop = 0;
      primary = { what: 'the dialog’s last button', has: !!last, reached: seen };
    } else {
      const sub = view.querySelector('form button[type=submit]');
      let seen = false;
      if (sub) {
        const max = document.documentElement.scrollHeight;
        for (let y = 0; y <= max && !seen; y += Math.max(40, Math.floor(innerHeight / 2))) {
          window.scrollTo(0, y);
          seen = onScreen(sub);
        }
        window.scrollTo(0, 0);
      }
      primary = sub ? { what: 'the submit button', has: true, reached: seen } : null;
    }
    const toasts = Array.from(document.querySelectorAll('#toasts .toast')).map((n) => n.innerText).join('\n');
    return { view: view.innerText, body: document.body.innerText, toasts, html: document.body.outerHTML, title: document.title, outs, wide, primary, cspv: (window.__cspv || []).length };
  });
  const s = Object.assign({ name, size: W.size, investor: !!opts.investor, demo: !!opts.demo, sample: !!opts.sample, extra: opts.extra || '', next: '', requests: W.T.seen.length }, got);
  if (W.screens.length) W.screens[W.screens.length - 1].next = W.screens[W.screens.length - 1].next || name;
  W.screens.push(s);
  return s;
}

/* ---------- the walk, once per size ---------- */
const withSignedW9 = (fr, id) =>
  fr.evaluate((id) => {
    const NS = window.CVPortal;
    const ws = NS.state.ws;
    const inv = ws.investors.find((x) => x.id === id);
    const docId = 'doc-w9-signed-honest';
    inv.coInvestor = { first: 'Sam', last: 'Rivers', name: 'Sam Rivers', email: 'sam.rivers@investor.example', added: NS.dates.today() };
    inv.taxForm = 'W-9';
    inv.taxCert = { form: 'W-9', signed: true, fileId: docId, at: new Date().toISOString() };
    ws.envelopes = ws.envelopes || [];
    ws.envelopes.push({ id: 'env-w9-honest', kind: 'tax', title: 'Form W-9', status: 'completed', signers: [], fields: [], events: [], docId: null, signedDocId: docId, pages: 1, pageSizes: [], createdAt: new Date().toISOString(), completedAt: new Date().toISOString() });
    ws.docs = ws.docs || [];
    ws.docs.push({ id: docId, title: 'Form W-9 (signed)', date: NS.dates.today(), cat: 'Tax', envelopeId: 'env-w9-honest', audience: 'investors', investors: [id], fileName: 'W-9.pdf', type: 'application/pdf', size: 1000 });
    NS.app.save(true);
  }, id);
const overviewOpen = (fr) => until(fr, () => location.hash === '#overview' && !!document.querySelector('#view .hm-head h1'), null, 20000);
const accountOpen = (fr) => until(fr, () => location.hash === '#account' && /Account/.test((document.querySelector('.pt-title h1') || {}).textContent || ''), null, 15000);
const consoleMain = (fr) => until(fr, () => !!document.querySelector('.cs-main') && !document.querySelector('.cs-main .cs-loading'), null, 15000);
const step = (W, what, ok) => {
  if (!ok) W.broken.push(what);
  return ok;
};

async function consolePath(W) {
  const fr = W.fr;
  await fr.waitForSelector('#sd-firm', { timeout: 20000 });
  await fr.waitForFunction(() => !!window.CVPortalPwList, null, { timeout: 10000 }).catch(() => {});
  await fr.fill('#sd-firm', FIRM);
  await fr.fill('#sd-name', 'Pat');
  await fr.fill('#sd-last', 'Owner');
  await fr.fill('#sd-email', OWNER);
  W.password = letters(16);
  await fr.fill('#sd-password', W.password);
  await capture(W, 'console sign-up');
  await press(W, 'form[data-form=diy-signup] button[type=submit]');
  if (!step(W, 'the sign-up leads to the two-step set-up', await until(fr, () => !!document.querySelector('#sg-key')))) return;
  await capture(W, 'console two-step set-up', { demo: true });
  const key = await fr.evaluate(() => document.getElementById('sg-key').innerText.trim());
  await fr.fill('#sg-code', await codeFor(key));
  await press(W, 'form[data-form=signin-setup] button[type=submit]');
  if (!step(W, 'the code shows ten recovery codes', await until(fr, () => document.querySelectorAll('#sg-codes li').length === 10))) return;
  await capture(W, 'console recovery codes', { demo: true });
  await press(W, 'button[data-action=signin-codes-done]');
  if (!step(W, '"I have saved them" opens the console', await until(fr, () => !!document.querySelector('.cs-main') && !!document.querySelector('.sg-bar')))) return;
  await capture(W, 'console after set-up');
  await fr.evaluate(() => (location.hash = 'console-security'));
  if (!step(W, 'Sign-in and security opens', await until(fr, () => /^#console-security/.test(location.hash) && !!document.querySelector('.cs-main [data-form=sec-password]')))) return;
  await capture(W, 'console Sign-in and security', { demo: true });
  if (await fr.evaluate(() => !!document.querySelector('[data-action=close-open]'))) {
    await press(W, '[data-action=close-open]');
    if (step(W, "'Close this portal' opens its dialog", await until(fr, () => !!document.querySelector('[data-action=close-yes]'), null, 8000))) {
      await capture(W, 'console close-portal dialog');
      await fr.evaluate(() => document.querySelector('[data-action=close-dialog]').click());
      await until(fr, () => !document.querySelector('[data-action=close-yes]'), null, 5000);
    }
  } else step(W, "Sign-in and security offers 'Close this portal'", false);
  await fr.evaluate(() => (location.hash = 'console-team'));
  if (!step(W, 'the Team page opens', await until(fr, () => /^#console-team/.test(location.hash) && !!document.querySelector('form[data-form=team-invite]') && !document.querySelector('.cs-main .cs-loading')))) return;
  await capture(W, 'console Team page', { demo: true });
  await fr.fill('#tm-name', 'Ada');
  await fr.fill('#tm-last', 'Accountant');
  await fr.fill('#tm-email', 'ada@harborridge.example');
  await fr.selectOption('#tm-role', 'accountant');
  await press(W, 'form[data-form=team-invite] button[type=submit]');
  step(W, 'the Accountant is invited (simulated)', await until(fr, () => (document.querySelector('.cs-main tbody') || {}).innerText.includes('Ada Accountant'), null, 8000));
  await capture(W, 'console Team page, an Accountant invited', { demo: true });
  await fr.evaluate(() => document.querySelector('.sg-bar [data-action=signin-out]').click());
  if (!step(W, 'Sign out leads to the sign-in page', await until(fr, () => !!document.querySelector('form[data-form=signin] #sg-email')))) return;
  await capture(W, 'console sign-in', { demo: true });
  await fr.fill('#sg-email', OWNER);
  await fr.fill('#sg-password', W.password);
  await press(W, 'form[data-form=signin] button[type=submit]');
  if (!step(W, 'the password asks for the code', await until(fr, () => !!document.querySelector('form[data-form=signin-code] #sg-code')))) return;
  await capture(W, 'console code', { demo: true });
  await fr.fill('#sg-code', await nextCode(key));
  await press(W, 'form[data-form=signin-code] button[type=submit]');
  step(W, 'the code opens the console', await until(fr, () => !!document.querySelector('.cs-main') && !!document.querySelector('.sg-bar')));
}

async function rolesPath(W) {
  const fr = W.fr;
  await fr.evaluate(
    ({ routing, account }) => {
      const NS = window.CVPortal;
      NS.app.setClient('kestrel-bay', 'console');
      const ws = NS.state.ws;
      const inv = ws.investors.find((i) => i.onboarding && i.onboarding.status === 'complete') || ws.investors[0];
      inv.payment = { method: 'ach', bank: { holder: inv.title, routing, account, type: 'checking' } };
      NS.app.save(true);
    },
    { routing: ROUTING, account: ACCOUNT }
  );
  for (const role of ROLES) {
    await fr.evaluate(() => (location.hash = 'console'));
    if (!step(W, `'Signed in as' is offered (${role})`, await until(fr, () => !!document.querySelector('#demo-role'), null, 10000))) return;
    await fr.selectOption('#demo-role', role);
    await consoleMain(fr);
    await capture(W, `Signed in as ${role}: Overview`);
    await fr.evaluate(() => (location.hash = 'console-investors'));
    const open = await until(fr, () => window.CVPortal.app.state.route === 'console-investors' && !!document.querySelector('#view .cs-main'), null, 8000);
    if (open) await capture(W, `Signed in as ${role}: Investors`);
  }
}

async function investorPath(W) {
  const fr = W.fr;
  await fr.evaluate(() => (location.hash = 'console'));
  await until(fr, () => !!document.querySelector('#demo-role'), null, 10000);
  await fr.selectOption('#demo-role', 'investor');
  await until(fr, () => window.CVPortal.state.role === 'investor', null, 8000);
  await fr.evaluate(() => (location.hash = 'sign-in'));
  if (!step(W, 'the investor sign-in page opens', await until(fr, () => !!document.querySelector('#si-pass'), null, 10000))) return;
  await capture(W, 'investor sign-in (sample portal)', { investor: true, demo: true });
  await press(W, '[data-action=forgot]');
  await until(fr, () => !!document.querySelector('#toasts .toast'), null, 5000);
  await capture(W, 'investor Forgot your password?', { investor: true });
  const sample = await fr.evaluate(() => {
    const ws = window.CVPortal.state.ws;
    const i = ws.investors.find((x) => x.onboarding.status === 'complete' && !(x.demoAuth && x.demoAuth.hash));
    return { email: i.email, id: i.id };
  });
  await typeSignIn(fr, sample.email, 'anything-' + letters(4));
  if (step(W, 'a sample investor signs in', await overviewOpen(fr))) {
    await fr.evaluate(() => (location.hash = 'account'));
    if (await accountOpen(fr)) await capture(W, 'sample investor Account', { investor: true, sample: true });
  }
  await fr.evaluate(() => (location.hash = 'sign-in'));
  if (!step(W, 'the sign-in page offers Activate', await until(fr, () => !!document.querySelector('[data-action=activate]'), null, 10000))) return;
  const pending = await fr.evaluate(() => {
    const b = document.querySelector('[data-action=activate]');
    const i = window.CVPortal.state.ws.investors.find((x) => x.id === b.getAttribute('data-id'));
    return { id: i.id, email: i.email };
  });
  await press(W, '[data-action=activate]');
  const w1 = await Lib.walk(fr, { until: /Create your login/ });
  if (!step(W, 'Activate leads to the login step', w1.reached)) return;
  await capture(W, 'investor onboarding login step', { investor: true });
  const pw = letters(16);
  await fr.fill('#ob-password', pw);
  await fr.fill('#ob-password2', pw);
  await Lib.submit(fr);
  step(W, 'the login step moves on', await until(fr, () => /Investor information/.test((document.querySelector('.ivf-form h1') || {}).textContent || ''), null, 15000));
  // Fixture: the rest of the activation is not phase 15's; the account is marked active to open its portal.
  await fr.evaluate((id) => {
    const NS = window.CVPortal;
    const inv = NS.state.ws.investors.find((x) => x.id === id);
    inv.onboarding = Object.assign({}, inv.onboarding, { status: 'complete', completed: NS.dates.today() });
    NS.app.save(true);
    location.hash = 'sign-in';
  }, pending.id);
  await until(fr, () => !!document.querySelector('#si-pass'), null, 10000);
  await typeSignIn(fr, pending.email, pw);
  if (!step(W, 'the activated investor signs in', await overviewOpen(fr))) return;
  await capture(W, 'investor Home with the offer', { investor: true });
  await fr.evaluate(() => (location.hash = 'account'));
  if (!step(W, 'Account opens', await accountOpen(fr))) return;
  await capture(W, 'investor Account', { investor: true });
  await press(W, '#view [data-action=ts-on]');
  if (!step(W, 'Turn on opens the set-up', await until(fr, () => !!document.querySelector('#ts-key'), null, 10000))) return;
  await capture(W, 'investor two-step set-up', { investor: true, demo: true });
  const key = await fr.evaluate(() => document.getElementById('ts-key').innerText.trim());
  await fr.fill('#ts-code', await codeFor(key));
  await press(W, 'form[data-form=ts-confirm] button[type=submit]');
  if (!step(W, 'the code shows ten recovery codes', await until(fr, () => document.querySelectorAll('#ts-codes li').length === 10, null, 10000))) return;
  await capture(W, 'investor recovery codes', { investor: true, demo: true });
  await press(W, '[data-action=ts-done]');
  await accountOpen(fr);
  // The investors' Security page, from the portal's footer.
  const foot = await fr.evaluate(() => {
    const a = document.querySelector('.pt-foot a[href="#security"]');
    if (!a) return false;
    a.click();
    return true;
  });
  if (step(W, "the footer links the investors' Security page", foot) && step(W, 'the Security page opens', await until(fr, () => location.hash === '#security', null, 8000))) await capture(W, "investors' Security page", { investor: true });
  // 19-09's self-serve frame (frame.js) draws the top row's Sign out as .ip-out; the managed frame keeps .pt-signout
  await fr.evaluate(() => document.querySelector('.pt-signout, .ip-out').click());
  if (!step(W, 'Sign out leads to the sign-in page', await until(fr, () => !!document.querySelector('#si-pass'), null, 10000))) return;
  await capture(W, 'investor sign-in (two-step on)', { investor: true, demo: true });
  await typeSignIn(fr, pending.email, pw);
  if (!step(W, 'the password asks for the code', await until(fr, () => !!document.querySelector('#si-code'), null, 10000))) return;
  await capture(W, 'investor code', { investor: true, demo: true });
  await fr.fill('#si-code', await nextCode(key));
  await press(W, 'form[data-form=si-code] button[type=submit]');
  step(W, 'the code opens the overview', await overviewOpen(fr));
  // The co-investor's Documents.
  const main = await fr.evaluate((skip) => {
    const NS = window.CVPortal;
    const i = NS.state.ws.investors.find((x) => x.id !== skip && x.onboarding.status === 'complete' && x.positions && x.positions.length);
    NS.state.viewer = i.id;
    return i.id;
  }, pending.id);
  await withSignedW9(fr, main);
  await fr.evaluate(() => window.CVPortal.app.go('overview'));
  if (step(W, 'the co-investor is offered in Signed in as', await until(fr, () => !!document.querySelector('#demo-role option[value="co-investor"]'), null, 10000))) {
    await fr.selectOption('#demo-role', 'co-investor');
    await until(fr, () => window.CVPortal.state.co === true, null, 8000);
    await fr.evaluate(() => (location.hash = 'documents'));
    if (step(W, "the co-investor's Documents say 'Tax form on file'", await until(fr, () => /Tax form on file/.test(document.getElementById('view').innerText), null, 10000))) await capture(W, "co-investor's Documents", { investor: true });
  }
  // The Owner's change log, after the activation.
  await fr.selectOption('#demo-role', 'owner');
  await fr.evaluate(() => (location.hash = 'console-audit'));
  if (step(W, 'the change log opens', await until(fr, () => window.CVPortal.app.state.route === 'console-audit' && !!document.querySelector('#view .cs-main'), null, 10000))) {
    const audit = await fr.evaluate(() => (window.CVPortal.state.ws.audit || []).map((a) => `${a.action} ${a.detail || ''}`).join('\n'));
    await capture(W, "the Owner's change log", { extra: audit });
  }
}

/** The stand-in screen (--standin): every fault each part looks for, once. */
async function standinScreen(W) {
  await W.fr.evaluate(
    ({ banned, second }) => {
      const v = document.getElementById('view');
      v.innerHTML = `<div style="width:3000px"><h1>Stand-in</h1>${banned.map((t) => `<p>${t}</p>`).join('')}<p>${second}</p>
        <dl><dt>Two-step verification</dt><dd>On</dd></dl><input id="sp" value="sample-password">
        <p class="meta">Demo: sign-in and two-step codes are checked on this device only.</p><p class="meta">Demo: sign-in and two-step codes are checked on this device only.</p>
        <p>Powered by Carrow &amp; Vale, built on pdf-lib.</p></div>`;
      document.querySelectorAll('a[href], button').forEach((n) => n.remove());
      fetch('https://example.com/stand-in').catch(() => {});
    },
    { banned: ['A password reset link would be emailed to the address on file.', 'They get an email to set a password and turn on two-step sign-in.', 'Each time you sign in from a new device you will also enter a 6-digit code from an authenticator app or a text message.', 'Investor login created'], second: SECOND_STEP }
  );
  await W.fr.waitForTimeout(500);
  await capture(W, 'stand-in', { investor: true, demo: true });
}

async function webkitBrowser() {
  try {
    const { webkit } = require('playwright');
    return await webkit.launch();
  } catch (e) {
    if (/Executable doesn't exist/.test(String((e && e.message) || e))) return null;
    throw e;
  }
}

const walks = {};
/** The walk at one size, run once and kept for every part of this run. */
function walk(S, size) {
  if (walks[size]) return walks[size];
  walks[size] = (async () => {
    let wk = null;
    let S2 = S;
    if (size === 'phone') {
      wk = await webkitBrowser();
      if (!wk) console.log('NOTE WebKit is not installed here: the phone walk runs in Chromium with the iPhone profile (390 x 844, touch); the owner’s iPhone check covers Safari');
      else S2 = Object.assign({}, S, { browser: wk });
    }
    const T = await previewFrame(S2, size === 'phone' ? PHONE : DESK);
    const W = { T, fr: T.fr, size, phone: size === 'phone', screens: [], broken: [] };
    try {
      await consolePath(W);
      await rolesPath(W);
      await investorPath(W);
      if (STANDIN) await standinScreen(W);
    } catch (e) {
      W.broken.push('the walk ran to its end: ' + String((e && e.message) || e).split('\n')[0]);
    }
    W.errors = T.A.errors.slice();
    W.cspv = await W.fr.evaluate(() => (window.__cspv || []).slice()).catch(() => []);
    W.requests = T.seen.slice();
    await T.A.context.close().catch(() => {});
    if (wk) await wk.close().catch(() => {});
    return W;
  })();
  return walks[size];
}
/** Both walks: each must have reached every screen of the path. */
async function both(S, check) {
  const out = [];
  for (const size of ['phone', 'desktop']) {
    const W = await walk(S, size);
    check(`${size}: the walk reached every screen of the owner’s path (${W.screens.length} screens)`, W.broken.length === 0, W.broken);
    out.push(W);
  }
  return out;
}

/* ---------- the parts ---------- */
async function sentences({ check, S }) {
  for (const W of await both(S, check)) {
    for (const s of W.screens) {
      const hay = [s.html, s.view, s.body, s.extra];
      const hits = BANNED.filter(([, re]) => hay.some((x) => re.test(String(x).replace(/\s+/g, ' '))));
      for (const [label] of hits) check(`${W.size} ${s.name}: says '${label}'`, false, label);
      const second = s.view.includes(SECOND_STEP) || s.html.includes(SECOND_STEP);
      if (second) check(`${W.size} ${s.name}: '${SECOND_STEP}' and the next screen is the set-up`, s.next === 'console two-step set-up', { next: s.next });
      const fixedOn = s.sample && /Two-step (sign-in|verification)\s*On\b/i.test(s.view.replace(/\s+/g, ' '));
      if (s.sample) check(`${W.size} ${s.name}: no fixed 'On' for an investor with no two-step set up`, !fixedOn);
      if (!hits.length && !(second && s.next !== 'console two-step set-up') && !fixedOn) check(`${W.size} ${s.name}: none of the false sentences`, true);
    }
  }
}

async function demoLine({ check, S }) {
  for (const W of await both(S, check)) {
    for (const s of W.screens.filter((x) => x.demo)) {
      const lines = s.view.replace(/\s+/g, ' ').match(DEMO_RE) || [];
      const counts = {};
      lines.forEach((l) => (counts[l] = (counts[l] || 0) + 1));
      const twice = Object.keys(counts).filter((l) => counts[l] !== 1);
      check(`${W.size} ${s.name}: a demo line, each once`, lines.length > 0 && twice.length === 0, lines.length ? { twice } : 'no demo line on this on-device screen');
    }
  }
}

async function noRequest({ check, S }) {
  for (const W of await both(S, check)) {
    let before = 0;
    let cspBefore = 0;
    for (const s of W.screens) {
      const n = s.requests - before;
      const c = s.cspv - cspBefore;
      check(`${W.size} ${s.name}: no request tried on the way to it`, n === 0 && c === 0, { sent: W.requests.slice(before, s.requests), refused: W.cspv.slice(cspBefore, s.cspv) });
      before = s.requests;
      cspBefore = s.cspv;
    }
    const conn = W.cspv.filter((v) => /^connect-src/.test(v));
    check(`${W.size}: the whole walk tried no request (${W.requests.length} sent, ${conn.length} refused)`, W.requests.length === 0 && conn.length === 0, { sent: W.requests.slice(0, 5), refused: conn.slice(0, 5) });
    check(`${W.size}: no page error on the walk`, W.errors.length === 0, W.errors.slice(0, 5));
  }
}

/** The vendor, library or platform names a text holds (links' random tokens taken out). */
function named(text) {
  const t = Lib.stripLinkTokens(String(text || ''));
  const out = [];
  for (const re of [Lib.VENDORS, Lib.VENDOR_RE, PLATFORM]) {
    const m = t.match(new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g'));
    if (m) out.push(...m);
  }
  return Array.from(new Set(out));
}
async function whiteLabel({ check, S }) {
  for (const W of await both(S, check)) {
    for (const s of W.screens.filter((x) => x.investor)) {
      const hits = named([s.title, s.body, s.toasts].join('\n')).concat(named(s.html.replace(/<script[\s\S]*?<\/script>/gi, '')));
      check(`${W.size} ${s.name}: no platform, vendor or library name`, hits.length === 0, Array.from(new Set(hits)));
    }
  }
  // Every investor email kind of 15-14, rendered by the portal's own email module.
  delete require.cache[require.resolve(path.join(ROOT, 'assets/js/emails.js'))];
  const E = require(path.join(ROOT, 'assets/js/emails.js'));
  const TEAM_ONLY = ['newDevice', 'confirmEmail', 'bankChangedFirm', 'crmConnected']; // server/test/emails-security.test.mjs: notices only a console person gets
  const mails = [];
  for (const variant of E.KINDS.security_notice.variants.filter((v) => TEAM_ONLY.indexOf(v) < 0)) mails.push({ tag: `security_notice ${variant}`, m: E.render('security_notice', Object.assign(E.KINDS.security_notice.sample(variant), { audience: 'investor' })) });
  mails.push({ tag: 'portal_access access', m: E.render('portal_access', E.KINDS.portal_access.sample('access')) });
  check(`the investor email kinds of 15-14 render (${mails.length})`, mails.length >= 2 && mails.every((x) => x.m && x.m.subject && x.m.text && x.m.html), mails.map((x) => x.tag));
  for (const { tag, m } of mails) {
    const hits = named([m.subject, m.preheader, m.text].join('\n')).concat(named(m.html));
    check(`investor email ${tag}: no platform, vendor or library name`, hits.length === 0, hits);
  }
}

/** Phase 15's files under assets/, server/ and the two public pages: the files_modified lists of its plans. */
function phaseFiles() {
  const dir = path.join(ROOT, '.planning/phases/15-security');
  const out = new Set();
  for (const f of fs.readdirSync(dir).filter((x) => /^15-\d\d-PLAN\.md$/.test(x))) {
    const lines = fs.readFileSync(path.join(dir, f), 'utf8').split('\n');
    const i = lines.indexOf('files_modified:');
    if (i < 0) continue;
    for (let k = i + 1; k < lines.length && /^  - /.test(lines[k]); k++) {
      const p = lines[k].replace(/^  - /, '').trim();
      if (/^(assets\/|server\/|security\.html$|disclosure\.html$)/.test(p)) out.add(p);
    }
  }
  const files = [];
  for (const p of out) {
    const abs = path.join(ROOT, p);
    if (!fs.existsSync(abs)) continue;
    if (fs.statSync(abs).isDirectory()) {
      const walkDir = (d) => fs.readdirSync(d).forEach((n) => (fs.statSync(path.join(d, n)).isDirectory() ? walkDir(path.join(d, n)) : files.push(path.relative(ROOT, path.join(d, n)))));
      walkDir(abs);
    } else files.push(p);
  }
  return files.filter((f) => !/\.(png|jpe?g|gif|webp|ico|pdf|woff2?|ttf|wasm)$/i.test(f)).sort();
}
/** The text with its comments blanked (line numbers kept): JS/CSS block and line comments, HTML comments. */
function uncommented(file, text) {
  const ext = path.extname(file).toLowerCase();
  const blank = (m) => m.replace(/[^\n]/g, ' ');
  if (ext === '.html' || ext === '.md') text = text.replace(/<!--[\s\S]*?-->/g, blank);
  if (['.js', '.mjs', '.cjs', '.css', '.html'].indexOf(ext) >= 0) {
    // A small scanner: strings and template text are kept, comments are blanked.
    let out = '';
    let i = 0;
    let q = '';
    while (i < text.length) {
      const c = text[i];
      const n = text[i + 1];
      if (q) {
        out += c;
        if (c === '\\') {
          out += n || '';
          i += 2;
          continue;
        }
        if (c === q || (c === '\n' && q !== '`')) q = '';
        i++;
        continue;
      }
      if (c === '/' && n === '*') {
        const end = text.indexOf('*/', i + 2);
        const stop = end < 0 ? text.length : end + 2;
        out += blank(text.slice(i, stop));
        i = stop;
        continue;
      }
      if (c === '/' && n === '/' && ext !== '.css' && !/[:\w]$/.test(out.slice(-1))) {
        const end = text.indexOf('\n', i);
        const stop = end < 0 ? text.length : end;
        out += blank(text.slice(i, stop));
        i = stop;
        continue;
      }
      if ((c === '"' || c === "'" || c === '`') && ext !== '.html') q = c;
      out += c;
      i++;
    }
    text = out;
  }
  return text;
}
const SUBJECTS = {};
function blameLine(file, n) {
  const out = execFileSync('git', ['-C', ROOT, 'blame', '--porcelain', '-L', `${n},${n}`, '--', file], { encoding: 'utf8', maxBuffer: 1 << 26 });
  const sha = out.split('\n')[0].split(' ')[0];
  const boundary = /\nboundary\n/.test(out);
  if (!SUBJECTS[sha]) SUBJECTS[sha] = /^0{40}$/.test(sha) ? '(not committed)' : execFileSync('git', ['-C', ROOT, 'log', '-1', '--format=%s', sha], { encoding: 'utf8' }).trim();
  return { sha: sha.slice(0, 8), subject: SUBJECTS[sha], boundary };
}
async function word({ check }) {
  const files = phaseFiles();
  check(`phase 15's files under assets/, server/ and the public pages are listed (${files.length})`, files.length >= 20, files.length);
  const scan = files.map((f) => ({ file: f, text: fs.readFileSync(path.join(ROOT, f), 'utf8') }));
  if (STANDIN) scan.push({ file: '(stand-in).js', text: '// a basic comment is allowed\nconst said = "It is basically done.";\n', standin: true });
  let bad = 0;
  for (const { file, text, standin } of scan) {
    const lines = uncommented(file, text).split('\n');
    lines.forEach((l, k) => {
      if (!Lib.WORD_RE.test(l)) return;
      const at = `${file}:${k + 1}`;
      if (standin) {
        bad++;
        return check(`${at}: the forbidden word outside a comment (stand-in, written by this phase)`, false, l.trim().slice(0, 120));
      }
      const b = blameLine(file, k + 1);
      if (b.boundary) {
        bad++;
        return check(`${at}: the forbidden word on a line whose commit cannot be told (shallow history: fetch more)`, false, b);
      }
      if (/\b15-\d\d\b/.test(b.subject) || b.subject === '(not committed)') {
        bad++;
        return check(`${at}: the forbidden word on a line phase 15 wrote`, false, { commit: b.sha, subject: b.subject.slice(0, 100), line: l.trim().slice(0, 120) });
      }
      console.log(`NOTE ${at}: the forbidden word on an older line, not phase 15's (${b.sha} ${b.subject.slice(0, 80)})`);
    });
  }
  check(`no line phase 15 wrote uses the forbidden word outside a comment (${scan.length} files)`, bad === 0, bad);
}

async function sizes({ check, S }) {
  for (const W of await both(S, check)) {
    for (const s of W.screens) {
      check(`${W.size} ${s.name}: a way out on screen, no sideways scroll`, s.outs.length > 0 && !s.wide, { outs: s.outs.slice(0, 4), wide: s.wide });
      if (s.primary) check(`${W.size} ${s.name}: ${s.primary.what} reachable by scrolling`, s.primary.has && s.primary.reached, s.primary);
    }
  }
}

Lib.runParts({ sentences, 'demo-line': demoLine, 'no-request': noRequest, 'white-label': whiteLabel, word, sizes }, { name: 'PHASE15 HONEST', unit: 'parts', flag: '--part', browser: true });
