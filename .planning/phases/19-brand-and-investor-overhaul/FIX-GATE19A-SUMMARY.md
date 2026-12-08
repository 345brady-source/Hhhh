# fix-gate19a: three gate-19 regressions (branch wip/fix-gate19a, from 454ba2d5)

## Failures first (still failing, NOT the Studio replacement; not fixed here, for the orchestrator)
1. **Notices: "Picture Optional"** (a new picture field on the notice composer). SAME SCREENS console-desktop/phone and PHONE LAYOUT sample/firms/owner-desktop: `content lines #13 of 39/43: base "Send to 14 investors" plan "Picture Optional"` (also "notices, investor picker"). No check rule admits it.
2. **DIALOGS table: 3 phase-19 call sites with no row**: pagecreator.js 1018 (leave with unsaved changes, 19-17 801aea26), pagecreator.js 1106 (revert page, 19-17), pagesadmin.js 377 (delete custom page, 19-18 912813d6). SAME SCREENS dialogs-desktop/phone ("55 rows for 58 call sites") and FLOWS LOOK dialogs-desktop/phone ("every U.dialog call site measured: 55 of 58"). This is the whole FLOWS LOOK failure.
3. **Data room invitation dialog (dataroom-ui.js#1 diy)**: base "…Kestrel Bay Fund II, L.P.." now "…Kestrel Bay Fund II, L.P." (the double full stop is gone). SAME SCREENS dialogs-desktop/phone.
4. **PHONE LAYOUT owner-desktop "investor Home with a tax-form request"**: words differ (`base "Nov 3, 2026New documents are available…" plan "Total value"`): the investor Home under the layout, not the Brand screen.
5. **Item 2 premise**: nothing in the repo was marked "movable" for the guide, and 19-23 never moved text to GUIDE-PASS.md (it trimmed wording). The three lines were reworded in 20931dc2 (19-23's first commit), not in b2d47e0b; restored from 20931dc2^. Room made as described below; my choice, flagged for review.

## 1. REAL FIRM documents (commit 0df936a0)
- RED (454ba2d5): `FAIL documents-desktop Home prints no maturity, no 1900 and no "Matured" for the offering :: {"toExit":[],"found":""}`
- Fix: the check reads the shown "Time to exit" values from `td[data-label="Time to exit"]` and from `dt "Time to exit"` + its `dd` (layouts.js P.investment card); still exactly one per investment, still empty. The layout is unchanged.
- Planted bad value (temporary, reverted): dd set to "Matures Jan 1, 1900" -> `FAIL documents-desktop Home prints no maturity… :: {"toExit":["Matures Jan 1, 1900"]}`.
- GREEN: `REAL FIRM: PASS (parts run: 2)` (documents-desktop, documents-phone).

## 2. WALK3 FIXES headings (commit aa2d2686)
- RED: `"Form D" / "EDGAR access" / "State filings" under an offering` occur 0 times in server/help/guide.md at 454ba2d5.
- The three lines restored verbatim from 20931dc2^ (+207 bytes). Room: in `## console`, the menu sentence (every entry's own menu line already gives the place) and the admin-only list (each of those entries starts "Admin only.") moved verbatim to .planning/GUIDE-PASS.md, replaced by "A team member does not see what is marked admin only and asks an admin." No check quotes the moved text (grep of all checks and server tests). Sponsor guide 47,999 / 48,000. help-guide.mjs and the preview help-data.js regenerated.
- GREEN: `WALK3 FIXES: PASS (parts run: 2)`, `GUIDE19: PASS (parts run: 4)`, server `# tests 718 # pass 718 # fail 0`.

## 3. Brand screen vs the Studio (commit 25a8cdaa)
Every one of the 34 controls has a new place (read from this tree's Studio sections, sample Kestrel Bay, desktop):

| Base control (Portal and brand) | New place in the Brand Studio |
|---|---|
| Hero image "Upload image" (hero-file) | Brand assets › Pictures ("Pictures" upload, pic-upload), placed from Pages; the Hero hint "A wide photo across the top of each investor's home page…" is shown (19-14) |
| About your firm | Pages › Investor home page |
| Headline figure 1, 2, 3 + "What it measures" ×3 (6) | Pages › Investor home page |
| Typeface radios ×7 (Brygada & Ysabeau, Funnel, Hanken Grotesk, Source Serif & Sans, IBM Plex Sans, Public Sans, Manrope) | Theme › Type and layout (plus "The layout's own type" and Bona Nova & Hanken; the samples' stored pair is now "layout", 19-43, admitted by P19-FONT) |
| Header White / Brand color | Theme › Header and navigation (plus Graphite; legacy "light" shows as Graphite, 19-11 ruling) |
| Corners Square / Rounded | Theme › Buttons, corners and density (plus Round) |
| Appearance Follow device / Light / Dark | Theme › Type and layout |
| Ask for accreditation, Require consent to electronic delivery, Direct deposit Required / Optional (check allowed) | Pages › Investor onboarding |
| Support Team name, Email, Phone, Hours | Pages › Support and disclosures |
| Sign-in heading, Sign-in text | Pages › Sign-in and invitations |
| Footer disclosure, Postal address | Pages › Support and disclosures |

- PHONE LAYOUT: on a screen with the four studio tabs, each section is recorded and joined exactly as SAME SCREENS does (screens18 joinStudio + P19-STUDIO, which requires each RELOCATE_19 control in its section and panel unchanged); the open tab and scroll are restored. Other screens unchanged.
- SAME SCREENS' P19-STUDIO failed console-brand with "control headerColor missing": the legacy-header mapping required direction "b", but 19-31 (fca0d076) retired looks A/B so lookOf's direction is "". The mapping now also holds for "" (Graphite only); selftest control + 2 faults added, all pass.
- Results: PHONE LAYOUT console-brand now accepted in all three parts (`NOTE … layout change on "sample console-brand"`, pellbrook, ashwell-ridge, new sponsor); the part still FAILs on failures 1 and 4 above. SAME SCREENS `PASS console-desktop admin console-brand (P19-STUDIO)` and console-phone the same.

## Last lines
- REAL FIRM --only documents-desktop,documents-phone: `REAL FIRM: PASS (parts run: 2)`
- WALK3 FIXES --only headings-phone,headings-desktop: `WALK3 FIXES: PASS (parts run: 2)`
- GUIDE19: `GUIDE19: PASS (parts run: 4)`
- server tests: `# tests 718 # pass 718 # fail 0`
- PHONE LAYOUT vs bd6a7ed0 (PHONE_LAYOUT_18/19=1): `PHONE LAYOUT: FAIL (parts run: 3) - sample-desktop, firms-desktop, owner-desktop` (failures 1, 4 only)
- SAME SCREENS --only selftest,console-desktop,console-phone,dialogs-desktop,dialogs-phone vs bd6a7ed0: `SAME SCREENS: FAIL (parts run: 5) - console-desktop, console-phone, dialogs-desktop, dialogs-phone` (failures 1, 2, 3 only; selftest PASS)
- FLOWS LOOK --only dialogs-desktop,dialogs-phone: `FLOWS LOOK: FAIL (parts run: 2) - dialogs-desktop, dialogs-phone` (failure 2 only)
- SAME SCREENS P19_LAYOUT=office --only investor-desktop,investor-phone vs bd6a7ed0: `SAME SCREENS: PASS (parts run: 2)`

## Round 2 (orchestrator's follow-ups; item 5 accepted)
1. **Notices "Picture Optional"**: rule P19-NOTICE-PIC accepts exactly 19-47's unset picture field (four lines after the Message field and its "Choose from your pictures" button after the Message textarea), nothing else. Selftest: control passes; faults other-change, other-hint, moved, send-gone all caught. RED: `content lines #13 … plan "Picture Optional"`; GREEN: `PASS console-desktop admin console-notices (P19-NOTICE-PIC)` (phone the same; PHONE LAYOUT sample/firms/owner notices accepted).
2. **DIALOGS rows**: pagecreator.js#1 (leave, unsaved), #2 (Revert Home), pagesadmin.js#1 (Delete the page About us) as fresh rows: walked on this tree only (no base counterpart), SAME SCREENS requires their words, FLOWS LOOK measures look, X, width (vs this tree's coinvestor.js#6), Escape and focus. Measuring found two **product defects**, fixed: the three dialogs had no 44x44 close X (18-UI-SPEC 7.8) and opened 880px wide instead of the confirm width; now the X and dlg-es (620px). The Studio's own "Discard {n} changes?" dialog (studio.js, a served row, not measured) has the same pattern and was NOT changed here.
3. **"L.P.." vs "L.P."**: the base product had the bug (bd6a7ed0 emails.js: `…documents for ${off}.`); 14-11 (63c9451a) fixed it in the room emails/dialogs. Reference fix: rule P14-11-DOT (a name's doubled period, nothing else; selftest control + 3 faults). Today's product still doubled it elsewhere: **fixed in the product** in emails (invitation/resend, tax), e-sign (agreement for/For <offering>, signing for <firm>), onboarding (sent to <firm>, invited you to subscribe to <offering>), portal contact lines. Emails with "Kestrel Bay Fund II, L.P." / "Acme Partners, Inc.": 13 doubled periods before, 0 after.
4. **Investor Home with a tax-form request**: the request is shown (desktop and phone: `PASS owner-desktop/owner-phone Home offers the request ("Complete your tax form")`); only the order/look changed. PHONE LAYOUT now reads lib18.readP19 (moved from same-screens.js unchanged) on self-serve investor screens, so P19-LAYOUT compares layout-aware; on the base tree it reads the column headings. Planted: request text removed -> `P19-LAYOUT condition (4) a base text line is missing: base "Kestrel Bay asked you for your tax form."`; link removed -> `condition (1) a base action is missing`.

Round 2 last lines (final tree 4222221a; desktop dialog parts on 8a3d7886, which differs only in the phone Revert setup):
- PHONE LAYOUT vs bd6a7ed0 (sample/firms/owner-desktop, fresh base): `PHONE LAYOUT: PASS (parts run: 3)`
- SAME SCREENS selftest,console-desktop,console-phone,dialogs-desktop: PASS (all FAIL lines were dialogs-phone Revert, fixed); dialogs-phone rerun: `SAME SCREENS: PASS (parts run: 1)`
- FLOWS LOOK dialogs-desktop: `58 of 58` PASS; dialogs-phone rerun: `FLOWS LOOK: PASS (parts run: 1)`
- SAME SCREENS P19_LAYOUT=office investor-desktop,investor-phone: `SAME SCREENS: PASS (parts run: 2)`
- GUIDE19: `GUIDE19: PASS (parts run: 4)`; REAL FIRM: `REAL FIRM: PASS (parts run: 2)`; WALK3 FIXES: `WALK3 FIXES: PASS (parts run: 2)`
- PAGESADMIN19 custom-delete: PASS (1); EDITOR19 save-publish,floors: PASS (2)
- server tests: 718 pass, 0 fail
