# 19-09 SUMMARY: the self-serve investor frame (both directions, four headers, three phone navigations, footer, labels)

Owner check pending. Nothing here is ready before the owner has checked it on his iPhone (19-25).
Start tree: origin/wip/19-integ 413b4449 (phase 19 wave 1 merged; orchestrator's instruction), O = scratchpad/exec-19-09.

## Failures and blockers first
1. **SAME SCREENS `--only investor-desktop,investor-phone`: FAIL (parts run: 2) - investor-phone.** investor-desktop passes.
   Every phone screen: `frame lines 2 gone, 9 added: base "Kestrel BayCapital" plan "Kestrel Bay"`, and
   `investor menu open: not recorded (... this tree: the Menu button could not be pressed)`.
   Cause, all from the plan's intended change on phones in direction B (the standard): (a) the compact lockup the
   interfaces block asks for on the phone bar (`compact: <phone bar>`) drops the tagline, so "Kestrel BayCapital" reads
   "Kestrel Bay"; (b) OQ-4's tab strip shows the eight strip links (seven tabs and Sign out) where the base hid them behind
   Menu; (c) B has no Menu, so the base's "menu open" screen cannot be recorded. Rule P19-OQ4 (19-02, screens18.js:531)
   does not apply because same-screens.js:149 reads `p19.phoneNav` from the stored `tenant.theme.phoneNav` only; the strip
   here is B's default (lookOf), not a stored value, so `phoneNav` is '' and the rule's `when` is false. Even when it
   applies, P19-OQ4 removes only Menu; no P19 rule admits the strip's visible links or the compact lockup.
   Not changed here: those rules are 19-02's (outside this plan's file list) and changing them would loosen a check.
   Needs an orchestrator decision: P19-OQ4 to read the resolved phone navigation (lookOf(t).phoneNav) and admit the strip's
   links (the base's hidden tabs and Sign out) and the compact lockup, or a change to this frame.
2. **PHONE LAYOUT (PHONE_LAYOUT_19=1): FAIL (parts run: 8) - sample-phone, owner-phone. Pre-existing**, the same failure
   19-02-SUMMARY.md item 1 records on the start tree: the sign-up page's "Security" and "Report a security problem" links
   (15-10 footer) are 18px tall on phones (failure 14 needs 24px). The sign-up page is not drawn by this frame.
3. **SLOPLINT19: NOT RUN** (`SLOPLINT19: NOT RUN (sloplint.mjs missing)`): Hallmark's sloplint is not installed in this
   container; the orchestrator runs it on investor19.css.
4. **CSP PAGES: FAIL (parts run: 4) - console-webkit, portal-webkit**: WebKit is not installed (`Executable doesn't exist at
   /opt/pw-browsers/webkit-2359`); per build-session.md a WebKit part is NOT RUN. The two Chromium parts pass.
5. **FOUNDATION LOOK as the plan's verify runs it (no P18_BASE_COMMIT): FAIL (parts run: 6) - tokens**
   (`no base tree: set P18_BASE ... or P18_BASE_COMMIT`). With `P18_BASE_COMMIT=<start commit>`:
   `FOUNDATION LOOK: PASS (parts run: 6)`. tokens.css is not changed by this plan.
6. **MESSAGES FLOW part managed** needs its base commit file (scratchpad/exec-14-04/base-commit.txt), absent on this machine;
   written with this plan's start commit: `MESSAGES FLOW: PASS (parts run: 1)` (managed). The other six parts passed in
   the full run (`MESSAGES FLOW: FAIL (parts run: 7) - managed` before the file existed).
7. **SHOTS19 was taken before commit 1ffcc8f8** (the footer's support line back to today's markup: one row of spans, the
   same words). The footer in those pictures is the one-item-per-line form; the words are the same.

## Merged tree (origin/wip/19-integ 77ee8834 merged into wip/19-09: 5a2d4660; FRAME19 additions 7606dfe5)
Orchestrator's request (Dec 8): merge 77ee8834 and run the checks on the merged tree. The comparison checks take 77ee8834
as their base (only this plan's change differs); FOUNDATION LOOK also with P18_BASE_COMMIT=bd6a7ed0 (PRE19) as asked.
Failures first:
```
SAME SCREENS: FAIL (parts run: 2) - investor-phone        (P18_BASE_COMMIT=77ee8834; assigned to 19-02 by the orchestrator: P19-OQ4 through lookOf)
PHONE LAYOUT: FAIL (parts run: 8) - sample-phone, owner-phone   (pre-existing: sign-up Security links 18px)
CSP PAGES: FAIL (parts run: 4) - console-webkit, portal-webkit  (WebKit missing: NOT RUN)
SLOPLINT19: NOT RUN (sloplint.mjs missing)
FOUNDATION LOOK: FAIL (parts run: 6) - tokens             (no P18_BASE_COMMIT)
```
Passing:
```
FRAME19: PASS (parts run: 11)                             (with the carried assertions, 7606dfe5)
HELP CHAT: PASS (parts run: 10)
HELP PREVIEW: PASS (parts run: 6)
REAL FIRM: PASS (parts run: 9)
MESSAGES FLOW: PASS (parts run: 7)                        (exec-14-04/base-commit.txt = 77ee8834)
INVESTOR FRAME: PASS (parts run: 5)
MANAGED SAME 19: PASS (parts run: 4)                      (P19_BASE_COMMIT=77ee8834)
SHOTS19: PASS (screens: 7)                                (scratchpad/exec-19-09/merged/shots19)
FOUNDATION LOOK: PASS (parts run: 6)                      (P18_BASE_COMMIT=77ee8834, and again with bd6a7ed0)
server: # pass 705, # fail 0
```

## INVESTOR FRAME's removed assertions, each with what covers it on the self-serve frame (orchestrator's question 1)
Carried into FRAME19 (7606dfe5) where nothing covered it before; every carried line ran and passed on the merged tree
(counts of PASS lines in that run in brackets).
| INVESTOR FRAME (18-09) assertion removed | Now on the self-serve frame |
|---|---|
| desktop: exactly one .help-entry | FRAME19 every screen: "exactly one .help-entry, shown, opening Help" |
| desktop: button type button, data-action help-open, aria-haspopup dialog, aria-hidden svg, words | FRAME19 every screen (hooksOf.helpOk now also tag, type, svg, exact words) |
| desktop: at the right end of the tab row, right of the tabs | the design moved it (§2): FRAME19 rail (lockup, Ask, tabs, investor top to bottom), band (lockup, Ask, investor left to right in the 76px row), top (one row), centered (layout), keyboard order |
| desktop: at most 240px wide and over 100px | FRAME19 band "Ask <= 280px" (§2); every desktop header but the top bar: "shows its words, more than 100px wide" (25) |
| desktop: italic Brygada 1918 in --color-ink-3 | the face follows the direction: FRAME19 "A's Ask me anything in the display face, italic" (12); colour: "legible on its ground >= 4.5:1" (45) |
| desktop: footer holds no help-open control | FRAME19 every screen "the footer holds no help-open control" (45) |
| desktop: brand header, Ask legible >= 4.5:1 | FRAME19 "legible on its ground" on every header colour (theme hooks run band/graphite, brand via lookOf; dark) |
| mid: entry count, right end <= 220px, no overlap with the tabs, engraved field | FRAME19 rail and band at 1024: "nothing in the header overlaps, every tab inside the window" (2), "shows its words" |
| narrow: one .help-entry in the DOM at 768 and 390 | FRAME19 every screen; phone-tabs now also at 768 (22 lines) |
| narrow: 44x44 with a 1px border, words visually hidden, accessible name | FRAME19 phones and top bar: "a 44x44 icon button with a 1px border, its words visually hidden, its accessible name" (27) |
| narrow: lockup, Ask, Menu left to right | FRAME19 phone-menu "one bar with the lockup, Ask me anything and Menu, left to right" |
| narrow: Menu open, still one .help-entry, page as wide as the window | FRAME19 phone-tabs and phone-menu "Menu open: still one .help-entry, the page as wide as the window" |
| invitation (diy.html): invitation, its message page, join raising / not raising, sign-in, bank update and activation branches, co message at 1280 and 390 | carried verbatim (only the opener and labels) into FRAME19 part footer: "invitation pages ..." (30) |
| keys: Tab order tabs then Ask, left to right | FRAME19 rail and band 1280: "from the lockup Tab goes through the header in its order", "in the order they are seen" (2) |
| keys: Ask's ring 2px solid --focus offset 2px, no transition | FRAME19: "2px solid ring in the header's focus colour, offset 2px, at once" (2; e.g. #953747 vs #953747) |
| keys: Enter and Space open Help; Escape closes, focus returns | FRAME19: "Enter/Space on Ask me anything opens the Help dialog" (4) and "Escape closes it and focus returns" |

## FOUNDATION LOOK (orchestrator's question 2)
No dark assertion was dropped. The only change is the light expectation of 'investor Home <size> light' on diy.html in
direction B (no shadow, §5.3 plates, instead of the steel-tinted underlay). 'investor Home <size> dark' (desktop and
phone) still runs unchanged (complete box, no shadow) and passes; nothing to add to FRAME19 part dark.

## Verify lines (verbatim, before the merge)
RED (start tree plus the check, $O/red-1.txt):
```
FRAME19: FAIL (parts run: 11) - rail, band, top, centered, phone-tabs, phone-strip, phone-menu, footer, nav, dark, theme
```
(first lines: `FAIL rail A rail overview 1280: the frame root div.ip and main#main.ip-main (0, 0)`, `FAIL rail A rail overview
1280: body classes edition-diy look-a hdr-rail`.)

Task 1 verify (exit 0, `VERIFY1 rc=0`):
```
FRAME19: PASS (parts run: 6)
```
Task 2 verify, final run on babd7210 (product files as 1ffcc8f8), `VERIFY2 rc=1` because of PHONE LAYOUT (pre-existing, item 2):
```
FRAME19: PASS (parts run: 11)
PHONE LAYOUT: FAIL (parts run: 8) - sample-phone, owner-phone
HELP CHAT: PASS (parts run: 10)
HELP PREVIEW: PASS (parts run: 6)
REAL FIRM: PASS (parts run: 9)
```
FRAME19 printed `NOTE the tree changed while part theme ran; its result is not kept for a rerun`: the SUMMARY commit
(docs only) landed during the run; no product file or check changed.

Task 3 verify, run as written on 77e11592 (one command, then reruns named):
```
MESSAGES FLOW: FAIL (parts run: 7) - managed        -> with the base file: MESSAGES FLOW: PASS (parts run: 1) (managed)
CSP PAGES: FAIL (parts run: 4) - console-webkit, portal-webkit   (WebKit missing: NOT RUN)
INVESTOR FRAME: PASS (parts run: 5)
SAME SCREENS: FAIL (parts run: 2) - investor-desktop, investor-phone
                                                    -> on 1ffcc8f8: SAME SCREENS: FAIL (parts run: 2) - investor-phone
MANAGED SAME 19: PASS (parts run: 4)
SLOPLINT19: NOT RUN (sloplint.mjs missing)
SHOTS19: PASS (screens: 7)
FOUNDATION LOOK: FAIL (parts run: 6) - tokens       -> with P18_BASE_COMMIT: FOUNDATION LOOK: PASS (parts run: 6)
```
Reruns on 1ffcc8f8: `FRAME19: PASS (parts run: 1)` (footer), `REAL FIRM: PASS (parts run: 2)` (contact-desktop, contact-phone).

## What was built
- **assets/js/frame.js** (body under 19-05's header): `NS.frame.shell(inner, active, opts)`, `footer()`, `navItems(t)`,
  `applyBody(t)`. Root `<div class="ip pt ip-hc-<nav>">`; one header (`header.ip-head`, `.pt-head` except the rail) holding
  the lockup (full and compact, through `NS.brand.lockup(t, { dark, compact })`), Ask me anything (data-action help-open,
  aria-haspopup dialog), the Menu button (`.pt-menu`, nav-toggle) only for phoneNav 'menu', the tabs
  (`nav#pt-nav.pt-nav`, then `.pt-nav-out` Sign out) and the investor with Sign out; `main.ip-main#main` (opts.banner, then
  the page in `.pt-wrap`); the footer; for phoneNav 'tabs' a bottom bar `nav.ip-tabbar` (the first four tabs and Menu, the
  `.pt-menu`). Body classes look-*, hdr-*, pnav-*, dens-*, btn-*, foot-* from `NS.brand.lookOf(t)`; removed outside the
  self-serve edition. navItems: tenant.theme.navItems (only when an array): labels up to 24 characters, stored order,
  shown; Home first and always shown; fixed routes never removed; only routes whose view exists; then published custom
  pages (`tenant.pages.custom` with `pages.published['custom:<slug>']`) as `#p-<slug>`; counts as today.
  Footer: support line, sponsor links (https only, label as text, same tab, no rel, at most 4), disclosure, legal line
  `© <year> <legal name> · Security`; no Powered by.
- **assets/js/portal.js**: the two guarded hand-over lines at the top of shell() and footer(); nothing else
  (`grep -c 'NS.frame' assets/js/portal.js` = 2).
- **assets/css/investor19.css** (stamp kept): direction tokens `--ip-*` for look-a and look-b, light, prefers-color-scheme
  dark and data-theme dark (§5.2-5.4); on investor pages (not body.mode-console) today's names (--page, --surface, --fg,
  --color-ink, --color-rule ...) take the direction's values and `--font-label` takes the body face; header colours
  (White, Brand color, Graphite from brand.js --band tokens); the four headers above 900px (rail 264px; band 76px row and
  sticky tab row, 1px --band-rule; top bar; centered); phones: one bar (A 64px, B 60px), tabs (fixed bottom bar, 56px cells,
  safe area, scroll-padding-bottom 80px), strip (48px, scrolls inside itself, Sign out last), menu; density (row 8/12/16,
  plate 16/24/32), B plates, A no panels, Outlined buttons; footer Columns / Single line; 44px phone targets for section
  links, link buttons, table links, contact links, footer links; focus ring 2px in --focus (on the band --brand-on-band);
  reduced motion.
- **checks/frame19.js** (FRAME19, 11 parts, as the plan's behaviour block).

## Contract changes (19-05 contract, made here by the owning plan; 19-12, 19-13, 19-18 read these names)
1. tenant.theme.header's fourth value is `'centered'` (brand.js THEME.header); body class `hdr-centered` (frame.js header
   line changed from hdr-center).
2. Header colour is the string `tenant.theme.nav` ('light' | 'brand' | 'graphite'), read through `lookOf(t).nav`.
3. The menu list is its own key, `tenant.theme.navItems: [{ route, label (<= 24), shown }]`; Home first and shown; fixed
   routes renamed never removed; a custom page is placed by an entry `{ route: 'p-<slug>' }`, else after the fixed tabs.

## Checks of other phases changed (each old -> new)
- **INVESTOR FRAME (18-ui-overhaul/checks/look-investor-frame.js)**: every part now opens index.html (managed). Removed,
  self-serve only (the managed edition has no help), with what replaces each:
  - desktop: "exactly one .help-entry", "at the right end of the tab row", "at most 240px", "italic Brygada 1918 in
    --color-ink-3", "button with help-open / dialog / svg / words" -> FRAME19 every part (one .help-entry, help-open,
    dialog, words), band (Ask <= 280px in the band row), HELP CHAT investor (in the frame's header).
  - desktop brand header "Ask me anything stays legible on it (>= 4.5:1)" -> kept as "the masthead takes the firm's header
    colour"; the legibility on a coloured header -> FRAME19 floors and theme hooks (hc brand/graphite on --band tokens).
  - mid: ".help-entry count", "right end, <= 220px", "no overlap with the entry", "engraved field" -> FRAME19 top/centered
    (every tab inside the window) and band.
  - narrow: ".help-entry count", "44x44 with a 1px border", "words visually hidden", "lockup, Ask, Menu left to right",
    "Menu open: still one .help-entry" -> FRAME19 phone-tabs / phone-menu (44x44 Ask, bar order); kept on managed:
    "Menu 44px, says Menu" and "lockup, then Menu, left to right".
  - invitation: the diy.html loop (invitation, its message page, join, sign-in, bank update and activation branches, co
    message) -> HELP CHAT invitation part (one .help-entry in the page header, none in the footer); the managed block kept.
  - keys: "then Ask me anything", its focus ring, Enter/Space open Help, Escape returns focus -> FRAME19 floors (2px ring at
    once), HELP CHAT investor/keyboard parts; kept: Tab through the NAV tabs, left to right.
  Last line keeps its name; parts: 5 (desktop, mid, narrow, invitation, keys).
- **FOUNDATION LOOK (look-foundation.js) panel**: 'investor Home <size> light ... the steel-tinted underlay' -> on diy.html
  in direction B (body.look-b) the §5.3 plates: 1px --color-rule, --radius-panel, no shadow. Dark and console cases
  unchanged; no assertion removed; console and font parts not edited. Comment "Phase 19 (19-09) re-base" at its top.
- **HELP CHAT (07-help-chatbot/checks/help-chat.js)**: the investor desktop entry may be in the tab row (managed) or in
  the self-serve frame's header (`inFrame: .ip-head`); one per header variant x phone navigation is asserted by FRAME19
  part theme (hooks).
- HELP PREVIEW and REAL FIRM not edited.

## Deviations
1. **A dark ink and muted 94.5% / 74.5% (mockup 94% / 74%)**: the mockup values measure 15.96:1 and 8.25:1 on the dark
   paper; the plan asks >= 16:1 and >= 8.3:1 (§5.4's rounded figures). Check not loosened; tokens moved 0.5%.
2. **`.pt` kept on the frame root** beside `.ip`: BRAND MARKS and FOUNDATION LOOK find the investor page by `.pt`.
   portal.css `.pt` rules are overridden by investor19.css where they meet.
3. **`--font-label` set to the body face on investor pages**: FRAME19's type part found Documents' row meta lines in
   Ysabeau SC; §3 says no Ysabeau SC small capitals on the self-serve investor side.
4. **FRAME19 hides the demo bar (#demo)** before measuring: the demo page's own chrome (sample and role pickers, 12px
   selects), in no published portal. Stated in the check's header.
5. applyBody runs at the start of shell() and footer(); not on appearance change, because no body class depends on the
   appearance (the dark tokens follow data-theme and the media query). The lockup's dark logo is chosen at render from
   tenant.appearance / data-theme.
6. Bottom tab bar glyphs from the portal's own icon set (building, trend, bank, file, menu); no new icon added.
7. Commit trailers carry this session's link (the system's attribution).

## Commits (wip/19-09)
- fe425762 test(19-09): FRAME19 check (RED)
- 9b28ffdd feat(19-09): the frame, both directions, four headers, three phone navigations; portal.js hands over
- e2685652 A dark tokens; FRAME19 type-pair sample; INVESTOR FRAME on index.html
- 2b27ee56 labels in the body face; .pt kept
- 060330f7 footer legal line ' · Security'; HELP CHAT frame header
- 77e11592 FOUNDATION LOOK panel re-base
- 1ffcc8f8 footer support line in today's markup
- (this SUMMARY)

Server tests: base 686 pass (the plan's floor 676; wave 1 added tests), after 686 pass, 0 fail. +0 declared.

## Screens (owner's pictures; scratchpad/exec-19-09/shots19, 390x844 and 1280x800, each with -full)
home, investments, distributions, documents, updates, messages, account; each `-a-phone`, `-a-desktop`, `-b-phone`,
`-b-desktop` (.png) and index.txt. FRAME19's own pictures (every header, phone navigation, footer, nav, dark):
scratchpad/exec-19-09/checks-out/frame19/*.png.
