---
phase: 16-nacha-ach-and-the-zero-cost-money-path
plan: 08
subsystem: payments (NACHA / ACH returns and notifications of change)
status: built; phase-16-only gate passing; not checked by the owner
tags: [ach, nacha, returns, noc, matching, idempotent, notices, c-10, c-16]
requires: [16-02 (NS.achRecord file records), 16-04 (line.ach shape, books ret:/repaid:), 16-06 (NS.achReturns items), 16-07 (checkOf, setCheck, markNew, fileEntries, lineStatus)]
provides: [NS.achMatch: keyOf, propose, apply, confirmNoc, rejectNoc, payAgain, owed, uploadRecord]
affects: [16-11 (the returns screen calls these; first page that loads achmatch.js), 16-12]
tech-stack:
  added: []
  patterns: [pure functions over the workspace, one applied record per key in ws.achLog, last-four-only sentences]
key-files:
  created:
    - assets/js/achmatch.js
    - .planning/phases/16-nacha-ach-and-the-zero-cost-money-path/checks/returns-match.js
  modified: []
plan_head_before: 3211ebe3f1ee5a85d4330e4b4bb36312566251fa
---

# Phase 16 Plan 08: matching returns and changes Summary

Built directly (no GSD executor), as the owner asked. Nothing here is called ready: the owner has not checked it, and no page loads achmatch.js until 16-11.

## Failures first

- Final state: no failures. RETURNS MATCH 12/12, and the phase-16-only gate gives 12 `GATE ok`, 0 `GATE FAIL` and `GATE_EXIT=0 (phase 16 checks only)`. The full gate was not run: the parent orchestrator asked for phase 16 checks only. 16-11 is the first full gate that loads achmatch.js in a page.

During the build:
- Task 1 GREEN, first run: the check recorded the run's file with the run id, and recordFile refused it ("This distribution is recorded as paid"). The check now records it the console's way (draft file record, then `attach` to the run).
- Task 1 GREEN, second run: the leak scan flagged a 9-digit run ending 8621 inside the change log's SHA-256 hash chain (hex digests contain digit runs that can pass the routing check digit by chance). The scan now leaves out `hash` and `sha256` fields; everything else in the change log, notices, runs and achLog is scanned.
- RED 2, first run: the independent reader refused two synthesized files: R99 ("not a valid return code") and R61 in the same batch as ordinary returns ("DishonoredReturn category found in batch with category Return"). R99 now comes in a CSV report (CSV is not a NACHA file, so the reader does not apply). Dishonored returns go in a batch of their own.
- All 12, first run: case books failed, because `NS.books.desired` posts only as of the portal's own day (2026-11-19, and 2027-01-20 was given). Case books now loads the portal on 2027-01-20, as 16-04's posting check does.

## Verify lines (verbatim)

Task 1 (`--case trace`, t1.txt, last 3 lines):
```
PASS trace the payment reads "Returned by your bank on Nov 24, 2026"
PASS trace the file record is the one recorded
RETURNS MATCH: PASS (cases run: 1)
```
Task 2 (all.txt, last 2 lines):
```
PASS selfcheck an empty --case list exits 1 with a FAIL line
RETURNS MATCH: PASS (cases run: 12)
```
Gate (`GATE_OUT=exec-16-08 bash P/checks/gate16.sh --only-phase16`, gate.txt, last 6 lines):
```
GATE ok   PAYEES
GATE ok   POSTING RETURNS
GATE ok   INDEPENDENT READER
GATE ok   RETURNS MATCH
GATE ok   RETURNS READ
GATE_EXIT=0 (phase 16 checks only)
```

## RED output

red-1.txt, first FAIL line:
```
FAIL trace ran to the end :: Error: ENOENT: no such file or directory, open '<worktree>/assets/js/achmatch.js'
```
red-2.txt: 19 FAIL lines. The run ended `RETURNS MATCH: FAIL (cases run: 11) - fallback, idempotent, actions, prenote, noc, redemption, repay, books, upload`. Its first lines:
```
FAIL fallback with no file record, one candidate: a confirm on the line of KBC-1002 :: ["none",null,"No payment matches this return: enter it by hand on its line."]
FAIL idempotent NS.achMatch has every function of the plan :: ["keyOf","propose","apply"]
FAIL actions R61: 'ignored', 'Between the banks: nothing changes.' :: ["match",""]
FAIL prenote its return matches the pre-note :: ["mismatch",null,"The bank's trace number matches a payment, but the investor or the amount differ: ..."]
FAIL noc C01 matches the account of KBC-1001, showing the old and the new endings :: ["mismatch",null,null,null]
FAIL redemption the R02 matches the redemption request :: ["mismatch",null,"..."]
FAIL repay ran to the end :: TypeError: M.owed is not a function
FAIL books by hand on its line: 'confirm' on fa-run-1's line of FA-1001 :: ["none",null,"No payment matches this return: enter it by hand on its line."]
```
Cases mismatch and selfcheck already passed at RED 2: mismatch because the trace-only module refused it, and selfcheck because it tests the check's own guard.

## Commits (branch wip/16-08)

- 32b56d3f feat(16-08): NS.achMatch complete: fallback confirm, mismatch, ignored classes, pre-notes, NOC pending/confirm/reject, redemptions, payAgain, owed, uploadRecord; RETURNS MATCH 12 cases pass
- 69d806b3 test(16-08): RED the eleven other cases of returns-match.js (fallback, mismatch, idempotent, actions, prenote, noc, redemption, repay, books, upload, selfcheck)
- fef0192d feat(16-08): NS.achMatch trace path: keyOf, propose, apply a return on a line (log, notice); case trace passes
- e3685f79 test(16-08): RED case trace of returns-match.js (achmatch.js does not exist)
- (this SUMMARY)

## Deviations (each one needed for the code to be correct; owner to confirm)

1. **A trace number alone is not unique.** The builder numbers every file's traces from 1, so the same original trace appears in many files. Two changes follow:
   - A trace hit also requires the file record's effective date to equal the item's effective date, when the item has one. A NACHA return copies the original batch header, so its effective date is the original's. Items entered by hand or read from a CSV have no effective date.
   - keyOf is exactly as the plan states. But 'done' (and apply's refusal of a second apply) also compares the applied entry's target when the item hits a file. Without that, the R03 of entry 1 in a later file would read as 'done' because an earlier file's entry 1 was returned R03.
   - If two file entries agree on the trace, investor and amount, the item is 'none' with the two-or-more sentence and is never applied.
2. **The amount of a change (NOC) is not compared.** By Nacha's rule a change carries $0. A NOC matches on its trace and investor. A return matches on its trace, investor and amount, as planned.
3. **For an item entered by hand with a runId or requestId**, the candidate is looked for on that run or request, instead of by effective date (hand items have none). The plan's own case books needs this.
4. **'repay' file records:** recordFile refuses a record with the run id of a run that already has a file. So a repay record's run is taken from the record's runId, or else from its refs[trace].
5. **uploadRecord keeps the file's kind ('nacha' or 'csv') as `format`.** The record's own `kind` is 'returns'; one object cannot hold both under `kind`. `items` and `applied` are stored as counts (an array is stored as its length). A sha256 that is not 64 hex characters is stored as ''.
6. **Refusals the plan did not list, added so data cannot be overwritten:**
   - apply refuses a line or request already marked returned ("This payment is already marked returned.").
   - payAgain refuses a `how` other than ach, check or wire.
7. **No notice for a returned pre-note.** The plan's body text names a payment amount and date, which a $0 pre-note does not have, and the plan's case prenote lists no notice. Owner to decide whether a pre-note return should notify the investor, and with what words.
8. **Words the plan did not give (owner to check):**
   - The subject of the two correction notices: "Your bank sent a correction".
   - The C14 notice body: "Your bank says this account is outside the United States. Add your international wire details in Account so your distributions can be paid."
   - The C14 change-log detail: "(C14): the account is held until international wire details are given".
   - The payAgain detail: "<id>, <$amount>, distribution <date>: paid again by <ACH|check|wire> on <date>".
   - Refusal sentences.
   - The change log stores action "Bank details corrected" with detail "(C01): account ending 0021" and the investor id as the record. Read together, they give the plan's line "Bank details corrected (C01): account ending 0021".
9. **Notice `audience`:** the payment's offering id for a return, and 'all' for a correction notice. `recipients` holds only the one investor. The plan named the field but not its value.
10. **The check:**
    - Synthesizes bank files with its own copy of make-fixtures.js's method (backFile is not exported).
    - Gives KBC-1009 a fixture bank, as a fifth Fund II payee for case actions.
    - Case books loads the portal on 2027-01-20 (see Failures).

## NS.achMatch as built (what 16-11's screen calls)

- **keyOf(item):** `originalTrace:code`, or `hand:<runId|requestId>:<investor>:<code>`.
- **propose(ws, items, { today }):** returns `[ { item, key, state, target, why, old, now } ]`.
  - Checked in this order: 'ignored', then a trace hit ('match', 'mismatch' or 'done'), then 'done' by key, then a single candidate ('confirm'), otherwise 'none'.
  - A NOC whose corrected data has a problem keeps its state, and `why` carries the problem sentence.
- **apply(ws, proposal, { by, at, confirmed }):** returns `{ log, notice }`.
- **confirmNoc(ws, investorId, { by, at })** and **rejectNoc(ws, investorId, { by, why, at })**.
- **payAgain(ws, target, { how, on, by, at, fileId }).**
- **owed(ws, { today }):** returns `[ { target, investorId, name, cents, code, date, state, payable, reason } ]`.
- **uploadRecord(ws, { name, size, sha256, kind, items, applied, by, at }).**
