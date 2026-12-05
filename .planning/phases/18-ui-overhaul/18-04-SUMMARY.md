---
phase: 18-ui-overhaul
plan: 04
subsystem: e-sign (sender console, signing views, field editor, signature dialog)
tags: [ui, phase-18, esign, ledger, regal-look]
requires: [18-02 tokens and panel system, 18-03 --brand-fill and --brand-fill-ink]
provides: [esign.css on the regal tokens, checks/look-esign.js (ESIGN LOOK, 4 parts), checks/base-vs-plan.sh]
affects: [assets/css/esign.css]
key-files:
  created: [.planning/phases/18-ui-overhaul/checks/look-esign.js, .planning/phases/18-ui-overhaul/checks/base-vs-plan.sh]
  modified: [assets/css/esign.css, .planning/phases/18-ui-overhaul/checks/same-screens.js, .planning/phases/18-ui-overhaul/deferred-items.md]
decisions:
  - "The e-sign ledgers are scoped to console-esign and the envelope page with :has() on what only they draw (the Envelopes/Templates switch, the envelope's Details); no esign.js class was added"
  - "The field editor's sheets take a 1px rule edge taken out of their padding, so the document keeps its width and every field box stays put"
metrics:
  completed: 2026-12-05
  server-tests: "623 = base 623 + 0 declared"
status: owner check pending
---

# Phase 18 Plan 04: e-sign screens in the regal look

The E-sign list and envelope page are now ledger panels: small-caps heads on an ink rule, dotted rows, and each status shown as its word with a tint and a border. The signing bar now has the panel surface and a rule edge, with the investor's Finish/Start in the firm's fill colour (navy in the console). The field editor's sheets and toolbars and the signature adoption dialog take the regal tokens. Every field box and Review marker is measured at the same place as on the start tree, within 0.5px, at 1280 and on the phone. Nothing here is called ready: **owner check pending** (18-12).

## Failures first

- **GATE_EXIT=1.** The closing gate18 run on the final tree printed four GATE FAIL lines:
  - `GATE FAIL TWO PERSONS` and `GATE FAIL AGREEMENT NAME`: **missing owner file.** NOT RUN, because the owner's agreement PDF is missing (SCRATCH/real-agreement/agreement.pdf). Not a pass.
  - `GATE FAIL MEASURE`: **missing owner file.** Its only FAIL line is `FAIL hashes: pins.json (pinned values, without the explained list) differs from its recorded hash (now 8eae05dacb15)` (the stale backup). Not a pass.
  - `GATE FAIL BRAND MARKS` (18-03's check, case "report"): it expects brand-fill and brand-fill-ink to be **new** against the gate's base tree. My start commit edfa3457 already holds 18-03's brand.js, so nothing is new and every firm fails that case. 18-04 changes no brand.js or tenants.js line (`git diff --quiet edfa3457 HEAD -- assets/js/brand.js assets/js/tenants.js` holds). On this final tree, judged against 18-03's own start tree (e6e89912, neither P18_BASE nor P18_BASE_COMMIT set), it printed `BRAND MARKS: PASS (cases run: 10)` (O/brand-report-pre1803.txt). Logged in deferred-items.md for 18-03's owner. Not fixed here: not this plan's file. **Rerun after the fix (see "After the gate" below): `BRAND MARKS: PASS (cases run: 10)`.** The full gate was not rerun, so GATE_EXIT=1 above is the last full-gate result.
- **sloplint18 not run.** Hallmark/sloplint is not installed (/root/.claude/skills/hallmark/scripts/sloplint.mjs is absent), and the owner decides when it is. The 14 DOM files it would read are saved in SCRATCH/exec-18-04/dom/ (esign-<desktop|phone>-<w9|agreement|signature|esign-list|countersign|envelope|editor>.html, written by `LOOK18_DOM=O/dom ... look-esign.js`, whose run ended `ESIGN LOOK: PASS (parts run: 4)`). The Task 3 verify cannot pass while that step cannot run.
- **CONTEXT binding item (a) (sign-<id> in SAME SCREENS) was missing from the gate run above.** It is now added at the orchestrator's direction (see "After the gate" below). SAME SCREENS was rerun on its own, not the full gate.
- The tree changed during the gate run. A docs-only commit (deferred-items.md) landed while SAME SCREENS ran; the gate noted "the tree changed while step check-same-screens ran; its result is not kept for a rerun". No product file changed after the gate started.

## What was done

- **Task 1** (`assets/css/esign.css`): I mapped the `--es-*` chrome tokens onto `--color-*`: in the console, `--es-accent` is navy (`--color-night`). On the investor side and in `:root`, `--es-accent`/`-ink`/`-text` are `--brand-fill`/`--brand-fill-ink`. `--es-paper*`, `--es-ink-*`, `--es-hand-*` and `--es-r*` are unchanged, and so are all page and field-box rules. On console-esign and console-envelope-<id>, scoped with `:is(.cs:has([data-action="es-tab"]), .cs:has(.es-kv))`:
  - table heads are Ysabeau SC 14px 500 ink-3 on a 1px `--color-ink` rule
  - rows are on 1px dotted `--color-rule-dot`, with none under the last row
  - `.num`/`.nowrap` cells use tabular lining figures
  - title cells are Brygada 16px
  - badges are 14px 600 with a 1px border in their own colour on a 10% tint (neutral: ink-2 on band), radius `--radius-inner`
  - the Details list sits on dotted rules with Ysabeau SC terms

  The signing bar has a `--color-panel` surface, a 1px `--color-rule` edge, `--radius-panel` and the panel underlay (none inside the wizard's own panel). The investor's primary uses `--brand-fill` with `--brand-fill-ink` text. Bar buttons, the zoom control and the tray input use `--radius-inner`.
- **Task 2**:
  - **Field editor:** the sheets (`.fe-rail`, `.fe-stage`, `.fe-props`) are complete panels: `--color-panel`, a 1px `--color-rule` edge, `--radius-panel` and the panel shadow. Each sheet's padding is 1px less, so the document's width is the same to the pixel. The selected field's toolbar (`.fe-tools`) has the panel surface, a rule edge, `--radius-inner` and `--shadow-pop`. Wells, signer rows, field types, the review list's buttons, kbd keys, and the console buttons and icon buttons inside the editor use `--radius-inner`. Dividers use the rule tokens.
  - **Signature dialog** (`.sg-dlg`): `--color-panel`, a 1px `--color-rule` edge, `--radius-panel` and `--shadow-pop`. The head has the panel surface and rule. Switches, tabs, ink chips, cells, style cards, pads, pad buttons and the choose button use `--radius-inner`, and the investor's Adopt button uses `--brand-fill`. Width, the phone bottom sheet, the faces and the inks are unchanged.
- **Task 3**: `look-esign.js` saves each measured screen when LOOK18_DOM is set. I wrote `checks/base-vs-plan.sh` and ran it for phase 3 (sig) and phase 2 (ed). I merged the orchestrator's main (claude/trusting-lovelace-14uut5 at 8d185275) before the gate, with a normal merge: it brought only 18-03's SUMMARY change, because the emails-page.js change was already on my base in c828d647. base-commit.txt stays edfa3457.
- **esign.js: no class added.** The ledger look is reached from existing classes (`:has()` scope). `git diff edfa3457 HEAD -- assets/js` is empty.

## Base versus plan (Task 3, rerun after the merge, files removed first)

| Check | Base tree | This tree | Last line (both) | New FAIL |
|-------|-----------|-----------|------------------|----------|
| phase 3 signatures.js (sig) | 70 PASS / 0 FAIL | 70 PASS / 0 FAIL | 70/70 passed | none |
| phase 2 editor.js (ed) | 104 PASS / 0 FAIL | 104 PASS / 0 FAIL | 104/104 passed | none |

Per-pair conditions of the verify: `sig PAIR-OK`, `ed PAIR-OK`, `base tree removed`. In the reference gate, phase 4 signing scored base 75 PASS / 0 FAIL and plan 75 PASS / 0 FAIL, and phase 5 record scored base 40 PASS / 0 FAIL and plan 40 PASS / 0 FAIL.

## Gate (GATE_OUT=SCRATCH/exec-18-04, last 40 lines of gate.txt)

Other lines of the run: `GATE ok   server tests 623 = base 623 + 0 declared`, `GATE ok   SIGNING DOCUMENTS (8)`, `GATE ok   TITLES AND EDITOR (4)`, `GATE ok   SCREEN EDGES (5)`, `GATE ok   PHONE LAYOUT (8)`, `GATE ok   signing: no FAIL the base lacks`, `GATE ok   record: no FAIL the base lacks`, `GATE ok   EMAILS PAGE`; gate/same-screens.txt ends `SAME SCREENS: PASS (parts run: 11)`; gate/look-esign.txt ends `ESIGN LOOK: PASS (parts run: 4)` (83 PASS, 0 FAIL; BOXES w9 2, agreement 14, countersign 14, envelope 14 at each size; editor 15 at each size).

```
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
GATE FAIL BRAND MARKS
  brand-marks.js: the last line should be: BRAND MARKS: PASS (cases run: 10)
  brand-marks.js: the last line was:       BRAND MARKS: FAIL (cases run: 10) - report
GATE ok   ESIGN LOOK
GATE ok   FOUNDATION LOOK
GATE ok   REPORTS LOOK
GATE ok   SAME SCREENS
GATE note: the tree changed while step check-same-screens ran; its result is not kept for a rerun
GATE_EXIT=1
```

## After the gate: sign-<id> in SAME SCREENS, main merged, BRAND MARKS rerun

**sign-<id> (18-CONTEXT "After 18-01" (a), line 118).** screens18.js holds no screen lists, only the DIALOGS table and RULES. The walked screens are listed in same-screens.js, so sign-<id> is added there. Only this screen was added. No rule was added or changed in screens18.js, so the comparison uses the rules already in place.

- Where: flowsWalk, after "e-sign envelope". As the investor the invitation made, a later agreement from the firm is created with `NS.esign.createFromTemplate` (the way phase 4's signing-step.js makes it). The walk then opens `#sign-<id>`, waits for `.es-doc-sign .es-page img`, and records the screen as "investor sign-<id>". If no envelope or no page is drawn, the screen is kept as an error and fails.
- Commit: 77271c27 (wip save; holds the same-screens.js change).
- **Recorded on the start tree.** edfa3457 was extracted with `git archive | tar -x`, as the gate extracts its base tree. Only the new same-screens.js was copied in (the start tree's product files are byte-identical to edfa3457), with P18_BASE set to that folder and `--only flows-desktop,flows-phone`. Output: SCRATCH/exec-18-04/same-screens-start.txt; the folder was removed after the run.
  ```
  24:PASS flows-desktop investor sign-<id>
  51:PASS flows-phone investor sign-<id>
  PASS flows-phone screens recorded on both trees: 23
  SAME SCREENS: PASS (parts run: 2)
  ```
- **Final tree** (all 11 parts, selftest included; P18_BASE = a fresh `git archive` of edfa3457, through heavy.sh). Output: SCRATCH/exec-18-04/same-screens-final.txt; EXIT=0; 339 PASS lines, 0 FAIL lines.
  ```
  200:PASS flows-desktop investor sign-<id>
  204:PASS flows-desktop screens recorded on both trees: 23
  227:PASS flows-phone investor sign-<id>
  231:PASS flows-phone screens recorded on both trees: 23
  370:SAME SCREENS: PASS (parts run: 11)
  ```

**Main merged.** origin/claude/trusting-lovelace-14uut5 at 08a15612 (the BRAND MARKS "report" fix) was merged with a normal merge, with no conflicts. Merge commit: cfbe075b. base-commit.txt stays edfa3457.

**BRAND MARKS rerun** on the merged tree, run alone (P18_BASE = the edfa3457 base tree, through heavy.sh). Output: SCRATCH/exec-18-04/brand-marks-rerun.txt; EXIT=0.
```
NOTE report compares with the tree before plan 18-03: commit e6e89912e1dd (not P18_BASE)
BRAND MARKS: PASS (cases run: 10)
```

## Screenshots for the owner (final tree, SCRATCH/exec-18-04/screens/)

- desktop-esign-list.png: E-sign at 1280x800. The envelope list in one panel; small-caps column heads on a dark rule, dotted row lines, "Out for signature" and "Completed" as bordered, tinted words.
- desktop-envelope.png: an envelope page at 1280 wide, full length. Recipients, Details (dotted lines, small-caps terms), the Document preview with the field boxes, and the audit trail.
- desktop-agreement.png / desktop-countersign.png: the investor's and the firm's signing views at 1280x800. A white signing bar with a thin edge; Finish in the firm's colour (investor) or navy (firm).
- desktop-editor.png: the field editor at 1280x800. Three white panels with thin edges; a Review field selected with "Confirm this field".
- desktop-signature.png: the signature adoption dialog at 1280x800.
- phone-*.png: the same six screens on the phone profile (390x844 at 3x). The signing bar at the bottom of the screen; the signature dialog as a bottom sheet.

## Deviations from Plan

1. **[Rule 3] The signing views draw `.es-f` boxes, not `.es-fld`.** `.es-fld` is the editor's box. The geometry comparison measures `.es-f, .es-fld` and the Review marker `.es-fld-flag`, each against its own page (`.es-page`), and also compares the page sizes. "Within 0.5px" is taken relative to the page, because the plan says "on the same page".
2. **[Rule 1, check] The first editor RED found 0 Review markers on both trees.** The one field marked in P2's EXTRA (tf-name) is too low for the word "Review" to be drawn. The editor part now also marks the signature line (tf-sig), so a marker is drawn and measured (15 = 14 boxes + 1 marker). Both REDs are kept: O/red-2.txt (both parts) and O/red-2b.txt (editor after the fix).
3. **Save commits hold the code.** Save rule 2 (commit after each edit round) put look-esign.js and the CSS into wip save commits before their test/feat commits. Each test/feat commit names the save commit that holds its code and carries the evidence in this SUMMARY.
4. **Server count 623, not the plan's 622** (13-09 added one on main before my start). The verify floor `-ge 622` holds, and the gate printed `server tests 623 = base 623 + 0 declared`.
5. **The signature part reads control heights with any `::after` hit area counted** (spec §9: 40px controls carry a 44px hit area through `::after`). On the phone every control measured 44px or more with no CSS change to heights.
6. **The editor's sheets are `--radius-panel` (complete panels, D-15).** `--radius-inner` (10px) is used for everything inside them, the selected field's toolbar included, which is how I read the plan's "--radius-inner (10px)".
7. **Shared rules outside esign.css are not restyled here:** the shared `#dlg`/`.dlg-head` (other dialogs), `.btn` secondaries and the onboarding wizard's own panel. They belong to the plans that own those files.
8. **same-screens.js is not in 18-04-PLAN's file list.** It was changed after the gate, at the orchestrator's direction, to carry 18-CONTEXT binding item (a) (sign-<id> only). screens18.js is unchanged, because it holds no screen lists.

## Known Stubs

None.

## Threat Flags

None. No network, auth, storage or schema surface was added. T-18-10 is mitigated: look-esign compares every field box and Review marker with the base tree, and the phase 2/3/4/5 comparisons show no new FAIL. T-18-11 is mitigated: --es-hand-* and --es-ink-* are untouched, and the signature part asserts the faces and inks equal the base on both sizes.

## Task 1 RED (O/red-1.txt, as produced; long lines cut at 330 characters)

```
NOTE WebKit not run: Chromium with the iPhone profile stands in; the owner's iPhone check covers Safari
FAIL sender desktop E-sign list (console-esign): table heads (5) in Ysabeau SC on a 1px solid --color-ink rule (rgb(15, 27, 42)) :: [{"text":"Document","family":"\"Ysabeau Office\", \"Segoe UI\", system-ui, sans-serif","rule":"1px solid rgb(216, 222, 231)"},{"text":"Recipients","family":"\"Ysabeau Office\", \"Segoe UI\", system-
FAIL sender desktop E-sign list (console-esign): body rows (2) on 1px dotted --color-rule-dot rules (rgb(185, 195, 209)), none under the last row :: [{"table":"Document","row":0,"last":false,"edges":["1px solid rgb(185, 195, 209)","1px solid rgb(185, 195, 209)","1px solid rgb(185, 195, 209)","1px solid rgb(185, 195, 209)","1px s
FAIL sender desktop E-sign list (console-esign): status badges (2: Out for signature, Completed) carry their word, a 1px border in their colour and a tint :: [{"text":"Out for signature","color":"rgb(59, 74, 94)","bg":"rgb(227, 234, 243)","border":["0px none rgb(59, 74, 94)","0px none rgb(59, 74, 94)","0px none rgb(59, 74, 94)",
FAIL sender desktop envelope page (console-envelope-<id>): table heads (9) in Ysabeau SC on a 1px solid --color-ink rule (rgb(15, 27, 42)) :: [{"text":"Order","family":"\"Ysabeau Office\", \"Segoe UI\", system-ui, sans-serif","rule":"1px solid rgb(216, 222, 231)"},{"text":"Signer","family":"\"Ysabeau Office\", \"Segoe UI\", syst
FAIL sender desktop envelope page (console-envelope-<id>): body rows (11) on 1px dotted --color-rule-dot rules (rgb(185, 195, 209)), none under the last row :: [{"table":"Order","row":0,"last":false,"edges":["1px solid rgb(185, 195, 209)","1px solid rgb(185, 195, 209)","1px solid rgb(185, 195, 209)","1px solid rgb(185, 195, 209)
FAIL sender desktop envelope page (console-envelope-<id>): status badges (2: Signed, Viewed) carry their word, a 1px border in their colour and a tint :: [{"text":"Signed","color":"rgb(31, 107, 74)","bg":"oklab(0.947241 -0.00857927 0.00305229)","border":["0px none rgb(31, 107, 74)","0px none rgb(31, 107, 74)","0px none rgb(31, 1
FAIL sender phone E-sign list (console-esign): table heads (5) in Ysabeau SC on a 1px solid --color-ink rule (rgb(15, 27, 42)) :: [{"text":"Document","family":"\"Ysabeau Office\", \"Segoe UI\", system-ui, sans-serif","rule":"1px solid rgb(216, 222, 231)"},{"text":"Recipients","family":"\"Ysabeau Office\", \"Segoe UI\", system-ui
FAIL sender phone E-sign list (console-esign): body rows (2) on 1px dotted --color-rule-dot rules (rgb(185, 195, 209)), none under the last row :: [{"table":"Document","row":0,"last":false,"edges":["1px solid rgb(185, 195, 209)","1px solid rgb(185, 195, 209)","1px solid rgb(185, 195, 209)","1px solid rgb(185, 195, 209)","1px sol
FAIL sender phone E-sign list (console-esign): status badges (2: Out for signature, Completed) carry their word, a 1px border in their colour and a tint :: [{"text":"Out for signature","color":"rgb(59, 74, 94)","bg":"rgb(227, 234, 243)","border":["0px none rgb(59, 74, 94)","0px none rgb(59, 74, 94)","0px none rgb(59, 74, 94)","0
FAIL sender phone envelope page (console-envelope-<id>): table heads (9) in Ysabeau SC on a 1px solid --color-ink rule (rgb(15, 27, 42)) :: [{"text":"Order","family":"\"Ysabeau Office\", \"Segoe UI\", system-ui, sans-serif","rule":"1px solid rgb(216, 222, 231)"},{"text":"Signer","family":"\"Ysabeau Office\", \"Segoe UI\", system
FAIL sender phone envelope page (console-envelope-<id>): body rows (11) on 1px dotted --color-rule-dot rules (rgb(185, 195, 209)), none under the last row :: [{"table":"Order","row":0,"last":false,"edges":["1px solid rgb(185, 195, 209)","1px solid rgb(185, 195, 209)","1px solid rgb(185, 195, 209)","1px solid rgb(185, 195, 209)",
FAIL sender phone envelope page (console-envelope-<id>): status badges (2: Signed, Viewed) carry their word, a 1px border in their colour and a tint :: [{"text":"Signed","color":"rgb(31, 107, 74)","bg":"oklab(0.947241 -0.00857927 0.00305229)","border":["0px none rgb(31, 107, 74)","0px none rgb(31, 107, 74)","0px none rgb(31, 107
FAIL signer desktop: the agreement's signing bar is --color-panel (rgb(255, 255, 255)) with a 1px solid --color-rule edge (rgb(216, 222, 231)) :: {"bg":"rgb(255, 254, 251)","edge":["0px none rgb(14, 31, 44)","0px none rgb(14, 31, 44)","0px none rgb(14, 31, 44)","0px none rgb(14, 31, 44)"]}
FAIL signer desktop: the bar's primary (Finish) fills with --brand-fill (rgb(0, 108, 149)), its text --brand-fill-ink (rgb(255, 255, 255)) :: [{"text":"Finish","bg":"rgb(0, 108, 149)","color":"rgb(252, 252, 249)"}]
BOXES w9 desktop 2
BOXES agreement desktop 14
BOXES countersign desktop 14
BOXES envelope desktop 14
FAIL signer phone: the agreement's signing bar is --color-panel (rgb(255, 255, 255)) with a 1px solid --color-rule edge (rgb(216, 222, 231)) :: {"bg":"rgb(255, 254, 251)","edge":["0px none rgb(14, 31, 44)","0px none rgb(14, 31, 44)","0px none rgb(14, 31, 44)","0px none rgb(14, 31, 44)"]}
FAIL signer phone: the bar's primary (Finish) fills with --brand-fill (rgb(0, 108, 149)), its text --brand-fill-ink (rgb(255, 255, 255)) :: [{"text":"Finish","bg":"rgb(0, 108, 149)","color":"rgb(252, 252, 249)"}]
BOXES w9 phone 2
BOXES agreement phone 14
BOXES countersign phone 14
BOXES envelope phone 14
ESIGN LOOK: FAIL (parts run: 2) - sender, signer
```

## Task 1 verify (O/t1.txt, tail -n 4, plus the BOXES lines)

```
BOXES w9 desktop 2
BOXES agreement desktop 14
BOXES countersign desktop 14
BOXES envelope desktop 14
BOXES w9 phone 2
BOXES agreement phone 14
BOXES countersign phone 14
BOXES envelope phone 14
PASS signer phone (base tree): zero requests left the origin
PASS signer phone: no script error
PASS signer phone: zero requests left the origin
ESIGN LOOK: PASS (parts run: 2)
```

The restyle itself is in save commit e66546bc (save rule 2 commits uncommitted work after each edit round).

## Task 2 RED (O/red-2.txt = the editor,signature run; long lines cut at 300 characters)

```
FAIL editor desktop: the editor's side sheets (aside.fe-rail, section.fe-stage, aside.fe-props) are --color-panel with a 1px solid --color-rule edge, in Ysabeau Office :: [{"el":"aside.fe-rail \"Fields for\nInvesto\"","bg":"rgb(255, 255, 255)","edge":["0px none rgb(15, 27, 42)","0px none rgb(15, 27,
FAIL editor desktop: the toolbars (div.fe-bar, div.fe-tools) in Ysabeau Office; the selected field's toolbar --color-panel, a --color-rule edge, --radius-inner :: [{"el":"div.fe-tools","bg":"rgb(255, 255, 255)","edge":["0px none rgb(15, 27, 42)","0px none rgb(15, 27, 42)","0px none rgb(15, 27, 42)",
FAIL editor desktop: the editor's controls (22) take --radius-inner (10px) :: [{"el":"button.es-tool \"Signature\"","radius":"999px"},{"el":"button.es-tool \"Initials\"","radius":"999px"},{"el":"button.es-tool \"Date signed\"","radius":"999px"},{"el":"button.es-tool \"Name\"","radius":"999px"},{"el"
BOXES editor desktop 14
FAIL editor desktop: the editor's 14 field boxes and Review markers (0 markers) each where the base tree draws them (within 0.5px of its page) :: []
FAIL editor phone: the editor's side sheets (aside.fe-rail, section.fe-stage) are --color-panel with a 1px solid --color-rule edge, in Ysabeau Office :: [{"el":"aside.fe-rail \"Fields for\nInvesto\"","bg":"rgb(255, 255, 255)","edge":["0px none rgb(15, 27, 42)","0px none rgb(15, 27, 42)","0px none rg
FAIL editor phone: the toolbars (div.fe-bar, div.fe-tools) in Ysabeau Office; the selected field's toolbar --color-panel, a --color-rule edge, --radius-inner :: [{"el":"div.fe-tools","bg":"rgb(255, 255, 255)","edge":["0px none rgb(15, 27, 42)","0px none rgb(15, 27, 42)","0px none rgb(15, 27, 42)","0
FAIL editor phone: the editor's controls (15) take --radius-inner (10px) :: [{"el":"button.es-signer.is-on \"Investor (each sub\"","radius":"999px"},{"el":"button.es-signer \"Co-investor (if an\"","radius":"999px"},{"el":"button.es-signer \"Kestrel Bay (count\"","radius":"999px"},{"el":"button.es-to
BOXES editor phone 14
FAIL editor phone: the editor's 14 field boxes and Review markers (0 markers) each where the base tree draws them (within 0.5px of its page) :: []
FAIL signature desktop: the dialog is a panel at elevation 2: --color-panel, a 1px solid --color-rule edge, --radius-panel (22px), --shadow-pop :: {"bg":"rgb(244, 243, 239)","edge":["0px none rgb(14, 31, 44)","0px none rgb(14, 31, 44)","0px none rgb(14, 31, 44)","0px none rgb(14, 31, 44)"],"radius":
FAIL signature phone: the dialog is a panel at elevation 2: --color-panel, a 1px solid --color-rule edge, --radius-panel (22px), --shadow-pop :: {"bg":"rgb(244, 243, 239)","edge":["0px none rgb(14, 31, 44)","0px none rgb(14, 31, 44)","0px none rgb(14, 31, 44)","0px none rgb(14, 31, 44)"],"radius":"2
ESIGN LOOK: FAIL (parts run: 2) - editor, signature
```

That run showed 0 Review markers on both trees (the one marked field, tf-name, is too low for the word to be drawn), so the editor part marks the signature line too; rerun of editor alone (O/red-2b.txt):

```
FAIL editor desktop: the editor's side sheets (aside.fe-rail, section.fe-stage, aside.fe-props) are --color-panel with a 1px solid --color-rule edge, in Ysabeau Office :: [{"el":"aside.fe-rail \"Fields for\nInvesto\"","bg":"rgb(255, 255, 255)","edge":["0px none rgb(15, 27, 42)","0px none rgb(15, 27,
FAIL editor desktop: the toolbars (div.fe-bar, div.fe-tools) in Ysabeau Office; the selected field's toolbar --color-panel, a --color-rule edge, --radius-inner :: [{"el":"div.fe-tools","bg":"rgb(255, 255, 255)","edge":["0px none rgb(15, 27, 42)","0px none rgb(15, 27, 42)","0px none rgb(15, 27, 42)",
FAIL editor desktop: the editor's controls (23) take --radius-inner (10px) :: [{"el":"button.es-tool \"Signature\"","radius":"999px"},{"el":"button.es-tool \"Initials\"","radius":"999px"},{"el":"button.es-tool \"Date signed\"","radius":"999px"},{"el":"button.es-tool \"Name\"","radius":"999px"},{"el"
BOXES editor desktop 15
FAIL editor phone: the editor's side sheets (aside.fe-rail, section.fe-stage) are --color-panel with a 1px solid --color-rule edge, in Ysabeau Office :: [{"el":"aside.fe-rail \"Fields for\nInvesto\"","bg":"rgb(255, 255, 255)","edge":["0px none rgb(15, 27, 42)","0px none rgb(15, 27, 42)","0px none rg
FAIL editor phone: the toolbars (div.fe-bar, div.fe-tools) in Ysabeau Office; the selected field's toolbar --color-panel, a --color-rule edge, --radius-inner :: [{"el":"div.fe-tools","bg":"rgb(255, 255, 255)","edge":["0px none rgb(15, 27, 42)","0px none rgb(15, 27, 42)","0px none rgb(15, 27, 42)","0
FAIL editor phone: the editor's controls (15) take --radius-inner (10px) :: [{"el":"button.es-signer.is-on \"Investor (each sub\"","radius":"999px"},{"el":"button.es-signer \"Co-investor (if an\"","radius":"999px"},{"el":"button.es-signer \"Kestrel Bay (count\"","radius":"999px"},{"el":"button.es-to
BOXES editor phone 15
ESIGN LOOK: FAIL (parts run: 1) - editor
```

## Task 2 verify (O/t2.txt: tail -n 4 and the BOXES lines; the verify command printed VERIFY2-OK)

```
BOXES w9 desktop 2
BOXES agreement desktop 14
BOXES countersign desktop 14
BOXES envelope desktop 14
BOXES w9 phone 2
BOXES agreement phone 14
BOXES countersign phone 14
BOXES envelope phone 14
BOXES editor desktop 15
BOXES editor phone 15
PASS signature phone: the six styles (formal Pinyon Script, flowing Mrs Saint Delafield, casual Caveat, quick Nothing You Could Do, neat Bad Script, bold Mr Dafoe) in the faces --es-hand-* names, as o
PASS signature phone: the two inks are #15357E and #17191D as on the base tree (rgb(21, 53, 126), rgb(23, 25, 29))
NOTE the tree changed while part signature ran; its result is not kept for a rerun
ESIGN LOOK: PASS (parts run: 4)
```

After that run the signature dialog head took the panel surface and rule (save commit after 4d8a1576); the closing gate reruns ESIGN LOOK on the final tree.

## Self-Check: PASSED

Files: look-esign.js, base-vs-plan.sh, esign.css, this SUMMARY present. Commits 240c1b01, e66546bc, 3e526b91, b03a1207, 4d8a1576, d9b99134, f4418358 present. 14 DOM files in SCRATCH/exec-18-04/dom, 12 screenshots in SCRATCH/exec-18-04/screens. server/node_modules link removed. Self-check covers presence only; the gate result above is GATE_EXIT=1 (owner-file steps and BRAND MARKS, see Failures first).
