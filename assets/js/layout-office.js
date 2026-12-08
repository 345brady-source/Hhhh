/*
 * Private Office (office): the investor layout's Home, drawn from mockup h.html (plan 19-32; 19-29 slot).
 * L6 contract (19-26-PLAN.md Layout rules; 19-29 interfaces): NS.layout.register('office', { home(m, P) -> HTML }).
 * home composes only NS.layout.parts (P) output, the model m's fields and §14 strings; it never reads the app state, the
 * firm or the workspace, never touches the page, its markup or the network, never runs code from text or timers, and
 * formats no figure (every figure comes from m).
 *
 * The arrangement (mockup h): the overview panel (a portfolio section holding the account heading, the total with its
 * label and sentence, the four figures, today's Portfolio heading and its link (m._src.portfolioHead), today's
 * contributed / distributed ladder (P.ladder: every base figure stays), the allocation bar with its key), the notices, then two columns: the holdings
 * (the investments table's own heading, one row per investment with its photo) and beside them Recent documents, Latest
 * updates, open offerings and the firm. Every part keeps its data-area, so the sponsor's blocks land between sections.
 * A new subscriber: the heading and notices, then P.newSubscriber beside the firm.
 */
(function (NS) {
  'use strict';
  if (!NS || !NS.layout || !NS.layout.register) return;

  /** The investments table's own heading (its title and its link), cut from P.table's markup; '' when there is none. */
  function tableHead(P, m) {
    const s = String(P.table(m) || '');
    const at = s.indexOf('<div class="sec-head">');
    if (at < 0) return '';
    const end = s.indexOf('</div>', at);
    return end < 0 ? '' : s.slice(at, end + 6);
  }

  function home(m, P) {
    if (m.empty) {
      return `${P.heading(m)}${P.notices(m)}<div class="ipo-grid ipo-new"><div class="ipo-col">${P.newSubscriber(m)}</div><div class="ipo-side">${P.firm(m)}</div></div>`;
    }
    const total = m.total ? `<div class="ipo-total"><p class="ipo-tl">${m.total.label}</p><p class="ipo-tv ip-num">${m.total.value}</p>${P.total(m)}</div>` : `<div class="ipo-total">${P.total(m)}</div>`;
    const items = m.allocation.items;
    const key = items.length ? `<ul class="ipo-key">${items.map((x, n) => `<li><span class="ipo-sw ipo-sw-${n + 1 > 3 ? 'n' : n + 1}" aria-hidden="true"></span><span class="ipo-kn">${x.name}</span><span class="ipo-kv ip-num">${x.value}</span></li>`).join('')}</ul>` : '';
    const over = `<section class="ipo-over" data-area="portfolio">${P.heading(m)}${total}${P.figures(m)}${m._src.portfolioHead}${P.ladder(m)}${P.allocationBar(m)}${key}</section>`;
    const rows = m.investments.map((i) => P.investment(m, i, { pic: true })).join('');
    const holds = rows ? `<section class="ipo-holds sec" data-area="investments">${tableHead(P, m)}${rows}</section>` : '';
    const side = `${P.docs(m)}${P.updates(m)}${P.offerings(m)}${P.firm(m)}`;
    return `${over}${P.notices(m)}<div class="ipo-grid"><div class="ipo-col">${holds}</div><div class="ipo-side">${side}</div></div>`;
  }

  NS.layout.register('office', { home });
})(window.CVPortal);
