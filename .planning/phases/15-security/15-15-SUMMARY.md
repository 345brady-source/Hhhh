---
phase: 15-security
plan: 15
status: blocked (one owner decision); Task 3's check FAILS on 8 renders; full gate not run
base_commit: 3211ebe3
branch: wip/15-15 (not merged)
tests_added: 10 (server suite 623 → 633)
---

# 15-15: the signed-in investor's own part of the workspace

## Failures first

1. **INVESTOR VIEW ends FAIL.** The `equal` case fails on 8 of 1086 renders. The other two cases pass. The last line of the plain run, verbatim:
   `INVESTOR VIEW: FAIL (cases run: 3) - equal`
   - The failing renders are Pellbrook PBP-1001 and PBP-1024 (the two sample investors with an open capital call), on overview, investments, investment/pb-ventures-i and portfolio. The capital-call wire box reads like this:
     - Whole workspace: `Bank Bayshore Commerce Bank ABA routing number 901088639 Account …`
     - Part: `Bank Fund bank ABA routing number Account number on file with investor relations`
   - Cause: the portal's wire instructions (`operations.js` `wire()`) read `tenant.ach.odfiName`, `tenant.ach.odfiRouting` and `tenant.ach.offset.account`.
   - The plan conflicts with this. It says the part's tenant has no `ach`, and test "nobody else" asserts `Object.keys(part.tenant)` holds no `ach`.
2. **A second place hits the same conflict, found by running the portal's write actions on a part in Node.**
   - `req-submit` (a redemption, through `NS.ops.submitRedemption`) throws `Cannot read properties of undefined (reading 'companyName')`. `sub-submit` (through `NS.ops.submitSubscription`) throws the same error.
   - Cause: `audit.js` `companyName()` reads `ws.tenant.ach.companyName`. It is called from `runEvidence` when `NS.audit.log` builds its first change log, and the part has no `audit` section.
   - So on the server path, an investor's redemption or subscription would throw in the browser before it saves.
3. **I made no change to resolve 1 and 2.** They need a decision on the plan's "no ach in the part" rule. Options:
   - **A (recommended):** the part's tenant keeps a reduced `ach` of `{ odfiName, odfiRouting, companyName, offset: { account } }`. Investors already see these in the wire box. It leaves out companyId, immediateOrigin, destinationRouting and offset.routing.
     - Test "nobody else" would then assert that `ach` holds only those keys, instead of no `ach`.
     - One PROJECT change in `investor-view.js` and one assertion change.
   - **B:** keep `ach` out of the part and change `operations.js` `wire()` and `audit.js` `companyName()` so they work without `tenant.ach`. Those are other plans' files, and the wire box would show no real instructions.
   - **C:** leave it as is. Investors lose real wire instructions, and redemption and subscription submits throw on the server path.
4. **The full phase gate (`gate15.sh`) was not run**, so `GATE_EXIT=0` is not proven. Following the fork's directive, I ran only the steps the verify greps for:
   - The INVESTOR VIEW check (it fails, as in 1).
   - The server test count: `# tests 633` = base 623 + 10 declared.

## Verify lines (verbatim)

- Task 1 RED (`red-1.txt`): `not ok 1 - tracer`, `# pass 0`, `# fail 1`. The error was `{"error":"Not authorized"}`, the base's 401.
- Task 1 verify (`t1.txt`): `# tests 1`, `# pass 1`, `# fail 0`. Verify block passed.
- Task 2 RED (`red-2.txt`): `# tests 10`, `# pass 0`, `# fail 10`. This was run against the base commit's code with the new test file. The Task 2 code was written together with Task 1's GREEN (see deviations).
- Task 2 verify (`t2.txt`): `# tests 10`, `# pass 10`, `# fail 0`; first line `// gate: tests 10`. Verify block passed.
- Task 3 RED (`red-3.txt`, `--case equal --drop docs`): `INVESTOR VIEW: FAIL (cases run: 1) - equal`
- Task 3 check (`view.txt`): `INVESTOR VIEW: FAIL (cases run: 3) - equal`. **FAIL** (see failure 1).
- Task 3 suite (`all.txt`): `# tests 633`, `# pass 633`, `# fail 0`. Base is 623, so this is 623 + 10.
- Task 3 static checks:
  - index.mjs added lines: 2, and it contains `guards.guardInvestor(req, path)`.
  - auth.mjs, diy.html, portal.html, index.html and portal.js are unchanged since the base.
- Task 3 gate: not run (failure 4).

## Built

- **`assets/js/investor-view.js`**: pure; `module.exports` under Node, `window.CVPortal.investorPart` in a page. Exports PROJECT, project, INVESTOR_WRITES, judge and filesOf.
  - PROJECT:
    - `tenant` 'brand': without `ach` and `auditor`.
    - `offerings` 'visible': held, invited to (`ws.invitations`), or Raising.
    - `investors` 'self'.
    - `runs` and `calls` 'lines': own lines and items only. A run saved without lines carries the investor's own line, worked out on the whole register with data.js's split rules.
    - `docs` 'addressed': docsFor's rule, plus "a document naming another investorId is never theirs". The doc's `investors` list is narrowed to self, and `report.opens` to self.
    - `notices` 'addressed': recipients include self, narrowed to [self].
    - `reports` 'addressed': runs whose audience names self.
    - `requests` 'own'.
    - `envelopes` 'signer'.
    - `taxdocs` 'own': the investor's own packages; loose pages dropped.
    - `v` and `opsV` 'keep'.
    - With `co`, the main investor's signed tax forms become `{ taxFormOnFile: true }`, `taxCert.fileId` is removed, and tax envelopes name no document.
  - INVESTOR_WRITES, each portal write action against the line that covers it:
    - `notice-dismiss` → **noticesRead** (grow only). Harness: accepted by noticesRead.
    - Account email choices (`email-pref`) → **emailPrefs** (documents, quarterly and offering booleans). Harness: accepted by emailPrefs.
    - `req-submit` → **requests**: new redemptions, investorId self, status 'pending', not offline, new id. Harness: throws before saving (failure 2). Server test "writes": 200 for self, 403 for Investor Two.
    - `sub-submit` → **subscriptions**: new subscription requests, same rules. Harness: throws before saving (failure 2).
    - `sub-start` (an e-sign envelope) → no line. An envelope the investor creates is refused 403.
    - `open-doc` → **opens**: `docs[n].report.opens[self]` and `docs[n].tax.opens`, with a count that never falls. Server test "writes": accepted; another investor's open gets 403.
    - `update-bank` → **payment**. Harness, with routing 131000021: accepted by payment.
    - `notice-call`, `notice-open` and `up-download` only navigate or open, and save nothing.
    - A key with no PROJECT line in the body (for example the portal's own `audit` entries) is not read.
- **The D-04 pieces:**
  - **Payment line:** compares stored and sent payment without `bank.check`.
    - A difference in check alone returns 200 and stores nothing.
    - A real change needs a fresh sign-in, else 401 'fresh'.
    - `wire` (as the method or as a block) gets 403.
    - 'ach' stores holder, routing, account and type, plus `check { state:'unconfirmed', at, by:'investor' }`. The body's check is ignored. 'check' stores `{ method:'check' }`.
  - **Confirm route:** POST `/v1/workspace/bank/confirm`.
    - The ROUTES line is team 'pay', so Staff get 403. An investor session gets 404.
    - No fresh sign-in → 401 'fresh'. Unknown investor → 404. Not 'unconfirmed' → 409 code 'state'.
    - Otherwise `{ state:'new', at, by: personId }`, the same object as 16-07's confirmChange (the test compares them), logged 'Bank account confirmed' with record and detail equal to the investor id.
  - **Team save:**
    - A check leaving 'unconfirmed' still needs 'pay' and a fresh sign-in (15-06). The server writes `at` and `by` and logs 'Bank account confirmed'.
    - **Import rule (W2):** no stored ACH bank, plus an ACH bank saved, plus the same save setting `importedAt` on that investor's empty invitation entry → needs 'operate' only, no fresh sign-in, and is stored with `check { state:'unconfirmed', at, by:'import' }`. No email.
  - **Notices:**
    - The investor's own change: `bankChanged` to the address stored before the save, and `bankChangedFirm` to `signin.firmAdmins` (Owner and active Admins), each address once, nothing to Staff. Text holds the last four digits only.
    - A team bank change: `bankChanged` to the pre-save address only.
    - An import or a confirmation alone: none.
- **`server/lib/workspace.mjs`:** `investor()`, `brand()`, `confirmBank`, `importedBanks`, `bankNotices`, and `serveFile` (factored out of `files()`).
- **`server/lib/roles.mjs`:** the five ROUTES lines as given.
- **`server/index.mjs`:** exactly the two lines.
- **Brand route:** exactly `{ name, shortName, portalName, colors, logo, signin, support }`; 404 when nothing is stored; the 21st call in 15 minutes from one address gets 429 (`signin.limits`, AUTH_SIGNIN_PER_15MIN, default 20).
- **`checks/investor-view.js`:** cases equal, alone and co, with `--drop <section>`.

## Deviations

1. **The page global is named `investorPart`, not `window.CVPortal.investorView`.** That name is data.js's own `NS.investorView` (the investor view model). Loading the file in a page under the planned name would break every portal page. No page loads it today.
2. **The Task 2 code was written in the same pass as Task 1's GREEN** (commit 947d87e6). Task 2's RED was therefore taken by running the new test file against the base commit's code in a separate checkout (10 of 10 fail), not against this branch.
3. **The mail tests store 13-03's ready sender record for the firm**, as 15-14's auth-notices test does. Without it, investor mail is not sendable once the firm has an account.
4. **The check's `equal` case does not compare `sign-in`.** It is the page shown before anyone signs in, and it reads the whole register (the demo's "Activate your account" names the first investor whose onboarding is not complete). Giving that to a part would leak another investor's record. The check lists it in its first line instead.
5. **The `alone` case treats a value the investor's own record also holds as their own.** For example, two investors can use the same bank routing number.
6. **The `INVESTOR_WRITES` lines carry `name` and `take()` as well as `test`/`apply`.** judge() uses them to prove every difference is one line's.
7. **The confirm route writes the three keys itself rather than calling achrecord.js**, which needs the browser NS. The test proves the result deep-equals confirmChange's.

## Commits (wip/15-15)

- 3db0ec29 test RED tracer
- 947d87e6 feat: the part, investor paths, D-04, routes and index lines
- a15ede09 test: tests 2-10
- 21665fa4 test: ready sender; 10 of 10 pass
- c0573cd6 test: RED check; investorPart name
- ca422e71 fix: worked-out run lines; sign-in not compared

Nothing here is ready: the check fails, the gate has not run, and the owner has not checked anything.

## Owner decision, Dec 7: option A (applied after the summary above)

- The owner chose A: the investor's part keeps, of `tenant.ach`, only `odfiName`, `odfiRouting`, `companyName` and `offset.account` (the capital-call wire box and the company name requests are recorded under). The company ID, entry description, destination routing, pre-note setting and offset routing/type stay out. `assets/js/investor-view.js` (INVESTOR_ACH, the `brand` line).
- Test changed from "no ach in the tenant" to "only these four fields". In "nobody else" the fund's bank routing is set to ROUTING_CHECKED so the exact-value scan does not confuse it with Investor One's routing (both were the fixture's 190000005); not a leak.
- After the change, rerun: `INVESTOR VIEW: PASS (cases run: 3)`; server suite `# tests 633`, `# pass 633`, `# fail 0`; workspace-investor tests `# tests 10`, `# pass 10`, `# fail 0`.
- Still not run: the full gate15.sh (speed mode). The audit.js redemption/subscription crash is fixed by the same change (companyName is present); not separately run in server mode.
