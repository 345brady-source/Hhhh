---
phase: 14-portal-messaging-and-data-room
plan: 10
requirements: [MS-08, MS-16]
base: 00c765f8
branch: wip/14-10
status: built; Tasks 1 and 2 verify pass; Task 3 verify not met as written (no full gate run, see Failures)
---

# 14-10 summary: the message record, the data room record, and the guide

Nothing here is ready until the owner has checked it.

## Failures and open points first

1. **Task 3's verify does not pass as written.** It needs `gate.txt` from the full `gate14.sh` (last line `GATE_EXIT=0`).
   I did not run the full gate: the orchestrator's standing instructions (`.planning/tools/build-session.md`) say not to run
   a full phase gate or the reference gate, and to run only the steps the verify greps for. I ran those steps:
   - `RECORD EXPORT: PASS (parts run: 5)` (Task 2 run, below)
   - server tests on this tree: `# tests 676`, `# pass 676`, `# fail 0`; on the base tree (00c765f8, git archive):
     `# tests 676`, `# pass 676`. No file under server/test changed, so 676 = base 676 + 0 declared.
   - `node server/help/build.mjs --verify`: `server/lib/help-guide.mjs is in sync with server/help/rules.md and server/help/guide.md`
   - `node .planning/tools/preview/make-help-data.mjs --verify`: `help-data.js: current (guide c9e3e05abc69)`
   - guide caps: sponsor 46,767 (cap 48,000), investor 15,618 (cap 20,000); all four PAGES entries exist.
2. **The plan's RED for Task 3 could not happen.** The plan expected the help-guide tests to fail for four routes with no
   entry. Those entries were already written by the orchestrator at the 14-04 and 14-06 merges (53a36413, dee9a266:
   "14-10's own entries, early"). Measured on the base: help-guide tests `# pass 9`, `# fail 0`. What 14-10 still owed
   (AUTOPILOT, Dec 7 ~18:50) was naming the two download buttons. `red-3.txt` therefore holds the passing test summary
   plus a two-line name check that failed on the base:
   ```
   # pass 9
   # fail 0
   FAIL the sponsor guide names "Download the message record"
   FAIL the sponsor guide names "Download the data room record"
   ```
   Both now pass (the help-guide tests are still 9/9).
3. **Entry budgets depend on how they are measured.** The plan says "measured on the source entry, heading line to the last
   line, with its blank line". Measured that way, all four entries are over budget. They were already over before this plan
   (base: 432, 476, 323, 331). The orchestrator wrote them to the text-only measure (it recorded 295/205/324/246 bytes).
   I kept to that measure. `guide-after.txt`:
   ```
   console-messages budget 300: text 293, source entry (heading to blank line) 435
   console-dataroom budget 340: text 332, source entry (heading to blank line) 486
   messages budget 280: text 205, source entry (heading to blank line) 323
   room budget 300: text 236, source entry (heading to blank line) 331
   sponsor 46767 (cap 48000), investor 15618 (cap 20000)
   ```
   `guide-before.txt`: `sponsor 46754 free 1246`, `investor 15618 free 4382`. The room check passed: 1,246 ≥ 661.
4. **Not checked: server mode.** The plan's five parts all run in the preview frame. In server mode the code takes bytes
   from the merged workspace record:
   - message files come through the page's own `fileBytes`, which fetches an investor's file from `/v1/inbox/attachments`
     and checks its SHA-256;
   - room documents come through `NS.ops.files`, which on a served page is the server's file store.
   No check here runs this against a live server.
5. **The owner should look at "Chain verified (1 messages)."** With one message or one event, the line reads "(1 messages)"
   or "(1 events)". The wording is the plan's exact line and matches the README the model (14-01, 14-02) writes, so I left
   it unchanged.

## Verify lines (verbatim)

Task 1:
```
PASS messages no script error in the browser
PASS messages no request outside the page's origin
RECORD EXPORT: PASS (parts run: 1)
```
Task 2 (no part kept from an earlier run: 0 KEPT lines, 58 PASS lines):
```
PASS phone no script error in the browser
PASS phone no request outside the page's origin
RECORD EXPORT: PASS (parts run: 5)
```

## RED output (as produced)

red-1.txt (Task 1, before the button):
```
PASS messages the frame refuses fetch() (connect-src none is in force)
FAIL messages the Messages page has 'Download the message record' :: no "Download the message record" button
FAIL messages one zip downloads through the page
RECORD EXPORT: FAIL (parts run: 1) - messages
```
red-2.txt (Task 2 parts, after the message button, before the room button). Scope and tamper already passed here, because
Task 1's button covers them:
```
FAIL room the room has 'Download the data room record' :: no "Download the data room record" button
FAIL room one zip downloads through the page
FAIL phone phone: the data room record downloads through the page :: no "Download the data room record" button
RECORD EXPORT: FAIL (parts run: 4) - room, phone
```

## What was built

- `assets/js/inbox-ui.js`:
  - "Download the message record" in the console Messages page's head actions. It opens a dialog: "All messages", "One
    investor" or "One offering", each with its select, then "Cancel" or "Download".
  - The download runs `NS.inbox.exportRecord(ws, scope, getBytes)`, where getBytes finds each file by attachment id.
  - The zip goes out through `NS.ui.download` with mime application/zip.
  - Under the head, one line: "Chain verified (n messages)." or "Chain broken at entry seq."
  - `NS.app.save(true)` keeps the change-log entry "Message record exported".
- `assets/js/dataroom-ui.js`:
  - "Download the data room record" in a room's head runs `NS.dataroom.roomRecord(ws, roomId, getBytes)`, with bytes from
    `NS.ops.files`, then `NS.ui.download`.
  - Under the head: "Chain verified (n events)." or "Chain broken at entry seq."
  - The line is cleared when another room or the list is opened.
- `checks/record-export.js` (gate: browser), with five parts: messages, scope, tamper, room and phone. Each zip comes from
  the page's own download path, is opened with python3 -I's zipfile, and its CSVs are read with Python's csv module.
- `server/help/guide.md`: console-messages names "Download the message record", and console-dataroom names "Download the
  data room record". Existing wording was tightened to stay within budget. Help module and preview help data rebuilt.

## Deviations

- The button shows only to roles that may write, like "New message" and "New broadcast" beside it. Exporting writes a
  change-log entry.
- Menu lists:
  - The console entry no longer lists each group's pages since the guide trim. Each page's place is in its own entry's
    menu field: "Raise, then Data room" and "Operate, then Messages".
  - The investor overview entry already listed Messages.
  - Nothing to change.
- The 'investor' and 'room' guide entries were left as the orchestrator wrote them. They already say what the plan
  requires.
- I wrote the base commit 00c765f8 to SCRATCH/exec-14-04, exec-14-07 and exec-14-10/base-commit.txt, as the orchestrator
  asked.

## Screenshots (preview frame, Kestrel Bay sample; not committed)

/tmp/claude-0/s/673643628000/scratchpad/14-10-shots/:
- messages-desktop.png, messages-phone.png
- messages-dialog-desktop.png, messages-dialog-phone.png
- messages-after-desktop.png, messages-after-phone.png (the chain line and the download toast)
- room-after-desktop.png, room-after-phone.png

## Commits

- ff3298d7 test(14-10): RECORD EXPORT check (messages, scope, tamper, room, phone); RED on messages
- 208caa77 feat(14-10): 'Download the message record' on the console's Messages page (MS-08)
- e9fc8eee feat(14-10): 'Download the data room record' on a room, with its chain line (MS-08)
- d92953d4 docs(14-10): the guide names the two downloads within budget; help module and preview data rebuilt (MS-16)
- (this summary)

## After merging main e9e51530 (orchestrator's request)

- Merge commit a5a3454d. guide.md merged cleanly. help-guide.mjs and help-data.js conflicted (both generated) and were rebuilt from the merged guide; both --verify pass. Sponsor guide is 47,127 bytes (cap 48,000) and investor 15,738 (cap 20,000). Both download names are still in the sponsor guide.
- inbox-ui.js merged cleanly with fix ef6ec901's background flag. This plan adds no poll, only the two buttons the person presses.
- On the merged tree:
  - record-export: 0 KEPT parts, last line `RECORD EXPORT: PASS (parts run: 5)`
  - server tests: `# tests 676`, `# pass 676`, `# fail 0`; main e9e51530 alone: `# tests 676`, `# pass 676`. So 676 = base 676 + 0.
