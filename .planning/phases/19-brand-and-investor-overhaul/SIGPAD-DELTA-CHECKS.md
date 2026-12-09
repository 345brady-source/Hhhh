# Checks on ee691038 (7b1cecdc + the two CSS lines)

Run 2026-12-09 on ee691038 (wip/final-merge). The commit changes two CSS rules:
- `assets/css/signin.css`: `.sg-bar {` became `#opbar > .sg-bar {`
- `assets/css/esign.css`: the phone draw pane rows went from 1.7fr to 1.6fr

Already passed on this commit before these runs (other sessions): signatures 70/70 x3, signing-step 75/75, editor 104/104, SAME SCREENS investor-phone and investor-desktop, server 756/0.

Each check ran with gate19's settings:
- P18_BASE, P10_BASE to P16_BASE and P11_ROOT all point to the base tree (bd6a7ed0)
- P10_ROOT unset
- phase 19 checks and SAME SCREENS also get P19_BASE_COMMIT=bd6a7ed0 and P18_BASE_COMMIT=bd6a7ed0
- VENDOR_DIR holds local pdfjs-dist 3.11.174, pdf-lib 1.17.1, @pdf-lib/fontkit 1.1.1 and dejavu fonts
- browser checks go through heavy.sh, 3 slots

## Failures (both also fail on 7b1cecdc, so ee691038 did not cause them)

1. **PHONE LAYOUT desktop vs base:** `PHONE LAYOUT: FAIL (parts run: 4) - editor-desktop`.
   - On "field editor, a marked field's properties", content line #51 is base "Filled in from onboarding" against this tree's "Letter boxes (0 for none)" (phase 18 and phase 19 entries).
   - Desktop geometry: 1 screen changed.
   - The base run on bd6a7ed0 passed (4 parts).
   - On 7b1cecdc the failure is the same, line for line.
   - This is a words change in the field editor, not CSS.
2. **CLOSING FLOW (phase 15):** `CLOSING FLOW: FAIL (parts run: 3) - served`.
   - The only failing line is `served the download is "Harbor Ridge data <date>.json" :: Harbor Ridge Capital data 2026-12-09.json`.
   - The failure is the same on 7b1cecdc.
   - The check expects the old file name; it does not involve the bar or the pad.

Note: FLOWS LOOK fails when it runs with gate19's phase 18 settings, which do not set P18_BASE_COMMIT: `FLOWS LOOK: FAIL (parts run: 6) - dialogs-desktop, dialogs-phone`. The check itself prints "P18_BASE_COMMIT is set (the base tree's widths)" as a failed check, and the base-tree measurements it compares against are then undefined. With P18_BASE_COMMIT=bd6a7ed0 it ends `FLOWS LOOK: PASS (parts run: 6)`.

## Each check's last line on ee691038

| Check | Last line |
|---|---|
| p18 same-screens (all parts) | SAME SCREENS: PASS (parts run: 11) |
| p18 look-flows (P18_BASE_COMMIT=bd6a7ed0) | FLOWS LOOK: PASS (parts run: 6) |
| p18 look-flows (P18_BASE_COMMIT unset, as gate19 step 5) | FLOWS LOOK: FAIL (parts run: 6) - dialogs-desktop, dialogs-phone |
| p18 look-console-frame | CONSOLE FRAME: PASS (parts run: 4) |
| p18 look-console-pages | CONSOLE PAGES LOOK: PASS (parts run: 5) |
| p18 look-investor-frame | INVESTOR FRAME: PASS (parts run: 5) |
| p18 look-esign | ESIGN LOOK: PASS (parts run: 4) |
| p19 signin19 | SIGNIN19: PASS (parts run: 6) |
| p19 roles19 | ROLES19: PASS (parts run: 2) |
| p19 frame19 | FRAME19: PASS (parts run: 7) |
| p19 layouts19 | LAYOUTS19: PASS (parts run: 6) |
| p19 flows19 | FLOWS19: PASS (parts run: 8) |
| p15 signin-flow | SIGNIN FLOW: PASS (parts run: 6) |
| p15 investor-signin | INVESTOR SIGNIN: PASS (parts run: 7) |
| p15 new-firm-reload | NEW FIRM RELOAD: PASS (parts run: 2) |
| p15 security-flow | SECURITY FLOW: PASS (parts run: 7) |
| p15 qr-setup | QR SETUP: PASS (parts run: 3) |
| p15 phase15-honest | PHASE15 HONEST: PASS (parts run: 6) |
| p15 closing-flow | CLOSING FLOW: FAIL (parts run: 3) - served (same on 7b1cecdc) |
| p15 roles-flow | ROLES FLOW: PASS (parts run: 7) |
| p15 served-portal | SERVED PORTAL: PASS (parts run: 2) |
| p14 nda-esign | NDA ESIGN: PASS (parts run: 5) |
| p13 portal-mail | PORTAL MAIL: PASS (parts run: 9) |
| own-fonts | OWN FONTS: PASS (parts run: 9) |
| PHONE LAYOUT desktop: base run (bd6a7ed0) | PHONE LAYOUT: PASS (parts run: 4) |
| PHONE LAYOUT desktop vs base (18=1, 19=1) | PHONE LAYOUT: FAIL (parts run: 4) - editor-desktop (same on 7b1cecdc) |
| PHONE LAYOUT phone parts (sample, firms, owner, editor) | PHONE LAYOUT: PASS (parts run: 4) |

## Not run

These match the grep, but they have no gate marker and gate19 does not run them:
- phase 7 `help-screens.js`: it hides `#opbar`
- phase 6 `screen-edges.js`: it reads `#opbar`'s place

## Seen while reading, not judged

`.sg-bar` is also used outside the console bar, in the signature dialog (`assets/js/signature.js:553`), and `esign.css:515` has its own `.sg-bar` rule. The old unscoped `signin.css` rule no longer reaches that dialog bar. ESIGN LOOK, NDA ESIGN and the signatures check (70/70, run earlier) passed with the change.
