---
phase: 19-brand-and-investor-overhaul
plan: 23
requirements: [BR-26, BR-25, BR-27]
status: built; owner check pending
---

# 19-23 SUMMARY: the help guide for the Brand Studio and the page creator

Owner check pending. Nothing here is called ready before the owner has asked Ask me anything about the studio and the page creator himself.

## Failures and trade-offs first

1. **The guide did not fit with every new control named.** With full entries for the Brand Studio and the page creator the sponsor guide was 51,508 bytes (cap 48,000). Trimming the older entries' wording (every quoted name and fact kept) cut ~3,600 bytes; the last ~1,500 bytes could not come from older entries without dropping facts. The orchestrator chose option A: keep every start-guide fact and every name the must_haves and guide19.js list, and drop secondary sub-control names from the two new entries, keeping the panel each one sits in named. **Ask me anything no longer names these** (it still names their panel):
   - console-brand (29): Mark only; Logo for dark backgrounds; Browser tab icon; Monogram letters; Place the logo on a white tile; No logo file yet? Use a mark; Suggest colors from my logo; Accessibility check; Upload photo; Header color; The layout's own type; Navigation on phones; Footer layout; Footer links; Label; Address; Add link; Buttons; Density; Shown; Move up; Move down; Page name; Add a page; Sign-in picture; Choose from your pictures; Email header picture; Email accent; Open
   - console-page (25): Brand Studio; Add a page; Hero; Picture gallery; Single picture with caption; Picture and text; Property map picture; Logo strip; Text section; Quote from the sponsor; Key facts strip; Team grid with photos; Divider; Spacer; Call to action; Account and notices; Recent documents; None; Color; Picture; Tint; Phones; Desktops; Back to the page creator; Publish changes
   (Several of these are still named in the guide elsewhere, e.g. "Move up" and "Choose from your pictures" in console-page; the list is what each entry stopped naming.)
   The full entries are commit 20931dc, if the cap is ever raised.
2. **Margin is 5 bytes**: the sponsor guide is 47,995 of 48,000. Any later guide addition needs another trim.
3. **word.test.mjs test 2 was red on the start tree** at assets/js/studio.js:640, the support panel's `Show “Powered by ${E.poweredBy}”` toggle. Deviation (approved by the orchestrator, own commit 66f66ac): that one line was deleted. It could never render: studio.js:15 returns unless `E.diy`, and edition.js:40 sets `poweredBy` to '' in the self-serve edition. console.js keeps the managed edition's toggle. studio.js is not in this plan's files_modified.
4. RED of GUIDE19 failed studio and creator only, not caps as the plan expected: help-data.js was current on the w10 start tree. The RED line is still `GUIDE19: FAIL (parts run: 4)`.
5. Amendment (19-26): "Start from a template" is not written (guide19.js checks it is absent); Theme › Layout with the ten layouts and "sets this.", and Brand assets › Investment photos, are written.

## What was built

- server/help/guide.md: console-brand rewritten for the Brand Studio (title line, draft bar, four sections, every registered panel, the ten layouts, "sets this.", Shows on, See it across the portal, Configuration); a console-page entry (Add a block and its five groups, Required on this page, the toolbar, the keyboard, Undo/Redo, the block settings, Save draft, Preview as an investor, Publish, Revert to published, the phone bar and sheet) replacing its skip line; the custom-page skip line kept. Older entries shortened in wording only.
- server/lib/help-guide.mjs and .planning/tools/preview/help-data.js regenerated.
- checks/guide19.js (`// gate: node`): parts studio, creator, facts, caps; `--sizes`; `--capture <dir>` (authoring helper).
- server/test/word.test.mjs: test 2 "2 phase 19 files carry no vendor or product name" over the ten phase 19 JS files and nine *19.css files, comments stripped, VENDORS read from P6 lib.js (19-24's additions included) plus the forbidden word; a temp copy with "Powered by Hallmark" planted must fail, a name in a comment must not count. Marker `// gate: tests 2`.

## Authoring method

HELP SCREENS `--only console` reached only the Brand assets section (`HELP SCREENS: PASS (parts run: 1)`), so the other screens were captured with guide19.js `--capture` (`GUIDE19 CAPTURE: PASS (parts run: 1)`): studio-assets, studio-theme, studio-pages, studio-preview, page-creator, page-creator-blocks, page-creator-required, page-creator-phone, page-creator-phone-sheet. The entries were written from those texts; every quoted name is checked against assets/js by help-guide.test.mjs.

## Sizes (bytes)

| | start (w10) | full entries | final |
|---|---|---|---|
| sponsor | 47,163 | 51,508 | 47,995 |
| investor | 15,738 | 15,738 | 15,358 |
| rules | 3,400 | 3,400 | 3,400 |

## REPLACED table (guide19.js)

| old name | new name | looked up in |
|---|---|---|
| Hero image | Pictures | studio-assets.js (the Pictures panel's library replaced 19-11's relocated Hero image field; the old words remain only in studio.js's overridden render and the managed console.js) |

## RED

red-1 (GUIDE19 on the start tree):
```
FAIL studio the console-brand entry names every section, panel and control (43 names, each quoted)
FAIL creator a console-page entry exists
FAIL creator no console-page skip line
FAIL creator the console-page entry names every control (26 names, each quoted)
FAIL creator the console-page entry gives the keyboard (Space lifts, Arrow keys move, Space drops, Escape cancels) and the phone sheet
GUIDE19: FAIL (parts run: 4) - studio, creator
```
red-2 (word.test.mjs on the start tree):
```
HIT assets/js/studio.js:640: ${canConfigure() && E.poweredBy ? tCheck(`Show “Powered by ${E.poweredBy}”`, ...
not ok 2 - 2 phase 19 files carry no vendor or product name
# pass 1
# fail 1
```

## Verify (last lines)

Final runs on the w11 tree (wip/19-23 at 14ef553 = this plan merged with origin/wip/19-integ-w11 fa44ff3, which holds 19-20 final):
```
GUIDE19: PASS (parts run: 4)
NOTE sizes: sponsor 47995 bytes, investor 15358, rules 3400
help-data.js: current (guide d1206e903dc7)     (make-help-data.mjs --verify)
server tests: # pass 716 / # fail 0
MANAGED SAME 19: PASS (parts run: 4)
STUDIO19: PASS (parts run: 1)            (--only pages)
```

Earlier runs, w10 tree, before the merge:

Run on the w10-based tree (origin/wip/19-integ-w10 + this plan's commits). 19-20 was not yet signalled final, so it is NOT merged in these runs; they are to be repeated after `git merge origin/wip/19-20`.
```
GUIDE19: PASS (parts run: 4)            (P19_BASE_COMMIT = start commit 90b8f98; facts part also PASS with bd6a7ed0)
NOTE sizes: sponsor 47995 bytes, investor 15358, rules 3400
help-data.js: current (guide d1206e903dc7)     (make-help-data.mjs --verify)
server tests: # pass 716 / # fail 0      (base 715 + 1; word.test.mjs marker '// gate: tests 2'; help-guide.test.mjs unchanged)
MANAGED SAME 19: PASS (parts run: 4)
STUDIO19: PASS (parts run: 1)            (--only pages: Support and disclosures panel, after the studio.js line removal)
```

## Commits

- 9478128 test(19-23): GUIDE19 (RED)
- 20931dc feat(19-23): guide entries for the Brand Studio and the page creator (full entries, over the cap)
- 00ff72c test(19-23): word.test.mjs test 2 (RED on studio.js:640)
- 66f66ac fix(19-23): remove the unreachable Powered-by toggle line from studio.js (deviation)
- b2d47e0 feat(19-23): sponsor guide trimmed to 47,995 bytes; preview help regenerated
- 14ef553 merge wip/19-integ-w11 (19-20 final)
- this SUMMARY
