---
phase: 14-portal-messaging-and-data-room
plan: 04
subsystem: the Messages pages (console and investor portal), self-serve edition
status: built; Task 3's gate not run; two existing checks break because of this plan's intended change (described below, not edited)
requires: [NS.inbox (14-01), NS.ops.files, NS.esign.viewPdf, NS.ops.recipientsOf, NS.invitations.notify/serverOn]
provides: [assets/js/inbox-ui.js, assets/css/inbox.css, checks/lib14.js, checks/messages-flow.js (7 parts)]
key-files:
  created: [assets/js/inbox-ui.js, assets/css/inbox.css, .planning/phases/14-portal-messaging-and-data-room/checks/lib14.js, .planning/phases/14-portal-messaging-and-data-room/checks/messages-flow.js]
  modified: [assets/js/console.js, assets/js/portal.js, assets/js/inbox.js, diy.html, portal.html]
base_commit: 007ea0c2b1319e9cc54e03929cde8ff9c4f86f8a
branch: wip/14-04
---

# Phase 14 Plan 04: the Messages pages, Summary

Nothing here is ready until the owner has checked it on his phone (plan 14-11).

## Failures first

1. **Task 3's verify fails as written: the full gate14.sh was not run.** By the orchestrator's order I did not run the full
   reference gate. I ran only the steps Task 3's verify greps for, outside the gate, into separate files, not into `gate.txt`
   (see Evidence). `gate.txt` does not exist, so the verify command exits non-zero. (Correction from the orchestrator
   after this was first written: the owner's agreement and the public test PDFs are on origin/reader-data and are now in
   the scratchpad, so the owner-file steps are no longer blocked. The full gate was still not run, by order. The two check
   failures below would fail it in any case.)
2. **INBOX MODEL now fails one case, because of this plan's intended change.**
   `FAIL parts PARTS is a frozen empty list :: ["inbox-ui.js"]` / `INBOX MODEL: FAIL (cases run: 11) - parts` (134 PASS, 1 FAIL).
   14-01's check `checks/inbox-model.js` line 603 asserts `PARTS` is empty. This plan's interfaces set
   `PARTS = Object.freeze(['inbox-ui.js'])`. The file is not in this plan's list, so I did not edit it. A one-line fix would
   assert `I.PARTS` deep-equals `['inbox-ui.js']` and is frozen. That is the orchestrator's decision.
3. **Server tests: 623 run, 621 pass, 2 fail on this tree (base: 623 run, 623 pass), because of this plan's intended change.**
   `server/` is byte-identical to base (`git diff base HEAD -- server` is 0 lines). The count line is
   `server tests 623 = base 623 + 0`. Both failures are in `server/test/help-guide.test.mjs`, which reads the menus:
   - `not ok 234 - every route the portal registers has a guide entry or a skip reason`:
     `routes with no entry and no skip reason in server/help/guide.md: console-messages, messages`
   - `not ok 238 - menu labels ...`: `investor menu labels the investor guide never names: Messages`

   This plan does not list `server/help/guide.md`, so I did not edit it. Fixing it needs guide entries, or skip reasons, for
   `console-messages` and `messages`, and the investor guide naming "Messages". That is the orchestrator's (or a later plan's)
   decision.
4. **Task 3 had no natural RED.** The `phone` and `managed` parts passed on their first run on this tree
   (`MESSAGES FLOW: PASS (parts run: 2)`, kept in `exec-14-04/t3-firstrun.txt`). Tasks 1 and 2 had already built the layout
   phone first. To show the parts can fail, `red-3.txt` holds two real failing runs (output below): (a) the same two parts
   run on the base tree, which has no Messages pages; and (b) part `managed` with portal.js's menu filter removed, restored
   afterwards (`git diff` empty after the restore).

## Evidence (all in SCRATCH/exec-14-04)

### Task 1 RED (red-1.txt)
```
FAIL send-reply ran to the end :: frame.waitForFunction: Timeout 20000ms exceeded.
MESSAGES FLOW: FAIL (parts run: 1) - send-reply
```
### Task 1 verify (the plan's command; exit 0)
```
PASS send-reply no script error in the browser
PASS send-reply no request outside the page's origin
MESSAGES FLOW: PASS (parts run: 1)
VERIFY1_EXIT=0
```
### Task 2 RED (red-2.txt)
```
FAIL send-reply desktop: the toast says the email is simulated in this demo :: ["Signed in as admin of Kestrel Bay"]
FAIL send-reply desktop: the message's notice is simulated :: null
FAIL send-reply phone: the toast says the email is simulated in this demo :: ["Signed in as admin of Kestrel Bay"]
FAIL send-reply phone: the message's notice is simulated :: null
FAIL broadcast ran to the end :: locator.scrollIntoViewIfNeeded: Timeout 30000ms exceeded.
FAIL attach ran to the end :: frame.waitForSelector: Timeout 10000ms exceeded.
FAIL screen the investor's taxpayer number is warned with 'Send anyway' and 'Edit message' ::
FAIL screen ran to the end :: locator.scrollIntoViewIfNeeded: Timeout 30000ms exceeded.
FAIL correct ran to the end :: locator.scrollIntoViewIfNeeded: Timeout 30000ms exceeded.
MESSAGES FLOW: FAIL (parts run: 5) - send-reply, broadcast, attach, screen, correct
```
### Task 2 verify (the plan's command; exit 0; 112 PASS, 0 FAIL)
```
PASS correct no script error in the browser
PASS correct no request outside the page's origin
MESSAGES FLOW: PASS (parts run: 5)
VERIFY2_EXIT=0
```
### Task 3 RED (red-3.txt)
```
== RED 3a: parts phone,managed run on the base tree 007ea0c2b1319e9cc54e03929cde8ff9c4f86f8a (no Messages pages there)
FAIL phone ran to the end :: frame.waitForFunction: Timeout 20000ms exceeded.
MESSAGES FLOW: FAIL (parts run: 2) - phone
== RED 3b: part managed with portal.js's menu filter removed (mutation, restored after)
FAIL managed staff: the portal menu equals the base tree's byte for byte :: {"now":"<nav class=\"pt-nav\" ...
FAIL managed staff: the portal's Home page equals the base tree's byte for byte :: {"now":9706,"was":9674}
FAIL managed sponsor: the portal menu equals the base tree's byte for byte :: {"now":"<nav class=\"pt-nav\" ...
FAIL managed sponsor: the portal's Home page equals the base tree's byte for byte :: {"now":9706,"was":9674}
MESSAGES FLOW: FAIL (parts run: 1) - managed
```
### The steps Task 3's verify greps for, run on their own (not through gate14.sh)
- `messages-flow-full.txt` (all 7 parts, P14_BASE = the base tree unpacked): 256 PASS, 0 FAIL. Last line:
  `MESSAGES FLOW: PASS (parts run: 7)`
- `inbox-model.txt`: `INBOX MODEL: FAIL (cases run: 11) - parts` (failure 2 above)
- `server.txt` / `server-base.txt`: `# tests 623` on both (this tree: `# pass 621`, `# fail 2`; base: `# pass 623`, `# fail 0`)
- Task 3 verify command result: fails (`grep -q FAIL red-3.txt` holds; `gate.txt` is missing).

Screenshots for plan 14-11: `exec-14-04/shots/messages-console-390.png` and `messages-portal-thread-390.png` (390x844).
I looked at the portal one: the no-server line, the email tick box, 'All messages', the thread and the PDF attachment
with its size are on screen.

## What was built
- Wiring, as in the interfaces block:
  - console.js gets two lines after Tax documents. They put Messages under Operate after Notices, and Data room under
    Raise after E-sign. Data room is not drawn until 14-06 registers its page.
  - portal.js NAV gets Messages after Updates. shell() draws only entries whose view exists, and shows a count from
    NS.navCounts with the console's `cs-nav-count` markup.
  - diy.html and portal.html get one stylesheet line and one script line each.
  - inbox.js gets `PARTS = Object.freeze(['inbox-ui.js'])`.
  - index.html is not touched. Part `managed` shows its menus and Home page are byte-identical to base, as staff and as
    sponsor staff.
- inbox-ui.js, both pages:
  - Thread list with All and Unread tabs. Threads open oldest first. Bodies are text only, with line breaks kept.
  - 'Read <long date, time>' or 'Read' under your own messages once the other side has opened them.
  - New message with an investor search and About. The thread is made only when its first message can go.
  - New broadcast: All investors, one offering's investors, or the chosen investors through a picker in the Notices look.
    Review says 'Send to n investors' with the first recipient and the body. The list shows 'Broadcast · Read by N of M'
    once, and replies arrive in each investor's own thread.
  - Attachments: checked by NS.inbox.checkFiles before anything is stored, then stored with NS.ops.files.put.
    - A PDF is drawn in the page by NS.esign.viewPdf.
    - A PNG or JPEG opens in a dialog.
    - XLSX, CSV and DOCX are downloaded.
    - The held-in-memory limit and the 200 MB line are there.
  - Screening: a firm message with a bank or taxpayer number is refused with its sentence. An investor's is warned, with
    'Send anyway' and 'Edit message'.
  - 'Correct' sends a linked correction, shown under the original as 'Correction:'. No screen offers Edit or Delete.
  - Simulated notices: one toast `Email to n investor(s) that a message is waiting (simulated in this demo).` No second
    notice for an unread thread within the hour. Status 'off' when the investor unticks 'Email me when a message arrives'.
  - Counts for both menus. Investor messages raise the console's Notifications entry and the bell (through NS.inbox.send).

## Deviations
- New broadcast's audience is a `<select id="msg-aud">`: All investors, Investors in <offering> (one per offering), Choose
  investors. The plan names the three choices but not the control.
- In the firm's list, a thread holding only broadcast messages is reached through its broadcast row (each recipient
  listed with their read time), so that a broadcast "appears in the list once". A thread appears in the list on its own
  as soon as it has a reply or a direct message.
- The broadcast part's check reaches the first holder's thread from the broadcast's recipients. It was written before
  the code and adjusted once, for the deviation above.
- The 'Edit message' button (the plan's own label, for the investor's warning) is left out of the check's no-Edit search.
  It edits the unsent draft, never a sent message.
- lib14 `asInvestor` waits for `.pt-nav` attached, not visible: on a phone the portal menu is behind its Menu button.

## Commits (wip/14-04)
- ed3176ae test(14-04): RED send-reply part of MESSAGES FLOW and lib14 helpers
- 801b84e0 feat(14-04): Messages pages tracer: console and portal pages, menu wiring, counts, read times
- e5fc8c85 test(14-04): RED broadcast, attach, screen, correct parts and notice assertions
- a9919777 feat(14-04): broadcasts, attachments in the page, screening, corrections, simulated notices, email setting
- 565ca468 test(14-04): phone and managed parts of MESSAGES FLOW (7 parts)
- the commit adding this summary
