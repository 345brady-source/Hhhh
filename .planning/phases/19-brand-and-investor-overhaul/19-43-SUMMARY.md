---
phase: 19-brand-and-investor-overhaul
plan: 43
status: built; Task 1 verify PASS; Task 2 and Task 3 verifies FAIL on lines that fail identically on the start tree (Failures 1-6); SLOPLINT19 NOT RUN (orchestrator runs it); owner check pending
start: origin/wip/19-integ-w3 1c82681b (orchestrator's change to Setup)
branch: wip/19-43
files:
  modified: [assets/js/frame.js, assets/css/investor19.css, assets/js/tenants.js, mobile/src/core/tenants.js, .planning/phases/18-ui-overhaul/checks/look-investor-pages.js, .planning/phases/18-ui-overhaul/checks/look-flows.js]
  not modified: [assets/js/app.js (the frame listener sees every route change; no call needed)]
---

# 19-43 SUMMARY: the lay contract on every investor-facing page, the header under it, light and dark

## Failures (first)

1. **LAYOUTS19 screens fails (Task 2 verify).** `LAYOUTS19: FAIL (parts run: 1) - screens` on the final tree (office and
   cinematic, all 21 L9 screens, 3 widths, light and dark: 2240 PASS, 88 FAIL). **Every one of the 88 is a `floors` line**, on
   15 screens that this plan's files do not draw: targets under 44px on phones (a.back "Investments", "View investment" links,
   "New message" 40px, 20px and 24px checkboxes and radios on account, messages, invite, activation and join, sign-in inputs
   42px and "Back to sign-in" links, "Go to Documents" 40px, data room "Download this agreement" 32px, tax link "Go to the
   investor portal" 20px, sixteen esign controls), esign inputs at 15px, and "tabbing reached N controls (5 wanted)" on
   signin-code, reset, accept, coinvestor and taxdoc, which have fewer than five controls (a check property, not fixable in
   the page). **The start tree 1c82681b fails the same lines** (office, the same 15 screens: `comm` of the two sorted lists is
   empty both ways). The start tree also failed 3 more kinds that this plan fixed: the phone strip's "Home" tab 42px wide,
   the header keyboard order (Ask before the tabs) and the data room without `lay lay-<key>`. Every other screens assertion
   passes (body classes, overflow, tabular figures, one main, noVendor, no outside request, no layout name, the header
   keyboard order and Help, nothing overlapping at 1024, no script error). These floors are the same for all ten layout
   plans, so each of 19-32..19-41 inherits them. A decision is needed: a floors plan for those pages (portal.css, signin,
   esign, onboarding, data room, tax link) and a LAYOUTS19 change for the 5-control tab walk on short pages.
2. **INVESTOR PAGES LOOK: FAIL (parts run: 5) - ledgers, chart, pages.** The FAIL lines match the start tree's exactly
   (`diff` of sorted lines empty): table heads, chart labels, phone data-labels and dates expected in Ysabeau SC (phase 19's
   §3 rule gives the self-serve side the body face), and Documents / Updates / Account / sign-in panels as phase 18 drew them.
   The plan allows only the display-face change in this check ("no other assertion changed"), so I did not re-base them. Its
   home part (the display-face lines this plan re-based) passes. Owner of the rest: a re-base of the phase-18 look checks
   to the phase-19 type and plates (19-31 or the orchestrator).
3. **OFFERINGS PAGE: FAIL (parts run: 5) - steps**: identical to the start tree (`diff` empty; console review lines vs its
   base, not an investor page).
4. **OWN FONTS: FAIL (parts run: 9) - index-desktop, index-phone**: identical to 19-29's start tree (the check expects the
   layouts' font stylesheets on index.html, which no phase 19 plan may edit).
5. **CSP PAGES: FAIL (parts run: 4) - console-webkit, portal-webkit**: WebKit absent (`Executable doesn't exist at
   /opt/pw-browsers/webkit-2359`): NOT RUN per build-session.md; both Chromium parts pass.
6. **SAME SCREENS --only console-desktop: FAIL (parts run: 1)** against PRE19 bd6a7ed0 (console-brand, console-team words):
   the known failure being fixed on wip/19-fix; not touched.
7. **SLOPLINT19: NOT RUN (sloplint.mjs missing)** on investor19.css and the ten layout stylesheets.
8. **SHOTS19 counts**: the verify greps `SHOTS19: PASS (screens: 12)`; this tree's SHOTS19 prints `SHOTS19: PASS (screens: 6)` for
   6 screens x 2 layouts (it counts screen names). Measured vs expected reported; check not changed. All 100 pictures were written (with the -full ones).
9. Found and fixed during the regression run (my own regressions, fixed before the final runs): FLOWS LOOK toasts
   (`--color-night` mapped to a graphite default; now today's night), LAYOUTS19 contrast (default dark muted 8.26:1 < 8.3),
   FRAME19 footer bank-done at 390 (the layout's wider type pushed Ask me anything onto a second row, 1px short), SIGNIN19
   served (the new listener replaced a signed-out page's own tenant with the defaults; the sign-in header kept Header color
   on a layout without a header surface).
10. The first RED run read the working tree while I was editing, so I discarded it and re-ran RED from a clean worktree at 1c82681b.
    The first full Task 2 run was killed at the 30-minute background limit and was re-run in two detached runs (screens; the
    other four parts).

## Verify lines (verbatim)

Step 0: base 1c82681b52fb796baaf94dce0a62b73676e59bdf; server `# pass 715`, `# fail 0`.

Task 1 RED (start tree, worktree at 1c82681b, `--layouts office,cinematic --only screens,honours,contrast --screens home`):
```
LAYOUTS19: FAIL (parts run: 3) - screens, honours, contrast
```
(keyboard: Ask me anything came before the tab Home; phone "Home" 42.27x48; density 36 vs 36; appearance and headerColor:
no --lay-bg / --lay-mast-bg; contrast: --lay-ink unset.)
Task 1 verify: grep conditions all true (`T1-VERIFY-OK`).

Task 2 (final tree; P19_BASE_COMMIT=P18_BASE_COMMIT=1c82681b set, LAYOUTS19 needs a base for its label part):
```
LAYOUTS19: PASS (parts run: 4)               (--only photos,facts,honours,contrast, office and cinematic)
LAYOUTS19: FAIL (parts run: 1) - screens     (Failure 1: floors only, identical to the start tree)
INVESTOR PAGES LOOK: FAIL (parts run: 5) - ledgers, chart, pages   (Failure 2: identical to the start tree)
FLOWS LOOK: PASS (parts run: 6)
MOBILE SYNC: PASS (cases run: 3)
```
`grep -n space-24 assets/css/investor19.css`: none. Footer above the tab bar (scratch probe foot.js, 390, Bottom tabs, the ten
frame screens x office and cinematic, scrolled to the end): `FOOTER CLEARS TABS: PASS (parts run: 1)` (last line 583.6-584.5,
bar top 599).

Task 3 (final tree f9e5d657, each in $O/reg/<name>.txt):
```
SAME SCREENS: PASS (parts run: 2)            (P19_LAYOUT=office, investor-desktop,investor-phone, base PRE19 bd6a7ed0)
SAME SCREENS: PASS (parts run: 2)            (P19_LAYOUT=cinematic)
SAME SCREENS: FAIL (parts run: 1) - console-desktop   (Failure 6, known)
MANAGED SAME 19: PASS (parts run: 4)
PICTURES19: PASS (parts run: 6)
STUDIO19: PASS (parts run: 9)
HELP CHAT: PASS (parts run: 10)
INVESTOR FRAME: PASS (parts run: 5)
INVESTOR SIGNIN: PASS (parts run: 7)
OWN FONTS: FAIL (parts run: 9) - index-desktop, index-phone   (Failure 4)
CSP PAGES: FAIL (parts run: 4) - console-webkit, portal-webkit  (Failure 5)
ESIGN LOOK: PASS (parts run: 4)
OFFERINGS PAGE: FAIL (parts run: 5) - steps                    (Failure 3)
INVESTOR PAGES LOOK: FAIL (parts run: 5) - ledgers, chart, pages (Failure 2)
FLOWS LOOK: PASS (parts run: 6)
# pass 715
# fail 0
SLOPLINT19: NOT RUN (sloplint.mjs missing)
SHOTS19: PASS (screens: 6)     light, office and cinematic
SHOTS19: PASS (screens: 6)     --appearance dark
SHOTS19: PASS (screens: 1)     home, office, --photos none
```
Expected failures, every FAIL line in $O/reg/fails.txt (102 lines, each "<check> | <line> | 19-31: <re-base>", none unanswered):
```
FRAME19: FAIL (parts run: 11) - rail, band, top, centered, phone-tabs, phone-strip, phone-menu, footer, dark, theme   (87 lines)
SIGNIN19: FAIL (parts run: 6) - layout-a, layout-b, variants, phone, served   (10 lines)
FOUNDATION LOOK: FAIL (parts run: 6) - panel   (2 lines)
BLOCKS19: PASS (parts run: 7)
FLOWS19: FAIL (parts run: 8) - dir-a   (3 lines)
```
The re-bases they need, by kind: body-class assertions (look-*/hdr-* -> lay lay-<key>, lay-hc-<nav>); FRAME19's hooks part's
hdr-<header> clause; the header-shape parts (rail, band, top, centered); direction-A measurements (A's 64px phone row, A's
4:5 and 3:2 pictures, A's form on paper, "a above-plate") moving to quarterly's plan; direction-B sign-in to office's plan;
FOUNDATION LOOK's plate case keyed on body.look-b. Each FRAME19 non-class line was read: all are A-direction or header-shape lines.

## What was built

- **frame.js applyBody**: look-* and hdr-* no longer added (still cleared); `lay-hc-<nav>` (lookOf(t).nav) where
  LAYOUTS[layout].mastSurface. A `load` and a `hashchange` listener (self-serve only, not on console pages) call applyBody
  after the route's own render (setTimeout 0); with no workspace open it re-applies the tenant the page last applied itself.
  The data room now carries `lay lay-<key>` (LAYOUTS19 screens: dataroom body class PASS at every size; join, coinvestor and
  taxdoc too). app.js not touched.
- **frame.js shell**: root `ip pt` (no ip-hc-*); header in document order lockup, Menu (phones only), tabs, Ask me anything,
  the investor (the grid places them as before; LAYOUTS19 keyboard order PASS on all ten frame screens); always `pt-head`.
  Dark lockup when the layout's mast is 'dark' or the page is dark (see Deviation 1).
- **investor19.css "Layouts (19-43)"** (stamp kept): default --lay-* light and dark (today's B; dark in the same two
  selectors brand.js uses); today's names, --color-night/--color-on-night and the frame's --ip-* / --ip-h-* mapped onto
  --lay-* on body (frame, sign-in, flows' .pt-auth); Header color onto --lay-mast-bg (class doubled so it outranks a layout's
  dark block); B's band header, plates, sign-in, flow and block rules ported onto body.lay; density on the Home figures'
  cells (Standard keeps today's 20/16px); the photo cell 56px cover; the phone strip's 44px minimum tab; the sign-in and flow
  header rows inherit the body's header tokens; links' underline in --lay-accent (L5).
- **tenants.js**: the template and the samples that stored 'brygada' or 'bonanova' get 'layout'; MOBILE SYNC synced.
- **look-investor-pages.js / look-flows.js**: the expected face is NS.brand.fontOf(tenant) (header comment with the reason);
  look-flows only for the step numbers (new stepFace); the dialog title line untouched; last lines unchanged.

## Deviations (each for the orchestrator to overrule)

1. **Dark lockup**: the plan says "dark when mast 'dark' or darkPage". With Header color White on a layout whose mast is a
   header surface (office, cinematic, nightdesk), the mast is light, so the dark logo would sit on white. I kept the light
   lockup there (L4 Logo: "dark variant on dark grounds"; P5: nothing that works today stops working).
2. **Files outside the list**: none. B's rules from flows19.css and blocks19.css (their look-b lines no longer match) are
   ported into investor19.css rather than edited in place, so those files stay untouched.
3. **Default --lay-dark** is today's --color-night read on :root (not a graphite literal), so stubs draw toasts, backdrops
   and the flows' footer as today (FLOWS LOOK toasts).
4. **Default dark --lay-muted 74.5%** (8.44:1) instead of B's 74% (8.29:1), to meet FRAME19's 8.3:1. The same 0.5% step
   19-09 used for A.
5. **The listener skips console pages** (mode-console): SAME SCREENS console and MANAGED SAME stay as the console draws.
6. Pre-existing, not changed: on the sign-in header (graphite), "Ask me anything" reads dark on dark. The start tree shows the
   same (picture try-base/signin-office-desktop.png). Its colours come from signin.css / portal.css help-entry rules.

## Owner pictures (Owner check pending)

Folder: /tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad/exec-19-43/shots19/
signin, home, investments, documents, account, activation for office and cinematic at 1280 (`-desktop`) and 390 (`-phone`),
light (`<screen>-<layout>-desktop.png`) and dark (`<screen>-<layout>-dark-desktop.png`), each with `-full`; home without
photos `home-office-nophoto-*`. Both stubs draw today's B look with the layout's own type pair (IBM Plex Sans for office;
Cormorant Garamond and Inter for cinematic).

## Commits

- dba37567 feat(19-43): body lay classes without look-*/hdr-*, lay-hc-<nav>, flows' listener; header and token contract under body.lay
- a72d2d1e feat(19-43): samples on the layout's type pair; default dark muted 8.44:1; --lay-dark is today's night; face checks read fontOf
- f9e5d657 fix(19-43): listener keeps a signed-out page's own tenant; sign-in and flow header rows take the lay header tokens; phone flow header fits
- (this commit) docs(19-43): SUMMARY
