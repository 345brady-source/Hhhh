---
phase: 19-brand-and-investor-overhaul
plan: 35
status: built; Task 1 and Task 2 verifies PASS; Task 3 verify FAILS only on lines inherited from the start tree (floors, see Failures) and on SLOPLINT19 NOT RUN; owner check pending
start: origin/wip/19-integ-w4 4ff8b4fa
branch: wip/19-35
files:
  modified: [assets/css/layout-quarterly.css, assets/js/layout-quarterly.js]
  new: [.planning/phases/19-brand-and-investor-overhaul/checks/layout-quarterly.js]
---

# 19-35 SUMMARY: the Quarterly layout (mockup k) on every investor screen

## Failures (first)

1. **LAYOUT QUARTERLY: FAIL (parts run: 3) - pages.** home and nophoto PASS. pages: 936 PASS, 44 FAIL, and **every one of the
   44 is a `floors` line** of the kinds inherited from the start tree (targets under 44px on phones, esign inputs 15px,
   "tabbing reached N controls (5 wanted)"; being fixed on wip/19-floors). The same part run on a worktree at the start commit
   4ff8b4fa (stub layout): 44 floors lines. `comm` of the sorted lines: identical except six sign-in lines whose input width
   reads 326px here and 324px there (the same 42px-tall inputs fail in both; the form lost its card border, so it is 2px
   wider). Zero non-floors FAIL lines: the mast, the lockup centring, the title face, contrast (light and dark), overflow and
   script errors pass on all 21 screens at 1280, 1024 and 390.
2. **LAYOUTS19 --layouts quarterly**: split in two runs (a screens run exceeds 30 minutes): `--only own,photos,facts,honours,contrast`
   PASS (5); `--only screens` FAIL on 44 floors lines, identical to the start tree (`comm` empty both ways).
3. **SLOPLINT19: NOT RUN (sloplint.mjs missing)** on assets/css/layout-quarterly.css; the orchestrator runs it. Ruling (a)
   (orchestrator, 10:41 UTC) applied: every colour literal is declared once in a `:root` palette rule (--qy-l-* light,
   --qy-d-* dark); token blocks (a)/(b) hold var() references only. With 498b480e (wip/19-l6root) cherry-picked in a scratch
   worktree (not committed here): `LAYOUTS19: PASS (parts run: 1)` (own) and `LAYOUTS19: PASS (parts run: 2)` (contrast,
   honours: 119 text nodes per run, 0 under 4.5:1, light and dark). Without 498b480e, 'own' on this branch refuses the
   :root rule until the orchestrator merges it. :active states added (REFLEX 26b).
   Orchestrator's sloplint on 8b704e2c (1 FAIL, 1 REFLEX, 2 WARN), answered in the next commit: FAIL 34 `overflow: hidden`
   -> `overflow: clip` (three rules); REFLEX 24b the drop cap's padding -> var(--space-2) var(--space-3) 0 0 (8px 12px);
   WARN F3 `text-wrap: balance` on the page titles, section heads, Home's account title and the sign-in title; WARN F7 kept
   by design: the flat-on-paper recipe (no ground, no border but rules, no radius, no shadow, no padding) repeated on .sec,
   .figs, notices, banners and the flows' panels IS the layout's signature (a journal sets every section on the same paper
   under rules), so each selector strips today's plate the same way on purpose. After the fix, with 498b480e in a scratch
   worktree: `LAYOUTS19: PASS (parts run: 3)` (own, contrast, honours) and on the branch `LAYOUT QUARTERLY: PASS (parts run: 1)` (home).
4. **First-run bugs caught by the checks and fixed** (each in its own commit): figures lost tabular digits under my `font:`
   shorthands (LAYOUTS19 screens, 13 figures per Home screen); the contents' investment links were 26px tall on phones;
   P.posts' links did not match today's update links (SAME SCREENS condition 1); the contents' numbers "01" were text, not a
   word of today's page (SAME SCREENS condition 3).
5. **WebKit: NOT RUN** (orchestrator rule). **New subscriber**: `NOTE the sample has no investor without positions` (skipped
   as the plan allows; the m.empty branch is built but not seen drawn).

## Verify lines (verbatim)

Step 0: base 4ff8b4fa...; server `# pass 715`.

Task 1 RED (worktree at 4ff8b4fa with the check copied; both run with `--screens home` so pages and screens open one screen,
not 126):
```
LAYOUTS19: FAIL (parts run: 6) - own
LAYOUT QUARTERLY: FAIL (parts run: 3) - home, pages, nophoto
```
T1 verify grep: PASS. (After RED the check's 390 nameplate line was changed to accept Ask me anything where the sample's phone
navigation is the strip, not the Menu button; and the contents' number lines to read the CSS counter, Deviation 2.)

Task 2:
```
LAYOUT QUARTERLY: PASS (parts run: 2)
LAYOUTS19: PASS (parts run: 4)
```
T2 verify: PASS.

Task 3 (each file in $O):
```
v1.txt            LAYOUT QUARTERLY: FAIL (parts run: 3) - pages        (Failure 1: floors only, = start tree)
v2-rest.txt       LAYOUTS19: PASS (parts run: 5)                       (own, photos, facts, honours, contrast)
v2-screens.txt    LAYOUTS19 --only screens: see V2_SCREENS below
ss.txt            SAME SCREENS: PASS (parts run: 2)                    (P19_LAYOUT=quarterly, against 4ff8b4fa)
ss-with-7b7211b6.txt  SAME SCREENS: PASS (parts run: 2)                (7b7211b6 cherry-picked in a scratch worktree, not committed)
m19.txt           MANAGED SAME 19: PASS (parts run: 4)
sl.txt            SLOPLINT19: NOT RUN (sloplint.mjs missing)
sh1.txt           SHOTS19: PASS (screens: 21)
sh2.txt           SHOTS19: PASS (screens: 2)                           (--photos none)
sh3.txt           SHOTS19: PASS (screens: 3)                           (--appearance dark)
```
LAYOUTS19 --only screens (v2-screens.txt, on 081e16ec): `LAYOUTS19: FAIL (parts run: 1) - screens`: 1120 PASS, 44 FAIL, every
FAIL a `floors` line; the same part on the start-tree worktree (base-l19-screens.txt): 44 FAIL lines; `comm` of the sorted
lines (widths normalised) is empty both ways (l19-now.txt, l19-base.txt). Keyboard order, Help, 1024 header, tabular figures,
overflow, one main, noVendor, no outside request, no layout name: all PASS.
Files changed since the base outside .planning: only assets/css/layout-quarterly.css and assets/js/layout-quarterly.js.
Commit each run saw: v1 started on 014cb614 (e512490d's tabular fix landed while its pages part ran; LAYOUT QUARTERLY does not
measure tabular digits); v2-rest, ss, m19 and the shots finished on e512490d/081e16ec (081e16ec adds :active only); v2-screens
re-run on 081e16ec.

## What was built

- **layout-quarterly.js**: `NS.layout.register('quarterly', { home })`. Home: the lead spread (heading and the total under a
  rule with the portfolio ladder | the cover 4:5 | the column: Portfolio heading, the four figures down the column, notices,
  open offerings); the contents "In this account" (§14) with each investment's invested, distributions, value and time to
  exit; the story spread (the firm with a drop cap 7fr | Recent documents 5fr); Latest updates in three columns, each story
  with its investment's photo 3:2. New subscriber: heading, notices and P.newSubscriber beside the cover, then the firm. Only
  P parts and m fields; no figure formatted; no state, DOM or network.
- **layout-quarterly.css**: tokens (a) and (b) (dark: the navy ground #1E3A5F, cream ink; text 4.5:1 measured); the centred
  nameplate over a 3px double rule with the tabs under it (the row scrolls away, the tabs stay); every frame page: display
  titles under a rule, sections flat on paper with navy rules, figures and tables with 1px rules, notices flat; sign-in and
  the flows: the nameplate (lockup centred at desktop), the sign-in picture 4:5 beside the form on paper (4:3 above on
  phones), the flows' panels on paper under a rule, step numbers in the display face; the footer under a double rule;
  focus rings in the accent; :active dims links; reduced motion.
- **checks/layout-quarterly.js**: LAYOUT QUARTERLY (home, pages, nophoto) as the plan's behaviour block.

## Deviations (each for the orchestrator to overrule)

1. **Latest updates use P.updates, not P.posts.** P.posts wraps only the title in each link; today's Home links wrap title
   and date, so SAME SCREENS failed condition (1) (a base action missing). The layout draws P.updates (today's list, heading
   and All updates) and puts each investment's photo (m.posts[].pic, matched by title) inside its story link as
   `figure.ip-post-pic[data-slot=investment]`; stories carry ip-post, and ip-nopic when about an investment without a photo.
   Story photos load eagerly (loading="lazy" removed in the layout's string): on phones they sit far below the fold and
   LAYOUTS19 photos needs them loaded.
2. **Contents numbers are a CSS counter** (`counter(qy-inv, decimal-leading-zero)` on each entry's ::before), not
   P.investments' `o.n` text: "01" is not a word of today's page (SAME SCREENS condition 3). Visually identical; screen
   readers no longer hear "01", which was aria-hidden anyway.
3. **Arrangement follows the plan's text where it differs from the mockup**: the contents span the full width and the firm
   sits beside Recent documents (mockup: contents beside the firm, updates beside documents). Portfolio heading with View
   investments heads the column (today's line, required by SAME SCREENS); the ladder sits under the total (its figures are
   required as often as today); a kicker "Investments" above "In this account" keeps today's heading line. Ask me anything
   takes the mockup's dateline place (left of the nameplate); the investor's name and Sign out on the right.
4. **The total**: drawn from P.total's own sentence, the figure placed first by grid: "$702,153" large, then "Total value,
   1.40x the amount contributed." (the sentence's own words and order). The mockup's "as of" line is the heading's As of.
5. **Figures are lining tabular digits** (L8). The mockup shows old-style digits only because its `font:` shorthand reset its
   own `lining-nums tabular-nums`.
6. **P.offerings omitted for a new subscriber**: P.newSubscriber already draws the open offerings; adding P.offerings
   drew them twice.
7. The 1024 width (not drawn in the mockup) follows k.css's ≤64rem rule: lead in two columns, the column under it with the
   four figures in a row.
8. The sample stores phoneNav 'strip': on phones the nameplate row is the lockup and Ask me anything, the strip under the
   double rule. Menu and bottom tabs pass LAYOUTS19 honours.
9. Sign-in "without a picture": the portal draws its own default artwork when no hero is set, so the no-picture arrangement
   (form alone, centred, 480px) only applies when signin.js draws no art; the shot signin-quarterly-nophoto shows the
   default artwork beside the form.

## UI UX Pro Max pre-delivery checklist (pro-rules.md)

Process: relevant review only, PASS; small phone 375 and landscape NOT TESTED (390 and 1024 only); reduced motion PASS
(floors motion lines), Dynamic Type NOT TESTED; dark contrast measured independently PASS (LAYOUTS19 contrast, LAYOUT
QUARTERLY pages dark); touch targets: FAIL on inherited controls only (Failure 1), the layout's own controls PASS.
Visual quality: no emoji PASS; one icon family (the portal's) PASS; sponsor lockup unmodified PASS; pressed states without
layout shift PASS (opacity); semantic tokens only PASS. Interaction: pressed feedback PASS (:active); targets as above;
timing tokens (portal's --dur-micro) PASS; disabled states unchanged (today's) PASS; focus order = visual order PASS
(LAYOUTS19 keyboard); no gestures added PASS. Light/dark: text 4.5:1 both PASS; dividers distinguishable PASS (navy rules,
#D9D4C7 / #4A6890 lines); scrims unchanged; both themes tested PASS. Layout: safe areas (frame's) PASS; sticky tabs do not
hide content PASS; small phone / landscape NOT TESTED; gutters PASS; spacing on the 4/8 scale PASS; text measure: the about
text sits in a 7fr column PASS. Accessibility: decorative icons hidden (frame's) PASS; photos keep their alt PASS; Menu
announces expanded (frame's) PASS; forms unchanged PASS; colour not the only indicator (tabs underlined) PASS; reduced motion
PASS; sticky header does not obscure focus PASS (frame scroll padding); no drag-only interaction; auth fields unchanged
(password managers) PASS; no auto-rotation; form errors unchanged.

## Owner screenshots (Owner check pending)

Folder: /tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad/exec-19-35/shots19/ (each with -full):
- Home, compare with mockup k: home-quarterly-desktop.png vs MOCK/shots/k-desk.png (k-desk-full.png); home-quarterly-phone.png
  vs k-phone.png (k-phone-full.png). Also checks-out/layout-quarterly/home-desktop.png, home-phone.png beside
  mockup-k-desk.png, mockup-k-phone.png.
- Without photos: home-quarterly-nophoto-desktop.png, -phone.png; signin-quarterly-nophoto-*.
- Dark: home-quarterly-dark-*, investments-quarterly-dark-*, signin-quarterly-dark-*.
- Every other screen, 1280x800 and 390x844: signin, signin-code, reset, accept, investments, investment, subscribe,
  distributions, documents, updates, messages, account, custom-page, invite, activation, join, esign, dataroom, coinvestor,
  taxdoc (`<screen>-quarterly-desktop.png` / `-phone.png`).
- 1024 and dark for every screen: checks-out/layout-quarterly/<screen>-tablet-{light,dark}.png (and -desktop-, -phone-).
Every screen other than Home is derived from Home's vocabulary and is first seen by the owner here; none is approved.

## Commits

- 1f67386a test(19-35): LAYOUT QUARTERLY (RED)
- 8535f154 feat(19-35): Quarterly tokens, nameplate and Home, desktop and phone, with and without photos
- 014cb614 fix(19-35): the contents' investment links keep a 44px target on phones
- e512490d fix(19-35): Home figures keep tabular lining digits under the font shorthands
- 081e16ec feat(19-35): pressed states
- 4ab665d6 docs(19-35): SUMMARY
- 8b704e2c refactor(19-35): the :root palette (ruling (a))
- (this commit) fix(19-35): sloplint FAIL 34, REFLEX 24b, WARN F3

## Round 3 (orchestrator, 12:55 UTC): density and the header ring, on origin/wip/19-integ-w10 289d985e

### Failures (first)
1. None on this plan's lines. SAME SCREENS failed while I ran it against w10 (`base "$338,731.29" plan "1 of 3"`: w10's
   default layout is Office, which repeats each value three times). Orchestrator ruling (13:14 UTC): compare against PRE19
   bd6a7ed0 with GATE_FRESH=1. Re-run so: `SAME SCREENS: PASS (parts run: 2)` (ss-pre19.txt). The w10 run is kept as
   ss.txt for the record.
2. Partly fixed on the way: the total is now drawn as its own lead figure (m.total.value, `.qy-total`) with P.total's
   sentence as the caption, as Office draws it. This answers the first missing figure; the mockup's lead figure is the
   same element.

### Verify lines
- RED on w10 (untouched): `FAIL theme quarterly overview density compact: list rows 16px (want 8)`, `... standard: list rows
  16px (want 12)`; LAYOUTS19 `--only screens --screens home`: `keyboard: Ask me anything's ring is not the 2px solid ring in
  the header's focus colour ... "color":"rgb(0, 108, 149)","focus":"rgb(0, 126, 174)"`. (LAYOUTS19 has no 'keyboard' part on
  w10: `FAIL unknown only name: keyboard`; the keyboard lines run in 'screens' on investor-frame screens at 1280.)
- FRAME19: `FRAME19: FAIL (parts run: 7) - phone-tabs, phone-strip, phone-menu, footer, nav` (start tree: `... nav, theme`).
  12 FAIL lines now, 14 on the start tree; `comm`: none only now; only start: the two quarterly density lines. The 12 are
  19-31 Failure 1's Cinematic and Office lines.
- LAYOUTS19 `--only own,photos,facts,honours,contrast`, final tree, GATE_FRESH=1, P19_BASE_COMMIT=bd6a7ed0: `LAYOUTS19: PASS
  (parts run: 5)` (l19-final.txt). Earlier: PASS (5) before the total change; after it `honours` re-run PASS (1)
  (density 8 vs 16; the first .ip-num is the figures' row again).
- LAYOUTS19 `--only screens --screens home`: `LAYOUTS19: PASS (parts run: 1)` (keyboard order, ring, Help).
- LAYOUT QUARTERLY `--only home,nophoto`: PASS (2); after the total change `--only home`: PASS (1).
- Ring (scratch probe ring.js): light `rgb(0, 108, 149)` = --ip-h-focus, 2px solid offset 2px, 5.43:1 on the header ground;
  dark and Follow device (dark) `rgb(91, 175, 220)`, 4.72:1 on the navy.

### What changed
- Recent documents rows: padding var(--ip-row-pad) (compact 8, standard 12, generous 16) in place of a fixed 16px.
- --ip-h-focus set in the token blocks: (a) var(--lay-accent), (b) var(--lay-accent-on-dark); the header's ring reads it.
- The lead total as its own figure, the sentence as its caption (the mockup's arrangement, as Office draws it).

### Round 3 close (orchestrator ruling 13:19 UTC)
- 439a2714's lead-total change reverted (2f67f1c9): layout-quarterly.css, layout-quarterly.js and checks/layout-quarterly.js
  are byte-identical to w10's (7bec915c merged there). The SUMMARY's round 3 lines about the lead total and the w10 SAME
  SCREENS run are superseded.
- On that state, every run with GATE_FRESH=1 (files in $O/r3):
```
f-ss.txt   SAME SCREENS: PASS (parts run: 2)        (P19_LAYOUT=quarterly, P18_BASE_COMMIT=P19_BASE_COMMIT=bd6a7ed0, investor parts)
f-l19.txt  LAYOUTS19: PASS (parts run: 5)           (--layouts quarterly --only own,photos,facts,honours,contrast; P19_BASE_COMMIT=bd6a7ed0)
f-lq.txt   LAYOUT QUARTERLY: PASS (parts run: 3)    (980 PASS, 0 FAIL: the inherited floors lines are gone on this tree)
```
