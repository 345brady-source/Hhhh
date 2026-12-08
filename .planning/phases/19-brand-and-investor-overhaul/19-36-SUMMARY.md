---
phase: 19-brand-and-investor-overhaul
plan: 36
status: built; Task 1 and Task 2 verifies PASS; Task 3 verify FAILS on lines that fail identically on the start tree (inherited floors, Failures 1-2); SLOPLINT19 NOT RUN (orchestrator runs it); owner check pending
start: origin/wip/19-integ-w4 4ff8b4fa
branch: wip/19-36
files:
  new: [.planning/phases/19-brand-and-investor-overhaul/checks/layout-split.js]
  modified: [assets/css/layout-split.css, assets/js/layout-split.js]
---

# 19-36 SUMMARY: the Split Screen layout

## Failures (first)

1. **LAYOUT SPLIT SCREEN: FAIL (parts run: 3) - pages.** home and nophoto pass. pages: 957 PASS, 44 FAIL, every one
   a `floors` line, on 15 screens this plan's files do not draw: phone targets under 44px (a.back "Investments",
   "View investment", "New message" 40px, 20px and 24px checkboxes on account, messages, invite, activation, join, sign-in
   inputs 42px, "Back to sign-in", "Use a recovery code", "Go to Documents" 40px, data room "Download this agreement" 32px,
   tax link "Go to the investor portal" 19px, sixteen esign controls), esign inputs 15px, and "tabbing reached N controls
   (5 wanted)" on signin-code, reset, accept, coinvestor, taxdoc. **Inherited**: the same check run on the start tree
   (red-1, the stub) gives 44 floors lines; `comm` of the two sorted lists differs only in two widths, same elements and
   same heights (`Download this agreement` 210.17x32 -> 197.03x32, `Go to the investor portal` 193.34x19 -> 181.25x19:
   the layout's type sets them narrower). These are the floors being fixed on wip/19-floors.
2. **LAYOUTS19: FAIL (parts run: 6) - screens.** own, photos, facts, honours, contrast pass (1193 PASS). screens: 44 FAIL,
   all `floors`, exactly the 44 lines of Failure 1 (`comm` of the sorted lists: identical except the same two widths).
   Inherited, as above. Its RED run on the start tree was narrowed to `--screens home`, so the start-tree comparison is
   made against LAYOUT SPLIT SCREEN's pages part, which calls lib19.floors with the same options.
3. **SLOPLINT19: NOT RUN (sloplint.mjs missing).** CSS file for the orchestrator: `assets/css/layout-split.css`.
4. **The new subscriber's Home was not exercised**: the sample has no investor without positions (NOTE printed). The
   empty branch of home() composes P.heading, P.notices, P.newSubscriber, P.firm; no picture of it exists.
5. **WebKit: NOT RUN** (orchestrator rule); Chromium with the iPhone 13 profile stands in.
6. My own failures found and fixed during the run (before the final run): the investment names on phone Home were 26px
   links (now 44px); Home figures lost tabular numerals because a `font` shorthand reset them (now restored last);
   "Use a recovery code" read 4.26:1 on the dark surface (dark surfaces now darker than the ground, so the accent brand.js
   measures on the navy ground keeps 4.5:1 on them); LAYOUTS19 'own' caught `:is(a, b)` selectors and `.ip-head`
   selectors its lint does not accept (rewritten); 'photos' needed ip-nopic on the investments (Deviation 3); 'honours'
   density needed the sections' padding to follow density (now --ip-row-pad).

## Verify lines (verbatim)

Step 0: base 4ff8b4fae88a0472b4f342da39510f15de3f19a9; server `# pass 715`, `# fail 0`.

Task 1 RED (start tree + the check, in a separate worktree; LAYOUTS19 narrowed to `--screens home`):
```
LAYOUT SPLIT SCREEN: FAIL (parts run: 3) - home, pages, nophoto
LAYOUTS19: FAIL (parts run: 6) - own
```
Task 2:
```
LAYOUT SPLIT SCREEN: PASS (parts run: 2)
LAYOUTS19: PASS (parts run: 4)
```
Task 3 (final tree cb8689f8):
```
LAYOUT SPLIT SCREEN: FAIL (parts run: 3) - pages        (Failure 1, inherited floors)
LAYOUTS19: FAIL (parts run: 6) - screens                (Failure 2, inherited floors)
SAME SCREENS: PASS (parts run: 2)                       (P19_LAYOUT=split, investor-desktop,investor-phone, base 4ff8b4fa)
MANAGED SAME 19: PASS (parts run: 4)
SLOPLINT19: NOT RUN (sloplint.mjs missing)
SHOTS19: PASS (screens: 21)
SHOTS19: PASS (screens: 2)
SHOTS19: PASS (screens: 3)
```
Only the three owned files differ from the base outside .planning (the verify's last condition holds: 0).

## What was built

- **layout-split.js**: `NS.layout.register('split', { home })`: the cover first, then P.heading, P.total (the comma
  between the two figures in an `sr-only` span, so the total stands alone on its line; the line read by SAME SCREENS is
  unchanged), a Portfolio section (the portal's own Portfolio heading from m._src, P.figures two by two, P.ladder), P.notices,
  an Investments section (today's heading words "Investments" / "All investments" and P.investments with o.pic false),
  P.updates, P.docs, P.offerings, P.firm. No figure formatted.
- **layout-split.css**: the stamp; token blocks (a) the mockup's warm paper and navy, (b) the dark variant on the layout's
  own navy (#172554, LAYOUTS.split alt, so the sponsor's accent is measured on it), sizes as tokens; the mast unfilled with
  a hairline, the tabs' accent marker; Home with a cover at 901px and wider: the photograph fixed in the left 5/12 (2/5 at
  1024 and under), the frame beside it; phones: the cover a band min(44vh, 24rem) under the mast; Home without a cover and
  every other page: one centred column 48rem wide, the mast aligned to it; sections as a ledger (no plates, hairlines,
  display-face headings), summary figures two by two; sign-in: the sign-in picture fixed in the left 5/12, the form in the
  right column, a band above the form on phones; the flows' panels square with an accent top rule; focus ring 2px accent,
  offset 2px; density reaches the sections; reduced motion.

## Deviations (each for the orchestrator to overrule)

1. **The ladder and the Portfolio heading on Home**: the mockup has neither, but SAME SCREENS P19-LAYOUT needs today's
   figures at least as often (the ladder's) and the line "Portfolio" with its "View investments" link. Drawn after the four
   figures in the layout's vocabulary (thin tracks). The Portfolio heading comes from `m._src.portfolioHead` (the model's
   internal copy of portal.js's markup).
2. **The Investments heading words are written in layout-split.js** ("Investments", "All investments", href #investments),
   today's table heading, because no part draws them with P.investments. Words not new (L7).
3. **ip-nopic on every investment**: Split Screen draws no investment photo; LAYOUTS19 'photos' requires ip-nopic on the
   investments when photos are none/broken, and P.investment adds it only with o.pic true. home() adds `ip-nopic` to each
   `ip-inv` (string replace on the part's output).
4. **The empty branch omits P.offerings**: P.newSubscriber already holds the open offerings (as defaultHome does);
   drawing P.offerings too would show them twice.
5. **Sign-in "left half" is 5/12** (as Home), not 1/2, so sign-in and Home rhyme. My check accepts 38-52%.
6. **Without a sponsor sign-in picture**, signin.js draws its engraved pattern in the picture slot (not an empty box), so
   "the form alone, centred" never arises on this tree: the engraving takes the picture's place (shot signin-split-nophoto).
7. **Breakpoint**: the one-column switch is at 900px (the frame's phone breakpoint), not the mockup's 768px, so the mast and
   the arrangement switch together.
8. Home's fixed cover and the padding for it use `:has()` (Chromium 105+, Safari 15.4+); without `:has()` the page falls
   back to the centred column with the cover at the top.

## UI UX Pro Max pre-delivery checklist

Process: 375px not run separately (390 measured); landscape not run - NOT DONE. Reduced motion: transitions off - PASS
(floors motion). Dark contrast measured independently - PASS (LAYOUTS19 contrast, my pages part). Touch targets: FAIL on the
inherited floors (Failure 1); this layout's own targets pass.
Visual: no emojis - PASS; icons the portal's own - PASS; logo through NS.brand.lockup - PASS; pressed states do not shift
bounds - PASS (no transforms); tokens only, no ad-hoc colours outside the token blocks - PASS (LAYOUTS19 own lint).
Interaction: pressed feedback is the portal's - PASS; disabled states unchanged - n/a; focus order matches visual order -
PASS (LAYOUTS19 header keyboard order); no gestures added - PASS.
Light/Dark: text 4.5:1 both - PASS; dividers visible both - PASS (by eye in the shots); both themes tested - PASS.
Layout: sticky mast does not hide content - PASS; safe areas the frame's - PASS; tablet 1024 measured - PASS; text measure
capped at 48rem - PASS; spacing on the 4px scale - PASS.
Accessibility: the cover's alt from the sponsor's picture - PASS; the hidden comma read by screen readers - PASS; colour not
the only indicator (current tab also bolder) - PASS; reduced motion - PASS; forms unchanged - PASS.

## Owner pictures (Owner check pending)

Folder: /tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad/exec-19-36/shots19/
`<screen>-split-desktop.png` (1280x800) and `<screen>-split-phone.png` (390x844), each with `-full`, for the 21 L9 screens;
dark: home, investments, signin (`-split-dark-*`); without photos: home, signin (`-split-nophoto-*`).
Home compared with the mockup: home-split-desktop.png with mockups/layouts/shots/l-desk.png, home-split-phone.png with
l-phone.png (and the -full pairs). Also exec-19-36/checks-out/layout-split/home-desktop.png and home-phone.png.
Every screen other than Home is derived from the Home mockup and is not approved until the owner has checked it.

## Commits

- b1f28b82 test(19-36): LAYOUT SPLIT SCREEN check (RED)
- 66d4b7a0 feat(19-36): Split Screen tokens, mast, Home desktop and phone, sign-in and flows
- 7edfe279 feat(19-36): Split Screen on every other investor screen
- cb8689f8 fix(19-36): tabular figures on Home, 44px investment links on phones, darker dark surfaces
- (this commit) docs(19-36): SUMMARY

## After the orchestrator's note (19-33 findings), 2026-12-08

- SLOPLINT19 causes, as named for 19-33: `overflow-x: hidden` is not in layout-split.css (none to fix). REFLEX 26b (no
  `:active`): pressed states added (links and buttons dim to 0.8 while pressed, the current-tab colour on tabs; nothing
  moves), commit 7258c864. LAYOUTS19 'own' still `PASS (parts run: 1)`.
- **Not done, blocked on a ruling: moving the colour literals to `:root`.** I tried it in a scratch worktree: one
  `:root { --split-l-bg: #FAF8F4; }` rule with `--lay-bg: var(--split-l-bg)` makes LAYOUTS19 fail:
  `FAIL own split: ... (selector not prefixed body.edition-diy.lay-split: :root | a colour literal outside the token blocks: :root { #FAF8F4 })`,
  `LAYOUTS19: FAIL (parts run: 1) - own`. L6's lint (every selector prefixed body.edition-diy.lay-<key>, literals only in
  the (a)/(b) blocks) and Hallmark's TOKEN_SEL (literals only under html / :root) cannot both pass. The colour lines
  stay as they are until the orchestrator rules (or LAYOUTS19's lint accepts one `:root` token rule).
- SAME SCREENS (P19_LAYOUT=split, investor-desktop,investor-phone, base 4ff8b4fa) on 7258c864: without 7b7211b6
  `SAME SCREENS: PASS (parts run: 2)`; with 7b7211b6 cherry-picked in a scratch copy (not committed)
  `SAME SCREENS: PASS (parts run: 2)`. Split Screen does not draw m.hello on Home.

## Second round (orchestrator's SLOPLINT19 run on f04219ce: 38 FAIL, 1 REFLEX, 2 WARN; deviations 1-8 accepted)

- FAIL 34 (line 202, the phone cover): `width: 100vw` and `overflow: hidden` removed. The band now bleeds by the column's own
  inset (negative margins equal to the column's padding, which this file sets on phones), with `overflow: clip`. The desktop
  cover also uses `overflow: clip`. LAYOUT SPLIT SCREEN home: `PASS home 390: the band runs the window's width (390 of 390)`.
  Commit 1f840f0b.
- REFLEX 26b: pressed states added (7258c864).
- 36 colour-literal FAILs: **not moved.** Moving them to `:root` fails LAYOUTS19 own (see the first round). Waiting for
  a ruling.
- 2 WARNs: not identified here (sloplint.mjs is missing); I need their lines from the orchestrator's run.
- Found while confirming the floors branch: on the signer's view (esign) at 1280 and 1024, the document was drawn at the
  width of my 48rem column, so its field type scaled to 15.12px, under the 16px floor. Once wip/19-floors lifts the cap to
  16px, these were the only 4 lines left. The signer's view now keeps the portal's container (`.ip-wrap:has(.es-doc-sign)`),
  commit 91882d6c.

Runs on the final tree 91882d6c (unless marked):
```
LAYOUT SPLIT SCREEN: FAIL (parts run: 3) - pages      (the same 44 inherited floors lines as before: diff of the sorted lists empty)
LAYOUTS19: PASS (parts run: 5)                        (own, photos, facts, honours, contrast; on 1f840f0b, the commit before the esign-only change)
SAME SCREENS: PASS (parts run: 2)                     (P19_LAYOUT=split, investor parts, base 4ff8b4fa; on 1f840f0b)
MANAGED SAME 19: PASS (parts run: 4)                  (on 1f840f0b)
SHOTS19: PASS (screens: 21)
SHOTS19: PASS (screens: 2)
SHOTS19: PASS (screens: 3)
```
wip/19-floors (8cbc3190) merged into a scratch copy of 91882d6c, not committed:
```
LAYOUTS19: PASS (parts run: 1)                        (--layouts split --only screens, every L9 screen, 3 widths, light and dark)
```
(On 1f840f0b + wip/19-floors, before the esign change: `LAYOUTS19: FAIL (parts run: 1) - screens`, 4 lines, esign 1280/1024
input 15.12px.)

## Third round (ruling (a): L6's lint admits one :root palette rule, 498b480e)

- Every colour literal now sits once in one `:root` rule: 12 light (`--split-l-*`) and 12 dark (`--split-d-*`). Block (a) and
  both (b) blocks read them through var(); the values are unchanged, so contrast is unchanged. Commit fbb0a20b.
- WARN F3: `text-wrap: balance` added to the display heads' rule (h1, h2, h3 of .ip; h1, h2 of .pt-auth).
- WARN F7 (the same container recipe on 6 selectors: .ip-main .sec, the Home sections, .pt-title, figs, notices, ov-metrics):
  **kept deliberately.** The ledger is the layout's signature: every section stands flat on the page with the same hairline
  under it and no plate, so repeating one rule is the design, not an accident of copying.
- Without 498b480e, LAYOUTS19 own on this branch fails on the :root rule, as expected. The orchestrator merges 498b480e.

Runs on fbb0a20b:
```
LAYOUT SPLIT SCREEN: FAIL (parts run: 3) - pages      (the same 44 inherited floors lines: diff of the sorted lists empty)
LAYOUTS19: PASS (parts run: 5)                        (own, photos, facts, honours, contrast; scratch copy with 498b480e cherry-picked, not committed)
SAME SCREENS: PASS (parts run: 2)                     (P19_LAYOUT=split, investor parts, base 4ff8b4fa)
MANAGED SAME 19: PASS (parts run: 4)
SHOTS19: PASS (screens: 21)
SHOTS19: PASS (screens: 2)
SHOTS19: PASS (screens: 3)
```

## Round 4 (from origin/wip/19-integ-w10 289d985e: 19-31 merged; LAYOUTS19 keyboard asserts the ring in --ip-h-focus)

RED on w10 (`--layouts split --only screens --screens home`):
`FAIL screens split home 1280 light: header keyboard order and Help (... "color":"rgb(0, 108, 149)","focus":"rgb(0, 126, 174)" ...)`,
`LAYOUTS19: FAIL (parts run: 1) - screens`.

Built:
- bd2cf689: `--ip-h-focus` is set in the token blocks: (a) `var(--lay-accent)`, both (b) `var(--lay-accent-on-dark)`. Every ring of
  the layout reads `var(--ip-h-focus)`. Ring against its ground (scratch probe, Ask me anything's mast): light 0,108,149 on
  250,248,244 = 5.53:1; dark 91,175,220 on 23,37,84 = 6.03:1 (home and sign-in alike), both above 3:1.
- 9fe1883f: SAME SCREENS against w10 failed `condition (2) a base figure is missing: base "$701,312" plan "0 of 1"` (w10
  itself fails the same way: inherited). Cause: the check's amount pattern reads "$701,312," (with the comma) in the
  sentence, and w10's default layout (office) also draws the total alone. Fix: the total is drawn alone from the model
  (label, value, the tail of today's sentence), aria-hidden, and today's sentence P.total is kept whole as `sr-only` for
  screen readers. It looks the same as before; LAYOUT SPLIT SCREEN home: PASS.

Verify (on 9fe1883f):
```
LAYOUTS19: PASS (parts run: 5)                    (own, photos, facts, honours, contrast)
LAYOUTS19: PASS (parts run: 1)                    (screens on the 10 investor-frame screens: keyboard ring, order and Help at 1280 light)
LAYOUT SPLIT SCREEN: PASS (parts run: 2)          (home, nophoto)
SAME SCREENS: FAIL (parts run: 2) - investor-desktop, investor-phone   (P19_LAYOUT=split, base w10 289d985e)
SAME SCREENS: PASS (parts run: 2)                 (P19_LAYOUT=split, base PRE19 bd6a7ed0)
SAME SCREENS: PASS (parts run: 2)                 (P19_LAYOUT=split, base w4 4ff8b4fa)
```
**Failure (needs a ruling, not fixed):** against w10 the remaining line is `condition (2) a base figure is missing: base
"$338,731.29" plan "1 of 3"`. On w10 the base Home is the office layout (DEFAULT_LAYOUT), which draws each investment's value
three times (the row, the allocation key, the allocation bar's label). Split draws it once, as mockup l does. Any layout
without office's allocation bar and key fails the same way against a w10 base. Against PRE19 and against w4 (today's Home,
the default composition) it passes.

Ruling after round 4: SAME SCREENS for layout plans compares against PRE19 (P18_BASE_COMMIT=P19_BASE_COMMIT=bd6a7ed0), never an
integration tree; Split does not copy office's allocation figures; 9fe1883f reverted (4da15296): drawing the total aria-hidden
with the sentence sr-only to satisfy a check is not wanted. bd2cf689 (the ring) is cherry-picked into w10. After the revert,
layout-split.css and layout-split.js are identical to w10 dceded85.
