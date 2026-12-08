---
phase: 19-brand-and-investor-overhaul
plan: 30
status: built; Task 3 verify FAILS on SAME SCREENS (cause below, not loosened); SLOPLINT19 NOT RUN here; owner check pending
branch: wip/19-30 (from origin/wip/19-integ-w2 04181ef9)
---

# 19-30 SUMMARY: Brand Studio layout picker, honours rule, the layout's own type, Investment photos

Nothing here is ready until the owner has checked it himself (19-42 / his iPhone walk).

## Failures first

1. **SAME SCREENS: FAIL (parts run: 3) - console-desktop, console-phone** (the verify's base, P18_BASE_COMMIT=04181ef9):
   ```
   FAIL console-desktop admin console-brand › Brand assets: content lines #107 of 134/146: base "Investor portal preview" plan "Investment photos"
   FAIL console-desktop admin console-brand › Theme: content lines #16 of 105/115: base "Type and layout" plan "Layout"
   FAIL console-phone admin console-brand › Brand assets: content lines #103 of 130/142: base "Investor portal preview" plan "Investment photos"
   FAIL console-phone admin console-brand › Theme: content lines #12 of 101/111: base "Type and layout" plan "Layout"
   ```
   Cause: the same as 19-14's failure 1. The start commit already has the Brand Studio, so both trees record the four
   sections and same-screens.js compares `console-brand › <section>` line by line. P19-STUDIO only applies when the base
   has the old single Portal and brand page (screens18.js joinStudio). No rule covers a new panel in an existing studio.
   Not loosened. Needs an orchestrator ruling on the base for studio plans.
   **Against PRE19 (P18_BASE_COMMIT=bd6a7ed0)**, P19-STUDIO's own reason was read through a local, uncommitted log
   line (restored before each commit):
   - first `a base line is missing: Header`. That was caused by 19-30 and is fixed (see Deviations 2).
   - then `a new line not in §14: Kestrel Bay Fund II, L.P.` (an offering name). Fixed for the Investment photos rows
     (Deviations 3).
   - then `a new line not in §14: Private OfficeA navy side rail, every figure aligned`. Fixed in the product: `<br>`
     between each card's label and note, as the Header cards have.
   - now `a new line not in §14: Documents`. This comes from preview19.js (19-15's Preview section), not this plan.
     **Pre-existing:** the start commit 04181ef9 itself fails P19-STUDIO against PRE19 (`a new line not in §14: Kestrel
     Bay Fund II, L.P.`, the Preview section's list). Run on a worktree of 04181ef9:
     `SAME SCREENS: FAIL (parts run: 1) - console-desktop`.
   - console-team (both sizes): 15-11's Team hint line. Pre-existing and already on the owner list (19-14 failure 1).
   - selftest passes, including `control studio-honour-control passes` and `fault studio-honour-fault caught`.
2. **SLOPLINT19: NOT RUN (sloplint.mjs missing)**. Hallmark is not installed in this session; the orchestrator runs it on
   assets/css/studio19.css.
3. **BRAND MARKS: FAIL (cases run: 10) - report, picker** (P18_BASE_COMMIT=04181ef9). **The same result on the start
   commit 04181ef9** (worktree run: `BRAND MARKS: FAIL (cases run: 10) - report, picker`), so it is not 19-30's:
   - report: 19-26's `lay-accent*` tokens are not in the check's list of allowed new tokens.
   - picker: Crest goes to the 19-14 draft (`{"stored":"wing","pressed":["crest"]}`).

   Without a start tree, the first run also failed old, radii and pair with "no start tree".

## Verify lines (verbatim)

Task 1 (RED, start tree; $O/red-1.txt, $O/lib.txt):
```
STUDIO19: FAIL (parts run: 9) - layout, photos
LIB19 SELF-TEST: PASS (cases run: 3)
```
Task 2 (commit ab0b9d04 plus the `<br>` fix; the verify block passes):
```
NOTE WebKit not run: Chromium with the iPhone profile stands in; the owner's iPhone check covers Safari
STUDIO19: PASS (parts run: 9)
```
Task 3:
```
STUDIO19: PASS (parts run: 9)
SAME SCREENS: FAIL (parts run: 3) - console-desktop, console-phone
CONSOLE PAGES LOOK: PASS (parts run: 5)
MANAGED SAME 19: PASS (parts run: 4)
SLOPLINT19: NOT RUN (sloplint.mjs missing)
SHOTS19: PASS (screens: 2)
ROLES19: PASS (parts run: 2)
BRAND MARKS: FAIL (cases run: 10) - report, picker      (identical on the start commit)
REAL FIRM: PASS (parts run: 9)
SAME SCREENS (P18_BASE_COMMIT=bd6a7ed0, --only console-desktop): FAIL (parts run: 1) - console-desktop   [preview19 "Documents" + 15-11 Team, both pre-existing]
```

## What was built

- **Theme › Layout** (order 5, Shows on: Every investor page; Sign-in): ten cards in 19-26 L2 order. Each card is a radio
  (`name st-layout`, `data-change studio-set`, `data-path theme.layout`) with a drawing drawn for this plan from each
  mockup's desktop arrangement (viewBox 160x100, 1.5px strokes, one fill in the sponsor's primary), the label and the
  note. The current layout is checked (layoutOf of the draft-applied tenant). Choosing one writes the draft only.
  Publish makes `tenant.theme.layout` live.
- **Honours (19-26 L4)**: each Theme control goes through `honoured(<L4 name>, html)`. A control the layout does not
  honour is replaced by `<p class="st-sets">{Layout} sets this.</p>`. Header shape is never drawn (all ten layouts set it).
  Header color is drawn for office, cinematic, bento and nightdesk. Appearance, Corners, Buttons, Density, Navigation on
  phones and Typeface are drawn for all ten. Measured: under bento, "Bento sets this." once; under quarterly, "Quarterly
  sets this." twice.
- **Typeface**: the first option is "The layout's own type" (value `layout`). Its 'Aa' is in the layout's display face
  and its note reads "{display} over {body}" (e.g. "Cormorant Garamond over Libre Baskerville"). The checked option is
  read from layoutOf, so an unset font shows as the layout's own. loadPairFaces also links the chosen layout's stems.
- **Brand assets › Investment photos** (order 45, registered from studio.js with NS.studio.panel; studio-assets.js not
  edited; Shows on: Investor home page; Offering pages): one row per offering.
  - Each row has a 3:2 thumbnail (NS.pictures.img), the name, a file control labelled Upload photo / Replace photo
    (accessible name "Photo for {name}") and Remove when a photo is set.
  - Uploads go only through `NS.pictures.accept(file, 'offering')`.
  - The new picture becomes `draft offerings.<id>.pictures[0]`, replacing the previous first picture; the rest are kept.
    It also joins a draft pictures list when the draft has one, as 19-14's uploads do.
  - Refusals show the pipeline's §14 sentence in the row.
  - Every action checks the configure permission.
- The Home cover stays the Pictures panel (19-14), whose Shows on lists "Home (cover block)".

## The §14 words for the owner's check (the planner's proposal, recorded as such)

Layouts (studio): Layout; the ten labels and notes of 19-26 L2; {Layout} sets this.; The layout's own type; {display} over
{body}; Investment photos; One photo for each investment, shown with it on your investors' home page.; Upload photo;
Replace photo; Photo for {name}.
Layouts (investor): Current value by investment: {list}; In this account; Investments, scroll sideways; Read the update.

## P5 control ruling, for the owner's check in 19-42

Nothing the investor or sponsor has today stops working:
- Appearance and Corners are honoured by all ten layouts.
- Header color only by the four layouts with a header surface (office, cinematic, bento, nightdesk).
- Header shape is set by every layout.

A control a layout sets is not drawn; its line stands in its place. The planner read this from the mockups; it is an open
question for the owner.

## Deviations (each the smallest fix, files named)

1. studio19.js: 19-11's part `layout` is renamed `page`, because the plan names the new picker part `layout` and expects
   9 parts. The theme part now checks Header shape as "not drawn, its line shown" instead of pressing its four options,
   because 19-30 removes that control under every layout by design. Its pair list is limited to FONTS keys; the 'layout'
   option is pressed in the Typeface control list as the plan says.
2. screens18.js (in the plan's list):
   - P19-FONT admits the first 'layout' radio (plan step 6).
   - P19-STUDIO additionally:
     - drops an admitted control's group legend (Header, Header color);
     - reads PRE19's Header colour legend "Header" as 19-11's "Header color", or drops it when the layout sets that
       control. Until now it matched only because the Header shape fieldset also had the legend "Header".
3. same-screens.js (outside the list; broke only because of this plan's intended panel): studioRec records the offering
   names (`p19offers`), and P19-STUDIO accepts them as sponsor data.
4. lib19.js: slots may be capitalised (`{Layout}`). Each layout label and note is also its own key (`layoutLabel_<k>`,
   `layoutNote_<k>`) so screens18's copy19.any finds them; `copy.layoutLabels` and `copy.layoutNotes` are
   non-enumerable arrays.
5. Product: `<br>` between a layout card's label and note (the Header cards' markup), so each reads as its own line.

## Screens (scratchpad, deviceScaleFactor 1)

S=/tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad/exec-19-30
- $S/checks-out/studio19-layouts-desktop-full.png, studio19-layouts-phone(-full).png (Theme: the ten cards, "Bento sets
  this.", the layout's own type first)
- $S/checks-out/studio19-photos-desktop-full.png, studio19-photos-phone(-full).png (a photo set, Replace photo and
  Remove, the 700-pixel refusal in the row)
- $S/shots19/studio-theme-b-{desktop,phone}(-full).png, studio-assets-b-{desktop,phone}(-full).png

## Commits (wip/19-30)
- ccd72d55 test(19-30): RED - STUDIO19 parts layout and photos; §14 Layouts rows; lib19.copy keys
- ab0b9d04 feat(19-30): Layout picker, honours rule, the layout's own type, Investment photos
- 7245f4c0 fix(19-30): P19-STUDIO drops an admitted control's group legend with it (Header, Header color)
- (this commit) fix(19-30): legacy Header legend, offering names, card line break; SUMMARY
