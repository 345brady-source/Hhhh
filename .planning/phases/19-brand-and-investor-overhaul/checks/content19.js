// gate: browser
// last "CONTENT19: PASS (parts run: 4)"
// CONTENT19 (plan 19-50, the rest of the superseded 19-22 on the ten layouts; BR-17, BR-11, BR-24, BR-25, BR-27, BR-01).
// Every screen is opened by layoutlib19.open (diy.html in the sandboxed frame that refuses every connection, Kestrel Bay as
// Davis Family Trust, clock 2026-12-07, tenant.theme.layout set before the page's scripts run). A variant is set the way
// the page creator stores it: a published document whose fixed 'content' block carries the variant.
// Parts:
//   documents      each layout, 1280 and 390: 'by-year' draws a year heading per group, newest year first; every row of
//                  Table appears once, with the same text, within its group in Table's relative order; each row's date is in
//                  its group's year; the "n of n documents" line and the View count equal Table's; the Type filter
//                  re-groups (rows equal Table's under the same filter); an explicit 'table' draws the page with no document;
//                  at 390 no sideways overflow and every View button at least 44px tall; no platform, vendor or template
//                  name and never the forbidden word in the text, alt texts and aria-labels
//   distributions  each layout: the figures, the chart's label and every payment row equal the page with no document in both
//                  variants; 'chart-above': the chart's section above the figures; 'chart-beside' at 1280: figures and chart
//                  side by side (rows overlap, boxes do not); at 390 the chart below the figures and no sideways overflow;
//                  the chart is role=img with a label; words as documents
//   compose        each layout x Distributions, Documents, Updates, Messages, Account: a published document with a Text block
//                  before 'content' and one after it draws the first right before section[data-area=content] and the second
//                  right after it; the content section's text equals the page with no document
//   settings       the page creator (Owner, #console-page-<page>): the Documents content area shows Layout with Table and
//                  Grouped by year, Distributions with Chart below the figures, Chart above the figures and Chart beside the
//                  figures, each a pc-set control; pressing one stores the variant in the draft (pressing Chart below the
//                  figures removes it) and the canvas draws it; Updates' content area shows no Layout
//   NODE_PATH=$(npm root -g) node content19.js [--only documents,distributions,compose,settings] [--layouts k1,k2]
// Chromium with the iPhone 13 profile stands in for WebKit on the phone.
// The last line is "CONTENT19: PASS (parts run: N)" or "CONTENT19: FAIL (parts run: N) - <failed parts>".
const Z = require('./layoutlib19.js');

const Y = Z.Y;
const X = Y.X;
const L = X.L;
const argv = process.argv.slice(2);
const arg = (k) => (argv.indexOf(k) >= 0 ? argv[argv.indexOf(k) + 1] || '' : '');
const list = (s) => String(s || '').split(',').map((x) => x.trim()).filter(Boolean);
const KEYS = list(arg('--layouts')).length ? list(arg('--layouts')) : Z.KEYS.slice();
console.log("NOTE WebKit not run: Chromium with the iPhone profile stands in; the owner's iPhone check covers Safari");

const ev = (fr, fn, a) => fr.evaluate(fn, a === undefined ? null : a);
const close = (A) => A.context.close().catch(() => {});
const sq = (s) => String(s || '').replace(/\s+/g, ' ').trim();
async function go(fr, h, wait) {
  await fr.evaluate((h) => (location.hash = h), h);
  await fr.waitForTimeout(wait || 700);
  await fr.evaluate(() => (document.fonts ? document.fonts.ready : null)).catch(() => {});
}
/** Stores (or removes) the published document of key, then draws the page again at hash. */
async function publish(fr, key, doc, hash) {
  await ev(fr, ({ key, doc }) => {
    const NS = window.CVPortal;
    const t = NS.state.ws.tenant;
    t.pages = Object.assign({}, t.pages);
    t.pages.published = Object.assign({}, t.pages.published);
    if (doc) t.pages.published[key] = doc;
    else delete t.pages.published[key];
    NS.app.save(true);
  }, { key, doc: doc || null });
  await go(fr, 'overview', 300);
  await go(fr, hash, 1000);
}
const contentDoc = (page, variant, before, after) => ({
  version: 1,
  page,
  blocks: [].concat(
    before ? [{ id: 'b-c19-before', type: 'text', variant: 'one-column', heading: '', text: before }] : [],
    [variant ? { id: 'f-content', type: 'fixed', area: 'content', variant } : { id: 'f-content', type: 'fixed', area: 'content' }],
    after ? [{ id: 'b-c19-after', type: 'text', variant: 'one-column', heading: '', text: after }] : []
  )
});
/** Text, every img alt and every aria-label of the screen: no platform, vendor or template name, never the forbidden word. */
async function words(check, fr, label) {
  const all = await ev(fr, () => [document.body.innerText].concat(Array.from(document.querySelectorAll('img[alt]')).map((i) => i.getAttribute('alt')), Array.from(document.querySelectorAll('[aria-label]')).map((e) => e.getAttribute('aria-label'))).join('\n'));
  const v = X.noVendor(all);
  const tpl = all.split('\n').filter((l) => L.TEMPLATE_NAMES.test(l) || /Carrow|\bVale\b/.test(l));
  check(`${label}: no platform, vendor or template name and never the forbidden word in text, alt texts and aria-labels`, v.ok && !tpl.length, { vendor: v.hits.slice(0, 4), names: tpl.slice(0, 4) });
}

/* ---------- documents ---------- */
const docsState = (fr) =>
  ev(fr, () => {
    const sec = document.querySelector('main section[data-area="content"]');
    if (!sec) return { error: 'no content section' };
    const rows = Array.from(sec.querySelectorAll('table.tbl-docs tbody tr')).map((tr) => tr.innerText.replace(/\s+/g, ' ').trim());
    const groups = Array.from(sec.querySelectorAll('.doc-year')).map((g) => ({
      year: ((g.querySelector('h2') || {}).textContent || '').trim(),
      rows: Array.from(g.querySelectorAll('table.tbl-docs tbody tr')).map((tr) => ({ text: tr.innerText.replace(/\s+/g, ' ').trim(), date: ((tr.querySelector('td') || {}).textContent || '').trim() }))
    }));
    const sum = ((sec.querySelector('.filters-sum') || {}).textContent || '').trim();
    const views = sec.querySelectorAll('[data-action="open-doc"].btn').length;
    const variant = sec.getAttribute('data-variant') || '';
    return { rows, groups, sum, views, variant, text: sec.innerText.replace(/\s+/g, ' ').trim() };
  });
function judgeGroups(base, by) {
  const out = { years: by.groups.map((g) => g.year), problems: [] };
  const ys = by.groups.map((g) => g.year).filter((y) => y !== 'Undated');
  const sorted = ys.slice().sort().reverse();
  if (JSON.stringify(ys) !== JSON.stringify(sorted) || new Set(ys).size !== ys.length) out.problems.push('years not newest first and unique');
  if (by.groups.some((g) => g.year === 'Undated') && by.groups[by.groups.length - 1].year !== 'Undated') out.problems.push('Undated not last');
  const flat = [];
  by.groups.forEach((g) => {
    g.rows.forEach((r) => {
      flat.push(r.text);
      if (g.year !== 'Undated' && !r.date.endsWith(g.year)) out.problems.push(`row "${r.text.slice(0, 40)}" dated ${r.date} under ${g.year}`);
    });
    const pos = g.rows.map((r) => base.rows.indexOf(r.text));
    for (let i = 1; i < pos.length; i++) if (pos[i] < pos[i - 1]) out.problems.push(`${g.year}: order differs from Table`);
  });
  if (JSON.stringify(flat.slice().sort()) !== JSON.stringify(base.rows.slice().sort())) out.problems.push(`rows differ from Table (${flat.length} vs ${base.rows.length})`);
  if (by.rows.length !== flat.length) out.problems.push('rows outside a year group');
  if (by.sum !== base.sum) out.problems.push(`count line "${by.sum}" vs "${base.sum}"`);
  if (by.views !== base.views) out.problems.push(`View ${by.views} vs ${base.views}`);
  return out;
}

/* ---------- distributions ---------- */
const distState = (fr) =>
  ev(fr, () => {
    const sec = document.querySelector('main section[data-area="content"]');
    if (!sec) return { error: 'no content section' };
    const figs = sec.querySelector('.figs');
    const host = sec.querySelector('[data-chart="annual"]');
    const chartSec = host ? host.closest('.sec') : null;
    const img = host ? host.querySelector('[role="img"]') : null;
    const box = (e) => (e ? (({ left, right, top, bottom }) => ({ left, right, top, bottom }))(e.getBoundingClientRect()) : null);
    const rows = Array.from(sec.querySelectorAll('table tbody tr')).map((tr) => tr.innerText.replace(/\s+/g, ' ').trim());
    return {
      figs: figs ? figs.innerText.replace(/\s+/g, ' ').trim() : '',
      label: img ? img.getAttribute('aria-label') || '' : '',
      rows,
      sum: ((sec.querySelector('.filters-sum') || {}).textContent || '').trim(),
      figsBox: box(figs),
      chartBox: box(chartSec),
      variant: sec.getAttribute('data-variant') || '',
      over: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - innerWidth
    };
  });

/** 19-UI-SPEC §15 floors (contrast 4.5:1 text, 3:1 focus rings, 44px targets on phones) on the open screen. */
async function floorsAt(check, fr, label) {
  const fails = await Y.floors(fr, { allow24: ['input[type="checkbox"]'] });
  check(`${label}: §15 floors (contrast, focus rings, targets)`, fails.length === 0, fails.slice(0, 5));
}
/** Both variants in the dark appearance at 1280: floors on the year groups and the beside grid. */
async function darkRun(check, S, k) {
  const { A, fr } = await Z.open(S, { layout: k, screen: 'documents', size: 'desktop', appearance: 'dark' });
  try {
    await publish(fr, 'documents', contentDoc('documents', 'by-year'), 'documents');
    await floorsAt(check, fr, `${k} dark documents by year`);
    await publish(fr, 'distributions', contentDoc('distributions', 'chart-beside'), 'distributions');
    await floorsAt(check, fr, `${k} dark distributions chart-beside`);
  } finally {
    await close(A);
  }
}
const PAGES5 = ['distributions', 'documents', 'updates', 'messages', 'account'];
const parts = {
  async documents({ check, S }) {
    for (const k of KEYS) {
      for (const size of ['desktop', 'phone']) {
        const { A, fr } = await Z.open(S, { layout: k, screen: 'documents', size });
        const tag = `${k} ${size === 'phone' ? 390 : 1280}`;
        try {
          await publish(fr, 'documents', null, 'documents');
          const base = await docsState(fr);
          check(`${tag}: Table has rows to group (${base.rows.length})`, !base.error && base.rows.length >= 3, base);
          await publish(fr, 'documents', contentDoc('documents', 'table'), 'documents');
          const tbl = await docsState(fr);
          check(`${tag}: an explicit 'table' draws the page as with no document`, tbl.text === base.text && !tbl.groups.length, { same: tbl.text === base.text, groups: tbl.groups.length });
          await publish(fr, 'documents', contentDoc('documents', 'by-year'), 'documents');
          const by = await docsState(fr);
          const j = judgeGroups(base, by);
          check(`${tag}: by year: ${by.groups.length} year groups (${j.years.join(', ')}), newest first, every Table row once in its date's year, count line and View count equal`, by.variant === 'by-year' && by.groups.length >= 2 && !j.problems.length, j.problems.slice(0, 6));
          // the Type filter re-groups
          const cat = await ev(fr, () => {
            const s = document.querySelector('#d-cat');
            const o = s && Array.from(s.options).find((x) => x.value !== 'all');
            return o ? o.value : '';
          });
          if (cat) {
            await fr.selectOption('#d-cat', cat);
            await fr.waitForTimeout(600);
            const byF = await docsState(fr);
            await publish(fr, 'documents', null, 'documents');
            await fr.selectOption('#d-cat', cat).catch(() => {});
            await fr.waitForTimeout(600);
            const baseF = await docsState(fr);
            const jf = judgeGroups(baseF, byF);
            check(`${tag}: Type "${cat}": the groups hold exactly Table's rows under the same filter (${byF.rows.length}) and the same count line`, !jf.problems.length && byF.sum === baseF.sum, jf.problems.slice(0, 4));
            await fr.selectOption('#d-cat', 'all').catch(() => {});
            await publish(fr, 'documents', contentDoc('documents', 'by-year'), 'documents');
          } else check(`${tag}: the Type filter has a type to choose`, false, 'none');
          if (size === 'phone') {
            const m = await ev(fr, () => ({
              over: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - innerWidth,
              small: Array.from(document.querySelectorAll('main section[data-area="content"] .doc-year tbody tr :is(button, a[href])')).filter((b) => b.getBoundingClientRect().height > 0 && b.getBoundingClientRect().height < 44 - 0.5).map((b) => b.textContent.trim().slice(0, 30) + ' ' + Math.round(b.getBoundingClientRect().height)).slice(0, 6)
            }));
            check(`${tag}: by year on the phone: no sideways overflow (${m.over}) and every control in a row (title, View, download) at least 44px tall (${m.small.length} short)`, m.over <= 0 && m.small.length === 0, m);
          }
          await words(check, fr, `${tag} documents by year`);
          await floorsAt(check, fr, `${tag} documents by year`);
          await Y.shot(A.page, require('path').join(L.OUT, 'content19'), `documents-by-year-${k}-${size}`).catch(() => {});
          check(`${tag}: no script error`, A.errors.length === 0, A.errors.slice(0, 3));
        } finally {
          await close(A);
        }
      }
      await darkRun(check, S, k);
    }
  },

  async distributions({ check, S }) {
    for (const k of KEYS) {
      for (const size of ['desktop', 'phone']) {
        const { A, fr } = await Z.open(S, { layout: k, screen: 'distributions', size });
        const tag = `${k} ${size === 'phone' ? 390 : 1280}`;
        try {
          await publish(fr, 'distributions', null, 'distributions');
          const base = await distState(fr);
          check(`${tag}: the page has figures, a labelled chart and payment rows`, !base.error && base.figs && base.label && base.rows.length > 0, base);
          for (const variant of ['chart-above', 'chart-beside']) {
            await publish(fr, 'distributions', contentDoc('distributions', variant), 'distributions');
            const m = await distState(fr);
            const same = m.figs === base.figs && m.label === base.label && JSON.stringify(m.rows) === JSON.stringify(base.rows) && m.sum === base.sum;
            check(`${tag} ${variant}: figures, chart label, payment rows and the payments line equal the page with no document`, m.variant === variant && same, { variant: m.variant, figs: m.figs === base.figs, label: m.label === base.label, rows: JSON.stringify(m.rows) === JSON.stringify(base.rows) });
            const f = m.figsBox;
            const c = m.chartBox;
            if (!f || !c) {
              check(`${tag} ${variant}: figures and chart drawn`, false, m);
              continue;
            }
            if (variant === 'chart-above') check(`${tag} chart-above: the chart's section above the figures (${Math.round(c.top)} < ${Math.round(f.top)})`, c.bottom <= f.top + 1, { c, f });
            else if (size === 'desktop') {
              const apart = f.right <= c.left + 1 || c.right <= f.left + 1;
              const rows = f.top < c.bottom && c.top < f.bottom;
              check(`${tag} chart-beside: figures and chart side by side, not overlapping`, apart && rows, { c, f });
            } else check(`${tag} chart-beside on the phone: the chart below the figures`, c.top >= f.bottom - 1, { c, f });
            check(`${tag} ${variant}: no sideways overflow (${m.over})`, m.over <= 0, m.over);
            await words(check, fr, `${tag} distributions ${variant}`);
            await floorsAt(check, fr, `${tag} distributions ${variant}`);
            await Y.shot(A.page, require('path').join(L.OUT, 'content19'), `distributions-${variant}-${k}-${size}`).catch(() => {});
          }
          check(`${tag}: no script error`, A.errors.length === 0, A.errors.slice(0, 3));
        } finally {
          await close(A);
        }
      }
    }
  },

  async compose({ check, S }) {
    for (const k of KEYS) {
      const { A, fr } = await Z.open(S, { layout: k, screen: 'distributions', size: 'desktop' });
      try {
        for (const pg of PAGES5) {
          await publish(fr, pg, null, pg);
          const base = await ev(fr, () => String((document.querySelector('main section[data-area="content"]') || {}).innerText || '').replace(/\s+/g, ' ').trim());
          await publish(fr, pg, contentDoc(pg, '', 'A note before the page.', 'A note after the page.'), pg);
          const p = await ev(fr, () => {
            const main = document.querySelector('main');
            const sec = Array.from(main.querySelectorAll('section[data-area="content"]')).filter((s) => !s.closest('.ip-block'));
            const b1 = main.querySelectorAll('.ip-block[data-id="b-c19-before"]');
            const b2 = main.querySelectorAll('.ip-block[data-id="b-c19-after"]');
            const s = sec[0];
            return {
              secs: sec.length,
              n1: b1.length,
              n2: b2.length,
              before: !!(s && b1[0] && b1[0].nextElementSibling === s),
              after: !!(s && b2[0] && s.nextElementSibling === b2[0]),
              text: s ? s.innerText.replace(/\s+/g, ' ').trim() : ''
            };
          });
          check(`${k} ${pg}: the sponsor's blocks sit before and after the content (${p.n1}/${p.n2}, before ${p.before}, after ${p.after})`, p.secs === 1 && p.n1 === 1 && p.n2 === 1 && p.before && p.after, p);
          check(`${k} ${pg}: the content's text equals the page with no document`, p.text === base && base.length > 0, { same: p.text === base, len: base.length });
          await publish(fr, pg, null, pg);
        }
        check(`${k}: no script error`, A.errors.length === 0, A.errors.slice(0, 3));
      } finally {
        await close(A);
      }
    }
  },

  async settings({ check, S }) {
    const { A, fr } = await X.framedAt(S, 'desktop', { page: 'diy.html', freeze: '2026-12-07' });
    try {
      await fr.evaluate((id) => window.CVPortal.app.setClient(id, 'console'), Y.FIRM);
      await fr.waitForFunction((id) => !!(window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === id), Y.FIRM);
      await fr.evaluate(() => {
        const el = document.getElementById('demo-role');
        el.value = 'owner';
        el.dispatchEvent(new Event('change', { bubbles: true }));
      });
      await fr.waitForFunction(() => window.CVPortal.state.role === 'owner');
      const want = {
        documents: [['Table', 'table'], ['Grouped by year', 'by-year']],
        distributions: [['Chart below the figures', ''], ['Chart above the figures', 'chart-above'], ['Chart beside the figures', 'chart-beside']],
        updates: []
      };
      for (const pg of Object.keys(want)) {
        await go(fr, 'console-page-' + pg, 900);
        await fr.waitForSelector('#view .pc', { timeout: 10000 }).catch(() => {});
        await fr.waitForFunction(() => document.querySelectorAll('#view .pc-ov .pc-blk').length > 0, null, { timeout: 15000 }).catch(() => {});
        await ev(fr, () => window.CVPortal.pageCreator.select('f-content'));
        await fr.waitForTimeout(400);
        const seen = await ev(fr, () => {
          const set = document.querySelector('#view .pc-set');
          const g = set && Array.from(set.querySelectorAll('fieldset')).find((f) => /^Layout$/.test((f.querySelector('legend') || {}).textContent || ''));
          return g ? Array.from(g.querySelectorAll('button')).map((b) => ({ t: b.textContent.replace(/\s+/g, ' ').trim(), v: b.getAttribute('data-value'), a: b.getAttribute('data-action'), f: b.getAttribute('data-field'), p: b.getAttribute('aria-pressed') })) : [];
        });
        const labels = seen.map((x) => x.t);
        check(`${pg}: the content area's settings show Layout with ${want[pg].length ? want[pg].map((x) => x[0]).join(' / ') : 'nothing'} (seen: ${labels.join(' / ') || 'none'})`, JSON.stringify(labels) === JSON.stringify(want[pg].map((x) => x[0])) && seen.every((x) => x.a === 'pc-set' && x.f === 'variant'), seen);
        for (const [label, value] of want[pg].slice().reverse()) {
          const btn = `#view .pc-set button[data-field="variant"][data-value="${value}"]`;
          await fr.click(btn).catch(() => {});
          await fr.waitForTimeout(1500);
          const r = await ev(fr, () => {
            const b = window.CVPortal.pageCreator.state().doc.blocks.find((x) => x.id === 'f-content');
            const f = document.querySelector('#view iframe.pc-canvas');
            const d = f && f.contentDocument;
            const sec = d && d.querySelector('main section[data-area="content"]');
            return { stored: b ? (Object.prototype.hasOwnProperty.call(b, 'variant') ? b.variant : '(none)') : null, drawn: sec ? sec.getAttribute('data-variant') || '' : null, years: d ? d.querySelectorAll('main .doc-year').length : 0, draft: !!(window.CVPortal.state.ws.tenant.draft && window.CVPortal.state.ws.tenant.draft.pages) };
          });
          check(`${pg}: pressing "${label}" stores ${value ? `'${value}'` : 'no variant'} in the draft and the canvas draws it (stored ${JSON.stringify(r.stored)}, canvas ${JSON.stringify(r.drawn)}${pg === 'documents' ? `, ${r.years} year groups` : ''})`, r.stored === (value || '(none)') && r.drawn === value && (pg !== 'documents' || (value === 'by-year' ? r.years >= 2 : r.years === 0)), r);
        }
      }
      check('no script error in the page creator', A.errors.length === 0, A.errors.slice(0, 3));
    } finally {
      await close(A);
    }
  }
};

L.runParts(parts, { name: 'CONTENT19', unit: 'parts', flag: '--only', browser: true });
