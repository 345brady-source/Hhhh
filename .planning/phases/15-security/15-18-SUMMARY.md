---
phase: 15-security
plan: 18
status: blocked (WebKit parts of CSP PAGES cannot run on this machine); everything else built and passing
base: 7e27ca9873996b95bd93a2a76c961a3aad18851d
branch: wip/15-18
requirements: [SE-09, SE-14]
---

# 15-18 Summary: the server's HTTP rules (SE-09, W-04 to W-07)

Not ready and not done. It is not called done until the WebKit parts run and the owner has checked it.

## Failures and blockers first

1. **CSP PAGES ends FAIL on its two WebKit parts.** WebKit is not installed on this machine. Only Chromium is installed,
   and the rules forbid `playwright install`. Both parts fail on the line "WebKit starts on this machine" and are not
   skipped. Phase 15-06's `served-portal.js` had the same limit and dropped WebKit by an orchestrator decision. This plan
   needs either the same decision or a machine with WebKit. Last lines of the run on the real policy:
   ```
   PASS portal-chromium investor pages (chromium, 390 x 844, touch): 0 securitypolicyviolation events
   PASS portal-chromium investor pages (chromium, 390 x 844, touch): no page error
   FAIL console-webkit WebKit starts on this machine :: browserType.launch: Executable doesn't exist at /opt/pw-browsers/webkit-2359/pw_run.sh
   FAIL portal-webkit WebKit starts on this machine :: browserType.launch: Executable doesn't exist at /opt/pw-browsers/webkit-2359/pw_run.sh
   CSP PAGES: FAIL (parts run: 4) - console-webkit, portal-webkit
   ```
2. **Full phase gate (gate15.sh): NOT RUN.** It cannot end `GATE_EXIT=0` while CSP PAGES fails on WebKit. The orchestrator
   also said not to run the full reference gate. I ran the steps Task 3's verify greps for:
   - The CSP PAGES check itself (above).
   - The server count: 665 = base 659 + 6.
   - Every other phase 15 check (below).
3. **Two server test files outside the plan's list were changed** (`server/test/auth.test.mjs`,
   `server/test/auth-gate.test.mjs`). They broke only because of the plan's intended change: an unlisted Origin is now
   refused by CORS before the sign-in layer sees it.
   - `auth-gate.test.mjs` csrf: `https://evil.example` still gets 403, but the body is now
     `{ error: 'Origin not allowed' }` instead of `'This request was refused.'` (2 assertions).
   - `auth.test.mjs` https cookie: three GETs sent the test's default Origin `http://127.0.0.1` to a server whose
     PUBLIC_URL is `https://portal.example`. With no PORTAL_ORIGIN that origin used to get `*`; now it gets 403. They now
     send the server's own origin.
   - No status code or rule in those tests was loosened.
4. **The phase 01.4 checks needed more than one line each.** In `server-read.js` and `mixed-boxes.js` the server starts
   before the check's page, so the page's origin is not known yet. Each file now has a `PAGE_ORIGIN` variable, set right
   after `H.start()` in `upload()`, and a getter for `PORTAL_ORIGIN` that the server reads on each request.
   `intake-server.js` starts its browser first: `PAGE_ORIGIN` is set in `browser()`, and both env lines take it.
5. **Test data restored:** `mixed-boxes.js` first printed `NOT RUN: the public agreement b005 is missing`. The setup does
   not extract `edgar/`. I extracted the six public EDGAR documents the check names (b005, a014, a031, a015, a074, a033)
   from origin/reader-data into SCRATCH/edgar. They are public filings, not committed.

## Verify lines (verbatim)

**Task 1:** RED `red-1.txt`: `# tests 1` / `# pass 0` / `# fail 1` (expected `nosniff`, actual undefined).

The verify passed. t1.txt:
```
# tests 1
# pass 1
# fail 0
```
help.txt:
```
# tests 20
# pass 20
# fail 0
```

**Task 2:** RED `red-2.txt`: `# tests 6` / `# pass 3` / `# fail 3` (cors, evicting counters, own pages).
- headers and proxy rules already passed: Task 1's code already covered them.
- proxy address is Task 1's own test.

The verify passed (`VERIFY2=0`). t2.txt, over headers, core, invitations and review-round2:
```
# tests 41
# pass 41
# fail 0
```
The phase 01.4 parts, run with fakes through heavy.sh:
```
q-server-read.txt:   SERVER READ: PASS     (--only api)
q-intake-server.txt: INTAKE SERVER: PASS   (--only api)
q-mixed-boxes.txt:   MIXED BOXES: PASS     (--only mixed)
```

**Task 3:** RED `red-3.txt` (`--part console-chromium --policy` stand-in `default-src 'self'; script-src 'self'`):
```
FAIL console-chromium console (chromium, 1280 x 800): 0 securitypolicyviolation events :: [{"directive":"script-src-elem","blocked":"inline",...
CSP PAGES: FAIL (parts run: 1) - console-chromium
```
The full server suite (`all.txt`):
```
# tests 665
# pass 665
# fail 0
```
That is base 659 (measured on 7e27ca98 in this run) + 6.

Real policy, Chromium:
- Console: 23 menu pages and one PDF in the in-page viewer, 0 violations and 0 page errors.
- Investor: 6 pages at 390 x 844 with touch, the document opened from Documents, 0 violations and 0 page errors.
- `pages.mjs` and the pages are unchanged; no violation needed a fix.

Other phase 15 checks on this tree:
```
INVESTOR VIEW: PASS (cases run: 3)
ROLES TABLE: PASS (cases run: 3)
SECTIONS: PASS (cases run: 2)
SERVED PORTAL: PASS (parts run: 2)
TOTP FRAME: PASS (parts run: 2)
WORKSPACE SERVER: PASS
```
WORKSPACE SERVER: 6 parts passed. preview-same needs a base tree, so it was rerun with P15_BASE (a copy of 7e27ca98):
`WORKSPACE SERVER: PASS (parts run: 1)`.

## What was built

- **http.mjs `send()`** adds `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer` and
  `Cross-Origin-Resource-Policy: same-site` unless the caller set them. For a JSON or text/plain answer it also adds
  `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'`. Header names are merged case-insensitively.
- **index.mjs `route()`** sets the same three headers on every answer with `setHeader`, so answers written with
  `writeHead` (pages, downloads, streams) carry them too.
  - It also sets `Strict-Transport-Security: max-age=31536000` when PUBLIC_URL is https.
  - The executor's choice: HSTS is set here, not through `setSecure()` in send. It is the smaller change and covers
    every answer.
- **http.mjs `cors(req, res, allowed, ownOrigin)`:**
  - It never answers `*` and never `Access-Control-Allow-Credentials`; `*` in the list is ignored.
  - A listed Origin is reflected with `Vary: Origin`.
  - With nothing listed, only the server's own origin (PUBLIC_URL's) is answered; anything else is 403
    'Origin not allowed'.
- **index.mjs `clientOf`:** TRUST_PROXY unset or 0 uses the socket's address; 1 to 5 takes the N-th X-Forwarded-For entry
  from the right; fewer entries than N fall back to the socket's address.
- **`rateLimiter`:** a new or renewed address moves to the end of the Map. Past RATE_LIMIT_KEYS (default 10000) the
  oldest is deleted; the Map is never cleared wholesale.
- **/health** warns `PORTAL_ORIGIN "*" is not allowed; list the origins of the portal pages.` when PORTAL_ORIGIN
  holds `*`.
- **The sandbox page and its done page** get
  `default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'`.
- **help.test.mjs:** each asker is now the rightmost entry (`198.51.100.9, <ip>`); it still runs 20 tests.
- **Tests added: +6** (`server/test/headers.test.mjs`): proxy address, headers, cors, proxy rules, evicting counters,
  own pages.
- **`checks/csp-pages.js`:**
  - 4 parts: console and investor, each in Chromium and WebKit.
  - An init script records each `securitypolicyviolation` (directive, blocked URI) and every page error.
  - `--policy <file>` swaps the HTML pages' policy header in Playwright's route, so `pages.mjs` is untouched.
  - Outside hosts are aborted and not counted.
  - It runs with GATE_FRESH=1, so a stand-in run is never kept as a pass.

## Other deviations

- **CORS and the server's own origin.** The plan says the server's own origin is always answered. The existing
  review-round2 test, which the plan says stays unchanged, refuses the server's own origin on the API when
  PORTAL_ORIGIN is set. So the own origin is answered only when nothing is listed, as the plan's frontmatter says
  ("with PORTAL_ORIGIN unset only the server's own origin is answered").
- **/hosted/ pages.** Their headers equal the base tree's plus `Cross-Origin-Resource-Policy: same-site`, from the "every
  answer" rule. They get no policy, as before. The test asserts exactly that set.
- **The console's in-page viewer.** The console's Documents page has no viewer, so the console part opens the PDF with
  `NS.esign.viewPdf`. The investor part opens it from its Documents page (`open-doc`).

## Commits (wip/15-18)

- a42d3191 test: RED proxy address
- b413a0fc feat: client address and security headers
- 81419f7f test: RED headers, cors, proxy rules, evicting counters, own pages
- f977d931 feat: CORS, evicting counters, own pages' policy, `*` warning
- 693bd427 feat: phase 01.4 checks list their origin; the auth tests expect the CORS refusal
- ff817b3b test: the CSP PAGES check
- this summary
