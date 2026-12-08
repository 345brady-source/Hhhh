---
phase: 19-brand-and-investor-overhaul
plan: 17
status: built; every verify line this machine can run passes; SLOPLINT19 NOT RUN (sloplint.mjs missing, orchestrator runs it); owner check pending
requirements: [BR-12, BR-13, BR-14, BR-11, BR-24, BR-28, BR-25]
base_commit: 1f5d603 (origin/wip/19-integ-w8, orchestrator's change to Setup; server tests at base: # pass 715, # fail 0; this plan adds none)
branch: wip/19-17
key-files:
  created: [.planning/phases/19-brand-and-investor-overhaul/checks/editor19.js]
  modified: [assets/js/pagecreator.js, assets/css/editor19.css, server/help/guide.md, .planning/phases/19-brand-and-investor-overhaul/checks/roles19.js]
---

# 19-17 SUMMARY: the page creator

Owner check pending. Nothing here is ready until the owner has checked it on his iPhone (19-25).

## Failures and what was not run (first)

1. **SLOPLINT19: NOT RUN (sloplint.mjs missing).** Hallmark is not installed here; the orchestrator runs
   `bash checks/sloplint19.sh assets/css/editor19.css`. What I did for it: no colour literal outside the one `:root` token
   block (`--pc-lifted`, `--pc-on-steel-hover`, `--pc-on-steel-active`, the three color-mix values; no `transparent` keyword
   elsewhere); every margin, padding and gap length is a `var(--space-*)`; `overflow: clip`, never hidden; every control has
   `:focus-visible` and `:active`; the display heads have `text-wrap: balance`. The raw pixel values left are widths and
   heights (272px, 336px, 64px, 44px targets, 18px icons, `--pc-bot-h: 65px`), not margin, padding or gap.
2. **WebKit: NOT RUN** (orchestrator rule). One NOTE line in EDITOR19; Chromium with the iPhone 13 profile stands in.
3. **Two check edits after RED (my own check's mistakes, no assertion loosened):**
   - layout-desktop opened the Staff role as `staff`; the self-serve role key is `team` (roles.js LABELS: team = Staff).
     RED failed it with "this page has no role staff"; the check now uses `team`.
   - move: "dragged below the last block" used the last block in document order. Under a layout the last areas can sit
     side by side (Office puts Recent documents in the right column, higher than Company overview), so "below the last
     block" now means below the lowest block on the page, reached by holding the drag at the canvas's lower edge (the
     canvas scrolls). Expected result unchanged: the block lands last.
   - save-publish: the refusal sentence is compared with §14's exact template with `{field}` filled
     (`copy.TEMPLATES.errServerRefused`), not `copy.has`: lib19's `{field}` slot pattern is `[^.]+`, and the server's field
     paths contain dots (`blocks.3.text`, 19-07's workspace.mjs). The text the page shows is word for word §14's.
     **For the orchestrator:** lib19's `{field}` slot cannot match any real server path; a lib19 change belongs to 19-01's owner.
4. **ROLES19 needed the smallest fix (file outside the list; broken only by this plan's intended change).** Its routing
   stand-in for `console-page` was installed only when no real view existed; this plan adds the real view, so the stand-in
   text was gone. It now always installs the stand-in, as the same function already does for `custom-page` ("this part
   tests app.js's routing"). The real page, Staff refused included, is checked by EDITOR19 layout-desktop.
5. **Not built here (owned elsewhere):** the block settings fields (Layout, Background, Spacing, Width, Alignment, Show on,
   pictures, contrast) are 19-21's `NS.pageCreator.settings.render`; until it registers, the settings column shows the
   block's name, "Block {i} of {n}", Duplicate and Delete block (and on phones Move up / Move down / Duplicate / Delete). Its
   output is drawn there as soon as 19-21 sets it. "Add a page" opens Portal and brand › Pages (custom pages are 19-22's).
6. **Served pages:** a save the server refuses is shown by session.js's own toast with the server's §14 sentence (and the
   screen is restored from the server); the editor's status line shows it when the save throws synchronously (the browser
   build). No server file changed.

## Verify lines (verbatim)

Step 0: base 1f5d603 (origin/wip/19-integ-w8); server `# pass 715`, `# fail 0`.

RED ($O/red-1.txt, start tree):
```
EDITOR19: FAIL (parts run: 9) - layout-desktop, layout-phone, add, move, keyboard, undo, save-publish, preview, floors
```
Task 1 (`--only layout-desktop,layout-phone`):
```
EDITOR19: PASS (parts run: 2)
```
Task 2 (`--only add,move,keyboard`): passed inside the full runs below (move alone: `EDITOR19: PASS (parts run: 1)`).

Task 3, final tree 2cda16d:
```
NOTE WebKit not run: Chromium with the iPhone profile stands in; the owner's iPhone check covers Safari
EDITOR19: PASS (parts run: 9)          (118 PASS lines, 0 FAIL)
ROLES19: PASS (parts run: 2)
MANAGED SAME 19: PASS (parts run: 4)   (P19_BASE_COMMIT=1f5d603; one NOTE WebKit line)
SLOPLINT19: NOT RUN (sloplint.mjs missing)
SHOTS19: PASS (screens: 2)
# pass 9 / # fail 0                    (server/test/help-guide.test.mjs)
```
Orchestrator's extra checks:
```
editor.js (phase 02, SIGN_PORT=8765):  104/104 passed
server (cd server && npm test):        # tests 715 / # pass 715 / # fail 0
SAME SCREENS --only console-desktop (P18_BASE_COMMIT=bd6a7ed0 PRE19):
  this tree:  SAME SCREENS: PASS (parts run: 1)
  start tree: SAME SCREENS: PASS (parts run: 1)
  sorted FAIL lists: both empty, identical
```
MANAGED SAME 19 and SAME SCREENS ran on 17d1300/cc16a68 trees; the commits after them change only pagecreator.js's frame
guard, roles19.js and editor19.css, none of which index.html loads or the console menu walk opens; MANAGED SAME 19 was
re-run on 17d1300: PASS (parts run: 4).

## What was built

- `assets/js/pagecreator.js` (body under 19-05's header, unchanged): `NS.views['console-page']` (mode console; OWNER_ONLY
  in app.js and roles.js act/act/hidden/hidden/hidden as before) and `NS.pageCreator = { state, select, add, move, remove,
  undo, redo, duplicate, nameOf, settings }`.
  - Top bar (night, 64px): Brand Studio (back), Page (Home, Offering pages, each offering, Investments, Distributions,
    Documents, Updates, Messages, Account and security, Sign-in, Invitations and activation, each custom page, Add a page),
    Desktop / Phone, Undo, Redo, the draft status, Preview as an investor, Save draft, Publish (the one primary).
  - Left 272px: Add a block, its hint, the 13 blocks in five groups, Required on this page with a lock on each area and
    its hint, Revert to published.
  - Canvas: this page in a same-origin iframe in 19-15's preview mode, `?preview19=1&editor=1&as=<investor>#<route>`, at
    1280 scaled to fit or 390; the frame is inert and takes no pointer. An overlay holds one box per entry of the page
    document, placed on the frame's `[data-id]` and `[data-area]` sections (an area drawn in two places is boxed on its
    first place; an area drawn inside another names itself at its foot; an entry not drawn gets a 24px stand-in box).
    Each change writes the document into the frame's own workspace copy and redraws the frame in place (no reload).
  - Selection: 2px steel outline, the floating toolbar (drag handle, name, Move up, Move down, Duplicate, Delete, 44px
    each) above the block, below it when there is no room; required areas dashed, "<name> (required)" with a lock, toolbar
    Move up and Move down only; `remove` refuses a required area.
  - Drag from the library and drag of a block (by its handle or the block), the steel line "<block>: release to place it
    here", auto-scroll at the canvas edges; single-pointer ways: Move up / Move down and choosing a library block (added
    after the selected block). Keyboard: Tab to a block, Enter selects, Space lifts, Arrow Up/Down moves, Space drops,
    Escape restores the order at the lift. A focused block scrolls so its top is below the top bar and above the sheet.
  - Live region (polite): "{block} moved to position {i} of {n}.", "{block} added after {block}.", "{block} removed." with
    Undo for 10 seconds.
  - Every change: `NS.pageSchema.validate` (library pictures, open offerings) → `NS.studio.draft.set('pages.<pageKey>')` →
    history (50 steps per page per session; Ctrl/Cmd+Z, Shift+Ctrl/Cmd+Z). Status "Draft saved. {n} changes not
    published."; a failed save shows §14's error and leaving (Brand Studio, Page) asks "Your last change is not saved
    yet." [Leave without saving] [Stay], and the browser's unload asks too; a refusal with a path shows §14's server
    sentence; the 31st block shows §14's limit sentence; Publish is `NS.studio.draft.publish()` and shows "{n} blocks need
    attention before you can publish." when blocked; Revert to published asks §14's sentence and removes the page's draft.
  - Preview / Preview as an investor: `NS.preview19.open({ investorId, route, from: 'editor' })` ("Back to the page creator").
  - Phones: top bar keeps back, Page, Undo, Redo; canvas full width; settings as a bottom sheet 42% of the height with a
    handle and Move up / Move down / Duplicate / Delete (44px) at its top; bottom bar Add block (library as a sheet),
    Preview, Publish.
- `assets/css/editor19.css`: Hallmark stamp, every rule under body.edition-diy, console tokens only.
- `server/help/guide.md`: one line under ## skip (`console-page: the page creator, ...`); `node server/help/build.mjs`
  regenerated server/lib/help-guide.mjs with no byte change (skip lines are not in the built guide).
- `checks/editor19.js`: EDITOR19, nine parts, as the plan's behaviour block.

## Commits (wip/19-17)
- 530664c test(19-17): EDITOR19 check, RED (9 parts fail on the start tree)
- 801aea2 feat(19-17): the page creator: editor layout, canvas in preview mode, overlay, selection, phone sheet
- cc16a68 feat(19-17): add, move, drag, keyboard lift, live region, undo/redo, autosave, publish, revert, leave prompt, preview
- 04d4a00 docs(19-17): help guide skip line for the page creator route
- 17d1300 fix(19-17): canvas waits for the frame's body; ROLES19 always routes to its console-page stand-in
- 2cda16d style(19-17): editor19.css colour mixes as :root tokens, no transparent literal, focus-visible on every control
- (this SUMMARY)

## Screenshots for the owner (SHOTS19, final tree; 390x844 and 1280x800 each, each with a -full page shot)
Folder: /tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad/exec-19-17/shots19/
- editor-a-desktop.png, editor-b-desktop.png: the page creator on Home, desktop
- editor-a-phone.png, editor-b-phone.png: the page creator on Home, phone
- editor-sheet-a-desktop.png, editor-sheet-b-desktop.png: a block selected, its settings column and toolbar
- editor-sheet-a-phone.png, editor-sheet-b-phone.png: a block selected, the settings sheet with Move up / Move down / Duplicate / Delete
(The sample firm is Ashwell Ridge; its Hero has no picture yet, so the canvas shows "No picture yet. Choose one from your pictures.")

## Round 2 (orchestrator, after merge into wip/19-integ-w9 b8ac5762): the toolbar in dark

SLOPLINT19 (run by the orchestrator) gave `WARN 40 editor19.css:85 2.05:1 < 4.5:1 on body.edition-diy .pc-bar`. In dark,
tokens.css turns `--color-steel` light blue (#8FB3D9), and the toolbar's ink `--color-on-night` (#F5F8FC) stayed light.

- RED (EDITOR19 layout-desktop, on b8ac5762 + the new assertion only; `$O/red-2.txt`). The check measures each enabled
  toolbar button's computed `color` (its icons are drawn in currentColor) against the toolbar's computed background, and
  holds it to 4.5:1, the text ratio, which is stricter than 3:1 for icons:
  ```
  PASS layout-desktop light: the toolbar's icons on its ground are 4.5:1 or more (6.63, 6.63, 6.63, 6.63)
  FAIL layout-desktop data-theme=dark: ... (2.05, 2.05, 2.05, 2.05)
  FAIL layout-desktop device dark: ... (2.05, 2.05, 2.05, 2.05)
  EDITOR19: FAIL (parts run: 1) - layout-desktop
  ```
- Fix, all through tokens with no literal. In editor19.css's `:root` token block, `--pc-bar-ground: var(--color-steel)`
  and `--pc-bar-ink: var(--color-on-night)`. In dark, `--pc-bar-ink: var(--color-night)`, set both under
  `@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) }` and under `:root[data-theme="dark"]`. The hover
  and active mixes and the buttons' focus ring now read `--pc-bar-ink`, so in dark they darken the steel, and the hover
  stays visible.
- After:
  ```
  PASS layout-desktop light: ... (6.63, 6.63, 6.63, 6.63)
  PASS layout-desktop data-theme=dark: ... (8.81, 8.81, 8.81, 8.81)
  PASS layout-desktop device dark: ... (8.81, 8.81, 8.81, 8.81)
  NOTE WebKit not run: Chromium with the iPhone profile stands in; the owner's iPhone check covers Safari
  EDITOR19: PASS (parts run: 9)          (121 PASS lines, 0 FAIL)
  ```
- Dark screenshots are in /tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad/exec-19-17/dark/:
  editor-dark-{datatheme,device}-{desktop,phone}.png and editor-dark-{datatheme,device}-desktop-hover.png (Move down hovered).
  The canvas inside stays in the investor page's own appearance; only the page creator's chrome goes dark.
- SLOPLINT19 is still NOT RUN here (sloplint.mjs missing). The orchestrator re-runs it.
