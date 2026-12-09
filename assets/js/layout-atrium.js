/*
 * Atrium (atrium): the investor layout's Home, drawn from mockup n.html (plan 19-38; slot from 19-29).
 * L6 contract (19-26-PLAN.md Layout rules; 19-29 interfaces): NS.layout.register('atrium', { home(m, P) -> HTML }).
 * home composes only NS.layout.parts (P) output, the model m's fields and §14 strings; it never reads the app state, the
 * firm or the workspace, never touches the page, its markup or the network, never runs code from text or timers, and
 * formats no figure (every figure comes from m).
 *
 * The arrangement (centred and symmetrical, every photograph inside an arch):
 *   the hero: the cover (P.cover) in a large arch beside the centred account title (P.heading) and the total (m.total's
 *   label and value, then P.total's sentence); the portfolio: today's Portfolio head, the four figures (P.figures) between
 *   rules and today's ladder (P.ladder); the notices (P.notices); the investments: today's Investments head (read from
 *   m._table, portal.js's own markup) and one P.investment each, its photo in an arch, its value first; the latest updates
 *   (P.updates) and open offerings (P.offerings) centred; Recent documents (P.docs) beside the firm (P.firm).
 *   A new subscriber (m.empty): the heading, the new subscriber's pieces (P.newSubscriber) and the firm.
 * Every part keeps its own `section[data-part][data-area]`; the wrappers here carry no data-area except the portfolio and
 * investments groups, which hold only sections of their own area (so the sponsor's blocks land after them, ruling B3).
 */
(function (NS) {
  'use strict';
  if (!NS || !NS.layout || !NS.layout.register) return;

  /** The first `<div class="sec-head">...</div>` of a piece of portal.js markup ('' when it has none). */
  function headOf(html) {
    const s = String(html || '');
    const at = s.indexOf('<div class="sec-head">');
    if (at < 0) return '';
    const end = s.indexOf('</div>', at);
    return end < 0 ? '' : s.slice(at, end + 6);
  }

  /** The total: m.total's label and value set large above P.total's sentence (no figure formatted here). */
  function total(m, P) {
    const sec = P.total(m);
    if (!sec || !m.total) return sec;
    const lead = `<p class="ip-at-total-label">${m.total.label}</p><p class="ip-at-total"><span class="ip-num">${m.total.value}</span></p>`;
    const at = sec.indexOf('<p class="pf-foot">');
    return at < 0 ? sec : sec.slice(0, at) + lead + sec.slice(at);
  }

  function home(m, P) {
    const cover = P.cover(m);
    const hero = `<div class="ip-at-hero${cover ? '' : ' ip-at-hero-text-only'}">${cover}<div class="ip-at-hero-text">${P.heading(m)}${m.empty ? '' : total(m, P)}</div></div>`;
    if (m.empty) return `${hero}${P.notices(m)}${P.newSubscriber(m)}<div class="ip-at-pair ip-at-pair-one">${P.firm(m)}</div>`;
    const figs = P.figures(m);
    const ladder = P.ladder(m);
    const portfolio = figs || ladder ? `<section class="ip-at-port" aria-label="Portfolio" data-area="portfolio">${m._src && m._src.portfolioHead ? m._src.portfolioHead : ''}${figs}${ladder}</section>` : '';
    const invs = m.investments.map((i) => P.investment(m, i, { pic: true, figs: ['value', 'invested', 'distributions'] })).join('');
    const investments = invs ? `<section class="ip-at-invs" aria-label="Your investments" data-area="investments">${headOf(m._table)}${invs}</section>` : '';
    return `${hero}${portfolio}${P.notices(m)}${investments}${P.updates(m)}${P.offerings(m)}<div class="ip-at-pair">${P.docs(m)}${P.firm(m)}</div>`;
  }

  NS.layout.register('atrium', { home });
})(window.CVPortal);
