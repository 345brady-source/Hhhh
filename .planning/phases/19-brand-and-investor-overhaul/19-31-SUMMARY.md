---
phase: 19-brand-and-investor-overhaul
plan: 31
status: built; Task 1 verify PASS (LAYOUTS19 part run measured, see Failures 6); Task 2 verify FAIL on lines that fail identically on the start tree (Failures 1-4) and on one moved assertion (Failure 5); SLOPLINT19 NOT RUN (orchestrator runs it); owner check pending
start: origin/wip/19-integ-w8 1f5d603e (orchestrator's base)
branch: wip/19-31
files:
  modified: [assets/css/investor19.css, assets/css/blocks19.css, assets/css/flows19.css, assets/js/brand.js, assets/js/tenants.js, assets/js/frame.js, assets/js/portal.js, assets/js/signin.js, assets/js/blocks.js, assets/js/onboarding.js (deviation 3), mobile/src/core/brand.js, mobile/src/core/tenants.js, checks frame19.js, signin19.js, brand19.js, blocks19.js, flows19.js, layouts19.js, 18 look-foundation.js, 18 look-investor-pages.js]
  added: [checks/retire19.js]
  CSS files changed (for SLOPLINT19): assets/css/investor19.css, assets/css/blocks19.css, assets/css/flows19.css
---

# 19-31 SUMMARY: looks A and B retired; every check that asserted them re-based onto the layouts

## Failures (first)

Every failure below except 5 was measured on the start tree 1f5d603e too, with the same lines (named per item). They
are defects in layouts merged before this plan, which the re-based checks now measure; none comes from this plan's code.
I did not edit the layouts' files (they are not in this plan's file list). Each needs a decision or a fix by its layout's owner.

1. **FRAME19: FAIL (parts run: 7) - phone-tabs, phone-strip, phone-menu, footer, nav, theme** (14 lines, 3 kinds):
   - Cinematic Home on phones scrolls sideways with the sample firm Ashwell Ridge: `page wider than the viewport: 416px on
     390px` (406 on 375), 10 lines on Home in phone-tabs, phone-strip, phone-menu, footer, nav. Start tree: the same lines
     (`frame19-start-phone.txt`: phone-strip and phone-tabs runs). LAYOUTS19 uses Kestrel Bay and does not see it.
   - Private Office at 768: the investment name links on Home are 19px tall (`a "The Residences at Cedar Row" 213.66x19`),
     2 lines. Start tree: the same. LAYOUTS19 measures 1024 and 390, not 768.
   - Quarterly Home table rows ignore density: `quarterly overview density compact: list rows 16px (want 8)`, standard
     16 (want 12), 2 lines. Start tree RED: the same (`A overview density compact: list rows 16px (want 8)`).
2. **SIGNIN19: FAIL (parts run: 4) - variants** (2 lines): Private Office does not honour the published sign-in form
   variant's 'above' placement (`office above-plate: the picture above the form`: the picture stays left) or the 'paper'
   surface (`office right-paper: the form on paper (no plate: rgb(255, 255, 255))`). Start tree RED: the same lines under
   direction b (`b above-plate`, `b right-paper`). The variant is not in the L4 honours list, so the decision is whether
   layouts must honour it (office's owner) or the variants part is dropped (orchestrator). Not loosened.
3. **INVESTOR PAGES LOOK: FAIL (parts run: 5) - home** (1 line): `home phone: the figure row's four figures on one line,
   never cut`: Office's figures have white-space normal (they fit on one line at 390 today but may wrap). The kept fact
   includes nowrap, as before. Start tree RED: the same element measured `"white":"normal"`.
4. **OFFERINGS PAGE: FAIL (parts run: 5) - steps**: console review lines vs the base; the same kind as 19-43 Failure 3; a
   console page this plan does not touch.
5. **LAYOUTS19 screens, the keyboard ring moved from FRAME19 (this plan's addition)**: 5 of the 10 layouts draw Ask me
   anything's 2px ring in their accent, not the header's focus colour --ip-h-focus (bento, quarterly, split, monolith,
   nightdesk at home 1280: e.g. `"color":"rgb(0, 108, 149)","focus":"rgb(0, 126, 174)"`). The ring is 2px solid, offset 2px,
   no transition: only its colour differs. Start tree with the same check: the same (bento, quarterly checked). FRAME19
   asserted the header's focus colour for A and B; under the layouts the assertion now fails for these five. Decision:
   the layouts set --ip-h-focus to their ring colour, or the orchestrator changes the assertion. Not loosened.
6. **LAYOUTS19 screens: not run in full.** Every L9 screen x 3 sizes x 2 appearances x 10 layouts takes hours here. The full
   run on the Task 1 tree reached 804 PASS lines and 0 FAIL across all ten layouts (its lines in
   `$O/ly-new-screens.txt`), then I stopped it; the start tree's run reached 966 PASS, 0 FAIL. Run after that, on the final
   tree: `--only screens --screens home` (all ten): FAIL only on Failure 5 (7 lines) and atrium home 390 `"Security"
   43.05x44` (2 lines, start tree the same). The verify's `LAYOUTS19 --only screens,photos,facts` line is therefore not
   produced as one run.
7. **SLOPLINT19: NOT RUN** (sloplint.mjs is not on this machine; the orchestrator runs it).
8. **SHOTS19 count**: the verify greps `SHOTS19: PASS (screens: 6)`; this run printed `SHOTS19: PASS (screens: 3)` for 3
   screens x 2 layouts (it counts screen names, as 19-43 Failure 8). All 24 pictures written.
9. **RED of RETIRE19 measured `- code, pages`, the plan expected `- code`**: on the start tree the sign-in root
   (`div.ip-hc-*`) and the flows' header (`header.ip-hc-*`) still carried ip-hc-* classes, so pages failed too (19-43 kept
   them on those two roots). The verify's grep for `FAIL (parts run: 2) - code$` does not match; measured line below.

## Verify lines (verbatim)

RED (start tree 1f5d603e, worktree `$O/start`):
```
RETIRE19: FAIL (parts run: 2) - code, pages            (234 retired names; ip-hc-* on the sign-in and flow roots)
FRAME19: FAIL (parts run: 11) - rail, band, top, centered, phone-tabs, phone-strip, phone-menu, footer, dark, theme   (121 lines)
SIGNIN19: FAIL (parts run: 6) - layout-a, layout-b, variants, phone, served, screens   (25)
BRAND19: FAIL (cases run: 10) - directions, defaults   (3)
FOUNDATION LOOK: FAIL (parts run: 6) - panel           (4)
FLOWS19: FAIL (parts run: 8) - head, dir-a, dir-b      (12)
INVESTOR PAGES LOOK: FAIL (parts run: 5) - home, ledgers, chart, pages, garish   (85)
BLOCKS19: PASS (parts run: 7)
LOGO PROBE: FAIL (parts run: 1) - logo                 (scratch probe, orchestrator note 4)
```
(The start tree fails more than 19-43's list: w8 holds office and the other layouts, so head, dir-b, home, garish and
screens fail there too.)

Task 1 (final tree):
```
RETIRE19: PASS (parts run: 2)
LOGO PROBE: PASS (parts run: 1)
LAYOUTS19: PASS (parts run: 5)        (--only own,photos,facts,honours,contrast, all ten layouts; tree 7394f1c: the assets are
                                       the final tree's, later commits change checks only)
```
`grep -En 'look-[ab]|dir-[ab]' assets/css/blocks19.css assets/css/flows19.css`: no line.

Task 2 (each in $O/reg or $O/try):
```
FRAME19: FAIL (parts run: 7) - phone-tabs, phone-strip, phone-menu, footer, nav, theme   (Failure 1; dark passes)
SIGNIN19: FAIL (parts run: 4) - variants                                (Failure 2)
BRAND19: PASS (cases run: 10)
FOUNDATION LOOK: PASS (parts run: 6)
BLOCKS19: PASS (parts run: 7)
FLOWS19: PASS (parts run: 8)
INVESTOR PAGES LOOK: FAIL (parts run: 5) - home                         (Failure 3)
FLOWS LOOK: PASS (parts run: 6)
ESIGN LOOK: PASS (parts run: 4)
OFFERINGS PAGE: FAIL (parts run: 5) - steps                             (Failure 4)
SAME SCREENS: PASS (parts run: 1)                                       (--only console-desktop)
STUDIO19: PASS (parts run: 9)
INVESTOR FRAME: PASS (parts run: 5)
INVESTOR SIGNIN: PASS (parts run: 7)
HELP CHAT: PASS (parts run: 10)
MANAGED SAME 19: PASS (parts run: 4)
MOBILE SYNC: PASS (cases run: 3)
SHOTS19: PASS (screens: 3)                                              (Failure 8)
LAYOUTS19: FAIL (parts run: 1) - screens                                (--only screens --screens home, all ten: Failures 5 and 6)
SLOPLINT19: NOT RUN                                                     (Failure 7)
```

## Negative cases (each re-based check refuses a defect)

A scratch worktree `$O/mut` (never committed) with one defect per family appended to investor19.css, plus the start tree:

| Check (re-based part) | Defect | Refused line |
|---|---|---|
| RETIRE19 code | a string holding each of the 14 names | built-in case: `the scan finds each of the 14 names (14 found)` |
| RETIRE19 pages, BRAND19 | the start tree (DIRECTIONS, ip-hc-*) | `RETIRE19: FAIL ... - code, pages`; `BRAND19: FAIL (cases run: 3) - directions, mobile` (`brand.js exports no DIRECTIONS`) |
| FOUNDATION LOOK panel | office `.sec` radius 22px | `FOUNDATION LOOK: FAIL (parts run: 1) - panel` (4 lines: the layout's --lay-panel-radius 0px) |
| FLOWS19 lay-office | `.fl-page .ob-form` radius 9px | `FLOWS19: FAIL (parts run: 1) - lay-office` (3 lines) |
| FRAME19 dark | office --lay-muted #777 | `FRAME19: FAIL (parts run: 1) - dark` (`muted on paper 3.99:1 (>= 8.3)`) |
| SIGNIN19 phone | office sign-in picture forced to 100px tall | `SIGNIN19: FAIL (parts run: 1) - phone` (`at the layout's ratio 3:2 within 1% (3.900)`); a first try with max-height was not a defect (aspect-ratio shrinks the width too) and passed, so it was replaced |
| INVESTOR PAGES LOOK ledgers | phone rows `display: table-row` | `INVESTOR PAGES LOOK: FAIL (parts run: 1) - ledgers` (`each row is a block of its own`) |
| LAYOUTS19 keyboard (moved ring) | Ask's ring offset 0 | `LAYOUTS19: FAIL ... - screens` (`"offset":"0px"`) |

## Re-base tables (old -> new; each also written at the top of its check)

- **FRAME19** (last line now `FRAME19: PASS (parts run: 7)`): rail, band, top, centered removed (covered by each layout's
  own check and LAYOUTS19 screens); A's italic Ask removed (each layout's check); keyboard and 1024 moved to LAYOUTS19
  screens (keyboard(): Space and the ring's 2px solid / focus colour / 2px offset / no transition added there; overlaps at
  1024 were already there); phone-tabs, phone-strip, phone-menu, footer, nav run under office and cinematic (phoneNav
  stored where the old direction gave it), the 64px bar -> "the header's top row holds the lockup and a 44x44 Ask"; dark
  under office and nightdesk on --lay-bg/--lay-ink/--lay-muted, thresholds unchanged; theme under quarterly and office,
  B's plate padding removed (LAYOUTS19 honours density), the hooks loop over layouts x phone navigation.
- **SIGNIN19** (4 parts): layout-a, layout-b removed (LAYOUTS19 screens and each layout's check; their picture, words,
  demo line and single primary assertions moved into variants); variants and phone under office (phone: the ratio the
  layout's stylesheet sets); served: stored 'a' -> body lay lay-quarterly signed out and in; screens: body lay-office
  lay-hc-graphite and the header row on its own --ip-h-bg.
- **BRAND19** (10 cases): directions -> no DIRECTIONS / DEFAULT_DIRECTION, LEGACY_LAYOUT, lookOf's fixed fallbacks, the
  DEFAULT_LAYOUT switch; defaults -> TENANT_TEMPLATE.font 'layout'; mobile -> lookOf, layoutOf, LEGACY_LAYOUT,
  DEFAULT_LAYOUT, no DIRECTIONS.
- **FOUNDATION LOOK** panel: investor Home's panels take the layout's --lay-panel-radius and --lay-shadow (light and dark);
  console cases unchanged.
- **BLOCKS19**: both directions -> quarterly and office; quarterly stores A's own gallery 'grid' and phoneNav 'tabs' so the
  mosaic, swipe strip and Menu assertions keep running.
- **FLOWS19**: head under office (Brand color: the band; Graphite: a dark ground = office's navy; White: not the band; body
  lay-hc-<colour>); dir-a -> lay-quarterly (form on the page ground, no shadow, any edge in --lay-line/--lay-rule/--lay-ink:
  Quarterly rules its form); dir-b -> lay-office (header on --ip-h-bg; form on --lay-surface, 1px --lay-line,
  --lay-panel-radius); phone and floors under quarterly and office.
- **INVESTOR PAGES LOOK**: the full keep / change / remove list is at the check's top. Removed: the Home ladder (ruling
  B7), the regal styling (hairline, italic Total and As of with their two stand-ins, the notice's 4px border, side-column
  placement, Ysabeau SC heads, dotted rules and leaders, double-ruled totals, panels around lists and sections, the sign-in
  plate), Home's "holds ledgers", garish's "panel links compute --brand-fill". Changed: rows a block (block/flex/grid);
  dates and chart labels without the face.
- **LAYOUTS19**: keyboard() gains FRAME19's ring and Space (comment at its top).

## What was built

- **investor19.css**: the --ip-a-* and --ip-b-* tokens, every look-a / look-b rule (tokens, plates, help entry, sign-in),
  the four desktop headers (hdr-rail, hdr-band, hdr-top, hdr-centered), the ip-hc-* header colour blocks and their lay
  neutralisers removed (176 lines out). The old standard's colours stay as `--ip-std-*` tokens in one :root block and feed
  the default --lay-* blocks with unchanged values. The two default dark selectors are untouched
  (`:where(:not(.lay-nightdesk))`, specificity (0,5,1)). The 19-43 Layouts section and every shared rule kept.
- **blocks19.css**: A's editorial rules removed (italic quote, display-face beside text, ruled facts, ruled CTA); B's edged
  plates and rails, facts on paper and tinted/band facts now `body.edition-diy.lay` rules on --lay-line and
  --lay-panel-radius (the duplicate port in investor19.css removed).
- **flows19.css**: the look-a / look-b rules and the ip-hc mark rule removed (deviation 2).
- **brand.js**: DIRECTIONS removed; lookOf uses LOOK_FALLBACK (template private-bank, font bonanova, header band, nav
  graphite, phoneNav strip, gallery slideshow) and adds `layout`; `direction` is the stored 'a'/'b' or ''.
  **tenants.js**: NS.DEFAULT_DIRECTION removed. Mobile copies synced.
- **frame.js**: look-*/hdr-* gone from BODY and the comments; the cover-mast logo fix (deviation 4).
- **portal.js, signin.js, onboarding.js**: the sign-in root and the flow header no longer add ip-hc-*.
- **blocks.js**: ctx(t) returns `layout` (NS.brand.layoutOf) in place of `direction`; header comment updated.
- **retire19.js** (RETIRE19): code and pages, as the plan's behaviour block.

## Deviations (each for the orchestrator to overrule)

1. **lookOf's phoneNav falls back to 'strip', not layoutOf's 'menu'.** The plan's action says `phoneNav: layoutOf(t).phoneNav`.
   That changed every layout's phone navigation to Menu, and LAYOUTS19 screens failed at once on office home 390 (`no
   nav link carries aria-current="page"`; the start tree passes). The plan's own must-have says the fallbacks equal the
   old standard's, so I kept 'strip' (commit 7394f1c). If the owner wants Menu (L4's default), that is a separate change
   with the floors rule for a closed Menu.
2. **The flows' layout rules stay in investor19.css**, not flows19.css. flows19.css loads after the layout stylesheets;
   `body.edition-diy.lay .fl-page .ob-form` there weighs the same as each layout's `.pt-auth .ob-form` rules and would beat
   them. 19-43 had ported them into investor19.css (before the layouts); I only removed the dead look-* rules from
   flows19.css. blocks19.css's rules did move (no layout styles .ipb-*).
3. **onboarding.js** (not in the file list) also added `ip-hc-<nav>` on the flow header; RETIRE19 and the plan's first
   must-have forbid it, so the class is removed there (one line).
4. **frame.js, orchestrator note 4** (19-43 deviation 3, 19-33 deviation 3): a layout whose Home lays the mast on its cover
   (MAST_ON_COVER = ['cinematic'], matching layout-cinematic.css's `:has(.ip-home[data-layout="cinematic"]:not(.ip-nocover))`)
   now gets the dark-ground lockup on Home when the cover is drawn, whatever the Header color. RED -> GREEN by a scratch
   probe (`$S/../s/.../probe/logo-probe.js`, not committed): cinematic Home with cover, White, uploaded logo: light ->
   dark; cinematic Home without a cover, Documents, and office Home stay light. Not covered: a cover that fails to load
   after the page is drawn (layouts.js adds ip-nocover later; the logo stays dark on the White mast).
5. **lookOf's template for a stored 'a'** is now 'private-bank' (the fixed fallback), not 'prospectus'; an 'a' tenant's
   default gallery is now 'slideshow', not 'grid'. Plan-directed (fixed fallbacks); BLOCKS19 stores 'grid' for quarterly.
6. studio.js's fallback ctx still writes `direction: B.lookOf(after).direction` when NS.blocks.ctx is missing; nothing
   reads it (not in the file list; left).

## Owner pictures (owner check pending)

Folder: /tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad/exec-19-31/shots19/
`home`, `signin`, `activation` for quarterly (what a firm that chose old look A now opens) and office (old look B and the
default), at 1280 (`-desktop`) and 390 (`-phone`), each with `-full`.

## Commits

- af1568b test(19-31): RETIRE19 (RED)
- fca0d07 feat(19-31): looks A and B retired
- 7394f1c fix(19-31): phoneNav falls back to strip
- 1743f84 test(19-31): re-base FRAME19, SIGNIN19, BRAND19, FOUNDATION LOOK, FLOWS19, INVESTOR PAGES LOOK; LAYOUTS19 keyboard
- 4fab5ee test(19-31): BLOCKS19 re-based
- (this commit) docs(19-31): SUMMARY
