---
phase: 17-crm-connection
plan: 06
subsystem: invite a lead from the firm's CRM (lead search, GET /v1/crm/leads, crmContactId, the invite dialog's list)
status: built; not checked by the owner (nothing of phase 17 is ready before his checks in 17-07)
requires: [17-03]
key-files:
  created:
    - server/test/crm-leads.test.mjs
    - .planning/phases/17-crm-connection/checks/crm-leads.js
    - .planning/phases/17-crm-connection/shots-17-06/ (6 screenshots)
  modified:
    - server/crm/hubspot.mjs
    - server/lib/crm.mjs
    - server/lib/invitations.mjs
    - assets/js/invitations.js
metrics:
  completed: 2026-12-08
  tasks: 2
  server_tests: "751 = base 748 + 3, fail 0"
---

# 17-06 Summary: a CRM lead invited from the dialog

Built directly (no GSD executor) on branch `wip/17-06`, from `origin/wip/17-03` at bb8e6116. Everything is proven
against the local CRM stand-in only; no real CRM account or key was used, and no paid API was called. Nothing here is
called ready: the owner's checks are in 17-07.

## Failures and things that went wrong (first)

1. **Found, not this plan's, not fixed: Staff cannot save a new invited investor on the served console.** The console's
   `create()` (assets/js/invitations.js) always gives a new investor `payment: { method: 'check', bank: null }`, and the
   server's workspace rule (server/lib/workspace.mjs, `investors.each.payment: 'pay'`, the comment "a new investor's
   account is part of 'Workspace saved' (still needs pay)") makes that field need 'pay', which Staff lacks. Proven on
   the server alone: Staff's PUT /v1/workspace adding a new investor with that payment field → 403 "Only an Admin or the
   Owner can change bank accounts or release payments."; the same investor without it → 200. In the browser Staff's
   invite shows that sentence as a toast, then "Invitation for Milo Prospect saved in the integration server outbox".
   Consequence for CRM-12: Staff's invitation reaches the server with the lead's id, but the stored workspace has no
   investor, so the sync makes no deal for it. The Owner and Admin are not affected. Fixing it needs a change to one of
   those two lines (neither is in this plan); owner's or orchestrator's choice. checks/crm-leads.js `roles` keeps the
   plan's assertions (Staff sees the button and sends; the invitation holds the lead's id) and prints a NOTE line with
   the save's outcome on every run: `NOTE roles: Staff's console save of the new investor did not reach the server`.
2. **The vendor word list flags the console's own "Resend" button.** After sending, the investor list shows its
   existing `inv8-resend` button "Resend"; emails.js BANNED holds `/\bresend\b/i` (an email provider's name) and
   lib17.vendorHits uses it. Not drawn by this plan. The white-label part takes those buttons out of #view's text,
   checks they read exactly "Resend", and scans everything else (dialog, #view, toasts) with vendorHits and WORD_RE.
3. **Test mistakes of mine, fixed:** the paging case first used 61 leads with one linked inside CRM page 1 (49 shown:
   the filter is per page, "at most 50"); it now pages over 60 unlinked leads found by `q=page` (changed after the RED
   commit; RED's `list` had already failed at its first assertion, the 404). The check's firm had no postal address
   (13-05's rule refuses inviting to an offering without one); an example address was added to its set-up. The check
   ran the sync before the console's save arrived; it now waits for it.
4. PHASE15 HONEST is not part of this plan's verify, so it was not run here.

## Verify lines (verbatim)

Base on the start tree (bb8e6116): `# pass 748`, `# fail 0` (O/base-tests.txt = 748). `server/node_modules` was
missing; `npm ci` from the lockfile.

Task 1 RED: `not ok 1 - list` (404 Not found), `not ok 2 - invite` (crmContactId not stored), `not ok 3 - lag` (404).
Task 1 verify:
```
# tests 46
# suites 0
# pass 46
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 9403.258958
```
Task 2 RED: `CRM LEADS: FAIL (parts run: 6) - pick-desktop, phone, roles, markup, white-label` (noserver passed: nothing
shows without a served session). Task 2 verify (exit 0):
```
# pass 751
# fail 0
INVITE MAIL: PASS (parts run: 9)
ROLES FLOW: PASS (parts run: 7)
CRM LEADS: PASS (parts run: 6)
GATE ok   CRM ADAPTER
GATE ok   CRM LEADS
GATE ok   CRM MAP
GATE_EXIT=0 (phase 17 checks only)
```

## Commits

| Commit | What |
|---|---|
| 251a3d83 | RED crm-leads.test.mjs list, invite, lag (marker 3) |
| 7400eb4b | GREEN Task 1: leads(), GET /v1/crm/leads, crmContactId stored and linked first |
| 2de05b24 | RED checks/crm-leads.js (6 parts) |
| cfa689b8 | GREEN Task 2: 'Choose from your CRM' in the invite dialog |
| (this)   | summary and shots-17-06 |

## Planner decisions applied

PD-24 (button only with SERVED(), 'personal', and GET /v1/crm connected with status 'ok', read once per opening of the
dialog; token console and preview: no button, no request), PD-25 (first name, last name split at the last space, email;
nothing else kept but the id), PD-26 (crmContactId on the draft, the console invitation, the POST body top level; stored
on the server record outside the sealed snapshot, digits 1-20 only; forCrm returns it; run() links it before the email
match, PATCHes the contact's fields as a linked contact, a 404 falls back to the email match; "Clear" removes it),
PD-27 (50 per page with `after`; linked contacts left out; 409 'Connect your CRM first.', 409 with the stored sentence,
502 with the adapter's fixed sentence).

## Deviations and what the plan did not foresee

1. Start commit bb8e6116, not 2f554ca9: origin/wip/17-03 had moved by the crm-map.js accreditation fix (two commits, no
   server file). Base count unchanged (748).
2. The ASSUMED row `contactSearch` already existed (17-01); it was annotated with the body leads() sends, not added.
3. The stand-in has no createdAt helper for leads; the lag test makes leads through the stand-in's own create call.
4. The list's styles are inline in invitations.js (diy.css is not in the plan's files); the page's policy allows them.
5. The button and list sit just above the single invite form (inside the dialog, outside the `<form>`), so Enter in
   the search field never submits the invitation.
6. The list's after-token is accepted as 1-100 letters, digits, '_' or '-'; anything else is ignored.
7. Browser-check set-up: the vendor files (public npm packages, per .planning/tools/build-session.md) put under the old
   scratch folder the checks hard-code; heavy.sh copied there and to S/exec-011; S/../exec-15-08/base-commit.txt set to
   bb8e6116 for ROLES FLOW managed-same. No reader-data was fetched.
8. S here = /tmp/claude-0/s/353559835475/scratchpad (O = S/exec-17-06).

## Screenshots (shots-17-06/)

pick-desktop-filled.png, white-label-list.png, markup-list.png (desktop 1280x800); phone-list.png, phone-filled.png
(390x844); roles-readonly.png. Fixture data only.
