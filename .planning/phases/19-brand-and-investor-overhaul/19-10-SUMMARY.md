---
phase: 19-brand-and-investor-overhaul
plan: 10
subsystem: emails (template and mailer)
status: built; Task 2 verify exits 1 on one phase 13 check that fails identically on the start commit; owner check pending
requirements: [BR-20, BR-25]
base commit: 413b4449c52d870876dd82d4c7ea7ce54a88b372 (origin/wip/19-integ, phase 19 wave 1 merged)
server tests: 686 at start, 692 after (+6, as declared), 0 fail
---

# 19-10 SUMMARY: the sponsor's header picture and accent in investor emails

Owner check pending. Nothing here is ready before the owner has looked at it.

## Failures and what was not run (first)

1. **Task 2's verify exits 1. The cause: EMAILS HONEST: FAIL (parts run: 8) - accounts.** The failing lines are about the
   Team page's hint ("C-18: the Team page's hint holds the simulated sentence and is honest :: Simulated in this demo: a live
   portal emails them a link ..."), not about any email. I ran the same check on a clean worktree of the start commit
   413b4449 (no 19-10 change in it): it fails the same way, `EMAILS HONEST: FAIL (parts run: 8) - accounts`, with the same two
   FAIL lines. So this failure was already there and 19-10 did not cause it. It is probably 15-11's Team hint wording
   (AUTOPILOT: "Team hint now carries '(simulated in this demo)' (15-11)"). The check was not loosened. The other 7 phase 13
   checks PASS.
2. **SLOPLINT19: NOT RUN.** The Hallmark sloplint is not installed here. This plan touches no CSS file. The orchestrator runs it.
3. **WebKit not run.** The phase 13 checks ran the phone in Chromium with the iPhone profile.

## Verify lines (verbatim)

RED ($O/red-1.txt, the start tree plus the tests and golden files):
```
not ok 1 - 1 header set: one cid:header picture row above the header, 600 wide, the picture’s alt; a preview draws only a data or blob src the caller put there
ok 2 - 2 header unset: every message’s HTML equals the start commit’s golden file, byte for byte
not ok 3 - 3 accent on: the header rule is the accent guarded to 3:1 on white (brand.js ensureContrast); off: as today
not ok 4 - 4 header and accent set: with the header row taken out and the rule colour put back, every investor email equals its golden file (logo, layout, words)
not ok 5 - 5 MIME: the logo and the header picture as inline parts with Content-IDs, the header typed as pictureBytes says; any other part refused
not ok 6 - 6 header id missing from tenant.pictures or unreadable: no header part and no header row; header unset: the logo part as today
# pass 1
# fail 5
```
(Test 2 passes on the start tree because it is the byte-identity guard: it compares today's output with the golden files.)

Task 1 verify (`VERIFY 1: exit 0`):
```
# pass 4
# fail 0
# cancelled 0
# skipped 0
# todo 0
```

Task 2 verify (`VERIFY 2: exit 1`, because of failure 1):
```
# tests 692 / # pass 692 / # fail 0   (base-count.txt "# pass 686"; 686 + 6)
EMAIL SENDING: PASS (parts run: 7)
EMAILS HONEST: FAIL (parts run: 8) - accounts      <- the same on the start commit 413b4449
EMAILS PAGE: PASS (parts run: 8)
EMAILS PARITY: PASS (parts run: 3)
INVITE MAIL: PASS (parts run: 9)
NOTICES MAIL: PASS (parts run: 9)
PORTAL MAIL: PASS (parts run: 9)
TAX NOTICE: PASS (parts run: 4)
MANAGED SAME 19: PASS (parts run: 4)
```
SOURCE.txt names the base commit. emails-header.test.mjs starts `// gate: tests 6`.

An extra end-to-end check, not part of the gates (scratch $O/e2e.mjs): a real server with the fake SMTP server, a firm
signed up, a JPEG picture uploaded through PUT /v1/workspace/files, the workspace saved with tenant.pictures and
tenant.email { header, accent: true }, then POST /v1/messages (a quarterly notice) with firm = firmFromTenant(tenant):
```
PASS MIME: the header part, image/jpeg, Content-ID <header>, inline
PASS MIME: the header bytes are the stored picture
PASS HTML: the header row
PASS HTML: the rule in the guarded accent #B19048
PASS not listed on the server: no header part and no header row
E2E 19-10: PASS
```

## What was built
- **Golden files** (server/test/fixtures/emails19/): the start commit's emails.js rendered every kind and variant of KINDS
  (78 files) plus the quarterly notice with a PNG logo and with a WebP logo. That is 80 HTML files, plus logos.json and
  SOURCE.txt. They were made by checks/emails19-golden.mjs (`// gate: none`).
- **emails.js**
  - firmFromTenant adds `header: { id, alt }` only when tenant.email.header names a picture that tenant.pictures lists.
  - It adds `accentRule` only when tenant.email.accent is true. The value is brand.js ensureContrast(accent, white, 3),
    copied exactly into emails.js because emails.js loads in Node without brand.js. Test 3 checks the copy against
    brand.js itself.
  - The template adds one row above the header for the picture: 600x200 attributes, the picture's alt, `cid:header`.
  - The header rule (the line under the logo) uses the accent. The button, the links and the note border keep the primary.
  - In a preview, the picture is drawn only from a `data:image/(jpeg|png)` or `blob:` src that the caller puts in
    firm.header.src. With any other src or none, no row is drawn, so a preview never requests a picture.
  - New export `withoutHeader(html)`.
  - The logo code is untouched. With neither setting, all 80 golden files are byte-identical.
- **mail.mjs**
  - `createMailer({ workspaces })` and `mailer.usePictures(workspaces)`.
  - For a message whose HTML has `src="cid:header"`, the mailer reads the stored tenant's email.header. It must be listed
    in tenant.pictures, and workspaces.pictureBytes must return JPEG or PNG. The bytes go in as the inline part `header`,
    with Content-Type exactly as pictureBytes returns it, `Content-ID: <header>`, and `inline; filename="header.jpg|png"`.
  - If the picture cannot be found or read, the header row is taken out, so the email equals today's.
  - The only part kept from the caller is cid `logo@firm`. A caller's `header` part or any other named part is dropped.
  - The logo's MIME lines are unchanged (test 6 checks them exactly).

## Deviations (for the orchestrator to accept or reject)
1. **Two files outside the plan's list, both needed for real server emails to carry the picture.** Without them only
   the unit tests would pass and sent emails would never show the picture.
   - server/index.mjs: one line, `invites.mailer.usePictures(workspaces)`. The mailer is created inside invitations,
     before the workspaces exist.
   - server/lib/invitations.mjs cleanFirm: it keeps `header { id: pic-<16 hex>, alt clipped to 300 }` and `accentRule`
     (#rrggbb) when they are given, and adds nothing otherwise. Before this change cleanFirm dropped every field it did
     not know, so POST /v1/messages never saw the header. The server never trusts the id: the mailer reads the picture
     from the stored tenant, and the render guards the rule colour again.
   - No existing test changed.
2. **Investor emails only.** The must_haves and UI-SPEC O30 say "every investor email". Sponsor, team and staff messages
   (sponsor notifications, reminders, e-sign declined, team invitation, security notices, filing order, message
   received, room activity) drop header and accentRule and keep today's look. Test 1 checks this against the golden files.
3. **Golden file names** are `<kind>.<variant>.html`, one per variant, not one per kind. This covers more than the plan
   asked for.
4. The commit trailer's Claude-Session line is this session's link, as this session's system settings require.

## Commits (branch wip/19-10)
- e000ef3 test(19-10): RED emails-header tests and the start commit's golden emails
- 1156461 feat(19-10): header picture row and accent rule in investor emails
- (this commit) feat(19-10): the mailer's inline header part; SUMMARY

## For the owner: rendered emails ($O = /tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad/exec-19-10)
These are preview renders, which show the picture in a browser. A test picture (1200x400, drawn by script) stands in for
the sponsor's photo. The accent is #D4B26A, guarded to #B19048.
- $O/owner/1-today-nothing-set.{notice,invitation}.html: as today
- $O/owner/2-header-picture.*.html: the picture row
- $O/owner/3-accent-on.*.html: the rule in the accent
- $O/owner/4-header-and-accent.*.html: both
- $O/owner/5-header-picture-not-in-pictures.*.html: as today (the id is not in the firm's pictures)
- Screenshots (iPhone 13 and 1280 wide) of the notice for cases 1 to 4: $O/owner/<case>.notice-phone.png and -desktop.png
- The MIME the real server sent: $O/e2e-with-header.eml and $O/e2e-not-listed.eml

Owner check pending (19-25, on his iPhone, in a real mail app: the cid picture is only shown by mail clients).
