---
phase: 15-security
plan: 19
status: built; waiting on the owner's scan
branch: wip/15-19 (from origin/wip/main-with-15-20, b7ecb9bc)
---

# 15-19 SUMMARY: the two-step set-up QR code

## Failures and open items first
- **Full gate15.sh not run.** Task 3's verify asks for `GATE_EXIT=0` from the full phase gate (reference gate plus phases 08-14). The orchestrator's build-session rule is speed first, with no full gate. Instead, every phase 15 check was run on this tree (results below). So Task 3's automated verify line has **not** been met as written.
- **ROLES TABLE: FAIL (cases run: 3) - pages**: "console-closed has no row and is not in DEFAULT_PAGES". The base commit b7ecb9bc gives the same FAIL, so it comes from 15-20's console-closed page, not from this plan. The fix belongs to 15-20 or the orchestrator and is not made here.
- **CSP PAGES: FAIL (parts run: 4) - console-webkit, portal-webkit**: WebKit is not installed here, so both WebKit parts are NOT RUN (the orchestrator's decision, as for 15-06 and 15-18). The Chromium parts pass (17 PASS lines).
- **QR SETUP phone part ran in Chromium with the iPhone profile, not WebKit** (one NOTE line). Safari is covered by the owner's iPhone check.
- **No independent QR decoder exists in this container**: none is installed, and installing one is not allowed. The check proves that the drawn matrix equals the encoder's matrix for the exact server address. Only the owner's scan with a real authenticator app (human check below) proves that the code scans.
- **The package has no licence file.** The tarball holds no LICENSE, though its package.json and qrcode.js's header say MIT. LICENSE is therefore the MIT text from the project's GitHub repository, fetched from raw.githubusercontent.com and pinned in SHA256SUMS. This follows the same precedent as pdfwrite's LICENSE-fonts.txt.

## Owner's approval (Task 2)
Task 2 was not asked again. The owner's decision is already on record, word for word, in 15-CONTEXT.md D-05 (owner decisions 2026-11-26): "the QR library qrcode-generator 2.0.4 (MIT) is allowed, pinned to that exact version and file hash, checked into the repo, never fetched at run time (15-19)." That decision was treated as the approval, and SOURCE.txt records it. If the orchestrator does not accept D-05 as the Task 2 answer, revert commit 579947e1. That leaves the typed key only, which is complete on its own.

## Verify lines (verbatim)
Task 1: `TASK1-VERIFY-OK` (base-commit.txt, facts.txt with the integrity comparison, red-1.txt FAIL lines, nothing vendored or installed)
RED (red-1.txt): `QR SETUP: FAIL (parts run: 3) - matrix, phone, preview`
GREEN (green-1.txt): `QR SETUP: PASS (parts run: 3)`
Task 3 parts:
- `(cd assets/vendor/qr && sha256sum -c SHA256SUMS)` → `qr.js: OK`, `LICENSE: OK`
- qr.js below its header equals the inspected qrcode.js → `BODY-SAME`

Every phase 15 check on this tree (last lines):
```
INVESTOR VIEW: PASS (cases run: 3)
CLOSING FLOW: PASS (parts run: 3)
ROLES TABLE: FAIL (cases run: 3) - pages          (same FAIL on base b7ecb9bc)
CSP PAGES: FAIL (parts run: 4) - console-webkit, portal-webkit   (WebKit not installed: NOT RUN)
SECTIONS: PASS (cases run: 2)
SERVED PORTAL: PASS (parts run: 2)
SECURITY FLOW: PASS (parts run: 7)
WORKSPACE SERVER: PASS (parts run: 7)   (preview-same rerun with P15_BASE = base worktree: PASS (parts run: 1); the first run lacked a base tree)
TOTP FRAME: PASS (parts run: 2)
SIGNIN FLOW: PASS (parts run: 6)
ROLES FLOW: PASS (parts run: 7)
QR SETUP: PASS (parts run: 3)
```
Server tests: not run, because no server file changed (0 server tests in this plan).

## Facts of the vendored file
- qrcode-generator 2.0.4, tarball https://registry.npmjs.org/qrcode-generator/-/qrcode-generator-2.0.4.tgz
- Registry integrity sha512-mZSiP6RnbHl4xL2Ap5HfkjLnmxfKcPWpWe/c+5XxCuetEenqmNFf1FH/ftXPCtFG5/TDobjsjz6sSNL0Sr8Z9g== = downloaded tarball (MATCH)
- package/dist/qrcode.js: 56,694 bytes, SHA-256 79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c. Its code makes no fetch, XHR, eval or document access. The package has no install scripts (scripts: test only) and no dependencies. Maintainer kazuhikoarase; first published 2014-11-26, last 2025-08-07.
- assets/vendor/qr/qr.js = one header line + that file; SHA-256 4ab55e903491f5cc0697173f3a9b10d179dbf834283bf4b68219aea0920f5687
- LICENSE SHA-256 3a850fa5f08101db6f40676c2786e10bd2cd5fff7b12ffdf1e0c434d4e49d90c

## What was built
- assets/vendor/qr/: qr.js, SOURCE.txt, SHA256SUMS, LICENSE.
- assets/js/signin.js, set-up screen:
  - At 641 px wide or more, an SVG QR code of the otpauth address is drawn under the key row (level M, type number automatic, 4-module quiet zone, 168 px), with 'Scan this code with your authenticator app, or type the key.'
  - Under 641 px, 'Show a QR code instead' sits under the key and draws the code below it.
  - The encoder is loaded on first use by a script element from ../vendor/qr/qr.js, the path next to signin.js. If it cannot load, nothing more is shown.
  - The drawn code is cleared when two-step is turned on.
- checks/qr-setup.js (3 parts). The matrix is read back by painting the drawn SVG into a canvas and sampling each module, then compared with the matrix the vendored qr.js gives in Node. The check also pins the inspected file's SHA-256.

## Deviations
- The full gate15 was replaced by the phase 15 checks (see Failures).
- LICENSE comes from the GitHub repository, not the package (see Failures).
- The phone part uses Chromium with the iPhone profile (WebKit is absent).
- No CSS file was edited. The QR row reuses the existing `.sg-keyrow` class (the plan's file list has no CSS).

## Screenshots
SCRATCH/exec-15-19/shots/: qr-desk-setup.png, qr-phone-setup.png, qr-phone-qr.png, qr-preview-setup.png

## Human check still owed (not done)
On a computer, the owner opens the console's two-step set-up and scans the QR code with the phone's authenticator app. The app must add the account under the firm's name, and its code must be accepted. Nothing here is ready until that check passes.
