---
phase: 19-brand-and-investor-overhaul
plan: 11
subsystem: self-serve console (the Brand Studio)
status: built; Task 3 verify FAILS on SAME SCREENS (P19-STUDIO), see below; owner check pending
requirements: [BR-21, BR-04, BR-14, BR-28, BR-24, BR-25]
key-files:
  created: [.planning/phases/19-brand-and-investor-overhaul/checks/studio19.js]
  modified: [assets/js/studio.js, assets/css/studio19.css, .planning/phases/18-ui-overhaul/checks/look-console-pages.js, .planning/phases/19-brand-and-investor-overhaul/checks/roles19.js]
base_commit: 413b444 (origin/wip/19-integ; server tests at base: pass 686, fail 0; this plan adds none)
---

# 19-11 SUMMARY: the Brand Studio

## Failures first

1. **SAME SCREENS: FAIL (parts run: 2) - console-desktop, console-phone.** Every console page is equal to the start commit
   except Portal and brand, where 19-02's rule P19-STUDIO does not apply. Measured on the final commit (offline reading of
   the two records with screens18.studioWhyNot; the four sections are joined, 300 lines desktop, 284 phone):
   - **One base control changed:** Theme › Header and navigation, Header color "White" (`tenant:nav`, value light) is no
     longer checked. The sample firms store `nav: 'light'`, which brand.js lookOf (19-03) treats as the old stored default,
     so the investor header resolves to direction B's **Graphite**; this plan's must_have says "unset values show lookOf's
     default as chosen", so Graphite is shown chosen. P19-STUDIO wants White checked as on the start tree. The two
     instructions contradict each other; I kept what investors will actually see (Graphite). Needs a ruling.
   - **New lines not in 19-UI-SPEC §14** (P19-STUDIO allows only §14 strings and §8 panel names). Each one is required by
     this plan's must_haves, and §14 has no words for it:
     - Shows on surfaces (§8 names, BR-21): Sign-in, Every page header, Invitations and activation, Data room, Browser
       tab, Links, Current page in the navigation, Charts, Email accent, Focus rings; and three from the mockup:
       "Home (cover block)", "Sign-in, until a sign-in picture is set", "Sign-in, invitation and activation".
     - Type notes (BR-04 "each shown as 'Aa' ... with label and note", brand.js FONTS notes): Classic, institutional; Light,
       calm; Clean, neutral; Traditional, institutional; Technical, precise; Sturdy, official; Modern, geometric.
     - Footer and links (BR-04, O21; §13.1 names "Footer layout (Columns, Single line), footer links" but §14 does not):
       Footer layout, Columns, Single line, Footer links, Label, Address, Add link; and the field errors I had to write
       (no §14 row exists): "Use an address that starts with https://.", "Up to 4 links.", "Enter a label of up to 32
       characters.".
     - "Arrange this page" (the plan's own words, Task 1 step 3).
   Resolution needs an orchestrator/owner decision: add these words to §14 (and so to lib19.copy), or widen P19-STUDIO to
   §8 surface names, FONTS notes and §13.1 names; and rule on the Header color default. I did not loosen the check.
2. **SLOPLINT19: NOT RUN (sloplint.mjs missing)** - Hallmark is not installed here (as instructed: the orchestrator runs it).
3. **Older checks expected to break, not run here** (they type into a field on diy.html Portal and brand and expect the live
   tenant to change at once; under BR-14 the change goes to the draft until Publish, and the fields now sit in the Pages
   section, not the first one): phase 06 `real-firm.js` (line 681, `#tb-support-phone`), phase 15 `workspace-server.js`
   (lines 95-125, `#tb-support-phone` saved to the server). Possibly phase 06 `forms-flow.js` (2819, 2894), phase 13
   `emails-page.js` (388, 589), phase 15 `roles-flow.js` (254), phase 18 `brand-marks.js` (193, waits for `.cs-marks`, which is
   still in the first section). Not run: outside this plan's verify; listed for the gate.

## Verify lines (verbatim)

RED (start tree, $O/red-1.txt):
```
STUDIO19: FAIL (parts run: 7) - layout, draft, theme, footer, showson, guard, pages
```
Task 1 (VERIFY1 rc=0; console.js unchanged against the base commit):
```
STUDIO19: PASS (parts run: 4)
```
Task 2 (VERIFY2 rc=0, final commit 1f02a39; 122 PASS lines, 0 FAIL):
```
NOTE WebKit not run: Chromium with the iPhone profile stands in; the owner's iPhone check covers Safari
STUDIO19: PASS (parts run: 7)
```
Task 3 (VERIFY3 rc=1, final commit 1f02a39):
```
SAME SCREENS: FAIL (parts run: 2) - console-desktop, console-phone
ROLES19: PASS (parts run: 2)
MANAGED SAME 19: PASS (parts run: 4)
SLOPLINT19: NOT RUN (sloplint.mjs missing)
SHOTS19: PASS (screens: 3)
```
Run separately because the verify chain stops at SAME SCREENS:
```
help-guide.test.mjs: # pass 9 / # fail 0
CONSOLE PAGES LOOK: PASS (parts run: 5)
```
SAME SCREENS detail: 60 PASS lines; the two FAIL lines are `admin console-brand` (desktop and phone) only.

## Commits (wip/19-11)
- 2118cf1 test(19-11): STUDIO19 (RED)
- c801393 feat(19-11): the Brand Studio (four sections, draft, Publish and Discard, Theme, Shows on)
- 1f02a39 feat(19-11): studio tabs and links for SAME SCREENS studioRec; CONSOLE PAGES LOOK 'studio' re-based; ROLES19 stand-in

## What was built
- `NS.studio.panel(section, key, { title, render, showsOn, order, hint })` (a later registration of the same key replaces
  the earlier in place), `NS.studio.draft` { get, set, count, publish, discard, applied }, `NS.studio.open(section)`.
- Draft (19-05 shape): `pages.<key>` -> draft.pages, `pages.custom` -> draft.custom, `pages.template` -> draft.template,
  `offerings.<id>` -> draft.offerings, any other path -> draft.fields. A field set back to its published value leaves the
  draft. Publish validates every draft page (NS.pageSchema.validate) and, only when NS.blocks.guard is a function, every
  block (ctx: NS.blocks.ctx(t) when present, else { t, ws, page, editor: false, direction }, t = tenant with the draft
  applied); failures counted as n block Publish with "{n} blocks need attention before you can publish." Publish applies
  fields, pages, custom pages, template and offering pictures, clears the draft and writes one audit entry.
- Discard: dialog "Discard {n} changes? Your published portal stays as it is." [Discard changes] [Keep editing].
- Panels: Brand assets › Identity, Logo, Color, Pictures (+ today's preview column and contrast report); Theme › Type and
  layout, Header and navigation, Footer and links, Buttons, corners and density; Pages › the nine §8 entries, Investor home
  page, Investor onboarding, Support and disclosures; Configuration last; the §14 Configuration line.
- Theme storage paths as the interfaces block: theme.header (rail/band/top/centered), theme.nav (string), theme.phoneNav,
  theme.buttons, theme.density, theme.footer.layout and theme.footer.links, radius (sharp/soft/round), font, appearance.
  Never theme.navItems, never 'center'.

## Deviations
1. **Sequencing (stated first, as the plan asks):** until 19-14 merges, Logo, Color and Hero are today's controls with
   today's handlers (console.js logo-file, hero-file, hero-remove, mark, preset, and the `colors.` / `logo.` bindings), so
   they apply at once as today, not through the draft. 19-14 moves them onto the draft.
2. **Today's controls keep their markup** (ids, `data-bind="tenant:<path>"`, labels) because SAME SCREENS P19-STUDIO requires
   each relocated control unchanged. On Portal and brand, studio.js wraps the tenant binder so these write the draft
   (`nav` is stored as `theme.nav`). New controls use `studio-set` with `data-path`, as the plan says. Both reach
   `NS.studio.draft.set`.
3. **Onboarding switches and support fields go to the draft too** (must_have BR-14 "every studio control writes
   tenant.draft"), so the sponsor must Publish them. This is what breaks the older checks in failure 3.
4. **"Preview as an investor"** (§14) is the select's label instead of §8's bare "Preview as" (not a §14 string). The select
   calls NS.preview19.open when 19-15 provides it; until then choosing an investor only records the choice.
5. **Shows-on and Configuration links** carry `data-studio-go` and run the studio-tab handler through one click listener, so
   the four tabs stay the page's only `studio-tab` controls (same-screens.js studioRec counts exactly four).
6. **Tasks 1 and 2 were built in one step** (one commit c801393) after RED; both verify blocks were run as written.
7. **Files outside the plan's list (each broken only by this plan's intended change):** `roles19.js` - its stand-in
   registered a handler only where none existed; this plan adds the real `studio-publish`, so the stand-in now wraps an
   existing handler (5 lines). `same-screens.js` was patched locally to dump the two records for reading P19-STUDIO's
   reasons and restored before commit (not committed).
8. **STUDIO19 floors:** checkboxes are measured as §15's "24px boxes in 44px rows" (allow24), and the demo's own sponsor /
   signed-in-as pickers (#demo) are hidden while floors measure (they are 12px demo controls on every page, not this page).
   Both stated in the check header.
9. CONSOLE PAGES LOOK 'forms' needed no change: it passes on the studio's first section; the re-base block says so.

## CONSOLE PAGES LOOK re-base (old -> new), as written at the top of look-console-pages.js
- 'studio': diy.html (EDITIONS[0]), words vs base diy.html -> index.html as staff (EDITIONS[1]), every assertion as written;
  shot managed-portal-and-brand-<size>, saveDom managed-brand-studio-<390|1280>. The diy assertions moved to STUDIO19
  'layout': h1 and headings, the 390px document, no script error, zero outside requests, diy-brand-studio-<390|1280>.html.
- 'forms': unchanged (passes on diy.html's studio and index.html).

## Screenshots (for the owner; 390x844 and 1280x800)
Folder: /tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad/exec-19-11/shots19/
studio-assets-b-desktop.png, studio-assets-b-phone.png, studio-theme-b-desktop.png, studio-theme-b-phone.png,
studio-pages-b-desktop.png, studio-pages-b-phone.png (each with a -full.png). Direction b only, as the Task 3 verify names.
STUDIO19 layout shots: .../exec-19-11/checks-out/studio19-layout-desktop.png, studio19-layout-phone.png.

Owner check pending. Nothing here is ready until the SAME SCREENS ruling is made and the owner has checked it on his iPhone.
