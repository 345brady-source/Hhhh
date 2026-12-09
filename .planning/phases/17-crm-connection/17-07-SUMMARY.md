---
phase: 17-crm-connection
plan: 07
subsystem: the owner's checkpoint for the CRM connection: the walk on the stand-in, the transcript, the full gate
status: Tasks 1-2 built; Task 3 (the owner's iPhone check and live HubSpot run) NOT done. Nothing of phase 17 is ready.
requires: [17-01, 17-02, 17-03, 17-04, 17-05, 17-06]
key-files:
  created:
    - .planning/phases/17-crm-connection/checks/walk17.js
    - .planning/phases/17-crm-connection/checks/transcript17.js
    - .planning/phases/17-crm-connection/17-WALKTHROUGH.md
  modified:
    - .planning/checks/gate-reference.sh
metrics:
  server_tests: "756 pass, 0 fail (+0 by this plan); gate base 3bad814f = 718, declared 38"
---

# 17-07 Summary: the CRM path walked, the transcript, the full gate

Built directly (no GSD executor) on branch `wip/17-07`. Start tree: origin/wip/17-on-w12 at ffd9e9f8. Then, on the
orchestrator's orders, these were merged: 80da480e (fix-gate19a ab307b4a), 535e75f8 (fix-gate19a rounds 3-4),
c3cf55df (the second Staff save fix) and 548e58e2 (workspace.test.mjs declares 11 tests). Final tree: c8effaa2 + this
summary. Only the CRM stand-in and the SMTP stand-in were used, with never-issued values and example addresses. No key
was used and no paid API was called. Nothing here is ready, working or done: the owner's Task 3 has not happened.

## Failures and things that went wrong (first)

1. **The final verify gate ended GATE_EXIT=1** (lines below). Its three remaining failures are known, predate phase 17,
   and carry rulings: TWO PERSONS and MEASURE / owner's folder are reader-side and held by the owner (identical on any
   tree; TWO PERSONS was also run on ffd9e9f8 with the same line); CSP PAGES console-webkit, portal-webkit is WebKit not
   installed (standing NOT RUN ruling). The six phase 17 lines were added to gate-reference.sh on the orchestrator's
   ruling, with a comment naming these three.
2. **WALK17 found a real bug: Staff's console save of a new invited investor was refused.** It failed 3 lines on ffd9e9f8
   and d7ddc589 with 403 `{"error":"Only an Admin or the Owner can change this.","code":"section"}`. The investor was
   emailed, but the firm had no record of them and the CRM got no deal. The cause, measured: the console sent
   `esignTemplates: []`, and `team`, absent from the stored workspace. The Staff fix session fixed it (c3cf55df). On the
   tree with that fix: WALK17 PASS (4), and CRM LEADS roles prints "NOTE roles: Staff's console save of the new investor
   reached the server". Before the fix it printed "did not reach".
3. **The server count step failed** (`756 = base 755 + 0 declared`) because both Staff fixes left workspace.test.mjs at
   `// gate: tests 9`. 548e58e2 fixed the marker. On the orchestrator's ruling the gate base moved to 3bad814f (the tree
   before fix-staff-invite, whose markers are honest): base-commit.txt = 3bad814f6edfe659a848ca2ca6753295813ac86b and
   base-tests.txt = 718 (measured there: # tests 718, # pass 718, # fail 0). Then: `GATE ok   server tests 756 = base 718 +
   38 declared`. The first base measured was 755 on ffd9e9f8.
4. **Gate ordering defect (gate17.sh, not changed here):** gate17 runs the reference gate (line 163) before it extracts
   GATE_OUT/gate/base-tree (line 209), and deletes that tree at the end of every run. So the reference gate's P14_BASE
   steps fail on any run that finds no leftover tree: `MESSAGES FLOW: FAIL (parts run: 7) - managed` and `HONEST 14: FAIL
   (parts run: 6) - nodelete, managed` (`ENOENT .../gate/base-tree/assets/js/console.js`). Run directly with P14_BASE set
   to 3bad814f, both pass (MESSAGES FLOW: PASS (parts run: 7), HONEST 14: PASS (parts run: 6)). Before each gate run I
   extracted the base tree the way gate_base_tree does (the same stamp). Then both pass inside the gate. The fix belongs to
   the owner of gate17.sh.
5. **My own mistakes:** ROLES FLOW failed once on a base commit I mistyped into this session's
   exec-15-08/base-commit.txt (41 characters). Written from git, it passed. The walk's first planted-field save silently
   failed because the server refuses full taxpayer numbers in a workspace (SE-11). The walk now plants only what the
   server stores (21 of the 30 values) and checks that the save landed. The 9 full taxpayer numbers can never be stored,
   so they cannot be sent.
6. Container restart: one gate run was lost and was started again.
7. Observations, not failed checks: the investor's stop link does not start a CRM run (the opt-out reached the CRM after
   "Sync now", else it waits for the next save or the hourly run). Approve needs a second press for a not-fully-verified
   investor (the console's own rule). A newly signed-up firm's emails show investors@newclient.com as Investor Relations.
   The preview build rewrites .planning/tools/preview/diy-portal.html (+41 lines of phase 19 assets); it was restored, not
   committed.

## Verify lines

Task 1:
```
base-commit.txt: 3bad814f6edfe659a848ca2ca6753295813ac86b (first ffd9e9f8, moved by ruling); base-tests.txt: 718
build.py b17: 594 files; files.txt lists assets/js/crm-map.js
transcript17.js line 1: // gate: none
19 requests, 2 contact creates, 1 deal upserts
TRANSCRIPT17: no planted value sent
WALK17: PASS (parts run: 4)          (113 PASS, 0 FAIL, on 1b138ca8; first runs: FAIL 3 lines, finding 2)
CRM LEADS: PASS (parts run: 6)
```
Task 2 (the final verify run on c8effaa2):
```
GATE FAIL TWO PERSONS                  (known, held: reader-side; identical on any tree)
GATE FAIL MEASURE                      (known, held: reader-data pins.json vs its hashes.json)
GATE FAIL CSP PAGES                    (console-webkit, portal-webkit: WebKit NOT RUN)
GATE ok   MESSAGES FLOW (7)
GATE ok   HONEST 14 (6)
GATE ok   ROLES FLOW (7)
GATE ok   PHASE15 HONEST (6)
GATE ok   CRM ADAPTER (3)              (the new reference-gate lines)
GATE ok   CRM MAP (6)
GATE ok   CRM CONSOLE (8)
GATE ok   CRM LEADS (6)
GATE ok   CRM EXPORT (4)
GATE ok   WALK17 (4)
GATE ok   server tests 756 = base 718 + 38 declared
GATE ok   CRM ADAPTER                  (gate17 step 4)
GATE ok   CRM CONSOLE
GATE ok   CRM EXPORT
GATE ok   CRM LEADS
GATE ok   CRM MAP
GATE ok   WALK17
GATE_EXIT=1                            (86 GATE ok, 3 GATE FAIL)
bash -n .planning/checks/gate-reference.sh: ok; phase 17 lines in it: 6
```
In this run the owner's folder line passed. In earlier runs it failed together with MEASURE.

## Commits (wip/17-07)

| Commit | What |
|---|---|
| cc753883, 46a83a31, 2e218197 | wip saves of walk17.js and transcript17.js |
| 10fc7e93 | WALK17 (4 parts), transcript17, the walkthrough |
| d7ddc589, 6f818d91, 1b138ca8, 13f07270 | merges of 80da480e, 535e75f8, c3cf55df, 548e58e2 |
| 357b0d88, d7cd1f55, b6dae187 | the walkthrough on each tree, the gate result |
| c8effaa2 | the six phase 17 checks in gate-reference.sh |
| (this) | summary |

Screenshots: branch wip/17-07-shots f4164adf, .planning/phases/17-crm-connection/shots-17-07/ (56 JPEG; fixture data).
The owner's transcript: the scratch folder's owner-17/transcript.txt (reproducible with `node .../transcript17.js`).

## Task 3 (the owner's): not done

The owner's steps are in 17-WALKTHROUGH.md, "Task 3": A. the iPhone preview (items 1-3, the Phone column and PD-9
questions). B. the live run on a free HubSpot account with his own key, pasted only into his own server's portal (items
4-13). His answer is to be quoted here. Until he reports every item passed, the panel says "Live connection: To be
confirmed" and nothing in phase 17 is called ready.
