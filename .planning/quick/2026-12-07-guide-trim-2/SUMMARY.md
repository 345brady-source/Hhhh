# Quick task: guide trim 2 (2026-12-07)

Branch wip/guide-trim-2 (worktree branch work/13-10-trim), wording commit e9231cf8. Not merged. The owner has not read the new text.

## Failures and limits (first)
- No check failed.
- Sponsor-only entries alone did not give enough room: the wording passes over the console entries reached 46,503 bytes, so investor entries were also trimmed. The investor guide therefore changed too (15,529 to 15,131 bytes, under its 20,000 cap).
- One structural fold to look at: the Overview entry's full list of the console menu (every page under Raise, Operate, Report and Settings) was replaced by "The menu has Overview and Notifications at the top, then four groups, Raise, Operate, Report and Settings; each page's place in them is given with the page." Every page's place is still in the guide sent to the help, as the "In the menu: ..." line built from each entry's menu field (those fields are unchanged). Saving: 191 bytes, measured: with the full list put back the sponsor guide is 46,483 bytes, over the 46,400 target (still under the 48,000 cap), so restoring it needs about 83 bytes cut elsewhere. (The old list also lacked Emails.)
- Not proven: no paid model call was made, so there is no measurement that answers are as good with the shorter wording. The fresh unseen help question set before launch (task #67) covers it.

## Result
| Guide | Before | After | Cap |
|---|---|---|---|
| Sponsor | 48,686 | 46,292 | 48,000 (target at most 46,400) |
| Investor | 15,529 | 15,131 | 20,000 |
Measured as help-guide.test.mjs does: Buffer.byteLength of GUIDE.sponsor and GUIDE.investor from build(). Room under the 48,000 sponsor cap: 1,708 bytes (was -686).

## Facts-kept proof (scratchpad guide-trim-2/facts.mjs; parses both versions with build.mjs's own parse(); before = 6dec6ba9)
```
entries: before 57, after 57, same keys in same order: true
titles, menus, anchors, audiences, kinds unchanged: true
skip list unchanged: true (15 lines)
quoted names (per entry and overall): before 526 distinct, after 526 distinct, sets equal: true, every entry's set equal: true
numbers before: 23 distinct; numbers after: 23 distinct; sets equal: true, every entry's set equal: true
adviser lines ("... not this help."): before 3, after 3, word for word: true
dev question set must patterns found in the guide before: 24; still found after: 24
bytes: sponsor 48686 -> 46292, investor 15529 -> 15131
PASS: no quoted name, number, key, title, menu, anchor, skip line or adviser line lost
```
The three adviser sentences restored after the 2026-11-27 trim (invite/accreditation, invite/status, invite/tax) are untouched. Every numbered step is kept as a numbered step.

## Checks
- `node server/help/build.mjs --verify`: in sync. `node .planning/tools/preview/make-help-data.mjs --verify`: current (guide 95db139bdde7).
- Server suite (`cd server && node --test`, node_modules symlinked then removed): 669 tests, pass 669, `# fail 0`.
- HELP PREVIEW (help-preview.js through heavy.sh): `HELP PREVIEW: PASS (parts run: 6)`, 0 FAIL.
- HELP CHAT (help-chat.js through heavy.sh): `HELP CHAT: PASS (parts run: 10)`, 239 PASS, 0 FAIL. No API key in the environment; no paid call.

## What was folded or shortened
- Overview: the menu list (above); the admin-only sentence now names all four admin-only parts once (Portal and brand, Integrations, Team, Offering intake panel) and that a team member asks an admin. Offering intake, Portal and brand, Integrations and Team keep "Admin only." and drop the repeated "a team member asks an admin".
- Envelope: "Signed PDF" and "Certificate" joined into the completed-envelope line instead of a separate sentence.
- Investors: the co-investor paragraphs joined (the integration-server paragraph now follows the by-hand steps); "Undo removes the record" to "removes it"; the no-co-investor sentence shortened. The 07-05 test pattern ("Account" ... "Add co-investor" ... "First name", "Last name" and "Email") still matches.
- Filings: "under an offering" kept on "Options" and "Form D", dropped where it repeated ("EDGAR access", "State filings" now "where the offering's investors live"); "the printout signed before a notary" to "the printout notarized".
- Account (investor): "not editable here:" dropped; the line still says to contact the firm's team to change those details.
- Elsewhere: filler cut and sentences shortened in every console entry and in most investor entries ("in the menu" after menu counts, "for example" to "such as", "choose" before a second button in one sentence, "the page it is about" to "its page", and similar). No sentence that tells the help not to judge qualification or which tax form applies was touched.
