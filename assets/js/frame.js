/*
 * Phase 19 contract header (plan 19-05). Body built by plan 19-09.
 * The lines below are 19-05-PLAN.md's interfaces block, word for word; the plan named builds the body under them.
 *
 * Module contract:
 * frame.js (19-09): NS.frame = { shell(inner, active, opts) -> HTML, footer() -> HTML, navItems(t) -> [{ route, label }], applyBody(t) }
 *
 * Markup contract:
 * Investor frame root: `<div class="ip">` inside body.edition-diy with body classes look-a|look-b, hdr-rail|hdr-band|hdr-top|hdr-center,
 * pnav-tabs|pnav-strip|pnav-menu, dens-compact|dens-standard|dens-generous, btn-filled|btn-outlined, foot-columns|foot-single.
 */
(function (NS) {
  'use strict';
  if (!NS) return;
  NS.frame = NS.frame || {};
})(window.CVPortal);
