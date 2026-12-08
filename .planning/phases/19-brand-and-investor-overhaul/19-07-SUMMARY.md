# 19-07 SUMMARY: the page model (pageschema.js) and the server's save check

Owner check pending. Nothing here changes what anyone sees yet: the page model is read by later plans (19-13, 19-16,
19-17, 19-18, 19-21), and the server now refuses a page document that breaks its rules.

## Failures and blockers first
- **First full-suite run: 2 failures (697 pass, 2 fail)**, both in 19-04's server/test/pictures.test.mjs (tests 8 and 9).
  Their fixtures stored home documents that this plan's rules refuse: a home with only Portfolio (six fixed areas
  missing), a Hero with two pictures (§11.2 allows one), and an empty home. Fixed with the smallest change the build rules
  allow (a check broken only by this plan's intended change): each stored home document now holds its seven fixed
  areas, and test 8's second picture sits in a second Hero, so "the first Hero's first picture" is still distinguished.
  No assertion changed. pictures.test.mjs: 10/10 after the fix.
- **My own Step 0 mistake, corrected before the verify read it:** I first wrote both the "# pass 686" and "# fail 0"
  lines into $O/base-count.txt; the verify takes the last number, which would have been 0. The file now holds only
  "# pass 686" (the measured base count, as the Rules say).
- **SLOPLINT19: NOT RUN.** This plan touches no CSS file, and the Hallmark sloplint is not installed here; the
  orchestrator runs it.
- No screens changed, so no shots19 run.

## Verify lines (verbatim)
RED ($O/red-1.txt, before any code; every test failed with "S.defaultsFor is not a function" or similar):
```
# tests 13
# pass 0
# fail 13
```
Task 1 ($O/t1.txt, tests 1-11 and 13):
```
# pass 12
# fail 0
# cancelled 0
# skipped 0
# todo 0
```
Task 1 verify exit: 0.

Task 2 ($O/t.txt, $O/all.txt, $O/ms.txt):
```
pages-schema.test.mjs: # pass 13 / # fail 0
server suite:          # pass 699 / # fail 0     (base 686 + 13 declared = 699)
MANAGED SAME 19: PASS (parts run: 4)
VERIFY2=0
```
(ms.txt also holds the check's own selftest line "diy stand-in FAIL diy investor overview": the selftest expects that
FAIL and reports "PASS selftest ... FAILs naming its screen".)

## Commits (branch wip/19-07, base 413b4449 = origin/wip/19-integ)
- 659d94e test(19-07): page model and save check tests (RED)
- bf6a07c feat(19-07): page model: pages, blocks, templates, fixed variants, validation
- b15ef30 feat(19-07): server refuses a workspace save with an invalid page document (pages-schema.mjs, workspace.mjs, pictures.test.mjs fixtures)
- docs(19-07): this SUMMARY

## What was built
- assets/js/pageschema.js (UMD under 19-05's header; NS.pageSchema in the browser, require() on the server):
  PAGES (fixed areas in §11.1's order, hideable: home Latest offerings and Company overview only), BLOCKS (the 13 types,
  §11.2 variants, content fields with their limits, pictures per block), SETTINGS (background kind, colour roles paper /
  plate / rail / tint / band / brand, spacing, align, width), CTA_ACTIONS (the six §11.2 actions; 'subscribe:<open
  offering id>'), FIXED_VARIANTS (the must_haves table exactly), LIMITS (30 blocks, 24 pictures a page, 12 a gallery,
  8 custom pages, 24 team, 12 per offering), TEMPLATES, validate, validateCustom, defaultsFor, slug, fixedAreas.
  Header changed only as the plan says: FIXED_VARIANTS added after CTA_ACTIONS; defaultsFor(template, pageKey, opts).
- Home arrangements (TEMPLATES[t].pages.home; every other page is its fixed area(s) alone):
  - Prospectus: Hero, welcome Text (empty), account, Portfolio, Investments 'rows', Latest updates 'beside', Latest
    offerings, Company overview, Recent documents.
  - Private bank: Hero, account 'beside', Portfolio, Investments 'plates', Latest updates 'beside', Latest offerings,
    Company overview, Recent documents.
  - Portfolio first: Hero, account 'beside', welcome Text, Portfolio, Investments 'cards', Latest offerings, Key facts
    (3), Company overview, Latest updates 'beside', Recent documents.
  - Statement: no Hero; account, Portfolio, Investments, Recent documents, Latest updates, Latest offerings, Company overview.
- server/lib/pages-schema.mjs: validateTenantPages(tenant, ws) checks tenant.pages.published, tenant.pages.custom,
  tenant.draft.pages and tenant.draft.custom. Pictures allowed: tenant.pictures ids (draft also those under
  draft.fields.pictures) plus 'hero'; open offerings: ws.offerings with status 'Raising' (the rule portal.js uses for
  "Review and subscribe").
- server/lib/workspace.mjs save path: when the tenant section changed, after the permission and fresh-sign-in checks
  and before sealing, a failure returns 400 { error: 'This page could not be saved: <path> is not valid. Undo the last
  change and try again.', path, code }. The sentence is one SAY entry (page); nothing else in workspace.mjs changed.

## Deviations and choices (recorded)
- **validateCustom(list)** is exported beside the contract's names: tests 8 and 11 check a list of custom pages
  (limit-custom, slug-repeat), which validate(doc, ctx) on one page cannot see.
- **SETTINGS** is exported so 19-21 reads the common-setting lists from the schema instead of keeping its own.
- Content field names this plan had to choose (19-13 and 19-21 read them from BLOCKS): hero heading/text; gallery
  heading, columns (2-4; masonry 2-3), mosaic, captions; picture caption; picture-text heading/text; team heading
  (empty shows "Team"); quote quote/who; text heading/text; facts on (paper/tint/band) and items [{ value, label }]
  (at most the variant's count); map caption; logos names; cta line and action. Variant names: hero picture-only,
  picture-text-left, picture-text-right, picture-behind, banner; gallery grid/slideshow/masonry; picture page/wide/full;
  picture-text picture-left/picture-right; team '2'/'3'/'4'; quote rule/centered; text one-column/heading-beside;
  facts '3'/'4'/'6'; map page/beside; divider hairline/double; spacer '24'/'48'/'96'; logos '4'/'6'/'8'; cta button/button-text.
- A field outside a block's schema is refused (code 'field'), so nothing unchecked reaches an investor's page.
- A gallery's 2-picture minimum (§11.2 "2-12") is not enforced on save: §11.4 lets a pictured block sit empty in the
  draft (shown only in the editor). The maximum (12) is enforced.
- Fixed block ids are not forced to 'f-<area>' (§11.5's own example uses 'f-account'); defaultsFor writes 'f-<area>'.
- Portfolio first: §11.6 and the plan do not place Portfolio or Latest offerings; Portfolio follows the welcome text as in
  home-alt.html, Latest offerings follows Investments.
- An unknown template gives the page's fixed areas alone.
- Codes used: version, page, blocks, field, id, id-repeat, type, variant, area, fixed-missing, fixed-repeat,
  fixed-hidden, length, markup, enum, picture, show, cta, invitation-order, limit-blocks, limit-pictures, limit-gallery,
  limit-custom, slug, slug-repeat.

## Open choices for the owner
- Account and notices can sit side by side with the cover photo or above it; Private bank and Portfolio first put them
  side by side.
- 19-UI-SPEC §11.2 is headed "12 blocks" but its table lists 13 block rows; all 13 are built.

## Screens
None changed.

Owner check pending.
