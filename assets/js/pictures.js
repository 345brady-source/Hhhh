/*
 * Phase 19 contract header (plan 19-05). Body built by plan 19-08.
 * The lines below are 19-05-PLAN.md's interfaces block, word for word; the plan named builds the body under them.
 *
 * Module contract:
 * pictures.js (19-08): NS.pictures = { accept(file, slot) -> Promise<record>, remove(id), list(), get(id), usedIn(id) -> [{ where, label }], img(id, o) -> HTML,
 *   hydrate(root), url(id, size), quality(record, slot) -> { low, rec } | null, SLOTS, LIMITS }
 *
 * Data contract and markup contract:
 * tenant.pictures [{ id: 'pic-<16 hex>', small: 'pic-<16 hex>' (the 800 px rendition) | '', w, h, bytes, type: 'image/jpeg'|'image/png', kind: 'photo'|'logo',
 *                alt (<=150), decorative: bool, focal: { x, y } (0-100), added: ISO date }]   (bytes live in the file store, never in this JSON)
 * The reserved picture id 'hero' means tenant.home.hero (today's data URL), so firms with a hero keep it without stored data being rewritten.
 * Each sponsor block: `<section class="ip-block" data-block="<type>" data-id="<id>">`. Pictures: `<img data-pic="<id>" ...>` (pictures.js).
 */
(function (NS) {
  'use strict';
  if (!NS) return;
  NS.pictures = NS.pictures || {};
})(window.CVPortal);
