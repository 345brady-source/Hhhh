---
phase: 19-brand-and-investor-overhaul
plan: 29
status: built; Task 1 and Task 2 verifies PASS; Task 3 verify FAILS on lines that fail identically on the start tree (see Failures); SLOPLINT19 NOT RUN (sloplint.mjs missing, orchestrator runs it); owner check pending
start: origin/wip/19-integ-w2 04181ef9 (orchestrator's change to Setup)
branch: wip/19-29
files:
  new: [assets/js/layouts.js, assets/js/layout-{office,cinematic,bento,quarterly,split,monolith,atrium,gallery,nightdesk,timeline}.js, assets/css/layout-{same ten}.css, .planning/phases/19-brand-and-investor-overhaul/checks/layouts19.js, .planning/phases/19-brand-and-investor-overhaul/checks/layoutlib19.js]
  modified: [assets/js/portal.js, assets/js/frame.js, diy.html, portal.html, .planning/phases/19-brand-and-investor-overhaul/checks/shots19.js]
---

# 19-29 SUMMARY: the Home engine, ten inert layout slots, LAYOUTS19

## Failures (first)

1. **Task 3's automated verify does not pass.** Three checks do not end with their PASS line; each fails the same way on
   the start tree 04181ef9 (run from a worktree at that commit, same settings; `diff` of the sorted FAIL lines empty), so
   none is caused by this plan:
   - `INVESTOR PAGES LOOK: FAIL (parts run: 5) - ledgers, chart, pages` (start tree: identical). Table heads, chart labels
     and dates expected in Ysabeau SC are Hanken Grotesk, and Documents / Updates / Account / sign-in lose their panels:
     phase 19's new type and look (19-27 and earlier) against phase 18's expectations. Owner of the re-based look
     checks: 19-43.
   - `OFFERINGS PAGE: FAIL (parts run: 5) - steps` (start tree: identical): the console offering review's lines and
     headings differ from its base (run with P18_BASE set to the start tree's files; not re-run with P18_BASE_COMMIT).
   - `OWN FONTS: FAIL (parts run: 9) - index-desktop, index-phone` (start tree: identical): the check expects the ten
     layouts' font stylesheets on index.html, which no phase 19 plan may edit (BR-01). The check needs its index parts
     limited to the managed pair; not this plan's file.
2. **CSP PAGES: FAIL (parts run: 4) - console-webkit, portal-webkit**: WebKit is absent on this machine
   (`Executable doesn't exist at /opt/pw-browsers/webkit-2359`); both WebKit parts are NOT RUN by the orchestrator's rule.
   The two Chromium parts pass (17 PASS lines, no other FAIL).
3. **SLOPLINT19: NOT RUN (sloplint.mjs missing)** on the ten stub stylesheets: recorded; the orchestrator runs it.
4. **FLOWS LOOK failed on my first run** (`dialogs-desktop, dialogs-phone`: "P18_BASE_COMMIT is set"): my run gave it
   P18_BASE (a folder), not the commit. Re-run with `P18_BASE_COMMIT=04181ef9`: `FLOWS LOOK: PASS (parts run: 6)`.
5. **LAYOUTS19 is red by design** until the layout plans land: 'own' for all ten; 'screens' (header keyboard order:
   today's header has Ask me anything before the tabs), 'honours' (appearance, headerColor: no --lay-* tokens) and
   'contrast' (FRAME19's floors read --lay-ink) wait for 19-43 and each layout plan. Only office's photos and facts are
   proven green here.
6. Two LAYOUTS19 bugs found by the RED run and fixed before the RED commit: computed colours in oklch() read as 0:1
   (now converted through a canvas), and the keyboard walk started from the last clicked point (now from a probe placed
   first in the body). red-1.txt was taken before these fixes (it still FAILs all six parts).

## Verify lines (verbatim)

Task 1 (RED, start tree 04181ef9; run with `--layouts office --screens home` so the screens part opens one screen, not 1260):
```
LAYOUTS19: FAIL (parts run: 6) - own, screens, photos, facts, honours, contrast
```
Task 1 verify (`--only own`, all ten):
```
LAYOUTS19: FAIL (parts run: 1) - own
```
Each stub fails exactly as intended: no token blocks (a)/(b), no `NS.layout.register('<key>', ...)`, --lay-key unset,
`NS.layout.impl(key)` null. Twenty files, twenty links on diy.html and portal.html, none on index.html: the verify's
automated line holds.

Task 2 verify:
```
LAYOUTS19: PASS (parts run: 2)            (--layouts office --only photos,facts)
SAME SCREENS: PASS (parts run: 2)          (P19_LAYOUT=office, --only investor-desktop,investor-phone, against 04181ef9)
```
SAME SCREENS printed `NOTE the tree changed while part investor-phone ran; its result is not kept for a rerun`: I made
the Task 1/2 commits while it ran; no file content changed (every product edit was on disk before the run started).
Facts lines: `Home holds every figure (15), investment name (3) and action (7) of the model (missing: none)`; the
published Text block right after the last `portfolio` section and the Quote block after the last `investments`
section, each once, as direct children between sections.

Task 3: SHOTS19, server suite and the regression run, each output in $O/reg/<name>.txt, expected lines in
$O/reg/expected.txt (19 lines, from each file's own `// last` marker):
```
SHOTS19: PASS (screens: 6)
SHOTS19: PASS (screens: 1)
# pass 715
# fail 0
PICTURES19: PASS (parts run: 6)
STUDIO19: PASS (parts run: 7)
HELP CHAT: PASS (parts run: 10)
INVESTOR FRAME: PASS (parts run: 5)
INVESTOR SIGNIN: PASS (parts run: 7)
OWN FONTS: FAIL (parts run: 9) - index-desktop, index-phone          (start tree: the same)
CSP PAGES: FAIL (parts run: 4) - console-webkit, portal-webkit       (WebKit absent: NOT RUN)
FRAME19: PASS (parts run: 11)
SIGNIN19: PASS (parts run: 6)
FOUNDATION LOOK: PASS (parts run: 6)
INVESTOR PAGES LOOK: FAIL (parts run: 5) - ledgers, chart, pages     (start tree: the same)
BLOCKS19: PASS (parts run: 7)
FLOWS LOOK: PASS (parts run: 6)                                       (re-run with P18_BASE_COMMIT)
ESIGN LOOK: PASS (parts run: 4)
OFFERINGS PAGE: FAIL (parts run: 5) - steps                          (start tree: the same)
SAME SCREENS: PASS (parts run: 1)                                     (--only console-desktop)
MANAGED SAME 19: PASS (parts run: 4)
SLOPLINT19: NOT RUN (sloplint.mjs missing)
```
Server count 715 equals the start tree's (base-count.txt); no server file changed.

## What was built

- **assets/js/layouts.js**: `NS.layout { register, impl, current, model, parts, renderHome, after, blockSlots }` per the
  interfaces block. The model reads every figure back out of portal.js's own markup (portfolioHTML, investmentsHTML,
  overviewHTML through `NS.portalKit.homeParts`), so no figure is formatted twice and no figure logic is copied.
  `blockSlots(html, pageKey, ctx)` is the one slot function (Home here; 19-44 reuses it for every other page).
- **Default composition** (every layout until its plan lands): today's Home, unchanged except the investments' photos:
  P.cover as today's `hm-banner` (now `<section ... data-slot="home-cover">`), heading, the two columns, a 56px photo
  before each investment's name in the table (`span.ip-pic[data-slot=investment]`), `ip-nopic` on rows without one,
  `ip-nocover` on `.ip-home` without a cover. `NS.layout.after` drops a picture whose file is missing or fails to load.
- **portal.js**: `NS.portalKit.homeParts` (references to the existing functions) and the self-serve branch of
  `NS.views.overview.render` / a new `after`; the managed branch is today's code.
- **frame.js applyBody**: adds `lay lay-<key>` (self-serve only), keeps look-*/hdr-*.
- **Twenty stubs**: each CSS holds its mockup's Hallmark stamp (first three lines of MOCK/<letter>.css) and the L6
  contract comment; each JS the contract comment only. Total stub stylesheet bytes: 17,814 (ten static links after
  investor19.css); layouts.js plus the ten stub scripts: 33,072 bytes.
- **LAYOUTS19** (six parts, `--layouts`, `--screens`) and **layoutlib19** (KEYS/LAYOUTS read from this tree's brand.js,
  mockPhotos, mockSlots, open, seedPhotos, emptyBlocks, tabular, overflow, textOverPhoto, baseText, visibleText).
- **SHOTS19**: exports `{ NAMES, OPEN, sample, use, DAY }` (main only when run directly, so layoutlib19 reuses its
  openers); new screens signin-code, reset, accept; `--layouts`, `--photos mock|none`, `--appearance light|dark`.

## Deviations and decisions (recorded, each for the orchestrator to overrule)

1. **Default composition keeps today's arrangement**, not the literal order "heading, notices, total, figures, ladder":
   the plan also says "no visible change except the investments' photos" and every look check must still pass; the
   portfolio section keeps today's order (ladder, figures, total sentence) with each as its own part section inside it.
2. **No wrapper where today's flex columns use child selectors**: notices (and the new subscriber's pieces) get
   `data-part` / `data-area` on their own root elements instead of a wrapping `<section>`, because portal.css styles them
   as `.hm-main > .es-banner`, `.hm-main > .done-box`, `.hm-main > .empty`; a wrapper would move them. Registered layouts
   get the contract's `P.notices` section.
3. **Blocks only from a stored document**: with no published (or, in the preview, draft) Home document no block is
   inserted. pageSchema's default documents hold Hero and Welcome blocks, so drawing compose's default would add a
   second cover. With a cover drawn, the published document's first Hero block is left out (it is the cover, L6 chain).
4. **homeParts** adds `newSubscriber(inv)` (today's new-subscriber pieces) to the plan's list.
5. **Allocation label** uses the plan's §14 wording "Current value by investment: {list}" with `{name} {value}` joined by
   ", ": the string is not in §14 yet (19-30 adds §14 strings).
6. **seedPhotos 'white'/'black'** draws the solid 2400x1600 JPEGs on a canvas in the page (not through lib19.pictures,
   which draws other files); 'broken' stores a picture record whose file is absent, so `NS.layout.after`'s removal path is
   what is proven.
7. **Owner pictures with `--photos mock` for office show no cover**: Private Office's mockup (h) has none; the
   investments' photos are drawn.
8. **LAYOUTS19 'screens' keyboard order** follows the plan (skip link, lockup, tabs, Ask me anything, investor menu).
   Today's header puts Ask me anything before the tabs in the DOM, so this part is red until 19-43 rebuilds the header.
9. Session URL in commit trailers is this session's (the system's attribution note replaces build-session.md's).

## For 19-43 (flows and applyBody)

Probe on this tree with layout bento: signin, signin-code, reset, accept, invite, coinvestor, activation, join, esign,
taxdoc carry `lay lay-bento`; **dataroom (#room) does not** (dataroom-ui.js never calls applyBody, and its body keeps
none of the frame classes). Several flows only carry the classes because applyBody ran on an earlier page; frame.js is
19-43's next.

## Owner screenshots (Owner check pending)

Folder: /tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad/exec-19-29/shots19/
home-office-desktop.png, home-office-phone.png (photos from the mockup), home-office-nophoto-desktop.png,
home-office-nophoto-phone.png, investments-office-*, documents-office-*, signin-office-*, signin-code-office-*,
reset-office-* (each with -full). index.txt holds only the second run's lines (each SHOTS19 run rewrites it).

## Commits

- 2043a89 test(19-29): LAYOUTS19 and layoutlib19 (RED); SHOTS19 openers exported, signin-code, reset, accept, --layouts, --photos, --appearance
- 267d4ea feat(19-29): NS.layout engine, ten inert layout slots (stubs), page links, body lay lay-<key>
- ffe4a68 feat(19-29): self-serve Home through NS.layout.renderHome; NS.portalKit.homeParts; investments' photos in the Home table
- (this commit) docs(19-29): SUMMARY
