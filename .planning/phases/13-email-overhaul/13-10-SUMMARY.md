---
phase: 13-email-overhaul
plan: 10
subsystem: email
tags: [email, honesty, gate, help-guide, live-run]
requires: [13-01, 13-02, 13-03, 13-04, 13-05, 13-06, 13-07, 13-08, 13-09, 13-11, 13-12]
key-files:
  created:
    - .planning/phases/13-email-overhaul/checks/emails-honest.js
    - .planning/phases/13-email-overhaul/live/send-each.mjs
    - .planning/phases/13-email-overhaul/live/RUNBOOK.md
  modified:
    - .planning/checks/gate-reference.sh (two lines and the header list)
    - server/help/guide.md, server/lib/help-guide.mjs
    - .planning/tools/preview/help-data.js (regenerated; outside the file list, see Deviations)
status: Tasks 1 and 2 built; Task 3 (the owner's live check) WAITING ON THE OWNER; live sending stays "To be confirmed"
plan_head_before: c1bcb59e552dc5eb3b78cd818d63df9be7873423
---

# Phase 13 Plan 10: every no-server email path honest, the email checks in the reference gate, the guide, the live run prepared

Tasks 1 and 2 are built. Task 3 waits on the owner. No real email was sent: the live script ran only as a dry run, on
this machine, against stand-ins. Live email stays "Live sending: To be confirmed". Nothing here is ready until the owner
has done Task 3 and checked the messages on his iPhone.

## Failures and open items first

1. **One must-have is not met for three paths. They leave no sent-log entry.** The must-have says every client path that
   would email "leaves a simulated or manual sent-log entry shown on the Emails page and on the investor's record". The
   following paths do not, as built by earlier plans:
   - C-16 tax notice. Copy and the Email link record nothing. 13-07's TAX NOTICE `log-noserver` part *requires* that Copy
     leaves no entry, and that the Email link is a plain mailto: link that runs no page code. The two plans' rules
     conflict.
   - C-18 Team invitation and Resend (diy.js). A team member is not an investor; the sent log is the investors'.
   - C-17 Forgot password (portal.js). No address is asked for, so no message to any investor exists.

   Each of these paths says the honest sentence: the Email link, or the simulated sentence. emails-honest.js asserts
   exactly what is built ("no sent-log entry") for these three, and each line names its reason. The plan says such a
   failure is fixed "through a debugger or quick task with a RED-first check". build-session.md forbids agents and edits
   outside the file list, so nothing was changed in those files. **Decision needed (orchestrator or owner):** either
   accept that these three paths leave no entry, or plan a fix that also changes 13-07's TAX NOTICE rule.
2. **The full gate13.sh was not run** (the orchestrator's instruction for this build). Only the steps Task 2's verify
   greps for were run, on their own: EMAILS HONEST, EMAILS PARITY and the server tests. HELP PREVIEW and HELP CHAT were
   also run, because this plan changed the guide. There is no `GATE_EXIT` line: the verify's `tail -n 1 gate.txt =
   GATE_EXIT=0` condition was not measured.
3. **The preview's one-time reset key was not changed.** `build.py <out> fresh-13` only replaces a key of the form
   `'fresh-N'`. The page holds `'b14-0f8741a'`, so the built page still says `b14-0f8741a`. Without a new key, a browser
   that opened b14 keeps its old data. The orchestrator chooses the key at publish. The build also rewrote the tracked
   `.planning/tools/preview/diy-portal.html`, adding 12 script and style lines from diy.html, emails-ui.js among them.
   That file is outside the plan's list, so I restored it and did not commit it. The built copy is in SCRATCH.
4. **No Postmark adapter exists.** server/mailers/ holds only index.mjs, ses.mjs and smtp.mjs. RUNBOOK.md says Postmark is
   the fallback, and that only its SMTP relay works with the current code (MAIL_PROVIDER=smtp). Its domain setup and
   delivery events would need a new adapter, which is a plan of its own.
5. **The sponsor guide is 47,992 of 48,000 bytes** (8 bytes left; 47,279 before). The next plan that adds guide text has
   to move lines to .planning/GUIDE-PASS.md.
6. **Three flaws in the check itself**, found and fixed while building. No product code was changed.
   - red-1: "Invitation to Anita Shah marked as sent." repeats the sponsor's own "Mark as sent". It is now exempt: only
     the words "marked as sent" are taken out before the rule is applied.
   - The first sent-list run: the tag "phone sent-list" put a space into the test email address, so no invitation could
     be made. Tags are now made safe before they go into an address.
   - The first managed run: the "In this demo no email is sent" hint is on the Invite investors panel, so the check now
     opens that panel. The hint was empty in both trees before, and is 1 line in both trees now.
7. **Not proven:** WebKit (not installed here; the phone runs are Chromium with the iPhone profile); delivery to any real
   inbox; SPF, DKIM and DMARC; the provider's real API; how the emails look on the owner's iPhone.

## Verify lines (verbatim)

Task 1 (tracer.txt):
```
PASS esign no script error in the browser
PASS esign no request outside the page's origin
EMAILS HONEST: PASS (parts run: 3)
```
`base-commit.txt` = c1bcb59e552dc5eb3b78cd818d63df9be7873423 (the merged tree this plan started from).

Task 2:
- red-2.txt, the mutation run on a scratch copy of the tree. The copy was never committed and is deleted. In it, the Team
  toast reads `Invitation sent to ${email}.` and the notice toast has its simulated sentence removed.
  ```
  FAIL accounts phone C-18: Team invitation says "Invitation to rosa.phone@kestrel.example (simulated in this demo)." :: Invitation sent to rosa.phone@kestrel.example.
  FAIL accounts phone C-18: Resend says the same :: Invitation sent to rosa.phone@kestrel.example.
  FAIL accounts phone C-18: both toasts are honest :: ["Invitation sent to rosa.phone@kestrel.example.","Invitation sent to rosa.phone@kestrel.example."]
  FAIL accounts desktop C-18: Team invitation says "Invitation to rosa.desktop@kestrel.example (simulated in this demo)." :: Invitation sent to rosa.desktop@kestrel.example.
  FAIL notices phone C-06 quarterly report: the toast is 'Notice posted to 14 investor portals. Email to 14 investors (simulated in this demo).' :: {"toast":"Notice posted to 14 investor portals. Email to 14 investors.","n":14,"sim":14}
  FAIL notices desktop offering news: the toast is 'Notice posted to 14 investor portals. Email to 14 investors (simulated in this demo).' :: {"toast":"Notice posted to 14 investor portals. Email to 14 investors.","n":14,"sim":14}
  EMAILS HONEST: FAIL (parts run: 2) - accounts, notices
  ```
  The run has 16 FAIL lines in all: 8 in accounts, and 8 in notices (4 notices at each of the two sizes).
- All 8 parts at 0989ce8b (honest.txt, 381 PASS lines): `EMAILS HONEST: PASS (parts run: 8)`. On the final tree
  (ce721212, GATE_FRESH=1, honest-final.txt): `EMAILS HONEST: PASS (parts run: 8)`, 381 PASS, 0 FAIL.
- `node server/help/build.mjs --verify`:
  `server/lib/help-guide.mjs is in sync with server/help/rules.md and server/help/guide.md`
- `grep -c 'They get an email to set a password' server/help/guide.md` → 0 (baseline 1).
- gate-reference.sh: `EMAILS PARITY (3)` and `EMAILS HONEST (8)` are each present: two `gate_run` lines after HELP
  PREVIEW, and the header list.
- dry.txt (`send-each.mjs --dry-run --workspace ws-harbor --to a@example.test,b@example.test,c@example.test`): 18 lines
  ending ` sent`; no `a@example.test`; no 43-character run. Its last lines:
  ```
  DRY RUN: the relay stand-in received 18 messages, each from the firm's own address
  DRY RUN: 6 of them carry the one-click stop headers (List-Unsubscribe and List-Unsubscribe-Post); 6 expected (invitation-new, notice-news)
  SEND EACH: 18 sent of 18
  ```
- The steps the full gate's verify greps for, each run on its own and not through gate13.sh:
  - `EMAILS HONEST: PASS (parts run: 8)`
  - `EMAILS PARITY: PASS (parts run: 3)`
  - server tests: `# tests 669 # pass 669 # fail 0`. That is base 669 + 0, because this plan adds no server test.
    **GATE_SERVER_TESTS = 669** on this tree, which is the merged tree at c1bcb59e plus this plan.
  - Also run, because the guide changed: `HELP PREVIEW: PASS (parts run: 6)`, `HELP CHAT: PASS (parts run: 10)`
- Preview: `python3 .planning/tools/preview/build.py SCRATCH/build/b13-email fresh-13` printed `page + 339 files; css 16,
  js 60 (+2 preview)`. files.txt has 339 lines, including `assets/js/emails.js` and `assets/js/emails-ui.js`. Folder:
  `/tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad/build/b13-email`. Its copies of the
  large libraries (assets/vendor, 22 MB) were deleted after the check, as the plan says. The orchestrator rebuilds it to
  publish. **Nothing was published.**

## What EMAILS HONEST (8) proves

Every part runs at 390x844 with touch and at 1280x800, in the sandboxed frame, with every connection refused. Each part
first proves that fetch is refused, and ends with zero requests, zero policy refusals and no script error.

- **invite**
  - C-01: the invitation opens as an email with a mailto: link to the investor. Its heading and lead claim no send, and
    its text names no vendor and matches nothing in BANNED. "Mark as sent" leaves one `manual` entry with the link taken
    out.
  - C-02: the co-investor sign-in email works the same way, with one `manual` entry.
  - C-03: adding the co-investor shows a toast that claims nothing.
- **notices**: C-06 quarterly, C-07 new documents, C-08 custom and offering news. Each toast is exactly `Notice posted to
  14 investor portals. Email to 14 investors (simulated in this demo).`, and each leaves 14 `simulated` entries.
- **calls**
  - C-09: the toast holds `Email to N investors (simulated in this demo).` and N `simulated` capital_call entries are
    left.
  - C-10: after one investor pays, the reminder leaves N−1 `simulated` entries, none of them to the investor who paid.
- **esign**: C-11 send, C-12 remind, C-15 next signer and completed, C-13 void. Each toast holds the simulated sentence,
  never "(simulated).", and is honest. The entries are requests 3, reminders 2, completed 2, voided 1.
- **tax** (C-16): the Email link opens the sponsor's own email to the investor, with the section 7.01 subject. The page
  keeps "No server is connected, so you send each notice from your own email". After Copy, the row claims no send, and
  no entry is left (see failure 1).
- **accounts**
  - C-17: forgot password shows `Password reset email (simulated in this demo). If you cannot sign in, contact …`.
  - C-18: Team invitation and Resend each show `Invitation to <email> (simulated in this demo).`, and the Team hint holds
    the simulated sentence.
  - Neither leaves an entry (see failure 1).
- **sent-list**: invitation, co-investor email, notice, capital call and e-sign request, all in one frame. The Emails
  page's Sent section lists every entry they made, with its subject and 13-09's status words ("Simulated in this demo",
  "Sent from your email app"). The Account record of the investor with the most entries lists all of theirs. Neither
  holds a personal link.
- **managed** (index.html, both sizes, compared with the base tree's served copy):
  - C-04: the Invitation dialog's text and the Invite panel's hint "In this demo no email is sent" are byte-identical to
    the base tree's.
  - C-05: the toast is exactly `Reminder prepared for <email>. No email is sent in this demo.` and is byte-identical to
    the base tree's.
  - emails.js is not loaded.

## Guide changes (server/help/guide.md; quoted names are the screens' own words)

- **console-notices**:
  - Without an integration server, the email is simulated in this demo, and investors' email choices are respected.
  - For "Custom message", tick "News about a new offering" to invite investors to a new offering; this needs your postal
    address.
- **console-team**, step 3: `Choose "Send invitation". It is emailed once sign-in accounts are connected (simulated in
  this demo).` This replaces the false "They get an email to set a password…".
- **console-integrations**:
  - With a server connected, the server emails invitations.
  - New item "Email sending": "From address", "Set up", add the records shown, "Check"; until "Ready", emails wait;
    "Live sending: To be confirmed" means real delivery is not yet confirmed.
- **console-emails**: the postal-address line now says "(to be confirmed with counsel)".
- **account** (investor): new item "Email", with the switches "New documents", "Quarterly reports" and "Invitations to new
  offerings". Where the last switch is not listed, the investor uses the link at the bottom of any such email. Notices
  investors must receive, such as capital calls and tax documents, are always emailed.
- No vendor name. Investor guide: 15,396 bytes. Sponsor guide: 47,992 bytes.

## The owner's walk list (for the orchestrator, on the published preview at phone width)

1. Settings, then Emails: open every row's Phone preview.
2. Investors, Invite: an invitation by the email app (Open in your email app, then Mark as sent).
3. Operate, then Notices: send a notice; the toast says "(simulated in this demo)".
4. Capital calls: issue a call, then send a reminder.
5. E-sign: send an envelope, and sign it as each investor until it is complete.
6. Tax documents: a delivered K-1's Notice, with its Email link.
7. portal.html sign-in: "Forgot your password?".
8. Settings, then Team: invite someone, then Resend.
9. As an investor, the Account page's "Email" choices.
10. Settings, then Integrations with no server: the "Email sending" line says "Sending from your own domain needs your
    integration server."

## Task 3: WAITING ON THE OWNER (not done; nothing was sent to a real address)

What the owner must do (RUNBOOK.md has it in full):

1. Create the AWS account. In one region, request SES **production access** for transactional email sent on behalf of
   investment sponsors.
2. Pick a test domain he controls. On the deployed integration server's console, Settings, then Integrations, "Email
   sending": enter the "From address", choose "Set up", add the DNS records shown, then choose "Check" until it says
   "Ready".
3. Put the server settings on the deployed server himself, never in a chat or a file:
   - `MAIL_PROVIDER=ses`, `SES_REGION`, `SES_ACCESS_KEY_ID`, `SES_SECRET_ACCESS_KEY`
   - `SMTP_HOST` (the region's SES SMTP endpoint), `SMTP_PORT=587`, `SMTP_USER`, `SMTP_PASS`
   - `SES_CONFIGURATION_SET`, `MAIL_EVENTS_TOPIC_ARN`, and `<PUBLIC_URL>/v1/mail/events` subscribed to that topic.
   - **Not** `MAIL_LIVE`.
4. Give the orchestrator three test inboxes (Gmail, Outlook.com, iCloud), the workspace id, the portal page's https
   address and the firm's postal address. Type the server's access token into the orchestrator's shell as
   `SEND_EACH_TOKEN`, never into a chat or a file.
5. Then the orchestrator runs `node .planning/phases/13-email-overhaul/live/send-each.mjs --server <url> --workspace <id>
   --to <gmail>,<outlook>,<icloud> --portal <portal url> --postal "<address>"`.
6. The owner opens each of the 18 messages on his iPhone.

What passes, all of it:
- 18 sent.
- Every message arrives in the inbox, not spam.
- Gmail's "Show original" (and the headers in Outlook.com and iCloud) shows SPF, DKIM and DMARC pass.
- In the owner's own words: his firm's name only, and the message reads well on his iPhone.
- The offering-news stop link works once, and a second offering-news message to that inbox prints `unsubscribed`.

Only then is `MAIL_LIVE=1` set on the server. Until then, Integrations says "Live sending: To be confirmed".
Outside-option costs, to be re-checked on the vendors' pages before paying:
- Amazon SES: about $1.20-1.92 a month at 12,000 messages.
- Postmark: about $15-19 a month (its adapter is not built).
- ZeptoMail: about $2.50-5 a month.
- The sponsor's own mailbox: $0, with no bounce reports.

## Deviations

1. [Rule 3] `.planning/tools/preview/help-data.js` was regenerated with make-help-data.mjs: HELP PREVIEW requires it to
   match the guide (the same step 13-09 took).
2. send-each.mjs has three arguments the plan's interface does not list:
   - `--portal`: the server refuses messages without the portal page's address.
   - `--postal`: the server's public firm answer (GET /v1/workspace/brand) carries no postal address, and the two
     possibly commercial kinds need one.
   - `--firm`: only for a server that holds no firm for the workspace.

   The dry run fills in stand-ins for all three.
3. The dry run checks more than the plan asks:
   - the relay stand-in received all 18 messages, each from the firm's own address. The stand-in server makes a sponsor
     account and a ready From address, so it takes the same path as a signed-up firm on the live server.
   - the 6 possibly commercial messages carry List-Unsubscribe and List-Unsubscribe-Post.

   The last line reads `SEND EACH: 18 sent of 18`, not "… of 18 sent", so that the verify's count of lines ending ` sent`
   stays 18.
4. The paths that leave no entry are asserted as built, and each one says why (failure 1). The check does not fail on
   them.
5. The managed part compares with the base tree in this order: P13_BASE, else P13_BASE_COMMIT, else
   SCRATCH/exec-13-10/base-commit.txt, else lib13's merge-base fallback. It also checks the C-05 sentence literally, so the
   check still means something when the base is this tree.
6. The commit trailer's Claude-Session line is this session's own URL. build-session.md shows another session's.

## Commits (wip/13-10)

- 79a341e8 test(13-10): emails-honest.js tracer: invite, notices, esign
- 0989ce8b test(13-10): emails-honest.js all 8 parts; EMAILS HONEST 8/8
- 2cf22393 docs(13-10): help guide matches the email screens; generated module and preview help data rebuilt
- 87fe1b25 chore(13-10): reference gate carries EMAILS PARITY (3) and EMAILS HONEST (8)
- ce721212 feat(13-10): live/send-each.mjs and live/RUNBOOK.md
- this SUMMARY

## Evidence (SCRATCH/exec-13-10)

base-commit.txt, red-1.txt, tracer.txt, t2-first.txt and t2-second.txt (the check's own flaws, above), red-2.txt,
honest.txt, honest-final.txt, dry.txt, emparity.txt, helpprev.txt, helpchat.txt. The screenshots folder was removed;
this plan takes no screenshots.
