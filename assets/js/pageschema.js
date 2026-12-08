/*
 * Phase 19 contract header (plan 19-05). Body built by plan 19-07.
 * The lines below are 19-05-PLAN.md's interfaces block, word for word; the plan named builds the body under them.
 *
 * Module contract:
 * pageschema.js (19-07, UMD, also loaded by server/lib/pages-schema.mjs; browser namespace NS.pageSchema): PAGES, BLOCKS, TEMPLATES, CTA_ACTIONS, LIMITS, validate(doc, ctx) -> { ok } | { ok: false, path, code },
 *   defaultsFor(template, pageKey) -> PageDoc, slug(name) -> string, fixedAreas(pageKey) -> [area]
 *
 * Data contract:
 * PageDoc = { version: 1, page: <pageKey>, blocks: [Block] } (19-UI-SPEC §11.5)
 * pageKey: home | investment (every offering) | investment:<offeringId> | investments | distributions | documents | updates | messages | account |
 *          signin | invitation | custom:<slug>   (esign and dataroom take the theme only: no PageDoc)
 * Fixed areas (§11.1) by pageKey: home: account-notices, portfolio, investments, latest-updates, latest-offerings*, company-overview*, recent-documents
 *   (* hideable: { hidden: true } allowed); investment: heading, your-investment, capital-account, key-terms, latest-update, distributions, documents,
 *   subscribe; investments, distributions, documents, updates, messages, account: content; signin: form; invitation: steps; custom:*: none.
 * Block (fixed) = { id: 'f-<area>', type: 'fixed', area, variant?, hidden? }; Block (sponsor) = { id, type, variant, ...content, pictures?, background,
 *   spacing, width, align, show: { phone, desktop } } with type in: hero, gallery, picture, picture-text, team, quote, text, facts, map, divider, spacer, logos, cta.
 */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else {
    root.CVPortal = root.CVPortal || {};
    root.CVPortal.pageSchema = root.CVPortal.pageSchema || api;
  }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  return {};
});
