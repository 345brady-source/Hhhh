---
phase: 19-brand-and-investor-overhaul
plan: 21
status: built (amended scope); every verify line this machine may run passes; editor.js NOT RUN (blocked here); SLOPLINT19 NOT RUN (orchestrator runs it); owner check pending
requirements: [BR-10, BR-08, BR-24, BR-25, BR-28]
base_commit: b8ac576 (origin/wip/19-integ-w9, orchestrator's base for this plan; server tests at base and here: # pass 715, # fail 0; this plan adds none)
branch: wip/19-21
key-files:
  created: [.planning/phases/19-brand-and-investor-overhaul/checks/settings19.js]
  modified: [assets/js/pagesettings.js, assets/css/settings19.css, assets/js/pagecreator.js]
---

# 19-21 SUMMARY: the block settings in the page creator

Owner check pending. Nothing here is ready until the owner has checked it himself.

## Failures, blocks and what was not run (first)

1. **editor.js (phase 02) NOT RUN.** Starting `python3 -m http.server` for `SIGN_PORT` was refused twice by this session's
   permission check (auto mode); I did not work around it. The orchestrator needs to run it:
   `python3 -m http.server <port>` then `SIGN_PORT=<port> node .planning/phases/02-field-editor/checks/editor.js` (expected 104/104).
   This plan's only change editor.js could see is in diy.html's scripts (pagesettings.js, settings19.css, pagecreator.js);
   fieldeditor.js is untouched.
2. **SLOPLINT19 NOT RUN** (sloplint.mjs is not on this machine; the orchestrator runs
   `bash checks/sloplint19.sh assets/css/settings19.css`). What I did for it: no colour literal anywhere in the file (console
   tokens only, no :root block needed); every margin, padding and gap is `0`, `1px` (the segment grid's hairline) or a
   `var(--space-*)`; `overflow: clip`; every control rule has `:focus-visible` and `:active` (segments, buttons, checkboxes,
   text fields, selects); the legends (the panel's heads) have `text-wrap: balance`. No `--color-on-night` text anywhere; the
   pressed segment is `--cv-ink` on `--cv-panel`, which swaps with them in dark.
3. **Defect found, not mine to fix (studio.js, 19-11): Publish judges contrast with the console's tokens, not the
   layout's.** `NS.studio.draft.publish` runs `NS.blocks.guard` in the console window, whose body tokens are the console's.
   Measured (Ashwell Ridge, text on each role, console guard vs the guard on the investor page in the canvas):
   Office paper 15.93 vs 16.29, plate 16.64 vs 17.85, rail 15.11 vs 17.85, tint 13.10 vs 13.94;
   **Quarterly paper 15.93 vs 10.65, plate 16.64 vs 11.32, rail 15.11 vs 11.32, tint 13.10 vs 8.98**; band and brand equal.
   With today's samples every value passes either way, but a sponsor colour near the line can pass Publish and fail on the
   investor page (or the reverse). The settings panel shows the investor page's own number (below); Publish's gate stays
   studio.js's. Fix belongs to 19-11's owner: run the guard in the canvas/preview frame, or pass the layout's tokens as
   `ctx.tokens`.
4. **Scope held by the 19-26 amendment (not built, parts not in SETTINGS19):** the Offering pages panel (dropped: 19-30
   owns Investment photos), the Team people editor (tm-add, tm-del) and the fixed areas' FIXED_VARIANTS choices (held for the
   owner's answer to 19-42 open question 3). **SETTINGS19 has 5 parts, not 8** (8 - offerings - team - fixed). The plan's
   verify lines grep `(parts run: 4)` for Task 1 and `(parts run: 8)` for Task 2; measured: Task 1's four become
   fields, contrast, cta (fixed held) = 3, plus pictures and floors = 5 in all. A fixed area still shows only the page
   creator's name, "Block i of n" and Move up / Move down (19-17's column); its Hide is not drawn either.
5. **File outside the list: assets/js/pagecreator.js (19-17), smallest fix.** 19-17's page creator calls
   `settings.render` but never `settings.apply`: no setting could reach the document. Added
   `NS.pageCreator.update(id, field, value)` (26 lines added, the export line changed): `settings.apply` on a copy, then 19-17's own `commit`
   (pageSchema.validate, draft save, history step, canvas), returning false when unchanged or refused; the column is drawn
   again even while one of its controls has focus, and that control keeps focus. Nothing else in pagecreator.js changed.
   EDITOR19 still 9/9 with it.
6. **Check edits after RED (my own check's mistakes, no assertion loosened):**
   - Adding a block clicked the library button with a synthetic `el.click()`, which left focus on the previous block's
     checkbox; 19-17's paint keeps the column while a control in it has focus, so the next block's settings were not drawn.
     A sponsor's click moves focus to the library button. Old line:
     `await fr.evaluate((t) => document.querySelector(\`#view .pc-lib .pc-lb[data-type="${t}"]\`).click(), type);`
     New: a real press (`T.press`) on the button, opening the phone library sheet first when it is hidden.
   - The contrast reference. Old: `const g = NS.blocks.guard(b, NS.blocks.ctx(after));` (console window, Publish's ctx).
     New: `const g = w.CVPortal.blocks.guard(JSON.parse(JSON.stringify(b)), {});` with `w` the canvas frame (the investor
     page under the tenant's layout). The forced failure now forces both windows. This makes the check stricter: negative
     case below.
   - **Negative case (refused):** pagesettings.js temporarily made to show the console guard's number
     (`if (G && false)`), `--only contrast`: `SETTINGS19: FAIL`, e.g.
     `FAIL contrast office: color rail: "Text on this background 17.8:1 Pass" :: {"got":"Text on this background 15.1:1 Pass",...}`.
     File restored (git diff clean on it before the commit).
7. **A real defect fixed inside this plan's file:** a picture uploaded in the chooser after the page creator opened was not
   in the canvas frame's workspace copy, so the canvas drew the stand-in for a filled block. pagesettings.js now copies the
   picture library into the frame before applying the choice, and again (with a redraw) after the focal editor closes.
8. **WebKit: NOT RUN** (orchestrator rule). Chromium with the iPhone 13 profile stands in.

## Verify lines (verbatim)

RED (`$O/red-1.txt`, start tree b8ac576 + the check):
```
SETTINGS19: FAIL (parts run: 5) - fields, contrast, pictures, cta, floors
```
Final tree:
```
NOTE WebKit not run: Chromium with the iPhone profile stands in; the owner's iPhone check covers Safari
SETTINGS19: PASS (parts run: 5)          (200 PASS lines, 0 FAIL)
ROLES19: PASS (parts run: 2)
MANAGED SAME 19: PASS (parts run: 4)      (P19_BASE_COMMIT=b8ac576; 0 FAIL lines)
SHOTS19: PASS (screens: 2)               (--screens editor,editor-sheet --directions a,b)
SHOTS19: PASS (screens: 2)               (--screens editor,editor-sheet --layouts office,quarterly)
SLOPLINT19: NOT RUN (sloplint.mjs missing)
```
Orchestrator's extra checks:
```
EDITOR19: PASS (parts run: 9)            (118 PASS lines, 0 FAIL; settings in the column)
server (cd server && npm test):          # tests 715 / # pass 715 / # fail 0
SAME SCREENS --only console-desktop (P18_BASE_COMMIT=bd6a7ed0):
  this tree:  SAME SCREENS: PASS (parts run: 1)
  start tree: SAME SCREENS: PASS (parts run: 1)
  sorted FAIL lists: both empty, identical
editor.js (phase 02): NOT RUN (see failure 1)
```
Contrast of the settings column itself (my measurement, every visible text node in `.pc-set` against its painted ground,
Gallery and Text section selected, 1280 and 390, light and dark appearance): 0 pairs under 4.5:1 (`SHOTS21: PASS`).

## What was built

- `assets/js/pagesettings.js` (body under 19-05's header): `NS.pageCreator.settings = { render, apply }`.
  - Driven by `NS.pageSchema` (BLOCKS, SETTINGS, CTA_ACTIONS); no per-type list of variants or fields of its own, only the
    §11.2 words for each variant.
  - Layout (the block's variants), pictures, content fields, Background (None / Color / Picture / Tint; Color offers the
    theme roles Paper, Plate, Rail, Tint, Band, Brand; Picture opens the picture chooser), Spacing, Width, Alignment,
    Show on (Phones, Desktops; turning off the last one is refused and the box comes back on).
  - Text fields with BLOCKS' limit as maxlength (and cut at the limit in apply); textareas above 120 characters.
    Headings read "Heading (optional)".
  - Pictured blocks: "Choose from your pictures" (`NS.studio.choosePicture` with the block's slot: hero cover or banner,
    gallery, picture, quote team, logos) and per picture "Focal point and description" (`NS.studio.focalEditor`) and Remove.
    Gallery: a caption per picture (≤120), "A gallery shows 2 to 12 pictures." under 2, Choose disabled at 12 and a 13th
    refused. Logo strip: a company name per logo (≤60, required, invalid with "Enter the logo's company name." while empty).
    Gallery columns (2/3/4, masonry 2/3) and the mosaic checkbox; key facts: Figures on Paper / Tint / Band, figures with
    value (≤12) and label (≤40), Add a figure up to the variant's count.
  - Call to action: Action is a list of CTA_ACTIONS only, "Review and subscribe: {offering}" once per Raising offering;
    no free link field.
  - The contrast line: "Text on this background {r}:1 Pass", or §14's error as an alert, with r = `NS.blocks.guard(block,
    {}).ratio` floored to one decimal (4.47 reads 4.4, never a rounded-up pass), run in the canvas frame where the
    investor page's own tokens are in force; before the canvas loads, the console's guard with Publish's context.
    The panel carries `data-attention="true"` when the guard fails; Publish's block is studio.js's (failure 3).
  - Every control carries the configure key `pc-set` (data-action or data-change): Staff is refused (SETTINGS19 floors).
- `assets/css/settings19.css`: Hallmark stamp, every rule under `body.edition-diy .ps…`, console tokens only.
- `assets/js/pagecreator.js`: `NS.pageCreator.update` (failure 5).
- `checks/settings19.js`: SETTINGS19, five parts (fields, contrast, pictures, cta, floors) as its header says.

## Commits (wip/19-21)
- 07833d4 test(19-21): SETTINGS19 check, RED
- 0ccadef feat(19-21): block settings in the page creator
- (this commit) style(19-21): text field focus and active rules; SUMMARY

## Screenshots for the owner
Folder: /tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad/exec-19-21/
- shots21/settings-gallery-light-1280.png, settings-gallery-dark-1280.png: a Picture gallery's settings, desktop, light / dark
- shots21/settings-text-light-1280.png, settings-text-dark-1280.png: a Text section on the Band colour, desktop, light / dark
- shots21/settings-gallery-light-390.png, settings-gallery-dark-390.png, settings-text-light-390.png, settings-text-dark-390.png:
  the phone sheet; each has a -full.png with the whole column (the contrast line is at its foot)
- shots19/ (directions a, b) and shots19-layouts/ (office, quarterly): editor and editor-sheet, 390 and 1280, light
