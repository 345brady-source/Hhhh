---
phase: 18-ui-overhaul
plan: 10
subsystem: sponsor console (every page)
tags: [ui, css, ledger, statement-blocks, brand-studio, playwright-check]
status: built; SAME SCREENS phone parts pass after decision (a); remaining failures not 18-10's (dialog rows, 18-09, main); sloplint NOT RUN; owner check pending
requires: [18-08 (on main), 18-09 (wip/18-09, merged into this branch; not on main yet)]
provides: [console page components in the regal look, three tables made stackable, look-console-pages.js (CONSOLE PAGES LOOK, 5 parts)]
key-files:
  created: [.planning/phases/18-ui-overhaul/checks/look-console-pages.js]
  modified_by_decision: [.planning/phases/18-ui-overhaul/checks/lib18.js (orchestrator decision (a))]
  modified: [assets/js/console.js, assets/css/console.css, assets/css/books.css, assets/css/tax.css, assets/css/filings.css]
metrics:
  completed: 2026-12-07
  server_tests: "675 = base 675 + 0 declared (merged tree vs main b7ecb9bc; earlier 669 vs 38984607; start commit 6698786 counted 659)"
---

# Phase 18 Plan 10: Console pages in the regal look, Summary

Every console page now uses the regal look. Page heads are a 40px serif title (32px on phones) with an italic serif sub-line. The Setup agenda shows old-style serif numbers and a check in --color-good for done steps. Headline figures sit in one ruled panel, 4 across or 2x2 on phones. Ledgers have Ysabeau SC heads on a 1px ink rule, dotted row rules, serif row names, tabular figures and totals over a 3px double rule. On screens 900px and narrower, the Funds, Recent distributions, Offerings and every cs-stack table become statement blocks: label, dotted leader, then the figure. Every other table scrolls sideways in its own box with a sticky first column and a right-edge shade. Buttons, fields, errors (with the alert icon), badges and flags are restyled, and so are Accounting, Tax documents and Filings. The Brand Studio preview now draws the 18-09 investor frame. Nothing is called ready: the owner has not checked it.

## Failures first

The full closing gate (gate18.sh with GATE18_PHASES="08 09 10 11") was **not run** (orchestrator's order: speed first, run only the steps the verify greps). I ran each of those steps on the final merged tree with the gate's own environment: base tree = main 38984607, P18_BASE/P10..P16_BASE/P11_ROOT set to it, P10_ROOT unset, through heavy.sh, output in `exec-18-10/gate/`.

| Step | Result | Whose |
|------|--------|-------|
| SAME SCREENS | **FAIL (parts run: 11) - console-phone, managed-phone, dialogs-desktop, dialogs-phone** | see below |
| AML RECORD | **FAIL (parts run: 7) - managed** | 18-09 (onboarding.js), not 18-10 |
| PHONE LAYOUT (8) | first run **FAIL - sample-phone, firms-phone, owner-phone**. sample-phone and firms-phone were mine and are fixed (rerun `PHONE LAYOUT: PASS (parts run: 2)`). owner-phone fails without 18-10 too | owner-phone: 18-09/main |
| sloplint18 | **NOT RUN**: Hallmark/sloplint is not installed (owner's order: never install it). The DOM it would read is saved: 82 pages in `exec-18-10/dom/` | owner decides |
| W4 literal diff from the start commit | **differs**, but only in `06/checks/server-mode.js` from main's 13-09 fix (merged before this SUMMARY as ordered). 18-10's own commits touch no other phase's checks (list below) | main |

1. **SAME SCREENS console-phone / managed-phone. This is the plan's own stop rule (W4), so I did not edit the check.** On the phone, the three newly stacked tables hide their `thead` the way every cs-stack table already did on the base. The screen record skips hidden elements, so it loses exactly those tables' column-head words:
   - Overview: 123 lines on base, 111 now. These are the 6 heads of Funds plus the 6 of Recent distributions.
   - Offerings and Offering intake: 52 lines on base, 44 now. These are the 8 Offerings heads.
   - First differences: `base "Fund" plan "Kestrel Bay Fund II, L.P."` and `base "Offering" plan "Kestrel Bay Fund II, L.P."`.

   No value, word or action changes. CONSOLE PAGES LOOK proves every stacked label/value pair equals the base's head/cell text cell by cell (`stacked cells equal the base`). The plan says a check that breaks because a table now stacks stops the plan until the orchestrator names it in files_modified. **The orchestrator needs to decide:**
   - (a) let same-screens.js treat a stacked table's hidden `thead` as present on both trees, or
   - (b) have 18-10 keep the heads in the record with a visually hidden `thead` on only the newly stacked tables. That would treat old and new stacked tables differently, so I did not do it.
2. **SAME SCREENS dialogs-desktop / dialogs-phone: on main already, not 18-10.** `the DIALOGS table names every call site: 34 rows for 44 call sites`. The call sites without rows are ach-ui.js (4), console.js (3 of 6), dataroom-ui.js (1) and inbox-ui.js (2). Each file has the same `U.dialog(` count on main as here, and 18-10 adds no dialog. Those calls came from plans merged into main (14-06 data room, inbox, ACH) that did not add rows to same-screens.js.
3. **AML RECORD managed: 18-09's.** `STATUS MATH's managed slices still pass (C-03) :: STATUS MATH: FAIL - managed`, because `onboarding.js "NS.views.onboarding = {" hashes 20884c19ab6c160b, recorded 777c8ec499ced579`. onboarding.js here is identical to wip/18-09 and 18-10 never touches it.
4. **PHONE LAYOUT owner-phone: 18-09's frame / main.** `"Update bank account" ... a 24 px finger lands on it (box 21 px high) {"above":"a.pt-nav-out"}`, and the same for "Verify now", both on the investor Account page. I proved it is not 18-10: the tree with 18-10's three feature commits reverted fails the same way (`exec-18-10/no1810-owner-phone.txt`).
5. Task 3's RED: the plan expected both pages and studio to fail on the Task 2 tree. **Only studio failed. The pages part already passed** (280 PASS): the panel system from earlier phase 18 plans plus Tasks 1-2 already met its rules, so its behaviours were met before Task 3 restyled books/tax/filings.

Owner-file steps (TWO PERSONS, AGREEMENT NAME, MEASURE/stale pins.json) were not run here; they are not in this plan's verify.

## Rerun after the orchestrator's decision (a), on main b7ecb9bc (failures first)

Branch head merges main b7ecb9bc (18-07 is in it; 18-09 is not yet). Base for every step is b7ecb9bc (`exec-18-10/gate2/`).

| Step | Result | Whose |
|------|--------|-------|
| SAME SCREENS | **FAIL (parts run: 11) - dialogs-desktop, dialogs-phone** only: `34 rows for 47 call sites` (ach-ui 4, console 3 of 6, dataroom-ui 1, diy 1 of 2, inbox-ui 2, signin 2) | the DIALOGS rows (wip/dialog-rows); console-phone and managed-phone now PASS |
| AML RECORD | **crashes** in `empty-roles`: `page.waitForEvent: Timeout 15000ms exceeded while waiting for event "download"` (twice on this tree) | main: the same crash on a checkout of b7ecb9bc (`exec-18-10/main-aml-record.txt`) |
| STATUS MATH managed (inside AML RECORD) | `FAIL ... onboarding.js "NS.views.onboarding = {" hashes ... got 20884c19ab6c160b, want 777c8ec499ced579` | 18-09 (onboarding.js equals wip/18-09; 18-09 not on main yet) |
| PHONE LAYOUT | **FAIL (parts run: 8) - owner-phone, owner-desktop** | owner-desktop and owner-phone `"Create my portal" opens the new sponsor's console :: #signin-setup`: main (same FAIL on a checkout of b7ecb9bc, `main-owner-desktop.txt`); owner-phone `"Update bank account"` / `"Verify now"` 21 px box under `a.pt-nav-out`: 18-09's frame (proved earlier with 18-10 reverted) |
| CONSOLE PAGES LOOK | `CONSOLE PAGES LOOK: PASS (parts run: 5)` | |
| server | `675 = base 675 + 0 declared` (675 pass, 0 fail on both trees) | |

The record rule (lib18.readScreen, commit "SAME SCREENS record keeps a stacked table's column heads"): a hidden thead
counts as present only for a `.cs-stack` table whose every body and total cell carries its column's head as data-label
(row-name `th scope=row` aside). Wrong cases (`exec-18-10/stacked-head-proof.txt`, `stacked-head-proof.js`):
```
PASS proof console  <- stacked, every cell labelled
FAIL proof console: content lines #2 of 11/8: base "Fund" plan "Fund II"  <- stacked, one cell's label removed
FAIL proof console: content lines #2 of 11/8: base "Fund" plan "Fund II"  <- not stacked, thead hidden
```
The DIALOGS table in screens18.js is untouched (another agent adds its rows).

## Verify lines (verbatim)

Task 1 (RED `exec-18-10/red-1.txt`, base 6698786):
```
CONSOLE PAGES LOOK: FAIL (parts run: 1) - overview        (48 PASS, 56 FAIL)
```
GREEN `t1.txt`: `CONSOLE PAGES LOOK: PASS (parts run: 1)` (104 PASS), `NOTE WebKit not run: Chromium with the iPhone profile stands in; the owner's iPhone check covers Safari`.

Task 2 (RED `red-2.txt`, tree e666b197):
```
CONSOLE PAGES LOOK: FAIL (parts run: 2) - ledgers, forms  (202 PASS, 62 FAIL)
```
GREEN `t2.txt`: `CONSOLE PAGES LOOK: PASS (parts run: 3)` (374 PASS), WebKit NOTE, and no `transition: all` in console.css.

Task 3 (RED `red-3.txt`, tree f149804e):
```
CONSOLE PAGES LOOK: FAIL (parts run: 2) - studio          (280 PASS, 8 FAIL)
```
Final tree 40b665d3 (merged main), `t3.txt`: `CONSOLE PAGES LOOK: PASS (parts run: 5)` (668 PASS), WebKit NOTE, for example
`PASS ledgers investors diy-phone stacked cells equal the base: 138`, `... offerings diy-phone ...: 24`, `... distributions ...: 84`, `... requests ...: 8` (both editions).
With LOOK18_DOM: `CONSOLE PAGES LOOK: PASS (parts run: 5)`, 82 DOM files saved.
ikUpload() and ikReview() are byte-identical to the start commit.

Gate steps (`exec-18-10/steps.txt`):
```
SAME SCREENS: FAIL (parts run: 11) - console-phone, managed-phone, dialogs-desktop, dialogs-phone
CONSOLE PAGES LOOK: PASS (parts run: 5)
AML RECORD: FAIL (parts run: 7) - managed
FILINGS FLOW: PASS (parts run: 9)
TAXDOCS FLOW: PASS (parts run: 14)
BOOKS FLOW: PASS (parts run: 8)
PHONE LAYOUT: FAIL (parts run: 8) - sample-phone, firms-phone, owner-phone   (before the fix)
PHONE LAYOUT: PASS (parts run: 2)   (--only sample-phone,firms-phone, after 40b665d3)
server tests 669 = base 669 + 0 declared   (npm test on the merged tree: 669 pass, 0 fail; no server file differs from main)
```

## Commits (wip/18-10)

- df280c22 test: RED overview
- e666b197 feat: Overview (head, agenda, figures, Funds ledger, statement blocks)
- f8cf3518 test: RED ledgers, forms
- f149804e feat: ledgers, wide-table scroll, buttons, fields, errors, badges
- 94f3ab6e test: RED pages, studio
- 994fd21f feat: books/tax/filings, Brand Studio preview
- 347d9b5c merge of main 38984607
- 40b665d3 fix: th link touch area, 12px cell sides at ≤900

Files touched by 18-10's own commits: exactly the plan's six files.

## Deviations

- **Merge:** wip/18-09 merged into the start without conflicts. Main 38984607 merged before this SUMMARY without conflicts. Main still does not contain 18-07 by name; 18-07 is in 18-09's base. After that merge, the base for the count and SAME SCREENS became main 38984607 (`exec-18-10/base-commit.txt`). The start commit 6698786 and its count 659 are kept in `base-commit-start.txt` and `base-count-start.txt`.
- **Base commit for the check:** look-console-pages.js reads the base commit from `base-commit.txt` beside P6_OUT when neither P18_BASE nor P18_BASE_COMMIT is set. The plan's Task 2 and Task 3 verify commands set neither, but W4 needs the base. It prints a NOTE when it does this.
- **Stacked-cells line:** the `stacked cells equal the base` line goes through check(), so a kept part replays it.
- **Empty required field:** the forms part checks this on the self-serve "Invite an investor" form (Investors). One offering and Portal and brand have no required-field error that sets aria-invalid, and adding one would change behaviour.
- **Error icon:** drawn by CSS (`.cs-error::before` masked with the alert glyph) on every console error, with no markup change.
- **Managed Overview:** the managed sample's Client setup is complete, so the agenda is measured on self-serve. On managed, the check asserts that "Client setup complete" is shown.
- **Recent distributions and the Distributions page:** both draw from one function (runsTable), so the Distributions page's table is now always cs-stack. It already was whenever it showed the ACH file column.
- **Breakpoints:** statement blocks and the 2x2 figures switch at ≤900px (spec §7.4 "Phone (≤ 900px)"). They used to switch at ≤640.
- **Not changed:** buttons changed from pills to --radius-inner (§7.5). Table body cells keep the console's 14px; only row names are 16px serif.
- **Fix after the first gate run (40b665d3):** row-name links (`th > a`) get the same 24px touch area as `td > a` at ≤640. Ledger cells keep 12px sides at ≤900, so the Team table is no wider than before.

## Screenshots for the owner (this tree, desktop 1280x800 and phone 390x844)

Folder: `/tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad/exec-18-10/checks-out/look-console-pages/`. Each name below also has a `-full` version showing the whole page length.

| Page | 1280 | 390 |
|------|------|-----|
| Overview (self-serve) | diy-overview-desktop.png | diy-overview-phone.png |
| Overview (managed) | managed-overview-desktop.png | managed-overview-phone.png |
| Investors | diy-investors-desktop.png | diy-investors-phone.png |
| Distributions | diy-distributions-desktop.png | diy-distributions-phone.png |
| One offering | diy-one-offering-desktop.png | diy-one-offering-phone.png |
| Accounting | diy-accounting-desktop.png | diy-accounting-phone.png |
| Tax documents | diy-tax-documents-desktop.png | diy-tax-documents-phone.png |
| Filings | diy-filings-desktop.png | diy-filings-phone.png |
| Portal and brand | diy-portal-and-brand-desktop.png | diy-portal-and-brand-phone.png |

What to look at:
- **Overview:** Setup agenda with serif numbers and green checks; four figures in one ruled panel; Funds ledger with its Total over a double rule; Needs attention on dotted rules. On the phone, Funds and Recent distributions read as label ... figure lines.
- **Investors on the phone:** each investor is a block, with Account / View portal as 44px buttons under it.
- **Portal and brand:** the preview has the firm's lockup centred over Home / Investments on a double rule, panels and the 4px hold rule.

Owner check pending.
