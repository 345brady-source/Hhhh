---
phase: 19-brand-and-investor-overhaul
plan: 32
status: built; Task 1 and Task 2 verifies PASS; Task 3 verify FAILS on LAYOUT PRIVATE OFFICE (pages) and LAYOUTS19 (screens), both only on floors lines identical to the start tree (comm empty both ways); SLOPLINT19 not run here (orchestrator runs it); owner check pending
start: origin/wip/19-integ-w4 4ff8b4fa (orchestrator's brief)
branch: wip/19-32
files:
  modified: [assets/css/layout-office.css, assets/js/layout-office.js]
  new: [.planning/phases/19-brand-and-investor-overhaul/checks/layout-office.js]
---

# 19-32 SUMMARY: Private Office (office, mockup h) on every investor screen

## Failures (first)

1. **Task 3's automated verify does not pass**, on two conditions:
   - `LAYOUT PRIVATE OFFICE: FAIL (parts run: 3) - pages`: its 44 FAIL lines are all `floors` lines. They are the same 44 lines
     as LAYOUTS19 screens on the start tree (prefix `pages` mapped to `screens office`; `comm` of the sorted lists empty both ways).
   - `LAYOUTS19: FAIL (parts run: 6) - screens`: 44 FAIL lines, all `floors`. The start tree 4ff8b4fa (worktree, same settings,
     `--layouts office --only screens`) prints the same 44 (`comm -23` and `comm -13` both empty). These are the inherited
     floors the brief names (wip/19-floors): phone targets under 44px (a.back "Investments", "View investment", "New message",
     20/24px checkboxes and radios on account, messages, invite, activation, join; sign-in inputs 42px; "Back to sign-in";
     "Use a recovery code"; "Go to Documents" 40px; "Download this agreement" 32px; "Go to the investor portal" 20px; sixteen
     esign controls), esign inputs 15px, and "tabbing reached N controls (5 wanted)" on signin-code, reset, accept,
     coinvestor and taxdoc. Every other screens assertion passes on all 21 screens x 3 widths x 2 appearances.
2. **Tables on phones are not all two-line rows.** My rule makes numeric cells (td.num) sit side by side under the row's name.
   Ledgers whose cells are mostly text (the Distributions payment history: Investment, Type, Status) still draw today's
   statement blocks, one line per column (picture shots19/distributions-office-phone-full.png). No check measures this.
   Not changed while the proof ran: it touches every ledger on phones and needs the full proof again. Decision needed.
3. **Regression run, FAIL lines in $O/reg/for-19-31.txt (10 lines):**
   - FRAME19 `--only dark` (4 lines): only "body classes look-a / look-b": A/B retirement (19-43's list). Every FRAME19 dark
     floor passes: ink on paper 17.06:1 (Appearance Dark, >= 15), dark device 17.06:1 (>= 16), muted 9.68:1, --brand-text 5.83:1.
   - FLOWS LOOK (6 lines): **not A/B retirement, caused by this layout**, recorded for a ruling rather than fixed:
     (a) 5 lines "the form is one panel" fail only on `radius: false`: Private Office's panels are square by its approved
     mockup (L4: the layout's own panels keep their shape); (b) toasts: the toast is drawn on body's --color-night, which
     19-43 maps to --lay-dark (this layout's navy #0F172A); the check reads --color-night on :root (#0D1B2A). Every layout
     that sets --lay-dark (L6 requires it) will hit (b). Recommend re-basing both in the check; orchestrator to rule.
4. **SLOPLINT19: not run** (I cannot run it). CSS file for you: `assets/css/layout-office.css`. Your 19-33 note is applied:
   every colour literal sits once in a `:root` palette rule (`--ofc-l-*`, `--ofc-d-*`), the token blocks hold var() only,
   no `overflow-x: hidden`, :active states added.
5. **WebKit: NOT RUN** (orchestrator rule). OFFERINGS PAGE and INVESTOR PAGES LOOK not run (inherited, re-based by 19-31).
6. The full proof ran on bb0e3017; the palette move (9374e4e0, values identical, same hex per token) and the pressed states
   landed during that run. Re-run after it: LAYOUTS19 own with 498b480e (PASS) and SAME SCREENS with 7b7211b6 (PASS).
   Without 498b480e, this branch's own lint rejects the :root palette rule: by design of ruling (a).

## Verify lines (verbatim)

Task 1 (RED, start tree 4ff8b4fa; LAYOUT PRIVATE OFFICE with `--screens home,signin`, LAYOUTS19 with `--screens home`; $O/red-1.txt):
```
LAYOUT PRIVATE OFFICE: FAIL (parts run: 3) - home, pages, nophoto
LAYOUTS19: FAIL (parts run: 6) - own
```
Task 1 verify: both greps hold (T1-VERIFY-OK).

Task 2:
```
LAYOUT PRIVATE OFFICE: PASS (parts run: 2)        (--only home,nophoto)
LAYOUTS19: PASS (parts run: 4)                    (--layouts office --only own,photos,facts,contrast)
```
Task 2 verify: T2-VERIFY-OK.

Task 3 (tree bb0e3017; base for SAME SCREENS / MANAGED SAME = 4ff8b4fa):
```
LAYOUT PRIVATE OFFICE: FAIL (parts run: 3) - pages      (Failure 1: floors only, identical to the start tree)
LAYOUTS19: FAIL (parts run: 6) - screens                (Failure 1: 44 floors lines, comm empty)
SAME SCREENS: PASS (parts run: 2)                        (P19_LAYOUT=office, investor-desktop,investor-phone)
SAME SCREENS: PASS (parts run: 2)                        (the same with 7b7211b6 cherry-picked in a scratch worktree)
MANAGED SAME 19: PASS (parts run: 4)
SLOPLINT19: not run here
SHOTS19: PASS (screens: 21)                              (--photos mock)
SHOTS19: PASS (screens: 2)                               (home, signin --photos none)
SHOTS19: PASS (screens: 3)                               (home, investments, signin --appearance dark)
LAYOUTS19: PASS (parts run: 1)                           (--only own, 9374e4e0 with 498b480e cherry-picked, scratch)
```
Only the three owned files differ from the base. $O/reg/for-19-31.txt exists; every $O/reg/<NAME>.txt is non-empty.
Regression run ($O/reg):
```
INVESTOR FRAME: PASS (parts run: 5)
INVESTOR SIGNIN: PASS (parts run: 7)
FLOWS LOOK: FAIL (parts run: 6) - invitation-desktop, signup, toasts   (Failure 3)
ESIGN LOOK: PASS (parts run: 4)
BLOCKS19: PASS (parts run: 7)
FRAME19: FAIL (parts run: 1) - dark                                     (Failure 3: body classes only)
```
LAYOUTS19 other parts on the final run: own, photos, facts, honours, contrast PASS (FRAME19's floors for office: Appearance
Dark ink 17.06:1, device dark 17.06:1, muted 9.68:1, --brand-text 5.83:1).
Server tests at start: `# pass 715`, `# fail 0` (no server file changed).

## What was built

- **layout-office.css**: the mockup's Hallmark stamp; the :root palette (--ofc-l-*, --ofc-d-*); token block (a) the mockup's
  slate/navy scheme and the dark block (b) twice (the navy #0F172A as page ground, panels #172033, the rail #020617).
  Above 1024px the frame's one header is laid into the page grid (`display: contents`, no markup change): the rail
  (.ip-bar: sticky, 256px, the viewport high) with the lockup and the tabs as a vertical list (current tab: a 2px left
  marker in --lay-accent-on-dark), the investor-relations line at its foot (the footer's support row, fixed in the rail), and
  the white top bar (Ask me anything, the investor, Sign out). At 1024 and under: no rail; the header across the top in the
  rail's colour, the sponsor's phone navigation under it. Home: the overview panel (heading, total 56px display face with
  its label and sentence, figures 2x2, the Portfolio heading, today's ladder, the allocation bar and its key), the notices, then
  holdings (88x66 photo, name and kind, time to exit across the row, three figures right-aligned in equal columns) beside
  Recent documents, Latest updates, open offerings and the firm; phone as the mockup (72x56 photo, three figures in three
  columns under the name). Without photos: no picture column. Every other page: titles in the display face, panels white
  with 1px lines and square corners, tables 1px lines; phones: numeric cells side by side (see Failure 2). Sign-in: picture
  in a rail-coloured frame at the left (5fr), form on white (7fr); phone picture 3:2 above the form; no picture: the form
  alone on the surface panel, centred, max 30rem. Flows: head in the rail's colour, panels on white with 1px lines, the
  current step and progress in --lay-accent. Allocation segments: --lay-accent, --lay-accent-2, then a hatched navy step.
- **layout-office.js**: `NS.layout.register('office', { home })` composing P.heading, P.notices, P.total, P.figures,
  P.ladder, P.allocationBar, P.investment (o.pic), P.docs, P.updates, P.offerings, P.firm, the investments table's own
  heading (cut from P.table's string) and m fields (m.total.label/value, m.allocation.items, m._src.portfolioHead);
  m.empty: heading, notices, P.newSubscriber beside P.firm. No figure formatted, no word added.
- **checks/layout-office.js**: LAYOUT PRIVATE OFFICE (home, pages, nophoto) as the plan's behaviour block.

## Deviations (each for the orchestrator or the owner to overrule)

1. **Header color.** The sample stores Graphite (B's default). Read: the rail takes the Header color, the top bar stays the
   white working surface. Graphite (the standard) = the layout's own navy (--lay-dark), so the default draws the approved
   mockup; Brand color = the brand band; White = the white surface with ink. --lay-mast-bg changes in all three (LAYOUTS19
   honours PASS). The plan's wording "on the side rail and its top bar" is followed for the rail only; the top bar
   stays white (the mockup). At 1024 and under the header bar takes the rail's colour, so frame.js's lockup choice (dark
   lockup for Graphite/Brand, light for White) always sits on a matching ground; the mockup's phone top bar is white.
2. **The investor-relations line** in the rail is the footer's support row (t.support, on every page), not m.firm.contact
   (Home only; frame.js, 19-31's file, draws no slot in the rail). Same words.
3. **Overview extras kept for SAME SCREENS (every base line, figure and action)**: the Portfolio heading with "View
   investments" and today's ladder sit in the overview above the allocation bar (the mockup has neither); the total's
   sentence "Total value $702,153, 1.40x the amount contributed." stays under the large total (the mockup has "1.40x the
   amount contributed, as of ..."); "As of December 7, 2026" stays in the heading. The mockup's sub-heading "Current value
   by investment" is not drawn (not a portal word); the bar's role=img label carries it (§14 string).
4. **Photo sizes**: desktop 88x66 (the mockup's 4:3; the plan's "88px square" read as 88px wide); phone 72x56 (the mockup's
   72x54 fails LAYOUTS19's 56px short side).
5. **Figures on holding rows**: 15px in 6.25rem columns (the mockup: 16px, 6.5rem) because today's figures carry cents
   ($338,397.95), which squeezed the names to five lines at 1280.
6. **Time to exit** keeps today's label and progress bar on one line across the row, under the name.
7. **Allocation colours follow the plan's L5 text** (first segment --lay-accent, second --lay-accent-2, then hatched navy),
   not the mockup's order (navy, gold, slate).
8. **Dark multiple**: "1.40x" takes --lay-fig-accent: the accent on white, ink in dark (the accent is stepped against the
   dark page ground and measured 4.21:1 on the lighter dark panel).
9. Extra tokens in the blocks beside the L6 names: --lay-dark-2, --lay-seg-3, --lay-on-seg, --lay-fs-* (type sizes, so no
   font-size literal sits outside the blocks), --lay-fig-accent.
10. **Check fixes in my own file**, all before the final runs: an unset token read as the inherited colour (now a sentinel);
    elements inside a box that scrolls sideways on its own (the phone tab strip) no longer count as page overflow; a page
    drawn inside the frame (esign) takes the frame's mast test, measured with the page at its top (sticky header).
11. No investor without positions in the Kestrel Bay sample: the new-subscriber case printed its NOTE and was skipped.
12. Commit trailers carry this session's URL (the system's attribution note replaces build-session.md's).

## UI UX Pro Max pre-delivery checklist

Process: 390 and 1024 tested (375 not run; 390 is the plan's size) - partial; reduced motion: transitions off in
prefers-reduced-motion and floors' motion check passes - pass; dark contrast checked independently (LAYOUTS19 contrast,
FRAME19) - pass; targets 44px - fail only on the inherited floors (Failure 1), my own rows fixed to 44px.
Visual: no emoji - pass; icons the portal's one set - pass; brand assets via NS.brand.lockup - pass; pressed states change
colour or ground only, no layout shift - pass; tokens only, colour literals in the palette rule - pass.
Interaction: pressed feedback on tabs, Ask, Sign out, links - pass; disabled states unchanged - pass; focus order = visual
order (LAYOUTS19 keyboard order PASS) - pass.
Light/Dark: text 4.5:1 both (my check's contrast lines and LAYOUTS19 contrast) - pass; dividers 1px --lay-line in both - pass;
both themes tested - pass.
Layout: sticky rail and fixed IR line sit in the rail column, never over content - pass; tab bar safe areas as investor19 -
pass; 4/8px rhythm (--space-*) - pass; long text measure kept (main max 80rem, paragraphs as today) - pass.
Accessibility: decorative swatches aria-hidden - pass; photos keep their alt - pass; allocation bar role=img with label -
pass; colour not the only indicator (hatched third segment, legend with names and values) - pass; sticky UI does not cover
focus - pass; password managers on sign-in untouched - pass.

## Owner pictures (Owner check pending)

Home against the mockup (same folder): $O/checks-out-c1/layout-office/home-desktop.png and home-phone.png beside
mock-desktop.png and mock-phone.png (mockup h-desk.png, h-phone.png); without photos home-nophoto-none-desktop.png,
home-nophoto-none-phone.png; light/dark at 1280, 1024, 390 for every screen: <screen>-<desktop|tablet|phone>-<light|dark>.png.
SHOTS19 set: $O/shots19/<screen>-office-desktop.png and -phone.png (each with -full) for all 21 screens; dark:
home, investments, signin -office-dark-*; no photos: home-office-nophoto-*, signin-office-nophoto-*.
$O = /tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad/exec-19-32

## Commits

68704791 test (RED); 445755c5 tokens, rail, Home; 365f8adc every screen, sign-in, flows; 60188388 check: mast at page top;
bb0e3017 Portfolio heading and ladder, tabular figures, density, block headings; 9374e4e0 :root palette, pressed states;
(this commit) docs SUMMARY.
