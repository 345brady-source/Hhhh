---
phase: 17-crm-connection
plan: 04
subsystem: the CRM file (D-04, CRM-18): crm-map.js rows() and csv(), GET /v1/crm/export, 'Download CRM file' in #iv-crm
status: built; not checked by the owner (nothing of phase 17 is ready before his checks in 17-07)
requires: [17-01, 17-02, 17-03, 17-05, 17-06]
key-files:
  created:
    - server/test/crm-export.test.mjs
    - .planning/phases/17-crm-connection/checks/crm-export.js
  modified:
    - assets/js/crm-map.js
    - server/lib/crm.mjs
    - assets/js/integrations.js
    - diy.html
    - portal.html
    - .planning/tools/preview/diy-portal.html
    - .planning/phases/17-crm-connection/checks/crm-map.js
    - .planning/GUIDE-PASS.md
metrics:
  completed: 2026-12-08
  tasks: 3
  server_tests: "754 = base 751 + 3, fail 0"
---

# 17-04 Summary: the CRM file, for any CRM

Built directly (no GSD executor) on branch `wip/17-04`. Start tree: origin/wip/17-03 at a0b8e97f (bb8e6116, the
crm-map accreditation-rule fix, plus one docs-only commit to 17-03-SUMMARY.md), with origin/wip/17-05 (a86a4277) and
origin/wip/17-06 (074bba3f) merged in (67cd041a, e58a15d4). The screenshot folders shots-17-05 and shots-17-06 were
left out of both merges. There were no conflicts. `server/node_modules` was missing, so I ran `npm ci`. Base server suite
on e58a15d4: `# pass 751`, `# fail 0`.
Everything was proven on fixtures only, with never-issued values and the Kestrel Bay sample. No CRM key was used, no
paid API was called, and the stand-in was never connected. Nothing here is called ready: the owner checks it in 17-07.

## Failures and things that went wrong (first)

1. **CSP PAGES: FAIL (parts run: 4) - console-webkit, portal-webkit.** Both failing lines are `WebKit starts on this
   machine :: browserType.launch: Executable doesn't exist at /opt/pw-browsers/webkit-2359/pw_run.sh`. WebKit is not
   installed on this cloud machine. The orchestrator's standing ruling (build-session.md) reports such parts as NOT RUN,
   and the owner's iPhone check covers Safari. The two Chromium parts pass (17 PASS lines). This stopped the plan's
   Task 3 verify at that step, so I ran its last step, the phase-17-only gate, separately (it passes, below). I did not
   loosen anything.
2. **PHASE15 HONEST: FAIL (parts run: 6) - sentences, demo-line, no-request, white-label, sizes.** I ran it once
   (brief item 4). All 10 FAIL lines are the same line: `the walk reached every screen of the owner's path (29 screens)
   :: the walk ran to its end: frame.evaluate: TypeError: Cannot read properties of null (reading 'click')`. This is the
   known stale selector outside phase 17, fixed on the integration tree by fix-gate19b (2e4c68f4). Identical to 17-03's
   and 17-05's runs. I recorded it and did not loosen it.
3. **My first GREEN run of CRM EXPORT failed `served: the file and the panel name no vendor`.** This was my check's
   fault. It scanned the whole served panel, and D-02 lets the served panel name the CRM (17-05's "In HubSpot, ..."
   lines). The plan's must-have scope is "the file and the no-server panel". The served part now scans the file, the
   button and its hint. The no-server, token and phone parts still scan their whole panel.
4. **The preview rebuild added more than the script line.** On this start tree `python3 .planning/tools/preview/build.py`
   added 42 lines to diy-portal.html: this plan's script line plus 20 stylesheets and 21 scripts of phase 19 that the
   preview never received. The plan asks for "only the script line added", so I reverted the rebuild and added the one
   line by hand after roles.js. The preview's phase-19 lag is not this plan's to fix. It is left for the orchestrator.
5. Known and not worked around (brief): Staff cannot save a new invited investor (wip/fix-staff-invite). This plan
   touches neither path.

## Verify lines (verbatim)

Task 1 RED (O/red-1a.txt, O/red-1b.txt; all three fail on the route's 404):
```
CRM MAP: FAIL (cases run: 6) - export
not ok 1 - export: ...
not ok 2 - tokens: ...
not ok 3 - flag: ...
```
Task 1 verify (exit 0): `CRM MAP: PASS (cases run: 6)`, and crm-export + crm-sync + crm-fields:
```
# tests 21
# suites 0
# pass 21
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 8809.096072
```
Task 2 RED (O/red-2.txt; every part fails on the missing button, and each part's set-up works):
```
CRM EXPORT: FAIL (parts run: 4) - served, noserver, tokenmode, phone
```
Task 2 verify (exit 0):
```
PASS phone no request outside the page's origin
CRM EXPORT: PASS (parts run: 4)
CRM CONSOLE: PASS (parts run: 8)
```
Task 3 verify. Guide: held back (below). `build.mjs --verify` and `make-help-data.mjs --verify` are in sync. help-guide +
help tests: `# pass 29`, `# fail 0`. Results:
```
# tests 754
# pass 754
# fail 0                      (base-tests.txt 751; 751 + 3 = 754)
EMAIL SENDING: PASS (parts run: 7)
SERVED PORTAL: PASS (parts run: 2)
CSP PAGES: FAIL (parts run: 4) - console-webkit, portal-webkit      (failure 1: WebKit not installed)
```
The phase-17-only gate, run on its own after that stop (exit 0):
```
GATE ok   CRM ADAPTER
GATE ok   CRM CONSOLE
GATE ok   CRM EXPORT
GATE ok   CRM LEADS
GATE ok   CRM MAP
GATE_EXIT=0 (phase 17 checks only)
```

## Guide (brief item 3)

The sponsor guide measured 47,995 bytes (`Buffer.byteLength(GUIDE.sponsor)`) before and after: guide.md, help-guide.mjs
and help-data.js are untouched. 17-05's CRM bullet, which this plan's first line extends, is itself held back, so both
lines went to `.planning/GUIDE-PASS.md` under
`## 17-04 (CRM file and lead picker: ...) (231 bytes)`:
- ` "Download CRM file" saves the same fields as a spreadsheet file for any CRM, also without a server.` (100 bytes)
- ` With a CRM connected on a portal opened from your integration server, "Choose from your CRM" fills the name and email from a lead.` (131 bytes)

## New words a sponsor sees (word for word; no investor-facing words)

- Button: `Download CRM file`
- Hint under it: `A spreadsheet file of the same fields, for any CRM.`
- File header: `First name,Last name,Email,Phone,Offering,Commitment amount,Stage,Offering emails off`
- Cells: `yes` / `no`, and the stage words `Invited`, `Started`, `Signed`, `Accredited`, `Funded`, `Cancelled`
- File name: `crm-contacts-<YYYY-MM-DD>.csv`
- Toast (token mode, when reading the server's choices fails): `The offering-email column shows the choices last read from your server.`
- Change-log entry (server or console): `CRM file downloaded`, detail `<n> rows`

## CRM-18 (as built)

"A person with 'personal' downloads one CSV file of exactly the CRM connection's fixed field list (first name, last name,
email, phone, offering, commitment amount, onboarding stage, offering emails off), one row per contact and offering,
usable with any CRM. On a console the integration server serves it comes from GET /v1/crm/export and the server change
log records 'CRM file downloaded' with the row count; without a server, or with a shared token, the console builds the
same rows in the browser from the same function, downloads them through its in-page file path, and its own change log
records the same entry. It never holds taxpayer, bank, ID, address or accreditation data; cells that could run as a
spreadsheet formula are neutralised; it needs no CRM connection."

## Planner decisions as built

- **PD-28. FLAG FOR THE OWNER:** the file has a **Phone** column. D-04 says "exactly the same fixed field list" as the
  connection, which sends phone. D-04's own list does not name phone. One word from the owner removes the column.
- PD-29: the button is in #iv-crm in all three modes. Without a server or with a token it is a separate element after the
  unchanged #iv-crm-line. Served, it sits after the sync log and Forget, before the privacy lines.
- PD-30: token mode reads GET /v1/messages/preferences and NS.emails.applyPrefs before building. No server: the
  workspace's emailPrefs is the only record.
- PD-31: the route is GET /v1/crm/export → { filename, csv, rows }, people only. It is refused to the Accountant (403
  REFUSALS.personal) and to tokens (403 code 'person').
- PD-32: the stage words are the portal's own.
- PD-33: one csv() uses console.js csvCell's rule with CRLF line endings.
- PD-34: the script line comes after roles.js in diy.html, portal.html and the preview.

## Deviations and what the plan did not foresee

1. **NS.consoleKit.audit takes (action, detail)**, not the plan's `(ws, { action, detail })` (console.js line 25/139).
   It is called as `NS.consoleKit.audit('CRM file downloaded', '<n> rows')`.
2. **records() refFor (17-02 deviation 2):** rows() passes it explicitly as `() => ''`. The file has no deal-reference
   column, so no workspace id or hash is needed.
3. **Row order adds email as a last tie-break** after last name, first name and offering, so two people with one name
   always come out in the same order. The comparison is plain lower-case (no locale), so the browser and Node give the
   same file.
4. **The no-server and token file name** is `crm-contacts-<console's today>.csv`, the same pattern as the server's. The
   plan named only the served one.
5. The preview line was added by hand, not by build.py (failure 4).
6. The served part's vendor scan covers the file, the button and the hint (failure 3).
7. The crm-export.test.mjs `tokens` account token is made for a separate firm with an active person (crm-roles.test.mjs's
   way). Sign-up already gives the test firm its account ("That workspace already has an account").
8. Set-up: S is this session's scratchpad. The plan's hard-coded S path is a link to it. The four public vendor packages
   come from npm pack (build-session.md). The reader-data extract was not fetched (confidential, not needed).
   O = S/exec-17-04, base-commit e58a15d4.
9. The check's own framed screenshots are not scrolled to the panel. The owner's shots were retaken with a scratch
   script (not committed) scrolled to #iv-crm.

## Commits (wip/17-04)

| Commit | What |
|---|---|
| 67cd041a, e58a15d4 | merges of wip/17-05 and wip/17-06 (screenshots left out) |
| 92d227fb | RED crm-export.test.mjs (3) and crm-map case export (6) |
| 192a0036 | GREEN rows(), csv(), GET /v1/crm/export |
| 26b74b5b | RED checks/crm-export.js (4 parts) |
| a7c26977 | the button, the action, the script lines |
| 3e7d17c5 | GREEN: CRM EXPORT 4, CRM CONSOLE 8 |
| ac398227 | the guide lines held back |
| (this) | summary |

## Screenshots (branch wip/17-04-shots, .planning/phases/17-crm-connection/shots-17-04/, JPEG)

export-served-desktop.jpg (1280, full page), export-served-phone.jpg (390), export-noserver-desktop.jpg,
export-noserver-phone.jpg, export-tokenmode-desktop.jpg, export-tokenmode-phone.jpg. Fixture data only.

Nothing here is ready before the owner has checked it.
