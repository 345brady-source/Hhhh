---
phase: 18-ui-overhaul
plan: 06
subsystem: sponsor console frame, help entry
tags: [ui, console, help, regal-look, D-04, C1, C3]
requires: [18-02, 18-03]
provides: [console top bar, .help-entry in the console, navy rail, phone strip, CONSOLE FRAME check]
affects: [assets/js/console.js, assets/js/help.js, assets/js/app.js, assets/css/console.css, help-chat.js, help-preview.js]
tech-stack:
  added: []
  patterns: [top bar as .cs-bar inside .cs > .cs-nav, absolute on desktop / grid rows on phone; consoleBar.unshift for DOM order]
key-files:
  created: [.planning/phases/18-ui-overhaul/checks/look-console-frame.js]
  modified: [assets/js/console.js, assets/js/help.js, assets/js/app.js, assets/css/console.css, .planning/phases/07-help-chatbot/checks/help-chat.js, .planning/phases/07-help-chatbot/checks/help-preview.js]
decisions:
  - "Menu count badge weight 600 (spec's semibold), not the mockup's 700 (c.css:117)"
  - "Generated mark in the bar takes the firm's dark mark tokens from brand.derive(t).dark, set inline on .cs-client by shell()"
  - "Desktop rail menu is sticky and scrolls inside itself when taller than the window (23 items do not fit 800px)"
metrics:
  completed: 2026-12-06
  server_tests: "623 = base 623 + 0 declared"
status: both real failures fixed under orchestrator decisions D-orch-18-06-1/-2; named steps rerun green; the full gate18 was stopped at the 2-hour limit and runs once on the merged tree before 18-12; owner check pending
---

# Phase 18 Plan 06: the regal console frame and "Ask me anything" Summary

Navy 76px top bar (lockup with domain, then, self-serve only, the "Ask me anything" engraved field and the bell), navy 256px
sticky rail with sky group names, sky count badges and a sky current marker; on phones three navy rows with the menu as a
sideways strip in its own box. The Ask control is `button.help-entry[data-action=help-open]` and opens the same Help
dialog, whose field now reads "Ask me anything" (C3).

## Update after the orchestrator's decisions (2026-12-06)

- **D-orch-18-06-1 (orchestrator):** WALK3 deliver-desktop is fixed in the product, in its smallest form. In
  taxdocs-ui.js's `act()`, after the final redraw: when the Deliver refusal is shown, that reason (`#view
  .tx-note.is-stop[role="alert"]`) is brought into view with `scrollIntoView({ block: 'nearest' })` (3 lines, no wording or
  other behaviour change). console.css gives it `scroll-margin-bottom: 72px` under `body.has-demo`, which clears the demo
  bar's box (16px + 40px + room). The demo bar did not move, SCREEN EDGES was not re-recorded, and the 48px padding is kept.
  **taxdocs-ui.js is outside this plan's file list and was changed at the orchestrator's direction.**
  RED: O/walk3-rerun.txt (`FAIL deliver-desktop the reason is on screen where the button was pressed, not covered ::
  {"alert":[721,767],…,"seen":false}` / `WALK3 FIXES: FAIL (parts run: 1) - deliver-desktop`). GREEN part:
  O/walk3-green-part.txt (`PASS deliver-desktop the reason is on screen where the button was pressed, not covered` /
  `WALK3 FIXES: PASS (parts run: 1)`).
- **D-orch-18-06-2 (orchestrator):** §6.1's column width wins. In 18-04's look-esign.js, the signer part at 1280 now
  compares relative to the drawn page (new `samePlaces`). The page keeps the base's aspect ratio (height within 0.5px of the
  base ratio at this width). Each box's x and width, as a fraction of the page width, and its y and height, as a fraction
  of the page height, equal the base's within the equivalent of 0.5px at the size drawn. The phone, the editor part and
  every other part keep `sameBoxes` (absolute, 0.5px).
  Proofs (O/esign-proofs.txt):
  - 18-04's own tree (main c03b0f69 against edfa3457, with the changed check): `ESIGN LOOK: PASS (parts run: 1)` (--only signer).
  - Wrong case (this tree, one field box per page nudged 3px with `translate`): `ESIGN LOOK: FAIL (parts run: 1) - signer`.
    The envelope preview line reads `base 252.94,501.83,263.05,24.28 on 860x1112.94, this tree 247.11,484.31,253.88,23.42 on
    830x1074.11` (244.11 expected); all four desktop views fail, and the phone fails too.
  - This tree: PASS (below).
- **Named steps rerun with gate18's settings** (check_env, base tree from edfa3457) into O/gate/ by
  /tmp/claude-0/s/873681407571/scratchpad/tools/rest2.sh (O/rest2.txt), as produced:
```
walk3-fixes.js: WALK3 FIXES: PASS (parts run: 9)
taxdocs-flow.js: TAXDOCS FLOW: PASS (parts run: 14)
screen-edges.js: SCREEN EDGES: PASS (parts run: 5)
look-esign.js: ESIGN LOOK: PASS (parts run: 4)
look-console-frame.js: CONSOLE FRAME: PASS (parts run: 4)
same-screens.js: SAME SCREENS: PASS (parts run: 11)
```
  These six files hold no FAIL lines; CONSOLE FRAME printed the WebKit NOTE. The full gate was not rerun (orchestrator: it
  runs once on the merged tree before 18-12). Still open, not this plan: TWO PERSONS and AGREEMENT NAME NOT RUN, MEASURE
  pins.json hash (missing owner files); sloplint18 not run (owner).

## Failures first (as first reported, before the decisions above)

1. **WALK3 FIXES (9): FAIL, deliver-desktop. Real, caused by this plan, not fixed.** On the Tax documents batch page at
   1280x800, pressing "Deliver 2" before the contact is saved shows "Before delivering, save the Contact for tax documents…"
   at y 721-767. The floating demo bar (the preview tool, box 16,744 704x40) covers it. The check: "the reason is on screen
   where the button was pressed, not covered". The rerun gave the same numbers (O/walk3-rerun.txt), so it is not timing.
   - Cause: the frame of §6.1 places page content 96px lower than before (the 76px top bar, and 48px top padding where
     there was 28px). The page never scrolls the reason into view; on the old layout it happened to land above the bar.
   - Why it is not fixed here: every fix is outside this plan's files or its rules. (a) taxdocs-ui.js could bring the reason
     into view (a behaviour change in another plan's file). (b) The demo bar could move, but its box is pinned by SCREEN
     EDGES bar-desktop's fixture, which this plan must not re-record. (c) Less top padding would break the spec's 48px,
     and even 28px still leaves the reason under the bar (bottom 747 > 744).
   - Picture: SCRATCH/exec-18-06/screens/walk3-deliver-desktop-covered.png. A decision is needed (orchestrator / owner).
2. **ESIGN LOOK (18-04's check, arrived with the main merge): FAIL, signer desktop. Caused by this plan's frame widths.**
   The sender's envelope Document preview scales to the console's content column. At 1280 that column is now
   1280-256-56-56 = 912px; on the base it was 1280-236-32-32 = 980px. So the page draws at 830x1074 where the base drew
   860x1113. Every field box is scaled by the same factor (box 1 x 244.11/252.94 = 0.9651, page 830/860 = 0.9651); the
   positions relative to the page are unchanged. The check (PC-18-04-2) demands absolute positions within 0.5px and the
   same page size, so it fails. Phone passes. The check belongs to 18-04 and was not edited. A decision is needed: compare
   relative to the page, or keep the page width against §6.1's column.
3. **The closing gate did not finish.** `GATE_OUT=O GATE18_PHASES="08 09 10 11" bash gate18.sh` was stopped at the 2-hour
   background limit while it ran SAME SCREENS, its last step. No GATE_EXIT line exists. Every earlier step ran; their lines
   are below. The unfinished steps were then run with gate18's own settings (check_env, the gate's base tree from
   edfa3457) into O/gate/ by /tmp/claude-0/s/873681407571/scratchpad/tools/rest.sh: BRAND MARKS, ESIGN LOOK, SAME SCREENS.
4. **Missing owner file (known, not this plan): TWO PERSONS and AGREEMENT NAME: NOT RUN** ("the first agreement is missing
   (SCRATCH/real-agreement/agreement.pdf)"). **MEASURE: FAIL** only on "pins.json … differs from its recorded hash (now
   8eae05dacb15)" (stale backup); 0 other FAIL lines in owner.txt.
5. **BRAND MARKS** failed in the gate run on case "report" (known check flaw, base contains 18-03). After merging main
   (the fix) it was rerun into O/gate/brand-marks.txt: `BRAND MARKS: PASS (cases run: 10)`.
6. **sloplint18 not run** (owner: Hallmark/sloplint not installed, owner decides). The DOMs it would read are saved:
   O/dom/{diy,managed}-{console,console-investors}-{1280,390}.html (8 files). Task 3's verify cannot pass while it requires
   `SLOPLINT18: PASS`.

## What was built

- help.js: the consoleBar entry is `<button class="help-entry" type="button" data-action="help-open" aria-haspopup="dialog">`
  + `U.icon('search')` (aria-hidden) + `<span>Ask me anything</span>`, registered with `NS.hooks.consoleBar.unshift`
  (invitations.js, the bell, loads first), so the DOM order is lockup, Ask, bell with no CSS `order`. The dialog field's
  aria-label and placeholder are "Ask me anything" (C3). The header comment and one comment are updated. The investor
  footer Help is untouched (18-09).
- app.js: `ICONS.search` = `<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>` (§7.13). Nothing else.
- console.js shell(): `.cs > .cs-nav` now holds `.cs-bar` (`.cs-client` + the consoleBar hooks) then `nav`. pinMenu is
  unchanged and measures the same thing (nav's top below .cs-nav's top, nav's height). `.cs-client` carries the firm's
  dark mark tokens (`B.derive(t).dark['mark-p'|'mark-a'|'mark-ink']`) inline, so a generated mark reads on navy.
- console.css: the top bar (absolute over the 76px the frame keeps at its top on ≥901px; grid rows on ≤900px); the Ask
  control (italic Brygada 16px in --color-on-night-2, 1px currentColor underline, hover/pressed --color-on-night, focus
  2px --color-focus-night offset 2px, no outline transition); the bell as a 44x44 icon button on navy (diy.css's absolute
  placement overridden from console.css); the rail (256px, Ysabeau SC 14px sky group names, 16px items on 36px rows with
  an ::after hit area to 44px, current night-2 / on-night / 600 / 3px sky marker, sky count badges with navy figures at
  600); main on --color-paper with 48px top, 56px sides, 80px bottom (104px with the demo bar, unchanged), the column at
  most 1120px centred through `max(56px, (100% - 1120px) / 2)` side padding. Phone: lockup + bell, Ask full width 44px,
  the menu strip (overflow-x in its own box, hidden scrollbar, 40px right fade mask, a 40px end spacer, current
  underlined 3px sky, 48px items). The ≤640 pin rule on --cs-nav-lift / --cs-nav-pin is unchanged. The operator bar and
  the preview bar are on navy (colours only, same boxes); the phone demo strip is on navy. The SCREEN EDGES desktop
  fixture is unchanged.

## RED outputs (as produced)

Task 1, O/red-1a.txt (`look-console-frame.js --only desktop`, start tree):
```
FAIL desktop .cs > .cs-nav holds the top bar (.cs-bar, with the lockup and the bar hooks) and nav :: {"bar":false,"nav":true,"client":false,"hooks":false}
FAIL desktop the top bar is full width and 76px tall (none; window 1280) :: {"bar":null,...}
FAIL desktop the top bar is navy (--color-night) :: {"bg":"","night":"rgb(13, 27, 42)"}
FAIL desktop exactly one .help-entry on the page (0) :: 0
CONSOLE FRAME: FAIL (parts run: 1) - desktop
```
Task 1, O/red-1b.txt (`help-chat.js --only nosrv-desktop,answers-desktop`, start tree):
```
FAIL nosrv-desktop exactly one Ask me anything control (button.help-entry, aria-haspopup dialog, its icon hidden) is on the page, in the console top bar :: [{"text":"Help","tag":"BUTTON","inNav":true,"entry":false,"inBar":false,"icon":false,...}]
FAIL nosrv-desktop it says exactly "Ask me anything" :: Help
FAIL answers-desktop the field's label and placeholder are "Ask me anything" :: {"label":"Ask a question","hint":"Ask a question",...}
HELP CHAT: FAIL (parts run: 2) - nosrv-desktop, answers-desktop
```
Task 2, O/red-2.txt (`--only phone,managed,keys`, tree Task 1 left):
```
FAIL phone row 1: the lockup and the bell side by side, the bell 44x44 at the right (44x44) :: {"client":{"l":16,...,"w":0,...},"bell":{"l":384,...}}
FAIL phone row 2: .help-entry full width under row 1, 44px tall (40-360 x 40)
FAIL phone a mask fades the strip's right 40px :: none
FAIL phone the current item is underlined 3px in --color-sky
FAIL phone every control in the frame is 44px or more :: [{"what":"Ask me anything","h":40,...},{"what":"Overview","h":40,...}...]
FAIL phone scrolled to its end, the last item ("Team") is whole and clear of the fade (374 <= 334)
FAIL managed the rail is navy and 256px wide (236)
FAIL managed group names are Ysabeau SC 14px in --color-sky :: {"family":"\"Ysabeau Office\"...","size":"12px",...}
CONSOLE FRAME: FAIL (parts run: 3) - phone, managed
```
The keys part passed on Task 1's tree: Task 1 already delivered the DOM order, the focus ring and the opening by keys.
A first run (O/red-2-first-regex.txt) showed keys failing, but only on its CSS-order regex (see Deviation 3), so that
failure was not real.

## Verify lines

- Task 1: `CONSOLE FRAME: PASS (parts run: 1)` (O/t1a.txt), `HELP CHAT: PASS (parts run: 2)` (O/t1b.txt); help.js has no
  `class="cs-help"` and no "Ask a question", and has `class="help-entry"`. All conditions held (VERIFY1-OK).
- Task 2: red-2 grep holds; `CONSOLE FRAME: PASS (parts run: 4)` with `NOTE WebKit not run: …` (O/t2.txt); the
  screen-edges-bar-desktop-base.json diff against edfa3457 is empty (VERIFY2-OK).
- Task 3 (pieces; the full verify cannot pass, see Failures): look check with LOOK18_DOM saved 8 DOMs and ended
  `CONSOLE FRAME: PASS (parts run: 4)` (O/look-dom.txt); `HELP SCREENS: PASS (parts run: 1)` on the base archive and on
  this tree, and `cmp` of the two help-screens/console-menu.txt files is identical (MENU-SAME); help-chat.js `check(`
  count 121 >= base 118; `consoleBar.unshift` present; no `order:` in frame rules; index.html, portal.html, diy.html
  unchanged.

Gate lines (O/gate.txt, stopped before its end; GATE FAIL lines and the plan-named steps):
```
GATE ok   server tests 623 = base 623 + 0 declared
GATE FAIL TWO PERSONS            (NOT RUN: owner's agreement PDF missing)
GATE FAIL MEASURE                (pins.json hash: stale backup)
GATE FAIL AGREEMENT NAME         (NOT RUN: owner's agreement PDF missing)
GATE ok   WAYS OUT (7)
GATE ok   HELP CHAT (10)         (gate/helpchat.txt: HELP CHAT: PASS (parts run: 10))
GATE ok   SCREEN EDGES (5)
GATE FAIL WALK3 FIXES (9)        (deliver-desktop, real, Failure 1)
GATE ok   HELP PREVIEW (6)
GATE ok   AML RECORD (7)
GATE ok   FORMD FLOW
GATE ok   TAXDOCS FLOW
GATE ok   BOOKS FLOW
GATE ok   PHONE LAYOUT DESKTOP vs base
GATE FAIL BRAND MARKS            (known check flaw; PASS (cases run: 10) after the main merge)
GATE ok   CONSOLE FRAME
GATE ok   FOUNDATION LOOK
GATE ok   REPORTS LOOK
(stopped at the 2-hour limit during SAME SCREENS)
```
Last 40 lines of O/gate.txt as produced (all `GATE ok` from DIST FLOW through PHONE LAYOUT DESKTOP vs base), then:
```
GATE FAIL BRAND MARKS
  brand-marks.js: the last line should be: BRAND MARKS: PASS (cases run: 10)
  brand-marks.js: the last line was:       BRAND MARKS: FAIL (cases run: 10) - report
GATE ok   CONSOLE FRAME
GATE ok   FOUNDATION LOOK
GATE ok   REPORTS LOOK
```
Steps run afterwards with gate settings on the merged tree (O/rest.txt):
```
brand-marks: BRAND MARKS: PASS (cases run: 10)
look-esign: ESIGN LOOK: FAIL (parts run: 4) - signer
same-screens: SAME SCREENS: PASS (parts run: 11)
```
All other reference, phase 12-16 and 08-11 steps ended `GATE ok` (125 gate lines; the only GATE FAIL lines are listed above).

## HELP CHAT assertions changed (old -> new)

| Part | Old | New |
|------|-----|-----|
| nosrv-desktop | exactly one Help control … in the console bar (`inNav && BUTTON`) | exactly one Ask me anything control (button.help-entry, aria-haspopup dialog, icon aria-hidden) in the console top bar (`inNav && BUTTON && entry && icon && inBar`) |
| nosrv-desktop | it says exactly "Help" | it says exactly "Ask me anything" |
| nosrv-desktop | (none) | added: Enter, then Space, on the focused control each open the same dialog (heading and the one sentence, no field); Escape closes it, page unchanged (4 checks) |
| refused-desktop / refused-phone (refusedPart) | field "Ask a question" (label and placeholder) | field "Ask me anything" (label and placeholder); max 500, autocomplete off, enterkeyhint send, type text, Send unchanged |
| answers-desktop | (no field assertion) | added: the field's label and placeholder are "Ask me anything" (1 check) |
| nosrv-phone | exactly one Help control, in the console bar, saying "Help" | exactly one Ask me anything control (button.help-entry), in the console top bar, saying "Ask me anything" |
| nosrv-phone | it is in the bar's first row, to the left of the bell (`.cs-help`) | it is in its own row under the firm row (firm name and bell), full width (`.help-entry`) |
| managed | classes: `.cs-help, .pt-foot-help, .dlg-help, [class^="help-"], [class*=" help-"]` = 0 | same list plus `.help-entry` = 0 |
| header / shots | "presses Help", "Help in the bar's first row", "-bar.png … Help in its bar" | wording for Ask me anything |

Part count 10 unchanged; `check(` count 118 -> 121; the managed part still proves zero help controls, zero help actions,
zero help forms and zero help- classes. help-preview.js line 302: `field "Ask a question"` / `label === 'Ask a question'`
-> `"Ask me anything"`, nothing else in that file.

## Deviations from Plan

1. **[Plan anchor] answers-desktop field assertion.** The plan says answers-desktop asserts the field. The existing
   assertion lives in refusedPart (help-chat.js line 366, run by refused-desktop and refused-phone), so that line was
   changed (C3) and one field check was added to answers-desktop so the plan's RED holds.
2. **[Rule 3] Pointer in the look check.** T.sample leaves the mouse over the bar, so the Ask control was measured in its
   hover colour. The check now moves the pointer onto the content before measuring (desktop).
3. **[Check regex] The plan's verify regex for CSS `order`** (`[^-]order *:`) also matches `border:` (b + order:). So the
   Ask control and bell rules use border longhands (border-width/style/color), which render the same. look-console-frame.js
   uses `[{;\s]order\s*:` (any `order` property, no false hit). Computed `order` is also asserted to be 0.
4. **[Rule 2] Sticky rail scrolls inside itself.** 23 menu items (~1000px) do not fit an 800px window. A sticky rail
   alone would hide the lower items on long pages, so the sticky nav gets `max-height: calc(100vh - 32px)` and
   `overflow-y: auto`, with room kept for the demo bar.
5. **Focus ring on rail items stays inset (offset -2px, as before), in --color-focus-night.** The rows fill the rail's
   scroll box, and an outset ring would be clipped.
6. **Phone focus order vs seen order.** §6.1 puts the Ask control in row 2 under the bell, while W-3 fixes the DOM as
   lockup, Ask, bell (no `order`). The rows are placed by grid lines, so on ≤900px Tab goes Ask (row 2) before the bell
   (row 1). The keys part asserts the seen order at 1280, where they match.
7. **Bell styling landed in Task 1** (needed to place it at the bar's right for the desktop part).
8. **Task 2's CSS was committed in a save commit** (971a3e57 "wip(18-06): save"). The feat commit attempt found nothing
   left to commit, and no history was rewritten (no force).
9. **Preview bar note kept light:** `.pvbar.pvbar-note` (the "browser is not letting the portal save" alert) keeps its
   light band and warning icon; only the regular preview bar is navy.
10. **Merges (orchestrator):** origin/claude/trusting-lovelace-14uut5 merged twice (normal merges, no rebase):
    82d6fe1b (main 8d185275; it brought only 18-03-SUMMARY.md, since emails-page.js's C6/C7 change was already in the
    base) and aee49865. The latter's message names 08a15612, but the fetched tip was c03b0f69, which also holds 18-04
    (esign.css, look-esign.js, same-screens.js, base-vs-plan.sh). base-commit.txt stays edfa3457.

11. **[Orchestrator D-orch-18-06-1] taxdocs-ui.js** (out of the plan's list): 3 lines in `act()`, plus one console.css rule.
12. **[Orchestrator D-orch-18-06-2] look-esign.js** (18-04's check, out of the plan's list): signer desktop compared
    relative to the page (`samePlaces`), header comment updated; no other part changed.

## Not done / left for others

- diy.css still holds the dead `.cs-help` rules (lines ~289-324, 366). diy.css is not in this plan's files.
- On the phone strip the current item is not scrolled into view (as before this plan).

## Screenshots (SCRATCH = /tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad)

SCRATCH/exec-18-06/screens/:
- console-overview-1280.png: navy top bar (lockup, domain, Ask me anything, bell), navy rail with sky group names and a
  sky count on AML/KYC, Overview current with the sky marker; Setup panel on the cool-white page.
- console-investors-1280.png, console-overview-1920.png: at 1920 the column stays 1120px, centred, gutters grow.
- console-overview-390.png: demo strip on navy, row 1 lockup and bell, row 2 Ask me anything full width, row 3 the menu
  strip with the right-edge fade.
- console-investors-390-scrolled.png: the strip pinned at the top after scrolling.
- managed-console-1280.png, managed-console-390.png: navy operator bar, top bar with the lockup only, navy rail.
- walk3-deliver-desktop-covered.png: Failure 1.

Badge weight: 600 (spec's semibold), not the mockup's 700.

Server tests: 623 = base 623 + 0 declared (O/base-count.txt = 623, `npm --prefix server test` on edfa3457: tests 623,
pass 623, fail 0).

**Owner check pending. Not ready: Failures 1 and 2 need a decision first.**

## Self-Check: PASSED (files and commits)

look-console-frame.js and this SUMMARY exist; commits 982f6dd2, 77180cf0, ef0a157f, 971a3e57, 70b5838b, 82d6fe1b, aee49865 exist. The plan itself is not passed: see Failures.
