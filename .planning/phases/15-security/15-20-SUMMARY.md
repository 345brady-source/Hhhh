---
phase: 15-security
plan: 20
status: built, owner check pending; full gate15.sh not run (orchestrator's speed order)
base_commit: a758da09
branch: wip/15-20 (not merged)
tests_added: 6 (server suite 669 → 675)
key-files:
  created: [server/lib/closing.mjs, server/test/closing.test.mjs, .planning/phases/15-security/checks/closing-flow.js]
  modified: [server/index.mjs, server/lib/roles.mjs, server/README.md, assets/js/signin.js]
  modified-outside-list: [server/help/guide.md, server/lib/help-guide.mjs (generated), .planning/tools/preview/help-data.js (generated)]
---

# 15-20: the Owner's way out (export, close, 30 days to reopen, then deletion)

Nothing here is ready until the owner has checked it.

## Failures and what was not run (read first)

- **The full phase gate (gate15.sh) was NOT run**, per the orchestrator's standing order (run only the steps the verify
  greps for). So `GATE_EXIT=0` is not proven. Instead I ran the two lines it greps for:
  - CLOSING FLOW, all 3 parts, through heavy.sh: PASS.
  - Server tests: `# tests 675`, `# pass 675`, `# fail 0` = base 669 + 6 declared.
- **WebKit: NOT RUN** (not installed here; same orchestrator decision as 15-06, 15-16 and 15-18). The phone part ran in
  Chromium with the iPhone profile (390 x 844, touch) and printed one NOTE line. Safari is covered only by the owner's
  iPhone check.
- **A check broken by this plan's intended change, smallest fix (outside the file list):** server test help-guide
  "every route the portal registers has a guide entry or a skip reason" failed on the new `console-closed` view. I added
  one `## skip` line in server/help/guide.md and rebuilt the two generated files. The help-guide tests pass 9/9.
  - **Sponsor guide bytes: 47,953 before and 47,953 after.** Skip lines are not part of the sponsor guide.
- **A bug in my own check, caught and fixed before GREEN:** the first full CLOSING FLOW run failed "Reopen the portal
  opens the console again" and "no page error" (`console.js:311 reading 'status'`).
  - Cause: the check's invented investors had no `onboarding` field, which every console investor has.
  - Fixed in the check's fixture. No product code changed for it.
- **SECURITY FLOW signup-preview** failed on this machine with `base: null`. Its check reads the base tree from
  `SCRATCH/exec-15-16/base-commit.txt`, which this fresh machine lacks.
  - Rerun with `P15_BASE` set to this plan's base tree: `SECURITY FLOW: PASS (parts run: 1)`.
  - The other 6 parts passed in the full run.
- **A gap for the owner, not fixed (outside this plan's interface):** `check()` sits where the plan puts it: after the
  team guard and after guardInvestor. Routes answered before those guards still work for a closed firm:
  - `/v1/auth/*`: a person can still sign in, but every console or portal request after that is refused.
  - The team-invitation accept link.
  - An investor's invitation link (X-Invite-Token).
  - A tax-document link.
  - A data-room prospect link.

## Verify lines (verbatim, O = SCRATCH/exec-15-20)

Task 1:
- RED (`red-1.txt`): `not ok 1 - close and refuse` … `# pass 0` / `# fail 1`.
  - The base answered `{"error":"Not found"}` 404 to POST /v1/workspace/close.
  - The first RED run failed earlier, on my fixture's role key ('staff'; the role is 'team'). I fixed the fixture and re-ran it.
- Verify (`t1.txt`): `# tests 1` `# pass 1` `# fail 0`. VERIFY1=0.

Task 2:
- RED (`red-2.txt`): `not ok 2 - export`, `not ok 3 - who may`, `not ok 5 - purge`, `not ok 6 - nothing left`,
  `# tests 6`, `# pass 2`.
  - 1 and 4 passed: Task 1's close and reopen already covered them.
- Verify (`t2.txt`): `# tests 6` `# pass 6` `# fail 0`; first line `// gate: tests 6`; the README holds 'Portal closed'.
  VERIFY2=0.
- Mutation run: with the people deletion turned off, "purge" and "nothing left" both fail
  (`nothing of the closed firm left: per_…`). So the test detects leftovers.

Task 3:
- RED (`red-3.txt`): `CLOSING FLOW: FAIL (parts run: 3) - served, preview, phone`. It had FAIL lines for the missing section.
- CLOSING FLOW (`flow-final.txt`): `CLOSING FLOW: PASS (parts run: 3)`. 36 PASS, 0 FAIL, one WebKit NOTE.
- Suite (`all.txt`): `# tests 675` / `# pass 675` / `# fail 0` (base-count 669, so base + 6).
- `UNTOUCHED_OK`: index.html, portal.js, diy.js, app.js and server/lib/auth.mjs are unchanged since the base.
- Regression runs on the final tree:
  - `SIGNIN FLOW: PASS (parts run: 6)`
  - `SECURITY FLOW`: 6 of 7 parts PASS; signup-preview PASS on rerun with P15_BASE (see above).
- gate15.sh: not run (see above).

## What was built

### Server: `lib/closing.mjs`, mounted in index.mjs; ROUTES lines are 'account', tokens false

- **GET /v1/workspace/export**: a fresh sign-in, else 401 'fresh'.
  - The file is named `<short name> data <YYYY-MM-DD>.json` and is sent with `Cache-Control: no-store`.
  - It holds `{ firm, exportedAt, version, ws, files }`:
    - `ws` is the whole workspace as the Owner reads it, plus `team`.
    - `files` is every stored file opened, with id, name, type, size, sha256 and base64.
  - If the files total more than EXPORT_MAX_MB (default 200), the answer is 413 with the plan's sentence.
  - Each export is logged 'Firm data exported'.
- **POST /v1/workspace/close { confirm }**: a fresh sign-in is needed.
  - `confirm` must be the firm's name: the stored tenant name, else the sign-up name. Otherwise 400 'Type the firm’s
    name to confirm.'
  - The workspace record gets `closing { at, by, deleteOn = at + 30 days }`.
  - Every session of everyone else in the firm ends, investors included.
  - Logged 'Portal closed'.
- **POST /v1/workspace/reopen**: works until deleteOn.
  - After deleteOn it answers 404 'This portal has been deleted.'
  - It removes the closing and logs 'Portal reopened'.
- **check()**: team and investor callers of a closed firm get 403 code 'closed' with 'This portal is closed. The Owner
  can reopen it until <Month D, YYYY>.' The Owner's GET /v1/auth/me, the export and reopen still pass.
- **purge(nowMs)** runs hourly, the invitations' cadence: a 3600 s unref'd timer, stopped on server close. For each
  workspace past its deleteOn it does the following.
  - **Deletes these blobs:**
    - the wsv- and wsf- blobs;
    - invitations' `blobs` and `submissionBlobs`;
    - tax documents' `blob`;
    - inbox attachment blobs (`ixa-`);
    - data-room blobs (`rmd-`, `rmn-`, `rma-…-s/-c`, `rms-` per prospect and document).
  - **Deletes these records:**
    - every record with `workspace === id` in every collection except the kept ones (people, sessions, invitations,
      taxdocs, inbox, rooms, outbox, maillog, mailsuppress, verifications, screenings, …);
    - sessions of the firm's people;
    - the change log (`removeWorkspace`) and its head;
    - the workspace, accounts and senders records.
  - **Keeps:** billing, entitlements, ledger, payments, filings and filingIssuers.
  - Writes one event `{ type: 'portal_deleted', workspace }`.
- **README** has one paragraph in "## Workspace on the server", and the old "come with plan 15-20" sentence is removed.

### Page: `assets/js/signin.js`

- **Owner only: section 'Your portal' on Sign-in and security**, with 'Download all of the firm’s data' and 'Close this
  portal'.
- **The close dialog** has:
  - what happens;
  - a field labelled 'Type <firm> to confirm';
  - 'Close the portal' and 'Cancel';
  - the X to close it.
- **Served page:**
  - The download is the server's file.
  - On a stale sign-in it asks for the password again ('Enter your password again'), then retries.
- **Closed portal on a served page:** the new standalone view `console-closed`.
  - The Owner sees 'This portal is closed and will be deleted on <date>.' with 'Reopen the portal', the download and
    Sign out.
  - Everyone else sees the server's sentence and Sign out.
  - The page reaches this view after closing, after a sign-in, and on a page load. On a load, a full session whose
    workspace could not be read asks GET /v1/workspace why.
- **Preview:**
  - Both the section and the dialog say 'Demo: this works on the copy in this browser.'
  - The download is this browser's workspace plus the files in this browser's store ('cvp-documents') whose id the
    workspace names.
  - Closing checks the firm's name, then: `NS.workspace.reset`, then the sign-up page, then the existing toast 'Portal
    deleted'.
- **Phone (Chromium iPhone profile):** the dialog scrolls. Its field, 'Close the portal' and Cancel come on screen, and it
  fits the width. Cancel closes it and nothing is closed.

### Check: `checks/closing-flow.js` (served, preview, phone)

## Deviations

1. **`check(auth, method, path)`, not `check(auth)`.** The Owner's three exceptions need the method and path.
2. **The closed refusal also carries `deleteOn`**, so the Owner's page can show the date.
3. **An investor calling the three routes gets 401.** These paths skip the investor workspace branch, so an investor
   cookie meets the sponsor gate: 401 'Not authorized', as the plan's "who may" expects. Without this they would answer
   404 from guardInvestor.
4. **Purge also deletes the firm's records in collections the plan did not list**: mail, verifications, screenings,
   inbox, rooms and senders. This follows the plan's header ("everything else of the firm goes").
5. **Reopen of a portal that is not closed answers 200 `{ ok: true }`** and logs nothing. Close of a portal that is
   already closed answers its existing dates. Neither adds a new sentence.
6. **In the preview's download, each file's name is its id** (the browser store keeps no name), and `version` is 0.
7. **New sentences for the owner to approve:**
   - The served dialog's explanation: 'Everyone else is signed out at once and only you can open the portal. You can
     reopen it for 30 days. After that the firm’s data is deleted from the server; its billing records and filing orders
     stay.'
   - The preview's: 'This deletes the portal from this browser.'
   - The guide skip line for console-closed.

## Screenshots (SCRATCH/exec-15-20/shots)

- closing-served-section.png
- closing-served-closed.png
- closing-served-staff-closed.png
- closing-preview-section.png
- closing-preview-closed.png
- closing-phone-dialog.png

## Commits (wip/15-20)

- 7fbfdeac, 988564f9: RED close and refuse
- df1e6064: close, reopen, check
- 044752cb: RED tests 2-6
- 266e7122: export, window, purge, README
- f053094a: RED CLOSING FLOW
- 9a2575b9: page section, dialog, closed view
- f1a34f3e: guide skip line and generated help
