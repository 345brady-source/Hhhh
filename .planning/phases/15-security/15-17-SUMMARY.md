---
phase: 15-security
plan: 17
subsystem: console (served pages)
tags: [security, workspace, session, server-mode, browser-storage]
status: built, owner check pending
requires: [15-04, 15-06, 15-13]
provides:
  - assets/js/session.js (NS.session)
  - server-mode branches in workspace.js, operations.js, integrations.js, app.js
  - .planning/phases/15-security/checks/lib15.js (gate: none), checks/workspace-server.js (7 parts)
affects: [15-07, 15-08, 15-09, 15-16]
key-files:
  created:
    - assets/js/session.js
    - .planning/phases/15-security/checks/lib15.js
    - .planning/phases/15-security/checks/workspace-server.js
  modified:
    - assets/js/workspace.js
    - assets/js/app.js
    - assets/js/operations.js
    - assets/js/integrations.js
    - assets/js/invitations.js (deviation 2)
    - assets/js/package.js (deviation 3)
    - diy.html
    - portal.html
---

# 15-17 summary: the console on a served page works from the server's workspace

Nothing here is ready until the owner has checked it on a served portal.

## Failures and what was not run (read first)

- **The full phase gate (gate15.sh) was NOT run.** The orchestrator told this build to run only the gate steps that Task 3's
  verify greps for. Those steps were run as follows:
  - WORKSPACE SERVER: run on its own, all 7 parts, through heavy.sh. The base tree came from O/base-commit.txt, extracted
    and then removed. The result is in "Verify lines" below.
  - The server test count was NOT run. `git diff --quiet <base> HEAD -- index.html server` held: no server file changed
    and no test file declares new tests. So the count is base + 0 by construction, but this was not measured.
  - The reference gate and the other phases' checks were not run. Phase 18's 18-09 also edits app.js, diy.html and
    portal.html, so the full gate is needed on the merged tree.
- Failures seen while building, all fixed before the final runs:
  1. **conflict.** The Reload button could not be clicked, because `.toasts` has `pointer-events: none`. Fixed: the
     conflict toast sets `pointer-events: auto` on itself.
  2. **minimization: invitation refused.** The server answered "Confirm your email address first: use the link we sent
     when you signed up." (C-16). Fixed in the check: lib15 `confirmEmail(workspace)` sets the workspace record's
     `confirmedAt`, a test shortcut like the server tests' `promote`.
  3. **minimization: W-9 step stuck.** The investor's invitation page (no session) sent its files to
     `/v1/workspace/files` and got 401. Fixed: `NS.ops.files` uses the server only while a console session holds the
     workspace (`NS.session.workspaceId()`). The investor's page keeps its files on the device, as before.
  4. **minimization: false "full taxpayer number".** The plan's bank fixture, account 000123456789, contains the SSN
     fixture's digits 000123456. The minimization part now seeds no bank account; the fresh part keeps it.
  5. **load-save: empty Authorization header.** package.js sent `Authorization: Bearer ` with an empty token to
     /v1/billing. Fixed (deviation 3).
- Known and left for 15-07 (not in this plan): on a served page with no session, a visitor who opens the sign-up form
  (#diy-start) by hand and submits it gets a page error, because `NS.workspace.create` has no session workspace to save
  into. The red-3 run shows it: `TypeError ... app.js setClient`. Normally the page routes to 'signin'.

## Verify lines (verbatim)

All three runs went through heavy.sh, from O/verify.txt.

```
== task 1 verify
PASS load-save the Integrations page’s calls go to this server with no Authorization header
PASS load-save no page error
PASS load-save no request left this machine
WORKSPACE SERVER: PASS (parts run: 1)
TASK1_VERIFY_EXIT=0
== task 2 verify
PASS minimization the stored workspace (opened) holds no full taxpayer number
PASS minimization no storage area of either device holds a full taxpayer number
PASS minimization no page error
WORKSPACE SERVER: PASS (parts run: 6)
TASK2_VERIFY_EXIT=0
== task 3: the gate's WORKSPACE SERVER step (all 7 parts), standalone
PASS preview-same the managed console’s storage keys equal the base tree’s
PASS preview-same the managed console makes the same requests as the base tree
PASS preview-same no page error in the managed console
WORKSPACE SERVER: PASS (parts run: 7)
TASK3_WS_EXIT=0
no node_modules link left
base-tree temp folders left: 0
```

`git diff --quiet 3211ebe3 HEAD -- index.html server` passed: index.html and server/ are unchanged.

## RED runs (kept in O = SCRATCH/exec-15-17)

- red-1.txt (Task 1, before session.js was loaded):
  `FAIL load-save the console opens from the server (the session’s workspace on screen) :: {"route":"#diy-start","id":null,"role":"investor"}`
  … `WORKSPACE SERVER: FAIL (parts run: 1) - load-save`
- red-2.txt (Task 2, on the Task 1 code): `WORKSPACE SERVER: FAIL (parts run: 6) - load-save, files, conflict, fresh, minimization`
  (refused already passed on the Task 1 code: session.js put back the stored version on a 403).
- red-3.txt (Task 3, `--plant served`: diy.html given `signInServer: true` inside the sandboxed frame):
  `FAIL preview-same the preview frame’s sign-up makes no request in this tree :: {"requests":[],"refused":["connect-src http://127.0.0.1:45331/v1/auth/me"]}`
  … `WORKSPACE SERVER: FAIL (parts run: 1) - preview-same`

## The session.js API as built (for 15-07, 15-08, 15-09, 15-16)

`NS.session` is on only when `window.CVPortalConfig.signInServer` is set and the edition is diy.

- `on`: whether the session API is active.
- `start()` → `{ signedIn, stage, person, ws }`.
  - Calls GET /v1/auth/me. With stage 'full' it then calls GET /v1/workspace.
  - When the server has no workspace yet (404 'empty'), it builds one with `NS.workspace.blank(firm name, workspace id)`.
    `NS.workspace.load` then saves it at once (PUT version 0).
  - It also registers `NS.actions['session-reload']`.
- `me()`: the raw /v1/auth/me answer.
- `person()`, `kind()`, `workspaceId()`.
- `role()` → 'admin' | 'team' | 'investor' (deviation 1).
- `load(id)`: the in-memory workspace, only for the session's own id.
- `save(ws, now)`: PUT `{version, ws}`, debounced 300 ms, or at once with `now`. What follows a refusal:

  | Answer | What happens |
  |---|---|
  | 403 or 400 | Toast with the server's sentence, GET again, `NS.app.useWorkspace`, then render |
  | 409 | Toast 'Someone else saved changes. Reload to see them.' with a Reload button (`data-action session-reload`) |
  | 401 'fresh' | `confirmPassword()`, then the same save again. Cancel restores the stored version |
  | Any other 401 | The 'signin' route |
  | Network failure | Toast 'The server could not be reached. Your change was not saved.' and restore (deviation 4) |
- `unsaved()`: true while the first workspace is built but not yet saved.
- `files.get(id)` → Blob or null. `files.put(id, blob, {name, type})` sends JSON base64. `files.del(id)`.
  `/v1/workspace/files/:id` sends back raw bytes, not JSON, so `get` reads the bytes.
- `api(method, path, body)`: same-origin, `credentials: 'same-origin'`. A failure rejects with the server's sentence
  (`err.status`, `err.code`).
- `confirmPassword()` → Promise<boolean>.
  - Opens a dialog titled 'Enter your password again', with Password, Continue and Cancel. Its class is `dlg-ntf`
    (480 px wide).
  - Continue posts to /v1/auth/confirm-password. A wrong password shows the server's sentence in the dialog.
  - Cancel, Escape or closing the dialog resolves false.
- `reload()`: what the Reload button does.
- `signOut()`: POST /v1/auth/signout, clears memory, then the 'signin' route.

## What changed

- **workspace.js** (server mode only):
  - 'ws:*', 'clients' and 'role' are held in memory, never in localStorage.
  - `load` reads `NS.session.load`, then normalize and `ops.ensure`. The first workspace is saved at once.
  - `save` calls `NS.session.save`. `list()` lists only the session's workspace.
  - `create()` was split into `create` plus a new `blank(name, id)`; the behaviour off server mode is unchanged.
- **app.js** (server mode only):
  - `initialRole()` reads `NS.session.role()`.
  - `boot()` shows 'Loading…', waits for `NS.session.start()`, then calls `setClient(workspace id)`. With no full session
    it uses the 'signin' route.
  - An invitation link (`inviteServer()`) is still handled first.
- **operations.js:** `NS.ops.files` goes to `NS.session.files` while a console session holds the workspace. The
  IndexedDB store is otherwise unchanged (renamed `localFiles`).
- **integrations.js:** a served page uses `serverUrl` = `location.origin` and `ensure()` sets `server.token` to ''. Its
  `api()` sends no Authorization header and uses `credentials: 'same-origin'`. The address and token fields are replaced
  by 'This portal signs you in on its own server; no access token is needed.'
- **diy.html and portal.html:** `<script src="assets/js/session.js">` right before workspace.js. index.html is unchanged.

## Deviations

1. **Role mapping.** The diy client knows only admin, team and investor. The server's owner and admin map to 'admin';
   team (Staff), readonly and accountant map to 'team'. The server's section rules still decide every save; the client
   role only shapes the screen.
2. **invitations.js `serverOn`** (a file the plan does not list). `serverOn` required a token, so a served console
   could not send invitations. It is now also true when `NS.session.on`. One line.
3. **package.js** (a file the plan does not list). The two /v1/billing fetches sent `Authorization: Bearer ` even with
   an empty token. They now send the header only when there is a token. This is needed for W-03 ("no Authorization
   header"); load-save caught it.
4. **One sentence the plan does not list:** 'The server could not be reached. Your change was not saved.' It is shown
   when a save cannot reach the server at all, so that no change is silently dropped.
5. **load-save edits a different field.** The plan says it changes an investor's phone "on the record page". This tree
   has no console page where an investor's phone can be edited, so load-save changes the firm's support phone on the
   Portal and brand page (#tb-support-phone) instead: a real console field saved through the binder.
6. **refused and fresh change data through the console's own save** (`state.ws` changed, then `NS.app.save()`):
   - refused: Staff's console shows offerings read-only, so there is no on-screen edit to make.
   - fresh: the console has no bank-account edit page.
   - In both, the refusal, the dialog and the restore run through the real code paths.
7. **Check helpers.** lib15 adds `stale(cookie)`, which ages the session's sign-in past 10 minutes for the fresh part,
   and `confirmEmail(workspace)` for C-16. Both write the server's store directly, as the server tests do. The full
   session itself uses the real two-step routes with totp.js.

## Phone results

The fresh part runs at 390 x 844 (touch, mobile). The password dialog appears, fits the screen or scrolls, and shows
Continue and Cancel. Cancel leaves the stored account. The right password saves the change. This was not checked on
the owner's iPhone.

## Commits (branch wip/15-17)

- 1de2df98 test(15-17): RED load-save + lib15
- 6531c114 feat(15-17): load and save from the server (Task 1)
- 337f95e2 test(15-17): RED parts files, refused, conflict, fresh, minimization
- eae2c8db feat(15-17): files, refusals, conflicts, password, no token (Task 2)
- 7cf5bf56 test(15-17): RED part preview-same
- 64f5aad3 docs(15-17): summary draft
- (this commit) docs(15-17): summary with verify lines
