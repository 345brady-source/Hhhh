---
phase: 19-brand-and-investor-overhaul
plan: 28
status: built; Task 1 verify PASSES; Task 2 verify FAILS on "SAME SCREENS: PASS (parts run: 11)" only (dialogs parts, cause on the start tree, see Failures); owner check pending
start: wip/19-integ 8634ca5a (orchestrator's change to Setup)
branch: wip/19-28
files:
  modified: [.planning/phases/18-ui-overhaul/checks/screens18.js, .planning/phases/18-ui-overhaul/checks/same-screens.js]
---

# 19-28 SUMMARY: the words-and-figures guard for the ten layouts

## Failures (first)

1. **SAME SCREENS (P18_BASE_COMMIT=8634ca5a): FAIL (parts run: 11) - dialogs-desktop, dialogs-phone.** The only FAIL lines:
   ```
   FAIL dialogs-desktop the DIALOGS table names every call site: 52 rows for 55 call sites :: {"without":[{"file":"studio-assets.js","calls":3,"rows":0,"lines":[647,665,710]}],"extra":[]}
   FAIL dialogs-desktop call sites without a row: 3 :: ["studio-assets.js: 3 calls, 0 rows"]
   FAIL dialogs-phone the DIALOGS table names every call site: 52 rows for 55 call sites :: {"without":[{"file":"studio-assets.js","calls":3,"rows":0,"lines":[647,665,710]}],"extra":[]}
   FAIL dialogs-phone call sites without a row: 3 :: ["studio-assets.js: 3 calls, 0 rows"]
   ```
   Cause: 19-14 (merged on wip/19-integ before the start commit) added three `U.dialog(` call sites in
   assets/js/studio-assets.js (Pictures library: remove-picture confirm, "Choose from your pictures", the focal editor) and
   no DIALOGS rows for them; 19-14's SUMMARY ran only the console parts. This plan changes no asset file (`git diff --quiet
   8634ca5a HEAD -- assets index.html diy.html portal.html server` holds), so the failure is on the start tree. Not fixed
   here: the rows need studio-assets setups and walks (19-14's dialogs), outside this plan's "nothing else" file list.
   Needs an owner of 19-14's dialogs (orchestrator to assign). Every other line of the run passes (427 PASS lines; all
   console, managed, investor and flows screens PASS).
2. **RED-1 caught two faults for the wrong reason, found and corrected.** My first control split the account line
   ("Account KBC-1001 · Trust") and the first word fault put "Wealth" in the account h1; both are inside
   `header.hm-head`, which lib18 records as the FRAME, so the faults were "caught" by a frame diff, not by P19-LAYOUT. The
   committed stand-ins reorder Home only and put "Wealth" on its own line inside the Portfolio h2 (content), so each fault
   is now caught by the condition it is meant for (lines below). The condition (4) "split across adjacent lines" path
   therefore has no browser stand-in of its own.
3. **First green attempt: layout-figure and layout-dropfig passed (not caught).** Home's Contributed and Distributed figures
   sit inside the `role="img"` ladder, so lib18 records them as chart notes, not lines. Condition (2) now counts figures in
   content lines, chart labels and chart notes, and condition (3) reads chart notes as visible words; both faults are then
   caught by condition (2).

## Verify lines (verbatim)

Task 1 (selftest, $O/st.txt):
```
PASS selftest control layout-control passes (P19-LAYOUT): PASS investor-desktop investor overview (P19-LAYOUT)
PASS selftest control layout-rows passes (P19-LAYOUT): PASS investor-desktop investor overview (P19-LAYOUT)
PASS selftest fault layout-figure caught: FAIL investor-desktop investor overview: P19-LAYOUT condition (2) a base figure is missing: base "$500,000" plan "3 of 4"
PASS selftest fault layout-action caught: FAIL investor-desktop investor overview: P19-LAYOUT condition (1) a base action is missing: base "{\"tag\":\"button\",\"action\":\"notice-dismiss\",\"id\":\"n-seed-q3\",\"name\":\"Dismiss\"}" plan "0 of 1"
PASS selftest fault layout-dropfig caught: FAIL investor-desktop investor overview: P19-LAYOUT condition (2) a base figure is missing: base "$117,625" plan "1 of 2"
PASS selftest fault layout-word caught: FAIL investor-desktop investor overview: P19-LAYOUT condition (3) a word not on the base page, in a sponsor string or in §14: base "wealth" plan "Wealth"
PASS selftest fault layout-dropword caught: FAIL investor-desktop investor overview: P19-LAYOUT condition (4) a base text line is missing: base "Recent documents" plan "(none)"
SAME SCREENS: PASS (parts run: 1)
```
Task 1 verify block: passes (red-1 has `SAME SCREENS: FAIL`; 5 faults caught naming investor-desktop; both controls pass).

Task 2 (full run, $O/ss.txt and $O/m19.txt):
```
PASS selftest control studio-honour-control passes (P19-STUDIO): Header shape absent under bento with "Bento sets this." (layouts: 19-26 L2/L4 (this tree's brand.js has no LAYOUTS yet)) accepted
PASS selftest fault studio-honour-fault caught: control headerShape missing
SAME SCREENS: FAIL (parts run: 11) - dialogs-desktop, dialogs-phone
MANAGED SAME 19: PASS (parts run: 4)
```
Task 2 verify block: red-2 FAIL holds; studio-honour fault/control hold; MANAGED SAME 19 holds; no product file changed
holds; **`SAME SCREENS: PASS (parts run: 11)` does not hold** (Failure 1).

RED outputs: red-1 `SAME SCREENS: FAIL (parts run: 1) - selftest` (layout-control and layout-rows fail: no rule);
red-2 `SAME SCREENS: FAIL (parts run: 1) - selftest` (`FAIL selftest control studio-honour-control passes (P19-STUDIO): ... refused: a base line is missing: Side rail`).

Other measurements:
- `P19_LAYOUT=bento node same-screens.js --only selftest` on this tree (no LAYOUTS yet): prints
  `P19_LAYOUT must be one of this tree's NS.brand.LAYOUTS keys (assets/js/brand.js has no LAYOUTS), not bento`, exit 1.
- The P19_LAYOUT init script, run in the sandboxed frame (scratch script, not committed): unset -> tenant.theme has no
  layout; `bento` -> `{"layout":"bento"}` on the investor's Home after T.sample.
- layouts19() on 19-26's brand.js (wip/19-26 51b38b84, read into a scratch dir only): keys office..timeline in L2 order;
  bento honours identity, logo, color, type, corners, buttons, density, phoneNav, navItems, footer, photos, appearance,
  headerColor. With those, Header color (honoured) absent under bento with the line is refused: `control headerColor missing`.
- Server tests at start: `# pass 711` (no server change).

## What was built

screens18.js
- Rule **P19-LAYOUT** after P19-BLOCK, before P19-FRAME. when: isInvestor19 and this tree's record carries meta.layout.
  `layoutWhyNot19(b, p)` checks, in order: (1) base content actions keyed (tag, href, data-action, data-id, name) present at
  least as often; (2) base figures (AMOUNT_RE, multiples `1.40x`, dates `Nov 27, 2026` / `November 2026` / `11/27/2026` /
  `2026-11-27`) from content lines, chart labels and chart notes, at least as often; (3) every word of this tree's lines,
  headings, action names/alt/title/placeholder, chart labels and notes is a word of the base page (same sources plus its
  column headings), of the plan's sponsor strings (r.p19.strings) or of §14 (lib19.copy TEMPLATES and 19-UI-SPEC §14 by
  line, slots dropped); words split on /[^\p{L}\p{N}]+/u, lower-cased; (4) every base content line that is not a base
  action name or figure-only is present whole or as adjacent lines joined (whitespace ignored); a base `thead th` line
  counts when each of its words is anywhere on this tree's page. Counters `NN of NN` are removed before (2) and (3).
  apply: when all hold, the plan's content, heads and charts. Frame untouched (P19-FRAME, P19-OQ4 unchanged); never on
  index.html or console records (isInvestor19).
- compare(): a live rule with `whyNot` that does not hold puts `<rule> <condition>: base "<item>"` first in the failing
  line (so a fault names the screen, the condition and the first offending item).
- **P19-STUDIO amendment**: RELOCATE_19 entries carry their 19-26 L4 control name (identity, logo, color, type,
  headerColor, corners, appearance, footer; the About/figures, onboarding, support and sign-in entries carry none and are
  never admitted absent); a Header shape entry (theme.header, control headerShape, Theme / Header and navigation) is added
  because the plan's stand-in is that control. studioWhyNot(b, j, layouts) admits an absent listed control only when
  j.meta.layout's LAYOUTS entry does not honour it and its section shows `{label} sets this.`; the control's name and
  description lines go with it and the line counts as known. Under a layout, any other absent listed control returns
  `control <id> missing`. LAYOUTS come from this tree's brand.js run in a vm (`layouts19`); none -> never admitted.
- `studioHonourSelftest19`: the two record stand-ins.

same-screens.js
- `P19_LAYOUT=<key>`: validated against layouts19() at start (stops with "P19_LAYOUT must be one of ..."); this tree's
  diy.html investor walks add an init script (lib19.look's seedWorkspace mechanism, its own copy) setting
  tenant.theme.layout = key, then reload. Base tree and index.html unchanged; unset: no init script.
- readP19 records `layout` (body class lay-<key>) and `colHeads` (thead th texts), collects the sponsor strings also when
  a layout is drawn; rec() copies layout to meta.layout; studioRec records meta.layout on the studio record (layoutOf when
  19-26 lands, else the stored key).
- Selftest: STANDINS_28 (layout-control, layout-rows, five faults) and the two studio record stand-ins.

## Orchestrator rulings applied (recorded as instructed)
1. Condition (4)'s table-heading clause applies only to COLUMN headings (`thead th` of the base page, read as
   r.p19.colHeads); row headings ("Management fees", "Capital account") are ordinary base lines that must be present.
2. The `layout-rows` stand-in keeps the word "Investment" as the label on each name, so it passes whether or not the
   sample has an "Investment update" line.

## Deviations
- The control stand-in does not split the account heading's line (it is frame, Failure 2); "the account heading split from
  its notices" is the reorder (notices drawn after Portfolio and Investments).
- Condition (2)/(3) read chart notes (Failure 3); the plan said "chart labels follow (2) and (3)".
- The studio stand-ins use 19-26 L2/L4's bento entry as a record stand-in until this tree's brand.js has LAYOUTS (then the
  real entry is used); production path reads brand.js only.
- Commit trailers name this build session's own link.

## Screens
None: check-only plan, no product file changed (the plan's stated exception). The owner-visible result is the selftest
lines above.

## Commits (wip/19-28)
- cfa50274 test(19-28): RED - P19-LAYOUT selftest stand-ins and P19_LAYOUT reading in SAME SCREENS
- 6f30e0f6 feat(19-28): P19-LAYOUT rule and P19_LAYOUT seeding; selftest green
- 12c2f136 test(19-28): RED - P19-STUDIO layout stand-ins (studio-honour-control fails)
- ae91a63b feat(19-28): P19-STUDIO admits a control a layout does not honour, only with '{Layout} sets this.'
- (this SUMMARY)
