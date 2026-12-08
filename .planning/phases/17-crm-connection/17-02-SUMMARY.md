---
phase: 17-crm-connection
plan: 02
subsystem: CRM sync core (mapping, reconcile run by hand)
status: built; not checked by the owner (nothing of phase 17 is ready before his checks in 17-07)
tags: [crm, hubspot, sync, allow-list, contacts, deals]
requires: [17-01]
provides:
  - "assets/js/crm-map.js: FIELDS, STAGES, LABELS, refOf, stageOf, records (UMD, pure)"
  - "server/crm/hubspot.mjs: findContact, createContact, updateContact, upsertDeal, associate"
  - "server/lib/invitations.mjs: forCrm(workspace)"
  - "server/lib/crm.mjs: run(workspace) → { sent, failed, skipped }; collection crmlinks"
  - "checks/crm-map.js (CRM MAP: PASS (cases run: 5))"
affects: [17-03, 17-04, 17-05, 17-07]
key-files:
  created:
    - assets/js/crm-map.js
    - .planning/phases/17-crm-connection/checks/crm-map.js
    - server/test/crm-sync.test.mjs
    - server/test/crm-fields.test.mjs
  modified:
    - server/crm/hubspot.mjs
    - server/lib/crm.mjs
    - server/lib/invitations.mjs
    - server/lib/store.mjs
    - server/index.mjs
metrics:
  completed: 2026-12-08
  tasks: 3
  server_tests: "738 = base 729 + 9, fail 0"
---

# 17-02 Summary: the sync, run by hand

Built directly (no GSD executor) on branch `wip/17-02`, from `origin/wip/17-01` (39918714). Everything is proven against
the local stand-in only; no real HubSpot account or key was used. Nothing here is called ready: the owner's checks are in
17-07.

## Failures and things that went wrong (first)

1. **The first base measurement failed 41 of 729.** `server/node_modules` was missing (my first existence check was
   wrong, so I did not see it was missing). The 41 failures were the reading and help tests that need `@anthropic-ai/sdk`.
   I ran `npm ci` from the lockfile (no new package; gitignored). Re-measured on the start tree: `# pass 729`, `# fail 0`
   (O/base-tests.txt = 729).
2. **The plan's `allowlist` test cannot seed the full taxpayer numbers.** The server refuses to store a workspace holding
   one (lib/workspace.mjs, 400 code 'tin'), so a test that saves them through PUT /v1/workspace cannot run as written.
   crm-fields.test.mjs's copy of planted() leaves out tin, ssn, ein, ftin, usTin, w8UsTin, ownerTin, e8UsTin and
   e8Owner1Tin and keeps all other planted values (21 per investor, tinLast4 included). Because the server never stores a
   full taxpayer number, the sync cannot send one. checks/crm-map.js `allow` does test every planted value, the full
   numbers included, against records() (60 values, none found).
3. No other test failed after the RED runs. Everything passed on the first GREEN run.

## Verify lines (verbatim)

Task 1 (RED: `CRM MAP: FAIL (cases run: 5) - allow, stages, coinvestors, ref, amounts`, each case "Cannot find module
.../assets/js/crm-map.js"):
```
PASS amounts a phone is sent trimmed
CRM MAP: PASS (cases run: 5)
```
Task 2 (RED: all nine `not ok … - <name>` with `server.crm.run is not a function`; the sign-up, connect, settings and
workspace save of each test passed first):
```
# tests 27
# suites 0
# pass 27
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 8618.980683
```
Task 3:
```
# tests 738
# pass 738
# fail 0
GATE ok   CRM ADAPTER
GATE ok   CRM MAP
GATE_EXIT=0 (phase 17 checks only)
```
Also re-run because the adapter changed: `CRM ADAPTER: PASS (cases run: 3)`.

## Commits

| Commit | What |
|---|---|
| afed8ed1 | RED crm-map check (5 cases) |
| a45551ef | assets/js/crm-map.js, CRM MAP PASS (5) |
| 3df7e198 | RED crm-sync (6) and crm-fields (3) |
| 69d471a9 | the adapter's five write calls, forCrm, crm.run with crmlinks, store line, index.mjs wiring |

## Planner decisions applied

PD-9 (co-investor with an email is a contact on the main deal; a joint holder without an email is not sent), PD-10 (one
contact per address across the workspace, key of the first record, every deal associated), PD-11 (keys
'c:<id>', 'c:<id>:co', 'd:<id>:<offering>'; portal_ref is 24 hex of sha256), PD-12 (amount order: commitment, positions'
amount, the latest request, the console invitation; left out when none is above 0), PD-13 (`server.messages` exposed; the
optout test turns emails off through the portal's own POST /unsubscribe/<token>), PD-14 (run() is called by the tests
only; it sends nothing unless a key is stored and settings.on is true).

## Deviations and what the plan did not foresee

1. **server/lib/store.mjs**: one line, `data.crmlinks = data.crmlinks || {}`, the same way 17-01 added `data.crm`.
2. **records() has a fifth argument, `refFor(investorId, offeringId)`.** The plan's signature `records(ws, invitations,
   settings, offeringOff)` cannot make portal_ref because it has neither the workspace id nor a hash function. The server
   passes `(i, o) => refOf(workspace, i, o, sha256hex)`. 17-04 (export) needs to pass the same argument.
3. **The opt-out on a matched contact.** The plan says a found contact gets only its empty fields. Research 3.4 says the
   offering-email choice is "portal, always". When the portal says 'true' and a found contact does not, the run writes
   `portal_offering_emails_off: 'true'` as well. This is one condition, and it only ever writes 'true'. The owner can
   have it removed.
4. **409 when the second read still misses the contact**: the run links the existing id and fills nothing, because it
   cannot see which fields are empty and will not overwrite the CRM's values.
5. **A deal for an offering that is not in ws.offerings is not made**, because there is no name to give it. The plan did
   not cover this case.
6. **`skipped` is a number** (records with nothing to send) in a normal run, and the string 'off' when syncing is off
   (the plan's `{ skipped: 'off' }`).
7. **Merely linking a found contact counts as `sent`** in the run's counts, even when nothing needed filling.
8. **The S scratchpad path** in the verifies does not exist here. Every verify ran with S =
   `/tmp/claude-0/s/010146811924/scratchpad` (O = S/exec-17-02) and P6_OUT = O/checks-out.
9. In the allowlist test, the 24-hex portal references (the `portal_ref` values and the upsert ids) are replaced before
   the planted-value scan (they are hex made from ids, not data; the plan's rule "no whole-text scan over random ids").
   checks/crm-map.js does the same for portal_ref.

## Not done here (by the plan)

No triggers (workspace save, invitation change, hourly, "Sync now"), no retries, stop on 401/403, sync log, removal
handling ("Removed in your CRM") or purge line: these are 17-03. No export (17-04), panel (17-05) or lead picker (17-06).
Every HubSpot path and shape is still [ASSUMED] until the owner's live run (17-07).
