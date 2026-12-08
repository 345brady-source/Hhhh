// gate: browser
// last "INVESTOR FRAME: PASS (parts run: 5)"
// Plan 18-09 (UI-04, UI-05, UI-09, UI-10, UI-11; D-04, D-07, D-16, C2; 18-UI-SPEC §6.2, §6.3): the investor's frame in the
// regal look, measured in the portal itself, in the sandboxed frame that refuses every connection (lib18.framedAt), Kestrel
// Bay as the sample investor (lib10 sample), clock 2026-11-27. Chromium with the iPhone 13 profile stands in for WebKit on
// the phone (the NOTE line says so).
// Phase 19 (19-09): every part runs on index.html, the managed edition, whose frame phase 19 leaves unchanged (BR-01). The
// self-serve frame (diy.html) is phase 19's FRAME19 (19-brand-and-investor-overhaul/checks/frame19.js). The assertions that
// exist only in the self-serve edition were removed here (the managed edition has no help): old -> new, in 19-09-SUMMARY.md.
// Parts:
//   desktop     1280x800, Home: .pt-head has a 4px top border in --brand-fill; the top row (.pt-top) 44px tall holding the
//               signed-in name (600), the account title and Sign out, an A with href #sign-in (the phone menu's Sign out,
//               .pt-nav-out, also an A with href #sign-in); the masthead (.pt-head-in) 76px with the lockup's centre within
//               2px of the row's centre; the tab row (.pt-tabs) 52px with a 3px double --color-ink bottom border, the NAV
//               labels in order (the six of §6.2: Home, Investments, Distributions, Documents, Updates, Account) in
//               Ysabeau SC 16px 500, the current one with a 2px solid --brand-fill bottom border, the tabs' group centred
//               within 2px; the container 1160px or less, centred; after Home is scrolled to its end the tab row's top is 0
//               and the top row is off screen; the footer (.pt-foot) on --color-night with the support line, the disclaimer
//               and the legal line, and no help-open control in it; the brand header option takes the firm's header colour
//   mid         1024x800, Home: the tabs in the tab row, at its left (the first tab's left edge on the container's content
//               edge); the document as wide as the window
//   narrow      768x1024 and the iPhone profile, Home: one bar (.pt-head) 64px tall (border excluded) with a 3px double
//               --color-ink bottom border: the lockup at the left (its name on one line, ellipsised when long, the full
//               name in .pt-logo's accessible name), then the Menu button 44px tall, left to right; the tabs hidden until
//               Menu opens them, then the NAV tabs and Sign out (an A, #sign-in) in the open menu; the document as wide as
//               the window
//   invitation  index.html: an investor still to activate (its activation page) and the sign-in page: no .help-entry and
//               no help- class
//   keys        1280, Home: Tab moves through the NAV tabs in the order they are seen (left to right)
// LOOK18_DOM=<folder>: each part also saves page.content() of every screen it measures, at its size, as
// <folder>/investor-<screen>-<width>.html, for sloplint18.
// Screenshots: P6_OUT/look-investor-frame (and the owner's set, P6_SHOTS).
//   NODE_PATH=$(npm root -g) node look-investor-frame.js [--only desktop,mid,narrow,invitation,keys]
// The last line is "INVESTOR FRAME: PASS (parts run: N)" or "INVESTOR FRAME: FAIL (parts run: N) - <failed parts>".
const fs = require('fs');
const path = require('path');
const X = require('./lib18.js');

const L = X.L;
const T = X.T;
const DAY = '2026-11-27';
// The tabs: portal.js's NAV, in order, each drawn where its page exists (the six of §6.2, and Messages where plan 14-04's
// self-serve Messages page is loaded); read from the source and the page, never written here.
const NAV_SRC = (() => {
  const src = fs.readFileSync(path.join(X.ROOT, 'assets/js/portal.js'), 'utf8');
  const m = /const NAV = \[([\s\S]*?)\n  \];/.exec(src);
  return m ? Array.from(m[1].matchAll(/\['([\w-]+)', '([^']+)'\]/g)).map((x) => [x[1], x[2]]) : [];
})();
const SIX = ['Home', 'Investments', 'Distributions', 'Documents', 'Updates', 'Account'];
let NAV = SIX;
/** NAV's labels whose page the frame has, in NAV's order; they must include the six of §6.2 in their order. */
async function navOf(fr) {
  const keys = await fr.evaluate((ks) => ks.filter((k) => !!window.CVPortal.views[k]), NAV_SRC.map((x) => x[0]));
  NAV = NAV_SRC.filter((x) => keys.indexOf(x[0]) >= 0).map((x) => x[1]);
  return NAV;
}
const ASK = 'Ask me anything';
const OUT = () => {
  const d = path.join(L.OUT, 'look-investor-frame');
  fs.mkdirSync(d, { recursive: true });
  return d;
};

L.describeShots([
  [/^home-1280\.png$/, 'Investor Home at 1280x800: the sponsor rule, top row, centred masthead, tab row with Ask me anything at its right (this tree)'],
  [/^home-1280-scrolled\.png$/, 'Investor Home at 1280 scrolled down: the tab row stays at the top, the rows above have scrolled away (this tree)'],
  [/^home-1024\.png$/, 'Investor Home at 1024: the tabs at the left of the tab row, Ask me anything at its right (this tree)'],
  [/^home-(768|390)\.png$/, 'Investor Home at 768 / on the phone (390x844): one bar, the lockup, the magnifier and Menu (this tree)'],
  [/^home-(768|390)-menu\.png$/, 'The same with the Menu open: the tabs and Sign out (this tree)'],
  [/^brand-header-1280\.png$/, 'Investor Home at 1280 with the brand header option (the header in the firm\'s colour) (this tree)'],
  [/^(invite|invite-message|activation-done|bank-done|join|sign-in|co-message)-(1280|390)\.png$/, 'An invitation, sign-up, sign-in, finished activation or bank update, or message page: Ask me anything at the header\'s right (this tree)'],
  [/^(activation|bank)-(1280|390)\.png$/, 'An activation or bank update step: no footer and no Ask me anything, as no Help was there before (this tree)'],
  [/^managed-activation-1280\.png$/, 'The managed edition\'s activation page: no Ask me anything (this tree)'],
  [/^keys-1280\.png$/, 'Ask me anything focused from the keyboard at 1280: its focus ring (this tree)']
]);

/* ---------- opening the portal ---------- */
const SIZE = {
  1280: { size: 'desktop' },
  1024: { size: 'desktop', vp: { width: 1024, height: 800 } },
  768: { size: 'desktop', vp: { width: 768, height: 1024 } },
  390: { size: 'phone' }
};
/** The sample investor on Home of diy.html (or o.page) at width w (1280, 1024, 768 or 390). */
async function openAt(S, w, o) {
  o = o || {};
  const z = SIZE[w];
  const { A, fr } = await X.framedAt(S, z.size, { page: o.page || 'index.html', freeze: DAY });
  if (z.vp) await A.page.setViewportSize(z.vp);
  await T.sample(fr, { role: o.role || 'investor' });
  if (o.prep) await o.prep(fr);
  await go(fr, o.route || 'overview');
  await navOf(fr);
  if (z.size === 'desktop') await A.page.mouse.move(Math.min(z.vp ? z.vp.width : 1280, 1000) - 40, (z.vp ? z.vp.height : 800) - 40);
  return { A, fr };
}
async function go(fr, h, wait) {
  await fr.evaluate((h) => (location.hash = h), h);
  await fr.waitForTimeout(wait || 700);
  await fr.evaluate(() => document.fonts.ready);
}
async function shot(A, name) {
  await A.page.screenshot({ path: path.join(OUT(), `${name}.png`) });
}
/** With LOOK18_DOM set: the page as it stands saved as investor-<screen>-<width>.html. */
async function saveDom(fr, screen, w) {
  const dir = process.env.LOOK18_DOM;
  if (!dir) return;
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `investor-${screen}-${w}.html`);
  fs.writeFileSync(file, await fr.content());
  console.log(`NOTE LOOK18_DOM saved ${file}`);
}

/** The computed rgb() of each CSS custom property named, as the investor page resolves it. */
const tokens = (fr, names) =>
  fr.evaluate((names) => {
    const p = document.createElement('i');
    (document.querySelector('.pt') || document.body).appendChild(p);
    const o = {};
    names.forEach((n) => {
      p.style.color = `var(${n})`;
      o[n] = getComputedStyle(p).color;
    });
    p.remove();
    return o;
  }, names);

/** Boxes, styles and words of the investor frame, read in the page. */
const frameOf = (fr) =>
  fr.evaluate(() => {
    const box = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height };
    };
    const st = (el, props) => {
      if (!el) return null;
      const s = getComputedStyle(el);
      const o = {};
      props.forEach((p) => (o[p] = s.getPropertyValue(p)));
      return o;
    };
    const q = (s) => document.querySelector(s);
    const head = q('.pt-head');
    const top = q('.pt-top');
    const mast = q('.pt-head-in');
    const tabs = q('.pt-tabs');
    const tabsIn = q('.pt-tabs-in');
    const nav = q('.pt-nav');
    const links = Array.from(document.querySelectorAll('.pt-nav a:not(.pt-nav-out)'));
    const help = Array.from(document.querySelectorAll('.help-entry'));
    const hl = help[0];
    const span = hl && hl.querySelector(':scope > span');
    const tin = tabsIn ? getComputedStyle(tabsIn) : null;
    const foot = q('.pt-foot');
    return {
      win: { w: innerWidth, h: innerHeight, sw: document.documentElement.scrollWidth },
      head: { box: box(head), st: st(head, ['border-top-width', 'border-top-style', 'border-top-color', 'border-bottom-width', 'border-bottom-style', 'border-bottom-color', 'position']), client: head ? head.clientHeight : 0 },
      top: { box: box(top), shown: !!top && top.offsetParent !== null },
      name: (() => {
        const n = q('.pt-user-name');
        return n ? { text: n.textContent, weight: getComputedStyle(n).fontWeight, inTop: !!top && top.contains(n), shown: n.offsetParent !== null } : null;
      })(),
      acct: (() => {
        const n = q('.pt-user-acct');
        return n ? { text: n.textContent, inTop: !!top && top.contains(n), shown: n.offsetParent !== null } : null;
      })(),
      signout: Array.from(document.querySelectorAll('.pt-signout, .pt-nav-out')).map((a) => ({ cls: a.className, tag: a.tagName, href: a.getAttribute('href'), text: a.textContent.trim(), inTop: !!top && top.contains(a), box: box(a) })),
      mast: box(mast),
      logo: (() => {
        const lg = q('.pt-logo');
        const lu = q('.pt-logo .lockup');
        const nm = q('.pt-logo .wm-name');
        return lg ? { box: box(lu || lg), label: lg.getAttribute('aria-label') || '', name: nm ? { box: box(nm), st: st(nm, ['white-space', 'text-overflow', 'overflow-x']), lh: parseFloat(getComputedStyle(nm).lineHeight) || 0, text: nm.textContent } : null } : null;
      })(),
      tabs: { box: box(tabs), st: st(tabs, ['border-bottom-width', 'border-bottom-style', 'border-bottom-color']) },
      container: tabsIn ? { box: box(tabsIn), pl: parseFloat(tin.paddingLeft), pr: parseFloat(tin.paddingRight) } : null,
      nav: { box: box(nav), shown: !!nav && getComputedStyle(nav).display !== 'none' },
      links: links.map((a) => {
        const s = getComputedStyle(a);
        return { text: a.textContent.trim(), cur: a.getAttribute('aria-current') === 'page', box: box(a), family: s.fontFamily, size: s.fontSize, weight: s.fontWeight, bb: { w: s.borderBottomWidth, s: s.borderBottomStyle, c: s.borderBottomColor }, shown: a.offsetParent !== null && a.getBoundingClientRect().width > 0 };
      }),
      count: help.length,
      help: hl
        ? {
            box: box(hl),
            tag: hl.tagName,
            type: hl.type,
            action: hl.getAttribute('data-action'),
            popup: hl.getAttribute('aria-haspopup'),
            icon: !!hl.querySelector(':scope > svg[aria-hidden="true"]'),
            text: hl.textContent.trim(),
            label: hl.getAttribute('aria-label'),
            inTabs: !!tabs && tabs.contains(hl),
            inHead: !!head && head.contains(hl),
            st: st(hl, ['font-style', 'font-family', 'font-size', 'color', 'border-top-width', 'border-top-style', 'border-bottom-width']),
            span: span ? { box: box(span), clip: getComputedStyle(span).clipPath, pos: getComputedStyle(span).position } : null
          }
        : null,
      menu: (() => {
        const m = q('.pt-menu');
        return m ? { box: box(m), shown: getComputedStyle(m).display !== 'none', text: m.textContent.trim() } : null;
      })(),
      foot: foot ? { bg: getComputedStyle(foot).backgroundColor, text: foot.innerText, help: foot.querySelectorAll('[data-action="help-open"]').length } : null
    };
  });

const near = (a, b, d) => Math.abs(a - b) <= (d === undefined ? 0.5 : d);
const px = (v) => Math.round(v * 10) / 10;

/* ---------- parts ---------- */
const parts = {
  async desktop({ check, S }) {
    const { A, fr } = await openAt(S, 1280);
    try {
      const tk = await tokens(fr, ['--brand-fill', '--color-ink', '--color-ink-3', '--color-night']);
      const t = await fr.evaluate(() => {
        const t = window.CVPortal.state.ws.tenant;
        return { team: t.support.team, email: t.support.email, disclaimer: t.disclaimer, legal: t.legalName };
      });
      const f = await frameOf(fr);
      await shot(A, 'home-1280');
      await saveDom(fr, 'overview', 1280);
      const hs = f.head.st || {};
      check(`the header has a 4px solid top border in --brand-fill (${hs['border-top-width']} ${hs['border-top-style']} ${hs['border-top-color']})`, hs['border-top-width'] === '4px' && hs['border-top-style'] === 'solid' && hs['border-top-color'] === tk['--brand-fill'], { hs, fill: tk['--brand-fill'] });
      check(`the top row is 44px tall (${f.top.box ? px(f.top.box.h) : 'none'})`, !!f.top.box && f.top.shown && near(f.top.box.h, 44), f.top);
      check(`the top row holds the signed-in name in 600 and the account title (${f.name && f.name.text}, ${f.acct && f.acct.text})`, !!f.name && f.name.inTop && f.name.shown && f.name.weight === '600' && !!f.name.text && !!f.acct && f.acct.inTop && f.acct.shown && !!f.acct.text, { name: f.name, acct: f.acct });
      const so = f.signout.find((x) => x.cls.indexOf('pt-signout') >= 0);
      const out = f.signout.find((x) => x.cls.indexOf('pt-nav-out') >= 0);
      check('Sign out at the right of the top row is a link (A, href #sign-in) saying Sign out', !!so && so.inTop && so.tag === 'A' && so.href === '#sign-in' && so.text === 'Sign out' && !!f.name && so.box.l > 0 && f.top.box && so.box.r <= f.top.box.r, so);
      check("the phone menu's Sign out is also a link (A, href #sign-in) saying Sign out", !!out && out.tag === 'A' && out.href === '#sign-in' && out.text === 'Sign out', out);
      check(`the masthead is 76px tall (${f.mast ? px(f.mast.h) : 'none'})`, !!f.mast && near(f.mast.h, 76), f.mast);
      const lc = f.logo && f.logo.box ? { x: f.logo.box.l + f.logo.box.w / 2, y: f.logo.box.t + f.logo.box.h / 2 } : null;
      const mc = f.mast ? { x: f.mast.l + f.mast.w / 2, y: f.mast.t + f.mast.h / 2 } : null;
      check(`the lockup's centre is within 2px of the masthead's centre (${lc ? `${px(lc.x)},${px(lc.y)}` : 'none'} vs ${mc ? `${px(mc.x)},${px(mc.y)}` : 'none'})`, !!lc && !!mc && near(lc.x, mc.x, 2) && near(lc.y, mc.y, 2), { lc, mc });
      const ts = f.tabs.st || {};
      check(`the tab row is 52px tall with a 3px double --color-ink bottom border (${f.tabs.box ? px(f.tabs.box.h) : 'none'}px; ${ts['border-bottom-width']} ${ts['border-bottom-style']} ${ts['border-bottom-color']})`, !!f.tabs.box && near(f.tabs.box.h - parseFloat(ts['border-bottom-width'] || 0), 52) && ts['border-bottom-width'] === '3px' && ts['border-bottom-style'] === 'double' && ts['border-bottom-color'] === tk['--color-ink'], f.tabs);
      const shown = f.links.filter((x) => x.shown);
      check(`the tabs in NAV's order, the six of §6.2 among them (${shown.map((x) => x.text).join(', ')})`, JSON.stringify(shown.map((x) => x.text)) === JSON.stringify(NAV) && JSON.stringify(NAV.filter((x) => SIX.indexOf(x) >= 0)) === JSON.stringify(SIX), { shown: shown.map((x) => x.text), NAV });
      check('each tab in Ysabeau SC 16px 500', shown.length === NAV.length && shown.every((x) => /^"?Ysabeau SC"?/.test(x.family) && x.size === '16px' && x.weight === '500'), shown.map((x) => [x.family, x.size, x.weight]));
      const cur = shown.filter((x) => x.cur);
      check(`the current tab (${cur.map((x) => x.text).join(', ')}) has a 2px solid --brand-fill bottom border; the others none`, cur.length === 1 && cur[0].text === 'Home' && cur[0].bb.w === '2px' && cur[0].bb.s === 'solid' && cur[0].bb.c === tk['--brand-fill'] && shown.filter((x) => !x.cur).every((x) => x.bb.s === 'none' || x.bb.c === 'rgba(0, 0, 0, 0)' || x.bb.w === '0px'), { cur, fill: tk['--brand-fill'] });
      const C = f.container;
      check(`the container is 1160px or less and centred (${C ? px(C.box.w) : 'none'}px at ${C ? px(C.box.l) : ''})`, !!C && C.box.w <= 1160.5 && near(C.box.l, f.win.w - C.box.r, 1), C);
      const g = shown.length ? { l: Math.min(...shown.map((x) => x.box.l)), r: Math.max(...shown.map((x) => x.box.r)) } : null;
      const rowMid = f.tabs.box ? f.tabs.box.l + f.tabs.box.w / 2 : null;
      check(`the tabs' group is centred in the row within 2px (${g ? px((g.l + g.r) / 2) : 'none'} vs ${rowMid === null ? 'none' : px(rowMid)})`, !!g && rowMid !== null && near((g.l + g.r) / 2, rowMid, 2), { g, rowMid });
      check(`the footer is on --color-night (${f.foot && f.foot.bg})`, !!f.foot && f.foot.bg === tk['--color-night'], { foot: f.foot && f.foot.bg, night: tk['--color-night'] });
      const ft = f.foot ? f.foot.text : '';
      check('the footer holds the support line, the disclaimer and the legal line', ft.indexOf(t.team) >= 0 && ft.indexOf(t.email) >= 0 && (!t.disclaimer || ft.indexOf(t.disclaimer) >= 0) && ft.indexOf(t.legal) >= 0, ft);
      check(`the footer holds no help-open control (${f.foot ? f.foot.help : 'no footer'})`, !!f.foot && f.foot.help === 0, f.foot);
      await fr.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await fr.waitForTimeout(400);
      const g2 = await frameOf(fr);
      await shot(A, 'home-1280-scrolled');
      check(`after Home is scrolled to its end the tab row's top is 0 (${g2.tabs.box ? px(g2.tabs.box.t) : 'none'}) and the top row is off screen (its bottom at ${g2.top.box ? px(g2.top.box.b) : 'none'})`, !!g2.tabs.box && near(g2.tabs.box.t, 0) && !!g2.top.box && g2.top.box.b <= 0.5, { tabs: g2.tabs.box, top: g2.top.box });
      // the brand header option (the header in the firm's colour), for the owner: shown, the frame's words unchanged
      await fr.evaluate(() => {
        window.scrollTo(0, 0);
        const NS = window.CVPortal;
        NS.state.ws.tenant.nav = 'brand';
        NS.brand.apply(NS.state.ws.tenant);
        NS.app.render();
      });
      await fr.waitForTimeout(500);
      await shot(A, 'brand-header-1280');
      await saveDom(fr, 'overview-brand-header', 1280);
      const b = await frameOf(fr);
      const navBg = await fr.evaluate(() => getComputedStyle(document.querySelector('.pt-head')).backgroundColor);
      check(`the brand header option: the masthead takes the firm's header colour (${navBg})`, !!navBg && !/rgba\(0, 0, 0, 0\)/.test(navBg), { navBg });
      check('no script error', A.errors.length === 0, A.errors.slice(0, 3));
    } finally {
      await A.context.close();
    }
  },
  async mid({ check, S }) {
    const { A, fr } = await openAt(S, 1024);
    try {
      const f = await frameOf(fr);
      await shot(A, 'home-1024');
      await saveDom(fr, 'overview', 1024);
      const C = f.container;
      const shown = f.links.filter((x) => x.shown);
      const lead = C ? C.box.l + C.pl : null;
      const edge = C ? C.box.r - C.pr : null;
      check(`1024: the tabs are in the tab row (${shown.map((x) => x.text).join(', ')})`, JSON.stringify(shown.map((x) => x.text)) === JSON.stringify(NAV), shown.map((x) => x.text));
      check(`1024: the tabs sit at the left of the row (the first tab at ${shown[0] ? px(shown[0].box.l) : 'none'}, the container's content edge at ${lead === null ? 'none' : px(lead)})`, !!shown[0] && lead !== null && near(shown[0].box.l, lead, 2), { first: shown[0] && shown[0].box, lead });
      check(`1024: the page is as wide as the window (${f.win.sw} = ${f.win.w})`, f.win.sw === f.win.w, f.win);
      check('no script error', A.errors.length === 0, A.errors.slice(0, 3));
    } finally {
      await A.context.close();
    }
  },
  async narrow({ check, S }) {
    for (const w of [768, 390]) {
      const { A, fr } = await openAt(S, w);
      try {
        const tk = await tokens(fr, ['--color-ink']);
        const nm = await fr.evaluate(() => window.CVPortal.state.ws.tenant.name);
        const f = await frameOf(fr);
        await shot(A, `home-${w}`);
        await saveDom(fr, 'overview', w);
        const hs = f.head.st || {};
        check(`${w}: one bar 64px tall (${f.head.client}px inside its borders) with a 3px double --color-ink bottom border (${hs['border-bottom-width']} ${hs['border-bottom-style']})`, f.head.client === 64 && hs['border-bottom-width'] === '3px' && hs['border-bottom-style'] === 'double' && hs['border-bottom-color'] === tk['--color-ink'], f.head);
        check(`${w}: the top row and the tab row are not shown as rows (the bar holds the frame)`, !f.top.shown && !f.nav.shown, { top: f.top, nav: f.nav });
        const L0 = f.logo;
        check(`${w}: the lockup is at the left of the bar`, !!L0 && L0.box.l <= 32.5 && L0.box.t >= f.head.box.t && L0.box.b <= f.head.box.b, L0 && L0.box);
        check(`${w}: the firm's name is on one line, ellipsised when long (${L0 && L0.name ? `${px(L0.name.box.h)}px, ${L0.name.st['white-space']}, ${L0.name.st['text-overflow']}` : 'none'})`, !!L0 && !!L0.name && L0.name.st['white-space'] === 'nowrap' && L0.name.st['text-overflow'] === 'ellipsis' && L0.name.box.h <= L0.name.lh * 1.5, L0 && L0.name);
        check(`${w}: the full name is in the lockup's accessible name ("${L0 ? L0.label : ''}")`, !!L0 && L0.label.indexOf(nm) === 0, L0 && L0.label);
        const M = f.menu;
        check(`${w}: the Menu button is 44px tall (${M ? px(M.box.h) : 'none'}) and says Menu`, !!M && M.shown && near(M.box.h, 44) && M.text === 'Menu', M);
        check(`${w}: left to right: the lockup, then Menu, on one row`, !!L0 && !!M && L0.box.r <= M.box.l && near(L0.box.t + L0.box.h / 2, M.box.t + M.box.h / 2, 4) && M.box.r <= f.win.w, { logo: L0 && L0.box, menu: M && M.box });
        check(`${w}: the page is as wide as the window (${f.win.sw} = ${f.win.w})`, f.win.sw === f.win.w, f.win);
        await fr.locator('.pt-menu').first().click();
        await fr.waitForTimeout(400);
        const g = await frameOf(fr);
        await shot(A, `home-${w}-menu`);
        const shown = g.links.filter((x) => x.shown).map((x) => x.text);
        const out = g.signout.find((x) => x.cls.indexOf('pt-nav-out') >= 0);
        check(`${w}: Menu opens the tabs (${shown.join(', ')}) and Sign out, a link to #sign-in, as before`, g.nav.shown && JSON.stringify(shown) === JSON.stringify(NAV) && !!out && out.tag === 'A' && out.href === '#sign-in' && out.box.w > 0, { shown, out });
        check(`${w}: with the Menu open, the page as wide as the window`, g.win.sw === g.win.w, { win: g.win });
        check('no script error', A.errors.length === 0, A.errors.slice(0, 3));
      } finally {
        await A.context.close();
      }
    }
  },
  async invitation({ check, S }) {
    const head = (fr) =>
      fr.evaluate(() => {
        const box = (el) => {
          if (!el) return null;
          const r = el.getBoundingClientRect();
          return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height };
        };
        const hd = document.querySelector('.pt-head');
        const inn = hd && hd.querySelector('.pt-head-in');
        const help = Array.from(document.querySelectorAll('.help-entry'));
        const note = hd && hd.querySelector('.ob-note');
        const foot = document.querySelector('.pt-foot');
        const cs = inn ? getComputedStyle(inn) : null;
        return {
          head: !!hd,
          lockup: !!(hd && hd.querySelector('.pt-logo .lockup')),
          note: note ? { text: note.textContent, box: box(note) } : null,
          count: help.length,
          inHead: help.length === 1 && !!hd && hd.contains(help[0]),
          help: help[0] ? { box: box(help[0]), text: help[0].textContent.trim(), action: help[0].getAttribute('data-action'), popup: help[0].getAttribute('aria-haspopup'), border: getComputedStyle(help[0]).borderTopWidth } : null,
          edge: inn ? box(inn).r - parseFloat(cs.paddingRight) : null,
          foot: !!foot,
          footHelp: foot ? foot.querySelectorAll('[data-action="help-open"]').length : 0,
          helpClasses: document.querySelectorAll('[class^="help-"], [class*=" help-"]').length,
          sw: document.documentElement.scrollWidth,
          w: innerWidth
        };
      });
    // the managed edition: an investor still to activate (its activation page) and its sign-in: no entry, no help class
    const { A, fr } = await openAt(S, 1280, { page: 'index.html' });
    try {
      const nd = await fr.evaluate(() => (window.CVPortal.state.ws.investors.find((i) => i.onboarding && i.onboarding.status !== 'complete') || {}).id || '');
      if (nd) await T.sample(fr, { role: 'investor', investor: nd });
      await fr.waitForTimeout(600);
      const p = await head(fr);
      await shot(A, 'managed-activation-1280');
      check(`index.html's invitation (the activation page${nd ? '' : ': no investor to activate'}): no .help-entry and no help- class (${p.count}, ${p.helpClasses})`, !!nd && p.head && p.count === 0 && p.helpClasses === 0, p);
      await go(fr, 'sign-in');
      const q = await head(fr);
      check(`index.html's sign-in: no .help-entry and no help- class (${q.count}, ${q.helpClasses})`, q.head && q.count === 0 && q.helpClasses === 0, q);
    } finally {
      await A.context.close();
    }
  },
  async keys({ check, S }) {
    const { A, fr } = await openAt(S, 1280);
    try {
      await fr.focus('.pt-logo');
      const seen = [];
      for (let i = 0; i < NAV.length; i++) {
        await A.page.keyboard.press('Tab');
        await fr.waitForTimeout(80);
        seen.push(
          await fr.evaluate(() => {
            const a = document.activeElement;
            const r = a.getBoundingClientRect();
            return { what: a.matches('.help-entry') ? 'Ask me anything' : a.closest('.pt-nav') ? a.textContent.trim() : a.tagName + '.' + a.className, l: r.left, visible: a.matches(':focus-visible') };
          })
        );
      }
      const order = seen.map((x) => x.what);
      check(`from the lockup Tab moves through the tabs (${order.join(', ')})`, JSON.stringify(order) === JSON.stringify(NAV), order);
      await shot(A, 'keys-1280');
      check('in the order they are seen, left to right', seen.every((x, i) => i === 0 || x.l > seen[i - 1].l), seen.map((x) => px(x.l)));
      check('no script error', A.errors.length === 0, A.errors.slice(0, 3));
    } finally {
      await A.context.close();
    }
  }
};

L.runParts(parts, { name: 'INVESTOR FRAME', unit: 'parts', flag: '--only', browser: true });
