# 19-48 SUMMARY: FIXED_VARIANTS for Home and the one-investment page, on the ten layouts

Branch wip/19-48 (from origin/wip/19-integ-w11 025ae47b + brief 1f15363). Owner check pending: nothing here is called done.

## Not proven / open (read first)

- Investment heading gallery-above / gallery-below: stored, validated, offered in the page settings and set as
  data-variant on the heading section. Its visible effect needs the offering gallery, which is the gallery builder's
  and is not on this branch. Contract for that builder: draw the gallery inside the heading area with
  `data-part="gallery"`; renderPage then keeps it in the heading (above the figures) or moves it right after the
  Your investment section (below). Proven only with a stub element in VARIANTS19.
- Already-stored documents: a sponsor's Home document that was saved from a template default before this branch
  carries that template's variants (private-bank: account beside, investments plates, updates beside), and they now
  draw. No sample tenant stores a published page; new documents no longer copy a template's variants (below).

## What was built

- layouts.js: `variantsOf(pageKey)` reads the chosen variants from the stored draft (preview/editor) or published
  document; Home applies them after the layout draws (`homeVariants`), before the sponsor's blocks are slotted:
  account-notices beside (the cover beside the account; no cover or a failed one: the layout's own drawing),
  portfolio without-ladder (no ladder, every figure), investments rows / plates / cards (own markup `ip-vit-*`, same
  words and figures), latest-updates / recent-documents beside (a two-column row with the neighbour). 'stacked' and
  'with-ladder' draw the layout's own Home byte for byte (19-16: no variant = stacked).
- variants19.css (new, linked after the layout sheets in diy.html and portal.html): the arrangements through each
  layout's L6 tokens (surface, line, panel radius, shadow, ink, muted, type), container query for narrow columns,
  phones one column. Refinements: layout-cinematic.css (measure and header clearance), layout-monolith.css (firm in a
  half column), layout-quarterly.css (stories in a half column).
- pagesettings.js: a "Layout" control for Home's and the investment page's fixed areas (labels: Side by side /
  Stacked, With the ladder / Without the ladder, Rows / Plates / Cards, Gallery above / below the figures); other
  pages' fixed areas stay held (19-49, 19-50). pagecreator.js: fixed areas reach the settings (no Duplicate/Delete);
  a page with no stored document starts without the template's fixed-area variants (plan check B3).
- shots19.js: `--variant page:area=value` for the owner shots. VARIANTS19 check (variants19.js).

## Checks (final tree 16bdf53c)

- VARIANTS19 RED on 025ae47b: `VARIANTS19: FAIL (parts run: 4) - settings, home, investment` (office); GREEN all ten
  layouts: `VARIANTS19: PASS (parts run: 4)`
- SAME SCREENS (--only investor-desktop,investor-phone, vs bd6a7ed0), P19_LAYOUT each of the ten:
  `SAME SCREENS: PASS (parts run: 2)` x10
- LAYOUTS19 (run in four slices: own,photos,facts,honours,contrast; screens x3 layout groups): `LAYOUTS19: PASS (parts run: 5)`,
  `LAYOUTS19: PASS (parts run: 1)` x3, 0 FAIL lines
- FRAME19: PASS (parts run: 7); MANAGED SAME 19: PASS (parts run: 4); EDITOR19: PASS (parts run: 9); STUDIO19: PASS
  (parts run: 9) (run on cfae4302; 16bdf53c changes only layout-cinematic.css selector form)
- server tests: 716 pass, 0 fail
- SLOPLINT19 (Hallmark 04977e1): FAIL only on the allowed bento WARN 4, nightdesk WARN 5, office WARN 13; variants19.css
  0/0/0
- Owner screenshots: shots19.js --layouts (all ten) --photos mock, light, 1280 and 390: Home as the layout draws it and
  with each of account-notices beside, portfolio without-ladder, investments rows / plates / cards, latest-updates
  beside, recent-documents beside (-full shots show the whole page)
