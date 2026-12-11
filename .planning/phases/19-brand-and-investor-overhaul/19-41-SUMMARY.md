---
phase: 19-brand-and-investor-overhaul
plan: 41
status: built; Task 1 and Task 2 verifies PASS; Task 3 verify FAILS only on inherited lines (LAYOUTS19 screens and LAYOUT TIMELINE pages floors, identical to the start tree) and SLOPLINT19 NOT RUN; owner check pending
start: origin/wip/19-integ-w4 4ff8b4fa
branch: wip/19-41
files:
  modified: [assets/css/layout-timeline.css, assets/js/layout-timeline.js]
  new: [.planning/phases/19-brand-and-investor-overhaul/checks/layout-timeline.js]
---

# 19-41 SUMMARY: the Timeline layout

## Failures (first)

1. **LAYOUT TIMELINE: FAIL (parts run: 3) - pages** and **LAYOUTS19: FAIL (parts run: 1) - screens**: every FAIL line is a
   `floors` line, and each list equals the start tree's (`comm` of the sorted FAIL lines against the RED run on 4ff8b4fa,
   both ways empty: 44 = 44 lines for LAYOUTS19 screens, 44 = 44 for LAYOUT TIMELINE pages). They are the inherited ones
   being fixed on wip/19-floors: targets under 44px on phones (a.back "Investments", Updates' "View investment", Messages'
   "New message" and checkbox, Account's checkboxes and radios, flows' checkboxes, sign-in links, esign controls), esign
   inputs at 15px, and "tabbing reached N controls (5 wanted)" on the short pages. Home passes every screens assertion at all
   six sizes/appearances (`--screens home`: `LAYOUTS19: PASS (parts run: 1)`).
2. **My own regression, found and fixed**: the first full run showed "tabular figures" failing on Home's figures and the phone
   table amounts (the `font` shorthand reset `font-variant-numeric`). Fixed in 721c078a; re-run on the final tree: Home
   `LAYOUTS19: PASS (parts run: 1)`; investments, investment, distributions, documents: only the inherited floors lines
   (comm with the start tree: no new line).
3. **SLOPLINT19: NOT RUN (sloplint.mjs missing)**: orchestrator runs it on `assets/css/layout-timeline.css`.
4. **SAME SCREENS failed once, fixed**: with the whole of m.activity in the feed, older documents' dates ("Aug 12, 2026") put
   month words on Home that today's Home does not show (P19-LAYOUT condition (3)). The feed now holds what today's Home
   holds (Deviation 1); final `SAME SCREENS: PASS (parts run: 2)`.

## Verify lines (verbatim)

Step 0: base 4ff8b4fae88a0472b4f342da39510f15de3f19a9; server `# pass 715`, `# fail 0`.

Task 1 RED (start tree, a clean worktree at 4ff8b4fa with only the new check), $O/red-1.txt:
```
LAYOUT TIMELINE: FAIL (parts run: 3) - home, pages, nophoto
LAYOUTS19: FAIL (parts run: 6) - own, screens
```
(home: no .tl-sum/.tl-feed; pages: the mast's rule is not --lay-rule, plus the inherited floors; nophoto: no summary;
LAYOUTS19 own: no token blocks, no registration.) Task 1 verify: `T1-VERIFY-OK`.

Task 2:
```
LAYOUT TIMELINE: PASS (parts run: 2)        (--only home,nophoto)
LAYOUTS19: PASS (parts run: 4)              (--layouts timeline --only own,photos,facts,contrast)
```

Task 3 (final tree):
```
LAYOUT TIMELINE: FAIL (parts run: 3) - pages                 (Failure 1: floors only, = start tree)
LAYOUTS19: PASS (parts run: 5)                               (own, photos, facts, honours, contrast)
LAYOUTS19: FAIL (parts run: 1) - screens                     (Failure 1: floors only, = start tree)
LAYOUTS19: PASS (parts run: 1)                               (screens --screens home, after the tabular fix)
SAME SCREENS: PASS (parts run: 2)                            (P19_LAYOUT=timeline, investor-desktop,investor-phone, base 4ff8b4fa)
MANAGED SAME 19: PASS (parts run: 4)
SLOPLINT19: NOT RUN (sloplint.mjs missing)
SHOTS19: PASS (screens: 21)                                  (--photos mock)
SHOTS19: PASS (screens: 2)                                   (--photos none)
SHOTS19: PASS (screens: 3)                                   (--appearance dark)
```
Files changed outside .planning: assets/css/layout-timeline.css, assets/js/layout-timeline.js only.
Key measured lines (LAYOUT TIMELINE home): summary 336px; sticky at 1280x900; 8 entries in date order; every entry behind
a 2px rule in --lay-accent; 3 update photos at 2.000:1; every investment shows name, value, invested, distributions, time to
exit; at 390 the summary ends at 1687 and the feed starts at 1727, both at x 16. New subscriber's Home: NOTE, the sample has
no activated investor without investments (not drawn).

## What was built

- **layout-timeline.js**: `register('timeline', { home })`. Summary (.tl-sum): P.cover, P.heading, the portfolio (today's
  Portfolio heading with View investments, P.total, P.figures, P.ladder), "Investments" (with All investments) and
  P.investments with figs invested, distributions, value and the time to exit, the investor-relations contact. Feed
  (.tl-feed): P.notices, "Activity" (m.activity entries: date in an 8rem column, body behind the accent rule; a document's
  entry is its open control set as the entry text, with its category and investment under it; an update entry about an
  investment: its text, the investment's photo 2:1, "Read the update" to #updates), then P.updates, P.docs, P.offerings,
  P.firm. m.empty: P.heading and the contact beside P.notices, P.newSubscriber, P.firm. No figure formatted; L6 script lint clean.
- **layout-timeline.css**: the stamp; token blocks (a) the mockup's paper (#FBFAF7), inks and rules, and (b) the dark variant
  on the layout's own #09090B with the mockup's zinc steps; sizes as --tl-* tokens; the mast (page ground, 1px --lay-rule,
  one row from 1200px, the band below it, phones as the frame); Home as the mockup, 17rem summary at 1024, one column under
  768; sections flat and ruled everywhere; Investments and Distributions with their figures in the left column; tables with
  1px rules and on phones a lead line (name and its first amount) then one run of the rest; sign-in with the picture 3:2 in
  the summary column and the form on the right behind the accent rule (picture above on phones); the flows' heads, panels,
  step numbers and cover in the layout's vocabulary; density reaches the figures, investment rows and feed entries;
  reduced motion.

## Deviations (each for the orchestrator to overrule)

1. **The feed holds what today's Home holds**: every notice and update of m.activity and the four recent documents (the
   ones P.docs shows), not every document of the account. Reason: SAME SCREENS (Failure 4); it is also exactly the mockup's
   feed (a notice, the three Q3 reports, the statement).
2. **Parts beyond the plan's list**: P.notices, P.ladder, P.updates and today's Portfolio heading are drawn, because SAME
   SCREENS needs every base action and line (Dismiss, View investments, All investments, All updates, the ladder's figures).
   P.notices repeats the notice that is also the feed's first entry.
3. **Update entries sit at the end of the feed**: the sample's investment updates have no date, so newest-first puts them
   last; the mockup showed the dated Q3 reports with the photos near the top. The photos are drawn eagerly (`loading="lazy"`
   dropped from those three pictures) so they load at the bottom of a long page.
4. **Sign-in's firm name in the summary column is not drawn**: the sign-in markup has no firm name outside the mast; adding it
   needs signin.js (not this plan's file).
5. **Ask me anything is icon-only from 1200 to 1439px** (the mockup's field from 1440): with the investor's name and account
   in the header (frame lines must stay), the field and all seven tabs do not fit one row at 1280.
6. **The total**: P.total's sentence is kept verbatim ("Total value $702,153, 1.40x the amount contributed."), the first
   figure set at 48px on its own line, the multiple in --lay-accent; the mockup's "as of" is the heading's As of line.
7. **The check's photo test requires the photo loaded** (naturalWidth > 0) as well as 2:1.

## UI UX Pro Max pre-delivery checklist

- Process: 375/390 phone tested (PASS, 390); landscape not tested; reduced motion PASS (rule, floors motion);
  Dynamic Type not tested; dark contrast measured on its own (PASS, LAYOUTS19 contrast and LAYOUT TIMELINE pages);
  44pt targets: FAIL on inherited controls only (Failure 1).
- Visual: no emoji icons PASS; one icon family (frame's) PASS; brand assets via lockup PASS; pressed state opacity, no
  layout shift PASS; tokens only, no ad-hoc colours PASS (L6 lint).
- Interaction: pressed feedback PASS; targets see Failure 1; shared timing tokens PASS; disabled states unchanged (portal);
  focus order = visual order (LAYOUTS19 keyboard order PASS at 1280); no gesture conflicts PASS.
- Light/dark: text >= 4.5:1 both PASS; dividers visible both PASS; scrim unchanged (portal); both themes tested PASS.
- Layout: safe areas (frame) PASS; nothing under sticky bars PASS; tablet 1024 PASS, landscape not tested; gutters PASS;
  4/8 rhythm PASS; long text measure: feed entries cap at the column, company text full column (about 70ch) PASS.
- Accessibility: decorative icons aria-hidden PASS; photos keep their alt PASS; Ask me anything keeps its name when
  icon-only PASS; form labels unchanged PASS; colour not the only indicator (tab marker plus weight) PASS; no auto-rotating
  content; password managers unchanged.

## Owner screenshots (Owner check pending)

Folder /tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad/exec-19-41/shots19/ (each with -full):
home-timeline-desktop.png (compare MOCK/shots/q-desk.png), home-timeline-phone.png (compare q-phone.png),
home-timeline-nophoto-desktop/phone, home-timeline-dark-desktop/phone, investments-timeline-dark-desktop/phone,
signin-timeline-dark-*, and for every screen <screen>-timeline-desktop.png / -phone.png: signin, signin-code, reset, accept,
home, investments, investment, subscribe, distributions, documents, updates, messages, account, custom-page, invite,
activation, join, esign, dataroom, coinvestor, taxdoc. The check's pair beside the mockup's:
exec-19-41/checks-out/layout-timeline/home-desktop.png, home-phone.png, q-desk.png, q-phone.png. The demo bar at the foot
of the SHOTS19 pictures is the sample's own control, not the layout.

## Commits

- 067f06c6 test(19-41): LAYOUT TIMELINE (RED)
- 0a51201f feat(19-41): the Timeline layout
- 27634496 fix(19-41): the activity holds what today's Home holds
- 721c078a fix(19-41): tabular lining figures
- (this commit) docs(19-41): SUMMARY

## After the orchestrator's note (19-33 findings)

- SAME SCREENS with 7b7211b6 cherry-picked into a scratch worktree (not committed): `SAME SCREENS: PASS (parts run: 2)`;
  without it (this branch): `SAME SCREENS: PASS (parts run: 2)`. Timeline does not draw m.hello.
- Sloplint token move NOT made: a `:root { --tl-l-*: <literal> }` rule fails LAYOUTS19 'own' (its L6 lint accepts only the
  three exact token-block selectors; any other selector must start `body.edition-diy.lay-timeline `). The two rules
  contradict each other; the check is not mine to loosen. Waiting for the orchestrator's ruling (a cssLint change admitting
  one `:root` literal block per layout, or the stamp's waiver). No `overflow-x: hidden` in the file (the nav uses `auto`);
  `:active` states exist (links and buttons, opacity 0.8).

## Second round (orchestrator's rulings, 2026-12-08)

Failures first: on this branch alone `LAYOUTS19: FAIL (parts run: 5) - own`. The only failing line is the L6 lint
rejecting the `:root` palette (078ac3ed, kept by ruling (a)). With 498b480e (wip/19-l6root) cherry-picked into a scratch
copy, not committed: `LAYOUTS19: PASS (parts run: 1)` (own).

Changes: ce42bff9 overflow `clip` (4 places, the WARN/FAIL at line 183 included); the feed skips a notice the banner already
shows word for word (deviation 2 resolved). 078ac3ed every colour literal once at `:root` (--tl-l-*, --tl-d-*); the lay
blocks read them with var(); values unchanged. acdeabb2 `text-wrap: balance` on the nine display-head rules (WARN F3).
WARN F7 kept: the repeated recipe (no ground, no border, no radius, no shadow) is one role, "take the plate away", applied
to every box that the default layout draws as a plate (sections, notices, figures, empty boxes, sign-in card and form,
the flows' panels). Timeline draws no plates. Varying it would put plates back.

Verify lines (tree 078ac3ed + acdeabb2):
```
SAME SCREENS: PASS (parts run: 2)            (P19_LAYOUT=timeline; with the notice skipped)
LAYOUT TIMELINE: PASS (parts run: 2)         (home,nophoto)
LAYOUTS19: FAIL (parts run: 5) - own         (photos, facts, honours, contrast PASS; own = the :root rule, see above)
LAYOUTS19: PASS (parts run: 1)               (screens --screens home,signin)
MANAGED SAME 19: PASS (parts run: 4)
SHOTS19: PASS (screens: 21) / PASS (screens: 2) / PASS (screens: 3)
```
Floors: with wip/19-floors 8cbc3190 merged into a scratch copy (not committed): `LAYOUT TIMELINE: PASS (parts run: 1)`
(pages, all 21 screens x 3 widths x 2 appearances) and `LAYOUTS19: PASS (parts run: 1)` (screens, all 21): all 44
inherited lines gone in each.
