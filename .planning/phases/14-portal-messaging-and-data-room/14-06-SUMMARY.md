---
phase: 14-portal-messaging-and-data-room
plan: 06
subsystem: the data room's pages (console Data room, the prospect's room page), self-serve edition
status: built; Task 3's verify fails as written (the full gate14.sh was not run, by order); two existing checks fail only because of this plan's intended change (described below, not edited)
requires: [NS.dataroom and NS.watermark (14-02), NS.inbox and the Messages pages (14-04), NS.esign.viewPdf, NS.esignKit.writer/reader, NS.ops.files, invitations.js draft state (S().ui.inv8)]
provides: [assets/js/dataroom-ui.js, checks/dataroom-flow.js (8 parts)]
key-files:
  created: [assets/js/dataroom-ui.js, .planning/phases/14-portal-messaging-and-data-room/checks/dataroom-flow.js]
  modified: [assets/js/inbox.js (PARTS line only), assets/css/inbox.css (appended)]
base_commit: 53a36413c50aa4d0bacd6c6df1ff2efc8d41b8eb
branch: wip/14-06
---

# Phase 14 Plan 06: the data room's pages, Summary

Nothing here is ready until the owner has checked it on his phone (plan 14-11).

## Failures first

1. **Task 3's verify fails as written: the full gate14.sh was not run.** By the orchestrator's order I did not run the
   full gate. I ran only the steps Task 3's verify greps for, on their own, into separate files (see Evidence). `gate.txt`
   does not exist, so the verify command exits non-zero:
   `tail: cannot open '.../exec-14-06/gate.txt' for reading: No such file or directory`.
2. **INBOX MODEL now fails one case, because of this plan's intended change.**
   `FAIL parts PARTS is a frozen list naming the Messages page (14-04) :: ["inbox-ui.js","watermark.js","dataroom.js","dataroom-ui.js"]`
   / `INBOX MODEL: FAIL (cases run: 11) - parts`. `checks/inbox-model.js` line 603 asserts PARTS is exactly
   `['inbox-ui.js']`. This plan's interfaces set `PARTS = Object.freeze(['inbox-ui.js', 'watermark.js', 'dataroom.js', 'dataroom-ui.js'])`.
   The file is not in this plan's list, so I did not edit it. A one-line fix would assert that list instead. That is the
   orchestrator's decision.
3. **Server tests: 659 run, 658 pass, 1 fails, because this plan adds two routes.** `server/` is byte-identical to base
   (`git diff base HEAD -- server` is 0 lines), so the count is `server tests 659 = base 659 + 0` (base on main: 659/659 per
   AUTOPILOT.md, Dec 7 18:28). The failing test, in `server/test/help-guide.test.mjs`:
   `not ok 240 - every route the portal registers has a guide entry or a skip reason`
   `routes with no entry and no skip reason in server/help/guide.md: console-dataroom, room`
   I did not write guide entries (orchestrator's order). Fixing it needs entries or skip reasons for `console-dataroom` and
   `room` in `server/help/guide.md` (14-10's job, or the orchestrator's).
4. **The RED runs of Tasks 2 and 3 were taken before Task 1's code, not after it.** I wrote all 8 parts first and ran
   the three RED groups on the base tree (no dataroom-ui.js loaded), then wrote the code. Each RED is a real failure on
   a tree without the pages, but Tasks 2 and 3 have no RED taken against the Task 1 code. Their failures are all the same
   one (the pages do not exist), not feature-by-feature.
5. **Failures found and fixed during the build** (all in the first GREEN runs):
   - basis: the tick sentence used a typographic apostrophe; the plan's text uses `'`. Changed to the plan's text.
   - interest: the toasts ended `(simulated in this demo).`; the plan says they end `(simulated in this demo)`. The final
     period was removed.
   - interest: my check looked for the 506(b) panel by a heading containing "506(b)"; the panel is "Investor eligibility".
     The check now finds the panel holding `.cs-elig-count` and requires `Non-accredited purchasers: N of M` in it.
   - phone: the "Back to the data room" bar did not stay on screen (sticky, then fixed, both under the portal's sticky
     head). It now sits in the page's head, which stays on screen.
   - phone: the NDA box did not scroll at 1280x800 because the starter text is shorter than the box. The phone part now
     opens the room with the starter text plus 30 invented clauses, so the scrolling is actually tested.

## Evidence (all in SCRATCH/exec-14-06)

### RED (red-1.txt, red-2.txt, red-3.txt), verbatim
```
FAIL tracer ran to the end :: frame.waitForFunction: Timeout 20000ms exceeded.
DATAROOM FLOW: FAIL (parts run: 1) - tracer
```
```
FAIL tracer ran to the end :: frame.waitForFunction: Timeout 20000ms exceeded.
FAIL basis ran to the end :: frame.waitForFunction: Timeout 20000ms exceeded.
FAIL r506c ran to the end :: frame.waitForFunction: Timeout 20000ms exceeded.
FAIL nda ran to the end :: frame.waitForFunction: Timeout 20000ms exceeded.
FAIL hide ran to the end :: frame.waitForFunction: Timeout 20000ms exceeded.
FAIL interest ran to the end :: frame.waitForFunction: Timeout 20000ms exceeded.
FAIL invite ran to the end :: frame.waitForFunction: Timeout 20000ms exceeded.
DATAROOM FLOW: FAIL (parts run: 7) - tracer, basis, r506c, nda, hide, interest, invite
```
```
FAIL phone ran to the end :: frame.waitForFunction: Timeout 20000ms exceeded.
DATAROOM FLOW: FAIL (parts run: 1) - phone
```
(The wait is for `NS.views['console-dataroom']` and `NS.views.room`, which the base tree never registers.)

### Task 1 verify (the plan's command; exit 0)
```
PASS tracer no script error in the browser
PASS tracer no request outside the page's origin
DATAROOM FLOW: PASS (parts run: 1)
VERIFY1_EXIT=0
```
### Task 2 verify (the plan's command; exit 0; 87 PASS, 0 FAIL)
```
PASS invite no script error in the browser
PASS invite no request outside the page's origin
DATAROOM FLOW: PASS (parts run: 7)
VERIFY2_EXIT=0
```
### The steps Task 3's verify greps for, run on their own (not through gate14.sh)
- `dataroom-flow-full.txt` (all 8 parts): 154 PASS, 0 FAIL. Last line: `DATAROOM FLOW: PASS (parts run: 8)`
- `dataroom-model.txt`: `DATAROOM MODEL: PASS (cases run: 13)`
- `messages-flow-full.txt` (all 7 parts, P14_BASE = the base tree unpacked): 256 PASS, 0 FAIL. Last line:
  `MESSAGES FLOW: PASS (parts run: 7)`
- `watermark.txt`: `WATERMARK: PASS (cases run: 5)`
- `inbox-model.txt`: `INBOX MODEL: FAIL (cases run: 11) - parts` (failure 2)
- `server.txt`: `# tests 659`, `# pass 658`, `# fail 1` (failure 3). Base server tests not rerun: `server/` is unchanged.
- Task 3 verify command: fails (`gate.txt` is missing).

Screenshots for plan 14-11 (390x844): `exec-14-06/shots/dataroom-room-390.png` (the prospect's page after agreeing:
head with "Back to the data room", the legend with "To be confirmed", the privacy line, the document, Indicate interest
with its legend) and `dataroom-console-390.png` (the console's room: both honesty lines, the pipeline line). I looked at
both: nothing runs off the side, the To be confirmed marks are beside the legal sentences.

## What was built
- `inbox.js` PARTS: `['inbox-ui.js', 'watermark.js', 'dataroom.js', 'dataroom-ui.js']`. Nothing else in that file changed.
- `NS.views['console-dataroom']` (console, diy), under Raise (the menu line 14-04 added now draws):
  - The no-server line and the screenshot sentence at the top of the page.
  - Offerings: every raising offering (and any with a room). 506(b), 506(c) and other show 'Open a data room'.
    Regulation A shows 'Data rooms are not offered for Regulation A offerings.' The open form asks for the NDA title and
    text (a starter text marked 'Starter text: To be confirmed by your counsel') and Download (Off, or 'Allow download of
    watermarked copies'), then `NS.dataroom.open`.
  - A room: the offering's name and exemption, the pipeline line
    `Indicated: <amount> from <n> prospect(s). Not part of capital raised.`
  - NDA: title, version date, 'Change NDA' → `setNda`. The sponsor is told prospects agree again.
  - Documents: Upload PDF. The bytes go to `NS.ops.files.put` under the doc id, the page count comes from the shipped
    writer, then `addDoc`. Each row shows title, pages, size and views. 'Hide' asks for a reason, then `hideDoc`. A
    hidden row stays, with 'Hidden <date> by <name>: <reason>' and its view count.
  - Prospects: one card each with how you know them, invited ('Personal link (simulated in this demo)'), NDA state
    ('NDA agreed <date>', 'New version not agreed', 'NDA not agreed'), last view ('<time> · n views, n pages'),
    indication, and access. Each card has 'Open as this prospect', 'Invite to subscribe', 'Message' and 'End access'.
  - 'Invite a prospect': name and email. In a 506(b) room it also asks 'How you know this person' (the four choices, with
    'Introduced by' or a note), 'Since' and the tick sentence with 'To be confirmed'. 'Invite' stays disabled, with
    'Record how you know this person before inviting them (Rule 506(b)).', until the form is complete. The 'not
    pre-existing' warning shows under Since when Since is on or after the day the room opened.
  - Shared link (506(c) and other only): a tick box with 'Anyone with this link can ask for access with their name and
    email.' Nothing about a link or address appears on a 506(b) page.
  - Activity: by prospect and by document, from `viewsOf`.
  - 'Invite to subscribe' sets `S().ui.inv8 = inviteDraft(...)`, `S().ui.inviteOpen = true`, calls
    `markSubscribeInvited` and opens the Investors page with the form filled in. 'Message' opens console-messages on the
    prospect's thread (`threadFor(ws, { kind: 'prospect', id }, '')`).
- `NS.views.room` (standalone, diy, title 'Documents'): the prospect's page in the preview (`S().ui.roomAs`).
  - With no such state: 'This page is not available.'
  - The head holds the firm's lockup and 'Back to the data room'. Under the title is the legend with 'To be confirmed'.
  - Before agreement: the NDA in a box that scrolls, 'Type your full name', the unticked box, and 'Agree and open the
    documents'. A changed NDA says so and asks again.
  - After agreement: the privacy line, the documents and 'Download this agreement' (a text file with the agreed text,
    name, email, time and version).
  - Open: the stored bytes are stamped with `NS.watermark.stamp(await NS.esignKit.writer(), ...)` and drawn by
    `NS.esign.viewPdf` in the page's dialog (images; no iframe, embed or object). Seconds count only while the page is
    visible (visibilitychange). Pages are counted as drawn. Closing the dialog, any way, records
    `NS.dataroom.view(..., { how: 'page' })`. Download shows only in a watermarked room and gives the stamped bytes.
  - 'Indicate interest': amount, class (the offering's open classes), note, and the legend with 'To be confirmed'. Save
    records 'indicated' or 'changed'; Withdraw records 'withdrawn'. The current indication is shown.
  - 'Ask a question': a party message to the prospect's thread through `NS.inbox.send`. The investor screen rule applies,
    with 'Send anyway'. The thread is shown below.
  - Toasts: inviting, agreeing and indicating each show one toast ending '(simulated in this demo)'.

## Deviations
- Prospects are drawn as one card per prospect (a list of name/value pairs), not as a table. The plan names a table's
  columns. Cards keep every column readable at 390 px with no sideways scroll.
- In the preview, "Back to the data room" sits in the page's sticky head instead of a separate bar. A bar was tried and
  was covered by the portal's sticky head (failure 5).
- An open document is drawn in the page's dialog (as the Messages page draws PDFs), so the view is recorded on any close
  (Close, Escape, back).
- The check's 30 seconds: before Close the check moves the frame's `Date.now` forward 30 seconds; the page counts
  `Date.now()` while visible.
- The Overview, Investors and 506(b) comparison in part interest reads: the Overview's 'Capital raised' value; the
  Investors page's head text plus its table row count; and the offering page's head line plus its 'Investor
  eligibility' panel.
- Not in this plan, not done: roles.js has no row for console-dataroom. Its access comes from DEFAULT_ACCESS (read-only
  role: read; accountant: hidden).

## Commits (wip/14-06)
- 9f10d75f test(14-06): RED DATAROOM FLOW, all 8 parts (tracer, basis, r506c, nda, hide, interest, invite, phone)
- 722c0114 wip(14-06): dataroom-ui.js, PARTS line, styles (first draft)
- ca8de279 feat(14-06): data room pages: console Data room and the prospect's room page; check fixes
- 64258e40 feat(14-06): phone layout: the way back in the room page's head; phone part uses a long NDA
- (this SUMMARY)
