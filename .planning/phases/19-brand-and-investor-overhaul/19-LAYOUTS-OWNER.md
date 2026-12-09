# 19 Layouts: the owner's check

Owner check pending. Nothing in this file is approved. The ten layouts are not ready until the owner has walked Task 3
below on his iPhone and desktop and answered.

Tree checked: wip/19-42 at 8ce7ac6f (integration w11, final tree 025ae47b merged). PRE19 = bd6a7ed0.

## Failures (first)

1. **REAL FIRM (9): caused by the layout work (Private Office, the default layout).**
   The last line is `REAL FIRM: FAIL (parts run: 9) - documents-desktop, documents-phone`. The failing check line is
   `Home prints no maturity, no 1900 and no "Matured" for the offering :: {"toExit":[],"found":""}`. It fails again on
   8ce7ac6f and passes on 4ff8b4f (the tree before the first layout merge).
   Cause: Private Office's Home draws each investment with the shared card (`<dt>Time to exit</dt>`, layouts.js:278),
   not today's `td[data-label="Time to exit"]`, so the check finds 0 cells. The page shows no 1900, no "Matured" and no
   maturity; the failure is in how the check finds the cell. Reported to the orchestrator first; the fix is on
   wip/fix-gate19a (the check reads the layout's Time to exit).
2. **PREVIEW19 (19-15): not classified; the layouts may be involved.**
   The last line is `PREVIEW19: FAIL (parts run: 7) - grid, open, preview-as, readonly, live, floors`. It is the same on
   a rerun on 8ce7ac6f and on 4ff8b4f. On both trees the browser throws the same script errors (`Cannot read
   properties of undefined (reading 'esc')` at app.js:14).
   - On 4ff8b4f, `grid` times out before reaching its header lines.
   - On 8ce7ac6f, `grid` runs further and finds every preview tile without the draft's graphite header class (`"hc":""`).
     For example: `grid desktop Home: the investor frame with the draft's graphite header and square corners ::
     {"hc":"","radius":"4px","route":"overview"}`.
   So the comparison cannot show whether the layouts dropped the header class from the previews. Handed to the
   orchestrator for 19-15's owner.
3. **The gate did not run as one uninterrupted run.** A container restart (about 23:35 UTC, 2026-12-08) killed gate19
   after 6 h 27 m, at layouts19.js, before its GATE_EXIT line. Every step up to `GATE ok   LAYOUT TIMELINE` is in
   gate.txt. The steps it had not reached were run afterwards one by one, with gate19.sh's own check settings (the same
   base tree, P19_BASE_COMMIT and P18_BASE_COMMIT = bd6a7ed0). Their lines are under "The gate, finished step by step"
   below. Two more restarts (about 00:40 and 03:15 UTC, 2026-12-09) cut that run, and the lost checks were run again. After
   the third, LAYOUTS19 ran in two parts (`--only screens` and `--only own,photos,facts,honours,contrast`). Passed parts
   were reused across runs, as 19-40 ran it. The
   orchestrator will run one uninterrupted gate19 on the final integration tree.
4. **Sixteen other GATE FAIL lines of the gate run, not caused by the layouts.** Each was run again on 4ff8b4f (19-43 merged, no layout
   yet, the same check files) to sort it. All were reported to the orchestrator, which assigned the fixes
   ($O/gate-unmerged.txt):
   - WALK3 FIXES (9) `- headings-phone, headings-desktop`: 19-23's guide trim (b2d47e0b) removed the three guide lines
     `"Form D" / "EDGAR access" / "State filings" under an offering`. Passes on 4ff8b4f. Fix: wip/fix-gate19a.
   - PHONE LAYOUT DESKTOP vs base `- sample-desktop, firms-desktop, owner-desktop`: the console Brand screen lost 34
     controls of the base screen (first "Upload image") when the Studio replaced it. Fails identically on 4ff8b4f. Fix:
     wip/fix-gate19a.
   - SAME SCREENS (phase 18, 11 parts) `- console-desktop, console-phone, dialogs-desktop, dialogs-phone`:
     - console: the Brand screen's line 2 is now the Studio's sentence.
     - dialogs: three U.dialog calls (pagecreator.js:991 and :1079, pagesadmin.js:377) have no DIALOGS row, and a
       data-room line lost a doubled period ("L.P.." to "L.P.").
     The dialogs parts fail on 4ff8b4f too. Fix: wip/fix-gate19a and the owners of 19-17/19-18.
   - FLOWS LOOK `- dialogs-desktop, dialogs-phone`: `every U.dialog call site measured: 55 of 58`, the same three
     calls. Passes on 4ff8b4f.
   - PHASE15 HONEST (6) `- sentences, demo-line, no-request, white-label, sizes` (the walk hits a null click) and NDA
     ESIGN `- managed`: both fail identically on 4ff8b4f. Fix: wip/fix-gate19b.
   - ACH LEAK `- checks`: one routing-shaped number in a phase-13 check file unchanged since PRE19; fails on 4ff8b4f.
     Fix: wip/fix-gate19b.
   - MESSAGES FLOW (7), HONEST 14 (6), ROLES FLOW (7): fail only in the reference step, which runs them against the
     PRE19 base tree or without P15_BASE. The phase-14 and phase-15 steps of the same gate pass all three. Check setup,
     not the product. Fix: wip/fix-gate19b.
   - SERVER FLOW `- broadcast` (phase-14 step): a one-off. The reference step of the same gate passed it, and reruns
     pass on 8ce7ac6f and on 4ff8b4f.
   - CSP PAGES `- console-webkit, portal-webkit`: WebKit is not installed here (known).
   - TWO PERSONS, MEASURE, AGREEMENT NAME: in the gate their test data was absent from this container. With the data
     placed in scratch (never committed):
     - `AGREEMENT NAME: PASS`
     - `TWO PERSONS: FAIL - persons` and `MEASURE: FAIL` (a stored hash and a stored fingerprint differ). Both fail
       identically on 4ff8b4f. They concern the agreement reader and are on hold for the owner.
5. **Two more lines from the step-by-step finish:**
   - PAGESADMIN19 `- custom-add` (script errors in app.js while the page loaded): a one-off. A rerun on 8ce7ac6f gives
     `PAGESADMIN19: PASS (parts run: 8)`.
   - SIGNIN19 `- variants`: the two known Private Office lines (`office right-paper` and `office above-plate`). They wait
     on owner question (3), which is being built (19-45 to 19-50).
6. **SLOPLINT19 `FAIL (files: 10)`** on layout-*.css: bento WARN 0->4, nightdesk 0->5, office 0->13. These are the
   owner-accepted slate swatches (rule 74), kept by his default and not fixed here. The same three files fail the
   gate's SLOPLINT19 over all 36 changed stylesheets. Raw sloplint also prints one F7 "same container recipe" WARN in
   layout-bento.css (:131) and one in layout-office.css (:145), which SLOPLINT19 does not count.
7. **Notes the owner will see in the pack:**
   - On phone pictures, the demo's sponsor and role switcher covers the top of the screen (about 30% of the 844px
     height on sign-in). shots19.js does not hide it; the layouts' own checks do.
   - Night Desk's 21-screen set is its light variant, because the sample's Appearance is Light. Only its dark set
     matches mockup p.
   - build.py did not change the preview's reset key: the page holds `'b14-0f8741a'` and build.py replaces only
     `fresh-<n>`. A phone that opened an older preview keeps its old sample data until it is reset by hand.

## The gate (gate19.sh on 8ce7ac6f, $O/gate19/gate.txt, verbatim up to the restart)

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
GATE FAIL REAL FIRM (9)
GATE ok   SIGNING DOCUMENTS (8)
GATE ok   PHONE LAYOUT (8)
GATE ok   RECORD AND LOST AGREEMENT (7)
GATE ok   SCREEN EDGES (5)
GATE FAIL WALK3 FIXES (9)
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
GATE FAIL MESSAGES FLOW (7)
GATE ok   DATAROOM FLOW (8)
GATE ok   SERVER FLOW (6)
GATE ok   ROOM SERVER FLOW (6)
GATE FAIL HONEST 14 (6)
GATE ok   SIGNIN FLOW (6)
GATE FAIL ROLES FLOW (7)
GATE ok   INVESTOR SIGNIN (7)
GATE FAIL PHASE15 HONEST (6)
GATE ok   base is an ancestor of HEAD and HEAD moved
GATE ok   signing: base and plan each have PASS lines
GATE ok   signing: no FAIL the base lacks
GATE ok   record: base and plan each have PASS lines
GATE ok   record: no FAIL the base lacks
GATE ok   server tests 716 = base 676 + 40 declared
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
GATE FAIL NDA ESIGN
  nda-esign.js: the last line should be: NDA ESIGN: PASS (parts run: 5)
  nda-esign.js: the last line was:       NDA ESIGN: FAIL (parts run: 5) - managed
GATE ok   HONEST 14
GATE ok   RECORD EXPORT
GATE ok   ROOM SERVER FLOW
GATE FAIL SERVER FLOW
  server-flow.js: the last line should be: SERVER FLOW: PASS (parts run: 6)
  server-flow.js: the last line was:       SERVER FLOW: FAIL (parts run: 6) - broadcast
GATE ok   WATERMARK
GATE ok   CLOSING FLOW
GATE FAIL CSP PAGES
  csp-pages.js: the last line should be: CSP PAGES: PASS (parts run: 4)
  csp-pages.js: the last line was:       CSP PAGES: FAIL (parts run: 4) - console-webkit, portal-webkit
GATE ok   INVESTOR SIGNIN
GATE ok   INVESTOR VIEW
GATE ok   PAGES
GATE FAIL PHASE15 HONEST
  phase15-honest.js: the last line should be: PHASE15 HONEST: PASS (parts run: 6)
  phase15-honest.js: the last line was:       PHASE15 HONEST: FAIL (parts run: 6) - sentences, demo-line, no-request, white-label, sizes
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
  ach-leak.js: the last line should be: ACH LEAK: PASS (cases run: 8)
  ach-leak.js: the last line was:       ACH LEAK: FAIL (cases run: 8) - checks
GATE ok   FILE RECORD
GATE ok   HOLIDAYS
GATE ok   INVESTOR FLOW
GATE ok   MOBILE SYNC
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
  phone-layout.js against the base: the last line should be: PHONE LAYOUT: PASS (parts run: 4)
  phone-layout.js against the base: the last line was:       PHONE LAYOUT: FAIL (parts run: 4) - sample-desktop, firms-desktop, owner-desktop (base run: PHONE LAYOUT: PASS (parts run: 4))
GATE ok   BRAND MARKS
GATE ok   CONSOLE FRAME
GATE ok   CONSOLE PAGES LOOK
GATE ok   ESIGN LOOK
GATE FAIL FLOWS LOOK
  look-flows.js: the last line should be: FLOWS LOOK: PASS (parts run: 6)
  look-flows.js: the last line was:       FLOWS LOOK: FAIL (parts run: 6) - dialogs-desktop, dialogs-phone
GATE ok   FOUNDATION LOOK
GATE ok   INVESTOR FRAME
GATE ok   INVESTOR PAGES LOOK
GATE ok   REPORTS LOOK
NOTE offerings-page.js runs against its own base (P18_BASE and P18_BASE_COMMIT unset)
GATE ok   OFFERINGS PAGE
GATE FAIL SAME SCREENS
  same-screens.js: the last line should be: SAME SCREENS: PASS (parts run: 11)
  same-screens.js: the last line was:       SAME SCREENS: FAIL (parts run: 11) - console-desktop, console-phone, dialogs-desktop, dialogs-phone
GATE ok   ASSETS19
GATE ok   BLOCKS19
GATE ok   BRAND19
GATE ok   EDITOR19
GATE ok   FLOWS19
GATE ok   FONTS19
GATE ok   FRAME19
GATE ok   GUIDE19
GATE ok   LAYOUT ATRIUM
GATE ok   LAYOUT BENTO
GATE ok   LAYOUT CINEMATIC
GATE ok   LAYOUT GALLERY
GATE ok   LAYOUT MONOLITH
GATE ok   LAYOUT NIGHT DESK
GATE ok   LAYOUT PRIVATE OFFICE
GATE ok   LAYOUT QUARTERLY
GATE ok   LAYOUT SPLIT SCREEN
GATE ok   LAYOUT TIMELINE
```

## The gate, finished step by step (gate19.sh's check settings, after the restart)

```
GATE ok   MANAGED SAME 19
GATE ok   PICTURES19
GATE ok   ROLES19
GATE ok   SETTINGS19
GATE ok   STUDIO19
STATUS MATH -> STATUS MATH: PASS (cases run: 13)
OWN FONTS -> OWN FONTS: PASS (parts run: 9)
SLOPLINT19 rc=1 -> SLOPLINT19: FAIL (files: 36) - assets/css/layout-bento.css assets/css/layout-nightdesk.css assets/css/layout-office.css
layouts19 --only screens: LAYOUTS19: PASS (parts run: 1)
layouts19 --only own,photos,facts,honours,contrast: LAYOUTS19: PASS (parts run: 5)
GATE FAIL PAGESADMIN19
  pagesadmin19.js: the last line should be: PAGESADMIN19: PASS (parts run: 8)
  pagesadmin19.js: the last line was:       PAGESADMIN19: FAIL (parts run: 8) - custom-add
GATE ok   RETIRE19
GATE FAIL PREVIEW19
  seeit19.js: the last line should be: PREVIEW19: PASS (parts run: 7)
  seeit19.js: the last line was:       PREVIEW19: FAIL (parts run: 7) - grid, open, preview-as, readonly, live, floors
GATE FAIL SIGNIN19
  signin19.js: the last line should be: SIGNIN19: PASS (parts run: 4)
  signin19.js: the last line was:       SIGNIN19: FAIL (parts run: 4) - variants
GATE ok   SURFACES19
```

## Task 1's other checks (8ce7ac6f)

```
SAME SCREENS --only investor-desktop,investor-phone, P19_LAYOUT=office: SAME SCREENS: PASS (parts run: 2)
SAME SCREENS --only investor-desktop,investor-phone, P19_LAYOUT=cinematic: SAME SCREENS: PASS (parts run: 2)
SAME SCREENS --only investor-desktop,investor-phone, P19_LAYOUT=bento: SAME SCREENS: PASS (parts run: 2)
SAME SCREENS --only investor-desktop,investor-phone, P19_LAYOUT=quarterly: SAME SCREENS: PASS (parts run: 2)
SAME SCREENS --only investor-desktop,investor-phone, P19_LAYOUT=split: SAME SCREENS: PASS (parts run: 2)
SAME SCREENS --only investor-desktop,investor-phone, P19_LAYOUT=monolith: SAME SCREENS: PASS (parts run: 2)
SAME SCREENS --only investor-desktop,investor-phone, P19_LAYOUT=atrium: SAME SCREENS: PASS (parts run: 2)
SAME SCREENS --only investor-desktop,investor-phone, P19_LAYOUT=gallery: SAME SCREENS: PASS (parts run: 2)
SAME SCREENS --only investor-desktop,investor-phone, P19_LAYOUT=nightdesk: SAME SCREENS: PASS (parts run: 2)
SAME SCREENS --only investor-desktop,investor-phone, P19_LAYOUT=timeline: SAME SCREENS: PASS (parts run: 2)
MANAGED SAME 19: in the step-by-step lines above
SLOPLINT19 assets/css/layout-atrium.css FAIL 0->0 REFLEX 0->0 WARN 0->0 (not in the baseline)
SLOPLINT19 assets/css/layout-bento.css FAIL 0->0 REFLEX 0->0 WARN 0->4 (not in the baseline) - worse: WARN
SLOPLINT19 assets/css/layout-cinematic.css FAIL 0->0 REFLEX 0->0 WARN 0->0 (not in the baseline)
SLOPLINT19 assets/css/layout-gallery.css FAIL 0->0 REFLEX 0->0 WARN 0->0 (not in the baseline)
SLOPLINT19 assets/css/layout-monolith.css FAIL 0->0 REFLEX 0->0 WARN 0->0 (not in the baseline)
SLOPLINT19 assets/css/layout-nightdesk.css FAIL 0->0 REFLEX 0->0 WARN 0->5 (not in the baseline) - worse: WARN
SLOPLINT19 assets/css/layout-office.css FAIL 0->0 REFLEX 0->0 WARN 0->13 (not in the baseline) - worse: WARN
SLOPLINT19 assets/css/layout-quarterly.css FAIL 0->0 REFLEX 0->0 WARN 0->0 (not in the baseline)
SLOPLINT19 assets/css/layout-split.css FAIL 0->0 REFLEX 0->0 WARN 0->0 (not in the baseline)
SLOPLINT19 assets/css/layout-timeline.css FAIL 0->0 REFLEX 0->0 WARN 0->0 (not in the baseline)
SLOPLINT19: FAIL (files: 10) - assets/css/layout-bento.css assets/css/layout-nightdesk.css assets/css/layout-office.css
investor19.css: SLOPLINT19: PASS (files: 1)
git diff --quiet bd6a7ed0 HEAD -- index.html: index.html identical to PRE19
server tests: GATE ok   server tests # fail 0; GATE ok   server tests 716 = base 676 + 40 declared
AGREEMENT NAME: PASS; TWO PERSONS: FAIL - persons; MEASURE: FAIL (with their data placed in scratch; see Failures 4)
```

## The owner pack

- Index: `/tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad/exec-19-42/owner/index.html` (plain HTML, no script). It opens with "Not approved yet: every screen except Home was drawn from the Home mockup".
- `OWNER PACK19: PASS (layouts: 10, pictures: 544)` (owner-pack19.js on 8ce7ac6f, 69 minutes). For each of the ten layouts: 21 screens at phone and desktop with photos; Home, Investments and sign-in in dark; Home and sign-in without photos; each Home beside its mockup (h to q) at the same size. Plus the Studio's Theme and Brand assets screens (whole page).
- The index itself was opened at 1280 and 390: `/tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad/exec-19-42/owner/index-desktop.png`, `/tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad/exec-19-42/owner/index-phone.png` (0 page errors, 0 broken pictures, 0 sideways scroll).
- RED, on 4ff8b4f (every Home the stub): `OWNER PACK19: FAIL (layouts: 0, pictures: 20) - office stub, cinematic stub, bento stub, quarterly stub, split stub, monolith stub, atrium stub, gallery stub, nightdesk stub, timeline stub, 524 pictures missing`.
- To redo on the final tree: `NODE_PATH=$(npm root -g) P6_OUT=<dir> P6_SHOTS=<dir> bash .planning/tools/heavy.sh node .planning/phases/19-brand-and-investor-overhaul/checks/owner-pack19.js --out <dir>/owner`.

## The preview (for the orchestrator to publish)

- Folder: `/tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad/exec-19-42/preview` (594 files: the 592 its files.txt lists, plus diy-portal.html and files.txt), built from 8ce7ac6f with `python3 .planning/tools/preview/build.py /tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad/exec-19-42/preview fresh-19`.
- Opened locally (sign-in and Home, desktop and phone) under Cinematic, Quarterly and Night Desk:

```
PASS signin-cinematic-desktop: body lay lay-cinematic lay-hc-graphite, --lay-key cinematic, outside requests 0, page errors 0
PASS signin-cinematic-phone: body lay lay-cinematic lay-hc-graphite, --lay-key cinematic, outside requests 0, page errors 0
PASS home-cinematic-desktop: body lay lay-cinematic lay-hc-graphite, --lay-key cinematic, outside requests 0, page errors 0
PASS home-cinematic-phone: body lay lay-cinematic lay-hc-graphite, --lay-key cinematic, outside requests 0, page errors 0
PASS signin-quarterly-desktop: body lay lay-quarterly, --lay-key quarterly, outside requests 0, page errors 0
PASS signin-quarterly-phone: body lay lay-quarterly, --lay-key quarterly, outside requests 0, page errors 0
PASS home-quarterly-desktop: body lay lay-quarterly, --lay-key quarterly, outside requests 0, page errors 0
PASS home-quarterly-phone: body lay lay-quarterly, --lay-key quarterly, outside requests 0, page errors 0
PASS signin-nightdesk-desktop: body lay lay-nightdesk lay-hc-graphite, --lay-key nightdesk, outside requests 0, page errors 0
PASS signin-nightdesk-phone: body lay lay-nightdesk lay-hc-graphite, --lay-key nightdesk, outside requests 0, page errors 0
PASS home-nightdesk-desktop: body lay lay-nightdesk lay-hc-graphite, --lay-key nightdesk, outside requests 0, page errors 0
PASS home-nightdesk-phone: body lay lay-nightdesk lay-hc-graphite, --lay-key nightdesk, outside requests 0, page errors 0
PREVIEW CHECK: PASS (12 of 12)
```
- The reset key is not bumped (Failures 5).

## The owner's steps (Task 3, verbatim)

```
On the iPhone, in the published preview, then on a desktop if at hand:
1. Brand Studio › Theme › Layout: the ten cards, each with its drawing and name; pick Cinematic and Preview as an investor.
2. Brand assets: your Home cover photo and one photo for each investment (Investment photos); Preview again.
3. As the investor in Cinematic: sign-in, Home, Investments, one investment, subscribe, Distributions, Documents, Updates, Messages, Account.
4. Back in Theme › Layout, try each of the other nine (Private Office, Bento, Quarterly, Split Screen, Monolith, Atrium, Gallery, Night Desk, Timeline) and look at Home and at least one other page in each.
5. Change the brand colour and the typeface; switch Appearance to Dark; change Header color on Private Office or Bento; see which layouts take them (the Studio says "{Layout} sets this." for the controls a layout sets itself).
6. Remove the Home cover: each layout's Home has no empty grey block.
7. The owner pack (index page) for every screen at both sizes, each Home beside its mockup.
8. Say which layouts to keep, which to change and how, and answer the open questions listed in 19-LAYOUTS-OWNER.md.
```

## Differences from the mockups, by layout

### All layouts

No SUMMARY among 19-26..19-31, 19-43 and 19-44 reports a difference from a mockup. Where these files do mention the mockups, they report agreement:
- 19-26 took the weights and tracking from the mockups ("Weight and tracking: my reading"; 19-26-SUMMARY, Failures... item 8).
- 19-26 found the L2 grounds "no difference from the plan's values" (19-26-SUMMARY, L2 grounds).
- 19-29 notes that office shows no cover because mockup h has none (19-29-SUMMARY, Deviations 7).

The cross-layout items below change what layouts draw. Their SUMMARYs do not call them mockup differences:
- Figures go in the face of the pair that has tabular figures: "Bento in Inter (Playfair has none), Quarterly in Cormorant Garamond (Libre Baskerville has none). Atrium has no such face." **[mockup not named in the item]** (19-27-SUMMARY, Tabular figures)
- Header controls (P5 control ruling): Header color is drawn only by the four layouts with a header surface (office, cinematic, bento, nightdesk). Header shape is set by every layout. "A control a layout sets is not drawn; its line stands in its place. The planner read this from the mockups; it is an open question for the owner." (19-30-SUMMARY, P5 control ruling)
- "lookOf's phoneNav falls back to 'strip', not layoutOf's 'menu'"; "If the owner wants Menu (L4's default), that is a separate change". **[mockup not named in the item]** (19-31-SUMMARY, Deviations 1)
- Logo on a light mast: with Header color White on office, cinematic or nightdesk, "I kept the light lockup there" (the plan said dark when the mast is 'dark'). **[mockup not named in the item]** (19-43-SUMMARY, Deviations 1)
- 19-43 pictures of the stubs only: "Both stubs draw today's B look with the layout's own type pair". **[mockup not named in the item]** (19-43-SUMMARY, Owner pictures)

Five patterns recur across the layout plans. Each is listed again under every layout that reports it:
- Today's Portfolio heading and ladder are kept on Home, although the mockup has neither.
- Today's total sentence is kept whole, and the mockup's "as of" moves to the heading.
- Lining tabular figures replace the mockup's old-style digits.
- The mast has two rows at desktop.
- The sponsor's Header color is honoured.

### office (19-32, Private Office, mockup h): 8 bullets
1. Header color. The rail takes the sponsor's Header color and "the top bar stays white (the mockup)". At 1024 and under, "the header bar takes the rail's colour"; "the mockup's phone top bar is white". Graphite (the sample's colour) equals the layout's own navy, so the default draws the mockup. Brand color draws the brand band and White draws the white surface. (19-32-SUMMARY, Deviations 1)
2. "the Portfolio heading with 'View investments' and today's ladder sit in the overview above the allocation bar (the mockup has neither)". (19-32-SUMMARY, Deviations 3)
3. The total's sentence "Total value $702,153, 1.40x the amount contributed." stays under the large total (the mockup has "1.40x the amount contributed, as of ..."). "As of December 7, 2026" stays in the heading. (19-32-SUMMARY, Deviations 3)
4. "The mockup's sub-heading 'Current value by investment' is not drawn (not a portal word); the bar's role=img label carries it". (19-32-SUMMARY, Deviations 3)
5. Photo sizes: desktop 88x66 ("the mockup's 4:3; the plan's '88px square' read as 88px wide"); phone 72x56 ("the mockup's 72x54 fails LAYOUTS19's 56px short side"). (19-32-SUMMARY, Deviations 4)
6. Figures on holding rows: "15px in 6.25rem columns (the mockup: 16px, 6.5rem)", because today's figures carry cents and squeezed the names to five lines at 1280. (19-32-SUMMARY, Deviations 5)
7. "Time to exit keeps today's label and progress bar on one line across the row, under the name." **[mockup not named in the item]** (19-32-SUMMARY, Deviations 6)
8. "Allocation colours follow the plan's L5 text (first segment --lay-accent, second --lay-accent-2, then hatched navy), not the mockup's order (navy, gold, slate)." (19-32-SUMMARY, Deviations 7)

Not counted (the items do not name the mockup and change no words or position): Deviations 2, the investor-relations line in the rail is the footer's support row ("Same words"); Deviations 8, "1.40x" takes --lay-fig-accent ("the accent on white, ink in dark").

### cinematic (19-33, mockup i): 6 bullets
1. "Two-row mast at desktop. The mockup draws one row: lockup, tabs, Ask, Sign out." Today's header also holds the investor's name and account and a 280px Ask, which do not fit one row; "The tabs are underlined in the accent." (19-33-SUMMARY, Deviations 1)
2. "Header color White is honoured, not onyx." On every page but Home the mast takes the sponsor's Header color. The layout's onyx shows "only where no Header color class applies"; Kestrel Bay stores Graphite, "so its mast is dark in the pictures". (19-33-SUMMARY, Deviations 2)
3. "The ladder and the Portfolio head are kept in the statement. The mockup has neither". (19-33-SUMMARY, Deviations 4)
4. "The scrims are darker than the mockup's (0.88 against the mockup's 0.78)", so that text over white photos meets 4.5:1. (19-33-SUMMARY, Deviations 5)
5. "'As of {date}' is a line under the account, not in the total's note". (19-33-SUMMARY, Deviations 6)
6. "Figures use lining tabular numerals (L8), where the mockup's Cormorant uses old-style." (19-33-SUMMARY, Deviations 7)

Not counted here (a defect in frame.js, listed under Failures and open items): Deviations 3, uploaded image logos on Home.

### bento (19-34, mockup j): 9 bullets (section titled "Deviations from the mockup and why")
1. "Header color is honoured, so the Kestrel Bay sample (Graphite) draws a graphite bar, not the mockup's translucent grey one." With White, the bar is white and the current tab is the mockup's ink pill. (19-34-SUMMARY, Deviations 1)
2. "The investor's name and account stay in the mast (the mockup shows Sign out only)". The bar is one row only from 1280 up, and the tabs take a second row under 1280. (19-34-SUMMARY, Deviations 2)
3. "Portfolio's head ('Portfolio', 'View investments') and the ladder sit in the figures tile; 'Investments' / 'All investments' sit above the investment tiles". (19-34-SUMMARY, Deviations 3)
4. "The total tile is 34rem high (mockup 15rem minimum, about 27rem drawn)"; "in the mockup itself the first investment tile is larger than the total". (19-34-SUMMARY, Deviations 4)
5. The total's sentence is today's one line, styled as label, 72px figure and note. "The mockup's 'as of' date sits at the greeting's right". (19-34-SUMMARY, Deviations 5)
6. With no open offerings, Latest updates spans the board and the firm tile sits beside Recent documents ("as in the mockup"). Dense placement means the firm tile is seen first while the keyboard reaches Latest updates first: "'focus order matches visual order': not met on that one desktop row." (19-34-SUMMARY, Deviations 6)
7. Investment tiles keep today's figure order (Invested, Distributions, Value) and put the hold bar above Time to exit's text; "the mockup lists Value first". (19-34-SUMMARY, Deviations 7)
8. "The page column is the mockup's 76rem (j.css), set as `--container` on `.ip` and `.pt-auth` in this layout only." (19-34-SUMMARY, Deviations 8)
9. "Tile padding follows Density (Standard 28px, the mockup's; Compact 20px; Generous 36px)." (19-34-SUMMARY, Deviations 9)

### quarterly (19-35, mockup k): 11 bullets
1. "Latest updates use P.updates, not P.posts". Each investment's photo goes inside its story link. "Story photos load eagerly". **[mockup not named in the item]** (19-35-SUMMARY, Deviations 1)
2. "Contents numbers are a CSS counter", not P.investments' text: "Visually identical; screen readers no longer hear '01', which was aria-hidden anyway." **[mockup not named in the item]** (19-35-SUMMARY, Deviations 2)
3. "Arrangement follows the plan's text where it differs from the mockup: the contents span the full width and the firm sits beside Recent documents (mockup: contents beside the firm, updates beside documents)." (19-35-SUMMARY, Deviations 3)
4. The Portfolio heading with View investments heads the column, "the ladder sits under the total", and "a kicker 'Investments' above 'In this account' keeps today's heading line". (19-35-SUMMARY, Deviations 3)
5. "Ask me anything takes the mockup's dateline place (left of the nameplate); the investor's name and Sign out on the right." (19-35-SUMMARY, Deviations 3)
6. The total: "$702,153" large, then "Total value, 1.40x the amount contributed."; "The mockup's 'as of' line is the heading's As of." (19-35-SUMMARY, Deviations 4)
7. "Figures are lining tabular digits (L8). The mockup shows old-style digits only because its `font:` shorthand reset its own `lining-nums tabular-nums`." (19-35-SUMMARY, Deviations 5)
8. "P.offerings omitted for a new subscriber" (P.newSubscriber already draws them). **[mockup not named in the item]** (19-35-SUMMARY, Deviations 6)
9. "The 1024 width (not drawn in the mockup) follows k.css's ≤64rem rule: lead in two columns, the column under it with the four figures in a row." (19-35-SUMMARY, Deviations 7)
10. The sample stores phoneNav 'strip': "on phones the nameplate row is the lockup and Ask me anything, the strip under the double rule." **[mockup not named in the item]** (19-35-SUMMARY, Deviations 8)
11. Sign-in without a picture: the portal draws its own default artwork, so the no-picture arrangement (form alone, centred, 480px) applies only when signin.js draws no art; "the shot signin-quarterly-nophoto shows the default artwork beside the form." **[mockup not named in the item]** (19-35-SUMMARY, Deviations 9)

### split (19-36, Split Screen, mockup l): 8 bullets (Second round: "deviations 1-8 accepted")
1. "The ladder and the Portfolio heading on Home: the mockup has neither". They are drawn after the four figures "in the layout's vocabulary (thin tracks)". (19-36-SUMMARY, Deviations 1)
2. "The Investments heading words are written in layout-split.js ('Investments', 'All investments', href #investments), today's table heading". **[mockup not named in the item]** (19-36-SUMMARY, Deviations 2)
3. "ip-nopic on every investment: Split Screen draws no investment photo". **[mockup not named in the item]** (19-36-SUMMARY, Deviations 3)
4. "The empty branch omits P.offerings" (P.newSubscriber already holds them). **[mockup not named in the item]** (19-36-SUMMARY, Deviations 4)
5. "Sign-in 'left half' is 5/12 (as Home), not 1/2, so sign-in and Home rhyme." **[mockup not named in the item]** (19-36-SUMMARY, Deviations 5)
6. "Without a sponsor sign-in picture, signin.js draws its engraved pattern in the picture slot", so "'the form alone, centred' never arises on this tree". **[mockup not named in the item]** (19-36-SUMMARY, Deviations 6)
7. "Breakpoint: the one-column switch is at 900px (the frame's phone breakpoint), not the mockup's 768px". (19-36-SUMMARY, Deviations 7)
8. Home's fixed cover uses `:has()`; "without `:has()` the page falls back to the centred column with the cover at the top." **[mockup not named in the item]** (19-36-SUMMARY, Deviations 8)

### monolith (19-37, mockup m): 8 bullets
1. "The total is drawn twice: the enormous number (aria-hidden) and, under it, today's sentence". The mockup's label, number and "1.40x the amount contributed, as of ..." would split today's sentence. "The multiple is in the sponsor's colour, as the mockup's gold." (19-37-SUMMARY, Deviations 1)
2. "The Portfolio head ('Portfolio', 'View investments') and the ladder stay on Home, though the mockup has neither". The ladder is drawn "in black, the sponsor's colour and black stripes". The "Investments" head with "All investments" and each investment's time-to-exit bar ("a thin 64px line") also stay. (19-37-SUMMARY, Deviations 2)
3. "Each investment carries ip-nopic ... Monolith draws no investment photo". **[mockup not named in the item]** (19-37-SUMMARY, Deviations 3)
4. "Total letter-spacing -0.04em (mockup -0.05em)". (19-37-SUMMARY, Deviations 4)
5. "The desktop mast keeps two rows (lockup, Ask me anything, the investor; the tabs under), not the mockup's one row". (19-37-SUMMARY, Deviations 5)
6. "Sign-in 'firm's name set large above the form'": the form's own title ("Investor Portal") is set large instead; "the firm's name stays in the mast's lockup". **[mockup not named in the item]** (19-37-SUMMARY, Deviations 6)
7. "Links' underline stays in --lay-accent (investor19.css, L5), not the mockup's black; the current tab marker is black." (19-37-SUMMARY, Deviations 7)
8. "Home sections not in the mockup (Latest updates, offerings) are flat under a 2px rule". (19-37-SUMMARY, Deviations 8)

### atrium (19-38, mockup n): 5 bullets
1. Figures face: brand.js gives atrium `figures: "'Cormorant Garamond', Georgia, serif"`, and "With the sponsor's own type pair, figures fall back to that pair's display face." The cause is 19-27: neither Cinzel nor Josefin Sans has tabular figures. **[mockup not named in the item]** (19-38-SUMMARY, Deviations 1; 19-27-SUMMARY, Failures 1)
2. "Hero shows the total twice in effect": the "Total value" label and the large figure, then today's sentence. "The mockup's note '1.40x ... as of' is not drawn as such." (19-38-SUMMARY, Deviations 2)
3. "Today's ladder ... is kept under the figures, and each investment keeps its holding-period bar under 'Time to exit' ... The mockup has neither." (19-38-SUMMARY, Deviations 3)
4. "The mast puts Ask me anything at the left and the investor at the right of the centred lockup (the mockup has Ask and Sign out both at the right)". (19-38-SUMMARY, Deviations 4)
5. "Phone investment photos are full width (the plan), not the mockup's 18rem." (19-38-SUMMARY, Deviations 5)

### gallery (19-39, mockup o): 7 bullets
1. "Home keeps today's Portfolio heading, 'View investments' link and ladder (not in the mockup)". They are "Drawn quietly: a small muted label row and 8px ladder tracks above the figures' rule." (19-39-SUMMARY, Deviations 1)
2. "Investments heading is today's 'Investments' / 'All investments', not the mockup's 'Your investments'". (19-39-SUMMARY, Deviations 2)
3. "The total sentence is split, every character kept in order": a "Total value" label, the total in display type, "its comma kept small beside it", then "1.40x the amount contributed." ("the mockup's 'as of' sits under the account line as today"). (19-39-SUMMARY, Deviations 3)
4. "Card photos load eagerly (`loading="lazy"` -> `"eager"`)". **[mockup not named in the item]** (19-39-SUMMARY, Deviations 4)
5. "Mast keeps two rows (lockup, Ask me anything, the investor; tabs under), unfilled". **[mockup not named in the item]** (19-39-SUMMARY, Deviations 5)
6. "Time to exit keeps today's progress bar inside each card". **[mockup not named in the item]** (19-39-SUMMARY, Deviations 6)
7. "pnav-* qualifiers dropped ... the phone navigation rules apply to whichever navigation is drawn." **[mockup not named in the item]** (19-39-SUMMARY, Deviations 7)

### nightdesk (19-40, Night Desk, mockup p): 7 bullets
1. "Today's ladder and the Portfolio heading stay on Home (the mockup has neither)". Both sit in the main column under the top panel. (19-40-SUMMARY, Deviations 2)
2. The total line: today's sentence is kept whole and broken before each figure ("label / total / '1.40x the amount contributed.' with the sentence's comma small after the total"). "The mockup's 'as of' sits in the heading's own As of line." (19-40-SUMMARY, Deviations 3)
3. "Investment photos in the ledger": a sponsor who stores investment photos "gets today's 56px photo in the row (the mockup has no investment photo)." (19-40-SUMMARY, Deviations 4)
4. "Header color: the sample resolves to Graphite ... so the mast is brand.js's graphite band (a warm near-black), not the mockup's navy panel bar; White draws the mockup's bar. Not changed". (19-40-SUMMARY, Deviations 5)
5. "Ring colours are the sponsor's: Kestrel Bay's two colours step to two similar blues on the dark ground, so segments 1 and 2 differ less than the mockup's green and blue". (19-40-SUMMARY, Deviations 6)
6. "Ledgers on phones: name line, then the figures side by side ..., the time to exit under them: three lines for Home's table, not strictly two." **[mockup not named in the item]** (19-40-SUMMARY, Deviations 7)
7. "Muted #CBD5E1 per ruling N3 (equal to the second ink). Light variant: ink #0F172A, muted #334155, surface white." **[mockup not named in the item]** (19-40-SUMMARY, Deviations 8)

Not counted (a token-specificity fix; the orchestrator patches investor19.css at merge, listed under Failures and open items): Deviations 1, no `!important`.

### timeline (19-41, mockup q): 5 bullets
1. "Parts beyond the plan's list: P.notices, P.ladder, P.updates and today's Portfolio heading are drawn". "P.notices repeats the notice that is also the feed's first entry". The Second round resolved the repeat: "the feed skips a notice the banner already shows word for word (deviation 2 resolved)". **[mockup not named in the item]** (19-41-SUMMARY, Deviations 2; Second round)
2. "Update entries sit at the end of the feed": the sample's updates have no date, and "the mockup showed the dated Q3 reports with the photos near the top." The photos are drawn eagerly. (19-41-SUMMARY, Deviations 3)
3. "Sign-in's firm name in the summary column is not drawn": adding it needs signin.js. **[mockup not named in the item]** (19-41-SUMMARY, Deviations 4)
4. "Ask me anything is icon-only from 1200 to 1439px (the mockup's field from 1440)". (19-41-SUMMARY, Deviations 5)
5. The total: P.total's sentence is kept verbatim, "the first figure set at 48px on its own line, the multiple in --lay-accent; the mockup's 'as of' is the heading's As of line." (19-41-SUMMARY, Deviations 6)

Not counted (agrees with the mockup): Deviations 1, the feed holds what today's Home holds, "it is also exactly the mockup's feed".


## Open questions and the decisions taken for the owner (each a named constant he can change)

(1) recorded decisions (2026-12-08 05:08 UTC, no answer in 15 minutes, 19-CONTEXT.md): default layout 'office'
(NS.DEFAULT_LAYOUT); stored A -> Quarterly, B -> Private Office (LEGACY_LAYOUT); the sponsor's primary colour in place
of the mockups' gold (--lay-accent); the page creator kept, the layout setting the arrangement and the sponsor's blocks
between its sections and on custom pages;
(2) the controls (ruling P5): Header shape is set by every layout; Header color works only on the four layouts with a
header surface (office, cinematic, bento, nightdesk); Corners shape controls in all ten and Bento's tiles; Appearance
light/dark/system works in all ten, with a dark variant for the nine light layouts and a light variant for Night Desk
that he has not seen in a mockup;
(3) the features of the superseded 19-16 and 19-22 that are not built: offering gallery modes, the Team grid,
FIXED_VARIANTS, Documents by year, Distributions chart variants, the update picture, the SCREEN EDGES extension, compose
'content': being built (19-45 to 19-50);
(4) the Studio labels and notes and the new investor words; Monolith's greyscale cover; the photo slots each layout has;
Timeline's documents opened by their title; Split Screen's other pages as one centred column; Quarterly and Timeline
showing invested, distributions and time to exit that their mockups left out, and Atrium and Gallery showing the time
to exit that theirs left out; the Home ladder is replaced by each layout's own figure display; the default Home table
now shows each investment's photo and time to exit; the sponsor's blocks between the layout's sections on every
investor-frame page (ruling B4); every screen except Home derived from the Home mockup; Night Desk's muted text raised
from #94A3B8 to #CBD5E1 (slate-300) so it meets muted >= 8.3:1 (13.59:1 on #020617, 12.52:1 on #0E1223; the mockup's
#94A3B8 measures 7.87:1 and 7.25:1), a required difference (ruling N3).

Owner check pending.
