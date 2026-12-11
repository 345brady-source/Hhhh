---
phase: 19-brand-and-investor-overhaul
plan: 19
status: built; Task 1 verify exit 0; Task 2 verify exit 1 (FLOWS LOOK dialog rows, pre-existing; SLOPLINT19 NOT RUN); owner check pending
requirements: [BR-17, BR-02, BR-11, BR-19, BR-24, BR-25, BR-27, BR-01]
base commit: 01612364 (origin/wip/19-integ, holds 19-02, 19-08, 19-09, 19-12, 19-13); server tests at start: 711 pass, 0 fail (+0 declared, no server file changed)
branch: wip/19-19
---

# 19-19 SUMMARY: the invitation, activation and join pages in the sponsor's theme

Owner check pending. Nothing here is ready until the owner has checked it on his iPhone (19-25).

## Failures and what was not run (first)

1. **FLOWS LOOK: FAIL (parts run: 6) - dialogs-desktop, dialogs-phone. Pre-existing, not caused by this plan.**
   96 FAIL lines, all of the form `dialogs-<size> <file>#<n> diy: title 24px Brygada 1918 ...` with
   `"font":"\"Bona Nova\", Georgia, serif"`. The start tree 01612364 gives exactly the same 96 lines
   (`FLOWS LOOK: FAIL (parts run: 6) - invitation-desktop, dialogs-desktop, dialogs-phone`, $O/fl-base.txt): since 19-09 the
   self-serve display face is the direction's (Bona Nova in B), so every self-serve dialog title is Bona Nova. The plan
   forbids changing the dialog assertions, so they are not re-based here. **Orchestrator decision needed**: re-base the
   dialog title face (19-09's change) by name, as this plan did for the step numbers. The four other parts pass
   (invitation-desktop, invitation-phone, signup, toasts).
2. **SLOPLINT19: NOT RUN (sloplint.mjs missing).** Hallmark's sloplint is not installed in this container; the orchestrator
   runs `sloplint19.sh assets/css/flows19.css`. flows19.css uses tokens only (no colour literal; spaces on --space-*;
   sizes 240px / 24px / 44px are the start commit's step column and §15's targets).
3. **WebKit: NOT RUN.** FLOWS19 prints the NOTE line once; Chromium with the iPhone 13 profile stands in.
4. **Served header picture has alt="" (gap, not this plan's file).** 19-12's snapshot carries the header picture's data URL
   but not its description, so a served invitation cannot give the picture its alt text; it is drawn as decorative.
   Fixing it means adding the alt to `invitations.js` snapshot and `server` cleanFirm (19-12's files). In local mode the
   alt is the picture's description (part picture proves it).
5. My first RED run was invalid: it read the live tree while I was editing product files. I discarded it
   ($O/red-0-contaminated.txt) and re-ran RED in a clean worktree of the start commit (below).
6. Task 2's verify therefore exits 1 (items 1 and 2). Every other line of it passes.

## Verify lines (verbatim)

RED (`$O/red-1.txt`, clean worktree of 01612364 with only flows19.js added):
```
FLOWS19: FAIL (parts run: 8) - head, picture, words, dir-a, dir-b, phone, floors, served
```
(FAIL counts per part: head 15, picture 11, words 9, dir-a 3, dir-b 3, phone 24, floors 7, served 3.)

Task 1 verify (as written):
```
FLOWS19: PASS (parts run: 3)
STATUS MATH: PASS (cases run: 13)
VERIFY1=0
```

Task 2 verify (as written), line by line:
```
FLOWS19: PASS (parts run: 8)                                              (205 PASS, 0 FAIL; NOTE WebKit not run printed once)
FLOWS LOOK: FAIL (parts run: 6) - dialogs-desktop, dialogs-phone        (pre-existing, item 1)
SAME SCREENS: PASS (parts run: 2)                                         (flows-desktop, flows-phone; 23 phone screens recorded on both trees)
MANAGED SAME 19: PASS (parts run: 4)
STATUS MATH: PASS (cases run: 13)
SLOPLINT19: NOT RUN (sloplint.mjs missing)                                (item 2)
SHOTS19: PASS (screens: 3)
```

## What was built

- **onboarding.js** (self-serve helper outside NS.views.onboarding, exposed as **`NS.flowKit = { head, blocks }`** for diy.js):
  - `flowHead(t, note, ask)`: self-serve: `applyBody(t)`, `<header class="pt-head ip-fl-head ip-hc-<nav>">` with
    `B.lockup(t, { dark: nav !== 'light' })` (the dark logo on Brand color and Graphite). Elsewhere: today's string, byte for byte.
  - `flowBlocks(t, steps, offering)`: self-serve: `NS.blocks.compose('invitation', { steps }, NS.blocks.ctx(t))` (the
    published invitation page: a Hero banner above the steps); for a tenant built from a server snapshot (19-12: no pictures
    library) a Hero banner whose img src is the snapshot's `headerPicture` JPEG data URL. The offering's cover (`fl-cover`,
    the snapshot's `offering.cover`, else the offering's first picture, alt = the offering's name) heads the steps area.
    Never a /v1/workspace/pictures address on a served page. Library pictures are hydrated after the render. Elsewhere: the
    steps string unchanged.
  - Callers: the invitation head (`head = flowHead(...)`), its message frame `bare()`, its steps page (wrapped in
    flowBlocks with `c.off`), and the activation page's `headWith` and steps page (wrapped in flowBlocks, no offering).
    Every step, field, consent, legal line and the sender's note is untouched.
- **diy.js** `NS.views.join`: `headWith` through `NS.flowKit.head(t, 'Investor sign-up', ask)` and the form through
  `NS.flowKit.blocks(t, html, o)` (falls back to today's strings when NS.flowKit is absent).
- **flows19.css** (Hallmark stamp kept from 19-05): the header row on `--ip-h-*` (header colour), `.fl-page` container;
  the Hero and cover with the panel corners; desktop: the cover heads the 240px step column beside the form (the area's
  grid, `display: contents` on today's `.ob`; the wide signing steps keep their own grid); A: step list in the display
  face, the form on paper; B: the form on a plate (`--ip-plate`, 1px `--ip-rule`, `--radius-panel`, no shadow); §15:
  checkboxes and radio buttons as 24px boxes in 44px rows, the focus ring on the focused control itself; phones: one
  column, fields 16px, actions 44px; reduced motion 0.01ms.
- **status-math.js**: `HEADER_19_19`, three [now, was] pairs (the activation header line, the steps page's main opening and
  closing), applied after HEADER_18_09 (`HEADER_18_09.concat(HEADER_19_19)`; the header pair reads back to the base
  commit's text because 18-09's own pair no longer matches the changed line). MANAGED_SLICES hashes unchanged. The printed
  label: "with the 18-09 header and the 19-19 flow head's help entry read back".
- **look-flows.js** (FLOWS LOOK re-base, comment block "Phase 19 (19-19) re-base" at the top), old -> new:
  1. step numbers' face (invitation steps 1 and 2, activation): `Brygada 1918` -> the theme's display face (computed
     `var(--font-display)`). This one already failed on the start tree (19-09).
  2. "the form is one panel" (invitation steps, activation, join 1280 and 390): lib18.panelOk with a box-shadow -> the
     self-serve plate (1px border all sides and the panel corners; shadow not required).
  No assertion removed; role, 44px, focus order, 16px, width and dialog assertions unchanged.
- **flows19.js**: FLOWS19, 8 parts (head, picture, words, dir-a, dir-b, phone, floors, served). The words part compares
  every step walked to Finish (9 steps + done), the activation page and the join page against the start commit
  (P19_BASE_COMMIT, else the constant START = 01612364).

Reference (no mockup draws the invitation flow): 19-UI-SPEC §7 row "Invitation, activation, join, onboarding steps",
§11.1 invitation fixed area 'steps', §12, §15, and the tokens, header rows and plates of investor19.css (19-09, 19-12).
Nothing invented beyond them; no new words.

## Deviations

- Words and phone parts also assert the new structure (steps inside the invitation page's steps area under the Hero; the
  header colour and the Hero in one column on phones), so that all eight parts fail on the start tree as the plan requires.
- The cover is placed in the steps area (before today's step markup) rather than as a sponsor block, because pageschema
  allows only a Hero before the steps; the steps' own markup is unchanged.
- Commit trailers carry this session's id (session_01XxJmbjyMWyZYFUUfGz4NJP), not the one written in build-session.md.

## Commits (wip/19-19)

- 27c0af61 test(19-19): FLOWS19 check, RED (8 parts fail on the start tree)
- 071a0d62 feat(19-19): self-serve flow heads, sponsor picture above the steps, flows19.css, HEADER_19_19
- f13e0fd9 test(19-19): FLOWS LOOK re-based by name for the phase 19 flow look (display face, plate)
- 923e1578 docs(19-19): SUMMARY; then the final verify lines filled in

## Screenshots for the owner (scratchpad exec-19-19)

- SHOTS19 ($O/shots19, the sample firm with no picture uploaded): invite-a/b, activation-a/b, join-a/b, each -phone.png
  (390x844) and -desktop.png (1280x800), plus -full.png; index.txt describes each.
- With the header picture and the offering cover ($O/checks-out/flows19): picture-invitation-1280.png,
  picture-join-1280.png, picture-activation-1280.png; header colours head-{light,brand,graphite}-{invitation,join,activation}-1280.png;
  phones phone-{a,b}-{invitation,join,activation}-{390,375}.png; dark floors-b-dark-*-1280.png; served
  served-invitation-1440.png, served-join-1440.png.
- For the owner to look at: on phones in direction B the help button is a light 44px square on the graphite band (the
  portal's existing phone style for the help entry).
