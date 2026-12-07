---
phase: 18-ui-overhaul
plan: 11
subsystem: ui (onboarding, invitations, sign-up and join pages, the shared dialog, toasts)
status: built, two open failures, not owner-checked
requirements: [UI-01, UI-09, UI-10, UI-11]
completed: 2026-12-07
---

# 18-11 SUMMARY: onboarding, sign-up, every dialog and the toasts in the regal look

Owner check pending. Nothing here is called ready until the owner has checked it (18-12).

## Failures and blockers first

1. **The DIALOGS table is out of date on the latest main (not caused by this plan).** After merging the latest
   origin/claude/trusting-lovelace-14uut5 (18-07, 18-08, 08-10 and other phases), `grep -o "U.dialog(" assets/js/*.js`
   finds **46** call sites; `screens18.js` DIALOGS (18-01's file, not this plan's) has **34** rows. Unlisted: ach-ui.js 4
   (lines 341, 371, 405, 567), console.js 3 of 6, dataroom-ui.js 1, diy.js 1 of 2, inbox-ui.js 2, signin.js 1. Because of
   that, both FLOWS LOOK's count line and SAME SCREENS fail on the merged tree:
   ```
   FAIL dialogs-desktop dialogs-desktop every U.dialog call site measured: 34 of 46
   FAIL dialogs-desktop the DIALOGS table names every call site: 34 rows for 46 call sites   (SAME SCREENS)
   look-flows: FLOWS LOOK: FAIL (parts run: 6) - dialogs-desktop, dialogs-phone
   same-screens: SAME SCREENS: FAIL (parts run: 11) - dialogs-desktop, dialogs-phone
   ```
   The 12 new dialogs open on the same shared `#dlg`, so they take this plan's look, but nobody has measured them.
   Fix (orchestrator's decision): add the 12 rows to screens18.js DIALOGS (setup and opener each), then rerun both checks.
   On the pre-merge tree (before main's new dialogs) SAME SCREENS passed 11/11 and every one of the 34 rows passed.
2. **esign.js#7 on the phone (Decline to sign, the W-9 signing view):** after Escape, focus goes to the page body on this
   tree; the base tree returns it to the Decline button. Repeatable in the full dialogs-phone run (3 runs), **passes when
   the row runs alone or with its neighbours** (2 runs). Diagnosed so far: both trees have identical state at open
   (focus in the reason textarea, scroll 0, the opener still the same element after close), and the opener sits 19px
   lower on this tree (the phone form panel padding). The dialog code relies on the browser's own focus restore
   (app.js dialog/closeDialog, unchanged). Cause not found; not fixed, and the check is not loosened.
   ```
   FAIL dialogs-phone dialogs-phone esign.js#7 diy: Escape closes it and focus returns where the base tree returns it (BODY)
   ```
3. **"Cancel this invitation?" (invitations.js#4) has no close X**, on the base tree too. The spec wants the X on every
   dialog; adding one is markup in invitations.js (not this plan's file). The check prints a NOTE for it and still measures
   its title. It closes with its own buttons, Escape and back.
4. **Full closing gate (gate18.sh) not run**, on the orchestrator's order (no full gate; one full gate on the merged tree
   before 18-12). The sloplint18 step (Task 3, step 0) was not run either.

## Verify lines

Task 1 (plan's command, verbatim), on 4a03d126's parent tree:
```
PASS invitation-phone 390: no page error
FLOWS LOOK: PASS (parts run: 2)
T1_VERIFY_EXIT=0
```
Task 2, before the main merge (all 34 rows): dialogs-desktop passed every row (34 of 34 measured); dialogs-phone passed
every row except esign.js#7 (failure 2); toasts and signup passed (`FLOWS LOOK: PASS (parts run: 2)` for signup,toasts).

The phase's onboarding and dialog checks (Task 3's list), fresh, on 4a03d126 (before the main merge):
```
email-dialog: EMAIL DIALOG: PASS (parts run: 3)
forms-flow: FORMS FLOW: PASS (cases run: 34)
bank-step-typing: BANK STEP TYPING: PASS (parts run: 2)
tax-request-leave: TAX REQUEST LEAVE: PASS (parts run: 5)
press-and-co-investor: PRESS AND CO-INVESTOR: PASS (parts run: 10)
co-investor-server: CO-INVESTOR SERVER: PASS (parts run: 5)
safari-finish: SAFARI FINISH: PASS (parts run: 6)
no-network: NO NETWORK: PASS (parts run: 3)
same-screens: SAME SCREENS: PASS (parts run: 11)
```
After merging main (base for comparison: the start commit merged with the same main, 4efafad7, whose diff to this tree is
only this plan's three files): FLOWS LOOK ran 6 parts, 460 PASS lines; it fails only on failures 1 and 2 above.

RED: `red-1.txt` `FLOWS LOOK: FAIL (parts run: 2) - invitation-desktop, invitation-phone` (16 FAIL lines on the start
tree: step list 220px, numbers not Brygada, 6px progress bar, form not a bordered panel, 32px padding, no saved line at
16px phone padding, actions 40px); `red-2.txt` `FLOWS LOOK: FAIL (parts run: 4) - dialogs-desktop, dialogs-phone, toasts,
signup` (253 FAIL lines on Task 1's tree: 19.2px titles, no border, the firm radius in the console, confirms not red,
toast on the old ink, sign-up card without a border and with 14px fields).

## What changed (assets/css/portal.css, assets/css/diy.css only; onboarding.js untouched)

- Invitation, activation and bank update steps: the step list in a 240px column with Brygada 1918 numbers (old-style),
  done steps in ink with an ink ring, the current one ringed 2px in the sponsor's fill colour; "Step n of m" over a 2px
  rule in the fill colour (role and values unchanged); the form one panel (1px rule, 22px or the firm's corners, the
  panel shadow) with 40px padding, 16px on phones; actions on a 1px hairline with Back at the left and the primary at the
  right; on phones every action is 44px, full width, **Back first as today's markup puts it** (focus order = visual order;
  the spec's "primary first" would need a markup change).
- The shared dialog: panel at elevation 2 (white, 1px rule, 22px from the console and the firm's corner style on
  investor pages, the pop shadow), navy scrim at 55%, title 24px Brygada with the close X held on its row at every width
  (the title block shrinks and wraps), widths unchanged (measured equal to the base tree within 1px on every row at 1280
  and 390); the ten destructive confirmations of the spec filled red with light text (by their existing data-action or
  form: dist-cancel-go, co-remove-yes, es-agreement-remove-yes, iv-conn-remove-confirm, inv8-cancel-yes, es-tpl-del-yes,
  es-reread-yes, es-delete-yes, es-void and es-decline submit).
- Toasts: navy surface, light 14px text, 10px corners; timing unchanged (app.js not edited).
- Sponsor sign-up (diy-start): one panel, 40px padding (16px on phones), fields 1px control edge, 10px corners, 16px text,
  the primary in navy; join-<id> body takes the onboarding panel. Every word unchanged.

## Deviations

- look-flows.js loads same-screens.js's own setups (SETUP, press, route, closeByX ...) by compiling its source without its
  final runParts call, so every dialog opens exactly as SAME SCREENS opens it; same-screens.js itself is not edited.
- Focus after Escape is judged against the base tree's behaviour for the same row (a dialog opened from inside another
  returns focus to the page control that opened the first, today and after), not always the last opener.
- Built on main + wip/18-07 + wip/18-09 (18-09's branch head 7ce7c07a, not yet on main), then main merged again before
  this SUMMARY as the orchestrator asked. 18-09 is not on main yet; when it lands, a rerun is due.
- One commit per task for code (RED, Task 1, Task 2) plus the merge; the plan's Task 3 commit is this SUMMARY.

## Screenshots (P6_OUT/look-flows)

invite-1/2 at 1280 and 390, activation-1280, signup and join at 1280 and 390, toast-1280, and dlg-* for the first rows
and every destructive dialog at both sizes.

## Rerun after 18-09 landed on main (merge 2a64f357; comparison base 0 = start commit merged with the same main)

Failures first:
- FLOWS LOOK: FAIL (parts run: 6) - dialogs-desktop, dialogs-phone. Only two kinds of line fail: the count line
  ("34 of 47": main now has 47 U.dialog call sites; the missing rows are being added on wip/dialog-rows by another agent,
  not here), and esign.js#7 on the phone (below). 460 PASS lines; invitation-desktop, invitation-phone, signup and toasts pass.
- SAME SCREENS: FAIL (parts run: 11) - dialogs-desktop, dialogs-phone: only "the DIALOGS table names every call site:
  34 rows for 47 call sites" and "call sites without a row: 13"; every screen comparison passes.
- PHONE LAYOUT: FAIL (parts run: 8) - owner-phone, owner-desktop: "Create my portal" opens #signin-setup, and "Update bank
  account" / "Verify now" boxes 21px high (failure 14). **The same lines fail on the comparison base without this plan's
  changes** (run on that tree, identical output): already on main, not caused by 18-11.
- esign.js#7 phone focus after Escape: **alone 3 of 3 PASS; in the full dialogs-phone run 3 of 3 FAIL** (focus on BODY;
  the base tree returns it to the Decline button). Cause not found.

Passing on 2a64f357:
```
email-dialog: EMAIL DIALOG: PASS (parts run: 3)
forms-flow: FORMS FLOW: PASS (cases run: 34)
bank-step-typing: BANK STEP TYPING: PASS (parts run: 2)
tax-request-leave: TAX REQUEST LEAVE: PASS (parts run: 5)
press-and-co-investor: PRESS AND CO-INVESTOR: PASS (parts run: 10)
co-investor-server: CO-INVESTOR SERVER: PASS (parts run: 5)
safari-finish: SAFARI FINISH: PASS (parts run: 6)
no-network: NO NETWORK: PASS (parts run: 3)
```
"Cancel this invitation?" without an X: left as it is (noted for later by the orchestrator).
