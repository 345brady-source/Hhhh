/*
 * Split Screen (split): the investor layout's Home, drawn from mockup l.html (plan 19-36; the slot from 19-29).
 * L6 contract (19-26-PLAN.md Layout rules; 19-29 interfaces): NS.layout.register('split', { home(m, P) -> HTML }).
 * home composes only NS.layout.parts (P) output, the model m's fields and today's portal words; it never reads the app state,
 * the firm or the workspace, never touches the page, its markup or the network, never runs code from text or timers, and
 * formats no figure (every figure comes from m).
 *
 * The arrangement (assets/css/layout-split.css draws it): the cover first (on a desktop the stylesheet holds it still in the
 * left 5/12 of the window while the rest scrolls beside it; on a phone it is a band under the mast), then the account (its
 * heading and the total set large), Portfolio (the four figures two by two and today's ladder), the notices, the
 * investments as a list (name, kind, Invested / Distributions / Value in three columns, Time to exit), Latest updates,
 * Recent documents, Latest offerings and the firm. Without a cover the same sections stand in one centred column.
 * Every part keeps its own section and data-area, so the sponsor's published blocks land between them (rulings B3, B4).
 * Today's words kept on Home (SAME SCREENS P19-LAYOUT): the Portfolio heading and its View investments link (m._src, the
 * portal's own markup), the Investments heading and its All investments link (the words of today's table heading), and the
 * ladder (its figures are today's).
 */
(function (NS) {
  'use strict';
  // today's Home table heading (portal.js investmentsHTML): the words and the link, unchanged
  const INV_HEAD = '<div class="sec-head"><h2>Investments</h2><a class="sec-link" href="#investments">All investments</a></div>';

  /**
   * The total as the mockup sets it: its label, the figure alone and large, then the multiple's clause (the tail of today's
   * sentence, from its second figure on), drawn from the model's own fields and hidden from assistive technology; today's
   * sentence P.total kept whole beside it for screen readers (sr-only), so every word and figure stays as the portal says it.
   * When the sentence does not have its usual shape, P.total is drawn as it is.
   */
  function total(m, P) {
    const t = P.total(m);
    if (!m.total) return t;
    const tail = (/<\/strong>, (<strong>[\s\S]*?)<\/p>/.exec(t) || [])[1];
    if (!tail || t.indexOf('<p class="pf-foot">') < 0) return t;
    const shown = `<div class="ls-total" aria-hidden="true"><p class="ls-total-label">${m.total.label}</p><p class="ls-total-value ip-num">${m.total.value}</p><p class="ls-total-note">${tail}</p></div>`;
    return t.replace('<p class="pf-foot">', `${shown}<p class="pf-foot sr-only">`);
  }

  function home(m, P) {
    const cover = P.cover(m);
    if (m.empty) {
      return `${cover}${P.heading(m)}${P.notices(m)}${P.newSubscriber(m)}${P.firm(m)}`;
    }
    const head = (m._src && m._src.portfolioHead) || '';
    const portfolio = `<section class="ls-port" data-area="portfolio">${head}${P.figures(m)}${P.ladder(m)}</section>`;
    // Split Screen draws no investment photo: each investment is marked drawn without one (ip-nopic), as the parts mark it
    const invs = P.investments(m, { pic: false }).split('class="ip-inv"').join('class="ip-inv ip-nopic"');
    const investments = invs ? `<section class="ls-invs" data-area="investments">${INV_HEAD}${invs}</section>` : '';
    return `${cover}${P.heading(m)}${total(m, P)}${portfolio}${P.notices(m)}${investments}${P.updates(m)}${P.docs(m)}${P.offerings(m)}${P.firm(m)}`;
  }

  NS.layout.register('split', { home });
})(window.CVPortal);
