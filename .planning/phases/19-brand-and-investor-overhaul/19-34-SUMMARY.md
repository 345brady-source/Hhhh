---
phase: 19-brand-and-investor-overhaul
plan: 34
status: built; Task 1 and Task 2 verifies PASS; Task 3 verify FAILS only on the inherited floors (15 screens, identical to the start tree) and SLOPLINT19 not runnable here; LAYOUTS19 own needs 498b480e (orchestrator); owner check pending
start: origin/wip/19-integ-w4 4ff8b4fa
branch: wip/19-34
files: [assets/css/layout-bento.css, assets/js/layout-bento.js, .planning/phases/19-brand-and-investor-overhaul/checks/layout-bento.js]
---

# 19-34 SUMMARY: the Bento layout (mockup j) across the investor side

Nothing here is ready until the owner has checked it himself. **Owner check pending.**

## Failures (first)

1. **Inherited floors (LAYOUTS19 screens and LAYOUT BENTO pages), identical to the start tree.** Both checks fail only on
   `floors` lines on 15 screens: targets under 44px on phones (a.back "Investments", the 24px checkboxes and radios on
   invite, activation and join, sign-in inputs 42px, "Back to sign-in", "Use a recovery code", "Go to Documents" 40px, data room
   "Download this agreement" 32px, tax link "Go to the investor portal" 20px, the esign controls), esign inputs at 15px, and
   "tabbing reached N controls (5 wanted)" on signin-code, reset, accept, coinvestor and taxdoc. Proof: LAYOUTS19
   `--layouts bento --only screens` run on a worktree at the start commit 4ff8b4fa; `comm` of the sorted FAIL lines
   (detail after ` :: ` stripped): 44 lines each side; the only differences are six lines where an input measures
   326x42 here and 324x42 on the start tree (the Bento card has no 1px edge); with that width normalised `comm` is empty both
   ways. LAYOUT BENTO's 44 `floors` FAIL lines, renamed to the LAYOUTS19 form, are the same 44 (`comm -23` empty). Being
   fixed on wip/19-floors. Not touched.
2. **LAYOUTS19 honours: `FAIL honours bento corners: a tile's radius changes and is never 0 (0px vs 0px)`** (the only
   honours line that fails; the button radius line passes: 3px vs 999px). The check reads the first match of
   `main .ip-home > section, main .ip-home section`, which in Bento is the greeting section (P.heading): the plan draws the
   greeting on the grey ground, not in a tile, so it has no corner. I did not give the greeting an invisible radius to
   turn the line green. Corners on the tiles are proven by LAYOUT BENTO home instead: `PASS home 1280 Corners Square:
   every tile's radius 4px (all)` and `PASS home 1280 Corners Round: every tile's radius 24px (all)`. Needs an
   orchestrator ruling: the check's tile selector for bento (for example the total tile, `[data-part="total"]`).
3. **SLOPLINT19: NOT RUN (sloplint.mjs missing)**. CSS file for the orchestrator: `assets/css/layout-bento.css`.
4. **WebKit: NOT RUN** (orchestrator rule); Chromium with the iPhone 13 profile stands in.
5. **My own mistakes, found and fixed during the build** (each fixed before the final runs):
   - I edited layout-bento.js while the first RED run was reading the working tree; I stopped it and re-ran RED from a clean
     worktree at 4ff8b4fa with only the new check copied in. red-1.txt is that clean run.
   - The RED check had a scoping bug (homeTiles' `px` helper defined inside a callback; the RED run failed on it as well as on
     the stub). Fixed in commit 66b4df17; the RED line is unchanged.
   - LAYOUT BENTO first asked every page for an h1; a sponsor's custom page has none (it is built of blocks), so the title
     falls back to the first heading in main (a5453724). Re-run: `LAYOUT BENTO: PASS (parts run: 1)` for custom-page.
   - The `font:` shorthand on the big total and the four Home figures had reset tabular numerals (LAYOUTS19 screens: 5
     `.ip-num` without); fixed in a5453724; LAYOUTS19 `--only screens --screens home`: `LAYOUTS19: PASS (parts run: 1)`.
   - My first mast rule painted every flow `.pt-head` with the header surface, which put the coinvestor and data room
     lockups (ink) on graphite (1.01:1); narrowed to the sign-in head. Sign-in's Ask me anything took the muted ink on the
     dark field (2.68:1); it now takes the header's second ink.

## Orchestrator note of 10:33 UTC (sloplint findings from 19-33, SAME SCREENS 7b7211b6)

- **Conflict, not resolved here: moving the colour literals to `:root` breaks LAYOUTS19 own (19-26 L6).** I moved every
  literal into a `:root` block (`--bento-l-*`, `--bento-d-*`) with the three token blocks holding only var() references, as
  asked. LAYOUTS19 `--only own` then fails: `selector not prefixed body.edition-diy.lay-bento: :root | a colour literal
  outside the token blocks: :root { #F5F5F7 }`. The two checks cannot both pass, so I kept the L6-compliant file
  (`LAYOUTS19: PASS (parts run: 1)` for own) and saved the variant for a ruling: $O/root-literals-variant.patch and
  $O/layout-bento.root-variant.css. One of the two checks needs to change; the orchestrator decides which.
- `overflow-x: hidden`: none in layout-bento.css.
- REFLEX 26b: added the mockup's pressed state (common.css `a:active, button:active { opacity: 0.8; }`) for `.ip` and
  `.pt-auth` links and buttons; the bounds do not change.
- SAME SCREENS (P19_LAYOUT=bento, investor-desktop,investor-phone, base 4ff8b4fa) on the tree with the pressed state:
  without 7b7211b6 `SAME SCREENS: PASS (parts run: 2)`; with 7b7211b6 cherry-picked into a scratch worktree (not committed)
  `SAME SCREENS: PASS (parts run: 2)`. Bento greets with the account title (m.title), not m.hello.

## Orchestrator rulings of 10:41 UTC, applied; Task 3 re-run (final)

- **Palette (ruling 1a):** every colour literal now sits once in one `:root` rule (`--bento-l-*`, `--bento-d-*`); the
  token blocks hold var() only (16447996). LAYOUTS19 own with 498b480e cherry-picked into a scratch worktree (not committed):
  `LAYOUTS19: PASS (parts run: 1)`. Without 498b480e (this branch alone) own fails on the `:root` rule, as expected.
- **Corners probe (ruling 2), its own commit 1932141e, layouts19.js:** old: the first of `main .ip-home > section, main
  .ip-home section` (Bento's greeting, 0px vs 0px); new: the first of those, direct children first, with a background or a
  border, and FAIL when none. Negative case: every Home section held at 24px under both settings is caught. Run:
  `PASS honours bento corners: a surfaced tile's radius changes and is never 0 (section[data-part=total]: 4px vs 24px)`,
  `PASS honours bento corners (negative case): ... (24px vs 24px: fails, as it must)`, `LAYOUTS19: PASS (parts run: 1)`.
  1932141e and 498b480e merge cleanly together (auto-merged in the scratch worktree).
- **Task 3 re-run on 1932141e** (LAYOUTS19 in a scratch worktree with 498b480e; $O/r3/):
```
LAYOUT BENTO: FAIL (parts run: 3) - pages     44 floors lines only = the start tree's 44 (comm -3 empty, input width 326/324 normalised)
LAYOUTS19: FAIL (parts run: 6) - screens      44 floors lines only = the start tree's 44 (comm -3 empty); own, photos, facts, honours, contrast PASS
SAME SCREENS: PASS (parts run: 2)
MANAGED SAME 19: PASS (parts run: 4)
SLOPLINT19: NOT RUN (sloplint.mjs missing)   the orchestrator runs it on assets/css/layout-bento.css
SHOTS19: PASS (screens: 21)
SHOTS19: PASS (screens: 2)
SHOTS19: PASS (screens: 3)
```
  The owner screenshots in $O/shots19/ were retaken on this tree.

## SLOPLINT19 on 804a6e32 (run by the orchestrator: 1 FAIL, 3 REFLEX, 6 WARN), fixed

- FAIL 34: `overflow: hidden` on the visually hidden labels (two rules) -> `overflow: clip`; no other overflow: hidden in the file.
- REFLEX 24b: the phone investment tiles' margins onto the 4px scale: figures 16px 20px 20px, kind 16px 20px 4px, name 0 20px;
  also the desktop kind's 2px and the time-to-exit row's 2px -> 4px.
- WARN F3: `text-wrap: balance` on the display heads (Home greeting, page titles, sign-in title, section heads, investment names).
- WARN 74 (kept): #0F172A, #1E293B, #64748B are default Tailwind slate swatches. They are kept because #0F172A is the
  owner-approved mockup j's navy (`--navy`, the total tile and LAYOUTS bento dark/alt ground) and the dark tiles and rule
  are its slate steps.
- WARN F7 (kept): the same tile recipe (white, the layout's corner, the soft shadow, no edge) on 15 selectors is the layout's
  signature: Bento is a board of identical tiles in different sizes (mockup j: `.tile` on every block). Varying it would
  break the approved look.
- Re-run on the fixed file: LAYOUTS19 `--only own,honours` with 498b480e in a scratch worktree: `LAYOUTS19: PASS (parts run: 2)`;
  LAYOUT BENTO `--only home`: `LAYOUT BENTO: PASS (parts run: 1)`.

## Round 3 (orchestrator, 12:55 UTC): from origin/wip/19-integ-w10 289d985e (fast-forward of wip/19-34, no force)

Failures first:
- **SAME SCREENS (P19_LAYOUT=bento, investor parts) against 289d985e: FAIL (parts run: 2) - investor-desktop, investor-phone**:
  `P19-LAYOUT condition (2) a base figure is missing: base "$338,731.29" plan "1 of 3"` (Home, desktop and phone, and the
  phone menu open). Cause: on w10 the base's default layout is office (built since 19-32), and office's Home draws each
  investment's value three times (its allocation chart's label, its own allocation legend, the investment). Bento draws it
  once, so every layout other than office would have to copy office's chart and legend to pass. I did not copy them.
  Against the pre-office base 4ff8b4fa: `SAME SCREENS: PASS (parts run: 2)`. Needs a ruling on the base for layout plans.
- A first failure on the same run, fixed: the base now has "Total value" and the total on lines of their own, so the total tile
  draws the label and the 72px figure as their own lines (aria-hidden, so a screen reader hears the total once) and today's
  sentence under them with its first half visually hidden.
RED (on w10, `--only screens --screens home`): `FAIL screens bento home 1280 light: header keyboard order and Help (keyboard:
Ask me anything's ring is not the 2px solid ring in the header's focus colour offset 2px at once ({..."color":"rgb(0, 126,
174)","focus":"rgb(111, 163, 192)"...}))`, `LAYOUTS19: FAIL (parts run: 1) - screens`.
Fix (2a21a039): `--ip-h-focus` in the token blocks (light `var(--lay-accent)`, dark `var(--lay-accent-on-dark)`); the header,
sign-in head and flow head rings read it; on a Brand color or Graphite bar investor19.css keeps the light brand step. Ring
against the header, measured: light White 5.87:1, Brand 5.82:1, Graphite 6.17:1; dark White 6.00:1, Brand 5.82:1, Graphite 7.34:1.
Verify:
```
LAYOUTS19: PASS (parts run: 5)     --only own,photos,facts,honours,contrast (w10 holds 498b480e and 1932141e)
LAYOUTS19: PASS (parts run: 1)     --only screens, the ten investor-frame screens (the keyboard ring and Space; no part named keyboard exists, it runs inside screens)
LAYOUT BENTO: PASS (parts run: 2)  --only home,nophoto (after the total tile change)
SAME SCREENS: FAIL (parts run: 2) - investor-desktop, investor-phone   base 289d985e (above)
SAME SCREENS: PASS (parts run: 2)  base 4ff8b4fa
```
WARN 74 swatches left as they are.

**Orchestrator ruling, 13:14 UTC:** phase 19 layout runs compare SAME SCREENS against PRE19 (P18_BASE_COMMIT=P19_BASE_COMMIT=bd6a7ed0),
never against an integration tree. The orchestrator's fresh run on w10: bento `SAME SCREENS: PASS (parts run: 2)` against
bd6a7ed0 without e8c39aae. 2a21a039 (the ring) is cherry-picked into w10 as a3a1aa8d. e8c39aae's total-tile change (lines
hidden from screen readers to satisfy a check against the wrong base) is not wanted; it is reverted on this branch, so the
total tile is again today's single sentence. Nothing more to do on bento.

## Verify lines (verbatim)

Step 0: base 4ff8b4fa…; server `# pass 715`.

Task 1 RED (clean worktree at 4ff8b4fa plus the check; `--screens home,documents,signin` for the pages part and
`--layouts bento --screens home` for LAYOUTS19 so the RED pass opens three screens, not 21):
```
LAYOUT BENTO: FAIL (parts run: 3) - home, pages, nophoto
LAYOUTS19: FAIL (parts run: 6) - own, honours
```
Task 1 verify: both greps hold (T1-VERIFY-OK).

Task 2 verify (T2-VERIFY-OK):
```
LAYOUT BENTO: PASS (parts run: 2)
LAYOUTS19: PASS (parts run: 4)
```

Task 3 verify (final runs; each output in $O = /tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad/exec-19-34):
```
LAYOUT BENTO: FAIL (parts run: 3) - pages          v1.txt   (44 inherited floors lines + the custom-page title line fixed after)
LAYOUTS19: FAIL (parts run: 6) - screens, honours   v2.txt   (44 inherited floors lines, 6 tabular lines fixed after, Failure 2)
SAME SCREENS: PASS (parts run: 2)                   ss.txt   (P19_LAYOUT=bento, investor-desktop,investor-phone, base 4ff8b4fa)
MANAGED SAME 19: PASS (parts run: 4)                m19.txt
SLOPLINT19: NOT RUN (sloplint.mjs missing)          sl.txt
SHOTS19: PASS (screens: 21)                         sh1.txt
SHOTS19: PASS (screens: 2)                          sh2.txt  (--photos none)
SHOTS19: PASS (screens: 3)                          sh3.txt  (--appearance dark)
```
After the last fix (a5453724), re-run on the final tree:
```
SAME SCREENS: PASS (parts run: 2)                   ss2.txt
LAYOUT BENTO: PASS (parts run: 2)                   v1b.txt  (--only home,nophoto)
LAYOUTS19: FAIL (parts run: 5) - honours            v2b.txt  (--only own,photos,facts,honours,contrast; the one Failure 2 line)
LAYOUTS19: PASS (parts run: 1)                      v2-home.txt (--only screens --screens home)
LAYOUT BENTO: PASS (parts run: 1)                   v1-custom.txt (--only pages --screens custom-page)
```
Only the three owned files changed against 4ff8b4fa (`git diff --name-only`).

## What was built

- **assets/js/layout-bento.js**: `NS.layout.register('bento', { home })`. The board, in DOM order (the phone order): cover,
  total, figures, notices, investments, Recent documents, Latest updates, open offerings, firm; a new subscriber: heading,
  notices, P.newSubscriber, firm. Every part keeps its section and data-area (the sponsor's blocks land between tiles;
  LAYOUTS19 facts PASS). No figure formatted; no word added.
- **assets/css/layout-bento.css**: the Hallmark stamp; token blocks (a) light from j.css :root and (b) dark (navy ground
  #0F172A = LAYOUTS alt, slate tiles edged by a 1px ring in the shadow, the total tile #020617); the mast (pill tabs, current
  pill in the header ink with the bar's colour as text, pill Ask me anything; one row at 1280 and wider, two rows from 900 to
  1279 so the tabs never hide under Ask me anything); Home desktop and phone; missing photos; every other investor page
  (sections as edge-less white tiles, figure rows as a figures tile, tables inside tiles, stacked table rows as two lines at
  390); sign-in (picture tile 7fr, form tile 5fr; phone picture above; no picture: the form tile alone, 30rem); the flows'
  panels as tiles; the three phone navigations as pills; reduced motion; focus 2px offset 2px, no transition.
- **LAYOUT BENTO** check (3 parts; home also proves Corners Square 4px / Round 24px on every tile).

## Deviations from the mockup and why (each for the owner to see)

1. **Header color is honoured**, so the Kestrel Bay sample (Graphite) draws a graphite bar, not the mockup's translucent grey
   one. With Header color White the bar is white and the current tab the mockup's ink pill with white text (LAYOUT BENTO
   home checks exactly that). The translucent grey bar only shows when no Header color class is set.
2. **The investor's name and account stay in the mast** (the mockup shows Sign out only): SAME SCREENS requires every frame
   line, so the bar is one row only from 1280 up; under 1280 the tabs take a second row.
3. **Portfolio's head ("Portfolio", "View investments") and the ladder sit in the figures tile; "Investments" / "All
   investments" sit above the investment tiles**: SAME SCREENS requires every base line, figure and action of today's Home.
4. **The total tile is 34rem high** (mockup 15rem minimum, about 27rem drawn): the plan requires the total and the cover to be
   the two largest tiles; in the mockup itself the first investment tile is larger than the total, so the total had to grow.
5. **The total's sentence** is today's one line ("Total value $702,153, 1.40x the amount contributed."), styled as label,
   72px figure and note; the comma between the figures is kept for screen readers and hidden on screen. The mockup's "as of"
   date sits at the greeting's right (today's "As of December 7, 2026" line).
6. **With no open offerings** Latest updates spans the board (its list in two columns) and the firm tile sits beside Recent
   documents, as in the mockup. That row uses grid dense placement, so on desktop the firm tile is seen before Latest updates
   while the keyboard reaches Latest updates first (phones follow the DOM order exactly). Pro-rules "focus order matches
   visual order": not met on that one desktop row.
7. Investment tiles show today's figure order (Invested, Distributions, Value) and the hold bar above "Time to exit"'s text
   (its label is hidden on screen, read to screen readers), as P.investment draws them; the mockup lists Value first.
8. The page column is the mockup's 76rem (j.css), set as `--container` on `.ip` and `.pt-auth` in this layout only.
9. Tile padding follows Density (Standard 28px, the mockup's; Compact 20px; Generous 36px).

## UI UX Pro Max pre-delivery checklist

Process: relevant searches only: pass (none run; the mockup was approved). quick-reference final pass: not re-read.
390px and dark tested: pass (390x844, 1024, 1280, light and dark on all 21 screens). 375px and landscape: not tested.
Reduced motion: pass (lib19.floors motion at 1280). Dynamic Type / largest text: not tested. Dark contrast measured
separately: pass (LAYOUTS19 contrast and LAYOUT BENTO pages measure every text node in both). Touch targets >= 44: FAIL,
inherited only (Failure 1); Bento's own controls pass (investment names on phone Home were 30px; fixed to 44).
Visual: no emoji: pass; one icon family: pass (unchanged); brand assets: pass (the sponsor's lockup); pressed states no
jitter: pass (colour changes only); semantic tokens: pass (no colour literal outside the token blocks; LAYOUTS19 own lint).
Interaction: pressed feedback: pass (hover/active colours as today); disabled states: unchanged; focus order = visual order:
FAIL on one desktop row (Deviation 6); gestures: none added.
Light/dark: text 4.5:1 both: pass; dividers distinguishable: pass (--lay-line in both, the ring edge in dark); both themes
tested: pass.
Layout: safe areas: unchanged frame rules; content not under sticky bars: pass; small phone / tablet: 390 and 1024 pass,
landscape not tested; gutters: pass; 4/8 rhythm: pass except the mockup's own 28px/22px tile padding and 2px tab gaps;
long text measure: pass (76rem column).
Accessibility: decorative icons hidden: unchanged; alt text: the sponsor's own; labels and errors: unchanged; colour not the
only indicator: pass (current tab filled and bold); reduced motion: pass; sticky UI not hiding focus: pass; auth paste and
password managers: unchanged.

## Owner screenshots (Owner check pending)

Folder: /tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad/exec-19-34/shots19/
(taken before a5453724, whose only change on screen is the figures' digit widths)
- Home: home-bento-desktop.png (1280x800) and home-bento-phone.png (390x844), each with -full; compare with
  .planning/phases/19-brand-and-investor-overhaul/mockups/layouts/shots/j-desk.png, j-desk-full.png, j-phone.png, j-phone-full.png.
- Home without photos: home-bento-nophoto-desktop.png, home-bento-nophoto-phone.png (+ -full).
- Dark: home-bento-dark-*, investments-bento-dark-*, signin-bento-dark-* (desktop and phone, + -full).
- Every other screen, desktop and phone, + -full: signin, signin-code, reset, accept, investments, investment, subscribe,
  distributions, documents, updates, messages, account, custom-page, invite, activation, join, esign, dataroom, coinvestor,
  taxdoc (`<screen>-bento-desktop.png`, `<screen>-bento-phone.png`).
- LAYOUT BENTO's own pictures (1280, 1024 and 390, light and dark, every screen): $O/checks-out/layout-bento/.

## Commits

- ac376df2 test(19-34): LAYOUT BENTO, the Bento layout's signature (RED)
- 66b4df17 feat(19-34): Bento tokens, mast and Home board, desktop and phone, with and without photos; first pass of pages, sign-in and flows
- f9129d25 feat(19-34): Bento across every investor page, sign-in and the flows; the total as today's sentence; Density on tiles; mast in two rows under 1280
- a5453724 fix(19-34): tabular figures on the total and the Home figures; LAYOUT BENTO reads a custom page's first heading as its title
- a83f1305 docs(19-34): SUMMARY
- c919e70a fix(19-34): pressed state; SUMMARY on the orchestrator note
- 16447996 refactor(19-34): the :root palette
- 1932141e fix(checks): LAYOUTS19 honours corners probe (separate, for its own merge)
- 804a6e32 docs(19-34): SUMMARY, rulings applied, Task 3 re-run
- (this commit) fix(19-34): SLOPLINT19 findings (overflow clip, 4px scale, balanced display heads)
