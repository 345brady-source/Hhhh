# 19-25 final: gate19 on the final tree, re-checks and post-gate steps (2026-12-11)

Checks only; no product code changed in this session. Nothing here is called ready: the owner has not checked the preview.

## Failures first

### New failures found by this run
| Check | Where | What | Status |
|---|---|---|---|
| ACH LEAK | gate19 on deaf145f | outputs case: the CRM stand-in's account id after the word "account" in p17adapter/p17console/p17walk outputs (6 lines) | fixed by parent in ff265c84; re-run on 24de6cfd: `ACH LEAK: PASS (cases run: 1)` |
| MOBILE SYNC | gate19 on deaf145f | mobile/src/core/data.js stale after 3a524ce9 (NS.LOOK lines) | fixed in ff265c84; re-run: `MOBILE SYNC: PASS (cases run: 3)` |
| BRAND19 | gate19 on deaf145f | case mobile only, same cause as MOBILE SYNC | re-run `--case mobile` on 24de6cfd: `BRAND19: PASS (cases run: 1)` |
| LAYOUT ATRIUM | gate19 on deaf145f | pages signin 390 light/dark: sign-in arch radius 0 (eda33fe6, layout-atrium.css line 231) | fixed in ae75bf0c; re-run on 24de6cfd: `LAYOUT ATRIUM: PASS (parts run: 3)`, 849 PASS / 0 FAIL (tl 999) |
| EDITOR19 | gate19 on deaf145f | stale marker: ran `EDITOR19: PASS (parts run: 10)`, marker said 9 | marker 10 in 12591352; equals the gate's last line |
| PREVIEW19 | gate19 on deaf145f | stale marker: ran `PREVIEW19: PASS (parts run: 8)`, marker said 7 | marker 8 in 52f87ba7; equals the gate's last line |
| STUDIO19 | gate19 on deaf145f | stale marker: ran `STUDIO19: PASS (parts run: 10)`, marker said 9 | marker 10 in 24de6cfd; equals the gate's last line |
| walk19 preview: no script error | walk19 on the 24de6cfd build | office 1280: 5 `SyntaxError: Invalid regular expression ... Range out of order` (UTF-8 scripts decoded without a charset; diy-portal.html had no meta charset) | fixed in 72ea8fa0; preview part re-run on the 72ea8fa0 build: 0 pageerror lines |
| walk19 preview: ran to the end | walk19 on both builds | **STILL FAILING on 72ea8fa0**: `FAIL preview ran to the end :: locator.scrollIntoViewIfNeeded: Timeout 29993.06199999999ms exceeded.` At 390, after "Back to the page creator", creatorPublish presses `#view .pc-bot #pc-publish-2`: "element is not visible" (walk19.js:213 via sponsorPath :439, preview :906). Not investigated (checks only). | open |

### Known open (being fixed elsewhere)
- PHONE LAYOUT DESKTOP vs base (editor-desktop "Letter boxes (0 for none)", line #51): failed on deaf145f; fixed in 0ff8a37f. Re-run on 24de6cfd against the gate's base geometry (phone-base, bd6a7ed0): `PHONE LAYOUT: PASS (parts run: 4)`.

### Ruled (not new)
- TWO PERSONS, MEASURE: reader side, held by the owner.
- AGREEMENT NAME: NOT RUN (`NOT RUN: the first agreement is missing`); the confidential agreement was never fetched. Note: the gate prints it as GATE FAIL. owner-set/ was not extracted either.
- CSP PAGES: console-webkit, portal-webkit NOT RUN (WebKit not installed: `Executable doesn't exist at /opt/pw-browsers/webkit-2359/pw_run.sh`).
- SLOPLINT19 (files: 37): layout-bento.css WARN 0->4, layout-nightdesk.css WARN 0->5, layout-office.css WARN 0->13; FAIL 0, REFLEX 0. Ruled by the parent: 26 WARNs, 22 of them "74 default Tailwind palette" on colour tokens from the owner-approved mockups j, p and h and 4 "F7 same container recipe"; changing them would change the approved designs, so they stay and go to the owner. Hallmark 04977e1.

## Trees
- gate19 judged wip/19-25-final = deaf145f + walk19.js and 19-WALKTHROUGH.md only (commit e3a4d029), base bd6a7ed0 (P19_BASE_COMMIT=P18_BASE_COMMIT=bd6a7ed0). Started 2026-12-11 00:59 UTC with GATE_FRESH=1, never relaunched (no restart), ended ~10:40 UTC.
- Re-checks and post-gate steps: wip/final-merge 24de6cfd (deaf145f + 0ff8a37f, ff265c84, 12591352, ae75bf0c, 52f87ba7, 24de6cfd), then 72ea8fa0 for the preview rebuild only (walk19.js copied in untracked).
- The phase 17 preview build for WALK17 was built from deaf145f into <scratch>/build/b17 (594 files) before the gate; WALK17 (4) passed.

## gate19 counts
- GATE ok lines: 156; GATE FAIL lines: 13; GATE_EXIT=1
- signing: base 75 PASS / 0 FAIL; plan 75 PASS / 0 FAIL
- record: base 40 PASS / 0 FAIL; plan 40 PASS / 0 FAIL
- # tests 756
- # pass 756
- # fail 0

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
GATE ok   server tests 756 = base 676 + 80 declared
GATE ok   DELIVER FLOW
GATE ok   REPORT FIXES
GATE ok   REPORTS FLOW
GATE ok   REPORTS MATH
GATE ok   REPORTS MODEL
GATE ok   REPORTS PDF
GATE ok   REPORTS RECORD
GATE ok   REPORTS RUN
GATE ok   REPORTS STARTERS
GATE ok   REPORTS SWEEP
GATE ok   REPORTS XLSX
GATE ok   EMAIL SENDING
GATE ok   EMAILS HONEST
GATE ok   EMAILS PAGE
GATE ok   EMAILS PARITY
GATE ok   INVITE MAIL
GATE ok   NOTICES MAIL
GATE ok   PORTAL MAIL
GATE ok   TAX NOTICE
GATE ok   DATAROOM FLOW
GATE ok   DATAROOM MODEL
GATE ok   INBOX MODEL
GATE ok   MESSAGES FLOW
GATE ok   NDA ESIGN
GATE ok   HONEST 14
GATE ok   RECORD EXPORT
GATE ok   ROOM SERVER FLOW
GATE ok   SERVER FLOW
GATE ok   WATERMARK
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
GATE ok   ACH FLOW
GATE FAIL ACH LEAK
GATE ok   FILE RECORD
GATE ok   HOLIDAYS
GATE ok   INVESTOR FLOW
GATE FAIL MOBILE SYNC
GATE ok   NACHA BUILD
GATE ok   PAYEES
GATE ok   PAYOUTS FLOW
GATE ok   POSTING RETURNS
GATE ok   INDEPENDENT READER
GATE ok   RETURNS FLOW
GATE ok   RETURNS MATCH
GATE ok   RETURNS READ
GATE ok   WALK16
GATE FAIL PHONE LAYOUT DESKTOP vs base
GATE ok   BRAND MARKS
GATE ok   CONSOLE FRAME
GATE ok   CONSOLE PAGES LOOK
GATE ok   ESIGN LOOK
GATE ok   FLOWS LOOK
GATE ok   FOUNDATION LOOK
GATE ok   INVESTOR FRAME
GATE ok   INVESTOR PAGES LOOK
GATE ok   REPORTS LOOK
GATE ok   OFFERINGS PAGE
GATE ok   SAME SCREENS
GATE ok   ASSETS19
GATE ok   BLOCKS19
GATE FAIL BRAND19
GATE ok   CONTENT19
GATE FAIL EDITOR19
GATE ok   FLOWS19
GATE ok   FONTS19
GATE ok   FRAME19
GATE ok   GALLERY19
GATE ok   GUIDE19
GATE FAIL LAYOUT ATRIUM
GATE ok   LAYOUT BENTO
GATE ok   LAYOUT CINEMATIC
GATE ok   LAYOUT GALLERY
GATE ok   LAYOUT MONOLITH
GATE ok   LAYOUT NIGHT DESK
GATE ok   LAYOUT PRIVATE OFFICE
GATE ok   LAYOUT QUARTERLY
GATE ok   LAYOUT SPLIT SCREEN
GATE ok   LAYOUT TIMELINE
GATE ok   LAYOUTS19
GATE ok   MANAGED SAME 19
GATE ok   PAGESADMIN19
GATE ok   PICTURES19
GATE ok   RETIRE19
GATE ok   ROLES19
GATE FAIL PREVIEW19
GATE ok   SETTINGS19
GATE ok   SIGNIN19
GATE FAIL STUDIO19
GATE ok   SURFACES19
GATE ok   TEAM19
GATE ok   UPDATEPICS19
GATE ok   VARIANTS19
GATE ok   STATUS MATH
GATE ok   OWN FONTS
GATE FAIL SLOPLINT19 (files: 37): SLOPLINT19: FAIL (files: 37) - assets/css/layout-bento.css assets/css/layout-nightdesk.css assets/css/layout-office.css
GATE_EXIT=1
```

## Re-checks after the gate (last lines)
On 24de6cfd unless noted:
```
ACH LEAK --case outputs (P16_GATE_OUT=the gate folder): ACH LEAK: PASS (cases run: 1)
mobile-sync.js: MOBILE SYNC: PASS (cases run: 3)
brand19.js --case mobile: BRAND19: PASS (cases run: 1)
editor19 marker: // last "EDITOR19: PASS (parts run: 10)"  gate last: EDITOR19: PASS (parts run: 10)
seeit19 marker: // last "PREVIEW19: PASS (parts run: 8)"  gate last: PREVIEW19: PASS (parts run: 8)
studio19 marker: // last "STUDIO19: PASS (parts run: 10)"  gate last: STUDIO19: PASS (parts run: 10)
phone-layout.js (4 desktop parts, PHONE_LAYOUT_18=1 PHONE_LAYOUT_19=1, the gate's base geometry): PHONE LAYOUT: PASS (parts run: 4)
layout-atrium.js: LAYOUT ATRIUM: PASS (parts run: 3)  (849 PASS / 0 FAIL)
same-screens.js: SAME SCREENS: PASS (parts run: 11)
layouts19.js --layouts atrium: LAYOUTS19: PASS (parts run: 6)  (1249 PASS / 0 FAIL)
```
LAYOUTS19: the other nine layouts were judged by the gate run on deaf145f: `LAYOUTS19: PASS (parts run: 6)`, 12497 PASS / 0 FAIL (own 60, screens 11640, photos 260, facts 310, honours 142, contrast 85); the only web change since is the one Atrium line.

## Post-gate steps (last lines)
```
build.py (24de6cfd): built /tmp/claude-0/s/027239287577/scratchpad/re/preview: page + 594 files; css 
walk19, all parts, WALK19_PREVIEW=24de6cfd build: WALK19: FAIL (parts run: 8) - preview   (2999 PASS / 2 FAIL)
build.py (72ea8fa0, page starts <meta charset="utf-8">): page + 594 files
walk19 --only preview, WALK19_PREVIEW=72ea8fa0 build: WALK19: FAIL (parts run: 1) - preview   (78 PASS / 1 FAIL, 0 pageerror)
shots19.js --screens studio-preview --layouts <all ten>: SHOTS19: PASS (screens: 1)   (20 PASS / 0 FAIL, 40 PNGs, not committed)
```
walk19 parts other than preview (24de6cfd build run): sponsor-b, sponsor-a, investor-b, investor-a, dark, garish, uploads all passed (the run's only FAIL lines are the two preview lines above).
Screenshots stay in the session scratchpad; none committed.
