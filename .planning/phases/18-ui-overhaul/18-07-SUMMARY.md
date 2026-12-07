---
phase: 18-ui-overhaul
plan: 07
subsystem: ui
tags: [css, investor-portal, charts, playwright-check]

requires:
  - phase: 18-02
    provides: tokens, the panel system in base.css
  - phase: 18-03
    provides: --brand-fill / --brand-fill-ink (a garish primary deepened to a safe fill)
provides:
  - investor pages in the regal look (Home capital ladder and figure row, ledgers and phone statement blocks, the annotated Distributions chart, Documents/Updates list panels, Account settings panels, the sign-in panel, subscribe and the tax document / co-investor link pages as panels)
  - look-investor-pages.js (INVESTOR PAGES LOOK, 5 parts, gate: browser)
  - SAME SCREENS walks taxdoc-<token> and co-<token> (18-CONTEXT "After 18-01" (a), binding on 18-07)
affects: [18-09 investor frame, 18-12 owner check, phase 13 PORTAL MAIL managed-same]

tech-stack:
  added: []
  patterns:
    - "Phone statement blocks: td[data-label] as a grid, ::before label (Ysabeau SC), ::after dotted leader, content flush right"
    - "Investor links and fills on --brand-fill only (--pt-link scoped to .pt and .dlg)"

key-files:
  created:
    - .planning/phases/18-ui-overhaul/checks/look-investor-pages.js
  modified:
    - assets/css/portal.css
    - assets/js/charts.js
    - assets/js/portal.js
    - .planning/phases/18-ui-overhaul/checks/same-screens.js

key-decisions:
  - "Chart: cfg.color kept only as the fallback in var(--brand-fill, cfg.color) for the latest column"
  - "Tax document and co-investor link pages: walked by SAME SCREENS (investorWalk, diy.html) and measured as panels in look-investor-pages"
  - "PORTAL MAIL managed-same (phase 13 check) not edited: it fails only on the ladder labels this plan requires (proven); left to the orchestrator"

requirements-completed: [UI-01, UI-07, UI-09, UI-10, UI-11]

duration: "wall clock 2026-12-05T21:50Z to 2026-12-07T19:22Z, including a stop by the owner mid-gate; active time not measured"
completed: 2026-12-07
---

# Phase 18 Plan 07: Investor pages in the regal look Summary

**The investor's pages restyled per 18-UI-SPEC §6.2, §7.2-§7.7, §7.11 and §11, with the same words, figures and actions. Investor Home gets the capital ladder (one scale, sums equal to the base within 0.5%) and a figure row on a hairline. Ledgers get Ysabeau SC heads, dotted rows and double-ruled totals, and become statement blocks with dotted leaders on phones. The Distributions chart has slim columns, the latest in the brand fill, compact values above them and one ink baseline. A garish sponsor colour (#39FF14) is held to #377B2F. Documents and Updates are list panels, Account is settings panels, and sign-in, subscribe and the two link pages are each one panel. Owner check pending.**

## Failures first

The closing gate ends `GATE_EXIT=1`. Two steps fail:

1. **GATE FAIL PORTAL MAIL**, caused by this plan.
   - The failing line is phase 13's portal-mail.js `managed-same`: "the Team page's text is byte-identical to the base tree's".
   - The check routes to `#console-team` on index.html. That route does not exist there, so `#view` is the investor Home, and it compares Home's innerText with the base tree's.
   - The difference is the ladder's labels. UI-07 requires them ("labelled where they end"), and SAME SCREENS' CH rule accepts them.
   - Evidence 1: a diff of Home's `#view` innerText on index.html, base edfa3457 against this tree, shows exactly 8 added lines and nothing else: "Commitment / $500,000 / Distributed / $117,625 / Current value / $583,687 / Contributed / $500,000". Each repeats a figure-row label and amount; there is no new figure.
   - Evidence 2: a throwaway copy of the final tree 66a62e4c with only the two `<div class="lad-lab">` lines removed passes managed-same 9/9, ending `PORTAL MAIL: PASS (parts run: 1)` (scratchpad p1807/pm/managed-same-nolabels.txt).
   - The labels are the whole cause. Not fixed: removing them breaks UI-07, and changing portal-mail.js (for example, applying screens18's CH rule as 18-03 did for EMAILS PAGE) is outside this plan's files. Orchestrator decision needed.
2. **GATE FAIL MEASURE**: missing owner file, known. owner.txt: "FAIL hashes: pins.json (pinned values, without the explained list) differs from its recorded hash (now 8eae05dacb15)". Not a pass.

Found and fixed during the gate:
- **signing SIGN-05 (fixed, my bug).** Gate run 1: "NEW FAIL in signing: FAIL SIGN-05 320px: the guide's controls are 44px targets". The guide's Back, Next and Finish measured 42px. My Task 2 `.btn::after { inset: -2px 0 }` counts from inside the 1px border (38 + 4 = 42). Fixed to -3px, and `.btn-small::after` to -7px, as on the start tree (b8232d58). Final gate: signing base 75 PASS / 0 FAIL, plan 75 PASS / 0 FAIL.
- **BRAND MARKS report (known check flaw).** Failed in run 1 because the base already contains 18-03. Main's fix (08a15612) was merged in; the final gate prints `GATE ok BRAND MARKS`.
- **TWO PERSONS and AGREEMENT NAME.** NOT RUN-equivalent fails in run 1 (owner's agreement PDF missing). In the final run both actually ran and passed ("TWO PERSONS: PASS", "AGREEMENT NAME: PASS"), so the owner's file was present at that time.

Other things to know:
- sloplint18 was NOT RUN (the orchestrator's instruction). The DOM it would read is saved in O/dom.
- The phone documents ledger keeps about 15px between a document's title and its investment/type line. The check does not fail on it; it is visible in documents-phone-full.png.

## Performance

- Started: 2026-12-05T21:50:07Z (base-commit.txt written). Final gate finished: 2026-12-07T19:22Z. The wall clock includes three full gate runs (the second was stopped by the owner) and waiting; active time was not measured.
- Tasks: 3 of 3 executed. Owner check pending (18-12).
- Files changed by this plan: 5 (portal.css, charts.js, portal.js, look-investor-pages.js, same-screens.js).

## RED and verify lines (pasted as produced)

O = /tmp/claude-0/s/873681407571/scratchpad/exec-18-07

| Step | File | Result |
|------|------|--------|
| RED 1 (start tree) | O/red-1.txt | 4 PASS / 2 FAIL; `INVESTOR PAGES LOOK: FAIL (parts run: 1) - home` ("two ladder tracks, each 16px tall with a 1px --color-ink border on four sides :: []", desktop and phone) |
| Task 1 verify | O/t1.txt | 38 PASS / 0 FAIL; `INVESTOR PAGES LOOK: PASS (parts run: 1)` |
| RED 2 (Task 1 tree) | O/red-2.txt | 104 PASS / 68 FAIL; `INVESTOR PAGES LOOK: FAIL (parts run: 3) - ledgers, chart, garish` (heads in Ysabeau Office, not SC; the garish primary button on raw rgb(57, 255, 20); panel links in ink rgb(14, 31, 44)) |
| Task 2 verify | O/t2.txt | 210 PASS / 0 FAIL; `INVESTOR PAGES LOOK: PASS (parts run: 4)`; `NOTE WebKit not run` present |
| RED 3 (Task 2 tree) | O/red-3.txt | 63 PASS / 18 FAIL; `INVESTOR PAGES LOOK: FAIL (parts run: 1) - pages` (Updates rows unruled, titles 19.2px, dates Ysabeau Office; Documents dates 16px ink; Account rows solid; .auth-card, .ivf-msg and .sub-form not panels; phone document rows solid) |
| pages after the restyle | O/t3-pages.txt | 81 PASS / 0 FAIL; `INVESTOR PAGES LOOK: PASS (parts run: 1)` |
| Task 3, five parts (with LOOK18_DOM=O/dom) | O/t3.txt | 291 PASS / 0 FAIL; `INVESTOR PAGES LOOK: PASS (parts run: 5)`; `NOTE WebKit not run` present; 30 DOM files in O/dom. Run before the button fix; the final gate's INVESTOR PAGES LOOK step is `GATE ok` on the final tree |
| New SAME SCREENS screens on the start tree | O/start-screens/same-screens-start.txt | base edfa3457 against the edfa3457 tree with only the same-screens.js change, `--only investor-desktop,investor-phone`: 56 PASS / 0 FAIL; `SAME SCREENS: PASS (parts run: 2)`; `PASS investor-desktop diy taxdoc-<token>`, `PASS investor-desktop diy co-<token>` and the phone pair |
| W-6 | `git diff --quiet edfa3457 HEAD` over the phase 10 and 11 checks folders | OK, no phase 10 or 11 check changed |
| sloplint18 | - | NOT RUN (the orchestrator: Hallmark/sloplint not installed, the owner decides when). The DOM it would read is in O/dom: 30 files (Home, Investments, one investment, portfolio, Distributions, Documents, Updates, Account, preferences, sign-in, subscribe, taxdoc, co, garish Home; 1280 and 390) |

## Closing gate (final run, tree 66a62e4c = this plan plus main 3211ebe3 with 18-03, 18-04 and 18-06)

`GATE_OUT=O GATE18_PHASES="10 11" bash .planning/phases/18-ui-overhaul/checks/gate18.sh > O/gate.txt`

- GATE_EXIT=1. GATE FAIL lines: MEASURE (missing owner file), PORTAL MAIL (cause above). 109 `GATE ok` lines.
- `GATE ok   server tests 623 = base 623 + 0 declared`
- `SAME SCREENS: PASS (parts run: 11)` (O/gate/same-screens.txt, 343 PASS / 0 FAIL, including `PASS investor-desktop diy taxdoc-<token>`, `PASS investor-desktop diy co-<token>`, `PASS investor-phone diy taxdoc-<token>`, `PASS investor-phone diy co-<token>`)
- `GATE ok` for SAME SCREENS, INVESTOR PAGES LOOK, TAXDOCS FLOW, STATEMENTS, PHONE LAYOUT (8), WALK3 FIXES (9), ESIGN LOOK, CONSOLE FRAME, BRAND MARKS, FOUNDATION LOOK and REPORTS LOOK
- signing: base 75 PASS / 0 FAIL; plan 75 PASS / 0 FAIL. record: base 40 PASS / 0 FAIL; plan 40 PASS / 0 FAIL.

Earlier runs, kept in the same O:
- Run 1 (O/run1/gate.txt, tree before the button fix and the main merges) failed signing SIGN-05, PORTAL MAIL and BRAND MARKS, plus TWO PERSONS, MEASURE and AGREEMENT NAME.
- Run 2 was stopped by the owner part way (O/run2/gate-cut-off.txt).

Last 40 lines of the final run:

```
GATE ok   K1 SPLIT
GATE ok   SHIPPED LIBS
GATE ok   TAX 1099
GATE ok   TAX FORMS
GATE ok   TAX MATH
GATE ok   TAX1099 FLOW
GATE ok   TAXDOCS FLOW
GATE ok   TAXDOCS MATH
GATE ok   TAXLINK FLOW
GATE ok   TAXRECORD FLOW
GATE ok   WITHHOLDING FLOW
GATE ok   AUDIT FLOW
GATE ok   AUDIT SAME
GATE ok   BANK FILES
GATE ok   BANK FLOW
GATE ok   BANK REC
GATE ok   BOOKS CORE
GATE ok   BOOKS FLOW
GATE ok   BUSINESS DAYS
GATE ok   ENGINE BOOKS
GATE ok   HOLDINGS
GATE ok   NEW SCHEDULES
GATE ok   NO ONBOARDING
GATE ok   PACKAGE FILES
GATE ok   PACKAGE FLOW
GATE ok   PACKAGE
GATE ok   PDF OUT
GATE ok   POSTING
GATE ok   SAMPLES BOOKS
GATE ok   STATEMENTS
GATE ok   WORKBOOK
GATE ok   PHONE LAYOUT DESKTOP vs base
GATE ok   BRAND MARKS
GATE ok   CONSOLE FRAME
GATE ok   ESIGN LOOK
GATE ok   FOUNDATION LOOK
GATE ok   INVESTOR PAGES LOOK
GATE ok   REPORTS LOOK
GATE ok   SAME SCREENS
GATE_EXIT=1
```

## Accomplishments

- **Home (Task 1):**
  - The Portfolio panel's two pill bars become the capital ladder inside the same role=img element; its aria-label sentence is unchanged.
  - Row 1: contributed in --brand-fill on a 16px ink-outlined track, with a 2px ink marker at the commitment.
  - Row 2: distributed in the second colour, then current value hatched in --brand-fill, with the marker at the contributed amount. The labels repeat the figure row's labels and amounts.
  - The figure row sits on a top hairline: Brygada 1918, 20-40px by cell width, single line, 2x2 on phones. Today's italic Total value line follows.
  - The notice is a panel with a 4px --brand-fill left rule.
- **Ledgers (Task 2):**
  - §7.4 on every investor .tbl-stack table: Ysabeau SC heads on a 1px ink rule, dotted row rules, tabular right-aligned figures, and totals in 600 between a 1px ink rule and a 3px double rule.
  - At 900px and under they become statement blocks: data-label labels, dotted leaders, figures whole, 44px row actions, 390px wide.
  - Hold bars are 4px rules with today's words.
- **Chart (Task 2):**
  - charts.js columns() draws rect columns 16px wide in --accent, the latest 20px in --brand-fill.
  - Each column has its compact value above it (on phones, the latest only). Labels are Ysabeau SC 12px under one 1px ink baseline. There are no gridlines, tick labels or axis box.
  - The aria-label, data, tooltip text and arrow keys are the base tree's.
- **Garish colour (Task 2):** with primary #39FF14, --brand-fill computes rgb(55, 123, 47) (#377B2F) at 1280 and 390. Links and primary buttons use it (text contrast 4.5:1 or better), and no brand-filled element is both taller than 48px and wider than 24px.
- **Pages (Task 3):**
  - Documents and Updates are list panels: dotted rows (the last without), titles in Brygada 16px, dates in Ysabeau SC 14px --color-ink-3.
  - Account and preferences are settings panels: heads on a 1px rule, rows on dotted rules, the appearance setting kept, and choice rows bordered and 44px with the selected one ringed in --brand-fill.
  - Subscribe (index.html): the terms, the documents and the form are each a panel; fields are 40px (44px on phones) with 16px text; labels are 14px 600.
  - Sign-in: the form is one panel beside the engraved plate, with the base tree's words.
  - The tax document and co-investor link pages are each one panel, with the base tree's words.
- **SAME SCREENS:**
  - It now walks taxdoc-<token> (with no server, its message page "This link does not work here") and co-<token> (the sample investor given a co-investor sign-in link: "Nothing for you to sign", with "Go to Documents").
  - Both were recorded on the start tree first, then compared on the final tree.

## Task commits

- Task 1:
  - 9a029d29 test(18-07): add failing home part of look-investor-pages
  - 59b4e513 feat(18-07): capital ladder, figure row and notice panel on investor Home
- Task 2:
  - 0c8eb402 test(18-07): add failing ledgers, chart and garish parts
  - 895c0d77 feat(18-07): statement ledgers, single-series chart and safe brand fill on investor pages
- Task 3:
  - 5bc1fe40 test(18-07): add failing pages part
  - 05b9ecda feat(18-07): documents, updates, account, subscribe, sign-in and link pages on the panels
- Gate fix: b8232d58 fix(18-07): buttons answer over 44px
- SAME SCREENS screens (orchestrator, 18-CONTEXT): af9a93ae test(18-07): SAME SCREENS walks taxdoc-<token> and co-<token>
- Merges (normal, no rebase, no force):
  - a89f51a0 merge of origin/claude/trusting-lovelace-14uut5 (18-03)
  - c297c6c5 merge of main (18-04 c03b0f69, BRAND MARKS fix 08a15612)
  - 66a62e4c merge of main (18-06 3211ebe3)
- wip saves pushed between them: d377c76c, 96ed31e9, 0a1cfff0, 803d09f6, 1a609999, fc7817fa, edd677d5, 64194904

## Deviations from Plan

1. **[Process] Empty feat/test commits.** The save rules pushed the code in wip commits before each task's feat or test commit, so those commits are empty markers; the code is in the wip saves listed above. 05b9ecda's message names "wip save d9c0c5e0-era", which is wrong. The save it means is edd677d5. It was already pushed and is not rewritten (no force).
2. **[Rule 1 - Bug] Button hit areas 42px instead of 44px.** Found by the closing gate (signing SIGN-05). Fixed in portal.css (b8232d58); details under "Failures first".
3. **[Orchestrator / 18-CONTEXT] same-screens.js changed** (not in this plan's files_modified). taxdoc-<token> and co-<token> were added to investorWalk (diy.html only). They were recorded on the start tree before being compared on the final tree. Nothing else in the file was touched; 18-04's sign-<id> walk merged beside it with no conflict.
4. **[Scope] taxdoc and co pages.** Also measured inside look-investor-pages (pages part: the message is a panel, and the words equal the base tree's for sign-in, taxdoc and co with screens18.compare and no rule).
5. **[Rule 2] Panels made complete** (border on four sides, --radius-panel, --panel-edge and --shadow-panel, 24px padding, 16px at 900px and under) for boxes on investor pages that were panels without a border: `.pt-auth .ivf-msg` (the tax document and co-investor pages; max-width 760px, centred), `.ob-form.sub-form`, `.auth-card`, `.pt-wrap > .empty/.done-box`, `.hm-main > .empty/.done-box`, and `.pt .es-banner/.iv-banner`. Onboarding's `.ob-form` and `.ob-done` were not touched.
6. **[Spec] Chart colour.** cfg.color is used only as the fallback inside `var(--brand-fill, cfg.color)` for the latest column; earlier columns use --accent.
7. **[Spec] Figure row.** The colour key squares (`.kpis .key`) are hidden; the ladder carries the swatches.
8. **[Spec] Statement blocks start at 900px and under** (§7.4), replacing the old 640px stacked-table rules. Phone document rows are a list on dotted rules (§7.2), not solid block rules.
9. **[Spec] Investor links in dark mode** use --brand-text (the deepened fill is for light backgrounds).
10. **[Orchestrator] sloplint18 not run.** DOMs saved; details under "RED and verify lines".
11. **[Orchestrator] Merges of main.** origin/claude/trusting-lovelace-14uut5 was merged three times before the closing gate.
    - The first (a89f51a0) brought only 18-03-SUMMARY.md. The EMAILS PAGE managed-same change (c828d647) was already in the start commit edfa3457.
    - Then 18-04 and the BRAND MARKS fix (c297c6c5), then 18-06 (66a62e4c).
    - base-commit.txt stays edfa3457.
12. **[Check] Extra screenshots.** The look check takes 768x1024 screenshots (Home, Investments, Distributions, Documents, Account, sign-in) for plan step 4. They are not measured.

## Sign-in location (signin-home.txt)

15-07 had not merged at edfa3457 (no 15-07-SUMMARY.md, no signin.js or signin.css). Sign-in lives in portal.js (NS.views['sign-in']) and portal.css (.auth), and this plan restyled it there.

## Server test count

Base count measured on the start commit: 623 (O/base-count.txt). This plan adds no server tests (+0 declared). Final gate: `server tests 623 = base 623 + 0 declared`.

## Screenshots (for the owner; this tree)

Folder: /tmp/claude-0/s/873681407571/scratchpad/exec-18-07/checks-out/look-investor-pages/ (each also has a -full.png, the whole length)

- Home: home-desktop.png (1280x800), home-phone.png (390x844), overview-tablet.png (768x1024)
- Investments: investments-desktop.png, investments-phone.png, investments-tablet.png
- Distributions: distributions-desktop.png, distributions-phone.png, distributions-tablet.png, distributions-chart-desktop.png, distributions-chart-phone.png
- Documents: documents-desktop.png, documents-phone.png, documents-tablet.png
- Account: account-desktop.png, account-phone.png, account-tablet.png
- Sign-in: sign-in-desktop.png, sign-in-phone.png, sign-in-tablet.png
- Also: updates-*, preferences-*, subscribe-*, taxdoc-*, co-*, one-investment-*, portfolio-*
- garish-home-desktop.png and garish-home-phone.png: the sponsor's primary set to the garish green #39FF14. The bars, links and buttons show as a deep green (#377B2F) on white panels; no large area is filled with it.
- base-home-desktop-full.png and base-home-phone-full.png: Home on the start commit, for comparison.

## Known stubs

None. The pages part's `todo` stub was replaced by the real part in Task 3.

## Owner check pending

Nothing here is ready until the owner has checked it on his own devices (18-12).

## Self-Check: PASSED

All 12 listed commits exist; the created and modified files exist; gate lines quoted from O/gate.txt of the final run.
