/*
 * Bento (bento): the investor layout's Home, drawn from mockup j.html (plan 19-34; slot from 19-29).
 * L6 contract (19-26-PLAN.md Layout rules; 19-29 interfaces): NS.layout.register('bento', { home(m, P) -> HTML }).
 * home composes only NS.layout.parts (P) output, the model m's fields and §14 strings; it never reads the app state, the
 * firm or the workspace, never touches the page, its markup or the network, never runs code from text or timers, and
 * formats no figure (every figure comes from m).
 *
 * The board (one grid; on phones one column in this order): the cover, the total, the figures (with Portfolio's head and
 * the ladder, so every figure of today's Home stays), the notices, the investments (today's head over the tiles), Recent
 * documents, Latest updates, open offerings, the firm. Every part keeps its section and data-area, so the sponsor's blocks
 * land between the tiles.
 */
(function (NS) {
  'use strict';
  if (!NS || !NS.layout || !NS.layout.register) return;

  /** The head of today's investments table ("Investments", "All investments"), read from its own markup. */
  function invHead(m) {
    const src = String(m._table || '');
    const at = src.indexOf('<div class="sec-head">');
    if (at < 0) return '';
    const end = src.indexOf('</div>', at);
    return end < 0 ? '' : src.slice(at, end + 6);
  }

  /**
   * The total tile: the label and the total large, each on its own line as the default composition draws them (hidden from
   * screen readers, which read the sentence), then today's sentence as one paragraph whose first half ("Total value
   * $702,153, ") is kept for reading but hidden on screen, so the note under the figure reads "1.40x the amount
   * contributed." Every word and figure is today's.
   */
  function total(m, P) {
    const t = m.total;
    const plain = () => P.total(m).replace('<section ', '<section class="bt-tile bt-total" ');
    if (!t) return plain();
    const s = String(t.sentence || '');
    const a = s.indexOf('</strong>');
    const b = a < 0 ? -1 : s.indexOf('<strong>', a);
    if (a < 0 || b < 0) return plain();
    return `<section class="bt-tile bt-total" data-part="total" data-area="portfolio"><p class="bt-total-label" aria-hidden="true">${t.label}</p><p class="bt-total-value ip-num" aria-hidden="true">${t.value}</p><p class="bt-total-line"><span class="bt-vh">${s.slice(0, b)}</span><span class="bt-total-note">${s.slice(b)}</span></p></section>`;
  }

  NS.layout.register('bento', {
    home(m, P) {
      const firm = P.firm(m);
      if (m.empty) {
        return `${P.heading(m)}<div class="bt-grid bt-grid-new">${P.notices(m)}${P.newSubscriber(m)}${firm}</div>`;
      }
      const figs = `<section class="bt-tile bt-figs" data-area="portfolio">${m._src.portfolioHead}${P.figures(m)}${P.ladder(m)}</section>`;
      const invs = m.investments.length ? `<section class="bt-invs" data-area="investments">${invHead(m)}${P.investments(m, { pic: true })}</section>` : '';
      return `${P.heading(m)}<div class="bt-grid">${P.cover(m)}${total(m, P)}${figs}${P.notices(m)}${invs}${P.docs(m)}${P.updates(m)}${P.offerings(m)}${firm}</div>`;
    }
  });
})(window.CVPortal);
