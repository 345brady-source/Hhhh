---
phase: 19-brand-and-investor-overhaul
plan: 26
subsystem: brand engine (data side of the ten investor layouts)
status: built; every verify of the plan passes; no screen changed (proven); owner check pending
requirements: [BR-04, BR-02, BR-06, BR-01, BR-29, BR-27]
provides:
  - assets/js/brand.js LAYOUTS, LEGACY_LAYOUT, layoutOf, fontOf; derive (self-serve only) --lay-accent, --lay-accent-on-dark, --lay-accent-2, --lay-accent-2-on-dark
  - assets/js/tenants.js NS.DEFAULT_LAYOUT = 'office'
  - server/lib/invitations.mjs FIRM_THEME.layout (ten keys), FIRM_FONTS + 'layout'; server/lib/workspace.mjs THEME_WORDS + 'layout'
  - server/test/layouts.test.mjs (// gate: tests 4)
  - checks/brand19.js case 'layouts' ("BRAND19: PASS (cases run: 10)"); checks/lib19.js look(o.layout), LAYOUT_KEYS
base commit: 8634ca5a577d9680badc7d6241937e219543b78f (origin/wip/19-integ); server tests at start: 711 pass, 0 fail; now 715 pass, 0 fail (+4 as declared)
---

# 19-26 SUMMARY: the ten layouts as data

## Failures, things not run, deviations and open points (first)

1. **No failure in any verify.** Both tasks' verify blocks exit 0 (verbatim below).
2. **Deviation, check file (brand19.js case 'tokens').** The new `--lay-*` tokens made BRAND19 case `tokens` fail ("light
   gains exactly the eight band tokens" found twelve). This breaks only because of the plan's intended change, so the
   smallest fix was made: case `tokens` ignores tokens named `lay-*` (case `layouts` checks them). Nothing else in that case
   changed.
3. **Deviation, apply() (managed edition guard).** The plan says apply() uses fontOf(t). Done for the self-serve edition
   only: `const f = DIY() ? fontOf(t) : FONTS[t.font] || FONTS.brygada;`. Reason: in the managed edition a tenant with no
   or an unknown font would otherwise switch from Brygada to a layout pair, a managed change (BR-01). For every tenant
   whose font is a FONTS key both are the same object.
4. **Mobile sync ran in Task 1, not Task 2.** Task 1's verify needs BRAND19 10/10, and its `mobile` case fails until
   `mobile/scripts/sync-core.js` copies the new brand.js and tenants.js. So sync-core ran before the Task 1 commit.
5. **Font stylesheets are not here yet** (expected: 19-27 adds them in the same wave). BRAND19 prints:
   `NOTE font stylesheets not yet in assets/fonts (19-27 adds them): cormorant-garamond, inter, playfair-display,
   libre-baskerville, cormorant, montserrat, cinzel, josefin-sans, bodoni-moda, geist, source-serif-4-400`.
   Nothing links them yet: no tenant stores font 'layout' or a theme.layout.
6. **Hallmark sloplint: not applicable.** This plan touches no CSS file, so sloplint19.sh had nothing to lint and was not run.
7. **WebKit not run** (standing orchestrator decision): Chromium with the iPhone 13 profile stands in.
8. **Weight and tracking: my reading.** The plan says "as the mockup's display rules". I took them from each mockup's
   page heading (`h1`, or the main total where there is no h1 rule: office's `.total`, bento's `.greet`). Values:
   office 600/-0.025em, cinematic 500/-0.01em, bento 500/0, quarterly 600/-0.01em, split 600/0, monolith 700/-0.01em
   (its giant total is 900/-0.05em), atrium 500/0, gallery 500/-0.02em, nightdesk 600/0, timeline 600/0. If a layout
   plan needs other values, the orchestrator decides.
9. **Open owner questions (recorded decisions, 19-CONTEXT.md 2026-12-08 05:08 UTC).** The default layout is
   `NS.DEFAULT_LAYOUT = 'office'` (one line in tenants.js), and the old looks map `a -> quarterly`, `b -> office`
   (`LEGACY_LAYOUT`, one line in brand.js). Both are still open for the owner.
10. Commit trailers use this session's URL (session_01XxJmbkGqV6SQEFAZmT87qC), not the one written in build-session.md.

## L2 grounds as read from MOCK/{h..q}.css :root (no difference from the plan's values)

| key | mock | ground | dark | alt (ground / dark) |
|-----|------|--------|------|---------------------|
| office | h | #F1F5F9 | #0F172A | #0F172A / #0F172A |
| cinematic | i | #FAFAF9 | #1C1917 | #1C1917 / #1C1917 |
| bento | j | #F5F5F7 | #0F172A | #0F172A / #0F172A |
| quarterly | k | #F8F6F1 | #1E3A5F | #1E3A5F / #1E3A5F |
| split | l | #FAF8F4 | #172554 | #172554 / #172554 |
| monolith | m | #FFFFFF | #000000 | #000000 / #000000 |
| atrium | n | #F7F4EC | #134E4A | #134E4A / #134E4A |
| gallery | o | #FAFAFA | #09090B | #09090B / #09090B |
| nightdesk | p (scheme dark) | #020617 | #020617 | #F1F5F9 (p.css --fg) / #020617 |
| timeline | q | #FBFAF7 | #09090B | #09090B / #09090B |

Night Desk's panel #0E1223 (p.css --bg-2) is not a field in LAYOUTS. The plan lists only ground and dark, and the token
blocks of 19-40 hold the panel colour.

Measured: the lowest `--lay-accent*` ratio over the 5 firms (template + 4 samples) x 10 layouts x light/dark x 4 tokens is
**4.50:1** (Pellbrook, atrium, light, --lay-accent-on-dark #ADAEE6 on #134E4A). Every one of them is at 4.5:1 or above.

## Verify, verbatim

RED (`$O/red-1.txt`, start tree 8634ca5a + the two check files):
```
FAIL layouts LAYOUTS keys are the L2 order (missing)
FAIL layouts brand.js exports LAYOUTS, layoutOf and fontOf
BRAND19: FAIL (cases run: 10) - layouts
not ok 1 - 1 cleanFirm keeps theme.layout for each of the ten layouts and drops anything else
not ok 2 - 2 the type pair 'layout' (the layout's own pair) is kept; an unknown pair is dropped
not ok 3 - 3 the brand endpoint returns theme.layout as stored
not ok 4 - 4 the old looks' theme.direction 'a' and 'b' are still kept
# pass 0
# fail 4
```

Task 1 verify (exit 0):
```
PASS mobile the mobile copies hold DIRECTIONS, lookOf and DEFAULT_DIRECTION
PASS mobile the mobile copies load in a vm (managed, no EDITION) with lookOf and the start data
BRAND19: PASS (cases run: 10)
```
Including:
```
PASS layouts the managed derive output is byte-identical to the start commit's
PASS layouts the managed derive carries no --lay-* token
PASS layouts the managed derive output equals .../exec-19-26/derive-managed.json
```

Task 2 verify (exit 0):
```
# pass 715            (base 711 + 4)
# fail 0
MOBILE SYNC: PASS (cases run: 3)
LIB19 SELF-TEST: PASS (cases run: 3)
SAME SCREENS: PASS (parts run: 3)        (investor-desktop, investor-phone, console-desktop against 8634ca5a)
MANAGED SAME 19: PASS (parts run: 4)
SHOTS19: PASS (screens: 2)
```
lib19.look: `look(page, { layout: 'zzz' })` throws "look: layout must be one of office, cinematic, bento, quarterly,
split, monolith, atrium, gallery, nightdesk, timeline, not zzz"; `look(page, { layout: 'bento' })` gave the seeded tenant
`{"id":"ashwell-ridge","theme":{"density":"compact","layout":"bento"}}` in Chromium.

## Owner screenshots (investor side unchanged by this plan; owner check pending)

In `/tmp/claude-0/-home-user-Hhhh/718a3a12-5721-5a9e-a5ca-f390e1aa2396/scratchpad/exec-19-26/shots19/`:
- home-b-phone.png and home-b-phone-full.png (390x844)
- home-b-desktop.png and home-b-desktop-full.png (1280x800)
- signin-b-phone.png and signin-b-phone-full.png (390x844)
- signin-b-desktop.png and signin-b-desktop-full.png (1280x800)

## Commits (wip/19-26)
- 89fe26c test(19-26): RED - BRAND19 case layouts, layouts.test.mjs (4)
- 2d346f4 feat(19-26): LAYOUTS, LEGACY_LAYOUT, layoutOf, fontOf, --lay-accent tokens, NS.DEFAULT_LAYOUT
- (this commit) feat(19-26): server lists, lib19.look(o.layout), SUMMARY
