---
phase: 17-crm-connection
plan: 01
subsystem: CRM connection server core, phase 17 checks and gate
status: built; not checked by the owner (nothing of phase 17 is ready before his checks in 17-07)
tags: [crm, hubspot, connect, sealed-key, roles, gate]
requires: []
provides:
  - "server/crm/hubspot.mjs: id, label, auth, BASE, VERSION '2026-03', SCOPES, ASSUMED (14 rows), PROPS, check, ensureProperties, pipelines, errorOf, missingSentence"
  - "server/crm/index.mjs: ADAPTERS, adapterOf, transportFor (CRM_TEST_HOST in tests), httpsFetch({ ca })"
  - "server/lib/crm.mjs: createCrm → { handle, view, stop }; GET /v1/crm, PUT/DELETE /v1/crm/connection, GET /v1/crm/pipelines, PUT /v1/crm/settings"
  - "server/test/hubspot-fake.mjs: fakeHubspot(), withCrmServer(), SIX, defaultPipeline()"
  - "checks/gate17.sh (GATE17 SELF-TEST: PASS (8)), checks/lib17.js, checks/crm-adapter.js (CRM ADAPTER: PASS (cases run: 3))"
affects: [17-02, 17-03, 17-04, 17-05, 17-06, 17-07]
key-files:
  created:
    - .planning/phases/17-crm-connection/checks/gate17.sh
    - .planning/phases/17-crm-connection/checks/lib17.js
    - .planning/phases/17-crm-connection/checks/crm-adapter.js
    - server/test/hubspot-fake.mjs
    - server/crm/index.mjs
    - server/crm/hubspot.mjs
    - server/lib/crm.mjs
    - server/test/crm-connect.test.mjs
    - server/test/crm-roles.test.mjs
  modified:
    - server/lib/request.mjs
    - server/lib/roles.mjs
    - server/lib/store.mjs
    - server/index.mjs
    - server/README.md
metrics:
  completed: 2026-12-08
  tasks: 3
  server_tests: "729 = base 718 + 11, fail 0"
---

# 17-01 Summary: the CRM connection's server core and the phase 17 gate

Built directly (no GSD executor) on branch `wip/17-01`, started from `origin/wip/19-integ-w12-cand` (ca083f69, the newer of
the two w12 branches by commit date: 19:20:52 against 18:55:56). Base commit of the plan: d2740965 (the phase 17 plans
brought in from main). Everything is proven against the local stand-in only; no real HubSpot account or key exists
anywhere. Nothing here is called ready: the owner's checks are in 17-07.

## Failures and things that went wrong (first)

1. **The base suite failed 41 of 718 at first.** This container had no `server/node_modules`; every failure was a reading
   or help test that needs the repo's one pinned dependency (`@anthropic-ai/sdk` 1.8.0). Installed from the lockfile with
   `npm ci` (no new package; gitignored, not committed). Re-measured on the start tree: `# pass 718`, `# fail 0`.
2. **My first RED run of Task 2 was not a valid RED**: all ten tests failed at sign-up (403 "Origin not allowed"), because
   the tests sent Origin `http://127.0.0.1` while `withCrmServer` defaults PUBLIC_URL to `http://verify.test`. Fixed in
   the tests (PUBLIC_URL set to the origin they send, as closing.test.mjs and roles.test.mjs do) and re-run before the RED
   commit: all ten then failed by name on 404 (no route). red-2.txt is that second run.
3. **Two test bugs found at GREEN**, both in my tests, not the server: DELETE was sent without a JSON body, which the
   server's existing same-site write rule (lib/auth.mjs: every write carries `Content-Type: application/json` and the
   own origin) refuses with 403; and the leak test planted its 500 on the pipelines path before connecting, so the
   connect probe hit it. Both fixed in the GREEN commit (604e7368); the server code was not changed for either.

## Verify lines (verbatim)

Task 1:
```
SELF-TEST ok   GATE17_PHASES naming a phase outside 13 14 15 16
SELF-TEST ok   a phase-17-only run ends 'GATE_EXIT=0 (phase 17 checks only)' with no reference step, no named phase and no server test line, and 'GATE_EXIT=1' when a phase 17 check fails
GATE17 SELF-TEST: PASS (8)
LIB17 OK
```
Task 2:
```
# tests 16
# suites 0
# pass 16
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 7790.876304
```
Task 3:
```
# tests 729
# pass 729
# fail 0
GATE ok   CRM ADAPTER
GATE_EXIT=0 (phase 17 checks only)
```
Server count: base 718 (measured on the start tree) + 11 declared (hubspot-fake.mjs 1, crm-connect.test.mjs 6,
crm-roles.test.mjs 4) = 729, fail 0. The existing route walk (roles.test.mjs) passes with no change to it.

## RED outputs

Task 1 (red-1.txt, gate16's steps with the new self-test):
```
SELF-TEST FAIL control: the stand-ins pass when nothing is wrong
SELF-TEST ok   a phase 17 check whose last line differs from its marker
SELF-TEST ok   a check file with no marker
SELF-TEST ok   a reference whose folder line is missing (and nothing was run)
SELF-TEST ok   a reference that prints one GATE FAIL line
SELF-TEST ok   a tree whose test count differs from the base plus the markers
SELF-TEST FAIL a check of a phase GATE17_PHASES names whose last line differs from its marker
SELF-TEST FAIL GATE17_PHASES naming a phase outside 13 14 15 16
SELF-TEST FAIL a phase-17-only run
GATE17 SELF-TEST: FAIL - control named badphase only
```
Task 2 (red-2.txt; every one on 404, no route and no ROUTES line):
```
not ok 1 - tracer: ...      not ok 2 - missing: ...     not ok 3 - refusals: ...    not ok 4 - leak: ...
not ok 5 - pipelines: ...   not ok 6 - disconnect: ...  not ok 7 - lines: ...       not ok 8 - walk: ...
not ok 9 - tokens: ...      not ok 10 - workspace: ...
# pass 0
# fail 10
```
Task 3 (red-3.txt; shape and served already passed on Task 2's work, as the plan expected):
```
FAIL readme server/README.md has a '## CRM' section
CRM ADAPTER: FAIL (cases run: 3) - readme
```

## Commits (all pushed to wip/17-01)

| Commit | What |
|---|---|
| d2740965 | plan(17): phase 17 plans from main |
| 18a5e4a9 | RED gate17 self-test (control and 8 cases) |
| 7b7a0180 | gate17.sh GREEN, self-test PASS (8) |
| 70f19ba5 | lib17.js |
| e76d9047 | RED stand-in + crm-connect (6) + crm-roles (4) |
| 604e7368 | GREEN: adapter, transport, lib/crm.mjs, ROUTES lines, mount, retryAfter, store collection |
| 7e5358b3 | RED crm-adapter.js |
| 75117105 | README "## CRM" section, CRM ADAPTER PASS (3) |

## What was built

- **Connect** (`PUT /v1/crm/connection { key }`), refusals in the plan's order: DATA_KEY (400), body (400), key format
  `^[\x21-\x7e]{20,512}$` (400), fresh sign-in (401 code 'fresh'), then the adapter: account, four probes (contacts read
  by a list of one, contacts and deals write by a PATCH of id 0 with no properties, deals read by the pipelines call),
  the two properties made when absent (a 403 on a create names that schema scope). A network failure or 5xx/429 → 502
  'Your CRM could not be reached. Try again in a few minutes.'; 401 → 400 'Your CRM did not accept this access key.';
  missing scopes → 400 with the one sentence. The key is sealed `crm:<workspace>:key`; 'CRM connected' with
  `account <id>` goes on the change log.
- **Disconnect**: key null at once, status not_connected, settings kept with on false, account kept, 'CRM disconnected'.
- **Pipelines and settings**: pipelines read with the stored key; suggested map (open stages first, second, middle
  `floor(n/2)`, last; won; lost) gives exactly the plan's map on the default pipeline; settings saved only against the
  account's pipeline and its stage ids, 'CRM settings changed' with `<pipelineId>; mapped: ...; syncing on|off`.
- **Roles**: the ten ROUTES lines at the end of the array (PD-1); the module refuses any non-session caller (PD-2);
  everything is keyed by the session's workspace.
- **W15**: in a test (NODE_ENV test) without a stand-in base, the transport rejects at once with code CRM_TEST_HOST and
  opens no socket; proven by a server made with helpers.mjs withServer answering 502.
- **Leak test**: the key is in no reply (connect, a failed connect, pipelines incl. a failed one, settings, view,
  disconnect, /health, the change log), not in the store file or blobs, not in captured console output, not in the
  stand-in's recorded requests; the investor's own workspace holds no 'crm' key.

## Planner decisions (as built)

PD-1 all ten lines added here (sync, forget, log, leads, export answer 404 'Not found' until their plans). PD-2 people
only, 403 'This needs a person signed in.' code 'person'. PD-3 httpsFetch over node:https with the stand-in's CA added
to the system's; requestJson still gets redirect 'manual'. PD-4 one line in lib/request.mjs adds `retryAfter`. PD-5
probes as listed above; schema scopes proven by the property create. PD-6 the crm record has no workspace field (the
tracer asserts it); 17-03 adds 'crm' to the purge. PD-7 `live` is `CRM_LIVE === '1'`. PD-8 crm-adapter.js is the gate's
first phase 17 check.

## Deviations and what the plan did not foresee

1. **server/lib/store.mjs** (not in the plan's file list): one line, `data.crm = data.crm || {}`. The store only accepts
   collections it initializes; without it no CRM record can be stored. 17-02/17-03 will need the same for crmlinks and
   crmlog.
2. **gate17.sh RED**: besides the new self-test, the RED copy reads the stand-in variables under their GATE17_ names
   (gate16's steps otherwise unchanged). Without that rename every self-test run would have been a real, long gate run
   (the reference gate) instead of a stand-in. Same approach as 16-01's RED.
3. **The scratchpad path S** hard-coded in the plan's verify commands and in gate16/gate17
   (`/tmp/claude-0/-home-user-Hhhh/718a3a12-.../scratchpad`) does not exist in this container. I ran every verify with S
   set to this session's scratchpad (O = `/tmp/claude-0/s/648133837957/scratchpad/exec-17-01`). gate17.sh keeps gate16's
   S line unchanged (it only matters for browser checks through heavy.sh; this plan has none).
4. **Reconnect**: connecting the same account again keeps its stage map; a different account starts with an empty map
   (its pipelines are not the old one's). The plan did not say; this avoids a saved map pointing at another account's
   stages.
5. **The view without a record** shows provider 'hubspot' and label 'HubSpot' (the only adapter) with connected false and
   account null; it holds nothing of any account.
6. **README**: the sync log, `CRM_LOG_DAYS` and the later routes are described as "plan 17-03, not built yet" / "answer
   404 until their plans", so the README does not claim what does not exist.
7. **missingSentence** with no known scope (a 403 whose body names none) says "...missing permission to use this
   connection...". The plan lists no sentence for that case.
8. `require('lib17.js')` loads phase 6's lib.js, which creates its output folder under the old S path unless P6_OUT is
   set (as lib16.js does). The gate sets P6_OUT; my direct runs set it to O.

## Not done here (by the plan)

No contact or deal is sent (17-02); no timers, retries, sync log, purge line or notice (17-03); no CSV export (17-04); no
panel (17-05); no lead picker (17-06). Every HubSpot path and shape is [ASSUMED] until the owner's live run (17-07).
