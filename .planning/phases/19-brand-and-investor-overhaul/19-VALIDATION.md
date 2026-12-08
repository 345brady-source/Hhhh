---
phase: 19
slug: brand-and-investor-overhaul
status: draft
nyquist_compliant: true
wave_0_complete: false
created: 2026-12-08
---

# Phase 19 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution. Built from 19-RESEARCH.md "## Validation Architecture"
> and the 24 plans' `<verify><automated>` blocks (19-06 dropped by the orchestrator). No runtime below is measured; none is claimed.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Node's test runner (server, `server/test/*.test.mjs`, first line `// gate: tests N`); browser checks with Playwright Chromium (`.planning/phases/*/checks/*.js`, markers `// gate: browser|node|none` and `// last "..."`, last line `NAME: PASS (parts run: N)`); gate19.sh (19-24) |
| **Config file** | `server/package.json` (`node --test`); `.planning/phases/19-brand-and-investor-overhaul/checks/gate19.sh`; `.planning/checks/gate-lib.sh` |
| **Quick run command** | `cd server && node --test test/<file>.test.mjs`; `NODE_PATH=$(npm root -g) P6_OUT=$O/checks-out P6_SHOTS=$O/shots bash $S/exec-011/heavy.sh node <check>.js --only <part>` |
| **Full suite command** | `cd server && node --test` (count = base + 36 declared: pictures 10, pages-schema 13, emails-header 6, invitations-brand 6, word 1) and `bash .planning/phases/19-brand-and-investor-overhaul/checks/gate19.sh` against PRE19 (read from .planning/AUTOPILOT.md) |
| **Estimated runtime** | not measured (no figure is given until a run has measured it) |

---

## Sampling Rate

- **After every task commit:** the task's own `<automated>` command (its check with `--only` the parts it turns green, or its server test file).
- **After every plan:** the plan's last task runs the full check, MANAGED SAME 19, SLOPLINT19 on the CSS it touched (no worse than sloplint-baseline.txt; new files clean), SHOTS19 at 390x844 and 1280x800, and every existing check it re-bases.
- **After every wave merge:** the whole server suite (base + the tests declared so far) and SAME SCREENS on the merged tree.
- **Before `/gsd:verify-work`:** gate19.sh green on the merged tree (19-25 Task 2), WALK19 8/8, then the owner's iPhone check (19-25 Task 3).
- **Max feedback latency:** not measured.

---

## Per-Task Verification Map

The command column gives the exact last lines each task's `<automated>` block requires (`grep -qx`); the full command is in the plan.

| Task ID | Plan | Wave | Requirement | Threat Ref | Task | Test Type | Required result lines | File Exists | Status |
|---------|------|------|-------------|------------|------|-----------|-----------------------|-------------|--------|
| 19-01-01 | 01 | 1 | BR-01,BR-24,BR-25,BR-27 | T-19-01/T-19-02/T-19-SC | Task 1: lib19.js and sloplint19.sh, each seen to fail on a stand-in | node | `SLOPLINT19 SELF-TEST: PASS; SLOPLINT19: PASS (files: 1); LIB19 SELF-TEST: PASS (cases run: 3)` | W0: written RED in this task | ⬜ pending |
| 19-01-02 | 01 | 1 | BR-01,BR-24,BR-25,BR-27 | T-19-01/T-19-02/T-19-SC | Task 2: MANAGED SAME 19 and SHOTS19 | browser | `MANAGED SAME 19: PASS (parts run: 4); EDITION SAME 19 (diy): PASS (parts run: 2); SHOTS19: PASS (screens: 3)` | yes (after Task 1) | ⬜ pending |
| 19-02-01 | 02 | 1 | BR-02,BR-11,BR-17,BR-24,BR-27 | T-19-03/T-19-04/T-19-SC | Task 1: the P19 rules in screens18.js with their self-test stand-ins (RED first) | browser | `SAME SCREENS: PASS (parts run: 1)` | W0: written RED in this task | ⬜ pending |
| 19-02-02 | 02 | 1 | BR-02,BR-11,BR-17,BR-24,BR-27 | T-19-03/T-19-04/T-19-SC | Task 2: PHONE_LAYOUT_19 and the full SAME SCREENS run on this tree | browser | `^PHONE LAYOUT: PASS; SAME SCREENS: PASS (parts run: 11)` | yes (after Task 1) | ⬜ pending |
| 19-03-01 | 03 | 1 | BR-03,BR-04,BR-05,BR-06,BR-16,BR-29,BR-01 | T-19-05/T-19-06/T-19-SC | Task 1: brand19.js (RED), then DIRECTIONS, lookOf, the Q15 fill and the band tokens | browser | `BRAND19: PASS (cases run: 4)` | W0: written RED in this task | ⬜ pending |
| 19-03-02 | 03 | 1 | BR-03,BR-04,BR-05,BR-06,BR-16,BR-29,BR-01 | T-19-05/T-19-06/T-19-SC | Task 2: logo and colour helpers, the Bona Nova pair, self-serve defaults, mobile sync | browser | `BRAND19: PASS (cases run: 9); MOBILE SYNC: PASS (cases run: 3); ^OWN FONTS: PASS` | yes (after Task 1) | ⬜ pending |
| 19-03-03 | 03 | 1 | BR-03,BR-04,BR-05,BR-06,BR-16,BR-29,BR-01 | T-19-05/T-19-06/T-19-SC | Task 3: BRAND MARKS report case by name, the managed edition proven unchanged | browser | `BRAND MARKS: PASS (cases run: 10); MANAGED SAME 19: PASS (parts run: 4)` | yes (after Task 1) | ⬜ pending |
| 19-04-01 | 04 | 1 | BR-07,BR-09,BR-19,BR-25,BR-28 | T-19-07/T-19-08/T-19-09 | Task 1: pictures.test.mjs (RED), then upload rules and the picture read line | server | `^# fail [1-9]; # pass 10; # fail 0` | W0: written RED in this task | ⬜ pending |
| 19-04-02 | 04 | 1 | BR-07,BR-09,BR-19,BR-25,BR-28 | T-19-07/T-19-08/T-19-09 | Task 2: the whole server suite and the existing served checks | browser | `# fail 0; # pass $((B+10))` | yes (after Task 1) | ⬜ pending |
| 19-05-01 | 05 | 1 | BR-28,BR-01,BR-15,BR-09 | T-19-12/T-19-13/T-19-SC | Task 1: ROLES19 (RED), then app.js routes and permissions | browser | `ROLES19: PASS (parts run: 2); ^ROLES TABLE: PASS` | W0: written RED in this task | ⬜ pending |
| 19-05-02 | 05 | 1 | BR-28,BR-01,BR-15,BR-09 | T-19-12/T-19-13/T-19-SC | Task 2: the 19 contract-header files and the page lists, proven harmless | browser | `^NO NETWORK: PASS; MANAGED SAME 19: PASS (parts run: 4); SLOPLINT19: PASS (files: 9)` | yes (after Task 1) | ⬜ pending |
| 19-07-01 | 07 | 2 | BR-09,BR-11,BR-16,BR-10 | T-19-15/T-19-16/T-19-17 | Task 1: pages-schema.test.mjs (RED), then pageschema.js (tests 1-11 and 13) | server | `^# fail [1-9]; # pass 12; # fail 0` | W0: written RED in this task | ⬜ pending |
| 19-07-02 | 07 | 2 | BR-09,BR-11,BR-16,BR-10 | T-19-15/T-19-16/T-19-17 | Task 2: server validation on save (test 12), whole suite, managed | browser | `^# fail [1-9]; # pass 13; # fail 0; MANAGED SAME 19: PASS (parts run: 4); # pass $((B+13))` | yes (after Task 1) | ⬜ pending |
| 19-08-01 | 08 | 2 | BR-07,BR-08,BR-25,BR-24 | T-19-18/T-19-19/T-19-20 | Task 1: PICTURES19 (RED), then accept and the store | browser | `PICTURES19: PASS (parts run: 5)` | W0: written RED in this task | ⬜ pending |
| 19-08-02 | 08 | 2 | BR-07,BR-08,BR-25,BR-24 | T-19-18/T-19-19/T-19-20 | Task 2: img(), hydrate() and the served path | browser | `PICTURES19: PASS (parts run: 6); MANAGED SAME 19: PASS (parts run: 4); # fail 0` | yes (after Task 1) | ⬜ pending |
| 19-09-01 | 09 | 2 | BR-02,BR-04,BR-15,BR-24,BR-25,BR-27,BR-01 | T-19-21/T-19-22/T-19-23 | Task 1: FRAME19 (RED), then frame.js, the hand-over lines and the direction tokens | browser | `FRAME19: PASS (parts run: 6)` | W0: written RED in this task | ⬜ pending |
| 19-09-02 | 09 | 2 | BR-02,BR-04,BR-15,BR-24,BR-25,BR-27,BR-01 | T-19-21/T-19-22/T-19-23 | Task 2: phone menu, footer, navigation labels, dark appearance | browser | `FRAME19: PASS (parts run: 11); ^PHONE LAYOUT: PASS` | yes (after Task 1) | ⬜ pending |
| 19-09-03 | 09 | 2 | BR-02,BR-04,BR-15,BR-24,BR-25,BR-27,BR-01 | T-19-21/T-19-22/T-19-23 | Task 3: INVESTOR FRAME for the managed edition, SAME SCREENS, sloplint, screenshots | browser | `^INVESTOR FRAME: PASS; MESSAGES FLOW: PASS (parts run: 7); CSP PAGES: PASS (parts run: 4); SAME SCREENS: PASS (parts run: 2); MANAGED SAME 19: PASS (parts run: 4); SLOPLINT19: PASS (files: 1); SHOTS19: PASS (screens: 7); FOUNDATION LOOK: PASS (parts run: 6)` | yes (after Task 1) | ⬜ pending |
| 19-10-01 | 10 | 2 | BR-20,BR-25 | T-19-24/T-19-25/T-19-SC | Task 1: emails-header.test.mjs (RED), then the template and firmFromTenant | server | `^# fail [1-9]; # pass 4; # fail 0` | W0: written RED in this task | ⬜ pending |
| 19-10-02 | 10 | 2 | BR-20,BR-25 | T-19-24/T-19-25/T-19-SC | Task 2: the inline header part on the server; phase 13 checks | browser | `# fail 0; MANAGED SAME 19: PASS (parts run: 4); # pass $((B+6))` | yes (after Task 1) | ⬜ pending |
| 19-11-01 | 11 | 2 | BR-21,BR-04,BR-14,BR-28,BR-24,BR-25 | T-19-26/T-19-27/T-19-28 | Task 1: STUDIO19 (RED), then the view, the sections, the registry and the draft model | browser | `STUDIO19: PASS (parts run: 4)` | W0: written RED in this task | ⬜ pending |
| 19-11-02 | 11 | 2 | BR-21,BR-04,BR-14,BR-28,BR-24,BR-25 | T-19-26/T-19-27/T-19-28 | Task 2: the Theme section and Shows on | browser | `STUDIO19: PASS (parts run: 7)` | yes (after Task 1) | ⬜ pending |
| 19-11-03 | 11 | 2 | BR-21,BR-04,BR-14,BR-28,BR-24,BR-25 | T-19-26/T-19-27/T-19-28 | Task 3: SAME SCREENS console parts, roles, managed, sloplint, screenshots | browser | `SAME SCREENS: PASS (parts run: 2); ROLES19: PASS (parts run: 2); MANAGED SAME 19: PASS (parts run: 4); SLOPLINT19: PASS (files: 1); SHOTS19: PASS (screens: 3); # fail 0; ^# pass [1-9]; CONSOLE PAGES LOOK: PASS (parts run: 5)` | yes (after Task 1) | ⬜ pending |
| 19-12-01 | 12 | 3 | BR-19,BR-02,BR-17,BR-24,BR-25,BR-01 | T-19-29/T-19-30/T-19-31 | Task 1: invitations-brand.test.mjs (RED), then the served and invitation data paths | browser | `^# fail [1-9]; # fail 0; ^STATUS MATH: PASS; # pass $((B+6))` | W0: written RED in this task | ⬜ pending |
| 19-12-02 | 12 | 3 | BR-19,BR-02,BR-17,BR-24,BR-25,BR-01 | T-19-29/T-19-30/T-19-31 | Task 2: SIGNIN19 (RED), then the sign-in look in both directions | browser | `SIGNIN19: PASS (parts run: 6)` | yes (after Task 1) | ⬜ pending |
| 19-12-03 | 12 | 3 | BR-19,BR-02,BR-17,BR-24,BR-25,BR-01 | T-19-29/T-19-30/T-19-31 | Task 3: SAME SCREENS, the existing sign-in checks, managed, sloplint, screenshots | browser | `SAME SCREENS: PASS (parts run: 3); MANAGED SAME 19: PASS (parts run: 4); SLOPLINT19: PASS (files: 1); SHOTS19: PASS (screens: 2)` | yes (after Task 1) | ⬜ pending |
| 19-13-01 | 13 | 3 | BR-10,BR-11,BR-15,BR-18,BR-24,BR-25,BR-09 | T-19-32/T-19-33/T-19-34 | Task 1: BLOCKS19 (RED), then render, guard and compose | browser | `BLOCKS19: PASS (parts run: 5)` | W0: written RED in this task | ⬜ pending |
| 19-13-02 | 13 | 3 | BR-10,BR-11,BR-15,BR-18,BR-24,BR-25,BR-09 | T-19-32/T-19-33/T-19-34 | Task 2: the offering gallery modes and the phone gallery; floors; sloplint; screenshots | browser | `BLOCKS19: PASS (parts run: 7); MANAGED SAME 19: PASS (parts run: 4); SLOPLINT19: PASS (files: 1); SHOTS19: PASS (screens: 1); # fail 0; ^# pass [1-9]` | yes (after Task 1) | ⬜ pending |
| 19-14-01 | 14 | 3 | BR-05,BR-06,BR-07,BR-08,BR-23,BR-21,BR-24,BR-25 | T-19-35/T-19-36/T-19-37 | Task 1: ASSETS19 (RED), then the Logo and Color panels | browser | `ASSETS19: PASS (parts run: 3)` | W0: written RED in this task | ⬜ pending |
| 19-14-02 | 14 | 3 | BR-05,BR-06,BR-07,BR-08,BR-23,BR-21,BR-24,BR-25 | T-19-35/T-19-36/T-19-37 | Task 2: the Pictures library, the picture editor, the chooser, the hero hint | browser | `ASSETS19: PASS (parts run: 7); SAME SCREENS: PASS (parts run: 2); MANAGED SAME 19: PASS (parts run: 4); SLOPLINT19: PASS (files: 1); SHOTS19: PASS (screens: 1); CONSOLE PAGES LOOK: PASS (parts run: 5)` | yes (after Task 1) | ⬜ pending |
| 19-15-01 | 15 | 3 | BR-22,BR-14,BR-21,BR-24,BR-25 | T-19-38/T-19-39/T-19-SC | Task 1: PREVIEW19 (RED), then preview mode with the save guard | browser | `PREVIEW19: PASS (parts run: 4)` | W0: written RED in this task | ⬜ pending |
| 19-15-02 | 15 | 3 | BR-22,BR-14,BR-21,BR-24,BR-25 | T-19-38/T-19-39/T-19-SC | Task 2: the Across the portal grid, the email thumbnail, floors, sloplint, screenshots | browser | `PREVIEW19: PASS (parts run: 7); MANAGED SAME 19: PASS (parts run: 4); SLOPLINT19: PASS (files: 1); SHOTS19: PASS (screens: 2)` | yes (after Task 1) | ⬜ pending |
| 19-16-01 | 16 | 4 | BR-02,BR-11,BR-16,BR-17,BR-18,BR-24,BR-25,BR-27,BR-01 | T-19-40/T-19-41/T-19-SC | Task 1: PAGES19 (RED), then Home in every template and direction | browser | `PAGES19: PASS (parts run: 6)` | W0: written RED in this task | ⬜ pending |
| 19-16-02 | 16 | 4 | BR-02,BR-11,BR-16,BR-17,BR-18,BR-24,BR-25,BR-27,BR-01 | T-19-40/T-19-41/T-19-SC | Task 2: Investments, one investment, offerings and subscribe | browser | `PAGES19: PASS (parts run: 10)` | yes (after Task 1) | ⬜ pending |
| 19-16-03 | 16 | 4 | BR-02,BR-11,BR-16,BR-17,BR-18,BR-24,BR-25,BR-27,BR-01 | T-19-40/T-19-41/T-19-SC | Task 3: INVESTOR PAGES LOOK for the managed edition, SAME SCREENS, managed, sloplint, screenshots | browser | `^INVESTOR PAGES LOOK: PASS; SAME SCREENS: PASS (parts run: 2); MANAGED SAME 19: PASS (parts run: 4); SLOPLINT19: PASS (files: 1); SHOTS19: PASS (screens: 5); FOUNDATION LOOK: PASS (parts run: 6)` | yes (after Task 1) | ⬜ pending |
| 19-17-01 | 17 | 5 | BR-12,BR-13,BR-14,BR-11,BR-24,BR-28,BR-25 | T-19-42/T-19-43/T-19-44 | Task 1: EDITOR19 (RED), then the editor layout, canvas and selection | browser | `EDITOR19: PASS (parts run: 2)` | W0: written RED in this task | ⬜ pending |
| 19-17-02 | 17 | 5 | BR-12,BR-13,BR-14,BR-11,BR-24,BR-28,BR-25 | T-19-42/T-19-43/T-19-44 | Task 2: add, move, drag, keyboard and the live region | browser | `EDITOR19: PASS (parts run: 3)` | yes (after Task 1) | ⬜ pending |
| 19-17-03 | 17 | 5 | BR-12,BR-13,BR-14,BR-11,BR-24,BR-28,BR-25 | T-19-42/T-19-43/T-19-44 | Task 3: undo, autosave, publish, revert, preview; roles, managed, sloplint, screenshots | browser | `EDITOR19: PASS (parts run: 9); ROLES19: PASS (parts run: 2); MANAGED SAME 19: PASS (parts run: 4); SLOPLINT19: PASS (files: 1); SHOTS19: PASS (screens: 2); # fail 0; ^# pass [1-9]` | yes (after Task 1) | ⬜ pending |
| 19-18-01 | 18 | 6 | BR-15,BR-16,BR-17,BR-20,BR-19,BR-24,BR-25,BR-28 | T-19-45/T-19-46/T-19-47 | Task 1: PAGESADMIN19 (RED), then templates, navigation and custom pages | browser | `PAGESADMIN19: PASS (parts run: 4)` | W0: written RED in this task | ⬜ pending |
| 19-18-02 | 18 | 6 | BR-15,BR-16,BR-17,BR-20,BR-19,BR-24,BR-25,BR-28 | T-19-45/T-19-46/T-19-47 | Task 2: sign-in picture, emails, e-sign signer view; roles, managed, sloplint, screenshots | browser | `PAGESADMIN19: PASS (parts run: 8); ROLES19: PASS (parts run: 2); MANAGED SAME 19: PASS (parts run: 4); SLOPLINT19: PASS (files: 1); SHOTS19: PASS (screens: 1); CONSOLE PAGES LOOK: PASS (parts run: 5)` | yes (after Task 1) | ⬜ pending |
| 19-19-01 | 19 | 4 | BR-17,BR-02,BR-11,BR-24,BR-25,BR-27,BR-01 | T-19-48/T-19-49/T-19-50 | Task 1: FLOWS19 (RED), then the self-serve flow heads with the header picture | browser | `FLOWS19: PASS (parts run: 3); ^STATUS MATH: PASS` | W0: written RED in this task | ⬜ pending |
| 19-19-02 | 19 | 4 | BR-17,BR-02,BR-11,BR-24,BR-25,BR-27,BR-01 | T-19-48/T-19-49/T-19-50 | Task 2: flows19.css in both directions, FLOWS LOOK re-based, managed, sloplint, screenshots | browser | `FLOWS19: PASS (parts run: 8); FLOWS LOOK: PASS (parts run: 6); SAME SCREENS: PASS (parts run: 2); MANAGED SAME 19: PASS (parts run: 4); ^STATUS MATH: PASS; SLOPLINT19: PASS (files: 1); SHOTS19: PASS (screens: 3)` | yes (after Task 1) | ⬜ pending |
| 19-20-01 | 20 | 5 | BR-17,BR-02,BR-04,BR-11,BR-24,BR-25,BR-27,BR-01 | T-19-51/T-19-52/T-19-SC | Task 1: SURFACES19 (RED), then the four heads | browser | `SURFACES19: PASS (parts run: 6)` | W0: written RED in this task | ⬜ pending |
| 19-20-02 | 20 | 5 | BR-17,BR-02,BR-04,BR-11,BR-24,BR-25,BR-27,BR-01 | T-19-51/T-19-52/T-19-SC | Task 2: flows19.css second section, ESIGN LOOK re-based, managed, sloplint, screenshots | browser | `SURFACES19: PASS (parts run: 7); ESIGN LOOK: PASS (parts run: 4); MANAGED SAME 19: PASS (parts run: 4); SLOPLINT19: PASS (files: 1); SHOTS19: PASS (screens: 4); DATAROOM FLOW: PASS (parts run: 8); ROOM SERVER FLOW: PASS (parts run: 6)` | yes (after Task 1) | ⬜ pending |
| 19-21-01 | 21 | 6 | BR-10,BR-18,BR-08,BR-11,BR-12,BR-24,BR-25,BR-28 | T-19-53/T-19-54/T-19-55 | Task 1: SETTINGS19 (RED), then the common settings, content fields and contrast | browser | `SETTINGS19: PASS (parts run: 4)` | W0: written RED in this task | ⬜ pending |
| 19-21-02 | 21 | 6 | BR-10,BR-18,BR-08,BR-11,BR-12,BR-24,BR-25,BR-28 | T-19-53/T-19-54/T-19-55 | Task 2: pictures, team, offering pictures; roles, managed, sloplint, screenshots | browser | `SETTINGS19: PASS (parts run: 8); ROLES19: PASS (parts run: 2); MANAGED SAME 19: PASS (parts run: 4); SLOPLINT19: PASS (files: 1); SHOTS19: PASS (screens: 2)` | yes (after Task 1) | ⬜ pending |
| 19-22-01 | 22 | 5 | BR-02,BR-17,BR-18,BR-11,BR-24,BR-25,BR-27,BR-01 | T-19-56/T-19-57/T-19-58 | Task 1: PAGES19B (RED), then Distributions, Documents and Account through compose | browser | `PAGES19B: PASS (parts run: 4)` | W0: written RED in this task | ⬜ pending |
| 19-22-02 | 22 | 5 | BR-02,BR-17,BR-18,BR-11,BR-24,BR-25,BR-27,BR-01 | T-19-56/T-19-57/T-19-58 | Task 2: Updates with pictures, Messages, the update form; same screens, managed, sloplint, screenshots | browser | `PAGES19B: PASS (parts run: 8); SAME SCREENS: PASS (parts run: 2); ^INVESTOR PAGES LOOK: PASS; MANAGED SAME 19: PASS (parts run: 4); SLOPLINT19: PASS (files: 1); SHOTS19: PASS (screens: 5); SCREEN EDGES: PASS (parts run: 5); MESSAGES FLOW: PASS (parts run: 7); INBOX MODEL: PASS (cases run: 12)` | yes (after Task 1) | ⬜ pending |
| 19-23-01 | 23 | 7 | BR-26,BR-25,BR-27 | T-19-59/T-19-60/T-19-SC | Task 1: GUIDE19 (RED), then the two entries from the screens | node | `GUIDE19: PASS (parts run: 2)` | W0: written RED in this task | ⬜ pending |
| 19-23-02 | 23 | 7 | BR-26,BR-25,BR-27 | T-19-59/T-19-60/T-19-SC | Task 2: trim to the cap with every fact kept; regenerate the preview help; server suite | server | `GUIDE19: PASS (parts run: 4); # fail 0` | yes (after Task 1) | ⬜ pending |
| 19-24-01 | 24 | 2 | BR-27,BR-25,BR-01,BR-24,BR-30 | T-19-61/T-19-62/T-19-SC | Task 1: the self-test first (RED), then gate19.sh | node | `GATE19 SELF-TEST: PASS (10)` | W0: written RED in this task | ⬜ pending |
| 19-24-02 | 24 | 2 | BR-27,BR-25,BR-01,BR-24,BR-30 | T-19-61/T-19-62/T-19-SC | Task 2: the shared white-label lists (lib.js VENDORS and TEMPLATE_NAMES) | browser | `VENDOR LISTS: PASS; SCREEN EDGES: PASS (parts run: 5); MANAGED SAME 19: PASS (parts run: 4)` | yes (after Task 1) | ⬜ pending |
| 19-25-01 | 25 | 8 | BR-30,BR-01,BR-02,BR-07,BR-12,BR-19,BR-22,BR-24,BR-25,BR-27 | T-19-63/T-19-64/T-19-65 | Task 1: WALK19 (RED on PRE19), then the walk on the merged tree with real uploads, and sloplint on the DOM | browser | `WALK19: PASS (parts run: 7); ^SLOPLINT19: PASS` | W0: written RED in this task | ⬜ pending |
| 19-25-02 | 25 | 8 | BR-30,BR-01,BR-02,BR-07,BR-12,BR-19,BR-22,BR-24,BR-25,BR-27 | T-19-63/T-19-64/T-19-65 | Task 2: the full gate against PRE19, every screenshot, the preview built and walked | browser | `WALK19: PASS (parts run: 8); SHOTS19: PASS (screens: 27)` | yes (after Task 1) | ⬜ pending |
| 19-25-03 | 25 | 8 | BR-30,BR-01,BR-02,BR-07,BR-12,BR-19,BR-22,BR-24,BR-25,BR-27 | T-19-63/T-19-64/T-19-65 | Task 3: the owner's iPhone check of the published preview | manual | `owner check (checkpoint)` | — | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky. Wave 1 (19-01..19-05) is built on wip branches and not yet verified here, so it stays pending.*

---

## Wave 0 Requirements

Each plan writes its own check or test first and records it failing on the start tree (RED, `$O/red-1.txt`) before any product code:

- [ ] `checks/lib19.js`, `sloplint19.sh`, `managed-same19.js`, `shots19.js` (19-01: the shared tools every later check uses)
- [ ] `checks/roles19.js` (19-05); `server/test/pictures.test.mjs` (19-04, 10 tests)
- [ ] `server/test/pages-schema.test.mjs` (19-07, 13), `server/test/emails-header.test.mjs` with `server/test/fixtures/emails19/` golden files (19-10, 6), `server/test/invitations-brand.test.mjs` with `server/test/fixtures/invitations19/` (19-12, 6), one added test in `server/test/word.test.mjs` (19-23, 1)
- [ ] browser checks: pictures19 (19-08), frame19 (19-09), studio19 (19-11), signin19 (19-12), blocks19 (19-13), assets19 (19-14), seeit19 / PREVIEW19 (19-15), pages19 (19-16), editor19 (19-17), pagesadmin19 (19-18), flows19 (19-19), surfaces19 (19-20), settings19 (19-21), pages19b (19-22), guide19 (19-23), gate19.sh self-test (19-24), walk19 (19-25)
- [ ] sample pictures for checks are generated by lib19.pictures (JPEGs with an EXIF GPS block, an oversized file, a HEIC sample where the browser decodes it), never shipped in `assets/` (19-25 checks that no picture file was added under assets/ since PRE19)

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| The portal on the owner's own iPhone and desktop with his real uploads: Brand Studio, page creator, investor pages in the chosen direction, sign-in, invitation | BR-30 | CLAUDE.md: nothing is called ready before the owner has checked it; WebKit on iOS is not run by the checks (each check prints `NOTE WebKit not run`) | 19-25 Task 3: the published preview link, the numbered steps in 19-WALKTHROUGH.md, failures listed first |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or are the owner's checkpoint (19-25 Task 3)
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references (every check is written RED in its own plan's Task 1)
- [x] No watch-mode flags
- [ ] Feedback latency: not measured
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** pending (plan check, then the owner's iPhone check)
