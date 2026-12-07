---
phase: 16-nacha-ach-and-the-zero-cost-money-path
plan: 11
subsystem: payments (NACHA / ACH returns screen)
status: built; RETURNS FLOW 7/7, phase-16-only gate GATE_EXIT=0, NO NETWORK 3/3; full gate16 not run (orders); not checked by the owner
requires: [16-06, 16-08, 16-09, 16-10 (merged into this branch, see D-1)]
key-files:
  created:
    - assets/js/ach-ui.js
    - .planning/phases/16-nacha-ach-and-the-zero-cost-money-path/checks/returns-flow.js
  modified:
    - diy.html
    - portal.html
plan_head_before: 53a36413c50aa4d0bacd6c6df1ff2efc8d41b8eb (main), 0e622636 after merging origin/wip/16-10
---

# Phase 16 Plan 11: the Returns screen

Built directly (no GSD executor), as ordered. **Not ready for launch: the owner has not checked these screens.** Every bank file in the check is built in node from files the page itself built, using never-issued numbers. No real bank's return file has been read yet.

## Failures first

1. **Task 3 verify was not run as written.** It requires gate16 in full, and the orders were to skip the full reference gate. What ran instead:
   - `gate16.sh --only-phase16`, which ended `GATE_EXIT=0 (phase 16 checks only)`. RETURNS FLOW is among its lines.
   - The one reference step the verify greps for, NO NETWORK, run alone: `NO NETWORK: PASS (parts run: 3)`.
   - Not run: the rest of the reference gate (owner walks, embed data, safari finish, ways out), the server count, and the phase 10 and 11 checks.
   - The pages now load four more scripts. The full gate on the merged tree should confirm that nothing else changed. The known owner-file failures still apply there: the stale pins.json backup, and real-agreement/ not being in this container.
2. **16-10 was not merged into main.** This plan's tracer reads "Returned by your bank" and the Account sentence on the investor's portal, and those come from 16-10's portal.js. So I merged `origin/wip/16-10` (f7d4b82c) into this branch first (commit 0e622636, clean merge). Merging wip/16-11 brings 16-10 in with it (D-1).
3. **Two RED parts passed at RED:**
   - email-desktop passed because Task 1's code already held the email hand-off.
   - managed-desktop passed because index.html was never touched.
   - Both are listed below as passing at RED. They are not failures.
4. During the build there were no failing runs after RED. The full 7-part run passed on its first run.

## RED output

red-1.txt:
```
FAIL upload-phone ran to the end :: frame.waitForSelector: Timeout 15000ms exceeded.
RETURNS FLOW: FAIL (parts run: 1) - upload-phone
```
red-2.txt (email-desktop and managed-desktop passed, see item 3):
```
FAIL csv-desktop a CSV opens the column form with the guess set and the first rows shown :: null
FAIL csv-desktop ran to the end :: locator.scrollIntoViewIfNeeded: Timeout 30000ms exceeded.
FAIL noc-phone the change reads "Account ending 3307 → ending 0051" and offers Apply :: [...]
FAIL noc-phone Apply: both wait for an admin, "<investor> · C01 · ending <old> → ending <new>" :: []
FAIL noc-phone a team member sees the changes with Confirm change and Reject disabled, and "Only an admin can do this." :: []
FAIL noc-phone ran to the end :: frame.evaluate: TypeError: window.CVPortal.actions.ar-noc-ok is not a function
FAIL hand-desktop ran to the end :: locator.scrollIntoViewIfNeeded: Timeout 30000ms exceeded.
FAIL repay-phone ran to the end :: locator.scrollIntoViewIfNeeded: Timeout 30000ms exceeded.
RETURNS FLOW: FAIL (parts run: 6) - csv-desktop, noc-phone, hand-desktop, repay-phone
```

## Verify lines (verbatim)

Task 1 (t1.txt):
```
PASS upload-phone no script error in the browser
PASS upload-phone no request outside the page's origin
RETURNS FLOW: PASS (parts run: 1)
```
Task 2 (flow.txt; 126 PASS lines, no FAIL; every part ran fresh):
```
PASS managed-desktop no request outside the page's origin
NOTE the tree changed while part managed-desktop ran; its result is not kept for a rerun
RETURNS FLOW: PASS (parts run: 7)
```
Task 3, as run instead (gate16.txt, last 15 lines):
```
GATE ok   independent reader achcli v1.69.1
GATE ok   ACH FLOW
GATE ok   ACH LEAK
GATE ok   FILE RECORD
GATE ok   HOLIDAYS
GATE ok   INVESTOR FLOW
GATE ok   MOBILE SYNC
GATE ok   NACHA BUILD
GATE ok   PAYEES
GATE ok   POSTING RETURNS
GATE ok   INDEPENDENT READER
GATE ok   RETURNS FLOW
GATE ok   RETURNS MATCH
GATE ok   RETURNS READ
GATE_EXIT=0 (phase 16 checks only)
```
NO NETWORK (P6 no-network.js run alone): `NO NETWORK: PASS (parts run: 3)`.

## What was built

- **Script lines.** diy.html and portal.html load bankfiles.js, achreturns.js, achmatch.js and ach-ui.js, after books-post.js. Neither page listed bankfiles.js before. index.html is unchanged.
- **ach-ui.js** (`NS.achUI = { blocks, after }`, defined only in the self-serve edition) draws the Returns panel through 16-09's hook:
  - **Upload.** Bytes come from `file.arrayBuffer()`.
    - A NACHA file goes straight to `parse`.
    - A CSV goes to the column form first: one select per field, set from `guess`, the first five rows shown, then 'Use these columns' or Cancel. A missing required column is refused by `parseCsv` with its sentence, and nothing is read.
    - A refusal shows its sentence and stores nothing.
  - **Items.** Each reads '<investor> (<id>) · <payment> · <$amount> · <code>: <words>'. What follows depends on the state:
    - match: 'Matched by trace number.' and Apply.
    - confirm: 'Found by investor, amount and date.' and Confirm match. Its dialog names the one candidate and has Cancel and Confirm.
    - mismatch and none: their sentence and 'Enter by hand', which opens the dialog prefilled.
    - ignored: its sentence.
    - done: 'Already applied'.
    - A change also reads 'Account ending X → ending Y'.
  - **Upload record.** Once no item of an upload is left to apply, it is kept with `uploadRecord` (name, size, `NS.audit.sha256` of the bytes, counts). The change log gets 'Returns file read'.
  - **Waiting for an admin.** Each line reads '<investor> · <code> · ending <old> → ending <new>', with Confirm change and Reject. Reject opens a dialog that requires a reason.
  - **Owed again.** Each line reads '<investor> · <$amount> · returned <date> (<code>) · <state words>'.
    - Every line has 'Pay by check'. A wire payee also has 'Paid by wire'. Both open a dialog with the date.
    - One 'Pay by ACH' covers every line that is ready.
    - Pay by ACH builds a file with `NS.nacha.build` over `fileEntries`: the next file ID, description 'DISTRIB', effective the next banking day.
    - The file is shown in a file panel with checks, totals and records. Download and Copy are behind `canPay()` and the red-check rule.
    - Download or Copy records the file for 'repay' (refs: trace → run id or request id, see D-3), calls `payAgain` for each line, and logs 'NACHA file downloaded' or 'NACHA file copied'.
  - **Enter a return by hand** opens a dialog with these fields: Offering, Payment (the recorded runs and paid redemptions), Investor, Code (every return and change code with its words), Date, and for a change the code's corrected fields. Add runs `byHand` and then `propose`.
  - **Team member.** Every release action is disabled, with 'Only an admin can do this.' The action itself also refuses.
  - **Email hand-off.** After an apply or a confirmed change that wrote a notice, `NS.emails.dispatch` is called once with `kind 'notice'`, variant 'custom', and connected and api as esign.js passes them. The toast repeats `NS.emails.summary` of its counts. Without dispatch, the toast reads 'The investor sees a notice in the portal.'

**Phase 13's dispatch is present on this tree** (emails.js). Run against it with no server, the toast reads "Email to 1 investor (simulated in this demo)." The check proves the hand-off with a stand-in.

## Deviations (owner/orchestrator to confirm)

- **D-1.** origin/wip/16-10 is merged into this branch (item 2).
- **D-2. A CSV row without a trace number is searched for on its Date.**
  - 16-08's `propose` looks for a payment without a trace on `item.effective`, and a CSV item has none. So a CSV row without a trace could never be matched, but the plan's csv-desktop requires that match.
  - ach-ui.js therefore sets `effective = date` on CSV items that have no trace. This is in this plan's file; achmatch.js is unchanged.
  - The effect: such a CSV row's Date must be the payment's date, as in a report whose date column is the settlement date. To be confirmed against the owner's bank's real report (16-14).
- **D-3. A repay file's refs map each trace to the run id, not to '<runId>:<investorId>'.**
  - 16-08's matcher reads `refs[trace]` as a run id, so the plan's form would make a return of a repay file unmatchable.
  - The investor id is already on the entry. Redemptions map to the request id, as planned.
  - Known limit (16-08's): a repay of a returned *redemption* that is returned again reads "enter it by hand".
- **D-4. Words the plan did not give:**
  - 'Matched by trace number.'
  - 'Found by investor, amount and date.'
  - 'One payment fits this return:'
  - 'Ready to pay again' (the state words of an owed line that can be paid by ACH)
  - 'None' (a column not in the file)
  - 'Why is this change not applied?'
  - 'Enter the reason.'
  - 'Paid on'
  - 'Record'
  - 'Bank change applied. A pre-note checks the account before it is paid.'
  - 'Bank change not applied.'
  - '<code> applied.'
  - 'The bank change waits for an admin.'
  - 'Paid again by <check|wire> on <date>.'
  - 'No returned payment can be paid by ACH yet.'
  - 'Choose the payment first.'
  - The dialog titles: 'Confirm match', 'Reject the bank change', 'Pay by check', 'Paid by wire', 'Enter a return by hand'.
  - The corrected-field labels.
- **D-5.** The repay file is named '<COMPANY>_REPAY_<yyyymmdd>_<id>.ach' with effective date the next banking day. The plan named neither.
- **D-6.** The email hand-off's items carry `{ investorId, inv: { id, emailPrefs }, to: { name, email }, subject, body, data }`. That is the real dispatch's shape plus the plan's fields. The item holds no account and no full investor record.
- **D-7.** A team member may upload and enter returns by hand, which only lists items. Applying anything needs an admin.
- **C-11:** no return-rate figure is shown anywhere.

## Screen sentences added (for 16-13's guide)

Returns · Upload the return or change file from your bank, or enter one by hand. · Bank file (NACHA or CSV) · Enter a return by hand · Use these columns · Matched by trace number. · Found by investor, amount and date. · Confirm match · Already applied · Enter by hand · Account ending X → ending Y · Waiting for an admin · Confirm change · Reject · Owed again · Pay by check · Paid by wire · Pay by ACH · Ready to pay again · Only an admin can do this. · The investor sees a notice in the portal.

Change-log actions added: 'Returns file read'. The repay file uses the existing 'NACHA file downloaded' and 'NACHA file copied'.

## Commits (wip/16-11)

- 0e622636 merge origin/wip/16-10 (D-1)
- 2e3704d0 test(16-11): RED part upload-phone
- 65d8a625 feat(16-11): Returns block: upload, items, Apply, Owed again; upload-phone passes
- dcbc977b test(16-11): RED the six other parts
- 017b29a4 wip(16-11): column form, confirm, bank changes, by hand, paying again, repay file
- cf3b80c8 feat(16-11): Returns block complete; RETURNS FLOW 7/7 (empty marker commit: the code was in 017b29a4)
- (this SUMMARY)

Server tests: none changed.
