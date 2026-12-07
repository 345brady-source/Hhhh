---
phase: 14-portal-messaging-and-data-room
plan: 07
subsystem: the e-signed NDA as a per-room option, and the 506(b) sign-up link wording (self-serve edition)
status: built; Task 3's verify fails as written (the full gate14.sh was not run, by order); every step it greps for passes on its own
requires: [NS.dataroom, dataroom-ui.js (14-06), NS.esign (makeEnvelope, makeSigner, applyTemplateFields, send, signHTML, onSigned), NS.record]
provides: [NS.esign.prospectEnvelope, NS.esign.embedSigner, NS.esign.embedSignerAfter, setNda/agree mode 'esign', checks/nda-esign.js (5 parts), DATAROOM MODEL case esign]
key-files:
  created: [.planning/phases/14-portal-messaging-and-data-room/checks/nda-esign.js]
  modified: [assets/js/esign.js, assets/js/dataroom.js, assets/js/dataroom-ui.js, assets/js/diy.js, assets/js/record.js (outside the list, see failure 2), checks/dataroom-model.js]
base_commit: dee9a26661873f788ec65bcbd5b860386ced5282
branch: wip/14-07
---

# Phase 14 Plan 07: the e-signed NDA and the 506(b) sign-up link, Summary

Nothing here is ready until the owner has checked it on his phone (plan 14-11).

## Failures first

1. **Task 3's verify fails as written: the full gate14.sh was not run** (orchestrator's standing order). `gate.txt`
   does not exist, so the command exits non-zero. Every step it greps for was run on its own (Evidence): NDA ESIGN 5/5,
   DATAROOM FLOW 8/8, DATAROOM MODEL 14/14, server 669/669 (`server/` is byte-identical to base, so
   `server tests 669 = base 669 + 0`). Phases 3 to 13's checks (which share esign.js, record.js and diy.js) were NOT run.
2. **Edits outside the single esign.js block and outside the plan's file list.** A signer with no investor record broke
   existing code in four places; each fix applies only to role 'prospect':
   - esign.js `ROLE_LABEL` gains `prospect: 'Prospect'`. Without it Finish threw `Cannot read properties of undefined
     (reading 'toLowerCase')` in applySignature's log line, after the envelope was already marked completed, and the
     room never opened (found in the first GREEN run).
   - esign.js `actorFor` names a prospect '(prospect)' (it would have said '(countersigner)' in the envelope history).
   - esign.js signHTML's `preview` and `mayAct` recognise the prospect on the room page (`prospectHere`, in the block).
     Without them the room page was an "investor preview": the consent box and fields were disabled.
   - record.js (not in the plan's list): `ROLE` gains `prospect: 'Prospect'` and the actor pattern accepts `(prospect)`,
     so the certificate of completion names the prospect as "Prospect" and ties the history lines to them. Part sign
     checks this.
3. **RED was not taken against the new code for three items.** `noinvestor` passed on its first run (Task 1's code
   already keeps the prospect out of investor records). The model case `esign` and part `managed` were RED only when run
   against the base tree's files (the current check file run inside the unpacked base tree), shown below.
4. **The test template is stored in the page, not made through the E-sign page.** Phase 3's checks make no templates;
   phase 5's flow.js stores one in `NS.ops.files` and `ws.esignTemplates`, and this check does the same.
5. **Found and fixed during the build:** after signing on the phone the page stayed scrolled where Finish was, so the
   documents were off screen (screenshot seen). The room page now returns to its top after signing; part sign checks
   `scrollY === 0`. Also the check's first version did not redraw after storing the template (check fix).

## Open item (not done; needs a decision)
- `roomRecord` writes `nda/<version>.txt` for every NDA version; for an e-signed version the text is '' (the NDA is the
  template PDF), so the export holds an empty file for it. Left unchanged.

## Evidence (all in SCRATCH/exec-14-07)

### RED
red-1.txt:
```
FAIL template the NDA section offers 'Click to agree' and 'Sign with e-signature'
FAIL template 'Click to agree' is the default
FAIL template ran to the end :: locator.scrollIntoViewIfNeeded: Timeout 30000ms exceeded.
FAIL sign ran to the end :: locator.scrollIntoViewIfNeeded: Timeout 30000ms exceeded.
NDA ESIGN: FAIL (parts run: 2) - template, sign
```
red-2.txt (parts noinvestor, signup; then the model case run inside the base tree):
```
FAIL signup 506(b): the hint tells the firm to send the link only to people it already knows, by personal email :: Share this link in your offering emails or on your website. ...
FAIL signup 506(b): the hint says not to post it publicly (general solicitation) and names the data room :: ...
FAIL signup 506(b): the hint is marked 'To be confirmed' and keeps the verification sentence :: ...
FAIL signup 506(b): the dialog has no 'website' wording :: ...
NDA ESIGN: FAIL (parts run: 2) - signup
--- model case esign, current check file run in the base tree (base dataroom.js) ---
FAIL esign an e-signed NDA with no template is refused: 'Choose the NDA template to be signed.' :: Add the NDA text.
FAIL esign ran to the end :: Error: Add the NDA text.
DATAROOM MODEL: FAIL (cases run: 1) - esign
```
red-3.txt (part managed, the current check file run inside the base tree):
```
FAIL managed NS.esign's export names differ from the base tree's only by prospectEnvelope, embedSigner and embedSignerAfter :: {"added":[],"gone":[]}
FAIL managed index.html: NS.esign.embedSigner exists :: undefined
FAIL managed the only page that calls NS.esign.embedSigner is the room page (dataroom-ui.js) :: []
NDA ESIGN: FAIL (parts run: 1) - managed
```

### Task 1 verify (the plan's command, exit 0)
```
PASS sign no script error in the browser
PASS sign no request outside the page's origin
NDA ESIGN: PASS (parts run: 2)
VERIFY1_EXIT=0
```
### Task 2 verify (the plan's command, exit 0)
```
PASS selfcheck an empty --case list exits 1 with a FAIL line
DATAROOM MODEL: PASS (cases run: 14)
PASS signup 506(c): the dialog's markup equals the base tree's byte for byte
PASS signup 506(c): no script error on either tree
NDA ESIGN: PASS (parts run: 4)
VERIFY2_EXIT=0
```
### The steps Task 3's verify greps for, run on their own (not through gate14.sh)
- nda-esign-full.txt: 63 PASS, 0 FAIL. `NDA ESIGN: PASS (parts run: 5)`
- dataroom-flow-full.txt: 154 PASS, 0 FAIL. `DATAROOM FLOW: PASS (parts run: 8)`
- dataroom-model.txt: 172 PASS, 0 FAIL. `DATAROOM MODEL: PASS (cases run: 14)`
- server.txt: `# tests 669`, `# pass 669`, `# fail 0`. No server file changed (base 669).

Screenshots (390x844, touch): `exec-14-07/shots/nda-esign-consent-390.png` (the consent screen inside the room page),
`nda-esign-signing-390.png` (the NDA with Sign, the guide with Back, Start, Finish), `nda-esign-room-390.png` (after
signing: the documents at the top of the page). I looked at all three: nothing runs off the side.

## What was built
- **esign.js block (after embedAfter, plan 14-07 comment)**, for plan 14-12:
  - `prospectEnvelope(ws, { templateId, prospect: { id, name, email }, roomId, by })`: an envelope from the template
    with one signer `{ name, email, prospectId, roomId, role: 'prospect' }` (no investorId) taking the template's
    Investor fields; `env.room = { id, prospectId }`; sent quietly; throws (and removes the envelope) if it cannot be
    sent. Completing it adds no `ws.docs` entry (no signer has an investor id) and touches no investor. It is listed on
    the E-sign page under its title.
  - `embedSigner(envId, signerId, back)`, `embedSignerAfter(envId, signerId)`: as embed/embedAfter, by signer id. The
    prospect gets the full consent screen (never recordConsent).
- **dataroom.js**: `setNda(ws, roomId, { mode: 'esign', templateId, title, version, by, at })` (version = the
  template's SHA-256; a change of mode is always a new version); `agree(..., { mode: 'esign', envelopeId, name })`
  accepted only for a completed envelope of this room and prospect made from the NDA in use; a click assent to an
  e-signed NDA (and the reverse) is refused. `agreed()` also requires the assent to be given after the NDA in use was
  set, so switching back to an earlier NDA asks again. verify() checks mode and template id of e-signed versions.
  Change log: 'NDA signed'.
- **dataroom-ui.js**: the console's NDA section has 'How prospects agree' with 'Click to agree' (default) and 'Sign with
  e-signature' (template choice and 'Use e-signature', or 'Add an NDA template on the E-sign page first.'); back to
  click opens the text form with the last click-through text. The room page in e-sign mode shows 'Review and sign the
  NDA', makes the prospect's envelope once, draws embedSigner in the page with Back; `NS.esign.onSigned` records the
  assent and the documents show. The console row shows 'NDA signed <date> · Signed NDA' (link to the envelope).
  'Download this agreement' gives the signed PDF for an e-signed assent.
- **diy.js**: for a 506(b) offering the sign-up link hint is the plan's sentence with 'To be confirmed', followed by the
  existing verification sentence; every other offering's dialog is unchanged (part signup: byte-identical to base).

## Commits (wip/14-07)
- 99a8003b test(14-07): RED NDA ESIGN parts template and sign
- 85ebca68 feat(14-07): e-signed NDA per room (esign.js block, dataroom.js, dataroom-ui.js, record.js)
- 3dfeabd2 test(14-07): RED NDA ESIGN parts noinvestor, signup; DATAROOM MODEL case esign (14 cases)
- b6c06058 feat(14-07): 506(b) sign-up link hint
- 486ac43a test(14-07): NDA ESIGN part managed
- (this SUMMARY)
