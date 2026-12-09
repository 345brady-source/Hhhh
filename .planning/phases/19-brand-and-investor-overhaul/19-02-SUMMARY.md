# 19-02 SUMMARY: SAME SCREENS' P19 rules, PHONE_LAYOUT_19

Branch wip/19-02, start commit a47c2ba3 (O = S/exec-19-02). Touches no product file. Owner check pending.

## Failures first

1. **Task 2 verify does not pass as written: `PHONE LAYOUT: FAIL (parts run: 8) - sample-phone, owner-phone`, both with
   and without PHONE_LAYOUT_19=1.** Cause: a product defect already on the start commit, not this plan. The footer links
   "Security" and "Report a security problem" (15-10 footer) have a 16-19px touch area on phones (failure 14 needs 24px).
   Proof: the start commit's own tree and its own unmodified phone-layout.js, run in a separate worktree:
   `PHONE LAYOUT: FAIL (parts run: 1) - sample-phone`, same four offenders (`sign-up ... "Security" h 19`).
   Every other check of the 8 parts passes (212 PASS lines in each run). The fix is product CSS (a 24px target for the
   footer links), outside this plan's files, so it is not made here. **For the orchestrator / owner list.**
2. The session's clone was shallow: phase 18's selftest commit d36521b had to be fetched (`git fetch origin d36521b…`)
   before the old 22 stand-ins could run. Later sessions need the same fetch.

## Verify lines (verbatim)

- Task 1 RED (`$O/red-1.txt`): `SAME SCREENS: FAIL (parts run: 1) - selftest`, with
  `FAIL selftest control pass-reorder passes (P19-AREA): FAIL investor-desktop investor overview: content lines #4 of 70/70: base "Portfolio" plan "Latest updates"`,
  `FAIL selftest control pass-block passes (P19-BLOCK): ... base "Portfolio" plan "Team"`,
  `FAIL selftest control pass-oq4 passes (P19-OQ4): FAIL investor-phone investor overview: frame lines 1 gone, 0 added: base "Menu" plan "(none)"`.
- Task 1 verify: **PASS**. `SAME SCREENS: PASS (parts run: 1)` (selftest: 22 phase 18 stand-ins + 10 P19 stand-ins);
  `grep -c "id: 'P19-"` = 6. The ten P19 lines:
  - `fault fault-area-figure caught: FAIL investor-desktop investor overview: charts #1 note: base "Contributed | $500,000 | ..."`
  - `fault fault-area-removed caught: ... content lines #61 of 70/60: base "Recent documents" plan "(none)"`
  - `fault fault-block-invented caught: ... plan "Award-winning sponsor"`
  - `fault fault-block-vendor caught: ... plan "Signed with DocuSign"`
  - `fault fault-copy caught: ... plan "North elevation at dusk"` (the block holding "See all 9 photos" fails; the first differing line shown is the caption before it)
  - `fault fault-menu-tabs caught: FAIL investor-phone investor overview: frame lines 1 gone, 0 added: base "Menu" plan "(none)"`
  - `fault fault-managed caught: FAIL investor-desktop investor overview: ... plan "View all 9 photos"` (index.html)
  - `control pass-reorder passes (P19-AREA): PASS investor-desktop investor overview (P19-AREA)`
  - `control pass-block passes (P19-BLOCK): PASS investor-desktop investor overview (P19-BLOCK)`
  - `control pass-oq4 passes (P19-OQ4): PASS investor-phone investor overview (P19-OQ4)`
- Task 2 RED (`$O/red-2.txt`): PHONE_LAYOUT_19=1, PHONE_LAYOUT_STANDIN=frame, against a base run of this tree, no entry yet:
  `FAIL sample-desktop desktop: compared with the tree before, all 51 screens (14798 elements) are unchanged ... "screensChanged":49`, `PHONE LAYOUT: FAIL (parts run: 1) - sample-desktop`.
- Task 2 behaviour (same stand-in after the entry): with PHONE_LAYOUT_19=1 `PHONE LAYOUT: PASS (parts run: 1)`, 49
  `NOTE sample-desktop phase 19 layout change on ...` lines; without it `PHONE LAYOUT: FAIL (parts run: 1) - sample-desktop`.
- Task 2 verify: `SAME SCREENS: PASS (parts run: 11)` against a47c2ba3 (PASS); `PHONE_LAYOUT_19` in phone-layout.js (PASS);
  no product file changed (PASS); `PHONE LAYOUT: FAIL (parts run: 8) - sample-phone, owner-phone` without and with
  PHONE_LAYOUT_19=1 (FAIL, failure 1 above, pre-existing).

## What was built

- screens18.js: rules P19-AREA, P19-BLOCK, P19-FRAME, P19-OQ4, P19-STUDIO, P19-SIGNIN (id, why naming the 19-UI-SPEC
  sections, when, apply). Every `when` needs a self-serve (diy.html/portal.html, edition diy) record; no P19 rule applies to
  an index.html screen. C1..C7, M, CH unchanged. diff() also compares, on a self-serve sign-in screen only, the visible
  pictures by alt (both trees record them), so P19-SIGNIN has something to allow.
  - Copy: lib19.copy (19-01) when on the tree (keys naming "investor" for investor strings), else 19-UI-SPEC §14 read by
    line. A piece that is only a slot (`{name}`) is not used (it would match any text; found by a unit check).
  - P19-STUDIO's relocation list (RELOCATE_19) from console.js at a47c2ba3 against §8: Identity, Logo, Color -> Brand
    assets; Typeface and Appearance -> Theme/Type and layout; Header -> Theme/Header and navigation; Corners ->
    Theme/Buttons, corners and density; About your firm, headline figures -> Pages/Investor home page; onboarding
    switches -> Pages/Investor onboarding; support, disclosure, postal address, Powered by -> Pages/Support and
    disclosures; sign-in heading and text -> Pages/Support and disclosures or Sign-in and invitations (§8 names both;
    recorded choice); Configuration last in its section; hero moved unchanged into Brand assets, or replaced (Pictures
    panel plus §14 Hero hint).
- same-screens.js: each self-serve investor record carries `p19` (each data-area / data-block read as its own record,
  phoneNav, the end of the tab nav, published custom pages, sponsor strings when blocks exist, sign-in pictures). Portal
  and brand on diy.html is recorded per studio section when the four `studio-tab` buttons exist, joined in judge(). Ten
  stand-ins built from a47c2ba3 (P19_SELFTEST_COMMIT) with the 19-05 markup injected into Home.
- phone-layout.js: PHONE_LAYOUT_19 entry (present, words with the P19 rules, reachable, part works, plus every link of the
  `.ip` tab nav reachable or a Menu to open it), self-serve screens only; desktop-diff-19-<part>.txt;
  PHONE_LAYOUT_STANDIN=frame. Phone floors unchanged.

## Deviations and notes

- P19-STUDIO, P19-FRAME and P19-SIGNIN have no browser stand-in in the plan; they were checked on synthetic records
  (not committed): studio with hero moved PASS, hero replaced PASS, an invented line FAIL, a §14 line PASS, a changed
  control label FAIL; a duplicate tab link PASS, a new link FAIL, a published #p-about PASS, an unpublished one FAIL;
  sign-in picture with the tenant alt PASS, empty alt PASS, another alt FAIL; a duplicate tab on index.html FAIL.
- For later plans: lib18.readScreen's frame is `#view header, footer, .pt-head, .cs-nav ...`. A 19-09 rail or tab bar that
  is a `<nav>` outside a `<header>` is read as content, and P19-AREA will then fail it. Put the `.ip` navigation inside a
  header (or extend FRAME_SEL in that plan).
- Parallel verify runs used separate P6_OUT folders (checks-out-st, -pl, -pl19) so they could share the machine.
- The managed-screen case of the 19 entry (index.html never accepted) was not run in a browser: the firms part was not
  run with a base.

## Commits

fea4d638 RED (stand-ins), then the P19 rules, RED (frame stand-in), the PHONE_LAYOUT_19 entry, this SUMMARY.

Screens: none changed (no product file). Owner check pending.

## Follow-up on the merged wave-1 tree (orchestrator, origin/wip/19-integ 413b4449, base PRE19 bd6a7ed0)

Before: 3 FAILs (selftest pass-block; console-desktop and console-phone admin console-brand, the added type pair).

- pass-block: with 19-01's lib19.js on the tree, copy19 took lib19 keys named /investor/ as the investor strings; the
  only one is previewAsInvestor (a sponsor string). Now the investor strings are the lib19 keys whose template is a piece
  of §14's "Investor (new)" row (chosen by text). Stand-in unchanged.
- P19-FONT (new, seventh P19 rule): self-serve Portal and brand gains exactly "Bona Nova & Hanken" (bonanova) after the
  last pair; it is checked, and Brygada unchecked, only when the firm stored brygada on the base and bonanova on this tree
  (19-03 tenants.js selfServeDefaults, §11.6). Stand-ins: pass-font PASS, fault-font-other (Lora & Inter) FAIL,
  pass-font-switch PASS, fault-font-switch-other (brygada -> manrope) FAIL.
- After: `SAME SCREENS: PASS (parts run: 11)` on 413b4449 + fixes, P18_BASE_COMMIT=bd6a7ed0;
  `PASS console-desktop admin console-brand (P19-FONT)`, `PASS console-phone admin console-brand (P19-FONT)`.
- Count changed by a later plan's need: 19-02 Task 1's `grep -c "id: 'P19-"` now measures 7, expected 6 (P19-FONT added
  for 19-03). Reported, the check is not changed.

## Follow-up 2: 19-09's direction-B phone strip (orchestrator; tree origin/wip/19-09 5a2d4660 = 19-integ + 19-09, holds f5700d79)

Before (`--only investor-phone`, base bd6a7ed0): `FAIL investor-phone diy investor overview: frame lines 2 gone, 9 added:
base "Kestrel BayCapital" plan "Kestrel Bay"` on every phone screen, and `diy investor menu open: not recorded (... the Menu
button could not be pressed)`. Cause: readP19 read the stored tenant.theme.phoneNav; B's strip is lookOf's default.

- readP19: phoneNav and direction from NS.brand.lookOf(tenant) (stored value only before lookOf exists); the tab nav's
  links in order (href, text, aria-current), stored theme.navItems labels, the lockup's name, short name and tagline.
- P19-OQ4 admits exactly: the Menu button gone; the strip's links equal to the base tree's menu items in order (stored
  labels when present), Sign out last; the compact lockup (line "<name><tagline>" -> "<name>"). Nothing else.
- investorWalk: with no Menu and lookOf's phoneNav 'strip', "investor menu open" records the strip as it stands and is
  compared with the base tree's open menu.
- Stand-ins (from a47c2ba, the strip emulated: phoneNav stored, no Menu, nav open, compact lockup): pass-oq4 PASS;
  fault-strip-extra, fault-strip-missing, fault-strip-order, fault-lockup-name each FAIL.
- After: `SAME SCREENS: PASS (parts run: 11)` (408 PASS lines), every phone investor screen `(P19-OQ4)`, including
  `PASS investor-phone diy investor menu open (P19-OQ4)`; managed screens unchanged (`PASS investor-phone managed investor menu open`).
