---
phase: 08-verification-package-and-ongoing-compliance
plan: 10
subsystem: integrations (approval rules, subscribe gate), the investor's invitation flow, the console's import and requests page, phase checks
status: built, not owner-checked
tags: [accreditation, d-04, d-30, c-03, rule-506c, free-methods, switched-off]
requires: [08-08, 08-09, 08-20]
provides:
  - window.CVPortalConfig.accreditationMethods ("representation", "minimum"); integrations.js FREE (thresholds and sentences, one place), methodsOn, repBases, representationOk, repText
  - firm rules repFiveYear and highMinimum (Approval rules boxes iv-rep5, iv-highmin, shown only when published; never filled into the workspace)
  - request field rep { basis, offeringId, words, name, at } (+ prev, the earlier verification's date, five-year only); request.repProblem on import
  - "Confirm in writing" block on the flow's accreditation step (onboarding.js); change-log entries "Written representation made", "Written representation recorded", "Written representation needs your review"
  - checks/free-methods.js (GATE CHECK FREE METHODS, 8 parts)
requirements: [VPK-08, VPK-10]
completed: 2026-12-07
---

# 08-10 SUMMARY: the free accreditation methods, built switched off

Not done until the owner has checked it (human check below). Research, not legal advice.

## Failures and blockers first

- **Task 3's verify (the full phase-8 gate) was not run**, per the orchestrator's order for this build (no full reference gate; one full gate on the merged tree). The orchestrator later reported that the owner's agreement is on origin/reader-data, so the gate can run there. The gate line it greps for, `FREE METHODS: PASS (parts run: 8)`, was produced by running the check directly (below).
- **Task 3 acceptance "git diff --stat shows only this plan's four files" fails**: `assets/js/console.js` is also changed (4 lines). See deviation 1. The orchestrator decides whether to keep it.
- **One commit for all three tasks**, not one per task: the code for the three tasks was written together before the check was split into parts. RED was still run first against the base commit for every part (red.txt, red2.txt, red3.txt below), but red2 and red3 ran against the base, not against Task 1's and Task 2's commits.

## Verify lines (verbatim)

Task 1 (plan's command, run as written):
```
PASS off every screen of this part: no vendor, library or forbidden word (leak check)
PASS off every screen of this part: no provider name or address (vendor scan)
FREE METHODS: PASS (parts run: 2)
PASS gate a case list of blanks exits 1 with FAIL
STATUS MATH: PASS (cases run: 13)
TASK1_VERIFY_EXIT=0
```
Task 2 (plan's command, run as written):
```
PASS one-request the page: no raw error on screen (Failed to fetch, Load failed, NetworkError, TypeError, undefined, NaN, [object)
PASS one-request the page: no page error
FREE METHODS: PASS (parts run: 5)
TASK2_VERIFY_EXIT=0
```
Task 3: all eight parts, fresh (GATE_FRESH=1), on commit 290a7732:
```
FREE METHODS: PASS (parts run: 8)
```
(173 PASS lines, 0 FAIL.) Regression guards run on the same commit (phase-8 checks, nothing published in them):
```
REVERIFY: PASS (parts run: 9)
AML RECORD: PASS (parts run: 7)
MONITORING: PASS (parts run: 9)
PACKAGE CONSOLE: PASS (parts run: 7)
PACKAGE FLOW: PASS (parts run: 10)
PACKAGE INVITE: PASS (parts run: 12)
PACKAGE NAMES: PASS (parts run: 4)
PACKAGE PANEL: PASS (parts run: 7)
SMALL FIXES: PASS (parts run: 2)
```

RED (the check against base commit 007ea0c2, in a temporary worktree, deleted after):
```
red.txt  (five-year,off)               FREE METHODS: FAIL (parts run: 2) - five-year
red2.txt (minimum,not-applicable,one-request)  FREE METHODS: FAIL (parts run: 3) - minimum, not-applicable, one-request
red3.txt (server,forged,preview)       FREE METHODS: FAIL (parts run: 3) - server, forged, preview
```
`off` passes at the base, as it must: switched off is the base's behaviour. Example RED lines: "five-year published "representation": the Approval rules panel adds its one box ... :: [iv-auto, iv-accfor, iv-valid, iv-rescreen, iv-pep]"; "one-request the representation satisfies the gate for its own request :: Your accreditation verification expired on ..."; every forged variant imported with no "needs your review".

## What the eight parts prove

- **five-year** (1280x800, no server, "representation" published, rule ticked on the Approval rules panel): an investor verified by a third party two years ago (lapsed under the 90-day rule) and holding the Rule 506(c) offering subscribes for more; the accreditation step offers "Confirm in writing" with the sentence and a typed-name field beside "Verify my accreditation"; confirmed, the flow continues; the request carries the representation; the gate allows that request and still refuses without it; one "Written representation made" entry; the earlier verification on the record is byte-for-byte unchanged; the sponsor's Requests row shows "Written representation (previously verified Dec 6, 2024): “I certify that I am an accredited investor as of today.” Typed name: <name>. <time> UTC".
- **off** (nothing published): the gate refuses with the existing "Your accreditation verification expired on ..." sentence; no "Confirm in writing"; Continue refused with "Complete the accreditation check to continue."; Approval rules ids exactly [iv-auto, iv-accfor, iv-valid, iv-rescreen, iv-pep] (the base's); the saved workspace and localStorage hold no repFiveYear, highMinimum or accreditationMethods.
- **minimum**: a new individual invited at $250,000 to a $200,000-minimum Rule 506(c) offering gets both sentences; one sentence only stores nothing ("Confirm both statements to continue.") and Continue is refused; an empty name shows the field's own error ("Type your full name to confirm.", aria-invalid) and stores nothing; confirmed, the request records basis "minimum" with both sentences; entity and trust need $1,000,000 class minimum and commitment.
- **not-applicable**: a positive control in the same harness, then ten cases (the plan's nine; review and rejected counted apart), each with no "Confirm in writing", the existing verification offered, and repBases empty: class minimum $150,000; commitment $150,000; entity at $200,000; self-certification; verified six years ago; no position; decision review; decision rejected; published but rule off; rule on in saved data but not published.
- **one-request**: the representation satisfies its own request only; not without a request, a later request, another offering, another day, other words, or a blank name.
- **server** (the real integration server in this process): the rule travels in the snapshot's rules; the investor's own device offers the block, confirms, signs; the server passes `request.rep` through unchanged; the console imports and its own re-check accepts it ("Written representation recorded"); the earlier verification unchanged; the Requests row as in five-year.
- **forged** (stand-in server replies; the console's own import code): control accepted; six-year-old verification on the console's record, no position, other words, methods not published on the console's page: each imported pending with `repProblem` "needs your review: ...", a "Written representation needs your review" entry, refused by the gate, never accepted automatically; the row reads "Not accepted: needs your review ...".
- **preview** (framed, connect-src none, proven to refuse a fetch) at 1280x800 and 390x844 touch: published, the block shows, fits the width, the name can be typed, Back is on screen once scrolled to; no refused connection, no raw error, nothing outside the page asked for; nothing published: no trace on the step, the base's Approval rules controls, no rule keys in the workspace. Every screen text passed Lib.leakCheck and the vendor scan.

## Deviations (each needs the orchestrator's or owner's eye)

1. **console.js changed (outside the plan's file list), 2 places.** The plan's truth "the sponsor's request shows ..." needs the Requests table, which only console.js renders: one `<span>` with `NS.integrations.repText` when `r.rep` exists. And Approve passes the request to `subscribeGate(W(), inv, o, r)` so the sponsor's Approve agrees with the gate (a request with no representation behaves exactly as before). Without these the five-year part's row check cannot pass.
2. **"the existing 'needs your review' problem" does not exist in the code.** Built instead: `request.repProblem` set at import when representationOk fails on the console's own records; the request is still imported (pending), the representation is kept as the investor's statement, the change log says why, the gate and the automatic sweep refuse it, the row says "Not accepted: needs your review ...".
3. **The server whitelists the investor-on-file summary** (`server/lib/invitations.mjs` cleanInvestor keeps accredited, accreditedUntil, holds, accBasis, erisa only) and the plan forbids server edits. The lapsed verification's two dates (verifiedAt, expiresAt, nothing else) therefore travel as `snapshot.verification.prior`, which the server passes through; sent only when a method is published.
4. **"dated today"** is read as "made on the day of its request" (`request.submitted`; today before the request exists), so a sponsor approving the next day is not refused.
5. **"the investor's decision is approved" for the high-minimum method** is read as approved, or pending only for the accreditation (identity passed, screening clear, no PEP hold). A new investor's decision stays pending until accreditation is settled (integrations.js decide), so the literal reading could never apply to the new investor the plan's own minimum part describes. The five-year method keeps the literal reading (decision approved).
6. The representation never changes the investor's verification record or decision: it is good for its one request only. The automatic sweep accepts a countersigned subscription whose representation holds even while that new investor's decision reads pending for the accreditation alone.
7. `off` in not-applicable runs ten cases plus a positive control (plan: "all nine listed cases"; review and rejected were one listed item).

## Points for counsel (before anything is switched on)

- Five-year representation read narrowly as **same offering only** (assumption A10): the investor must hold a position in this offering.
- The high minimum is taken from the **class minimum** (the offering's, or the share class's when higher), and the commitment must reach it too; the method rests on an **SEC staff letter of 2025-03-12**, not a rule.
- Entities and trusts at **$1,000,000**; individual, joint and IRA accounts at **$200,000**.
- The exact words confirmed: "I certify that I am an accredited investor as of today." and (minimum) "My investment is not financed in whole or in part by any third party for the specific purpose of making this investment."
- A self-certification never counts as the earlier verification; a verification older than five years never counts.

## Human check (owner)

In the published preview on the iPhone (nothing published for these methods): Console, Integrations, Approval rules; then an investor's subscribe step for a Rule 506(c) offering with a lapsed verification. Expected: exactly the controls and sentences that were there before this plan; no "Confirm in writing"; no error text. Counsel decides when it is switched on.

## Commits

- 290a7732 feat(08-10): free accreditation methods behind a publish setting and firm rules, switched off; check FREE METHODS (8 parts)
