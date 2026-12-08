---
phase: 15-security
plan: 11
status: Tasks 1-2 built; Task 3 (the owner's iPhone check) waiting; full gate GATE_EXIT=1 (3 failures, none from this plan)
branch: wip/15-11, started from origin/wip/main-next 42989bce; main merged four times; final head 8ac17bc6 plus this summary
gate_base: 6a97216d (main at the last merge)
---

# 15-11 SUMMARY: the phase proven on the merged tree and handed to the owner

## Failures first

1. **Task 2's verify fails: the full phase gate ended GATE_EXIT=1.** This was gate15.sh with every phase, run on
   8ac17bc6 with base 6a97216d and GATE_SERVER_TESTS=676. It gave 140 "GATE ok" lines and 3 "GATE FAIL" lines. None of
   the three comes from this plan:
   - `GATE FAIL MEASURE`: the stale pins.json backup (`FAIL hashes: pins.json (pinned values, without the explained list)
     differs from its recorded hash`). Known, and not this plan's.
   - `GATE FAIL MESSAGES FLOW` (phase 14, part managed):
     - `FAIL managed staff: the console menu equals the base tree's byte for byte :: {"now":1079,"was":1124}`
     - `FAIL managed staff: the portal's Home page equals the base tree's byte for byte :: {"now":10465,"was":9674}`
     - `FAIL managed sponsor: the portal's Home page equals the base tree's byte for byte :: {"now":10465,"was":9674}`

     Control: a git archive of main 6a97216d, run with P14_BASE = 14-04's base 007ea0c2, gives exactly the same three
     lines and byte counts.
   - `GATE FAIL CSP PAGES`: `CSP PAGES: FAIL (parts run: 4) - console-webkit, portal-webkit`, because WebKit is not
     installed here (`Executable doesn't exist at /opt/pw-browsers/webkit-2359/pw_run.sh`). Those parts are NOT RUN; the
     Chromium parts pass. The owner's iPhone check covers Safari.
2. **Task 1's verify exits 1 on its last condition only**, "no product file changed in this plan". The orchestrator
   authorised four small product fixes in this plan (see Deviations): assets/js/portal.js, assets/js/diy.js,
   assets/css/diy.css and assets/css/portal.css, 9 insertions and 2 deletions in total. Every other condition holds:
   red-1.txt has its FAIL lines, the sweep passes 6/6, and the four reference lines are present.
3. **WebKit is not installed.** Every phone part ran in Chromium with the iPhone profile (one NOTE line per check). This
   covers the sweep's `sizes` part and the walk.
4. **Process: phase 14's base files were wrong for part of the runs.** In this run I first wrote main's commit into
   SCRATCH/exec-14-04 and exec-14-07/base-commit.txt; those checks need their own plans' bases. That gave a false NDA
   ESIGN failure, which was corrected to 007ea0c2 and dee9a266. With the right bases, NDA ESIGN passes in the final gate.
5. **The gate was run in pieces.** The first runs (on 42989bce and on d0b98449) were stopped because main moved under
   them. The run on 2773d09c reached the 2-hour background limit. The final run on 8ac17bc6 was stopped by a container
   restart and then resumed into the same folder; gate-lib keeps only the steps that passed under the same key.

## Verify lines (verbatim)

Task 1:
- RED (SCRATCH/exec-15-11/red-1.txt, `--standin`, 32 FAIL lines; every part reports the stand-in):
  `PHASE15 HONEST: FAIL (parts run: 6) - sentences, demo-line, no-request, white-label, word, sizes`
- First real run on 42989bce:
  `PHASE15 HONEST: FAIL (parts run: 6) - demo-line`. The investor sign-in page after two-step and the investor code
  screen showed no demo line. This plan fixed it at the orchestrator's order.
- Final run (the gate's own run on 8ac17bc6, copied to honest.txt): `PHASE15 HONEST: PASS (parts run: 6)`
- gate-reference.sh holds `SIGNIN FLOW (6)`, `ROLES FLOW (7)`, `INVESTOR SIGNIN (7)` and `PHASE15 HONEST (6)`, and its
  header lists them.
- Verify exit 1, only on the product-file diff (item 2 above).

Task 2:
- RED (red-2.txt, `--fail-at 4`):
  `SERVER RUN: FAILED at step 4 of 16 (the workspace saved with two test investors): stand-in failure forced by --fail-at`,
  then `exit 1`
- run.txt (final tree): `SERVER RUN: 16 of 16 steps passed`. The secret scan of the transcript is clean.
- gate.txt: `GATE ok   SIGNIN FLOW (6)`, `GATE ok   PHASE15 HONEST (6)`, last line `GATE_EXIT=1` (see Failures)
- The preview is built (SCRATCH/build/b15) and server/node_modules was moved out of the tree
  (SCRATCH/server-node_modules-15-11).
- Verify exit 1, only on `GATE_EXIT=0`.

Merged-tree lines the orchestrator asked for (final gate on 8ac17bc6):

    GATE ok   STATUS MATH (13)
    GATE ok   STATUS FLOW (26)
    GATE ok   SERVER MODE (16)
    GATE ok   TWO PERSONS
    GATE ok   AGREEMENT NAME
    GATE ok   REAL FIRM (9)
    GATE ok   PHONE LAYOUT (8)
    GATE ok   SCREEN EDGES (5)
    GATE ok   WALK3 FIXES (9)
    GATE ok   TITLES AND EDITOR (4)
    GATE ok   EMAILS HONEST (8)
    GATE ok   ACH FLOW (11)
    GATE ok   PACKAGE PANEL (7)
    GATE ok   BANK FLOW
    GATE ok   PORTAL MAIL
    GATE ok   NDA ESIGN
    GATE ok   SECURITY FLOW
    GATE ok   PAGES
    GATE ok   INVESTOR SIGNIN (7)
    GATE ok   ROLES FLOW (7)
    GATE ok   server tests 676 = base 676 + 0 declared

GATE_SERVER_TESTS: 676, measured with `npm --prefix server test` on the merged tree (# tests 676, # pass 676,
# fail 0). This plan adds 0 server tests.

The managed edition is unchanged (SCRATCH/exec-15-11/managed-same.txt):
- `managed sign-in page, 6 investors: markup the same at main 6a97216d and this tree: yes; the device demo line on it: no; it is the managed sign-in form on every one: yes`
- `the sign-up footer (.sd-foot) or the new Team hint on the managed pages: 0`
- `MANAGED SAME: PASS`
- index.html does not load security-facts.js, so the managed edition has no footer Security link for the portal.css
  rule to reach.

## What was built

- `checks/phase15-honest.js` (6 parts). One walk per size (390x844 touch, then 1280x800) in the sandboxed frame with
  every connection refused. It covers about 34 screens: the new portal's sign-up, set-up, codes, console, Sign-in and
  security, the close dialog, the Team page before and after an Accountant invite, sign-in and code; the five roles'
  Overview and Investors; and the investor side: sign-in, Forgot, sample Account, login step, Home, Account, set-up,
  codes, Security page, sign-in with two-step on, code, the co-investor's Documents, and the change log.
  - `white-label` also renders the investor email kinds of 15-14 in Node.
  - `word` scans the files_modified lists of the 15-NN plans. It blames each match line by line: a match on an older
    line is only a NOTE, and three such lines exist (server/README.md:179, help-guide.mjs:22, help.test.mjs:622).
- `.planning/checks/gate-reference.sh`: four step lines after phase 16's lines, and the header's list.
- `live/server-run.mjs`: 16 steps, run against server/index.mjs in-process with SERVE_PORTAL=1, a temporary store and
  the SMTP stand-in. The re-seal and backup tools run as child processes on the stopped server's store. The run removes
  its store, archive and restored copy when it ends.
- `15-WALKTHROUGH.md`: failures first, the gate's last 40 lines verbatim, the server run verbatim, the walk, and the open
  points.
- The preview build: SCRATCH/build/b15, page + 342 files (files.txt), from 8ac17bc6. The help data is current (guide
  191d792800b8).
- The walk: SCRATCH/build/b15-walk, 34 screenshots plus walk.txt, `WALK: 36 of 36 lines PASS`, no request, no page error.
  The walk script is SCRATCH/walk15.js; it is not committed and not in the plan's file list.

## Deviations (each authorised by the orchestrator, as named)

1. **The start point was origin/wip/main-next 42989bce, not claude/trusting-lovelace.** Main was merged four times
   during the run (e9e51530, 4043e6af, 708942a3, 6a97216d). The gate base is the last of these. O/base-commit.txt was
   rewritten each time; the first base is kept as base-commit-42989bce.txt.
2. **portal.js**: the preview's investor sign-in page (an investor with a sign-in on this device) and the si-code screen
   now carry 'Demo: sign-in and two-step codes are checked on this device only.' This is the self-serve edition only:
   the code sits after `if (!SELF()) return managedSignIn()`.
3. **diy.css**: the sign-up footer links (Security, Report a security problem) are 24 px tall. **portal.css**: the
   portal footer's ' · Security' link is 24 px tall. Both are 15-10 links that measured 16-19 px on a phone.
4. **The owner's sentence change, to check on the iPhone.** The preview Team hint changed:
   - Was: 'Simulated in this demo: a live portal emails them a link to set a password and turn on two-step sign-in.'
   - Now: 'A live portal emails them a link to set a password and turn on two-step sign-in (simulated in this demo).'

   This follows phase 13's C-18 marker. SECURITY FLOW's HINT_DEMO and PORTAL MAIL's TEAM_HINT_SIM were updated to the
   new text, a deliberate change that names C-18. phase15-honest.js's demo-line pattern also accepts the C-18 marker.
5. **build.py's reset-key pattern (`'fresh-\d+'`) no longer matches the page's key ('b14-0f8741a').** I bumped the key in
   the build copy only: diy-portal.html in b15 says 'b15-8ac17bc'. build.py was not changed. It also rewrote
   .planning/tools/preview/diy-portal.html; the build ran in a separate worktree, so that file is unchanged here.
6. Plan text: "a failure found is sent to a GSD debugger". By the build-session rules, no GSD agent was used. Each
   failure was reported to the orchestrator, which fixed it on main or authorised the fix here.

## Known failures from main, with their control lines (fixed on main during this run unless marked)

- STATUS MATH managed: 15-09's validate() text. Fixed on main at 7aacd600.
- STATUS FLOW lean: 'At least 10 characters' and the payment lede. Fixed at 093a72ef.
- The checks that waited for '#console' after sign-up: TWO PERSONS (harness.js:180), AGREEMENT NAME, REAL FIRM
  (real-firm.js:171), TITLES AND EDITOR (titles-and-editor.js:202), and SERVER MODE's count of 15 against 16 parts.
  Fixed at 6c399ea6.
- SCREEN EDGES bar-phone and WALK3 FIXES headings. Fixed at 3589934f.
- ACH FLOW team-phone, where Staff generates the payment file against 15-08, and PACKAGE PANEL, where Add card is
  Owner-only. Fixed on main.
- BANK FLOW published (the script order). Fixed at 6a97216d.
- Still failing on main: MEASURE (the stale pins.json backup) and MESSAGES FLOW managed (see Failures).

## Commits (wip/15-11)

- 4e88598a test: PHASE15 HONEST RED
- 90958a7d chore: reference gate lines
- ed4e582c feat: server-run.mjs
- c1fb64cd fix: demo line
- 2773d09c fix: sign-up links and Team hint
- 8ac17bc6 fix: portal footer link
- b3cfbff4 docs: walkthrough
- this summary
- the merges: e2a82249, d0b98449, 8e325ede, ff66ec7b

## Task 3: the owner's checkpoint (waiting)

The orchestrator publishes b15 with every path in files.txt and `capabilities: {sample: {}}`, then sends the owner the
walkthrough's failures section and steps 1-6 of the plan's Task 3:
1. Set up two-step on his iPhone.
2. Try the five roles.
3. Open the investor's sign-in and Account pages and turn two-step on.
4. Open the co-investor's Documents.
5. Read security.html, disclosure.html and the investors' Security page.
6. Give the security contact and the portal's domain (C-13), or keep 'To be confirmed'.

Also for him: the QR scan (15-19). security.html and disclosure.html are not in the b15 build (it copies assets only);
to read them on his phone, they must be published as well.

Nothing in phase 15 is ready until his check. Live email stays 'To be confirmed' until 13-10's owner checkpoint.
