// Direction B, Home built a second way from the same blocks: the cover picture behind the band under a graphite tint
// (the contrast guard holds the tint), investments ahead of the portfolio, the welcome text as its own plate, the
// key-facts strip as a band row, and the company overview full width.
const { icon, mark, ph, FIRM } = require('./common');
const B = require('./b');

const ALT_CSS = `
.hero2 { position: relative; isolation: isolate; color: var(--color-on-band); background: var(--color-band); }
.hero2 > .ph { position: absolute; inset: 0; z-index: -2; border-radius: 0; background: var(--color-band-photo); color: var(--color-on-band-2); place-content: start end; justify-items: end; padding: var(--space-6) var(--space-8); text-align: right; }
.hero2 > .ph b { color: var(--color-on-band); }
.hero2::before { content: ""; position: absolute; inset: 0; z-index: -1; background: linear-gradient(90deg, var(--color-band) 0 44%, transparent 86%); }
.hero2-in { display: grid; gap: var(--space-2); min-height: 440px; align-content: end; padding-block: var(--space-16) var(--space-12); }
.hero2 h1 { font-size: var(--text-l); }
.hero2 .meta { color: var(--color-on-band-2); }
.hero2 .meta li + li { border-left-color: var(--color-band-rule); }
.tint-note { font-size: var(--text-xs); color: var(--color-on-band-2); }
.welcome-plate { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: var(--space-6); align-items: center; }
.welcome-plate .lead { font-family: var(--font-display); font-size: var(--text-l); line-height: 1.3; }
.welcome-plate .fill { font-family: var(--font-body); }
.welcome-plate .mark { width: 48px; height: 48px; }
.factsband { background: var(--color-band); color: var(--color-on-band); border-radius: var(--radius-panel); }
.factsband dl { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); }
.factsband div { display: flex; flex-direction: column; gap: var(--space-1); padding: var(--space-8); border-left: 1px solid var(--color-band-rule); }
.factsband div:first-child { border-left: 0; }
.factsband dd { order: -1; font-family: var(--font-display); font-size: 2.5rem; line-height: 1; font-variant-numeric: tabular-nums lining-nums; }
.factsband dt { color: var(--color-on-band-2); }
.ovfull { display: grid; grid-template-columns: minmax(0, 7fr) minmax(0, 4fr); gap: var(--space-12); }
.ovfull p { max-width: 62ch; color: var(--color-ink-2); }
@media (max-width: 56.25rem) {
  .hero2 > .ph { position: static; aspect-ratio: 4 / 3; place-content: center; justify-items: center; text-align: center; }
  .hero2::before { display: none; }
  .hero2-in { min-height: 0; padding-block: var(--space-6) var(--space-8); }
  .welcome-plate { grid-template-columns: minmax(0, 1fr); gap: var(--space-3); }
  .welcome-plate .lead { font-size: 1.25rem; }
  .factsband dl { grid-template-columns: minmax(0, 1fr); }
  .factsband div { padding: var(--space-4) var(--space-6); border-left: 0; border-top: 1px solid var(--color-band-rule); }
  .factsband div:first-child { border-top: 0; }
  .factsband dd { font-size: var(--text-xl-phone); }
  .ovfull { grid-template-columns: minmax(0, 1fr); gap: var(--space-4); }
}`;

function homeAlt() {
  const hero = `<section class="hero2" aria-labelledby="h-acct">
    ${ph('Sponsor photo 21:9', 'Home cover picture behind the band, under a tint the contrast guard sets', { slot: 'home-cover' })}
    <div class="container hero2-in">
      <h1 id="h-acct">Davis Family Trust</h1>
      <ul class="meta"><li>Account ARR-1001</li><li>Trust</li></ul>
      <p class="worth"><span class="lab">Total value</span><span class="big">$565,245</span><span class="rest"><b class="num">1.33x</b> the amount contributed.</span></p>
      <p class="asof">As of December 7, 2026</p>
    </div>
  </section>`;
  const inner = `<div class="container body">
  <div class="plate notice"><div><time datetime="2026-11-03">Nov 3, 2026</time><strong>New documents are available in your Investor Portal</strong></div><div class="acts"><button class="linkbtn" type="button">View documents</button><button class="linkbtn" type="button">Dismiss</button></div></div>
  <div class="plate welcome-plate">${mark()}<p class="lead"><span class="fill">Welcome message, in the sponsor’s words (optional)</span></p></div>
  <section aria-labelledby="h-inv">
    <div class="sec-h"><h2 id="h-inv">Investments</h2><a href="#investments">All investments</a></div>
    <ul class="holdings">
      <li class="plate holding">${ph('Sponsor photo 3:2', 'Offering cover picture', { slot: 'cover-cedar-row' })}
        <div class="holding-b"><div><h3><a href="#investment-ar-cedar-row">The Residences at Cedar Row</a></h3><p class="muted small">Real estate syndication</p></div>
          <dl class="trio"><div><dt>Invested</dt><dd>$100,000</dd></div><div><dt>Distributions</dt><dd>$25,500.00</dd></div><div><dt>Value</dt><dd>$107,403.67</dd></div></dl>
          <div class="exit"><span class="muted">Time to exit</span><div class="hold" role="img" aria-label="Holding period 90% elapsed"><i style="width:90%"></i><b style="left:83%"></b></div><span>Exit window opens in 6 months</span></div></div></li>
      <li class="plate holding">${ph('Sponsor photo 3:2', 'Offering cover picture', { slot: 'cover-mob-dst' })}
        <div class="holding-b"><div><h3><a href="#investment-ar-mob-dst">Ashwell Ridge Medical Office DST</a></h3><p class="muted small">Delaware Statutory Trust</p></div>
          <dl class="trio"><div><dt>Invested</dt><dd>$250,000</dd></div><div><dt>Distributions</dt><dd>$48,125.00</dd></div><div><dt>Value</dt><dd>$251,091.66</dd></div></dl>
          <div class="exit"><span class="muted">Time to exit</span><div class="hold" role="img" aria-label="Holding period 52% elapsed"><i style="width:52%"></i><b style="left:70%"></b></div><span>Exit window opens in 3 years, 2 months</span></div></div></li>
    </ul>
  </section>
  <section aria-labelledby="h-pf">
    <div class="sec-h"><h2 id="h-pf">Portfolio</h2><a href="#investments">View investments</a></div>
    <div class="plate">
      <dl class="figs">
        <div><dt>Contributed</dt><dd class="fig">$425,000</dd><dd class="note">100% of commitment</dd></div>
        <div><dt>Commitment</dt><dd class="fig">$425,000</dd><dd class="note">2 active investments</dd></div>
        <div><dt>Distributed</dt><dd class="fig">$206,750</dd><dd class="note">$17,531.25 in 2026</dd></div>
        <div><dt>Current value</dt><dd class="fig">$358,495</dd><dd class="note">Unaudited, Nov 30, 2026</dd></div>
      </dl>
    </div>
  </section>
  <div class="factsband"><dl aria-label="Ashwell Ridge in figures">${FIRM.metrics.map(([v, l]) => `<div><dt>${l}</dt><dd>${v}</dd></div>`).join('')}</dl></div>
  <section class="plate" aria-labelledby="h-ov">
    <div class="sec-h"><h2 id="h-ov">Company overview</h2></div>
    <div class="ovfull"><div><p>${FIRM.about}</p><a class="more" href="#about">About Ashwell Ridge${icon('chev')}</a></div>
      <div class="contact"><b>${FIRM.support[0]}</b><span>${FIRM.support[1]}</span><a href="#">${FIRM.support[2]}</a><span>${FIRM.support[3]}</span></div></div>
  </section>
  <div class="cols">
    <section class="plate" aria-labelledby="h-up">
      <div class="sec-h"><h2 id="h-up">Latest updates</h2><a href="#updates">All updates</a></div>
      <ul class="list">
        <li><a class="t" href="#updates">New documents are available in your Investor Portal</a><ul class="meta"><li>Nov 3, 2026</li><li>Documents</li></ul></li>
        <li><a class="t" href="#updates">The Residences at Cedar Row</a><ul class="meta"><li>Investment update</li></ul></li>
        <li><a class="t" href="#updates">Ashwell Ridge Medical Office DST</a><ul class="meta"><li>Investment update</li></ul></li>
      </ul>
    </section>
    <section class="plate" aria-labelledby="h-docs">
      <div class="sec-h"><h2 id="h-docs">Recent documents</h2><a href="#documents">All documents</a></div>
      <ul class="list">
        <li><a class="t" href="#documents">Q3 2026 Investor Update</a><ul class="meta"><li>Nov 3, 2026</li><li>Reports</li></ul></li>
        <li><a class="t" href="#documents">Capital Account Statement, Q3 2026</a><ul class="meta"><li>Oct 15, 2026</li><li>Statements</li></ul></li>
      </ul>
    </section>
  </div>
</div>`;
  return B.page('Direction B, the Private Bank: investor Home, built a second way', 'Phase 19 mockup, direction B: the same investor Home blocks arranged a second way by the sponsor, sample data only.', B.SHELL + B.HOME_CSS + ALT_CSS, B.shell('overview', hero, inner));
}

module.exports = { 'x_home-alt': homeAlt };
