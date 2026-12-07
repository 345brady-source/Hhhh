---
phase: 14-portal-messaging-and-data-room
plan: 13
status: built; owner check pending
base: 3211ebe3 (suite 623 tests)
branch: wip/14-13 (not merged into main)
---

# 14-13 Summary: the message and data-room notice emails

## Failures and deviations (first)

1. **The full suite failed once (628 of 629).** 13-11's test `commercial: ... nothing else does` (server/test/emails-kinds.test.mjs) lists every commercial kind by name, and room_invite is commercial under this plan. **Fix:** room_invite's two variants were added to that list, so the test's own checks (postal address, stop line, List-Unsubscribe headers, needs) now run on room_invite too. This changes another plan's test, though the count is unchanged. Rerun: 629 tests, 0 failing.
2. **Test 6 (prefs) passed at RED.** The `prefsAllow` line for `message_notice` went in with Task 1's commit (4f7ebe04), but the plan places it in Task 2. Tests 2 to 5 failed at RED as intended.
3. **The HTML goldens were generated, not hand-written.** All seven .txt goldens were written by hand from the plan's wording. Each .html golden was written from the render only after that variant's text had matched its hand-written .txt exactly. Hand-writing the layout HTML is not practical.
4. **room_activity has a button the plan does not name.** The plan gives a link but no button, so the link sits behind the button "Open the Data room". message_received uses "Open Messages", as the plan says.
5. **message_notice's preheader.** The plan's preheader ("A message is waiting in your investor portal.") is set explicitly. 13-01's `portalMessage` helper would have repeated the first paragraph instead, so `layout` is called directly.
6. **The Task 1 commit (4f7ebe04) holds the three Task 2 render functions and their samples, unused until 1db5db83.** Their KINDS entries, render branches and commercial rule were left out of Task 1 so that Task 2's RED was real.
7. **Greeting for 'Prospect One'.** 13-01's greeting rule gives "Dear Prospect," for the sample name. That is the existing helper's behaviour; it was not changed.

## Verify lines (verbatim)

Task 1 RED (red-1.txt):
```
not ok 1 - notice: the investor is told a message is waiting, with no part of the message
# tests 1
# pass 0
# fail 1
```
Task 1 verify (t1.txt, tail -n 8), exit 0:
```
# tests 4
# suites 0
# pass 4
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 162.258042
```
Task 2 RED (red-2.txt):
```
ok 1 - notice: the investor is told a message is waiting, with no part of the message
not ok 2 - goldens: message_received, room_invite and room_activity equal their hand-written goldens
not ok 3 - leak: no message text, subject, attachment name, amount or number reaches any output
not ok 4 - words: no banned word in any output or golden
not ok 5 - commercial: only the room invitation is commercial, with the address, the stop line and its headers
ok 6 - prefs: an investor who turned message emails off gets no message notice, and nothing else changes
# tests 6
# pass 2
# fail 4
```
Task 2 verify (t2.txt tail -n 6, all.txt tail -n 8), exit 0. Fourteen goldens present and non-empty, marker `// gate: tests 6`:
```
# pass 6
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 72.68612
# tests 629
# suites 0
# pass 629
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 51884.340637
```
Suite: base 623 → 629 (+6), 0 failing.

## Kinds as built (assets/js/emails.js; plans 14-08, 14-09 and 14-12 call these)

| kind | audience | variants | data read | commercial |
|---|---|---|---|---|
| message_notice | investor | portal | firm, investor.contact, link | false |
| message_received | sponsor | investor, prospect | firm, from.name, link | false |
| room_invite | investor | personal, open | firm, prospect.name, offering.name, link, expiresAt, unsubscribeUrl | true (needs ['postalAddress'] without one) |
| room_activity | sponsor | nda, interest | firm, prospect.name, offering.name, link | false |

Any other field (body, subject, attachments, cents, note, employer, email) is ignored. The leak test proves this with every secret shape put in extra fields.
`prefsAllow(inv, 'message_notice')` is false only when `inv.emailPrefs.messages === false`.
The helper names are 13-01's: `layout`, `greeting`, `expirySentence`, `supportSentence`, `oneLine`, `BANNED`, `PATTERNS`, `prefsAllow`. None differs from its plan.

## Tests added (+6): server/test/emails-inbox.test.mjs
notice, goldens, leak, words, commercial, prefs.

## Files
- assets/js/emails.js
- server/test/emails-inbox.test.mjs (new)
- server/test/emails-kinds.test.mjs (13-11's commercial list: +2 entries)
- server/test/fixtures/emails/{message_notice-portal, message_received-investor, message_received-prospect, room_invite-personal, room_invite-open, room_activity-nda, room_activity-interest}.{txt,html} (14 new)

## Commits (wip/14-13)
- 9714dbcd test(14-13): RED message_notice test and its hand-written text golden
- 4f7ebe04 feat(14-13): message_notice email kind (MS-06)
- 2f23ef54 test(14-13): RED goldens, leak, words, commercial and prefs tests with hand-written text goldens
- 1db5db83 feat(14-13): message_received, room_invite and room_activity email kinds (MS-06, MS-16, C-07)

Nothing is sent. Live sending stays "To be confirmed" until 13-10's owner checkpoint and this phase's owner check.
