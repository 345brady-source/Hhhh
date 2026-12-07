---
phase: 16-nacha-ach-and-the-zero-cost-money-path
plan: 13
subsystem: help guide, leak and white-label scans, reference gate (phase 16 proof on the merged tree)
status: built; DRAFT: the phase-16-only gate is still running; this summary is completed when it ends; not checked by the owner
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

FAILURES_PLACEHOLDER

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

TASK3_PLACEHOLDER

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

DEVIATIONS_PLACEHOLDER

## Commits

COMMITS_PLACEHOLDER
