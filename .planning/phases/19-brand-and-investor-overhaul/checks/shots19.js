// gate: none
// last "SHOTS19: PASS (screens: N)"
// SHOTS19 (plan 19-01): the owner's pictures. Each named screen opened on diy.html, the sample firm (lib19 FIRM: Ashwell Ridge,
// else Kestrel Bay), the clock frozen on 2026-12-07, in each named direction (lib19.look sets tenant.theme.direction), at
// 390x844 (Chromium with the iPhone 13 profile) and 1280x800; files <out>/<name>-<direction>-phone.png and -desktop.png (the
// viewport) with a -full shot beside each, and <out>/index.txt: one line per file saying what it shows. Every screen recorded
// is also scanned with noVendor (no vendor, model or library name, no forbidden word) and must make no outside request.
//   NODE_PATH=$(npm root -g) node shots19.js --screens home,signin,studio-assets --directions a,b --out <dir>
// Screens: signin, signin-code, reset, accept, home, investments, investment, offerings, subscribe, distributions, documents, updates, messages, account,
// invite, activation, join, esign, dataroom, coinvestor, taxdoc, custom-page, studio-assets, studio-theme, studio-pages,
// studio-preview, editor, editor-sheet, preview-as, emails. A screen whose page this tree does not have yet prints
// "NOTE <name> not on this tree" and is not counted. Before the Brand Studio's sections exist (19-11), studio-assets is the
// whole Portal and brand page. Each opener uses the sample data the app ships (no fixture data invented).
// Last line "SHOTS19: PASS (screens: N)" (N = screens taken) or "SHOTS19: FAIL (screens: N) - <screens>".
// Plan 19-29 (19-26 L9): the layouts and three more sign-in screens.
//   --layouts k1,k2   (lib19.LAYOUT_KEYS) in place of --directions: each layout is stored as tenant.theme.layout (lib19.look)
//                     and every screen opens Kestrel Bay as Davis Family Trust (the L9 sample), clock 2026-12-07
//   --photos mock|none|gallery  with --layouts (gallery, 19-45: six described photos on every offering): before the screen opens, layoutlib19.seedPhotos places the layout's mockup photos
//                     (mock) or none; files of --photos none carry -nophoto
//   --update-picture  with --layouts (plan 19-47): a notice to the investor carrying an uploaded picture (layoutlib19.seedUpdatePicture)
//   --appearance light|dark  with --layouts (default light): dark stores tenant.appearance 'dark'; files carry -dark
//   --variant page:area=value  with --layouts (plan 19-48): the page's published document is its fixed areas alone, in
//                     order, with that one area's layout variant (pageSchema FIXED_VARIANTS); files carry -<area>-<value>
//   files with --layouts: <name>-<layout>[-nophoto][-dark]-phone.png / -desktop.png (+ -full); index.txt names the layout,
//   the appearance and whether photos were placed.
//   New screens: signin-code (the two-step code), reset (#reset, Forgot your password?) and accept (choosing a password
//   from an invitation link). Their pages exist only behind the sign-in server; the sandboxed frame has none, so the
//   opener stands in for the server inside the page (NS.session on, the person at the code stage, the server's answer to
//   the invitation link's check) and the app's own route, gate and view draw the screen in the investor's look.
//   NODE_PATH=$(npm root -g) node shots19.js --screens home,signin-code --layouts office --photos mock --out <dir>
// Exports (plan 19-29, for layoutlib19.open): { NAMES, OPEN, sample, use, DAY }; use({ firm, investor }) sets the firm the
// openers open and the investor (by title) sample() chooses; main() runs only when the file is run itself.
const fs = require('fs');
const path = require('path');
const Y = require('./lib19.js');
const X = Y.X;
const L = X.L;
const T = X.T;

const DAY = '2026-12-07';
const NAMES = ['signin', 'signin-code', 'reset', 'accept', 'home', 'investments', 'investment', 'offerings', 'subscribe', 'distributions', 'documents', 'updates', 'messages', 'account', 'invite', 'activation', 'join', 'esign', 'dataroom', 'coinvestor', 'taxdoc', 'custom-page', 'studio-assets', 'studio-theme', 'studio-pages', 'studio-preview', 'editor', 'editor-sheet', 'preview-as', 'emails'];
const argv = process.argv.slice(2);
const arg = (k) => (argv.indexOf(k) >= 0 ? argv[argv.indexOf(k) + 1] || '' : '');
const list = (s) => String(s || '').split(',').map((x) => x.trim()).filter(Boolean);
const screens = list(arg('--screens'));
const directions = list(arg('--directions') || 'a,b');
const OUT = arg('--out');
const layouts = list(arg('--layouts'));
const photos = arg('--photos');
const appearance = arg('--appearance') || 'light';
const updatePicture = argv.indexOf('--update-picture') >= 0; // plan 19-47
// plan 19-48: one fixed area's variant, published as the page's document of its fixed areas
const variantArg = arg('--variant');
const variantDoc = (() => {
  const m = /^([a-z]+):([a-z-]+)=([a-z-]+)$/.exec(variantArg || '');
  if (!m) return null;
  const PS = require(path.join(X.ROOT, 'assets/js/pageschema.js'));
  const [, page, area, value] = m;
  if (!PS.PAGES[page] || ((PS.FIXED_VARIANTS[page] || {})[area] || []).indexOf(value) < 0) throw new Error(`--variant: ${variantArg} is not in FIXED_VARIANTS`);
  return { page, suffix: `-${area}-${value}`, doc: { version: 1, page, blocks: PS.PAGES[page].areas.map((a) => Object.assign({ id: `f-${a}`, type: 'fixed', area: a }, a === area ? { variant: value } : {})) } };
})();
/** The firm the openers open and the investor (by title) sample() chooses; use() sets them (plan 19-29). */
const DEF = { firm: Y.FIRM, investor: '' };
function use(o) {
  o = o || {};
  if (o.firm) DEF.firm = o.firm;
  if (o.investor !== undefined) DEF.investor = o.investor || '';
  return Object.assign({}, DEF);
}

class NotHere extends Error {}
const notHere = (why) => {
  throw new NotHere(why);
};

/* ---------- steps ---------- */
const ev = (fr, fn, a) => fr.evaluate(fn, a === undefined ? null : a);
const route = async (fr, h, wait) => {
  await fr.evaluate((h) => (location.hash = h), h);
  await fr.waitForTimeout(wait || 600);
};
const hasView = (fr, v) => ev(fr, (v) => !!(window.CVPortal.views && window.CVPortal.views[v]), v);
/** lib10.sample with the firm named: the sample firm opened, the demo role set, the investor chosen. */
async function sample(fr, role, investor) {
  const firm = DEF.firm;
  const open = () => ev(fr, (id) => !!(window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === id), firm);
  if (!(await open())) {
    if (!(await fr.locator('#demo-role').count()) && (await fr.locator(`[data-action=diy-sample][data-id=${firm}]`).count())) await fr.click(`[data-action=diy-sample][data-id=${firm}]`);
    else await ev(fr, (id) => window.CVPortal.app.setClient(id, 'console'), firm);
    await fr.waitForFunction((id) => !!(window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === id), firm, { timeout: 20000 });
  }
  if (!(await fr.locator('#demo-role').count())) await route(fr, 'console', 700);
  const viewer = await ev(
    fr,
    ({ role, investor, title }) => {
      const NS = window.CVPortal;
      const w = NS.state.ws;
      if (role !== 'investor') return '';
      const inv = investor ? w.investors.find((i) => i.id === investor) : (title && w.investors.find((i) => i.title === title)) || w.investors.find((i) => i.onboarding.status === 'complete' && i.positions.length);
      if (!inv) throw new Error(`no investor ${investor || 'activated with an investment'} in the sample`);
      NS.state.viewer = inv.id;
      return inv.id;
    },
    { role, investor: investor || '', title: DEF.investor }
  );
  await fr.waitForSelector('#demo-role', { state: 'attached', timeout: 20000 });
  await ev(fr, (role) => {
    const el = document.getElementById('demo-role');
    if (!Array.from(el.options).some((o) => o.value === role)) throw new Error(`this page has no role ${role}`);
    el.value = role;
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }, role);
  await fr.waitForFunction((role) => window.CVPortal.state.role === role, role);
  await fr.waitForTimeout(300);
  return viewer;
}
const raising = (fr) =>
  T.ws(fr, (w) => {
    const o = w.offerings.find((x) => x.status === 'Raising') || w.offerings[0];
    o.status = 'Raising';
    return o.id;
  });
/** The raising offering with its exemption chosen (a data room and an agreement need one), as same-screens agreementState sets it. */
const raisingWithExemption = (fr) =>
  T.ws(fr, (w) => {
    const o = w.offerings.find((x) => x.status === 'Raising') || w.offerings[0];
    o.status = 'Raising';
    o.structure = Object.assign({}, o.structure, { exemption: (o.structure && o.structure.exemption) || 'Rule 506(b)' });
    return o.id;
  });
/** setupPortal's agreement state (as same-screens agreementState): the raising offering's subscription agreement stored. */
async function agreement(A, fr) {
  const P4 = require(path.join(X.ROOT, '.planning/phases/04-signing-inside-onboarding/checks/lib.js'));
  const offName = await ev(fr, () => {
    const ws = window.CVPortal.state.ws;
    return (ws.offerings.find((x) => x.status === 'Raising') || ws.offerings[0]).name;
  });
  const b64 = await P4.agreementPdf(A.context, offName);
  return fr.evaluate(
    async ({ b64, fields }) => {
      const NS = window.CVPortal;
      const ws = NS.state.ws;
      let o = ws.offerings.find((x) => x.status === 'Raising');
      if (!o) {
        o = ws.offerings[0];
        o.status = 'Raising';
      }
      o.structure = Object.assign({}, o.structure, { exemption: (o.structure && o.structure.exemption) || 'Rule 506(b)' });
      o.minimum = o.minimum || 50000;
      NS.integrations.ensure(ws).configured = true;
      const docId = 'doc-ppm-shots';
      await NS.ops.files.put(docId, new Blob(['%PDF-1.4 test memorandum'], { type: 'application/pdf' }));
      ws.docs = ws.docs || [];
      if (!ws.docs.some((d) => d.id === docId)) ws.docs.push({ id: docId, title: 'Private placement memorandum', fileName: 'PPM.pdf', type: 'application/pdf', size: 24, sha256: '', cat: 'Legal', offeringId: o.id, audience: 'fund', investors: [], date: NS.dates.today(), taxYear: '', publishedAt: new Date().toISOString(), publishedBy: 'shots19', offeringDoc: true, hidden: false });
      const bin = atob(b64);
      const u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      await NS.ops.files.put('tpl-doc-shots', new Blob([u8], { type: 'application/pdf' }));
      ws.esignTemplates = (ws.esignTemplates || []).filter((t) => t.offeringId !== o.id);
      const size = { w: 612, h: 792 };
      ws.esignTemplates.push({ id: 'tpl-sub-shots', title: 'Subscription Agreement', fileName: 'Subscription_Agreement.pdf', docId: 'tpl-doc-shots', pages: 3, pageSizes: [size, size, size], sha256: NS.audit.sha256(u8), roles: ['Investor', 'Sponsor'], message: 'Please sign your subscription agreement.', subscription: true, offeringId: o.id, createdAt: new Date().toISOString(), fields });
      NS.app.save(true);
      return { offeringId: o.id };
    },
    { b64, fields: P4.TEMPLATE_FIELDS }
  );
}
async function studioTab(fr, label, name) {
  await sample(fr, 'admin');
  await route(fr, 'console-brand', 900);
  const tab = fr.locator(`#view [role="tab"]:has-text("${label}"), #view [data-studio-tab]:has-text("${label}")`).first();
  if (await tab.count()) {
    await tab.click();
    await fr.waitForTimeout(600);
    return `Brand Studio, ${label} section`;
  }
  if (name === 'studio-assets') return 'Portal and brand (the Brand Studio sections are not on this tree yet: the whole page)';
  notHere('the Brand Studio has no ' + label + ' section yet');
}

/**
 * The sign-in server's part stood in for inside the page (the sandboxed frame refuses every connection): signin.js's
 * reset, accept and two-step code pages exist only behind that server. NS.session reads as on, the person as the sample
 * investor at the given stage, and NS.session.api answers the invitation link's and the reset link's checks the way the
 * server does (team/accept: the firm, the investor's name and email, kind investor); any other call is refused. The
 * investor's look comes from signin.js's own audience switch (NS.signin.code('investor')). Nothing is saved.
 */
async function serverStandIn(fr, stage) {
  await sample(fr, 'investor');
  await ev(fr, (stage) => {
    const NS = window.CVPortal;
    const w = NS.state.ws;
    const t = w.tenant;
    const inv = w.investors.find((i) => i.id === NS.state.viewer) || w.investors[0];
    const S = NS.session;
    const person = { kind: 'investor', name: inv.contact || inv.title, email: inv.email };
    S.on = true;
    S.me = () => ({ stage, person, workspace: { id: t.id, name: t.name } });
    S.person = () => person;
    S.role = () => 'investor';
    S.kind = () => 'investor';
    S.workspaceId = () => t.id;
    S.api = async (m, p) => {
      if (/^\/v1\/team\/accept\?/.test(p)) return { firm: t.name, name: inv.contact || inv.title, email: inv.email, role: '', kind: 'investor' };
      if (p === '/v1/auth/reset/check') return { firm: t.name, twoStep: false };
      throw Object.assign(new Error('Not available here.'), { status: 0 });
    };
    NS.signin.code('investor');
  }, stage);
  await fr.waitForTimeout(400);
}

/** Each screen: opens it on fr (the sample firm already chosen by the opener) and resolves to one line saying what it shows. */
const OPEN = {
  signin: async (fr) => {
    await sample(fr, 'investor');
    await route(fr, 'sign-in');
    return 'Sign-in page, as an investor sees it before signing in';
  },
  'signin-code': async (fr) => {
    await serverStandIn(fr, 'code');
    await route(fr, 'signin-code', 900);
    await fr.waitForSelector('.sg-investor form[data-form=signin-code]', { timeout: 10000 });
    return "Two-step sign-in, the code an investor with two-step on enters after the password (the sign-in server's answers stood in for in the page)";
  },
  reset: async (fr) => {
    await serverStandIn(fr, 'code');
    await route(fr, 'reset', 900);
    await fr.waitForSelector('.sg-investor form[data-form=reset-request]', { timeout: 10000 });
    return 'Forgot your password?, the reset request from the firm\'s sign-in page (the sign-in server stood in for in the page)';
  },
  accept: async (fr) => {
    await serverStandIn(fr, 'code');
    await route(fr, 'accept-' + 'p19AcceptTokenAbc123XyZ'.padEnd(43, 'x'), 1200);
    await fr.waitForSelector('.sg-investor form[data-form=accept]', { timeout: 10000 });
    return "Choosing a password, an investor opening the firm's invitation link (the server's answer to the link stood in for in the page)";
  },
  home: async (fr) => {
    await sample(fr, 'investor');
    await route(fr, 'overview');
    return "The sample investor's Home";
  },
  investments: async (fr) => {
    await sample(fr, 'investor');
    await route(fr, 'investments');
    return 'Investments, every holding of the sample investor';
  },
  investment: async (fr) => {
    await sample(fr, 'investor');
    await route(fr, 'investments');
    const one = await ev(fr, () => (document.querySelector('#main a[href^="#investment-"]') || { getAttribute: () => '' }).getAttribute('href').slice(1));
    if (!one) throw new Error('no investment link on Investments');
    await route(fr, one);
    return 'One investment, its figures, documents and distributions';
  },
  offerings: async (fr) => {
    await sample(fr, 'investor');
    if (!(await hasView(fr, 'offerings'))) notHere('the investor has no Offerings page yet');
    await route(fr, 'offerings');
    return 'Open offerings, as the sample investor sees them';
  },
  subscribe: async (fr) => {
    await sample(fr, 'investor');
    const id = await raising(fr);
    await route(fr, `subscribe-${id}`);
    return 'Subscribe to an open offering (the first sample offering set to raising)';
  },
  distributions: async (fr) => {
    await sample(fr, 'investor');
    await route(fr, 'distributions');
    return 'Distributions, the sample investor\'s payments';
  },
  documents: async (fr) => {
    await sample(fr, 'investor');
    await route(fr, 'documents');
    return 'Documents, the sample investor\'s statements and files';
  },
  updates: async (fr) => {
    await sample(fr, 'investor');
    await route(fr, 'updates');
    return 'Updates from the firm';
  },
  messages: async (fr) => {
    await sample(fr, 'investor');
    await route(fr, 'messages', 900);
    return 'Messages between the investor and the firm';
  },
  account: async (fr) => {
    await sample(fr, 'investor');
    await route(fr, 'account');
    return 'Account, the investor\'s details and bank account';
  },
  invite: async (fr) => {
    await sample(fr, 'admin');
    const oid = await raising(fr);
    const who = await L.createInvitation(fr, { name: 'Leopold Asante-Ferreira', email: 'leopold.asante@example.com', type: 'individual', offeringId: oid });
    await route(fr, 'invite-' + who.token, 900);
    await fr.waitForSelector('.ivf-form', { timeout: 20000 });
    return "An invitation's first step, as a newly invited investor opens the link";
  },
  activation: async (fr) => {
    await sample(fr, 'admin');
    const id = await ev(fr, () => (window.CVPortal.state.ws.investors.find((i) => i.onboarding && i.onboarding.status !== 'complete') || {}).id || '');
    if (!id) throw new Error('the sample has no investor still to activate');
    await sample(fr, 'investor', id);
    await fr.waitForTimeout(500);
    return 'Activation, an investor on file who has not activated yet';
  },
  join: async (fr) => {
    await sample(fr, 'admin');
    const id = await raising(fr);
    await route(fr, `join-${id}`, 900);
    return 'Join an open offering (the sign-up link a sponsor shares)';
  },
  esign: async (fr, A) => {
    await sample(fr, 'admin');
    const ag = await agreement(A, fr);
    const inv = await ev(fr, (title) => {
      const all = window.CVPortal.state.ws.investors;
      return ((title && all.find((i) => i.title === title)) || all.find((i) => i.onboarding.status === 'complete' && i.positions.length) || {}).id;
    }, DEF.investor);
    const env = await ev(fr, (a) => {
      const NS = window.CVPortal;
      const ws = NS.state.ws;
      const tpl = NS.esign.subscriptionTemplate(ws, a.off);
      if (!tpl) return '';
      const e = NS.esign.createFromTemplate(ws, tpl.id, { investorId: a.inv, offeringId: a.off, title: 'Subscription Agreement - additional commitment', prefill: {}, quiet: true });
      NS.app.save(true);
      return (e || {}).id || '';
    }, { inv, off: ag.offeringId });
    if (!env) throw new Error('no envelope could be made from the subscription template');
    await sample(fr, 'investor', inv);
    await route(fr, `sign-${env}`, 1200);
    // the sample investor has not consented to signing electronically yet: the consent screen comes first
    if (await fr.locator('#es-consent-box').count()) {
      await fr.check('#es-consent-box');
      await fr.click('[data-action="es-consent"]');
    }
    await fr.waitForSelector('.es-doc-sign .es-page img', { timeout: 30000 });
    return "The investor's signing view for an agreement from the firm";
  },
  dataroom: async (fr) => {
    await sample(fr, 'admin');
    if (!(await hasView(fr, 'room'))) notHere('the data room page is not on this tree');
    const off = await raisingWithExemption(fr);
    await ev(fr, async (off) => {
      const NS = window.CVPortal;
      if (NS.inbox && NS.inbox.ready) await NS.inbox.ready;
      const D = NS.dataroom;
      const ws = NS.state.ws;
      const by = NS.app.actor();
      let room = (ws.rooms || []).find((x) => x.offeringId === off);
      if (!room) room = D.open(ws, off, { by, ndaText: 'The prospect keeps the documents of this data room confidential.', download: 'off' });
      let p = room.prospects.find((x) => x.email === 'prospect.one@example.com');
      if (!p) {
        D.addProspect(ws, room.id, { by, name: 'Prospect One', email: 'prospect.one@example.com', basis: { kind: 'relationship', since: '2024-03-01', enough: true } });
        p = room.prospects.find((x) => x.email === 'prospect.one@example.com');
        D.agree(ws, room.id, p.id, { name: 'Prospect One', ticked: true });
      }
      NS.app.save(true);
      NS.state.ui.roomAs = { roomId: room.id, prospectId: p.id };
    }, off);
    await route(fr, 'room', 900);
    return 'The data room as a prospect who agreed to the NDA sees it';
  },
  coinvestor: async (fr) => {
    await sample(fr, 'investor');
    const tok = await T.ws(fr, (w, a, NS) => {
      const inv = w.investors.find((i) => i.id === NS.state.viewer) || w.investors[0];
      const now = new Date();
      const token = 'p19CoLinkTokenAbc123XyZ';
      inv.coInvestor = { first: 'Ravi', last: 'Shah', name: 'Ravi Shah', email: 'ravi.shah@investor.example', added: now.toISOString(), signIn: { token, link: `${location.origin}${location.pathname}?tenant=${encodeURIComponent(w.tenant.id)}#co-${token}`, createdAt: now.toISOString(), expiresAt: new Date(now.getTime() + 14 * 864e5).toISOString(), sentAt: '', openedAt: '' } };
      return token;
    });
    await route(fr, `co-${tok}`, 1500);
    return "A co-investor's sign-in link, as the co-investor opens it";
  },
  taxdoc: async (fr) => {
    await sample(fr, 'investor');
    await route(fr, 'taxdoc-p19TaxDocTokenAbc123', 2000);
    return "A tax document link opened with no portal server (its message page)";
  },
  'custom-page': async (fr) => {
    await sample(fr, 'investor');
    if (!(await hasView(fr, 'custom-page'))) notHere('custom pages are not on this tree yet');
    await route(fr, 'overview');
    // plan 19-13: the sample firms publish no custom page, so the check's About us page (BLOCKS19) is published here
    // first, its pictures drawn on a canvas and accepted through NS.pictures (nothing from the internet)
    if (!(await ev(fr, () => !!document.querySelector('a[href^="#p-"]')))) {
      await ev(fr, async () => {
        const NS = window.CVPortal;
        const t = NS.state.ws.tenant;
        const ids = [];
        for (const [a, b] of [['#7a2e3a', '#e8dcc8'], ['#2f5d50', '#c9a96e'], ['#1f3b57', '#8fb3c9'], ['#5b4a3a', '#d9c2a0']]) {
          const cv = document.createElement('canvas');
          cv.width = 2400;
          cv.height = 1029;
          const x = cv.getContext('2d');
          x.fillStyle = a;
          x.fillRect(0, 0, cv.width, cv.height);
          x.fillStyle = b;
          x.fillRect(cv.width * 0.3, cv.height * 0.25, cv.width * 0.4, cv.height * 0.5);
          const blob = await new Promise((ok) => cv.toBlob(ok, 'image/png'));
          const rec = await NS.pictures.accept(new File([blob], 'p.png', { type: 'image/png' }), 'cover');
          rec.alt = 'Sample picture ' + (ids.length + 1);
          ids.push(rec.id);
        }
        t.team = [{ id: 'tm-1', name: 'Avery Stone', title: 'Managing Partner', photo: ids[1], bio: '' }, { id: 'tm-2', name: 'Jordan Hale', title: 'Principal', photo: ids[2], bio: '' }, { id: 'tm-3', name: 'Riley Shaw', title: 'Investor relations', photo: ids[3], bio: '' }];
        t.pages = Object.assign({}, t.pages);
        t.pages.published = Object.assign({}, t.pages.published, {
          'custom:about-us': {
            version: 1,
            page: 'custom:about-us',
            blocks: [
              { id: 'b-hero', type: 'hero', variant: 'picture-only', heading: 'About us', text: '', pictures: [ids[0]] },
              { id: 'b-text', type: 'text', variant: 'heading-beside', heading: 'Our firm', text: 'We buy and run apartment and medical office buildings.\nWe report to every investor each quarter.' },
              { id: 'b-facts', type: 'facts', variant: '3', on: 'paper', items: [] },
              { id: 'b-pt', type: 'picture-text', variant: 'picture-left', heading: 'How we work', text: 'Each property has its own plan.', pictures: [ids[1]] },
              { id: 'b-team', type: 'team', variant: '3', heading: '' },
              { id: 'b-gal', type: 'gallery', variant: 'masonry', columns: 3, heading: 'Our properties', pictures: ids, captions: [] },
              { id: 'b-quote', type: 'quote', variant: 'rule', quote: 'We invest alongside our investors.', who: 'Managing Partner' },
              { id: 'b-cta', type: 'cta', variant: 'button-text', line: 'See every investment you hold.', action: 'investments' }
            ]
          }
        });
        t.pages.custom = [{ slug: 'about-us', name: 'About us' }];
        NS.app.save(true);
      });
      await route(fr, 'investments');
      await route(fr, 'overview');
    }
    const link = await ev(fr, () => (document.querySelector('a[href^="#p-"]') || { getAttribute: () => '' }).getAttribute('href').slice(1));
    if (!link) notHere('the sample firm has no published custom page');
    await route(fr, link);
    return 'A custom page the sponsor built from blocks';
  },
  'studio-assets': (fr) => studioTab(fr, 'Brand assets', 'studio-assets'),
  'studio-theme': (fr) => studioTab(fr, 'Theme', 'studio-theme'),
  'studio-pages': (fr) => studioTab(fr, 'Pages', 'studio-pages'),
  'studio-preview': (fr) => studioTab(fr, 'Preview', 'studio-preview'),
  editor: async (fr) => {
    await sample(fr, 'admin');
    if (!(await hasView(fr, 'console-page'))) notHere('the page creator is not on this tree yet');
    await route(fr, 'console-page-home', 1200);
    return 'The page creator on Home';
  },
  'editor-sheet': async (fr) => {
    await sample(fr, 'admin');
    if (!(await hasView(fr, 'console-page'))) notHere('the page creator is not on this tree yet');
    await route(fr, 'console-page-home', 1200);
    const block = fr.locator('#view [data-block-id], #view [data-block]').first();
    if (!(await block.count())) throw new Error('the page creator shows no block to select');
    await block.click();
    await fr.waitForTimeout(600);
    return 'The page creator with a block selected and its settings open';
  },
  'preview-as': async (fr) => {
    const viewer = await sample(fr, 'investor');
    await sample(fr, 'admin');
    const has = await ev(fr, () => !!(window.CVPortal.preview19 && typeof window.CVPortal.preview19.open === 'function'));
    if (!has) notHere('Preview as an investor is not on this tree yet');
    await ev(fr, (id) => window.CVPortal.preview19.open({ investorId: id, route: 'overview', from: 'studio' }), viewer);
    await fr.waitForTimeout(1200);
    return 'Preview as an investor: Home with the unpublished changes, under the preview bar';
  },
  emails: async (fr) => {
    await sample(fr, 'admin');
    await route(fr, 'console-emails', 900);
    return 'Emails, the messages the portal sends investors';
  }
};

async function main() {
  if (!OUT) {
    console.log('FAIL no --out folder named');
    console.log('SHOTS19: FAIL (screens: 0) - no --out');
    process.exit(1);
  }
  const unknown = screens.filter((s) => NAMES.indexOf(s) < 0);
  const badDir = layouts.length ? [] : directions.filter((d) => ['a', 'b'].indexOf(d) < 0);
  const badLay = layouts.filter((k) => Y.LAYOUT_KEYS.indexOf(k) < 0);
  const badOpt = (photos && (!layouts.length || ['mock', 'none', 'gallery'].indexOf(photos) < 0)) || ['light', 'dark'].indexOf(appearance) < 0 || (appearance !== 'light' && !layouts.length);
  if (!screens.length || unknown.length || badDir.length || (!layouts.length && !directions.length) || badLay.length || badOpt) {
    console.log(`FAIL ${!screens.length ? 'no screen named' : ''}${unknown.length ? `unknown screens: ${unknown.join(', ')} (known: ${NAMES.join(', ')})` : ''}${badDir.length || (!layouts.length && !directions.length) ? ` directions must be a and/or b, not ${directions.join(',')}` : ''}${badLay.length ? ` unknown layouts: ${badLay.join(', ')} (known: ${Y.LAYOUT_KEYS.join(', ')})` : ''}${badOpt ? ' --photos mock|none and --appearance light|dark go with --layouts' : ''}`);
    console.log('SHOTS19: FAIL (screens: 0) - arguments');
    process.exit(1);
  }
  // plan 19-29: each layout opens Kestrel Bay as Davis Family Trust (19-26 L9); without --layouts the directions as before
  const variants = layouts.length ? layouts.map((k) => ({ layout: k })) : directions.map((d) => ({ dir: d }));
  if (layouts.length) use({ firm: 'kestrel-bay', investor: 'Davis Family Trust' });
  const LIB = layouts.length && (photos || updatePicture) ? require('./layoutlib19.js') : null;
  const miss = L.missingVendor();
  if (miss) {
    console.log(`NOT RUN: the vendor file ${miss} is missing`);
    process.exit(2);
  }
  fs.mkdirSync(OUT, { recursive: true });
  const S = await L.start();
  const index = [];
  const failed = [];
  const taken = [];
  const notes = [];
  try {
    for (const name of screens) {
      let here = true;
      let ok = true;
      for (const v of variants) {
        if (!here) break;
        for (const size of ['phone', 'desktop']) {
          if (!here) break;
          const file = v.layout ? `${name}-${v.layout}${variantDoc ? variantDoc.suffix : ''}${photos === 'none' ? '-nophoto' : photos === 'gallery' ? '-gallery' : ''}${appearance === 'dark' ? '-dark' : ''}-${size}` : `${name}-${v.dir}-${size}`;
          const { A } = await X.framedAt(S, size, { page: 'diy.html', freeze: DAY });
          try {
            const tn = Object.assign({}, appearance === 'dark' ? { appearance: 'dark' } : {}, variantDoc ? { pages: { published: { [variantDoc.page]: variantDoc.doc } } } : {});
            if (v.layout) await Y.look(A.context, { layout: v.layout, firm: 'kestrel-bay', tenant: Object.keys(tn).length ? tn : null });
            else await Y.look(A.context, { direction: v.dir });
            const fr = await A.reload();
            if (LIB) {
              await sample(fr, 'admin');
              if (photos) await LIB.seedPhotos(fr, v.layout, photos);
              if (updatePicture) await LIB.seedUpdatePicture(fr);
            }
            const what = await OPEN[name](fr, A);
            await fr.waitForFunction(() => !document.querySelector('#view .rb-wait, #view [aria-busy="true"]'), null, { timeout: 15000 }).catch(() => {});
            await fr.evaluate(() => (document.fonts ? document.fonts.ready : null)).catch(() => {});
            // the demo role's "Signed in as" note (app.js toast, gone after 4.2 s) is waited out, not hidden
            await fr.waitForFunction(() => !document.querySelector('#toasts .toast'), null, { timeout: 8000 }).catch(() => {});
            await fr.waitForTimeout(400);
            await Y.shot(A.page, OUT, file);
            const text = await fr.evaluate(() => (document.body ? document.body.innerText : ''));
            const nv = X.noVendor(text);
            const outside = A.p10.outside.concat(A.net.external);
            const errs = A.errors.slice();
            if (!nv.ok) console.log(X.mask(`FAIL ${file}: a vendor, model or library name or the forbidden word on the screen: ${JSON.stringify(nv.hits.slice(0, 3))}`));
            if (outside.length) console.log(`FAIL ${file}: requests outside the page's origin: ${JSON.stringify(outside.slice(0, 3))}`);
            if (errs.length) console.log(`FAIL ${file}: script errors: ${JSON.stringify(errs.slice(0, 2)).slice(0, 400)}`);
            if (!nv.ok || outside.length || errs.length) ok = false;
            else console.log(`PASS ${file}.png`);
            const which = v.layout ? `layout ${v.layout}, appearance ${appearance}, ${photos === 'mock' ? "photos placed from the layout's mockup" : photos === 'none' ? 'no photos' : photos === 'gallery' ? 'six described photos on every offering (19-45)' : 'photos as the sample has them'}` : `direction ${v.dir.toUpperCase()}`;
            index.push(`${file}.png  ${which}, ${size === 'phone' ? 'iPhone 13 (390x844)' : 'desktop (1280x800)'}: ${what} (the visible part; ${file}-full.png is the whole page)`);
          } catch (e) {
            if (e instanceof NotHere) {
              here = false;
              notes.push(`NOTE ${name} not on this tree (${e.message})`);
              console.log(`NOTE ${name} not on this tree (${e.message})`);
            } else {
              ok = false;
              console.log(X.mask(`FAIL ${file}: ${String(e && e.message ? e.message : e).split('\n')[0].slice(0, 300)}`));
            }
          } finally {
            await A.context.close().catch(() => {});
          }
        }
      }
      if (!here) continue;
      if (ok) taken.push(name);
      else failed.push(name);
    }
  } finally {
    await S.stop();
  }
  const head = [`SHOTS19 ${new Date().toISOString().slice(0, 10)}: ${DEF.firm}${DEF.investor ? ` as ${DEF.investor}` : ''}, clock ${DAY}, ${layouts.length ? `layouts ${layouts.join(', ')}, appearance ${appearance}${photos ? `, photos ${photos}` : ''}` : `directions ${directions.join(', ')}`}; phone = Chromium with the iPhone 13 profile (390x844), desktop = 1280x800.`];
  fs.writeFileSync(path.join(OUT, 'index.txt'), head.concat(index, notes).join('\n') + '\n');
  console.log(`index: ${path.join(OUT, 'index.txt')} (${index.length} files)`);
  const n = taken.length + failed.length;
  console.log(failed.length ? `SHOTS19: FAIL (screens: ${n}) - ${failed.join(', ')}` : `SHOTS19: PASS (screens: ${n})`);
  process.exit(failed.length ? 1 : 0);
}
module.exports = { NAMES, OPEN, sample, use, DAY };
if (require.main === module)
  main().catch((e) => {
    console.log(`FAIL ${String(e && e.stack ? e.stack : e).slice(0, 500)}`);
    console.log('SHOTS19: FAIL (screens: 0) - crashed');
    process.exit(1);
  });
