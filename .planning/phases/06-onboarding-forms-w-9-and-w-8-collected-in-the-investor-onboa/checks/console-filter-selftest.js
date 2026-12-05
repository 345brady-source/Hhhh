#!/usr/bin/env node
// Selftest of the shared console collector in lib.js open() (debug session focus-policy).
// Chromium 158 refuses focus() without a user gesture inside a sandboxed iframe that has no allow="focus-without-user-activation"
// (the artifact host's frame as the checks build it) and prints exactly
//   "Permissions policy violation: focus-without-user-activation is not allowed in this document."
// The portal's route-change focus (app.js toTop) hits it on routes reached without a gesture; the browser simply leaves focus
// where it is. lib.js lets that one exact line through and nothing else. This selftest runs the real Lib.open() on a page that
// holds a sandboxed frame and requires:
//   focus    the frame calls focus() at load: the browser really prints the line (seen by a raw listener) and A.errors stays empty
//   others   every other console error still lands in A.errors: the same line with text after it, the same line for another
//            feature, a page's own console.error quoting the line inside a longer message, a plain console.error, and an
//            uncaught exception (pageerror)
//   NODE_PATH=$(npm root -g) node console-filter-selftest.js
// The last line is "CONSOLE FILTER SELFTEST: PASS (n checks)" or "CONSOLE FILTER SELFTEST: FAIL (n of m failed)".
const http = require('http');
const { chromium } = require('playwright');
const Lib = require('./lib.js');

const SANDBOX = 'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals allow-downloads';
const LINE = 'Permissions policy violation: focus-without-user-activation is not allowed in this document.';
const PAGES = {
  focus: `<input id="a"><script>document.getElementById('a').focus();</script>`,
  others: `<script>
    console.error(${JSON.stringify(LINE + ' extra')});
    console.error(${JSON.stringify(LINE.replace('focus-without-user-activation', 'camera'))});
    console.error(${JSON.stringify('wrapped: ' + LINE)});
    console.error('plain console error');
    setTimeout(() => { throw new Error('uncaught boom'); }, 0);
  </script>`
};

let failed = 0;
let total = 0;
const check = (name, ok, detail) => {
  total++;
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${ok ? '' : ' :: ' + JSON.stringify(detail)}`);
};

const srv = http.createServer((q, r) => {
  r.setHeader('content-type', 'text/html; charset=utf-8');
  const m = q.url.match(/^\/(host|inner)-(\w+)$/);
  if (!m || !PAGES[m[2]]) return r.end('none');
  if (m[1] === 'inner') return r.end(`<!doctype html><html><body>${PAGES[m[2]]}</body></html>`);
  r.end(`<!doctype html><html><body style="margin:0"><iframe id="art" sandbox="${SANDBOX}" src="/inner-${m[2]}" style="border:0;width:100vw;height:100vh"></iframe></body></html>`);
});

srv.listen(0, '127.0.0.1', async () => {
  const origin = `http://127.0.0.1:${srv.address().port}`;
  const browser = await chromium.launch();
  const S = { browser, origin };
  try {
    for (const name of Object.keys(PAGES)) {
      const A = await Lib.open(S);
      const raw = [];
      A.page.on('console', (m) => m.type() === 'error' && raw.push(m.text()));
      await A.page.goto(`${origin}/host-${name}`);
      await A.page.waitForSelector('#art');
      await A.page.waitForTimeout(500);
      if (name === 'focus') {
        const inFrame = await (await (await A.page.$('#art')).contentFrame()).evaluate(() => ({ active: document.activeElement && document.activeElement.id, allowed: document.featurePolicy ? document.featurePolicy.allowsFeature('focus-without-user-activation') : null }));
        check('focus: the browser prints the exact refused-focus line in the sandboxed frame', raw.includes(LINE), { raw, browser: browser.version() });
        check('focus: the refused focus() leaves focus where it was (the line reports a real refusal)', inFrame.active !== 'a' && inFrame.allowed === false, inFrame);
        check('focus: the collector lets that one exact line through (A.errors empty)', A.errors.length === 0, A.errors);
      } else {
        const want = ['console: ' + LINE + ' extra', 'console: ' + LINE.replace('focus-without-user-activation', 'camera'), 'console: wrapped: ' + LINE, 'console: plain console error'];
        want.forEach((w) => check(`others: still collected - ${JSON.stringify(w.slice(9, 80))}`, A.errors.includes(w), A.errors));
        check('others: an uncaught exception is still collected', A.errors.some((e) => /^pageerror: .*uncaught boom/.test(e)), A.errors);
      }
      await A.context.close();
    }
  } catch (e) {
    check('selftest ran to the end', false, String(e && e.stack ? e.stack : e));
  }
  await browser.close();
  srv.close();
  console.log(failed ? `CONSOLE FILTER SELFTEST: FAIL (${failed} of ${total} failed)` : `CONSOLE FILTER SELFTEST: PASS (${total} checks)`);
  process.exitCode = failed ? 1 : 0;
});
