---
phase: 19-brand-and-investor-overhaul
plan: 37
status: built; Task 1 and Task 2 verifies PASS; Task 3 verify FAILS on two lines (LAYOUT MONOLITH pages, LAYOUTS19 screens), both only on the inherited floors, identical to the start tree; SLOPLINT19 NOT RUN (sloplint.mjs missing, orchestrator runs it); owner check pending
start: origin/wip/19-integ-w4 4ff8b4fa (orchestrator's start)
branch: wip/19-37
final tree: 6beb7656
files:
  new: [.planning/phases/19-brand-and-investor-overhaul/checks/layout-monolith.js]
  modified: [assets/css/layout-monolith.css, assets/js/layout-monolith.js]
---

# 19-37 SUMMARY: the Monolith layout

## Failures (first)

1. **Task 3's automated verify does not pass**, on two of its conditions. Both fail only on `floors` lines that fail the same
   way on the start tree 4ff8b4fa (the RED run, from a worktree at that commit with this plan's check copied in):
   - `LAYOUT MONOLITH: FAIL (parts run: 3) - pages`: 44 FAIL lines, every one `floors`; `comm` of the sorted lines against
     the start tree's: empty both ways.
   - `LAYOUTS19: FAIL (parts run: 6) - screens`: 44 FAIL lines, every one `floors`; `comm` against the start tree: empty both
     ways.
   They are the floors the orchestrator named as inherited (being fixed on wip/19-floors): targets under 44px on phones
   (a.back "Investments", "View investment", "New message", checkboxes and radios, sign-in inputs 42px, "Back to sign-in",
   "Use a recovery code", data room and tax link links, esign controls), esign inputs 15px, and "tabbing reached N controls
   (5 wanted)" on signin-code, reset, accept, coinvestor, taxdoc. One normalisation for the `comm`: the sign-in screens'
   inputs measure 326px wide here and 324px on the start tree (Monolith draws the sign-in card without its 1px border); the
   failure itself (42px tall) is the same, and the width was replaced by `W` in both lists before `comm`.
2. **SLOPLINT19: NOT RUN (sloplint.mjs missing)**. File to lint: `assets/css/layout-monolith.css`.
3. **WebKit: NOT RUN** (orchestrator rule). Chromium with the iPhone 13 profile stands in.
4. **New subscriber's Home not checked**: `NOTE the sample has no investor without positions` (Kestrel Bay has no investor
   without positions). The empty-Home composition in layout-monolith.js (heading, notices, P.newSubscriber, offerings when
   the new-subscriber part holds none, the firm) was not seen drawn by any check.
5. Found and fixed during this build (my own regressions, fixed before the final runs; each verified):
   - Home investment name links 34px tall on phones (floors): now 44px minimum (4f154242).
   - Home figures lost tabular numerals (the `font:` shorthand resets `font-variant-numeric`): restored (6beb7656).
   - Density did not change the first figure's surroundings (LAYOUTS19 honours density, 160 vs 160): the space around the
     total now steps with `--ip-row-pad` (96/64px at Standard, 88/56 Compact, 100/68 Generous) (6beb7656).
   - `--space-24` does not exist in tokens.css: replaced by `calc(2 * var(--space-12))` before the first commit.

## Verify lines (verbatim)

Step 0: base 4ff8b4fae88a0472b4f342da39510f15de3f19a9; server `# pass 715`, `# fail 0` (no server file changed).

Task 1 RED (start tree 4ff8b4fa, $O/red-1.txt):
```
LAYOUT MONOLITH: FAIL (parts run: 3) - home, pages, nophoto
LAYOUTS19: FAIL (parts run: 6) - own, screens
```
Both grep conditions of the verify hold. The RED run used the check's first version; before the commit I changed one
measure: the figures' 2px rule is read on the figures part or the section around it inside Home (the Portfolio head sits
between the rule and the figures). The stub still fails that line.

Task 2:
```
LAYOUT MONOLITH: PASS (parts run: 2)        (--only home,nophoto)
LAYOUTS19: PASS (parts run: 4)              (--layouts monolith --only own,photos,facts,contrast)
```

Task 3, final tree 6beb7656 (each in $O/<name>.txt):
```
LAYOUT MONOLITH: FAIL (parts run: 3) - pages              (Failure 1: inherited floors only)
LAYOUTS19: FAIL (parts run: 6) - screens                  (Failure 1: inherited floors only)
SAME SCREENS: PASS (parts run: 2)                         (P19_LAYOUT=monolith, investor-desktop,investor-phone, base 4ff8b4fa)
MANAGED SAME 19: PASS (parts run: 4)
SLOPLINT19: NOT RUN (sloplint.mjs missing)
SHOTS19: PASS (screens: 21)
SHOTS19: PASS (screens: 2)                                (--photos none)
SHOTS19: PASS (screens: 3)                                (--appearance dark)
```
Only the three owned files changed (`git diff --name-only` outside .planning: 2 files, both owned; count of others 0).
With `--screens home`, after the last fix: `LAYOUTS19: PASS (parts run: 6)` and `LAYOUT MONOLITH: PASS (parts run: 3)`.
Sample measures: the total "$702,153" weight 900, 179.2px, its text 73.3% of the 1096px content width; figures four
columns at 1280, two at 390, under a 2px rule; investment names and values 53.76px at 1280; the cover greyscale, 4:5.

## What was built

- **layout-monolith.js**: `NS.layout.register('monolith', { home })`. Order: the account heading (P.heading) and the total
  as one enormous number; the Portfolio head, P.figures and P.ladder under a 2px rule; P.notices; the investments as huge
  lines (P.investment with pic false, figures ordered value, invested, distributions, so the value sits beside the name);
  P.updates; the pair of P.docs and P.cover; P.offerings; P.firm. Empty model: heading, notices, P.newSubscriber, offerings,
  firm. No figure formatted, no state, DOM or network (LAYOUTS19 own lint clean).
- **layout-monolith.css**: the Hallmark stamp kept; token block (a) white/black/#5C5C5C muted/#E5E5E5 lines/black rules,
  and the mockup's type sizes as tokens; block (b) the dark variant (black ground, white ink, #A3A3A3 muted, white rules),
  written twice. Mast on the page ground with a 2px rule; current tab a 3px black rule. Home desktop, 1024 (figures 2x2,
  pair and firm one column) and phone; no-cover arrangement (Recent documents full width). Every other investor page: flat
  sections under 2px rules, titles 800, figure rows under a 2px rule, 1px table lines, notices between 1px lines. Sign-in:
  form on the page ground, title 800, picture greyscale 4:5 beside it (the sponsor's left/right/above placement kept),
  above it on phones. Flows: panels flat under a 2px rule, step numbers in 2px black squares. Focus ring 2px in
  --lay-accent, offset 2px, no transition; links hover in --lay-accent; reduced motion.

## Deviations (each for the orchestrator to overrule)

1. **The total is drawn twice**: the enormous number (aria-hidden) and, under it, today's sentence "Total value $702,153,
   1.40x the amount contributed." (P.total). The mockup's label + number + "1.40x the amount contributed, as of ..." would
   split today's sentence and drop its comma (SAME SCREENS rule (4) keeps each base line whole). The multiple is in the
   sponsor's colour, as the mockup's gold.
2. **The Portfolio head ("Portfolio", "View investments") and the ladder stay on Home**, though the mockup has neither:
   today's action "View investments" and the ladder's figures ($584,528.32 and others are only in its label) must stay
   (P19-LAYOUT conditions 1 and 2). The ladder is drawn in black, the sponsor's colour and black stripes. Likewise the
   "Investments" head with "All investments" and each investment's time-to-exit bar (a thin 64px line).
3. **Each investment carries ip-nopic** (string added to P.investment's class): Monolith draws no investment photo, so
   every investment is in its no-photo arrangement; LAYOUTS19 'photos' requires ip-nopic when none is drawn.
4. **Total letter-spacing -0.04em** (mockup -0.05em): the mockup's own total at 1280 fills 62.6% of its 1216px content;
   the check asks 70%. In the portal's 1096px content and tabular figures it measures 73.3%.
5. **The desktop mast keeps two rows** (lockup, Ask me anything, the investor; the tabs under), not the mockup's one row:
   the investor's name and account do not fit one 1096px row with seven tabs. Styled as the mockup (page ground, 2px
   rule, 800 lockup, black current-tab rule).
6. **Sign-in "firm's name set large above the form"**: the sign-in markup is not this plan's file; the form's own title
   ("Investor Portal") is set large (800, clamp(2.5rem, 5vw, 4rem)); the firm's name stays in the mast's lockup.
7. **Links' underline stays in --lay-accent** (investor19.css, L5), not the mockup's black; the current tab marker is black.
8. Home sections not in the mockup (Latest updates, offerings) are flat under a 2px rule, as the interfaces block says.

## UI UX Pro Max pre-delivery checklist

Process: relevant searches: not run (built from the approved mockup and the 19-26 rules) | quick-reference final pass:
not run | 375px small phone: not measured (390 measured); landscape not measured | reduced motion: PASS (lib19.floors motion
on every desktop screen); Dynamic Type: not measured | dark contrast measured independently: PASS (pages part, every text
node, light and dark, 21 screens x 3 widths; LAYOUTS19 contrast) | touch targets 44px: FAIL only on the inherited floors
(Failure 1); Monolith's own controls pass.
Visual quality: no emoji icons PASS | one icon family (the portal's) PASS | brand assets (sponsor lockup, proportions
from frame.js) PASS | pressed states do not shift layout PASS (no transforms added) | semantic tokens only PASS (lint: no
colour literal outside the token blocks).
Interaction: pressed feedback: today's | 44px targets: see above | timing tokens: today's | disabled states: today's |
focus order matches visual order PASS (LAYOUTS19 header keyboard order on all ten frame screens) | gestures: none added.
Light/Dark: primary and secondary text 4.5:1 both modes PASS | dividers distinguishable PASS (#E5E5E5 / #333333 lines,
black / white rules) | scrims: none added | both themes tested PASS.
Layout: safe areas: today's frame | sticky bars hide nothing PASS (FRAME rules unchanged) | phone, 1024, 1280 PASS; large
phone and landscape not measured | gutters adapt PASS | 4/8 spacing: --space-* steps only PASS | paragraph measure: firm
text in the 7fr column PASS.
Accessibility: decorative icons hidden: today's | the enormous total aria-hidden, its sentence read PASS | the value's
"Value" label kept for screen readers (visually hidden) PASS | form labels: today's | colour not the only indicator PASS
(ladder stripes, current tab rule + weight) | reduced motion PASS | sticky UI does not cover focus: today's | password
managers: today's form | no auto-rotating content.

## Owner screenshots (Owner check pending; never called approved until he has checked them)

Home beside the mockup: $O/checks-out/layout-monolith/home-desktop.png (compare MOCK/shots/m-desk.png, copied beside as
mock-desktop.png), home-phone.png (compare m-phone.png, copied as mock-phone.png), with -full versions.
SHOTS19 folder: /tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad/exec-19-37/shots19/ :
`<screen>-monolith-desktop.png` / `-phone.png` (+ `-full`) for signin, signin-code, reset, accept, home, investments,
investment, subscribe, distributions, documents, updates, messages, account, custom-page, invite, activation, join, esign,
dataroom, coinvestor, taxdoc; `home-monolith-nophoto-*`, `signin-monolith-nophoto-*`; `home-monolith-dark-*`,
`investments-monolith-dark-*`, `signin-monolith-dark-*`. Every screen at 1280, 1024 and 390 in light and dark:
$O/checks-out/layout-monolith/<screen>-<desktop|tablet|phone>-<light|dark>.png; no-photo Home:
home-nophoto-<none|broken>-<desktop|phone>.png.
($O = /tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad/exec-19-37)

## After the orchestrator's note (19-33 findings)

- **SLOPLINT19 literals at :root: NOT DONE, conflict.** Moving the colour literals into a `:root { --mono-l-*, --mono-d-* }`
  rule (tried on a copy) makes LAYOUTS19 own fail: `selector not prefixed body.edition-diy.lay-monolith: :root | a colour
  literal outside the token blocks: :root { #FFFFFF }`. layouts19.js is not this plan's file and no branch changes its lint,
  so the change was reverted (the CSS is as at 6beb7656 plus the line below). Needs a ruling: change the L6 lint to admit
  the :root token rule, or waive the Hallmark line.
- overflow-x: none in this file.
- REFLEX 26b: `:active` added (050a6397): links and buttons at opacity 0.8 when pressed, the mockup's own rule.
  `LAYOUTS19: PASS (parts run: 6)` with `--screens home` after it.
- SAME SCREENS on 050a6397 (P19_LAYOUT=monolith, base 4ff8b4fa, investor-desktop,investor-phone): without 7b7211b6
  `SAME SCREENS: PASS (parts run: 2)`; with 7b7211b6 cherry-picked in a scratch worktree (not committed)
  `SAME SCREENS: PASS (parts run: 2)`. Monolith does not draw m.hello.
- Commit: 050a6397 fix(19-37): pressed state on links and buttons (the mockup's opacity 0.8)

## Ruling (a) applied (orchestrator, 2026-12-08): the palette at :root; re-run on 731d9b3c

Failures first:
- **Task 3 verify still fails on the same two lines**, inherited floors only:
  `LAYOUT MONOLITH: FAIL (parts run: 3) - pages` (44 floors lines) and `LAYOUTS19: FAIL (parts run: 6) - screens` (44 floors
  lines); `comm` against the start tree: empty both ways (sign-in input widths normalised as above).
  **With wip/19-floors (8cbc3190) merged in a scratch copy (not committed)**: `LAYOUTS19: PASS (parts run: 1)`
  (--only screens) and `LAYOUT MONOLITH: PASS (parts run: 1)` (--only pages): all 44 go.
- **LAYOUTS19 own on this branch alone fails until 498b480e is merged** (its cssLint must admit the :root palette rule).
  Run with 498b480e cherry-picked in a scratch copy (not committed): own passes; the full run above used that copy.
- SLOPLINT19: NOT RUN here (sloplint.mjs missing). The orchestrator's two WARN lines were not named to me; not confirmed.

What changed (731d9b3c): every colour literal in one `:root` rule (`--monolith-l-*` light, `--monolith-d-*` dark); the (a)
and (b) blocks set the --lay-* tokens by var() only (same values, so contrast unchanged); `overflow: hidden` -> `clip` on
the home-cover slot and the visually hidden value label; the hex in a comment removed. :active was added in 050a6397.

Verify lines (731d9b3c; LAYOUT MONOLITH and LAYOUTS19 in the scratch copy with 498b480e):
```
LAYOUT MONOLITH: FAIL (parts run: 3) - pages        (inherited floors; PASS with wip/19-floors)
LAYOUTS19: FAIL (parts run: 6) - screens            (inherited floors; PASS with wip/19-floors)
SAME SCREENS: PASS (parts run: 2)
MANAGED SAME 19: PASS (parts run: 4)
SLOPLINT19: NOT RUN (sloplint.mjs missing)
SHOTS19: PASS (screens: 21)
SHOTS19: PASS (screens: 2)
SHOTS19: PASS (screens: 3)
```
Owner pictures re-taken on 731d9b3c in the same shots19 folder.
Commit: 731d9b3c fix(19-37): the palette in one :root rule (--monolith-l-*, --monolith-d-*), token blocks by var(); overflow clip

## Sloplint on 4aec693e (orchestrator): 0 FAIL, 0 REFLEX, 2 WARN; answered on c631bcf2

- WARN F3 (no text-wrap: balance on display heads): fixed. `text-wrap: balance` added to the ten h1/h2 rules (c631bcf2).
- WARN F7 (one container recipe on 19 selectors): kept on purpose. It is the layout's no-plates rule: every section,
  notice, figure row, empty state and flow panel drops today's plate (background, border, radius, shadow) and sits flat
  under a 2px black rule. That rule is the Monolith signature (mockup m: every block divided by a 2px rule, nothing boxed).
  Each selector overrides a different plate of today's CSS, so they cannot share one class without editing files this
  plan does not own.
- Re-run on c631bcf2: `LAYOUTS19: PASS (parts run: 1)` (--only own, scratch copy with 498b480e) and
  `LAYOUT MONOLITH: PASS (parts run: 1)` (--only home).
- Commit: c631bcf2 fix(19-37): headings balanced (text-wrap: balance)

## Dark accent (orchestrator, merged tree wip/19-integ-w6 c8c6d42e): 5e39bf08

Failures first:
- **The cause on w6 is not in this file.** On w6, Monolith's dark palette is not applied at all. `--lay-bg` reads the
  default dark `oklch(17% 0.008 60)`, not black. c878af0f (`fix(19-40)`) changed investor19.css's two default dark
  selectors to `...:not(.mode-console):not(.lay-nightdesk)`. That raises their specificity (0,6,1) above every layout's L6
  dark block (0,5,1, a form fixed by the L6 lint), so none of the nine light layouts draws its own dark variant on w6.
  The "1.40x" 4.2:1 line was the accent on that brown-black ground.
  Proposed one-line fix (investor19.css, not this plan's file; tried in a scratch copy only):
  `...:not(.mode-console):where(:not(.lay-nightdesk))` in both selectors keeps 19-40's skip at the old specificity.
  With it, Monolith dark is black again (probe: `--lay-bg #000000`, ground rgb(0, 0, 0)).
- LAYOUTS19 'honours appearance' does not catch this: default light vs default dark also switch --lay-bg.

Change here (5e39bf08): token `--lay-m-accent-ink` = `var(--lay-accent)` in (a) and `var(--lay-accent-on-dark)` in both (b)
blocks (19-26 L5: accent on dark grounds reads the on-dark token). The six text and ring uses read it: link hover, footer
link hover, the multiple "1.40x", the investment name hover, both focus rings. Fills (ladder, hold window) keep
--lay-accent. Light is unchanged.

Verify (base for LAYOUTS19 = w6 head; SAME SCREENS base = 4ff8b4fa, as the plan):
```
LAYOUTS19: PASS (parts run: 5)     (--only own,photos,facts,honours,contrast; w6 + this file)
LAYOUTS19: PASS (parts run: 5)     (the same; w6 + this file + the investor19 :where fix, scratch only)
SAME SCREENS: PASS (parts run: 2)  (P19_LAYOUT=monolith, investor-desktop,investor-phone; w6 + this file)
```

## Round 4 (orchestrator, on wip/19-integ-w10 289d985e): the header ring reads --ip-h-focus; 6bc26703

Failures first: none in this round. The ruling's `--only ...,keyboard` has no part of that name: the keyboard
assertions run inside `screens` (1280, light, frame screens), so they were run as `--only screens` on the ten frame screens.

RED (w10 289d985e, `--layouts monolith --only screens --screens home`): `LAYOUTS19: FAIL (parts run: 1) - screens`.
`keyboard: Ask me anything's ring is not the 2px solid ring in the header's focus colour ... "color":"rgb(0, 108, 149)",
"focus":"rgb(0, 126, 174)"` (the ring in --lay-accent, the header token --focus).

Change (6bc26703): `--ip-h-focus: var(--lay-accent)` in block (a), `var(--lay-accent-on-dark)` in both (b) blocks; the header
ring reads `var(--ip-h-focus)` (the same colour as before). Check not changed. Ring against the header ground: light
rgb(0, 108, 149) on white 5.87:1, dark rgb(91, 175, 220) on black 8.61:1 (floor 3:1).

Verify (6bc26703):
```
LAYOUTS19: PASS (parts run: 5)     (--layouts monolith --only own,photos,facts,honours,contrast)
LAYOUTS19: PASS (parts run: 1)     (--only screens, the ten frame screens: keyboard order, ring, Help by Enter and Space)
SAME SCREENS: PASS (parts run: 2)  (P19_LAYOUT=monolith, investor-desktop,investor-phone, base 4ff8b4fa)
```

## Commits

- caff2004 test(19-37): LAYOUT MONOLITH (home, pages, nophoto)
- e24944c9 feat(19-37): Monolith tokens (light and dark), mast, Home desktop and phone, no-photo arrangement, other pages, sign-in and flows
- 4f154242 fix(19-37): Home investment name links keep a 44px target on phones
- 6beb7656 fix(19-37): Home figures keep tabular lining numerals; Density reaches the space around the total
- (this commit) docs(19-37): SUMMARY
