---
status: investigating
trigger: "~15 gate steps fail only on 'no script error in the browser' / 'no uncaught error in the frame' because the console prints `Permissions policy violation: focus-without-user-activation is not allowed in this document.` (new container, Chromium /opt/pw-browsers/chromium-1243; same code passed in the previous container)"
created: 2026-12-05T19:30:00Z
updated: 2026-12-05T19:30:00Z
---

## Current Focus

hypothesis: Chromium 158 (chromium-1243) applies the focus-without-user-activation permissions policy to the checks' sandboxed iframe and logs a console error when product code calls focus() without user activation; whether focus actually moves is unknown yet
test: minimal Playwright page with the checks' exact sandbox attribute, calling focus() with and without user activation, reading document.activeElement and console
expecting: if activeElement changes and only the console message appears -> benign message; if activeElement does not change -> real behaviour change
next_action: grep product code for focus()/autofocus; run minimal repro

## Symptoms

expected: gate steps "no script error in the browser" / "no uncaught error in the frame" pass, as in the previous container on the same code
actual: they fail with console lines "Permissions policy violation: focus-without-user-activation is not allowed in this document." (bank, edges, email, helpchat, helpprev, nonet, phone, phone-base, phone18, pressco, record, safari, sigdocs, taxleave, waysout in exec-18-02b/gate/)
errors: "console: Permissions policy violation: focus-without-user-activation is not allowed in this document."
reproduction: NODE_PATH=$(npm root -g) node .planning/phases/06-.../checks/bank-step-typing.js
started: new container (Chromium 158.0.8127.88, chromium-1243)

## Eliminated

## Evidence

- timestamp: 2026-12-05T19:30:00Z
  checked: exec-18-02b/gate/bank.txt
  found: in BANK STEP TYPING every functional step passes, including "the keyboard stays in the account number field"; only step 9/19 fails, with console = 3x the focus-without-user-activation line, sim = [], external = []
  implication: the failure is a console error collected by Lib.open (06 checks/lib.js:174, IGNORE = /Failed to load resource|net::ERR|favicon/), not an uncaught exception

- timestamp: 2026-12-05T19:30:00Z
  checked: installed browsers
  found: /opt/pw-browsers/chromium-1243 and chromium_headless_shell-1243 both report "Google Chrome for Testing 158.0.8127.88"
  implication: browser version of the new container is 158

- timestamp: 2026-12-05T19:30:00Z
  checked: frame attributes in every listed check (grep sandbox= / allow= in .planning/phases/*/checks)
  found: every check builds its own host page with `<iframe id="art" sandbox="...">`; no check sets an `allow=` attribute on the iframe. SANDBOX is 'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals allow-downloads' in most checks; email-dialog.js uses the same without allow-popups-to-escape-sandbox. The `allow=` strings in help-chat.js:61 / help-preview.js:140 are URL query params of the help server, not iframe attributes. The iframe src is the same origin as the host page.
  implication: the frames differ from the top page only by the sandbox attribute

- timestamp: 2026-12-05T19:30:00Z
  checked: what the repo records about the real claude.ai artifact iframe (grep .planning for allow= / sandbox / artifact host)
  found: .planning/debug/placement-real-agreement.md (2026-11-13): "The real artifact host cannot be reached from this sandbox, so its true sandbox attribute, its true content security policy and whether it serves the current assets are unknown." Owner environment recorded elsewhere: iPhone, Claude iOS app (WKWebView), artifact in a sandboxed iframe. D-33 is the in-house-reader freeze, unrelated to frames. No record of an allow= (permissions policy) attribute on the real host.
  implication: the real host's sandbox/allow attributes are NOT recorded; the checks' SANDBOX string is an imitation, not a measured copy

- timestamp: 2026-12-05T19:40:00Z
  checked: minimal repro, Chromium 158.0.8127.88 headless (scratchpad/focusexp/exp1.js): an inner page that calls input.focus() at load (no activation), then focus() in a click handler, in setTimeout 0 and 6.5 s after the click; host variants top / sandboxed iframe with the checks' SANDBOX / plain iframe / sandboxed + allow="focus-without-user-activation" (and "... *")
  found: |
    top:                 policy allows=true;  load focus moves (active=a); all later calls move; no console error
    sandboxed (checks):  policy allows=FALSE; load focus does NOT move (active=BODY, hasFocus=false) and logs
                         "error: Permissions policy violation: focus-without-user-activation is not allowed in this document."
                         after the frame got a real click: click/timeout0/timeout6.5s calls all move, no further error
    plain iframe:        policy allows=true;  everything moves, no error
    sandboxed + allow="focus-without-user-activation" (with or without *): allows=true; everything moves, no error
  implication: on this Chromium a sandboxed iframe gets focus-without-user-activation DISABLED by default unless the iframe carries allow="focus-without-user-activation". This is NOT only a console message: the blocked focus() really does not move focus. It only bites when the frame is not already focused and the call has no transient user activation (stealing focus into an unfocused frame). Once the person has clicked in the frame, focus calls work.

- timestamp: 2026-12-05T19:48:00Z
  checked: bank-step-typing.js --only desktop on this tree with a focus() probe in every frame (scratchpad/focusexp/probe-preload.js, node --require; logs each focus() call with stack, moved?, navigator.userActivation, featurePolicy)
  found: |
    exactly 3 violations, all from the same call: assets/js/app.js:399 toTop() <- onRoute() (app.js:394), `m.focus({ preventScroll: true })` on #main,
    each with moved=false, isActive=false (hasBeenActive false once, true twice), policyAllows=false. They follow route changes made by the
    check with fr.evaluate/page.goto (setupPortal's page.goto(S.base) twice, location.hash = 'invite-<token>'), which carry no user activation,
    while the frame is not focused. Every focus() call made after a tap/click (onboarding.js:3561 heading focus, app.js:78 dialog focus,
    onboarding.js:678, integrations.js:926) has isActive=true and moved=true with no violation.
  implication: the product code path is app.js toTop() (route-change focus to #main, an SPA screen-reader aid). Under the checks' frame on Chromium 158 it is refused only on routes reached without a user gesture (first load, programmatic hash change). All step-level behaviour the check asserts (keyboard stays in the field etc.) is unaffected.
