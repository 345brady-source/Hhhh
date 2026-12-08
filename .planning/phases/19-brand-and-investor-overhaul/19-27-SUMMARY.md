---
phase: 19-brand-and-investor-overhaul
plan: 27
status: built with two failures (below); owner check pending
branch: wip/19-27 (from origin/wip/19-integ a4a98c5f)
---

# 19-27 SUMMARY: the ten layout families served from assets/fonts

## Failures first

1. **FONTS19 digits fails for Atrium.** Neither face of Atrium's pair (19-26 L2: Cinzel over Josefin Sans) has tabular
   figures. Measured in Chromium with `tabular-nums` at 40px: Cinzel '1111' 59.25 / '8888' 88.33; Josefin Sans '1111'
   52.64 / '8888' 83.69. Confirmed in the font files themselves (fontTools): neither cinzel-latin-400-normal.woff2 nor
   josefin-sans-latin-400-normal.woff2 has a `tnum` feature, and their default figure advances differ (Cinzel 344..596,
   Josefin Sans 329..623 units). This is the plan's fails_when "neither face of a layout pair has tabular figures"; the
   check is not loosened. L8 requires tabular figures on every `.ip-num` and `td.num`, so **Atrium needs a type decision
   (owner/orchestrator) before 19-38**: for example, a third face for its figures. That is not decided here.
   Last line: `FONTS19: FAIL (parts run: 3) - digits` (pins and load pass).
2. **OWN FONTS fails on diy and portal, and the start tree fails the same way (not caused by this plan).** diy-desktop,
   diy-phone, portal-desktop and portal-phone time out waiting for `input[name="tb-font"]` after `app.go('console-brand')`.
   The same check on the start commit a4a98c5f (a worktree, `--only diy-desktop,portal-desktop`, GATE_FRESH=1) fails
   identically: `OWN FONTS: FAIL (parts run: 2) - diy-desktop, portal-desktop`. The cause is the Brand Studio (19-11
   c8013938 / 19-15), which replaced the console's Portal and brand page on the self-serve pages, so the Typeface radios are
   no longer reachable the way own-fonts.js presses them. Fixing that navigation is outside this plan's change; it is
   reported, not patched. pins, index-desktop, index-phone, served-desktop and served-phone pass with the new table.
   Last line: `OWN FONTS: FAIL (parts run: 9) - diy-desktop, diy-phone, portal-desktop, portal-phone` (expected 9/9).
3. **SLOPLINT19: NOT RUN** (sloplint.mjs is missing on this machine). The orchestrator runs it on the eleven new
   stylesheets.

## Task 0: the owner's answer (quoted)

The orchestrator's message, 2026-12-08 05:41 UTC:

> 19-27 Task 0 answer: the owner did not answer the font-package question within 15 minutes (asked 05:24 UTC with a push
> notification). Orchestrator default under the CLAUDE.md 15-minute rule, 05:41 UTC: APPROVED, all ten packages. Grounds:
> npm registry check on 2026-12-08: every package is @fontsource at 5.3.1, licence OFL-1.1, repository
> github.com/fontsource/font-files, the same publisher as the 13 families already in assets/fonts/SOURCE.txt;
> @fontsource/geist (not geist-sans) is the Geist family. Quote this in 19-27-SUMMARY.md and proceed with Task 1.

Nothing was downloaded before this message arrived.

## What was built

- Ten families from `npm pack @fontsource/<stem>@5.3.1 --ignore-scripts`, each in its own empty folder
  ($S/fontdl-19-27/<stem>; never npm install). For every tarball, the sha512 equals the registry's `dist.integrity`
  (all ten printed "match"). Registry latest = 5.3.1 for all ten, so 5.3.1 was used.
- Static per-weight woff2 files copied unmodified; `<stem>.css` built from the package's per-weight CSS: woff fallbacks
  and comments removed, urls rewritten to `files/<name>`, unicode-ranges kept. Licences copied unmodified (each first
  line is a Copyright line). SOURCE.txt and SHA256SUMS entries appended in the existing form.
  `sha256sum -c SHA256SUMS --quiet` passes.
- `source-serif-4-400.css`: the six faces of source-serif-4.css at font-weight 400 over the same files. Proven first with
  fontTools (in $S/venv): every source-serif-4 *-opsz-normal.woff2 has a wght axis of 200-900 (default 400). SOURCE.txt
  has a line under source-serif-4 naming the stylesheet and "no new file". Measured: 'Aa' at 48px is 400 52.632, 500
  53.052, 600 53.472 (on the start tree 400 measured 53.052, the same as 500).
- FONTS19 (`checks/fonts19.js`, parts pins, load, digits; the specimen is drawn in the digits part).
- own-fonts.js: the ten rows in its table; source-serif-4-400.css pinned as the one extra stylesheet (rules equal to
  source-serif-4.css except weight 400); a layout pass per pair when NS.brand.LAYOUTS exists. That prints
  "NOTE layout pairs not on this tree" here, because 19-26 is not on wip/19-integ. Part count and last line unchanged.

| family | package | integrity | weights/styles | subsets | files | bytes |
|---|---|---|---|---|---|---|
| Cormorant Garamond | @fontsource/cormorant-garamond@5.3.1 | sha512-p4s1hwOL1LRi3yttsa53gytDm1PwcBI7ImJ5K/IRtLOxajZCCaQKLsNPE6VBs4e2YL3WkB6vEMon5ocHqPeO6w== | 300-700 | latin, latin-ext, vietnamese, cyrillic, cyrillic-ext | 25 | 378200 |
| Inter | @fontsource/inter@5.3.1 | sha512-RaUCOltVCcHt10SO6RK5+93r+TfQkvgqZNetztdxEfEwb/+nLNGrDryDKg3giaDv5w5b9jL3WGFh4PIBUHhRHw== | 400-900 | + greek, greek-ext | 42 | 579812 |
| Playfair Display | @fontsource/playfair-display@5.3.1 | sha512-PiMKXAJBm2zIICOFnOMVF/RR4i3ebwyrS/YSMq6w1qLEkQchKAJjHuDG73ikB0VPQ5yZk/h2K6tUxX+oFrubiQ== | 400-700 | latin, latin-ext, vietnamese, cyrillic | 16 | 213308 |
| Libre Baskerville | @fontsource/libre-baskerville@5.3.1 | sha512-U+fZ5mF52rvVFLKxrijvwPV6PBgZ2h5eD1ULvzc16RXnv0d6zX935qkTx0b684VuF04dN/t20WQXGHdr4F4Onw== | 400 500 600 700, 400 italic | latin, latin-ext | 10 | 214576 |
| Cormorant | @fontsource/cormorant@5.3.1 | sha512-/HMHhJ30aHzIKfpcvfQNDxc3GLaFvtmVHSCGYGy5ySEw0dfJ4WJWMZdZDyXZDhkm/JOPPv/gxsE7JHdIaf0oZw== | 400-700 | latin, latin-ext, vietnamese, cyrillic, cyrillic-ext | 20 | 302672 |
| Montserrat | @fontsource/montserrat@5.3.1 | sha512-VdIu3cnNYsyqT7MNt6IV9vLdSjFnoI+ZoZwSoY6Rs28fWKsd9kZ76JcwE2i9ONC98Tkadvrhjy838WMnGa+NwQ== | 400-600 | latin, latin-ext, vietnamese, cyrillic, cyrillic-ext | 15 | 246828 |
| Cinzel | @fontsource/cinzel@5.3.1 | sha512-ufbWVewK5gDCQ2PFu4JX2jQ6IQxXyyLfcLBTHew8DXnF20/sXwewVK/mE1awA4/c03zKSJk5L/YxwEwcBRXmzg== | 400-600 | latin, latin-ext | 6 | 68760 |
| Josefin Sans | @fontsource/josefin-sans@5.3.1 | sha512-wjzZhlR2KVpMXxNiWjF89TpAKiPbz6IRcpJE/7cb9qTb+t8l0dQdLodaLiuTcH5+z/TvqOIHbFIqu5CbuCNXRA== | 300-600 | latin, latin-ext, vietnamese | 12 | 105168 |
| Bodoni Moda | @fontsource/bodoni-moda@5.3.1 | sha512-SeCxAaiOJ9/tiuM1RikmadXwyIoVyGP4oy8g9gWVCnbKn7ZPySLa9m1V7WPClFedTllxQcKPo4ZXG/8XOZnj3A== | 400-600 | latin, latin-ext, math, symbols | 12 | 131116 |
| Geist | @fontsource/geist@5.3.1 | sha512-6qMzazwZ7/0dEGlaMOdLrTa79YpWIEs/OLQ7OOD2K2dSnAguZj08gcVa6/6rviX7Gp+OLMaUYRpA8xnW37A0+w== | 400-600 | latin, latin-ext, vietnamese, cyrillic, cyrillic-ext | 15 | 104124 |

Total: 173 woff2 files, 2,344,564 bytes. No product page links them (they are linked only once 19-43 sets 'layout').

## Tabular figures (kept for the layout plans)

```
FONTS19 tabular IBM Plex Sans yes
FONTS19 tabular Cormorant Garamond yes
FONTS19 tabular Inter yes
FONTS19 tabular Playfair Display no
FONTS19 tabular Libre Baskerville no
FONTS19 tabular Cormorant yes
FONTS19 tabular Montserrat yes
FONTS19 tabular Cinzel no
FONTS19 tabular Josefin Sans no
FONTS19 tabular Bodoni Moda yes
FONTS19 tabular Geist yes
FONTS19 tabular Source Serif 4 yes
FONTS19 tabular Public Sans yes
```
Per L8 each layout sets its figures in the face that has them: Bento in Inter (Playfair has none), Quarterly in
Cormorant Garamond (Libre Baskerville has none). Atrium has no such face (failure 1).

## Verify lines (verbatim)

- RED (`$O/red-1.txt`): `FONTS19: FAIL (parts run: 3) - pins, load, digits`
- Task 1 (`$O/t1.txt`): `FONTS19: FAIL (parts run: 3) - digits`; `sha256sum -c SHA256SUMS --quiet` passes; both
  specimen pictures made.
- Task 2: `OWN FONTS: FAIL (parts run: 9) - diy-desktop, diy-phone, portal-desktop, portal-phone` (start tree fails the
  same, failure 2); `MANAGED SAME 19: PASS (parts run: 4)`; `git diff --quiet a4a98c5f HEAD -- index.html diy.html
  portal.html assets/js assets/css server` passes (no product page or script changed).
- `SLOPLINT19: NOT RUN (sloplint.mjs missing)`.
- Server tests at the start: `# pass 711` (no server file changed).

## Specimen pictures (for the owner)

- /tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad/exec-19-27/fonts19/specimen-desktop.png (1280x800)
- /tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad/exec-19-27/fonts19/specimen-phone.png (390x844)

One row per layout: its label, "Total value $702,153" in its display face, "Contributed $500,000" in its body face.

## Deviations

- Libre Baskerville adds 500 and 600 (the plan listed 400 700 and 400 italic). The plan says to add any weight a mockup
  rule uses that the list misses: common.css draws the body at 500 (.menu, .docs a) and 600 (address strong), and
  Quarterly's body is Libre Baskerville. Package 5.3.1 ships these as static files. No other weight was missing (h-q
  re-read).
- FONTS19 has three parts (pins, load, digits); the specimen is made inside digits, to match "parts run: 3" with the
  four behaviours the plan lists.
- FONTS19 holds its own table of integrity values (as own-fonts.js does) and compares them with $O/integrity.txt when that
  file is there (NOTE otherwise), so it can run on another machine.
- own-fonts.js table rows can carry `keys` (Libre Baskerville: italic only at 400), and `EXTRA_SHEETS` pins
  source-serif-4-400.css, because its pins part requires exactly the table's stylesheets and one rule per file.

## Commits (wip/19-27)

- ce5518d3 test(19-27): FONTS19 check (RED)
- 7c48e8e0 feat(19-27): serve the ten layout families and Source Serif 4 at 400 from assets/fonts
- 2d3ba179 test(19-27): OWN FONTS knows the ten layout families, source-serif-4-400.css and the layout pairs
- (this SUMMARY)

Owner check pending. Nothing here is ready before the owner has checked it.
