---
phase: 06-onboarding-forms-w-9-and-w-8-collected-in-the-investor-onboa
plan: 14
status: built (Task 2); Task 1 not built (dropped by owner decision D-07)
base: df649693d82d8cc5c2a891312c3f45f1537d9bad
branch: wip/06-14
---

# 06-14 SUMMARY: the firm's drawn mark on the investor's device (server mode)

## Failures and gaps first

1. **Task 1 (committed amount in the snapshot) was NOT built.** 06-CONTEXT.md D-07 (owner, 2026-11-16) says: "plan 06-14's server-mode committed-amount part is dropped". Plan 06-11 replaced the Regulation A figures and limit with an attestation and removed `NS.eligibility.committedCents`, so the device has no $12,000 limit to warn against. No `holding` part, no `existing.committedCents`, no change to part `clean`'s key list. Task 1's verify line was not run.
2. **Owner MEASURE: FAIL, stale pins.json backup.** `FAIL hashes: pins.json (pinned values, without the explained list) differs from its recorded hash (now 8eae05dacb15)` then `MEASURE: FAIL`. The hash check stops the run, so the walkA, walkB, walkC and leak rows did **not run**. This is the known stale backup copy from origin/reader-data, not caused by this plan; not faked.
3. **The plan's expected counts are stale (later plans added parts and cases), so the verify's exact greps do not match:**
   - `SERVER MODE: PASS (parts run: 10)` expected; measured `SERVER MODE: PASS (parts run: 16)` (15 parts already on base + `logo`; no `holding`, see 1).
   - `STATUS FLOW: PASS (parts run: 28)` expected; measured `STATUS FLOW: PASS (parts run: 26)` (status-flow.js not changed by this plan; the base count).
   - `FORMS FLOW: PASS (cases run: 2)` expected; measured `FORMS FLOW: PASS (cases run: 34)` (not changed by this plan).
   No check was loosened. The verify command as written exits non-zero on these lines and on MEASURE.

## Verify lines (Task 2's gate, run once on code commit 5e0ea969; outputs in SCRATCH/exec-06-14/)

```
server.txt:   # tests 633 / # pass 633 / # fail 0      (includes this plan's 4 new tests)
math.txt:     STATUS MATH: PASS (cases run: 13)
maps.txt:     FORM MAPS: PASS (forms run: 3)
forms.txt:    FORMS FLOW: PASS (cases run: 34)
status.txt:   STATUS FLOW: PASS (parts run: 26)
srvmode.txt:  SERVER MODE: PASS (parts run: 16)
persons.txt:  TWO PERSONS: PASS
owner.txt:    FAIL hashes: pins.json (pinned values, without the explained list) differs from its recorded hash (now 8eae05dacb15)
              MEASURE: FAIL
signing (phase 4) base vs plan: 75 PASS / 0 FAIL each; NEW FAIL in signing: []
record  (phase 5) base vs plan: 40 PASS / 0 FAIL each; NEW FAIL in record: []
```

Tracer-style run after the code: `server/test/invitations-gaps.test.mjs` `# pass 4 / # fail 0`; `server-mode.js --only logo,clean,existing` → `SERVER MODE: PASS (parts run: 3)`.

## RED runs (before the code, on commit "test(06-14): RED ...")

Server test:
```
not ok 1 - firm.mark { type wing, letters KB, plate false } is kept and reaches the investor’s snapshot
not ok 2 - a known-shape mark is kept exactly; current mark names and plate true too
# pass 2
# fail 2
```
(the two drop cases pass on the base trivially: the base keeps no mark at all)

Server-mode part logo:
```
FAIL logo logo: the snapshot’s firm carries the drawn mark { type wing, letters KB, plate false } and no image :: {"logo":""}
FAIL logo logo: the device’s header draws the same mark as local mode (the lockup’s SVG body), with the firm’s name, not letters alone
  (device drew the cartouche with letters KB; local mode draws the wing, now drawn as chevrons)
SERVER MODE: FAIL (parts run: 1) - logo
```

## What was built

- `assets/js/invitations.js` firmOf: when the tenant's logo is not an uploaded image, the firm object gains `mark: { type, letters, plate }` (lower-case type, 1-3 letters/digits). Image logos travel as before. The invitation email's logo is unchanged.
- `server/lib/invitations.mjs` cleanFirm: keeps `mark` only when type matches `^[a-z]{1,20}$`, letters `^[A-Za-z0-9]{1,3}$`, plate is a boolean; anything else is dropped, never refused (T-06-32).
- `assets/js/onboarding.js` logoFrom: no image logo → uses `firm.mark`; a type brand.js does not know (neither MARKS nor OLD) is drawn as the monogram; markBody escapes the letters.
- `server/test/invitations-gaps.test.mjs` (new): kept and round-tripped to the snapshot; current names and plate true; 15 bad shapes dropped without failing the invitation; image logo unchanged.
- `checks/server-mode.js` part `logo`: Kestrel Bay sample (wing, KB) invited in server mode; the device header's SVG (browser-serialized) equals the local-mode lockup's SVG, name "Kestrel Bay", no image; then an uploaded PNG logo → snapshot has the image and no mark, the device header shows the image; no script errors; nothing external.

## Screenshots for the owner

- `SCRATCH/exec-06-14/shots/server-mode__logo__logo-device.png`: investor's device, welcome screen; header shows Kestrel Bay's mark (chevrons) with the name.
- `SCRATCH/exec-06-14/shots/server-mode__logo__logo-image-device.png`: firm with an uploaded image logo; header shows the image.

## Deviations

- Task 1 dropped (D-07), see Failures 1.
- Phase 18 note: brand.js now has 24 marks; the sample's stored `wing` maps to `chevrons` through brand.js OLD. The check compares the drawn SVG, so it follows whatever brand.js draws locally. The server's rule (any lower-case type) accepts both old and new mark keys.
- No files outside the plan's list were changed.
