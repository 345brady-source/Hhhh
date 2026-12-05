---
phase: 18-ui-overhaul
plan: 03
status: in progress (evidence pasted as produced)
---

# Phase 18 Plan 03: sponsor brand on the regal frame (evidence log, in progress)

Start commit: e6e89912e1dd6e9c7e7b37a571d7ac98d887dc52 (wave 2 = own-fonts + 18-02, merged with main bc37ad71 holding 13-09).
Base server test count (O/base-count.txt, `npm --prefix server test` on the start commit): `# tests 623`, `# pass 623`, `# fail 0`.

## Evidence

### Task 1 RED (O/red-1.txt, start tree)

```
FAIL marks MARKS holds the 24 keys of §8 in order (5 now) :: ["monogram","wing","ridge","wave","arch"]
FAIL letters the six letter marks (...) draw 'KB' and 'HRX' as escaped upper-case text in the face given; the other 18 draw no text :: ["crest: no such mark", ...]
FAIL old brand.js exports markKey and a frozen OLD map equal to D-10's
FAIL old monogram, wing, ridge, wave and arch draw cartouche, chevrons, sunburst, rosette and portico :: ["monogram","wing","ridge","wave","arch"]
FAIL old markKey('no-such-mark') is 'cartouche' and its body is cartouche's (PC-18-03-3) :: (no markKey)
PASS old tenants.js stores the start tree's logo keys (stored data not rewritten)
FAIL new none of the 24 bodies equals or contains an element or path of the five old bodies :: ["crest: no such mark", ...]
FAIL picker Portal and brand 1280: 24 mark buttons with the §8 labels in order (5 now) :: ["Monogram","Wing","Ridge","Wave","Arch"]
FAIL picker Portal and brand 1280: exactly one is pressed, Chevrons (wing) :: ["wing"]
FAIL picker Portal and brand 1280: the console lockup draws Chevrons
BRAND MARKS: FAIL (cases run: 5) - marks, letters, old, new, picker
```

### Task 1 verify (O/t1.txt, O/msync1.txt): VERIFY-EXIT=0

```
PASS marks MARKS holds the 24 keys of §8 in order (24 now)
PASS marks every body is well-formed SVG drawn in the three colours given only (c.p, c.a, c.ink), with c.p in it
PASS letters the six letter marks (...) draw 'KB' and 'HRX' as escaped upper-case text in the face given; the other 18 draw no text
PASS old monogram, wing, ridge, wave and arch draw cartouche, chevrons, sunburst, rosette and portico
PASS old markKey('no-such-mark') is 'cartouche' and its body is cartouche's (PC-18-03-3)
PASS old tenants.js stores the start tree's logo keys (stored data not rewritten)
PASS new none of the 24 bodies equals or contains an element or path of the five old bodies
PASS picker Portal and brand 1280: exactly one is pressed, Chevrons (chevrons)
PASS picker Portal and brand 1280: the console lockup draws Chevrons
PASS picker Portal and brand 1280: pressing Crest stores 'crest' and presses Crest only
PASS picker Portal and brand phone: exactly one is pressed, Chevrons (chevrons)
PASS picker Portal and brand phone: pressing Crest stores 'crest' and presses Crest only
BRAND MARKS: PASS (cases run: 5)
MOBILE SYNC: PASS (cases run: 3)
```
Extra measurement (scratchpad probe2.js): brand.js's 24 bodies compared with mockups/marks.js for 5 letter inputs x 2 faces,
plus the five old keys: 245 bodies, 0 differences.

### Task 2 RED (O/red-2.txt, the tree Task 1 left; 57 FAIL lines, selection below)

```
FAIL fill #39FF14: --brand-fill undefined is the spec's #377B2F exactly
FAIL fill #39FF14: --brand-fill-ink undefined on it 0.00:1 >= 4.5:1, the better of white and ink :: {"r":0,"other":0}
FAIL fill #39FF14: the hue is kept within 2 degrees (999.00) :: 999
FAIL radii RADII.soft: panel undefined, control undefined :: {"sm":8,"md":12,"lg":12,"card":22,"inner":12,"pill":"999px","label":"Soft"}
FAIL radii RADII.sharp: panel undefined, control undefined :: {"sm":2,"md":3,"lg":4,"card":4,"inner":3,"pill":"3px","label":"Sharp"}
FAIL radii RADII.round: panel undefined, control undefined :: {"sm":8,"md":12,"lg":12,"card":22,"inner":12,"pill":"999px","label":"Round"}
FAIL radii sharp: the investor portal's --radius-panel 4px and --radius-inner 10px (want 4px, 2px) :: {"root":{"panel":"4px","inner":"10px"},"pt":{"panel":"4px","inner":"10px"}}
FAIL radii round: the investor portal's --radius-panel 22px and --radius-inner 10px (want 22px, 999px) :: {"root":{"panel":"22px","inner":"10px"},"pt":{"panel":"22px","inner":"10px"}}
FAIL pair FONTS' first key is brygada :: ["funnel","hanken","serif","plex","franklin","manrope"]
FAIL pair TENANT_TEMPLATE.font is 'brygada' :: funnel
FAIL pair the samples that stored 'funnel' store 'brygada'; every other sample keeps the start tree's font :: [{"id":"kestrel-bay","was":"funnel","now":"funnel"},{"id":"pellbrook","was":"funnel","now":"funnel"}]
FAIL pair Kestrel Bay investor Home 1280: body text computes a font-family starting "Ysabeau Office" ("Funnel Sans", ui-sans-serif, system-ui, sans-serif) :: {"body":"\"Funnel Sans\", ui-sans-serif, system-ui, sans-serif","pt":"\"Funnel San
FAIL pair Kestrel Bay investor Home 1280: the h1 ("Davis Family Trust") computes a font-family starting "Brygada 1918" :: "Funnel Display", ui-sans-serif, system-ui, sans-serif
FAIL report #39FF14: only brand-fill and brand-fill-ink are new (light: ; dark: ; paper: ) :: ["light: ","dark: ","paper: "]
MEASURE Kestrel Bay #006C95/#77B6CA: --mark-p #006C95 on #F3F5F8 5.37:1 (spec 5.12), dark --mark-p #639AB9 on #0D1B2A 5.68:1 (spec 6.03)
PASS contrast Kestrel Bay: --mark-p 5.37:1 on #F3F5F8 and dark --mark-p 5.68:1 on #0D1B2A, each 3:1 or more
MEASURE Harbor Ridge #6B1E2E/#B08D57: --mark-p #6B1E2E on #F3F5F8 10.39:1 (spec 9.9), dark --mark-p #B3757C on #0D1B2A 4.76:1 (spec 5.06)
PASS contrast Harbor Ridge: --mark-p 10.39:1 on #F3F5F8 and dark --mark-p 4.76:1 on #0D1B2A, each 3:1 or more
BRAND MARKS: FAIL (cases run: 5) - fill, radii, pair, report
NOTE start tree: commit e6e89912e1dd (the parent of the commit that added this check; neither P18_BASE nor P18_BASE_COMMIT set)
```

Case contrast PASSES on the tree Task 1 left (the plan says all five fail): --mark-p is an existing token that this plan must not change (spec "existing tokens keep their values"), and every new mark draws its silhouette in c.p, so the property already holds; a RED failure would have to be contrived. Recorded as a deviation.

### Task 2 verify (O/t2.txt, O/msync2.txt): VERIFY-EXIT=0

```
MEASURE Kestrel Bay #006C95/#77B6CA: --mark-p #006C95 on #F3F5F8 5.37:1 (spec 5.12), dark --mark-p #639AB9 on #0D1B2A 5.68:1 (spec 6.03)
MEASURE Harbor Ridge #6B1E2E/#B08D57: --mark-p #6B1E2E on #F3F5F8 10.39:1 (spec 9.9), dark --mark-p #B3757C on #0D1B2A 4.76:1 (spec 5.06)
MEASURE #006C95 -> --brand-fill #006C95 (spec #006C95), --brand-fill-ink #FFFFFF 5.87:1, hue moved 0.00 degrees
MEASURE #39FF14 -> --brand-fill #377B2F (spec #377B2F), --brand-fill-ink #FFFFFF 5.20:1, hue moved 0.08 degrees
MEASURE #FF1493 -> --brand-fill #A1446A (spec #A1446A), --brand-fill-ink #FFFFFF 5.91:1, hue moved 0.05 degrees
MEASURE #FFD400 -> --brand-fill #7D6700 (spec #7D6700), --brand-fill-ink #FFFFFF 5.51:1, hue moved 0.19 degrees
MEASURE #FF6A00 -> --brand-fill #A44B1E (spec #A44B1E), --brand-fill-ink #FFFFFF 5.83:1, hue moved 0.37 degrees
MEASURE #7C3AED -> --brand-fill #6D58AC (spec #6D58AC), --brand-fill-ink #FFFFFF 5.77:1, hue moved 0.13 degrees
MEASURE #00B3A4 -> --brand-fill #007A6F (spec #007A6F), --brand-fill-ink #FFFFFF 5.23:1, hue moved 0.41 degrees
MEASURE #0B1F3A -> --brand-fill #0B1F3A (spec #0B1F3A), --brand-fill-ink #FFFFFF 16.52:1, hue moved 0.00 degrees
MEASURE #111111 -> --brand-fill #111111 (spec #111111), --brand-fill-ink #FFFFFF 18.88:1, hue moved 0.00 degrees
NOTE WebKit not run: Chromium with the iPhone profile stands in; the owner's iPhone check covers Safari
NOTE sample fonts: kestrel-bay funnel -> brygada, ashwell-ridge franklin -> franklin, greywater plex -> plex, pellbrook funnel -> brygada
PASS contrast Kestrel Bay: --mark-p 5.37:1 on #F3F5F8 and dark --mark-p 5.68:1 on #0D1B2A, each 3:1 or more
PASS contrast Harbor Ridge: --mark-p 10.39:1 on #F3F5F8 and dark --mark-p 4.76:1 on #0D1B2A, each 3:1 or more
PASS radii sharp: the investor portal's --radius-panel 4px and --radius-inner 2px (want 4px, 2px)
PASS radii soft: the investor portal's --radius-panel 22px and --radius-inner 10px (want 22px, 10px)
PASS radii round: the investor portal's --radius-panel 22px and --radius-inner 999px (want 22px, 999px)
PASS radii sharp: the console (.cs) keeps --radius-panel 22px and --radius-inner 10px (22px, 10px)
PASS radii soft: the console (.cs) keeps --radius-panel 22px and --radius-inner 10px (22px, 10px)
PASS radii round: the console (.cs) keeps --radius-panel 22px and --radius-inner 10px (22px, 10px)
PASS pair FONTS' first key is brygada
PASS pair FONTS.brygada: label "Brygada & Ysabeau", note "Classic, institutional" (C6)
PASS pair FONTS.brygada: the display and body stacks, the three stylesheets, weight 500, tracking 0
PASS pair TENANT_TEMPLATE.font is 'brygada'
PASS pair the samples that stored 'funnel' store 'brygada'; every other sample keeps the start tree's font
PASS pair Kestrel Bay investor Home 1280: body text computes a font-family starting "Ysabeau Office" ("Ysabeau Office", "Segoe UI", system-ui, sans-serif)
PASS pair Kestrel Bay investor Home 1280: the h1 ("Davis Family Trust") computes a font-family starting "Brygada 1918"
PASS pair Kestrel Bay investor Home 1280: Ysabeau Office (2) and Brygada 1918 (2) faces are loaded from <origin>/assets/fonts/files/
PASS pair Kestrel Bay investor Home phone: body text computes a font-family starting "Ysabeau Office" ("Ysabeau Office", "Segoe UI", system-ui, sans-serif)
PASS pair Kestrel Bay investor Home phone: the h1 ("Davis Family Trust") computes a font-family starting "Brygada 1918"
PASS pair Kestrel Bay investor Home phone: Ysabeau Office (2) and Brygada 1918 (2) faces are loaded from <origin>/assets/fonts/files/
PASS report pellbrook: every token the start tree derives keeps its value; report rows (key, label, ratio, target, adjusted, original) equal
PASS report pellbrook: only brand-fill and brand-fill-ink are new (light: brand-fill brand-fill-ink; dark: brand-fill brand-fill-ink; paper: )
BRAND MARKS: PASS (cases run: 10)
MOBILE SYNC: PASS (cases run: 3)
```

Sponsor-staff console (index.html, role sponsor, scratchpad probe-sponsor.js, light and dark): ink on --cv-accent 5.87 / 5.20 / 5.51 / 11.35 and on the hover 7.96 / 7.21 / 7.53 / 13.67 for #006C95, #39FF14, #FFD400, #6B1E2E; --cv-ink on --cv-accent-soft 13.19 to 15.08.

Picker layout measured before any CSS change (scratchpad probe-picker.js): 1280: 6 equal columns of 87.7px, every cell 76px tall, no label cut, nothing past the panel; 390 phone: 3 equal columns of 102.7px, 76px tall, no label cut, page 390px wide. The .cs-mark rules already meet every condition of Task 2 step 3, so they are unchanged.

### Task 3: OWN FONTS in full (O/fonts.txt)

```
FAIL diy-desktop no page or console error :: ["console: Permissions policy violation: focus-without-user-activation is not allowed in this document."]
FAIL diy-phone no page or console error :: ["console: Permissions policy violation: focus-without-user-activation is not allowed in this document."]
FAIL portal-desktop no page or console error :: ["console: Permissions policy violation: focus-without-user-activation is not allowed in this document."]
FAIL portal-phone no page or console error :: ["console: Permissions policy violation: focus-without-user-activation is not allowed in this document."]
OWN FONTS: FAIL (parts run: 9) - diy-desktop, diy-phone, portal-desktop, portal-phone
PASS lines: 979
PASS diy-desktop brygada: brand.js FONTS.brygada.css names brygada-1918, ysabeau-office, ysabeau-sc
PASS diy-desktop brygada: its stylesheets are linked from <origin>/assets/fonts and loaded
PASS diy-desktop brygada: Brygada 1918 and Ysabeau Office load at every weight for 'Aa' and 'Łł' (latin and latin-ext faces, all loaded)
PASS diy-desktop brygada: 'Łł' is drawn from the latin-ext face (its own unicode-range)
PASS diy-desktop brygada: document.fonts.check for Brygada 1918 is true
PASS diy-desktop brygada: on this Latin-only page no vietnamese, cyrillic or greek file was received (unicode-range works)
```

Each of the four FAIL lines is only the console message "Permissions policy violation: focus-without-user-activation is not allowed in this document." The same part on the start commit e6e89912 (a detached copy, no 18-03 change) fails with exactly that message (O/fonts-base.txt: `FAIL diy-desktop no page or console error`, `OWN FONTS: FAIL (parts run: 1) - diy-desktop`). Before the CHOICES row was added, diy-desktop also failed "the Typeface choices are the table's" (O/fonts-before-fix.txt), which the row fixes.

### First closing gate run (stopped) and what it found

A first gate run on 0c07650b..d8ee4408 was stopped part-way when the orchestrator announced the shared focus-policy
harness fix. Before it stopped, two failures outside the shared causes were found:

1. REPORTS PDF (phase 12) case images: `FAIL images the mark's first shape on the cover is drawn in the band's mark
   color #FFFFFF (vectors, no image) :: [200,150,62]`. The check samples the pixel (13.4, 24) of the old Wing artwork;
   Wing is now drawn as Chevrons (D-10), whose accent chevron covers that point, so the check read the accent colour.
   The PDF itself is right. Fixed in the check only: the point becomes (13.4, 13), inside Chevrons' first shape (the
   accent point (27.7, 25.8) still lies in the accent chevron). Rerun: `PASS images the mark's first shape ...`,
   `PASS images the mark's second shape ... #C8963E`, `REPORTS PDF: PASS (cases run: 1)` (O/reports-pdf-images.txt).
2. EMAILS PAGE (phase 13) part managed-same: the managed edition's Portal and brand text must equal the start tree's
   byte for byte. Measured line diff of that page, start tree vs this tree (scratchpad probe-managed.js): exactly the
   five old mark labels out, the 24 new labels in (with the letter marks' 'KB' in the page's innerText), and the new
   pair 'Aa' / 'Brygada & Ysabeau'; nothing else. That is C6 and C7, the change this plan exists to make; the check
   cannot pass after any plan that changes Portal and brand. Not edited (phase 13's check, its intent is "unchanged");
   reported to the orchestrator.

### Merge

Merged origin/wip/18-wave2-own-fonts-18-02 at 0ded6e31 (main f269423a: the shared focus-policy harness fix in
phase 6 lib.js plus console-filter-selftest.js, docs) into exec/18-03 as aef21147 (normal merge). It brings no
product file: `git diff e6e89912 HEAD -- assets index.html diy.html portal.html server` lists only this plan's files.
The gate's base stays e6e89912.

### Closing gate (after the merge): `GATE_OUT=O GATE18_PHASES="10 11" bash P/checks/gate18.sh`, O/gate.txt

GATE_EXIT=1. 103 GATE ok lines; 4 GATE FAIL lines:

```
GATE FAIL TWO PERSONS
GATE FAIL MEASURE
GATE FAIL AGREEMENT NAME
GATE FAIL EMAILS PAGE
```

- TWO PERSONS, AGREEMENT NAME: missing owner file (`NOT RUN: the first agreement is missing (.../real-agreement/agreement.pdf)`).
- MEASURE: missing owner file (`FAIL hashes: pins.json (pinned values, without the explained list) differs from its recorded hash (now 8eae05dacb15)`), as the orchestrator classifies it.
- EMAILS PAGE: part managed-same only (`FAIL managed-same the managed edition's Portal and brand page shows the same text as the base tree's, byte for byte`); the measured difference is exactly C6 and C7 (see above). Open: needs an orchestrator decision.

Named lines:
```
GATE ok   server tests 623 = base 623 + 0 declared
GATE ok   REPORTS PDF
GATE ok   MOBILE SYNC
GATE ok   AUDIT SAME
GATE ok   PHONE LAYOUT DESKTOP vs base
GATE ok   BRAND MARKS
GATE ok   SAME SCREENS
SAME SCREENS: PASS (parts run: 11)
```

Last 40 lines:
```
GATE ok   INDEPENDENT READER
GATE ok   RETURNS READ
GATE ok   DIST FLOW
GATE ok   DIST RECORD
GATE ok   K1 SPLIT
GATE ok   SHIPPED LIBS
GATE ok   TAX 1099
GATE ok   TAX FORMS
GATE ok   TAX MATH
GATE ok   TAX1099 FLOW
GATE ok   TAXDOCS FLOW
GATE ok   TAXDOCS MATH
GATE ok   TAXLINK FLOW
GATE ok   TAXRECORD FLOW
GATE ok   WITHHOLDING FLOW
GATE ok   AUDIT FLOW
GATE ok   AUDIT SAME
GATE ok   BANK FILES
GATE ok   BANK FLOW
GATE ok   BANK REC
GATE ok   BOOKS CORE
GATE ok   BOOKS FLOW
GATE ok   BUSINESS DAYS
GATE ok   ENGINE BOOKS
GATE ok   HOLDINGS
GATE ok   NEW SCHEDULES
GATE ok   NO ONBOARDING
GATE ok   PACKAGE FILES
GATE ok   PACKAGE FLOW
GATE ok   PACKAGE
GATE ok   PDF OUT
GATE ok   POSTING
GATE ok   SAMPLES BOOKS
GATE ok   STATEMENTS
GATE ok   WORKBOOK
GATE ok   PHONE LAYOUT DESKTOP vs base
GATE ok   BRAND MARKS
GATE ok   FOUNDATION LOOK
GATE ok   SAME SCREENS
GATE_EXIT=1
```
