# 19-25 paused (orchestrator's pause order, 2026-12-09)

The owner paused all work. This container's scratchpad will be lost, so everything measured is recorded here. Nothing here
is called ready: the owner has not checked the preview.

## Tree
- wip/19-25 = 970535ef: wip/final-merge 7b1cecdc plus only walk19.js and 19-WALKTHROUGH.md (`git diff --stat` checked).
- Base (PRE19) = bd6a7ed0 (.planning/AUTOPILOT.md).

## gate19 on 970535ef: stopped mid-run
Started 2026-12-09 04:48:17 UTC (GATE_FRESH=1, base bd6a7ed0). Stopped by the pause order at about 06:10 UTC, so there is no
GATE_EXIT line. Every GATE line it reached, verbatim:

```
GATE ok   server tests # fail 0
GATE ok   STATUS MATH (13)
GATE ok   FORM MAPS (3)
GATE ok   FORMS FLOW (34)
GATE ok   STATUS FLOW (26)
GATE ok   SERVER MODE (16)
GATE FAIL TWO PERSONS
GATE FAIL MEASURE
GATE ok   owner's folder: index.txt and four signed PDFs
GATE ok   EMAIL DIALOG (3)
GATE ok   AGREEMENT NAME
GATE ok   TAX REQUEST LEAVE (5)
GATE ok   WAYS OUT (7)
GATE ok   NO NETWORK (3)
GATE ok   EMBED DATA (3)
GATE ok   SAFARI FINISH (6)
GATE ok   BANK STEP TYPING (2)
GATE ok   HELP CHAT (10)
GATE ok   REAL FIRM (9)
GATE ok   SIGNING DOCUMENTS (8)
GATE ok   PHONE LAYOUT (8)
GATE ok   RECORD AND LOST AGREEMENT (7)
GATE ok   SCREEN EDGES (5)
GATE ok   WALK3 FIXES (9)
GATE ok   TITLES AND EDITOR (4)
GATE ok   PRESS AND CO-INVESTOR (10)
GATE ok   CO-INVESTOR SERVER (5)
GATE ok   HELP PREVIEW (6)
GATE ok   EMAILS PARITY (3)
GATE ok   EMAILS HONEST (8)
GATE ok   REPORTS FLOW (8)
GATE ok   DELIVER FLOW (8)
GATE ok   INDEPENDENT READER (6)
GATE ok   NACHA BUILD (11)
GATE ok   RETURNS MATCH (12)
GATE ok   ACH FLOW (11)
GATE ok   RETURNS FLOW (7)
GATE ok   INVESTOR FLOW (6)
GATE ok   PAYOUTS FLOW (7)
GATE ok   MESSAGES FLOW (7)
GATE ok   DATAROOM FLOW (8)
GATE ok   SERVER FLOW (6)
GATE ok   ROOM SERVER FLOW (6)
GATE ok   HONEST 14 (6)
GATE ok   SIGNIN FLOW (6)
GATE ok   ROLES FLOW (7)
GATE ok   INVESTOR SIGNIN (7)
GATE ok   PHASE15 HONEST (6)
GATE ok   CRM ADAPTER (3)
GATE ok   CRM MAP (6)
GATE ok   CRM CONSOLE (8)
GATE ok   CRM LEADS (6)
GATE ok   CRM EXPORT (4)
GATE FAIL WALK17 (4)
GATE ok   base is an ancestor of HEAD and HEAD moved
GATE ok   signing: base and plan each have PASS lines
GATE ok   signing: no FAIL the base lacks
signing: base 75 PASS / 0 FAIL; plan 75 PASS / 0 FAIL
GATE ok   record: base and plan each have PASS lines
GATE ok   record: no FAIL the base lacks
record: base 40 PASS / 0 FAIL; plan 40 PASS / 0 FAIL
# tests 756
# pass 756
# fail 0
GATE ok   server tests 756 = base 676 + 80 declared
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
GATE ok   EMAILS HONEST
GATE ok   EMAILS PAGE
GATE ok   EMAILS PARITY
GATE ok   INVITE MAIL
GATE ok   NOTICES MAIL
GATE ok   PORTAL MAIL
GATE ok   TAX NOTICE
GATE ok   DATAROOM FLOW
GATE ok   DATAROOM MODEL
GATE ok   INBOX MODEL
GATE ok   MESSAGES FLOW
GATE ok   NDA ESIGN
```

What the three GATE FAIL lines are:
- TWO PERSONS, MEASURE: reader side, held by the owner (orchestrator's ruling).
- WALK17 (4): its part `preview` failed. Its last line was "WALK17: FAIL (parts run: 4) - preview", and its FAIL line was
  "the built preview is there (<scratch>/build/b17)". The phase 17 preview build was not in this container; it is not a
  product failure. gate17 belongs to another session.

Still to run in gate19 when it stopped: the rest of the phase 14 checks (after NDA ESIGN), the phase 15 and 16 checks of
step 6, the phase 18 checks (step 5, including SAME SCREENS, PHONE LAYOUT DESKTOP vs base, FLOWS LOOK, CSP PAGES), all
phase 19 checks (step 7, including MANAGED SAME 19 and the layout checks), SLOPLINT19, OWN FONTS and the GATE_EXIT line.
gate19 has to be re-run whole on the final tree when work resumes. It took 6 h 27 m before, and restarts killed two runs.

## Measured on 970535ef before the pause
- walk19, 7 parts (no preview): `WALK19: PASS (parts run: 7)`. Per part, PASS/FAIL: sponsor-b 470/0, sponsor-a 470/0,
  investor-b 510/0, investor-a 510/0, dark 208/0, garish 740/0, uploads 14/0. 781 DOM snapshots.
- SLOPLINT19 over the 25 assets/css files changed since PRE19:
  `SLOPLINT19: FAIL (files: 25) - assets/css/layout-bento.css assets/css/layout-nightdesk.css assets/css/layout-office.css`.
  Only the known WARN 0->4, 0->5 and 0->13 (rule 74 slate swatches, kept by the owner's default); every other file is equal
  to the baseline or clean. Hallmark 04977e1, passed through HALLMARK_SLOPLINT.
- DOM sloplint on the 781 snapshots: `sloplint: 6715 FAIL, 1562 REFLEX, 4022 WARN across 781 file(s).` These have no
  baseline (the snapshots keep their stylesheets as links), so they are recorded, not judged.
- SHOTS19 (27 screens over the ten layouts, mock photos): stopped by the pause before its last line. 453 PASS lines, 0 FAIL.
  On the previous tree (d804b21e) studio-preview failed with net::ERR_INSUFFICIENT_RESOURCES in the tile frames. That was
  ruled a product defect and fixed in the tiles fix now in 7b1cecdc. This tree's studio-preview result was not reached.
- RED (Task 1): walk19 on the PRE19 tree gave `WALK19: FAIL (parts run: 8)`, every part.

## Post-gate list not yet done
1. gate19 whole on the final tree, to its GATE_EXIT line; every GATE FAIL line named.
2. SHOTS19 whole (both runs: the ten layouts light; office and nightdesk dark) and the studio-preview rerun on an idle
   machine, with the count sent to the orchestrator.
3. `python3 .planning/tools/preview/build.py <dir> fresh-19` on the final tree (after the gate: it rewrites the tracked
   .planning/tools/preview/diy-portal.html).
4. walk19 with WALK19_PREVIEW=<dir>, all 8 parts.
5. 19-WALKTHROUGH.md updated for the final tree (it still records the w11 walk): the check-family table, the gate's lines,
   the server count line, the screenshots list, the open choices, "Owner check pending".
6. Screenshots as JPEG on wip/19-25-shots (none committed to the product branch).
7. The owner's iPhone check of the published preview (Task 3), his answer quoted in 19-25-SUMMARY.md.

## To restart (fresh container)
`git fetch --unshallow`. Then do the setup in .planning/tools/build-session.md (vendor packages, heavy.sh, reader-data
archive) and `npm install` in server/. Hallmark comes from github.com/Nutlope/hallmark at 04977e1, passed through
HALLMARK_SLOPLINT. Then: `GATE_OUT=<dir>` with `<dir>/base-commit.txt` = bd6a7ed0, launched with nohup setsid. Use
GATE_FRESH=1 only on the first start; relaunch without it after a restart, so passed steps are kept.
