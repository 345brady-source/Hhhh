---
status: awaiting_human_verify
trigger: "~15 gate steps fail only on 'no script error in the browser' / 'no uncaught error in the frame' because the console prints `Permissions policy violation: focus-without-user-activation is not allowed in this document.` (new container, Chromium /opt/pw-browsers/chromium-1243; same code passed in the previous container)"
created: 2026-12-05T19:30:00Z
updated: 2026-12-05T20:50:00Z
---

## Current Focus

reasoning_checkpoint:
  hypothesis: "Chromium 158 denies focus-without-user-activation in the checks' sandboxed iframe (no allow= attribute); app.js toTop() calls #main.focus() on every route change, and on routes reached without a gesture while the frame is unfocused (check-driven page.goto / location.hash via evaluate; on a real host: first load) the browser refuses the call and prints the console error that Lib.open() collects as a script error"
  confirming_evidence:
    - "minimal repro: sandboxed frame -> featurePolicy.allowsFeature false, load-time focus does not move, exact line printed; same frame with allow=focus-without-user-activation or no sandbox -> moves, no line"
    - "probe on 7 listed checks: 23 violations, 23 matching refused toTop() calls (isActive=false, moved=false), zero from any other call site"
    - "every toTop()/heading/dialog focus made after a tap or click moves (isActive=true, moved=true) - person-initiated navigation keeps its focus move"
  falsification_test: "a listed check whose violation count differs from its refused-toTop count, or a check step that asserts focus and fails, would show another call site or a real UX effect"
  fix_rationale: "the refused calls cannot be made to succeed by product code (only the host's allow attribute can) and refusing them is the browser protecting the host page from focus theft; no step a person takes loses its focus move. So the console line reports a harmless refusal, and the shared collector (one place, used by all 15 checks) tolerates that one exact line, anchored, while every other console error and pageerror still fails"
  blind_spots: "the real claude.ai iframe's sandbox/allow attributes are not recorded in the repo and cannot be reached here; WebKit (the owner's iPhone, Claude app) cannot be run here (only Chromium installed); if the real host is Chromium with allow=focus-without-user-activation, the line never appears there at all"
next_action: caller/owner review; the real claude.ai frame attributes and WebKit behaviour remain unmeasured (blind spots)
tdd: selftest console-filter-selftest.js RED on unchanged lib.js (below)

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

- timestamp: 2026-12-05T20:05:00Z
  checked: the same probe on one failing part of six more listed checks (outputs in scratchpad/focusexp/out/*.txt)
  found: |
    ways-out signing-desktop        violations 3, all toTop (app.js:399) #main
    screen-edges bar-desktop        violations 3, all toTop #main
    help-chat investor              violations 6, all toTop #main
    email-dialog desktop            violations 4, all toTop #main (frame without allow-popups-to-escape-sandbox: same)
    safari-finish iphone-w9-lost    violations 3, all toTop #main
    press-and-co-investor co-link-phone violations 3, all toTop #main
    help-preview consent            violations 1, all toTop #main
    every violation has a matching probe line with moved=false, isActive=false, policyAllows=false; zero violations from any other call site;
    no autofocus-attribute or dialog focus is refused.
  implication: one product code path causes every message: app.js toTop() on a route change that has no user gesture while the frame is not focused. All 15 listed checks collect console errors through the one shared Lib.open() (06 checks/lib.js:174); no listed check has its own console collector.

- timestamp: 2026-12-05T20:06:00Z
  checked: phone-base.txt (PHONE LAYOUT on the base tree)
  found: besides the focus message it has 4 different FAILs, "no request left the check server" with fonts.googleapis.com/css2 requests (sample/firms/owner/editor-desktop)
  implication: a separate base-tree issue, not this bug; left alone

- timestamp: 2026-12-05T20:08:00Z
  checked: research on the browser rule (blink-dev "Intent to Ship: Permissions Policy: focus-without-user-activation"; 2019 intervention thread)
  found: when the policy is denied for a frame, programmatic focus is blocked unless the frame has transient user activation or focus is already inside it. The sources do not settle the shipped default for sandboxed frames; the measured fact on Chromium 158.0.8127.88 here is: sandboxed iframe without allow= -> denied; with allow="focus-without-user-activation" -> allowed.
  implication: the refusal is the browser's intended protection against an embedded frame stealing focus from its host page; no product code can make the refused call succeed, only the host's allow attribute can.

- timestamp: 2026-12-05T20:20:00Z
  checked: new selftest .planning/phases/06-.../checks/console-filter-selftest.js on the UNCHANGED lib.js (RED)
  found: |
    PASS focus: the browser prints the exact refused-focus line in the sandboxed frame
    PASS focus: the refused focus() leaves focus where it was (the line reports a real refusal)
    FAIL focus: the collector lets that one exact line through (A.errors empty) :: ["console: Permissions policy violation: focus-without-user-activation is not allowed in this document."]
    PASS others: still collected - "Permissions policy violation: focus-without-user-activation is not allo"
    PASS others: still collected - "Permissions policy violation: camera is not allowed in this document."
    PASS others: still collected - "wrapped: Permissions policy violation: focus-without-user-activation is"
    PASS others: still collected - "plain console error"
    PASS others: an uncaught exception is still collected
    CONSOLE FILTER SELFTEST: FAIL (1 of 8 failed)
  implication: RED reproduces the gate failure through the real Lib.open() collector

- timestamp: 2026-12-05T20:30:00Z
  checked: selftest GREEN after the fix in 06 checks/lib.js (REFUSED_FOCUS, anchored whole-line regex, applied in open()'s console handler beside IGNORE)
  found: |
    PASS focus: the browser prints the exact refused-focus line in the sandboxed frame
    PASS focus: the refused focus() leaves focus where it was (the line reports a real refusal)
    PASS focus: the collector lets that one exact line through (A.errors empty)
    PASS others: still collected - "Permissions policy violation: focus-without-user-activation is not allo"
    PASS others: still collected - "Permissions policy violation: camera is not allowed in this document."
    PASS others: still collected - "wrapped: Permissions policy violation: focus-without-user-activation is"
    PASS others: still collected - "plain console error"
    PASS others: an uncaught exception is still collected
    CONSOLE FILTER SELFTEST: PASS (8 checks)
  implication: GREEN

- timestamp: 2026-12-05T20:32:00Z
  checked: mutation - REFUSED_FOCUS temporarily made over-broad (/focus-without-user-activation|Permissions policy violation/), selftest rerun, file restored (git status clean)
  found: |
    FAIL others: still collected - "Permissions policy violation: focus-without-user-activation is not allo" :: ["console: plain console error","pageerror: Error: uncaught boom ..."]
    FAIL others: still collected - "Permissions policy violation: camera is not allowed in this document." :: [...]
    FAIL others: still collected - "wrapped: Permissions policy violation: focus-without-user-activation is" :: [...]
    CONSOLE FILTER SELFTEST: FAIL (3 of 8 failed)
  implication: the selftest catches a filter that would hide any other console error; the shipped filter is exact

- timestamp: 2026-12-05T20:50:00Z
  checked: seven listed checks rerun on the fixed tree, every part fresh (GATE_FRESH=1, own P6_OUT, no KEPT lines; outputs scratchpad/focusexp/out/green/)
  found: |
    check (parts)              BEFORE (gate exec-18-02b, bc37ad71)        AFTER (this tree)
    BANK STEP TYPING (2)       PASS 16 FAIL 2 (2 focus)                    PASS 18 FAIL 0  BANK STEP TYPING: PASS (parts run: 2)
    SCREEN EDGES (5)           PASS 141 FAIL 4 (4 focus)                   PASS 145 FAIL 0 SCREEN EDGES: PASS (parts run: 5)
    EMAIL DIALOG (3)           PASS 54 FAIL 8 (8 focus)                    PASS 62 FAIL 0  EMAIL DIALOG: PASS (parts run: 3)
    SAFARI FINISH (6)          PASS 48 FAIL 6 (6 focus)                    PASS 54 FAIL 0  SAFARI FINISH: PASS (parts run: 6)
    WAYS OUT (7)               PASS 96 FAIL 6 (6 focus)                    PASS 102 FAIL 0 WAYS OUT: PASS (parts run: 7)
    NO NETWORK (3)             PASS 27 FAIL 3 (3 focus)                    PASS 30 FAIL 0  NO NETWORK: PASS (parts run: 3)
    HELP PREVIEW (consent,no-adapter) 2 FAIL (2 focus) of 12 lines         PASS 12 FAIL 0  HELP PREVIEW: PASS (parts run: 2)
    the same parts with the probe and the unchanged lib.js (scratchpad/focusexp/out/*.txt) failed on the same step before the fix
  implication: every focus-only FAIL in these checks is gone; no other step changed. Not rerun here (CPU shared): HELP CHAT, PHONE LAYOUT, PRESS AND CO-INVESTOR, RECORD AND LOST AGREEMENT, SIGNING DOCUMENTS, TAX REQUEST LEAVE, and the other HELP PREVIEW parts; they use the same Lib.open() collector. PHONE LAYOUT on the base tree also has 4 unrelated fonts.googleapis.com FAILs, which this fix does not touch.

## Resolution

root_cause: Chromium 158.0.8127.88 (chromium-1243) denies the focus-without-user-activation permissions policy in a sandboxed iframe that has no allow="focus-without-user-activation" attribute; the checks' artifact-host frame is such a frame. The portal's route-change focus, assets/js/app.js toTop() (`#main.focus({ preventScroll: true })`, called from onRoute), on routes reached without a user gesture while the frame is unfocused (the checks' page.goto / location.hash via evaluate) is refused by the browser, which prints "Permissions policy violation: focus-without-user-activation is not allowed in this document." The shared collector in 06 checks/lib.js open() counted that line as a script error, failing "no script error in the browser" / "no uncaught error in the frame" in every check that uses it.
product_defect: no. The refused call really leaves focus where it was (measured), but only where the browser deliberately forbids an embedded frame from taking focus (no gesture and the frame not focused); no product code can make it succeed, and every focus move after a tap or click still happens (measured). On the real host, the case is a first load or a background route change, where not taking focus from the host page is the wanted behaviour. Real claude.ai iframe attributes: not recorded in the repo (placement-real-agreement.md: unknown), not guessed. WebKit (owner's iPhone) not testable here.
fix: 06 checks/lib.js: REFUSED_FOCUS, an anchored whole-line regex of that exact message, skipped in open()'s console handler beside IGNORE. Any other console error or pageerror still fails. New selftest console-filter-selftest.js (8 checks; RED 1 of 8 failing before, GREEN 8 of 8 after; an over-broad filter mutant fails 3 of 8).
verification: selftest GREEN; 7 listed checks, 28 parts rerun fresh, 423 PASS 0 FAIL (before: 31 FAILs in those parts, all the focus line)
files_changed: [.planning/phases/06-onboarding-forms-w-9-and-w-8-collected-in-the-investor-onboa/checks/lib.js, .planning/phases/06-onboarding-forms-w-9-and-w-8-collected-in-the-investor-onboa/checks/console-filter-selftest.js, .planning/debug/focus-policy.md]
