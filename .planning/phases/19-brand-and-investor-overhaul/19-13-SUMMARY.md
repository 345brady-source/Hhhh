---
phase: 19-brand-and-investor-overhaul
plan: 13
status: built, owner check pending
base: 980631aa (origin/wip/19-integ: waves 1 and 2 except 19-11)
branch: wip/19-13
---

# 19-13 SUMMARY: sponsor blocks, compose, galleries, custom pages

## Failures first

- **No failure in this plan's own checks.** Every verify line below passed on the final tree.
- **Found, not this plan's file (19-09, reported, not fixed):** `assets/css/investor19.css:200` reads
  `padding-bottom: calc(var(--space-24) + env(...))` on A's phone `main`, but `--space-24` is defined nowhere in
  `assets/css/` (tokens.css stops at `--space-20`). The declaration is invalid at computed-value time, so A's phone page
  has no room above the fixed bottom tab bar: on the custom-page phone shot the last footer lines sit under the bar.
  The fix belongs to 19-09's file (define `--space-24: 96px` in tokens or use `calc(2 * var(--space-12))`). This plan
  uses `calc(2 * var(--space-12))` for its own 96px spacer for the same reason.
- **Owner check pending.** Nothing here is ready until the owner has looked at it on his iPhone (19-25).

## Re-run after merging origin/wip/19-integ (85fb160, contains 4f9f864c: 19-12 merged)

Merge commit 39e3a30 (clean, no conflict). Task 2's verify re-run on the merged tree, exit 0:
```
BLOCKS19: PASS (parts run: 7)          (0 FAIL lines)
MANAGED SAME 19: PASS (parts run: 4)
SLOPLINT19: PASS (files: 1)            (ran with Hallmark sloplint installed here; deviation 4)
SHOTS19: PASS (screens: 1)
# pass 9 / # fail 0                    (help-guide.test.mjs)
```

## Verify lines (verbatim)

RED (`$O/red-1.txt`, start tree 980631aa, before blocks.js had a body):
```
BLOCKS19: FAIL (parts run: 7) - each-block, guard, gallery, compose, pictures, custom-page, floors
```

Task 1 (`$O/t1.txt`):
```
BLOCKS19: PASS (parts run: 5)
```
and `! grep -q 'innerHTML *= *[a-z]*\.text\b' assets/js/blocks.js` held (verify exit 0).

Task 2 (final tree, verify exit 0):
```
BLOCKS19: PASS (parts run: 7)                      ($O/t2.txt: 369 PASS lines, 0 FAIL, one NOTE WebKit not run line)
MANAGED SAME 19: PASS (parts run: 4)               ($O/ms.txt, P19_BASE_COMMIT=980631aa)
SLOPLINT19 assets/css/blocks19.css FAIL 0->0 REFLEX 0->0 WARN 0->0 (not in the baseline)
SLOPLINT19: PASS (files: 1)
SHOTS19: PASS (screens: 1)
# fail 0     (server/test/help-guide.test.mjs: # pass 9)
```

Extra, because blocks19.css puts `container-type: inline-size` on the investor `main`:
```
FRAME19: PASS (parts run: 5)        (--only rail,band,phone-tabs,phone-strip,nav)
```

Server test count at step 0: `# pass 705`, `# fail 0` ($O/base-count.txt). This plan adds no server test (+0 declared).

## Commits (wip/19-13)

- 48ae92a test(19-13): BLOCKS19 check, RED (7 parts fail on the start tree)
- 4e05135 feat(19-13): blocks render, guard, compose, doc, ctx and the custom page
- 0110d39 feat(19-13): offering galleries, phone strip, guide skip line, sloplint clean
- (this SUMMARY)

## What was built

- `assets/js/blocks.js` (body under 19-05's header; the module-contract line now names `doc` and `ctx` after compose,
  and the markup-contract line says `hdr-centered`, as the plan's step 2 says; no other header line changed):
  - `render(block, ctx)`: the 13 block types in every §11.2 variant (Hero 5, gallery grid 2/3/4 + mosaic, slideshow,
    masonry 2/3, picture 3, picture and text 2, team 2/3/4 from `tenant.team`, quote 2, text 2, key facts 3/4/6 on
    paper/tint/band (defaults: the firm's headline figures 1-3), map 2, divider 2, spacer 3, logos 4/6/8, CTA 2) with the
    common settings as classes. Every sponsor string is escaped; a line break is the only formatting (one br). Links only
    in Call to action, to `#investments`, `#documents`, `#distributions`, `#messages`, `#room` or `#subscribe-<id>` of an
    offering with status Raising; any other action draws nothing. A pictured block without a picture is absent for
    investors and shows `No picture yet. Choose one from your pictures.` with `ctx.editor`; an empty Hero is never filled.
  - `guard(block, ctx)`: `{ ok, ratio, need: 4.5, role, text, ground }` from the theme tokens in force (light or dark as
    shown); over a picture, the band layer at `NS.brand.scrim`'s opacity (`scrim` in the result) and the worst ratio
    over a white and a black pixel. `ctx.tokens` judges a given token set (the forced-failure case).
  - `compose`, `doc`, `ctx` exactly as the plan's interfaces; a fixed area missing from a document is drawn last.
  - `offeringGallery`: grid (mosaic with `View all {n} photos`; on phones the swipe strip, a focusable region
    `Pictures, swipe for more`, scroll-snap x mandatory) or slideshow (`Previous picture` / `Next picture`, thumbnails
    `Picture {i}` as buttons with aria-current, `{i} of {n}`, caption; on phones without arrows); never autoplays.
  - `gallery-prev`, `gallery-next`, `gallery-thumb` handlers and Arrow keys on the focused slideshow; position kept per
    gallery id in memory.
  - `NS.views['custom-page']` (portal mode): `#p-<slug>` inside `NS.frame.shell`; an unknown, unpublished or draft-only
    slug (outside preview) goes to Home. The page name is the page's h1 (visually hidden: the sponsor's own word).
- `assets/css/blocks19.css`: every block and gallery in both directions, tokens only, density honoured on coloured
  grounds, phones below 900px, no transition anywhere.
- `server/help/guide.md`: the one skip line for `custom-page`. `node server/help/build.mjs` ran; it writes no skip lines
  into `server/lib/help-guide.mjs`, so that file is byte-identical (nothing to commit).
- `checks/blocks19.js`: BLOCKS19, 7 parts as the plan's behavior list.

## Deviations

1. **`checks/shots19.js` edited (outside the file list).** The plan's verify needs `SHOTS19: PASS (screens: 1)` for
   `custom-page` "(the check's About us page)", but no sample firm publishes a custom page, so shots19 reported
   `NOTE custom-page not on this tree` and `SHOTS19: PASS (screens: 0)`. Smallest fix: when the sample firm has no
   published custom page, shots19's custom-page opener publishes an About us page (pictures drawn on a canvas and
   accepted through NS.pictures; nothing from the internet) before it opens it. No other screen changed.
2. **Quote measure 45ch, not §5.1's 40ch.** Hallmark sloplint (the plan requires PASS) warns on any prose measure under
   45ch; 45ch is the nearest value that passes. The editor stand-in's line is 45ch for the same reason.
3. **BLOCKS19 floors on A's phones** (bottom tab bar): the custom page lives in Menu (§13.3), so no visible nav link is
   current; floors runs there with `current: false` and the part then opens Menu and requires About us to be its one
   current link (as FRAME19 does for Menu layouts).
4. **Hallmark sloplint installed in this container** from Nutlope/hallmark at 04977e1 (the commit AUTOPILOT names) into
   `/root/.claude/skills/hallmark` so SLOPLINT19 could run (19-08 and 19-09 reported NOT RUN). Nothing committed.
5. **Commit trailer session line** uses this session's link (the system's attribution), not the one in build-session.md.

## Screenshots for the owner (390x844 and 1280x800, both directions)

SHOTS19 (`$O/shots19`, index.txt beside them):
- custom-page-a-phone.png, custom-page-a-phone-full.png, custom-page-a-desktop.png, custom-page-a-desktop-full.png
- custom-page-b-phone.png, custom-page-b-phone-full.png, custom-page-b-desktop.png, custom-page-b-desktop-full.png

BLOCKS19 (`$O/checks-out/blocks19`): each-block-{a,b}-{1280,390}, guard-{a,b}-{light,dark},
gallery-modes-b-1280, gallery-offering-{a-1280,a-390,b-390}, custom-page-{a,b}-1280, floors-about-{a,b}-{375,390,1280,1440}
(each with a -full page shot).

`$O` = `/tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad/exec-19-13` (this container's
scratch; the shots are regenerated by the commands above on any tree with the reader-data setup).

Owner check pending.
