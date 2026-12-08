/*
 * Gallery (gallery): the investor layout's Home, drawn from mockup o.html (plan 19-39).
 * L6 contract (19-26-PLAN.md Layout rules; 19-29 interfaces): NS.layout.register('gallery', { home(m, P) -> HTML }).
 * home composes only NS.layout.parts (P) output, the model m's fields and §14 strings; it never reads the app state, the
 * firm or the workspace, never touches the page, its markup or the network, never runs code from text or timers, and
 * formats no figure (every figure comes from m).
 *
 * The mockup's order: the account title on the left and the total on the right; today's Portfolio heading and its ladder
 * (kept: their words, link and figures are today's); the four figures under a rule; the
 * investments as a row of large cards scrolled sideways (a focusable region, §14 "Investments, scroll sideways"), each card
 * its photo, the counter (§14 "{i} of {n}", two digits), the name, the kind, its figures and the time to exit; then the
 * notices, the updates and the open offerings; then Recent documents beside the firm. A new subscriber: the heading, the
 * new subscriber's pieces, the open offerings and the firm.
 */
(function (NS) {
  'use strict';
  if (!NS || !NS.layout || !NS.layout.register) return;

  const TRACK = 'Investments, scroll sideways';
  const two = (n) => String(n).padStart(2, '0');

  /**
   * The total part with its sentence set for the mockup's large total: the label on its own line, the total in the display
   * face, then the rest of today's sentence (the multiple and its words) as the note under it. Every character of the
   * sentence is kept, in its order.
   */
  function total(m, P) {
    const s = P.total(m);
    if (!m.total || !s) return s;
    const open = '<p class="pf-foot">';
    const at = s.indexOf(open);
    const first = s.indexOf('<strong>', at);
    const shut = s.indexOf('</strong>', first);
    const end = s.lastIndexOf('</p>');
    if (at < 0 || first < 0 || shut < 0 || end < shut) return s;
    const label = s.slice(at + open.length, first).trim();
    const figure = s.slice(first + 8, shut);
    let rest = s.slice(shut + 9, end);
    const comma = /^,/.test(rest) ? ',' : '';
    if (comma) rest = rest.slice(1);
    return `${s.slice(0, at)}<p class="pf-foot g-total-p">${label ? `<span class="g-total-label">${label}</span> ` : ''}<strong class="g-total">${figure}</strong>${comma ? `<span class="g-comma">${comma}</span>` : ''}${rest.trim() ? ` <span class="g-total-note">${rest.trim()}</span>` : ''}</p>${s.slice(end + 4)}`;
  }

  /** One investment as a card: its photo, the counter "{i} of {n}", the name, the kind, its figures and the time to exit. */
  function card(m, i, P) {
    const n = m.investments.length;
    // the cards beyond the first sit off to the right inside the track, where a lazy picture would wait for a sideways
    // scroll: each card's photo is fetched with the page
    return P.investment(m, i, { pic: true, n: true, figs: ['value', 'invested', 'distributions'] }).replace(' loading="lazy"', ' loading="eager"').replace(
      /<span class="ip-inv-n" aria-hidden="true">\d+<\/span>/,
      `<span class="ip-inv-n">${two(i.n)} of ${two(n)}</span>`
    );
  }

  function gallery(m, P) {
    if (!m.investments.length) return '';
    const cards = m.investments.map((i) => `<li>${card(m, i, P)}</li>`).join('');
    return `<section class="g-gallery" data-area="investments"><div class="sec-head"><h2>Investments</h2><a class="sec-link" href="#investments">All investments</a></div><div class="g-track" role="region" tabindex="0" aria-label="${TRACK}"><ol class="g-cards">${cards}</ol></div></section>`;
  }

  function home(m, P) {
    if (m.empty) {
      return `<div class="g-top">${P.heading(m)}</div>${P.notices(m)}${P.newSubscriber(m)}<div class="g-pair g-pair-one">${P.firm(m)}</div>`;
    }
    return `<div class="g-top">${P.heading(m)}${total(m, P)}</div>${m._src && m._src.portfolioHead ? `<div class="g-figs-head">${m._src.portfolioHead}</div>` : ''}${P.ladder(m)}${P.figures(m)}${gallery(m, P)}${P.notices(m)}${P.updates(m)}${P.offerings(m)}<div class="g-pair">${P.docs(m)}${P.firm(m)}</div>`;
  }

  NS.layout.register('gallery', { home });
})(window.CVPortal);
