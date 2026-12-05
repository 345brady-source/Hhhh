---
status: investigating
trigger: "SERVER MODE include-tax failed once in gate16 run 1 on the 13-09 tree (81155d1 or later), passed on every rerun. Find out: (a) timing flaw in the check, (b) product race from 13-09, (c) pre-existing on main."
created: 2026-12-05
updated: 2026-12-05
---

## Current Focus

hypothesis: the failing condition is one of `!!snap.offering`, `sj.indexOf('7318') < 0`, or `!/routing|"account"|tinLast4/.test(sj)`; the leading candidate is that '7318' (the investor's taxpayer-ID last four set by the part) appears by chance inside a random or time-derived string in the snapshot (an id, a hash, a timestamp), which would be a flaw in the check, not the product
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

## Resolution

root_cause:
fix:
verification:
files_changed: []
