// gate: browser
// last "SIGNIN19: PASS (parts run: 6)"
// Plan 19-12 (BR-19, BR-02, BR-17, BR-24, BR-25): the investor sign-in pages in the sponsor's brand, measured in the portal:
// diy.html in the sandboxed frame that refuses every connection (lib18.framedAt), the sample firm (lib19 FIRM) and its
// first activated investor, clock 2026-12-07; the served parts behind the integration server (phase 15's lib15.servedPortal).
// The sign-in picture is a generated file (lib19.pictures soft.jpg, 1300x860, Exif dropped by pictures.js) accepted through
// NS.pictures.accept and stored as tenant.signin.picture with an alt text and a focal point (30% 70%).
// Chromium with the iPhone 13 profile stands in for WebKit on the phone (the NOTE line says so).
// Every screen measured runs lib19.floors (19-UI-SPEC §15) and lib18.noVendor over the investor text, and finds no picture
// file name in the DOM.
// Parts:
//   layout-a  A at 1280 and 1440: .ip-si.si-left.si-on-paper; the picture (.auth-art) 4:5 within 1% at the left of the form
//             column (.auth-card), its img's object-position the picture's focal point and its alt the picture's; every word
//             of today's sign-in (headline, sub, demo line, Email, Password, Sign in, Forgot your password?, First time here?
//             Activate your account, Need help signing in? and the support lines) present; exactly one primary button
//   layout-b  B at 1280 and 1440: the same with the picture 3:2 and .si-on-plate: the form (.auth-form) on a plate (the
//             plate colour) inside a graphite column (.auth-card on --band)
//   variants  the published signin page's form variant: right-paper (the picture right of the form, the form on paper:
//             transparent ground), above-plate (the picture above the form, the form on a plate), in A and B at 1280
//   phone     A and B at 390 (iPhone 13 profile) and 375: the picture shown (A 3:2, B 4:3) above the form, every input 16px or
//             more, the support email line 44px tall or more, no sideways scroll
//   served    portal.html behind the integration server, no session: a firm with direction A, type pair Funnel, corners
//             Sharp, header colour Graphite and a sign-in picture; the sign-in page's computed --font-display,
//             --radius-panel, header background and the picture's presence (loaded, alt the picture's) equal the same
//             firm's after its investor signs in (Home); exactly one picture request, to /v1/workspace/brand/picture; the
//             disclosure and the legal line shown; no request to another origin
//   screens   served, the investor screens of signin.js (reset request, a reset link that is not valid, the two-step code,
//             the two-step set-up, an invitation link that is not valid): each in .sg-investor.ip-si with the firm's header
//             colour (.ip-hc-graphite; the header row's background the band), its heading in the display face, and its
//             words today's (the start commit's strings, listed below)
//   NODE_PATH=$(npm root -g) node signin19.js [--only variants,settings,phone,served,screens,flows]
// Phase 19 (19-31) re-base: looks A and B are retired; the ten layouts replace them (a stored direction 'a' opens quarterly,
// 'b' office, none the default office). Each removed or changed assertion, old -> new (and what covers it now):
//   layout-a, layout-b  (A's 4:5 picture and form on paper; B's 3:2 picture, form on a plate in a graphite column, at 1280
//             and 1440) -> parts removed; covered by LAYOUTS19 'screens' (signin, signin-code, reset, accept at 1280, 1024
//             and 390: floors, overflow, one main, no vendor, no outside request) and each layout's own check (its sign-in
//             arrangement: LAYOUT QUARTERLY, LAYOUT PRIVATE OFFICE, ...). Their picture assertions (loaded, alt, the focal
//             point as object-position), today's words, the demo line and one primary button move into 'variants' below.
//   variants  run under layout office (stored theme.layout) instead of directions a and b: the root classes, the placement
//             (right of / above the form) and the surface (paper: no ground; plate: the form on --ip-plate, the layout's
//             surface) unchanged; B's "inside a graphite column" dropped with B (covered by each layout's own check); the
//             picture's focal point, today's words, the demo line and one primary button added (moved from layout-a/b)
//   phone     run under layout office instead of a and b; "the picture shown A 3:2 / B 4:3" -> "the picture shown at the ratio
//             the layout's stylesheet sets (the computed aspect-ratio of .auth-art), within 1%"; the rest unchanged
//   served    the firm still stores direction 'a': "body look-a" -> "body lay lay-quarterly (LEGACY_LAYOUT), signed out and
//             signed in"; the rest unchanged
//   screens   (stored direction 'b' -> office) ".sg-investor.ip-si.ip-hc-graphite" -> ".sg-investor.ip-si, and body
//             lay-hc-graphite (office draws a header surface)"; "the header row on the band" -> "the header row in the
//             header colour the layout resolves for Graphite (its own --ip-h-bg; office: its navy rail)"; the rest unchanged
// Plan 19-49 (the sign-in form variants released; BR-17, 19-UI-SPEC §11.1 "picture left / right / above; form on paper or
// on a plate" for sign-in and code, reset, accept), amended assertions:
//   variants  run under each of the ten layouts (LAYOUT_KEYS) instead of office alone, for every value of pageschema's
//             FIXED_VARIANTS.signin.form read at run time (six, not two); 'left' adds "the picture left of the form"; at 390
//             each variant also: the picture above the form, the form's ground as at 1280, no sideways scroll, floors
//   phone     run under each of the ten layouts instead of office alone
//   flows     new: served, a firm with a sign-in picture, the ten layouts in turn, each with one published variant (the six
//             in turn, so each variant is drawn by at least one layout): the reset request, "Choose a new password" (a
//             real emailed link through the SMTP stand-in) and the two-step code each carry .si-<place>.si-on-<surface>,
//             draw the picture at its place (right of, left of or above the form) at 1280, the form (.sg-card) on paper (no
//             ground) or on a plate that shows (--ip-plate as the form resolves it, with an edge or a ground other than the
//             page's), floors, no page error, no request to another origin; the emailed link is opened in a fresh context
//   settings  new: diy.html, the Owner, #console-page-signin under office: the form area selected shows Layout with the six
//             FIXED_VARIANTS.signin.form values in order ("Picture left, form on paper" ... "Picture above, form on a plate"),
//             none pressed while none is published, every control pc-set; "Picture right, form on a plate" saves right-plate
//             and the canvas draws .si-v.si-right.si-on-plate (released through 19-48's fixed-area branch)
//   variants/phone "the plate" is read on the form (a layout may set --ip-plate on the card) and must show (edge or ground)
// Screenshots: P6_OUT/signin19.
// The last line is "SIGNIN19: PASS (parts run: N)" or "SIGNIN19: FAIL (parts run: N) - <failed parts>".
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const Y = require('./lib19.js');

const X = Y.X;
const L = X.L;
const T = X.T;
const ROOT = X.ROOT;
const DAY = '2026-12-07';
const ALT = 'The harbor office at dawn';
const FOCAL = { x: 30, y: 70 };
const OUT = () => {
  const d = path.join(L.OUT, 'signin19');
  fs.mkdirSync(d, { recursive: true });
  return d;
};
L.describeShots([[/^.*\.png$/, 'The investor sign-in pages (plan 19-12): the name says direction, variant or screen and width (this tree)']]);
X.notePhone(); // the one NOTE line (lib18 prints it once)

let files = null;
async function pics() {
  if (!files) files = await Y.pictures(fs.mkdtempSync(path.join(os.tmpdir(), 'p19-12-pics-')));
  return files;
}
const ev = (fr, fn, a) => fr.evaluate(fn, a === undefined ? null : a);
const near = (a, b, tol) => Math.abs(a - b) <= tol * b;

/* ---------- the sign-in picture ---------- */
/** NS.pictures.accept(file, 'signin') in the page; the record gets ALT and FOCAL; tenant.signin.picture names it. */
async function signinPicture(fr, file) {
  await ev(fr, () => {
    let i = document.getElementById('p19-file');
    if (!i) {
      i = document.createElement('input');
      i.type = 'file';
      i.id = 'p19-file';
      i.hidden = true;
      document.body.appendChild(i);
    }
  });
  await fr.setInputFiles('#p19-file', file);
  return fr.evaluate(
    async ({ alt, focal }) => {
      const NS = window.CVPortal;
      try {
        const rec = await NS.pictures.accept(document.getElementById('p19-file').files[0], 'signin');
        const t = NS.state.ws.tenant;
        const r = t.pictures.find((p) => p.id === rec.id);
        r.alt = alt;
        r.decorative = false;
        r.focal = focal;
        t.signin = Object.assign({}, t.signin, { picture: rec.id });
        NS.app.save(true);
        document.getElementById('p19-file').remove();
        return { ok: true, id: rec.id };
      } catch (e) {
        return { ok: false, msg: String((e && e.message) || e) };
      }
    },
    { alt: ALT, focal: FOCAL }
  );
}

/* ---------- the preview ---------- */
const VP = { 1280: null, 1440: { width: 1440, height: 900 }, 390: null, 375: { width: 375, height: 667 } };
async function sample(fr) {
  const firm = Y.FIRM;
  const open = () => ev(fr, (id) => !!(window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === id), firm);
  if (!(await open())) {
    await ev(fr, (id) => window.CVPortal.app.setClient(id, 'console'), firm);
    await fr.waitForFunction((id) => !!(window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === id), firm, { timeout: 20000 });
  }
  await ev(fr, () => {
    const NS = window.CVPortal;
    const inv = NS.state.ws.investors.find((i) => i.onboarding.status === 'complete' && i.positions.length);
    NS.state.viewer = inv.id;
    NS.state.role = 'investor';
  });
}
/** The sample firm's sign-in page at width w with o.direction and o.tenant stored; the sign-in picture accepted. */
async function signinAt(S, w, o) {
  o = o || {};
  const size = w >= 900 ? 'desktop' : 'phone';
  const { A } = await X.framedAt(S, size, { page: 'diy.html', freeze: DAY });
  if (VP[w]) await A.page.setViewportSize(VP[w]);
  await Y.look(A.context, { direction: o.direction, layout: o.layout, tenant: o.tenant || null });
  const fr = await A.reload();
  await sample(fr);
  const P = await pics();
  const pic = await signinPicture(fr, P.soft);
  await ev(fr, () => (location.hash = 'sign-in'));
  await fr.waitForSelector('form[data-form="sign-in"] #si-pass', { timeout: 15000 });
  await fr.waitForFunction(() => {
    const i = document.querySelector('.auth-art img');
    return !i || (i.complete && i.naturalWidth > 0);
  }, null, { timeout: 10000 }).catch(() => {});
  await ev(fr, () => {
    const d = document.getElementById('demo');
    if (d) d.style.display = 'none';
  });
  await fr.evaluate(() => document.fonts.ready);
  await fr.waitForTimeout(300);
  return { A, fr, pic };
}
const shot = (A, name) => A.page.screenshot({ path: path.join(OUT(), `${name}.png`) }).catch(() => {});

/** The sign-in page as it stands. */
const layoutOf = (fr) =>
  ev(fr, () => {
    const box = (el) => {
      if (!el) return null;
      const s = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      if (s.display === 'none' || s.visibility === 'hidden' || r.width <= 1 || r.height <= 1) return null;
      return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height };
    };
    const root = document.querySelector('.pt-auth');
    const art = document.querySelector('.pt-auth .auth-art');
    const img = art ? art.querySelector('img') : null;
    const card = document.querySelector('.pt-auth .auth-card');
    const form = document.querySelector('.pt-auth .auth-form');
    const head = document.querySelector('.pt-auth > .pt-head');
    const vis = (el) => !!box(el);
    const mail = document.querySelector('.auth-help .si-mail');
    const bodyStyle = getComputedStyle(document.body);
    return {
      root: root ? root.className : '',
      body: document.body.className,
      art: box(art),
      artRatio: art ? getComputedStyle(art).aspectRatio : '',
      img: img ? { pos: getComputedStyle(img).objectPosition, alt: img.getAttribute('alt'), loaded: img.complete && img.naturalWidth > 0, src: img.getAttribute('src') || '' } : null,
      card: box(card),
      form: box(form),
      cardBg: card ? getComputedStyle(card).backgroundColor : '',
      formBg: form ? getComputedStyle(form).backgroundColor : '',
      band: bodyStyle.getPropertyValue('--band').trim(),
      // 19-49: the plate as the form resolves it (a layout may set --ip-plate on the card, e.g. cinematic's dark card)
      plate: getComputedStyle(form || root || document.body).getPropertyValue('--ip-plate').trim(),
      formEdge: form ? parseFloat(getComputedStyle(form).borderTopWidth) || 0 : 0,
      groundBg: root ? getComputedStyle(root).backgroundColor : '',
      headBg: head ? getComputedStyle(head).backgroundColor : '',
      hBg: root ? getComputedStyle(root).getPropertyValue('--ip-h-bg').trim() : '',
      primaries: Array.from(document.querySelectorAll('.pt-auth .btn-primary')).filter(vis).length,
      inputs: Array.from(document.querySelectorAll('.pt-auth input')).filter(vis).map((i) => parseFloat(getComputedStyle(i).fontSize)),
      mail: box(mail),
      text: (document.querySelector('.pt-auth') || document.body).innerText,
      html: document.documentElement.outerHTML,
      wide: document.documentElement.scrollWidth > innerWidth + 1
    };
  });
/** A CSS colour as rgb(...) through the browser. */
const rgb = (fr, c) =>
  ev(
    fr,
    (c) => {
      const d = document.createElement('div');
      d.style.color = c;
      document.body.appendChild(d);
      const v = getComputedStyle(d).color;
      d.remove();
      return v;
    },
    c
  );
/** Today's words on the sign-in page (the start commit's portal.js self-serve sign-in): fixed strings and the firm's. */
const todayWords = (fr) =>
  ev(fr, () => {
    const NS = window.CVPortal;
    const t = NS.state.ws.tenant;
    const s = t.support || {};
    const pending = NS.state.ws.investors.some((x) => x.onboarding.status !== 'complete');
    return [t.signin.headline || t.portalName, t.signin.sub, 'Email', 'Password', 'Sign in', 'Forgot your password?', 'Need help signing in?', s.team, s.phone, s.email, s.hours]
      .concat(pending ? ['First time here? Activate your account'] : [])
      .filter(Boolean);
  });

/** Floors, noVendor, no file name; reports through check(). */
async function common(check, A, fr, label, o) {
  o = o || {};
  const f = await Y.floors(fr, { focus: o.focus !== false, motion: o.motion !== false });
  check(`${label}: 19-UI-SPEC §15 floors (${f.length ? f.join(' | ') : 'none failed'})`, f.length === 0, f);
  const nv = X.noVendor(await Y.investorText(fr));
  check(`${label}: no vendor, model or library name on the screen`, nv.ok, nv.hits && nv.hits.slice(0, 3));
  const html = await ev(fr, () => document.documentElement.outerHTML);
  const named = ['soft.jpg', 'gps.jpg', 'soft', '.jpg'].filter((n) => html.indexOf(n === 'soft' ? 'soft.' : n) >= 0);
  check(`${label}: no picture file name in the DOM`, named.length === 0, named);
  const outside = (A.p10 ? A.p10.outside : []).concat(A.net ? A.net.external : []);
  check(`${label}: no request outside the page's origin`, outside.length === 0, outside.slice(0, 3));
  check(`${label}: no script error`, A.errors.length === 0, A.errors.slice(0, 3));
}

const SIGNIN_PAGE = (variant) => ({ pages: { published: { signin: { version: 1, page: 'signin', blocks: [{ id: 'f-form', type: 'fixed', area: 'form', variant }] } } } });

const parts = {
  async variants({ check, S }) {
    const VARIANTS = require(path.join(ROOT, 'assets/js/pageschema.js')).FIXED_VARIANTS.signin.form;
    check(`the sign-in form has six variants (${VARIANTS.join(', ')})`, VARIANTS.length === 6, VARIANTS);
    for (const dir of Y.LAYOUT_KEYS) {
      for (const variant of VARIANTS) {
        const [place, surface] = variant.split('-');
        const ground = async (fr, g, tag) => {
          const plate = await rgb(fr, g.plate);
          if (surface === 'paper') check(`${tag}: the form on paper (no plate: ${g.cardBg} / ${g.formBg})`, /rgba\(0, 0, 0, 0\)|transparent/.test(g.cardBg) && /rgba\(0, 0, 0, 0\)|transparent/.test(g.formBg), { cardBg: g.cardBg, formBg: g.formBg });
          else check(`${tag}: the form on a plate that shows (${g.formBg} / ${g.cardBg}; the plate ${plate}; edge ${g.formEdge}px)`, (g.formBg === plate || g.cardBg === plate) && (g.formEdge >= 1 || g.formBg !== g.groundBg), { cardBg: g.cardBg, formBg: g.formBg, plate, edge: g.formEdge, ground: g.groundBg });
        };
        const { A, fr, pic } = await signinAt(S, 1280, { layout: dir, tenant: SIGNIN_PAGE(variant) });
        try {
          check(`${dir} ${variant}: the sign-in picture is accepted`, pic.ok, pic.msg);
          const g = await layoutOf(fr);
          await shot(A, `${dir}-signin-${variant}-1280`);
          check(`${dir} ${variant}: root .si-${place}.si-on-${surface}`, ['si-' + place, 'si-on-' + surface].every((c) => g.root.split(/\s+/).indexOf(c) >= 0), g.root);
          if (place === 'right') check(`${dir} ${variant}: the picture right of the form`, !!g.art && !!g.card && g.art.l >= g.card.r - 1, { art: g.art, card: g.card });
          else if (place === 'left') check(`${dir} ${variant}: the picture left of the form`, !!g.art && !!g.card && g.art.r <= g.card.l + 1, { art: g.art, card: g.card });
          else check(`${dir} ${variant}: the picture above the form`, !!g.art && !!g.card && g.art.b <= g.card.t + 1, { art: g.art, card: g.card });
          await ground(fr, g, `${dir} ${variant}`);
          check(`${dir} ${variant}: the body is lay lay-${dir}`, g.body.split(/\s+/).indexOf('lay') >= 0 && g.body.split(/\s+/).indexOf('lay-' + dir) >= 0, g.body);
          check(`${dir} ${variant}: the picture loaded, alt the picture's, object-position its focal point (${g.img && g.img.pos})`, !!g.img && g.img.loaded && g.img.alt === ALT && g.img.pos === `${FOCAL.x}% ${FOCAL.y}%`, g.img);
          const words = await todayWords(fr);
          const missing = words.filter((x) => g.text.indexOf(x) < 0);
          check(`${dir} ${variant}: every word of today's sign-in is present (${words.length})`, missing.length === 0, missing);
          check(`${dir} ${variant}: the demo line is shown`, g.text.indexOf('Demo: sample investors sign in with any password here; a live portal checks it on its server.') >= 0);
          check(`${dir} ${variant}: exactly one primary button (${g.primaries})`, g.primaries === 1, g.primaries);
          check(`${dir} ${variant}: no sideways scroll at 1280`, !g.wide);
          await common(check, A, fr, `${dir} ${variant} 1280`, { focus: false, motion: false });
        } finally {
          await A.context.close();
        }
        const P = await signinAt(S, 390, { layout: dir, tenant: SIGNIN_PAGE(variant) });
        try {
          const g = await layoutOf(P.fr);
          await shot(P.A, `${dir}-signin-${variant}-390`);
          check(`${dir} ${variant} 390: the picture above the form`, !!g.art && !!g.form && g.art.b <= g.form.t + 1, { art: g.art, form: g.form });
          await ground(P.fr, g, `${dir} ${variant} 390`);
          check(`${dir} ${variant} 390: no sideways scroll`, !g.wide);
          await common(check, P.A, P.fr, `${dir} ${variant} 390`, { focus: false, motion: false });
        } finally {
          await P.A.context.close();
        }
      }
    }
  },
  async settings({ check, S }) {
    // 19-49: the page creator offers the sign-in form area's variant (Picture / Form) and the canvas draws the draft's
    const { A } = await X.framedAt(S, 'desktop', { page: 'diy.html', freeze: DAY });
    try {
      await Y.look(A.context, { layout: 'office' });
      const fr = await A.reload();
      await ev(fr, (id) => window.CVPortal.app.setClient(id, 'console'), Y.FIRM);
      await fr.waitForFunction((id) => !!(window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === id), Y.FIRM, { timeout: 20000 });
      await fr.waitForSelector('#demo-role', { state: 'attached' });
      await ev(fr, () => {
        const el = document.getElementById('demo-role');
        el.value = 'owner';
        el.dispatchEvent(new Event('change', { bubbles: true }));
      });
      await ev(fr, () => (location.hash = 'console-page-signin'));
      await fr.waitForSelector('#view .pc', { timeout: 10000 });
      await fr.waitForFunction(() => document.querySelectorAll('#view .pc-ov .pc-blk').length > 0, null, { timeout: 15000 });
      const id = await ev(fr, () => {
        const st = window.CVPortal.pageCreator.state();
        const b = st.doc.blocks.find((x) => x.type === 'fixed' && x.area === 'form');
        if (b) window.CVPortal.pageCreator.select(b.id);
        return b ? b.id : '';
      });
      check('the Sign-in page has its form area', !!id);
      await fr.waitForSelector('#view .pc-set [data-field="variant"]', { timeout: 8000 }).catch(() => {});
      const WORDS = ['Picture left, form on paper', 'Picture left, form on a plate', 'Picture right, form on paper', 'Picture right, form on a plate', 'Picture above, form on paper', 'Picture above, form on a plate'];
      const panel = await ev(fr, () => {
        const btns = Array.from(document.querySelectorAll('#view .pc-set [data-field="variant"]'));
        const leg = Array.from(document.querySelectorAll('#view .pc-set .ps-group legend')).map((l) => l.textContent.trim());
        return { words: btns.map((x) => x.textContent.trim()), values: btns.map((x) => x.getAttribute('data-value')), leg, keys: btns.every((x) => x.getAttribute('data-action') === 'pc-set'), pressed: btns.filter((x) => x.getAttribute('aria-pressed') === 'true').length };
      });
      const VARIANTS = require(path.join(ROOT, 'assets/js/pageschema.js')).FIXED_VARIANTS.signin.form;
      check(`the panel: Layout with ${panel.words.length} choices (${panel.words.join(' / ')})`, panel.leg.join('|') === 'Layout' && panel.words.join('|') === WORDS.join('|') && panel.values.join('|') === VARIANTS.join('|'), panel);
      check('every variant control carries pc-set; none pressed while no variant is published', panel.keys && panel.words.length === 6 && panel.pressed === 0, panel);
      await T.press(fr, '#view .pc-set [data-field="variant"][data-value="right-plate"]');
      await fr.waitForTimeout(300);
      const v = await ev(fr, (id) => {
        const st = window.CVPortal.pageCreator.state();
        const b = st.doc.blocks.find((x) => x.id === id);
        const pressed = Array.from(document.querySelectorAll('#view .pc-set [aria-pressed="true"]')).map((x) => x.textContent.trim());
        return { variant: b && b.variant, pressed };
      }, id);
      check(`choosing "Picture right, form on a plate" saves right-plate (${v.variant}), shown pressed`, v.variant === 'right-plate' && v.pressed.join('|') === 'Picture right, form on a plate', v);
      const drew = await fr
        .waitForFunction(() => {
          const f = document.querySelector('#view iframe.pc-canvas');
          const d = f && f.contentDocument;
          const r = d && d.querySelector('.pt-auth');
          return !!r && ['si-v', 'si-right', 'si-on-plate'].every((c) => r.classList.contains(c));
        }, null, { timeout: 10000 })
        .then(() => true, () => false);
      const cls = await ev(fr, () => {
        const f = document.querySelector('#view iframe.pc-canvas');
        const r = f && f.contentDocument && f.contentDocument.querySelector('.pt-auth');
        return r ? r.className : '';
      });
      check(`the canvas draws the draft: .si-v.si-right.si-on-plate (${cls})`, drew, cls);
      await A.page.screenshot({ path: path.join(OUT(), 'settings-signin-right-plate-1280.png') }).catch(() => {});
      check('settings: no script error', A.errors.length === 0, A.errors.slice(0, 3));
    } finally {
      await A.context.close();
    }
  },
  async phone({ check, S }) {
    for (const dir of Y.LAYOUT_KEYS) {
      for (const w of [390, 375]) {
        const { A, fr } = await signinAt(S, w, { layout: dir });
        try {
          const g = await layoutOf(fr);
          await shot(A, `${dir}-signin-${w}`);
          // 19-31: the ratio the layout's stylesheet sets (A's 3:2 and B's 4:3 retired)
          const m = /^(?:auto\s+)?([\d.]+)\s*\/\s*([\d.]+)$/.exec(String(g.artRatio).trim());
          const want = m ? [Number(m[1]) / Number(m[2]), `${m[1]}:${m[2]}`] : [0, `(no aspect-ratio set: ${g.artRatio})`];
          const ratio = g.art ? g.art.w / g.art.h : 0;
          check(`${dir} ${w}: the picture shown at the layout's ratio ${want[1]} within 1% (${ratio.toFixed(3)})`, !!g.art && want[0] > 0 && near(ratio, want[0], 0.01), { art: g.art, aspectRatio: g.artRatio });
          check(`${dir} ${w}: the picture above the form`, !!g.art && !!g.form && g.art.b <= g.form.t + 1, { art: g.art, form: g.form });
          check(`${dir} ${w}: the picture loaded with its alt`, !!g.img && g.img.loaded && g.img.alt === ALT, g.img);
          check(`${dir} ${w}: every input 16px or more (${g.inputs.join(', ')})`, g.inputs.length >= 2 && g.inputs.every((x) => x >= 16), g.inputs);
          check(`${dir} ${w}: the support email line 44px or more (${g.mail && Math.round(g.mail.h)})`, !!g.mail && g.mail.h >= 44 - 0.5, g.mail);
          check(`${dir} ${w}: no sideways scroll`, !g.wide);
          const words = await todayWords(fr);
          const missing = words.filter((x) => g.text.indexOf(x) < 0);
          check(`${dir} ${w}: every word of today's sign-in is present`, missing.length === 0, missing);
          await common(check, A, fr, `${dir} ${w}`, { focus: w === 390, motion: w === 390 });
        } finally {
          await A.context.close();
        }
      }
    }
  },
  async served({ check, S }) {
    const P = await pics();
    const I = require(path.join(ROOT, '.planning/phases/15-security/checks/investor-signin.js'));
    const { servedPortal, letters } = require(path.join(ROOT, '.planning/phases/15-security/checks/lib15.js'));
    const srv = await servedPortal();
    const X2 = [];
    try {
      const o = await I.ownerConsole(S, srv);
      X2.push(o.A);
      check('the console opens from the server', o.open);
      const [one] = await I.seedFirm(o.A.page, 1);
      const pic = await signinPicture(o.A.page.mainFrame(), P.soft);
      check('the Owner uploads the sign-in picture', pic.ok, pic.msg);
      await o.A.page.evaluate(() => {
        const NS = window.CVPortal;
        const t = NS.state.ws.tenant;
        t.theme = Object.assign({}, t.theme, { direction: 'a' });
        t.font = 'funnel';
        t.radius = 'sharp';
        t.nav = 'graphite';
        t.disclaimer = 'Information here is for existing investors only.';
        NS.app.save(true);
      });
      const saved = await I.stored(srv, o.up.workspace, (ws) => ws.tenant.font === 'funnel' && ws.tenant.signin && ws.tenant.signin.picture === pic.id && (ws.investors || []).some((i) => i.id === one.id));
      check('the firm is stored with its brand and sign-in picture', !!saved && saved.ws.tenant.signin.picture === pic.id);
      const me = await I.investorPerson(srv, o.up.workspace, one);
      const B = await srv.open(S, '', {});
      X2.push(B);
      const reqs = [];
      B.page.on('request', (r) => /\/v1\/workspace\/(brand\/picture|pictures\/)/.test(r.url()) && reqs.push(r.url().replace(srv.base, '')));
      await B.page.goto(`${srv.base}/?tenant=${encodeURIComponent(o.up.workspace)}#sign-in`);
      await B.page.waitForSelector('form[data-form="sign-in"] #si-pass', { timeout: 20000 });
      await B.page.waitForFunction(() => !!document.querySelector('.ip-si .auth-art img.si-img') && document.querySelector('.ip-si .auth-art img.si-img').complete, null, { timeout: 15000 }).catch(() => {});
      await B.page.evaluate(() => document.fonts.ready);
      await B.page.waitForTimeout(500);
      const look = () =>
        B.page.evaluate(() => {
          const cs = getComputedStyle(document.body);
          const head = document.querySelector('.ip-si > .pt-head, .ip-head');
          const img = document.querySelector('.ip-si .auth-art img');
          return {
            font: cs.getPropertyValue('--font-display').trim(),
            radius: cs.getPropertyValue('--radius-panel').trim(),
            head: head ? getComputedStyle(head).backgroundColor : '',
            img: img ? { loaded: img.complete && img.naturalWidth > 0, alt: img.getAttribute('alt') } : null,
            text: document.body.innerText,
            body: document.body.className
          };
        });
      const sIn = await look();
      await B.page.screenshot({ path: path.join(OUT(), 'served-signin-1280.png') }).catch(() => {});
      check(`served sign-in: the sign-in picture shown, loaded, alt the picture's`, !!sIn.img && sIn.img.loaded && sIn.img.alt === ALT, sIn.img);
      check(`served sign-in: exactly one picture request, to /v1/workspace/brand/picture (${reqs.length})`, reqs.length === 1 && /^\/v1\/workspace\/brand\/picture\?workspace=/.test(reqs[0]), reqs);
      check('served sign-in: the disclosure and the legal line shown', sIn.text.indexOf('Information here is for existing investors only.') >= 0 && /©\s*\d{4}/.test(sIn.text), sIn.text.slice(-300));
      check("served sign-in: the stored direction 'a' opens its layout: body lay lay-quarterly", /(^| )lay( |$)/.test(sIn.body) && /(^| )lay-quarterly( |$)/.test(sIn.body), sIn.body);
      const nv = X.noVendor(L.stripLinkTokens(sIn.text));
      check('served sign-in: no vendor, model or library name', nv.ok, nv.hits && nv.hits.slice(0, 3));
      const f = await Y.floors(B.page, { focus: false, motion: false });
      check(`served sign-in: floors (${f.length ? f.join(' | ') : 'none failed'})`, f.length === 0, f);
      await I.typeSignIn(B.page, one.email, me.password);
      const home = await B.page.waitForFunction(() => location.hash === '#overview' && !!document.querySelector('.ip-head') && !!document.querySelector('#view h1'), null, { timeout: 20000 }).then(() => true, () => false);
      check('the investor signs in and Home opens', home);
      await B.page.evaluate(() => document.fonts.ready);
      await B.page.waitForTimeout(300);
      const sHome = await look();
      check(`served: --font-display equal signed out and signed in (${sIn.font})`, !!sIn.font && sIn.font === sHome.font, { signin: sIn.font, home: sHome.font });
      check(`served: --radius-panel equal (${sIn.radius})`, !!sIn.radius && sIn.radius === sHome.radius, { signin: sIn.radius, home: sHome.radius });
      check(`served: the header background equal (${sIn.head})`, !!sIn.head && sIn.head === sHome.head, { signin: sIn.head, home: sHome.head });
      check('served: Home is lay lay-quarterly too', /(^| )lay( |$)/.test(sHome.body) && /(^| )lay-quarterly( |$)/.test(sHome.body), sHome.body);
      check('served: no page error', !X2.some((x) => x.errors.length), [].concat(...X2.map((x) => x.errors)).slice(0, 5));
      check('served: no request to another origin', !X2.some((x) => x.net.external.length), [].concat(...X2.map((x) => x.net.external)).slice(0, 5));
    } finally {
      for (const x of X2) await x.context.close().catch(() => {});
      await srv.close();
    }
  },
  async screens({ check, S }) {
    const I = require(path.join(ROOT, '.planning/phases/15-security/checks/investor-signin.js'));
    const { servedPortal } = require(path.join(ROOT, '.planning/phases/15-security/checks/lib15.js'));
    const srv = await servedPortal();
    const X2 = [];
    try {
      const o = await I.ownerConsole(S, srv);
      X2.push(o.A);
      const [one, two] = await I.seedFirm(o.A.page, 2);
      await o.A.page.evaluate(() => {
        const NS = window.CVPortal;
        const t = NS.state.ws.tenant;
        t.theme = Object.assign({}, t.theme, { direction: 'b' });
        t.nav = 'graphite';
        NS.app.save(true);
      });
      await I.stored(srv, o.up.workspace, (ws) => ws.tenant.nav === 'graphite' && (ws.investors || []).length >= 2);
      const wid = o.up.workspace;
      /** One screen judged: the investor frame's classes, the header row's band, the heading's face, today's words. */
      async function judge(page, name, words) {
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(300);
        const g = await page.evaluate(() => {
          const root = document.querySelector('.sg-investor');
          const head = root ? root.querySelector('.pt-head') : null;
          const h1 = root ? root.querySelector('h1') : null;
          const first = (x) => String(x).split(',')[0].replace(/['"]/g, '').trim();
          const d = document.createElement('div');
          d.style.color = head ? getComputedStyle(head).getPropertyValue('--ip-h-bg') : '';
          document.body.appendChild(d);
          const band = getComputedStyle(d).color;
          d.remove();
          return {
            root: root ? root.className : '',
            body: document.body.className,
            head: head ? getComputedStyle(head).backgroundColor : '',
            band,
            h1: h1 ? first(getComputedStyle(h1).fontFamily) : '',
            display: first(getComputedStyle(document.body).getPropertyValue('--font-display')),
            text: root ? root.innerText : document.body.innerText
          };
        });
        await page.screenshot({ path: path.join(OUT(), `screen-${name.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.png`) }).catch(() => {});
        check(`${name}: .sg-investor.ip-si; body lay lay-office lay-hc-graphite`, ['sg-investor', 'ip-si'].every((c) => g.root.split(/\s+/).indexOf(c) >= 0) && ['lay', 'lay-office', 'lay-hc-graphite'].every((c) => g.body.split(/\s+/).indexOf(c) >= 0), { root: g.root, body: g.body });
        check(`${name}: the header row in the header colour the layout resolves (${g.head}; its --ip-h-bg ${g.band})`, !!g.head && g.head === g.band && !/rgba\(0, 0, 0, 0\)/.test(g.head), { head: g.head, want: g.band });
        if (g.h1) check(`${name}: the heading in the display face (${g.h1})`, g.h1 === g.display, { h1: g.h1, display: g.display });
        const missing = words.filter((x) => g.text.indexOf(x) < 0);
        check(`${name}: today's words (${words.length})`, missing.length === 0, missing);
        const nv = X.noVendor(L.stripLinkTokens(g.text));
        check(`${name}: no vendor, model or library name`, nv.ok, nv.hits && nv.hits.slice(0, 3));
        const f = await Y.floors(page, { focus: false, motion: false });
        check(`${name}: floors (${f.length ? f.join(' | ') : 'none failed'})`, f.length === 0, f);
      }
      // reset request (Forgot your password? from the firm's sign-in page)
      const sp = await I.signInPage(S, srv, wid);
      X2.push(sp.B);
      const page = sp.B.page;
      await page.click('[data-action=forgot]');
      await page.waitForSelector('form[data-form=reset-request]', { timeout: 10000 });
      await judge(page, 'reset request', ['Forgot your password?', 'Email', 'Send link', 'Back to sign-in']);
      // a reset link that is not valid
      await page.evaluate(() => (location.hash = 'reset-' + 'x'.repeat(43)));
      await page.waitForSelector('.sg-investor #sg-error:not([hidden])', { timeout: 10000 }).catch(() => {});
      await judge(page, 'reset link not valid', ['Choose a new password', 'Forgot your password?', 'Back to sign-in']);
      // an invitation link that is not valid
      await page.evaluate(() => (location.hash = 'accept-' + 'x'.repeat(43)));
      await page.waitForSelector('.sg-investor #sg-error', { timeout: 10000 }).catch(() => {});
      await judge(page, 'invitation link not valid', ['Back to sign-in']);
      // the two-step code: an investor with two-step on
      const me = await I.investorPerson(srv, wid, one);
      const si = await srv.call('POST', '/v1/auth/signin', { body: { email: one.email, password: me.password, workspace: wid } });
      await srv.fullSession(si.cookie);
      const sp2 = await I.signInPage(S, srv, wid);
      X2.push(sp2.B);
      await I.typeSignIn(sp2.B.page, one.email, me.password);
      await sp2.B.page.waitForSelector('form[data-form=signin-code]', { timeout: 15000 });
      await judge(sp2.B.page, 'two-step code', ['Two-step sign-in', 'Sign in']);
      // the two-step set-up: the firm requires two-step for investors
      srv.server.store.put('workspaces', { id: wid, investorTwoStep: true });
      const you = await I.investorPerson(srv, wid, two);
      const sp3 = await I.signInPage(S, srv, wid);
      X2.push(sp3.B);
      await I.typeSignIn(sp3.B.page, two.email, you.password);
      await sp3.B.page.waitForSelector('.sg-investor #ts-key, .sg-investor form', { timeout: 15000 }).catch(() => {});
      await sp3.B.page.waitForFunction(() => /Two-step sign-in/.test((document.querySelector('.sg-investor') || {}).innerText || ''), null, { timeout: 15000 }).catch(() => {});
      await judge(sp3.B.page, 'two-step set-up', ['Two-step sign-in']);
      check('screens: no page error', !X2.some((x) => x.errors.length), [].concat(...X2.map((x) => x.errors)).slice(0, 5));
      check('screens: no request to another origin', !X2.some((x) => x.net.external.length), [].concat(...X2.map((x) => x.net.external)).slice(0, 5));
    } finally {
      for (const x of X2) await x.context.close().catch(() => {});
      await srv.close();
    }
  },
  async flows({ check, S }) {
    const P = await pics();
    const I = require(path.join(ROOT, '.planning/phases/15-security/checks/investor-signin.js'));
    const { servedPortal } = require(path.join(ROOT, '.planning/phases/15-security/checks/lib15.js'));
    const { fakeSmtp, parts: mailParts } = await import(require('url').pathToFileURL(path.join(ROOT, 'server/test/smtp-fake.mjs')).href);
    const VARIANTS = require(path.join(ROOT, 'assets/js/pageschema.js')).FIXED_VARIANTS.signin.form;
    const relay = await fakeSmtp();
    const srv = await servedPortal({ env: { SMTP_HOST: '127.0.0.1', SMTP_PORT: String(relay.port), SMTP_ALLOW_PLAIN: '1', MAIL_FROM: 'notices@platform-mail.example' } });
    const X2 = [];
    try {
      const o = await I.ownerConsole(S, srv);
      X2.push(o.A);
      const [one, two] = await I.seedFirm(o.A.page, 2);
      const wid = o.up.workspace;
      const pic = await signinPicture(o.A.page.mainFrame(), P.soft);
      check('flows: the Owner uploads the sign-in picture', pic.ok, pic.msg);
      srv.server.store.put('senders', { id: wid, workspace: wid, address: 'notices@harborridge.example', domain: 'harborridge.example', status: 'ready', records: [] });
      // one: a sign-in with two-step on (the code screen); two: a sign-in that asks for a reset link (choose a new password)
      const me = await I.investorPerson(srv, wid, one);
      const si = await srv.call('POST', '/v1/auth/signin', { body: { email: one.email, password: me.password, workspace: wid } });
      await srv.fullSession(si.cookie);
      await I.investorPerson(srv, wid, two);
      let token = '';
      /** The screen as it stands: root classes, the picture and the form (.sg-card) boxes, the form's ground, the plate. */
      const screen = (page) =>
        page.evaluate(() => {
          const box = (el) => {
            if (!el) return null;
            const r = el.getBoundingClientRect();
            const cs = getComputedStyle(el);
            if (cs.display === 'none' || cs.visibility === 'hidden' || r.width <= 1 || r.height <= 1) return null;
            return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height };
          };
          const root = document.querySelector('.sg-investor');
          const card = root ? root.querySelector('.sg-card') : null;
          const wrap = root ? root.querySelector('.auth-card') : null;
          const art = root ? root.querySelector('.auth-art') : null;
          const img = art ? art.querySelector('img') : null;
          const d = document.createElement('div');
          d.style.color = card || root ? getComputedStyle(card || root).getPropertyValue('--ip-plate') : '';
          document.body.appendChild(d);
          const plate = getComputedStyle(d).color;
          d.remove();
          return {
            root: root ? root.className : '',
            body: document.body.className,
            card: box(card),
            cardBg: card ? getComputedStyle(card).backgroundColor : '',
            wrapBg: wrap ? getComputedStyle(wrap).backgroundColor : '',
            art: box(art),
            img: img ? { loaded: img.complete && img.naturalWidth > 0, alt: img.getAttribute('alt') } : null,
            plate,
            edge: card ? parseFloat(getComputedStyle(card).borderTopWidth) || 0 : 0,
            ground: root ? getComputedStyle(root).backgroundColor : '',
            wide: document.documentElement.scrollWidth > innerWidth + 1
          };
        });
      async function judge(page, tag, place, surface) {
        await page.evaluate(() => document.fonts.ready);
        await page.waitForFunction(() => {
          const i = document.querySelector('.sg-investor .auth-art img');
          return !i || (i.complete && i.naturalWidth > 0);
        }, null, { timeout: 10000 }).catch(() => {});
        await page.waitForTimeout(300);
        const g = await screen(page);
        await page.screenshot({ path: path.join(OUT(), `flow-${tag.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.png`) }).catch(() => {});
        check(`${tag}: .sg-investor.ip-si.si-${place}.si-on-${surface}`, ['sg-investor', 'ip-si', 'si-' + place, 'si-on-' + surface].every((c) => g.root.split(/\s+/).indexOf(c) >= 0), g.root);
        check(`${tag}: the picture shown, loaded, alt the picture's`, !!g.img && g.img.loaded && g.img.alt === ALT, g.img);
        if (place === 'right') check(`${tag}: the picture right of the form`, !!g.art && !!g.card && g.art.l >= g.card.r - 1, { art: g.art, card: g.card });
        else if (place === 'left') check(`${tag}: the picture left of the form`, !!g.art && !!g.card && g.art.r <= g.card.l + 1, { art: g.art, card: g.card });
        else check(`${tag}: the picture above the form`, !!g.art && !!g.card && g.art.b <= g.card.t + 1, { art: g.art, card: g.card });
        const none = (c) => /rgba\(0, 0, 0, 0\)|transparent/.test(c);
        if (surface === 'paper') check(`${tag}: the form on paper (no ground: ${g.cardBg} / ${g.wrapBg})`, none(g.cardBg) && none(g.wrapBg), { cardBg: g.cardBg, wrapBg: g.wrapBg });
        else check(`${tag}: the form on a plate that shows (${g.cardBg}; the plate ${g.plate}; edge ${g.edge}px)`, g.cardBg === g.plate && (g.edge >= 1 || g.cardBg !== g.ground), { cardBg: g.cardBg, plate: g.plate, edge: g.edge, ground: g.ground });
        check(`${tag}: no sideways scroll`, !g.wide);
        const f = await Y.floors(page, { focus: false, motion: false });
        check(`${tag}: floors (${f.length ? f.join(' | ') : 'none failed'})`, f.length === 0, f);
      }
      for (let n = 0; n < Y.LAYOUT_KEYS.length; n++) {
        const dir = Y.LAYOUT_KEYS[n];
        const variant = VARIANTS[n % VARIANTS.length];
        const [place, surface] = variant.split('-');
        await o.A.page.evaluate(
          ({ dir, variant }) => {
            const NS = window.CVPortal;
            const t = NS.state.ws.tenant;
            t.theme = Object.assign({}, t.theme, { layout: dir });
            t.pages = Object.assign({}, t.pages, { published: Object.assign({}, (t.pages || {}).published, { signin: { version: 1, page: 'signin', blocks: [{ id: 'f-form', type: 'fixed', area: 'form', variant }] } }) });
            NS.app.save(true);
          },
          { dir, variant }
        );
        const got = await I.stored(srv, wid, (ws) => ws.tenant.theme && ws.tenant.theme.layout === dir && ws.tenant.pages.published.signin.blocks[0].variant === variant);
        check(`flows ${dir}: stored with ${variant}`, !!got && got.ws.tenant.theme.layout === dir);
        // the reset request
        const sp = await I.signInPage(S, srv, wid);
        X2.push(sp.B);
        const page = sp.B.page;
        await page.click('[data-action=forgot]');
        await page.waitForSelector('form[data-form=reset-request]', { timeout: 10000 });
        check(`flows ${dir}: body lay lay-${dir}`, (await page.evaluate(() => document.body.className)).split(/\s+/).indexOf('lay-' + dir) >= 0);
        await judge(page, `${dir} ${variant} reset request`, place, surface);
        // choose a new password: a real emailed link (asked for once)
        if (!token) {
          await page.fill('#sg-email', two.email);
          await page.click('form[data-form=reset-request] button[type=submit]');
          const re = /#reset-([A-Za-z0-9_-]{43})(?![A-Za-z0-9_-])/;
          for (let i = 0; i < 100 && !token; i++) {
            await srv.server.signin.settled();
            const m = relay.messages.filter((x) => x.to.includes(two.email) && re.test(mailParts(x.data).text || '')).pop();
            if (m) token = re.exec(mailParts(m.data).text)[1];
            else await new Promise((r) => setTimeout(r, 100));
          }
          check('flows: the SMTP stand-in received the #reset- link', !!token);
        }
        if (token) {
          // the emailed link opened fresh, as from the email: a new context, nothing in memory
          const R = await srv.open(S, '', {});
          X2.push(R);
          await R.page.goto(`${srv.base}/?tenant=${encodeURIComponent(wid)}#reset-${token}`);
          await R.page.waitForSelector('form[data-form=reset-confirm] #sg-new', { timeout: 15000 }).catch(() => {});
          await R.page.waitForSelector('.sg-investor.si-v', { timeout: 10000 }).catch(() => {});
          await judge(R.page, `${dir} ${variant} choose a new password`, place, surface);
          await R.context.close().catch(() => {});
        }
        // the two-step code
        const sp2 = await I.signInPage(S, srv, wid);
        X2.push(sp2.B);
        await I.typeSignIn(sp2.B.page, one.email, me.password);
        await sp2.B.page.waitForSelector('form[data-form=signin-code]', { timeout: 15000 }).catch(() => {});
        await judge(sp2.B.page, `${dir} ${variant} two-step code`, place, surface);
        for (const x of [sp.B, sp2.B]) await x.context.close().catch(() => {});
      }
      check('flows: no page error', !X2.some((x) => x.errors.length), [].concat(...X2.map((x) => x.errors)).slice(0, 5));
      check('flows: no request to another origin', !X2.some((x) => x.net.external.length), [].concat(...X2.map((x) => x.net.external)).slice(0, 5));
    } finally {
      for (const x of X2) await x.context.close().catch(() => {});
      await srv.close();
      if (relay.close) await relay.close();
    }
  }
};

L.runParts(parts, { name: 'SIGNIN19', unit: 'parts', flag: '--only', browser: true });
