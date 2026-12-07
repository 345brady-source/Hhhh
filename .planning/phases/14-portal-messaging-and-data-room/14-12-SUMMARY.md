---
phase: 14-portal-messaging-and-data-room
plan: 12
subsystem: the data room through the integration server, and on a prospect's own device (self-serve edition)
status: built; owner check pending; Task 3's verify fails as written (the full gate14.sh was not run, by order)
requires: [14-04, 14-06, 14-07, 14-08, 15-07 (NS.session), 15-17 (served console)]
provides: [NS.dataroom.merge, serverId on rooms/prospects/docs, the server path of dataroom-ui.js, the #room-<token> route, checks/room-server-flow.js (6 parts), DATAROOM MODEL case merge]
key-files:
  created: [.planning/phases/14-portal-messaging-and-data-room/checks/room-server-flow.js]
  modified: [assets/js/dataroom-ui.js, assets/js/dataroom.js, assets/js/app.js, .planning/phases/14-portal-messaging-and-data-room/checks/dataroom-model.js]
base_commit: 8c328032a703b8ab482543493af4dab761d5f541 (origin/claude/trusting-lovelace-14uut5 + origin/wip/14-07)
branch: wip/14-12 (latest main b479c3f8 merged in before this summary; every check below rerun after that merge)
---

# Phase 14 Plan 12: the data room on real devices, Summary

Nothing here is ready until the owner has checked it on his phone.

## Failures first

**Update after the orchestrator's review:** failures 2 and 4 below are fixed on this branch (section "Fixes outside the
plan"). Still open: failure 1 (full gate not run, by order); the checks of other phases that share invitations.js,
esign.js, inbox.js and app.js were NOT run; WebKit NOT RUN.

1. **Task 3's verify fails as written: the full gate14.sh was not run** (orchestrator's standing order). `gate.txt` does
   not exist, so the command exits non-zero. Every step it greps for was run on its own, on the tree with the latest main
   merged in (Evidence): ROOM SERVER FLOW 6/6, DATAROOM FLOW 8/8, NDA ESIGN 5/5, server 669/669. The other phases' checks
   (app.js is shared by every page) were NOT run.
2. **The e-sign consent screen on the prospect's phone has two blanks** (screenshot `room-server-phone-esign-consent.png`):
   - "signing as Prospect One **<>**": the device does not know the prospect's email.
   - "You may ask for a paper copy … from Harbor Ridge Capital **at .**": the device does not know the firm's support
     address. This is the consent's disclosure sentence, so it matters.
   Cause: GET /v1/room (server/lib/dataroom.mjs `roomView`, plan 14-05) answers `firm: { name }` only and no prospect
   email. The fix is a server change outside this plan's files: add the firm's `supportEmail` (the server already keeps it
   in the room's sealed firm) and the prospect's own email to that answer, then pass them into the in-memory workspace in
   `remoteSignStart`. Not done; orchestrator's or owner's decision.
3. **RED was partial in Task 2: part `basis` passed at RED.** Task 1's code already sends every invitation through the
   server, and the server (14-05) already refuses a prospect without the basis. The other four parts failed (below).
4. **Pre-existing defects found (outside this plan, not fixed):**
   - `assets/js/invitations.js:1728` `rules(ws)` writes `ws.invitationRules = { autoAccept: true }` when it only reads it.
     On a served console, a Staff person's first save after any screen calls it is refused 403 "Only an Admin or the
     Owner can change this." (section invitationRules needs 'configure'), unless the Owner's console already saved those
     rules. Seen in this plan's first tracer run: the room opened on the server, then the workspace save was refused and
     the console reloaded without the room. The check's Owner seeding now stores the default rules, as an Owner's console
     that has used the Investors page would have; the defect itself remains for any firm where that did not happen.
   - Opening `#console-dataroom` (any page inbox.js loads after the page) directly by address shows a team member the
     investor overview: app.js reads the route before the page's script exists, and inbox.js's loader draws again without
     reading the address again. The check reaches the page through the console as a person does.
5. **WebKit NOT RUN**: the phone is Chromium at 390x844 with touch (orchestrator decision, as 15-06 and 15-18).

## Fixes outside the plan (orchestrator's order after review; each RED first)

RED (red-3.txt, then red-3b.txt after fix 3, run on tracer and esign):
```
FAIL tracer a direct load of #console-dataroom shows Staff the Data room page (not the investor overview) :: HR Harbor Ridge Home Investments …
FAIL esign Staff’s console opens the Data room page from the server :: HR Harbor Ridge Home Investments …
ROOM SERVER FLOW: FAIL (parts run: 2) - tracer, esign
--- after fix 3 ---
FAIL tracer the merged record is saved to the server’s workspace :: 0
FAIL esign the consent screen names the prospect's own email: 'signing as Prospect One <prospect.one@example.com>' :: signing as Prospect One <>
FAIL esign the paper-copy sentence names the firm and its support email: 'from Harbor Ridge Capital at ir@harborridge.example.' :: … from Harbor Ridge Capital at . …
FAIL esign the console’s row shows 'NDA signed <date>' :: … NDA not agreed …
ROOM SERVER FLOW: FAIL (parts run: 2) - tracer, esign
```
1. **The blanks on the phone's e-sign consent screen** (failure 2): `server/lib/dataroom.mjs` roomView (GET /v1/room)
   now answers `firm: { name, supportEmail }` and `prospect: { email }` (the prospect's own). The phone puts them into the
   in-memory signing workspace. `assets/js/esign.js` line 2756, the paper-copy sentence, now leaves out " at <email>" when
   the firm has none: the wording onboarding.js:1732's consent screen already uses (no new words). The screen now reads
   "signing as Prospect One <prospect.one@example.com>" and "from Harbor Ridge Capital at ir@harborridge.example."
   (screenshot room-server-phone-esign-consent.png). Not tested: the firm-without-support-email case (proved by reading
   the code only).
2. **invitations.js rules() wrote ws.invitationRules on read** (failure 4a): it now returns the defaults without writing.
   The only writer, the Invitations page's 'Accept automatically' switch, writes the whole rules object. No code needed
   the write on read. The check's Owner no longer stores any rules; the tracer checks the stored workspace has none, that
   Staff's first save is stored (version up, holds the room) and that the merged record is saved later.
3. **A direct load of #console-dataroom** (failure 4b): inbox.js's loader now reads the address again when a part it
   loaded registers the page that address names (route and param set), then draws. The check now loads
   '/#console-dataroom' directly in every served part.

Files outside the plan's list changed by these fixes: server/lib/dataroom.mjs, assets/js/esign.js, assets/js/invitations.js,
assets/js/inbox.js. Server tests stay at the base count (no test added or removed).

Rerun after merging the newest main (b7ecb9bc), exec-14-12/final2:
- `DATAROOM MODEL: PASS (cases run: 15)`
- `ROOM SERVER FLOW: PASS (parts run: 6)`
- `DATAROOM FLOW: PASS (parts run: 8)`
- `NDA ESIGN: PASS (parts run: 5)` (P14_BASE = 14-07's base dee9a266)
- `MESSAGES FLOW: PASS (parts run: 7)` (P14_BASE = newest main b7ecb9bc: the managed edition equals main's)
- server: `# tests 675`, `# pass 675`, `# fail 0` (main's count is 675 after 15-20; this branch adds none)

## Verify lines (verbatim)

### RED, Task 1 (red-1.txt)
```
FAIL merge ran to the end :: TypeError: D.merge is not a function
DATAROOM MODEL: FAIL (cases run: 1) - merge
FAIL tracer ran to the end :: locator.click: Timeout 30000ms exceeded.
ROOM SERVER FLOW: FAIL (parts run: 1) - tracer
```
### Task 1 verify (the plan's command, exit 0)
```
PASS selfcheck an empty --case list exits 1 with a FAIL line
DATAROOM MODEL: PASS (cases run: 15)
PASS tracer no page error on the console
PASS tracer the console made no request outside this server
ROOM SERVER FLOW: PASS (parts run: 1)
VERIFY1_EXIT=0
```
### RED, Task 2 (red-2.txt)
```
FAIL esign the phone says 'Review and sign the NDA' and lists no document :: … Mutual NDA
FAIL esign ran to the end :: locator.tap: Timeout 30000ms exceeded.
FAIL revoke the prospect's row offers 'New link'
FAIL hidden the phone’s next GET /v1/room no longer lists the document :: [{"id":"rd_0dQKT1PDLErS","title":"Memorandum","pages":2,"size":4344}]
FAIL hidden the document’s old address answers 404
FAIL hidden the phone’s page lists no document :: …
FAIL noserver invite: 'See the email' is offered
FAIL noserver agree: 'See the email' is offered
FAIL noserver indicate: 'See the email' is offered
FAIL noserver NS.emails’s log holds the three entries, each simulated :: []
FAIL noserver no amount in the room_activity entries :: []
ROOM SERVER FLOW: FAIL (parts run: 5) - esign, revoke, hidden, noserver
```
### Task 2 verify (the plan's command, exit 0)
```
PASS noserver no script error in the browser
PASS noserver no request outside the page's origin
ROOM SERVER FLOW: PASS (parts run: 6)
VERIFY2_EXIT=0
```
### After merging the latest main (b479c3f8), rerun (exec-14-12/final)
- `DATAROOM MODEL: PASS (cases run: 15)`
- `ROOM SERVER FLOW: PASS (parts run: 6)` (91 PASS, 0 FAIL)
- `DATAROOM FLOW: PASS (parts run: 8)` (14-06's preview check, unchanged behaviour)
- `NDA ESIGN: PASS (parts run: 5)` (P14_BASE = 14-07's base dee9a266 unpacked)
- server: `# tests 669`, `# pass 669`, `# fail 0`. This plan changed no server file, so `server tests 669 = base 669 + 0`.

Failures found and fixed during the build: the check opened `#console-dataroom` directly (failure 4, second item); the
Staff save refused (failure 4, first item); the check's revoke step reloaded the same address without a page load; the
dataroom.js draft used `delete` (the model's own 'docs' case forbids it), replaced with a Map.

## Help guide
No guide text was added. The guide's byte budget is untouched.

## What was built
- **dataroom.js**: `merge(ws, roomId, items)` → `{ added }`: each activity item after `room.sync.order` applied once, in
  server order, through the model's own functions: an assent (with the address and browser the server recorded; a
  click-through assent only when it is to the NDA in use; an e-signed one without a local envelope, since the server
  checked the signed copy), a view (served or in the page), an indication, a hidden document. Other kinds were made by
  this console and are skipped. `serverId` on rooms, documents and prospects (open/addDoc/addProspect take it).
  `open()` also takes an e-signed NDA from the opening (`ndaMode 'esign'`, `templateId`, `version`); the record's replay
  and verify keep working. `viewsOf` counts one open per view id (the server records the served copy and the time read
  under one id), so the console says "1 view", not 2.
- **app.js**: `['room-', 'room']` in PREFIXED with a plan comment, and a waiting view for `room` (diy only, replaced when
  dataroom-ui.js loads). Without it the prospect's link fell back to another page and lost its token before the data
  room's script arrived. This is more than the one line the plan names.
- **dataroom-ui.js, console with a team person signed in on the served page** (`NS.session`):
  - Open a data room → POST /v1/rooms (offering, exemption, firm with notify/support/postal address, NDA, download,
    legend), then the local room with the server's id. The open form offers "How prospects agree" here, because the
    server keeps the room's NDA mode from its opening (it refuses a later mode change).
  - Upload → POST .../documents (base64); Invite → POST .../prospects with the basis (the page's own check first; a 422
    shows the server's sentence and adds nothing); Hide, End access, Change NDA (same mode), Shared link (506(c)/other;
    the link shown while the page is open) and **New link** call their routes, then the model.
  - The row's invitation line: sent → "Link emailed to <email>"; outbox → "Link saved in the server outbox (no SMTP
    settings yet)."; held → "Add your postal address on Portal and brand to email this invitation."; else "The invitation
    email was not sent."
  - While the page is open: a merge at once, then every 60 seconds (its own interval, stopped when the page is left);
    a merge that adds anything is saved and drawn.
  - "Open as this prospect" is not offered for a room on the server (it would record a local assent the server never saw).
- **dataroom-ui.js, the prospect's own device** (`#room-<token>`, `?server=` checked by app.js's trusted-server test):
  GET /v1/room drawn from memory only; click-through NDA → POST /v1/room/nda; e-signed NDA → the form from
  /v1/room/nda.pdf and its template in an in-memory workspace, `NS.esign.prospectEnvelope` and `embedSigner` in the page,
  then POST /v1/room/nda with the signed copy and the certificate pages (split from the completed PDF with the shipped
  writer); the files the signing kept on the device are deleted after. Documents: the server's stamped copy drawn in the
  page, Download (?download=1) only in a watermarked room, the view posted with the server's view id, pages and seconds.
  Indicate (POST /v1/room/interest) and questions (GET/POST /v1/room/messages). A 401 shows only "This link is no longer
  active." and "Leave this page".
- **Preview** (no server): inviting renders room_invite 'personal'; agreeing (click or e-signed) and indicating render
  room_activity 'nda' / 'interest' for the firm; each is logged with `NS.emails.log` status 'simulated', the toast ends
  "(simulated in this demo)", and "See the email" shows the rendered message (links inert). No request.

## Deviations
1. Outbox wording: the plan says the row says "Link emailed to <email>". With no mail host the server keeps the message in
   its outbox and nothing is emailed, so the row says that instead (the existing invitations.js wording); "Link emailed
   to <email>" is shown for 'sent'. The tracer checks the outbox sentence.
2. Class on the phone is a free-text "Class (optional)" field: the server's room keeps no classes, so the phone cannot
   offer the offering's class list. The tracer types "Class A".
3. The way out of an ended link is "Leave this page" (this page's own address without the link): the workspace has no
   field for the firm's website, and the phone has no workspace.
4. The preview's agree toast now names the firm's notice it logs ("Email to <firm> that you agreed to the NDA (simulated in
   this demo)") instead of a confirmation email to the prospect that no template renders.
5. Not merged into the console: a prospect who joins through a 506(c) shared link (the plan's merge list is assent, view,
   indication, hide). New link is not an entry in the room's chain (the model has no such event; the server keeps the link
   records).
6. MS-14 questions: the phone posts and reads them on the server; the console's Messages page reading server threads is
   plan 14-09's (not built), so the console does not show the phone's questions yet.

## Screenshots (exec-14-12/final/shots, 390x844 phone and 1280x800 console)
room-server-phone-nda.png, room-server-phone-document.png, room-server-phone-indicated.png,
room-server-phone-esign-consent.png (failure 2 visible), room-server-phone-esign-signed.png, room-server-phone-gone.png,
room-server-console-invited.png, room-server-console-merged.png. I looked at the phone pages: nothing runs off the side;
the sticky head appears mid-picture in full-page captures only.

## Commits (wip/14-12)
- c9c243e2 test(14-12): RED DATAROOM MODEL case merge (15 cases) and ROOM SERVER FLOW part tracer
- d3cecc05 wip(14-12): save before the tracer run
- d02098f7 feat(14-12): the data room through the server: console calls and 60-second merge, the prospect's own device
- 62945541 wip(14-12): save parts basis, esign, revoke, hidden, noserver before the RED run
- 4a821270 test(14-12): RED ROOM SERVER FLOW parts basis, esign, revoke, hidden, noserver (basis passes at RED)
- dad1eb02 wip(14-12): save Task 2 code before the run
- c299b386 wip(14-12): save before the Task 2 verify
- ffe6ab96 feat(14-12): the server's refusals shown, e-signed NDA on the prospect's device, new links and ended access,
  hidden documents, the preview's rendered room emails
- 2886d867 merge of origin/claude/trusting-lovelace-14uut5 (b479c3f8)
- (this summary)
