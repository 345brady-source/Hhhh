---
phase: 17-crm-connection
plan: 03
subsystem: CRM sync on its own (triggers, backoff, stop, sync log, removals, forget, purge, Owner notice)
status: built; not checked by the owner (nothing of phase 17 is ready before his checks in 17-07)
tags: [crm, hubspot, sync, backoff, sync-log, purge, security-notice]
requires: [17-02]
provides:
  - "server/lib/crm.mjs: touch, hourly, backoff, stop on 401/403, crmlog, POST /v1/crm/sync, POST /v1/crm/forget, GET /v1/crm/log, the cancelled move, the connect notice"
  - "server/lib/workspace.mjs onSaved; server/lib/invitations.mjs onChange; server/index.mjs touchCrm"
  - "server/lib/closing.mjs: 'crm' in the by-id purge list (C-06)"
  - "assets/js/emails.js: security_notice variant crmConnected (team only)"
affects: [17-04, 17-05, 17-07]
key-files:
  created:
    - server/test/fixtures/emails/security_notice-crmConnected.txt
    - server/test/fixtures/emails/security_notice-crmConnected.html
  modified:
    - server/lib/crm.mjs
    - server/lib/workspace.mjs
    - server/lib/invitations.mjs
    - server/lib/closing.mjs
    - server/lib/store.mjs
    - server/index.mjs
    - server/crm/hubspot.mjs
    - server/test/crm-sync.test.mjs
    - server/test/crm-connect.test.mjs
    - server/test/hubspot-fake.mjs
    - server/test/emails-security.test.mjs
    - assets/js/emails.js
    - .planning/phases/15-security/checks/phase15-honest.js
metrics:
  completed: 2026-12-08
  tasks: 3
  server_tests: "748 = base 738 + 10, fail 0"
---

# 17-03 Summary: the sync runs on its own and fails safely

Built directly (no GSD executor) on branch `wip/17-03`, from `origin/wip/17-02` (718ebb82). Everything is proven against
the local stand-in only; no real HubSpot account or key was used, and no paid API was called. Nothing here is called
ready: the owner's checks are in 17-07.

## Failures and things that went wrong (first)

1. **Task 2's verify fails at its first step: `RED lacks removed`.** The `removed` test passed at RED time (red-2), so it
   did not fail by name. Cause: the plan's Task 1 GREEN says to build "the interfaces block's ... run additions a-f and
   the sync and log routes", and addition d (404 → removed) and the sync route's `{ relink }` are exactly what `removed`
   tests. I built them in Task 1 as instructed, so `removed` could not fail in Task 2's RED. I did not fake a failure.
   `forget` (on the purge part, as the plan expected), `notice` and the emails-security `kinds` test did fail by name.
   Every other part of Task 2's verify passes (closing line, markers 15 and 7, no vendor name in the goldens, the five
   test files `# fail 0`).
2. **A bug in 17-02's `assets/js/crm-map.js`, found while writing `backwards`, not fixed here** (the file is not in this
   plan): `needsVerified()` reads `ws.rules.accreditationFor`, but the console keeps that rule at
   `ws.integrations.rules.accreditationFor` (assets/js/integrations.js `ensure(ws).rules`), and the server refuses a
   top-level `rules` key (`code: 'section'`). So the sponsor's "Require verified accreditation: for every offering / never"
   choice is ignored by the CRM stage: a signed agreement in a Rule 506(b) offering always reads 'accredited' even when
   the firm requires verification for every offering, and a 506(c) one reads 'signed' even when the firm chose "never".
   **Fixed after the orchestrator's go-ahead** (RED f9426612: `CRM MAP: FAIL (cases run: 5) - stages`, the two new
   checks in `stages` set the rule at ws.integrations.rules; fix bb8e6116: crm-map.js reads ws.integrations.rules;
   then `CRM MAP: PASS (cases run: 5)`, server `# tests 748` / `# pass 748` / `# fail 0`, `GATE_EXIT=0 (phase 17
   checks only)`).
3. **Test mistakes of mine, fixed before the RED commits** (none hid a product fault): a test saved a workspace under
   the server's refused top-level `rules` key (see 2); a second save sent an unchanged workspace (the server stores no
   new version for it, so no touch); a DELETE without a JSON body (refused 403 by the server's request checks, as 17-01's
   test shows); the close confirmation used the sign-up name instead of the saved workspace's firm name; the `triggers`
   hourly step turned syncing on while the save's run was still pending.

4. **Task 3's verify fails: PHASE15 HONEST ends `FAIL (parts run: 6) - sentences, demo-line, no-request, white-label,
   sizes`. Not caused by this plan: the start commit 718ebb82, run the same way in a clean worktree, fails identically.**
   Every part breaks at the same point, the walk of the owner's 29 screens: `frame.evaluate: TypeError: Cannot read
   properties of null (reading 'click')` (a button the walk presses is not on the page). The two runs' PASS/FAIL lines
   are identical except one passing count (phase 15's file list, 223 → 225 files). This plan changes no screen. The
   check was not loosened; the screen walk needs fixing by whoever owns the screen change (phase 18 or 19). The verify
   script stops at the first failing check, so I ran the three email checks and the gate after it separately (lines
   below; each equals its own file's `// last` marker).
5. **The first full server run failed 2 of 748**: phase 19's `emails-header.test.mjs` (tests 1 and 2) holds one golden per
   email variant in fixtures/emails19 and a hard count of 80; the new crmConnected variant had none. Fixed (commit
   aba22ab5): its golden is the 17-03 render (byte-identical to the phase 13 golden of the same notice), the count is 81,
   SOURCE.txt says so. Rerun: 748/748.
6. **Setup for the browser checks**: WORKSPACE SERVER first printed `NOT RUN` (the pdf.js vendor file under the old
   session's scratchpad was missing), then `preview-same` failed (`no base tree`). Per `.planning/tools/build-session.md`
   I fetched the four public npm packages (pdfjs-dist 3.11.174, pdf-lib 1.17.1, @pdf-lib/fontkit 1.1.1, dejavu-fonts-ttf
   2.37.3) into that path and wrote this plan's start commit to its exec-15-17/base-commit.txt; the reader-data extract
   was not made (not needed by these checks; it holds confidential files). Then WORKSPACE SERVER passed all 7 parts.

## Verify lines (verbatim)

Base on the start tree (718ebb82): `# pass 738`, `# fail 0` (O/base-tests.txt = 738). `server/node_modules` was missing;
`npm ci` from the lockfile (no new package).

Task 1 (RED: start, triggers, backwards, retry, stop, log, emailchange each `not ok` by name; the six 17-02 tests ok):
```
# tests 54
# suites 0
# pass 54
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 13142.187213
```
crm-sync.test.mjs alone was run three more times: `# pass 13 # fail 0` each time.

Task 2 (RED: `not ok 7 - notice`, `not ok 22 - forget` on "no crm, crmlinks or crmlog record of the purged firm" [1, 0,
0], `not ok 23 - kinds`; `removed` passed, see failure 1). The verify's own first line printed `RED lacks removed`; its
test run:
```
# tests 35
# suites 0
# pass 35
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 14974.216991
```

Task 3:
```
# tests 748
# pass 748
# fail 0
WORKSPACE SERVER: PASS (parts run: 7)
PHASE15 HONEST: FAIL (parts run: 6) - sentences, demo-line, no-request, white-label, sizes
EMAILS PARITY: PASS (parts run: 3)
EMAILS HONEST: PASS (parts run: 8)
EMAIL SENDING: PASS (parts run: 7)
GATE ok   CRM ADAPTER
GATE ok   CRM MAP
GATE_EXIT=0 (phase 17 checks only)
```

## The golden (security_notice-crmConnected.txt), read by eye

```
Subject: Harbor Ridge Capital: a CRM account was connected to your console
Preheader: A CRM account was connected to the Harbor Ridge Capital console on November 10, 2026 at 12:00 UTC.

Dear Maria,

A CRM account was connected to the Harbor Ridge Capital console on November 10, 2026 at 12:00 UTC.

Once syncing is started, investors’ names, email addresses, phone numbers, offerings, commitment amounts and onboarding stages are copied to it.

If you did not expect this, disconnect it on the Integrations page.

--
Harbor Ridge Capital Management LLC

This message is not an offer to sell securities.
```
No CRM name, no account id, no key; the HTML golden holds no "hubspot" in any case.

## Commits

| Commit | What |
|---|---|
| 9a3350ca | RED crm-sync start, triggers, backwards, retry, stop, log, emailchange (marker 15); withCrmServer passes touchMs/timeoutMs |
| 5daef495 | GREEN Task 1: touch, hourly, backoff, stop, crmlog, sync/forget/log routes, onSaved, onChange, touchCrm, updateDeal |
| 4a43ba83 | RED removed, forget, notice (crm-connect marker 7), crmConnected in emails-security |
| 058f77d8 | GREEN Task 2: closing 'crm' purge line, crmConnected notice, goldens, phase15-honest TEAM_ONLY |
| aba22ab5 | emails-header (phase 19) golden for crmConnected, count 80 → 81 |

## Planner decisions applied

PD-15 ('crm' in closing.mjs's by-id list; crmlinks and crmlog go by their workspace field; `forget` proves all three for a
closed and purged firm while a third firm's stay), PD-16 (crmConnected to the firm's Owner only, after the reply; the
test has the Admin connect and checks the Owner alone is told), PD-17 (retry-class failure ends the run; next run at
max(Retry-After, 30 s / 2 min / 10 min / 1 h); reset by a run with no retry-class failure and by a new key), PD-18 (touch
after touchMs, coalesced; hourly unref'd; onSaved in storeVersion; onChange after each status or step put; `let touchCrm`
in index.mjs), PD-19 (a deal whose record left the workspace gets the Cancelled mapping once when mapped; no DELETE ever).

## Deviations and what the plan did not foresee

1. **A linked deal is now changed by PATCH /deals/<id>, not by the upsert** (new `updateDeal` in server/crm/hubspot.mjs,
   on the existing ASSUMED `dealPatch` row). The plan's `removed` test needs a PATCH that answers 404 for a deal deleted
   in the CRM; the upsert by portal_ref would silently make the deal again (against CRM-10). The first write of a deal
   is still the upsert. Consequences: hubspot.mjs changed (not in files_modified); one assertion of 17-02's `deal` test
   changed from the upsert path to `PATCH /crm/objects/2026-03/deals/<id>` with the same properties; the cancelled move
   is this PATCH too (the plan said "one upsert").
2. **server/lib/store.mjs**: one line, `data.crmlog = data.crmlog || {}`, as 17-01 and 17-02 added crm and crmlinks.
3. **server/test/hubspot-fake.mjs**: `withCrmServer` takes a `crm` option (touchMs, timeoutMs) and passes it on with the
   stand-in's base and ca. The plan said withCrmServer "accepts more keys"; it did not, so it was changed.
4. **emails-security.test.mjs**: besides the three lists, the "tell the Owner of your firm's console" assertion now also
   skips crmConnected (its last line is the Integrations sentence the plan fixed, as bankChangedFirm's is skipped).
5. **The refused email (research 3.2 item 3)** is remembered as a sealed `refused` field on the link
   (`crmlinks:<id>:refused`), so the next run does not PATCH the same refused value again; the link's remoteId and
   snapshot stay as they were. A new portal value is sent again.
6. **The deal's portal stage of its last accepted dealstage** is kept as `stage` inside the sealed snapshot.
7. **The `triggers` test uses touchMs 250**, not 50, so three saves over HTTP land inside one touch window on a slow
   machine; the other waiting tests use 50 and timeoutMs 300.
8. **Not foreseen: a deal at Cancelled stays Cancelled** if the same investor is invited again to the same offering,
   because the plan's rule forbids any move to an earlier stage index than the last accepted one except to 'cancelled'.
   Owner's choice whether a fresh invitation after a cancel should move the deal back.
9. **crmlog action names**: a found contact linked is 'link' (with the filled field names; logged also when nothing
   needed filling); a linked deal's change is 'stage' when it carries dealstage, else 'update'; an association is not a
   log entry when accepted (a failed one is logged with action 'link').
11. **server/test/emails-header.test.mjs and fixtures/emails19** (phase 19 files): see failure 5.
10. **The S scratchpad path** in the verifies does not exist here. Every verify ran with S =
    `/tmp/claude-0/s/756974339359/scratchpad` (O = S/exec-17-03), and heavy.sh was copied from `.planning/tools/heavy.sh`
    to S/exec-011/heavy.sh (its lock folder stays outside the repository).

## Not done here (by the plan)

No export (17-04), panel (17-05) or lead picker (17-06). Every HubSpot path and shape is still [ASSUMED] until the
owner's live run (17-07), now including the deal PATCH for linked deals.
