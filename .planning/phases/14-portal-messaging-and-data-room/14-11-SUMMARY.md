---
phase: 14-portal-messaging-and-data-room
plan: 11
base: 14aa90dc
head: 4adae4a0 (merged with main 8230142f), then this summary
branch: wip/14-11
status: built; Task 1 verify fails as written (managed, docs-remove against the pre-phase-14 tree); Task 2 verify not met as written (no full clean gate run on the final tree); Task 3 waits for the owner
---

# 14-11 summary: the phase 14 honesty check, the gate lines, the preview and the owner's path

Nothing here is ready until the owner has checked it on his phone.

## Failures and open points first

1. **Task 1 verify fails as written.** The command (`P14_BASE=$O/base`, the tree before phase 14, dc197174) ends
   `HONEST 14: FAIL (parts run: 6) - nodelete, managed` on the final tree. The failing lines compare the current product
   against dc197174 byte for byte, and main changed those pages after phase 14:
   - `nodelete console.js's docs-remove action equals the base tree's byte for byte`: the orchestrator's later hide-only
     change to docs-remove.
   - `managed staff/sponsor: the console menu / portal Home / portal Documents / console Documents / console Notices
     equals the base tree's`: phase 18's new look (`pt-mast`, `cs-bar`) and phase 15's role menus (the staff console menu
     lost "Offering intake").
   Against the plan base 14aa90dc (what the gates use, via exec-14-04/base-commit.txt), the same check passes:
   `HONEST 14: PASS (parts run: 6)`. Whether the pre-phase-14 comparison should move to the plan base is the orchestrator's
   call. I did not loosen it.
2. **Task 2 verify not met as written.** Neither `ref.txt` nor `gate.txt` ends `GATE_EXIT=0` on the final tree:
   - The full reference gate ran twice: once in parallel with gate14.sh on 80a04173, and once alone on c0d6fbcf.
   - gate14.sh ran in full once (80a04173). The second run (c0d6fbcf) was cut by a container restart. The third was
     stopped by me at its last lines, because merging 8230142f changed the tree under it.
   - Per the orchestrator, I then reran each FAIL line on the final tree 4adae4a0 instead of a third full run. All passed
     (list below).
   - MEASURE still fails, as known (stale pins.json backup).
   - Phase 15's four new reference-gate lines (SIGNIN FLOW, ROLES FLOW, INVESTOR SIGNIN, PHASE15 HONEST) came in with
     8230142f. They were not run here.
3. **HONEST 14 nodelete, as first written, failed on `assets/js/dataroom-ui.js:1162: await NS.ops.files.del(id);`**
   (14-12's endEsign).
   - **Orchestrator ruling (recorded as given):** endEsign's `NS.ops.files.del` is allowed. It removes only the
     prospect's own temporary signing copies (docId, workDocId, signedDocId) in the prospect's browser, after
     POST /v1/room/nda has sent the signed copy and certificate, or after a failure. No record or server store is touched.
     T-14-01/T-14-11 concern sent messages and server records.
   - Per the ruling, the check is narrowed, not dropped. In dataroom-ui.js, files.del is allowed only inside
     `async function endEsign(`, and the check asserts:
     - (a) exactly one such call in the file;
     - (b) every other source still has none;
     - (c) in remoteSigned's try, `await endEsign()` comes after `roomCall('POST', '/v1/room/nda'`.
   - RED stand-in (scratch copy, never committed): one extra `files.del` outside endEsign. Output in red-2.txt:
     ```
     FAIL nodelete assets/js/dataroom-ui.js has no call of the file store's del outside endEsign :: ["assets/js/dataroom-ui.js:1175: await NS.ops.files.del(id);"]
     FAIL nodelete dataroom-ui.js has exactly one call of the file store's del, inside endEsign :: {"endEsign":[1156,1173],"dels":["1162: await NS.ops.files.del(id);","1175: await NS.ops.files.del(id);"]}
     HONEST 14: FAIL (parts run: 1) - nodelete
     ```
4. **NDA ESIGN managed** failed in gate14 only because exec-14-07/base-commit.txt held 14aa90dc, which already contains
   14-07. Per the orchestrator, it now holds d0498c9a^1 (1aadc042), the tree before 14-07. On the final tree:
   `NDA ESIGN: PASS (parts run: 5)`.
5. **Server count.** This tree has 676/676. The plan expects 408 + 55 = 463, so that literal check fails.
   - The tree before phase 14 (dc197174) has 408/408.
   - Phase 14's six test files carry exactly 55 by their markers: inbox 14, dataroom 15, emails-inbox 6, inbox-mount 8,
     inbox-notice 6, room-mount 6.
   - The other 213 come from phases 08, 13, 15, 16 and others, merged since.
   - The gates ran with GATE_SERVER_TESTS=676.
6. **Failures seen only under load:**
   - First parallel run (80a04173): FORM MAPS (W-8BEN-E pixel compares), SERVER FLOW broadcast, and timeouts in REAL
     FIRM, TITLES AND EDITOR, AGREEMENT NAME, TWO PERSONS and ACH FLOW team-phone.
   - Each passed on the next run: FORM MAPS 3/3, SERVER FLOW 6/6, REAL FIRM 9/9, TITLES AND EDITOR 4/4, AGREEMENT NAME
     PASS, TWO PERSONS PASS, ACH FLOW 11/11.
7. **Known failures that are not this plan's:**
   - MEASURE (stale pins.json backup).
   - WebKit parts are NOT RUN (WebKit not installed).
   - esign.js#7 phone focus flake (not seen in these runs).
8. **Two defects seen on the phone, in 14-06's files, not fixed here** (for the owner's list):
   - The room document viewer's title breaks mid-word at 390 px ("Memo / randu / m"), as in walk/11-document-open.png.
   - The starter NDA reads "Kestrel Bay Fund II, L.P.. By agreeing" (double period), as in walk/09-prospect-nda.png.
9. **Preview reset key not bumped.** The page holds `b14-0f8741a`, build.py's key pattern is `fresh-\d+`, and the
   orchestrator named no key.
10. **The merge commits 80a04173, c0d6fbcf and 4adae4a0 carry git's default merge message, without the two trailer
    lines.** They are pushed, and fixing them would need a force push, so they stay.

## Verify lines (verbatim)

Task 1, the plan's command on the final tree (`$O/h.txt`, P14_BASE = dc197174):
```
PASS same no request outside the page's origin
HONEST 14: FAIL (parts run: 6) - nodelete, managed
```
HONEST 14 on the final tree with the gates' base (exec-14-04 = 14aa90dc): `HONEST 14: PASS (parts run: 6)`

RED for Task 1 (red-1.txt, a stand-in vendor name in the Messages no-server line and the way-out controls hidden on Hide
a document):
```
FAIL words desktop console Messages, no thread: no vendor, model or library name and no forbidden word :: ["Messages are kept in this browser only (powered by Anthropic). ..."]
  (the same for every Messages view at both sizes)
HONEST 14: FAIL (parts run: 2) - words
FAIL ways desktop Hide a document: a way out of the view is on screen at the top, the middle and the end of the page :: [{"y":0,"n":0,"first":""},{"y":517,"n":0,"first":""},{"y":1034,"n":0,"first":""}]
FAIL ways phone Hide a document: a way out of the view is on screen at the top, the middle and the end of the page :: [{"y":0,"n":0,"first":""},{"y":731,"n":0,"first":""},{"y":1462,"n":0,"first":""}]
HONEST 14: FAIL (parts run: 1) - ways
```

Reference gate, alone, on c0d6fbcf (`ref.txt`; the first, parallel run is in ref-run1.txt): FAIL lines
```
GATE FAIL MEASURE
GATE FAIL PHONE LAYOUT (8)
GATE FAIL EMAILS HONEST (8)
GATE FAIL HONEST 14 (6)
```
Every other line is ok, including:
```
GATE ok   server tests 676
GATE ok   STATUS FLOW (26)
GATE ok   ACH FLOW (11)
GATE ok   MESSAGES FLOW (7)
GATE ok   DATAROOM FLOW (8)
GATE ok   SERVER FLOW (6)
GATE ok   ROOM SERVER FLOW (6)
```
Last line: `GATE_EXIT=1`

gate14.sh, full run on 80a04173 (`gate-run1.txt`): the FAIL lines beyond the reference gate's copy were PACKAGE PANEL
(click timeouts), BANK FLOW (published), EMAILS HONEST, NDA ESIGN (managed), HONEST 14 (nodelete) and SERVER FLOW
(broadcast). Last line: `GATE_EXIT=1`.

Each FAIL line rerun on the final tree 4adae4a0 (main 8230142f merged):
```
PHONE LAYOUT: PASS (parts run: 8)
EMAILS HONEST: PASS (parts run: 8)
HONEST 14: PASS (parts run: 6)
PACKAGE PANEL: PASS (parts run: 7)
BANK FLOW: PASS (parts run: 8)
NDA ESIGN: PASS (parts run: 5)
```
Earlier separate reruns: `NDA ESIGN: PASS (parts run: 5)` against d0498c9a^1, and `SERVER FLOW: PASS (parts run: 6)`.

Owner walk on the preview built from 4adae4a0 (`walk.txt`):
```
requests outside the page: 0; refused by the policy: 0; script errors: 0
OWNER WALK 14: DONE (17 steps)
```
What the walk showed:
- Step 5: "Read December 8, 2026 at 3:26 AM" under the firm's message.
- Step 6: "Send to 14 investors".
- Step 14: "Indicated: $250,000 from 1 prospect. Not part of capital raised."
- Both zip READMEs say the chain is verified: messages (17 messages) and room (6 events), as on the first walk.

Preview: `SCRATCH/build/b14-p14`, page + 342 files, files.txt present.

## Screenshots (SCRATCH/exec-14-11/walk, 390x844)

01-sample, 02-message-with-pdf, 03-view-portal-read, 03-pdf-open, 04-reply, 05-firm-sees-read, 06-broadcast,
06-broadcast-review, 07-room-opened, 08-invite-off, 08-invite-with-basis, 09-prospect-nda, 10-nda-agreed,
11-watermarked-document, 11-document-open, 12-interest, 13-question, 14-console-view-and-pipeline,
15-question-on-messages, 16-record-dialog, 16-message-record, 17-room-record (.png)

## Commits (wip/14-11)

27e97caa HONEST 14 draft · 340a5df4 walk fixes · dc80f106 reference gate lines · 3eed75ba owner-walk14.js ·
049ba28f diy-portal.html as build.py writes it · 80a04173, c0d6fbcf merges of main · 97f0b33a nodelete narrowed per
the ruling · 4adae4a0 merge of main 8230142f (gate-reference.sh conflict: phase 14's and phase 15's lines both kept,
phase 14's first) · this summary

## Deviations

- phase14-honest.js's base fallback reads exec-14-04/base-commit.txt, as the other phase 14 checks do, not p14-base.txt.
  The plan's own run sets P14_BASE explicitly.
- diy-portal.html was committed while a gate was running, before HELP PREVIEW ran. HELP PREVIEW passed on every later run.
- The walks (HONEST 14 and owner-walk14) set the offerings' rule (506(b) / 506(c)) through the workspace, since the
  sample has no 506(b) raising offering.
- exec-14-07/base-commit.txt = d0498c9a^1, per the orchestrator, instead of the plan base.
- The final gate state is per-line reruns, not one clean full run (see failure 2).

## Task 3: the owner's iPhone check (blocking, pending)

The orchestrator publishes the built preview and sends the owner the steps in 14-11-PLAN.md Task 3 (Messages with a PDF,
View portal, Read status, broadcast, a 506(b) data room, invite with basis, NDA, watermarked document, indication,
question, both record downloads, "To be confirmed" on the legal sentences). The owner's answer is not in yet.
owner-answer.txt does not exist. Only "approved" lets phase 14 be called checked.

## Fix round (wip/14-11-fix, from main a92081e2): the two phone defects

Orchestrator rulings recorded: the pre-phase-14 comparison moves to the gate's base (14aa90dc). The server count 676 vs
463 and the merge-commit trailers are accepted.

**Failures first**
- `SAME SCREENS: FAIL (parts run: 11) - console-desktop, console-phone, dialogs-desktop, dialogs-phone`
  (P18_BASE_COMMIT=bd6a7ed0). Two causes:
  - **dialogs:** dataroom-ui.js#1 (the invitation email preview), base "…for Kestrel Bay Fund II, L.P.." and now
    "…for Kestrel Bay Fund II, L.P.". This is the intended fix. same-screens.js allows only its look transforms, so the
    orchestrator decides. I did not loosen it.
  - **console:** console-team, the Team page hint reworded by 15-11 on main ("Simulated in this demo: …" became "… (simulated
    in this demo)"). Not this fix's.
- The new ways line also found the same mid-word title break in the **message PDF viewer** ("Quarterly", "letter.pdf" at
  390 px). It is fixed by the same rule, through a new class `msg-dlg` on inbox-ui.js's two document dialogs, so the
  shared `dlg-doc` rule used by other phases is untouched.
- The server's privacy line (server/lib/dataroom.mjs) got the same one-period fix. No check line covers it, since the
  server tests use a firm name without a final period.

**What changed**
- inbox.css: in the room and message document viewers the head wraps, and the title takes `flex: 1 1 14rem`. At 390 px
  the zoom, Download and Close controls go to the row under the title. A word wider than the screen still breaks rather
  than overflow.
- No second period after a name ending in one:
  - the starter NDA (dataroom-ui.js)
  - the room's privacy line (dataroom-ui.js and server/lib/dataroom.mjs)
  - room_invite (both variants) and room_activity (both variants) in emails.js
- HONEST 14 lines added:
  - ways: every dialog's title keeps each word on one line and stays on the screen.
  - words: no name followed by a second period in any view's text or form values.
  - words: each room email rendered with an offering named "Kestrel Bay Fund II, L.P." has exactly one period after L.P.

**RED** (red-3.txt: a scratch copy with the four product files from a92081e2):
```
FAIL words desktop Open a data room form: no name followed by a second period :: ["… investment in Kestrel Bay Fund II, L.P.. By agre"]
FAIL words email room_invite (personal) with an offering named "Kestrel Bay Fund II, L.P.": exactly one period after L.P :: …"for Kestrel Bay Fund II, L.P.."
  (also: Change NDA, room before the NDA at both sizes; room_invite open; room_activity nda and interest)
FAIL ways phone the message PDF dialog: the dialog's title keeps each word on one line and stays on the screen :: ["split: Quarterly","split: letter.pdf"]
FAIL ways phone room open document: the dialog's title keeps each word on one line and stays on the screen :: ["split: Memorandum"]
HONEST 14: FAIL (parts run: 2) - words, ways
```

**Results on 91c73455**
```
server: # tests 676 # fail 0
HONEST 14: PASS (parts run: 6)
MESSAGES FLOW: PASS (parts run: 7)
DATAROOM FLOW: PASS (parts run: 8)
NDA ESIGN: PASS (parts run: 5)
ROOM SERVER FLOW: PASS (parts run: 6)
PHONE LAYOUT: PASS (parts run: 8)
EMAILS PARITY: PASS (parts run: 3)
EMAILS HONEST: PASS (parts run: 8)
SAME SCREENS: FAIL (parts run: 11) - console-desktop, console-phone, dialogs-desktop, dialogs-phone
OWNER WALK 14: DONE (17 steps)   (preview rebuilt from 91c73455, 390x844)
```
