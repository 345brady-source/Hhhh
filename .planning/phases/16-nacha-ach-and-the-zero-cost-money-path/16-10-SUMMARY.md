---
phase: 16-nacha-ach-and-the-zero-cost-money-path
plan: 10
subsystem: investor portal (bank step, distributions, account)
status: built, not owner-checked
requires: [16-07 (NS.achRecord: bicValid, ibanValid, markNew, checkOf, wireDetails, wireMasked, lineStatus)]
key-files:
  created:
    - .planning/phases/16-nacha-ach-and-the-zero-cost-money-path/checks/investor-flow.js
  modified:
    - assets/js/onboarding.js
    - assets/js/portal.js
plan_head_before: 007ea0c2
---

# Phase 16 Plan 10: the investor's side of the $0 money path — Summary

## Failures and what was not run (first)

- **The full gate16 did not run.** The orchestrator's orders were to skip the full reference gate. Instead I ran the steps Task 3's verify greps for, one by one:
  - `gate16.sh --only-phase16`: GATE_EXIT=0 (phase 16 checks only)
  - BANK STEP TYPING: PASS (2)
  - STATUS MATH: PASS (13)
  - FORMS FLOW: PASS (34), because the bank step changed
  - **Not run:** owner walks, safari finish, ways out and no network (reference), the server count, and phases 10 and 11's checks. The plan's line `GATE_EXIT=0` for the full gate16 therefore **does not exist yet**. It belongs to the full gate on the merged tree.
- **RED order, Task 2:** I wrote the Task 2 code before its RED parts. I stashed that code, ran and committed RED (63682227), then restored the code. So the RED output is from the true base of Task 2.
  - Task 1's commit already held the Account returned sentence and markNew in "Update bank account".
  - Because of that, newbank-phone, managed-phone and returned-phone's Account and new-details lines already passed at RED. The failing RED lines are in red-2 below.
- **One RED fault in the check itself:** the first red-2 run found no line in the sample. Run lines carry `grossCents`, not `cents`. I fixed the check before the RED commit. The red-2 output below is the rerun.

## Verify lines (verbatim)

Task 1 verify (exit 0):
```
PASS wire-phone no script error in the browser
PASS wire-phone no request outside the page's origin
INVESTOR FLOW: PASS (parts run: 1)
```
STATUS MATH: PASS (cases run: 13)

Task 2 verify (exit 0):
```
PASS managed-phone no script error in the browser
PASS managed-phone no request outside the page's origin
INVESTOR FLOW: PASS (parts run: 6)
```

Task 3 (steps only, see above), `gate16.sh --only-phase16`:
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
GATE ok   RETURNS READ
GATE_EXIT=0 (phase 16 checks only)
```
BANK STEP TYPING: PASS (parts run: 2) · FORMS FLOW: PASS (cases run: 34)

## RED output

red-1 (wire-phone, before any code):
```
FAIL wire-phone Update bank account offers Direct deposit (ACH) and International wire :: []
FAIL wire-phone a way out of the view is on screen at the top, the middle and the end of the page :: [{"y":0,"n":2,...},{"y":203,"n":0,"first":""},{"y":406,"n":1,"first":"Cancel"}]
INVESTOR FLOW: FAIL (parts run: 1) - wire-phone
```
red-2 (five parts, Task 2 code stashed):
```
FAIL invite-desktop an empty wire form is refused with each field’s sentence, and the step stays :: []
FAIL returned-phone Distributions shows "Returned by your bank" with the date (Nov 10, 2026) :: Oct 15, 2026 Kestrel Bay Senior Note 2024-A Interest $4,125.00 Paid
FAIL repaid-desktop the line paid again reads "Paid" with "Paid again on Nov 17, 2026" :: ... Paid
FAIL repaid-desktop a wire payee’s Distributions page reads "Paid by wire to the account ending NNNN" :: Distributions / Paid by check to your mailing address ...
FAIL repaid-desktop a redemption request with a returned payment reads "Returned by your bank" in the request list :: ... Redemption: $10,000.00 Dealing date Nov 15, 2026 Paid
INVESTOR FLOW: FAIL (parts run: 5) - invite-desktop, returned-phone, repaid-desktop
```

## What was built

- **onboarding.js** (none of STATUS MATH's slices were edited; it still hashes 13/13):
  - In the self-serve edition, `stepPayment` offers 'Direct deposit (ACH)' ('A U.S. bank account') and 'International wire' ('A bank account outside the United States'). It also offers 'Check by mail' where the sponsor allows it, as before.
  - The wire fields are the interfaces block's fields.
  - The SWIFT/BIC and the IBAN show their state as they are typed: 'Valid SWIFT/BIC', 'Valid IBAN', or the error sentence.
  - `wireErrors(step, d)` is called beside `validate('payment')` at the ob-step handler and at the invitation flow's `validateFlow`.
  - The wire shape is saved in the invitation flow's payment step, logged 'Distribution account added' with 'International wire, account ending NNNN'.
  - It is also saved in "Update bank account", logged 'Distribution account changed' with actor '<title> (investor)'. The investor is then sent to `#account` with the toast 'Bank details saved'.
  - `markNew` runs on ACH saves in the self-serve edition, in both places.
  - 'iban' and 'iban2' are added to the flow's SECRET list, so the full number is stored only in the investor record.
- **portal.js:**
  - The status of each payment line comes from `NS.achRecord.lineStatus`:
    - 'Returned by your bank' (warning style) with the date under it
    - 'Paid' with 'Paid again on <date>'
  - Distributions says 'Paid by wire to the account ending NNNN' for a wire payee.
  - Account shows a wire payee's Method, Account ending, Bank (name, country) and Account holder.
  - While the account is returned, Account shows the sentence 'Your bank returned a payment on <Mon D, YYYY>. Update your bank account so it can be sent again.'
  - A redemption request whose ach.status is 'returned' reads 'Returned by your bank'.

## Deviations

1. **"Update bank account" with a wire does not call `applyToInvestor`.** The plan says to store the wire "after applyToInvestor". In bank mode, applyToInvestor stores the empty ACH fields as a bank account and logs an empty "ACH, checking ending " line. The handler stores the wire shape instead of calling it. The slice is untouched.
2. **Labels the plan did not word:**
   - 'Address of the account holder'
   - 'Bank country'
   - 'Intermediary bank SWIFT/BIC Optional'
   - These errors: 'Enter the name on the account.', 'Enter the address of the account holder.', 'Enter the bank name.', 'Choose the country of the bank.', 'Enter the IBAN or account number (4 to 34 letters and digits).', 'The IBAN or account numbers do not match.'
3. In the self-serve edition, the bank step's lede now reads 'Choose how <firm> pays your distributions.', because a choice is now offered.

## Open items for the owner and orchestrator

- **Server mode:** after the invitation flow sends the records back, it masks `i.payment.bank` on the device (onboarding.js, "This device keeps only what the summary shows"). It does not yet mask a wire's IBAN. I left it unchanged because the plan does not name it.
- The "Update bank account" form at phone size has no way out half-way down the page. That is the existing managed slice view; red-1 showed it before any change. Every part ends on a portal view, which does have a way out.
- 15-15 (wip/15-15, not merged) also changes the investor's bank-change path ('unconfirmed'). Its merge with this plan's markNew call needs a decision.

## Commits
- f68644a5 test(16-10): RED investor-flow wire-phone
- ab1c94b7 feat(16-10): International wire in Update bank account, wire rows on Account, markNew
- 63682227 test(16-10): RED five parts
- 42f26d3e feat(16-10): invitation-flow wire, line statuses, paid-to, returned redemption; INVESTOR FLOW 6/6

## Investor-facing sentences added (for 16-13's guide)
'International wire' · 'A bank account outside the United States' · 'A U.S. bank account' · 'I authorize <legal name> and the offering entities it manages to pay distributions to this account by international wire.' · 'Bank details saved' · 'Returned by your bank' · 'Paid again on <date>' · 'Paid by wire to the account ending NNNN' · 'Your bank returned a payment on <date>. Update your bank account so it can be sent again.'

Nothing here is ready until the owner has checked it. Screenshots: SCRATCH/exec-16-10/out/investor-flow/.
