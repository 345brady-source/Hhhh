// gate: browser
// last "UPDATEPICS19: PASS (parts run: 4)"
// UPDATEPICS19 (plan 19-47; 19-22 BR-18 O29, parked; BR-01, BR-24): an update the sponsor posts (a notice from the console's
// Notices page) can carry a picture, chosen or uploaded when the sponsor writes it; it shows on the investor's Updates page
// and in Home's Latest updates in each of the ten layouts. Screens are opened by layoutlib19.open (diy.html in the sandboxed
// frame, Kestrel Bay as Davis Family Trust, clock 2026-12-07). The picture is a stand-in photo of the layouts' mockups,
// uploaded through NS.pictures.accept as the sponsor's own upload (never a file under assets/).
// Parts:
//   console   the admin's Notices page: a Picture field (post-picture); Choose opens the picture chooser, an uploaded JPEG
//             is picked, its thumbnail drawn; a description typed; Send (and Confirm) stores notice.picture = that id and
//             notice.pictureAlt; Remove then Send stores a notice with no picture key; a role without configure (team)
//             sees no Picture field
//   updates   each layout at 1280 and 390, light: the Updates page draws the post's picture once in [data-slot="update"],
//             loaded, 16:9 (within 2%), alt = the description, inside the post whose heading is the notice's subject; no
//             other post draws a picture; no sideways scroll; no script error
//   home      each layout at 1280 and 390: Home draws the post's picture (data-pic = its id) exactly once, loaded, alt = the
//             description; no sideways scroll; no script error
//   broken    a notice whose picture file is missing (listed in tenant.pictures, no bytes): Updates and Home draw the post's
//             title and no [data-slot="update"] and no empty block (office and quarterly, 1280)
//   NODE_PATH=$(npm root -g) node updatepics19.js [--only console,updates,home,broken] [--layouts k1,k2]
// Chromium with the iPhone 13 profile stands in for WebKit on the phone.
// The last line is "UPDATEPICS19: PASS (parts run: N)" or "UPDATEPICS19: FAIL (parts run: N) - <failed parts>".
const fs = require('fs');
const path = require('path');
const Z = require('./layoutlib19.js');

const Y = Z.Y;
const X = Z.X;
const L = X.L;

const argv = process.argv.slice(2);
const arg = (k) => (argv.indexOf(k) >= 0 ? argv[argv.indexOf(k) + 1] || '' : '');
const list = (s) => String(s || '').split(',').map((x) => x.trim()).filter(Boolean);
const KEYS = list(arg('--layouts')).length ? list(arg('--layouts')) : Z.KEYS.slice();
const OUT = () => {
  const d = path.join(L.OUT, 'updatepics19');
  fs.mkdirSync(d, { recursive: true });
  return d;
};
L.describeShots([[/^.*\.png$/, 'Update pictures (plan 19-47 UPDATEPICS19): layout, screen and width in the name (this tree)']]);
console.log("NOTE WebKit not run: Chromium with the iPhone profile stands in; the owner's iPhone check covers Safari");

const PHOTO = path.join(Z.MOCK, 'img/stairwell.jpg');
const ALT = 'A motel stairwell painted in pale green, seen from the landing';
const SUBJECT = 'Construction update: the stairwells are finished';
const ev = (fr, fn, a) => fr.evaluate(fn, a === undefined ? null : a);
const close = (A) => A.context.close().catch(() => {});
const errs = (A) => A.errors.slice(0, 3);
async function go(fr, h, wait) {
  await fr.evaluate((h) => (location.hash = h), h);
  await fr.waitForTimeout(wait || 700);
}

/** Puts a picture (uploaded, or a listed record with no file when broken) on a new notice to the open investor. */
async function seedNotice(fr, broken) {
  const b64 = fs.readFileSync(PHOTO).toString('base64');
  return ev(
    fr,
    async ({ b64, broken, alt, subject }) => {
      const NS = window.CVPortal;
      const w = NS.state.ws;
      const t = w.tenant;
      const inv = w.investors.find((i) => i.title === 'Davis Family Trust');
      let id;
      if (broken) {
        id = 'pic-' + 'b40c0f00' + 'deadbeef';
        t.pictures = Array.isArray(t.pictures) ? t.pictures : [];
        if (!t.pictures.some((x) => x.id === id)) t.pictures.push({ id, small: '', w: 1600, h: 1067, bytes: 1000, smallBytes: 0, type: 'image/jpeg', kind: 'photo', alt: '', decorative: false, focal: { x: 50, y: 50 }, added: '2026-12-01' });
      } else {
        const bin = atob(b64);
        const u8 = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
        const rec = await NS.pictures.accept(new File([u8], 'stairwell.jpg', { type: 'image/jpeg' }), 'update');
        id = rec.id;
      }
      w.notices = w.notices || [];
      w.notices.push({ id: 'n-p1947', date: '2026-12-07', kind: 'custom', audience: 'all', investors: [inv.id], includePending: true, quarter: '', docName: '', subject, body: 'The four stairwells were finished this week, ahead of the schedule we shared in October.', recipients: [inv.id], sentBy: 'sponsor', sentByName: 'Admin', picture: id, pictureAlt: alt });
      NS.app.save(true);
      NS.app.render();
      return id;
    },
    { b64, broken: !!broken, alt: ALT, subject: SUBJECT }
  );
}
/** Every img of main showing picture id: { n, loaded, alt, w, h, slot, inPost } after images settle. */
const picsOf = (fr, id) =>
  ev(
    fr,
    async ({ id, subject }) => {
      await new Promise((r) => setTimeout(r, 300));
      const main = document.querySelector('main');
      const imgs = Array.from(main.querySelectorAll(`img[data-pic="${id}"]`));
      await Promise.all(imgs.map((im) => (im.complete && im.getAttribute('src') ? null : new Promise((r) => ((im.onload = r), (im.onerror = r), setTimeout(r, 3000))))));
      return imgs.map((im) => {
        const r = im.getBoundingClientRect();
        const slot = im.closest('[data-slot]');
        const post = im.closest('article, li, a, .ip-act, .ip-post');
        return { loaded: im.naturalWidth > 0, alt: im.getAttribute('alt'), w: r.width, h: r.height, slot: slot ? slot.getAttribute('data-slot') : '', inPost: !!post && post.textContent.indexOf(subject) >= 0 };
      });
    },
    { id, subject: SUBJECT }
  );
const overflowOf = (fr) => Z.overflow(fr);

const parts = {
  async console({ check, S }) {
    const { A } = await X.framedAt(S, 'desktop', { page: 'diy.html', freeze: Z.DAY });
    try {
      await Y.look(A.context, { firm: Z.FIRM });
      const fr = await A.reload();
      const sh = require('./shots19.js');
      sh.use({ firm: Z.FIRM, investor: Z.INVESTOR });
      await sh.sample(fr, 'admin');
      await go(fr, 'console-notices', 900);
      const field = await fr.locator('#view [data-action="post-picture"][data-op="choose"]').count();
      check(`console: the Notices page has a Picture field with Choose (post-picture) (${field})`, field === 1, field);
      if (!field) return;
      await fr.locator('#view [data-action="post-picture"][data-op="choose"]').click();
      await fr.waitForSelector('#dlg input[type="file"]', { state: 'attached', timeout: 8000 });
      const slot = await ev(fr, () => (document.querySelector('#dlg input[type="file"]') || { getAttribute: () => '' }).getAttribute('data-slot'));
      check(`console: the chooser uploads in the update slot (${slot})`, slot === 'update', slot);
      const before = await ev(fr, () => (window.CVPortal.state.ws.tenant.pictures || []).map((p) => p.id));
      await fr.setInputFiles('#dlg input[type="file"]', PHOTO);
      await fr.waitForFunction((n) => (window.CVPortal.state.ws.tenant.pictures || []).length > n, before.length, { timeout: 15000 }).catch(() => {});
      const id = await ev(fr, (before) => ((window.CVPortal.state.ws.tenant.pictures || []).find((p) => before.indexOf(p.id) < 0) || {}).id || '', before);
      check(`console: the upload is a stored picture (${id || 'none'})`, /^pic-[0-9a-f]{16}$/.test(id), id);
      await fr.waitForSelector(`#dlg [data-action="pic-pick"][data-id="${id}"]`, { timeout: 8000 }).catch(() => {});
      await fr.locator(`#dlg [data-action="pic-pick"][data-id="${id}"]`).first().click().catch(() => {});
      await fr.waitForTimeout(700);
      const thumb = await ev(fr, async (id) => {
        const im = document.querySelector(`#view img[data-pic="${id}"]`);
        if (!im) return { drawn: false, loaded: false };
        await new Promise((r) => (im.complete && im.getAttribute('src') ? r() : ((im.onload = r), (im.onerror = r), setTimeout(r, 3000))));
        return { drawn: true, loaded: im.naturalWidth > 0 };
      }, id);
      check(`console: the chosen picture's thumbnail is drawn in the form (${JSON.stringify(thumb)})`, thumb.drawn && thumb.loaded, thumb);
      const altField = await fr.locator('#nt-pic-alt').count();
      check(`console: a description field for the picture (${altField})`, altField === 1, altField);
      if (altField) await fr.fill('#nt-pic-alt', ALT);
      await fr.fill('#nt-subject', SUBJECT);
      await fr.locator('#view [data-action="notice-send"]').click();
      await fr.waitForTimeout(400);
      await fr.locator('#view [data-action="notice-send"]').click();
      await fr.waitForTimeout(900);
      const sent = await ev(fr, () => {
        const n = (window.CVPortal.state.ws.notices || []).slice(-1)[0] || {};
        return { subject: n.subject, picture: n.picture, alt: n.pictureAlt };
      });
      check(`console: the sent notice holds the picture and its description (${JSON.stringify(sent)})`, sent.subject === SUBJECT && sent.picture === id && sent.alt === ALT, sent);
      await A.page.screenshot({ path: path.join(OUT(), 'console-notices-sent.png') });
      // Remove, then Send: no picture key
      await fr.locator('#view [data-action="post-picture"][data-op="choose"]').click();
      await fr.waitForSelector(`#dlg [data-action="pic-pick"][data-id="${id}"]`, { timeout: 8000 }).catch(() => {});
      await fr.locator(`#dlg [data-action="pic-pick"][data-id="${id}"]`).first().click().catch(() => {});
      await fr.waitForTimeout(500);
      await fr.locator('#view [data-action="post-picture"][data-op="remove"]').click().catch(() => {});
      await fr.waitForTimeout(400);
      const gone = await fr.locator(`#view img[data-pic="${id}"]`).count();
      check(`console: Remove takes the picture off the form (${gone} left)`, gone === 0, gone);
      await fr.fill('#nt-subject', 'A notice with no picture');
      await fr.locator('#view [data-action="notice-send"]').click();
      await fr.waitForTimeout(400);
      await fr.locator('#view [data-action="notice-send"]').click();
      await fr.waitForTimeout(900);
      const plain = await ev(fr, () => {
        const n = (window.CVPortal.state.ws.notices || []).slice(-1)[0] || {};
        return { subject: n.subject, keys: Object.keys(n).filter((k) => /^picture/.test(k)) };
      });
      check(`console: a notice sent without a picture has no picture key (${JSON.stringify(plain)})`, plain.subject === 'A notice with no picture' && plain.keys.length === 0, plain);
      check('console: no script error (admin)', A.errors.length === 0, errs(A));
      // a role without configure
      await sh.sample(fr, 'team');
      await go(fr, 'console-notices', 900);
      const teamField = await fr.locator('#view [data-action="post-picture"]').count();
      const teamPage = await fr.locator('#view [data-action="notice-send"]').count();
      check(`console: the team role (no configure) has the Notices form (${teamPage}) and no Picture field (${teamField})`, teamPage === 1 && teamField === 0, { teamPage, teamField });
    } finally {
      await close(A);
    }
  },

  async updates({ check, S }) {
    for (const k of KEYS) {
      for (const size of ['desktop', 'phone']) {
        const w = size === 'desktop' ? 1280 : 390;
        const { A, fr } = await Z.open(S, { layout: k, screen: 'updates', size, photos: 'mock' });
        try {
          await Y.X.L && null;
          const id = await seedNotice(fr, false);
          await go(fr, 'overview', 300);
          await go(fr, 'updates', 900);
          await Z.settle(fr, A, size);
          const got = await picsOf(fr, id);
          const one = got[0] || {};
          const ratio = one.h ? one.w / one.h : 0;
          check(`${k} ${w} Updates: the post's picture drawn once (${got.length})`, got.length === 1, got);
          check(`${k} ${w} Updates: loaded, in the update slot, inside the post titled "${SUBJECT}" (${JSON.stringify({ loaded: one.loaded, slot: one.slot, inPost: one.inPost })})`, !!one.loaded && one.slot === 'update' && !!one.inPost, one);
          check(`${k} ${w} Updates: 16:9 (${ratio.toFixed(3)})`, Math.abs(ratio - 16 / 9) / (16 / 9) <= 0.02, { w: one.w, h: one.h });
          check(`${k} ${w} Updates: alt is the sponsor's description ("${one.alt}")`, one.alt === ALT, one.alt);
          const others = await ev(fr, () => document.querySelectorAll('main [data-slot="update"]').length);
          check(`${k} ${w} Updates: no other post draws a picture (${others} update slots)`, others === 1, others);
          const ov = await overflowOf(fr);
          check(`${k} ${w} Updates: no sideways scroll (${ov})`, ov <= 0, ov);
          check(`${k} ${w} Updates: no script error`, A.errors.length === 0, errs(A));
          await A.page.screenshot({ path: path.join(OUT(), `${k}-updates-${size}.png`) });
        } finally {
          await close(A);
        }
      }
    }
  },

  async home({ check, S }) {
    for (const k of KEYS) {
      for (const size of ['desktop', 'phone']) {
        const w = size === 'desktop' ? 1280 : 390;
        const { A, fr } = await Z.open(S, { layout: k, screen: 'home', size, photos: 'mock' });
        try {
          const id = await seedNotice(fr, false);
          await go(fr, 'updates', 300);
          await go(fr, 'overview', 900);
          await Z.settle(fr, A, size);
          const got = await picsOf(fr, id);
          const one = got[0] || {};
          check(`${k} ${w} Home: the post's picture drawn once in Latest updates (${got.length})`, got.length === 1, got);
          check(`${k} ${w} Home: loaded, beside the post's title, alt is the description (${JSON.stringify(one)})`, !!one.loaded && !!one.inPost && one.alt === ALT, one);
          const ov = await overflowOf(fr);
          check(`${k} ${w} Home: no sideways scroll (${ov})`, ov <= 0, ov);
          check(`${k} ${w} Home: no script error`, A.errors.length === 0, errs(A));
          await A.page.screenshot({ path: path.join(OUT(), `${k}-home-${size}.png`), fullPage: true });
        } finally {
          await close(A);
        }
      }
    }
  },

  async broken({ check, S }) {
    for (const k of ['office', 'quarterly'].filter((x) => KEYS.indexOf(x) >= 0)) {
      for (const screen of ['updates', 'overview']) {
        const { A, fr } = await Z.open(S, { layout: k, screen: 'home', size: 'desktop', photos: 'mock' });
        try {
          await seedNotice(fr, true);
          await go(fr, screen === 'updates' ? 'documents' : 'updates', 300);
          await go(fr, screen, 900);
          await Z.settle(fr, A, 'desktop');
          await fr.waitForTimeout(600);
          const r = await ev(fr, (subject) => ({ slots: document.querySelectorAll('main [data-slot="update"]').length, title: document.querySelector('main').innerText.indexOf(subject) >= 0 }), SUBJECT);
          const empty = await Z.emptyBlocks(fr);
          check(`${k} ${screen}: a picture whose file is missing leaves no update slot (${r.slots}) and the post's title drawn (${r.title})`, r.slots === 0 && r.title, r);
          check(`${k} ${screen}: no empty block (${empty.join('; ') || 'none'})`, empty.length === 0, empty);
        } finally {
          await close(A);
        }
      }
    }
  }
};

L.runParts(parts, { name: 'UPDATEPICS19', unit: 'parts', flag: '--only', browser: true });
