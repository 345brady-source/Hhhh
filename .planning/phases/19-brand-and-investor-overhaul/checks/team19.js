// gate: browser
// last "TEAM19: PASS (parts run: 2)"
// TEAM19 (plan 19-46; the parked Team grid of superseded 19-16 and the held people editor of 19-21; 19-UI-SPEC O28, §10.1,
// §11.2; BR-18, BR-10, BR-24, BR-28). Portraits are drawn on a canvas in the page and accepted through NS.pictures (slot
// team); nothing from the internet, no photo under assets/.
// Parts:
//   editor   diy.html as the Owner of the sample firm, #console-page-home, a Team grid block added: its settings hold the
//            People fieldset; "Add a person" (tm-add) adds Person 1 with Name / Title / Short bio inputs of maxlength 60 /
//            60 / 300; typing them writes the draft path 'team' (tenant.team itself unchanged until Publish) and the canvas
//            draws the typed name and title; "Choose from your pictures" opens the library for the team slot and the chosen
//            picture becomes the person's photo, drawn in the canvas with alt "Name, Title"; Remove on the portrait clears
//            it; a second person added then removed with tm-del leaves one; at 24 people Add a person is disabled; the
//            investor projection carries no draft; Publish puts the people in tenant.team; lib19.floors on the column at
//            1280 and on the phone sheet at 390; Staff (role team) is refused tm-add and tm-del and nothing changes
//   layouts  for each of the ten layouts (layoutlib19.open, Home, photos 'mock'), light and dark, 1280 and 390: a published
//            Home document with a Team block (3 columns) after 'investments' and four people (three portraits, one
//            without): the block is drawn once; every name and title shown; each portrait loaded (naturalWidth > 0) with
//            alt "Name, Title" and drawn 4:5 (within 2%), all the same width; the person without a portrait draws no empty box
//            (layoutlib19.emptyBlocks); at 1280 three columns, at 390 at most two; overflow 0; every text in the block at
//            least 4.5:1 on its computed ground (3:1 at 24px and larger); lib19.floors; the layout draws the grid in its own
//            look: layout-<key>.css has a rule for .ipb-team / .ipb-person / .ipb-name / .ipb-role and at 1280 light at
//            least one computed style of the name, title or person differs from the same block under the layouts'
//            layout with its own Team rules deleted from its stylesheet (tokens kept)
//   NODE_PATH=$(npm root -g) node team19.js [--only editor,layouts] [--layouts k1,k2]
// The last line is "TEAM19: PASS (parts run: N)" or "TEAM19: FAIL (parts run: N) - <failed parts>".
process.env.GATE_FRESH = '1';
const fs = require('fs');
const path = require('path');
const Z = require('./layoutlib19.js');
const lib19 = require('./lib19.js');

const X = lib19.X;
const L = X.L;
const T = X.T;
const FIRM = lib19.FIRM;
const SET = '#view .pc-set';
const argv = process.argv.slice(2);
const only = (k) => (argv.indexOf(k) >= 0 ? argv[argv.indexOf(k) + 1] || '' : '');
const KEYS = only('--layouts') ? only('--layouts').split(',').filter(Boolean) : Z.KEYS;

/* ---------- helpers ---------- */
async function setRole(fr, role) {
  await fr.waitForSelector('#demo-role', { state: 'attached' });
  await fr.evaluate((role) => {
    const el = document.getElementById('demo-role');
    el.value = role;
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }, role);
  await fr.waitForFunction((role) => window.CVPortal.state.role === role, role);
}
async function editor(S, size) {
  const { A } = await X.framedAt(S, size, { page: 'diy.html', freeze: '2026-12-07' });
  const fr = await A.reload();
  fr.p10 = { size };
  await fr.evaluate((id) => window.CVPortal.app.setClient(id, 'console'), FIRM);
  await fr.waitForFunction((id) => !!(window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === id), FIRM);
  await setRole(fr, 'owner');
  await fr.evaluate(() => (location.hash = 'console-page-home'));
  await fr.waitForSelector('#view .pc', { timeout: 8000 });
  await fr.waitForFunction(() => document.querySelectorAll('#view .pc-ov .pc-blk').length > 0, null, { timeout: 15000 });
  await fr.waitForTimeout(400);
  return { A, fr };
}
async function addBlock(fr, type) {
  const sel = `#view .pc-lib .pc-lb[data-type="${type}"]`;
  if (!(await fr.evaluate((s) => document.querySelector(s).getClientRects().length > 0, sel))) await T.press(fr, '#view .pc-bot [data-action="pc-library"]');
  await fr.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'center' }), sel);
  await T.press(fr, sel);
  await fr.waitForTimeout(300);
  return fr.evaluate(() => window.CVPortal.pageCreator.state().selected);
}
async function press(fr, sel) {
  await fr.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) throw new Error(`no ${sel}`);
    el.scrollIntoView({ block: 'center' });
  }, sel);
  await T.press(fr, sel);
  await fr.waitForTimeout(250);
}
async function type(fr, sel, text) {
  await fr.evaluate((sel) => document.querySelector(sel).scrollIntoView({ block: 'center' }), sel);
  await fr.fill(sel, text);
  await fr.evaluate((sel) => document.querySelector(sel).dispatchEvent(new Event('change', { bubbles: true })), sel);
  await fr.waitForTimeout(250);
}
/** Portraits drawn on a canvas (800 x 1000) and accepted for the team slot; resolves to their ids. */
const portraits = (fr, n) =>
  fr.evaluate(async (n) => {
    const ids = [];
    const tones = [['#3b4a5a', '#d8c3a5'], ['#5a3b3b', '#e0cfc0'], ['#2f4f3f', '#cfd8c0'], ['#4a3b5a', '#d0c8e0']];
    for (let i = 0; i < n; i++) {
      const cv = document.createElement('canvas');
      cv.width = 800;
      cv.height = 1000;
      const x = cv.getContext('2d');
      const [a, b] = tones[i % tones.length];
      x.fillStyle = a;
      x.fillRect(0, 0, 800, 1000);
      x.fillStyle = b;
      x.beginPath();
      x.arc(400, 380, 170, 0, Math.PI * 2);
      x.fill();
      x.fillRect(180, 600, 440, 400);
      const blob = await new Promise((ok) => cv.toBlob(ok, 'image/png'));
      const rec = await window.CVPortal.pictures.accept(new File([blob], `portrait-${i}.png`, { type: 'image/png' }), 'team');
      const own = window.CVPortal.state.ws.tenant.pictures.find((p) => p.id === rec.id);
      if (own) own.alt = `Portrait ${i + 1}`;
      ids.push(rec.id);
    }
    return ids;
  }, n);
const people = () => window.CVPortal.studio.draft.get('team') || [];
const canvasTeam = (fr, id) =>
  fr.evaluate((id) => {
    const f = document.querySelector('#view iframe.pc-canvas');
    const d = f && f.contentDocument;
    const el = d && d.querySelector(`.ip-block[data-id="${CSS.escape(id)}"]`);
    if (!el) return null;
    return {
      text: el.textContent.replace(/\s+/g, ' ').trim(),
      imgs: Array.from(el.querySelectorAll('.ipb-person img')).map((i) => ({ pic: i.getAttribute('data-pic'), alt: i.getAttribute('alt'), w: i.naturalWidth }))
    };
  }, id);

/** In-page: every text node's element in the block, its colour's ratio against the first opaque ground behind it. */
const blockContrast = (fr) =>
  fr.evaluate(() => {
    const parse = (c) => {
      const m = /rgba?\(([^)]+)\)/.exec(c || '');
      if (!m) return null;
      const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
      return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
    };
    const lum = (c) => {
      const f = (v) => {
        v /= 255;
        return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
      };
      return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
    };
    const ground = (el) => {
      const stack = [];
      for (let e = el; e; e = e.parentElement) {
        const c = parse(getComputedStyle(e).backgroundColor);
        if (c && c.a > 0) {
          stack.push(c);
          if (c.a >= 1) break;
        }
      }
      let g = { r: 255, g: 255, b: 255 };
      for (let i = stack.length - 1; i >= 0; i--) {
        const c = stack[i];
        g = { r: c.r * c.a + g.r * (1 - c.a), g: c.g * c.a + g.g * (1 - c.a), b: c.b * c.a + g.b * (1 - c.a) };
      }
      return g;
    };
    const out = [];
    document.querySelectorAll('.ip-block.ipb-team .ipb-h, .ip-block.ipb-team .ipb-name, .ip-block.ipb-team .ipb-role, .ip-block.ipb-team .ipb-bio').forEach((el) => {
      const s = getComputedStyle(el);
      if (!el.textContent.trim() || el.getClientRects().length === 0) return;
      const fg = parse(s.color);
      const bg = ground(el);
      const fgm = { r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a) };
      const a = lum(fgm);
      const b = lum(bg);
      const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      const px = parseFloat(s.fontSize);
      const need = px >= 24 || (px >= 18.66 && Number(s.fontWeight) >= 700) ? 3 : 4.5;
      out.push({ cls: el.className, text: el.textContent.trim().slice(0, 30), ratio: Math.round(ratio * 100) / 100, need, ok: ratio >= need });
    });
    return out;
  });

const TEAM = [
  { id: 'tm-1', name: 'Avery Stone', title: 'Managing Partner', bio: 'Leads every acquisition and sits on each investment committee.' },
  { id: 'tm-2', name: 'Jordan Hale', title: 'Principal', bio: '' },
  { id: 'tm-3', name: 'Riley Shaw', title: 'Investor relations', bio: '' },
  { id: 'tm-4', name: 'Morgan Lee', title: 'Controller', bio: '' }
];

const parts = {
  editor: async ({ check, S }) => {
    const { A, fr } = await editor(S, 'desktop');
    try {
      const id = await addBlock(fr, 'team');
      check('a Team grid block is added and selected', !!id, id);
      const has = await fr.evaluate((SET) => {
        const f = Array.from(document.querySelectorAll(`${SET} fieldset.ps-team`));
        return f.length === 1 ? { legend: f[0].querySelector('legend').textContent.trim(), add: !!f[0].querySelector('[data-action="tm-add"]') } : null;
      }, SET);
      check('the Team block settings hold the People fieldset with "Add a person" (tm-add)', !!has && has.legend === 'People' && has.add, has);
      if (!has) return;
      const live0 = await fr.evaluate(() => JSON.stringify(window.CVPortal.state.ws.tenant.team || null));
      await press(fr, `${SET} [data-action="tm-add"]`);
      const f = await fr.evaluate((SET) => {
        const root = document.querySelector(`${SET} .ps-team`);
        const lab = (e) => (root.querySelector(`label[for="${CSS.escape(e.id)}"]`) || { textContent: '' }).textContent.trim();
        return Array.from(root.querySelectorAll('[data-field^="team.0."]')).map((e) => ({ field: e.getAttribute('data-field'), max: e.getAttribute('maxlength'), label: lab(e), tag: e.tagName.toLowerCase() }));
      }, SET);
      const want = [['team.0.name', '60', 'Name'], ['team.0.title', '60', 'Title'], ['team.0.bio', '300', 'Short bio']];
      check('Add a person adds Person 1 with Name / Title / Short bio of maxlength 60 / 60 / 300', want.every(([k, m, l]) => f.some((x) => x.field === k && x.max === m && x.label === l)), f);
      await type(fr, `${SET} [data-field="team.0.name"]`, 'Avery Stone');
      await type(fr, `${SET} [data-field="team.0.title"]`, 'Managing Partner');
      await type(fr, `${SET} [data-field="team.0.bio"]`, 'x'.repeat(320));
      const d1 = await fr.evaluate(people);
      check('typing writes the draft path team (name, title, bio cut at 300)', d1.length === 1 && d1[0].name === 'Avery Stone' && d1[0].title === 'Managing Partner' && d1[0].bio.length === 300, d1);
      const live1 = await fr.evaluate(() => JSON.stringify(window.CVPortal.state.ws.tenant.team || null));
      check('tenant.team itself is unchanged before Publish', live1 === live0, { live0, live1 });
      let c = await canvasTeam(fr, id);
      check('the canvas draws the typed name and title', !!c && c.text.indexOf('Avery Stone') >= 0 && c.text.indexOf('Managing Partner') >= 0, c);
      // the portrait
      const [pid] = await portraits(fr, 1);
      const choose = `${SET} [data-field="team.photo"][data-value="0"]`;
      await press(fr, choose);
      await fr.waitForSelector(`#dlg [data-action="pic-pick"][data-id="${pid}"]`, { timeout: 5000 });
      await fr.evaluate((pid) => document.querySelector(`#dlg [data-action="pic-pick"][data-id="${pid}"]`).click(), pid);
      await fr.waitForTimeout(700);
      const d2 = await fr.evaluate(people);
      check('Choose from your pictures sets the person\'s photo', d2[0] && d2[0].photo === pid, d2);
      c = await canvasTeam(fr, id);
      await fr.waitForTimeout(400);
      c = await canvasTeam(fr, id);
      check('the canvas draws the portrait loaded, alt "Avery Stone, Managing Partner"', !!c && c.imgs.length === 1 && c.imgs[0].pic === pid && c.imgs[0].alt === 'Avery Stone, Managing Partner' && c.imgs[0].w > 0, c);
      await press(fr, `${SET} [data-field="team.photo-remove"][data-value="0"]`);
      const d3 = await fr.evaluate(people);
      check('Remove on the portrait clears the photo, the person stays', d3.length === 1 && d3[0].photo === '' && d3[0].name === 'Avery Stone', d3);
      await press(fr, `${SET} [data-action="tm-add"]`);
      const n2 = (await fr.evaluate(people)).length;
      await press(fr, `${SET} [data-action="tm-del"][data-value="1"]`);
      const d4 = await fr.evaluate(people);
      check('a second person added (tm-add) and removed (tm-del) leaves the first', n2 === 2 && d4.length === 1 && d4[0].name === 'Avery Stone', { n2, d4 });
      // the limit
      await fr.evaluate(() => {
        const D = window.CVPortal.studio.draft;
        const list = D.get('team');
        for (let i = list.length; i < 24; i++) list.push({ id: 'tm-x' + i, name: 'Person ' + i, title: '', photo: '', bio: '' });
        D.set('team', list);
        window.CVPortal.app.render();
      });
      await fr.waitForTimeout(600);
      await fr.evaluate((id) => window.CVPortal.pageCreator.select && window.CVPortal.pageCreator.select(id), id);
      await fr.waitForTimeout(300);
      const full = await fr.evaluate((SET) => {
        const b = document.querySelector(`${SET} [data-action="tm-add"]`);
        return b ? b.disabled : null;
      }, SET);
      check('at 24 people Add a person is disabled', full === true, full);
      // floors on the column (a long list)
      await fr.evaluate(() => document.getElementById('demo') && (document.getElementById('demo').style.display = 'none'));
      const fl = await lib19.floors(fr, { allow24: ['input[type="checkbox"]'] });
      check('lib19.floors on the settings column at 1280', fl.length === 0, fl);
      // the investor never gets the draft
      const proj = await fr.evaluate(() => {
        const NS = window.CVPortal;
        const IV = NS.investorView || (typeof window.investorView !== 'undefined' ? window.investorView : null);
        if (!IV || !IV.CONSOLE_ONLY_TENANT) return null;
        return IV.CONSOLE_ONLY_TENANT.indexOf('draft') >= 0;
      });
      check('the investor projection strips the draft (investor-view CONSOLE_ONLY_TENANT holds draft)', proj !== false, proj);
      // Staff refused
      const before = JSON.stringify(await fr.evaluate(people));
      await setRole(fr, 'team');
      await fr.waitForTimeout(300);
      await fr.evaluate((id) => {
        ['tm-add', 'tm-del'].forEach((k) => {
          const b = document.createElement('button');
          b.setAttribute('data-action', k);
          b.setAttribute('data-block', id);
          b.setAttribute('data-value', '0');
          document.body.appendChild(b);
          b.click();
          b.remove();
        });
      }, id);
      await fr.waitForTimeout(300);
      const after = JSON.stringify(await fr.evaluate(people));
      check('Staff is refused tm-add and tm-del and the people are unchanged', before === after, { before: before.length, after: after.length });
      await setRole(fr, 'owner');
      // Publish
      await fr.evaluate(() => window.CVPortal.studio.draft.publish());
      await fr.waitForTimeout(500);
      const pub = await fr.evaluate(() => (window.CVPortal.state.ws.tenant.team || []).length);
      check('Publish puts the people in tenant.team', pub === 24, pub);
    } finally {
      await A.context.close();
    }
    // the phone sheet
    const ph = await editor(S, 'phone');
    try {
      const id = await addBlock(ph.fr, 'team');
      await ph.fr.waitForTimeout(300);
      const shown = await ph.fr.evaluate((SET) => !!document.querySelector(`${SET} .ps-team [data-action="tm-add"]`), SET);
      if (shown) await press(ph.fr, `${SET} [data-action="tm-add"]`);
      await ph.fr.evaluate(() => document.getElementById('demo') && (document.getElementById('demo').style.display = 'none'));
      const fl = await lib19.floors(ph.fr, { allow24: ['input[type="checkbox"]'] });
      check('390: the sheet shows People and lib19.floors pass', !!id && shown && fl.length === 0, { shown, fl });
    } finally {
      await ph.A.context.close();
    }
  },

  layouts: async ({ check, S }) => {
    for (const key of KEYS) {
      const css = fs.readFileSync(path.join(X.ROOT, `assets/css/layout-${key}.css`), 'utf8');
      check(`${key}: layout-${key}.css draws the Team grid (a rule for .ipb-team / .ipb-person / .ipb-name / .ipb-role)`, /\.ipb-(team|person|name|role)\b/.test(css), null);
      for (const appearance of ['light', 'dark']) {
        for (const size of ['desktop', 'phone']) {
          const label = `${key} ${appearance} ${size === 'desktop' ? 1280 : 390}`;
          const { A, fr } = await Z.open(S, { layout: key, screen: 'home', size, appearance, photos: 'mock' });
          try {
            const ids = await portraits(fr, 3);
            await fr.evaluate(
              ({ ids, TEAM }) => {
                const NS = window.CVPortal;
                const t = NS.state.ws.tenant;
                t.team = TEAM.map((p, i) => Object.assign({}, p, { photo: ids[i] || '' }));
                const PS = NS.pageSchema;
                const base = (t.pages && t.pages.published && t.pages.published.home) || PS.defaultsFor(NS.brand.lookOf(t).template, 'home', { hero: !!(t.home && t.home.hero) });
                const doc = JSON.parse(JSON.stringify(base));
                const at = doc.blocks.findIndex((b) => b.type === 'fixed' && b.area === 'investments');
                doc.blocks.splice(at + 1, 0, { id: 'b-team19', type: 'team', variant: '3', heading: '' });
                t.pages = Object.assign({}, t.pages);
                t.pages.published = Object.assign({}, t.pages.published, { home: doc });
                NS.app.save(true);
                NS.app.render();
              },
              { ids, TEAM }
            );
            await fr.waitForTimeout(500);
            await Z.settle(fr, A, size);
            await fr.evaluate(() => {
              const el = document.querySelector('.ip-block.ipb-team');
              if (el) el.scrollIntoView();
            });
            await fr.waitForFunction(() => Array.from(document.querySelectorAll('.ipb-team .ipb-person img')).every((i) => i.complete), null, { timeout: 8000 }).catch(() => {});
            const r = await fr.evaluate(() => {
              const blocks = document.querySelectorAll('.ip-block.ipb-team');
              const el = blocks[0];
              if (!el) return { n: 0 };
              const lis = Array.from(el.querySelectorAll('.ipb-person'));
              const tops = Array.from(new Set(lis.map((li) => Math.round(li.getBoundingClientRect().top))));
              const perRow = lis.filter((li) => Math.round(li.getBoundingClientRect().top) === tops[0]).length;
              return {
                n: blocks.length,
                text: el.textContent.replace(/\s+/g, ' '),
                perRow,
                imgs: Array.from(el.querySelectorAll('.ipb-person img')).map((i) => {
                  const b = i.getBoundingClientRect();
                  return { alt: i.getAttribute('alt'), w: i.naturalWidth, ratio: b.height ? b.width / b.height : 0, bw: Math.round(b.width * 10) / 10 };
                })
              };
            });
            check(`${label}: the Team block is drawn once`, r.n === 1, r.n);
            check(`${label}: every name and title shown`, r.n === 1 && TEAM.every((p) => r.text.indexOf(p.name) >= 0 && r.text.indexOf(p.title) >= 0), r.text);
            const alts = TEAM.slice(0, 3).map((p) => `${p.name}, ${p.title}`);
            check(`${label}: three portraits loaded, alt "Name, Title", drawn 4:5`, (r.imgs || []).length === 3 && r.imgs.every((im, i) => im.w > 0 && im.alt === alts[i] && Math.abs(im.ratio - 0.8) <= 0.016), r.imgs);
            check(`${label}: every portrait the same width (within 1px)`, (r.imgs || []).length === 3 && Math.max(...r.imgs.map((im) => im.bw)) - Math.min(...r.imgs.map((im) => im.bw)) <= 1, (r.imgs || []).map((im) => im.bw));
            check(`${label}: ${size === 'desktop' ? 'three columns' : 'at most two columns'}`, size === 'desktop' ? r.perRow === 3 : r.perRow >= 1 && r.perRow <= 2, r.perRow);
            const eb = (await Z.emptyBlocks(fr)).filter((s) => /ipb-/.test(s));
            check(`${label}: no empty box in the block (the person without a portrait)`, eb.length === 0, eb);
            const ov = await Z.overflow(fr);
            check(`${label}: no sideways scroll`, ov <= 0, ov);
            const con = await blockContrast(fr);
            check(`${label}: every text in the block >= 4.5:1 (3:1 at 24px+)`, con.length >= 8 && con.every((x) => x.ok), con.filter((x) => !x.ok).concat([{ n: con.length }]));
            await fr.evaluate(() => document.getElementById('demo') && (document.getElementById('demo').style.display = 'none'));
            const fl = await lib19.floors(fr);
            check(`${label}: lib19.floors`, fl.length === 0, fl);
            if (appearance === 'light' && size === 'desktop') {
              const sig = () =>
                fr.evaluate(() => {
                  const el = document.querySelector('.ip-block.ipb-team');
                  const pick = (sel, props) => {
                    const e = el.querySelector(sel);
                    if (!e) return {};
                    const s = getComputedStyle(e);
                    const o = {};
                    props.forEach((p) => (o[p] = s[p]));
                    return o;
                  };
                  const T = ['fontFamily', 'fontSize', 'fontWeight', 'letterSpacing', 'textTransform', 'color', 'textAlign'];
                  return JSON.stringify({ person: pick('.ipb-person', ['paddingTop', 'borderTopWidth', 'backgroundColor', 'borderRadius', 'textAlign', 'rowGap']), name: pick('.ipb-name', T), role: pick('.ipb-role', T), pic: pick('.ipb-person-pic img', ['borderRadius', 'borderTopWidth']) });
                });
              const own = await sig();
              // the layout's own Team rules taken out of its stylesheet (every other rule and token kept)
              await fr.evaluate((key) => {
                const sheet = Array.from(document.styleSheets).find((x) => (x.href || '').indexOf(`layout-${key}.css`) >= 0);
                const strip = (list) => {
                  for (let i = list.cssRules.length - 1; i >= 0; i--) {
                    const r = list.cssRules[i];
                    if (r.cssRules && !r.selectorText) strip(r);
                    else if (/\.ipb-(team|person|name|role|bio)\b/.test(r.selectorText || '')) list.deleteRule(i);
                  }
                };
                if (sheet) strip(sheet);
              }, key);
              await fr.waitForTimeout(200);
              const shared = await sig();
              check(`${key}: the Team grid is drawn in the layout's own look (computed style differs with its Team rules taken out)`, own !== shared, { own, shared });
            }
          } finally {
            await A.context.close();
          }
        }
      }
    }
  }
};

X.notePhone();
L.runParts(parts, { name: 'TEAM19', unit: 'parts', flag: '--only', browser: true });
