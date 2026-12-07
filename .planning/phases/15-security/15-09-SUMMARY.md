---
phase: 15-security
plan: 09
subsystem: investor sign-in (served portal and no-server preview)
tags: [security, sign-in, two-step, password, reset, co-investor, guide]
status: built, checks pass after option A and the merge; full gate not run; owner check pending
requires: [15-04, 15-07, 15-14, 15-15, 15-16]
key-files:
  created: [.planning/phases/15-security/checks/investor-signin.js]
  modified: [assets/js/portal.js, assets/js/onboarding.js, server/help/guide.md, server/lib/help-guide.mjs, .planning/tools/preview/help-data.js]
  modified-outside-list: [server/lib/auth.mjs, assets/js/signin.js, server/test/auth-reset.test.mjs]
---

# 15-09 summary: the investors' side of sign-in

Nothing here is ready until the owner has checked it on his iPhone (the plan's human check, at 15-11). The full gate was not run.

## Update 2: merged the combined tree (ee17bc7e), the managed edition restored (base 908b57fd)

**Failures and open points first**
- **The Task 3 verify greps fail again, by the orchestrator's rule that index.html must stay byte-identical.** Each counts
  1 instead of 0: 'sample-password' in portal.js, 'text message' in onboarding.js, and `row('Two-step verification', 'On')`
  in portal.js. All three are now on managed-edition-only paths.
  - The plan's must-haves (W-08, W-10) do not name an edition. The plan and the byte-identical rule conflict here, and the
    orchestrator decides.
  - What the managed edition keeps, exactly as at 908b57fd:
    - the prefilled 'sample-password' and any password accepted;
    - 'Two-step verification: On' on Account;
    - the typed activation's 10-character rule and its 6-digit-code sentence ('authenticator app or a text message');
    - the co-investor seeing the main investor's W-9 as before.
- **NDA ESIGN managed still FAILS:** `index.html: an investor's signing page (env-managed-check, sent) equals the base
  tree's byte for byte :: {"now":4700,"was":4533}` (P14_BASE = dee9a266).
  - **Not caused by this branch:** the same line fails on 908b57fd, which does not contain this branch (`O/c-nda-b908.txt`),
    and on ee17bc7e.
- **The orchestrator's two timeouts (MESSAGES FLOW managed, NDA ESIGN signup and managed) did not reproduce here.** I ran
  them on ee17bc7e itself, before my fix:
  - `MESSAGES FLOW: PASS (parts run: 1)`;
  - NDA signup PASS; NDA managed fails only on the byte line above.
  - I found no hanging wait and did not change anything for them. The cause is not known.
- **Sample investors in the self-serve preview.** The plan line that decides it: "account view 'Sign-in and delivery': row
  'Two-step sign-in': 'Off' and a 'Turn on' button, or 'On' and 'Turn off', or 'On, required by <firm short name>' (from
  me's firm.investorTwoStep on a served page; never required in the preview); row 'Password' with 'Change password'".
  - The plan does not exempt sample investors, so leaving the rows out for them is my deviation, not the plan's.
  - It now applies to the self-serve preview only.
  - Reason: a sample investor has no sign-in on the device, and `NS.signin.demo.confirm` needs one, so 'Turn on' cannot
    work for them.
  - Decision open: keep the omission, or show 'Off' with no button.

**What changed**
- portal.js: in the managed edition (`!NS.EDITION.diy`), the sign-in page, its form, Account's two rows and the
  co-investor view are the base markup and behaviour verbatim. The self-serve edition keeps this plan's changes.
- onboarding.js: the managed typed activation's login step and its 10-character check are verbatim from the base.
- `git diff 908b57fd -- index.html`: no change.

**Reruns (O = SCRATCH/exec-15-09)**
- `ROLES FLOW: PASS (parts run: 1)`: managed-same, P15_BASE = 908b57fd.
- `PORTAL MAIL: PASS (parts run: 1)`: managed-same, P13_BASE_COMMIT = 908b57fd.
- `MESSAGES FLOW: PASS (parts run: 1)`: managed, P14_BASE = 908b57fd.
- `NDA ESIGN: FAIL (parts run: 2) - managed`: signup PASS; managed fails only on the byte line above (not this branch).
- `INVESTOR SIGNIN: PASS (parts run: 7)`: 129 PASS.
- `SIGNIN FLOW: PASS (parts run: 6)`: 85 PASS.
- `SECURITY FLOW: PASS (parts run: 7)`: 92 PASS, P15_BASE = 908b57fd.
- 908b57fd is written to exec-15-08/ and exec-15-16/base-commit.txt.

## Update after the orchestrator's decision (option A) and the merge of main b7ecb9bc

- **Two files outside the plan's list were changed, on the orchestrator's order (option A of failure 1 below):**
  - `server/lib/auth.mjs` resetRequest: an investor's reset link is now `${PUBLIC_URL}/?tenant=<workspace>#reset-<token>`. A
    team person's link is unchanged. This is needed because a link with no firm opened the new-password page in the
    platform's look.
  - `assets/js/signin.js` reset view: on a served page whose address has `?tenant=`, the reset page opens in the investor
    (firm) look. After saving, it goes back to the firm's sign-in page.
- **New server test**, `server/test/auth-reset.test.mjs` 'investor link names the firm'. Its gate line went from tests 6 to
  tests 7.
  - RED (`O/red-4.txt`): `expected: 'http://127.0.0.1/?tenant=harbor-ridge-capital'`, `actual: 'http://127.0.0.1/'`.
  - GREEN: `# tests 7`, `# pass 7`, `# fail 0`.
- **Merged** origin/claude/trusting-lovelace-14uut5 at b7ecb9bc (merge commit b9e50983).
  - guide.md conflicted in the account and sign-in entries. I took main's trimmed text and put this plan's 'Sign-in and
    delivery' bullet and sign-in sentences into it.
  - help-guide.mjs and help-data.js were rebuilt. `help-data.js: current (guide a7521c3f0fd2)`.
- **Guide bytes after the merge:**
  - Investor: main 15,131 → 15,618 (+487, within +500).
  - Sponsor: main 46,267 → 46,754, under the 48,000 limit. Help-guide test 9/9.
- **Final runs on the merged tree:**
  - `INVESTOR SIGNIN: PASS (parts run: 7)`: 129 PASS, 0 FAIL (`O/all7b.txt`).
  - Server suite: `# tests 676`, `# pass 676`, `# fail 0`. Main b7ecb9bc: `# tests 675`, `# pass 675`, `# fail 0`. So
    676 = 675 + 1 declared.
  - signin.js changed, so 15-07's reset part was rerun: `SIGNIN FLOW: PASS (parts run: 1)` (16 PASS). The team's reset
    page is unchanged.
- ROLES FLOW and SECURITY FLOW were not run. b7ecb9bc was written to SCRATCH/exec-15-08/base-commit.txt and
  SCRATCH/exec-15-16/base-commit.txt, as asked.
- Items 1 and 2 under "Failures" below are closed by this update. Items 3 to 6 still stand.

## Earlier report (before option A and the merge)

Nothing here was ready: one check part failed, the help-guide test failed on the sponsor guide's byte limit, and the full
gate was not run.

## Failures and what was not run (read first)

1. **INVESTOR SIGNIN ends FAIL: `INVESTOR SIGNIN: FAIL (parts run: 7) - forgot`.** 128 PASS lines, 1 FAIL line.
   - The failing line:
     `FAIL forgot the link opens the new-password page in the firm’s brand (the firm named, no platform name) :: {"text":"Carrow & Vale\nChoose a new password\n\nHarbor Ridge Capital\n\n...","platformMark":true}`
   - Cause: the server emails `${PUBLIC_URL}/#reset-<token>` (server/lib/auth.mjs resetRequest). The link carries nothing that
     says the person is an investor or which firm it is. A fresh page then opens signin.js's reset page in its default
     console look, which shows the platform's wordmark. After saving, it goes to the console's sign-in page (`#signin`), not
     the firm's.
   - Everything else in the part passes: the request page is in the firm's look, the request names the firm, the link
     arrives, the new password is saved, the old one is refused, and the new one opens the investor's Home.
   - This plan may not edit signin.js or any server file. **Decision needed (orchestrator or owner):**
     - **A (recommended):** auth.mjs adds the investor's workspace to an investor's reset link (`?tenant=<id>`), and
       signin.js's reset page uses the investor look when the page has a tenant. This changes two files outside this plan.
     - **B:** portal.js forces the investor look on every reset page. The team's reset page would lose the console look too.
     - **C:** leave it as it is, and investors see the platform's mark on the new-password page.
   - I made no change for this. The check is not loosened.
2. **The help-guide server test fails on the byte limit only:** `sponsor guide is 48440 bytes (limit 48,000)`.
   - The other 8 help-guide tests pass.
   - The sponsor guide includes the investor entries, so it was 47,953 bytes before this plan and 48,440 after.
   - As instructed, I did not trim other entries.
   - Investor guide: **15,269 → 15,756 bytes (+487, within the plan's +500)**.
   - Server suite on this tree: `# tests 669`, `# pass 668`, `# fail 1` (that test). Base tree: `# tests 669`, `# pass 669`,
     `# fail 0`. So 669 = base 669 + 0 declared.
3. **The full phase gate (gate15.sh) was NOT run** (orchestrator's standing order). `GATE_EXIT=0` does not exist for this
   build. What ran instead:
   - INVESTOR SIGNIN, all 7 parts.
   - The server suite on this tree and on the base tree.
   - help-data `--verify`.
   - The static greps and the untouched-files diff.
   - Not run: the other phase checks and every earlier onboarding walker the gate would run. Two of my changes could affect a
     walker that goes back to the login step:
     - the password fields are hidden once the sign-in exists;
     - the login step needs 15 characters.
   - I searched the checks: every walker types `investor-pass-123` (17 characters) and goes forward once. None was run.
4. **WebKit is not installed here.** The `honest` part runs Chromium with the iPhone profile (390 × 844, touch, iOS user
   agent) and prints one NOTE line. Safari is covered only by the owner's iPhone check.
5. The onboarding's set-up for a firm that requires two-step at the login step is **built but no part tests it**. That is
   the path where POST /v1/invite/login answers stage 'setup', the set-up runs, and then the flow's next step follows. The
   plan's `two-step` part tests the firm's rule at the sign-in page instead.
6. Preview screenshots at phone size were not taken. The helper calls `screenshot` on the frame, which has none, so the error
   was swallowed. The served screens have phone screenshots (below).

## Verify lines (verbatim, O = SCRATCH/exec-15-09)

Task 1 (`O/p1.txt`), the plan's verify block:
```
PASS served-signin Documents opens and names nobody else
PASS served-signin no page error
PASS served-signin no request left this machine
INVESTOR SIGNIN: PASS (parts run: 2)
TASK1_VERIFY_EXIT=0
```
Task 2: the six parts were run inside the final 7-part run (`O/all7.txt`). `two-step` passed on its own after the sign-out
fix (`O/t2b.txt`: `INVESTOR SIGNIN: PASS (parts run: 1)`, 18 PASS). Task 2's verify line `INVESTOR SIGNIN: PASS (parts run:
6)` would **not** be met, because `forgot` fails (failure 1).

Task 3:
```
help-data.js: current (guide 5db194aaf829)
sample-password: 0 / text message: 0 / fixed row: 0     (non-comment lines; baseline 1 each)
UNTOUCHED_OK   (git diff --quiet base HEAD -- index.html server/lib server/index.mjs assets/js/signin.js assets/js/app.js, help-guide.mjs excepted)
PASS honest preview code screen: a way out is on screen and the page fits the width
PASS honest preview: no request was made
PASS honest preview: no page error
INVESTOR SIGNIN: FAIL (parts run: 7) - forgot
server tests: this tree # tests 669 / # pass 668 / # fail 1 (help-guide sponsor bytes); base # tests 669 / # pass 669 / # fail 0
```

## RED runs

- `red-1.txt` (this tree before the code):
  - `FAIL login-step the password hint says 'At least 15 characters'`
  - `FAIL login-step 14 characters are refused with 'Use at least 15 characters.'`
  - `FAIL served-signin the firm’s sign-in page opens on the served portal :: {"hash":"#signin","text":"Carrow & Vale\nSign in to your console..."}`
  - Last line: `INVESTOR SIGNIN: FAIL (parts run: 2) - login-step, served-signin`
- `red-2.txt` (the base commit in a separate worktree, because Task 2's code went in with Task 1's):
  - `FAIL preview the preview’s sign-in page prefills no password :: true`
  - `FAIL preview the sample line ...`
  - `FAIL coinvestor preview co-investor: Documents shows 'Tax form on file' ...`
  - `FAIL two-step ran to the end`
  - `FAIL forgot ran to the end`
  - Last line: `INVESTOR SIGNIN: FAIL (parts run: 4) - two-step, forgot, preview, coinvestor`
- `red-3.txt` (base worktree):
  - `FAIL honest served sign-in: no false sentence and no platform name :: {"said":[],"named":"Carrow"}`
  - Last line: `INVESTOR SIGNIN: FAIL (parts run: 1) - honest`

## What was built

- **Firm's sign-in page on a served portal** (portal.js, SE-03, W-08):
  - The page opens with no session. It is standalone on served pages, so signin.js lets it through.
  - The firm comes from `GET /v1/workspace/brand?workspace=<?tenant=>`.
  - The password field has no value.
  - The password goes to `POST /v1/auth/signin` with the workspace, and a refusal shows the server's sentence in `#si-error`.
  - After the password:
    - stage `code` → `NS.signin.code('investor')`;
    - stage `setup` → `NS.signin.setup('investor')`;
    - stage `full` → the investor's own part and Home.
  - 'Sign out' (`#sign-in`) ends the session on the server and clears the workspace from memory. The form waits until then.
- **The preview's sign-in page:**
  - No prefilled password.
  - A sample investor signs in with any password, under the line 'Demo: sample investors sign in with any password here; a
    live portal checks it on its server.'
  - An investor who chose a password at the login step is checked with `NS.signin.demo.signIn`, then asked for the code on
    this page when two-step is on (`NS.signin.demo.check`).
- **Forgot your password?:**
  - Served: signin.js's request page in the investor look, naming the firm.
  - Preview: 13-08's sentence, unchanged.
- **Account, 'Sign-in and delivery'** (D-30, C-03, W-10):
  - 'Two-step sign-in' shows 'Off' with 'Turn on', 'On' with 'Turn off', or 'On, required by <firm short name>' (served only).
  - 'Password' row with 'Change password': current, new and confirm. Served it calls `POST /v1/auth/password`; the preview
    uses `NS.signin.demo.changePassword`.
  - The fixed 'Two-step verification: On' row is gone.
  - 'Turn on' opens the portal's own set-up screen (route `two-step`): the key, the code, the ten recovery codes and 'I have
    saved them'. Served it calls `two-step/start` and `two-step/confirm`, and asks for the password again when the server
    wants a fresh sign-in. The preview uses the demo calls.
  - 'Turn off' calls `POST /v1/auth/two-step/off`.
- **The once-only offer on Home:** 'Protect your account with two-step sign-in.' with 'Turn on' and 'Not now'. 'Not now' is
  kept in browser storage as `twostep-offer:<investor id>`, a preference.
- **The onboarding's login step** (onboarding.js, SE-03, SE-13):
  - Hint and check: 'At least 15 characters', 'Use at least 15 characters.', and the server's common-password sentence.
  - Server mode: `POST /v1/invite/login` with the invitation's token, before the password is cleared.
    - A refusal stays on the step with the server's sentence.
    - 409 adds 'Sign in instead', linking to `?tenant=<workspace>#sign-in`.
    - 'Investor login created' is logged only after the server answered.
    - Stage 'setup' leads to the set-up, then the next step.
  - The preview: `NS.signin.demo.enroll` and 'Investor sign-in set up on this device (demo)'.
  - The sentence: 'You can turn on two-step sign-in later from your Account page.', or 'Next you set up two-step sign-in with
    an authenticator app.' once the server said the firm requires it.
  - The password stays in SECRET and never reaches the saved answers. The check confirmed it is in no progress or completion
    body and in no browser storage.
- **Co-investor** (D-03, C-14, W-18): the main investor's signed W-9 shows as 'Tax form on file' in Documents (no date on a
  served part, nothing to open or download) and in Account's 'Tax and accreditation'.
  - Served: from the part's `{ taxFormOnFile: true }` entries.
  - Preview: from `state.co`.
  - The page's HTML holds no file id of that W-9, and the server refuses the file to the co-investor.
  - The main investor still opens it.
- **Guide:** the investor entries sign-in, account and invite/login (anchor 'At least 15 characters'), plus a skip line for
  the new `two-step` route. Rebuilt; help-data.js regenerated.

## Deviations

1. **Own set-up screen.** The investor's set-up is a portal.js screen (route `two-step`), not `NS.signin.setup`. On a full
   session signin.js's gate sends `signin-setup` back to Home, and its `finish()` would leave the onboarding flow. signin.js
   is not this plan's file. Sign-in with stage 'setup' or 'code' still uses signin.js's screens, as planned.
2. **Forgot on a served page** sets the investor audience by calling `NS.signin.code('investor')`, then `go('reset')` at once.
   It also sets `NS.app.state.clientId` to the page's firm, so the request names it. signin.js offers no other way to do this.
3. **Sample investors in the preview** have no sign-in on the device, so their Account shows no 'Two-step sign-in' or
   'Password' row and Home shows no offer. The rows and the offer show for an investor who chose a password at the login
   step.
4. **Managed edition** (no signin.js): the false sentence about a 6-digit code by text message is removed from the typed
   activation step, with nothing in its place. Account shows no two-step row, because nothing there signs anyone in.
5. **Login step revisited:** once the sign-in exists, the step shows 'Your login is set up.' and no password fields. Before,
   the flow logged a password change that no server made. The password is now changed on Account.
6. **ws.invite.workspace** now keeps the server's workspace id from the invitation answer, for 'Sign in instead'.
7. **Checks:**
   - served-signin, two-step, forgot and coinvestor make the investor's sign-in directly in the server's people store, as
     lib15.js `person` does. login-step makes it through POST /v1/invite/login.
   - preview and honest mark the activating investor's onboarding complete after the login step. The rest of the activation
     is not this plan's.
   - The co-investor's signed W-9 is a fixture: a Tax document from a tax envelope.
8. **New words, outside the plan's list** (most are signin.js's own sentences; the owner may change any of them):
   - 'Save your recovery codes', 'Copy', 'I have saved them', 'Cancel', 'Back to sign-in'
   - 'Current password', 'New password', 'Confirm new password'
   - 'Fill in every field.', 'The two passwords are not the same.', 'Your new password is saved.'
   - 'Your login is set up.'
   - 'Two-step sign-in', '6-digit code' and 'Enter the 6-digit code from your authenticator app.' (the preview's code screen)

## Phone results (Chromium, iPhone profile, 390 × 844, touch)

Every screen passed: no false sentence, no platform name, a way out on screen, and no sideways scroll.

- Served: login step, sign-in, Home with the offer, Account, Change password, set-up, recovery codes, code screen, the
  co-investor's Documents, Forgot your password?
- Preview: sign-in, login step, Home with the offer, Account, set-up, code screen.

Not checked in WebKit or on the owner's iPhone.

## Screenshots for the owner (SCRATCH/exec-15-09/shots, kept, not committed)

investor-signin-phone-served-{login-step, sign-in, home-with-the-offer, account, set-up, recovery-codes, code-screen,
co-investor-documents, forgot-your-password-}.png

## Commits (branch wip/15-09)

- 288eb3f0 test(15-09): RED parts login-step and served-signin
- a40c257f wip(15-09): save the login step's server sign-in and the served sign-in page before the run
- 01c00126 feat(15-09): Task 1
- 0ddeeaf5 test(15-09): parts two-step, forgot, preview and coinvestor
- 36fdcb0b wip(15-09): sign-out waits for the session to end
- b4db7b68 test(15-09): part honest
- 1cb193fd feat(15-09): the investor guide's entries (Task 3)
- (this commit) docs(15-09): summary

## Update 3: orchestrator decisions (3) and (4)

- **(3) accepted.** The managed edition stays byte-identical. The Task 3 greps on non-comment lines count, as they are:
  - 'sample-password' in portal.js: 1
  - 'text message' in onboarding.js: 1
  - `row('Two-step verification', 'On')` in portal.js: 1

  All three are on managed-edition-only paths.
- **(4) done.** A sample investor's Account in the self-serve preview now shows:
  - 'Two-step sign-in' 'Off', with no button;
  - 'Password' '—', with no button;
  - the existing sample line under them ('Demo: sample investors sign in with any password here; a live portal checks it on
    its server.'). No new sentence.

  The `preview` part checks this. It is the one added check line.
- **Reruns:**
  - `INVESTOR SIGNIN: PASS (parts run: 7)`: 130 PASS, 0 FAIL.
  - `ROLES FLOW: PASS (parts run: 1)`: managed-same, P15_BASE = 908b57fd.
  - `PORTAL MAIL: PASS (parts run: 1)`: managed-same, P13_BASE_COMMIT = 908b57fd.
