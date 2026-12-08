---
phase: 19-brand-and-investor-overhaul
plan: 33
status: built; Task 1 and Task 2 verifies PASS; Task 3 verify FAILS (SAME SCREENS on the investor's name, failure 1; inherited floors, failure 2; SLOPLINT19 not run); owner check pending
start: origin/wip/19-integ-w4 4ff8b4fa
branch: wip/19-33
files: [assets/css/layout-cinematic.css, assets/js/layout-cinematic.js, .planning/phases/19-brand-and-investor-overhaul/checks/layout-cinematic.js (new)]
---

# 19-33 SUMMARY: the Cinematic layout (mockup i)

## Failures (first)

1. **SAME SCREENS: FAIL (parts run: 2) - investor-desktop, investor-phone: caused by this plan.** The single failing line
   (Home, desktop and phone, and phone with the menu open): `P19-LAYOUT condition (3) a word not on the base page, in a sponsor
   string or in §14: base "jordan" plan "Jordan Davis"`. The plan's Home spec puts the investor's name (m.hello, "the
   investor's name as the frame shows it") at the foot of the cover, as the mockup does. But P19-LAYOUT's word set reads the
   page content only, and on the base Home the name appears only in the header. **Proof that nothing else fails:** the same
   run on a scratch copy of HEAD with only the name line removed gives `SAME SCREENS: PASS (parts run: 2)`.
   The plan asks for both the name and a passing SAME SCREENS, so it conflicts with itself, and the conflict will hit every
   layout whose mockup shows the name. Decision for the orchestrator: (a) admit the frame's investor name as a known word in
   P19-LAYOUT condition (3) (screens18.js, not this plan's file); or (b) drop the name. Option (b) is one line in
   layout-cinematic.js (the `cin-hello` paragraph), plus the name in LAYOUT CINEMATIC 'nophoto'. I kept the name and did not
   touch the check.
2. **Inherited floors (identical to the start tree).** `LAYOUTS19: FAIL (parts run: 1) - screens` has 44 FAIL lines. The
   start tree 4ff8b4fa, run the same way for cinematic, has 44 FAIL lines too, and `comm` of the two sorted FAIL lists is
   empty both ways. All 44 are `floors` lines: phone targets under 44px (a.back "Investments", the account, messages,
   activation, invite, join and coinvestor controls, the data room and tax-link links, sixteen esign controls), esign inputs
   at 15px, and "tabbing reached N controls (5 wanted)" on signin-code, reset, accept, coinvestor and taxdoc. Per screen:
   accept 4, account 2, activation 2, coinvestor 4, dataroom 2, esign 6, investment 2, invite 2, join 2, messages 2,
   reset 4, signin-code 4, subscribe 2, taxdoc 4, updates 2. These are being fixed on wip/19-floors.
   `LAYOUT CINEMATIC: FAIL (parts run: 3) - pages` fails on these 44 floors lines only (the same Y.floors). Its 44 sorted
   lines equal the start tree's LAYOUTS19 floors lines (`comm` empty both ways), and 816 lines pass.
3. **SLOPLINT19: NOT RUN (sloplint.mjs missing).** The CSS file for the orchestrator to lint: `assets/css/layout-cinematic.css`.
4. **The LAYOUTS19 verify line `LAYOUTS19: PASS (parts run: 6)` cannot appear** while failure 2 stands. The parts were run
   separately on the final tree: `--only screens` (above) and `--only own,photos,facts,honours,contrast` gives
   `LAYOUTS19: PASS (parts run: 5)`.
5. **Not measured:**
   - A new subscriber's Home: the sample has no investor without positions. The check prints this as a NOTE, as the plan allows.
   - The sign-in with a picture: SHOTS19 and layoutlib19 place no sign-in picture, so every sign-in screenshot shows the
     no-picture arrangement (the onyx panel on the onyx ground). The arrangement with the picture behind the form is in the
     CSS but has not been seen or measured.
   - WebKit: NOT RUN (absent).
6. **Found and fixed by my own runs before the final runs:**
   - The Home figures lost tabular numerals because a `font` shorthand reset them.
   - On phones, the Home mast's off-screen strip tabs sat on a translucent scrim (1.43:1 against the page ground in the check).
   - On phones, the chapter name and update links were under 44px.
   - The L6 lint rejects `:is(a, b)` lists, because it splits selectors on commas. They are written out as plain selectors.
7. **The RED run was repeated from a clean worktree** at 4ff8b4fa, because my first RED run overlapped my edits.

## Round 3, negative case for the no-photo chapter measure (orchestrator, 13:19 UTC)

The measure now also counts padding past 4rem a side as a void. Without that, the 200px-padding case below would have passed. Runs used GATE_FRESH=1 and `--only nophoto`:
```
this tree:                                 LAYOUT CINEMATIC: PASS (parts run: 1)   voids 0, 0, 0px at 1280 and 390
scratch copy, no-photo chapter min-height 60vh:  LAYOUT CINEMATIC: FAIL (parts run: 1) - nophoto
  FAIL nophoto none 1280: every chapter its dark panel, as high as its content (heights 480, 480, 480; void beyond content 132, 132, 132px)
  FAIL nophoto none 390: ... (heights 417, 434, 417; void beyond content 0, 0, 0px)   (fails on min-height 398.4px, not 0/auto)
scratch copy, no-photo chapter padding-bottom 200px:  LAYOUT CINEMATIC: FAIL (parts run: 1) - nophoto
  FAIL nophoto none 1280: ... (heights 516, 516, 516; void beyond content 136, 136, 136px)
  FAIL nophoto none 390: ... (heights 593, 610, 593; void beyond content 136, 136, 136px)
```
The 'broken' photos runs fail the same way as 'none'. SAME SCREENS for layout plans compares against PRE19 (P18_BASE_COMMIT=bd6a7ed0, P19_BASE_COMMIT=bd6a7ed0); the round 3 re-run with GATE_FRESH=1 against PRE19 gave `SAME SCREENS: PASS (parts run: 2)`. LAYOUTS19 has no keyboard part: its keyboard and ring assertions run inside `screens`.

## Round 3 (orchestrator, 12:55 UTC): Ashwell Ridge Home scrolled sideways on phones; final tree a3f757e5, from origin/wip/19-integ-w10 289d985e

Failures first:
- FRAME19: FAIL (parts run: 7) - phone-tabs, theme. 4 lines, none Cinematic: Private Office at 768 (two investment links 19px tall) and Quarterly density (rows 16px), both on 19-31's own failure list. The 10 Cinematic lines (416px on 390, 406 on 375) are gone.
- The orchestrator's `--only ...,keyboard` is not a part on w10 (`unknown only name: keyboard`). The header keyboard order lives in 'screens', which was run.
- My own check changed: the measure for a no-photo chapter. The old proxy (under 60% of the viewport) failed only because the two-column phone figures make Ashwell Ridge's chapters taller (417 to 434px on a 664px iPhone viewport). The check now measures the void directly (no min-height, at most 2px beyond the chapter's own content), which is stricter about voids. Measured voids: 0, 0, 0px.

Cause and fix:
- Cause: the chapter figures ($107,403.67, $251,091.66) were wider than their 106px phone columns. The text spilled out and widened body.scrollWidth to 416px, while html clipped it.
- Fix: every figure (chapter figures, Home `.kpis`, other pages' `.figs`) now sizes to its column in container units, capped at the design size (`min(var(--cin-fig), var(--cin-fit-fig))`; tokens 16cqi and 15cqi). On phones the chapter figures sit in two columns, and Time to exit spans the full width.
- Also fixed: my `.ip :focus-visible` accent ring had overridden the header's own focus colour on Ask me anything (LAYOUTS19 screens, investments and investment at 1280). The header now keeps `--ip-h-focus`.

Lines (a3f757e5):
```
FRAME19: FAIL (parts run: 7) - phone-tabs, theme                  (not Cinematic: office 768, quarterly density)
LAYOUTS19: PASS (parts run: 5)                                    (own, photos, facts, honours, contrast; w10 holds 498b480e)
LAYOUTS19: PASS (parts run: 1)                                    (screens: home, investments, investment)
SAME SCREENS: PASS (parts run: 2)                                 (P19_LAYOUT=cinematic, investor-desktop, investor-phone)
LAYOUT CINEMATIC: PASS (parts run: 2)                             (home, nophoto)
```

## Round 2 (orchestrator, 10:34 and 10:41 UTC): SLOPLINT19 fixes; final tree 519c6ad3

Failures first:
- LAYOUT CINEMATIC pages still fails, on the 44 inherited floors lines only. `comm` against the start tree is empty; 816 lines pass.
- LAYOUTS19 own fails on this branch alone, because it needs the orchestrator's 498b480e (wip/19-l6root, ruling (a)). With 498b480e cherry-picked into a scratch copy: `LAYOUTS19: PASS (parts run: 1)`.

Changes:
- Every colour literal moved into one `:root` palette (--cin-l-* light, --cin-d-* dark). The lay blocks (a) and (b) now hold only var() references. Every computed colour is unchanged.
- overflow hidden changed to clip in all 4 places.
- `:active` (opacity 0.8) added on the links and controls this layout styles.
- The 76rem measure is one shared rule.
- WARN F7 is kept on purpose. The repeated recipe (background none, border 0, radius 0, shadow none) is this layout stripping today's plates from the notices, figure rows, sections and panels. Those boxes do one job: content ruled on ivory, the layout's single surface. Varying it would bring back the plates the mockup doesn't have.

Lines (519c6ad3):
```
LAYOUT CINEMATIC: FAIL (parts run: 3) - pages                     (inherited floors only, 44 lines, comm empty)
LAYOUTS19: PASS (parts run: 1)                                    (own; scratch copy with 498b480e)
LAYOUTS19: PASS (parts run: 4)                                    (photos, facts, contrast, honours; contrast unchanged)
SAME SCREENS: PASS (parts run: 2)                                 (scratch copy with the orchestrator's 7b7211b6)
MANAGED SAME 19: PASS (parts run: 4)
SHOTS19: PASS (screens: 21)
SHOTS19: PASS (screens: 2)
SHOTS19: PASS (screens: 3)
```
Orchestrator's SLOPLINT19 on 519c6ad3: 0 FAIL, 0 REFLEX, 1 WARN (F7, kept as above).
Deviation 3 (the light logo on Home's cover photo) is left for frame.js, per the orchestrator.

## Verify lines (verbatim)

Task 1 (RED, worktree at 4ff8b4fa with only the new check; pages run with `--screens home,signin` for speed, since the part fails either way):
```
LAYOUT CINEMATIC: FAIL (parts run: 3) - home, pages, nophoto
LAYOUTS19: FAIL (parts run: 6) - own
```
The verify's grep conditions are all true.

Task 2 (final tree of Task 2, 41e90672):
```
LAYOUT CINEMATIC: PASS (parts run: 2)
LAYOUTS19: PASS (parts run: 4)
```
(T2-VERIFY-OK.) Re-run on the final tree after the fixes: home `LAYOUT CINEMATIC: PASS (parts run: 2)` (`--only home,pages --screens home`).

Task 3 (final tree 8570e2b4):
```
LAYOUT CINEMATIC: FAIL (parts run: 3) - pages                      (failure 2: inherited floors only)
LAYOUTS19: FAIL (parts run: 1) - screens                           (failure 2: 44 lines, identical to the start tree)
LAYOUTS19: PASS (parts run: 5)                                     (own, photos, facts, honours, contrast)
SAME SCREENS: FAIL (parts run: 2) - investor-desktop, investor-phone   (failure 1: the investor's name)
SAME SCREENS: PASS (parts run: 2)                                  (scratch copy without the name line; not committed)
MANAGED SAME 19: PASS (parts run: 4)
SLOPLINT19: NOT RUN (sloplint.mjs missing)
SHOTS19: PASS (screens: 21)
SHOTS19: PASS (screens: 2)                                         (--photos none)
SHOTS19: PASS (screens: 3)                                         (--appearance dark)
```
Changed against the start tree: only the three owned files. The diff check of the verify gives 0.

## What was built

- **layout-cinematic.js**: `NS.layout.register('cinematic', { home })`. The opening holds P.cover behind, then the
  investor's name, P.heading and P.total. In P.total, the comma between the total and the multiple is wrapped as a
  visually hidden span. This lets the total sit on its own 104px line while the page text and screen readers keep today's
  sentence. Then the statement (the portfolio head, P.figures, P.ladder, P.notices), the chapters (one P.investment each,
  with o.pic and o.update, inside a `section[data-area=investments]`), and the closing (P.docs and P.updates beside P.firm
  and P.offerings). A new subscriber gets the opening, P.notices, P.newSubscriber and P.firm. No figure is formatted.
  The words "Investments" and "All investments" are today's portal words.
- **layout-cinematic.css**:
  - Token blocks: (a) ivory and onyx, the sizes, and the scrims; (b) the dark variant on onyx with darker panels.
  - Onyx panels: today's names are re-mapped inside them, so the existing markup reads on the dark ground.
  - Home mast: on Home with a cover, the mast is laid over the photo (ivory over a 0.88 scrim). On phones it is opaque onyx.
  - Opening: the cover is min-height 100svh (88svh on phones). Without a cover it is an onyx block as high as its content.
  - Statement: the figure rows of every page (Home `.kpis` and the other pages' `.figs`) use a 1px ink rule, display
    figures and 1px dividers, with tabular lining numerals.
  - Chapters: min-height 78svh. The onyx panel is the chapter's `::before` grid item (max 34rem, 2px accent top rule).
    On phones the chapter is a 4:3 photo above a full-width onyx panel. Without a photo it is a full-width onyx panel.
  - Other pages: ruled sections on ivory, display titles, ruled tables. The footer is on onyx.
  - Sign-in: an onyx form panel (max 30rem, 2px accent rule) at the bottom left over the picture, or on the onyx ground.
  - Flows: display headings, square panels with the accent top rule.
- **LAYOUT CINEMATIC** check (3 parts) as the plan describes.

## Deviations (each for the orchestrator to overrule)

1. **Two-row mast at desktop.** The mockup draws one row: lockup, tabs, Ask, Sign out. Today's header also holds the
   investor's name and account and a 280px Ask, which do not fit one row at 1280 or 1024. I kept 19-43's two-row band,
   restyled. The tabs are underlined in the accent.
2. **Header color White is honoured, not onyx.** On every page but Home, the mast takes the sponsor's Header color:
   White = ivory, Brand color and Graphite = their band. The layout's own onyx (`--lay-mast-bg`) shows only where no
   Header color class applies. Kestrel Bay stores Graphite, so its mast is dark in the pictures.
3. **Uploaded image logos on Home.** frame.js picks the dark logo only when the Header color is not White. A sponsor with an
   uploaded image logo and Header color White would get the light-ground logo over the cover photo. The generated lockup
   is re-coloured in CSS and is fine. This is frame.js, not mine.
4. **The ladder and the Portfolio head are kept in the statement.** The mockup has neither, but SAME SCREENS needs every
   base figure (the ladder's figures count) and every base line.
5. **The scrims are darker than the mockup's** (0.88 against the mockup's 0.78), so that text over white photos meets
   4.5:1 (LAYOUTS19 contrast passes with white and black photos).
6. **"As of {date}" is a line under the account**, not in the total's note: it belongs to P.heading.
7. **Figures use lining tabular numerals** (L8), where the mockup's Cormorant uses old-style.

## UI UX Pro Max pre-delivery checklist

- **Contrast**
  - pass: 4.5:1 in light and dark, measured by LAYOUTS19 contrast (white and black photos) and LAYOUT CINEMATIC pages (every
    screen, both appearances).
  - pass: dark mode was checked separately (its own blocks and measures).
- **Targets**
  - fail, inherited: 44px everywhere (failure 2).
  - pass: the layout's own controls, after fix 6.
- **Reduced motion**
  - pass: reduced motion is in the floors (no transitions).
  - not tested: Dynamic Type.
- **Small phone**
  - pass: measured at 390.
  - not tested: 375 and landscape.
- **Icons and brand**
  - pass: no emojis.
  - pass: the icons are today's SVG set.
  - pass: brand assets are unchanged (logo via the lockup).
- **Tokens**
  - pass: every colour is a token (L6 lint clean).
  - pass: pressed states and timing are today's.
  - pass: disabled states are today's.
- **Focus**
  - pass: focus order matches visual order (LAYOUTS19 header keyboard order passes on the frame screens).
  - pass: the 2px accent ring at once, on-dark inside onyx.
- **Layout**
  - pass: no sideways scroll on any screen.
  - pass: the sticky mast does not hide focus (floors).
  - pass: the measure is limited to 76rem.
  - pass: the 4/8 rhythm follows the --space scale.
- **Accessibility**
  - pass: the multiple keeps its words, so colour is not the only signal.
  - pass: the photos keep their alt text.
  - pass: forms are today's (labels, errors, password managers).
  - pass: no auto-rotating content.
  - pass: Home's sentence is read whole by screen readers (the hidden comma).

## Owner screenshots (Owner check pending; never called approved)

- Folder: /tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad/exec-19-33/shots19/
- `<screen>-cinematic-desktop.png` (1280x800) and `-phone.png` (390x844) for the 21 L9 screens:
  signin, signin-code, reset, accept, home, investments, investment, subscribe, distributions, documents, updates,
  messages, account, custom-page, invite, activation, join, esign, dataroom, coinvestor, taxdoc.
- Dark appearance: home, investments, signin.
- No photos: home and signin, `-nophoto-`.
- **Do not use the `-full` pictures of Home.** SHOTS19 grows the viewport to the page height, so the 100svh cover fills the
  whole picture.
- True full-page Home pictures, stitched from 1280x800 and 390x844 slices:
  /tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad/exec-19-33/owner/home-{desktop,phone}-{mock-light,mock-dark,none-light}-stitched.png.
  The no-photo ones were taken with the sticky header unpinned for the slices.
- Mockup comparison:
  - home-cinematic-desktop.png against $P19/mockups/layouts/shots/i-desk.png
  - home-cinematic-phone.png against i-phone.png
  - the stitched pictures against i-desk-full.png and i-phone-full.png
- Check shots: .../exec-19-33/checks-out/layout-cinematic/home-desktop.png and home-phone.png.

## Commits

- 80ed53b7 test(19-33): LAYOUT CINEMATIC, the Cinematic layout's signature (RED)
- 41e90672 feat(19-33): Cinematic tokens, mast and Home, desktop and phone, with and without photos
- f704ffe2 feat(19-33): Cinematic on every other investor screen, sign-in and the flows
- 8570e2b4 fix(19-33): Home figures keep tabular numerals; phone Home mast opaque; chapter links 44px on phones
- (this commit) docs(19-33): SUMMARY
