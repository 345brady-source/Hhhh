---
phase: 13-email-overhaul
plan: 06
subsystem: email
tags: [email, notices, capital-calls, dispatch, self-serve]
requires: [13-04, 13-09, 13-11, 13-12]
key-files:
  created: [.planning/phases/13-email-overhaul/checks/notices-mail.js]
  modified: [assets/js/console.js, assets/js/data.js, assets/js/operations.js]
status: built; owner check pending (13-10)
plan_head_before: cd3974b41d5c093250513ceeab4c6384574ec2c7
---

# Phase 13 Plan 06: notices and capital calls by email — Summary

The self-serve Notices page and the self-serve capital calls now go through emails.js `render` and `dispatch`. With an integration server connected, every recipient is emailed by the server through one POST /v1/messages. Without a server, every email is logged as simulated and the toast says so. The managed edition is byte-identical to the base tree (part managed-same). Nothing here is done until the owner has checked it. The owner's iPhone check is pending (13-10). No email was sent to a real address.

## Failures first

1. First full GREEN run: `NOTICES MAIL: FAIL (parts run: 9) - choices, managed-same`.
   - managed-same: the managed Notices markup had one extra line break plus indentation where the self-serve tick is inserted, so it was not byte-identical. Fixed by putting the self-serve tick's template expression on the label's own line, so managed renders exactly the base text.
   - choices: a check flaw. On the second send, waitToast matched the first send's toast, so the check read the log and the relay before the second send finished. `send()` now clears the recorded toasts before pressing Send. The code was not changed for this.
   - Rerun: `NOTICES MAIL: PASS (parts run: 9)`.
2. The Kestrel Bay sample has no fund that can call capital: `callable()` is 0, because every holder is fully paid in. The call parts therefore set a fixture, `callableFund`: each holder of the first closed-end fund gets a commitment of twice what they paid in. This is test data only and changes no product code.
3. Not run (the orchestrator's instructions): the full gate13.sh / gate-reference.sh. Only the steps Task 3's verify greps for were run (below), plus every other phase-13 check.
4. Not proven: no message has been read in a real mail client or on a real phone. Phone fit was checked in Chromium with the iPhone profile at 390x844 only.

## RED evidence (as produced, SCRATCH/exec-13-06)

- red-1.txt: `NOTICES MAIL: FAIL (parts run: 1) - send-server`. Its first failure: `FAIL send-server the preview is emails.js's render of the first recipient's notice (the same words) :: {"ok":false,"why":"no .nt-mail in the preview"}`.
- red-2.txt: `NOTICES MAIL: FAIL (parts run: 9) - send-server, simulated-phone, screen-refused, choices, offering-news, call-server, call-simulated, given-name`. managed-same passed on the base tree, as it should.
- red-2b.txt (call parts after the fixture): `NOTICES MAIL: FAIL (parts run: 2) - call-server, call-simulated`. The toast was still `Call 6 issued: $1,275,000.00 due Dec 21, 2026. Investors see the notice and wire instructions in their portals.` and no email was sent.

## Verify lines (verbatim)

- Task 1 (tracer.txt): `NOTICES MAIL: PASS (parts run: 1)`
- Task 2 (notices.txt): `NOTICES MAIL: PASS (parts run: 9)` (74 PASS lines, 0 FAIL)
- Task 3. These are the steps its verify greps, run on their own and not through gate13.sh:
  - `git diff --quiet BASE HEAD -- assets/js/onboarding.js index.html diy.html portal.html server`: no difference.
  - server tests: `# tests 659 # pass 659 # fail 0`. That is base + 0; no server file changed.
  - `STATUS MATH: PASS (cases run: 13)`
  - `DIST FLOW: PASS (parts run: 7)`
  - `NOTICES MAIL: PASS (parts run: 9)`
- The other phase-13 checks on this tree (P13_BASE = the base commit's tree):
  - `EMAILS PARITY: PASS (parts run: 3)`
  - `EMAIL SENDING: PASS (parts run: 7)`
  - `EMAILS PAGE: PASS (parts run: 8)`
  - `INVITE MAIL: PASS (parts run: 9)`
  - `PORTAL MAIL: PASS (parts run: 9)`
  - `TAX NOTICE: PASS (parts run: 4)`

## What was built

**console.js (self-serve only, `E.diy && NS.emails`)**
- **Preview:** it is `render('notice', …, { preview: true })` of the first recipient's notice, drawn in the page (`.nt-mail`, links inert).
- **Tick:** "News about a new offering", shown for the custom template only. Ticking it makes the notice the offeringNews variant.
- **Refusals:** the refusal is shown beside the message (`#nt-refusal`) and Send does nothing. The refusals are:
  - screen()'s sentence for the typed or merged subject or text;
  - "Add your firm's postal address under Settings, then Portal and brand, before sending news about a new offering. (To be confirmed with counsel.)" for offering news without a postal address.
- **Send:** posts the notice to the portals as before. Then it calls `dispatch` once (connected when `NS.integrations.serverUrl(ws)` is set) and toasts `Notice posted to N investor portal(s). ` + `summary(...)`.
- **Preferences:** when Notices opens with a server connected, the page reads GET /v1/messages/preferences and applies it (`applyPrefs`).
- **Capital calls:** after a call is issued or a reminder is sent, the toast adds the mail sentence.

**operations.js**
- `mailCall(ws, call, 'call' | 'reminder')` emails the stored call notice: kind capital_call or capital_call_reminder, with the notice's own amounts and due date. Only the recipients of the notice are emailed, so a reminder goes only to the investors who have not paid. It is exported on NS.ops.

**data.js**
- In the self-serve edition, `{first_name}` is `NS.emails.givenName(inv.contact)`, so "Shah, Anita" gives Anita. Otherwise the expression is exactly as before.

## Phone

- simulated-phone at 390x844 with touch:
  - the page and the preview fit: scrollWidth 390 = viewport;
  - a way out is on screen at the top, middle and end;
  - the toast is exactly `Notice posted to 14 investor portals. Email to 14 investors (simulated in this demo).`
  - no request was made.

## Deviations

1. RED for all nine parts was written and committed before any code (red-1, then red-2), and the code for Tasks 1 and 2 was then written in one pass. The plan had a separate GREEN commit for Task 1 before Task 2's RED. The Task 1 verify passed on the first code commit (64f785ed).
2. In the offering-news part, the List-Unsubscribe headers are read from the stand-in SMTP relay (server/test/smtp-fake.mjs). The server used for that part sends from MAIL_FROM (a single-sponsor server), because the outbox does not keep headers.
3. The toast in the server parts reads "No email was sent. N are in the server’s outbox: no sending service is set up yet." on a server without SMTP, which is the case in send-server and call-server. "Emailed to N investors." appears when the relay is set (offering-news). The checks accept either, as the plan's summary sentence defines.
4. emails.js's own POSTAL sentence ("…brand settings first…") is not shown. The console checks the postal address before calling dispatch and shows the plan's sentence.

## Commits

- de4e747d test(13-06): RED notices-mail.js (9 parts)
- 103d4cae test(13-06): RED all 9 parts; callable-fund fixture
- 64f785ed feat(13-06): self-serve notices and capital calls through dispatch
- 12d147be fix(13-06): managed markup byte-identical; check waits for each send's own toast

Offering news as possibly commercial: **To be confirmed with counsel.** Owner check pending.
