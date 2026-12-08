# Phase 19 walkthrough (plan 19-25)

Tree: wip/19-integ-w11 (025ae47b) plus walk19.js (wip/19-25 b67d098c). PRE19 = bd6a7ed0 (.planning/AUTOPILOT.md).
19-42 (owner pack) not merged yet; 19-45..19-50 (offering gallery and the other parked features) are being built. The
final runs (walk, sloplint, gate19, MANAGED SAME 19, preview) are made on the tree that holds them. Task 1's walk on w11
is recorded here.

Owner check pending. Nothing here is ready until the owner has checked the published preview on his iPhone.

## Failures

1. **One investment: its gallery is not drawn (24 lines: every layout at 1280 and 390, and dark office and nightdesk at
   both sizes).** Step "investor: one investment with its gallery". The investment page has no offering gallery on this
   tree: `NS.blocks.offeringGallery` (blocks.js) is called by no page, and the investment page's gallery-above/below
   variants are drawn by nothing. These are the offering gallery modes of the superseded 19-16 and 19-22, open owner
   question 19-42 (3). They are being built in 19-45. The line stays FAIL until that merges (orchestrator, 2026-12-08).
   Example line:
   `FAIL investor-b investor office 1280: one investment: its gallery is drawn (offering gallery modes: open owner question 19-42 (3); not drawn on this tree) :: {"gallery":false,"imgs":0}`
   Screenshots: $O/walk-shots/investor-<layout>-<1280|390>-investment.png.

No other check failed in run 2 (2,894 PASS lines).

## Observations (NOTE lines, not counted as failures)

- **Split Screen and Monolith draw no investment photo** on Home or Investments, at both sizes. Their approved mockups (l, m)
  have none. But Brand assets › Investment photos tells the sponsor the photo is "shown with it on your investors' home
  page", so the sponsor uploads a photo that these two layouts never show. That is an owner decision: change the sentence,
  or draw the photo.
- **Home's Latest offerings is empty for Davis Family Trust**, because that investor holds all three Kestrel Bay
  offerings. This is sample data, not a product failure. Subscribe is walked by its route, as shots19 does.
- **Page creator drop on Private Office** (dev run, not in the counted walk): dropped at the bottom edge of Investments,
  where areas sit side by side, the gallery landed after Recent documents, one place further than the drop line showed.
  Dropped below the lowest block, it lands last on every layout at both sizes; the walk checks that case.
- Run 1 (walk-run1.txt) failed on the walk's own steps: the drag scroll was too short for long pages, Move up on the phone
  pressed the bar under the sheet, and a check compared theme.layout instead of layoutOf for the default layout. These
  were fixed in walk19 (b67d098c); no product file was changed.

## Measured (run 2 on w11, $O/walk.txt)

Last line: `WALK19: FAIL (parts run: 7) - investor-b, investor-a, dark` (the gallery lines above only).

| part | layouts × sizes | PASS | FAIL |
|---|---|---|---|
| sponsor-b | office, cinematic, bento, quarterly, split × 1280, 390 | 470 | 0 |
| sponsor-a | monolith, atrium, gallery, nightdesk, timeline × 1280, 390 | 470 | 0 |
| investor-b | as sponsor-b | 498 | 10 (gallery) |
| investor-a | as sponsor-a | 498 | 10 (gallery) |
| dark | office, nightdesk (Appearance Dark) × 1280, 390 | 204 | 4 (gallery) |
| garish | all ten × 1280, 390 | 740 | 0 |
| uploads | 1280 | 14 | 0 |

The part names are the plan's. Under the 19-26 amendment the two halves of the ten layouts stand where the two directions
stood: B = office, cinematic, bento, quarterly, split; A = monolith, atrium, gallery, nightdesk, timeline.

### Steps walked (each at 1280 and 390, each layout)

Sponsor, through the studio's own controls:
1. Brand Studio opens with its four tabs (assets, theme, pages, preview).
2. Brand assets › Logo: Full logo and Logo for dark backgrounds uploaded through their file inputs.
3. Brand assets › Pictures: gps.jpg (with Exif GPS), wide.png, webp.webp and soft.jpg uploaded at once through the
   library input; each described in the editor.
4. Brand assets › Investment photos: small.jpg (700 px) refused with §14's sentence ("This picture is 700 pixels wide.
   Choose one at least 1200 pixels wide."); then a photo for each of the 3 investments through its own input.
5. Color: a preset writes the primary.
6. Theme: Header color Brand color, then Graphite; a Typeface; (dark part: Appearance Dark); Layout Quarterly, Publish
   changes (tenant on Quarterly with the Graphite header, no draft), then the walked layout.
7. Pages › Investor home page › Arrange this page: a Hero with one picture and a Picture gallery with two added; the gallery
   dragged by the pointer below the lowest block (lands last); Move up (one place); keyboard Tab, Enter, Space, ArrowUp,
   Space (one place up); Undo (puts it back); the creator's Preview shows the draft Home as the investor with the Hero's
   picture; Back to the page creator; Publish (published Home holds the hero and the gallery).
8. Pages › Custom pages: "About us" added, a Text section and a gallery of two, Publish.
9. The sign-in picture and the email header chosen from the library.
10. Preview as Davis Family Trust (the draft bar): the draft in the walked layout as that investor; back to the studio.
11. Publish changes: the tenant holds the layout, the sign-in picture, the email header and both logos; no draft.

Investor (Davis Family Trust), after the sponsor's path in the same browser:
1. Sign-in, signed out: the form and the sponsor's sign-in picture with its alt.
2. Home: the Hero's picture with its alt (as the layout's cover or the Hero block); the gallery with both pictures.
3. The investments' photos on Home and Investments, each loaded, with an alt attribute (NOTE on split and monolith).
4. One investment opens. Its gallery: FAIL (see Failures).
5. Subscribe opens on the raising offering.
6. Distributions, Documents, Updates, Messages, Account open.
7. The tab strip holds About us and ends with Sign out; About us shows its text and its gallery of two.
8. An invitation link opens on its first steps; the signer view of a subscription agreement.
9. Every screen: no vendor name, no uploaded file name (BR-25), the policy refused nothing, no script error, 0 requests
   outside the page's origin.

Garish (#FF00FF typed as Primary, layout chosen, Publish changes not blocked): on sign-in, Home, Investments, Distributions,
Documents, Updates, Messages and Account, every text node measured >= 4.5:1 on its ground, on all ten layouts at both
sizes. The garish walk places no photos, so its text-over-photo lines measured 0 boxes. Text over photos is covered by
layouts19's contrast part.

Uploads: BR-07 every stored picture's bytes (4 pictures and their 800 px renditions, 8 files) carry no Exif or GPS; the
logos none; HEIC refused with §14's sentence; 20 MB + 1 byte refused with §14's sentence; no picture file added under
assets/ since PRE19 bd6a7ed0.

RED: walk19 on a PRE19 worktree (bd6a7ed0 with this tree's checks copied in): `WALK19: FAIL (parts run: 8) - sponsor-b,
sponsor-a, investor-b, investor-a, dark, garish, uploads, preview` ($O/red-1.txt).

## Sloplint

CSS (`sloplint19.sh` over the 24 assets/css files changed since PRE19; Hallmark 04977e1):
`SLOPLINT19: FAIL (files: 24) - assets/css/layout-bento.css assets/css/layout-nightdesk.css assets/css/layout-office.css`

| file | FAIL | REFLEX | WARN |
|---|---|---|---|
| layout-bento.css (new) | 0 | 0 | 0 -> 4 |
| layout-nightdesk.css (new) | 0 | 0 | 0 -> 5 |
| layout-office.css (new) | 0 | 0 | 0 -> 13 |
| every other changed file | equal to the baseline | | |

These three WARN lines (rule 74 slate swatches) are kept by the owner's default. No other file is worse than the baseline.

DOM snapshots: the 781 screens the walk saved ($O/dom/*.html), linted as saved
(`sloplint: 6715 FAIL, 1562 REFLEX, 4022 WARN across 781 file(s).`). A saved snapshot keeps its stylesheets as links, so
the stylesheet rules (no :focus-visible, no overflow-x clip, no Hallmark stamp, :active/:disabled) count on every file.
The demo bar's middle-dot line ("Demo · sponsor …", 756 files) is the demo's own, and is not in the preview's investor pages.
The snapshot counts have no baseline; they are recorded here, not judged.

O = /tmp/claude-0/s/275349595533/scratchpad/exec-19-25 (the build session's scratchpad: walk.txt, walk-run1.txt,
red-1.txt, sl.txt, sl-dom.txt, dom/, walk-shots/).
