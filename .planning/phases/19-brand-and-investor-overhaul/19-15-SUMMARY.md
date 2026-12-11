---
phase: 19-brand-and-investor-overhaul
plan: 15
status: built; Task 1 verify exit 0; Task 2 verify exit 1 only because SLOPLINT19 is NOT RUN (Hallmark missing); owner check pending
requirements: [BR-22, BR-14, BR-21, BR-24, BR-25]
base_commit: 0161236 (origin/wip/19-integ; server tests at base: # pass 711; this plan adds none, no server file changed)
key-files:
  created: [.planning/phases/19-brand-and-investor-overhaul/checks/seeit19.js]
  modified: [assets/js/preview19.js, assets/css/preview19.css]
---

# 19-15 SUMMARY: See it across the portal, and Preview as an investor

Owner check pending. Nothing here is ready until the owner has checked it on his iPhone (19-25).

## Failures and what was not run (first)
1. **SLOPLINT19: NOT RUN (sloplint.mjs missing).** Hallmark is not installed in this container. The orchestrator runs
   `bash checks/sloplint19.sh assets/css/preview19.css`. The file uses tokens only, apart from the 44px target floor and the
   frame sizes 1280x960 and 800x600. Task 2's verify exits 1 only because of this line.
2. **The plan's iframe design cannot work on a served portal as written (plan gap, worked around; needs a ruling).** The
   served page's policy has `frame-ancestors 'none'` (phase 15 SE-09, T-15-27, asserted by server/test/pages.test.mjs:158
   and serve.test.mjs:37), so the browser refuses a same-origin iframe of the portal page. Allowing it is not just
   `frame-src 'self'`, which the plan relied on. I did **not** change the server policy. On a served page, each preview frame
   is instead an empty same-origin document. The page's own HTML (a GET of the page) is written into it, with
   history.replaceState giving it the preview address. It runs under the parent page's own policy, which is unchanged.
   The browser preview frames the page by its address, as planned. Proven by part readonly (served): no write call and the
   stored workspace byte-identical. Proven only in Chromium.
3. **The Data room tile shows "This page is not available."** The data room page opens only from a prospect's link. The
   themed data room tile is 19-20's (plan's start-tree limit).
4. **WebKit: NOT RUN.** One NOTE line. Chromium with the iPhone 13 profile stands in.

## Verify lines (verbatim)
RED (start tree 0161236, $O/red-1.txt):
```
PREVIEW19: FAIL (parts run: 7) - grid, open, preview-as, readonly, live, email, floors
```
Task 1 (exit 0):
```
PREVIEW19: PASS (parts run: 4)
```
Task 2 (exit 1, SLOPLINT19 only; 118 PASS lines, 0 FAIL in PREVIEW19):
```
NOTE WebKit not run: Chromium with the iPhone profile stands in; the owner's iPhone check covers Safari
PREVIEW19: PASS (parts run: 7)
MANAGED SAME 19: PASS (parts run: 4)
SLOPLINT19: NOT RUN (sloplint.mjs missing)
SHOTS19: PASS (screens: 2)
```

## What was built
- **Preview mode** (preview19.js). A page opened with `?preview19=1&as=<investorId|new>[&go=activate][&thumb=1]#<route>`
  takes the framing page's in-memory workspace as a copy and applies tenant.draft to it (fields by dot path, pages, custom,
  template, offering pictures). It shows the copy as the chosen investor, or as a visitor not signed in for `new`.
  It refuses every write:
  - NS.workspace.save, NS.store.set and NS.store.del
  - NS.ops.files put and del
  - NS.session.save, and every NS.session.api call that is not a GET, and NS.session.files put and del

  A served sign-in page inside a preview never ends the Owner's session. The demo controls are hidden in a preview.
  Thumbnails are inert.
- **NS.preview19 = { open({ investorId | 'new', route, from }), close(), active() }.**
  - The view is a layer over the console (#app inert) with the bar "Preview of your unpublished changes" and the back link.
  - The back link reads "Brand Studio" from the studio (§14 backToStudio) and "Back to the page creator" from the editor.
  - studio.js's Preview as passes route 'signin' for a new investor. It is mapped to the investor sign-in page '#sign-in'.
- **Preview › See it across the portal** (NS.studio.panel('preview', 'across')), with the §14 heading and sentence. It has
  one live tile per surface:
  - Sign-in, Home, each offering the chosen investor holds, Documents, Distributions, Messages, Account and security
  - Invitation email: emails.js invitation for the draft firm. The header picture is inlined as a data: URL, so the tile
    makes no picture request. It is shown from a blob: URL.
  - E-sign signer view, when a signature is waiting
  - Updates, Data room, Account activation (an investor not yet activated), and each published custom page

  Each tile has Open. The grid is 3 columns on desktop and 2 on phones. Frames are scaled with a CSS transform.
- Header contract line 6 updated as step 1b says. No other header line changed. studio.js and app.js not edited.

## Deviations (for the orchestrator)
- Served frames: see failure 2.
- Tile names not in §14: "Account activation" (an existing app string, onboarding.js), "Invitation email" and
  "Account and security" (from the mockup and BR-22), "Data room" and "E-sign signer view" (§14 Shows-on row), and offering
  and custom page names (sponsor data). §14's "Page; Phone; Desktop" are not used: no toggle was asked for in §13.2 or the
  must_haves, so I added none.
- PREVIEW19 part floors, changed after RED: the bar's document has one control (Back) plus the frame, so the 5-control
  tabbing floor cannot apply to it. The part now measures:
  - every other floor on the bar's document
  - Back's 2px ring and its 44px height
  - every floor, tabbing included, on the investor page shown in the frame

  This adds checks. It removes none.
- The live part uses a second tab in the same browser context, as STUDIO19 does, so it shares the stored workspace. A
  separate context would not show a leak, because it does not share storage.

## Commits (wip/19-15)
- a0b8120 test(19-15): PREVIEW19 (RED)
- 9be7460 feat(19-15): preview mode with the save guard, Preview as an investor
- deec6e9 feat(19-15): Across the portal grid, email tile, floors, SUMMARY

## Screenshots for the owner ($O = /tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad/exec-19-15)
$O/shots19/: studio-preview-{a,b}-{phone,desktop}(.png, -full.png), preview-as-{a,b}-{phone,desktop}(.png, -full.png); index.txt.
