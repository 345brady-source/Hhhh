// gate: browser
// last "FLOWS19: PASS (parts run: 8)"
// Plan 19-19 (BR-17, BR-02, BR-11, BR-19, BR-24, BR-25, BR-27, BR-01): the investor's first pages in the sponsor's theme:
// the invitation flow (invite-<token>), the activation and bank update page (onboarding) and the join page (join-<id>),
// measured in the portal itself: diy.html in the sandboxed frame that refuses every connection (lib18.framedAt), the sample
// firm (lib19 FIRM), clock 2026-12-07, an invitation made with L.createInvitation for the firm's raising offering. The
// header picture is a generated file (lib19.pictures gps.jpg, Exif dropped by pictures.js) accepted through
// NS.pictures.accept, given the description ALT, and placed as the Hero banner of the published 'invitation' page; the
// offering's cover is a second generated file (wide.png) as the offering's first picture.
// Chromium with the iPhone 13 profile stands in for WebKit on the phone (the NOTE line says so).
// Parts:
//   head      each Header color (White, Brand color, Graphite) at 1280, direction B: the invitation's first step, the
//             activation page and the join page draw the header row (.pt-head.ip-hc-<colour>) on the header colour's ground
//             (the band for Brand color and Graphite); the firm's dark logo (tenant.logo.darkImage) is the lockup on Brand
//             color and Graphite, the ordinary lockup on White; the page heading in the theme's display face
//   picture   the published invitation page's Hero banner (section.ip-block[data-block=hero]) above the steps in DOM and on
//             screen on the three pages, its picture loaded with alt = the picture's description; the offering's cover
//             (.fl-cover img, alt = the offering's name) on the invitation and the join page; with no picture uploaded
//             nothing is drawn above the steps (no block, no picture)
//   words     with the header picture published, every step of the invitation walked to Finish on this tree and on the
//             start commit (P19_BASE_COMMIT, else START below): on this tree each step is drawn inside the invitation page's
//             steps area (section.ip-area[data-area=steps] under the Hero), and its text (the step list, "Step n of m", the
//             form and its actions) equals the start commit's; "Step n of m" on a role=progressbar with aria-valuenow n; the
//             done screen's, the activation page's and the join page's text equal
//   dir-a     direction A at 1280: the step list the start commit's 240px wide, its labels and numbers in the display face,
//             the current number ringed 2px in the sponsor's colour (--brand-fill); the form on paper (no plate: no
//             ground of its own, no border, no shadow) on the invitation, activation and join
//   dir-b     direction B at 1280: the header row on the band (Graphite); the step list 240px; the form on a plate (the
//             plate colour, a 1px rule border, the theme's panel corners) on the invitation, activation and join
//   phone     390 (iPhone 13 profile) and 375, A and B, the header picture published: the header row in the header colour
//             (.ip-hc-*), the Hero banner above the form within the screen's width (one column); the step list hidden, every
//             action 44px tall or more and as wide as the actions row, in DOM order top to bottom; fields 16px; no sideways
//             scroll (invitation step 2, activation, join)
//   floors    lib19.floors (19-UI-SPEC §15) on the three pages in A and B at 1280 and 390 and in B with Appearance Dark at
//             1280 (checkboxes and radio buttons measured as §15's 24px boxes in 44px rows); lib18.noVendor over the
//             investor text of each
//   served    the integration server (P6 lib serverPortal) behind the test server: the sponsor invites from the console
//             (the published invitation page with the header picture, the offering with its cover), the investor opens the
//             link (?server=) on a device with no session: the snapshot's firm.headerPicture and offering.cover are JPEG
//             data URLs; the header picture is drawn above the steps from that data URL and the cover on the invitation
//             (alt the offering's name) and on the join page; zero requests to /v1/workspace/pictures; none to another origin
//   NODE_PATH=$(npm root -g) node flows19.js [--only head,picture,words,lay-quarterly,lay-office,phone,floors,served]
// Phase 19 (19-31) re-base: looks A and B are retired; the ten layouts replace them (a stored direction 'a' opens quarterly,
// 'b' office; picture, words and served still store direction 'b' and so run under office, unchanged). The header rows no
// longer carry ip-hc-<colour>: the Header color is the body's lay-hc-<colour> where the layout draws a header surface.
// Each changed assertion, old -> new:
//   head      direction B -> layout office (stored); ".pt-head.ip-hc-<colour> on the header colour's ground (the band for
//             Brand color and Graphite)" -> "the header row on the ground the layout resolves for the Header color (its own
//             --ip-h-bg), body lay-hc-<colour>; Brand color: the band; Graphite: a dark ground (office: its navy rail, not
//             B's graphite band; black-to-ground under 2:1); White: not the band"; the lockup and heading face unchanged
//   dir-a -> lay-quarterly (A's map): the step list 240px, its labels and numbers in the display face, the current number
//             ringed 2px in --brand-fill unchanged; "the form on paper (no ground, no border, no shadow)" -> "the form on the
//             page ground (transparent or --lay-bg), no shadow, any edge drawn in the layout's own rule tokens (--lay-line,
//             --lay-rule or --lay-ink)" (Quarterly rules its form, 19-35)
//   dir-b -> lay-office (B's map): "the header row on the band in graphite" -> "the header row on the ground the layout
//             resolves for Graphite (--ip-h-bg), body lay-hc-graphite"; the step list 240px unchanged; "the form on a plate
//             (--ip-plate, 1px --ip-rule border, --radius-panel)" -> "on the layout's plate (--lay-surface, 1px --lay-line
//             border, --lay-panel-radius)"
//   phone     A and B -> quarterly and office; ".ip-hc-<nav> on the header row" -> "the header row on its --ip-h-bg; body
//             lay-hc-graphite on office (a header surface), no lay-hc-* on quarterly (none)"; the rest unchanged
//   floors    A and B -> quarterly and office (office with Appearance Dark); the assertions unchanged
// Screenshots: P6_OUT/flows19.
// The last line is "FLOWS19: PASS (parts run: N)" or "FLOWS19: FAIL (parts run: N) - <failed parts>".
const fs = require('fs');
const os = require('os');
const path = require('path');
const Y = require('./lib19.js');

const X = Y.X;
const L = X.L;
const DAY = '2026-12-07';
// the start commit of plan 19-19 (origin/wip/19-integ when the plan began): the words part's base when P19_BASE_COMMIT is unset
const START = '01612364';
const ALT = 'The harbor office at dawn';
const DARK_LOGO = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==';
const OUT = () => {
  const d = path.join(L.OUT, 'flows19');
  fs.mkdirSync(d, { recursive: true });
  return d;
};
L.describeShots([[/^.*\.png$/, 'The invitation, activation and join pages (plan 19-19): the name says the part, direction, page and width (this tree)']]);
X.notePhone(); // the one NOTE line (lib18 prints it once)

let files = null;
async function pics() {
  if (!files) files = await Y.pictures(fs.mkdtempSync(path.join(os.tmpdir(), 'p19-19-pics-')));
  return files;
}
const ev = (fr, fn, a) => fr.evaluate(fn, a === undefined ? null : a);
const near = (a, b, d) => Math.abs(a - b) <= (d === undefined ? 0.5 : d);
/** 'rgb(r, g, b)' -> '#rrggbb' (19-31) */
const rgbHex = (c) => '#' + (String(c).match(/\d+(\.\d+)?/g) || []).slice(0, 3).map((v) => Math.round(Number(v)).toString(16).padStart(2, '0')).join('');
const shot = (A, name) => A.page.screenshot({ path: path.join(OUT(), `${name}.png`) }).catch(() => {});

/* ---------- opening the sample firm ---------- */
const VP = { 1280: null, 1440: { width: 1440, height: 900 }, 390: null, 375: { width: 375, height: 667 } };
/**
 * diy.html at width w, the sample firm open (console as Admin), o.direction and o.tenant stored before the page's scripts
 * (lib19.look); o.root / o.origin: another tree (the start commit's). Resolves to { A, fr }.
 */
async function openAt(S, w, o) {
  o = o || {};
  const size = w >= 900 ? 'desktop' : 'phone';
  const { A } = await X.framedAt(S, size, Object.assign({ page: 'diy.html', freeze: DAY }, o.root ? { root: o.root, origin: o.origin } : {}));
  if (VP[w]) await A.page.setViewportSize(VP[w]);
  await Y.look(A.context, { direction: o.direction, layout: o.layout, tenant: o.tenant || null });
  const fr = await A.reload();
  const firm = Y.FIRM;
  const open = () => ev(fr, (id) => !!(window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === id), firm);
  if (!(await open())) {
    await ev(fr, (id) => window.CVPortal.app.setClient(id, 'console'), firm);
    await fr.waitForFunction((id) => !!(window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === id), firm, { timeout: 20000 });
  }
  await ev(fr, () => {
    const d = document.getElementById('demo');
    if (d) d.style.display = 'none';
  });
  return { A, fr };
}
async function go(fr, h, wait) {
  await fr.evaluate((h) => (location.hash = h), h);
  await fr.waitForTimeout(wait || 700);
  await fr.evaluate(() => document.fonts.ready);
}
/** The firm's raising offering (made raising when none is): { id, name }. */
const raising = (fr) =>
  ev(fr, () => {
    const NS = window.CVPortal;
    const ws = NS.state.ws;
    const o = ws.offerings.find((x) => x.status === 'Raising') || ws.offerings[0];
    o.status = 'Raising';
    NS.app.save(true);
    return { id: o.id, name: o.name };
  });

/** NS.pictures.accept(file, slot) in the page; resolves to the record's id (alt and decorative set when given). */
async function accept(fr, file, slot, alt) {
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
  const r = await fr.evaluate(
    async ({ slot, alt }) => {
      const NS = window.CVPortal;
      try {
        const rec = await NS.pictures.accept(document.getElementById('p19-file').files[0], slot);
        const t = NS.state.ws.tenant;
        const p = t.pictures.find((x) => x.id === rec.id);
        if (alt) {
          p.alt = alt;
          p.decorative = false;
        }
        NS.app.save(true);
        document.getElementById('p19-file').remove();
        return { ok: true, id: rec.id };
      } catch (e) {
        return { ok: false, msg: String((e && e.message) || e) };
      }
    },
    { slot, alt: alt || '' }
  );
  if (!r.ok) throw new Error(`accept ${path.basename(file)} as ${slot}: ${r.msg}`);
  return r.id;
}
/**
 * The header picture placed: gps.jpg accepted as a banner (alt ALT), the published 'invitation' page = its Hero banner
 * then the steps; wide.png accepted as the offering's cover (its first picture). Resolves to { hero, cover, valid }.
 */
async function placePictures(fr, offeringId) {
  const P = await pics();
  const hero = await accept(fr, P.gps, 'banner', ALT);
  const cover = await accept(fr, P.wide, 'offering', 'North elevation of the building');
  const valid = await ev(
    fr,
    ({ hero, cover, offeringId }) => {
      const NS = window.CVPortal;
      const ws = NS.state.ws;
      const t = ws.tenant;
      const doc = NS.pageSchema.defaultsFor(NS.brand.lookOf(t).template, 'invitation');
      doc.blocks.unshift({ id: 'b-hero', type: 'hero', variant: 'banner', pictures: [hero] });
      t.pages = t.pages && typeof t.pages === 'object' ? t.pages : {};
      t.pages.published = Object.assign({}, t.pages.published || {}, { invitation: doc });
      const o = ws.offerings.find((x) => x.id === offeringId);
      o.pictures = [cover];
      NS.app.save(true);
      return NS.pageSchema.validate(doc, { pictures: t.pictures.map((p) => p.id), offerings: [] });
    },
    { hero, cover, offeringId }
  );
  return { hero, cover, valid };
}

/* ---------- the three pages ---------- */
/** A new invitation for the raising offering; resolves to its token. */
async function invite(fr, off, n) {
  const inv = await L.createInvitation(fr, { name: n === 2 ? 'Mireille Okonkwo-Brandt' : 'Leopold Asante-Ferreira', email: n === 2 ? 'mireille.ob@example.com' : 'leopold.asante@example.com', type: 'individual', offeringId: off.id });
  return inv.token;
}
async function openInvite(fr, token) {
  await go(fr, 'invite-' + token);
  await fr.waitForSelector('.ivf-form', { timeout: 20000 });
  await settle(fr);
}
/** From the invitation's Welcome to its second step. */
async function toStep2(fr) {
  if (await fr.locator('#ob-esignConsent').count()) await fr.check('#ob-esignConsent');
  if (await fr.locator('#ob-edelivery').count()) await fr.check('#ob-edelivery');
  await fr.click('.ivf-form .ob-actions button[type=submit]');
  await fr.waitForTimeout(800);
  await settle(fr);
}
async function openJoin(fr, off) {
  await go(fr, 'join-' + off.id);
  await fr.waitForSelector('form[data-form="join"]', { timeout: 15000 });
  await settle(fr);
}
/** The activation page: the sample's activated investor's Update bank account, in full mode (the activation steps). */
async function openActivation(fr) {
  await ev(fr, () => {
    const NS = window.CVPortal;
    const inv = NS.state.ws.investors.find((i) => i.onboarding.status === 'complete' && i.positions.length);
    NS.state.viewer = inv.id;
    NS.state.role = 'investor';
  });
  await go(fr, 'account');
  await fr.locator('[data-action="update-bank"]').first().click();
  await fr.waitForTimeout(700);
  await ev(fr, () => {
    Object.assign(window.CVPortal.state.ui.ob, { mode: 'full', done: false, step: 0 });
    window.CVPortal.app.render();
  });
  await fr.waitForSelector('form[data-form="ob-step"]', { timeout: 15000 });
  await settle(fr);
}
/** Pictures given their sources and loaded (or failed), fonts ready, top of the page. */
async function settle(fr) {
  await fr.waitForFunction(() => Array.from(document.querySelectorAll('#view img')).every((i) => !i.getAttribute('data-pic') || (i.getAttribute('src') && i.complete)), null, { timeout: 10000 }).catch(() => {});
  await fr.evaluate(() => document.fonts.ready);
  await fr.evaluate(() => window.scrollTo(0, 0));
  await fr.waitForTimeout(200);
}

/** The computed rgb() of each custom property, resolved inside `within` (a selector) or the body. */
const tokens = (fr, names, within) =>
  fr.evaluate(
    ({ names, within }) => {
      const p = document.createElement('i');
      (document.querySelector(within || 'body') || document.body).appendChild(p);
      const o = {};
      names.forEach((n) => {
        p.style.color = `var(${n})`;
        o[n] = getComputedStyle(p).color;
      });
      p.style.color = '';
      p.style.fontFamily = 'var(--font-display)';
      o.display = getComputedStyle(p).fontFamily;
      p.style.borderTopLeftRadius = 'var(--radius-panel)';
      o.radius = getComputedStyle(p).borderTopLeftRadius;
      p.remove();
      return o;
    },
    { names, within: within || '' }
  );

/** The flow page on screen, measured. */
const measure = (fr) =>
  fr.evaluate(() => {
    const box = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) };
    };
    const cs = (el) => (el ? getComputedStyle(el) : null);
    const q = (s) => document.querySelector(s);
    const root = q('#view .pt-auth');
    const head = root ? root.querySelector(':scope > .pt-head') : null;
    const steps = q('.ob-steps');
    const form = q('.ivf-form') || q('.ob-form');
    const anchor = steps && cs(steps).display !== 'none' ? steps : form;
    const blocks = Array.from(document.querySelectorAll('#view .ip-block')).map((b) => {
      const img = b.querySelector('img');
      return {
        type: b.getAttribute('data-block'),
        box: box(b),
        before: !!anchor && !!(b.compareDocumentPosition(anchor) & Node.DOCUMENT_POSITION_FOLLOWING),
        img: img ? { alt: img.getAttribute('alt'), src: (img.getAttribute('src') || '').slice(0, 40), srcFull: img.getAttribute('src') || '', loaded: img.complete && img.naturalWidth > 0, pic: img.getAttribute('data-pic') || '' } : null
      };
    });
    // anything drawn between the header row and the steps (blocks, pictures)
    const pre = [];
    if (anchor) {
      document.querySelectorAll('#view main img, #view main .ip-block, #view main figure').forEach((el) => {
        if (el.compareDocumentPosition(anchor) & Node.DOCUMENT_POSITION_FOLLOWING) pre.push(el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.split(/\s+/)[0] : ''));
      });
    }
    const cover = q('#view .fl-cover img');
    const cur = q('.ob-steps li.current .ob-num');
    const lab = q('.ob-steps li span:last-child');
    const h1 = q('#view main h1');
    const acts = form ? form.querySelector('.ob-actions') : null;
    const btns = acts ? Array.from(acts.querySelectorAll('button, a.btn')).filter((b) => b.offsetWidth) : [];
    const fields = form ? Array.from(form.querySelectorAll('input[type=text], input[type=email], input[type=password], input[type=tel], input[type=number], input:not([type]), select, textarea')).filter((x) => x.offsetWidth) : [];
    const bar = q('.ivf-bar');
    const count = q('.ivf-progress .ob-count, .ob-form .ob-count');
    const lock = head ? head.querySelector('.pt-logo .lockup') : null;
    return {
      head: head ? { cls: head.className, bg: cs(head).backgroundColor, box: box(head), dark: !!(lock && lock.classList.contains('lockup-dark')), lockImg: lock && lock.querySelector('img') ? lock.querySelector('img').getAttribute('src').slice(0, 30) : '' } : null,
      blocks,
      pre,
      cover: cover ? { alt: cover.getAttribute('alt'), src: (cover.getAttribute('src') || '').slice(0, 40), srcFull: cover.getAttribute('src') || '', loaded: cover.complete && cover.naturalWidth > 0 } : null,
      anchor: anchor ? { box: box(anchor), cls: anchor.className } : null,
      steps: steps ? { display: cs(steps).display, w: box(steps).w } : null,
      num: cur ? { font: cs(cur).fontFamily, border: cs(cur).borderTopWidth, borderColor: cs(cur).borderTopColor } : null,
      label: lab ? cs(lab).fontFamily : '',
      h1: h1 ? cs(h1).fontFamily : '',
      form: form ? { bg: cs(form).backgroundColor, border: cs(form).borderTopWidth, borderColor: cs(form).borderTopColor, radius: cs(form).borderTopLeftRadius, shadow: cs(form).boxShadow, cls: form.className } : null,
      acts: acts ? box(acts) : null,
      btns: btns.map((b) => ({ text: b.textContent.trim(), box: box(b) })),
      fieldSizes: fields.map((x) => cs(x).fontSize),
      bar: bar ? { role: bar.getAttribute('role'), now: bar.getAttribute('aria-valuenow') } : null,
      count: count ? count.textContent.replace(/\s+/g, ' ').trim() : '',
      sw: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
      w: innerWidth
    };
  });

/** The words of the page: the flow's own content (step list, progress, form and actions), sponsor blocks left out. */
const words = (fr) =>
  fr.evaluate(() => {
    const el = document.querySelector('#view .pt-wrap.ob') || document.querySelector('#view main');
    if (!el) return '';
    const c = el.cloneNode(true);
    c.querySelectorAll('.ip-block, .fl-cover').forEach((x) => x.remove());
    const note = document.querySelector('#view .pt-head .ob-note');
    return ((note ? note.textContent + ' | ' : '') + c.textContent).replace(/\s+/g, ' ').trim();
  });

/* ---------- parts ---------- */
const SCREENS = ['invitation', 'activation', 'join'];
/** Opens each of the three pages in turn (invitation step 1, join, activation) and calls fn(screen) on each. */
async function eachScreen(fr, off, token, fn) {
  await openInvite(fr, token);
  await fn('invitation');
  await openJoin(fr, off);
  await fn('join');
  await openActivation(fr);
  await fn('activation');
}

const parts = {
  async head({ check, S }) {
    for (const nav of ['light', 'brand', 'graphite']) {
      const { A, fr } = await openAt(S, 1280, { layout: 'office', tenant: { theme: { nav }, logo: { darkImage: DARK_LOGO } } });
      try {
        const off = await raising(fr);
        const token = await invite(fr, off);
        await eachScreen(fr, off, token, async (screen) => {
          const m = await measure(fr);
          const tk = await tokens(fr, ['--ip-h-bg', '--band'], '#view .pt-auth > .pt-head');
          const body = await ev(fr, () => document.body.className);
          await shot(A, `head-${nav}-${screen}-1280`);
          const onBand = nav !== 'light';
          const darkGround = (c) => !!c && X.contrast('#000000', rgbHex(c)) < 2;
          const ground = nav === 'brand' ? m.head && m.head.bg === tk['--band'] : nav === 'graphite' ? m.head && darkGround(m.head.bg) : m.head && m.head.bg !== tk['--band'];
          check(`head ${nav} ${screen}: the header row on the ground office resolves for the Header color (${m.head && m.head.bg} = --ip-h-bg ${tk['--ip-h-bg']}; ${nav === 'brand' ? 'the band' : nav === 'graphite' ? 'a dark ground' : 'not the band'}), body lay-hc-${nav}`, !!m.head && body.split(/\s+/).indexOf('lay-hc-' + nav) >= 0 && m.head.bg === tk['--ip-h-bg'] && !!ground, { head: m.head, tk, body });
          check(`head ${nav} ${screen}: the lockup is the ${onBand ? 'dark logo' : 'ordinary lockup'}`, !!m.head && m.head.dark === onBand && (!onBand || m.head.lockImg === DARK_LOGO.slice(0, 30)), m.head);
          check(`head ${nav} ${screen}: the heading in the theme's display face (${m.h1})`, !!m.h1 && m.h1 === tk.display, { h1: m.h1, display: tk.display });
        });
        check(`head ${nav}: no page error`, A.errors.length === 0, A.errors);
      } finally {
        await A.context.close().catch(() => {});
      }
    }
  },

  async picture({ check, S }) {
    // with the picture
    {
      const { A, fr } = await openAt(S, 1280, { direction: 'b' });
      try {
        const off = await raising(fr);
        const p = await placePictures(fr, off.id);
        check('picture: the published invitation page (a Hero banner, then the steps) is valid for pageschema', !!p.valid && p.valid.ok === true, p.valid);
        const token = await invite(fr, off);
        await eachScreen(fr, off, token, async (screen) => {
          const m = await measure(fr);
          await shot(A, `picture-${screen}-1280`);
          const hero = m.blocks.find((b) => b.type === 'hero');
          check(`picture ${screen}: the Hero banner is drawn above the steps in DOM and on screen`, !!hero && hero.before && !!m.anchor && hero.box.b <= m.anchor.box.t + 1, { hero, anchor: m.anchor });
          check(`picture ${screen}: its picture loaded, alt "${ALT}"`, !!hero && !!hero.img && hero.img.loaded && hero.img.alt === ALT, hero && hero.img);
          check(`picture ${screen}: one block only (pageschema allows a Hero alone before the steps)`, m.blocks.length === 1, m.blocks.map((b) => b.type));
          if (screen !== 'activation') check(`picture ${screen}: the offering's cover drawn, loaded, alt the offering's name "${off.name}"`, !!m.cover && m.cover.loaded && m.cover.alt === off.name, m.cover);
        });
        check('picture: no page error', A.errors.length === 0, A.errors);
        check('picture: no request outside the page', A.p10.outside.length === 0 && A.net.external.length === 0, A.p10.outside.concat(A.net.external).slice(0, 5));
      } finally {
        await A.context.close().catch(() => {});
      }
    }
    // with no picture uploaded
    {
      const { A, fr } = await openAt(S, 1280, { direction: 'b' });
      try {
        const off = await raising(fr);
        await ev(fr, () => {
          const t = window.CVPortal.state.ws.tenant;
          t.pictures = [];
        });
        const token = await invite(fr, off);
        await eachScreen(fr, off, token, async (screen) => {
          const m = await measure(fr);
          await shot(A, `picture-none-${screen}-1280`);
          check(`picture none ${screen}: nothing drawn above the steps (${m.pre.join(', ') || 'nothing'})`, m.blocks.length === 0 && m.pre.length === 0 && !m.cover, { blocks: m.blocks, pre: m.pre, cover: m.cover });
        });
        check('picture none: no page error', A.errors.length === 0, A.errors);
      } finally {
        await A.context.close().catch(() => {});
      }
    }
  },

  async words({ check, S }) {
    const commit = process.env.P19_BASE_COMMIT || START;
    const base = X.archiveTree(commit, 'p19-19-base-');
    const srv = await X.serveDir(base.dir);
    const read = async (tree) => {
      const { A, fr } = await openAt(S, 1280, Object.assign({ direction: 'b' }, tree ? { root: tree.dir, origin: tree.origin } : {}));
      const out = { steps: [], bars: [], inArea: [], join: '', activation: '', errors: [] };
      try {
        const off = await raising(fr);
        await placePictures(fr, off.id);
        const token = await invite(fr, off);
        await openJoin(fr, off);
        out.join = await words(fr);
        await openInvite(fr, token);
        const r = await L.walk(fr, {
          name: 'Leopold Asante-Ferreira',
          onStep: async () => {
            const m = await measure(fr);
            out.steps.push(await words(fr));
            out.bars.push({ count: m.count, bar: m.bar });
            out.inArea.push(await ev(fr, () => !!document.querySelector('#view .fl-page section.ip-area[data-area="steps"] .pt-wrap.ob .ivf-col') && !!document.querySelector('#view .fl-page .ip-block[data-block="hero"] img')));
          },
          onFilled: async (hd) => {
            if (/^Subscription$/.test(hd)) {
              if (await fr.locator('#ob-subEsign').count()) await fr.check('#ob-subEsign');
              if (await fr.locator('#ob-subSig').count()) await fr.fill('#ob-subSig', 'Leopold Asante-Ferreira');
            }
          }
        });
        out.walk = r.seen;
        out.walkErrors = r.errors;
        out.done = await words(fr);
        await openActivation(fr);
        out.activation = await words(fr);
        out.errors = A.errors.slice();
      } finally {
        await A.context.close().catch(() => {});
      }
      return out;
    };
    try {
      const was = await read(srv);
      const now = await read(null);
      check(`words: the start commit's walk reached its last screen (${was.walk.length} screens: ${was.walk.join(' / ')})`, was.steps.length >= 5 && !was.walk.some((s) => /STUCK/.test(s)), was.walk);
      check(`words: this tree's walk is the same screens (${now.walk.join(' / ')})`, JSON.stringify(now.walk) === JSON.stringify(was.walk), { was: was.walk, now: now.walk });
      was.steps.forEach((w, i) => {
        const n = now.steps[i] || '';
        const at = (() => {
          let k = 0;
          while (k < w.length && w[k] === n[k]) k++;
          return k;
        })();
        check(`words step ${i + 1} (${was.walk[i]}): the step's text is the start commit's`, n === w, n === w ? null : { at, was: w.slice(Math.max(0, at - 60), at + 100), now: n.slice(Math.max(0, at - 60), at + 100) });
      });
      now.inArea.forEach((x, i) => check(`words step ${i + 1}: drawn inside the invitation page's steps area, under the Hero`, x === true));
      now.bars.forEach((b, i) => {
        const m = /Step (\d+) of (\d+)/.exec(b.count);
        check(`words step ${i + 1}: "${b.count}" on a role=progressbar with aria-valuenow ${m ? m[1] : '?'}`, !!m && !!b.bar && b.bar.role === 'progressbar' && b.bar.now === m[1], b);
      });
      check('words: the done screen\'s text is the start commit\'s', now.done === was.done, { was: was.done.slice(0, 300), now: now.done.slice(0, 300) });
      check('words: the activation page\'s text is the start commit\'s', now.activation === was.activation, { was: was.activation.slice(0, 300), now: now.activation.slice(0, 300) });
      check('words: the join page\'s text is the start commit\'s', now.join === was.join, { was: was.join.slice(0, 300), now: now.join.slice(0, 300) });
      check('words: no page error on either tree', was.errors.length === 0 && now.errors.length === 0, was.errors.concat(now.errors).slice(0, 5));
    } finally {
      srv.close();
      X.removeTree(base);
    }
  },

  async 'lay-quarterly'({ check, S }) {
    const { A, fr } = await openAt(S, 1280, { layout: 'quarterly' });
    try {
      const off = await raising(fr);
      const token = await invite(fr, off);
      const tk = async () => tokens(fr, ['--brand-fill', '--lay-bg', '--lay-line', '--lay-rule', '--lay-ink']);
      await openInvite(fr, token);
      await toStep2(fr);
      for (const screen of ['invitation', 'join', 'activation']) {
        if (screen === 'join') await openJoin(fr, off);
        if (screen === 'activation') await openActivation(fr);
        const m = await measure(fr);
        const t = await tk();
        await shot(A, `lay-quarterly-${screen}-1280`);
        if (screen !== 'join') {
          check(`lay-quarterly ${screen}: the step list 240px wide (the start commit's), labels and numbers in the display face, the current number ringed 2px in --brand-fill`, !!m.steps && near(m.steps.w, 240, 1) && !!m.num && m.num.font === t.display && m.label === t.display && m.num.border === '2px' && m.num.borderColor === t['--brand-fill'], { steps: m.steps, num: m.num, label: m.label, t });
        }
        const edge = !!m.form && (m.form.border === '0px' || [t['--lay-line'], t['--lay-rule'], t['--lay-ink']].indexOf(m.form.borderColor) >= 0);
        const paper = !!m.form && (m.form.bg === 'rgba(0, 0, 0, 0)' || m.form.bg === t['--lay-bg']) && m.form.shadow === 'none' && edge;
        check(`lay-quarterly ${screen}: the form on the page ground (${m.form && m.form.bg}), no shadow (${m.form && m.form.shadow}), any edge in the layout's rule tokens (${m.form && m.form.border} ${m.form && m.form.borderColor})`, paper, { form: m.form, t });
      }
      check('lay-quarterly: no page error', A.errors.length === 0, A.errors);
    } finally {
      await A.context.close().catch(() => {});
    }
  },

  async 'lay-office'({ check, S }) {
    const { A, fr } = await openAt(S, 1280, { layout: 'office' });
    try {
      const off = await raising(fr);
      const token = await invite(fr, off);
      await openInvite(fr, token);
      await toStep2(fr);
      for (const screen of ['invitation', 'join', 'activation']) {
        if (screen === 'join') await openJoin(fr, off);
        if (screen === 'activation') await openActivation(fr);
        const m = await measure(fr);
        const t = await tokens(fr, ['--lay-surface', '--lay-line']);
        const h = await tokens(fr, ['--ip-h-bg'], '#view .pt-auth > .pt-head');
        const lr = await ev(fr, () => {
          const p = document.createElement('i');
          document.body.appendChild(p);
          p.style.borderTopLeftRadius = 'var(--lay-panel-radius)';
          const r = getComputedStyle(p).borderTopLeftRadius;
          p.remove();
          return { radius: r, body: document.body.className };
        });
        await shot(A, `lay-office-${screen}-1280`);
        check(`lay-office ${screen}: the header row on the ground the layout resolves for Graphite (${m.head && m.head.bg} = --ip-h-bg ${h['--ip-h-bg']}), body lay-hc-graphite`, !!m.head && m.head.bg === h['--ip-h-bg'] && lr.body.split(/\s+/).indexOf('lay-hc-graphite') >= 0, { head: m.head, h, body: lr.body });
        if (screen !== 'join') check(`lay-office ${screen}: the step list 240px wide (the start commit's)`, !!m.steps && near(m.steps.w, 240, 1), m.steps);
        check(`lay-office ${screen}: the form on the layout's plate (--lay-surface, a 1px --lay-line border, --lay-panel-radius ${lr.radius})`, !!m.form && m.form.bg === t['--lay-surface'] && m.form.border === '1px' && m.form.borderColor === t['--lay-line'] && m.form.radius === lr.radius, { form: m.form, t, lr });
      }
      check('lay-office: no page error', A.errors.length === 0, A.errors);
    } finally {
      await A.context.close().catch(() => {});
    }
  },

  async phone({ check, S }) {
    for (const dir of ['quarterly', 'office']) {
      for (const w of [390, 375]) {
        const { A, fr } = await openAt(S, w, { layout: dir });
        try {
          const off = await raising(fr);
          await placePictures(fr, off.id);
          const token = await invite(fr, off);
          await openInvite(fr, token);
          await toStep2(fr);
          for (const screen of ['invitation', 'join', 'activation']) {
            if (screen === 'join') await openJoin(fr, off);
            if (screen === 'activation') await openActivation(fr);
            const m = await measure(fr);
            await shot(A, `phone-${dir}-${screen}-${w}`);
            const tag = `phone ${dir} ${w} ${screen}`;
            const hb = await tokens(fr, ['--ip-h-bg'], '#view .pt-auth > .pt-head');
            const body = await ev(fr, () => document.body.className.split(/\s+/));
            const hc = body.filter((c) => /^lay-hc-/.test(c));
            const wantHc = dir === 'office' ? ['lay-hc-graphite'] : [];
            check(`${tag}: the header row in the header colour the layout resolves (${m.head && m.head.bg} = --ip-h-bg ${hb['--ip-h-bg']}; body ${hc.join(' ') || 'no lay-hc-*'})`, !!m.head && m.head.bg === hb['--ip-h-bg'] && JSON.stringify(hc) === JSON.stringify(wantHc), { head: m.head, hb, hc });
            const hero = m.blocks.find((b) => b.type === 'hero');
            check(`${tag}: the Hero banner above the form, within the screen's width (one column)`, !!hero && hero.before && !!m.anchor && hero.box.b <= m.anchor.box.t + 1 && hero.box.l >= 0 && hero.box.r <= m.w && near(hero.box.l, m.anchor.box.l, 1), { hero: hero && hero.box, anchor: m.anchor, w: m.w });
            if (screen !== 'join') check(`${tag}: the step list hidden`, !m.steps || m.steps.display === 'none', m.steps);
            const full = m.btns.length > 0 && m.btns.every((b) => b.box.h >= 44 && near(b.box.w, m.acts.w, 1));
            const ordered = m.btns.every((b, i) => i === 0 || b.box.t >= m.btns[i - 1].box.b);
            check(`${tag}: every action 44px tall and full width, in DOM order top to bottom (${m.btns.map((b) => b.text).join(', ')})`, full && ordered, { btns: m.btns, acts: m.acts });
            check(`${tag}: fields 16px (${m.fieldSizes.length}); no sideways scroll (${m.sw} on ${m.w})`, m.fieldSizes.length > 0 && m.fieldSizes.every((f) => parseFloat(f) >= 16) && m.sw <= m.w, { fields: m.fieldSizes, sw: m.sw, w: m.w });
          }
          check(`phone ${dir} ${w}: no page error`, A.errors.length === 0, A.errors);
        } finally {
          await A.context.close().catch(() => {});
        }
      }
    }
  },

  async floors({ check, S }) {
    const runs = [
      { dir: 'quarterly', w: 1280 },
      { dir: 'office', w: 1280 },
      { dir: 'quarterly', w: 390 },
      { dir: 'office', w: 390 },
      { dir: 'office', w: 1280, dark: true }
    ];
    for (const r of runs) {
      const { A, fr } = await openAt(S, r.w, { layout: r.dir, tenant: r.dark ? { appearance: 'dark' } : null });
      try {
        const off = await raising(fr);
        await placePictures(fr, off.id);
        const token = await invite(fr, off);
        const tag = `floors ${r.dir} ${r.w}${r.dark ? ' dark' : ''}`;
        await eachScreen(fr, off, token, async (screen) => {
          await shot(A, `floors-${r.dir}${r.dark ? '-dark' : ''}-${screen}-${r.w}`);
          const f = await Y.floors(fr, { allow24: ['input[type="checkbox"]', 'input[type="radio"]'] });
          check(`${tag} ${screen}: §15 floors (${f.length ? f.join(' | ') : 'none failed'})`, f.length === 0, f);
          const nv = X.noVendor(await Y.investorText(fr));
          check(`${tag} ${screen}: no vendor, model or library name`, nv.ok, nv.hits && nv.hits.slice(0, 3));
          if (r.dark) {
            const dark = await ev(fr, () => document.documentElement.getAttribute('data-theme'));
            check(`${tag} ${screen}: the dark appearance is on (data-theme ${dark})`, dark === 'dark', dark);
          }
        });
        check(`${tag}: no page error`, A.errors.length === 0, A.errors);
      } finally {
        await A.context.close().catch(() => {});
      }
    }
  },

  async served({ check, S }) {
    const srv = await L.serverPortal(S);
    const closers = [];
    try {
      const A = await L.open(S, { allow: [srv.base], init: srv.init, context: { acceptDownloads: true } });
      closers.push(() => A.context.close());
      const cp = A.page;
      const off = await L.setupPortal(S, A, { exemption: 'Rule 506(b)' });
      await cp.evaluate((a) => {
        window.CVPortal.state.ws.tenant.postalAddress = a;
        window.CVPortal.app.save(true);
      }, '1 Harbor Way, Boston, MA 02110');
      // the published invitation page with the header picture; the offering with its cover (gps.jpg and wide.png)
      const P = await pics();
      const ids = {};
      for (const [k, file, slot] of [['hero', P.gps, 'banner'], ['cover', P.soft, 'offering']]) {
        await cp.evaluate(() => {
          const i = document.createElement('input');
          i.type = 'file';
          i.id = 'p19-file';
          i.hidden = true;
          document.body.appendChild(i);
        });
        await cp.setInputFiles('#p19-file', file);
        ids[k] = await cp.evaluate(async (slot) => {
          const NS = window.CVPortal;
          const rec = await NS.pictures.accept(document.getElementById('p19-file').files[0], slot);
          document.getElementById('p19-file').remove();
          return rec.id;
        }, slot);
      }
      await cp.evaluate(
        ({ ids, offeringId, alt }) => {
          const NS = window.CVPortal;
          const ws = NS.state.ws;
          const t = ws.tenant;
          const r = t.pictures.find((p) => p.id === ids.hero);
          r.alt = alt;
          r.decorative = false;
          const doc = NS.pageSchema.defaultsFor(NS.brand.lookOf(t).template, 'invitation');
          doc.blocks.unshift({ id: 'b-hero', type: 'hero', variant: 'banner', pictures: [ids.hero] });
          t.pages = t.pages && typeof t.pages === 'object' ? t.pages : {};
          t.pages.published = Object.assign({}, t.pages.published || {}, { invitation: doc });
          ws.offerings.find((x) => x.id === offeringId).pictures = [ids.cover];
          NS.app.save(true);
        },
        { ids, offeringId: off.offeringId, alt: ALT }
      );
      check('served: the console uses the integration server', (await srv.configure(cp)) === true);
      const inv = await L.inviteFromConsole(cp, { first: 'Dana', last: 'Whitfield', email: 'dana.whitfield@example.com', offeringId: off.offeringId });
      check('served: the invitation went through the integration server (?server= link)', /^ivt_/.test(inv.serverId) && inv.link.indexOf(`server=${encodeURIComponent(srv.base)}`) > 0, inv);

      // the investor's device: a fresh context, no session
      const B = await L.open(S, { allow: [srv.base], init: srv.init });
      closers.push(() => B.context.close());
      const ip = B.page;
      const reqs = [];
      ip.on('request', (r) => reqs.push(r.url()));
      const snaps = [];
      ip.on('response', (res) => {
        if (res.request().method() === 'GET' && /\/v1\/invite$/.test(res.url().replace(/[?#].*$/, ''))) snaps.push(res.json().catch(() => null));
      });
      await ip.goto(inv.link);
      await ip.waitForSelector('.ivf-form h1', { timeout: 30000 });
      await ip.waitForFunction(() => Array.from(document.querySelectorAll('#view img')).every((i) => i.complete), null, { timeout: 10000 }).catch(() => {});
      await ip.evaluate(() => document.fonts.ready);
      const snap = (await Promise.all(snaps)).find((x) => x && x.firm) || {};
      const hp = (snap.firm || {}).headerPicture || '';
      const cv = (snap.offering || {}).cover || '';
      check(`served: the snapshot's firm.headerPicture is a JPEG data URL (${hp.length} characters)`, /^data:image\/jpeg;base64,/.test(hp), hp.slice(0, 40));
      check(`served: the snapshot's offering.cover is a JPEG data URL (${cv.length} characters)`, /^data:image\/jpeg;base64,/.test(cv), cv.slice(0, 40));
      check('served: the device runs on the server\'s snapshot', await ip.evaluate(() => !!(window.CVPortal.state.remote && window.CVPortal.state.remote.server)));
      const m = await measure(ip);
      await ip.screenshot({ path: path.join(OUT(), 'served-invitation-1440.png') }).catch(() => {});
      const hero = m.blocks.find((b) => b.type === 'hero');
      check('served invitation: the header picture drawn above the steps, from the snapshot\'s data URL, loaded', !!hero && hero.before && !!m.anchor && hero.box.b <= m.anchor.box.t + 1 && !!hero.img && hero.img.srcFull === hp && hero.img.loaded, { hero: hero && Object.assign({}, hero, { img: hero.img && { alt: hero.img.alt, src: hero.img.src, loaded: hero.img.loaded } }), anchor: m.anchor });
      check(`served invitation: the offering's cover from the snapshot's data URL, loaded, alt "${off.offeringName}"`, !!m.cover && m.cover.srcFull === cv && m.cover.loaded && m.cover.alt === off.offeringName, m.cover && { alt: m.cover.alt, src: m.cover.src, loaded: m.cover.loaded });
      // the join page on the same device: the offering's cover
      await ip.evaluate((id) => (location.hash = 'join-' + id), off.offeringId);
      const joined = await ip.waitForSelector('form[data-form="join"]', { timeout: 15000 }).then(() => true, () => false);
      await ip.waitForTimeout(400);
      const mj = await measure(ip);
      await ip.screenshot({ path: path.join(OUT(), 'served-join-1440.png') }).catch(() => {});
      check('served join: the join page opens on the device and shows the offering\'s cover from the snapshot', joined && !!mj.cover && mj.cover.srcFull === cv && mj.cover.loaded && mj.cover.alt === off.offeringName, { joined, cover: mj.cover && { alt: mj.cover.alt, src: mj.cover.src, loaded: mj.cover.loaded } });
      const picReqs = reqs.filter((u) => /\/v1\/workspace\/pictures/.test(u));
      check(`served: zero requests to /v1/workspace/pictures (${picReqs.length})`, picReqs.length === 0, picReqs.slice(0, 5));
      check('served: no request to another origin', B.net.external.length === 0, B.net.external.slice(0, 5));
      check('served: no page error on the device', B.errors.length === 0, B.errors);
    } finally {
      for (const c of closers.reverse()) await c().catch(() => {});
      await srv.close();
    }
  }
};

L.runParts(parts, { name: 'FLOWS19', unit: 'parts', flag: '--only', browser: true });
