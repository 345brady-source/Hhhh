// gate: browser
// last "CONSOLE FRAME: PASS (parts run: 4)"
// Plan 18-06 (UI-03, UI-05, UI-01, UI-10, UI-11; D-04, C1, C3; 18-UI-SPEC §6.1, §6.3, §7.13): the console's frame in the regal
// look and its "Ask me anything" control, measured in the portal itself, in the sandboxed frame that refuses every connection
// (lib18.framedAt), at 1280 and on the iPhone profile (Chromium stands in for WebKit: the NOTE line says so).
// Parts:
//   desktop  diy.html as an admin at 1280: a navy (--color-night) top bar, full width, 76px, holding the firm's lockup (.cs-client)
//            at the left and at the right exactly one .help-entry (a button, data-action help-open, aria-haspopup dialog, an
//            aria-hidden search icon and the words Ask me anything, 320px wide, italic Brygada 1918 16px in --color-on-night-2 on a
//            1px currentColor underline) and then the bell; .cs > .cs-nav holds the bar and nav; generated marks take the firm's
//            dark mark tokens
//   phone    the iPhone profile (filled in by Task 2)
//   managed  index.html staff (filled in by Task 2)
//   keys     the keyboard (filled in by Task 2)
//   NODE_PATH=$(npm root -g) node look-console-frame.js [--only desktop,phone,managed,keys]
// The last line is "CONSOLE FRAME: PASS (parts run: N)" or "CONSOLE FRAME: FAIL (parts run: N) - <failed parts>".
const X = require('./lib18.js');

const L = X.L;
const T = X.T;

/** Signs in on the console of `page` as `role`, opens `route` and waits for the frame. */
async function consoleAt(S, size, o) {
  o = o || {};
  const page = o.page || 'diy.html';
  const { A, fr, origin } = await X.framedAt(S, size, { page });
  await T.sample(fr, { role: o.role || (page === 'index.html' ? 'staff' : 'admin') });
  await fr.evaluate((r) => window.CVPortal.app.go(r), o.route || 'console');
  await fr.waitForSelector('.cs > .cs-nav nav a', { timeout: 15000 });
  await fr.evaluate(() => document.fonts.ready);
  // the pointer rests on the page's content, so no frame control is measured in its hover state
  if (size === 'desktop') await A.page.mouse.move(700, 500);
  await fr.waitForTimeout(300);
  return { A, fr, origin };
}

/** The computed rgb() of each CSS custom property named, as the page resolves it. */
const tokens = (fr, names) =>
  fr.evaluate((names) => {
    const p = document.createElement('i');
    document.querySelector('.cs').appendChild(p);
    const o = {};
    names.forEach((n) => {
      p.style.color = `var(${n})`;
      o[n] = getComputedStyle(p).color;
    });
    p.remove();
    return o;
  }, names);

/** Boxes, styles and structure of the frame, read in the page. */
const frame = (fr) =>
  fr.evaluate(() => {
    const box = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height };
    };
    const cs = document.querySelector('.cs');
    const nav = document.querySelector('.cs > .cs-nav');
    const bar = nav && nav.querySelector(':scope > .cs-bar');
    const menu = nav && nav.querySelector(':scope > nav');
    const help = Array.from(document.querySelectorAll('.help-entry'));
    const h = help[0];
    const hs = h ? getComputedStyle(h) : null;
    const bell = document.querySelector('.cs-bell');
    const client = document.querySelector('.cs-client');
    const meta = document.querySelector('.cs-client-meta');
    const name = document.querySelector('.cs-client .wm-name');
    const mark = document.querySelector('.cs-client .lockup .mark');
    const t = window.CVPortal.state.ws.tenant;
    const dark = window.CVPortal.brand.derive(t).dark;
    const cv = client ? getComputedStyle(client) : null;
    return {
      win: { w: innerWidth, h: innerHeight, sw: document.documentElement.scrollWidth },
      cs: box(cs),
      holds: { bar: !!bar, nav: !!menu, client: !!(bar && bar.querySelector(':scope > .cs-client')), hooks: !!(bar && bell && bar.contains(bell)) },
      bar: box(bar),
      barBg: bar ? getComputedStyle(bar).backgroundColor : '',
      count: help.length,
      help: h
        ? {
            box: box(h),
            tag: h.tagName,
            type: h.type,
            action: h.getAttribute('data-action'),
            popup: h.getAttribute('aria-haspopup'),
            icon: !!h.querySelector(':scope > svg[aria-hidden="true"]'),
            glyph: !!h.querySelector('svg circle[cx="11"][cy="11"][r="6.5"]') && !!h.querySelector('svg path[d="m16 16 4.5 4.5"]'),
            words: (h.querySelector(':scope > span') || {}).textContent || '',
            text: h.textContent,
            inBar: !!bar && bar.contains(h),
            style: hs.fontStyle,
            family: hs.fontFamily,
            size: hs.fontSize,
            color: hs.color,
            under: { w: hs.borderBottomWidth, s: hs.borderBottomStyle, c: hs.borderBottomColor },
            others: [hs.borderTopWidth, hs.borderLeftWidth, hs.borderRightWidth]
          }
        : null,
      bell: box(bell),
      bellInBar: !!bar && !!bell && bar.contains(bell),
      client: box(client),
      meta: meta ? { box: box(meta), text: meta.textContent, color: getComputedStyle(meta).color } : null,
      name: box(name),
      domain: t.domain,
      mark: !!mark,
      markTokens: cv ? { p: cv.getPropertyValue('--mark-p').trim(), a: cv.getPropertyValue('--mark-a').trim(), ink: cv.getPropertyValue('--mark-ink').trim() } : null,
      darkTokens: { p: dark['mark-p'], a: dark['mark-a'], ink: dark['mark-ink'] }
    };
  });

const near = (a, b, d) => Math.abs(a - b) <= (d === undefined ? 0.5 : d);
const notWritten = (part) => async ({ check }) => check(`${part}: not written yet (plan 18-06 Task 2)`, false);

const parts = {
  async desktop({ check, S }) {
    const { A, fr } = await consoleAt(S, 'desktop', { route: 'console-investors' });
    try {
      const tk = await tokens(fr, ['--color-night', '--color-on-night-2']);
      const f = await frame(fr);
      check('.cs > .cs-nav holds the top bar (.cs-bar, with the lockup and the bar hooks) and nav', f.holds.bar && f.holds.nav && f.holds.client && f.holds.hooks, f.holds);
      check(`the top bar is full width and 76px tall (${f.bar ? `${f.bar.l},${f.bar.t} ${f.bar.w}x${f.bar.h}` : 'none'}; window ${f.win.w})`, !!f.bar && near(f.bar.l, 0) && near(f.bar.w, f.win.w) && near(f.bar.h, 76) && near(f.bar.t, f.cs.t), { bar: f.bar, cs: f.cs, win: f.win });
      check('the top bar is navy (--color-night)', f.barBg === tk['--color-night'], { bg: f.barBg, night: tk['--color-night'] });
      check(`exactly one .help-entry on the page (${f.count})`, f.count === 1, f.count);
      const h = f.help;
      if (!h) return;
      check('it is a button (type button) with data-action help-open and aria-haspopup dialog', h.tag === 'BUTTON' && h.type === 'button' && h.action === 'help-open' && h.popup === 'dialog', h);
      check('it holds the search icon (aria-hidden, the §7.13 glyph) and the words "Ask me anything", nothing else', h.icon && h.glyph && h.words === 'Ask me anything' && h.text === 'Ask me anything', { icon: h.icon, glyph: h.glyph, words: h.words, text: h.text });
      check(`it is in the top bar, 320px wide (${h.box.w})`, h.inBar && near(h.box.w, 320), h.box);
      check(`its words are italic Brygada 1918 16px in --color-on-night-2 (${h.style} ${h.size} ${h.family.slice(0, 24)} ${h.color})`, h.style === 'italic' && /^"?Brygada 1918"?(,|$)/.test(h.family) && h.size === '16px' && h.color === tk['--color-on-night-2'], h);
      check('it is an engraved line: a 1px solid underline in currentColor, no other border', h.under.w === '1px' && h.under.s === 'solid' && h.under.c === h.color && h.others.every((w) => w === '0px'), { under: h.under, others: h.others, color: h.color });
      check('the firm\'s lockup is at the left of the bar, before the control', !!f.client && f.client.l < f.bar.l + 64 && f.client.r <= h.box.l, { client: f.client, help: h.box });
      check('the bell is in the bar, at the right, after the control', f.bellInBar && h.box.r <= f.bell.l && f.bell.r <= f.bar.r && f.bell.r >= f.bar.r - 64, { help: h.box, bell: f.bell, bar: f.bar });
      check('the control and the bell sit inside the bar\'s height', h.box.t >= f.bar.t && h.box.b <= f.bar.b && f.bell.t >= f.bar.t && f.bell.b <= f.bar.b, { help: h.box, bell: f.bell, bar: f.bar });
      check(`the firm's domain is beneath its name in --color-on-night-2 ("${f.meta ? f.meta.text : ''}")`, !!f.meta && f.meta.text === f.domain && f.meta.color === tk['--color-on-night-2'] && !!f.name && f.meta.box.t >= f.name.b - 1, { meta: f.meta, name: f.name, domain: f.domain });
      if (f.mark) check('the generated mark is drawn in the firm\'s dark mark tokens', f.markTokens.p === f.darkTokens.p && f.markTokens.a === f.darkTokens.a && f.markTokens.ink === f.darkTokens.ink, f);
      check('the page is no wider than the window', f.win.sw <= f.win.w, f.win);
      check('no script error', A.errors.length === 0, A.errors.slice(0, 3));
      check('zero requests left the origin', A.p10.outside.length === 0 && A.net.external.length === 0, A.p10.outside.concat(A.net.external).slice(0, 5));
    } finally {
      await A.context.close();
    }
  },
  phone: notWritten('phone'),
  managed: notWritten('managed'),
  keys: notWritten('keys')
};

L.runParts(parts, { name: 'CONSOLE FRAME', unit: 'parts', flag: '--only', browser: true });
