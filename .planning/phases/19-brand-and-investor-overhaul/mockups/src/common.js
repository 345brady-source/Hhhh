// Shared pieces for the phase 19 mockups: sample data (read from the running app, Ashwell Ridge, Jordan Davis),
// icons (the portal's own set plus four new glyphs), the sponsor mark (brand.js "ridge" -> "sunburst"), placeholders.
const ICONS = {
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  home: '<path d="M4 11.5 12 5l8 6.5"/><path d="M6.5 10v9.5h11V10"/>',
  trend: '<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  bank: '<path d="m3 10 9-6 9 6"/><path d="M5.5 10v8M10 10v8M14 10v8M18.5 10v8"/><path d="M3 20h18"/>',
  file: '<path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z"/><path d="M14 3v5h5"/>',
  image: '<rect x="3.5" y="5" width="17" height="14" rx="1"/><path d="m3.5 16 5-5 4 4 3-3 5 5"/><circle cx="15.5" cy="9.5" r="1.5"/>',
  person: '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5"/>',
  back: '<path d="M19 12H5m5-5 -5 5 5 5"/>',
  chev: '<path d="m9 6 6 6-6 6"/>',
  chevl: '<path d="m15 6-6 6 6 6"/>',
  up: '<path d="M12 19V5m-6 6 6-6 6 6"/>',
  down: '<path d="M12 5v14m6-6-6 6-6-6"/>',
  alert: '<path d="M12 3 2 20h20z"/><path d="M12 10v4.5M12 17.2v.3"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  redo: '<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="1"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6"/><path d="M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="1"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  phone: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>',
  desktop: '<rect x="3" y="4" width="18" height="12" rx="1"/><path d="M9 20h6M12 16v4"/>',
  text: '<path d="M5 6h14M5 11h14M5 16h9"/>',
  quote: '<path d="M10 7H6v5h4v-5zm0 5c0 3-1.5 4.5-4 5M18 7h-4v5h4v-5zm0 5c0 3-1.5 4.5-4 5"/>',
  grid: '<rect x="4" y="4" width="7" height="7"/><rect x="13" y="4" width="7" height="7"/><rect x="4" y="13" width="7" height="7"/><rect x="13" y="13" width="7" height="7"/>',
  people: '<circle cx="9" cy="9" r="3"/><path d="M3.5 19c.6-3 2.8-4.5 5.5-4.5s4.9 1.5 5.5 4.5"/><circle cx="17" cy="8" r="2.5"/><path d="M16 13.5c2.3 0 4 1.3 4.5 3.5"/>',
  pin: '<path d="M12 21s-6-5.6-6-10.5a6 6 0 0 1 12 0C18 15.4 12 21 12 21z"/><circle cx="12" cy="10.5" r="2"/>',
  rule: '<path d="M4 12h16"/>',
  space: '<path d="M4 6h16M4 18h16M12 9v6"/>',
  cta: '<rect x="3.5" y="8" width="17" height="8" rx="1"/><path d="M8 12h8"/>',
  facts: '<path d="M5 18V9M10 18V5M15 18v-6M20 18V8"/>',
  split: '<rect x="3.5" y="5" width="8" height="14" rx="1"/><path d="M14 8h7M14 12h7M14 16h5"/>',
  logos: '<rect x="3" y="9" width="5" height="6"/><rect x="9.5" y="9" width="5" height="6"/><rect x="16" y="9" width="5" height="6"/>',
  drag: '<path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01"/>'
};
const icon = (n, cls) => `<svg class="i${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[n]}</svg>`;

// brand.js markBody('ridge', 'AR', ...) for Ashwell Ridge: the stored key 'ridge' maps to 'sunburst' (D-10).
const SUNBURST = '<path d="M5.50 28.00 L1.50 28.00 M7.44 20.75 L3.98 18.75 M12.75 15.44 L10.75 11.98 M20.00 13.50 L20.00 9.50 M27.25 15.44 L29.25 11.98 M32.56 20.75 L36.02 18.75 M34.50 28.00 L38.50 28.00" fill="none" style="stroke:var(--mark-p)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 28A12 12 0 0 1 32 28Z" style="fill:var(--mark-p)"/><rect x="3" y="29.5" width="34" height="3" style="fill:var(--mark-a)"/><rect x="9" y="34.5" width="22" height="2" style="fill:var(--mark-p)"/>';
const mark = (cls) => `<svg class="mark${cls ? ' ' + cls : ''}" viewBox="0 0 40 40" aria-hidden="true" focusable="false">${SUNBURST}</svg>`;
const lockup = (opts) => {
  opts = opts || {};
  return `<a class="lockup${opts.cls ? ' ' + opts.cls : ''}" href="#overview" aria-label="Ashwell Ridge Real Estate Investor Portal">${mark()}<span class="wm"><b>Ashwell Ridge</b>${opts.compact ? '' : '<span>Real Estate</span>'}</span></a>`;
};

/** A neutral, clearly labelled stand-in for a sponsor photograph (no stock image). */
const ph = (label, sub, opts) => {
  opts = opts || {};
  return `<div class="ph${opts.cls ? ' ' + opts.cls : ''}" data-slot="${opts.slot || 'photo'}" data-alt="${opts.alt || sub}"${opts.style ? ` style="${opts.style}"` : ''}${opts.role === 'img' ? ` role="img" aria-label="${label}, ${sub}"` : ''}>${icon('image')}<b>${label}</b><span>${sub}</span></div>`;
};

const FIRM = {
  name: 'Ashwell Ridge Real Estate', short: 'Ashwell Ridge', tagline: 'Real Estate', portal: 'Investor Portal',
  legal: 'Ashwell Ridge Real Estate Advisors, LP',
  support: ['Ashwell Ridge Investor Services', '(615) 555-0172', 'investors@ashwellridge.com', 'Mon–Fri, 8:00 a.m.–5:00 p.m. CT'],
  disclaimer: 'This portal is provided to investors in Ashwell Ridge programs for informational purposes only. Hold periods and exit timing are projections and are not guaranteed. [Regulatory disclosures to be provided by counsel.]',
  about: 'Ashwell Ridge acquires and operates multifamily and medical office properties across the Sun Belt, and offers them to investors as syndications and Delaware Statutory Trusts.',
  metrics: [['$410M', 'Property acquired'], ['2,150', 'Apartment units'], ['2011', 'Founded']],
  signin: ['Investor Portal', 'Sign in to view your properties, distributions and tax documents.']
};
const NAV = [['overview', 'Home', 'home'], ['investments', 'Investments', 'trend'], ['distributions', 'Distributions', 'bank'], ['documents', 'Documents', 'file'], ['updates', 'Updates'], ['messages', 'Messages'], ['account', 'Account']];

const footer = (cls) => `<footer class="${cls}">
  <ul class="foot-row">${FIRM.support.map((s, i) => `<li>${i === 2 ? `<a href="#">${s}</a>` : s}</li>`).join('')}</ul>
  <p class="foot-disc">${FIRM.disclaimer}</p>
  <ul class="foot-row foot-legal"><li>© 2026 ${FIRM.legal}</li><li><a href="#security">Security</a></li></ul>
</footer>`;

module.exports = { icon, mark, lockup, ph, FIRM, NAV, footer };
