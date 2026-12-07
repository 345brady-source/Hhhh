---
phase: 15-security
plan: 16
subsystem: console (served pages and the no-server preview)
tags: [security, sign-up, sign-in-and-security, idle, team, roles, guide]
status: built, owner check pending
requires: [15-04, 15-05, 15-07, 15-14, 15-17]
key-files:
  created: [.planning/phases/15-security/checks/security-flow.js]
  modified: [assets/js/diy.js, assets/js/signin.js, assets/js/session.js, server/help/guide.md, server/lib/help-guide.mjs, .planning/tools/preview/help-data.js]
  modified-outside-list: [.planning/phases/15-security/checks/signin-flow.js, .planning/phases/15-security/checks/workspace-server.js, .planning/phases/13-email-overhaul/checks/portal-mail.js]
---

# 15-16 summary: sign-up through the server, Sign-in and security, the idle question, the Team page with five roles

Nothing here is ready until the owner has checked it (the plan's human check, at 15-11).

## Failures and what was not run (read first)

- **The full phase gate (gate15.sh) was NOT run** (orchestrator's standing order: only the steps the verify greps for).
  So the verify line `GATE_EXIT=0` does not exist for this build. Run instead:
  - SECURITY FLOW, all 7 parts, through heavy.sh: PASS.
  - Server tests, this tree and the base tree (base 72ffaaea extracted to O/gate/base-tree, removed after):
    669 = base 669 + 0 declared (no server test file changed).
- **A bug I introduced, caught and fixed:** after the first full SIGNIN FLOW rerun, 5 of its 6 parts failed: on a served
  sign-in, "I have saved them" went to `#overview` (the investor home) instead of the console. Cause: my change to
  signin.js `finish()` chose the destination before the session was read. Fixed in d4c33de1; SIGNIN FLOW then 6/6 PASS.
- **Checks broken only by the plan's intended change, smallest fix each (outside the file list):**
  - signin-flow.js preview-demo: the preview sign-up now leads to the demo set-up, not the console; the wait accepts both.
  - workspace-server.js preview-same: same reason, same one-line wait change.
  - portal-mail.js (13-08's check, phase 13): its two Team hint constants were the old preview hints; now the plan's demo
    line `Simulated in this demo: a live portal emails them a link to set a password and turn on two-step sign-in.`
    13-08's toasts are unchanged and its toast parts pass.
- **Not mine, seen while checking:**
  - ROLES TABLE fails on this tree AND on the base tree: `console-messages has no row and is not in DEFAULT_PAGES;
    console-dataroom has no row and is not in DEFAULT_PAGES` (phase 14's pages, roles.js). Not touched here.
  - CSP PAGES: its two WebKit parts fail with "WebKit starts on this machine" (no WebKit here; the orchestrator's
    standing NOT RUN, as 15-06 and 15-18). Its two Chromium parts pass.
  - The phone part runs Chromium with the iPhone profile and prints one NOTE line (no WebKit). WebKit and the real
    iPhone are covered only by the owner's check.
- **RED of signup-preview did not fail on this tree**: Task 1's diy.js change built the preview sign-up together with the
  served one. To show the part detects the missing feature it was run on the base tree: FAIL (red-2-preview-base.txt).

## Verify lines (verbatim, O = SCRATCH/exec-15-16)

Task 1 (`O/p1.txt`):
```
PASS signup-server this device’s storage holds no password and no recovery code
PASS signup-server no page error
PASS signup-server no request left this machine
SECURITY FLOW: PASS (parts run: 1)
TASK1_VERIFY_EXIT=0
```
Task 2 (`O/p2.txt`, 54 PASS, 0 FAIL):
```
PASS idle alone: at 58 minutes the page asks "You will be signed out in 2 minutes. Stay signed in?"
PASS idle alone: at 60 minutes the sign-in page
PASS idle alone: no page error
SECURITY FLOW: PASS (parts run: 4)
TASK2_VERIFY_EXIT=0
```
Task 3 (the steps its verify greps for, run on their own; `O/p3.txt` 92 PASS, 0 FAIL):
```
help-data.js: current (guide 911f0ec4a8a2)
UNTOUCHED_OK   (git diff --quiet base HEAD -- index.html server/lib/auth.mjs server/lib/team.mjs server/index.mjs assets/js/app.js assets/js/console.js assets/js/portal.js)
PASS phone phone: no page error
SECURITY FLOW: PASS (parts run: 7)
server tests: this tree # tests 669 / # pass 669 / # fail 0; base tree # tests 669 / # pass 669 / # fail 0 → 669 = base 669 + 0 declared
base-tree-removed
```
Other checks rerun on the final tree (P15_BASE = base tree): `SIGNIN FLOW: PASS (parts run: 6)`, `WORKSPACE SERVER: PASS
(parts run: 7)`, `PORTAL MAIL: PASS (parts run: 9)`, `SERVED PORTAL: PASS (parts run: 2)`, `TOTP FRAME: PASS (parts run:
2)`, `INVESTOR VIEW: PASS (cases run: 3)`, `SECTIONS: PASS (cases run: 2)`; server help-guide test 9/9.

## RED runs

- red-1.txt: `FAIL signup-server a visitor with no session sees the sign-up form on a served page :: {"hash":"#signin",...}`
  … `SECURITY FLOW: FAIL (parts run: 1) - signup-server`
- red-2.txt: `FAIL security-page the person bar links to Sign-in and security`, `FAIL idle stay: at 58 minutes the page asks
  ...` … `SECURITY FLOW: FAIL (parts run: 3) - security-page, idle` (signup-preview passed, see above);
  red-2-preview-base.txt: `FAIL signup-preview a common password gets the server’s sentence under Password` …
  `SECURITY FLOW: FAIL (parts run: 1) - signup-preview`
- red-3.txt: `FAIL team-server the Team page shows the five roles with the table’s one-line descriptions :: []`, `FAIL
  team-server the invitation is made on the server as Staff and listed :: {"listed":true,"server":false}` …
  `SECURITY FLOW: FAIL (parts run: 3) - team-server, team-preview, phone`

## What was built

- **Sign-up (diy.js, SE-01, W-09).** Served page: `POST /v1/auth/signup`; refusals under the field (password sentences
  under Password, the rest under Work email); the first workspace is built under the server's workspace id, held by
  `NS.session.first(ws)` and saved (version 0) once two-step is on; then the set-up screen. Preview: the portal is made in
  the browser as before, then `NS.signin.demo.enroll` and the demo set-up. A common password is refused with the server's
  sentence in both. The hint stays word for word.
- **Sign-in and security (signin.js, SE-02, SE-09, C-03):** password change, two-step status with 'Set up on a new phone'
  and 'New recovery codes' (a current code first), the sessions list with 'This device' and 'Sign out everywhere else',
  the Owner's investor rule. A change the server asks the password again for opens 'Enter your password again' first.
- **Idle question (signin.js + `NS.session.lastCall()`):** at idle minutes − 2 the dialog; at the limit the sign-in page.
- **Team page (diy.js, SE-05, W-10):** roles.js LABELS and LINES; served page through /v1/team, transfer and 15-04's
  two-step reset; the hint says what really happened.
- **Guide:** console-team step 2 and the roles paragraph (research 8.3 text, word for word), skip line for
  console-security. **Sponsor guide 46,602 → 46,582 bytes (−20)**; investor 14,864 unchanged.

## Deviations

1. **'On since <date>' is shown as 'On'.** The server gives no date for two-step (me() has `twoStep: true` only) and this
   plan may not change server files. Status reads `On · 9 recovery codes left`.
2. **The Owner's saved role in the preview stays 'admin' with `owner: true`** (shown as Owner, no select). The plan said
   the normalizer makes it role 'owner'; app.js:833, invitations.js:124 and bluesky.js:135 find the change log's actor by
   role 'admin', and those files are not this plan's. Teams with no member marked owner get their first admin marked.
3. **Make Owner and Reset two-step only on served pages.** In the preview nobody but the Owner has a sign-in on the
   device, so there is nothing to hand over or reset.
4. **Served page, before any invitation is sent the hint is empty**: whether the server will email or give a link is
   known only from its answer (`sent`); after it, the matching hint is shown.
5. **New words (owner may change):** 'Your new password is saved.' (password changed), 'On' / 'Off', 'Until' (Renew date
   field), the Make Owner question '<name> becomes the Owner. <name> becomes an Admin.', 'Cancel', 'Active' (served rows:
   the server gives no join date).
6. **signin.js gate:** on a served page with no session, `#diy-start` (the sign-up form) opens again; nothing on the
   sign-in page links to it (not in the plan). Open for the owner: how a new firm reaches the sign-up page on a live portal.
7. **Preview password change** keeps the same salt (the recovery hashes use it); the demo protects nothing real and says so.
8. After 'New recovery codes' or 'Set up on a new phone', 'I have saved them' returns to Sign-in and security.

## Phone results (Chromium, iPhone profile 390 x 844, touch)

Sign-in and security and the Team page: the person bar's 'Sign-in and security' and 'Sign out' on screen, no sideways page
scroll; the Make Owner dialog scrolls to both buttons. Seen in the screenshot, not judged by the check: the Team table
scrolls sideways inside its box on the phone (Status and the row buttons are to the right), as other console tables do.

## Screenshots for the owner (SCRATCH/exec-15-16/shots, not committed)

security-signup-server-form.png, security-signup-server-console.png, security-signup-preview-setup.png,
security-security-page.png, security-idle-question.png, security-team-server.png, security-team-make-owner.png,
security-team-link.png, security-team-preview.png, security-phone-security.png, security-phone-team.png,
security-phone-team-dialog.png.

## Commits (branch wip/15-16)

d9427a27 RED signup-server · 10b0b794 save served sign-up · 4bb058c6 Task 1 · 7a13a877 save Task 2 parts · cd223f35 RED
Task 2 · d5ede1bc save Task 2 code · 21c8dfe8 Task 2 · c1d90292 SIGNIN FLOW preview-demo fix · ea7f595b save Task 3 parts ·
38a74b17 RED Task 3 · 92eb1799 save Team page · 818eb10e guide · d4c33de1 finish() fix and two check fixes · (this) summary.
