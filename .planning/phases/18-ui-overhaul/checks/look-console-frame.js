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
//            dark mark tokens. Below it a navy 256px rail: group names Ysabeau SC 14px --color-sky; items 16px on 36px rows
//            with a 44px hit area; the current item on --color-night-2 in --color-on-night at 600 with a 3px --color-sky left
//            marker; counts as --color-sky badges with --color-night figures at 600; the rail's menu still in the window
//            after the Investors page is scrolled to its end; the page on --color-paper with 48px top and 56px side padding;
//            at 1920 the content column is 1120px or less, centred
//   phone    the iPhone profile, diy.html admin: row 1 the lockup and the 44x44 bell, row 2 .help-entry full width and 44px
//            tall, row 3 the menu strip scrolling sideways inside its own box (its scrollWidth over its clientWidth, the page
//            exactly 390 wide) with a mask fading its right 40px and end padding so the last item, scrolled to the end, is
//            whole and clear of the fade; the current item underlined 3px in --color-sky; after a long page is scrolled the
//            strip is pinned at the top (as today); every control in the frame 44px or more
//   managed  index.html as Carrow & Vale staff at 1280: the operator bar above as today; the top bar (76px, navy, full width)
//            holds the lockup only (no .help-entry, no bell); the rail as on desktop; sponsor staff (role-sponsor) see the
//            frame's primary (.cs-btn-primary) in their firm's --brand-fill
//   keys     diy.html admin at 1280: the bar's children are, in order, the lockup, .help-entry and the bell, and no frame rule
//            sets CSS order on them; the lockup holds nothing focusable; from the top of the page Tab reaches .help-entry,
//            then the bell, then the menu's first item, in the order they are seen; .help-entry shows a 2px solid outline in
//            --color-focus-night offset 2px, with no transition on it; Enter and Space each open the Help dialog and Escape
//            closes it with focus back on .help-entry; with prefers-reduced-motion every frame transition is 0.01ms or less
// LOOK18_DOM=<folder>: each part also saves the page (the frame's HTML) of the console Overview and Investors it measures, at
// its size, as <folder>/<edition>-<route>-<size>.html (the managed part saves index.html at 1280 and 390), for sloplint18.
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

/** With LOOK18_DOM set: the console Overview and Investors of this frame saved at its size (the route it was on is restored). */
async function saveDom(fr, edition, size) {
  const dir = process.env.LOOK18_DOM;
  if (!dir) return;
  const fs = require('fs');
  const path = require('path');
  fs.mkdirSync(dir, { recursive: true });
  const was = await fr.evaluate(() => window.CVPortal.state.route);
  for (const route of ['console', 'console-investors']) {
    await fr.evaluate((r) => window.CVPortal.app.go(r), route);
    await fr.waitForFunction((r) => window.CVPortal.state.route === r && !!document.querySelector('.cs > .cs-nav nav a'), route, { timeout: 15000 });
    await fr.waitForTimeout(300);
    const file = path.join(dir, `${edition}-${route}-${size}.html`);
    fs.writeFileSync(file, await fr.content());
    console.log(`NOTE LOOK18_DOM saved ${file}`);
  }
  await fr.evaluate((r) => window.CVPortal.app.go(r), was);
  await fr.waitForTimeout(300);
}

const near = (a, b, d) => Math.abs(a - b) <= (d === undefined ? 0.5 : d);

/** The rail: its box, a group name, the items (box, hit area from ::after), the current item and a count. */
const rail = (fr) =>
  fr.evaluate(() => {
    const box = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height };
    };
    const nav = document.querySelector('.cs > .cs-nav');
    const menu = nav.querySelector(':scope > nav');
    const label = nav.querySelector('.cs-nav-label');
    const ls = label ? getComputedStyle(label) : null;
    const items = Array.from(menu.querySelectorAll('a')).map((a) => {
      const s = getComputedStyle(a);
      const af = getComputedStyle(a, '::after');
      const b = box(a);
      const top = af.content !== 'none' && af.position === 'absolute' ? parseFloat(af.top) || 0 : 0;
      const bottom = af.content !== 'none' && af.position === 'absolute' ? parseFloat(af.bottom) || 0 : 0;
      return { text: a.textContent.trim(), box: b, hit: b.h - top - bottom, size: s.fontSize, color: s.color, current: a.getAttribute('aria-current') === 'page', bg: s.backgroundColor, weight: s.fontWeight, left: [s.borderLeftWidth, s.borderLeftStyle, s.borderLeftColor], under: [s.borderBottomWidth, s.borderBottomStyle, s.borderBottomColor] };
    });
    const count = nav.querySelector('.cs-nav-count');
    const cs = count ? getComputedStyle(count) : null;
    const main = document.querySelector('.cs-main');
    const ms = getComputedStyle(main);
    return {
      nav: box(nav),
      navBg: getComputedStyle(nav).backgroundColor,
      menu: box(menu),
      menuScroll: { sw: menu.scrollWidth, cw: menu.clientWidth, sl: menu.scrollLeft, mask: getComputedStyle(menu).maskImage || getComputedStyle(menu).webkitMaskImage || '' },
      label: label ? { family: ls.fontFamily, size: ls.fontSize, color: ls.color, weight: ls.fontWeight } : null,
      items,
      count: count ? { bg: cs.backgroundColor, color: cs.color, weight: cs.fontWeight } : null,
      main: { box: box(main), bg: getComputedStyle(document.querySelector('.cs')).backgroundColor, pt: ms.paddingTop, pl: parseFloat(ms.paddingLeft), pr: parseFloat(ms.paddingRight), cw: main.clientWidth },
      win: { w: innerWidth, h: innerHeight, sw: document.documentElement.scrollWidth, sy: scrollY }
    };
  });
/** Makes sure the menu shows a count: one pending request is added to the sample when none is waiting. */
const withCount = (fr) =>
  T.ws(fr, (w) => {
    w.requests = w.requests || [];
    if (!w.requests.some((r) => r.status === 'pending')) {
      const i = w.investors[0];
      w.requests.push({ id: 'req-frame-check', investorId: i.id, kind: 'address', status: 'pending', at: '2026-11-01T12:00:00Z', detail: 'A check of the menu count' });
    }
  });
/** Every element of the frame (bar, rail, operator, preview and demo bars) and its transition durations over 0.01ms. */
const slowFrame = (fr) =>
  fr.evaluate(() =>
    Array.from(document.querySelectorAll('.cs > .cs-nav, .cs > .cs-nav *, .op, .op *, .pvbar, .pvbar *, .demo-bar, .demo-bar *'))
      .map((el) => ({ el: el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/)[0] : ''), d: getComputedStyle(el).transitionDuration }))
      .filter((x) => x.d.split(',').some((v) => parseFloat(v) * (/ms$/.test(v.trim()) ? 1 : 1000) > 0.01))
      .slice(0, 5)
  );

async function deskRail(check, A, fr, f) {
  await withCount(fr);
  await fr.evaluate(() => window.CVPortal.app.render());
  await fr.waitForTimeout(300);
  const tk = await tokens(fr, ['--color-night', '--color-night-2', '--color-on-night', '--color-on-night-2', '--color-sky', '--color-paper']);
  const r = await rail(fr);
  check(`the rail is navy and 256px wide, under the bar (${r.nav.w}px from ${r.nav.t})`, near(r.nav.w, 256) && r.navBg === tk['--color-night'] && near(r.nav.t, f.bar.b, 1), { nav: r.nav, bg: r.navBg, bar: f.bar });
  check('group names are Ysabeau SC 14px in --color-sky', !!r.label && /^"?Ysabeau SC"?(,|$)/.test(r.label.family) && r.label.size === '14px' && r.label.color === tk['--color-sky'], r.label);
  const rest = r.items.filter((i) => !i.current);
  const badRows = r.items.filter((i) => i.size !== '16px' || !near(i.box.h, 36) || i.hit < 44);
  check(`items are 16px on 36px rows with a 44px hit area (${r.items.length} items)`, r.items.length > 5 && badRows.length === 0, badRows.slice(0, 3));
  check('resting items are --color-on-night-2', rest.length > 0 && rest.every((i) => i.color === tk['--color-on-night-2']), rest.filter((i) => i.color !== tk['--color-on-night-2']).slice(0, 3));
  const cur = r.items.filter((i) => i.current);
  check('the current item is on --color-night-2 in --color-on-night at 600 with a 3px solid --color-sky left marker', cur.length === 1 && cur[0].bg === tk['--color-night-2'] && cur[0].color === tk['--color-on-night'] && cur[0].weight === '600' && cur[0].left[0] === '3px' && cur[0].left[1] === 'solid' && cur[0].left[2] === tk['--color-sky'], cur);
  check('counts are --color-sky badges with --color-night figures at 600', !!r.count && r.count.bg === tk['--color-sky'] && r.count.color === tk['--color-night'] && r.count.weight === '600', r.count);
  check(`the page is --color-paper with 48px top and 56px side padding (${r.main.pt}, ${r.main.pl}, ${r.main.pr})`, r.main.bg === tk['--color-paper'] && r.main.pt === '48px' && near(r.main.pl, 56) && near(r.main.pr, 56), r.main);
  await fr.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await fr.waitForTimeout(300);
  const e = await rail(fr);
  check(`scrolled to the end of the Investors page (${Math.round(e.win.sy)}px), the rail's menu is still in the window`, e.win.sy > 200 && e.menu.t < e.win.h && e.menu.b > 0 && e.items.some((i) => i.box.t >= 0 && i.box.b <= e.win.h), { menu: e.menu, sy: e.win.sy });
  await A.page.setViewportSize({ width: 1920, height: 1080 });
  await fr.waitForTimeout(400);
  const w = await rail(fr);
  const col = w.main.cw - w.main.pl - w.main.pr;
  check(`at 1920 the content column is 1120px or less (${col}) and centred (${w.main.pl} / ${w.main.pr})`, col <= 1120 && col >= 1000 && near(w.main.pl, w.main.pr, 1), w.main);
  await A.page.setViewportSize({ width: 1280, height: 800 });
}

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
      await deskRail(check, A, fr, f);
      await saveDom(fr, 'diy', '1280');
      check('no script error', A.errors.length === 0, A.errors.slice(0, 3));
      check('zero requests left the origin', A.p10.outside.length === 0 && A.net.external.length === 0, A.p10.outside.concat(A.net.external).slice(0, 5));
    } finally {
      await A.context.close();
    }
  },
  async phone({ check, S }) {
    const { A, fr } = await consoleAt(S, 'phone', { route: 'console-investors' });
    try {
      await withCount(fr);
      await fr.evaluate(() => window.CVPortal.app.render());
      await fr.waitForTimeout(400);
      await fr.evaluate(() => window.scrollTo(0, 0));
      const tk = await tokens(fr, ['--color-night', '--color-sky']);
      const f = await frame(fr);
      const r = await rail(fr);
      const h = f.help;
      check('.cs > .cs-nav holds the top bar and nav', f.holds.bar && f.holds.nav && f.holds.client && f.holds.hooks, f.holds);
      check('the bar is navy', f.barBg === tk['--color-night'], f.barBg);
      check(`row 1: the lockup and the bell side by side, the bell 44x44 at the right (${f.bell ? `${f.bell.w}x${f.bell.h}` : 'none'})`, !!f.bell && !!f.client && near(f.bell.w, 44) && near(f.bell.h, 44) && f.client.r <= f.bell.l && f.bell.t < f.client.b && f.client.t < f.bell.b && f.bell.r <= f.win.w && f.bell.r >= f.win.w - 32, { client: f.client, bell: f.bell });
      check(`row 2: .help-entry full width under row 1, 44px tall (${h ? `${h.box.l}-${h.box.r} x ${h.box.h}` : 'none'})`, !!h && h.box.t >= Math.max(f.client.b, f.bell.b) && near(h.box.l, f.client.l, 1) && near(h.box.r, f.bell.r, 1) && near(h.box.h, 44), { help: h && h.box, client: f.client, bell: f.bell });
      check('row 3: the menu strip under row 2', !!h && r.menu.t >= h.box.b, { menu: r.menu, help: h && h.box });
      check(`the strip scrolls sideways inside its own box (${r.menuScroll.sw} over ${r.menuScroll.cw}) while the page is exactly ${f.win.w} wide (${f.win.sw})`, r.menuScroll.sw > r.menuScroll.cw && f.win.sw === f.win.w && f.win.w === 390, { menu: r.menuScroll, win: f.win });
      check('a mask fades the strip\'s right 40px', /linear-gradient\(90deg/.test(r.menuScroll.mask) && /calc\(100% - 40px\)/.test(r.menuScroll.mask) && /(transparent|rgba\(0, 0, 0, 0\))\)$/.test(r.menuScroll.mask), r.menuScroll.mask);
      const cur = r.items.filter((i) => i.current);
      check('the current item is underlined 3px in --color-sky', cur.length === 1 && cur[0].under[0] === '3px' && cur[0].under[1] === 'solid' && cur[0].under[2] === tk['--color-sky'], cur);
      const small = [h && { what: 'Ask me anything', h: h.box.h, w: h.box.w }, f.bell && { what: 'bell', h: f.bell.h, w: f.bell.w }].concat(r.items.map((i) => ({ what: i.text, h: i.hit, w: i.box.w }))).filter((x) => !x || x.h < 44 || x.w < 44);
      check('every control in the frame is 44px or more', small.length === 0, small.slice(0, 4));
      await fr.evaluate(() => {
        const m = document.querySelector('.cs > .cs-nav > nav');
        m.scrollLeft = m.scrollWidth;
      });
      await fr.waitForTimeout(300);
      const end = await rail(fr);
      const last = end.items[end.items.length - 1];
      check(`scrolled to its end, the last item ("${last.text}") is whole and clear of the fade (${Math.round(last.box.r)} <= ${Math.round(end.menu.r - 40)})`, last.box.l >= end.menu.l && last.box.r <= end.menu.r - 40 + 0.5, { last: last.box, menu: end.menu, sl: end.menuScroll.sl });
      await fr.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await fr.waitForTimeout(400);
      const p = await rail(fr);
      check(`after the long page is scrolled (${Math.round(p.win.sy)}px) the strip is pinned at the top (${Math.round(p.menu.t)})`, p.win.sy > 400 && near(p.menu.t, 0, 1) && p.menu.b <= p.win.h, { menu: p.menu, sy: p.win.sy });
      check('the page is still exactly the window\'s width', p.win.sw === p.win.w, p.win);
      await saveDom(fr, 'diy', '390');
      check('no script error', A.errors.length === 0, A.errors.slice(0, 3));
      check('zero requests left the origin', A.p10.outside.length === 0 && A.net.external.length === 0, A.p10.outside.concat(A.net.external).slice(0, 5));
    } finally {
      await A.context.close();
    }
  },

  async managed({ check, S }) {
    const { A, fr } = await consoleAt(S, 'desktop', { page: 'index.html', role: 'staff', route: 'console-investors' });
    try {
      const tk = await tokens(fr, ['--color-night', '--color-sky']);
      const f = await frame(fr);
      const op = await fr.evaluate(() => {
        const o = document.querySelector('.op');
        if (!o) return null;
        const r = o.getBoundingClientRect();
        return { t: r.top, b: r.bottom, h: r.height, bg: getComputedStyle(o).backgroundColor };
      });
      check('the operator bar is above the console, as today', !!op && op.t === 0 && near(op.b, f.cs.t, 1), { op, cs: f.cs });
      check(`the top bar is navy, full width and 76px tall (${f.bar ? `${f.bar.w}x${f.bar.h}` : 'none'})`, !!f.bar && near(f.bar.l, 0) && near(f.bar.w, f.win.w) && near(f.bar.h, 76) && near(f.bar.t, f.cs.t) && f.barBg === tk['--color-night'], { bar: f.bar, bg: f.barBg });
      const inBar = await fr.evaluate(() => Array.from(document.querySelector('.cs > .cs-nav > .cs-bar').children).map((e) => e.className));
      check(`the top bar holds the lockup only: no .help-entry, no bell (${JSON.stringify(inBar)})`, f.count === 0 && !f.bell && inBar.length === 1 && inBar[0] === 'cs-client' && f.holds.client, inBar);
      const r = await rail(fr);
      check(`the rail is navy and 256px wide (${r.nav.w})`, near(r.nav.w, 256) && r.navBg === tk['--color-night'], { nav: r.nav, bg: r.navBg });
      check('group names are Ysabeau SC 14px in --color-sky', !!r.label && /^"?Ysabeau SC"?(,|$)/.test(r.label.family) && r.label.size === '14px' && r.label.color === tk['--color-sky'], r.label);
      await T.sample(fr, { role: 'sponsor' });
      await fr.evaluate(() => window.CVPortal.app.go('console-investors'));
      await fr.waitForSelector('.cs > .cs-nav nav a', { timeout: 15000 });
      await fr.waitForTimeout(300);
      const sp = await fr.evaluate(() => {
        const main = document.querySelector('.cs-main');
        const b = document.createElement('button');
        b.className = 'cs-btn cs-btn-primary';
        b.textContent = 'probe';
        main.appendChild(b);
        const p = document.createElement('i');
        main.appendChild(p);
        p.style.color = 'var(--brand-fill)';
        const out = { role: document.body.classList.contains('role-sponsor'), primary: getComputedStyle(b).backgroundColor, fill: getComputedStyle(p).color, bar: getComputedStyle(document.querySelector('.cs-bar')).backgroundColor };
        b.remove();
        p.remove();
        return out;
      });
      check(`sponsor staff see the frame's primary in their firm's --brand-fill (${sp.primary})`, sp.role && sp.primary === sp.fill, sp);
      check('the bar stays navy for sponsor staff', sp.bar === tk['--color-night'], sp);
      if (process.env.LOOK18_DOM) {
        await T.sample(fr, { role: 'staff' });
        await saveDom(fr, 'managed', '1280');
        const ph = await consoleAt(S, 'phone', { page: 'index.html', role: 'staff' });
        try {
          await saveDom(ph.fr, 'managed', '390');
        } finally {
          await ph.A.context.close();
        }
      }
      check('no script error', A.errors.length === 0, A.errors.slice(0, 3));
      check('zero requests left the origin', A.p10.outside.length === 0 && A.net.external.length === 0, A.p10.outside.concat(A.net.external).slice(0, 5));
    } finally {
      await A.context.close();
    }
  },

  async keys({ check, S }) {
    const { A, fr } = await consoleAt(S, 'desktop', { route: 'console-investors' });
    try {
      const tk = await tokens(fr, ['--color-focus-night']);
      const order = await fr.evaluate(() => {
        const bar = document.querySelector('.cs > .cs-nav > .cs-bar');
        const kids = Array.from(bar.children).map((e) => e.className.split(/\s+/)[0]);
        const client = bar.querySelector('.cs-client');
        const focusable = client.querySelectorAll('a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])').length + (client.matches('[tabindex]') ? 1 : 0);
        const ord = ['.help-entry', '.cs-bell'].map((s) => getComputedStyle(document.querySelector(s)).order);
        return { kids, focusable, ord };
      });
      check(`the bar's children are, in order, the lockup, .help-entry and the bell (${order.kids.join(', ')})`, JSON.stringify(order.kids) === JSON.stringify(['cs-client', 'help-entry', 'cs-bell']), order.kids);
      const css = require('fs').readFileSync(require('path').join(X.ROOT, 'assets/css/console.css'), 'utf8');
      check('no frame rule sets CSS order on .help-entry or the bell (computed order 0)', order.ord.every((o) => o === '0') && !/(\.help-entry|\.cs-bell)[^{]*\{[^}]*[{;\s]order\s*:/.test(css), order.ord);
      check('the lockup holds nothing focusable', order.focusable === 0, order.focusable);
      await fr.evaluate(() => {
        window.scrollTo(0, 0);
        const s = document.createElement('span');
        s.id = 'frame-check-start';
        s.tabIndex = -1;
        document.body.prepend(s);
        s.focus();
      });
      const seen = [];
      for (let i = 0; i < 3; i++) {
        await A.page.keyboard.press('Tab');
        await fr.waitForTimeout(80);
        seen.push(
          await fr.evaluate(() => {
            const a = document.activeElement;
            const r = a.getBoundingClientRect();
            const first = document.querySelector('.cs > .cs-nav > nav a');
            return { what: a.matches('.help-entry') ? 'help-entry' : a.matches('.cs-bell') ? 'bell' : a === first ? 'menu' : a.tagName + '.' + a.className, l: r.left, t: r.top };
          })
        );
        if (i === 0) {
          const ring = await fr.evaluate(() => {
            const s = getComputedStyle(document.activeElement);
            return { style: s.outlineStyle, width: s.outlineWidth, color: s.outlineColor, offset: s.outlineOffset, transition: s.transitionProperty, visible: document.activeElement.matches(':focus-visible') };
          });
          check(`.help-entry shows a 2px solid outline in --color-focus-night offset 2px, instant (${ring.width} ${ring.style} ${ring.color} ${ring.offset})`, seen[0].what === 'help-entry' && ring.visible && ring.style === 'solid' && ring.width === '2px' && ring.color === tk['--color-focus-night'] && ring.offset === '2px' && !/outline|\ball\b/.test(ring.transition), ring);
        }
      }
      await fr.evaluate(() => document.getElementById('frame-check-start').remove());
      check(`from the top of the page Tab reaches Ask me anything, the bell, then the menu (${seen.map((x) => x.what).join(', ')})`, JSON.stringify(seen.map((x) => x.what)) === JSON.stringify(['help-entry', 'bell', 'menu']), seen);
      check('in the order they are seen: the control left of the bell, the menu under the bar', seen.length === 3 && seen[0].l < seen[1].l && seen[2].t > Math.max(seen[0].t, seen[1].t), seen);
      for (const key of ['Enter', 'Space']) {
        await fr.focus('.help-entry');
        await A.page.keyboard.press(key);
        const opened = await fr.waitForSelector('#dlg[open].dlg-help', { timeout: 5000 }).then(() => true, () => false);
        const head = await fr.evaluate(() => ((document.querySelector('#dlg[open] .dlg-head h2') || {}).textContent || ''));
        check(`${key} on .help-entry opens the Help dialog`, opened && head === 'Help', { opened, head });
        await A.page.keyboard.press('Escape');
        await fr.waitForTimeout(400);
        const back = await fr.evaluate(() => ({ open: !!document.querySelector('#dlg[open]'), on: document.activeElement && document.activeElement.matches('.help-entry') }));
        check(`opened by ${key}, Escape closes it and focus returns to .help-entry`, !back.open && back.on, back);
      }
      await A.page.emulateMedia({ reducedMotion: 'reduce' });
      await fr.waitForTimeout(150);
      const slow = await slowFrame(fr);
      check('with prefers-reduced-motion every frame transition lasts 0.01ms or less', slow.length === 0, slow);
      check('no script error', A.errors.length === 0, A.errors.slice(0, 3));
    } finally {
      await A.context.close();
    }
  }
};

L.runParts(parts, { name: 'CONSOLE FRAME', unit: 'parts', flag: '--only', browser: true });
