---
phase: 16-nacha-ach-and-the-zero-cost-money-path
plan: 12
subsystem: payments (redemption payment files, Wires list, truthful payment log)
status: built; plan verify not fully green as written (see Failures first)
requires: [16-05, 16-07, 16-09]
key-files:
  modified:
    - assets/js/console.js
    - assets/js/operations.js
  created:
    - .planning/phases/16-nacha-ach-and-the-zero-cost-money-path/checks/payouts-flow.js
plan_head_before: 53a36413
---

# Phase 16 Plan 12: redemption payment files and the Wires list

**This is not ready for launch.** The owner has not checked these screens yet.

## Failures first

1. **Task 2's verify fails as written: PAYOUTS FLOW passes 7 parts, not 6.**
   - The plan's count does not add up. Task 1 adds `redemption-phone`, and Task 2's behavior list names six more parts: `payees-desktop`, `again-phone`, `wires-phone`, `csv-desktop`, `returned-desktop` and `managed-phone`. That is 7.
   - I kept every part the plan names. The marker reads the real count: `// last "PAYOUTS FLOW: PASS (parts run: 7)"`, so gate16 stays consistent and reports `GATE ok PAYOUTS FLOW`.
   - The plan's grep for `(parts run: 6)` fails for this reason only. 16-09 had the same kind of miscount and was handled the same way.
2. **Task 3 (gate16 in full) was not run**, on the orchestrator's orders: speed first, no reference gate. What ran:
   - `gate16.sh --only-phase16`: `GATE_EXIT=0 (phase 16 checks only)`, including `GATE ok PAYOUTS FLOW`.
   - The one step Task 3 greps for outside phase 16 was run directly: AUDIT SAME (phase 11) with `P11_ROOT` set to the base commit 53a36413, extracted. Result: `AUDIT SAME: PASS (cases run: 4)`.
   - Not run: the reference gate, the server count, phase 10's checks, and the rest of phase 11's checks (POSTING among them). The owner MEASURE step was not run either, so the known "stale pins.json backup" problem did not come up.
3. **RED order for Task 2 was not strict.** I wrote Task 2's code in the same pass as Task 1, and it went into the Task 1 commit (f237f148).
   - To keep the RED evidence honest, I ran Task 2's parts against the base commit's `console.js` and `operations.js`, swapped into the working tree for that one run and then restored. Output: `red-2.txt`, below.
   - It shows those parts fail without this plan's code. It is not proof that the parts were written before the code.
4. **Two bugs in my own check, fixed before GREEN. No app code changed for them.**
   - **The fixture picked the wrong investor.** The second investor it chose, PBP-1002, had fully redeemed in 2025. The ledger correctly gives such an investor no redemption amount, so `payees-desktop`, `again-phone` and `managed-phone` failed. The fixture now skips holders who have fully redeemed.
   - **`returned-desktop` read the wrong row at RED.** It took that investor's other, pending request. It now reads the row for the right fund and amount. The base code has no "Returned by the bank" text in any case, so the part also fails on the base for the real reason.
5. **The investor portal itself was not checked for "Paid by wire to the account ending NNNN".**
   - The portal does not call `NS.achRecord.lineStatus` yet. That is plan 16-10, which is not merged.
   - `wires-phone` checks that `lineStatus` returns those words after Mark sent. That is the reading 16-10 will put on the portal.
6. **`audit.js:1083` (outside this plan's files) still writes "paid by ACH" for the sample's seeded paid redemptions.** These rows are rebuilt in the audit package's change log. Changing them would move the sample packages (AUDIT SAME), so I report it and did not edit it. Every payment recorded through `markPaid` now names its real method.
7. **16-11's "Owed again" is not built.** `returned-desktop` checks only that a returned redemption is not offered for a new file. Whether "Owed again" then pays it is untested.

## Choices for the owner

- **Self-serve only (planner's choice; you may reverse it).** The Redemption payments panel and the Wires list appear only in the self-serve edition. In the managed edition, Record payment works as before, except that its log line names the method.
- **Who may copy and download full IBANs.** Copy details and Download list on Wires are open to team members, because the plan guards only Mark sent. Both give the full IBAN or account number. Say if they should need the admin, like a payment file's Download.
- **Which company the redemption file names.** It uses the firm's default ACH company name and ID, not an offering's own Company ID override, because one file can pay several funds.
- **Record payment for an ACH payee who is in no file.** It still records "by ACH" with today's date, as before. Say if it should wait for a file.

## RED evidence

Task 1 (`exec-16-12/red-1.txt`):
```
FAIL redemption-phone the Investor requests page has "Redemption payments" listing the approved redemption with its amount and how it is paid :: null
FAIL redemption-phone its payment date defaults to the next banking day
FAIL redemption-phone Generate NACHA file is open :: null
FAIL redemption-phone ran to the end :: locator.scrollIntoViewIfNeeded: Timeout 30000ms exceeded.
PAYOUTS FLOW: FAIL (parts run: 1) - redemption-phone
```
Task 2 (`exec-16-12/red-2.txt`, the six parts against the base commit's console.js and operations.js):
```
FAIL payees-desktop ran to the end :: frame.waitForSelector: Timeout 15000ms exceeded.
FAIL again-phone ran to the end :: frame.waitForSelector: Timeout 15000ms exceeded.
FAIL wires-phone ran to the end :: frame.waitForSelector: Timeout 15000ms exceeded.
FAIL csv-desktop ran to the end :: frame.waitForSelector: Timeout 15000ms exceeded.
FAIL returned-desktop the returned redemption reads "Returned by the bank (R02)" on its row :: Oct 20, 2026 Davis Family Trust PBP-1001 Digital Assets Fund Redemption: $25,000.00 E-signed by Jordan Davis Nov 30, 2026 Dealing date Pending review Approve Decline
FAIL managed-phone and "by check" for the check payee :: {"log":"Anita Abernathy (): partial redemption at Jun 30, 2026, paid by ACH"}
```

## Verify lines

Task 1 (`VERIFY1_OK`):
```
PASS redemption-phone no script error in the browser
PASS redemption-phone no request outside the page's origin
PAYOUTS FLOW: PASS (parts run: 1)
```
Task 2: all 7 parts, 107 PASS lines. The plan's grep wants 6; see item 1 above.
```
PASS managed-phone no script error in the browser
PASS managed-phone no request outside the page's origin
PAYOUTS FLOW: PASS (parts run: 7)
```
`gate16.sh --only-phase16`, last 15 lines:
```
GATE ok   independent reader achcli v1.69.1
GATE ok   ACH FLOW
GATE ok   ACH LEAK
GATE ok   FILE RECORD
GATE ok   HOLIDAYS
GATE ok   MOBILE SYNC
GATE ok   NACHA BUILD
GATE ok   PAYEES
GATE ok   PAYOUTS FLOW
GATE ok   POSTING RETURNS
GATE ok   INDEPENDENT READER
GATE ok   RETURNS MATCH
GATE ok   RETURNS READ
GATE_EXIT=0 (phase 16 checks only)
```
AUDIT SAME (phase 11), with P11_ROOT set to the base commit 53a36413, extracted:
```
AUDIT SAME: PASS (cases run: 4)
```

## What was built

### operations.js

`markPaid(ws, r, { on, method })` (F-16):
- `on` is the day paid, written YYYY-MM-DD. The default is today.
- `method` is 'ach', 'wire' or 'check'. The default is 'ach' for an investor paid by ACH with a bank on file, 'wire' for a wire payee, and 'check' otherwise.
- The log line reads `<title> (<id>): <$> by ACH|wire|check, <full|partial> redemption at <date>`.
- For an ACH payee, the default date and the log line are the same as before.

### console.js, Investor requests page (self-serve only)

**The "Redemption payments" panel.** It sits above the list whenever an approved redemption is payable.
- "Payment (effective) date": the default is the next banking day, with the same hint and holiday reason as Distributions.
- One row per payee, built from `NS.achRecord.redemptionPayees`: investor, request, amount, and how it is paid.
  - ACH payees read "ACH · Checking ••NNNN". Wire payees read "International wire ••NNNN". Check payees read "Check".
  - A held payee shows its reason.
  - A request in a sent file reads "In file <name>".

**Generate NACHA file.**
- The button is disabled, with its reason, when:
  - ACH origination is incomplete;
  - the date is not a banking day, or is in the past;
  - no ACH payee is due.
- It builds the file with the same builder (description REDEMPTION; file name `<CO>_REDEMPTION_<YYYYMMDD>_<ID>.ach`) and leaves out requests already in a sent file.
- The file panel is the same as on Distributions: checks, records, field view.

**Download and Copy.**
- Both go through `canPay()` and the red-check rule.
- They record the file with `recordFile` (for 'redemption'). Its refs map each entry's trace to the request id, taken from the builder's `result.entries`.
- The change log reads "NACHA file downloaded" (or "copied").

**Build again.** It sits beside a request that is already in a sent file and needs `canPay()`.
- A reason is required.
- The request is then offered for a new file, whose record names the reason and the first file.

**Record payment.**
- For a request in a sent file, it needs `canPay()` and records the payment by ACH on the file's effective date.
- For a wire payee, it needs `canPay()` and opens a dialog: the details masked to the last four, Copy details (the full text goes to the clipboard), and "Date sent". It records the payment by wire.
- For a check payee, it works as before and logs "by check".
- For a team member, the guarded buttons are disabled and read "Only an admin can do this."

**Returned payments.** A redemption payment the bank returned (`request.ach`) reads "Returned by the bank (<code>)" on its row.

### console.js, Distributions page (self-serve only)

**The "Wires" panel, after History.**
- One line per unsent wire: `<investor> · <offering> <date> · <$net> · <reference>`.
- Copy details gives nine lines: Beneficiary, Address, Bank, Country, SWIFT/BIC, IBAN or account, Intermediary, Amount, Reference.
- Mark sent needs `canPay()`. Its dialog asks for "Date sent", defaulting to today. It logs "Wire marked sent", `<id>, <$net>, distribution <date>`.
- Download list gives `<firm>_wires_<YYYYMMDD>.csv` as text/csv, built by `wireCsv`, so spreadsheet formulas are guarded. It logs "Wire list downloaded" with the count only.

## Screen sentences added (for 16-13's guide lines)

- "Redemption payments"; "Payment (effective) date"
- "In file <name>"
- "No redemption is due to be paid by ACH."
- "Only an admin can do this."
- "<$> redemption recorded as paid by ACH on <date>." (and "… by wire on <date>.")
- "Build the file again" / "Why is a second file needed?" / "Enter the reason a second file is needed."
- "Record payment" dialog: Beneficiary, Bank, IBAN or account (••NNNN), Reference, "Copy details", "Date sent", "Enter the day the wire was sent."
- "Returned by the bank (<code>)"
- "Wires", "Copy details", "Mark sent", "Download list"
- Change log: "Wire marked sent", "Wire list downloaded"

## Deviations

- D-1: PAYOUTS FLOW has 7 parts, not the plan's 6 (item 1 above).
- D-2: Task 2's RED was run against the base code after that code had been written (item 3 above).
- D-3: `wires-phone` checks `lineStatus` (what 16-10's portal will read), not the portal screen (item 5 above).
- D-4: No file was edited outside the plan's list.

## Commits (branch wip/16-12)

- a0de349f test(16-12): RED payouts-flow redemption-phone
- f237f148 feat(16-12): redemption payment files on Investor requests; markPaid on/method
- 373583b1 test(16-12): RED payouts-flow parts payees, again, wires, csv, returned, managed
- d73bc43e test(16-12): payouts-flow GREEN 7 parts; fixture skips fully redeemed holders; owner shots
- (this summary)

## Screenshots for the owner (scratchpad exec-16-12/out/payouts-flow/)

- `phone-redemptions.png`: the Redemption payments panel and its file.
- `phone-infile.png`: the request reading "In file <name>".
- `desktop-wiredialog.png`: Record payment of a wire payee.
- `phone-wires.png`: the Wires list.
