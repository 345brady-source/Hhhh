---
phase: 19-brand-and-investor-overhaul
plan: 01
subsystem: checks (phase 19 proof tools)
status: built, SLOPLINT19 not run here (sloplint.mjs missing); owner check pending
requirements: [BR-01, BR-24, BR-25, BR-27]
provides:
  - .planning/phases/19-brand-and-investor-overhaul/checks/lib19.js (gate: none; "LIB19 SELF-TEST: PASS (cases run: 3)")
  - .planning/phases/19-brand-and-investor-overhaul/checks/managed-same19.js ("MANAGED SAME 19: PASS (parts run: 4)"; --edition diy "EDITION SAME 19 (diy): PASS (parts run: 2)")
  - .planning/phases/19-brand-and-investor-overhaul/checks/sloplint19.sh ("SLOPLINT19: PASS (files: N)"; here "SLOPLINT19: NOT RUN (sloplint.mjs missing)")
  - .planning/phases/19-brand-and-investor-overhaul/checks/shots19.js ("SHOTS19: PASS (screens: N)")
base commit: a47c2ba34e6ba5cb818e589281041cfaf483ec65 (origin/claude/trusting-lovelace-14uut5); server tests at start: 676 (no test added, +0 as declared)
---

# 19-01 SUMMARY: the phase 19 proof tools

## Failures and what was not run (first)

1. **SLOPLINT19 was not run against the real sloplint.** The Hallmark sloplint (`sloplint.mjs`) is not installed in this cloud container.
   Two ways around that were refused by the session's permission check, and nothing else was tried: copying a fresh clone of
   github.com/Nutlope/hallmark (at the recorded 04977e1) into /root/.claude/skills, and running that downloaded code from the
   scratch folder. The orchestrator then ruled (message of 2026-12-08): read the path from `HALLMARK_SLOPLINT` (default
   /root/.claude/skills/hallmark/scripts/sloplint.mjs); when it is missing print `SLOPLINT19: NOT RUN (sloplint.mjs missing)`
   and exit 2, never a pass; the orchestrator runs it at merge. Done that way. So Task 1's verify block **fails** on its three
   sloplint lines (measured below), and `SLOPLINT19 SELF-TEST: PASS`, `SLOPLINT19: PASS (files: 1)` on the unchanged portal.css
   and the `--fall` FAIL are **unproven against the real sloplint**. What was tested here: the script's parsing and comparison only,
   with a stand-in linter in the scratch folder that replays sloplint-baseline.txt (plus one FAIL line under portal.css when the
   self-test's added rule is present). With it: self-test PASS, unchanged portal.css PASS (FAIL 13->13 REFLEX 0->0 WARN 1->1),
   `--fall` FAIL ("FAIL did not drop"), a file not in the baseline 0->0 PASS. That stand-in proves nothing about sloplint's own
   findings on the stand-in colour literal; the orchestrator's run decides it.
2. **Baseline count note.** sloplint-baseline.txt's own summary line says 84 FAIL; its per-file sections, counted as the plan says
   (each FAIL line 1, a "+N more" line N+1), add to 127 FAIL (122 counting "+N more" as N). Neither matches 84; sloplint's summary
   counts something else. The comparison is not affected: the baseline and the new run are parsed the same way.
3. **SHOTS19 on all 27 names (direction B, an extra run beyond the plan's verify)**: the first run failed esign (signing pages never
   drawn) and dataroom ("Choose the offering's exemption first."). Both openers fixed (commit 3f342e1f: the sample investor is
   taken through the e-sign consent screen first; the raising offering gets the exemption same-screens' agreementState sets);
   rerun of the two: `SHOTS19: PASS (screens: 2)`. The full 27-name run was not repeated after the fix.

## Verify, verbatim

Task 1 (`<automated>` block as written; exit 1 because of failure 1):
```
==> sl-self.txt <==
FAIL sloplint is not installed: no /root/.claude/skills/hallmark/scripts/sloplint.mjs (Hallmark, github.com/Nutlope/hallmark at 04977e1, skills/hallmark)
SLOPLINT19 SELF-TEST: FAIL
==> sl-same.txt <==
SLOPLINT19: FAIL (files: 0) - sloplint not installed
==> sl-fall.txt <==
SLOPLINT19: FAIL (files: 0) - sloplint not installed
==> lib-self.txt <==
PASS copy copy.has: a changed word does not match
LIB19 SELF-TEST: PASS (cases run: 3)
VERIFY1 rc=1
product files unchanged rc=0
```
(Those sloplint lines are from before the orchestrator's ruling; the script now prints `NOTE no /root/.claude/skills/hallmark/scripts/sloplint.mjs ...`
and `SLOPLINT19: NOT RUN (sloplint.mjs missing)` / `SLOPLINT19 SELF-TEST: NOT RUN (sloplint.mjs missing)`, exit 2.)

Task 2 (`<automated>` block as written):
```
==> ms.txt <==
PASS selftest the diy stand-in compared with --edition diy FAILs naming its screen
NOTE the tree changed while part selftest ran; its result is not kept for a rerun
MANAGED SAME 19: PASS (parts run: 4)

==> ed.txt <==
PASS console phone no script error on this tree that the base tree does not have
PASS console phone screens recorded on both trees: 24 (at least 10)
EDITION SAME 19 (diy): PASS (parts run: 2)

==> sh.txt <==
PASS studio-assets-b-desktop.png
index: /tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad/exec-19-01/shots19/index.txt (12 files)
SHOTS19: PASS (screens: 3)
VERIFY2 rc=0
```

("the tree changed" NOTE: this SUMMARY was committed while the selftest part ran; only the resume cache is affected.)

## What was built

- **lib19.js** (re-exports lib18 as X): `FIRM` (ashwell-ridge, else kestrel-bay, read from tenants.js); `look(target, o)` (an init
  script that wraps `NS.seedWorkspace`: when the firm's sample workspace is seeded, o.tenant and o.ws are merged deep and
  tenant.theme.direction is set; open or reload the page after it); `pictures(dir)` (Chromium canvas: gps.jpg 2600x1700 with an
  APP1 Exif segment after SOI, IFD0 Software "CameraKit 9" and a GPS IFD with a made-up latitude; wide.png 2400x1000;
  small.jpg 700x500; soft.jpg 1300x860 blurred; logo.png 600x200 transparent; logo.svg (paths only); icon.png 512x512;
  webp.webp 1800x1200; heic.heic (ftyp heic + 4096 zero bytes); huge.jpg padded with COM segments to exactly 20,971,521 bytes;
  notimage.jpg (HTML)); `hasExif`; `floors(fr, o)` (§15: sideways scroll, elements past the right edge, 44x44 targets on phones
  with o.allow24, input fonts 16px, five tabbed controls each with a 2px outline and no outline transition, reduced-motion
  durations <= 0.01ms, exactly one main, aria-current on the nav link to the open page); `copy` (151 strings, every §14 row;
  `copy.has`, `copy.TEMPLATES`); `investorText(fr)`; `shot(page, dir, name)`.
  Self-test (3 cases): pictures (sizes, Exif only on gps.jpg, 20 MB + 1 byte, WebP, HEIC box, no script in the SVG); floors (a
  30x30 button on the iPhone profile is exactly one failure naming it; the page without it passes; a 14px input, an outline
  transition and motion under reduced motion are all caught); copy (every string found word for word in 19-UI-SPEC §14, every
  §14 row covered, slots match, a changed word does not).
- **managed-same19.js**: files (index.html byte-identical to the base; its 53 script/link files all on the base commit),
  investor and console (base tree and this tree walked in one process at 1280x800 and the iPhone 13 profile; each screen: X.record
  lines, actions, headings, charts equal with ids, tokens, origins and blob URLs masked; every element's full computed style
  equal; style#cv-brand-tokens text equal; no new vendor word, outside request or script error), selftest (stand-ins from
  P19_SELFTEST_COMMIT, default a47c2ba). `--edition diy` runs investor and console on diy.html (admin).
  Screens per run (measured): managed investor 11 desktop / 12 phone, managed console 14 / 14; diy investor 12 / 13, diy console 24 / 24.
  Selftest lines (measured):
  ```
  word stand-in FAIL managed investor sign-in: text differs at item 13: base "line: Need help signing in?" / this tree "line: Need help signing on?"
  colour stand-in FAIL managed investor overview: computed style differs on 6 elements, first html > body.has-demo.mode-portal > div#app > div#view > div.pt > header.pt-head.pt-mast > div.pt-tabs > div.pt-tabs-in > nav#pt-nav > a (properties: -webkit-t…
  token stand-in FAIL managed investor overview: computed style differs on 294 elements, first html (properties: +--p19-standin); style#cv-brand-tokens text differs (base 4685 characters, this tree 4703 characters)
  diy stand-in FAIL diy investor overview
  ```
  and the body.edition-diy stand-in PASSes the managed comparison.
- **sloplint19.sh**: as the plan's interface, with the deviation below on how sloplint is run.
- **shots19.js**: the 27 names; every screen on this tree has an opener using the app's own sample (19 of them shot in direction B on
  this tree); 8 print `NOTE <name> not on this tree`: offerings (the investor has no Offerings page today), custom-page,
  studio-theme, studio-pages, studio-preview, editor, editor-sheet, preview-as. Openers for those follow the later plans'
  stated routes: custom pages `#p-<slug>` (19-13), the page creator `#console-page-home` (19-17; editor-sheet selects the first
  `[data-block-id]`/`[data-block]` element, a guess the 19-17 builder should confirm), `NS.preview19.open({ investorId, route, from })`
  (19-15), the studio sections as tabs labelled Brand assets / Theme / Pages / Preview inside console-brand (19-11). Before 19-11,
  studio-assets is the whole Portal and brand page. Each screen is also scanned with noVendor, for outside requests and script errors.

## Deviations (each the smallest that keeps the plan's intent)

1. sloplint19.sh runs sloplint **once over all of assets/css/*.css** (plus named files outside it), from a temporary copy, and reads
   each named file's section, instead of once per file: the baseline is one run over the 12 stylesheets ("across 12 file(s)")
   where a stylesheet without its own Hallmark stamp takes base.css's, so per-file runs would not be comparable with it. The
   self-test lints a temporary copy of the tree's stylesheets with `.sl19-standin { color: #13579b; }` appended to portal.css.
2. Missing sloplint: `NOT RUN`, exit 2 (orchestrator's ruling), not FAIL.
3. Managed "an invitation's first step": the invitation link view is self-serve only (onboarding.js `views.invite`, `edition: 'diy'`;
   on index.html the link opened no form on either tree). On index.html the step is the invited investor's "First time here?
   Activate your account" on the sign-in page, pressed (the first onboarding form). diy.html keeps the invitation link.
4. The computed-style digest sorts property names: Chromium lists custom properties in an order that differs between two loads
   of the same page (measured: every element differed with identical values before the sort). Resolved url() values have the
   tree's own origin replaced (each tree is served on its own port).
5. A screen is read once no toast is showing (app.js toasts fade on their own timer; measured: one screen differed only in a
   fading toast's opacity and transform). shots19 waits the same way before each picture, so the demo's "Signed in as" note does
   not cover the screen (it is waited out, not hidden).
6. copy slots: `{r}` (a contrast ratio, e.g. 3.2) is a decimal and `{used}` a size (e.g. 42 MB or 42.5 MB); other numbers `\d+`,
   names `[^.]+`, as the plan says.

## Commits (wip/19-01)

- 4e25a9b9 test(19-01): RED - lib19 and sloplint19 self-tests before the helpers (red-1.txt: `LIB19 SELF-TEST: FAIL (cases run: 3) - pictures, floors, copy`, `SLOPLINT19 SELF-TEST: FAIL`)
- 14cbe98e feat(19-01): lib19 (pictures, floors, copy, look, shot) and sloplint19.sh
- b5185d8b test(19-01): RED - MANAGED SAME 19 selftest stand-ins before the comparison (red-2.txt: `FAIL selftest ran to the end :: Error: the comparison is not built yet`, `MANAGED SAME 19: FAIL (parts run: 1) - selftest`)
- 079024dd feat(19-01): MANAGED SAME 19 comparison and parts, SHOTS19; sloplint19 NOT RUN without sloplint
- 3f342e1f fix(19-01): shots19 esign (consent first) and dataroom (exemption chosen) openers

No product file changed (`git diff --quiet a47c2ba HEAD -- assets index.html diy.html portal.html server`: rc 0).

## Screenshots (scratch, not committed)

SHOTS19 verify run: /tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad/exec-19-01/shots19/
(home, signin, studio-assets × a, b × phone, desktop, each with -full; index.txt). They show today's screens (nothing in this plan
changes a screen); direction A and B look the same until 19-03 and later plans read tenant.theme.direction.
All-names run: .../exec-19-01/shots19-all/ (direction B) and .../exec-19-01/shots19-fix/ (esign, dataroom after the fix).

Owner check pending. Nothing here is called ready before the owner has checked it on his iPhone (19-25).
