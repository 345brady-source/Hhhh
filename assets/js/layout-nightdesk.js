/*
 * Night Desk (nightdesk): the investor layout's Home, drawn from mockup p.html (plan 19-40; slot from plan 19-29).
 * L6 contract (19-26-PLAN.md Layout rules; 19-29 interfaces): NS.layout.register('nightdesk', { home(m, P) -> HTML }).
 * home composes only NS.layout.parts (P) output, the model m's fields and §14 strings; it never reads the app state, the
 * firm or the workspace, never touches the page, its markup or the network, never runs code from text or timers, and
 * formats no figure (every figure comes from m).
 *
 * Home (MOCK/p.html): a main column and a right rail (.nd-desk). The main column: the top panel (.nd-top) with the value ring
 * beside the account (P.heading) and the total (m.total's label and value at 56px, as
 * Private Office draws it, then today's sentence P.total under it); today's Portfolio
 * heading with its View investments link (m._src.portfolioHead, kept so every action of today's Home stays); the four figures
 * (P.figures); today's ladder (P.ladder: every figure of today's Home stays on it); the ledger (P.table with { pic: true }: an
 * investment's own photo, 56px, where the sponsor stored one, ip-nopic on the rows without; each row keyed by
 * its segment's colour in the stylesheet); Latest updates (P.updates) and open offerings (P.offerings). The rail: the
 * notices (P.notices), the cover photo (P.cover; nothing when there is none), Recent documents (P.docs) and the firm
 * (P.firm). The ring: a conic gradient of m.allocation's shares, one segment per investment with a value, a gap in the
 * panel's ground centred on each boundary, with its key under it (each investment's colour, name and value, as Private
 * Office keys its allocation bar); its label is m.allocation.label (§14 "Current value by investment: {list}"), its
 * disc "Current value" and the model's current value figure.
 * A new subscriber (m.empty): the heading, the notices, P.newSubscriber, the open offerings when P.newSubscriber does not
 * already list them, and the firm in the rail.
 */
(function (NS) {
  'use strict';
  if (!NS || !NS.layout || typeof NS.layout.register !== 'function') return;

  // the ring's colours: --nd-seg-1 .. --nd-seg-6 (layout-nightdesk.css), the ledger keys use the same order
  const SEGS = 6;
  // the gap between two segments, in degrees, centred on the boundary (about 3px on the 15rem ring)
  const GAP = 1.6;
  const deg = (v) => String(Math.round(v * 100) / 100);

  /** The conic gradient of the investments' shares: each segment share x 360 degrees, a gap centred on each boundary. */
  function gradient(items) {
    const on = items.map((x, n) => ({ n, a: Math.max(0, Number(x.share) || 0) * 360 })).filter((x) => x.a > 0);
    if (!on.length) return 'conic-gradient(var(--nd-track) 0deg 360deg)';
    const g = on.length > 1 ? GAP : 0;
    const stops = [];
    let at = 0;
    on.forEach((x) => {
      const s = at + g / 2;
      const e = at + x.a - g / 2;
      if (g) stops.push(`var(--nd-gap) ${deg(at)}deg ${deg(s)}deg`);
      stops.push(`var(--nd-seg-${(x.n % SEGS) + 1}) ${deg(s)}deg ${deg(e)}deg`);
      if (g) stops.push(`var(--nd-gap) ${deg(e)}deg ${deg(at + x.a)}deg`);
      at += x.a;
    });
    if (at < 359.99) stops.push(`var(--nd-track) ${deg(at)}deg 360deg`);
    return `conic-gradient(${stops.join(', ')})`;
  }

  function ring(m) {
    const items = m.allocation && Array.isArray(m.allocation.items) ? m.allocation.items : [];
    if (!items.length) return '';
    const value = m.figures.find((f) => f.key === 'value');
    const ringHTML = `<div class="nd-ring" role="img" aria-label="${m.allocation.label}" style="background: ${gradient(items)}"><div class="nd-ring-in"><span>Current value</span>${value ? `<strong class="ip-num">${value.value}</strong>` : ''}</div></div>`;
    // the ring's key: each investment's colour, name and current value (as Private Office keys its allocation bar)
    const key = `<ul class="nd-key">${items.map((x, n) => `<li><span class="nd-sw nd-sw-${(n % SEGS) + 1}" aria-hidden="true"></span><span class="nd-kn">${x.name}</span><span class="nd-kv ip-num">${x.value}</span></li>`).join('')}</ul>`;
    return `<div class="nd-dial">${ringHTML}${key}</div>`;
  }

  function home(m, P) {
    if (m.empty) {
      const n = m.newSubscriber || {};
      return `<div class="nd-desk nd-new">
        <div class="nd-main">
          <div class="nd-top nd-top-new"><div class="nd-acct">${P.heading(m)}</div></div>
          ${P.notices(m)}
          ${P.newSubscriber(m)}
          ${n.open ? '' : P.offerings(m)}
        </div>
        <aside class="nd-rail">${P.firm(m)}</aside>
      </div>`;
    }
    const r = ring(m);
    return `<div class="nd-desk">
        <div class="nd-main">
          <div class="nd-top${r ? '' : ' nd-top-noring'}">${r}<div class="nd-acct">${P.heading(m)}${m.total ? `<p class="nd-total-label">${m.total.label}</p><p class="nd-total ip-num">${m.total.value}</p>` : ''}${P.total(m)}</div></div>
          ${m._src && m._src.portfolioHead ? `<div class="nd-portfolio-head">${m._src.portfolioHead}</div>` : ''}
          ${P.figures(m)}
          ${P.ladder(m)}
          ${P.table(m, { pic: true })}
          ${P.updates(m)}
          ${P.offerings(m)}
        </div>
        <aside class="nd-rail">
          ${P.notices(m)}
          ${P.cover(m)}
          ${P.docs(m)}
          ${P.firm(m)}
        </aside>
      </div>`;
  }

  NS.layout.register('nightdesk', { home });
})(window.CVPortal);
