# 18-02 SUMMARY: wave 2 of phase 18 (own fonts, type, palette, panel system)

Written on 2026-12-07 from the merge record. The plan was built and merged on Dec 5, but no SUMMARY was written at the time. Every fact below is quoted from commit messages and .planning/AUTOPILOT.md; no check was rerun to write it.

## Failures first
- Gate18 on 0ded6e31: only the steps that need owner files could not run. TWO PERSONS and AGREEMENT NAME are NOT RUN because real-agreement/agreement.pdf is missing. MEASURE fails because the pins.json backup is stale.

## Merged
- Main merge b8657310: "merge(18-02 + own-fonts): wave 2 of phase 18 (Brygada 1918 / Ysabeau type, palette, panel system)". Server tests 623 = 622 + 1.
- Built on branch wip/18-wave2-own-fonts-18-02, together with the own-fonts quick plan (.planning/quick/2026-11-27-own-fonts/).

## Commits (18-02)
- 7b852dc6 test: RED OWN FONTS rows for Brygada 1918, Ysabeau Office and Ysabeau SC; FOUNDATION LOOK fonts part
- e8efc992 feat: Brygada 1918, Ysabeau Office and Ysabeau SC served from the portal's own origin and linked by default
- 78d101c9 test: RED FOUNDATION LOOK tokens, panel, base, width and contrast
- 026f3d90 feat: B's palette, A's type and the one panel system in tokens.css and base.css; the approved Hallmark stamp
- 809d1182, 28f7befa fix: the portfolio panel uses the one panel underlay; the focus check takes the first control on a screen with no button
- 1dd1a6ea, f10a4dc5 feat/fix: PHONE LAYOUT's phase 18 entry, which compares reach with the base tree's
- e91b091a test: SCREEN EDGES bar-desktop base re-recorded once for the new text face (18-UI-SPEC 12)
- 3e5073e1 chore: preview page rebuilt from diy.html by build.py
- e6e89912 merge main (13-09) into wave 2, per 18-02's base rule

## Owner check
- Pending: the portal's look on the owner's iPhone, at 18-12.
