/*
 * The investor layouts' Home engine (plan 19-29; 19-26 Layout rules L6, rulings B3, B4, B5). Self-serve edition only:
 * diy.html and portal.html load this file after frame.js, then the ten layout scripts; index.html loads none of them.
 *
 *   NS.layout.register(key, { home(m, P) -> HTML })   a layout script (assets/js/layout-<key>.js) registers its Home
 *   NS.layout.impl(key)        the registration, or null (a layout not built yet draws the default composition)
 *   NS.layout.current(t)       NS.brand.layoutOf(t).layout
 *   NS.layout.model(v, inv)    the Home model m: every text field HTML-escaped once, every figure formatted by portal.js's
 *                              own helpers (read from its own markup through NS.portalKit.homeParts), never by a layout
 *   NS.layout.parts            the shared parts P; each returns '' when it has nothing; each root is
 *                              `<section data-part="<name>" data-area="<pageSchema home area>">` (cover and newSubscriber
 *                              carry data-area="": they lead the page)
 *   NS.layout.renderHome(m)    { banner, html }: a registered layout: banner '' and html `<div class="ip-home[ ip-nocover]"
 *                              data-layout="<key>">` + impl.home(m, P) + `</div>`; the default composition: banner = P.cover(m)
 *                              (today's hm-banner markup with data-slot="home-cover", placed by the frame as today) and html
 *                              the same wrapper + P.defaultHome(m). The sponsor's published Home blocks are inserted after
 *                              the last section of the area they follow (blockSlots, ruling B3).
 *   NS.layout.after(root)      pictures hydrated, then every [data-slot] whose img has no src or fails to load (naturalWidth 0)
 *                              removed, ip-nopic added to its .ip-inv / .ip-post / table row, ip-nocover to .ip-home
 *   NS.layout.blockSlots(html, pageKey, ctx)  the slot rule as one function (Home here; every other investor page in 19-44)
 *   NS.layout.renderPage(pageKey, sections)   19-44: [{ area, html }] -> `<section class="ip-sec" data-area>` each, the
 *                              sponsor's published blocks of pageKey between them (blockSlots)
 *
 * Model m = NS.layout.model(v, inv): empty, hello, title, account, asOf, cover { id, html }, total { label, value, multiple,
 * sentence } | null, figures [{ key, label, value, note }], ladder, atCostNote, notices, investments [{ n, id, name, type,
 * href, invested, distributions, value, atCost, exit { text, html }, update { title, date, href } | null, pic { id, html } |
 * null, share }], allocation { label, items [{ name, value, share }] }, posts [{ date, topic, title, href, about, pic, own }],
 * updates, offerings, firm { name, about, metrics [{ v, l }], contact, html }, docs, docList [{ id, title, date, cat,
 * offering }], activity [{ date, iso, kind, text, action }], newSubscriber { resume, requests, open, emptyLine, hooks } | null.
 */
(function (NS) {
  'use strict';
  if (!NS) return;

  const reg = {};
  const esc = (s) => (NS.ui && NS.ui.h ? NS.ui.h(s) : String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]));
  const W = () => NS.state && NS.state.ws;
  const T = () => (W() && W().tenant) || {};
  const K = () => (NS.portalKit && NS.portalKit.homeParts) || null;
  const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);

  /* ---------- the registry ---------- */
  function register(key, impl) {
    if (typeof key !== 'string' || !isObj(impl) || typeof impl.home !== 'function') return false;
    if (NS.brand && NS.brand.LAYOUTS && !Object.prototype.hasOwnProperty.call(NS.brand.LAYOUTS, key)) return false;
    reg[key] = impl;
    return true;
  }
  const impl = (key) => (Object.prototype.hasOwnProperty.call(reg, key) ? reg[key] : null);
  const current = (t) => (NS.brand && NS.brand.layoutOf ? NS.brand.layoutOf(t || T()).layout : '');

  /* ---------- reading portal.js's own markup ---------- */
  function frag(html) {
    const tp = document.createElement('template');
    tp.innerHTML = String(html || '');
    return tp.content;
  }
  const inner = (el) => (el ? el.innerHTML.trim() : '');
  const outer = (el) => (el ? el.outerHTML : '');
  /** The first `<section` of html with the part's attributes added (every other byte as given); '' stays ''. */
  function mark(html, name, area) {
    const s = String(html || '');
    if (!s.trim()) return '';
    const at = s.indexOf('<section');
    const attrs = ` data-part="${esc(name)}" data-area="${esc(area)}"`;
    if (at >= 0 && !s.slice(0, at).trim()) return s.slice(0, at + 8) + attrs + s.slice(at + 8);
    return `<section${attrs}>${s}</section>`;
  }
  /** Each top-level element of html given the attributes (the markup otherwise as given); used where a wrapper would change today's look. */
  function tagRoots(html, attrs) {
    const s = String(html || '');
    if (!s.trim()) return '';
    const f = frag(s);
    Array.from(f.children).forEach((el) => Object.keys(attrs).forEach((k) => el.setAttribute(k, attrs[k])));
    const d = document.createElement('div');
    d.appendChild(f);
    return d.innerHTML;
  }

  /* ---------- pictures ---------- */
  function picOf(o, opts) {
    const p = o && Array.isArray(o.pictures) ? o.pictures[0] : null;
    const id = typeof p === 'string' ? p : p && typeof p.id === 'string' ? p.id : '';
    if (!id || !NS.pictures || !NS.pictures.img) return null;
    const html = NS.pictures.img(id, opts || {});
    return html ? { id, html } : null;
  }
  /** The Home cover (L6): the published home page's first Hero picture, else tenant.home.hero (the reserved 'hero'). */
  function coverOf(t) {
    const home = t.pages && t.pages.published && t.pages.published.home;
    let id = '';
    if (isObj(home) && Array.isArray(home.blocks)) {
      const hero = home.blocks.find((b) => isObj(b) && b.type === 'hero');
      const p = hero && Array.isArray(hero.pictures) ? hero.pictures[0] : '';
      id = typeof p === 'string' ? p : (p && p.id) || '';
    }
    if (!id && (t.home || {}).hero) id = 'hero';
    if (!id || !NS.pictures || !NS.pictures.img) return { id: '', html: '' };
    const html = NS.pictures.img(id, { eager: true, sizes: '100vw' });
    return { id: html ? id : '', html };
  }
  /** A picture made a fixed square of px (inline, so no stylesheet is needed): the img's own size attributes dropped. */
  function square(html, px) {
    return String(html)
      .replace(/ width="\d+"/, '')
      .replace(/ height="\d+"/, '')
      .replace(/ style="([^"]*)"/, (m0, s) => ` style="${s}"`)
      .replace('<img ', `<img style="display:block;width:${px}px;height:${px}px;object-fit:cover" `)
      .replace(/" style="([^"]*)"([^>]*)>$/, (m0, s, rest) => `" ${rest.trim()}>`.replace('style="display:block', `style="${s ? s + ';' : ''}display:block`));
  }

  /* ---------- the model ---------- */
  function model(v, inv) {
    const k = K();
    const t = T();
    const date = NS.ui.date;
    const empty = !v || !v.positions || !v.positions.length;
    const S = NS.state || {};
    const typeLabel = (NS.ENTITY_TYPES && NS.ENTITY_TYPES[inv.type] ? NS.ENTITY_TYPES[inv.type].label : '') || '';
    const m = {
      empty,
      hello: esc(S.co && inv.coInvestor ? inv.coInvestor.name : inv.contact),
      title: esc(inv.title),
      account: `Account ${esc(inv.id)}${typeLabel ? ` · ${esc(typeLabel)}` : ''}`,
      asOf: empty ? '' : `As of ${date(k.todayIso(), 'long')}`,
      cover: coverOf(t),
      total: null,
      figures: [],
      ladder: '',
      atCostNote: '',
      notices: '',
      investments: [],
      allocation: { label: '', items: [] },
      posts: [],
      updates: '',
      offerings: k.openOfferings(inv, 'Latest offerings'),
      firm: firmOf(t, k),
      docs: '',
      docList: [],
      activity: [],
      newSubscriber: null,
      _src: { portfolioHead: '' }
    };
    if (empty) {
      m.notices = k.offer(inv);
      m.newSubscriber = k.newSubscriber(inv);
      return m;
    }
    m.notices = `${k.offer(inv)}${k.callsDue(inv)}${k.notices(inv)}${NS.runHooks('investmentsTop', inv)}`;
    const x = k.totals(v);
    // the portfolio: portal.js's own markup read back
    const pf = frag(k.portfolio(v, x));
    m._src.portfolioHead = outer(pf.querySelector('.sec-head'));
    m.ladder = outer(pf.querySelector('.pf-bars'));
    const KEYS = ['contributed', 'commitment', 'distributed', 'value'];
    m.figures = Array.from(pf.querySelectorAll('.kpis > div')).map((d, i) => {
      const dt = d.querySelector('dt');
      const label = dt ? Array.from(dt.childNodes).filter((n) => n.nodeType === 3).map((n) => n.nodeValue).join('').trim() : '';
      return { key: KEYS[i] || '', label: esc(label), value: inner(d.querySelector('dd')), note: inner(d.querySelector('.kpi-note')) };
    });
    const foot = inner(pf.querySelector('.pf-foot'));
    const total = x.dist + x.value;
    m.atCostNote = x.valued && x.atCost ? 'Investments without a current valuation are shown at the amount invested.' : '';
    if (x.paid) {
      const strong = pf.querySelectorAll('.pf-foot strong');
      m.total = { label: 'Total value', value: inner(strong[0]), multiple: inner(strong[1]), sentence: foot };
    }
    // the investments: the rows of today's table read back, one per active position, in its order
    const tb = frag(k.investments(v, x));
    const rows = Array.from(tb.querySelectorAll('tbody tr'));
    const posts = k.posts(inv, v);
    const allPosts = posts;
    m.investments = v.active.map((p, i) => {
      const r = rows[i];
      const cell = (label) => (r ? r.querySelector(`td[data-label="${label}"]`) : null);
      const valueCell = cell('Value');
      const sub = valueCell ? valueCell.querySelector('.sub') : null;
      const valueHTML = valueCell ? Array.from(valueCell.childNodes).filter((n) => n !== sub).map((n) => (n.nodeType === 3 ? esc(n.nodeValue) : n.outerHTML)).join('').trim() : '';
      const by = x.byOffering[p.offering.id];
      const exitCell = cell('Time to exit');
      const o = p.offering;
      const up = allPosts.find((y) => y.link === o.id || (y.off && y.off === o.id));
      return {
        n: i + 1,
        id: esc(o.id),
        name: esc(o.name),
        type: esc(o.type),
        href: `#investment-${esc(o.id)}`,
        invested: inner(cell('Invested')),
        distributions: inner(cell('Distributions')),
        value: valueHTML,
        atCost: !!sub,
        exit: { text: esc(exitCell ? exitCell.textContent.trim() : ''), html: inner(exitCell) },
        update: up ? { title: esc(up.title), date: up.date ? date(up.date) : '', href: '#updates' } : null,
        pic: picOf(o, { sizes: '(max-width: 900px) 100vw, 640px' }),
        share: by && x.value > 0 ? by.value / x.value : 0
      };
    });
    m.allocation = {
      label: m.investments.length ? `Current value by investment: ${m.investments.map((i) => `${i.name} ${i.value}`).join(', ')}` : '',
      items: m.investments.map((i) => ({ name: i.name, value: i.value, share: i.share }))
    };
    const picFor = (offId) => {
      const i = m.investments.find((y) => y.id === esc(offId));
      return i && i.pic ? i.pic.html : '';
    };
    m.posts = posts.map((y) => {
      const about = y.link || (y.off && y.off !== 'all' ? y.off : '');
      // plan 19-47: the post's own picture (portal.js's figure, its img only) comes before its investment's photo
      const own = y.pic && k.postPic ? (/<img [^>]*>/.exec(k.postPic(y, 'up-pic', { sizes: '(max-width: 900px) 100vw, 640px' })) || [''])[0] : '';
      return { date: y.date ? date(y.date) : '', iso: esc(y.date || ''), topic: esc(y.topic), title: esc(y.title), href: '#updates', about: esc(about), pic: own || (about ? picFor(about) : ''), own: !!own };
    });
    m.updates = k.updates(inv, v);
    m.docs = k.recentDocs(v);
    const w = W();
    const offName = (id) => (id ? (w.offerings.find((o) => o.id === id) || {}).name || '' : 'All investments');
    const docs = k.allDocs(v);
    m.docList = docs.map((d) => ({ id: esc(d.id || ''), title: esc(d.title), date: d.date ? date(d.date) : '', iso: esc(d.date || ''), cat: esc(d.cat), offering: esc(offName(d.offeringId)) }));
    // the account's activity, newest first: each notice and update with today's control for it, each document with its open control
    const act = [];
    posts.forEach((y) => {
      const action = y.notice
        ? y.call
          ? `<a href="#investment-${esc(y.call)}">View capital call</a>`
          : `<button class="link-btn" type="button" data-action="notice-open" data-id="${esc(y.id)}" data-off="${esc(y.off)}">View documents</button>`
        : `<a href="#investment-${esc(y.link)}">View investment</a>`;
      act.push({ date: y.date ? date(y.date) : '', iso: y.date || '', kind: y.notice ? 'notice' : 'update', text: esc(y.title), action });
    });
    docs.forEach((d) => {
      if (!d.id) return;
      act.push({ date: d.date ? date(d.date) : '', iso: d.date || '', kind: 'document', text: esc(d.title), action: `<button class="link-btn" type="button" data-action="open-doc" data-id="${esc(d.id)}">${esc(d.title)}</button>` });
    });
    m.activity = act.sort((a, b) => (a.iso < b.iso ? 1 : a.iso > b.iso ? -1 : 0)).map((a) => Object.assign(a, { iso: esc(a.iso) }));
    return m;
  }
  function firmOf(t, k) {
    const hm = t.home || {};
    const html = k.overview();
    const f = frag(html);
    return {
      name: esc(t.name),
      about: esc(String(hm.about || '').trim()),
      metrics: [[hm.m1v, hm.m1l], [hm.m2v, hm.m2l], [hm.m3v, hm.m3l]].filter((x) => String(x[0] || '').trim()).map((x) => ({ v: esc(x[0]), l: esc(x[1] || '') })),
      contact: outer(f.querySelector('.ov-contact')),
      html
    };
  }

  /* ---------- the shared parts ---------- */
  const part = (name, area, body, cls) => (body ? `<section${cls ? ` class="${cls}"` : ''} data-part="${name}" data-area="${area}">${body}</section>` : '');
  const FIG = { invested: 'Invested', distributions: 'Distributions', value: 'Value' };
  const KPI_KEY = { contributed: '', commitment: '2', distributed: '3', value: '4' };
  const P = {
    cover(m) {
      if (!m.cover || !m.cover.html) return '';
      return `<section class="hm-banner" data-part="cover" data-area="" data-slot="home-cover">${m.cover.html}</section>`;
    },
    heading(m) {
      return part('heading', 'account-notices', `<header class="hm-head"><div><h1>${m.title}</h1><p>${m.account}</p></div>${m.asOf ? `<p class="hm-asof">${m.asOf}</p>` : ''}</header>`);
    },
    notices(m) {
      return part('notices', 'account-notices', m.notices.trim() ? m.notices : '');
    },
    total(m) {
      const s = m.total ? m.total.sentence : m.atCostNote;
      return part('total', 'portfolio', s ? `<p class="pf-foot">${s}</p>` : '');
    },
    figures(m) {
      if (!m.figures.length) return '';
      return part('figures', 'portfolio', `<dl class="kpis">${m.figures.map((f) => `<div><dt><span class="key${KPI_KEY[f.key] ? ' key-' + KPI_KEY[f.key] : ''}"></span>${f.label}</dt><dd class="ip-num">${f.value}</dd><span class="kpi-note">${f.note}</span></div>`).join('')}</dl>`);
    },
    ladder(m) {
      // 19-48: the Portfolio area's 'without-ladder' variant draws no ladder (every figure stays)
      if (m.variants && m.variants.portfolio === 'without-ladder') return '';
      return part('ladder', 'portfolio', m.ladder);
    },
    investment(m, i, o) {
      o = o || {};
      const figs = (o.figs || ['invested', 'distributions', 'value']).filter((f) => FIG[f]);
      const pic = o.pic && i.pic ? `<figure class="ip-inv-pic" data-slot="investment">${i.pic.html}</figure>` : '';
      const val = (f) => (f === 'value' ? `${i.value}${i.atCost ? ' <span class="sub">At cost</span>' : ''}` : i[f]);
      const body = `${pic}${o.n ? `<span class="ip-inv-n" aria-hidden="true">${String(i.n).padStart(2, '0')}</span>` : ''}<h3 class="ip-inv-name"><a href="${i.href}">${i.name}</a></h3>${i.type ? `<p class="ip-inv-type">${i.type}</p>` : ''}<dl class="ip-inv-figs">${figs.map((f) => `<div><dt>${FIG[f]}</dt><dd class="ip-num">${val(f)}</dd></div>`).join('')}<div><dt>Time to exit</dt><dd>${i.exit.html}</dd></div></dl>${o.update && i.update ? `<p class="ip-inv-update"><a href="${i.update.href}">${i.update.title}</a>${i.update.date ? ` <span class="sub">${i.update.date}</span>` : ''}</p>` : ''}`;
      return part('investment', 'investments', body, `ip-inv${o.pic && !i.pic ? ' ip-nopic' : ''}`);
    },
    investments(m, o) {
      if (!m.investments.length) return '';
      return part('investments', 'investments', `<ol class="ip-invs">${m.investments.map((i) => `<li>${P.investment(m, i, o)}</li>`).join('')}</ol>`);
    },
    table(m, o) {
      o = o || {};
      const src = m._table || '';
      if (!src) return '';
      if (!o.pic) return mark(src, 'table', 'investments');
      const f = frag(src);
      Array.from(f.querySelectorAll('tbody tr')).forEach((tr, n) => {
        const i = m.investments[n];
        const th = tr.querySelector('th[scope="row"]');
        if (!i || !th) return;
        if (!i.pic) {
          tr.classList.add('ip-nopic');
          return;
        }
        const span = document.createElement('span');
        span.className = 'ip-pic';
        span.setAttribute('data-slot', 'investment');
        span.setAttribute('style', 'display:block;width:56px;height:56px;margin-bottom:8px');
        span.innerHTML = square(i.pic.html.replace(/ sizes="[^"]*"/, ' sizes="56px"').replace(/ alt="[^"]*"/, ' alt=""'), 56);
        th.insertBefore(span, th.firstChild);
      });
      const d = document.createElement('div');
      d.appendChild(f);
      return mark(d.innerHTML, 'table', 'investments');
    },
    allocationBar(m) {
      if (!m.allocation.items.length) return '';
      return part('allocationBar', 'portfolio', `<div class="ip-alloc" role="img" aria-label="${m.allocation.label}">${m.allocation.items.map((x, n) => `<span class="ip-alloc-seg ip-alloc-${n + 1}" style="flex-grow:${(x.share * 1000).toFixed(0)}"></span>`).join('')}</div>`);
    },
    updates(m) {
      return mark(m.updates, 'updates', 'latest-updates');
    },
    posts(m, o) {
      o = o || {};
      if (!m.posts.length) return '';
      return part('posts', 'latest-updates', `<ol class="ip-posts">${m.posts
        .map((x) => {
          const pic = o.pic && x.pic ? `<figure class="ip-post-pic" data-slot="investment">${x.pic}</figure>` : '';
          const no = o.pic && x.about && !x.pic ? ' ip-nopic' : '';
          return `<li class="ip-post${no}">${pic}<a href="${x.href}"><span class="list-title">${x.title}</span></a><span class="list-meta">${[x.date, x.topic].filter(Boolean).join(' · ')}</span></li>`;
        })
        .join('')}</ol>`);
    },
    activity(m) {
      if (!m.activity.length) return '';
      return part('activity', 'latest-updates', `<ol class="ip-activity">${m.activity.map((a) => `<li class="ip-act ip-act-${a.kind}">${a.date ? `<time datetime="${a.iso}">${a.date}</time>` : ''}<span class="ip-act-text">${a.text}</span><span class="ip-act-do">${a.action}</span></li>`).join('')}</ol>`);
    },
    offerings(m) {
      return mark(m.offerings, 'offerings', 'latest-offerings');
    },
    firm(m) {
      return mark(m.firm.html, 'firm', 'company-overview');
    },
    docs(m) {
      return mark(m.docs, 'docs', 'recent-documents');
    },
    newSubscriber(m) {
      const n = m.newSubscriber;
      if (!n) return '';
      return part('newSubscriber', '', `${n.resume}${n.hooks}${n.requests}${mark(n.open, 'offerings', 'latest-offerings')}${n.emptyLine}`);
    },
    /**
     * Today's Home, as the portal draws it (the cover above as the banner): the heading, then the two columns (notices,
     * Portfolio, Investments with each investment's photo, Latest updates; beside them Latest offerings, the firm and Recent
     * documents); a new subscriber's page when there are no investments. Parts that sit inside today's flex columns keep
     * today's elements (their attributes added, no wrapper), so nothing moves.
     */
    defaultHome(m) {
      const notices = tagRoots(m.notices, { 'data-part': 'notices', 'data-area': 'account-notices' });
      if (m.empty) {
        const n = m.newSubscriber || { resume: '', hooks: '', requests: '', open: '', emptyLine: '' };
        const rest = tagRoots(`${n.resume}${n.hooks}${n.requests}`, { 'data-part': 'newSubscriber', 'data-area': '' });
        return `${P.heading(m)}<div class="hm-grid"><div class="hm-main">${notices}${rest}${mark(n.open, 'offerings', 'latest-offerings')}${n.emptyLine}</div><aside class="hm-side">${P.firm(m)}</aside></div>`;
      }
      const portfolio = `<section class="sec" aria-label="Portfolio" data-area="portfolio">${m._src.portfolioHead}${P.ladder(m)}${P.figures(m)}${P.total(m) || '<p class="pf-foot"></p>'}</section>`;
      return `${P.heading(m)}
        <div class="hm-grid">
          <div class="hm-main">
            ${notices}
            ${portfolio}
            ${P.table(m, { pic: true })}
            ${P.updates(m)}
          </div>
          <aside class="hm-side">
            ${P.offerings(m)}
            ${P.firm(m)}
            ${P.docs(m)}
          </aside>
        </div>`;
    }
  };

  /* ---------- the sponsor's blocks between the sections (ruling B3) ---------- */
  /** The stored document of pageKey (the draft in the preview and editor, else the published one), or null: no blocks. */
  function storedDoc(pageKey, c) {
    const t = c.t || T();
    const pages = isObj(t.pages) ? t.pages : {};
    // 19-44: one investment's page ('investment:<id>') falls back to the 'investment' document, as blocks.js docOf does
    const keys = String(pageKey).indexOf('investment:') === 0 ? [pageKey, 'investment'] : [pageKey];
    const ok = (d) => isObj(d) && Array.isArray(d.blocks);
    const from = (store) => (isObj(store) ? keys.map((k) => store[k]).find(ok) || null : null);
    const draft = (c.preview || c.editor) && isObj(t.draft) ? from(t.draft.pages) : null;
    if (draft) return draft;
    return from(pages.published);
  }
  /**
   * html with the sponsor's blocks of pageKey's stored document inserted: each run of blocks between two areas right after
   * the last section of the area before it (a section nested in another of the same area counts as that outer one); a run
   * before the first area before the first section. o.skipHero: the first Hero block is left out (it is drawn as the cover).
   */
  function blockSlots(html, pageKey, ctx, o) {
    o = o || {};
    if (!NS.blocks || !NS.blocks.compose || !NS.pageSchema) return html;
    const c = ctx || (NS.blocks.ctx ? NS.blocks.ctx(T()) : { t: T() });
    if (!storedDoc(pageKey, c)) return html;
    const areas = {};
    NS.pageSchema.fixedAreas(pageKey).forEach((a) => (areas[a] = '<!--lay-area-->'));
    const composed = frag(NS.blocks.compose(pageKey, areas, c));
    const runs = [];
    let area = '';
    let skipped = !o.skipHero;
    Array.from(composed.childNodes).forEach((n) => {
      if (n.nodeType === 1 && n.matches('section.ip-area[data-area]')) {
        area = n.getAttribute('data-area');
        return;
      }
      if (n.nodeType !== 1) return;
      if (!skipped && n.matches('section.ip-block[data-block="hero"]')) {
        skipped = true;
        return;
      }
      let r = runs.find((x) => x.area === area);
      if (!r) runs.push((r = { area, nodes: [] }));
      r.nodes.push(n);
    });
    if (!runs.length) return html;
    const host = document.createElement('div');
    host.innerHTML = html;
    const root = host.querySelector('.ip-home') || host;
    const order = NS.pageSchema.fixedAreas(pageKey);
    const lastOf = (a) => {
      const all = Array.from(root.querySelectorAll(`[data-area="${a}"]`)).filter((e) => !e.closest('.ip-block'));
      let el = all[all.length - 1] || null;
      // the area's outermost box holding it: climbing through wrappers without an area (an investment row's li and the
      // list's ol), so a block after the area lands after the whole list, never inside its last row; never through a
      // wrapper of another area
      for (let p = el && el.parentElement; p && p !== root && root.contains(p); p = p.parentElement) {
        if (!p.hasAttribute('data-area')) continue;
        if (p.getAttribute('data-area') !== a) break;
        el = p;
      }
      return el;
    };
    runs.forEach((r) => {
      let after = null;
      if (r.area) {
        for (let i = order.indexOf(r.area); i >= 0 && !after; i--) after = lastOf(order[i]);
      }
      if (after) {
        let ref = after.nextSibling;
        r.nodes.forEach((n) => after.parentNode.insertBefore(n, ref));
        return;
      }
      const first = root.querySelector('[data-part]');
      if (first) r.nodes.forEach((n) => first.parentNode.insertBefore(n, first));
      else r.nodes.forEach((n) => root.insertBefore(n, root.firstChild));
    });
    return host.innerHTML;
  }

  /* ---------- the fixed areas' variants (plan 19-48; 19-16 BR-11; pageSchema FIXED_VARIANTS) ---------- */
  /**
   * { area: variant } chosen in pageKey's stored document (the draft in the preview and editor, else the published one):
   * only a value FIXED_VARIANTS lists for that area. An area with none, 'stacked' or 'with-ladder' draws as its layout
   * draws it today.
   */
  function variantsOf(pageKey, c) {
    const out = {};
    const PS = NS.pageSchema;
    if (!PS || !PS.FIXED_VARIANTS) return out;
    const doc = storedDoc(pageKey, c || (NS.blocks && NS.blocks.ctx ? NS.blocks.ctx(T()) : { t: T() }));
    const list = PS.FIXED_VARIANTS[String(pageKey).split(':')[0]] || {};
    if (!doc) return out;
    doc.blocks.forEach((b) => {
      if (isObj(b) && b.type === 'fixed' && typeof b.variant === 'string' && Array.isArray(list[b.area]) && list[b.area].indexOf(b.variant) >= 0) out[b.area] = b.variant;
    });
    return out;
  }
  /** The investments in the chosen variant: today's Investments heading and link, then each investment with its photo. */
  function investmentsAs(m, v) {
    const head = outer(frag(m._table || '').querySelector('.sec-head')) || '<div class="sec-head"><h2>Investments</h2><a class="sec-link" href="#investments">All investments</a></div>';
    // its own classes (ip-vit-*), so no layout's own investment styling reaches it: each layout's look comes through its tokens
    const fig = (dt, dd, num) => `<div><dt>${dt}</dt><dd${num ? ' class="ip-num"' : ''}>${dd}</dd></div>`;
    const item = (i) =>
      `<article class="ip-vit${i.pic ? '' : ' ip-nopic'}" data-part="investment" data-area="investments">${i.pic ? `<figure class="ip-vit-pic" data-slot="investment">${i.pic.html.replace(' loading="lazy"', '')}</figure>` : ''}<h3 class="ip-vit-name"><a href="${i.href}">${i.name}</a></h3>${i.type ? `<p class="ip-vit-type">${i.type}</p>` : ''}<dl class="ip-vit-figs">${fig('Invested', i.invested, true)}${fig('Distributions', i.distributions, true)}${fig('Value', `${i.value}${i.atCost ? ' <span class="sub">At cost</span>' : ''}`, true)}${fig('Time to exit', i.exit.html)}</dl></article>`;
    const items = m.investments.map((i) => `<li>${item(i)}</li>`).join('');
    return `<section class="ip-vinv ip-vinv--${esc(v)}" data-part="investments" data-area="investments" data-variant="${esc(v)}">${head}<ol class="ip-vinv-list">${items}</ol></section>`;
  }
  /** Home's chosen variants applied to the layout's drawing (before the sponsor's blocks are slotted). */
  function homeVariants(html, m) {
    const v = m.variants || {};
    const acct = v['account-notices'] === 'beside';
    const inv = v.investments;
    const beside = ['latest-updates', 'recent-documents'].filter((a) => v[a] === 'beside');
    if (!acct && !inv && !beside.length) return html;
    const host = document.createElement('div');
    host.innerHTML = html;
    const root = host.querySelector('.ip-home') || host;
    const outermost = (a) => Array.from(root.querySelectorAll(`[data-area="${a}"]`)).filter((e) => !e.closest('.ip-block') && !(e.parentElement && e.parentElement.closest(`[data-area="${a}"]`)));
    const topOf = (el) => {
      while (el.parentElement && el.parentElement !== root) el = el.parentElement;
      return el;
    };
    const emptied = [];
    const lift = (el) => {
      if (el.parentElement && el.parentElement !== root) emptied.push(el.parentElement);
      return el;
    };
    const el = (tag, cls, attrs) => {
      const e = document.createElement(tag);
      e.className = cls;
      Object.keys(attrs || {}).forEach((k) => e.setAttribute(k, attrs[k]));
      return e;
    };
    // Investments: rows, plates or cards in place of the layout's own investments section
    if (inv && m.investments.length) {
      const els = outermost('investments');
      const sec = frag(investmentsAs(m, inv)).firstElementChild;
      if (els.length) {
        lift(els[0]).replaceWith(sec);
        els.slice(1).forEach((e) => lift(e).remove());
      }
    }
    // Account and notices beside the cover: one row, the cover then the account (phones: the cover above the account)
    if (acct && m.cover && m.cover.html) {
      const parts = outermost('account-notices');
      const drawn = root.querySelector('[data-part="cover"]');
      const cover = drawn || frag(P.cover(m)).firstElementChild;
      const first = drawn && parts.length ? (drawn.compareDocumentPosition(parts[0]) & 4 ? drawn : parts[0]) : drawn || parts[0];
      if (cover && first) {
        const row = el('div', 'ip-vacct ip-vacct--beside', { 'data-variant': 'beside', 'data-area': 'account-notices' });
        const pic = el('div', 'ip-vacct-pic');
        const col = el('div', 'ip-vacct-acct', { 'data-area': 'account-notices' });
        const top = topOf(first);
        root.insertBefore(row, top);
        if (drawn) lift(drawn);
        pic.appendChild(cover);
        parts.forEach((p) => col.appendChild(lift(p)));
        row.appendChild(pic);
        row.appendChild(col);
      }
    }
    // Latest updates and Recent documents beside: in a two-column row with the other of the two when it is also beside,
    // else with the drawn area next to it (Latest updates: the one after it; Recent documents: the one before it)
    if (beside.length) {
      const order = ['latest-updates', 'latest-offerings', 'company-overview', 'recent-documents'];
      const has = (a) => outermost(a).length > 0;
      let pairs;
      if (beside.length === 2) pairs = [['latest-updates', 'recent-documents']];
      else {
        const a = beside[0];
        const i = order.indexOf(a);
        const near = a === 'latest-updates' ? order.slice(i + 1).find(has) : order.slice(0, i).reverse().find(has);
        pairs = [a === 'latest-updates' ? [a, near] : [near, a]];
      }
      pairs.forEach((pair) => {
        const cols = pair.filter(Boolean).filter(has);
        if (!cols.length) return;
        const all = cols.map(outermost);
        const firstEl = all.flat().sort((x, y) => (x.compareDocumentPosition(y) & 4 ? -1 : 1))[0];
        const top = topOf(firstEl);
        const row = el('div', `ip-vrow ip-vrow--beside${cols.length < 2 ? ' ip-vrow--one' : ''}`, { 'data-variant': 'beside' });
        root.insertBefore(row, top === firstEl ? firstEl : top.nextSibling);
        all.forEach((els) => {
          const col = el('div', 'ip-vcol');
          els.forEach((e) => col.appendChild(lift(e)));
          row.appendChild(col);
        });
      });
    }
    // a container the layout drew that the move left with nothing in it is not drawn
    emptied.forEach((c) => {
      let e = c;
      while (e && e !== root && root.contains(e) && !e.children.length && !e.textContent.trim()) {
        const up = e.parentElement;
        e.remove();
        e = up;
      }
    });
    return host.innerHTML;
  }
  /**
   * One investment's chosen heading variant: the section carries data-variant; with 'gallery-below' an offering gallery
   * drawn in the heading ([data-part="gallery"]) is moved right after the Your investment section (above: it stays).
   */
  function investmentVariants(html, v) {
    if (!v.heading) return html;
    const host = document.createElement('div');
    host.innerHTML = html;
    const head = host.querySelector('section.ip-sec[data-area="heading"]');
    if (!head) return html;
    head.setAttribute('data-variant', v.heading);
    const gal = head.querySelector('[data-part="gallery"]');
    const figs = host.querySelector('section.ip-sec[data-area="your-investment"]');
    if (v.heading === 'gallery-below' && gal && figs) {
      figs.parentNode.insertBefore(gal, figs.nextSibling);
      gal.classList.add('ip-gal-below');
    }
    return host.innerHTML;
  }

  /* ---------- every other investor-frame page (plan 19-44, ruling B4) ---------- */
  /**
   * sections [{ area, html, group }] in the page's order -> HTML: each section with html drawn as
   * `<section class="ip-sec" data-area="<area>">` + html + `</section>` (one with empty html is not drawn); consecutive drawn
   * sections with the same group 'cols' share today's `<div class="cols">` (one investment's Key terms and Latest update side
   * by side). The sponsor's published blocks of pageKey are inserted by blockSlots: a run after the last section of the area
   * it follows, else after the nearest earlier area that drew one, else before the first section. No layout registration is
   * consulted: a layout styles these pages through its CSS.
   */
  function renderPage(pageKey, sections) {
    const drawn = (Array.isArray(sections) ? sections : []).filter((x) => isObj(x) && String(x.html == null ? '' : x.html).trim());
    let html = '';
    for (let i = 0; i < drawn.length; i++) {
      // 19-50: a section's variant (FIXED_VARIANTS) as data-variant, for the layout's CSS
      const sec = (x) => `<section class="ip-sec" data-area="${esc(x.area)}"${x.variant ? ` data-variant="${esc(x.variant)}"` : ''}>${x.html}</section>`;
      if (drawn[i].group === 'cols' && drawn[i + 1] && drawn[i + 1].group === 'cols') {
        let j = i;
        let run = '';
        while (j < drawn.length && drawn[j].group === 'cols') run += sec(drawn[j++]);
        html += `<div class="cols">${run}</div>`;
        i = j - 1;
      } else html += sec(drawn[i]);
    }
    const ctx = NS.blocks && NS.blocks.ctx ? NS.blocks.ctx(T()) : null;
    if (String(pageKey).split(':')[0] === 'investment') html = investmentVariants(html, variantsOf(pageKey, ctx));
    return blockSlots(html, pageKey, ctx);
  }

  /* ---------- Home ---------- */
  function renderHome(m) {
    const key = current(T());
    const L = impl(key);
    const cls = `ip-home${m.cover && m.cover.html ? '' : ' ip-nocover'}`;
    const wrap = (body) => `<div class="${cls}" data-layout="${esc(key)}">${body}</div>`;
    let banner = '';
    let html;
    if (L) html = wrap(L.home(m, P));
    else {
      banner = P.cover(m);
      html = wrap(P.defaultHome(m));
    }
    html = homeVariants(html, m);
    const ctx = NS.blocks && NS.blocks.ctx ? NS.blocks.ctx(T()) : null;
    html = blockSlots(html, 'home', ctx, { skipHero: !!(m.cover && m.cover.html) });
    return { banner, html };
  }
  function modelFor(v, inv) {
    const m = model(v, inv);
    // 19-48: the fixed areas' variants the sponsor chose for Home (none: the layout's own drawing)
    Object.defineProperty(m, 'variants', { value: variantsOf('home'), enumerable: false });
    // the table part reads today's investments table, portal.js's own markup
    const k = K();
    Object.defineProperty(m, '_table', { value: m.empty ? '' : k.investments(v, k.totals(v)), enumerable: false });
    return m;
  }

  /* ---------- after drawing ---------- */
  function drop(slot) {
    const kind = slot.getAttribute('data-slot');
    // 19-48: the account beside a cover that could not be drawn is drawn stacked
    const row = slot.closest('.ip-vacct--beside');
    if (row) row.classList.replace('ip-vacct--beside', 'ip-vacct--nopic');
    if (kind === 'home-cover') {
      const home = document.querySelector('.ip-home');
      if (home) home.classList.add('ip-nocover');
      const main = slot.closest('main');
      slot.remove();
      if (main && !main.querySelector('[data-slot="home-cover"]')) main.classList.remove('pt-main-banner');
      return;
    }
    // plan 19-47: a post's own picture that is missing or fails is taken away; the post draws as one without a picture
    if (kind === 'update') {
      slot.remove();
      return;
    }
    const holder = slot.closest('.ip-inv, .ip-vit, .ip-post, tr');
    if (holder) holder.classList.add('ip-nopic');
    slot.remove();
  }
  function after(root) {
    root = root || (typeof document !== 'undefined' ? document.querySelector('main') : null);
    if (!root) return Promise.resolve();
    const hyd = NS.pictures && NS.pictures.hydrate ? NS.pictures.hydrate(root) : Promise.resolve();
    return Promise.resolve(hyd).then(() =>
      Promise.all(
        Array.from(root.querySelectorAll('[data-slot]')).map((slot) => {
          const im = slot.tagName === 'IMG' ? slot : slot.querySelector('img');
          if (!im || !im.getAttribute('src')) return drop(slot);
          if (im.complete) return im.naturalWidth > 0 ? null : drop(slot);
          return new Promise((res) => {
            im.addEventListener('load', () => res(), { once: true });
            im.addEventListener('error', () => {
              drop(slot);
              res();
            }, { once: true });
          });
        })
      ).then(() => undefined)
    );
  }

  NS.layout = Object.assign(NS.layout || {}, { register, impl, current, model: modelFor, parts: P, renderHome, renderPage, after, blockSlots, variantsOf });
})(window.CVPortal);
