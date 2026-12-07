---
phase: 09-filings-tab-form-d-and-blue-sky
plan: 10
subsystem: filings
tags: [blue-sky, state-notices, fees, nasaa, fee-matrix]
status: built-pending-owner-check

requires:
  - phase: 09-07
    provides: "assets/js/bluesky-data.js (52 rows, all unconfirmed), assets/js/bluesky.js (fees, problems, the section), checks/bluesky-math.js, checks/bluesky-flow.js"
provides:
  - "assets/js/bluesky-data.js: 50 of 52 rows confirmed from the official NASAA EFD Form D fee matrix (as of December 1, 2026), each with source (address and page) and readOn; header with the matrix's address and SHA-256"
  - "assets/js/bluesky.js: fee basis stateOffering (no amount), kind fixedPlusPercent, fixed fees in parts; the order screen shows 'Fees as of <date>', states needing no notice, and counts only states needing one"
  - "checks: BLUESKY MATH case matrix (8 cases); BLUESKY FLOW parts fees-phone and fees-desktop (6 parts)"

plan_head_before: c1bcb59e552dc5eb3b78cd818d63df9be7873423
---

# Phase 9 Plan 10: State fees from the official matrix — Summary

**Not yet checked by the owner.** Nothing here is called done until he has compared five states on his iPhone with the matrix PDF (below).

## Failures and open items first

1. **The matrix file matches the orchestrator's measure.** Downloaded from https://www.nasaa.org/wp-content/uploads/efd/Form-D-fees-matrix.pdf on 2026-12-07: 4 pages, 327,477 bytes, sha256 `30ad66dd47b302cff6f2fdf67a063a38279baddc6906717b51097bb83a8ce982` (same as measured). The date printed on it: **"(As of December 1, 2026)"** on every page. It stays in SCRATCH/r09/nasaa and is not committed.
2. **Two rows left unconfirmed (no amount on screen, "To be confirmed"):**
   - **Montana (MT)**: the rule reads "If state offering < $100,001, Fixed $200; If >$100,000, $200 plus .001 of average, max $800" and the combined maximum is printed "$1.000". "Of average" and "$1.000" do not settle the amount.
   - **West Virginia (WV)**: New Notice Fee "$125" but Type "Fixed & Variable" with Variable Calculation "N/A"; the matrix does not say what the variable part is. Left open rather than assuming $125 is the whole fee. The owner may confirm either from the state's own page.
3. **Four confirmed rows give no amount on screen**: Arkansas, Delaware, Minnesota and Puerto Rico charge a percentage of the **"State Offering"** (the amount offered in that state). The portal does not hold that amount, so their rule is stored exactly (new basis `stateOffering`) and the screen shows "To be confirmed" for them. Showing an amount would need the in-state amount to be entered somewhere: an owner decision, not built.
4. **The filing system's fee is not in the matrix.** It stays a line with no amount. www.nasaaefd.org answers 403 to automated clients and was not tried; the system's own fee page is **blocked** from this session.
5. **No deadlines (D-04).** The matrix has no deadline column. Its late-fee column gives thresholds ("$500 > 15 days after first sale in state"; Tennessee "> 31 days"; Virginia "16-90 days"), but a late-fee threshold is not stated as the deadline (Tennessee's 31 days shows they differ), so no row has `days` and state-first reminders stay without a due date for every state. Owner choice if he wants late-fee thresholds used as reminder dates.
6. **One renewal period**: only New York's "Every four years. Same as New Notice Fee" (page 2) is a period; New York's row has `renewal: { months: 48, fee: same as the new notice fee }`. Other states' "Renewal/Annual Sales Report/Amendment Fee" amounts (e.g. Alaska $600, Illinois $100) give no period and are not stored. Renewal reminders still come from the renewal date staff record with each result (09-07), so they carry dates as before; `months` is not yet used to prefill that date.
7. **Count differs from the plan**: the plan expects `BLUESKY MATH: PASS (cases run: 7)`; measured **8**. The check already had 7 cases before this plan (09-09 added `partly`), so with `matrix` it is 8. The marker says 8; the check was not loosened. `BLUESKY FLOW: PASS (parts run: 6)` as planned.
8. **Gate**: per the orchestrator's build instructions the reference gate was not run (known blockers: the owner's agreement file is not on any branch; stale pins.json backup). gate9's phase-only step was run (every marked check in the phase 9 folder, last line compared): results below.
9. Not modelled (not needed for one first notice): lifetime maximums (Michigan $100, Minnesota $300, Rhode Island $300, Texas $500), late fees, amendment, termination and withdrawal fees, New York's $30 fee for later filings, Pennsylvania's per-issuer rule for multi-issuer filings. The U.S. Virgin Islands line of the matrix is not used (VI is not on the Form D states list).

## Verify lines (verbatim)

Task 1 verify:
```
PASS matrix the matrix text gives a line for every one of the 52 jurisdictions
PASS matrix every confirmed row's amounts (fixed amount, each tier, each minimum and maximum, each rate) are on its state's line or block of the matrix text, on its page; a row saying no notice is required is marked * there
BLUESKY MATH: PASS (cases run: 1)
PASS fees-phone no script error in the browser
PASS fees-phone no request left the check server
BLUESKY FLOW: PASS (parts run: 1)
VERIFY1_EXIT=0
```

Task 2, the matrix line (`bluesky-math.js --case matrix --matrix-text matrix.txt`):
```
  matrix: 50 of 52 rows confirmed; unconfirmed: MT, WV
PASS matrix the filing system's fee is not in the matrix: it stays a line with no amount
BLUESKY MATH: PASS (cases run: 1)
MATRIX_ALL_EXIT=0
```

gate9 phase-only step (each check run in full, GATE_FRESH=1, last line compared with its marker), all 8 ok:
```
GATE ok   BLUESKY MATH: PASS (cases run: 8)
GATE ok   BLUESKY FLOW: PASS (parts run: 6)
GATE ok   FILINGS MATH: PASS (cases run: 10)
GATE ok   FORMD XML: PASS (cases run: 9)
GATE ok   FILINGS FLOW: PASS (parts run: 9)
GATE ok   FILINGS SERVER: PASS (parts run: 7)
GATE ok   FORMD FLOW: PASS (parts run: 6)
GATE ok   ACCESS FLOW: PASS (parts run: 4)
```

RED runs, kept in SCRATCH/exec-09-10:
- red-1.txt: `FAIL matrix at least one row is confirmed from the matrix :: 0`, `FAIL matrix asOf equals the date printed on the matrix (December 1, 2026) :: {"asOf":"","printed":"December 1, 2026"}`, `BLUESKY MATH: FAIL (cases run: 1) - matrix`; `FAIL fees-phone Alabama's row is confirmed from the matrix ...`, `FAIL fees-phone the line "Fees as of ?" is beside the total`, `BLUESKY FLOW: FAIL (parts run: 1) - fees-phone`.
- red-2.txt (17 FAIL lines): e.g. `FAIL matrix order 1 by hand (fixed fees only): Alabama $300, California $300, Illinois $100 (page 1); $100 service + $700 = $800 due ...`, `FAIL matrix fixedPlusPercent: $100 plus .1%: $50,000 gives $150 ...`, `BLUESKY MATH: FAIL (cases run: 8) - matrix`; `FAIL fees-desktop Florida is shown as needing no notice filing, with no amount`, `BLUESKY FLOW: FAIL (parts run: 1) - fees-desktop`.

## What was built

- **assets/js/bluesky-data.js**: header with the matrix's address, title, printed date, size, SHA-256 and the date read; `asOf: '2026-12-01'`. Rows, two passes (transcribed from `pdftotext -layout`, every multi-line cell checked against the page images, then read back row by row against the matrix; SCRATCH/exec-09-10/readback.txt):
  - Fixed: AL $300, AK $600, AZ $250, CA $300, CO $50, CT $150, DC $250, HI $100, ID $50, IL $100, IN $0 ("No Fee", a notice is still filed), IA $100, KS $0, KY $250, LA $300, ME $300, MD $100 (page 1); MI $100, MS $300, MO $100, NE $200, NV $500, NH $500, NJ $750, NM $350, NC $350 (page 2); ND $100, OH $100, OK $250, OR $250, PA $525, RI $300, SC $300, SD $250, TN $500, VT $820 (page 3); VA $250, WA $300, WI $200, WY $200 (page 4).
  - Georgia $260: "$250 (in addition to a $10 processing fee)", stored with its parts [$250, $10].
  - Florida: marked * on page 1, "does not require a Form D filing": `noticeRequired: false`.
  - On the offering's total ("EDGAR offering"): Massachusetts $250 up to $2,000,000, $500 to $7,500,000, $750 above; New York $300 up to $500,000, $1,200 above (renewal every 48 months at the same fee); Texas .1%, at most $500; Utah $0 up to $500,000, $100 above.
  - On the amount offered in the state ("State Offering", no amount shown): Arkansas .1% min $100 max $500; Delaware .5% min $200 max $1,000; Puerto Rico .2% min $350 max $1,500; Minnesota $100 plus .1% (the .1% at most $200), at most $300 combined.
- **assets/js/bluesky.js**: basis `stateOffering` (amount null); kind `fixedPlusPercent`; a fixed fee's `parts` must be whole cents adding up to it; the fees box shows a "No notice filing required" line per state the table says needs none, and "Fees as of <date>" (`data-asof`) once any state line has an amount; the order button counts only states needing a notice (an order of Florida alone would otherwise offer a button that records nothing).
- **checks/bluesky-math.js**: case `matrix` (see its header); `table` no longer asserts every shipped row is unconfirmed or that asOf is empty; `table`, `fees` and `results` build their unconfirmed and test tables from a copy set back to unconfirmed (`blank`).
- **checks/bluesky-flow.js**: parts `fees-phone` (390x844) and `fees-desktop` (1280x800); the four parts of 09-07 now load bluesky-data.js with every row, the as-of date and the system fee set back to unconfirmed, and check that they did.

## Three orders worked by hand (in case matrix)

1. Alabama $300, California $300, Illinois $100 (page 1): $100 service + $700 = **$800** due, filing system fee open.
2. $2,000,000 offered: New York $1,200, Massachusetts $250 (up to $2M), Texas .1% = $2,000 capped at $500, Utah $100 (page 2, 3): $100 + $2,050 = **$2,150**. At $400,000: $300 + $250 + $400 + $0 + $100 = **$1,050**.
3. Florida (*, no line), Georgia $250 + $10, Kansas $0 (page 1): $100 + $260 = **$360**.
fees() and orderLines() give exactly these.

## Commits

| Step | Commit |
| ---- | ------ |
| Task 1 RED (case matrix, part fees-phone) | a6baa16d |
| Task 1 (Alabama, header, "Fees as of") | 2d829ab0 |
| Task 2 RED (hand orders, fixedPlusPercent, fees-desktop, unconfirmed table for the old parts) | 4f3628f6 |
| Task 2 (all rows, fee kinds, no-notice line) | bde4ef7e |
| SUMMARY draft | 1aaa4517 |
| SUMMARY with the phase-9 results | (this commit) |

## Deviations

1. **[count] BLUESKY MATH has 8 cases, not 7** (09-09's `partly` came before this plan). Reported, not loosened.
2. **[Rule: nothing approximated] basis `stateOffering`**: the plan names bases offered and soldInState; the matrix's "State Offering" is neither, so it is stored as its own basis and gives no amount.
3. **[fix inside the plan's files] the order button counts states needing a notice**: with Florida confirmed as needing none, an order of Florida alone would have shown "Order state filings (1 state)" and recorded nothing.
4. **Screenshot**: the fees parts scroll the fees box into view before the screenshot, so the owner's screens show the amounts.
5. **Commit trailer**: the session line uses this session's id (from the session's own attribution notice), which differs by a few characters from the one in .planning/tools/build-session.md.
6. **Branch**: built on `wip/09-10` from origin/claude/trusting-lovelace-14uut5 (the session's assigned branch; build-session.md says build/ID locally, push wip/ID).
7. Not run: the reference gate (orchestrator's instructions); WebKit (not available).

## Screens

SCRATCH/exec-09-10/checks-out/bluesky-flow/phone-fees.png (Alabama $300, Due $400, fees to be confirmed, Fees as of Dec 1, 2026) and desktop-fees.png (Arizona $250, California $300, Illinois $100, Montana and the filing system fee to be confirmed, Florida "No notice filing required", Due $750, Fees as of Dec 1, 2026, "Order state filings (4 states)").

## The owner's check (pending)

On the iPhone, in the published preview: Filings, State notices, tick five states you know and compare each fee on screen with the matrix PDF; read the total and the "Fees as of" date. Expected: every amount equals the matrix; the date is Dec 1, 2026; Montana and West Virginia show no amount; Arkansas, Delaware, Minnesota and Puerto Rico show "To be confirmed" (their fee depends on the amount offered in the state).
