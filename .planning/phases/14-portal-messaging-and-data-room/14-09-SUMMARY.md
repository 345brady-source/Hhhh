---
phase: 14-portal-messaging-and-data-room
plan: 09
status: built; checks below pass; full gate14.sh not run (orchestrator's order); owner check pending
base: d7e804c3 (origin/wip/main-next: main plus 15-09 and 18-10)
branch: wip/14-09
key-files:
  modified: [assets/js/inbox-ui.js, assets/js/inbox.js, .planning/phases/14-portal-messaging-and-data-room/checks/inbox-model.js]
  created: [.planning/phases/14-portal-messaging-and-data-room/checks/server-flow.js]
---

# 14-09 Summary: Messages on real devices

Nothing here is ready until the owner has checked it on his phone. WebKit is not installed here: every phone part ran in
Chromium at 390x844 with touch; Safari is covered only by the owner's iPhone check.

## Failures and what was not run (read first)

1. **Task 3's verify fails as written: the full gate14.sh was NOT run** (build-session.md: only the steps the verify greps
   for). `gate.txt` does not exist, so the line `GATE_EXIT=0` does not exist for this build. The four steps it greps for were
   run on their own (verbatim below): SERVER FLOW 6/6, MESSAGES FLOW 7/7, INBOX MODEL 12/12, server tests 676 = base
   676 + 0. Not run: the reference gate, other phases' checks, SAME SCREENS, PHONE LAYOUT, ROLES FLOW, SECURITY FLOW.
   No check outside phase 14 names the Messages page (grep over every phase's checks for console-messages, msg- and
   inbox: none), so ROLES FLOW and SECURITY FLOW were not run.
2. **RED was partial in Task 2.** red-2.txt: broadcast and noserver failed; scope, screening and roles already passed on
   Task 1's code. Task 1's send path already sent through the server (so the server screened and the investor's 'Send
   anyway' worked), already hid the composer for a role without 'operate', and the server scoped /v1/my-inbox (14-08).
3. **The plan's investor ids are KB-1001 / KB-1002; the sample's are KBC-1001 / KBC-1002** (Davis Family Trust, Hannah and
   Arthur Sato). The checks use the sample's ids, read from the sample, never typed elsewhere.
4. **One check fix during Task 2 (no product change):** the broadcast part pressed 'All messages' on the 1280x800 console,
   where that button is hidden (the list is beside the pane). The press was removed; the part waits for the tick on the
   page as it is (commit 2c8dba3e).
5. **The plan's "Read-only" console still renders the read page line** of phase 15 ('You can look at this page but not
   change it.') in the head, as every read page does; the thread shows the refusal sentence REFUSALS.operate ('Your role
   can look at this but not change it.') where the composer was. Both sentences are phase 15's.

## Verify lines (verbatim, O = SCRATCH/exec-14-09)

Task 1 (the plan's command, exit 0):
```
PASS selfcheck there are twelve cases
INBOX MODEL: PASS (cases run: 12)
PASS tracer no request left this machine
PASS tracer no page error
SERVER FLOW: PASS (parts run: 1)
VERIFY1_EXIT=0
```
Task 2 (the plan's command, exit 0; 77 PASS, 0 FAIL):
```
PASS noserver no script error in the browser
PASS noserver no request outside the page's origin
SERVER FLOW: PASS (parts run: 6)
VERIFY2_EXIT=0
```
Task 3 (the steps its verify greps for, run on their own, not through gate14.sh):
```
INBOX MODEL: PASS (cases run: 12)                       (O/m1.txt)
SERVER FLOW: PASS (parts run: 6)                        (O/t2.txt)
MESSAGES FLOW: PASS (parts run: 7)                      (O/messages-flow.txt, 256 PASS, 0 FAIL, P14_BASE = the base tree d7e804c3 unpacked)
server tests: # tests 676 / # pass 676 / # fail 0       (O/server.txt); git diff base HEAD -- server: 0 lines → 676 = base 676 + 0
```

## RED runs

red-1.txt (Task 1):
```
FAIL merge NS.inbox.merge is a function
INBOX MODEL: FAIL (cases run: 1) - merge
FAIL tracer the console sent the message through POST /v1/inbox/messages :: ["GET /v1/auth/me","GET /v1/workspace","PUT /v1/workspace"]
FAIL tracer the workspace records the message once, with the server's id :: [{"id":"m-1","serverId":"",...,"notice":{"status":"simulated",...}}]
FAIL tracer the server holds the message :: []
FAIL tracer the outbox holds one message_notice to the investor :: []
FAIL tracer the notice does not hold the message text ::
FAIL tracer the console's message shows the server's notice status :: ...
FAIL tracer the phone read its messages from GET /v1/my-inbox :: ["GET /v1/auth/me","GET /v1/workspace/brand?...","POST /v1/auth/signin","GET /v1/auth/me","GET /v1/workspace"]
FAIL tracer the phone lists the firm's conversation :: ... No messages yet. ...
SERVER FLOW: FAIL (parts run: 1) - tracer
```
red-2.txt (Task 2):
```
FAIL broadcast the broadcast went through the server to the 5 holders of Harlow Co-Invest :: []
FAIL broadcast the server stored one message per holder with one broadcast id :: 0
FAIL broadcast the workspace records each with the server's id and one broadcast id :: ["","","","",""]
FAIL broadcast KBC-1001's phone lists the broadcast in their own conversation :: 0
FAIL broadcast KBC-1002's phone lists the broadcast in their own conversation :: 0
FAIL broadcast KBC-1002 opens it
FAIL broadcast ran to the end :: page.fill: Timeout 30000ms exceeded.
FAIL noserver 'See the email' is offered
FAIL noserver NS.emails's log holds one entry, kind message_notice, status simulated, for that investor :: []
SERVER FLOW: FAIL (parts run: 5) - broadcast, noserver
```

## Phase 15 names used (the plan's roles → the merged names)

- "the console's server call helper": `NS.session.api(method, path, body)` (session.js, 15-17): same-origin JSON with the
  session cookie; a network failure rejects with status 0, a refusal with the server's sentence, `status` and `body`.
- connected: `NS.session.on && NS.session.workspaceId()` (a served page with a signed-in person, as dataroom-ui.js's
  `served()`), and `NS.invitations.serverOn(ws)` true.
- "the investor's signed-in state": a served page with `NS.app.state.role === 'investor'` (portal.js servedSignIn sets it
  from `NS.session.role()` after POST /v1/auth/signin, 15-09).
- role without operate: `NS.roles.allows(state.role, 'operate')`; the sentence `NS.roles.REFUSALS.operate`.
- checks sign people in with lib15.js `servedPortal` (signUp, fullSession, person) and an investor sign-in made in
  `server.signin.people` (as 15-09's investor-signin.js does), then the firm's sign-in page `?tenant=<id>#sign-in`.

## What was built

- **inbox.js:** `send` keeps `serverId` (outside the hash; `correct` passes it on); `broadcast` takes `serverIds`
  (investor id → server message id); `merge(ws, items) → { added, read, notices }` with `ws.inbox.sync.order`; a local
  thread keeps the server's thread id as `serverId` (threads are not chained); the notice statuses gain the server's
  `coalesced`, `none` and `unknown`; `NOTICE` is exported.
- **inbox-ui.js, console connected:** New message, replies, corrections and broadcasts go to POST /v1/inbox/messages first
  (clientId kept until the server answers, so a retry is not stored twice); only a stored message is recorded, with the
  server's ids and notice status; a refusal shows the server's sentence and records nothing; a lost connection shows
  'Not sent: the server could not be reached. Try again.'. The server screens the text (the page checks only size and
  type first). Each own message shows the server's notice status in one line (e.g. 'Email notice saved in the server
  outbox (no SMTP settings yet)'). A 60-second interval of inbox-ui.js (not invitations.js) runs while the console is open
  on a console page and connected, and opening Messages merges at once: GET /v1/inbox/updates?since= (looping while more),
  NS.inbox.merge, saved (only for a role that may write); the page is drawn again only when nothing is being typed and no
  dialog is open. Opening a thread with unread replies posts POST /v1/inbox/read with the server's thread id. A merged
  reply's file is fetched on first open from GET /v1/inbox/attachments/:id, its SHA-256 checked against the record
  ('This file does not match its record.' and not kept on a mismatch), then kept in NS.ops.files under its id. The
  no-server line is gone on a served page. A role without operate sees no New message / New broadcast / Correct and no
  composer, with REFUSALS.operate in its place; its page does not save or post reads.
- **inbox-ui.js, the investor's own device:** the Messages page draws GET /v1/my-inbox held in memory only (refreshed on
  open and every 60 seconds while open; 'Loading…' before the first answer); send POST /v1/my-inbox/messages (422 with
  warn → the warning with 'Send anyway' → the same POST with anyway true); read POST /v1/my-inbox/read; files GET
  /v1/my-inbox/attachments/:id drawn in the page (bytes kept in memory only, SHA-256 checked); 'Email me when a message
  arrives' POST /v1/my-inbox/prefs; the unread count beside Messages from the same answer.
- **Preview notices (MS-06):** each simulated notice is NS.emails.render('message_notice', { firm:
  NS.emails.firmFromTenant(tenant), investor, link: '#messages' }, { preview: true }) logged with NS.emails.log (status
  simulated, kind message_notice, the investor's id). The toast is unchanged ('Email to <n> investor(s) that a message is
  waiting (simulated in this demo).'); because a toast is text only and leaves after four seconds, the same sentence with
  'See the email' is a line under the conversation (or the broadcast) until the person moves to another one; 'See the
  email' opens the rendered email in a dialog that scrolls.

## Deviations

1. **'See the email' is in a line under the conversation, not in the toast** (toasts are text only in app.js).
2. **New words** (the owner may change them): the notice-status lines ('Email notice sent', 'Email notice saved in the
   server outbox (no SMTP settings yet)', 'Email notice held: the sending domain is not ready', 'Email notice not sent',
   'Email notice not sent: this address does not take email', 'No email notice: the investor turned them off', 'No email
   notice: an earlier one is still unread', 'No email notice: no email address', 'Email notice: status not known'),
   'Loading…' on the investor's page before the first answer, and 'This file could not be opened.'.
3. **Prospect threads (data room) on the console** keep their earlier path (the sponsor's /v1/inbox route takes investors
   only); 14-12 owns the room's messages.
4. **The ticks in the checks** use Playwright's page clock (installed before the page loads, advanced 61 seconds), so the
   page's own setInterval fires; no real minute is waited.

## Screenshots for the owner (SCRATCH/exec-14-09/shots, kept, not committed)

server-flow-console-sent.png, server-flow-phone-message.png, server-flow-phone-replied.png, server-flow-console-merged.png
(the reply's PDF drawn in the console), server-flow-phone-read.png ('Read' under the reply on the phone),
server-flow-phone-warned.png, server-flow-console-broadcast.png, server-flow-console-readonly.png.

## Commits (wip/14-09)

- 170b770e docs(14-09): summary draft (MESSAGES FLOW result still to fill in)
- c2ceab42 feat(14-09): broadcasts through the server and the preview's notices as the rendered phase 13 email, marked simulated (MS-04, MS-06, MS-09); SERVER FLOW 6/6
- 2c8dba3e wip(14-09): broadcast part waits for the tick without pressing the phone-only back button
- 44107d56 wip(14-09): save broadcasts through the server and the preview's rendered notices before the run
- 72c0ab13 test(14-09): RED parts scope, screening, broadcast, roles, noserver (broadcast and noserver fail; the other three pass on Task 1's code)
- 9e6bee0c wip(14-09): save parts scope, screening, broadcast, roles, noserver before the RED run
- 430ea75e feat(14-09): Messages through the server: console send, 60-second merge, read both ways, fetched files checked by SHA-256; the investor's Messages page on their own device (MS-03, MS-05, MS-07)
- ca96ed63 wip(14-09): save the server path of the Messages pages before the tracer run
- a33b69e8 test(14-09): RED INBOX MODEL case merge and SERVER FLOW part tracer
- (this commit) docs(14-09): summary with the MESSAGES FLOW result
