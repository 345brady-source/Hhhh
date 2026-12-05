---
phase: 18-ui-overhaul
plan: 03
status: in progress (evidence pasted as produced)
---

# Phase 18 Plan 03: sponsor brand on the regal frame (evidence log, in progress)

Start commit: e6e89912e1dd6e9c7e7b37a571d7ac98d887dc52 (wave 2 = own-fonts + 18-02, merged with main bc37ad71 holding 13-09).
Base server test count (O/base-count.txt, `npm --prefix server test` on the start commit): `# tests 623`, `# pass 623`, `# fail 0`.

## Evidence

### Task 1 RED (O/red-1.txt, start tree)

```
FAIL marks MARKS holds the 24 keys of §8 in order (5 now) :: ["monogram","wing","ridge","wave","arch"]
FAIL letters the six letter marks (...) draw 'KB' and 'HRX' as escaped upper-case text in the face given; the other 18 draw no text :: ["crest: no such mark", ...]
FAIL old brand.js exports markKey and a frozen OLD map equal to D-10's
FAIL old monogram, wing, ridge, wave and arch draw cartouche, chevrons, sunburst, rosette and portico :: ["monogram","wing","ridge","wave","arch"]
FAIL old markKey('no-such-mark') is 'cartouche' and its body is cartouche's (PC-18-03-3) :: (no markKey)
PASS old tenants.js stores the start tree's logo keys (stored data not rewritten)
FAIL new none of the 24 bodies equals or contains an element or path of the five old bodies :: ["crest: no such mark", ...]
FAIL picker Portal and brand 1280: 24 mark buttons with the §8 labels in order (5 now) :: ["Monogram","Wing","Ridge","Wave","Arch"]
FAIL picker Portal and brand 1280: exactly one is pressed, Chevrons (wing) :: ["wing"]
FAIL picker Portal and brand 1280: the console lockup draws Chevrons
BRAND MARKS: FAIL (cases run: 5) - marks, letters, old, new, picker
```

### Task 1 verify (O/t1.txt, O/msync1.txt): VERIFY-EXIT=0

```
PASS marks MARKS holds the 24 keys of §8 in order (24 now)
PASS marks every body is well-formed SVG drawn in the three colours given only (c.p, c.a, c.ink), with c.p in it
PASS letters the six letter marks (...) draw 'KB' and 'HRX' as escaped upper-case text in the face given; the other 18 draw no text
PASS old monogram, wing, ridge, wave and arch draw cartouche, chevrons, sunburst, rosette and portico
PASS old markKey('no-such-mark') is 'cartouche' and its body is cartouche's (PC-18-03-3)
PASS old tenants.js stores the start tree's logo keys (stored data not rewritten)
PASS new none of the 24 bodies equals or contains an element or path of the five old bodies
PASS picker Portal and brand 1280: exactly one is pressed, Chevrons (chevrons)
PASS picker Portal and brand 1280: the console lockup draws Chevrons
PASS picker Portal and brand 1280: pressing Crest stores 'crest' and presses Crest only
PASS picker Portal and brand phone: exactly one is pressed, Chevrons (chevrons)
PASS picker Portal and brand phone: pressing Crest stores 'crest' and presses Crest only
BRAND MARKS: PASS (cases run: 5)
MOBILE SYNC: PASS (cases run: 3)
```
Extra measurement (scratchpad probe2.js): brand.js's 24 bodies compared with mockups/marks.js for 5 letter inputs x 2 faces,
plus the five old keys: 245 bodies, 0 differences.
