# 19-03 SUMMARY: the brand engine of phase 19

Branch wip/19-03, start commit a47c2ba34e6ba5cb818e589281041cfaf483ec65 (server tests 676 pass, 0 fail; after: 676 pass, 0 fail).
Owner check pending. Nothing here is ready until the owner has checked it on his iPhone (19-25).

## Update after the orchestrator's decisions (2026-12-08)

- `BRAND19: PASS (cases run: 9)` and `MOBILE SYNC: PASS (cases run: 3)` after merging main (81a7e80d, data.js sync) into wip/19-03.
- Orchestrator decision, scrim: the spec's 0.95 for on-band-2 was a measuring error; the guard is the linear-light rule
  (on-band 0.86, on-band-2 0.923). BRAND19 asserts 0.923 +/- 0.01 (measured 0.93) and the 4.5:1 over white and black;
  19-UI-SPEC §5.4 corrected to "on-band-2 text needs 0.923 (linear-light)".
- Orchestrator decision, Brygada: known font defect for the owner. Brygada 1918's own tabular '7' is 600 units, every other
  figure 620 (24 and 24.813px at 40px). BRAND19 asserts exactly that defect for Brygada (any other change fails) and equal
  widths for Bona Nova, Hanken Grotesk and Ysabeau Office. Brygada is the managed edition's standard pair and direction A's;
  in a figure column a '7' sits 0.8px narrower at 40px.
- brand19 case mobile checks all four copies against their sources again (data.js is synced on main).
- MANAGED SAME 19: the orchestrator runs it at merge after 19-01 lands.
- Items 1 and 2 below are resolved by these decisions; item 3 (MANAGED SAME 19) stands until that run.

## Failures and blockers first (as first reported)

1. **BRAND19: FAIL (cases run: 9) - scrim, fonts.** Two lines fail; every other line passes (7 of 9 cases pass).
   - `FAIL scrim scrim(on-band-2, graphite) 0.93 is 0.95 +/- 0.01`. The spec (19-UI-SPEC §5.4) gives 0.86 for on-band and
     0.95 for on-band-2 and does not say how it measured them. Laying the band over the pixel in linear light reproduces
     0.86 for on-band exactly (implemented; this is also more conservative than a browser's own blending), and under the same
     rule on-band-2 (#CBC7C0, 10.02:1 on graphite) needs 0.923, so 0.93. Blending in encoded sRGB gives 0.65 / 0.76. I found
     no rule that gives both 0.86 and 0.95. The check keeps the plan's 0.95; this needs a decision (accept 0.93, or tell me
     which rule the spec used).
   - `FAIL fonts Brygada 1918: loaded, and the figures 0-9 have one advance width with tabular-nums lining-nums (24.813, 24)`.
     This is in the font file, not in our code: Brygada 1918's own tabular figures (tnum feature, read with fontkit from
     assets/fonts/files/brygada-1918-latin-wght-normal.woff2) are 620 units wide except "7" at 600. Bona Nova (547 each),
     Hanken Grotesk and Ysabeau Office measure equal widths. Brygada is direction A's pair and the managed edition's standard,
     so a statement column in Brygada moves by 0.8px at 40px on every "7". No change in this plan can fix it; options
     (another display face for figures, or accept) are the owner's.
2. **MOBILE SYNC: FAIL (cases run: 3) - copies**, already failing on the start tree: `mobile/src/core/data.js` has differed from
   assets/js/data.js since 64f785ed (13-06). The plan says the data.js copy must stay unchanged, so I ran sync-core and put
   data.js back; brand.js and tenants.js copies are current. Running `node mobile/scripts/sync-core.js` fixes it (it rewrites
   data.js only); that is outside this plan's file list, so it is the orchestrator's call.
3. **MANAGED SAME 19: NOT RUN.** 19-01 has not merged, and origin/wip/19-01 (b5185d8b) has managed-same19.js without its
   comparison: in a scratch copy it stops with `Error: the comparison is not built yet` (`MANAGED SAME 19: FAIL (parts run: 1)
   - selftest`). It has to run once 19-01 is built. Interim evidence (scratch script, not committed, not a substitute):
   index.html on the start tree (served from its own origin) and on this tree, 1280 and phone, staff and sample investor:
   the style#cv-brand-tokens text (4,685 chars), the linked font stylesheets, the favicon, the FONTS keys, the stored font and
   the screen text length are equal; the one line I set to differ (brand.lookOf exists only on this tree) does differ,
   showing the start tree's own scripts ran. index.html is byte-identical to the start commit.
4. **SHOTS19 NOT RUN**: not on origin/wip/19-01 yet. Screenshots taken directly instead (below).

## Verify lines (verbatim)

- RED (red-1.txt): `BRAND19: FAIL (cases run: 9) - directions, fill, tokens, scrim, logo, suggest, fonts, defaults, mobile`
- Task 1 (t1.txt): `BRAND19: FAIL (cases run: 4) - scrim` (directions, fill, tokens PASS; the one scrim line above)
- Task 2 (t2.txt): `BRAND19: FAIL (cases run: 9) - scrim, fonts`; ms.txt: `MOBILE SYNC: FAIL (cases run: 3) - copies` (data.js only,
  as on the start tree); of.txt: `OWN FONTS: PASS (parts run: 9)`; bona-nova in SOURCE.txt, `NS.DEFAULT_DIRECTION = 'b'` in
  tenants.js, `sha256sum -c SHA256SUMS` OK, data.js, nacha.js copies and index.html unchanged from the start commit.
- Task 3 (bm.txt): `BRAND MARKS: PASS (cases run: 10)`; brand-marks.js names band-photo. msame.txt: not runnable (item 3).

## Measured

- Q15 fill (self-serve): before, worst white on --brand-fill 3.721:1 (#2D9660), worst --brand-fill-ink 4.274:1 (#6E74BF);
  after, worst white 4.500:1 (#A7655E) over 2,018 primaries (9 console presets, 9 phase 18 examples, 2,000 seeded with seed
  1903); ink white for every one; hue kept within 2 degrees; phase 18's nine examples keep their exact hex. Presets worst
  5.868:1, examples worst 5.202:1. Managed derive equals the start commit's for all 2,018.
- Band (graphite, #7A2E3A / #B38B59): --band #211C18; --brand-on-band #C38A8F 5.911:1 (spec #C48A90 5.95:1 +/- 0.05);
  --on-band 14.99:1; --on-band-2 10.02:1; --band-2 #322D29; --band-photo #3C3733; --band-rule #B38B59 (the accent);
  --brand-tint #F8DDDF. Brand color band over 2,000 primaries: worst on-band 13.86:1, worst brand-on-band 5.67:1.
- scrim on graphite: on-band 0.86, on-band-2 0.93. logoContrast on graphite: near-black logo 1.09, white logo 16.88.
- suggestFromImage: #7A2E3A/#B38B59 picture gives exactly { #7A2E3A, #B38B59 }; 60 seeded random pictures give 60 pairs,
  each passing derive's guard; grey, empty and transparent pictures give null.
- Figures at 40px: Bona Nova 21.891 each; Hanken Grotesk 22.406 each; Ysabeau Office 20.688 each; Brygada 1918 24.813, "7" 24.

## What was built

- brand.js: DIRECTIONS, lookOf, derive(t, { diy }) with the Q15 loop and the eight band and tint tokens (light and dark),
  apply() passing diy from NS.EDITION, scrim, textOn, logoContrast, suggestFromImage (k-means k=5, seed 19), lockup
  { dark } / { compact } for logo.darkImage / logo.markImage (self-serve only), setFavicon logo.icon PNG (self-serve only),
  FONTS.bonanova (self-serve only, appended after the seven).
- tenants.js: `NS.DEFAULT_DIRECTION = 'b';` and selfServeDefaults() (self-serve only): TENANT_TEMPLATE, Kestrel Bay and
  Pellbrook show bonanova; Kestrel Bay and Pellbrook store pages { template: 'statement' }; Ashwell Ridge (franklin) and
  Greywater (plex) unchanged; no theme object stored.
- Fonts: @fontsource/bona-nova@5.3.1, integrity checked equal to 19-UI-SPEC §20 before any copy; 14 woff2 (400 normal and
  italic; latin, latin-ext, vietnamese, cyrillic, cyrillic-ext, greek, hebrew), bona-nova.css, licence, SOURCE.txt, SHA256SUMS.
- mobile/src/core/brand.js and tenants.js regenerated by sync-core.
- Checks: brand19.js (new, 9 cases); brand-marks.js case report (and case pair, see deviations); own-fonts.js.

## Deviations (each the smallest change; reasons)

1. Licence file is `assets/fonts/licenses/bona-nova.txt`, not `bona-nova-LICENSE.txt`: OWN FONTS requires
   `licenses/<stem>.txt` for every family, as all 17 others are named.
2. lookOf's header colour: tenant.theme.nav, else tenant.nav when it is 'brand' (the console's existing Brand color choice),
   else the direction's. tenant.nav 'light' is every firm's stored default today and cannot be told apart from "not chosen",
   so it does not stop B's graphite default. The template is read from theme.template, then pages.template.
3. Q15 loop condition: darken while white is below 4.5:1 (not only "while the ink is white"): under the ink-only condition a
   fill whose better ink is the dark ink is never darkened, and white on it stays as low as 3.721:1 (#2D9660 on the start
   tree), failing the must-have "white ink 4.5:1 for every primary". The managed edition is untouched.
4. brand-marks.js case pair (outside "case report only"): its browser part now opens index.html. It failed only because of
   this plan's intended change (self-serve Kestrel Bay shows Bona Nova & Hanken, OQ-5); the managed edition still proves
   phase 18's pair, from the portal's own origin.
5. own-fonts.js: the Typeface choices are checked per page (index.html keeps the seven; diy.html, portal.html and the served
   portal add bonanova).
6. brand19 case mobile checks that the data.js and nacha.js copies equal the start commit's (the plan's own verify), not their
   sources (item 2).
7. tenants.js changes were committed with Task 1, because case directions (Task 1's verify) reads DEFAULT_DIRECTION.

## Screens for the owner (Kestrel Bay sample investor Home, self-serve, start tree vs this tree)

The visible change: on the self-serve portal, Kestrel Bay and Pellbrook (and new firms) now show Bona Nova headings and
Hanken Grotesk text instead of Brygada 1918 and Ysabeau Office. Nothing else on screen changes in this plan.
- /tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad/exec-19-03/shots-1903/investor-home-before-390x844.png
- /tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad/exec-19-03/shots-1903/investor-home-after-390x844.png
- /tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad/exec-19-03/shots-1903/investor-home-before-1280x800.png
- /tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad/exec-19-03/shots-1903/investor-home-after-1280x800.png

Checks other plans own that this change may move (not run here, per build-session "no phase gate"): any phase 18 check that
expects Brygada 1918 / Ysabeau Office on the self-serve investor side for Kestrel Bay or Pellbrook (for example SAME SCREENS
style digests, LOOK checks) will see the new pair.

## Commits

- 1b4446ce test(19-03): brand19.js, nine cases, RED on the start tree
- b2cebe45 feat(19-03): DIRECTIONS, lookOf, Q15 fill, band and tint tokens, scrim, textOn; DEFAULT_DIRECTION 'b'
- 60f7493b feat(19-03): Bona Nova from the portal's origin, self-serve defaults, mobile copies
- 719527a3 test(19-03): BRAND MARKS report names the phase 19 tokens and asserts Q15
- (this SUMMARY)
