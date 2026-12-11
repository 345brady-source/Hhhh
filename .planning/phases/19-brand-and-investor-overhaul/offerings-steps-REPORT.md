# OFFERINGS PAGE steps: defect investigation (base origin/wip/19-integ-w10 289d985)

## Verdict: the check's base is stale, not the product. The check is NOT edited (orchestrator decides).

## FAIL lines (reproduced: tree 289d985, GATE_FRESH=1, P18_BASE = git archive of PRE19 bd6a7ed0, as gate19 step 5 sets it)
```
FAIL steps every line of the start tree's review (fields, quotes, chips) is in the panel in the same order (173 base, 134 here) :: {"at":0,"base":"\"Offerings\"","plan":"\"Review the setup\""}
FAIL steps every field and button of the start tree's review is in the panel in the same order (125 base, 120 here) :: {"at":0,"base":"{\"tag\":\"a\",\"href\":\"#console-intake\",\"name\":\"Set up from documents\"}","plan":"{\"tag\":\"button\",\"type\":\"button\",\"action\":\"<id>\",\"name\":\"Start over\"}"}
FAIL steps its headings are the start tree's one level down (C5: 11 headings) :: {"base":[{"level":2,"text":"Offerings"},{"level":3,"text":"Review the setup"},...],"plan":[{"level":2,"text":"Review the setup"},{"level":3,"text":"Notes"},...]}
OFFERINGS PAGE: FAIL (parts run: 1) - steps
```
All other steps lines PASS (reading, review, done steps, focus/scroll, ikState, agreement line on both routes, phone, no
script error, no outside request).

## Same tree with the check's own base (no P18_BASE/P18_BASE_COMMIT: parent of the commit that added it, 82d6fe1)
`OFFERINGS PAGE: PASS (parts run: 5)` (full check, unshallowed clone).

## Bisect (git bisect run, steps part only)
Product held at 289d985 and the check held at HEAD's file (only its require path pointed at HEAD's lib18). The bisected
commit is the base tree given as P18_BASE. good 82d6fe1 (the check's own start tree), bad bd6a7ed0 (PRE19).
Last good 58f89b7c (test(18-08): add failing OFFERINGS PAGE admin parts). First bad: **4c60ef86 wip(18-08): save**
(console.js +135/-43, console.css): 18-08's own change that put the intake review inside the Offerings page.
Trail: 85204dc8 F, 12d147be F, 2cc5d9c5 P, 9f854b1e P, 9ea30c14 F, 1208933b F, a897f3ff F, 4c60ef86 F, 58f89b7c P.

## Proof the product is not wrong
- (a) PRE19 bd6a7ed0's own tree, checked against itself as base: the identical three FAIL lines. A tree fails against
  itself, so no phase-19 commit introduced this.
- (b) A scratch copy reading the base review from `.ik-panel` instead of `#main` (only that line changed; the real check
  untouched): lines 134 base / 134 here PASS, fields and buttons 120 / 120 PASS. The only line left failing is the C5
  heading line, because a post-18-08 base already has h2 Review / h3 sections and the check shifts them one level more.
  The review a sponsor admin sees at HEAD equals PRE19's word for word, field for field.

## Cause
offerings-page.js baseReview records the base at `root: '#main'` (line 312) and C5 maps base h1->h2, h2->h3 (line ~421).
Both assume a base from before 18-08, where the review was its own page. 18-08 merged it into the Offerings page on
purpose: 18-08-PLAN.md line 71 "Offerings and Offering intake on one page (D-05, 18-UI-SPEC §6.4, C4, C5): same
functions, one place, both routes kept" and line 48 "UI-06 (C5): the intake panel's heading is the current step's
heading ... at h2". Its steps line (134) says "every field, quote, chip and button of the base tree's review": base =
18-08's start tree. gate19.sh line 23 then gives every phase-18 check "P18_BASE = the base tree" (PRE19, post-18-08),
and 19-29/19-31/19-43 ran it with their own start trees: all post-18-08, so all fail the same way.

## Second finding (check infrastructure, phase 6 lib.js lines 606-612)
The KEPT key (tree, HEAD, check hash, command line) leaves out P18_BASE / P18_BASE_COMMIT. A part that passed against one
base is replayed as KEPT for a different base. My own runs with P18_BASE_COMMIT=1c82681b and =bd6a7ed0 printed PASS only
because of this ("KEPT steps (from 12:58:36)"); with GATE_FRESH=1 they fail. Not edited.

## Options for the orchestrator (none applied)
1. Run OFFERINGS PAGE with P18_BASE_COMMIT=82d6fe1 in gate19 step 5 (its own start tree): PASS 5/5 today.
2. Or re-base the check: base recorded at `.ik-panel` and C5 compared level for level when the base already has the
   merged page.
3. Add P18_BASE/P18_BASE_COMMIT (and the other P1x_BASE) to the KEPT key.

## Orchestrator decision (2026-12-08) and what was built
(1) applied: gate19.sh step 5 runs the checks in OWNBASE18 (offerings-page only) with P18_BASE and P18_BASE_COMMIT unset,
so the check takes its own base (82d6fe1); every other check runs as before. offerings-page.js not edited. (2) not
done (orchestrator: no). (3) done by the orchestrator (d8d573a8).

RED (self-test stand-in and fault added first, gate unchanged): `GATE19 SELF-TEST: FAIL (11) - control notrun`
(`GATE FAIL OFFERINGS STAND IN ... OFFERINGS STAND IN: FAIL (parts run: 1) - own base`).
After: `GATE19 SELF-TEST: PASS (11)`. The new stand-in offerings-page.js passes only with neither variable set, while
stand-in18.js beside it still needs P18_BASE = the base tree (control asserts both lines). The new counted fault
`ownbase` (GATE19_OWNBASE18 emptied) ends GATE FAIL OFFERINGS STAND IN and GATE_EXIT=1.

OFFERINGS PAGE the gate's way (check_env own, heavy.sh, GATE_FRESH=1, base tree PRE19 bd6a7ed0 as the other P1x_BASE):
`NOTE start tree: commit 82d6fe1...` then `OFFERINGS PAGE: PASS (parts run: 5)`.
Negative (scratch worktree, console.js `ikField('Hard cap', 'structure.hardCap'...)` line removed, same command):
```
FAIL steps every line of the start tree's review (fields, quotes, chips) is in the panel in the same order (134 base, 133 here) :: {"at":16,"base":"\"Hard cap Not found\"","plan":"\"Final close Not found\""}
FAIL steps every field and button of the start tree's review is in the panel in the same order (120 base, 119 here) :: {"at":9,"base":"{...\"bind\":\"ik:structure.hardCap\"...}","plan":"{...\"bind\":\"ik:structure.finalClose\"...}"}
OFFERINGS PAGE: FAIL (parts run: 5) - steps
```
