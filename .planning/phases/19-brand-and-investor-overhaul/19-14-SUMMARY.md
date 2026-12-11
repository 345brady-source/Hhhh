---
phase: 19-brand-and-investor-overhaul
plan: 14
subsystem: self-serve console (Brand Studio › Brand assets: Logo, Color, Pictures)
status: built; Task 2 verify FAILS on SAME SCREENS (see Failures); SLOPLINT19 not run here; owner check pending
requirements: [BR-05, BR-06, BR-07, BR-08, BR-23, BR-21, BR-24, BR-25]
key-files:
  created: [.planning/phases/19-brand-and-investor-overhaul/checks/assets19.js]
  modified: [assets/js/studio-assets.js, assets/css/assets19.css]
base_commit: 01612364 (origin/wip/19-integ; server tests at base: pass 711, fail 0; this plan adds none)
---

# 19-14 SUMMARY: the sponsor's logo files, colours and picture library in the Brand Studio

Owner check pending. Nothing here is ready until the owner has checked it on his iPhone (19-25).

## Failures first

1. **SAME SCREENS: FAIL (parts run: 2) - console-desktop, console-phone**, as the verify is written
   (`P18_BASE_COMMIT=$(cat $O/base-commit.txt)`, i.e. 01612364):
   ```
   FAIL console-desktop admin console-brand › Brand assets: content lines #32 of 118/134: base "Crest" plan "Full logo"
   FAIL console-phone admin console-brand › Brand assets: content lines #28 of 114/130: base "Crest" plan "Full logo"
   ```
   Cause: the start commit already has the Brand Studio (19-11), so both trees record the four sections and
   same-screens.js compares `console-brand › Brand assets` line by line. P19-STUDIO only applies when the base has the
   old single Portal and brand page (screens18.js joinStudio), so no rule covers a later change to the studio. This is the
   verify's base choice meeting 19-11's rule, not a wrong screen. Not loosened.
   **Measured against the pre-studio base 19-11's final run used (`P18_BASE_COMMIT=bd6a7ed0`):** Portal and brand passes
   P19-STUDIO (studioWhyNot = null, read with a local, uncommitted dump in same-screens.js, restored before commit). The
   only remaining lines are on **Team**, not this plan:
   ```
   FAIL console-desktop admin console-team: content lines #16 of 27/27: base "Simulated in this demo: a live portal emails them a link to set a password and turn on two-step sign-in." plan "A live portal emails them a link to set a password and turn on two-step sign-in (simulated in this demo)."
   FAIL console-phone admin console-team: (same line)
   SAME SCREENS: FAIL (parts run: 2) - console-desktop, console-phone
   ```
   That hint changed in 15-11 (commit 2773d09c, on main, already in wip/19-integ). Needs an orchestrator ruling: which base
   the 19-14 verify should use, and the Team line (a rule or a re-base for 15-11's change).
2. **SLOPLINT19: NOT RUN (sloplint.mjs missing)** - Hallmark is not installed here; the orchestrator runs it on
   assets/css/assets19.css.
3. Because the verify chain stops at SAME SCREENS, CONSOLE PAGES LOOK was run separately: PASS (below).

## Verify lines (verbatim)

RED (start tree 01612364, $O/red-1.txt):
```
ASSETS19: FAIL (parts run: 7) - logo, color, pictures, chooser, hero-hint, floors, draft
```
(The RED run shows, among others, today's handler keeping the WebP's EXIF and XMP chunks:
`FAIL logo the stored WebP carries no EXIF or XMP chunk and none of their text :: ["VP8X","ICCP","VP8 ","EXIF","XMP "]`.)

Task 1 (VERIFY1 rc=0, commit 4acc7c72):
```
ASSETS19: PASS (parts run: 3)
```
Task 2 (VERIFY2 rc=1, commit 547f86b1; ASSETS19 122 PASS lines, 0 FAIL):
```
NOTE WebKit not run: Chromium with the iPhone profile stands in; the owner's iPhone check covers Safari
ASSETS19: PASS (parts run: 7)
SAME SCREENS: FAIL (parts run: 2) - console-desktop, console-phone
MANAGED SAME 19: PASS (parts run: 4)
SLOPLINT19: NOT RUN (sloplint.mjs missing)
SHOTS19: PASS (screens: 1)
```
Run separately (same commit):
```
SAME SCREENS (P18_BASE_COMMIT=bd6a7ed0): FAIL (parts run: 2) - console-desktop, console-phone   [console-team only, see Failures]
CONSOLE PAGES LOOK: PASS (parts run: 5)
```

## Commits (wip/19-14)
- 089c9354 test(19-14): ASSETS19 (RED)
- 4acc7c72 feat(19-14): Brand assets Logo and Color panels on the draft
- 7176a685 test(19-14): ASSETS19 chooser and floors do not await the dialogs' promises
- 547f86b1 feat(19-14): Pictures library, picture editor, chooser and focal editor dialogs, corrected hero hint; logo tiles drawn as the firm's lockup image
- (this SUMMARY)

## What was built
- **Logo** (replaces 19-11's relocated controls; today's Logo file field, Monogram letters, white tile and marks keep
  their markup): four tiles with §14 words: Full logo, Mark only, Logo for dark backgrounds ("Not set. Made from your mark
  until you upload one." until set), Browser tab icon; uploads `logo-file`, `logo-mark-file`, `logo-dark-file`,
  `logo-icon-file` into `logo.image`, `logo.markImage`, `logo.darkImage`, `logo.icon` of the draft. Rasters are redrawn on
  a canvas (PNG and JPEG to PNG, WebP to WebP, the icon always PNG; long edge 1,600 at most, stepped down until 400 KB);
  SVG kept byte for byte and shown only through img. Under 480 px (icon: 512) the §14 Lower resolution sentence. A dark
  logo measuring below 3:1 on the band (NS.brand.logoContrast) shows the §14 Dark logo hint. "No logo file yet? Use a
  mark" holds the 24 marks, names and letters in the firm's body face (`var(--font-body)`). No `logo.png` is written.
- **Color**: today's Primary/Accent fields and 9 presets, now on the draft; panel hint "Checked for contrast as you
  type"; the report rows redraw as you type; "Suggest colors from my logo" writes only a pair brand.suggestFromImage
  returns (nothing for a grey logo).
- **Pictures**: upload (several at once) through NS.pictures.accept (slot 'picture'), §14 rules line and error line, the
  library grid, the §14 empty state, the corrected Hero hint (Q16). The editor: the picture with a 44px focal handle
  (click, drag, arrows 1%, Shift+arrows 10%), live §14 focal sentence, three crops following it, Lower resolution
  (NS.pictures.quality), Describe this picture (150, "{n} of 150", hint), Decorative picture, Place it in Pages, Remove
  (used: the §14 dialog with Remove picture / Keep picture; the places are cleared from the draft; unused: at once).
  Alt, decorative and focal go to the draft as `pictures`.
- `NS.studio.choosePicture(o)` -> Promise<id | ''> (dialog "Choose from your pictures", upload inside it) and
  `NS.studio.focalEditor(id)` (the editor as a dialog; resolves on close).

## Deviations
1. **Logo tiles without a file** draw the firm's lockup as one image (`role="img"`, labelled with the firm's name).
   Showing the name as text made a line ("Kestrel Bay") that is neither on the base page nor in §14, so P19-STUDIO refused
   it.
2. **Upload controls' names:** the Mark only upload's input is named "Mark only" and the Pictures upload's input
   "Pictures" (aria-label), both visible as today's "Upload image"; P19-STUDIO accepts only §14 or §8 names for new controls.
3. **Errors on the new logo uploads** reuse today's logo-file sentences ("That file is {n} KB. Use one under 400 KB.",
   "Use a PNG, SVG, JPG or WebP file.", "That image could not be read. Export it again as PNG."); §14 has none for logos.
4. **A firm with today's hero data URL** (`home.hero`) no longer sees an upload/remove control for it here; the
   picture library does not list the reserved id 'hero'. Sample firms have none. Flagged for the Hero block / Pages plans.
5. **Focal point arrow keys and pointer** write the draft at each key press and at pointer release; the draft bar's
   count is updated in place.
6. assets19.js's test helper first assumed a simple WebP; Chromium writes VP8X, fixed in the check before RED was kept.

## Screenshots (for the owner; 390x844 and 1280x800)
/tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad/exec-19-14/shots19/:
studio-assets-a-desktop.png, studio-assets-a-phone.png, studio-assets-b-desktop.png, studio-assets-b-phone.png
(each with -full.png).

Owner check pending.
