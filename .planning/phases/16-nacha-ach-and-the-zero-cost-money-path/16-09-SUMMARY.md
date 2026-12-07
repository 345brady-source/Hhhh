---
phase: 16-nacha-ach-and-the-zero-cost-money-path
plan: 09
subsystem: payments (NACHA / ACH console screens)
status: built, plan verify not fully green (see Failures first)
requires: [16-05, 16-07]
key-files:
  modified:
    - assets/js/console.js
    - .planning/phases/16-nacha-ach-and-the-zero-cost-money-path/checks/ach-flow.js
plan_head_before: 007ea0c2
---

# Phase 16 Plan 09: console screens for files and pre-notes

**This is not ready for launch.** The owner has not checked these screens yet.

## Failures first

1. **Task 3 verify fails: WITHHOLDING FLOW (phase 10) is 3 of 9 parts red.** The failing parts are propose-phone, propose-desktop and netfile.
   - **Cause.** The check's fixture (`seedExampleB`) creates three new investors, A-1001 to A-1003, with no payment history. Under 16-07's rule, which this plan now applies to every file (`fileEntries`), a never-paid account in the self-serve edition is held for a pre-note. The fund's file therefore has no entries.
   - **Why this is right.** This is the plan's intended behavior (AC-03, AC-07). The check asserts the old behavior.
   - **Not edited.** The file is outside this plan's list, and the plan says: "reported, not edited".
   - **Proposed fix, for the orchestrator.** One line in the fixture marks the cloned accounts as already pre-noted. I applied it in the working tree, ran the check, and reverted it. Result: `WITHHOLDING FLOW: PASS (parts run: 9)`.
     ```diff
     @@ -112,6 +112,7 @@ function seedExampleB(w, arg) {
          ['taxCert', 'taxW8', 'exempt1099', 'irsNotice'].forEach((key) => delete c[key]);
          Object.assign(c, tax);
          if (!c.taxCert) delete c.taxCert;
     +    if (c.payment && c.payment.bank) c.payment.bank.check = { state: 'prenote-sent', date: '2026-01-05', until: '2026-01-08', at: '2026-01-05T15:00:00.000Z' };
          w.investors.push(c);
     ```
   - Failing lines, on this tree:
     ```
     FAIL propose-phone the ACH file pays A-1002 its net, 253,333 cents, and A-1001 500,000, A-1003 166,667 :: {}
     FAIL propose-phone its total credits are $9,200.00 ($10,000.00 less the one confirmed line of $800.00) :: {"credit":0,"shown":"$0.00"}
     FAIL propose-desktop the ACH file pays A-1002 its net, 253,333 cents, and A-1001 500,000, A-1003 166,667 :: {}
     FAIL propose-desktop its total credits are $9,200.00 ($10,000.00 less the one confirmed line of $800.00) :: {"credit":0,"shown":"$0.00"}
     FAIL netfile the ACH file’s entries are 500,000, 253,333 and 116,667 cents :: {}
     FAIL netfile its total credits are $8,700.00 :: {"credit":0,"shown":"$0.00"}
     WITHHOLDING FLOW: FAIL (parts run: 9) - propose-phone, propose-desktop, netfile
     ```
2. **Task 2 verify fails as written: ACH FLOW passes 11 parts, not 10.** The plan's count does not add up. Task 1 adds held-phone, Task 2 names five more parts, and 16-02 has five, so the total is 11. I kept every part the plan names and set the marker to the real count, `// last "ACH FLOW: PASS (parts run: 11)"`, so gate16 stays consistent. The plan's two greps for `10` fail for this reason only (deviation D-1).
3. **gate16 was not run in full**, on the orchestrator's orders: speed first, no reference gate. What ran instead:
   - `gate16.sh --only-phase16`: `GATE_EXIT=0 (phase 16 checks only)`.
   - DIST FLOW and WITHHOLDING FLOW, directly.
   - Not run: the reference gate (owner walks, phone layout, ways out, no network), the server count, and phase 11's checks. The orchestrator plans one full gate on the merged tree.
4. **One bug in my own check, fixed before GREEN was committed.** In setting-phone's RED, the change-log line was missing because the check waited 300 ms. Settings edits are written to the log after 1.5 s (audit.js coalesce). The check now waits 1.8 s. No code change was needed: the existing 'ACH settings updated' entry logs `prenotes`.
5. **wire-desktop passed at RED.** Task 1's code (the wire label in payLabel and the hold through fileEntries) already covered it. Its RED is therefore not a failure line.

## RED evidence

Task 1 (`exec-16-09/red-1.txt`):
```
FAIL held-phone the draft lists it under "Held from this file (1)" with the pre-note reason :: null
FAIL held-phone its file has no entry for that investor :: 11
FAIL held-phone ran to the end :: frame.waitForSelector: Timeout 15000ms exceeded.  (waiting for #ach-prenotes)
ACH FLOW: FAIL (parts run: 1) - held-phone
```
Task 2 (`exec-16-09/red-2.txt`):
```
FAIL fields-desktop Balanced files with settlement routing "123": ACH origination reads "Incomplete" :: Ready to generate files
FAIL fields-desktop Generate NACHA file waits with "Complete ACH origination first." :: {"open":true,"why":""}
FAIL fields-desktop Company ID "123456789" shows "Use exactly 10 characters, or leave it blank." ::
FAIL fields-desktop the description "PAYROLL" shows "This word is kept by the ACH rules for other payments." ::
FAIL fields-desktop and Generate waits with "Choose another bank statement description." :: {"open":true,"why":""}
FAIL setting-phone turned off, the change log has "ACH settings updated" for it :: []   (check bug, item 4)
FAIL hook-phone ran to the end :: frame.waitForSelector: Timeout 15000ms exceeded.  (waiting for #achui-stand)
FAIL managed-desktop2 Distributions: no held list, no wire or pre-note words, no hook block :: {"held":false,"wire":true,...}
ACH FLOW: FAIL (parts run: 5) - fields-desktop, setting-phone, hook-phone, managed-desktop2
```

## Verify lines

Task 1 (passed, `VERIFY1_OK`):
```
PASS held-phone no script error in the browser
PASS held-phone no request outside the page's origin
ACH FLOW: PASS (parts run: 1)
```
Task 2 (all 11 parts; the plan's grep wants 10, see item 2):
```
PASS managed-desktop2 no script error in the browser
PASS managed-desktop2 no request outside the page's origin
ACH FLOW: PASS (parts run: 11)
```
Task 3, the steps it greps for:
```
DIST FLOW: PASS (parts run: 7)
WITHHOLDING FLOW: FAIL (parts run: 9) - propose-phone, propose-desktop, netfile
```
`gate16.sh --only-phase16`, last 15 lines:
```
GATE ok   ACH FLOW
GATE ok   independent reader achcli v1.69.1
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
GATE_EXIT=0 (phase 16 checks only)
```

## What was built (console.js)

- **The file.** `buildFile` builds its entries through `NS.achRecord.fileEntries`.
  - Its rows come from the new `fileRows(d)`:
    - for a recorded run, the run's net amounts;
    - for a new draft, the allocation less the confirmed tax withheld lines.
  - `d.held` keeps who is held.
  - The old default of PPD for an unknown investor type is gone. The builder now leaves such an entry out with "No SEC type".
  - `distNetEntries` was replaced by `fileRows`.
- **The held list.** It sits under the allocation table, in the self-serve edition only, inside `#ds-alloc`, so it follows the amount as it is typed. It reads 'Held from this file (n)', then one line per investor: '<investor> (<id>) · <$net> · <reason>'.
- **payLabel.** A wire payee reads 'International wire ••NNNN', in the self-serve edition only.
- **The Pre-notes panel** (`#ach-prenotes`, self-serve only) on ACH origination:
  - the setting check box, bound to `ach:prenotes`, on by default, logged by 'ACH settings updated';
  - the count, '1 account waits for a pre-note.' or '<n> accounts wait for a pre-note.';
  - 'Build pre-note file', disabled with its reason: 'Complete ACH origination first.' or 'No account waits for a pre-note.';
  - the file panel. `fileSection(d, 'prenote')` has its own actions (prenote-download, prenote-copy, prenote-line), sits behind `canPay()`, and keeps the red-check rule;
  - Download or Copy calls `recordFile` (for 'prenote') and then `prenotesSent`, logs 'Pre-note file downloaded' or 'Pre-note file copied', and shows the toast 'Pre-note file saved. These accounts can be paid from <Mon D, YYYY>.';
  - the list of accounts already pre-noted: '<investor> · ••NNNN · can be paid from <date>'.
  - The file's effective date is `nextBankingDay(today, 1)`.
  - An unsent pre-note file is dropped once the accounts waiting have changed.
- **achReady.** When 'Balanced files' is ticked, it also requires a valid settlement routing number and an account of 1 to 17 digits.
- **The bank statement description.** A reserved word (the builder's own `RESERVED_DESCRIPTIONS` rule) shows 'This word is kept by the ACH rules for other payments.' under the field, live as it is typed. distWhy then gives 'Choose another bank statement description.', and Generate is disabled.
- **The offering's Company ID (10).** A value that is not blank and not 10 characters shows 'Use exactly 10 characters, or leave it blank.', live.
- **The hook for 16-11.** `NS.achUI.blocks(ws, { offeringId, draft })` returns HTML, drawn after the History. `NS.achUI.after()` runs from the Distributions view's new `after()`. Each sits inside a try, so a block that throws is left out and the page stays whole. The hook is drawn only when `E.diy && NS.achUI`: the managed edition never draws it, even with `NS.achUI` defined.

## Screen sentences added (for 16-13's guide)

Held from this file (n) · Check new bank accounts with a $0 pre-note before paying them · 1 account waits for a pre-note. / <n> accounts wait for a pre-note. · Build pre-note file · No account waits for a pre-note. · Pre-note file saved. These accounts can be paid from <date>. · <investor> · ••NNNN · can be paid from <date> · International wire ••NNNN · This word is kept by the ACH rules for other payments. · Choose another bank statement description. · Use exactly 10 characters, or leave it blank.

Change-log actions added: 'Pre-note file downloaded' and 'Pre-note file copied'.

## Deviations

- **D-1.** ACH FLOW has 11 parts, not 10, and its marker says 11 (item 2).
- **D-2.** 'No account waits for a pre-note.' (the disabled Build button's reason when n is 0) is not worded in the interfaces block. The plan asks for a reason but gives no words for this case.
- **D-3.** The hook is also gated on the self-serve edition (`E.diy`), not only on `NS.achUI`, per the plan's editions note (C-12). managed-desktop2 checks it.
- **D-4.** In the managed edition, the wire label falls back to the old 'Check' text: "the managed edition's pages show no wire content".
- **D-5, not changed, open.** On the self-serve allocation table, the footer still counts a wire payee under 'Check (n)', because ach/check is split by `payment.method`. The plan does not name it. Flagged for the owner.
- **Check-only change.** setting-phone waits 1.8 s for the coalesced change-log entry (item 4).

## Commits (wip/16-09)

- bc95ffee test(16-09): RED part held-phone
- 8628c63e feat(16-09): files through fileEntries, held list, wire pay label, Pre-notes panel and its file
- db1c5bca test(16-09): RED parts fields-desktop, setting-phone, wire-desktop, hook-phone, managed-desktop2
- f3a23a7b feat(16-09): settlement account in achReady, field errors, wire label self-serve only, NS.achUI hook
- (this SUMMARY)

Base: 007ea0c2. Server tests: none changed.
