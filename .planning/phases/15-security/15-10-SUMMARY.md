---
phase: 15-security
plan: 10
status: built, owner check pending; full gate15.sh not run (orchestrator's speed order)
base_commit: d7e804c3 (origin/wip/main-next = main + 15-09 + 18-10)
branch: wip/15-10 (not merged)
tests_added: 0 server tests (676 = base 676 + 0 declared)
key-files:
  created: [assets/js/security-facts.js, server/tools/security-pages.mjs, security.html, disclosure.html, .planning/phases/15-security/checks/pages.js]
  modified: [assets/js/portal.js, assets/js/diy.js, diy.html, portal.html, server/help/guide.md, server/lib/help-guide.mjs (generated), .planning/tools/preview/help-data.js (generated)]
---

# 15-10: the public security page, the disclosure page and the investors' Security page

Nothing here is ready until the owner has read the three pages.

## Failures and what was not run (read first)

- **The full phase gate (gate15.sh) was NOT run**, per build-session.md: run only the steps the verify greps for.
  `GATE_EXIT=0` is therefore not proven. It could not be reached on this base in any case, because of the known
  failures from elsewhere (NDA ESIGN managed, SAME SCREENS dialogs, PHONE LAYOUT owner-phone/desktop).
  - What I ran instead: every phase 15 check, with the gate's environment (P15/P13/P11/P10_BASE set to the base tree,
    P10_ROOT unset, heavy.sh), plus the server test count on this tree and on the base tree.
  - The reference gate and phases 08–14's checks were not run.
- **CSP PAGES: FAIL (parts run: 4) - console-webkit, portal-webkit.** The only failing line is "WebKit starts on this
  machine": `Executable doesn't exist at /opt/pw-browsers/webkit-2359/pw_run.sh`.
  - WebKit is not installed here. Orchestrator decision: WebKit parts are reported NOT RUN.
  - Its Chromium parts pass.
  - Not rerun on the base tree. The cause is the missing browser, not this plan.
- **WebKit NOT RUN in PAGES too.** The `open` part prints one NOTE line, and Chromium with a 390x844 touch screen
  stands in. Safari is covered only by the owner's iPhone check.
- **Retention row left off: failed sign-in counts (30 days).** The server deletes them (server/lib/auth.mjs purge), but
  no test proves the 30 days. The rule is that nothing is claimed that no test proves, so the row is not on any page.
  The other rows each name their test.
- **The preview (artifact) does not publish security.html or disclosure.html.** build.py copies only assets/ and is
  not in this plan's file list.
  - Inside the preview, the sign-up page's two new footer links will not open.
  - The investors' Security page (inside the portal) works in the preview. The `open` part proved it in the sandboxed
    frame.
- **The page names the tests that prove each claim** ("Proved by: server test auth-twostep, "side doors"; …). This is
  how I read "each tied to its test or check". The owner may prefer the page without them. Deleting one line of the
  generator (`sp-ev`) removes them.

## Verify lines (verbatim)

Task 1 RED (`red-1.txt`):
```
FAIL sync assets/js/security-facts.js and server/tools/security-pages.mjs exist :: {"facts":false,"gen":false}
FAIL evidence assets/js/security-facts.js exists
PAGES: FAIL (parts run: 2) - sync, evidence
```
Task 1 GREEN (`p1.txt`): `PAGES: PASS (parts run: 2)`, 10 PASS lines.

Task 2 RED (`red-2.txt`): 16 FAIL lines, last `PAGES: FAIL (parts run: 5) - banned, open, txt`:
- no disclosure.html;
- no footer link `.pt-foot a[href="#security"]`;
- `/disclosure.html` served 404;
- `--txt` not refused and writing nothing.

Task 2 GREEN (`p2.txt`), 74 PASS lines, no FAIL:
```
PASS txt the five RFC 9116 fields, in order
PASS txt exactly what the server's route serves (15-13's buildSecurityTxt)
PASS txt still no .well-known/security.txt in the tree
PAGES: PASS (parts run: 5)
```
`test ! -e .well-known/security.txt`: holds.

Task 3:
- `node --test test/help-guide.test.mjs test/help.test.mjs`: `# pass 29`, `# fail 0`.
- `make-help-data.mjs --verify`: `help-data.js: current (guide 8ef98b2da69a)` (help-data.js was stale and was rebuilt).
- Server tests: this tree `# tests 676`, `# pass 676`, `# fail 0`; base tree `# tests 676`, `# pass 676`, `# fail 0`.
  That gives 676 = base 676 + 0 declared.
- Phase 15 checks (last lines):
```
CLOSING FLOW: PASS (parts run: 3)
CSP PAGES: FAIL (parts run: 4) - console-webkit, portal-webkit
INVESTOR SIGNIN: PASS (parts run: 7)
INVESTOR VIEW: PASS (cases run: 3)
PAGES: PASS (parts run: 5)
QR SETUP: PASS (parts run: 3)
ROLES FLOW: PASS (parts run: 7)
ROLES TABLE: PASS (cases run: 3)
SECTIONS: PASS (cases run: 2)
SECURITY FLOW: PASS (parts run: 7)
SERVED PORTAL: PASS (parts run: 2)
SIGNIN FLOW: PASS (parts run: 6)
TOTP FRAME: PASS (parts run: 2)
WORKSPACE SERVER: PASS
```

## Guide bytes

| Guide | Before | After | Change | Limit |
|-------|--------|-------|--------|-------|
| Sponsor | 46,754 | 47,114 | +360 | +360 net, 48,000 |
| Investor | 15,618 | 15,738 | +120 | +500 |

- The sponsor guide also carries the investor entries, so both new entries count against its +360.
- The first draft measured +597, so both entries were trimmed to fit.
- `console-security` is now an entry. Its skip line was removed.
- The new investor `security` route has an entry.

## Claims shown, with evidence (assets/js/security-facts.js)

| Claim | Audience | Evidence |
|-------|----------|----------|
| Console sign-in = password + authenticator code | sponsor | auth-twostep::side doors, ::set up and sign in; auth-reset::two-step not skipped |
| Investors can turn on two-step | both | auth-twostep::investors; checks/investor-signin.js:two-step |
| Own sign-in and role, checked on every request | both | roles::walk, ::each role; workspace-investor::nobody else |
| Bank and taxpayer numbers encrypted at rest (AES-256-GCM), key apart | both | workspace::tracer, ::minimization; invitations::encryption at rest; backup::keys apart |
| Change log shows any later alteration | both | auditlog::chain, ::tamper; workspace::log only grows |
| How long records are kept (table) | both | invitations::automatic purge; auth::timeouts; workspace::versions; closing::purge |
| No taxpayer, bank number or password by email | both | emails-security::guard; emails-guard::no sensitive data in any render |
| Anyone can report a problem (disclosure page) | sponsor | pages::security.txt; checks/pages.js:txt |

Retention rows, each with its own test:
- submissions;
- invitations;
- outbox;
- sessions;
- reset links;
- team links;
- versions;
- change log;
- closed portal (backups age out within 12 months: backup::prune keeps 12 monthly).

Left off:
- LATER (HTTPS only; the restore drill). These wait for 15-11 and a real deployment.
- Failed sign-in counts (no test, above).

Contact: "To be confirmed" (C-13). No static .well-known/security.txt is written. When the owner gives the address:
`node server/tools/security-pages.mjs --txt --contact mailto:<addr> --expires <ISO date> --url https://<host>`.

## What was built

- **security-facts.js** (UMD, pure): CLAIMS, LATER, RETENTION, DISCLOSURE (the seven parts of 6.3) and CONTACT.
  - The good-faith legal promise shows "To be confirmed with counsel".
  - The response times: answer within 3 business days; 90 days before publishing. "No reward money" is stated.
- **security-pages.mjs** writes the two static pages: no script, the font, token, base and diy stylesheets, a link to
  each other and to portal.html.
  - `--verify` checks the pages against the facts.
  - `--facts` and `--root` are options added for the check.
  - `--txt` uses 15-13's buildSecurityTxt and refuses unless all three values are valid.
- **portal.js**:
  - `NS.views.security`: "How <firm short name> protects your account", the 'both' claims, the investor retention
    rows, and "To report a security problem, contact <firm support email>". No platform name.
  - The footer's legal line gains "· Security".
  - Both exist only when security-facts.js is loaded (diy.html and portal.html). index.html (managed) is unchanged.
- **diy.js**: the sign-up page's footer gains "Security" and "Report a security problem" links.
- **diy.html and portal.html**: one script line each, before portal.js.

## Deviations

- The footer link is `<a href="#security">`, not a data-action. The portal's routes are hash addresses, and no
  generic route action exists.
- The banned scan applies P6 VENDORS (which holds the platform's name) to security.html and disclosure.html only
  after taking out "Carrow & Vale". Those pages are meant to carry the platform's brand. The investors' page is scanned
  with the name kept, so the platform's name fails there.
- The evidence part treats a test name as matching the full test title or the part of the title before its first
  ':' (for example `auditlog::tamper`, as the plan writes it).

## Screenshots (SCRATCH/exec-15-10/shots)

- security-desktop.png, security-phone.png
- disclosure-desktop.png, disclosure-phone.png
- investor-security-phone.png, investor-security-phone-end.png

## Commits (wip/15-10)

- 5d89187 RED sync, evidence
- 12e703e GREEN tracer
- a2799c1 RED banned, open, txt
- d4c21a3 full pages
- a61f107 PAGES 5/5
- a9ec37c guide
