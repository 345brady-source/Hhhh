/*
 * Phase 19 contract header (plan 19-05). Body built by plan 19-13.
 * The lines below are 19-05-PLAN.md's interfaces block, word for word; the plan named builds the body under them.
 *
 * Module contract:
 * blocks.js (19-13): NS.blocks = { render(block, ctx) -> HTML, compose(pageKey, areas, ctx) -> HTML, guard(block, ctx) -> { ok, ratio, need }, offeringGallery(offering, ctx) -> HTML }; NS.views['custom-page']
 *
 * Markup contract:
 * Investor frame root: `<div class="ip">` inside body.edition-diy with body classes look-a|look-b, hdr-rail|hdr-band|hdr-top|hdr-center,
 * pnav-tabs|pnav-strip|pnav-menu, dens-compact|dens-standard|dens-generous, btn-filled|btn-outlined, foot-columns|foot-single.
 * Each fixed area: `<section class="ip-area" data-area="<area>">` holding today's render function's output for that area unchanged.
 * Each sponsor block: `<section class="ip-block" data-block="<type>" data-id="<id>">`. Pictures: `<img data-pic="<id>" ...>` (pictures.js).
 */
(function (NS) {
  'use strict';
  if (!NS) return;
  NS.blocks = NS.blocks || {};
})(window.CVPortal);
