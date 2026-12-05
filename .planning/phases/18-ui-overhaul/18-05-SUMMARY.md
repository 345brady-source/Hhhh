---
phase: 18-ui-overhaul
plan: 05
subsystem: report builder (console-reports, reports-ui.js, rb- classes)
tags: [ui, regal, panels, phone, reports]
requires: [18-01 gate18 and SAME SCREENS, 18-02 tokens and base.css panel rule]
provides: [report builder on the regal tokens, REPORTS LOOK check (2 parts)]
affects: [assets/css/reports.css]
key-files:
  created: [.planning/phases/18-ui-overhaul/checks/look-reports.js]
  modified: [assets/css/reports.css]
decisions:
  - "The preview panel is drawn by CSS on the existing .rb-pv wrapper; no class was added to reports-ui.js"
  - "Buttons, fields and choice rows follow 18-UI-SPEC 7.5/7.6 scoped to .rb (console.css's global .cs-btn untouched)"
metrics:
  server_tests: "623 = base 623 + 0 declared"
  completed: 2026-12-05
status: complete, owner check pending
---

# Phase 18 Plan 05: report builder in the regal look

The report builder's form and preview are each one complete panel (white surface, 1px rule on four sides, 22px radius,
the steel-tinted underlay). The saved reports sit on dotted rules. Labels, choice rows, fields and buttons use the
18-UI-SPEC tokens. The on-screen paper preview keeps its own paper colours, and the generated PDFs and workbooks are
unchanged. Owner check pending: nothing here is called ready until the owner has looked at it on his phone and desktop.

## Failures first

- **The closing gate ended GATE_EXIT=1.** Its three GATE FAIL lines are all missing owner files, not real failures and not
  passes: TWO PERSONS and AGREEMENT NAME print `NOT RUN: the first agreement is missing (.../real-agreement/agreement.pdf)`
  (the owner's confidential agreement is not in this container). MEASURE prints `FAIL hashes: pins.json (pinned values,
  without the explained list) differs from its recorded hash (now 8eae05dacb15)`; the orchestrator classed this as a missing
  owner file that cannot be recovered here. Every other step passed (71 GATE ok lines). Because of these, the plan's Task 2
  automated block does not exit 0 (VERIFY2_EXIT=1); every other condition in it holds.
- **sloplint18 (Task 2 step 0) was not run.** The orchestrator told me not to use Hallmark/sloplint (not installed; the
  owner decides when). The DOMs it would read are saved (O/dom/reports-{desktop,phone}-{list,editor}.html) so it can run later.
- **The first closing gate (before the harness fix) failed 17 steps.** I classified every one of those FAIL lines in a
  script: each one was the shared focus-policy console line ("Permissions policy violation: focus-without-user-activation
  ..."), or a missing owner file. None was caused by this plan. After I merged the harness fix (below), all of those steps pass.
- My own check had a bug: the first Task 1 verify run exited 1. The parts were kept from a run on the same tree, and a kept
  part does not replay the NOTE WebKit line. Fixed (see Deviations).

## Evidence as produced

### Task 1, step 0: start server count

`npm test` in server/ on the start commit (O/st-base.txt): `# tests 623`, `# pass 623`, `# fail 0`. O/base-count.txt = 623
(the plan wrote 622 on main at e1bf3c3; this start commit carries one more test from the merged work; floor -ge 622 holds).

### Task 1, RED (O/red-1.txt, start tree, before any product change)

```
NOTE WebKit not run: Chromium with the iPhone profile stands in; the owner's iPhone check covers Safari
FAIL desktop desktop: the error line ("Choose at least one offering.") is drawn in --color-bad (rgb(161, 42, 42)) :: {"text":"Choose at least one offering.","color":"rgb(180, 35, 24)"}
FAIL desktop desktop: the saved reports (2) sit on 1px dotted --color-rule-dot rules (rgb(185, 195, 209)), none above the first or under the last :: [... {"top":"1px solid","color":"rgb(216, 222, 231)" ...}]
FAIL desktop desktop: the preview (.rb-pv) is one complete panel (lib18.panelOk; 1px --color-rule on four sides, --radius-panel 22px, the panel surface) :: {"panelOk":{"ok":false,"borders":false,"radius":false,"shadow":"none"} ...}
FAIL desktop desktop: field labels (10) are 14px 600 --color-ink-2 :: [{"el":"span \"Report type\"","size":"12px","weight":"500","color":"rgb(59, 74, 94)"} ...]
FAIL desktop desktop: primary actions (6) per §7.5: navy fill, on-night text, 600, radius --radius-inner :: [{"el":"button.cs-btn.cs-btn-primary \"Create\"", ... "weight":"500","radius":"999px" ...}]
FAIL desktop desktop: secondary actions (25) per §7.5: clear, 1px ink border, ink text, radius --radius-inner :: [{"el":"button.cs-btn \"Delete\"","bg":"rgb(255, 255, 255)", ... "radius":"999px", ... "bc":"rgb(216, 222, 231)" ...}]
FAIL desktop desktop: every rb- rule of reports.css outside the paper preview takes its colours from tokens (no literal colour or literal fallback) :: [".rb-msg { color: var(--cv-danger, #B42318) }",".rb-photo-wait { background: #EEF0F2 }",".rb-area { background: #FFFFFF }"]
FAIL phone phone: the error line ("Choose at least one offering.") is drawn in --color-bad (rgb(161, 42, 42)) :: {"text":"Choose at least one offering.","color":"rgb(180, 35, 24)"}
FAIL phone phone: the saved reports (2) sit on 1px dotted --color-rule-dot rules ...
FAIL phone phone: the preview (.rb-pv) is one complete panel ... {"panelOk":{"ok":false,"borders":false,"radius":false,"shadow":"none"} ...}
FAIL phone phone: field labels (10) are 14px 600 --color-ink-2 :: [{"el":"span \"Report type\"","size":"12px","weight":"500", ...}]
FAIL phone phone: primary actions (6) per §7.5: navy fill, on-night text, 600, radius --radius-inner ...
FAIL phone phone: secondary actions (25) per §7.5: clear, 1px ink border, ink text, radius --radius-inner ...
FAIL phone phone: fields (7) per §7.6: 1px --color-edge, radius --radius-inner, white, 44px or taller :: [{"el":"select#rb-type","size":"16px","h":42, ...}]
FAIL phone phone: every rb- rule of reports.css outside the paper preview takes its colours from tokens ...
FAIL phone phone: every button, link, select and option row in .rb (52, list and editor) is 44px tall or more :: [{"el":"select#rb-type ...","h":42}, ...]
REPORTS LOOK: FAIL (parts run: 2) - desktop, phone
```

Passing on the start tree already (kept as guards, not as proof of this plan): the form panel (the editor's cs-panel is a
complete panel through 18-02's base.css), the paper's computed values (base = base), accent-color navy (the console's
--cv-accent is --color-night), every text field 16px on the phone, one column, scrollWidth 390.

### Task 1, GREEN (O/t1.txt, after the reports.css restyle; fresh run, no part kept)

```
NOTE WebKit not run: Chromium with the iPhone profile stands in; the owner's iPhone check covers Safari
...
PASS phone phone: the document is 390px wide (scrollWidth 390) on the list and in the editor
PASS phone phone: no script error
PASS phone phone: zero requests left the origin
REPORTS LOOK: PASS (parts run: 2)
VERIFY_EXIT=0   (the plan's Task 1 <automated> block, run verbatim)
```

The first verify run printed VERIFY_EXIT=1: both parts were KEPT from the run before (same tree), and a kept part replays
its PASS lines but not the NOTE WebKit line, which lib18 prints at the first framedAt. Fixed in look-reports.js by
calling X.notePhone() once per run; the rerun above is fresh (the check's edit changed the tree key).

### Task 2

walk12 (B-1), the base tree made with `git archive` of the start commit into O/base-tree, then this checkout; same NODE_PATH, P6_OUT, P6_SHOTS:

```
O/walk12-base.txt: WALK12: PASS (steps run: 28)
O/walk12.txt:      WALK12: PASS (steps run: 28)
```
O/base-tree removed afterwards (`test ! -e` holds). W-1: `git diff --quiet e6e89912 HEAD -- assets/js/reports.js
assets/js/reports-pdf.js assets/js/reports-run.js assets/js/reports-data.js assets/js/reports-templates.js
assets/js/reports-deliver.js assets/js/reports-record.js assets/js/filesout.js` holds (generators byte-identical).

LOOK18_DOM run (O/look-dom.txt): `REPORTS LOOK: PASS (parts run: 2)`, four DOMs in O/dom. sloplint18: not run (above).

Merge before the final gate (orchestrator's instruction): origin/wip/18-wave2-own-fonts-18-02 at 0ded6e31 (main f269423a,
the focus-policy harness fix: P6 lib.js + console-filter-selftest.js, no product file) merged with a normal merge as
eea9d6b6. base-commit.txt stays e6e89912 (the start commit).

Closing gate on eea9d6b6 (O/gate.txt), last 40 lines:

```
GATE ok   server tests 623 = base 623 + 0 declared
GATE ok   DELIVER FLOW
GATE ok   REPORT FIXES
GATE ok   REPORTS FLOW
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
GATE ok   FOUNDATION LOOK
GATE ok   REPORTS LOOK
GATE ok   SAME SCREENS
GATE_EXIT=1
```
GATE FAIL lines (all missing owner file): TWO PERSONS (NOT RUN, agreement.pdf missing), MEASURE (pins.json hash),
AGREEMENT NAME (NOT RUN, agreement.pdf missing). O/gate/same-screens.txt ends `SAME SCREENS: PASS (parts run: 11)`.
Also GATE ok: REPORTS FLOW (8), DELIVER FLOW (8), EMAIL DIALOG, WAYS OUT, NO NETWORK, SAFARI FINISH, HELP CHAT, SIGNING
DOCUMENTS, PHONE LAYOUT, SCREEN EDGES, PRESS AND CO-INVESTOR, HELP PREVIEW and the rest of the reference gate.

## What changed (assets/css/reports.css only; reports-ui.js untouched, no class added)

- `.rb-pv` (the existing preview wrapper) uses base.css's panel declarations: --color-panel surface, 1px --color-rule, --radius-panel,
  --panel-edge + --shadow-panel, 24px padding (16px at 900px and under), 32px under it. The PDF drawn in the page (`.rb-pdf`)
  was a bordered box. It is now a section divided by a rule inside that panel, so no panel sits inside another.
- Saved reports (`.rb-item`): 1px dotted --color-rule-dot between rows, none above the first or under the last.
- Labels (`.rb .cs-field > span:first-child`, `legend`): 14px 600 --color-ink-2. Text fields and selects in .rb: 16px; 44px tall at 900px and under.
- `.rb-msg`: --color-bad (the literal `var(--cv-danger, #B42318)` fallback removed; --cv-danger never existed).
- Choice rows (`.rb-opt`): bordered rows (1px --color-rule, --radius-inner, min 44px), the checked one ringed in --cv-accent (navy).
  Option inputs keep accent-color --cv-accent (navy; managed sponsor staff keep the console's brand exception).
- Actions in .rb (§7.5): secondary clear with a 1px --color-ink border and ink text; primary navy fill (--cv-accent) with
  on-night text; 600 weight; --radius-inner; 40px tall with a 44px hit area at 1280, 44px at 900px and under; hover --color-band /
  night-2, pressed --color-band-2, no movement on press; transitions on colour, border and background only (120ms).
- Fields outside .cs-field (accent hex, figures, split rows, toolbar select, rich-text area): --color-edge, --radius-inner,
  --color-panel, --color-ink, 16px. `.rb-area` lost its literal #FFFFFF / #1A1D21.
- Thumbnail placeholder: `.rb-photo-wait` uses --color-band; inside the paper (`.rb-photo .rb-photo-wait`) it keeps #EEF0F2.
- Paper preview unchanged: .rb-doc, .rb-cover*, tables, tiles, legends, notes, the PDF's pages keep their literal colours
  (REPORTS LOOK compares .rb-doc and .rb-cover computed background and ink with the base tree: equal at both sizes).

## Screenshots (for the owner)

In O/shots (also O/checks-out/look-reports):
- reports-look__desktop__desktop-list.png: 1280x800. The Investor reports tab: the 506 line, then the New report panel (Report type,
  Start from, Name, Saved for as two bordered choice rows with "This firm" ringed in navy, and a navy Create button), and the
  top of Saved reports.
- reports-look__desktop__desktop-list-full.png: the same screen at full length, with the two saved reports on dotted rules,
  each with a navy Open button and an outlined Delete button.
- reports-look__desktop__desktop-editor.png / -full.png: the editor at 1280. "Back to reports" outlined. The form panel holds
  Name, Saved for and the section rows, with outlined Move up / Move down / Edit buttons at 10px corners. Then the Preview for
  panel (Fund, Period, Who as bordered choice rows, Preview as). Then the preview panel: the paper page, white with its
  coloured cover band exactly as before, and See the PDF (navy), Download PDF and Download spreadsheet (outlined) inside the
  same panel. Generate and Archive follow as their own panels.
- reports-look__phone__phone-list.png / -full.png and phone-editor.png / -full.png: the same screens on the iPhone profile
  (390x844), one column, every control 44px or taller, nothing wider than the screen.
- reports-look__desktop__base-desktop-editor-full.png and reports-look__phone__base-phone-editor-full.png: the editor on the
  start commit, for before/after comparison (the preview was not a panel; the buttons were pills).
- walk12__*.png: the 28 steps of the owner's report-builder walk on this tree.

## Deviations

1. [Rule 1, my own check] look-reports.js calls X.notePhone() once per run. A part kept from an earlier run on the same tree
   replays only its PASS lines, so the plan's `grep -q '^NOTE WebKit not run'` failed on a rerun. Commit 34106458.
2. [Order] The LOOK18_DOM behaviour (Task 2 step 0) was written into look-reports.js with the check in Task 1, not added
   in Task 2. Its first saved DOMs on the final tree come from the Task 2 run. Because a part kept on the same HEAD saves
   no DOM, the pre-merge DOM run used GATE_FRESH=1 on that one command. The final run was on a new HEAD and ran fresh
   without it.
3. [Orchestrator instruction] sloplint18 not run (see Failures). The Task 2 automated block was run as written, without the
   sloplint segment.
4. [Orchestrator instruction] Merged origin/wip/18-wave2-own-fonts-18-02 at 0ded6e31 (focus-policy harness fix) before the
   final gate: eea9d6b6.
5. [Rule 2, spec 7.2] `.rb-pdf` changed from a bordered box to a section divided by a rule, so that the new preview panel
   holds no box (one panel level). It is only on screen after "See the PDF".
6. [Spec 7.6, legibility] `.rb .rb-x` (the round remove button over a photo thumbnail) keeps a --color-panel background.
   Without it, the new clear secondary style would leave the X unreadable over the photo.
7. [Spec 7.6] Choice rows `.rb-opt` became bordered rows, and `.rb-sub` (offering choices under "Chosen offerings") is
   indented with margin instead of padding, so the border is indented as well; the fieldset gap is 8px (touch spacing floor).
8. Start server count 623, not the 622 the plan expected (the start commit carries one more test); the floor -ge 622 holds
   and the gate printed exactly `server tests 623 = base 623 + 0 declared`.
9. STATE.md / ROADMAP.md not updated on this wip branch: the orchestrator merges wave work, and several plans run at once.

## Known stubs

None.

## Commits

- 843e1c16 wip(18-05): save (check draft)
- 7f7fccb8 test(18-05): REPORTS LOOK check, red on the start tree
- 9c41e383, 36542cc5 wip(18-05): save (restyle in progress)
- 34106458 feat(18-05): report builder on the regal tokens, form and preview each a panel
- eea9d6b6 merge(18-05): wave 2 branch at 0ded6e31 (focus-policy harness fix) into 18-05
- (this SUMMARY commit)

Owner check pending.

## Self-Check: PASSED

Files (look-reports.js, reports.css, screenshots, gate.txt, walk12.txt) and commits 843e1c16, 7f7fccb8, 9c41e383, 36542cc5, 34106458, eea9d6b6 verified present.
