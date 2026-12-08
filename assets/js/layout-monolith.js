/*
 * Monolith (monolith): the investor layout's Home, drawn from mockup m.html (plan 19-37; slot from 19-29).
 * L6 contract (19-26-PLAN.md Layout rules; 19-29 interfaces): NS.layout.register('monolith', { home(m, P) -> HTML }).
 * home composes only NS.layout.parts (P) output, the model m's fields and today's portal words; it never reads the app
 * state, the firm or the workspace, never touches the page, its markup or the network, never runs code from text or
 * timers, and formats no figure (every figure comes from m).
 *
 * The mockup's order: the account title, the total as one enormous number, the four figures under a rule, the notices,
 * the investments as huge lines of type (name and value, one quiet line under each: kind, invested, distributions, time to
 * exit), Latest updates, the pair of Recent documents and the cover (7fr / 5fr), Latest offerings, the firm (5fr / 7fr).
 * Every part keeps its section and data-area, so the sponsor's blocks land between them (ruling B3). The portfolio head
 * (Portfolio, View investments) and the ladder stay: today's figures and actions are kept on Home (19-26 L7, P19-LAYOUT).
 */
(function (NS) {
  'use strict';
  if (!NS || !NS.layout || typeof NS.layout.register !== 'function') return;

  // the value first in each investment's figures, so it sits beside the name on the first line
  const INV = { pic: false, figs: ['value', 'invested', 'distributions'] };

  // Monolith draws no investment photo (the mockup has none): each investment is in its no-photo arrangement (ip-nopic, L6)
  const nopic = (html) => String(html).replace('class="ip-inv"', 'class="ip-inv ip-nopic"');

  function total(m, P) {
    if (!m.total) return P.total(m);
    // the enormous number (a visual repeat of the sentence's figure, which says it in words under it)
    return `<section class="ip-total-sec" data-part="total" data-area="portfolio"><p class="ip-total ip-num" aria-hidden="true">${m.total.value}</p>${P.total(m)}</section>`;
  }

  function home(m, P) {
    if (m.empty) {
      const ns = m.newSubscriber;
      const offerings = ns && String(ns.open || '').trim() ? '' : P.offerings(m);
      return `<div class="ip-hero">${P.heading(m)}</div>${P.notices(m)}${P.newSubscriber(m)}${offerings}${P.firm(m)}`;
    }
    const figs = m.figures.length ? `<section class="ip-figs" data-area="portfolio" aria-label="Portfolio">${(m._src && m._src.portfolioHead) || ''}${P.figures(m)}${P.ladder(m)}</section>` : '';
    const invs = m.investments.length
      ? `<section class="ip-invs" data-area="investments" aria-label="Your investments"><div class="sec-head"><h2>Investments</h2><a class="sec-link" href="#investments">All investments</a></div><ol class="ip-invs-list">${m.investments.map((i) => `<li>${nopic(P.investment(m, i, INV))}</li>`).join('')}</ol></section>`
      : '';
    return `<div class="ip-hero">${P.heading(m)}${total(m, P)}</div>${figs}${P.notices(m)}${invs}${P.updates(m)}<div class="ip-pair">${P.docs(m)}${P.cover(m)}</div>${P.offerings(m)}${P.firm(m)}`;
  }

  NS.layout.register('monolith', { home });
})(window.CVPortal);
