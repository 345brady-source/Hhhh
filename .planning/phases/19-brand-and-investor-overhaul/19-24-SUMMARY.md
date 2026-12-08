---
phase: 19-brand-and-investor-overhaul
plan: 24
subsystem: checks (the phase 19 gate)
status: built; self-test on stand-ins only; the full gate has not been run on a real tree (that is 19-25); owner check pending
requirements: [BR-27, BR-25, BR-01, BR-24, BR-30]
provides:
  - .planning/phases/19-brand-and-investor-overhaul/checks/gate19.sh ("GATE19 SELF-TEST: PASS (10)")
  - P6 lib.js VENDORS (+ Hallmark, fontsource, UI UX Pro Max) and new export TEMPLATE_NAMES
base commit: 413b4449c52d870876dd82d4c7ea7ce54a88b372 (origin/wip/19-integ, wave 1 merged); server tests at start: 686 pass, 0 fail (no test added, +0 as declared)
---

# 19-24 SUMMARY: the phase 19 gate

## Failures, things not run, and open points (first)

1. **SLOPLINT19 cannot pass here.** sloplint.mjs is not installed in this container. Following the orchestrator's ruling,
   when sloplint19.sh exits 2 with `SLOPLINT19: NOT RUN (sloplint.mjs missing)`, step 8 prints
   `GATE NOT RUN SLOPLINT19 (...)` and a gate with no other failure ends **`GATE_EXIT=2 (SLOPLINT19 not run)`** (exit 2).
   It never ends `GATE_EXIT=0` in that case. This is a deviation in form: the plan only names GATE_EXIT=0 and 1. The
   self-test checks it (the `notrun` case, not counted in the 10).
2. **What step 8 will lint on the real gate.** On this tree, the CSS files changed since PRE19 (bd6a7ed0) are the nine
   `assets/css/*19.css` files plus **`assets/fonts/bona-nova.css`**. That file sits outside assets/css and is not in
   sloplint-baseline.txt, so it has to come out 0/0/0. The plan says "every CSS file changed since the base", so it is
   included. If sloplint flags @font-face rules, the orchestrator decides.
3. **shots19.js marker changed** (deviation, one line). 19-01 gave it `// gate: browser` with
   `// last "SHOTS19: PASS (screens: N)"`, where N is the literal letter N, and the script refuses to run without
   `--screens` and `--out`. Step 6 would therefore always fail on it. Its first line is now `// gate: none`; nothing else
   changed. 19-25 runs shots19 itself, with all 27 screens. The plan allowed this line only "if 19-01 gave it none", so I'm
   recording it here for the orchestrator to accept or reject.
4. The full gate (steps 1 to 8 on a real tree) was not run, as the plan intends: its self-test uses stand-ins and 19-25
   runs the gate. On the real tree I only checked step 8's file list and the sloplint NOT RUN path.
5. SCREEN EDGES printed `NOTE the tree changed while part blanks-phone ran`: the lib.js commit landed while that part was
   running. Only its resume cache is affected; the part passed.

## Verify, verbatim

RED (Task 1, `red-1.txt`, gate19.sh with stub steps): every fault and the control show `GATE_EXIT=0 (stand-in)`, last line
```
GATE19 SELF-TEST: FAIL (10) - control lastline nomarker reffail count p12 phone p18 p19 statusmath sloplint notrun only
```
RED (Task 2, `red-2.txt`): `VENDOR LISTS: FAIL`

Task 1 `<automated>` block as written (exit 0):
```
SELF-TEST ok   a phase 19 check file with no marker
SELF-TEST ok   a reference that prints one GATE FAIL line
SELF-TEST ok   a tree whose test count differs from the base plus the markers
SELF-TEST ok   a phase 12 check (run without being named) whose last line differs from its marker
SELF-TEST ok   a PHONE LAYOUT desktop comparison whose last line is not PHONE LAYOUT: PASS (parts run: 4)
SELF-TEST ok   a phase 18 check whose last line differs from its marker
SELF-TEST ok   a phase 19 check that fails (prints its FAIL line, exit 1)
SELF-TEST ok   a STATUS MATH whose last line is not STATUS MATH: PASS
SELF-TEST ok   a stylesheet changed since the base that sloplint finds worse
SELF-TEST ok   sloplint.mjs missing: 'GATE NOT RUN SLOPLINT19' and 'GATE_EXIT=2 (SLOPLINT19 not run)', never a pass
SELF-TEST ok   --only-phase19 ends 'GATE_EXIT=0 (phase 19 checks only)' with step 6 alone, and 'GATE_EXIT=1' when one of its checks fails
GATE19 SELF-TEST: PASS (10)
VERIFY1 rc=0
```
(The control and the lastline lines are above the 12-line tail; both are `SELF-TEST ok`.) gate18.sh is unchanged since
the base, and every P19/checks/*.js file carries a marker.

Task 2 `<automated>` block as written (exit 0):
```
==> vn.txt <==
VENDOR LISTS: PASS
==> se.txt <==
NOTE the tree changed while part blanks-phone ran; its result is not kept for a rerun
SCREEN EDGES: PASS (parts run: 5)
==> ms.txt <==
PASS selftest the diy stand-in compared with --edition diy FAILs naming its screen
MANAGED SAME 19: PASS (parts run: 4)
```

## The gate's steps and the line each one needs to pass

`GATE_OUT=<dir> bash $P19/checks/gate19.sh [--self-test | --only-phase19]`, with GATE_OUT/base-commit.txt = PRE19.
1. Reference gate (gate18 step 1): its GATE ok/FAIL lines are passed through, without its own server count line.
2. `GATE ok   server tests N = base B + D declared`. D is the sum of `// gate: tests N` markers added since the base
   (19-25 expects + 36).
3. Phases 12 to 16, every marked check, `GATE ok   <NAME>` by the quoted last line (MOBILE SYNC: `MOBILE SYNC: PASS (cases run: 3)`).
4. `GATE ok   PHONE LAYOUT DESKTOP vs base` (PHONE_LAYOUT_18=1 and PHONE_LAYOUT_19=1; last line `PHONE LAYOUT: PASS (parts run: 4)`).
5. Phase 18 checks by their quoted last lines (P18_BASE = the base tree).
6. Phase 19 checks by their quoted last lines (P19_BASE_COMMIT = P18_BASE_COMMIT = the base commit). Today these are
   brand19, managed-same19 and roles19; lib19 and shots19 are `none`.
7. `GATE ok   STATUS MATH` (last line begins `STATUS MATH: PASS`), `GATE ok   OWN FONTS` (last line = own-fonts.js's
   quoted line, `OWN FONTS: PASS (parts run: 9)`).
8. `GATE ok   SLOPLINT19 (files: N)` (sloplint19.sh's last line exactly `SLOPLINT19: PASS (files: N)`), or
   `GATE NOT RUN SLOPLINT19 ...` → `GATE_EXIT=2 (SLOPLINT19 not run)`.
A full pass ends exactly `GATE_EXIT=0`. `--only-phase19` ends `GATE_EXIT=0 (phase 19 checks only)` or `GATE_EXIT=1`.

## lib.js (Task 2)
VENDORS gains `|Hallmark|fontsource|UI UX Pro Max` (case-insensitive, like the rest of it). The new export is
`TEMPLATE_NAMES = /\b(Prospectus|Private bank|Portfolio first)\b/`. 'Statement' is left out on purpose: investor pages
already use the word for account statements. These names appear today only in the stamp comments of stylesheets, never
in screen text. Nothing else in lib.js changed.

## Commits (wip/19-24)
- 57514d92 test(19-24): gate19.sh self-test with stub steps (RED)
- 9443ec8b feat(19-24): gate19.sh steps 1-8; GATE19 SELF-TEST: PASS (10); shots19.js marked gate: none
- 6a0e5ce7 feat(19-24): P6 lib.js VENDORS + TEMPLATE_NAMES
- (this SUMMARY)

No screens changed; no screenshots. Owner check pending.
