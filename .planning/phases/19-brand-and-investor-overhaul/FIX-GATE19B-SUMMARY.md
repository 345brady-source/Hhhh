# wip/fix-gate19b: gate failures that predate phase 19's layouts

Branch from origin/wip/19-integ-w12 (454ba2d5). Fix commit b24a553d. Env as PARKED-BRIEF.md (P18/P19_BASE_COMMIT=bd6a7ed0,
P1x_BASE = the bd6a7ed0 tree, GATE_FRESH=1, heavy.sh). The reader (TWO PERSONS, MEASURE) was not touched.

## Failures / notes first
- None left among the fixed checks. Setup gap: this container had no SCRATCH vendor files (pdf.js etc.); provisioned per
  .planning/tools/build-session.md (reader data not fetched).
- Item 4 was proven by running the three checks with the reference step's exact environment, not by a full gate19 run
  (that would also run the on-hold reader steps).

## Items: RED -> cause -> GREEN
1. PHASE15 HONEST. RED: `FAIL (parts run: 6) - sentences, demo-line, no-request, white-label, sizes`, walk error
   `Cannot read properties of null (reading 'click')` after the "investors' Security page" screen, i.e.
   `document.querySelector('.pt-signout').click()` (phase15-honest.js:314). Cause: CHECK (stale selector). 19-09
   (9b28ffdd) made frame.js draw the self-serve frame, whose top-row Sign out is `<a class="ip-out" href="#sign-in">`;
   .pt-signout is only the managed frame's. investor-signin.js was already updated in 19-09; this check was not.
   Fix: `.pt-signout, .ip-out`. GREEN: `PHASE15 HONEST: PASS (parts run: 6)`.
2. NDA ESIGN. RED: `FAIL (parts run: 5) - managed`, only `{"added":[],"gone":[]}`. Cause: CHECK. The line asserted the
   base lacks exactly 14-07's three names; true only against 14-07's base dee9a266. Gates pass the PRE19 tree, which
   already exports them. Product correct (names present, none gone). Fix: names now = base names + exactly the three.
   GREEN: `NDA ESIGN: PASS (parts run: 5)`; against dee9a266: `NDA ESIGN: PASS (parts run: 1)` (--only managed).
3. ACH LEAK. RED: `found: .planning/phases/13-email-overhaul/checks/notices-mail.js:308 ending 0021`. Cause: CHECK file
   held 021000021. Fix: never-issued 190000017 (lib16 NEVER.rdfi[0]) at lines 14 and 308; screen() refuses any 9+ digit
   run, so screen-refused proves the same. GREEN: `NOTICES MAIL: PASS (parts run: 9)`, `ACH LEAK: PASS (cases run: 8)`.
4. Gate setup. Cause: GATE SCRIPT. gate19 ran reference() before base_tree(), so the reference's
   `P14_BASE=$O/base-tree` did not exist yet (bd6a7ed0 does hold assets/js/console.js; the folder was missing), and
   ROLES FLOW had no P15_BASE (fallback SCRATCH/exec-15-08/base-commit.txt absent). Fix in gate19.sh reference():
   base_tree first, then `P15_BASE=$G/base-tree`. Assertions unchanged.
   RED (reference env): `HONEST 14: FAIL (parts run: 6) - nodelete, managed` (ENOENT .../base-tree/assets/js/console.js),
   `MESSAGES FLOW: FAIL (parts run: 7) - managed`, `ROLES FLOW: FAIL (parts run: 7) - managed-same` (no base tree).
   GREEN (base tree, P15_BASE): `HONEST 14: PASS (parts run: 6)`, `MESSAGES FLOW: PASS (parts run: 7)`,
   `ROLES FLOW: PASS (parts run: 7)`. `GATE19 SELF-TEST: PASS (11)`.

Server tests: `# tests 718 / # pass 718 / # fail 0`.
