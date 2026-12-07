---
phase: 18-ui-overhaul
plan: 08
subsystem: sponsor console (Offerings, Offering intake)
tags: [ui, d-05, merge, offerings, intake, help-guide]
status: closing gate GATE_EXIT=1 only on the three missing-owner-file steps; owner check pending
requires: [18-06 (started on 82d6fe1b; main 3211ebe3 merged before the closing gate)]
provides: [one Offerings page for #console-offerings and #console-intake; OFFERINGS PAGE check (5 parts); SAME SCREENS stand-ins m-c5, c5-wrong, c2]
key-files:
  created: [.planning/phases/18-ui-overhaul/checks/offerings-page.js]
  modified: [assets/js/console.js, assets/js/intake.js, assets/css/console.css, server/help/guide.md, server/lib/help-guide.mjs, .planning/tools/preview/help-data.js, .planning/phases/18-ui-overhaul/checks/same-screens.js, .planning/phases/18-ui-overhaul/deferred-items.md, .planning/phases/13-email-overhaul/checks/email-sending.js, .planning/phases/13-email-overhaul/checks/emails-page.js, .planning/phases/07-help-chatbot/checks/help-screens.js]
metrics:
  completed: 2026-12-06
  server_tests: "623 = base 623 + 0 declared"
---

# Phase 18 Plan 08: Offerings and Offering intake on one page Summary

#console-offerings and #console-intake now draw one Offerings page: the head, the Offerings ledger, then (for a self-serve
admin and for Carrow & Vale staff) an intake panel holding the current intake step, drawn by the unchanged step functions
through an embed context. Not ready: the owner has not checked it.

## Failures first

Closing gate: GATE_OUT=scratchpad/exec-18-08, tree e07b1fb9 (18-08 + main 3211ebe3), base 3211ebe3. **GATE_EXIT=1**.
The run was stopped part-way (the session was interrupted) and resumed into the same folder on 2026-12-07; the steps that had
passed before the interruption are marked "kept from 2026-12-06" (gate-lib's resumable steps: same HEAD, same base, same
files). It finished inside the 2h limit, so rest.sh/rest2.sh were not needed.

| GATE FAIL | Cause | Whose |
|-----------|-------|-------|
| TWO PERSONS | `NOT RUN: the first agreement is missing (.../scratchpad/real-agreement/agreement.pdf)` | missing owner file |
| AGREEMENT NAME | `NOT RUN: the first agreement is missing` (the same file) | missing owner file |
| MEASURE | `FAIL hashes: pins.json (pinned values, without the explained list) differs from its recorded hash (now 8eae05dacb15)` | missing owner file (stale backup) |

Not passes and not run:
- intake-server.js (B-2): full run NOT RUN on both trees (`the public PDF PPM_RockStep_Hometown_America_Fund_I is missing`;
  SCRATCH/public-agreements is absent). The parts that need no PDF give identical lines on both trees (31 PASS each, diff
  empty), both ending `INTAKE SERVER: FAIL` on the pre-existing `FAIL unchanged intake.js "NS.intake = {" hashes
  fcdbb87529440140, recorded 48f32cb9213f564a` (changed by ed1a1c8d, 06-31; in deferred-items.md). agreement-name.js: NOT RUN.
- sloplint18: NOT RUN (Hallmark/sloplint not installed; the owner decides). The DOM files it would read are saved: 12 pages
  in exec-18-08/dom/.
- HELP SCREENS is not a gate step; it was run on its own (4/4, below).

Every other gate line is `GATE ok`, including `GATE ok   server tests 623 = base 623 + 0 declared`, OFFERINGS PAGE, SAME
SCREENS, EMAIL SENDING, EMAILS PAGE, BRAND MARKS, CONSOLE FRAME, ESIGN LOOK, WALK3 FIXES (9), PHONE LAYOUT (8), PHONE LAYOUT
DESKTOP vs base, REAL FIRM (9), SIGNING DOCUMENTS (8), TITLES AND EDITOR (4), HELP PREVIEW (6), HELP CHAT (10).

Gate, last 40 lines (exec-18-08/gate.txt):
```
GATE ok   REPORTS MATH
GATE ok   REPORTS MODEL
GATE ok   REPORTS PDF
GATE ok   REPORTS RECORD
GATE ok   REPORTS RUN
GATE ok   REPORTS STARTERS
GATE ok   REPORTS SWEEP
GATE ok   REPORTS XLSX
GATE ok   EMAIL SENDING
GATE ok   EMAILS PAGE
GATE ok   EMAILS PARITY
GATE ok   INVITE MAIL
GATE ok   PORTAL MAIL
GATE ok   TAX NOTICE
GATE ok   DATAROOM MODEL
GATE ok   INBOX MODEL
GATE ok   WATERMARK
GATE ok   ROLES TABLE
GATE ok   SECTIONS
GATE ok   SERVED PORTAL
GATE ok   TOTP FRAME
GATE ok   ACH FLOW
GATE ok   ACH LEAK
GATE ok   FILE RECORD
GATE ok   HOLIDAYS
GATE ok   MOBILE SYNC
GATE ok   NACHA BUILD
GATE ok   PAYEES
GATE ok   POSTING RETURNS
GATE ok   INDEPENDENT READER
GATE ok   RETURNS READ
GATE ok   PHONE LAYOUT DESKTOP vs base
GATE ok   BRAND MARKS
GATE ok   CONSOLE FRAME
GATE ok   ESIGN LOOK
GATE ok   FOUNDATION LOOK
GATE ok   REPORTS LOOK
GATE ok   OFFERINGS PAGE
GATE ok   SAME SCREENS
GATE_EXIT=1
```

## Orchestrator decisions

- D-orch-18-08-1: phase 13 email-sending.js and emails-page.js part managed-same assigned to 18-08; the 18-03 pattern with C4
  added (below). RED, GREEN and wrong-case proved.
- D-orch-18-08-2: phase 7 help-screens.js assigned; the list it expects = the menu's pages plus OWNER_ONLY pages not in the
  menu. RED, GREEN and wrong-case proved.
- D-orch-18-08-3: roles deviation (Deviation 1): today's behaviour kept (D-02), the NOTE stays; it goes on the owner's list.
- D-orch-18-08-4: WALK3 deliver-desktop was not 18-08's; 18-06 fixed it (on main 3211ebe3). After the merge: `GATE ok   WALK3 FIXES (9)`.

Merges (normal merges, never into main): main 08a15612 (brand-marks fix) before the first gate; main 3211ebe3 (18-06) before
the closing gate (merge e07b1fb9; deferred-items.md conflict: both sections kept). base-commit.txt was changed from
82d6fe1b to 3211ebe3 (the start is kept in base-commit-start.txt): after the merge the branch is main plus 18-08's own work,
so the gate judges 18-08's changes against main. Diff against 3211ebe3 in product files: console.css, console.js, intake.js,
guide.md, help-guide.mjs, help-data.js.

## Check assertions changed (old -> new)

- email-sending.js managed-same: old `the managed edition's Integrations route shows the same text as the base tree's, byte
  for byte` (a.view === b.view). New `... byte for byte (or differs only by phase 18's C4)`: pass when equal, or when the
  text with the console menu (`#view .cs > .cs-nav > nav`, exactly 1 part on each tree) left out is byte-equal AND
  screens18's `compare(base, plan, {rules:['C4']})` is ok with C4 applied.
- emails-page.js managed-same: old `... (or differs only by phase 18's C6 and C7)`, left-out parts 2, rules ['C6','C7'].
  New `... (or differs only by phase 18's C4, C6 and C7)`, the menu left out too (3 parts), rules ['C4','C6','C7'].
- help-screens.js console: assertion text unchanged (`a team member is sent back from exactly the pages only an admin
  opens`); the team member now visits `routes.concat(offMenu)`, offMenu = OWNER_ONLY pages not in the menu.

Proofs (exec-18-08/fix/; RED = the earlier gate's p13 outputs and screens.txt on 9ea30c14):
```
RED   EMAIL SENDING managed-same: only difference the menu line "Offering intake" (byte-for-byte check)
GREEN PASS managed-same the managed edition's Integrations route shows the same text as the base tree's, byte for byte (or differs only by phase 18's C4)
      EMAIL SENDING: PASS (parts run: 1)
WRONG (first 5+ letter word changed) FAIL managed-same ... "base":"Kestrel Bay Capital","plan":"Changed Bay Capital"
      EMAIL SENDING: FAIL (parts run: 1) - managed-same
RED   EMAILS PAGE managed-same: the same menu line
GREEN PASS managed-same the managed edition's Portal and brand page shows the same text as the base tree's, byte for byte (or differs only by phase 18's C4, C6 and C7)
      EMAILS PAGE: PASS (parts run: 1)
WRONG FAIL managed-same ... "base":"Small line under the name. Leave blank to hide.","plan":"Small line under a name. Leave blank to hide."
      EMAILS PAGE: FAIL (parts run: 1) - managed-same
RED   FAIL console a team member is sent back from exactly the pages only an admin opens :: {"back":["console-integrations","console-brand","console-team"],"OWNER_ONLY":["console-brand","console-intake","console-integrations","console-team"]}
GREEN PASS console a team member is sent back from exactly the pages only an admin opens
      HELP SCREENS: PASS (parts run: 1); full run HELP SCREENS: PASS (parts run: 4)
WRONG (offMenu dropped) the RED line again; HELP SCREENS: FAIL (parts run: 1) - console
```
Closing gate: `GATE ok   EMAIL SENDING`, `GATE ok   EMAILS PAGE`.

## What was built

- console.js: Offering intake out of NAV and NAV_SECTIONS (view, route, roles.js, OWNER_ONLY kept). `ikEmbed` context:
  shell() returns the step's content alone, head() records title/sub/actions, panel() draws a ruled `.ik-sec` with an h3.
  `offeringsPage(route)` draws both routes with shell(..., 'console-offerings'); `ikPanel()` draws the step (chosen as the
  old view chose it, `ikStep()`), the context cleared in a finally; the h2 `#ik-panel-head` (tabindex -1, data-keep) with
  the step's sub-line and actions in today's order. `ikAfter()` (the views' after hook, in a microtask so it follows the
  router's top-and-focus) scrolls the heading to the top and focuses it when #console-intake opens the page or the step
  changes. ikUpload, ikReading, ikReview, ikDone and every ik- action byte-identical (Task 1 verify hashes).
- intake.js: exactly the one routing condition (Task 2 verify: one `-` line, one `+` line).
- console.css: the intake panel (min-height so a short step's heading can reach the top), its head, ruled sections with
  h3, the dashed drop area (still `<input type="file" id="ik-files">`), the samples row, Stop at its own width, the
  review's closing actions as the last ruled row; heading scroll-margin 4px.
- Guide: menu sentence Raise (Offerings, Investors, E-sign); team members' menu sentence without Offering intake and
  naming no intake panel on Offerings; console-offerings describes the panel on the same page; console-intake
  `menu: Raise, then Offerings`, anchors and steps unchanged. Rebuilt and regenerated with the named commands.
- offerings-page.js: OFFERINGS PAGE, 5 parts (admin-desktop, admin-phone, roles, steps, managed); the steps part compares
  the panel's review with the start tree's review (lines, actions, C5 headings) and holds the reading server and the
  agreement reading with in-page stand-ins (no network).
- same-screens.js (orchestrator-directed, 18-CONTEXT after 18-01 (b)): control stand-ins m-c5 (M, C5 inside it) and c2,
  fault stand-in c5-wrong; and the managed walk's console-intake record (af28156f).

## Evidence pasted as produced

Start: 82d6fe1ba0213cbf24667e78e2ddc9cc8c62f8ff; server tests `# tests 623` `# pass 623` `# fail 0` (base-count.txt 623).

RED Task 1 (red-1.txt, start tree):
```
FAIL admin-desktop #console-intake shows one h1, Offerings (["Offering intake"]) :: ["Offering intake"]
FAIL admin-desktop the Offerings panel (today's ledger) comes first :: {"offPanel":false,"ledger":false,"offFirst":false}
FAIL admin-desktop then a panel whose h2 is Offering intake ( "") :: {"level":"","head":""}
FAIL admin-desktop the intake heading has tabindex -1 and is focused (active MAIN#main.cs-main) :: {"tab":null,"active":"MAIN#main.cs-main"}
FAIL admin-desktop the menu has no link to #console-intake (Overview | Notifications | Offerings | Offering intake | ...
FAIL admin-desktop on #console-intake the Offerings link is the current item (#console-intake) :: ["#console-intake"]
FAIL admin-phone ... (the same lines on the iPhone profile)
OFFERINGS PAGE: FAIL (parts run: 2) - admin-desktop, admin-phone
```
Task 1 verify (t1.txt): `OFFERINGS PAGE: PASS (parts run: 2)`, `VERIFY-1 exit=0`.

RED Task 2 (red-2.txt, Task 1's tree):
```
FAIL steps reading step: its heading is focused and its top (3.5) lies within 8px under the top of the screen :: {"focused":false,"top":3.5}
FAIL steps console-offerings: when it ends the done step's line updates by itself ("Reading the subscription agreement found on pages 1 to 3 of …") :: Reading the subscription agreement found on pages 1 to 3 of check-agreement-console-offerings.pdf. ...
FAIL steps phone reading step: its heading is focused and its top (53.1) is at or below the pinned menu (49) and within 8px of it :: {"focused":false,"top":53.1,"pinVar":49,"navBottom":48}
NOTE owner set explicitly: this browser's role rule (app.can('configure'), true only for the edition's owner role 'admin') gives false, as on the start tree; roles.js is not loaded by diy.html
OFFERINGS PAGE: FAIL (parts run: 3) - steps
```
roles and managed already passed on Task 1's tree. Task 2 verify (t2.txt): `OFFERINGS PAGE: PASS (parts run: 5)`, WebKit
NOTE present, intake.js diff exactly one line, `VERIFY-2 exit=0`. Gate: `GATE ok   OFFERINGS PAGE`.

Guide: `wrote server/lib/help-guide.mjs (77662 bytes)`; `server/lib/help-guide.mjs is in sync with server/help/rules.md and
server/help/guide.md`; `sponsor guide bytes 45948` (limit 48,000; start 45,802); `wrote .planning/tools/preview/help-data.js
(guide 132fddf4f430, 72419 bytes)`. Gate: `GATE ok   HELP PREVIEW (6)`, `GATE ok   HELP CHAT (10)`; server tests include
help-guide.test.mjs: `GATE ok   server tests 623 = base 623 + 0 declared`.

Stand-ins (ss/selftest-new.txt and ss/same-managed.txt):
```
PASS selftest control m-c5 passes (M): PASS console-desktop admin console-offerings / PASS console-desktop admin console-intake (M)
PASS selftest fault c5-wrong caught: FAIL console-desktop admin console-intake: heads #2 of 3/3: base "{"level":2,"text":"Offering intake"}" plan "{"level":1,"text":"Offering intake"}" (rules tried: M)
PASS selftest control c2 passes (C2): PASS investor-desktop investor overview (C2)
PASS managed-desktop staff console-intake (C4, M)
PASS managed-phone staff console-intake (C4, M)
SAME SCREENS: PASS (parts run: 3)
```
Closing gate: `GATE ok   SAME SCREENS` (all parts).
Intake checks in the gate: REAL FIRM (9), SIGNING DOCUMENTS (8), TITLES AND EDITOR (4), PHONE LAYOUT (8), PHONE LAYOUT
DESKTOP vs base: ok.

## Deviations from Plan

1. [Plan conflict] roles: the plan has team/readonly/accountant on #console-intake "show the head and the Offerings panel"
   and "owner" seeing the intake panel. With roles.js and OWNER_ONLY unchanged, app.js sends a role without configure
   home from #console-intake (as today), and the browser has no owner, readonly or accountant role (edition.js roles
   admin/team/investor; roles.js is not loaded by diy.html), so a hand-set 'owner' gets the read-only view, as on the
   start tree. The roles part asserts today's behaviour (sent home; owner per the browser's own rule, with a NOTE).
   Making owner see the intake would change role logic (D-02); left for the orchestrator/owner.
2. [Plan conflict] §7.4 sideways-scrolling review grids on phones were not applied: the review tables keep today's phone
   blocks, because sideways scrolling puts row controls past the screen edge, which PHONE LAYOUT failure 5 (walkthrough:
   "a row action must be reachable without dragging the table sideways") fails; the plan's must_haves need PHONE LAYOUT green.
3. scroll-margin-top var(--cs-nav-pin) not used: the phone root already has scroll-padding-top of the pin (adding both
   doubles it), and on desktop --cs-nav-pin is the rail's height. A 4px scroll-margin instead (measured: desktop 3.5px,
   phone 53.1px under a 49px pin).
4. The intake panel has a min-height of one screen (less 32px; less the pin on phones) so a short step's heading can reach
   the top as the plan measures (without it the desktop upload heading stopped at 25.5px).
5. The heading carries data-keep: the reading step redraws as it goes and the focus was lost (RED above).
6. Commits: Task 1 and Task 2 code landed in wip save commits (save rule 2) before the task commits; the Task 2 RED and
   GREEN commits are therefore marker commits naming them.
7. Orchestrator-directed: same-screens.js stand-ins and the managed walk fix; phase 13 and phase 7 checks (D-orch-18-08-1/2);
   merges of main 08a15612 and 3211ebe3; base changed to 3211ebe3 (above). Not in files_modified.
8. Economy: real-firm, signing-documents, titles-and-editor, phone-layout and the server tests were taken from the gate
   rather than run a second time separately.

## Screens for the owner (exec-18-08/screenshots/)

offerings-intake-upload-1280/390 (opened at #console-intake: the intake heading at the top, focused), offerings-top-1280/390
(#console-offerings at its top, Offerings current), offerings-intake-reading-1280, offerings-intake-review-1280/390 (Start
over and Create the offering in the panel head, sections ruled inside one panel), offerings-intake-done-1280/390 ("<name> is
set up", Set up another and Open the offering), offerings-team-1280/390 (team member: read-only sentence and ledger only).

## Next

1. Owner check pending: the screens above, then the owner's list (Deviation 1 roles, D-orch-18-08-3; the missing owner files).

## Self-Check: PASSED (files and commits present; server/node_modules link removed; nothing confidential committed)
