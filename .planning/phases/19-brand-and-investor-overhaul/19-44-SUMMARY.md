---
phase: 19-brand-and-investor-overhaul
plan: 44
status: built; Task 1 verify PASS; Task 2 verify FAILS on two conditions, both from INVESTOR PAGES LOOK, which fails identically on the start tree (see Failures); SLOPLINT19 NOT RUN (sloplint.mjs missing, orchestrator runs it); owner check pending
start: origin/wip/19-integ-w3 1c82681b (orchestrator's change to Setup)
branch: wip/19-44
files:
  modified: [assets/js/layouts.js, assets/js/portal.js, assets/js/inbox-ui.js, assets/css/portal.css, .planning/phases/19-brand-and-investor-overhaul/checks/layouts19.js]
---

# 19-44 SUMMARY: the sponsor's blocks between sections on every investor-frame page

## Failures (first)

1. **Task 2's automated verify does not pass**, on two of its conditions, both from INVESTOR PAGES LOOK:
   - `INVESTOR PAGES LOOK: FAIL (parts run: 5) - ledgers, chart, pages`, where the verify needs PASS.
   - $O/reg/fails.txt holds its 41 FAIL lines, and the verify requires every line there to be one already named for 19-31.
     They are not. The orchestrator's brief names them as 19-43's ("INVESTOR PAGES LOOK ledgers/chart/pages (19-43's)").
     Proof that this plan did not cause them: the same check, run on a worktree at the start commit 1c82681b with the same
     settings, prints the same final line. `diff` of the two sorted FAIL-line lists (detail after ` :: ` stripped) is
     empty: 41 lines, identical. Each line in fails.txt reads `INVESTOR PAGES LOOK | <line> | 19-43: ...`, not
     `| 19-31: ...`, because 19-43 is the plan that answers it. No check was loosened.
2. **SLOPLINT19: NOT RUN (sloplint.mjs missing)** on assets/css/portal.css. Recorded; the orchestrator runs it.
3. **WebKit: NOT RUN** (orchestrator rule). Chromium with the iPhone 13 profile stands in.
4. **Not exercised by any check:** withholding-ui.js's Distributions hook. It looks up `#view .figs dt` "Total received",
   and that element is still drawn, now inside `section.ip-sec`, which the descendant selector still matches. No check
   seeds a payment with tax withheld, so the hook's "Tax withheld" line was not seen drawn in this run.

## Verify lines (verbatim)

Task 1 RED (start tree plus the check only; $O/red-1.txt):
```
FAIL facts office investments: the published Text block drawn once, right after the last 'content' section, between sections (0/(none)/(none))
FAIL facts office investment: the published Text block drawn once, right after the last 'heading' section, between sections (0/(none)/(none))
FAIL facts office distributions: ... (0/(none)/(none))
FAIL facts office documents: ... (0/(none)/(none))
FAIL facts office updates: ... (0/(none)/(none))
FAIL facts office messages: ... (0/(none)/(none))
FAIL facts office account: ... (0/(none)/(none))
FAIL facts office investment:kb-fund-ii: its block on that investment's page (0/(none)) and not on the second investment's (0)
LAYOUTS19: FAIL (parts run: 1) - facts
```
Task 1 verify: the RED line matches; `renderPage` is in layouts.js: PASS.

Task 2:
```
LAYOUTS19: PASS (parts run: 1)            (--layouts office,cinematic --only facts; 40 PASS lines, 0 FAIL)
SAME SCREENS: PASS (parts run: 2)          (P19_LAYOUT=office, investor-desktop,investor-phone, against the start commit 1c82681b)
MANAGED SAME 19: PASS (parts run: 4)
SHOTS19: PASS (screens: 5)
```
Every grep condition of the verify holds: 9 lines name NS.layout.renderPage in portal.js; inbox-ui.js names it;
`k.direction` is gone from portal.js; `renderPage('investment:'` is present; `.ip-sec > .empty` and `.ip-sec > .done-box`
are present.

Orchestrator ruling (Brand Studio plans' SAME SCREENS compare against PRE19): also run against bd6a7ed0:
```
SAME SCREENS: PASS (parts run: 2)          (P19_LAYOUT=office, investor parts, against PRE19 bd6a7ed0)
```

Regression run ($O/reg/<NAME>.txt):
```
INVESTOR PAGES LOOK: FAIL (parts run: 5) - ledgers, chart, pages     (start tree 1c82681b: identical, 41 lines)
INVESTOR FRAME: PASS (parts run: 5)
FOUNDATION LOOK: PASS (parts run: 6)
FRAME19: PASS (parts run: 11)
BLOCKS19: PASS (parts run: 7)
```
Server tests at start: `# pass 715`. No server file was changed.

Sample facts lines: `facts office investment: ... (1/section[data-area=heading]/section[data-area=your-investment])`;
`facts office investment:kb-fund-ii: its block on that investment's page (1/section[data-area=heading]) and not on the
second investment's (0)`. For all seven pages and both layouts, removing the document gives page text equal to the text
before it was published.

## What was built

- layouts.js `NS.layout.renderPage(pageKey, sections)`: draws each section that has html as
  `<section class="ip-sec" data-area>`, then inserts the sponsor's blocks through 19-29's blockSlots (no change to it).
  `storedDoc` now falls back from `investment:<id>` to `investment`, the same way blocks.js docOf does. Before this,
  blockSlots would have drawn nothing on one investment's page when only the shared 'investment' document was published.
- portal.js: Investments, Distributions, Documents (including the new subscriber's Documents), Updates and Account are drawn
  through renderPage with area 'content' when `paged()` is true (self-serve edition with NS.layout loaded). One investment
  uses `'investment:' + o.id`. The managed edition gets the same HTML as before, apart from whitespace in the investment
  view's template.
- inbox-ui.js NS.views.messages: the same, with 'messages'. Its "No account is open" and "Loading…" states are unchanged.
- siLook: the surface is the published sign-in form variant, else 'paper', for every layout.
- portal.css: `.ip-sec > .empty` and `.ip-sec > .done-box` added to the rules at 116-117 and 656.

One investment: how its pieces map to areas (in today's order)
| area | today's pieces |
|---|---|
| heading | back link, title |
| your-investment | figures; the Term / Time to exit / Holding period section (no area of its own, joins the area before it) |
| capital-account | capital account; capital calls and liquidity (no area of their own) |
| key-terms | Key terms section |
| latest-update | Latest update section |
| distributions | Distributions from this investment |
| documents | Documents |
| subscribe | no piece today, so nothing is drawn |

## Deviations

1. renderPage takes an optional `group: 'cols'`. Consecutive drawn sections in that group share today's
   `<div class="cols">`, so Key terms and Latest update stay side by side as they are today (see the investment shot).
   Without it they would stack, which would change today's look.
2. portal.css: one added rule, `.cols > .ip-block { grid-column: 1 / -1; }`. A block the sponsor places between Key terms
   and Latest update takes the full row instead of one grid cell. This is outside the plan's two portal.css rule edits; it
   is needed because of deviation 1.
3. Documents for a new subscriber (earlyDocuments, the same Documents route when the investor has no positions yet) is also
   drawn through renderPage, so the sponsor's Documents blocks show there too.
4. The investment page's "Investment not found" branch is not changed.

## Screenshots for the owner (office, photos mock; $O/shots19)
investments, investment, documents, messages, account, each as -office-desktop.png, -office-desktop-full.png,
-office-phone.png, -office-phone-full.png (1280x800 and 390x844).
$O = /tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad/exec-19-44

## Commits
abc6305f test (RED), cad4e1d7 renderPage, 6c37d96c views + siLook + CSS, and the SUMMARY commit.
