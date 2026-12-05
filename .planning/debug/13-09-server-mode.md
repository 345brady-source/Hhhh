---
status: investigating
trigger: "SERVER MODE include-tax failed once in gate16 run 1 on the 13-09 tree (81155d1 or later), passed on every rerun. Find out: (a) timing flaw in the check, (b) product race from 13-09, (c) pre-existing on main."
created: 2026-12-05
updated: 2026-12-05
---

## Current Focus

hypothesis: CONFIRMED (a timing-free chance collision in the check). Original wording: the failing condition is one of `!!snap.offering`, `sj.indexOf('7318') < 0`, or `!/routing|"account"|tinLast4/.test(sj)`; the leading candidate is that '7318' (the investor's taxpayer-ID last four set by the part) appears by chance inside a random or time-derived string in the snapshot (an id, a hash, a timestamp), which would be a flaw in the check, not the product
test: dump the full snapshot of the include-tax part; list every random/time-derived value in it; count runs where '7318' appears
expecting: random hex/digit strings present in the snapshot; a chance hit rate consistent with one failure in a few dozen runs
next_action: add an env-gated snapshot dump to the include-tax part in the worktree (not committed) and run the part once

## Symptoms

expected: SERVER MODE: PASS (parts run: 15) on every gate run
actual: gate16 run 1 (HEAD 6655644 on wip/13-09): `FAIL include-tax include-tax: the snapshot carries the flag, the offering and the form's pre-fill, and no taxpayer ID, bank or other record detail`; passed on reruns, in batch 2, gate13 runs 2 and 3, gate16 run 2
errors: the failure detail printed only {invitation, investor} (both satisfy every visible condition, taken from the session log ev/p55.txt):
  invitation {"cents":0,"cls":"","note":"","senderName":"Kestrel Bay Investor Relations","existing":true,"includeTax":true,"expiresAt":"2026-12-28T00:22:54.347Z"}
  investor {"id":"KBC-1019",...,"taxType":"us-individual","existing":{"accredited":false,...,"accBasis":"Licensed professional (Series 7, 65 or 82)"},"taxPrefill":{"address":"73 Cottonwood Bend, Bozeman, MT 59715","country":"United States","citizen":"us","citizenship":"","consentAt":"2026-03-02T15:04:05Z"}}
  The offering and any other top-level snapshot keys were not printed.
reproduction: intermittent; `node server-mode.js --only include-tax`
started: seen once, on the 13-09 tree

## Eliminated

## Evidence

- timestamp: 2026-12-05
  checked: the failing line in the gate16 run 1 log and the check source (server-mode.js line 1705)
  found: every condition on snap.invitation and snap.investor holds in the printed detail. The remaining conditions are `!!snap.offering`, no '7318' anywhere in JSON.stringify(snap), and no /routing|"account"|tinLast4/ anywhere in it; these cover parts of the snapshot the detail did not print.
  implication: the failing condition is in the unprinted part of the snapshot (offering or other top-level keys)

- timestamp: 2026-12-05
  checked: the part harness (lib.js runParts)
  found: a part that passed under the same tree key is not run again: the rerun prints "KEPT <part>" and the stored lines. A failed part always reruns, so the reruns after the gate16 failure were real runs. For repeated runs here every run needs GATE_FRESH=1. The failed-part copy (<OUT>.failed-parts/...) of the gate16 failure no longer exists anywhere on disk (find over / found none), so the unprinted snapshot of that run is lost.
  implication: repeat counts must use GATE_FRESH=1, or they count one run many times

- timestamp: 2026-12-05
  checked: the full snapshot the device receives (GET /v1/invite), dumped from the include-tax part (env-gated debug line, not to be committed), 2 fresh runs on the 13-09 tree
  found: top-level keys id, status, stepKey, stepLabel, stepIndex, stepCount, sentAt, openedAt, completedAt, expiresAt, workspace, serverUrl, firm, investor, offering, invitation, verification, esign. Values that change between runs: id (ivt_ + 12 base62 chars), the ISO times, serverUrl (http://127.0.0.1:<port>), esign.template.sha256 (64 hex digits) and 6 base64 characters of esign.pdf (40876 chars). The PDF differs between runs only in its /CreationDate and /ModDate (putting run 0's date into run 1's bytes gives run 0's SHA-256 exactly).
  implication: random digit strings that can hold '7318' by chance: the template's SHA-256 (about 61/65536 = 0.09% per run), the port (37318, 47318 or 57318: about 1 in 10,000), the base64 near the date (negligible)

- timestamp: 2026-12-05
  checked: the failing run's agreement PDF, rebuilt: the failing run's invitation expired 2026-12-28T00:22:54.347Z, so it was sent 2026-11-28T00:22:54Z. Run 0's PDF bytes with the date set to every second from 00:15:00 to 00:22:55 on 2026-11-28, SHA-256 and base64 searched for '7318'
  found: no second in that window gives '7318' in the SHA-256 or in the base64
  implication: if the failing run's PDF matched this tree's (same sample offering, same Chromium), the template hash did not cause the failure. Caveat: the gate16 run was in an earlier container; if its Chromium rendered different bytes, this test does not apply.

- timestamp: 2026-12-05
  checked: phase 4 lib.js agreementPdf (used by setupPortal)
  found: the agreement PDF is made once per process (`if (pdfB64) return pdfB64`). In a full SERVER MODE run (the gate runs all 15 parts in one process, include-tax last), the PDF, its CreationDate and so esign.template.sha256 come from the first part's setup, minutes before include-tax sends its invitation. The 8-minute window above is therefore too short.
  implication: widen the window to cover a whole SERVER MODE run under gate load

- timestamp: 2026-12-05
  checked: same rebuild, every second from 2026-11-27T21:00:00Z to 2026-11-28T00:22:55Z (12,176 seconds)
  found: 8 seconds give a template SHA-256 holding '7318' (0.066%, the expected 61/65536). The nearest is 2026-11-28T00:13:10Z, 9 min 44 s before the failing part sent its invitation: sha256 9f5f3f4ab057c6e0ed74173d83e6ea2cf4426689f73183cef385f489b3d5c3b9 ("...89f7318 3cef..."). The next earlier ones are 23:44:22 (38 min before) and 23:25:33.
  implication: if SERVER MODE's first part set up its portal at 00:13:10 in gate16 run 1 (a 15-part run taking ~9.7 min under gate load), the template hash held '7318' and the check's `sj.indexOf('7318') < 0` failed by chance. Test: time a full SERVER MODE run here, first-part PDF date to include-tax send.

- timestamp: 2026-12-05
  checked: one full SERVER MODE run here, GATE_FRESH=1, no other load (P6_OUT=scratchpad/dbg-out/full1), snapshot dumped
  found: `SERVER MODE: PASS (parts run: 15)`, 18:08:26 to 18:12:45 UTC. The agreement PDF's CreationDate is D:20261205180827 (made by the first part); include-tax sent its invitation at 18:12:35.152Z: 4 min 08 s after the PDF was made.
  implication: in gate16 run 1 the gap would have had to be 9 min 44 s (2.4 times this unloaded run) for the 00:13:10 hash to be the one. Plausible on a loaded four-core machine (heavy.sh runs up to three browser checks at once), not proven: the failing run's snapshot is lost.

- timestamp: 2026-12-05
  checked: RED, injected precondition. Preload scratchpad/dbg-tools/inject-pdf.js (`node -r`) replaces only the phase 4 agreementPdf with this tree's own Chromium agreement PDF dated D:20261128001310 (SHA-256 9f5f3f4a...89f73183cef3...). Nothing else changes; the product code and the check are untouched. Runner scratchpad/dbg-tools/red.sh, GATE_FRESH=1, `--only include-tax`.
  found: |
    red-1309-inj (wip/13-09, unfixed check): PASS 0 / FAIL 5 of 5
    red-main-inj (origin/claude/trusting-lovelace-14uut5 a3db3d58, unfixed check): PASS 0 / FAIL 5 of 5
    Every run: 25 PASS lines and exactly 1 FAIL line, the same line as gate16 run 1:
    FAIL include-tax include-tax: the snapshot carries the flag, the offering and the form's pre-fill, and no taxpayer ID, bank or other record detail :: {"invitation":{"cents":0,"cls":"","note":"","senderName":"Kestrel Bay Investor Relations","existing":true,"includeTax":true,"expiresAt":"2027-01-04T18:13:23.163Z"},"investor":{"id":"KBC-1019",...,"taxPrefill":{"address":"73 Cottonwood Bend, Bozeman, MT 59715","country":"United States","citizen":"us","citizenship":"","consentAt":"2026-03-02T15:04:05Z"}}}
    The W-9 signing, the subscription, the import and every other assertion pass: the product works; only the text search trips.
  implication: the failure signature is reproduced exactly by a '7318' inside the agreement's SHA-256, on both trees. The flaw is in the check (a), and it is pre-existing on main (c). 13-09 neither adds nor changes it (13-09's only change to this check is the postal-address setup line).

- timestamp: 2026-12-05
  checked: the fix in server-mode.js (recordSearchText, foundAround; used by include-tax and tax-request, the two parts that search a snapshot for four digits), tested offline by scratchpad/dbg-tools/helper-test.js (the helper is extracted from the check file itself)
  found: `helper test: 13 ok, 0 bad`. The gate16 case (agreement hash holding 7318) is no longer a hit; port 37318 and an id holding 7318 are hidden only when they are this server's address and this invitation's id; a sha256 field holding 7318 that is not the hash of its file is still a hit; tinLast4, 7318 in any text, bank account and routing, "account" anywhere are still hits; files' base64 is still searched as before.
  implication: the fix removes only the three run-random values, each after proving what it is; nothing the assertion is for is weakened

- timestamp: 2026-12-05
  checked: GREEN, the same injected precondition (agreement PDF dated D:20261128001310, hash ...89f73183cef...), fixed check, GATE_FRESH=1, `--only include-tax`
  found: |
    green-1309-inj (wip/13-09 + fix): PASS 5 / FAIL 0 of 5, every run 26 PASS lines, 0 FAIL lines
    green-main-inj (main a3db3d58 + the same patch, applied cleanly with git apply): PASS 5 / FAIL 0 of 5, every run 26 PASS lines, 0 FAIL lines
    (RED for comparison: unfixed 0/5 PASS on both trees.)
  implication: the fix removes the failure on the exact precondition, on both trees

## Resolution

root_cause:
fix:
verification:
files_changed: []
