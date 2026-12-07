# Phase 16 walkthrough (plan 16-14 Task 1)

**Nothing in phase 16 is ready. The owner has not checked it on his iPhone yet (Task 2).**

- Tree walked: `1aadc0421bfc1c7ed23d70bde668fd580957a31a` (claude/trusting-lovelace-14uut5, after the 16-13 merge).
- How: `checks/walk16.js`. The portal runs in a sandboxed frame that refuses every connection, at 390x844 with touch. Data is the Kestrel Bay sample, with the page's clock starting on 19 Nov 2026 and moved with `A.setClock` across the pre-note wait. The redemption step uses the Pellbrook sample, because Kestrel Bay has no open-ended fund.
- Result: `WALK16: PASS (parts run: 3)`, 146 PASS lines and 0 FAIL lines.
- Every screen was checked for three things: no request left the frame; no full account number or IBAN appears outside the NACHA preview; and there is a way out on screen (for a dialog, its Close or Cancel button).

## Failures first

**No step failed.** What the check alone cannot settle:

1. **Not run on Safari.** WebKit is not available in this container. The owner's iPhone check (Task 2) is the Safari test.
2. **Messages pile up at the bottom of the phone screen.** Up to three dark messages stack there and cover the content beneath them (screens money-out-1, -3, -6; returns-7, -8; reconcile-1). Most of these come from the check switching between the demo's admin and investor roles. "Pre-note file saved", "Downloading …" and "… generated" stack in a normal admin walk too. They fade by themselves, and no check failed because of them. The owner should say whether this is acceptable on his phone.
3. **Before the payment date, a sent wire shows as "Scheduled".** The wire was marked sent on Nov 25, but the distribution is dated Nov 27, so until then the foreign investor's row reads "Scheduled" (money-out-10). From Nov 27 the row reads "Paid", and the page heading reads "Paid by wire to the account ending 5678" (money-out-11). This is the rule built in 16-10. It is recorded here because the owner may expect "Paid" as soon as the wire is marked sent.
4. **The bank files are not from a real bank.** The return and change files were built in node from the files the page itself downloaded, using never-issued numbers, and each passed the independent reader. No real bank's file has been read yet (Task 3 waits for the owner's masked export).

## The notice email

**What the tree does:** phase 13's email hand-off (`NS.emails.dispatch`) is present on this tree. When the return was applied, the message read **"R03 applied. Email to 1 investor (simulated in this demo)."**

What this means:
- In the demo, nothing is sent and no server is involved: one simulated entry is made.
- The investor also gets the notice in the portal ("A payment was returned by your bank").
- When the admin confirmed the bank's change, the message read "Bank change applied. A pre-note checks the account before it is paid. Email to 1 investor (simulated in this demo)."

## Screens (in the owner's order; files in SCRATCH/exec-16-14/shots/)

### money-out (diy.html)
- money-out-1: the investor's portal after new bank details were saved in Account ("Bank account updated", account ending 0041).
- money-out-2: Distributions shows "Held from this file (1)": that investor, with "A pre-note checks this account first: build it on the ACH origination page."
- money-out-3: ACH origination, Pre-notes: the pre-note file was downloaded, and the account "can be paid from Nov 25, 2026".
- money-out-4: the foreign investor's Account after the wire details were saved: "International wire", ending 5678, Check Bank, Switzerland.
- money-out-5: Distributions on Nov 25 (clock moved). "Held from this file (1)" now lists only the foreign investor ("Paid by international wire: see Wires"). The new account is in the file, one entry more.
- money-out-6: Distributions on Nov 25: the NACHA file for Nov 27, with its checks, Download and Copy.
- money-out-7: History, "ACH file" on the recorded distribution. The file is shown as sent, with when, by whom, the file ID and each investor by account ending. Only "Build again" is offered.
- money-out-8: Distributions, "Wires": the foreign investor's wire with its amount and reference, plus Copy details, Mark sent and Download list.
- money-out-9: the Mark sent dialog, with "Date sent", Cancel and Mark sent.
- money-out-10: the foreign investor's Distributions on Nov 25, after Mark sent and before the payment date: the row reads "Scheduled".
- money-out-11: the foreign investor's Distributions on Nov 27: the page reads "Paid by wire to the account ending 5678", and the row reads "Paid".
- money-out-12: Pellbrook, Requests, "Redemption payments": the approved $25,000.00 redemption and its NACHA file, with Download.
- money-out-13: Requests after Record payment: "$25,000.00 redemption recorded as paid by ACH on Nov 30, 2026."

### returns (portal.html)
- returns-1: Distributions, "Returns": the bank's return file has been read. The item shows the investor, "distribution Nov 20, 2026", $392.16 and "R03: The bank could not find an account with this number under this name.", matched by trace, with Apply.
- returns-2: Returns after Apply: the item reads "Already applied", and "Owed again" lists the payment, "returned Nov 24, 2026 (R03)".
- returns-3: the investor's Distributions: the Nov 20, 2026 payment reads "Returned by your bank".
- returns-4: the investor's notices: "A payment was returned by your bank".
- returns-5: the investor's Account: "Your bank returned a payment on Nov 24, 2026. Update your bank account so it can be sent again."
- returns-6: the investor after new bank details were saved ("Bank account updated", ending 0071).
- returns-7: ACH origination, Pre-notes: the pre-note for the new account was downloaded; it can be paid from Dec 1, 2026.
- returns-8: Returns on Dec 1 (clock moved): "Pay by ACH" builds the file that pays the $392.16 again, with its checks and Download. The file passes the independent reader.
- returns-9: the investor's Distributions: the Nov 20, 2026 payment reads "Paid again on …".
- returns-10: Returns: the bank's change (C01) has been read: "Account ending 1138 → ending 0051", matched by trace number, with Apply.
- returns-11: Returns, "Waiting for an admin": the change, with Confirm change and Reject.
- returns-12: the investor's Account after the admin confirmed the change: "Checking ending 0051".

### reconcile (diy.html)
- reconcile-1: the Accounting page, Bank section, on Kestrel Bay Fund II, before any statement. The return is already posted on Nov 24: cash 1000 +$392.16.
- reconcile-2: Bank: the statement CSV's column layout, guessed as Date, Description and Amount in month/day/year order, with its one line shown.
- reconcile-3: Bank: the credit of $392.16 on Nov 24, 2026, "Matches Returned distribution … KBC-1001 · Nov 24, 2026" (the posted return, src `ret:`), with Accept and Not this.
- reconcile-4: Bank after Accept: the line is matched to the posted return, with Undo, and 0 lines remain to decide.
