// Direction A, more pages: Home built a second way from the same blocks; Documents in the standard theme and
// customised (top navigation, compact density, a banner picture and a text block, the list grouped by year);
// a custom page ("About us") built only from blocks and placed in the investor navigation.
const { icon, lockup, ph, FIRM, NAV, footer } = require('./common');
const A = require('./a');

const DOCS = [
  ['Nov 3, 2026', 'Q3 2026 Investor Update', 'The Residences at Cedar Row', 'Reports'],
  ['Nov 3, 2026', 'Q3 2026 Investor Update', 'Ashwell Ridge Medical Office DST', 'Reports'],
  ['Oct 15, 2026', 'Capital Account Statement, Q3 2026', 'All investments', 'Statements'],
  ['Aug 12, 2026', 'Q2 2026 Investor Update', 'The Residences at Cedar Row', 'Reports'],
  ['Aug 12, 2026', 'Q2 2026 Investor Update', 'Ashwell Ridge Medical Office DST', 'Reports'],
  ['Mar 12, 2026', '2025 Schedule K-1', 'The Residences at Cedar Row', 'Tax'],
  ['Mar 12, 2026', '2025 Grantor Trust Tax Letter', 'Ashwell Ridge Medical Office DST', 'Tax'],
  ['Mar 12, 2026', '2025 Schedule K-1', 'Larch Commons Apartments, LLC', 'Tax'],
  ['Aug 15, 2025', 'Final Distribution Notice', 'Larch Commons Apartments, LLC', 'Notices'],
  ['Mar 1, 2023', 'Subscription Agreement', 'Ashwell Ridge Medical Office DST', 'Legal'],
  ['Jun 15, 2022', 'Subscription Agreement', 'The Residences at Cedar Row', 'Legal'],
  ['May 1, 2019', 'Subscription Agreement', 'Larch Commons Apartments, LLC', 'Legal']
];
const FILTERS = `<div class="filters">
  <div class="field"><label for="f-inv">Investment</label><select id="f-inv"><option>All investments</option><option>The Residences at Cedar Row</option><option>Ashwell Ridge Medical Office DST</option><option>Larch Commons Apartments, LLC</option></select></div>
  <div class="field"><label for="f-type">Type</label><select id="f-type"><option>All types</option><option>Reports</option><option>Statements</option><option>Tax</option><option>Notices</option><option>Legal</option></select></div>
  <p class="count" role="status">12 of 12 documents</p>
</div>`;

const FORM_CSS = `
.field { display: grid; gap: var(--space-1); }
.field label { font-weight: 600; font-size: var(--text-s); color: var(--color-ink-2); }
.field select { min-height: 44px; padding: var(--space-2) var(--space-8) var(--space-2) var(--space-3); border: 1px solid var(--color-edge); border-radius: var(--radius-control); background: var(--color-paper); color: var(--color-ink); font: inherit; font-size: var(--text-m); cursor: pointer; transition: border-color var(--dur-micro) var(--ease-out); }
.field select:hover { border-color: var(--color-ink-2); }
.field select:focus-visible { outline: 2px solid var(--color-focus); outline-offset: -2px; }
.field select:disabled { opacity: 0.55; cursor: not-allowed; }
.filters { display: flex; flex-wrap: wrap; align-items: flex-end; gap: var(--space-4) var(--space-6); }
.filters .count { margin-left: auto; padding-bottom: var(--space-2); color: var(--color-muted); font-size: var(--text-s); }
.vbtn { display: inline-flex; align-items: center; justify-content: center; min-height: 44px; min-width: 44px; padding: var(--space-1) var(--space-3); color: var(--color-brand); font-weight: 600; }
@media (max-width: 56.25rem) {
  .filters { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
  .filters .count { grid-column: 1 / -1; margin-left: 0; padding: 0; }
  .field select { width: 100%; }
}`;

const DOC_CSS = `
.pagehead h1 { font-size: var(--text-xl); }
.pagehead p { margin-top: var(--space-2); color: var(--color-ink-2); max-width: 65ch; }
.docs { width: 100%; border-collapse: collapse; }
.docs th, .docs td { padding: var(--space-3) var(--space-4) var(--space-3) 0; border-bottom: 1px solid var(--color-rule); text-align: left; vertical-align: middle; }
.docs thead th { font-size: var(--text-s); font-weight: 600; color: var(--color-ink-2); border-bottom: 1px solid var(--color-ink); }
.docs td.d { white-space: nowrap; font-variant-numeric: tabular-nums lining-nums; color: var(--color-ink-2); }
.docs th.n { font-weight: 500; font-family: var(--font-display); font-size: 1.0625rem; }
.docs td.o, .docs th.o { text-align: right; padding-right: 0; }
.docs td.t { color: var(--color-ink-2); }
@media (max-width: 56.25rem) {
  .pagehead h1 { font-size: var(--text-xl-phone); }
  .docs thead { display: none; }
  .docs, .docs tbody { display: block; }
  .docs tr { display: grid; grid-template-columns: minmax(0, 1fr) auto; column-gap: var(--space-3); padding: var(--space-3) 0; border-bottom: 1px solid var(--color-rule); }
  .docs th, .docs td { padding: 0; border: 0; }
  .docs th.n { grid-column: 1; grid-row: 1; }
  .docs td.iv { grid-column: 1; grid-row: 2; font-size: var(--text-s); color: var(--color-ink-2); }
  .docs td.d { grid-column: 1; grid-row: 3; font-size: var(--text-s); }
  .docs td.t { grid-column: 1; grid-row: 3; justify-self: end; font-size: var(--text-s); }
  .docs td.o { grid-column: 2; grid-row: 1 / 4; align-self: center; }
}`;

function documents() {
  const inner = `<div class="wrap">
  <div class="pagehead pad"><h1>Documents</h1><p>Reports, tax documents, statements and agreements for your account</p></div>
  <section class="pad" aria-label="Your documents">
    ${FILTERS}
    <table class="docs" style="margin-top:var(--space-6)"><thead><tr><th scope="col">Date</th><th scope="col">Document</th><th scope="col">Investment</th><th scope="col">Type</th><th scope="col" class="o">Open</th></tr></thead><tbody>
      ${DOCS.map(([d, n, i, t]) => `<tr><td class="d">${d}</td><th scope="row" class="n">${n}</th><td class="iv">${i}</td><td class="t">${t}</td><td class="o"><a class="vbtn" href="#documents" aria-label="View ${n}, ${i}">View</a></td></tr>`).join('')}
    </tbody></table>
  </section>
  <div class="pad">${footer('foot')}</div>
</div>`;
  return A.page('Direction A, the Prospectus: Documents, standard theme', 'Phase 19 mockup, direction A: the investor Documents page in the standard theme, sample data only.', A.SHELL + A.HOME_CSS + FORM_CSS + DOC_CSS, A.shell('documents', inner));
}

// Documents, customised: header "Top bar with navigation", phone navigation "Menu button", density "Compact",
// corners "Square"; blocks: a banner picture (16:5) and a text section above the fixed documents area, whose
// layout variant is "Grouped by year". Every document, filter and action is the same as in the standard theme.
const TOP_CSS = `
:root { --radius-control: 0; --radius-photo: 0; }
.top { position: sticky; top: 0; z-index: var(--z-sticky-nav); background: var(--color-paper); border-bottom: 1px solid var(--color-rule); }
.top-in { max-width: 1200px; margin-inline: auto; display: flex; align-items: center; gap: var(--space-6); min-height: 64px; padding: 0 var(--space-8); }
.top-in .lockup { margin-right: auto; }
.top .wm b { font-size: 1.25rem; }
.top .mark { width: 32px; height: 32px; }
.topnav { display: flex; gap: var(--space-1); }
.topnav a { display: inline-flex; align-items: center; min-height: 44px; padding: 0 var(--space-2); color: var(--color-ink-2); text-decoration: none; font-size: var(--text-s); transition: color var(--dur-micro) var(--ease-out); }
.topnav a:hover { color: var(--color-ink); }
.topnav a:active { color: var(--color-ink-2); }
.topnav a[aria-current="page"] { color: var(--color-ink); font-weight: 600; box-shadow: inset 0 -2px 0 var(--color-brand); }
.ask { display: grid; place-items: center; width: 44px; height: 44px; border: 1px solid var(--color-rule); background: none; color: var(--color-ink-2); cursor: pointer; transition: color var(--dur-micro) var(--ease-out); }
.ask:hover { color: var(--color-ink); }
.ask:active { background: var(--color-paper-2); }
.menu-b { display: none; }
.who-s { font-size: var(--text-s); color: var(--color-ink-2); white-space: nowrap; }
.who-s a { display: inline-flex; align-items: center; min-height: 44px; margin-left: var(--space-3); }
.page { max-width: 1200px; margin-inline: auto; padding: 0 var(--space-8) var(--space-16); display: grid; gap: var(--space-8); }
.banner { aspect-ratio: 16 / 5; }
.intro { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: var(--space-8); align-items: start; padding-bottom: var(--space-6); border-bottom: 1px solid var(--color-ink); }
.intro h1 { font-size: var(--text-xl); }
.intro .lead { margin-top: var(--space-2); color: var(--color-ink-2); }
.intro .fill { margin-top: var(--space-2); }
.yr { display: grid; grid-template-columns: 120px minmax(0, 1fr); gap: var(--space-6); padding-top: var(--space-3); border-top: 1px solid var(--color-rule); }
.yr h2 { font-size: var(--text-l); font-variant-numeric: tabular-nums lining-nums; }
.rows li { display: grid; grid-template-columns: 112px minmax(0, 1fr) minmax(0, 0.8fr) 96px auto; gap: var(--space-4); align-items: center; min-height: 44px; border-bottom: 1px dotted var(--color-rule); font-size: var(--text-s); }
.rows li:last-child { border-bottom: 0; }
.rows .d { color: var(--color-ink-2); font-variant-numeric: tabular-nums lining-nums; white-space: nowrap; }
.rows .n { font-size: var(--text-m); font-weight: 600; }
.rows .iv, .rows .t { color: var(--color-ink-2); }
.foot-in { max-width: 1200px; margin-inline: auto; padding: 0 var(--space-8); }
@media (max-width: 56.25rem) {
  .top-in { padding: 0 var(--space-4); gap: var(--space-2); }
  .topnav, .who-s { display: none; }
  .top .wm span { display: none; }
  .menu-b { display: inline-flex; align-items: center; gap: var(--space-2); min-height: 44px; padding: 0 var(--space-3); border: 1px solid var(--color-rule); background: none; color: var(--color-ink); font-weight: 600; cursor: pointer; transition: background-color var(--dur-micro) var(--ease-out); }
  .menu-b:hover { background: var(--color-paper-2); }
  .menu-b:active { background: var(--color-paper-3); }
  .page { padding: 0 0 var(--space-12); gap: var(--space-6); }
  .banner { aspect-ratio: 16 / 7; }
  .intro { grid-template-columns: minmax(0, 1fr); gap: var(--space-3); padding-inline: var(--space-4); }
  .intro h1 { font-size: var(--text-xl-phone); }
  .page > .filters, .page > .yrs { padding-inline: var(--space-4); }
  .yr { grid-template-columns: minmax(0, 1fr); gap: var(--space-2); }
  .rows li { grid-template-columns: minmax(0, 1fr) auto; column-gap: var(--space-3); row-gap: 0; padding: var(--space-2) 0; }
  .rows .n { grid-column: 1; }
  .rows .iv { grid-column: 1; }
  .rows .d { grid-column: 1; grid-row: 3; }
  .rows .t { grid-column: 1; grid-row: 3; justify-self: end; }
  .rows .vbtn { grid-column: 2; grid-row: 1 / 4; }
  .foot-in { padding: 0 var(--space-4); }
}`;

function documentsAlt() {
  const years = [...new Set(DOCS.map((d) => d[0].slice(-4)))];
  const body = `<header class="top"><div class="top-in">
    ${lockup()}
    <nav class="topnav" aria-label="Investor Portal">${NAV.map(([k, l]) => `<a href="#${k}"${k === 'documents' ? ' aria-current="page"' : ''}>${l}</a>`).join('')}</nav>
    <button class="ask" type="button" aria-label="Ask me anything" aria-haspopup="dialog">${icon('search')}</button>
    <span class="who-s">Jordan Davis<a href="#sign-in">Sign out</a></span>
    <button class="menu-b" type="button" aria-expanded="false">${icon('menu')}Menu</button>
  </div></header>
  <main class="page" id="main">
    ${ph('Sponsor photo 16:5', 'Documents page banner, cropped around its focal point', { cls: 'banner', slot: 'documents-banner' })}
    <div class="intro"><div><h1>Documents</h1><p class="lead">Reports, tax documents, statements and agreements for your account</p></div><p class="fill">Text section, in the sponsor’s words (optional), for example when tax documents are posted each year</p></div>
    ${FILTERS}
    <div class="yrs" style="display:grid;gap:var(--space-6)">${years.map((y) => `<section class="yr" aria-labelledby="y${y}"><h2 id="y${y}">${y}</h2><ul class="rows">${DOCS.filter((d) => d[0].endsWith(y)).map(([d, n, i, t]) => `<li><span class="d">${d}</span><span class="n">${n}</span><span class="iv">${i}</span><span class="t">${t}</span><a class="vbtn" href="#documents" aria-label="View ${n}, ${i}">View</a></li>`).join('')}</ul></section>`).join('')}</div>
  </main>
  <div class="foot-in">${footer('foot')}</div>`;
  return A.page('Direction A, the Prospectus: Documents, customised', 'Phase 19 mockup, direction A: the same Documents page customised by the sponsor (top navigation, compact, square corners, a banner picture and a text block, grouped by year).', FORM_CSS + TOP_CSS + `
.foot { display: grid; gap: var(--space-3); padding-block: var(--space-8) var(--space-12); border-top: 1px solid var(--color-rule); font-size: var(--text-s); color: var(--color-ink-2); }
.foot-row { display: flex; flex-wrap: wrap; gap: var(--space-1) var(--space-6); }
.foot-disc { max-width: 72ch; }
.foot-legal { color: var(--color-muted); }
.foot a { display: inline-flex; align-items: center; min-height: 44px; }
.fill { justify-self: start; padding: var(--space-1) var(--space-2); border: 1px dashed var(--color-edge); color: var(--color-muted); font-size: var(--text-s); }`, body);
}

// Home, built a second way from the same blocks: the cover (hero) set beside the account heading instead of across
// the page, the welcome text set large, the key-facts strip full width on a tint, investments as cards, and the
// company overview as text beside its contact details.
const ALT_CSS = `
.top2 { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 6fr); gap: var(--space-12); align-items: end; }
.top2 .cover2 { aspect-ratio: 3 / 2; }
.top2 h1 { font-size: var(--text-xl); }
.welcome2 { font-family: var(--font-display); font-style: italic; font-size: var(--text-l); line-height: 1.3; color: var(--color-ink-2); max-width: 40ch; }
.welcome2 .fill { font-style: normal; font-family: var(--font-body); }
.facts { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--space-6); padding: var(--space-8) var(--space-12); background: var(--color-brand-tint); }
.facts div { display: flex; flex-direction: column; gap: var(--space-1); }
.facts dd { order: -1; font-family: var(--font-display); font-size: var(--text-xl); line-height: 1; font-variant-numeric: tabular-nums lining-nums; }
.facts dt { color: var(--color-ink-2); }
.cards { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-8); }
.cards li { display: grid; gap: var(--space-4); align-content: start; }
.cards .ph { aspect-ratio: 3 / 2; }
.cards h3 { font-size: var(--text-l); }
.cards h3 a { text-decoration: none; }
.cards h3 a:hover { text-decoration: underline; }
.ovw { display: grid; grid-template-columns: minmax(0, 7fr) minmax(0, 4fr); gap: var(--space-12); }
.ovw p { max-width: 60ch; color: var(--color-ink-2); }
@media (max-width: 56.25rem) {
  .top2 { grid-template-columns: minmax(0, 1fr); gap: var(--space-4); }
  .top2 .cover2 { order: -1; border-radius: 0; aspect-ratio: 4 / 3; }
  .top2 h1 { font-size: var(--text-xl-phone); }
  .welcome2 { font-size: 1.25rem; }
  .facts { grid-template-columns: minmax(0, 1fr); gap: var(--space-4); padding: var(--space-6) var(--space-4); }
  .facts dd { font-size: var(--text-xl-phone); }
  .cards { grid-template-columns: minmax(0, 1fr); gap: var(--space-8); }
  .ovw { grid-template-columns: minmax(0, 1fr); gap: var(--space-4); }
}`;

const INV2 = [
  ['cover-cedar-row', 'The Residences at Cedar Row', 'Real estate syndication', '#investment-ar-cedar-row', ['$100,000', '$25,500.00', '$107,403.67'], 90, 83, 'Exit window opens in 6 months'],
  ['cover-mob-dst', 'Ashwell Ridge Medical Office DST', 'Delaware Statutory Trust', '#investment-ar-mob-dst', ['$250,000', '$48,125.00', '$251,091.66'], 52, 70, 'Exit window opens in 3 years, 2 months']
];

function homeAlt() {
  const inner = `<div class="wrap">
  <div class="top2 pad">
    <div><p class="asof">As of December 7, 2026</p><h1>Davis Family Trust</h1><ul class="meta"><li>Account ARR-1001</li><li>Trust</li></ul></div>
    ${ph('Sponsor photo 3:2', 'Home cover picture, the same picture and focal point as Home 1', { cls: 'cover2', slot: 'home-cover' })}
  </div>
  <p class="welcome2 pad"><span class="fill">Welcome message, in the sponsor’s words (optional)</span></p>
  <div class="notice pad"><div><time datetime="2026-11-03">Nov 3, 2026</time><strong>New documents are available in your Investor Portal</strong></div><div class="acts"><button class="linkbtn" type="button">View documents</button><button class="linkbtn" type="button">Dismiss</button></div></div>
  <section class="pad" aria-labelledby="h-pf">
    <div class="sec-h"><h2 id="h-pf">Portfolio</h2><a href="#investments">View investments</a></div>
    <dl class="figs">
      <div><dt>Contributed</dt><dd class="fig">$425,000</dd><dd class="note">100% of commitment</dd></div>
      <div><dt>Commitment</dt><dd class="fig">$425,000</dd><dd class="note">2 active investments</dd></div>
      <div><dt>Distributed</dt><dd class="fig">$206,750</dd><dd class="note">$17,531.25 in 2026</dd></div>
      <div><dt>Current value</dt><dd class="fig">$358,495</dd><dd class="note">Unaudited, Nov 30, 2026</dd></div>
    </dl>
    <p class="total">Total value <strong class="num">$565,245</strong>, <strong class="num">1.33x</strong> the amount contributed.</p>
  </section>
  <section class="pad" aria-labelledby="h-inv">
    <div class="sec-h"><h2 id="h-inv">Investments</h2><a href="#investments">All investments</a></div>
    <ul class="cards">${INV2.map(([slot, n, k, href, v, w, m, e]) => `<li>${ph('Sponsor photo 3:2', 'Offering cover picture', { slot })}
      <div><h3><a href="${href}">${n}</a></h3><p class="muted small">${k}</p></div>
      <dl class="trio"><div><dt>Invested</dt><dd>${v[0]}</dd></div><div><dt>Distributions</dt><dd>${v[1]}</dd></div><div><dt>Value</dt><dd>${v[2]}</dd></div></dl>
      <div class="exit"><span class="lab">Time to exit</span><div class="hold" role="img" aria-label="Holding period ${w}% elapsed"><i style="width:${w}%"></i><b style="left:${m}%"></b></div><span>${e}</span></div></li>`).join('')}</ul>
  </section>
  <dl class="facts" aria-label="Ashwell Ridge in figures">${FIRM.metrics.map(([v, l]) => `<div><dt>${l}</dt><dd>${v}</dd></div>`).join('')}</dl>
  <section class="pad" aria-labelledby="h-ov">
    <div class="sec-h"><h2 id="h-ov">Company overview</h2></div>
    <div class="ovw"><div><p>${FIRM.about}</p><a class="more" href="#about">About Ashwell Ridge${icon('chev')}</a></div>
      <div class="contact"><b>${FIRM.support[0]}</b><span>${FIRM.support[1]}</span><a href="#">${FIRM.support[2]}</a><span>${FIRM.support[3]}</span></div></div>
  </section>
  <div class="two-col pad">
    <section aria-labelledby="h-up">
      <div class="sec-h"><h2 id="h-up">Latest updates</h2><a href="#updates">All updates</a></div>
      <ul class="list">
        <li><a class="t" href="#updates">New documents are available in your Investor Portal</a><ul class="meta"><li>Nov 3, 2026</li><li>Documents</li></ul></li>
        <li><a class="t" href="#updates">The Residences at Cedar Row</a><ul class="meta"><li>Investment update</li></ul></li>
        <li><a class="t" href="#updates">Ashwell Ridge Medical Office DST</a><ul class="meta"><li>Investment update</li></ul></li>
      </ul>
    </section>
    <section aria-labelledby="h-docs">
      <div class="sec-h"><h2 id="h-docs">Recent documents</h2><a href="#documents">All documents</a></div>
      <ul class="list">
        <li><a class="t" href="#documents">Q3 2026 Investor Update</a><ul class="meta"><li>Nov 3, 2026</li><li>Reports</li></ul></li>
        <li><a class="t" href="#documents">Capital Account Statement, Q3 2026</a><ul class="meta"><li>Oct 15, 2026</li><li>Statements</li></ul></li>
      </ul>
    </section>
  </div>
  <div class="pad">${footer('foot')}</div>
</div>`;
  return A.page('Direction A, the Prospectus: investor Home, built a second way', 'Phase 19 mockup, direction A: the same investor Home blocks arranged a second way by the sponsor, sample data only.', A.SHELL + A.HOME_CSS + ALT_CSS, A.shell('overview', inner));
}

// A custom page, "About us", built only from blocks and added to the investor navigation by the sponsor.
const ABOUT_CSS = `
.ab-hero { display: grid; gap: var(--space-6); }
.ab-hero .ph { aspect-ratio: 21 / 9; }
.ab-hero h1 { font-size: var(--text-xl); }
.ab-text { display: grid; grid-template-columns: minmax(0, 4fr) minmax(0, 7fr); gap: var(--space-12); }
.ab-text h2 { font-size: var(--text-s); align-self: start; }
.ab-text p { font-family: var(--font-display); font-size: 1.25rem; line-height: 1.45; max-width: 60ch; }
.pt { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: var(--space-12); align-items: center; }
.pt .ph { aspect-ratio: 4 / 3; }
.pt h2 { font-size: var(--text-l); margin-bottom: var(--space-3); }
.facts { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--space-6); padding-block: var(--space-6); border-block: 1px solid var(--color-ink); }
.facts div { display: flex; flex-direction: column; gap: var(--space-1); }
.facts dd { order: -1; font-family: var(--font-display); font-size: var(--text-xl); line-height: 1; font-variant-numeric: tabular-nums lining-nums; }
.facts dt { color: var(--color-ink-2); }
.teamg { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--space-8) var(--space-6); }
.teamg li { display: grid; gap: var(--space-2); align-content: start; }
.teamg .ph { aspect-ratio: 4 / 5; }
.mason { columns: 3; column-gap: var(--space-3); }
.mason .ph { break-inside: avoid; margin-bottom: var(--space-3); }
.quote { margin: 0; padding-left: var(--space-8); border-left: 2px solid var(--color-brand); }
.quote p { font-family: var(--font-display); font-style: italic; font-size: var(--text-l); line-height: 1.35; max-width: 40ch; }
.quote .fill { font-style: normal; font-family: var(--font-body); }
.quote footer { margin-top: var(--space-3); font-size: var(--text-s); color: var(--color-ink-2); }
.logos { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: var(--space-6); }
.logos .ph { aspect-ratio: 3 / 1; padding: var(--space-2); }
.cta { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: var(--space-4); padding: var(--space-8) 0; border-top: 1px solid var(--color-ink); }
.cta p { font-family: var(--font-display); font-size: var(--text-l); }
@media (max-width: 56.25rem) {
  .ab-hero .ph { aspect-ratio: 4 / 3; border-radius: 0; }
  .ab-hero h1 { font-size: var(--text-xl-phone); }
  .ab-text, .pt { grid-template-columns: minmax(0, 1fr); gap: var(--space-4); }
  .ab-text h2 { font-size: var(--text-s); align-self: start; }
.ab-text p { font-size: 1.125rem; }
  .facts { grid-template-columns: minmax(0, 1fr); gap: var(--space-4); }
  .facts dd { font-size: var(--text-xl-phone); }
  .teamg { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-6) var(--space-4); }
  .mason { columns: 2; }
  .logos { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-4); }
  .quote { padding-left: var(--space-4); }
  .cta .btn { width: 100%; }
}`;

function about() {
  const nav = NAV.concat([['about', 'About us']]);
  const masonry = [['4:5', 'aspect-ratio:4/5'], ['3:2', 'aspect-ratio:3/2'], ['1:1', 'aspect-ratio:1'], ['3:2', 'aspect-ratio:3/2'], ['4:5', 'aspect-ratio:4/5'], ['3:2', 'aspect-ratio:3/2']];
  const inner = `<div class="wrap">
  <section class="ab-hero" aria-labelledby="h-ab" data-block="hero">
    ${ph('Sponsor photo 21:9', 'Hero picture, cropped around its focal point', { slot: 'about-hero' })}
    <h1 id="h-ab" class="pad">About us</h1>
  </section>
  <div class="ab-text pad" data-block="text"><h2 class="fill">Heading, in the sponsor’s words (optional)</h2><p>${FIRM.about}</p></div>
  <dl class="facts pad" data-block="key-facts" aria-label="Ashwell Ridge in figures">${FIRM.metrics.map(([v, l]) => `<div><dt>${l}</dt><dd>${v}</dd></div>`).join('')}</dl>
  <section class="pt pad" data-block="picture-text" aria-labelledby="h-pt">
    ${ph('Sponsor photo 4:3', 'Picture beside text, picture on the left')}
    <div><h2 id="h-pt"><span class="fill">Heading, in the sponsor’s words</span></h2><p class="fill">Text, in the sponsor’s words, up to 1,200 characters</p></div>
  </section>
  <section class="pad" data-block="team" aria-labelledby="h-tm">
    <div class="sec-h"><h2 id="h-tm">Team</h2></div>
    <ul class="teamg">${[1, 2, 3, 4, 5, 6].map((n) => `<li>${ph('Portrait 4:5', 'Team photo ' + n)}<span class="fill">Name and title, as the sponsor enters them</span></li>`).join('')}</ul>
  </section>
  <section class="pad" data-block="gallery" aria-labelledby="h-gl">
    <div class="sec-h"><h2 id="h-gl" class="fill">Heading, in the sponsor’s words</h2></div>
    <div class="mason">${masonry.map(([r, s], i) => ph('Sponsor photo ' + r, 'Gallery picture ' + (i + 1), { style: s })).join('')}</div>
  </section>
  <figure class="quote pad" data-block="quote"><p><span class="fill">Quote, in the sponsor’s words</span></p><footer><span class="fill">Who said it, as the sponsor enters it</span></footer></figure>
  <section class="pad" data-block="logo-strip" aria-label="Logo strip"><ul class="logos">${[1, 2, 3, 4].map((n) => `<li>${ph('Logo ' + n, 'Uploaded by the sponsor')}</li>`).join('')}</ul></section>
  <div class="cta pad" data-block="call-to-action"><p><span class="fill">Line of text, in the sponsor’s words</span></p><a class="btn btn-primary" href="#investments">View investments</a></div>
  <div class="pad">${footer('foot')}</div>
</div>`;
  return A.page('Direction A, the Prospectus: About us, a custom page', 'Phase 19 mockup, direction A: a custom page built from blocks (hero, text, key facts, picture and text, team, gallery, quote, logo strip, call to action) and added to the investor navigation.', A.SHELL + A.HOME_CSS + ABOUT_CSS, A.shell('about', inner, nav));
}

module.exports = { 'x_home-alt': homeAlt, x_documents: documents, 'x_documents-alt': documentsAlt, x_about: about };
