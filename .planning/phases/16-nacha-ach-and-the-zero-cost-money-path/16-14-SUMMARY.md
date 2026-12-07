---
phase: 16-nacha-ach-and-the-zero-cost-money-path
plan: 14
subsystem: owner checkpoint (phase 16 walked at phone size)
status: Task 1 built and verified; Task 2 (owner's iPhone check) and Task 3 (owner's inputs) NOT done, waiting on the owner
requires: [16-13, 11-15 (both merged on claude/trusting-lovelace-14uut5)]
key-files:
  created:
    - .planning/phases/16-nacha-ach-and-the-zero-cost-money-path/checks/walk16.js
    - .planning/phases/16-nacha-ach-and-the-zero-cost-money-path/16-WALKTHROUGH.md
plan_head_before: 1aadc0421bfc1c7ed23d70bde668fd580957a31a
---

# Phase 16 Plan 14: the owner's checkpoint (Task 1 only)

Built directly (no GSD executor), as ordered. **Nothing in phase 16 is ready. The owner has not checked it on his iPhone.** Tasks 2 and 3 were not done, as ordered.

## Failures first

1. **No step of the walk failed.** WALK16 passed its 3 parts with 146 PASS lines and 0 FAIL lines. No product file was changed.
2. **Not run on Safari.** WebKit is not available in this container. Task 2, the owner's iPhone check, covers Safari.
3. **Things the owner should judge on his phone.** These are recorded in 16-WALKTHROUGH.md and are not failures of any check:
   - Up to three messages stack at the bottom of the phone screen and cover content until they fade. In the walk this was partly caused by switching the demo role.
   - A wire marked sent shows "Scheduled" on the investor's row until the distribution's payment date. It shows "Paid" from that date, and the page heading reads "Paid by wire to the account ending NNNN". This is the 16-10 rule.
4. **The return and change files are synthetic.** They were built in node from the page's own downloaded files, using never-issued numbers, and passed the independent reader. No real bank file has been read yet; that is Task 3.
5. **Four check-writing fixes before the passing run.** These were my own errors in walk16.js. No product code changed for them:
   - The pre-note toast was read after the slow independent-reader call, by which time it had faded.
   - The draft's held list correctly keeps the wire payee ("see Wires"); the check had expected an empty list.
   - The Mark sent dialog needed the dialog's own Close or Cancel as its way out, not lib10.wayOut.
   - The investor portal shows "Paid by wire to the account ending NNNN" in the page heading, not in the row (16-10's design).
6. **Two deviations from the plan's order and setup.**
   - The foreign investor's wire details are given before the distribution is recorded, not after. A wire payee is listed on Wires only for a distribution recorded after the wire details exist.
   - The redemption step runs on the Pellbrook sample, because Kestrel Bay has no open-ended fund. This is the same as 16-12's PAYOUTS FLOW.

## Verify lines (verbatim)

Task 1 verify (plan's command, exit 0, `VERIFY1_OK`), walk.txt last 3 lines:
```
PASS reconcile no script error in the browser
PASS reconcile no request outside the page's origin
WALK16: PASS (parts run: 3)
```
- `base-commit.txt`: `1aadc0421bfc1c7ed23d70bde668fd580957a31a`.
- No RED is needed: walk16.js is a new check of screens already built, and the plan changes no product file. Before this plan, neither the check nor the walkthrough existed (the plan's fails_when).

## The notice email (what the tree does)

- Phase 13's hand-off `NS.emails.dispatch` is present on this tree.
- Applying the return showed "R03 applied. Email to 1 investor (simulated in this demo)." This is one simulated entry, with no server.
- Confirming the bank change showed "… Email to 1 investor (simulated in this demo)."
- The portal notice "A payment was returned by your bank" is shown too.

## Screenshots (390x844, scale 2)

29 screens, each named in 16-WALKTHROUGH.md. They are not committed (orders: they stay in O). Folder: `/tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad/exec-16-14/shots/`
- money-out-1.png … money-out-13.png
- returns-1.png … returns-12.png
- reconcile-1.png … reconcile-4.png

The same folder holds the walk16__<part>__<name>.png copies that lib.js makes, and index.txt.

## The owner's phone walk (Task 2: for the orchestrator to send with the preview link)

Open the published preview in the Claude app on the iPhone. Sign in as the sponsor's admin on the Kestrel Bay sample. On every screen, check three things:
- it fits the phone;
- there is a way back (Menu, or Close/Cancel in a dialog);
- no full bank number appears anywhere except the NACHA file text itself.

1. **Distributions.** Choose an offering and an amount, then "Generate NACHA file", then "Download file". Then "Record distribution".
   - In History, open "ACH file" on that row.
   - **You should see:** "A file for this distribution was sent on <date>", with who sent it, the file ID and each investor by account ending. There is no Download.
   - "Build again" asks "Why is a second file needed?" and refuses an empty reason.
2. **ACH origination.** The "Pre-notes" panel says how many accounts wait.
   - If one waits, press "Build pre-note file", then "Download file".
   - **You should see:** "Pre-note file saved. These accounts can be paid from <date>." The account is then listed as "can be paid from <date>".
3. **Distributions.**
   - **You should see:** "Held from this file (N)" lists who waits and why: the pre-note reason, or "Paid by international wire: see "Wires"".
   - "Wires" lists a foreign investor's wire with Copy details and Mark sent. Press "Mark sent".
   - **You should see:** a dialog with "Date sent", Cancel and Mark sent. Afterwards the wire leaves the list.
4. **Distributions, "Returns".** Upload the sample return file the orchestrator provides.
   - **You should see:** an item naming the investor, the distribution, the amount and "R03: The bank could not find an account with this number under this name.", with Apply.
   - Press "Apply". **You should see:** "Already applied", and "Owed again" lists the payment, "returned <date> (R03)". The message says "Email to 1 investor (simulated in this demo)".
5. **Switch to that investor** using the demo "Signed in as" menu.
   - Distributions: **you should see** "Returned by your bank" on that payment.
   - Updates: "A payment was returned by your bank".
   - Account: "Your bank returned a payment on <date>. Update your bank account so it can be sent again."
6. **Requests (the Pellbrook sample, which has the open-ended fund).** "Redemption payments" lists an approved redemption.
   - Press "Generate NACHA file", then "Download file", then "Record payment".
   - **You should see:** "$<amount> redemption recorded as paid by ACH on <date>."

Reply "approved", or list what is wrong.

## What Task 3 waits for (the owner's inputs; nothing has arrived)

The folder `.planning/phases/16-nacha-ach-and-the-zero-cost-money-path/inputs/` does not exist. Task 3 needs:

1. **A masked return / notice-of-change report exported from his bank.** A CSV or the bank's NACHA return file is fine.
   - Account and routing numbers must be masked.
   - A file holding any full bank number is not read further, and he is asked to mask it.
   - **Status: To be confirmed.**
2. **His bank's ACH origination or implementation guide.** It is compared field by field in 16-BANK-GUIDE.md:
   - immediate origin form;
   - company ID;
   - balanced or not;
   - file name;
   - cut-off times and same-day windows;
   - how returns and changes are handed back.
   - **Status: To be confirmed.**

## Commits (branch wip/16-14)

- d86bfae5 test(16-14): WALK16 walks the owner's phase 16 path at phone size (3 parts pass); 16-WALKTHROUGH.md, failures first
- b4afd5ac, 16307d32, e3e8d163: wip saves of walk16.js
