---
phase: 14-portal-messaging-and-data-room
plan: 08
status: built; owner check pending
base: df649693 (server suite 629 tests)
branch: wip/14-08 (not merged into main)
---

# 14-08 Summary: messaging and the data room mounted on the integration server

Nothing here is ready until the owner has checked it. Live sending stays "To be confirmed" until 13-10's owner checkpoint.

## Failures and deviations (first)

1. **RED was partial in Tasks 2 and 3.**
   - Task 2: five of the eight inbox-mount tests already passed at RED: scope, roles, recipe, store and routes. Task 1's mount, together with phase 15's existing route lines, already served them. The room-mount tests and the inbox-mount tests no session and sections failed, as intended.
   - Task 3: notice, coalesce and prefs passed at RED. Task 1's notify already sent message_notice. received, invite and activity failed.
2. **roles.mjs was not edited.** 15-05 had already added the plan's route lines: one per 14-03 and 14-05 route, sponsor lines with GET 'personal' and POST 'operate', investor lines for /v1/my-inbox*, and the 'link' line for /v1/room. The route walk passes with them, run from inbox-mount's routes test.
3. **inbox-notice's invite test was changed after red-3.txt was recorded.**
   - Before: it asserted that the fake mail server received nothing.
   - Problem: the firm's sign-up email reaches it from MAIL_FROM.
   - Now: it asserts that no message to a prospect's address reached it.
4. **Headers are checked on a held message.** In outbox mode the outbox keeps no headers. The invite test therefore runs with SMTP_HOST set to a fake server. The firm's domain is not ready, so the mailer holds the message (13-03, C-11), and the test opens the held record's sealed headers with the test's own key: List-Unsubscribe and List-Unsubscribe-Post.
5. **Wording the plan does not give:**
   - A team person or a token on /v1/my-inbox* answers 403 'Only an investor signed in to the portal can read these messages.'
   - A token on /v1/inbox* or /v1/rooms* answers 403 'This needs a person signed in.' This is 15-05's SAY.person, written inline so the shared roles import line stays untouched.
6. **Rate limiting of the X-Room-Token block.** The block does not call limited() itself. dataroom.mjs's prospect() already limits every POST, and limiting in both places would count each POST twice.
7. **The 403 for a team session on the investor routes.** guardInvestor answers 401 for any caller without an investor session. The mount answers 403 instead when the caller is a team session, a sponsor account's token, or the shared API_TOKEN, as the plan asks.
8. **Room notices that are not sent:**
   - A room_invite to an address that turned offering news off (13-04's mailprefs) is not sent. It gets a sent-log entry 'unsubscribed', the same as 13-04's POST /v1/messages does for possibly commercial mail.
   - A notice whose recipient has no address, or whose room is in another workspace, answers { status: 'none' } and sends nothing.

Missing owner files: none needed by this plan.

## Mapping: the plan's assumed phase 15 names → the merged ones
- session `{ person, workspace, role }`:
  - team: `signin.sponsor(req)` → `{ account, session, person, role, via: 'session' }`, reached through index.mjs's `sponsorAuth(req)`.
  - investor: `guards.guardInvestor(req, path)` → `{ investor: { session, person, workspace, investorId } }`.
- person name: `nameOf(person)`. The stored name is sealed; nameOf opens it with `signin.people.open`.
- route table: `lib/roles.mjs ROUTES`. Team lines are `team(method, at, permission, tokens)`. Investor lines use `investor(...)` with permission 'portal'. The room line is `other('*', { prefix: '/v1/room' }, 'link', reason)`.
- `allows(role, permission)` and `REFUSALS`: as assumed.
- workspace sections: `lib/workspace.mjs SECTIONS`. `read: 'personal'` removes a section for a role without 'personal', and `grow: (stored, next) => sentence` is the append-only rule. growProblem answers 403 with `code: 'grow'`.

## Verify lines (verbatim)

Task 1 RED (red-1.txt):
```
not ok 1 - tracer
# tests 1
# pass 0
# fail 1
```
(expected: 201, actual: 404: no route served /v1/inbox/messages)

Task 1 verify (t1.txt, tail -n 8), exit 0:
```
# tests 1
# suites 0
# pass 1
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 1166.490928
```

Task 2 RED (red-2.txt):
```
ok 1 - tracer
ok 2 - scope
ok 3 - roles
not ok 4 - no session
not ok 5 - sections
ok 6 - recipe
ok 7 - store
ok 8 - routes
not ok 9 - tracer
not ok 10 - token scope
not ok 11 - roles
not ok 12 - basis
not ok 13 - workspaces
not ok 14 - store
# tests 14
# pass 6
# fail 8
```

Task 2 verify (t2.txt, tail -n 8), exit 0:
```
# tests 14
# suites 0
# pass 14
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 8972.06952
```

Task 3 RED (red-3.txt):
```
ok 1 - notice
ok 2 - coalesce
ok 3 - prefs
not ok 4 - received
not ok 5 - invite
not ok 6 - activity
# tests 6
# pass 3
# fail 3
```

Task 3 verify (t3.txt tail -n 6, then all.txt tail -n 8), exit 0:
```
# pass 6
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 5757.101078
# tests 649
# suites 0
# pass 649
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 53030.298224
```
Suite: base 629 → 649 (+20), 0 failing. Headers are `// gate: tests 8`, `// gate: tests 6` and `// gate: tests 6`. Both README sections are present.

## Routes as mounted (plans 14-09 and 14-12 call these)

**Order in index.mjs:**
1. The X-Doc-Token block.
2. The X-Room-Token block: with the header, only `rooms.prospectPath` is served; anything else answers 401 `{ error: 'Not authorized' }`. A /v1/room path without the header also answers 401.
3. /v1/my-inbox*: `guardInvestor`, then `inbox.party(req, res, path, { workspace, party: { kind: 'investor', id: investorId } })`. Without an investor session: 403 for a team session or a token, otherwise 401 'Sign in to read your messages.'
4. The invitation token, the sponsor gate and phase 15's guard (route lines).
5. After the workspace routes: /v1/inbox* and /v1/rooms* go to the module with `{ workspace: person.workspace, actor: { id, name } }`. They need a session (`via === 'session'`); otherwise 403.

**Sponsor routes:**
- POST /v1/inbox/messages, GET /v1/inbox/updates?since=, POST /v1/inbox/read, GET /v1/inbox/attachments/:id
- POST /v1/rooms, POST /v1/rooms/:id/{nda,documents,prospects,open-link}, POST /v1/rooms/:id/documents/:doc/hide, POST /v1/rooms/:id/prospects/:p/{link,end}, GET /v1/rooms/:id/{activity,record}

**Investor routes:** GET /v1/my-inbox, POST /v1/my-inbox/{messages,read,prefs}, GET /v1/my-inbox/attachments/:id

**Prospect routes (X-Room-Token):** GET /v1/room, GET /v1/room/nda.pdf, POST /v1/room/{nda,views,interest,join}, GET and POST /v1/room/messages, GET /v1/room/documents/:doc

## notify (index.mjs)

Rendering and sending:
- Each notice is rendered with `assets/js/emails.js`, loaded through createRequire.
- It is sent with `invites.mailer.send({ kind, workspace, investorId, refId, to, toName, fromName, replyTo, subject, text, html, inline, headers, link, optional: true, commercial })` and answers `{ status: emailStatus }`.
- A render that needs ['postalAddress'] answers `{ status: 'held' }` and sends nothing.

Each kind:
- **message_notice:** the inbox's firm snapshot; the link is PUBLIC_URL/portal.html#messages.
- **message_received:**
  - The firm and address come from the inbox's firm snapshot. For a room thread, they fall back to the room's firm.
  - For a prospect, the variant is 'prospect' and the name comes from the room's prospect record.
  - The link is portal.html#console-messages.
- **room_invite:**
  - Uses the room's firm, the offering name and e.link.
  - The stop line and headers come from 13-04 (`messages.unsubscribeUrl`, `stopHeaders`), with the prospect id as the token's id.
- **room_activity:** the room's firm, the prospect's name and the offering name; the link is portal.html#console-dataroom.

## Hooks added to the modules (each line named)
- server/lib/inbox.mjs, the return line: `firm: firmInfo`. It gives the workspace's firm snapshot for notify.
- server/lib/dataroom.mjs:
  - New `noticeInfo(roomId, prospectId)`: `{ workspace, firm, offeringName, prospectName }`. It never returns an NDA, a basis, a note or an amount.
  - `noticeInfo` is added to the return line.

## Other files
- server/lib/store.mjs: one line, `data.inbox = data.inbox || {}; data.rooms = data.rooms || {};`
- server/lib/workspace.mjs:
  - SECTIONS lines: `inbox` and `rooms`, each with write 'operate', read 'personal' and a grow function.
  - `inboxGrows`: the stored messages must be a prefix of the new ones, with readAt and notice set aside.
  - `roomsGrow`: every stored room must still be there by id, and its events must be a prefix of the new room's.
  - A failure answers 403 'Messages and data room records cannot be changed or removed.'
- server/README.md: new sections "## Portal messages" and "## Data room".

## Tests added (+20)
- server/test/inbox-mount.test.mjs (8): tracer, scope, roles, no session, sections, recipe, store, routes
- server/test/room-mount.test.mjs (6): tracer, token scope, roles, basis, workspaces, store
- server/test/inbox-notice.test.mjs (6): notice, coalesce, prefs, received, invite, activity

## Commits (wip/14-08)
- c191ae35 test(14-08): RED tracer for portal messages on the real server
- 9b23833d feat(14-08): mount portal messages on phase 15 sessions with notices through the phase 13 mailer (MS-06, MS-07)
- 265f4440 test(14-08): RED who may call the inbox and room routes, room links, workspace sections, browser and server rules
- 1c4d06a3 feat(14-08): data room mounted with room links, workspace inbox and rooms sections append-only (MS-07, MS-15)
- ea372b34 test(14-08): RED notices through the phase 13 mailer and sent log
- 94ec1f56 feat(14-08): room invitation and activity notices through the phase 13 mailer; README portal messages and data room (MS-06)
