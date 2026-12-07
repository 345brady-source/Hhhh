---
phase: 16-nacha-ach-and-the-zero-cost-money-path
plan: 13
subsystem: help guide, leak and white-label scans, reference gate (phase 16 proof on the merged tree)
status: built; built; phase-16-only gate GATE_EXIT=0, ACH LEAK 8/8 on the gate outputs; full gate16 not run (orders); not checked by the owner
requires: [16-01 .. 16-12 (merged on claude/trusting-lovelace-14uut5)]
key-files:
  modified:
    - server/help/guide.md
    - server/lib/help-guide.mjs (generated)
    - .planning/tools/preview/help-data.js (generated)
    - .planning/phases/16-nacha-ach-and-the-zero-cost-money-path/checks/ach-leak.js
    - .planning/checks/gate-reference.sh
plan_head_before: dee9a26661873f788ec65bcbd5b860386ced5282
---

# Phase 16 Plan 13: the phase's proof on the merged tree

Built directly (no GSD executor), as ordered. **Nothing here is ready for launch: the owner has not checked it (16-14).**

## Failures first

1. **The full gate16 was not run, on the orchestrator's orders.** Only the phase-16-only gate ran (`gate16.sh --only-phase16`). It ended `GATE_EXIT=0 (phase 16 checks only)`, which is not the plan's `GATE_EXIT=0`. Not run:
   - the reference gate, including the seven new phase 16 lines inside it;
   - the server test count;
   - phases 10 and 11's checks.

   As a result, ACH LEAK's outputs case after the gate scanned only the phase 16 outputs: 15 .txt files in `<O>/gate`. The reference gate's outputs and phases 10 and 11's outputs were not there to scan. The full gate on the merged tree should run `P16_GATE_OUT=<its gate folder> node P/checks/ach-leak.js` after it.
2. **Task 3's verify fails as written, on two greps that hold the plan's wrong counts.** I did not loosen any check.
   - The plan names `ACH FLOW (10)` and `PAYOUTS FLOW (6)`. The real last lines are `ACH FLOW: PASS (parts run: 11)` (16-09, D-1) and `PAYOUTS FLOW: PASS (parts run: 7)` (16-12).
   - I wrote the real counts into gate-reference.sh, because writing 10 and 6 would make the reference gate fail on every run.
   - So the plan's `grep -q "PAYOUTS FLOW: PASS (parts run: 6)" .planning/checks/gate-reference.sh` finds nothing: measured 7, expected 6. The same applies to ACH FLOW: measured 11, expected 10.
3. **A full number held in the workspace, reported here, not changed.**
   - The sample firm's own offsetting account, `tenant.ach.offset.account`, is stored in full. It is typed on the ACH origination page and is needed to build a balanced file.
   - The plan says no account number may be outside investor.payment.bank and investor.payment.wire. This field is the firm's account, not an investor's, so the records case leaves it out and names it in a NOTE line.
   - Your decision: either accept it as a known exception, or have it stored differently (that would be a plan that owns achrecord or tenant settings).
4. **The preview builder rewrites a tracked file outside this plan's list.** `python3 .planning/tools/preview/build.py` rewrites `.planning/tools/preview/diy-portal.html` from diy.html (signin.css, inbox.css, session.js, totp.js, roles.js, signin.js added). I restored that file and did not commit it. The build folder `SCRATCH/build/b16` holds the rewritten page.
5. **The guide cap is nearly reached.** The sponsor guide is 47,973 of 48,000 bytes, so 27 bytes are left. The next plan that adds guide lines needs the guide-trim quick task first.
6. `GATE note: the tree changed while step check-ach-flow ran`: I committed the SUMMARY draft while that step ran. The step passed. Its result is only not kept for a rerun.

## Verify lines (verbatim)

Task 1 (exit 0):
```
server/lib/help-guide.mjs is in sync with server/help/rules.md and server/help/guide.md
help-data.js: current (guide 9956fe53cab4)
# pass 9
# fail 0
# cancelled 0
# skipped 0
# todo 0
sponsor +694 investor +133
```
Guide bytes: before `47279 15136`, after `47973 15269` (sponsor cap 48,000: 27 bytes left; investor cap 20,000).

Task 2 (exit 0, leak.txt last 3 lines):
```
PASS whitelabel the lines added to console.js, portal.js, onboarding.js, operations.js since 8d70da8 were read (1487)
PASS whitelabel no provider, vendor, library or tool name and never the forbidden word in those strings, those lines or the guide
ACH LEAK: PASS (cases run: 7)
```
Marker: `// last "ACH LEAK: PASS (cases run: 8)"`.

Task 3, as run (orders: phase-16-only gate). `bash -n` of gate-reference.sh is clean. MOBILE SYNC: `MOBILE SYNC: PASS (cases run: 3)`. `npm run sync-core` changed no copy, so no mobile file was committed.

`GATE_OUT=<O> bash P/checks/gate16.sh --only-phase16`, gate.txt last 20 lines:
```
GATE ok   independent reader achcli v1.69.1
GATE ok   ACH FLOW
GATE note: the tree changed while step check-ach-flow ran; its result is not kept for a rerun
GATE ok   ACH LEAK
GATE ok   FILE RECORD
GATE ok   HOLIDAYS
GATE ok   INVESTOR FLOW
GATE ok   MOBILE SYNC
GATE ok   NACHA BUILD
GATE ok   PAYEES
GATE ok   PAYOUTS FLOW
GATE ok   POSTING RETURNS
GATE ok   INDEPENDENT READER
GATE ok   RETURNS FLOW
GATE ok   RETURNS MATCH
GATE ok   RETURNS READ
GATE_EXIT=0 (phase 16 checks only)
```
After the gate, `P16_BASE=<base tree> P16_GATE_OUT=<O>/gate node P/checks/ach-leak.js`, last line: `ACH LEAK: PASS (cases run: 8)` (outputs: 15 files).

Preview: `python3 .planning/tools/preview/build.py SCRATCH/build/b16` built the page and 339 files (css 16, js 60, plus 2 preview files). files.txt lists assets/js/achrecord.js, achreturns.js, achmatch.js, ach-ui.js and help-data.js. Publication is the orchestrator's.

New reference gate lines, for the orchestrator's next reference runs: `GATE ok   INDEPENDENT READER (6)`, `NACHA BUILD (11)`, `RETURNS MATCH (12)`, `ACH FLOW (11)`, `RETURNS FLOW (7)`, `INVESTOR FLOW (6)`, `PAYOUTS FLOW (7)`.

## RED output

red-1.txt (Task 1: the stale sentence, at the base commit):
```
203:"History" lists past distributions; "ACH file" beside one builds its file again. The file's bank details come from the ACH origination page.
```
red-2.txt (Task 2, `ACH_LEAK_PLANT=1`, each case's planted fault in its real subject; the only findings are the plants):
```
FAIL records outside investor.payment.bank and investor.payment.wire, the workspace holds no bank-like routing number, no account number after the word account, no fixture account number and not the IBAN :: 2 found (listed above)
FAIL outputs every .txt output in <O> (P16_GATE_OUT; 7 files) holds no fixture account number, not the IBAN, and nothing lib16.leaks finds :: 1 found (listed above)
FAIL guide GUIDE.sponsor (48005 bytes) holds no run of 8 or more digits and no white-label word :: 1 lines (listed above)
FAIL whitelabel no provider, vendor, library or tool name and never the forbidden word in those strings, those lines or the guide :: 1 found (listed above)
ACH LEAK: FAIL (cases run: 4) - records, outputs, guide, whitelabel
  found: leak account ######0001
  found: fixture account ending 0001
  found: <tmp>/standin.txt:1 fixture account ending 0003
  found: A planted line: call #####6789.
  found: stand-in: 'Read by achcli  '
```

## What was built

**Guide (AC-15), server/help/guide.md**, the screens' own words in quotes; every quoted name is in assets/js (the guide test checks this).
- console-distributions: the old "builds its file again" sentence replaced. New lines cover "ACH file", "Build again", "Held from this file", "Wires" with "Mark sent", and "Returns" with "Owed again". Anchors added: Build again, Held from this file, Mark sent.
- console-ach: a "Pre-notes" line. Anchor: Pre-notes.
- console-requests: a "Redemption payments" / "Record payment" line. Anchor: Redemption payments.
- account (investor): a returned payment is sent again once new details are given.
- invite/payment (investor): "International wire" for a bank outside the United States. Anchor: International wire.

**ACH LEAK, 8 cases (AC-14).** 16-03's four cases are kept. Four were added, each proving on a copy that it finds its planted fault:
- records: the Pellbrook sample taken through the phase's pure functions, using never-issued routing numbers, accounts 99..., and an IBAN made at run time. The steps: a distribution file recorded on its run; a pre-note file recorded and sent; R03 applied and paid again by check; C01 applied and confirmed; a wire marked sent; a redemption file recorded and paid by ACH.
- outputs: every .txt file under the gate folder.
- guide: GUIDE.sponsor and GUIDE.investor.
- whitelabel: the string literals of the four phase 16 scripts (1,067), the lines added to console.js, portal.js, onboarding.js and operations.js since 8d70da8 (1,487), and the guide.

**Reference gate.** Seven phase 16 lines, and the header list of names and counts.

## Deviations

- D-1, the guide wording: the plan's sentences, as written, measured more than 900 bytes. The sponsor guide also contains the investor entries. They were shortened to fit 700 bytes (+694 measured), keeping each button's meaning.
  - I dropped the old sentence "The file's bank details come from the ACH origination page."; the console-ach entry already says this.
  - "Returns" says "or one typed in" for the screen's "Enter a return by hand".
  - The investor's returned-payment sentence is on the Account entry's "Distribution payments" line.
- D-2: ACH FLOW 11 and PAYOUTS FLOW 7 in the reference gate (see Failures 2).
- D-3, the records case: it leaves out `tenant.ach.offset.account` (Failures 3). It also leaves out the change log's hash chain and SHA-256 digests, as returns-match.js does: hex digests can pass the routing check digit by chance.
- D-4, the outputs case: it does not scan `base-tree/` under the gate folder. That folder holds the base commit's files, including phase 11's kept BAI2 samples, and is not an output.
- D-5: `ACH_LEAK_PLANT=1` plants each new case's fault into its real subject, for the RED run. `--plant` and the gate folder's signature go on the kept-part key's command line.

## Commits

- bbc0b099 Task 1: guide lines and the regenerated help module and data
- 97daf413 Task 2 RED
- 9ab4557d Task 2 GREEN (8 cases)
- 9898546d Task 3: the reference gate lines
- 566f4867, plus this commit: SUMMARY

Nothing here is called ready: the owner checks it in 16-14.
