---
phase: 17-crm-connection
plan: 05
subsystem: the sponsor's CRM panel on the self-serve console's Integrations page
status: built; not checked by the owner (nothing of phase 17 is ready before his checks in 17-07)
tags: [crm, hubspot, console, integrations, white-label, phone]
requires: [17-01, 17-02, 17-03]
provides:
  - assets/js/integrations.js crmPanel(ws) after mailPanel; NS.forms crm-connect, crm-settings; NS.actions crm-stop,
    crm-sync, crm-relink, crm-disconnect, crm-forget; NS.changes crm-map
  - assets/js/emails.js BANNED /hubspot/i (PD-22)
  - .planning/phases/17-crm-connection/checks/crm-console.js (8 parts)
  - .planning/GUIDE-PASS.md: the CRM guide line held back (467 bytes)
key-files:
  modified: [assets/js/integrations.js, assets/js/emails.js, .planning/GUIDE-PASS.md]
  created: [.planning/phases/17-crm-connection/checks/crm-console.js, .planning/phases/17-crm-connection/shots-17-05/]
---

# 17-05 SUMMARY: the CRM panel (CRM-01, CRM-03, CRM-11, CRM-14, CRM-15; PD-20..PD-23)

Start tree: origin/wip/17-03 at 2f554ca9 (as the orchestrator's brief named it). origin/wip/17-03 has since moved two
commits on (f9426612, bb8e6116: the crm-map.js accreditation-rule fix of 17-03's failure 2); they are not in this branch.
Base server suite on the start tree: 748 pass, 0 fail. After this plan: 748 pass, 0 fail (+0, as the plan declares).

## Failures and things that went wrong (first)

1. **The first RED run was not clean and was thrown away.** I wrote the panel into integrations.js while it ran against
   the same tree. I stopped it, set the panel code aside, and ran RED again on the untouched start tree (red-1 below).
2. **The first GREEN run: `CRM CONSOLE: FAIL (parts run: 8) - phone, white-label`.**
   - phone: Connect and "Forget this CRM's records" were 40 px tall at 390x844 (the plan asks 44). Fixed in the panel:
     its buttons carry `min-height: 44px` (inline: integrations.js is the plan's only screen file).
   - white-label: a fault of my check, not of the product. The seeded investor had too few fields, so the Investors page
     and the Dashboard threw (console.js:907 and :317 read `inv.onboarding.status`) and #view still held the Integrations
     page. The check now seeds the investor with the fields the console's own invite form gives (console.js addInvestor).
3. **ROLES FLOW first ended `FAIL (parts run: 7) - managed-same`**: `no base tree: set P15_BASE or write the base commit
   to .../exec-15-08/base-commit.txt` (a fresh machine). I wrote this plan's start commit (2f554ca9) there and to
   exec-15-17/base-commit.txt (WORKSPACE SERVER's) and ran ROLES FLOW, WORKSPACE SERVER and the gate again: all pass.
   Nothing was loosened.
4. **The guide line does not fit** (expected by the plan): with it the sponsor guide measured 48,462 of 48,000 bytes and
   help-guide.test.mjs refused it; it is held back in GUIDE-PASS.md (below).
5. PHASE15 HONEST (not in this plan's verify; run once because it walks the owner's screens): `PHASE15 HONEST: FAIL
   (parts run: 6) - sentences, demo-line, no-request, white-label, sizes`. Every FAIL line (10: five parts, desktop and
   phone) is the same one: `the walk reached every screen of the owner's path (29 screens) :: the walk ran to its end:
   frame.evaluate: TypeError: Cannot read properties of null (reading 'click')`, identical to 17-03's failure 4 on its
   start tree: the stale selector outside phase 17 that fix-gate19b fixes on wip/19-integ-w12 (2e4c68f4). Recorded, not
   loosened.

## Verify lines (verbatim)

Task 1 RED (O/red-1.txt, the clean run on the start tree):
```
CRM CONSOLE: FAIL (parts run: 8) - connect-desktop, phone, attention, noserver, tokenmode, white-label, markup
```
(managed-same passed at RED, as the plan allowed: the managed edition never had #iv-crm.)

Task 1 GREEN (O/t1.txt), and the verify's own checks (RED names the seven parts; BANNED has /hubspot/i):
```
CRM CONSOLE: PASS (parts run: 8)
VERIFY1_OK
```

Task 2: free bytes measured first: the sponsor guide is 47,995 of 48,000 on the start tree (5 free). With the bullet:
```
error: 'sponsor guide is 48462 bytes (limit 48,000)'
# pass 28
# fail 1
```
Bullet taken out, rebuilt (`wrote server/lib/help-guide.mjs (81761 bytes)`, `wrote .planning/tools/preview/help-data.js
(guide d1206e903dc7, 76276 bytes)`: byte-identical to the start tree), help-guide + help tests `# pass 29`, `# fail 0`.

Task 2 verify (server suite, the three checks, the phase-17-only gate):
```
SERVER OK # pass 748        (# tests 748, # pass 748, # fail 0; base-tests.txt 748)
es: EMAIL SENDING: PASS (parts run: 7)
rf: ROLES FLOW: PASS (parts run: 7)
ws: WORKSPACE SERVER: PASS (parts run: 7)
GATE ok   CRM ADAPTER
GATE ok   CRM CONSOLE
GATE ok   CRM MAP
GATE_EXIT=0 (phase 17 checks only)
VERIFY2_OK
```

## The guide with fix-gate19a (orchestrator's brief, item 3)

- This tree: sponsor guide 47,995 bytes. origin/wip/fix-gate19a (aa2d2686) alone: 47,999.
- This branch merged with aa2d2686 (`git merge-tree`, no conflict): **47,999 of 48,000** (measured on the merged
  help-guide.mjs). The guide files are untouched by this plan; only GUIDE-PASS.md changed, and its 17-05 section sits
  before "From other plans' SUMMARYs", away from fix-gate19a's section at the end, so the two merge without conflict.
- Held back in .planning/GUIDE-PASS.md under `## 17-05 (CRM, after "Email sending" in \`## console-integrations\`)
  (467 bytes)`, the plan's line word for word (no vendor named).

## Commits (wip/17-05)

- 58b7ff62 wip: the RED check written (saved while RED ran)
- 45cef86a test(17-05): RED (the check unchanged; the commit records the RED line)
- 9667b4bb wip: crmPanel and BANNED /hubspot/i
- bc01c82c wip: 44 px buttons; the check's seed; the Resend exclusion
- ef8bca04 feat(17-05): GREEN, CRM CONSOLE: PASS (parts run: 8), the shots
- d787f0bb docs(17-05): the guide line held back
- (this SUMMARY)

## Screenshots for the owner (.planning/phases/17-crm-connection/shots-17-05/)

Desktop 1280x800 (full page): crm-desktop-1-not-connected, -2-connected-map, -3-syncing, -4-disconnected,
-5-needs-attention. Phone 390x844 with touch (iPhone profile, stored at 2x): crm-phone-1-not-connected,
-2-connected-map, -3-syncing, -4-disconnected. On the phone shots the dark top bar appears part-way down: it is the
fixed header caught by the full-page capture, not the layout.

## Decisions (PD-20..PD-23) as built

- PD-20: not served → one `p#iv-crm-line`: no server 'Connecting your CRM needs your integration server.'; shared token
  'Connecting your CRM needs the portal opened from your integration server, with your own sign-in.' No request, no
  vendor name (noserver, tokenmode parts).
- PD-21: the crm-* keys take app.js's default 'operate' rule; no app.js change.
- PD-22: BANNED gains /hubspot/i.
- PD-23: every panel call goes through NS.session.api and retries a 401 'fresh' once after confirmPassword()
  (attention part: the stale sign-in connects after the password).

## Deviations and what the plan did not foresee

1. **'Start syncing' also asks for a run now (POST /v1/crm/sync {}).** PUT /v1/crm/settings starts no run (17-01: "nothing
   is sent by this plan"), and the server's own touch waits touchMs (5 s) only after a workspace save; the plan's
   "within 5 s" after Start syncing needs the run asked for.
2. **The panel reads the status and log again 2 s after Start syncing, Sync now and Link again** (the run is in the
   background; without it the log would show nothing new until the page is opened again).
3. **NS.changes['crm-map']** (not in the plan's list of actions and forms): keeps the person's pipeline and stage choice
   across renders; choosing another pipeline starts from its suggested stages. Default 'operate' rule.
4. **The 'Sync now' toast says "Sync started."** The plan expects a toast but gives no words.
5. **Needs attention**: the attention line and the Access key field (and Disconnect) are shown; the "Connected to ..."
   line is not, since the CRM no longer accepts the key. The map is hidden until a working key is pasted.
6. **The confirm dialogs** use the plan's sentences split into a heading and a line: 'Disconnect your CRM?' / 'The access
   key is deleted now; what was synced stays in HubSpot.'; 'Forget what this portal sent to your CRM?' / 'Links and the
   sync log are deleted here; nothing is deleted in HubSpot.' (The dialog is outside #iv-crm; it is part of the served
   panel's own flow, and the plan's own words put the vendor's name there.)
7. **"Link again"** shows only on the newest log entry of a removed record, and only while connected.
8. **The sync log's field names** are the CRM's property names as the server logs them (email, firstname, dealname, ...).
9. **"Forget this CRM's records"** shows once disconnected while the server still holds the account or a last run.
10. **The check's white-label scan of the Investors page leaves out one line: exactly "Resend"**, the portal's own button
    to send an invitation again. lib17.vendorHits uses emails.js BANNED, whose /\bresend\b/i is there for the mail
    company of that name. Nothing else was left out; every other page and the toast are scanned in full.
11. **The S scratchpad path** hard-coded in the plan's verifies, phase 6's lib.js and gate17.sh does not exist here. S is
    this session's scratchpad (O = S/exec-17-05); the old path is a link to it so the checks' vendor folder and heavy.sh
    resolve; the four public npm packages of build-session.md fetched into S/vendor (the reader-data extract was not
    made: not needed, and it holds confidential files).
12. Screenshot location: the check writes to <P6_OUT>/shots (run with P6_OUT=O, so O/shots); copied into the repository
    at shots-17-05/ (phone shots scaled to 2x to keep the repository smaller).

## Not done here (by the plan)

- The guide line itself (held back; one guide pass adds it when there is room).
- 17-04's "Download CRM file" beside #iv-crm-line; 17-06's leads; the owner's live run and checks (17-07).

Nothing here is ready before the owner has checked it.
