# Final checks on wip/final-merge (deaf145f), 2026-12-11

Checks only; no product code was changed.

## Tree and setup

- Tree: wip/final-merge = deaf145f (checked out detached; working tree clean before and after).
- gate17.sh with GATE17_PHASES="13 15", base 3bad814f6edfe659a848ca2ca6753295813ac86b (as 17-07). One launch,
  launch 2026-12-11T00:58:41Z HEAD deaf145f; no restart, no relaunch. Base tree pre-extracted with gate_base_tree before the run
  (17-07 finding 4).
- VENDOR_DIR (scratch only, npm pack): pdfjs-dist 3.11.174, pdf-lib 1.17.1, @pdf-lib/fontkit 1.1.1, dejavu-fonts-ttf
  2.37.3 (dejavu/package/ttf/DejaVuSans.ttf). The checks' hard-coded scratch path symlinked to this session's scratchpad;
  heavy.sh copied from .planning/tools/heavy.sh to exec-011/.
- ROLES FLOW: exec-15-08/base-commit.txt = 3bad814f6edfe659a848ca2ca6753295813ac86b (written from git).
- WALK17: preview built from a separate worktree of deaf145f with `python3 .planning/tools/preview/build.py <scratch>/build/b17`:
  `page + 594 files`; files.txt lists assets/js/crm-map.js.

## Failures first

GATE_EXIT=1: 86 GATE ok, 4 GATE FAIL. No new failure: all four FAIL lines are ruled.

1. **TWO PERSONS** (ruled): `NOT RUN: the first agreement is missing (<scratch>/real-agreement/agreement.pdf)`
2. **MEASURE** (ruled): owner-set/measure.js is not in this container (`Error: Cannot find module '<scratch>/owner-set/measure.js'`).
   The "owner's folder" line passed.
3. **AGREEMENT NAME**: NOT RUN, the confidential first agreement is not in this container and was not fetched
   (`NOT RUN: the first agreement is missing (<scratch>/real-agreement/agreement.pdf)`).
4. **CSP PAGES** (ruled): `CSP PAGES: FAIL (parts run: 4) - console-webkit, portal-webkit` (WebKit not installed: NOT RUN).

Last run's other failures, now passing on deaf145f: FORM MAPS (`FORM MAPS: PASS (forms run: 3)`), ROLES FLOW
(`ROLES FLOW: PASS (parts run: 7)`), WALK17 (`WALK17: PASS (parts run: 4)`), CLOSING FLOW
(`CLOSING FLOW: PASS (parts run: 3)`).

Counts inside the gate: `signing: base 75 PASS / 0 FAIL; plan 75 PASS / 0 FAIL`, `record: base 40 PASS / 0 FAIL; plan 40 PASS / 0 FAIL`; server `# tests 756`, `# pass 756`, `# fail 0`.

## Checks outside the gate (run in parallel through heavy.sh, never run on the final tree before)

| Check | Last line |
|---|---|
| 07 checks/help-screens.js | `HELP SCREENS: PASS (parts run: 4)` (exit 0, no FAIL line) |
| 06 checks/screen-edges.js | `SCREEN EDGES: PASS (parts run: 5)` (exit 0, no FAIL line) |
| 18 checks/look-flows.js (FLOWS LOOK), P18_BASE_COMMIT=bd6a7ed0 P19_BASE_COMMIT=bd6a7ed0 | `FLOWS LOOK: PASS (parts run: 6)` (exit 0, no FAIL line) |

## Every GATE line, verbatim

```
GATE ok   server tests # fail 0
GATE ok   STATUS MATH (13)
GATE ok   FORM MAPS (3)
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
GATE ok   ROLES FLOW (7)
GATE ok   INVESTOR SIGNIN (7)
GATE ok   PHASE15 HONEST (6)
GATE ok   CRM ADAPTER (3)
GATE ok   CRM MAP (6)
GATE ok   CRM CONSOLE (8)
GATE ok   CRM LEADS (6)
GATE ok   CRM EXPORT (4)
GATE ok   WALK17 (4)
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
GATE ok   CLOSING FLOW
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
