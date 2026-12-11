/*
 * Cinematic (cinematic): the investor layout's Home, drawn from mockup i.html (plan 19-33; slot from 19-29).
 * L6 contract (19-26-PLAN.md Layout rules; 19-29 interfaces): NS.layout.register('cinematic', { home(m, P) -> HTML }).
 * home composes only NS.layout.parts (P) output, the model m's fields and today's portal words; it never reads the app state,
 * the firm or the workspace, never touches the page, its markup or the network, never runs code from text or timers, and
 * formats no figure (every figure comes from m).
 * The order is the mockup's: the opening (the cover photo filling the first screen, the investor's name, the account and the
 * total laid over it), the statement (the four figures under an ink rule, the ladder, the notices), the investments as
 * chapters (each its photo with an onyx panel), then the closing (recent documents beside the firm; latest updates and open
 * offerings). Each part keeps its own data-area; the wrappers that hold parts of one area carry that area too, so the
 * sponsor's blocks land between this layout's sections. A new subscriber's Home: the opening, the new subscriber's part and
 * the firm.
 */
(function (NS) {
  'use strict';
  if (!NS || !NS.layout || typeof NS.layout.register !== 'function') return;

  // the total sentence's separator between the total and the multiple, kept for screen readers and the page's text, hidden
  // on screen where the total is set on its own line
  const SEP = '</strong>, <strong>';
  const total = (P, m) => {
    const html = P.total(m);
    return html.indexOf(SEP) >= 0 ? html.replace(SEP, '</strong><span class="cin-sep">, </span><strong>') : html;
  };
  const opening = (m, P, body) =>
    `<div class="cin-open">${P.cover(m)}<div class="cin-open-in">${m.hello ? `<p class="cin-hello">${m.hello}</p>` : ''}${body}</div></div>`;

  function home(m, P) {
    if (m.empty) {
      return `${opening(m, P, P.heading(m))}<div class="cin-statement">${P.notices(m)}${P.newSubscriber(m)}</div><div class="cin-closing"><div class="cin-firm">${P.firm(m)}</div></div>`;
    }
    const chapters = m.investments.map((i) => P.investment(m, i, { pic: true, update: true, figs: ['invested', 'distributions', 'value'] })).join('');
    return `${opening(m, P, `${P.heading(m)}${total(P, m)}`)}
      <div class="cin-statement">${m._src && m._src.portfolioHead ? `<div class="cin-label">${m._src.portfolioHead}</div>` : ''}${P.figures(m)}${P.ladder(m)}${P.notices(m)}</div>
      <section class="cin-chapters" data-area="investments" aria-label="Your investments"><div class="sec-head cin-ch-head"><h2>Investments</h2><a class="sec-link" href="#investments">All investments</a></div>${chapters}</section>
      <div class="cin-closing">
        <div class="cin-docs">${P.docs(m)}${P.updates(m)}</div>
        <div class="cin-side">${P.firm(m)}${P.offerings(m)}</div>
      </div>`;
  }

  NS.layout.register('cinematic', { home });
})(window.CVPortal);
