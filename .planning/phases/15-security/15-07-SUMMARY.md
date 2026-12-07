---
phase: 15-security
plan: 07
subsystem: sign-in screens (served console and no-server preview)
tags: [security, sign-in, two-step, recovery-codes, reset, invitation, preview-demo]
status: built, owner check pending
requires: [15-02, 15-04, 15-05, 15-14, 15-15, 15-17]
provides:
  - assets/js/signin.js (NS.signin)
  - assets/css/signin.css
  - .planning/phases/15-security/checks/signin-flow.js (SIGNIN FLOW, 6 parts)
key-files:
  created: [assets/js/signin.js, assets/css/signin.css, .planning/phases/15-security/checks/signin-flow.js]
  modified: [assets/js/app.js, diy.html, portal.html, server/help/guide.md]
---

# 15-07 summary: the sign-in screens

Nothing here is ready until the owner has checked it on his iPhone (the plan's human check, at 15-11).

## Failures and what was not run (read first)

- **The full phase gate (gate15.sh) was NOT run** (orchestrator's order: run only the steps the verify greps for). The
  steps Task 3's verify greps for were run on their own:
  - SIGNIN FLOW, all 6 parts, through heavy.sh: PASS.
  - Server tests, this tree and the base tree (base-commit extracted to O/gate/base-tree, removed after): 659 = 659 + 0.
  - Not run: the reference gate, the other phase checks, the gate's own control and wiring steps. So the verify line
    `GATE_EXIT=0` does not exist for this build.
- Added (not required by the verify, because app.js's served boot changed): WORKSPACE SERVER (15-17's check), all 7 parts
  with P15_BASE = the base tree: PASS.
- **WebKit is not installed here.** The phone part runs Chromium with the iPhone profile (390 x 844, touch, iOS user
  agent) and prints one NOTE line, as totp-frame.js does. WebKit and the real iPhone are covered only by the owner's check.
- Nothing failed after the code of each task was written: every part passed on its first run after its RED.
- The phone part judges each screen itself (way out on screen and not covered, no sideways scroll, the primary button
  reachable at the end of the page) instead of calling P6 ways-out.js / email-dialog.js, which work on other screens.
  These screens have no dialogs, so "every dialog scrolls" has nothing to judge.
- `make-help-data.mjs --verify`: `help-data.js: current (guide 800d902fffb2)`; help-data.js was left untouched.
- server/lib/help-guide.mjs: rebuilt, unchanged (skip lines are not in the generated module).

## Verify lines (verbatim)

Task 1 (`O/p1.txt`, `O/guide.txt`):
```
PASS first-sign-in the session has ended (GET /v1/auth/me answers 401)
PASS first-sign-in no page error
PASS first-sign-in no request left this machine
SIGNIN FLOW: PASS (parts run: 1)
# fail 0  (help-guide test)
TASK1_VERIFY_EXIT=0
```
Task 2 (`O/p2.txt`):
```
PASS phone phone code: the way out is on screen, the page fits the width and its button is reachable
PASS phone phone: the code opens the console
PASS phone phone: no page error
SIGNIN FLOW: PASS (parts run: 5)
TASK2_VERIFY_EXIT=0
```
Task 3 (the steps its verify greps for, run on their own):
```
untouched-ok   (git diff --quiet <base> HEAD -- index.html diy.js portal.js console.js server/lib server/index.mjs, help-guide.mjs excepted)
help-data.js: current (guide 800d902fffb2)
PASS preview-demo no sample portal shows a sign-in page or a person bar
PASS preview-demo no request was made (none sent, none refused)
PASS preview-demo no page error
SIGNIN FLOW: PASS (parts run: 6)      (85 PASS lines, 0 FAIL)
server tests: this tree # tests 659 / # pass 659 / # fail 0; base tree # tests 659 / # pass 659 / # fail 0  → 659 = base 659 + 0 declared
WORKSPACE SERVER: PASS (parts run: 7)
base-tree-removed
```

## RED runs (O = SCRATCH/exec-15-07)

- red-1.txt: `FAIL first-sign-in a console person with no session sees the sign-in page :: {"hash":"#diy-start",...}` …
  `SIGNIN FLOW: FAIL (parts run: 1) - first-sign-in` (the served console showed the sign-up page).
- red-2.txt: `FAIL code the right password of a person with two-step leads to the code screen`, `FAIL reset #confirm-<token> says
  "Your email address is confirmed."`, `FAIL accept the link opens the invitation page ...`, `FAIL phone ran to the end` …
  `SIGNIN FLOW: FAIL (parts run: 4) - code, reset, accept, phone`.
- red-3.txt: `FAIL preview-demo ran to the end :: frame.evaluate: TypeError: NS.signin.demo.enroll is not a function` …
  `SIGNIN FLOW: FAIL (parts run: 1) - preview-demo`.

## NS.signin's API as built (for 15-09, 15-16, 15-19)

- `gate(route)` → the route to show instead, or ''.
  - Served page: reset/accept/confirm always ''; a standalone page other than diy-start and the sign-in views (invite-,
    sign-, co-, join-, unsubscribe-, taxdoc-) ''; otherwise by the session's stage: none → 'signin', 'setup' →
    'signin-setup', 'code' → 'signin-code', 'full' → '' (a sign-in view or diy-start → 'console', investors 'overview').
  - Preview: a portal whose Owner entry has `demoAuth` uses the demo stage the same way; any other portal (all samples) ''.
    reset/accept/confirm go to the console in the preview (their links come only from a server's email).
- `bar()` → the person bar HTML for console routes ('' with no full session or for an investor).
- `setup(aud)`, `code(aud)` with aud 'console' | 'investor': set the audience and open 'signin-setup' / 'signin-code'.
  The investor audience draws the portal's pt-auth header with the firm's lockup (no platform name); the reset request
  then sends `workspace: NS.app.state.clientId`.
- `demo`: `enroll(holder, {email, password})`, `signIn(holder, password)` → {stage}, `startSetup(holder)` → {key, otpauth},
  `confirm(holder, code)` → {recoveryCodes}, `check(holder, code)`, `useRecovery(holder, code)`, `signOut()`. All promise-
  based. `holder.demoAuth = { salt, hash, iter, kdf, key, lastStep, recovery: [{hash, used}] }`; kdf 'pbkdf2' (WebCrypto
  PBKDF2-SHA-256, 100000) or 'hmac' (totp.js browserHmac in a loop, 2000) where the frame has no WebCrypto. `enroll`
  counts the person who chose the password as signed in on this device. The demo session is in memory only (a reload asks
  to sign in again). The issuer is the workspace's `tenant.name`.
- Routes: signin, signin-code, signin-setup, signin-codes, reset (no param: request page; `reset-<token>`), accept
  (`accept-<token>`), confirm (`confirm-<token>`).
- 15-17's known issue is closed: on a served page with no session, #diy-start now goes to the sign-in page, so the sign-up
  form can no longer be submitted there (15-16 sends sign-up through the server).

## Deviations

1. **Script order.** The plan puts signin.js before app.js; app.js sets `NS.views = {}`, `NS.ui` and `NS.forms`, so
   signin.js loads right after app.js. totp.js and roles.js load after session.js, before app.js, as planned.
2. **Words not in the plan's list** (all needed for a screen to work; the owner may change them):
   - 'Which firm do you want to sign in to?' and 'Back' ('choose').
   - 'Two-step sign-in' (heading of the set-up and code screens), '6-digit code' (field label), 'Recovery code' and
     'Use the authenticator app' (the code field's other mode).
   - 'Choose a new password' (heading), 'Save new password' (button), 'The two passwords are not the same.',
     'Your new password is saved. Sign in with it.' (toast after a reset), 'Back to sign-in'.
   - 'Continue' (the confirmation page's way on, to #console, which the gate turns into the sign-in page without a session).
   - The Owner's name in the person bar has `aria-label` = the name.
3. **Preview sign-in page.** No 'Forgot your password?' in the preview (no email can be sent); its way out is the sign-up
   page's own 'Explore a sample portal' link (diy.js's existing diy-sample action).
4. **demoAuth has a `kdf` field** beside salt, hash and iter, so the hash can be checked again on the same device whether
   or not the frame offered WebCrypto when it was made.
5. **Codes file name.** On a served page the workspace is not loaded yet when the codes show, so the firm's name comes
   from the set-up answer's otpauth issuer (the server's workspace name): 'Harbor Ridge Capital recovery codes.txt'. In
   the preview it is the tenant's short name.
6. **Checks.** signin-flow.js starts the SMTP stand-in (server/test/smtp-fake.mjs) itself for reset and accept, rather
   than through lib15.js (not in this plan's files). The 'choose' case is tested in part code.
7. **Commits.** Task 2's code is in the save commit fa09b461 and Task 3's in 49674abe (the save before each run held the
   finished code; nothing changed after).

## Phone results

Chromium with the iPhone profile, 390 x 844, touch (taps): sign-in, set-up, recovery codes and code screens each had a way
out on screen at the top, no sideways scroll and their button reachable; the console opened after the codes and after the
code. Not checked on the owner's iPhone or in WebKit.

## Screenshots for the owner (SCRATCH/exec-15-07/shots, kept for the owner, not committed)

signin-flow__first-sign-in__signin-signin.png (sign-in), …__signin-setup.png (set-up), …__signin-codes.png (recovery codes),
…__signin-console.png (console with the person bar), signin-flow__code__signin-code.png, signin-flow__code__signin-choose.png,
signin-flow__reset__signin-reset-request.png, …__signin-reset-new.png, …__signin-confirm.png,
signin-flow__accept__signin-accept.png, signin-flow__preview-demo__signin-preview-{signin,setup,codes,code}.png,
signin-phone-{signin,setup,codes,code}.png.

## Commits (branch wip/15-07)

- ea391cb5 test(15-07): RED part first-sign-in
- 1d034109 wip(15-07): save before the first-sign-in run
- 1a45b206 feat(15-07): sign-in, two-step set-up, recovery codes, the gate and the person bar (Task 1)
- 69b84f8e wip(15-07): save parts code, reset, accept, phone before the RED run
- 8ac41e46 test(15-07): RED parts code, reset, accept, phone (red-2)
- fa09b461 wip(15-07): save the code, reset, invitation and confirmation pages before the run (Task 2 code)
- c1a45a4e test(15-07): RED part preview-demo
- 49674abe wip(15-07): save the preview's on-device check before the run (Task 3 code)
- (this commit) docs(15-07): summary
