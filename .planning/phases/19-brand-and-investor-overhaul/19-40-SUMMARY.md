---
phase: 19-brand-and-investor-overhaul
plan: 40
status: built; Task 1 and Task 2 verifies PASS; Task 3 verify FAILS only on lines that fail identically on the start tree (Failures 1-2); SLOPLINT19 NOT RUN (orchestrator runs it); owner check pending
start: origin/wip/19-integ-w4 4ff8b4fa
branch: wip/19-40
files:
  modified: [assets/css/layout-nightdesk.css, assets/js/layout-nightdesk.js]
  new: [.planning/phases/19-brand-and-investor-overhaul/checks/layout-nightdesk.js]
---

# 19-40 SUMMARY: the Night Desk layout (mockup p)

## Failures (first)

1. **LAYOUT NIGHT DESK: FAIL (parts run: 3) - pages.** All 44 FAIL lines are `floors` lines (lib19.floors): targets under 44px on
   phones (a.back "Investments", "View investment", "New message" 40px, 20/24px checkboxes on messages, account, invite,
   activation; sign-in inputs 42px, "Back to sign-in", "Use a recovery code", "Go to Documents" 40px), and "tabbing reached N
   controls (5 wanted)" on signin-code, reset, accept, coinvestor. Inherited: the same 44 lines (prefix aside) as LAYOUTS19
   screens on the start tree (`comm` of the sorted lists: 0 lines differ). Being fixed on wip/19-floors. Every other pages
   assertion passes (ground, dark mast, display face of the title, contrast, overflow, no script error) on all 21 screens x
   3 widths x 2 appearances. Parts home and nophoto pass.
2. **LAYOUTS19: FAIL (parts run: 1) - screens.** 44 FAIL lines, all `floors`; the start tree 4ff8b4fa (a worktree, nightdesk
   as the stub) fails exactly the same 44 (`comm -3` of the sorted FAIL lines: empty both ways). Every other screens assertion
   passes, including the header keyboard order and Help, nothing overlapping at 1024, no layout name drawn.
3. **SLOPLINT19**: orchestrator's run on 150a8bcb gave 55 FAIL, 1 REFLEX, 1 WARN. Fixed since: overflow hidden -> clip
   (00f4d1ba), :active states (abdb5326, REFLEX 26b), every colour literal moved into one `:root` palette of --nd-d-* / --nd-l-*
   with var() in the token blocks (98ff955c; orchestrator ruling (a), LAYOUTS19 cssLint 498b480e). Not re-run here
   (sloplint.mjs missing). Orchestrator's run on 98ff955c: 0 FAIL, 0 REFLEX, 6 WARN. WARN F3 (no text-wrap: balance on the
   display heads) fixed in the next commit. The 5 WARN 74 (slate swatches #0F172A, #1E293B, #F8FAFC) are kept: they are the
   owner-approved mockup p's own slate palette (orchestrator ruling).
4. **No new subscriber checked**: the sample has no investor without positions (NOTE printed, as the plan allows). The m.empty
   branch of home() is written but not seen in a browser.
5. Not run here: WebKit (absent).
6. Found by my own runs and fixed before the final runs: SAME SCREENS failed twice (the 1280 bar hid the account line
   "Davis Family Trust"; Home dropped the Portfolio heading's "View investments" link); LAYOUTS19 honours failed twice (links
   not underlined in --lay-accent; density measured on the top panel's fixed padding); coinvestor, data room and tax link drew
   a white header row in the light variant; "Ask me anything" at 1.63:1 on the sign-in header in light; the L6 lint rejected
   `:is(a, b)` lists (it splits selectors on commas) and body-class compounds (.btn-outlined, .dens-*, .pnav-strip).

## Verify lines (verbatim)

Task 1 (RED on the start tree, worktree at 4ff8b4fa with the check added; `--screens home` for the pages / screens parts so
they open one screen, as 19-29 did): `T1-VERIFY-OK`
```
LAYOUT NIGHT DESK: FAIL (parts run: 3) - home, pages, nophoto
LAYOUTS19: FAIL (parts run: 6) - own, contrast
```
Task 2: `T2-VERIFY-OK`
```
LAYOUT NIGHT DESK: PASS (parts run: 2)
LAYOUTS19: PASS (parts run: 4)
```
Task 3 (final tree d3b89645; LAYOUTS19 run as `--only screens` and `--only own,photos,facts,honours,contrast` in two detached
runs, P19_BASE_COMMIT = P18_BASE_COMMIT = 4ff8b4fa):
```
LAYOUT NIGHT DESK: FAIL (parts run: 3) - pages            (Failure 1: floors only, inherited)
LAYOUTS19: FAIL (parts run: 1) - screens                  (Failure 2: floors only, identical to the start tree)
LAYOUTS19: PASS (parts run: 5)                            (own, photos, facts, honours, contrast)
SAME SCREENS: PASS (parts run: 2)                          (P19_LAYOUT=nightdesk, investor-desktop, investor-phone)
MANAGED SAME 19: PASS (parts run: 4)
SLOPLINT19: NOT RUN (sloplint.mjs missing)
SHOTS19: PASS (screens: 21)
SHOTS19: PASS (screens: 2)                                 (--photos none)
SHOTS19: PASS (screens: 3)                                 (--appearance dark)
```
Measured floors (LAYOUTS19 contrast): Appearance Dark ink 18.41:1 (>= 15), Follow device dark 18.41:1 (>= 16), light variant
16.30:1 (>= 15); muted 13.59:1 dark, 9.45:1 light (>= 8.3); --brand-text 6.58:1 / 5.36:1 (>= 4.5).
Only the three owned files changed against 4ff8b4fa outside .planning.

## What was built

- **layout-nightdesk.js**: `NS.layout.register('nightdesk', { home })`. Main column: the top panel (the ring beside P.heading
  and P.total), today's Portfolio heading (m._src.portfolioHead), P.figures, P.ladder, P.table({ pic: true }), P.updates,
  P.offerings. Rail: P.notices, P.cover, P.docs, P.firm. The ring: a conic gradient from m.allocation shares, a 1.6 degree gap
  in the panel's ground centred on each boundary, role=img with m.allocation.label ("Current value by investment: ..."), the
  disc "Current value" and the model's current value. m.empty: heading, notices, P.newSubscriber, offerings when not already
  listed, the firm in the rail. Lint clean (no state, DOM, timers; no figure formatted).
- **layout-nightdesk.css**: the Hallmark stamp (verbatim); block (a) dark from MOCK/p.css, block (b) light on the alt ground
  #F1F5F9 (twice); --nd-seg-1..6 (1 = --lay-accent-on-dark, 2 = --lay-accent-2-on-dark, 3-6 the layout's own; light: --lay-accent,
  --lay-accent-2 and darker own); mast as one 70px bar at 1280+ (lockup, tabs, Ask, investor), 19-43's band below; Home desktop
  (main + 22rem rail, top panel 15rem ring, 56px total, four bordered figures, ledger keyed by segment colour), 1200 and under
  (rail below in two columns), phones (one column, centred top panel, figures 2x2, ledgers as name line + figures line with
  time to exit under, rail one column); every other investor page (square panels on the panel ground, 1px slate lines, ledgers
  with tabular right-aligned figures, notices, title in the display face); sign-in (16:10 picture panel beside the form panel,
  picture above on phones, form alone centred without a picture); flows (head, .ob-form/.ivf-form/.ivf-msg panels, square step
  numbers); density through the frame's --ip-row-pad / --ip-plate-pad; Corners: --radius-panel 0 inside .ip / .pt-auth (controls
  keep the sponsor's radius); reduced motion; focus 2px in the accent, offset 2px, no transition.
- **checks/layout-nightdesk.js** (LAYOUT NIGHT DESK): home, pages, nophoto as the plan's behaviour block; the ring measured from
  its computed conic gradient (each segment plus one gap within 1 degree of share x 360), the keys from th::before.

## Deviations (each for the orchestrator to overrule)

1. **Overruled and changed (00f4d1ba): no `!important`.** The orchestrator patches investor19.css at merge. Verified in scratch
   copy A (00f4d1ba + that patch): both default dark selectors read
   `:root:not([data-theme="light"]) body.edition-diy.lay:not(.mode-console):not(.lay-nightdesk)` (inside the dark media query) and
   `:root[data-theme="dark"] body.edition-diy.lay:not(.mode-console):not(.lay-nightdesk)`. Original note: investor19.css's default dark block
   (`:root:not([data-theme="light"]) body.edition-diy.lay`, `:root[data-theme="dark"] body.edition-diy.lay`) outranks the lint's
   exact (a) selector `body.edition-diy.lay-nightdesk:not(.mode-console)`, so a dark device or Appearance Dark drew today's dark B
   tokens. Night Desk is the only layout whose own scheme is dark, so it alone hits this. Cleaner fix outside my files: the
   default dark block in investor19.css skips `.lay-nightdesk` (19-31's file).
2. **Today's ladder and the Portfolio heading stay on Home** (the mockup has neither): SAME SCREENS P19-LAYOUT needs every base
   figure and action, and the ladder's role=img label holds figures nowhere else on Home ($584,528.32 etc.); the heading holds
   "View investments". Both sit in the main column under the top panel.
3. **The total line**: today's sentence "Total value $702,153, 1.40x the amount contributed." is kept whole (P.total); the
   stylesheet breaks the line before each figure and sets the first at 56px, so it reads label / total / "1.40x the amount
   contributed." with the sentence's comma small after the total. The mockup's "as of" sits in the heading's own As of line.
4. **Investment photos in the ledger**: P.table({ pic: true }) so rows without a photo carry ip-nopic (LAYOUTS19 photos needs
   it); a sponsor who stores investment photos gets today's 56px photo in the row (the mockup has no investment photo).
5. **Header color**: the sample resolves to Graphite (direction B's default), so the mast is brand.js's graphite band (a warm
   near-black), not the mockup's navy panel bar; White draws the mockup's bar. Not changed (brand.js / 19-43 contract).
6. **Ring colours** are the sponsor's: Kestrel Bay's two colours step to two similar blues on the dark ground, so segments 1
   and 2 differ less than the mockup's green and blue; the gaps and the ledger keys separate them.
7. Ledgers on phones: name line, then the figures side by side (label above, right-aligned), the time to exit under them: three
   lines for Home's table, not strictly two.
8. Muted #CBD5E1 per ruling N3 (equal to the second ink). Light variant: ink #0F172A, muted #334155, surface white.

## Re-run after the orchestrator's rulings (scratch copies, nothing of them committed)

A = 00f4d1ba + the investor19.css patch above:
```
LAYOUT NIGHT DESK: FAIL (parts run: 3) - pages          (44 floors lines only)
LAYOUTS19: FAIL (parts run: 1) - screens                (44 floors lines; comm against the start tree: 0 differ)
LAYOUTS19: PASS (parts run: 5)
SAME SCREENS: PASS (parts run: 2)
MANAGED SAME 19: PASS (parts run: 4)
SHOTS19: PASS (screens: 21) / PASS (screens: 2) / PASS (screens: 3)
```
FRAME19 floors in A: Appearance Dark ink 18.41:1 >= 15, Follow device dark 18.41:1 >= 16, light 16.30:1 >= 15; muted 13.59 / 13.59
/ 9.45 >= 8.3; --brand-text 6.58 / 6.58 / 5.36 >= 4.5 (unchanged).
B = A + `git merge --no-commit origin/wip/19-floors` (8cbc3190):
```
LAYOUT NIGHT DESK: PASS (parts run: 3)
LAYOUTS19: PASS (parts run: 1)                          (screens)
```
SAME SCREENS with 7b7211b6 cherry-picked (abdb5326): PASS (parts run: 2); without: PASS (parts run: 2). Night Desk does not draw m.hello.

C = 98ff955c (the :root palette) + 498b480e cherry-picked + the investor19.css patch above (nothing of them committed):
```
LAYOUT NIGHT DESK: FAIL (parts run: 3) - pages          (44 floors lines only; they go with wip/19-floors, see B)
LAYOUTS19: FAIL (parts run: 1) - screens                (44 floors lines; comm against the start tree: 0 differ)
LAYOUTS19: PASS (parts run: 5)                          (own, photos, facts, honours, contrast)
SAME SCREENS: PASS (parts run: 2)
MANAGED SAME 19: PASS (parts run: 4)
SHOTS19: PASS (screens: 21) / PASS (screens: 2) / PASS (screens: 3)
```
FRAME19 floors in C: unchanged (18.41 / 18.41 / 16.30 ink; 13.59 / 13.59 / 9.45 muted; 6.58 / 6.58 / 5.36 --brand-text).

## UI UX Pro Max pre-delivery checklist

Process: relevant searches only (none needed beyond the mockup) PASS; quick-reference pass PASS; 375px tested: 390 only
(the checks' phone), NOT 375 or landscape; reduced motion PASS (floors' motion test, rule in the file); Dynamic Type NOT tested;
dark contrast checked independently PASS (both schemes measured); touch targets: FAIL on inherited floors (Failure 1).
Visual: no emoji icons PASS; one icon family (the portal's) PASS; brand assets unchanged PASS; pressed states do not shift
bounds PASS; semantic tokens only (lint) PASS.
Interaction: pressed/hover feedback (link colour, row hover) PASS; targets FAIL inherited; timing tokens unchanged PASS;
disabled states unchanged PASS; focus order = visual order (LAYOUTS19 keyboard) PASS; no gesture conflicts PASS.
Light/Dark: text >= 4.5:1 both PASS (every text node measured); borders distinguishable both PASS; scrims not changed (n/a);
both themes tested PASS.
Layout: safe areas unchanged (frame) PASS; nothing behind sticky bars PASS (footer 19-43); small/large phone, tablet: 390 and
1024 only (portrait); gutters PASS; 4/8 spacing (--space tokens) PASS; long text measure: the overview text in the rail PASS.
Accessibility: decorative ring keys aria-hidden by being pseudo-elements PASS; the ring has a text alternative PASS; icon
controls unchanged PASS; forms unchanged PASS; colour not the only indicator (each ledger row is named; the ring label lists
names and values) PASS; reduced motion PASS; sticky header does not cover focus PASS; no drag-only, no auto-rotation, auth
unchanged PASS.

## Owner pictures (Owner check pending)

Home beside the approved mockup (dark, the layout's own scheme), folder
`/tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad/exec-19-40/checks-out/layout-nightdesk/`:
home-desktop.png vs p-desk.png, home-phone.png vs p-phone.png (each with -full), the light variant home-*-light.png, without
photos home-*-nophoto.png.
Every screen, folder `/tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad/exec-19-40/shots19/`:
`<screen>-nightdesk-desktop.png` / `-phone.png` for the 21 screens in the light variant (SHOTS19's default appearance);
`home-, investments-, signin-nightdesk-dark-*` in dark; `home-, signin-nightdesk-nophoto-*` without photos; each with -full.
Only Home was drawn as a mockup; every other screen is first seen by the owner in these pictures.

## Commits

- 0763dde2 test(19-40): LAYOUT NIGHT DESK check (RED on the 19-29 stub)
- cd55cc92 feat(19-40): Night Desk layout: tokens, mast, Home with the value ring, other screens, sign-in and flows
- 07ac963f fix(19-40): account line and Portfolio link kept, links in the sponsor's colour, density, sign-in Ask legible
- d3b89645 fix(19-40): coinvestor, data room and tax link header rows on the dark mast in the light variant
- 150a8bcb docs(19-40): SUMMARY
- abdb5326 fix(19-40): pressed (:active) states
- 00f4d1ba fix(19-40): no !important in the token blocks; the cover clips
- d5b35bd4 docs(19-40): SUMMARY after the rulings
- 98ff955c fix(19-40): colour literals in one :root palette
- 472da5a5 docs(19-40): SUMMARY, palette verified
- (this commit) fix(19-40): text-wrap: balance on the display heads; SUMMARY

## Round 3 (from origin/wip/19-integ-w10 289d985e: 19-31 merged, A/B retired, LAYOUTS19 keyboard holds FRAME19's ring)

Failures first: none on the final tree b257b1de. Notes:
- The orchestrator's "--only keyboard" is not a LAYOUTS19 part (parts: own, screens, photos, facts, honours, contrast); the
  keyboard and ring assertions run inside `screens` (frame screens at 1280 light). RED and verify use `screens`.
- SAME SCREENS failed on the start tree w10 too (same 3 lines: base "$701,312"): on w10 the base Home is the built Private
  Office layout, which draws the total twice and keys each investment's value under its allocation bar. Fixed in Night Desk's
  own files (below), not in the check.

RED (w10, `--only screens --screens home`):
```
LAYOUTS19: FAIL (parts run: 1) - screens
FAIL screens nightdesk home 1280 light: header keyboard order and Help (keyboard: Ask me anything's ring is not the 2px solid ring in the header's focus colour offset 2px at once ({"visible":true,"style":"solid","width":"2px","offset":"2px","color":"rgb(0, 108, 149)","focus":"rgb(111, 163, 192)","transition":"none"}))
```
Changes:
- b4d9c36e: `--ip-h-focus: var(--nd-link)` in the (a) block and both (b) blocks; header controls (`.ip .ip-head :focus-visible`,
  `.pt-auth .pt-head :focus-visible`) ring in var(--ip-h-focus); the page's rings stay --nd-link (the same colour). Brand color and
  Graphite headers keep investor19's own --ip-h-focus (the primary's light step on the band). Ring vs its mast, measured:
  dark White 7.62:1, Brand 5.82:1, Graphite 7.34:1; light White 5.87:1, Brand 5.82:1, Graphite 6.17:1 (floor 3:1).
- 6c6284a9: the total drawn as m.total's label and its value at 56px (as Office), today's sentence P.total under it
  (replaces the line-break trick of Deviation 3).
- 6759f1f9: the ring's key under it: each investment's colour swatch, name and current value (as Office keys its allocation bar).
- b257b1de: phone ledgers keep their thead in the page, visually hidden (each figure still shows its column name above it).
Verify (final tree b257b1de, base 289d985e, each run fresh):
```
LAYOUTS19: PASS (parts run: 5)        (own, photos, facts, honours, contrast)
LAYOUTS19: PASS (parts run: 1)        (screens: every L9 screen, 3 widths, light and dark; keyboard ring and Space on all 10 frame screens)
SAME SCREENS: PASS (parts run: 2)     (P19_LAYOUT=nightdesk, investor-desktop, investor-phone)
LAYOUT NIGHT DESK: PASS (parts run: 1)  (--only home: the top panel changed)
```
FRAME19 floors unchanged: ink 18.41 / 18.41 / 16.30; muted 13.59 / 13.59 / 9.45; --brand-text 6.58 / 6.58 / 5.36.
WARN 74 swatches left as they are.

Round 3 outcome (orchestrator ruling): only b4d9c36e (the ring fix) is taken. 6c6284a9, 6759f1f9 and b257b1de are reverted
(they answered SAME SCREENS against the integration tree 289d985e; the ruling compares against PRE19 bd6a7ed0, with GATE_FRESH=1,
where Night Desk passes: SAME SCREENS: PASS (parts run: 2)). Owner rule: no additions beyond the approved mockup and the plan.
Suggestion for the owner's check: a key under the ring (each investment's colour swatch, name and current value). Today the
ring's segments are tied to the investments by colour alone (the ledger's colour squares); a text key would make it readable
without colour. If wanted, it comes back as its own change.
