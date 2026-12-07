---
phase: 18-ui-overhaul
plan: 09
subsystem: ui
tags: [css, investor-portal, help-assistant, playwright-check]

requires:
  - phase: 18-06
    provides: the console's Ask me anything (help-entry markup, C3)
  - phase: 18-07
    provides: investor pages in the regal look (portal.js, portal.css)
provides:
  - the regal investor frame (top row, centred masthead, sticky tab row, navy footer) and NS.portalKit.askEntry
  - Ask me anything in the tab row (one element, a 44x44 magnifier at 900px and under) and in every header that had the footer Help
  - look-investor-frame.js (INVESTOR FRAME, 5 parts, gate: browser)
affects: [18-10, 18-11 (onboarding.js, portal.css, diy.css after this plan), 18-12 owner check]

tech-stack:
  added: []
  patterns:
    - "One Ask element per page restyled by width; at 900px and under the header's wrappers take display: contents so lockup, Ask and Menu share one bar"
    - "Sticky header with a negative top (-124px) so the rule, top row and masthead scroll away and the tab row stays"
    - "askEntry(t) only on render paths that draw NS.portalFooter() (headWith(ask) where a header constant is shared with a footerless branch)"

key-files:
  created:
    - .planning/phases/18-ui-overhaul/checks/look-investor-frame.js
  modified:
    - assets/js/portal.js
    - assets/js/onboarding.js
    - assets/js/diy.js
    - assets/js/coinvestor.js
    - assets/css/portal.css
    - assets/css/diy.css
    - .planning/phases/18-ui-overhaul/checks/same-screens.js
    - .planning/phases/07-help-chatbot/checks/help-chat.js
    - .planning/phases/07-help-chatbot/checks/help-preview.js
    - .planning/phases/06-onboarding-forms-w-9-and-w-8-collected-in-the-investor-onboa/checks/real-firm.js

key-decisions:
  - "Ask me anything is added to the sign-in page and the co-investor/invitation message pages too: measured on the start tree, each drew the footer Help (the plan's note said they had none)"
  - "Brand header option: the frame rows take --nav-bg; the current tab takes --nav-marker (pt-mast-brand) and the Ask control the header's text colours (help-entry-brand), so both stay legible (4.54:1 measured)"
  - "Sign out stays a link in both places (already A href #sign-in at the start commit); the desktop part asserts both"

requirements-completed: [UI-04, UI-05, UI-09, UI-10, UI-11]

duration: not measured end to end (started 2026-12-06 00:53 UTC; stopped and resumed by the orchestrator; closing gate finished 2026-12-07 19:06 UTC)
completed: 2026-12-07 (owner check pending)
---

# Phase 18 Plan 09: Investor frame and Ask me anything Summary

**The investor frame in the regal look (top row, centred masthead, sticky tab row, navy footer) with one "Ask me anything" at the right of the tabs (a 44x44 magnifier at 900px and under) and in every header that had the footer Help. Owner check pending: nothing here is called ready until the owner has checked it (18-12).**

## Failures first

**Now (head after merging main a758da09), measured against main's tip as the base (the tree differs from it only in this
plan's files):**

| Check | Result | Cause |
|-------|--------|-------|
| PORTAL MAIL --only managed-same | **FAIL** (8 PASS, 1 FAIL) | Not fixed here (the orchestrator owns portal-mail.js; its Team step was fixed on main 84dc81f1). The **account** step still compares byte-for-byte. Record line: `FAIL managed-same managed: the account page is byte-identical to the base tree's :: {"here":"Jordan Davis\nDavis Family Trust\nSign out\nKestrel Bay\nCapital\nHome\n…","base":"Kestrel Bay\nCapital\nHome\n…\nAccount\nJordan Davis\nDavis Family Trust\nSign out\nAccount\n…"}`. The same lines as a set (26 = 26 in the first gate; nothing added or removed); only the frame's order differs: the regal frame puts the top row (the person signed in, Sign out) above the masthead (§6.2). screens18 already compares frame lines as a multiset; the account step needs the same frame rule. |
| SAME SCREENS | **FAIL** (parts run: 11; 354 PASS, 4 FAIL) - dialogs-desktop, dialogs-phone | Not 18-09's: `the DIALOGS table names every call site: 34 rows for 44 call sites` (ach-ui.js 4, console.js 3 more, dataroom-ui.js 1, inbox-ui.js 2: phases 14 and 16, merged into main). 18-09 adds no `U.dialog(` (diff against main: 0); main's tip has 44 call sites, so main fails the same way. Every 18-09 screen passes (sign-in, co-<token>, join, invitation steps, activation with C2; the unsubscribe screens). |
| STATUS MATH | PASS (cases run: 13), 118 PASS / 0 FAIL | Fixed in the check (below) |
| INVESTOR PAGES LOOK | PASS (parts run: 5), 291 PASS / 0 FAIL | Fixed in the check (below) |
| INVESTOR FRAME | PASS (parts run: 5), 100 PASS / 0 FAIL; after the a758da09 merge `--only invitation` PASS (32 PASS) | Its tab list now follows portal.js NAV (main added Messages, 14-04) |
| MEASURE | not rerun | Known: stale pins.json backup; never faked |

sloplint18 was **not run** (Hallmark/sloplint not installed; the owner decides). The 19 DOM files it would read are in
`/tmp/claude-0/s/873681407571/scratchpad/exec-18-09/dom/`.

### The first closing gate (on 3ea877cd, base 1f56c0a7): GATE_EXIT=1

GATE FAIL lines: STATUS MATH (13), MEASURE, PORTAL MAIL, INVESTOR PAGES LOOK. Everything else passed, including TWO
PERSONS, AGREEMENT NAME, WALK3 FIXES (9), SAME SCREENS (11, 347 PASS / 0 FAIL), INVESTOR FRAME, HELP CHAT (10), WAYS OUT
(7), SCREEN EDGES (5), HELP PREVIEW (6), REAL FIRM (9), PHONE LAYOUT DESKTOP vs base, server tests 623 = base 623 + 0
declared. Per the orchestrator, the full gate was not rerun; only the failed steps, SAME SCREENS and INVESTOR FRAME.

### Check fixes (orchestrator's instruction (b)), RED / GREEN / wrong case

1. STATUS MATH (status-math.js, phase 06): it hashes the whole `NS.views.onboarding = {` slice against plan 06-01's
   base (`777c8ec499ced579`). This plan's header edit is inside it. Base tree 1f56c0a7: `STATUS MATH: PASS (cases run:
   13)`. RED (gate): `FAIL managed managed edition unchanged: onboarding.js "NS.views.onboarding = {" hashes as at the base
   commit :: {"got":"20884c19ab6c160b","want":"777c8ec499ced579"}`. Fix: HEADER_18_09, the two exact texts this plan
   wrote (`headWith`/`head = headWith('')` and the done page's `${headWith(NS.portalKit ? …askEntry(t) : '')}`), are
   read back to the original before hashing; nothing else is accepted. GREEN: `PASS managed managed edition unchanged:
   onboarding.js "NS.views.onboarding = {" hashes as at the base commit (with the 18-09 header's help entry read back)`,
   `STATUS MATH: PASS (cases run: 13)`. Wrong case (one class added to the done page's button, then restored): `FAIL …
   {"got":"047361d013b1aa22","want":"777c8ec…"}`, `STATUS MATH: FAIL (cases run: 1) - managed`.
2. INVESTOR PAGES LOOK (look-investor-pages.js, 18-07): part pages compared sign-in and co-<token> with no rule. RED
   (gate): `FAIL pages pages desktop sign-in: … frame lines 1 gone, 1 added: base "Help" plan "Ask me anything"` (and
   co, and both on the phone). Fix: `screens18.compare(…, { rules: ['C2'] })`, C2 only (fires only where the base
   shows exactly one footer Help). GREEN: `INVESTOR PAGES LOOK: PASS (parts run: 5)`. Wrong case: C2's own self-test
   in SAME SCREENS (c1-help control) and the same diff seen in RED with no rule.
3. PORTAL MAIL: this plan's own edit of portal-mail.js was reverted when the orchestrator fixed the Team step on main;
   the account step's remaining FAIL is reported above.

## Server tests

Start commit measured: `# tests 623 / # pass 623 / # fail 0` (O/base-count.txt = 623). Gate: `GATE ok   server tests 623 = base 623 + 0 declared`.

## Binding first task (18-CONTEXT (a)): unsubscribe in SAME SCREENS

same-screens.js investorWalk (diy.html only) records `diy unsubscribe-<token>` (no server: "This link works only from the
email you received.", "Go to the investor portal") and `diy unsubscribe-<token>, from the email` (state.remote set to the
tree's own origin: "Invitations to new offerings", the button "Stop invitations to new offerings", nothing pressed).
Recorded on the start tree before any product change (base 1f56c0a7 vs 1f56c0a7 with only the check change):
```
PASS investor-desktop diy unsubscribe-<token>
PASS investor-desktop diy unsubscribe-<token>, from the email
PASS investor-phone diy unsubscribe-<token>
PASS investor-phone diy unsubscribe-<token>, from the email
SAME SCREENS: PASS (parts run: 2)
```
On the final tree (gate): the same four PASS lines; `SAME SCREENS: PASS (parts run: 11)`, 347 PASS / 0 FAIL.

## RED outputs

Task 1, start tree (O/red-1a.txt, O/red-1b.txt), last lines:
```
INVESTOR FRAME: FAIL (parts run: 1) - desktop
HELP CHAT: FAIL (parts run: 1) - investor
```
e.g. `FAIL desktop the masthead is 76px tall (64)`, `FAIL desktop exactly one .help-entry on the page (0)`,
`FAIL desktop the footer holds no help-open control (1)`, `FAIL investor 1280x800 overview: exactly one help control, the
.help-entry in the tab row saying "Ask me anything", none in the footer :: [{"text":"Help",...,"inFoot":true,...`

Task 2, on the Task 1 tree (O/red-2.txt): `INVESTOR FRAME: FAIL (parts run: 4) - invitation` (16 FAIL lines: invite,
invite-message, join, bank-done, activation-done, co-message at 1280 and 390, the two done branches). On the start tree
(O/red-2-start.txt): `INVESTOR FRAME: FAIL (parts run: 4) - mid, narrow, invitation, keys` (31 FAIL lines). mid, narrow
and keys already passed on the Task 1 tree: see deviation 4.

## Verify lines

- Task 1: `INVESTOR FRAME: PASS (parts run: 1)`, greps (no pt-foot-help, no cs-help, askEntry present): VERIFY1=0
- Task 2: `INVESTOR FRAME: PASS (parts run: 5)`, `NOTE WebKit not run` present, `PASS invitation join not raising: 0 help
  entries (1280; no footer: true)` (and 390), `HELP CHAT: PASS (parts run: 1)`, B1 greps, askEntry in onboarding.js and
  diy.js: VERIFY2=0 (the W5 line was reworded to the plan's words after this run; the gate's run prints it)
- Task 3: the DOM run passed; sloplint not run (above); first gate GATE_EXIT=1; reruns above. Named gate steps that passed:
  `SAME SCREENS` (11), `INVESTOR FRAME`, `HELP CHAT (10)`, `WAYS OUT (7)`, `SCREEN EDGES (5)`, `HELP PREVIEW (6)`,
  `REAL FIRM (9)`, `PHONE LAYOUT DESKTOP vs base`, server tests 623 = 623 + 0.

## Each changed check line, old -> new (B1)

help-chat.js (investor part; part count stays 10; `controls()` gains four read-only fields inHead, inTabs, name, spanHidden):
- 425 (Home, Documents) old: `exactly one Help control, a button in the page footer saying "Help"` (`c[0].inFoot && tag BUTTON && text === 'Help'`)
  new: exactly one help control, `!inFoot && inHead && BUTTON && .help-entry (aria-haspopup dialog, type button) && aria-hidden icon && name === text === 'Ask me anything'`; 1280: in `.pt-tabs`, words shown; 390: 44x44, words visually hidden
- 459 (invitation) old: the same footer "Help" assertion; new: the same header assertion (390: 44x44, words hidden)
- unchanged: the 40px finger check, the dialog lines (Help, the no-server sentence, the firm's own team and address), Close, the contact fallbacks, no connection, the managed part (zero help controls, actions and help- classes)
- comments: the investor part's description and investorAt's doc comment

help-preview.js 365 old: wait for `.pt-foot [data-action="help-open"]`; new: wait for exactly one `.pt-head .help-entry` named Ask me anything and exactly one `.help-entry` on the page.

real-firm.js:
- 335 old: `footHelp: .pt-foot [data-action="help-open"]` innerText; new: `headAsk`: every help-open control with { head, entry, name }
- 643 old: `hasHelp = footHelp.length === 1 && footHelp[0] === 'Help'`; new: `headAsk.length === 1 && head && entry && name === 'Ask me anything'`
- 644 old footer text: `Investor Relations ${FIRM.support} Help © …`; new: `Investor Relations ${FIRM.support} © …` (only the word Help gone)
- 689 old: `Investor Relations ${phone} ${support} ${hours} Help ${disclosure} © …`; new: the same without `Help`
- comments 18, 334, 640-641 brought in line; the managed footer check (866) unchanged

## "Sign out"

Already a link at the start commit in both places (`a.pt-nav-out` and `a.pt-signout`, href #sign-in); no check or walk
selected it as a button. It stays a link; the desktop part asserts both are A elements with href #sign-in.

## What was built

- portal.js: `NS.portalKit.askEntry(t)` (button.help-entry, type button, data-action help-open, aria-haspopup dialog,
  icon('search'), span Ask me anything; '' outside self-serve; class help-entry-brand on the brand header option);
  `shell()`: `.pt-head.pt-mast` > `.pt-top` (name 600, title, Sign out) / `.pt-head-in` (lockup centred) / `.pt-tabs`
  (`nav.pt-nav#pt-nav` six tabs + `.pt-nav-out`, askEntry, `.pt-menu` with data-action nav-toggle and aria-controls);
  `pt-mast-brand` on the brand header option; `footer()` without Help; the sign-in header carries askEntry.
- onboarding.js: the invitation header and its message page (bare) carry askEntry; the activation/bank update done page
  via headWith (the step page and the no-account page draw no footer, so no entry: W5, each branch's count printed).
- diy.js join: the form branch's header (headWith(askEntry)); the closed-offering branch none.
- coinvestor.js: the co-investor link's message page (bare) carries askEntry.
- portal.css: the desktop frame (§6.2), the 901-1180 arrangement, the 900px-and-under bar (wrappers display: contents,
  lockup / 44x44 magnifier / Menu 44px, tabs in the Menu as before), the engraved Ask field (hover/press ink, focus 2px
  --focus offset 2px, instant), the invitation header's Ask at the right, the navy footer; every Ask rule scoped to `.pt`.
- diy.css: the console's dead .cs-help rules, the footer .pt-foot-help rules and their comment and phone rules removed;
  the help dialog rules kept.
- look-investor-frame.js: INVESTOR FRAME, 5 parts (desktop, mid, narrow, invitation, keys), LOOK18_DOM.

## Deviations from Plan

1. [Rule 2] Ask me anything added to three more pages that drew the footer Help on the start tree (probe on 1f56c0a7:
   sign-in, `co-<token>` and its message page, `invite-<unknown>` message page each showed `pt-foot-help`): the sign-in
   header (portal.js, outside shell/footer), onboarding.js bare() (the plan named it "no footer"), coinvestor.js bare()
   (file not in the list). Without them UI-05 and SAME SCREENS C2 (sign-in, co-<token>) fail.
2. [Rule 1] W5 in onboarding.js: the activation `head` is shared by the step page (no footer) and the done page (footer);
   only the done page gets the entry (headWith). diy.js uses the same headWith shape.
3. [Rule 3] diy.css line 338 (reduced-motion list) named `.cs-help, .pt-foot-help`; removed from the list (outside
   286-302/320-330), else the Task 1 verify's `! grep -q cs-help` fails.
4. Task 1's commit already carried the 901-1180, phone-bar and focus CSS, so mid, narrow and keys passed on the Task 1
   tree; their RED is shown on the start tree (red-2-start.txt).
5. help-chat.js `controls()` gained four read-only fields used by the investor part.
6. The brand header option: frame rows on --nav-bg, the current tab on --nav-marker, the Ask control on the header's
   text colours (4.54:1 measured on Kestrel Bay's brand header).
7. Merged main 3211ebe3 (18-06) before the closing gate (3ea877cd), then c1bcb59e (bc19887d), 84dc81f1 with 18-07 (85204dc8) and a758da09 (c7591046), as the orchestrator asked.
8. [Rule 1] look-investor-frame.js: the tabs are read from portal.js NAV (filtered by the pages loaded) with the six of §6.2 required in order; main added Messages (14-04).
9. status-math.js and look-investor-pages.js edited on the orchestrator's instruction (outside the plan's list): above.

## Screenshots (this tree)

`/tmp/claude-0/s/873681407571/scratchpad/exec-18-09/screens-18-09/`: home-1280.png, home-1280-scrolled.png,
brand-header-1280.png, home-1024.png, home-768.png, home-768-menu.png, home-390.png, home-390-menu.png, invite-1280.png,
invite-390.png, invite-message-*, join-*, sign-in-*, bank-*, bank-done-*, activation-*, activation-done-*, co-message-*,
managed-activation-1280.png, keys-1280.png (28 files, taken before the merges; the Messages tab added by main is not in them).

Owner check pending.
