---
phase: 19-brand-and-investor-overhaul
plan: 39
status: built; Task 1 and Task 2 verifies PASS; Task 3 verify FAILS on lines that fail identically on the start tree (inherited floors, see Failures) and SLOPLINT19 NOT RUN (sloplint.mjs missing, orchestrator runs it); Owner check pending
start: origin/wip/19-integ-w4 4ff8b4fa
branch: wip/19-39
files:
  modified: [assets/css/layout-gallery.css, assets/js/layout-gallery.js]
  new: [.planning/phases/19-brand-and-investor-overhaul/checks/layout-gallery.js]
---

# 19-39 SUMMARY: the Gallery layout (mockup o) on every investor screen

## Failures (first)

1. **LAYOUTS19 --layouts gallery: FAIL (parts run: 6) - screens.** All 44 FAIL lines are `floors` lines, and they are the
   start tree's own: LAYOUTS19 `--only screens --layouts gallery` run on a worktree at 4ff8b4fa, then `comm` of the two
   sorted FAIL-line lists (detail after ` :: ` dropped): empty both ways. Kinds: targets under 44px on phones (a.back
   "Investments" 32px; onboarding and invite checkboxes 20-24px; account and messages controls), esign inputs 15px,
   "tabbing reached N controls (5 wanted)" on signin-code, reset, accept, coinvestor, taxdoc. Being fixed on wip/19-floors.
   The other five parts (own, photos, facts, honours, contrast) PASS.
2. **LAYOUT GALLERY: FAIL (parts run: 3) - pages.** Its only FAIL lines are the same 44 floors lines (same screens, sizes,
   appearances and texts as the start tree's LAYOUTS19 list; `comm` empty both ways). Every other pages assertion passes on
   all 21 screens x 3 widths x light/dark (ground, --lay-key, unfilled mast over a 1px rule, title in Bodoni Moda where a
   title is shown, contrast 4.5:1 on every text node, no sideways scroll, no script error). home and nophoto PASS.
3. **SLOPLINT19: NOT RUN (sloplint.mjs missing)** on assets/css/layout-gallery.css. Orchestrator runs it.
4. **WebKit: NOT RUN** (orchestrator rule). Chromium with the iPhone 13 profile stands in.
5. **Not exercised:** the new subscriber's Home. The Kestrel Bay sample has no investor without positions, so the check
   prints `NOTE new subscriber 1280/390: ... skipped` (as the plan allows). The code path is `home()`'s `m.empty` branch.
6. **custom-page draws no h1** at any size: the check NOTEs it (no title to measure), not a failure.
7. My own regressions found by the first full run and fixed before the final run (final run green on them): phone ledgers
   scrolled sideways on Investments (68px) and one investment (55px) because my two-column row grid fought portal.css's
   statement rows; the density probe measured the large total (I had given it `ip-num`); the phone card name link was 34px
   tall; SAME SCREENS caught that Home had dropped today's Portfolio heading, its "View investments" link and the ladder
   (see Deviations 1).

## After the orchestrator's notes (SLOPLINT19; ruling (a) on TOKEN_SEL vs L6, wip/19-l6root 498b480e)

- Ruling (a) applied: every colour literal is in one `:root` rule (--gallery-l-*, --gallery-d-*); the (a)/(b) blocks hold
  var() references only; values unchanged (c4461b7e; its message still says "fails LAYOUTS19 own ... not for merge without
  a ruling": written before the ruling arrived, no history rewritten). Also on wip/19-39-rootpalette (same commit).
- overflow: hidden -> clip on .auth-art and .ip-inv-pic (cc2bc1e5 and its parent). My regression: under clip the card photo
  frame lost 2:1 (1.333, 1.5, 0.75) because aspect-ratio's automatic minimum height applies; fixed with min-height: 0
  (91bab434), photos 2:1 again.
- REFLEX 26b: :active on links and buttons (opacity 0.8) (9a754884).
- SLOPLINT19 WARNs: not named in the note; not yet confirmed or fixed. SLOPLINT19 itself: NOT RUN here (orchestrator runs it).
- LAYOUTS19 own with 498b480e cherry-picked into a scratch copy (not committed): `LAYOUTS19: PASS (parts run: 1)`.
  On the branch without it: own FAILs on exactly the two :root lines.
- Floors: wip/19-floors (8cbc3190) merged into a scratch copy (not committed): `LAYOUTS19: PASS (parts run: 1)` for
  `--layouts gallery --only screens`: all 44 inherited lines go.
- SAME SCREENS with and without 7b7211b6 (on 9a754884): both `SAME SCREENS: PASS (parts run: 2)`.

SLOPLINT19 (orchestrator, 1953bc25): 0 FAIL, 0 REFLEX, 2 WARN.
- F3 (no text-wrap: balance on display heads): fixed, balance on the six h1/h2-level head rules (6ea5a58e).
- F7 (one container recipe on 11 selectors): kept on purpose. In this layout every section, panel and form is the same
  label card (white, 1px line, square): the mockup's one surface, the "label card" the whole design is built on; varying
  it by role would break the gallery's single vocabulary.
After 6ea5a58e: `LAYOUTS19: PASS (parts run: 1)` (own, 498b480e in a scratch copy) and `LAYOUT GALLERY: PASS (parts run: 1)` (home).

Task 3 lines re-run on 91bab434:
```
LAYOUT GALLERY: FAIL (parts run: 3) - pages        (44 floors lines, identical to the start tree's: comm empty)
LAYOUTS19: FAIL (parts run: 6) - own, screens      (own: the :root palette, passes with 498b480e; screens: the same 44 inherited lines)
SAME SCREENS: PASS (parts run: 2)
MANAGED SAME 19: PASS (parts run: 4)
SLOPLINT19: NOT RUN (sloplint.mjs missing)
SHOTS19: PASS (screens: 21)
SHOTS19: PASS (screens: 2)
SHOTS19: PASS (screens: 3)
```
Owner screenshots in $O/shots19 were re-taken on 91bab434.

## Verify lines (verbatim)

Step 0: base 4ff8b4fae88a0472b4f342da39510f15de3f19a9; server `# pass 715`, `# fail 0`.

Task 1 RED ($O/red-1.txt; pages part and LAYOUTS19 run with `--screens home`, as 19-29 did, for time):
```
LAYOUT GALLERY: FAIL (parts run: 3) - home, pages, nophoto
LAYOUTS19: FAIL (parts run: 6) - own
```
(own: no token blocks, no `NS.layout.register('gallery'`, --lay-key unset, impl('gallery') null.) Verify greps: T1-VERIFY-OK.

Task 2:
```
LAYOUT GALLERY: PASS (parts run: 2)
LAYOUTS19: PASS (parts run: 4)
```

Task 3 (final tree e4482352):
```
LAYOUT GALLERY: FAIL (parts run: 3) - pages          (Failure 2: floors only, identical to the start tree)
LAYOUTS19: FAIL (parts run: 6) - screens             (Failure 1: floors only, identical to the start tree)
SAME SCREENS: PASS (parts run: 2)                    (P19_LAYOUT=gallery, investor-desktop,investor-phone, base 4ff8b4fa)
MANAGED SAME 19: PASS (parts run: 4)
SLOPLINT19: NOT RUN (sloplint.mjs missing)
SHOTS19: PASS (screens: 21)
SHOTS19: PASS (screens: 2)                           (--photos none)
SHOTS19: PASS (screens: 3)                           (--appearance dark)
```
Only the three owned files changed against the base (`git diff --name-only 4ff8b4fa HEAD`, besides this SUMMARY).
Home measurements (LAYOUT GALLERY home): track scrollWidth 1968 > clientWidth 1096, scroll-snap x mandatory; cards 640px at
1280 (min(72%, 40rem)), 308px of 358 at 390 (86%); photos 2.000:1; counters "01 of 03", "02 of 03", "03 of 03"; title and
total both Bodoni Moda 64px at 1280, 40px at 390; ArrowRight moves the focused track (scrollLeft 664); scroll-behavior auto
under reduced motion.

## What was built

- **layout-gallery.css**: the Hallmark stamp; token block (a) from the mockup's :root (#FAFAFA ground, white cards, zinc
  inks, #E4E4E7 lines, #18181B rule) plus the mockup's sizes as --lay-g-* tokens; dark block (b), written twice (ground
  #09090B, surface #18181B, ink #FAFAFA, muted #A1A1AA, lines #3F3F46, rule #E4E4E7). Focus ring and link hover in the
  layout's ink; current tab and link underlines in --lay-accent (L5). Mast unfilled on the ground over a 1px line.
  Home per the interfaces block; other frame pages: titles in Bodoni Moda, sections as square white label cards with 1px
  lines, ledgers with 1px solid rules (phones keep portal.css's statement rows), figures label-above in the body face, no
  italics; notices between two 1px rules. Sign-in: the picture as a framed 2:1 card above the form on white (both widths),
  without a picture the form alone. Flows: heads unfilled over a rule, panels square white with 1px lines, step numbers on
  the ground. Phone navigation (tabs, strip, menu) recoloured in the layout's tokens.
- **layout-gallery.js**: `NS.layout.register('gallery', { home })`: g-top (P.heading + the total part set large), today's
  Portfolio heading row and ladder, P.figures, the investments track (section data-area investments; region "Investments,
  scroll sideways", tabindex 0; P.investment with pic, the counter rewritten to "{i} of {n}" two digits, figures value,
  invested, distributions, then Time to exit), P.notices, P.updates, P.offerings, then Recent documents beside the firm.
  m.empty: heading, notices, P.newSubscriber (holds the open offerings), the firm. No figure formatted; lint clean.
- **checks/layout-gallery.js**: LAYOUT GALLERY, parts home, pages (`--screens` to narrow), nophoto.

## Deviations and decisions (each for the orchestrator to overrule)

1. **Home keeps today's Portfolio heading, "View investments" link and ladder** (not in the mockup): SAME SCREENS P19-LAYOUT
   fails without them (condition 1 the link; condition 2 "$500,000" 2 of 4). Drawn quietly: a small muted label row and
   8px ladder tracks above the figures' rule.
2. **Investments heading is today's "Investments" / "All investments"**, not the mockup's "Your investments" (L7: today's
   words).
3. **The total sentence is split, every character kept in order**: "Total value" label, the total in display type, its comma
   kept small beside it, then "1.40x the amount contributed." (the mockup's "as of" sits under the account line as today).
4. **Card photos load eagerly** (`loading="lazy"` -> `"eager"` in the card markup): cards 2 and 3 sit off to the right in
   the track, so a lazy picture never loaded and LAYOUTS19 photos failed "loaded".
5. **Mast keeps two rows** (lockup, Ask me anything, the investor; tabs under), unfilled: the seven tabs plus the investor's
   name do not fit one row at 1280 without overlap.
6. **Time to exit** keeps today's progress bar inside each card (the model's exit.html).
7. **pnav-* qualifiers dropped**: the L6 lint allows only `body.edition-diy.lay-gallery ` as prefix, so the phone navigation
   rules apply to whichever navigation is drawn.
8. **The check's figures selector** was fixed after the RED run (a selector list picked the section before the dl).
9. **Sign-in with a picture** is not in the owner shots: the mockup has no cover, so `--photos mock` places no sign-in
   picture and the shots show the form alone. Seen with a scratch probe that sets tenant.signin.picture:
   $O/pk/signin-desktop-pic.png (framed 2:1 card above the form).

## UI UX Pro Max pre-delivery checklist

- Process: 390 phone and 1024 tablet measured (375 and landscape not run: FAIL to verify); reduced motion verified (track
  scroll-behavior auto); Dynamic Type not tested (FAIL to verify); dark contrast measured on its own (PASS); 44px targets:
  PASS on everything this plan draws, inherited floors remain (Failure 1).
- Visual quality: no emoji (PASS); icons from the portal's one family (PASS); sponsor logo through NS.brand.lockup (PASS);
  no layout shift on press (PASS, no transform); colours only from tokens (PASS, lint).
- Interaction: pressed/hover states from portal and the layout (PASS); targets (inherited exceptions); timing tokens
  untouched (PASS); disabled states today's (PASS); focus order = visual order (LAYOUTS19 keyboard PASS); the track is a
  scroll region with keyboard arrows, no nested gestures (PASS).
- Light/dark: text >= 4.5:1 in both (LAYOUTS19 contrast and LAYOUT GALLERY pages PASS); dividers visible in both (PASS);
  scrims today's (not changed); both themes shot (PASS).
- Layout: safe areas and the bottom bar today's (PASS); no sideways scroll on any screen (PASS); gutters adapt 1280/1024/390
  (PASS); 4px spacing scale only (PASS); about text max ~60ch in the 5fr column (PASS).
- Accessibility: decorative pictures alt from the sponsor's record (PASS); the track named (PASS); form labels today's
  (PASS); colour never alone (ladder has patterns, PASS); reduced motion (PASS); sticky header does not hide focus
  (LAYOUTS19 keyboard PASS); swipe has a keyboard alternative (arrows on the focused track) (PASS); no auto-rotation (PASS).

## Owner screenshots (Owner check pending; nothing here is approved until the owner checks it)

Folder: /tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad/exec-19-39/shots19/
`<screen>-gallery-desktop.png` (1280x800) and `-phone.png` (390x844), each with `-full`, for signin, signin-code, reset,
accept, home, investments, investment, subscribe, distributions, documents, updates, messages, account, custom-page,
invite, activation, join, esign, dataroom, coinvestor, taxdoc; dark: home-, investments-, signin-gallery-dark-*; without
photos: home-gallery-nophoto-*, signin-gallery-nophoto-*. Home compares with MOCK/shots/o-desk.png and o-phone.png
(-full with o-desk-full.png, o-phone-full.png).

## Commits

- d90622f4 test(19-39): LAYOUT GALLERY (RED)
- 52c68543 feat(19-39): Gallery layout: tokens light and dark, mast, Home, pages, sign-in, flows
- (fix) tax link and sub-form panels square and flat; 1px solid row rules
- e4482352 fix(19-39): Home keeps Portfolio heading, link and ladder; card links 44px; phone ledgers; density probe
- fbc776f5 docs(19-39): SUMMARY
- 9a754884 fix(19-39): pressed state on links and buttons (REFLEX 26b)
- 4532dccc docs(19-39): SUMMARY after the first note
- cc2bc1e5 (and parent) overflow: clip; c4461b7e :root palette; 91bab434 card photo 2:1 under clip
- 1953bc25 docs(19-39): SUMMARY after ruling (a)
- 6ea5a58e text-wrap: balance on display heads (F3)
- (this commit) docs(19-39): SUMMARY, sloplint WARNs
