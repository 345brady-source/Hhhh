---
phase: 19-brand-and-investor-overhaul
plan: floors (fix of 19-43 Failure 1 and Deviation 6; orchestrator brief, no plan file)
status: built; LAYOUTS19 screens 0 FAIL (office, cinematic); regression FAIL lines identical to the start tree; SLOPLINT19 not run here (orchestrator runs it); owner check pending
start: origin/wip/19-43 58d30397
branch: wip/19-floors
final: 0f229008 (+ this SUMMARY)
files:
  css: [assets/css/portal.css, assets/css/inbox.css, assets/css/signin.css, assets/css/flows19.css, assets/css/esign.css, assets/css/investor19.css]
  js: [assets/js/signflow.js]
  checks: [.planning/phases/19-brand-and-investor-overhaul/checks/lib19.js]
---

# 19-floors SUMMARY: 44px phone targets, 16px inputs, the 5-control tab walk, sign-in Ask me anything

## Failures (first)

1. **None in this fix's own checks.** LAYOUTS19 `--only screens` on the final tree: 0 FAIL lines (start tree: 88).
2. **Found by the regression and fixed before the final runs:** (a) MANAGED SAME 19 `investor` (phone) failed on ea8b39d3 because the
   phone rules also reached the managed edition; they are now scoped to `body.edition-diy:not(.mode-console)`. (b) signing-step
   SIGN-05 320px "touch area" failed on ea8b39d3 because a 44px zoom well made the guide about 12px taller, so it covered the
   lower edge of each field's tap area. The guide now keeps its height to the pixel.
3. **Hidden on the start tree, fixed:** esign 390 had a fourth floors item that the FAIL label did not show (the label shows 3
   items): "tabbing reached 4 controls (5 wanted)". Cause: a Tab loop on the phone signing view (Finish → first field → the
   focusin handler sends focus to the tray → Zoom in → Next → Finish → ...). Fixed in signflow.js on the orchestrator's yes (Deviation 2).
4. **Pre-existing, unchanged (same lines on the start tree):** FRAME19 (87 lines), SIGNIN19 (10), FOUNDATION LOOK panel (2), and
   signing-step 73/75 (SIGN-05 390/320 "the document page fits the width"). The orchestrator said 75/75 on main; 58d30397 already gives 73/75.
5. **SLOPLINT19: NOT RUN** (sloplint.mjs is not in this tree). CSS changed: portal.css, inbox.css, signin.css, flows19.css, esign.css, investor19.css.

## Verify lines (verbatim)

Before (start tree 58d30397, a clean worktree; P19_BASE_COMMIT=P18_BASE_COMMIT=1c82681b; split office/cinematic x frame/flow screens):
```
office FR 560 PASS 10 FAIL, office FL 560 PASS 34 FAIL, cinematic FR 560 PASS 10 FAIL, cinematic FL 560 PASS 34 FAIL  (88 FAIL, all floors)
LAYOUTS19: FAIL (parts run: 1) - screens      (each of the four)
```
After (final tree 0f229008, same split):
```
office-FL 594 PASS 0 FAIL      LAYOUTS19: PASS (parts run: 1)
office-FR 570 PASS 0 FAIL      LAYOUTS19: PASS (parts run: 1)
cinematic-FL 594 PASS 0 FAIL   LAYOUTS19: PASS (parts run: 1)
cinematic-FR 570 PASS 0 FAIL   LAYOUTS19: PASS (parts run: 1)
```
Regression, final tree 0f229008 (FAIL lines compared line by line with the start tree, run with the same env: identical sets):
```
FRAME19: FAIL (parts run: 11) - rail, band, top, centered, phone-tabs, phone-strip, phone-menu, footer, dark, theme   (87 lines, start 87, same)
SIGNIN19: FAIL (parts run: 6) - layout-a, layout-b, variants, phone, served   (10 lines, start 10, same)
FLOWS LOOK: PASS (parts run: 6)
ESIGN LOOK: PASS (parts run: 4)
FOUNDATION LOOK: FAIL (parts run: 6) - panel   (2 lines, start 2, same)
MANAGED SAME 19: PASS (parts run: 4)
signing-step: 73/75 passed   (start tree 73/75, same 2 lines: SIGN-05 390px/320px the document page fits the width)
SAME SCREENS: PASS (parts run: 3)   investor-desktop,flows-desktop,dialogs-desktop vs 58d30397
SAME SCREENS: PASS (parts run: 2)   P19_LAYOUT=office investor-desktop,flows-desktop
SAME SCREENS: PASS (parts run: 2)   P19_LAYOUT=cinematic investor-desktop,flows-desktop
SAME SCREENS: PASS (parts run: 2)   console-desktop,managed-desktop
# tests 715 / # pass 715 / # fail 0   (server)
LIB19 SELF-TEST: PASS (cases run: 3)   with the four new floors cases
ESIGN KEYBOARD 390: PASS (parts run: 1)   (scratch probe, 10 lines; start tree: FAIL, 5 lines)
```
Desktop pixels (LAYOUTS19's own 1280 and 1024 screenshots, start vs final, 84 desktop/tablet pictures): identical apart from
esign (field text 15 → 16px, as asked), sign-in (Ask me anything, as asked) and invite desktop dark (156 px in the photo area, max
channel difference 6/255: image decoding noise).

Sign-in header Ask me anything (office and cinematic, graphite header): 2.37:1 → 10.02:1 light; 8.89:1 → 11.93:1 dark (measured,
computed colour on the header's computed ground).

## What changed

- **Phones (max-width 900px), self-serve investor pages only** (`body.edition-diy:not(.mode-console)`): each control's own box is
  44px. The check measures the control's own box, not a ::before/::after hit area. Back links, View investment, the tax link, the
  data room link, the sign-in links, the esign back link and Decline grow around their text and give the room back with negative
  margins, so they sit as before. New message and Go to Documents are 44px tall (40 before); the sign-in fields are 44px (42).
  Tick boxes and radios are a 44px box with the 20px (24px in the flows) box drawn in its middle, appearance none, the old margins
  less the extra size per side, and native drawing in forced-colors mode. The esign guide's zoom buttons have a 44x44 box past the
  well's edge, their fill clipped to the old 32x30. Start and Finish are 44px tall and give the 4px back, so the guide's height is unchanged.
- **esign.css:** the field input font cap goes from 15px to 16px.
- **investor19.css:** the sign-in header's Ask me anything takes --ip-h-muted / --ip-h-edge (hover --ip-h-fg) from 901px up, as on the flows' header.
- **signflow.js:** on a phone, a document field reached by the Tab key keeps focus. Enter or a typed character on it moves to the
  tray for that field, and the key lands there. Tab from the tray goes to the control after that field.
- **lib19.js floors** (comments say old → new at each assertion): (1) the tab walk wants min(5, the page's own count of focusable
  controls); (2) an e-sign field (data-fid) passes the 44px target when its .sf-hit (signflow.js touchArea, esign.css:486) is at
  least 44x44, holds the field's centre, and is topmost there (or the field is), measured with the field scrolled into view;
  (3) a readOnly input with inputmode=none skips the font floor only where the page has a .sf-tray-in, and then the tray's input
  is measured instead (16px or more, shown or not). Self-test: a readOnly input without inputmode=none fails, an .sf-hit under
  44px fails, the passing pair passes, and a 14px tray fails.

## Deviations (each for the orchestrator to overrule)

1. lib19.js check changes beyond the tab walk: the e-sign target and font rules above (orchestrator: "yes to option 1" with conditions a-d, all met).
2. signflow.js (outside the CSS files named): the Tab loop fix (orchestrator: "yes to A", with the keyboard condition, which the probe shows).
3. The tab-walk change lives in lib19.focusRings, which every lib19.floors caller uses, not only LAYOUTS19. It changes a result
   only on a page with fewer than five focusable controls.
4. On a phone, an unticked box in dark mode draws on the panel colour, not the browser's grey fill (as the radios already did).
   The messages "Email me" box takes the sponsor's colour instead of the browser's default blue (that rule never set an accent-color).
5. Phone-only visual growth where the control is a filled or edged button: New message and Go to Documents 40 → 44px tall;
   esign Start and Finish 40 → 44px (inside the same row height).
6. Not fixed, seen while probing: on the flow pages' headers at phone width (invite, activation, join), flows19.css gives Ask me
   anything a light text colour while portal.css keeps the phone button's light fill. The icon reads light on light. Not in this brief.

## Pictures

Before/after crops at 390 (office, light and dark), each left = start tree, right = final:
/tmp/claude-0/s/089885659508/scratchpad/probe/pairs-final/ (scratchpad of the builder session; not committed).

## Commits

- 651ccafe fix(19-floors): 44px phone targets and 16px inputs on the 15 screens; sign-in Ask me anything in the header's ink; floors tab walk and e-sign rules
- 511a343d fix(19-floors): phone tick drawn at the native tick's weight (6x12, 3px)
- ea8b39d3 fix(19-floors): e-sign on a phone, Tab walks the page's fields (no loop through the tray); ...
- 0f229008 fix(19-floors): phone floors only on the self-serve investor pages; the e-sign guide keeps its height
- (this commit) docs(19-floors): SUMMARY
