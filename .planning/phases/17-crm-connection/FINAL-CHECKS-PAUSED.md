# Final checks on wip/final-merge: paused (2026-12-09)

Checks only; no product code was changed. Paused on the orchestrator's order: the gate run in progress was allowed to
finish, and the planned rerun (FORM MAPS, ROLES FLOW, WALK17 with their setup fixed) was NOT started.

## Tree

- wip/final-merge = 7b1cecdc (main merged with wip/19-integ-w12-cand e86fc8dd). Parents: fa816a2a (main), e86fc8dd.
- gate17.sh, GATE17_PHASES="13 15", base 3bad814f6edfe659a848ca2ca6753295813ac86b (as 17-07). Started 04:48 UTC, ended
  06:27:22 UTC. VENDOR_DIR: npm pack of pdfjs-dist 3.11.174, pdf-lib 1.17.1, @pdf-lib/fontkit 1.1.1 (scratch only).

## Failures first

GATE_EXIT=1: 82 GATE ok, 8 GATE FAIL.

1. **CLOSING FLOW (phase 15): real, not ruled.** `FAIL served the download is "Harbor Ridge data <date>.json" :: Harbor
   Ridge Capital data 2026-12-09.json` -> `CLOSING FLOW: FAIL (parts run: 3) - served`. Measured on both merge parents:
   fa816a2a (main) `CLOSING FLOW: PASS (parts run: 3)`; e86fc8dd (19+17 integration) the same FAIL line. So it came in
   with the 17+19 integration (the sample firm's name in the download), not with this merge. 17-07's gate ran before
   phase 19 was merged, which is why it did not show there.
2. **Phase 3 signatures.js (outside the gate): real, not ruled, pre-existing.** `FAIL phone: the drawing pad is
   comfortably large, at the screen's own pixel density :: pad cw 356 ch 188 (needs >= 190), pin cw 356 ch 96 (needs >=
   120), dpr 2` -> `69/70 passed`. Same line and numbers on both parents fa816a2a and e86fc8dd. Routed to wip/fix-sigpad.
3. **FORM MAPS (3): setup of this container.** The vendor folder lacked dejavu/package/ttf/DejaVuSans.ttf. With the
   font added (npm dejavu-fonts-ttf 2.37.3), run on its own: `FORM MAPS: PASS (forms run: 3)`. Not re-judged in the gate.
4. **ROLES FLOW (7): setup.** `FAIL managed-same ran to the end :: Error: no base tree: set P15_BASE or write the base
   commit to <scratch>/exec-15-08/base-commit.txt` (17-07 wrote that file by hand). File written with 3bad814f after the
   step had run; not re-judged.
5. **WALK17 (4): setup.** `FAIL preview the built preview is there (<scratch>/build/b17)`. Built afterwards from a
   separate worktree of 7b1cecdc (`page + 594 files`, files.txt lists assets/js/crm-map.js, like 17-07); not re-judged.
6. **AGREEMENT NAME: NOT RUN.** The confidential first agreement is not in this container and was not fetched.
7. Ruled: **TWO PERSONS** (here also NOT RUN, same missing file); **MEASURE** (owner-set/measure.js is not in the repo
   or in this container; the "owner's folder" line passed); **CSP PAGES** `console-webkit, portal-webkit` (WebKit not
   installed: NOT RUN).

## Not run

- The gate rerun that would re-judge FORM MAPS, ROLES FLOW and WALK17 (paused).
- AGREEMENT NAME and TWO PERSONS (confidential file absent), MEASURE's walks (measure.js absent), WebKit parts.
- 01.4-60's check (guard.py): it reads held-out seals, so it was excluded by rule. 01.4-60 is data-only (no reader code).
- 01.4-19's EXACT GATE, GUARD and owner measure: they read held-out documents, so they were excluded by rule.

## Reader and signing checks (last lines)

| Check | Last line |
|---|---|
| 01.4 checks/parts-comb.js | `PARTS COMB: PASS` (25 PASS) |
| 01 checks/classes.js | `71/71 passed` |
| 01 checks/walk.js | `20/20 passed` |
| 02 checks/editor.js | `104/104 passed` |
| 03 checks/signatures.js | `69/70 passed` (failure 2) |
| 04 checks/signing-step.js | `75/75 passed` |
| 05 checks/record-check.js | `40/40 passed` |

Inside the gate: `signing: base 75 PASS / 0 FAIL; plan 75 PASS / 0 FAIL`, `record: base 40 PASS / 0 FAIL; plan 40 PASS /
0 FAIL`; server `# tests 756`, `# pass 756`, `# fail 0`.

## Every GATE line, verbatim

```
GATE ok   server tests # fail 0
GATE ok   STATUS MATH (13)
GATE FAIL FORM MAPS (3)
GATE ok   FORMS FLOW (34)
GATE ok   STATUS FLOW (26)
GATE ok   SERVER MODE (16)
GATE FAIL TWO PERSONS
GATE FAIL MEASURE
GATE ok   owner's folder: index.txt and four signed PDFs
GATE ok   EMAIL DIALOG (3)
GATE FAIL AGREEMENT NAME
GATE ok   TAX REQUEST LEAVE (5)
GATE ok   WAYS OUT (7)
GATE ok   NO NETWORK (3)
GATE ok   EMBED DATA (3)
GATE ok   SAFARI FINISH (6)
GATE ok   BANK STEP TYPING (2)
GATE ok   HELP CHAT (10)
GATE ok   REAL FIRM (9)
GATE ok   SIGNING DOCUMENTS (8)
GATE ok   PHONE LAYOUT (8)
GATE ok   RECORD AND LOST AGREEMENT (7)
GATE ok   SCREEN EDGES (5)
GATE ok   WALK3 FIXES (9)
GATE ok   TITLES AND EDITOR (4)
GATE ok   PRESS AND CO-INVESTOR (10)
GATE ok   CO-INVESTOR SERVER (5)
GATE ok   HELP PREVIEW (6)
GATE ok   EMAILS PARITY (3)
GATE ok   EMAILS HONEST (8)
GATE ok   REPORTS FLOW (8)
GATE ok   DELIVER FLOW (8)
GATE ok   INDEPENDENT READER (6)
GATE ok   NACHA BUILD (11)
GATE ok   RETURNS MATCH (12)
GATE ok   ACH FLOW (11)
GATE ok   RETURNS FLOW (7)
GATE ok   INVESTOR FLOW (6)
GATE ok   PAYOUTS FLOW (7)
GATE ok   MESSAGES FLOW (7)
GATE ok   DATAROOM FLOW (8)
GATE ok   SERVER FLOW (6)
GATE ok   ROOM SERVER FLOW (6)
GATE ok   HONEST 14 (6)
GATE ok   SIGNIN FLOW (6)
GATE FAIL ROLES FLOW (7)
GATE ok   INVESTOR SIGNIN (7)
GATE ok   PHASE15 HONEST (6)
GATE ok   CRM ADAPTER (3)
GATE ok   CRM MAP (6)
GATE ok   CRM CONSOLE (8)
GATE ok   CRM LEADS (6)
GATE ok   CRM EXPORT (4)
GATE FAIL WALK17 (4)
GATE ok   base is an ancestor of HEAD and HEAD moved
GATE ok   signing: base and plan each have PASS lines
GATE ok   signing: no FAIL the base lacks
GATE ok   record: base and plan each have PASS lines
GATE ok   record: no FAIL the base lacks
GATE ok   server tests 756 = base 718 + 38 declared
GATE ok   EMAIL SENDING
GATE ok   EMAILS HONEST
GATE ok   EMAILS PAGE
GATE ok   EMAILS PARITY
GATE ok   INVITE MAIL
GATE ok   NOTICES MAIL
GATE ok   PORTAL MAIL
GATE ok   TAX NOTICE
GATE FAIL CLOSING FLOW
GATE FAIL CSP PAGES
GATE ok   INVESTOR SIGNIN
GATE ok   INVESTOR VIEW
GATE ok   NEW FIRM RELOAD
GATE ok   PAGES
GATE ok   PHASE15 HONEST
GATE ok   QR SETUP
GATE ok   ROLES FLOW
GATE ok   ROLES TABLE
GATE ok   SECTIONS
GATE ok   SECURITY FLOW
GATE ok   SERVED PORTAL
GATE ok   SIGNIN FLOW
GATE ok   TOTP FRAME
GATE ok   WORKSPACE SERVER
GATE ok   CRM ADAPTER
GATE ok   CRM CONSOLE
GATE ok   CRM EXPORT
GATE ok   CRM LEADS
GATE ok   CRM MAP
GATE ok   WALK17
GATE_EXIT=1
```
